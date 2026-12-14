import { DEFAULT_CONTRIBUTORS } from '../data/defaultState';
import { Contributor, MaterialCategory } from '../types/tracker';
import { roundQuantity } from './formatters';

const DEFAULT_SEEDED_SNAPSHOT = new Map(
  DEFAULT_CONTRIBUTORS.map((c) => [
    c.id,
    {
      categoryId: c.categoryId,
      quantity: c.quantity,
      amount: c.amount,
    },
  ])
);

const LEGACY_PIECE_BASED_SEED_IDS = new Set(['con-3', 'con-10']);

function isUnmodifiedLegacySeed(contributor: Contributor): boolean {
  const seed = DEFAULT_SEEDED_SNAPSHOT.get(contributor.id);
  if (!seed) return false;
  return (
    contributor.categoryId === seed.categoryId &&
    contributor.quantity === seed.quantity &&
    contributor.amount === seed.amount
  );
}

export function isContributorSyncedToCategory(contributor: Contributor): boolean {
  if (contributor.syncedToCategory === true) return true;
  return isUnmodifiedLegacySeed(contributor);
}

export function getEffectiveContributorAmount(
  contributor: Contributor,
  category?: MaterialCategory
): number {
  if (!contributor.isVerified) return 0;
  if (contributor.amount > 0) return Math.round(contributor.amount);
  if (
    category &&
    category.hasUnitPrice !== false &&
    category.unitPrice > 0 &&
    contributor.quantity > 0
  ) {
    return Math.round(contributor.quantity * category.unitPrice);
  }
  return 0;
}

export function getCustomDonationsTotal(contributors: Contributor[]): number {
  return contributors.reduce((sum, c) => {
    if (!c.isVerified || c.categoryId) return sum;
    return sum + getEffectiveContributorAmount(c);
  }, 0);
}

/**
 * Combines stored category totals with verified contributors so:
 * 1) Unsynced donors are added on top of stored category totals, and
 * 2) Effective category qty/amount never trails the sum of recorded verified donors.
 */
export function getEffectiveCategories(
  categories: MaterialCategory[],
  contributors: Contributor[]
): MaterialCategory[] {
  const catById = new Map(categories.map((c) => [c.id, c]));
  const extras = new Map<string, { qty: number; amt: number }>();
  const verifiedTotals = new Map<string, { qty: number; amt: number }>();

  for (const c of contributors) {
    if (!c.isVerified || !c.categoryId) continue;
    const cat = catById.get(c.categoryId);
    const qty = Math.max(0, c.quantity || 0);
    const amt = getEffectiveContributorAmount(c, cat);

    // Exclude legacy unmodified piece-count brick demo entries from Load-based qty floors
    const skipQtyFloor =
      LEGACY_PIECE_BASED_SEED_IDS.has(c.id) && isUnmodifiedLegacySeed(c);
    const currentVerified = verifiedTotals.get(c.categoryId) ?? { qty: 0, amt: 0 };
    verifiedTotals.set(c.categoryId, {
      qty: currentVerified.qty + (skipQtyFloor ? 0 : qty),
      amt: currentVerified.amt + amt,
    });

    if (isContributorSyncedToCategory(c) || (qty === 0 && amt === 0)) {
      continue;
    }

    const currentExtra = extras.get(c.categoryId) ?? { qty: 0, amt: 0 };
    extras.set(c.categoryId, {
      qty: currentExtra.qty + qty,
      amt: currentExtra.amt + amt,
    });
  }

  if (extras.size === 0 && verifiedTotals.size === 0) return categories;

  return categories.map((cat) => {
    const extra = extras.get(cat.id);
    const verified = verifiedTotals.get(cat.id);
    if (!extra && !verified) return cat;

    const withExtraQty = roundQuantity(cat.collectedQty + (extra?.qty ?? 0));
    const withExtraAmt = Math.round(cat.collectedAmount + (extra?.amt ?? 0));
    const nextQty = Math.max(0, withExtraQty, roundQuantity(verified?.qty ?? 0));
    const nextAmt = Math.max(0, withExtraAmt, Math.round(verified?.amt ?? 0));

    if (nextQty === cat.collectedQty && nextAmt === cat.collectedAmount) {
      return cat;
    }

    return {
      ...cat,
      collectedQty: nextQty,
      collectedAmount: nextAmt,
    };
  });
}

export function applyContributorDeltaToCategories(
  categories: MaterialCategory[],
  prevContributor: Contributor | undefined,
  nextContributor: Contributor | undefined,
  nowIso: string
): { categories: MaterialCategory[]; changedCategories: MaterialCategory[] } {
  const catById = new Map(categories.map((c) => [c.id, c]));
  const deltas = new Map<string, { qty: number; amt: number }>();

  const addDelta = (categoryId: string, qtyDelta: number, amtDelta: number) => {
    if (!categoryId) return;
    const current = deltas.get(categoryId) ?? { qty: 0, amt: 0 };
    deltas.set(categoryId, {
      qty: current.qty + qtyDelta,
      amt: current.amt + amtDelta,
    });
  };

  if (
    prevContributor &&
    prevContributor.isVerified &&
    prevContributor.categoryId &&
    isContributorSyncedToCategory(prevContributor)
  ) {
    const prevCat = catById.get(prevContributor.categoryId);
    addDelta(
      prevContributor.categoryId,
      -Math.max(0, prevContributor.quantity || 0),
      -getEffectiveContributorAmount(prevContributor, prevCat)
    );
  }

  if (nextContributor && nextContributor.isVerified && nextContributor.categoryId) {
    const nextCat = catById.get(nextContributor.categoryId);
    addDelta(
      nextContributor.categoryId,
      Math.max(0, nextContributor.quantity || 0),
      getEffectiveContributorAmount(nextContributor, nextCat)
    );
  }

  const changedCategories: MaterialCategory[] = [];
  const nextCategories = categories.map((cat) => {
    const delta = deltas.get(cat.id);
    if (!delta || (Math.abs(delta.qty) < 0.0001 && delta.amt === 0)) {
      return cat;
    }
    const updated: MaterialCategory = {
      ...cat,
      collectedQty: Math.max(0, roundQuantity(cat.collectedQty + delta.qty)),
      collectedAmount: Math.max(0, Math.round(cat.collectedAmount + delta.amt)),
      updatedAt: nowIso,
    };
    changedCategories.push(updated);
    return updated;
  });

  return { categories: nextCategories, changedCategories };
}
