import { Contributor, MaterialCategory, ProjectInfo } from '../types/tracker';
import {
  getCustomDonationsTotal,
  getEffectiveCategories,
  getEffectiveContributorAmount,
} from './collectionSync';
import { calcPercentage, formatQuantity, roundQuantity } from './formatters';

function escapeCsvCell(value: string | number | boolean | null | undefined): string {
  const str = value === null || value === undefined ? '' : String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function toCsvRow(cells: Array<string | number | boolean | null | undefined>): string {
  return cells.map(escapeCsvCell).join(',');
}

const CONTRIBUTOR_COLUMNS = [
  'Date',
  'Contributor Name',
  'Anonymous',
  'Category',
  'Quantity',
  'Unit',
  'Amount (INR)',
  'Payment Status',
  'Verified',
  'Note',
];

function contributorToRow(
  c: Contributor,
  cat: MaterialCategory | undefined
): string {
  const effectiveAmount = getEffectiveContributorAmount(c, cat);
  return toCsvRow([
    c.contributedAt.slice(0, 10),
    c.contributorName,
    c.isAnonymous ? 'Yes' : 'No',
    cat ? cat.nameMl : 'Custom Donation',
    c.quantity > 0 ? formatQuantity(c.quantity, 'standard') : '',
    cat ? cat.unitMl : 'Custom',
    effectiveAmount,
    c.isPaid ? 'Paid' : 'Offered',
    c.isVerified ? 'Yes' : 'No',
    c.noteMl || c.noteEn || '',
  ]);
}

function summarizeContributors(
  list: Contributor[],
  cat?: MaterialCategory
): { count: number; totalQty: number; totalAmt: number; paidAmt: number; offeredAmt: number } {
  let totalQty = 0;
  let totalAmt = 0;
  let paidAmt = 0;
  let offeredAmt = 0;

  for (const c of list) {
    if (!c.isVerified) continue;
    const amt = getEffectiveContributorAmount(c, cat);
    totalQty = roundQuantity(totalQty + Math.max(0, c.quantity || 0));
    totalAmt += amt;
    if (c.isPaid) {
      paidAmt += amt;
    } else {
      offeredAmt += amt;
    }
  }

  return { count: list.length, totalQty, totalAmt, paidAmt, offeredAmt };
}

export function buildContributorsCsv(
  contributors: Contributor[],
  categories: MaterialCategory[]
): string {
  const catMap = new Map(categories.map((c) => [c.id, c]));
  const header = toCsvRow(CONTRIBUTOR_COLUMNS);
  const rows = contributors.map((c) =>
    contributorToRow(c, c.categoryId ? catMap.get(c.categoryId) : undefined)
  );
  return [header, ...rows].join('\r\n');
}

export function buildCategoryWiseLines(
  categories: MaterialCategory[],
  contributors: Contributor[]
): string[] {
  const effectiveCats = getEffectiveCategories(categories, contributors)
    .slice()
    .sort((a, b) => a.displayOrder - b.displayOrder);
  const catMap = new Map(effectiveCats.map((c) => [c.id, c]));

  const contributorsByCat = new Map<string, Contributor[]>();
  const customContributors: Contributor[] = [];

  for (const c of contributors) {
    if (c.categoryId && catMap.has(c.categoryId)) {
      const list = contributorsByCat.get(c.categoryId) ?? [];
      list.push(c);
      contributorsByCat.set(c.categoryId, list);
    } else {
      customContributors.push(c);
    }
  }

  const lines: string[] = [
    toCsvRow(['CATEGORY SUMMARY (ALL CATEGORIES)']),
    toCsvRow([
      'Category',
      'Status',
      'Unit',
      'Collected Qty',
      'Target Qty',
      'Remaining Qty',
      'Progress %',
      'Collected Amount (INR)',
      'Paid Amount (INR)',
      'Offered Amount (INR)',
      'Estimated Budget (INR)',
      'Contributors Count',
    ]),
  ];

  for (const cat of effectiveCats) {
    const catContributors = contributorsByCat.get(cat.id) ?? [];
    const stats = summarizeContributors(catContributors, cat);
    const remainingQty = Math.max(0, roundQuantity(cat.targetQty - cat.collectedQty));
    lines.push(
      toCsvRow([
        cat.nameMl,
        cat.isActive ? 'Active' : 'Inactive',
        cat.unitMl,
        formatQuantity(cat.collectedQty, 'standard'),
        formatQuantity(cat.targetQty, 'standard'),
        formatQuantity(remainingQty, 'standard'),
        `${calcPercentage(cat.collectedQty, cat.targetQty)}%`,
        cat.collectedAmount,
        stats.paidAmt,
        stats.offeredAmt,
        cat.estimatedBudget,
        catContributors.length,
      ])
    );
  }

  const customStats = summarizeContributors(customContributors);
  if (customContributors.length > 0 || customStats.totalAmt > 0) {
    lines.push(
      toCsvRow([
        'Custom Donations (No Category)',
        'Active',
        'Custom',
        '',
        '',
        '',
        '',
        customStats.totalAmt,
        customStats.paidAmt,
        customStats.offeredAmt,
        '',
        customContributors.length,
      ])
    );
  }

  lines.push('', toCsvRow(['CATEGORY-WISE CONTRIBUTORS BREAKDOWN']));

  for (const cat of effectiveCats) {
    const catContributors = contributorsByCat.get(cat.id) ?? [];
    const stats = summarizeContributors(catContributors, cat);
    lines.push(
      '',
      toCsvRow([
        `CATEGORY: ${cat.nameMl}`,
        `Status: ${cat.isActive ? 'Active' : 'Inactive'}`,
        `Unit: ${cat.unitMl}`,
        `Collected: ${formatQuantity(cat.collectedQty, 'standard')} / ${formatQuantity(cat.targetQty, 'standard')}`,
        `Amount: ${cat.collectedAmount}`,
        `Paid: ${stats.paidAmt}`,
        `Offered: ${stats.offeredAmt}`,
        `Contributors: ${catContributors.length}`,
      ]),
      toCsvRow(CONTRIBUTOR_COLUMNS)
    );

    if (catContributors.length === 0) {
      lines.push(toCsvRow(['', 'No contributors recorded in this category']));
    } else {
      for (const c of catContributors) {
        lines.push(contributorToRow(c, cat));
      }
    }
  }

  if (customContributors.length > 0) {
    lines.push(
      '',
      toCsvRow([
        'CATEGORY: Custom Donations (No Category)',
        'Status: Active',
        'Unit: Custom',
        '',
        `Amount: ${customStats.totalAmt}`,
        `Paid: ${customStats.paidAmt}`,
        `Offered: ${customStats.offeredAmt}`,
        `Contributors: ${customContributors.length}`,
      ]),
      toCsvRow(CONTRIBUTOR_COLUMNS)
    );
    for (const c of customContributors) {
      lines.push(contributorToRow(c, undefined));
    }
  }

  return lines;
}

export function buildCategoryWiseReportCsv(
  categories: MaterialCategory[],
  contributors: Contributor[]
): string {
  return buildCategoryWiseLines(categories, contributors).join('\r\n');
}

export function buildFullAdminReportCsv(
  projectInfo: ProjectInfo,
  categories: MaterialCategory[],
  contributors: Contributor[]
): string {
  const effectiveCats = getEffectiveCategories(categories, contributors).filter((c) => c.isActive);
  const catMap = new Map(categories.map((c) => [c.id, c]));
  const customTotal = getCustomDonationsTotal(contributors);
  const totalCollected =
    effectiveCats.reduce((sum, c) => sum + c.collectedAmount, 0) + customTotal;

  let paidCash = 0;
  let offeredAmount = 0;
  let paidCount = 0;
  let offeredCount = 0;

  for (const c of contributors) {
    if (!c.isVerified) continue;
    const amt = getEffectiveContributorAmount(
      c,
      c.categoryId ? catMap.get(c.categoryId) : undefined
    );
    if (c.isPaid) {
      paidCash += amt;
      paidCount += 1;
    } else {
      offeredAmount += amt;
      offeredCount += 1;
    }
  }

  const remaining = Math.max(0, projectInfo.targetAmount - totalCollected);

  const lines: string[] = [
    toCsvRow(['PROJECT SUMMARY']),
    toCsvRow(['Project Name', projectInfo.titleEn || projectInfo.titleMl]),
    toCsvRow(['Target Amount (INR)', projectInfo.targetAmount]),
    toCsvRow(['Total Collected (INR)', totalCollected]),
    toCsvRow(['Paid Cash Received (INR)', paidCash]),
    toCsvRow(['Offered / Pending Amount (INR)', offeredAmount]),
    toCsvRow(['Remaining Needed (INR)', remaining]),
    toCsvRow(['Total Contributors', contributors.length]),
    toCsvRow(['Paid Contributors', paidCount]),
    toCsvRow(['Offered Contributors', offeredCount]),
    toCsvRow(['Exported At', new Date().toISOString()]),
    '',
    ...buildCategoryWiseLines(categories, contributors),
    '',
    toCsvRow(['ALL CONTRIBUTORS BASE']),
    buildContributorsCsv(contributors, categories),
  ];

  return lines.join('\r\n');
}

export function downloadCsvFile(filename: string, csvContent: string): void {
  const blob = new Blob(['\uFEFF' + csvContent], {
    type: 'text/csv;charset=utf-8;',
  });
  if (typeof URL.createObjectURL !== 'function') return;
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  if (typeof URL.revokeObjectURL === 'function') {
    URL.revokeObjectURL(url);
  }
}
