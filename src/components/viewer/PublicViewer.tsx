import React, { useMemo, useRef } from 'react';
import {
  HeartHandshake,
  Home,
  MapPin,
  MessageCircle,
  Phone,
  Sparkles,
} from 'lucide-react';
import {
  Contributor,
  Language,
  MaterialCategory,
  ProjectInfo,
  ViewerBundle,
  ViewerSectionConfig,
} from '../../types/tracker';
import { getEffectiveContributorAmount } from '../../utils/collectionSync';
import {
  buildWhatsAppUrl,
  calcPercentage,
  formatCurrency,
  formatLastUpdated,
  formatQuantity,
} from '../../utils/formatters';
import { ContributorsSection } from './ContributorsSection';
import { HeroBannerSection } from './HeroBannerSection';
import { MaterialsCarouselSection } from './MaterialsCarouselSection';
import { ProgressBar } from './ProgressBar';
import { AnimatedAmount } from './AnimatedAmount';

interface PublicViewerProps {
  bundle: ViewerBundle;
  projectInfo: ProjectInfo;
  categories: MaterialCategory[];
  contributors: Contributor[];
  lang: Language;
  onChangeLanguage?: (lang: Language) => void;
  isPreview?: boolean;
}

export const PublicViewer: React.FC<PublicViewerProps> = ({
  bundle,
  projectInfo,
  categories,
  contributors,
  lang,
  isPreview = false,
}) => {
  const { settings, banner, sections, translations } = bundle;
  const tapCountRef = useRef(0);
  const tapTimerRef = useRef<number | null>(null);

  const handleLogoTap = () => {
    if (isPreview) return;
    tapCountRef.current += 1;
    if (tapTimerRef.current) {
      window.clearTimeout(tapTimerRef.current);
    }
    if (tapCountRef.current >= 5) {
      tapCountRef.current = 0;
      window.location.assign('/admin.html');
      return;
    }
    tapTimerRef.current = window.setTimeout(() => {
      tapCountRef.current = 0;
    }, 2000);
  };

  const t = (key: string, fallbackMl: string, fallbackEn: string) => {
    const entry = translations[key];
    if (!entry) return lang === 'ml' ? fallbackMl : fallbackEn;
    return lang === 'ml' ? entry.textMl : entry.textEn;
  };

  const activeCategories = useMemo(
    () =>
      categories
        .filter((c) => c.isActive)
        .slice()
        .sort((a, b) => a.displayOrder - b.displayOrder),
    [categories]
  );

  const totals = useMemo(() => {
    const categoryById = new Map(categories.map((c) => [c.id, c]));
    const verifiedDonors = contributors.filter((c) => c.isVerified);
    const totalEstimated = activeCategories.reduce((acc, c) => acc + c.estimatedBudget, 0);
    const totalCollectedFromCategories = activeCategories.reduce(
      (acc, c) => acc + c.collectedAmount,
      0
    );
    const donorCollected = verifiedDonors.reduce(
      (acc, c) => acc + getEffectiveContributorAmount(c, categoryById.get(c.categoryId)),
      0
    );
    const target = projectInfo.targetAmount > 0 ? projectInfo.targetAmount : totalEstimated;
    const collected = totalCollectedFromCategories;
    const remaining = Math.max(0, target - collected);
    const pct = calcPercentage(collected, target);
    const donorSharePct = calcPercentage(donorCollected, collected);
    const latestUpdate = [
      projectInfo.updatedAt,
      ...activeCategories.map((c) => c.updatedAt),
      ...contributors.map((c) => c.contributedAt),
    ]
      .sort()
      .reverse()[0];

    return {
      target,
      collected,
      donorCollected,
      donorCount: verifiedDonors.length,
      donorSharePct,
      remaining,
      pct,
      latestUpdate,
    };
  }, [activeCategories, categories, contributors, projectInfo.targetAmount, projectInfo.updatedAt]);

  const orderedVisibleSections = useMemo(
    () =>
      sections
        .filter((s) => s.isActive && s.isVisible)
        .slice()
        .sort((a, b) => a.sortOrder - b.sortOrder),
    [sections]
  );

  const scrollToDonate = () => {
    const el = document.getElementById('section-donate_whatsapp');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    } else {
      window.open(
        buildWhatsAppUrl(
          projectInfo.whatsappNumber,
          lang === 'ml' ? projectInfo.whatsappMessageMl : projectInfo.whatsappMessageEn
        ),
        '_blank',
        'noopener,noreferrer'
      );
    }
  };

  const fontStyle =
    lang === 'ml'
      ? ({
          '--viewer-ml-font':
            settings.fontFamily === 'Manjari'
              ? "'Manjari', 'Noto Sans Malayalam', sans-serif"
              : "'Noto Sans Malayalam', 'Manjari', sans-serif",
        } as React.CSSProperties)
      : undefined;

  const getSectionHelpers = (sec: ViewerSectionConfig) => {
    const numFormat = sec.numberFormat === 'inherit' ? settings.numberFormat : sec.numberFormat;
    const barStyle =
      sec.progressBarStyle === 'inherit' ? settings.progressBarStyle : sec.progressBarStyle;
    const showMoney = settings.showFinancialAmounts && sec.showFinancialAmounts;
    const showBudgets = settings.showEstimatedBudgets && sec.showEstimatedBudgets;

    const alignClass =
      sec.headingAlignment === 'center'
        ? 'text-center'
        : sec.headingAlignment === 'right'
          ? 'text-right'
          : 'text-left';

    const titleSize =
      sec.fontSize === 'xs'
        ? 'text-base sm:text-xl'
        : sec.fontSize === 'sm'
          ? 'text-lg sm:text-2xl'
          : sec.fontSize === 'xl'
            ? 'text-2xl sm:text-4xl'
            : sec.fontSize === 'lg'
              ? 'text-xl sm:text-3xl'
              : 'text-xl sm:text-2xl';

    const bodySize =
      sec.fontSize === 'xs'
        ? 'text-xs sm:text-sm'
        : sec.fontSize === 'sm'
          ? 'text-sm sm:text-base'
          : sec.fontSize === 'xl'
            ? 'text-base sm:text-xl'
            : sec.fontSize === 'lg'
              ? 'text-base sm:text-lg'
              : 'text-sm sm:text-base';

    const padMode = sec.verticalPadding ?? 'normal';
    const vAlign = sec.verticalAlign ?? 'center';
    const sectionPad =
      vAlign === 'top'
        ? padMode === 'spacious'
          ? 'pt-4 pb-16 sm:pt-6 sm:pb-24 px-3 sm:px-6'
          : padMode === 'compact'
            ? 'pt-2 pb-7 sm:pt-3 sm:pb-10 px-3 sm:px-6'
            : 'pt-3 pb-10 sm:pt-4 sm:pb-14 px-3 sm:px-6'
        : vAlign === 'bottom'
          ? padMode === 'spacious'
            ? 'pt-16 pb-4 sm:pt-24 sm:pb-6 px-3 sm:px-6'
            : padMode === 'compact'
              ? 'pt-7 pb-2 sm:pt-10 sm:pb-3 px-3 sm:px-6'
              : 'pt-10 pb-3 sm:pt-14 sm:pb-4 px-3 sm:px-6'
          : padMode === 'spacious'
            ? 'py-10 sm:py-16 px-3 sm:px-6'
            : padMode === 'compact'
              ? 'py-3 sm:py-5 px-3 sm:px-6'
              : 'py-5 sm:py-9 px-3 sm:px-6';

    const cardSurface =
      sec.cardStyle === 'outlined'
        ? 'border-2 border-stone-200 shadow-none'
        : sec.cardStyle === 'flat'
          ? 'border border-black/5 shadow-none'
          : sec.cardStyle === 'soft'
            ? 'border border-emerald-200/60 shadow-sm'
            : 'border border-black/10 shadow-md';

    return { numFormat, barStyle, showMoney, showBudgets, alignClass, titleSize, bodySize, sectionPad, cardSurface };
  };

  const renderSectionHeader = (sec: ViewerSectionConfig, alignClass: string, titleSize: string) => {
    const title = lang === 'ml' ? sec.titleMl : sec.titleEn;

    return (
      <div className={`mb-3.5 sm:mb-5 ${alignClass}`}>
        <h2 className={`font-extrabold ${titleSize}`}>{title}</h2>
      </div>
    );
  };

  const renderSection = (sec: ViewerSectionConfig) => {
    const h = getSectionHelpers(sec);
    const whatsappHref = buildWhatsAppUrl(
      projectInfo.whatsappNumber,
      lang === 'ml' ? projectInfo.whatsappMessageMl : projectInfo.whatsappMessageEn
    );

    switch (sec.sectionKey) {
      case 'hero_banner': {
        if (!banner.isActive && !isPreview) return null;
        return (
          <div id="section-hero_banner" key={sec.sectionKey}>
            <HeroBannerSection
              banner={banner}
              section={sec}
              projectInfo={projectInfo}
              translations={translations}
              lang={lang}
              isPreview={isPreview}
              onDonateClick={scrollToDonate}
            />
          </div>
        );
      }

      case 'project_intro': {
        return (
          <section
            id="section-project_intro"
            key={sec.sectionKey}
            className={`py-10 sm:py-14 px-4 ${h.bodySize}`}
            style={{ backgroundColor: sec.backgroundColor, color: sec.textColor }}
          >
            <div className="max-w-5xl mx-auto">
              {renderSectionHeader(sec, h.alignClass, h.titleSize)}
              <div className={`rounded-3xl p-6 sm:p-8 bg-white/75 text-stone-800 ${h.cardSurface}`}>
                <div className="flex flex-col md:flex-row gap-6 items-start">
                  <div className="w-12 h-12 rounded-2xl bg-emerald-600/15 text-emerald-700 flex items-center justify-center shrink-0">
                    <Home className="w-6 h-6" />
                  </div>
                  <div className="space-y-3">
                    <p className="text-base sm:text-lg font-medium leading-relaxed text-stone-900">
                      {lang === 'ml' ? projectInfo.introMl : projectInfo.introEn}
                    </p>
                    <p className="text-sm sm:text-base text-stone-600 leading-relaxed">
                      {lang === 'ml' ? projectInfo.detailsMl : projectInfo.detailsEn}
                    </p>
                    <div className="pt-2 flex flex-wrap items-center gap-3 text-xs sm:text-sm font-semibold text-emerald-800">
                      <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-100/80">
                        <MapPin className="w-4 h-4" />
                        {lang === 'ml' ? projectInfo.locationMl : projectInfo.locationEn}
                      </span>
                      <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-stone-100 text-stone-700">
                        <Sparkles className="w-4 h-4 text-emerald-600" />
                        {t('last_updated_label', 'അവസാനമായി പുതുക്കിയത്', 'Last Updated')}:{' '}
                        {formatLastUpdated(totals.latestUpdate, lang)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>
        );
      }

      case 'collection_progress': {
        return (
          <section
            id="section-collection_progress"
            key={sec.sectionKey}
            className={`${h.sectionPad} ${h.bodySize}`}
            style={{ backgroundColor: sec.backgroundColor, color: sec.textColor }}
          >
            <div className="max-w-5xl mx-auto">
              {renderSectionHeader(sec, h.alignClass, h.titleSize)}

              <div className={`rounded-2xl sm:rounded-3xl p-5 sm:p-8 bg-white text-stone-900 ${h.cardSurface}`}>
                <div className="flex items-center justify-between gap-2 mb-4">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold">
                    <span className="w-2 h-2 rounded-full bg-emerald-600 animate-pulse" />
                    {t('live_update_badge', 'തത്സമയ വിവരങ്ങൾ', 'Live Updates')}
                  </span>
                  <span className="text-xs font-medium text-stone-500">
                    {contributors.filter((c) => c.isVerified).length}{' '}
                    {t('contributors_label', 'സംഭാവന നൽകിയവർ', 'Contributors')}
                  </span>
                </div>

                {/* High-Attention Bold Total Collected Spotlight */}
                {h.showMoney && (
                  <div className="rounded-2xl p-4 sm:p-6 bg-gradient-to-br from-emerald-50 via-teal-50/70 to-emerald-100/60 border border-emerald-200/80 text-center mb-5">
                    <p className="text-xs sm:text-sm font-bold text-emerald-900 uppercase tracking-wide mb-1.5">
                      {t('collected_label', 'ഇതുവരെ സമാഹരിച്ചത്', 'Collected')}
                    </p>
                    <AnimatedAmount
                      value={totals.collected}
                      formatMode={h.numFormat}
                      lang={lang}
                      className="text-4xl sm:text-5xl md:text-6xl font-black tracking-tight text-emerald-700 leading-none"
                    />
                  </div>
                )}

                <ProgressBar
                  percentage={totals.pct}
                  styleType={h.barStyle}
                  heightClass="h-3.5 sm:h-4"
                />

                {/* Quiet Small-Size Informational Row for Target, Percentage & Remaining */}
                <div className="mt-4 grid grid-cols-3 gap-2 sm:gap-3 text-center">
                  {h.showMoney && (
                    <div className="rounded-xl py-2 px-2 sm:px-3 bg-stone-50 border border-stone-200/70">
                      <p className="text-[11px] sm:text-xs font-medium text-stone-500">
                        {t('target_label', 'ആകെ ലക്ഷ്യം', 'Target')}
                      </p>
                      <p className="text-xs sm:text-sm font-semibold text-stone-700 mt-0.5 tabular-nums">
                        {formatCurrency(totals.target, h.numFormat, lang)}
                      </p>
                    </div>
                  )}

                  <div className="rounded-xl py-2 px-2 sm:px-3 bg-stone-50 border border-stone-200/70">
                    <p className="text-[11px] sm:text-xs font-medium text-stone-500">
                      {t('progress_pct_label', 'പൂർത്തീകരിച്ചത്', 'Progress')}
                    </p>
                    <p className="text-xs sm:text-sm font-semibold text-stone-700 mt-0.5 tabular-nums">
                      {totals.pct}%
                    </p>
                  </div>

                  {h.showMoney && (
                    <div className="rounded-xl py-2 px-2 sm:px-3 bg-stone-50 border border-stone-200/70">
                      <p className="text-[11px] sm:text-xs font-medium text-stone-500">
                        {t('remaining_label', 'ഇനി സമാഹരിക്കേണ്ടത്', 'Remaining')}
                      </p>
                      <p className="text-xs sm:text-sm font-semibold text-stone-700 mt-0.5 tabular-nums">
                        {formatCurrency(totals.remaining, h.numFormat, lang)}
                      </p>
                    </div>
                  )}
                </div>

                <div className="mt-4 pt-3 border-t border-stone-100 flex flex-wrap items-center justify-between gap-2 text-xs text-stone-500">
                  <span>
                    {t('last_updated_label', 'അവസാനമായി പുതുക്കിയത്', 'Last Updated')}:{' '}
                    <strong className="text-stone-700 font-medium">
                      {formatLastUpdated(totals.latestUpdate, lang)}
                    </strong>
                  </span>
                  {h.showMoney &&
                    settings.donorSettings.showDonorTotal !== false &&
                    totals.donorCollected > 0 && (
                      <span
                        data-testid="donors-to-total-summary"
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200/80 text-emerald-900 font-semibold tabular-nums"
                      >
                        <span>
                          {t('donors_total_label', 'സംഭാവകരിൽ നിന്ന്', 'From Donors')} (
                          {totals.donorCount}):
                        </span>
                        <strong className="font-extrabold text-emerald-800">
                          {formatCurrency(totals.donorCollected, h.numFormat, lang)}
                        </strong>
                        {totals.collected > 0 && (
                          <span className="text-[11px] text-emerald-700">
                            ({totals.donorSharePct}%)
                          </span>
                        )}
                      </span>
                    )}
                </div>
              </div>
            </div>
          </section>
        );
      }

      case 'live_materials': {
        return (
          <section
            id="section-live_materials"
            key={sec.sectionKey}
            className={`${h.sectionPad} ${h.bodySize}`}
            style={{ backgroundColor: sec.backgroundColor, color: sec.textColor }}
          >
            <div className="max-w-6xl mx-auto">
              {renderSectionHeader(sec, h.alignClass, h.titleSize)}
              <MaterialsCarouselSection
                categories={categories}
                carousel={settings.carouselSettings}
                section={sec}
                translations={translations}
                lang={lang}
                numberFormat={h.numFormat}
                progressBarStyle={h.barStyle}
                showFinancialAmounts={h.showMoney}
                showEstimatedBudgets={h.showBudgets}
              />
            </div>
          </section>
        );
      }

      case 'contributor_list': {
        return (
          <section
            id="section-contributor_list"
            key={sec.sectionKey}
            className={`${h.sectionPad} ${h.bodySize}`}
            style={{ backgroundColor: sec.backgroundColor, color: sec.textColor }}
          >
            <div className="max-w-5xl mx-auto">
              {renderSectionHeader(sec, h.alignClass, h.titleSize)}
              <ContributorsSection
                contributors={contributors}
                categories={categories}
                donorSettings={settings.donorSettings}
                section={sec}
                translations={translations}
                lang={lang}
                numberFormat={h.numFormat}
                globalShowAmounts={settings.showFinancialAmounts}
                globalShowNames={settings.showContributorNames}
              />
            </div>
          </section>
        );
      }

      case 'collection_summary': {
        return (
          <section
            id="section-collection_summary"
            key={sec.sectionKey}
            className={`${h.sectionPad} ${h.bodySize}`}
            style={{ backgroundColor: sec.backgroundColor, color: sec.textColor }}
          >
            <div className="max-w-5xl mx-auto">
              {renderSectionHeader(sec, h.alignClass, h.titleSize)}

              {/* Mobile card layout for zero horizontal scrolling */}
              <div className="sm:hidden space-y-2.5">
                {activeCategories.map((cat) => {
                  const pct = calcPercentage(cat.collectedQty, cat.targetQty);
                  return (
                    <div
                      key={cat.id}
                      className={`rounded-2xl p-4 bg-white text-stone-900 ${h.cardSurface}`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-bold text-[15px] text-stone-900">
                            {lang === 'ml' ? cat.nameMl : cat.nameEn}
                          </p>
                          <p className="text-xs text-stone-600 mt-0.5">
                            {formatQuantity(cat.collectedQty, h.numFormat)} /{' '}
                            {formatQuantity(cat.targetQty, h.numFormat)}{' '}
                            {lang === 'ml' ? cat.unitMl : cat.unitEn}
                          </p>
                        </div>
                        <span className="px-2.5 py-1 rounded-full text-xs font-extrabold bg-emerald-100 text-emerald-800 shrink-0">
                          {pct}%
                        </span>
                      </div>
                      {h.showMoney && (cat.collectedAmount > 0 || cat.estimatedBudget > 0) && (
                        <div className="mt-2.5 pt-2.5 border-t border-stone-100 flex items-center justify-between text-xs">
                          {h.showBudgets && cat.estimatedBudget > 0 && (
                            <span className="text-stone-600">
                              {t('estimated_budget_label', 'കണക്കാക്കിയ തുക', 'Estimated')}:{' '}
                              <strong className="text-stone-800">
                                {formatCurrency(cat.estimatedBudget, h.numFormat, lang)}
                              </strong>
                            </span>
                          )}
                          {cat.collectedAmount > 0 && (
                            <span className="font-extrabold text-emerald-700 ml-auto">
                              {formatCurrency(cat.collectedAmount, h.numFormat, lang)}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
                {h.showMoney && (
                  <div className="rounded-2xl p-4 bg-emerald-50 border-2 border-emerald-200 text-stone-900 flex items-center justify-between">
                    <div>
                      <p className="text-xs font-bold text-emerald-800">
                        {t('total_label', 'ആകെ തുക', 'Total')} ({totals.pct}%)
                      </p>
                      <p className="text-lg font-extrabold text-emerald-800">
                        {formatCurrency(totals.collected, h.numFormat, lang)}
                      </p>
                    </div>
                    {h.showBudgets && (
                      <div className="text-right">
                        <p className="text-xs text-stone-600">
                          {t('target_label', 'ആകെ ലക്ഷ്യം', 'Target')}
                        </p>
                        <p className="text-sm font-bold text-stone-800">
                          {formatCurrency(totals.target, h.numFormat, lang)}
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Tablet & Desktop Table */}
              <div
                className={`hidden sm:block rounded-3xl overflow-hidden bg-white text-stone-900 ${h.cardSurface}`}
              >
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-stone-100 text-stone-700 text-sm">
                        <th className="py-3.5 px-4 font-bold">
                          {t('materials_label', 'നിർമ്മാണ സാമഗ്രികൾ', 'Materials')}
                        </th>
                        <th className="py-3.5 px-4 font-bold text-right">
                          {t('summary_progress_col', 'പുരോഗതി', 'Progress')}
                        </th>
                        {h.showBudgets && h.showMoney && (
                          <th className="py-3.5 px-4 font-bold text-right">
                            {t('estimated_budget_label', 'കണക്കാക്കിയ തുക', 'Estimated')}
                          </th>
                        )}
                        {h.showMoney && (
                          <th className="py-3.5 px-4 font-bold text-right">
                            {t('collected_label', 'സമാഹരിച്ചത്', 'Collected')}
                          </th>
                        )}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100 text-sm">
                      {activeCategories.map((cat) => {
                        const pct = calcPercentage(cat.collectedQty, cat.targetQty);
                        return (
                          <tr key={cat.id} className="hover:bg-emerald-50/40 transition">
                            <td className="py-3.5 px-4 font-semibold text-stone-900">
                              {lang === 'ml' ? cat.nameMl : cat.nameEn}
                              <span className="block text-xs font-normal text-stone-500">
                                {formatQuantity(cat.collectedQty, h.numFormat)} /{' '}
                                {formatQuantity(cat.targetQty, h.numFormat)}{' '}
                                {lang === 'ml' ? cat.unitMl : cat.unitEn}
                              </span>
                            </td>
                            <td className="py-3.5 px-4 text-right">
                              <span className="inline-block px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">
                                {pct}%
                              </span>
                            </td>
                            {h.showBudgets && h.showMoney && (
                              <td className="py-3.5 px-4 text-right font-medium text-stone-700">
                                {cat.estimatedBudget > 0
                                  ? formatCurrency(cat.estimatedBudget, h.numFormat, lang)
                                  : '—'}
                              </td>
                            )}
                            {h.showMoney && (
                              <td className="py-3.5 px-4 text-right font-bold text-emerald-700">
                                {cat.collectedAmount > 0
                                  ? formatCurrency(cat.collectedAmount, h.numFormat, lang)
                                  : '—'}
                              </td>
                            )}
                          </tr>
                        );
                      })}
                    </tbody>
                    {h.showMoney && (
                      <tfoot>
                        <tr className="bg-emerald-50/80 font-extrabold text-stone-900 border-t-2 border-emerald-200">
                          <td className="py-4 px-4">
                            {t('total_label', 'ആകെ തുക', 'Total')}
                          </td>
                          <td className="py-4 px-4 text-right text-emerald-800">{totals.pct}%</td>
                          {h.showBudgets && (
                            <td className="py-4 px-4 text-right">
                              {formatCurrency(totals.target, h.numFormat, lang)}
                            </td>
                          )}
                          <td className="py-4 px-4 text-right text-emerald-800">
                            {formatCurrency(totals.collected, h.numFormat, lang)}
                          </td>
                        </tr>
                      </tfoot>
                    )}
                  </table>
                </div>
              </div>
            </div>
          </section>
        );
      }

      case 'donate_whatsapp': {
        return (
          <section
            id="section-donate_whatsapp"
            key={sec.sectionKey}
            className={`${h.sectionPad} ${h.bodySize}`}
            style={{ backgroundColor: sec.backgroundColor, color: sec.textColor }}
          >
            <div className={`max-w-4xl mx-auto ${h.alignClass}`}>
              {renderSectionHeader(sec, h.alignClass, h.titleSize)}
              <div
                className={`mt-5 flex flex-col sm:flex-row items-center gap-3 sm:gap-4 ${
                  sec.headingAlignment === 'left'
                    ? 'justify-start'
                    : sec.headingAlignment === 'right'
                      ? 'justify-end'
                      : 'justify-center'
                }`}
              >
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full sm:w-auto min-h-[52px] inline-flex items-center justify-center gap-3 px-7 py-3.5 rounded-2xl bg-amber-400 hover:bg-amber-300 text-stone-950 font-extrabold text-base sm:text-lg shadow-xl transition-transform active:scale-95 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-amber-200"
                >
                  <MessageCircle className="w-6 h-6 shrink-0" />
                  {t('whatsapp_cta_button', 'വാട്സ്ആപ്പ് വഴി സംഭാവന നൽകുക', 'Donate via WhatsApp')}
                </a>
                {projectInfo.organizerPhone && (
                  <a
                    href={`tel:${projectInfo.organizerPhone.replace(/\s+/g, '')}`}
                    className="w-full sm:w-auto min-h-[52px] inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl bg-white/15 hover:bg-white/25 border border-white/25 font-bold text-base transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white/40"
                  >
                    <Phone className="w-5 h-5 shrink-0" />
                    {projectInfo.organizerPhone}
                  </a>
                )}
              </div>
            </div>
          </section>
        );
      }

      case 'project_info': {
        return (
          <section
            id="section-project_info"
            key={sec.sectionKey}
            className={`${h.sectionPad} ${h.bodySize}`}
            style={{ backgroundColor: sec.backgroundColor, color: sec.textColor }}
          >
            <div className="max-w-5xl mx-auto">
              {renderSectionHeader(sec, h.alignClass, h.titleSize)}
              <div className="max-w-xl">
                {/* Organizer Contact Card */}
                <div className={`rounded-2xl sm:rounded-3xl p-5 sm:p-6 bg-white text-stone-900 ${h.cardSurface}`}>
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-11 h-11 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                      <HeartHandshake className="w-5 h-5" />
                    </div>
                    <h3 className="font-bold text-base sm:text-lg">
                      {t('committee_info_heading', 'കമ്മിറ്റി വിവരങ്ങൾ', 'Committee Coordinator')}
                    </h3>
                  </div>

                  <div className="space-y-3 text-sm sm:text-base">
                    <p className="font-bold text-base text-stone-900">
                      {lang === 'ml' ? projectInfo.organizerNameMl : projectInfo.organizerNameEn}
                    </p>
                    <p className="text-stone-600 flex items-center gap-2 text-sm">
                      <MapPin className="w-4 h-4 text-emerald-700 shrink-0" />
                      {lang === 'ml' ? projectInfo.locationMl : projectInfo.locationEn}
                    </p>
                    <a
                      href={`tel:${projectInfo.organizerPhone.replace(/\s+/g, '')}`}
                      className="text-stone-800 flex items-center gap-2 font-semibold text-sm sm:text-base min-h-[40px]"
                    >
                      <Phone className="w-4 h-4 text-emerald-700 shrink-0" />
                      {projectInfo.organizerPhone}
                    </a>
                    <div className="pt-1">
                      <a
                        href={whatsappHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full sm:w-auto min-h-[46px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm transition"
                      >
                        <MessageCircle className="w-4 h-4" />
                        {t('donate_button', 'സംഭാവന നൽകാം', 'Donate Now')}
                      </a>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>
        );
      }

      case 'footer': {
        const footerTitle =
          (lang === 'ml' ? sec.titleMl : sec.titleEn) ||
          'Irshadul Anam Mahallu Committee, Chundamanna';
        const footerAddress =
          (lang === 'ml' ? sec.descriptionMl : sec.descriptionEn) ||
          'Chundamanna, Nellikuth P.O, Manjeri, Malappuram Dist, Keralam';

        return (
          <footer
            id="section-footer"
            key={sec.sectionKey}
            className={`${h.sectionPad} ${h.bodySize} ${!isPreview ? 'pb-24 sm:pb-10' : ''}`}
            style={{ backgroundColor: sec.backgroundColor, color: sec.textColor }}
          >
            <div className={`max-w-5xl mx-auto space-y-1.5 ${h.alignClass}`}>
              <p
                onClick={handleLogoTap}
                className={`font-bold select-none ${h.titleSize}`}
              >
                <strong>{footerTitle}</strong>
              </p>
              <p className="opacity-85">{footerAddress}</p>
              <p className="pt-2 text-xs opacity-70">
                {t('project_title', projectInfo.titleMl, projectInfo.titleEn)}
              </p>
            </div>
          </footer>
        );
      }

      default:
        return null;
    }
  };

  return (
    <div
      lang={lang}
      style={fontStyle}
      className={`min-h-screen flex flex-col bg-stone-50 text-stone-900 ${
        lang === 'ml' ? 'lang-ml' : 'lang-en'
      }`}
    >
      {/* Mobile Quick Jump Navigation (no top logo or project name header) */}
      {orderedVisibleSections.some(
        (s) =>
          s.sectionKey === 'collection_progress' ||
          s.sectionKey === 'live_materials' ||
          s.sectionKey === 'contributor_list'
      ) && (
        <nav
          aria-label="Quick sections"
          className="sm:hidden sticky top-0 z-40 border-b border-stone-200/80 px-3 py-2 flex items-center gap-2 overflow-x-auto no-scrollbar bg-white/95 backdrop-blur-md"
        >
          {orderedVisibleSections
            .filter(
              (s) =>
                s.sectionKey !== 'hero_banner' &&
                s.sectionKey !== 'footer' &&
                s.sectionKey !== 'donate_whatsapp'
            )
            .map((s) => (
              <a
                key={s.sectionKey}
                href={`#section-${s.sectionKey}`}
                className="shrink-0 px-3 py-1.5 rounded-full bg-stone-50 border border-stone-200 text-xs font-bold text-stone-700 active:bg-emerald-50"
              >
                {lang === 'ml' ? s.titleMl : s.titleEn}
              </a>
            ))}
        </nav>
      )}

      {/* Dynamic Sections in Admin-Configured Order */}
      <main className="flex-1">
        {orderedVisibleSections.length === 0 ? (
          <div className="max-w-xl mx-auto py-20 px-4 text-center text-stone-500">
            <p className="text-base font-semibold">
              {t(
                'no_sections_label',
                'നിലവിൽ ദൃശ്യമായ വിഭാഗങ്ങൾ ഒന്നുമില്ല.',
                'No viewer sections are currently active.'
              )}
            </p>
          </div>
        ) : (
          orderedVisibleSections.map(renderSection)
        )}
      </main>

      {/* Sticky Mobile Bottom Action Bar */}
      {!isPreview && (
        <div className="sm:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-stone-200 px-3 py-2.5 shadow-[0_-4px_20px_rgba(0,0,0,0.08)] flex items-center gap-2.5">
          <a
            href={buildWhatsAppUrl(
              projectInfo.whatsappNumber,
              lang === 'ml' ? projectInfo.whatsappMessageMl : projectInfo.whatsappMessageEn
            )}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold text-sm shadow-sm active:scale-95"
          >
            <MessageCircle className="w-5 h-5 shrink-0" />
            {t('donate_button', 'സംഭാവന നൽകാം', 'Donate Now')}
          </a>
          {projectInfo.organizerPhone && (
            <a
              href={`tel:${projectInfo.organizerPhone.replace(/\s+/g, '')}`}
              aria-label="Call Committee Organizer"
              className="min-h-[48px] px-4 inline-flex items-center justify-center gap-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 font-extrabold text-sm shadow-sm active:scale-95"
            >
              <Phone className="w-4 h-4 shrink-0" />
              <span>{t('call_button_label', 'വിളിക്കുക', 'Call')}</span>
            </a>
          )}
        </div>
      )}
    </div>
  );
};
