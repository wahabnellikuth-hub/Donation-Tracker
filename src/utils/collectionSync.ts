import { Contributor, MaterialCategory } from '../types/tracker';
import { roundQuantity } from './formatters';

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

  if (prevContributor && prevContributor.isVerified && prevContributor.categoryId) {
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
