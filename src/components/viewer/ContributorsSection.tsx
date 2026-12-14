import React, { useMemo, useState } from 'react';
import { Check, Search, Users, X } from 'lucide-react';
import {
  Contributor,
  DonorDisplaySettings,
  Language,
  MaterialCategory,
  NumberFormatMode,
  ViewerSectionConfig,
  ViewerTranslation,
} from '../../types/tracker';
import { getEffectiveContributorAmount } from '../../utils/collectionSync';
import { formatCurrency, formatQuantity, roundQuantity } from '../../utils/formatters';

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

    if (selectedCategoryId === 'custom') {
      list = list.filter((c) => !c.categoryId);
    } else if (selectedCategoryId !== 'all') {
      list = list.filter((c) => c.categoryId === selectedCategoryId);
    }

    const sorted = list.slice();
    if (donorSettings.sortBy === 'highest') {
      sorted.sort(
        (a, b) =>
          getEffectiveContributorAmount(b, categoryMap.get(b.categoryId)) -
          getEffectiveContributorAmount(a, categoryMap.get(a.categoryId))
      );
    } else if (donorSettings.sortBy === 'alphabetical') {
      sorted.sort((a, b) => a.contributorName.localeCompare(b.contributorName));
    } else {
      sorted.sort(
        (a, b) =>
          new Date(b.contributedAt).getTime() - new Date(a.contributedAt).getTime()
      );
    }

    return sorted;
  }, [categoryMap, contributors, donorSettings.showAnonymous, donorSettings.sortBy, selectedCategoryId]);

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

  const selectedCategory =
    selectedCategoryId === 'all' ? undefined : categoryMap.get(selectedCategoryId);

  const filteredDonorStats = useMemo(() => {
    const totalAmount = processedContributors.reduce(
      (sum, c) => sum + getEffectiveContributorAmount(c, categoryMap.get(c.categoryId)),
      0
    );
    const totalQty =
      selectedCategoryId !== 'all'
        ? roundQuantity(
            processedContributors.reduce((sum, c) => sum + Math.max(0, c.quantity || 0), 0)
          )
        : 0;
    return { totalAmount, totalQty };
  }, [categoryMap, processedContributors, selectedCategoryId]);

  const showDonorTotalBar =
    globalShowAmounts &&
    section.showFinancialAmounts &&
    donorSettings.showDonorTotal !== false &&
    processedContributors.length > 0 &&
    filteredDonorStats.totalAmount > 0;

  const hasCustomDonations = useMemo(
    () =>
      contributors.some(
        (c) =>
          c.isVerified &&
          !c.categoryId &&
          (donorSettings.showAnonymous || !c.isAnonymous)
      ),
    [contributors, donorSettings.showAnonymous]
  );

  const renderContributorRow = (c: Contributor) => {
    const cat = c.categoryId ? categoryMap.get(c.categoryId) : undefined;
    const isCustom = !c.categoryId;
    const catName = cat
      ? lang === 'ml'
        ? cat.nameMl
        : cat.nameEn
      : (lang === 'ml' ? c.noteMl : c.noteEn) ||
        t('custom_donation_label', 'പ്രത്യേക സംഭാവന', 'Custom Donation');
    const unit = cat ? (lang === 'ml' ? cat.unitMl : cat.unitEn) : '';
    const effectiveAmount = getEffectiveContributorAmount(c, cat);
    const isPaid = Boolean(c.isPaid);

    return (
      <div
        key={c.id}
        data-testid="contributor-row"
        data-paid={isPaid ? 'true' : 'false'}
        className={`px-3.5 py-2.5 flex items-center justify-between gap-3 transition ${
          isPaid
            ? 'bg-emerald-50/75 hover:bg-emerald-50 border-l-4 border-l-emerald-600'
            : 'bg-white hover:bg-emerald-50/40'
        }`}
      >
        <p
          data-testid="contributor-name"
          className="flex-1 min-w-0 font-semibold text-xs sm:text-[13px] text-stone-900 leading-snug break-words"
        >
          {getDisplayName(c)}
        </p>

        <div className="flex items-center gap-1.5 shrink-0 text-right flex-wrap justify-end">
          {isPaid && (
            <span
              data-testid="contributor-paid-badge"
              className="inline-flex items-center gap-1 text-[10px] sm:text-[11px] font-bold text-emerald-800 bg-emerald-100 border border-emerald-300 px-2 py-0.5 rounded-full whitespace-nowrap"
            >
              <Check className="w-2.5 h-2.5 stroke-[3]" />
              {t('paid_badge_label', 'നൽകി', 'Paid')}
            </span>
          )}
          {catName && (selectedCategoryId === 'all' || isCustom) && (
            <span className="text-[11px] font-medium text-stone-500 whitespace-nowrap">
              {catName}
            </span>
          )}
          {donorSettings.showQuantities && c.quantity > 0 && (
            <span className="text-[11px] sm:text-xs font-bold text-emerald-800 bg-emerald-50 border border-emerald-200/70 px-2 py-0.5 rounded-full whitespace-nowrap tabular-nums">
              {formatQuantity(c.quantity, numberFormat)} {unit}
            </span>
          )}
          {showAmounts && effectiveAmount > 0 && (
            <span className="text-[11px] sm:text-xs font-bold text-stone-700 bg-stone-100 px-2 py-0.5 rounded-full whitespace-nowrap tabular-nums">
              {formatCurrency(effectiveAmount, numberFormat, lang)}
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
        {hasCustomDonations && (
          <button
            type="button"
            aria-pressed={selectedCategoryId === 'custom'}
            onClick={() => setSelectedCategoryId('custom')}
            className={`shrink-0 min-h-[40px] px-4 py-2 rounded-full text-xs sm:text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 ${
              selectedCategoryId === 'custom'
                ? 'bg-emerald-700 text-white shadow-sm'
                : 'bg-white text-stone-700 border border-stone-200 hover:bg-stone-100'
            }`}
          >
            {t('custom_donation_tab', 'പ്രത്യേക സംഭാവനകൾ', 'Custom Donations')}
          </button>
        )}
      </div>

      {/* Contributors single-column line-by-line list */}
      {displayedList.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-stone-300 p-8 text-center text-stone-500">
          <Users className="w-8 h-8 mx-auto mb-2 opacity-50" />
          <p className="text-sm">
            {t(
              'no_contributors_label',
              'ഈ വിഭാഗത്തിൽ നിലവിൽ സംഭാവനകൾ രേഖപ്പെടുത്തിയിട്ടില്ല.',
              'No contributors recorded in this category yet.'
            )}
          </p>
        </div>
      ) : (
        <div className={`rounded-2xl overflow-hidden divide-y divide-stone-100 ${cardClass}`}>
          {showDonorTotalBar && (
            <div
              data-testid="contributors-section-total"
              className="px-3.5 py-2.5 bg-emerald-50/70 flex flex-wrap items-center justify-between gap-2 text-xs text-emerald-950"
            >
              <span className="font-semibold">
                {processedContributors.length}{' '}
                {t('contributors_label', 'സംഭാവന നൽകിയവർ', 'Contributors')}
                {selectedCategory &&
                  donorSettings.showQuantities &&
                  filteredDonorStats.totalQty > 0 && (
                    <>
                      {' '}
                      • {formatQuantity(filteredDonorStats.totalQty, numberFormat)}{' '}
                      {lang === 'ml' ? selectedCategory.unitMl : selectedCategory.unitEn}
                    </>
                  )}
              </span>
              <span className="font-bold tabular-nums">
                {t('donors_total_label', 'സംഭാവകരിൽ നിന്ന്', 'From Donors')}:{' '}
                <strong className="text-emerald-800">
                  {formatCurrency(filteredDonorStats.totalAmount, numberFormat, lang)}
                </strong>
              </span>
            </div>
          )}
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
                  placeholder={t(
                    'search_contributors_placeholder',
                    'പേര് അല്ലെങ്കിൽ വിഭാഗം തിരയുക...',
                    'Search by name or category...'
                  )}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            </div>

            <div className="p-3 sm:p-4 overflow-y-auto">
              <div className="rounded-xl overflow-hidden border border-stone-200 divide-y divide-stone-100">
                {modalFilteredList.map(renderContributorRow)}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
