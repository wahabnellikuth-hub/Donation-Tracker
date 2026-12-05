import React, { useMemo, useState } from 'react';
import { Search, User, Users, X } from 'lucide-react';
import {
  Contributor,
  DonorDisplaySettings,
  Language,
  MaterialCategory,
  NumberFormatMode,
  ViewerSectionConfig,
  ViewerTranslation,
} from '../../types/tracker';
import { formatCurrency, formatLastUpdated, formatNumber } from '../../utils/formatters';

interface ContributorsSectionProps {
  contributors: Contributor[];
  categories: MaterialCategory[];
  donorSettings: DonorDisplaySettings;
  section: ViewerSectionConfig;
  translations: Record<string, ViewerTranslation>;
  lang: Language;
  numberFormat: NumberFormatMode;
  globalShowAmounts: boolean;
  globalShowNames: boolean;
}

export const ContributorsSection: React.FC<ContributorsSectionProps> = ({
  contributors,
  categories,
  donorSettings,
  section,
  translations,
  lang,
  numberFormat,
  globalShowAmounts,
  globalShowNames,
}) => {
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('all');
  const [showModal, setShowModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const t = (key: string, ml: string, en: string) => {
    const entry = translations[key];
    if (!entry) return lang === 'ml' ? ml : en;
    return lang === 'ml' ? entry.textMl : entry.textEn;
  };

  const categoryMap = useMemo(
    () => new Map(categories.map((c) => [c.id, c])),
    [categories]
  );

  const showNames = donorSettings.showNames && globalShowNames && section.showContributorNames;
  const showAmounts =
    donorSettings.showAmounts && globalShowAmounts && section.showFinancialAmounts;

  const processedContributors = useMemo(() => {
    let list = contributors.filter((c) => c.isVerified);

    if (!donorSettings.showAnonymous) {
      list = list.filter((c) => !c.isAnonymous);
    }

    if (selectedCategoryId !== 'all') {
      list = list.filter((c) => c.categoryId === selectedCategoryId);
    }

    const sorted = list.slice();
    if (donorSettings.sortBy === 'highest') {
      sorted.sort((a, b) => b.amount - a.amount);
    } else if (donorSettings.sortBy === 'alphabetical') {
      sorted.sort((a, b) => a.contributorName.localeCompare(b.contributorName));
    } else {
      sorted.sort(
        (a, b) =>
          new Date(b.contributedAt).getTime() - new Date(a.contributedAt).getTime()
      );
    }

    return sorted;
  }, [contributors, donorSettings.showAnonymous, donorSettings.sortBy, selectedCategoryId]);

  const displayedList = processedContributors.slice(
    0,
    Math.max(1, donorSettings.maxDisplayCount || 10)
  );

  const modalFilteredList = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return processedContributors;
    return processedContributors.filter((c) => {
      const cat = categoryMap.get(c.categoryId);
      return (
        (showNames && c.contributorName.toLowerCase().includes(q)) ||
        c.noteMl.toLowerCase().includes(q) ||
        c.noteEn.toLowerCase().includes(q) ||
        (cat && (cat.nameMl.toLowerCase().includes(q) || cat.nameEn.toLowerCase().includes(q)))
      );
    });
  }, [categoryMap, processedContributors, searchQuery, showNames]);

  const activeCategories = useMemo(
    () =>
      categories
        .filter((c) => c.isActive)
        .slice()
        .sort((a, b) => a.displayOrder - b.displayOrder),
    [categories]
  );

  const cardClass =
    section.cardStyle === 'outlined'
      ? 'border-2 border-stone-200 bg-white'
      : section.cardStyle === 'flat'
        ? 'border border-stone-100 bg-white/80'
        : section.cardStyle === 'soft'
          ? 'border border-emerald-100 bg-emerald-50/40'
          : 'border border-stone-200/80 bg-white shadow-sm';

  const getDisplayName = (c: Contributor) => {
    if (!showNames || c.isAnonymous) {
      return t('anonymous_donor', 'അഭ്യുദയകാംക്ഷി', 'Well-wisher');
    }
    return c.contributorName;
  };

  const renderContributorRow = (c: Contributor) => {
    const cat = categoryMap.get(c.categoryId);
    const catName = cat ? (lang === 'ml' ? cat.nameMl : cat.nameEn) : '';
    const unit = cat ? (lang === 'ml' ? cat.unitMl : cat.unitEn) : '';
    const note = lang === 'ml' ? c.noteMl : c.noteEn;

    return (
      <div
        key={c.id}
        className={`rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition hover:border-emerald-300 ${cardClass}`}
      >
        <div className="flex items-start gap-3.5 min-w-0">
          <div className="w-10 h-10 rounded-full bg-emerald-600/10 text-emerald-700 flex items-center justify-center shrink-0 mt-0.5">
            <User className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="font-bold text-stone-900 truncate">{getDisplayName(c)}</p>
            <div className="flex flex-wrap items-center gap-2 mt-1 text-xs text-stone-600">
              {catName && (
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 font-medium border border-emerald-200/70">
                  {catName}
                </span>
              )}
              <span>{formatLastUpdated(c.contributedAt, lang)}</span>
            </div>
            {note && <p className="text-xs text-stone-600 mt-1.5 leading-relaxed">{note}</p>}
          </div>
        </div>

        <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-center gap-1.5 shrink-0 pt-2 sm:pt-0 border-t border-stone-100 sm:border-t-0">
          {showAmounts && c.amount > 0 && (
            <span className="text-base sm:text-lg font-extrabold text-emerald-700">
              {formatCurrency(c.amount, numberFormat, lang)}
            </span>
          )}
          {donorSettings.showQuantities && c.quantity > 0 && (
            <span className="text-xs sm:text-sm font-semibold text-stone-700 bg-stone-100 px-3 py-1 rounded-full">
              {formatNumber(c.quantity, numberFormat)} {unit}
            </span>
          )}
        </div>
      </div>
    );
  };

  return (
    <div>
      {/* Category filter pills */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-3 mb-4">
        <button
          type="button"
          aria-pressed={selectedCategoryId === 'all'}
          onClick={() => setSelectedCategoryId('all')}
          className={`shrink-0 min-h-[40px] px-4 py-2 rounded-full text-xs sm:text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 ${
            selectedCategoryId === 'all'
              ? 'bg-emerald-700 text-white shadow-sm'
              : 'bg-white text-stone-700 border border-stone-200 hover:bg-stone-100'
          }`}
        >
          {t('all_categories_tab', 'എല്ലാ വിഭാഗങ്ങളും', 'All Categories')}
        </button>
        {activeCategories.map((cat) => (
          <button
            key={cat.id}
            type="button"
            aria-pressed={selectedCategoryId === cat.id}
            onClick={() => setSelectedCategoryId(cat.id)}
            className={`shrink-0 min-h-[40px] px-4 py-2 rounded-full text-xs sm:text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 ${
              selectedCategoryId === cat.id
                ? 'bg-emerald-700 text-white shadow-sm'
                : 'bg-white text-stone-700 border border-stone-200 hover:bg-stone-100'
            }`}
          >
            {lang === 'ml' ? cat.nameMl : cat.nameEn}
          </button>
        ))}
      </div>

      {/* Contributors grid */}
      {displayedList.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-stone-300 p-8 text-center text-stone-500">
          <Users className="w-8 h-8 mx-auto mb-2 opacity-50" />
          <p className="text-sm">
            {lang === 'ml'
              ? 'ഈ വിഭാഗത്തിൽ നിലവിൽ സംഭാവനകൾ രേഖപ്പെടുത്തിയിട്ടില്ല.'
              : 'No contributors recorded in this category yet.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {displayedList.map(renderContributorRow)}
        </div>
      )}

      {/* View All Contributors button */}
      {donorSettings.showViewAll && processedContributors.length > displayedList.length && (
        <div className="mt-6 text-center">
          <button
            type="button"
            onClick={() => setShowModal(true)}
            className="w-full sm:w-auto min-h-[48px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-sm sm:text-base shadow-sm transition active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
          >
            <Users className="w-4 h-4" />
            {t('view_all_contributors', 'എല്ലാ സംഭാവകരെയും കാണുക', 'View All Contributors')} (
            {processedContributors.length})
          </button>
        </div>
      )}

      {/* Full Contributors Modal */}
      {showModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={t('contributors_label', 'സംഭാവന നൽകിയവർ', 'Contributors')}
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center sm:p-4"
        >
          <div className="bg-stone-50 text-stone-900 rounded-t-3xl sm:rounded-3xl w-full max-w-3xl max-h-[88vh] flex flex-col shadow-2xl overflow-hidden">
            <div className="p-4 sm:p-5 bg-white border-b border-stone-200 flex items-center justify-between gap-3">
              <div>
                <h3 className="font-extrabold text-base sm:text-lg">
                  {t('contributors_label', 'സംഭാവന നൽകിയവർ', 'Contributors')} (
                  {processedContributors.length})
                </h3>
              </div>
              <button
                type="button"
                aria-label="Close contributors dialog"
                onClick={() => setShowModal(false)}
                className="w-11 h-11 flex items-center justify-center rounded-full hover:bg-stone-100 text-stone-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 bg-white border-b border-stone-200">
              <div className="relative">
                <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={
                    lang === 'ml'
                      ? 'പേര് അല്ലെങ്കിൽ വിഭാഗം തിരയുക...'
                      : 'Search by name or category...'
                  }
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            </div>

            <div className="p-4 overflow-y-auto space-y-3">
              {modalFilteredList.map(renderContributorRow)}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
