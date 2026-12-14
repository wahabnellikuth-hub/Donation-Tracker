import React from 'react';
import {
  CheckCircle2,
  Eye,
  Image,
  Layers,
  LayoutList,
  Package,
  TrendingUp,
  Users,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  getCustomDonationsTotal,
  getEffectiveCategories,
  getEffectiveContributorAmount,
} from '../../utils/collectionSync';
import { calcPercentage, formatCurrency, formatLastUpdated } from '../../utils/formatters';

interface OverviewModuleProps {
  onNavigate: (tab: string) => void;
}

export const OverviewModule: React.FC<OverviewModuleProps> = ({ onNavigate }) => {
  const { state } = useApp();
  const effectiveCats = getEffectiveCategories(state.categories, state.contributors);
  const catMap = new Map(effectiveCats.map((c) => [c.id, c]));
  const activeCats = effectiveCats.filter((c) => c.isActive);
  const collectedTotal =
    activeCats.reduce((s, c) => s + c.collectedAmount, 0) +
    getCustomDonationsTotal(state.contributors);
  const targetTotal = state.projectInfo.targetAmount;
  const pct = calcPercentage(collectedTotal, targetTotal);
  const activeSectionsCount = state.draft.sections.filter(
    (s) => s.isActive && s.isVisible
  ).length;

  return (
    <div className="space-y-6">
      {/* Draft Status Banner */}
      <div
        className={`rounded-2xl p-4 border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
          state.hasUnpublishedChanges
            ? 'bg-amber-50 border-amber-200 text-amber-950'
            : 'bg-emerald-50 border-emerald-200 text-emerald-950'
        }`}
      >
        <div className="flex items-center gap-3">
          <CheckCircle2
            className={`w-5 h-5 shrink-0 ${
              state.hasUnpublishedChanges ? 'text-amber-600' : 'text-emerald-600'
            }`}
          />
          <div>
            <p className="font-bold text-sm">
              {state.hasUnpublishedChanges
                ? 'You have unpublished draft changes'
                : 'Public viewer is up to date with latest published layout'}
            </p>
            <p className="text-xs opacity-75">
              Last published:{' '}
              {state.published.settings.publishedAt
                ? formatLastUpdated(state.published.settings.publishedAt, 'en')
                : 'Never'}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('preview-publish')}
          className="px-4 py-2 rounded-xl bg-white border border-stone-300 text-stone-800 text-xs font-bold hover:bg-stone-50 shadow-xs shrink-0"
        >
          Open Preview & Publish
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl p-5 border border-stone-200 shadow-xs">
          <div className="flex items-center justify-between text-stone-500 text-xs font-semibold">
            <span>Total Collected</span>
            <TrendingUp className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-2xl font-extrabold text-stone-900 mt-2">
            {formatCurrency(collectedTotal, 'indian', 'en')}
          </p>
          <p className="text-xs text-emerald-700 font-semibold mt-1">
            {pct}% of {formatCurrency(targetTotal, 'indian', 'en')}
          </p>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-stone-200 shadow-xs">
          <div className="flex items-center justify-between text-stone-500 text-xs font-semibold">
            <span>Material Categories</span>
            <Package className="w-4 h-4 text-teal-600" />
          </div>
          <p className="text-2xl font-extrabold text-stone-900 mt-2">{activeCats.length}</p>
          <p className="text-xs text-stone-500 mt-1">
            {state.categories.length} total configured
          </p>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-stone-200 shadow-xs">
          <div className="flex items-center justify-between text-stone-500 text-xs font-semibold">
            <span>Verified Contributors</span>
            <Users className="w-4 h-4 text-amber-600" />
          </div>
          <p className="text-2xl font-extrabold text-stone-900 mt-2">
            {state.contributors.filter((c) => c.isVerified).length}
          </p>
          <p className="text-xs text-stone-500 mt-1">
            {state.contributors.filter((c) => c.isAnonymous).length} anonymous donors
          </p>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-stone-200 shadow-xs">
          <div className="flex items-center justify-between text-stone-500 text-xs font-semibold">
            <span>Visible Viewer Sections</span>
            <Layers className="w-4 h-4 text-indigo-600" />
          </div>
          <p className="text-2xl font-extrabold text-stone-900 mt-2">
            {activeSectionsCount} / {state.draft.sections.length}
          </p>
          <p className="text-xs text-stone-500 mt-1">
            Default language: {state.draft.settings.defaultLanguage.toUpperCase()}
          </p>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="bg-white rounded-2xl p-6 border border-stone-200 shadow-xs">
        <h2 className="text-base font-extrabold text-stone-900 mb-4">
          Quick Viewer Customisation Shortcuts
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <button
            type="button"
            onClick={() => onNavigate('banner-settings')}
            className="p-4 rounded-xl border border-stone-200 hover:border-emerald-400 hover:bg-emerald-50/40 text-left transition"
          >
            <Image className="w-5 h-5 text-emerald-700 mb-2" />
            <p className="font-bold text-sm text-stone-900">Hero Banner Design</p>
            <p className="text-xs text-stone-500 mt-0.5">Upload image, adjust height & overlay</p>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('layout-manager')}
            className="p-4 rounded-xl border border-stone-200 hover:border-emerald-400 hover:bg-emerald-50/40 text-left transition"
          >
            <LayoutList className="w-5 h-5 text-emerald-700 mb-2" />
            <p className="font-bold text-sm text-stone-900">Page Layout Manager</p>
            <p className="text-xs text-stone-500 mt-0.5">Drag & drop reorder all 9 sections</p>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('contributors')}
            className="p-4 rounded-xl border border-stone-200 hover:border-emerald-400 hover:bg-emerald-50/40 text-left transition"
          >
            <Users className="w-5 h-5 text-emerald-700 mb-2" />
            <p className="font-bold text-sm text-stone-900">Add Contributor</p>
            <p className="text-xs text-stone-500 mt-0.5">Record new cash or material gift</p>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('preview-publish')}
            className="p-4 rounded-xl border border-stone-200 hover:border-emerald-400 hover:bg-emerald-50/40 text-left transition"
          >
            <Eye className="w-5 h-5 text-emerald-700 mb-2" />
            <p className="font-bold text-sm text-stone-900">Device Preview & Publish</p>
            <p className="text-xs text-stone-500 mt-0.5">Test Mobile, Tablet & Desktop views</p>
          </button>
        </div>
      </div>

      {/* Recent Contributors */}
      <div className="bg-white rounded-2xl p-6 border border-stone-200 shadow-xs">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-extrabold text-stone-900">Recent Contributions</h2>
          <button
            type="button"
            onClick={() => onNavigate('contributors')}
            className="text-xs font-bold text-emerald-700 hover:underline"
          >
            Manage All
          </button>
        </div>
        <div className="divide-y divide-stone-100">
          {state.contributors.slice(0, 5).map((c) => {
            const effectiveAmt = getEffectiveContributorAmount(c, catMap.get(c.categoryId));
            return (
              <div key={c.id} className="py-3 flex items-center justify-between gap-3 text-sm">
                <div>
                  <p className="font-semibold text-stone-900">
                    {c.isAnonymous ? `${c.contributorName} (Anonymous)` : c.contributorName}
                  </p>
                  <p className="text-xs text-stone-500">
                    {formatLastUpdated(c.contributedAt, 'en')}
                  </p>
                </div>
                <span className="font-extrabold text-emerald-700">
                  {effectiveAmt > 0 ? formatCurrency(effectiveAmt, 'indian', 'en') : '—'}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
