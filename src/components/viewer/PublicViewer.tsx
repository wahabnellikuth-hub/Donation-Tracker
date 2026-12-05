import React, { useMemo } from 'react';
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
import {
  buildWhatsAppUrl,
  calcPercentage,
  formatCurrency,
  formatLastUpdated,
} from '../../utils/formatters';
import { ContributorsSection } from './ContributorsSection';
import { HeroBannerSection } from './HeroBannerSection';
import { MaterialsCarouselSection } from './MaterialsCarouselSection';
import { ProgressBar } from './ProgressBar';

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
    const totalEstimated = activeCategories.reduce((acc, c) => acc + c.estimatedBudget, 0);
    const totalCollectedFromCategories = activeCategories.reduce(
      (acc, c) => acc + c.collectedAmount,
      0
    );
    const target = projectInfo.targetAmount > 0 ? projectInfo.targetAmount : totalEstimated;
    const collected = totalCollectedFromCategories;
    const remaining = Math.max(0, target - collected);
    const pct = calcPercentage(collected, target);
    const latestUpdate = [
      projectInfo.updatedAt,
      ...activeCategories.map((c) => c.updatedAt),
      ...contributors.map((c) => c.contributedAt),
    ]
      .sort()
      .reverse()[0];

    return { target, collected, remaining, pct, latestUpdate };
  }, [activeCategories, contributors, projectInfo.targetAmount, projectInfo.updatedAt]);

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
      sec.fontSize === 'sm'
        ? 'text-xl sm:text-2xl'
        : sec.fontSize === 'xl'
          ? 'text-3xl sm:text-4xl'
          : sec.fontSize === 'lg'
            ? 'text-2xl sm:text-3xl'
            : 'text-2xl sm:text-3xl';

    const bodySize =
      sec.fontSize === 'sm'
        ? 'text-sm'
        : sec.fontSize === 'xl'
          ? 'text-base sm:text-lg'
          : 'text-sm sm:text-base';

    const cardSurface =
      sec.cardStyle === 'outlined'
        ? 'border-2 border-stone-200 shadow-none'
        : sec.cardStyle === 'flat'
          ? 'border border-black/5 shadow-none'
          : sec.cardStyle === 'soft'
            ? 'border border-emerald-200/60 shadow-sm'
            : 'border border-black/10 shadow-md';

    return { numFormat, barStyle, showMoney, showBudgets, alignClass, titleSize, bodySize, cardSurface };
  };

  const renderSectionHeader = (sec: ViewerSectionConfig, alignClass: string, titleSize: string) => {
    const title = lang === 'ml' ? sec.titleMl : sec.titleEn;

    return (
      <div className={`mb-5 sm:mb-6 ${alignClass}`}>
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
            className="py-10 sm:py-14 px-4"
            style={{ backgroundColor: sec.backgroundColor, color: sec.textColor }}
          >
            <div className="max-w-5xl mx-auto">
              {renderSectionHeader(sec, h.alignClass, h.titleSize)}

              <div className={`rounded-3xl p-6 sm:p-8 bg-white text-stone-900 ${h.cardSurface}`}>
                <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
                  <div>
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold">
                      <span className="w-2 h-2 rounded-full bg-emerald-600 animate-pulse" />
                      {t('live_update_badge', 'തത്സമയ വിവരങ്ങൾ', 'Live Updates')}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-3xl sm:text-4xl font-black text-emerald-700">
                      {totals.pct}%
                    </span>
                    <span className="text-xs text-stone-500 block">
                      {lang === 'ml' ? 'പൂർത്തീകരിച്ചു' : 'Completed'}
                    </span>
                  </div>
                </div>

                <ProgressBar
                  percentage={totals.pct}
                  styleType={h.barStyle}
                  heightClass="h-4 sm:h-5"
                />

                {h.showMoney && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-6">
                    <div className="rounded-2xl p-4 bg-stone-50 border border-stone-200/80">
                      <p className="text-xs sm:text-sm font-medium text-stone-500">
                        {t('target_label', 'ആകെ ലക്ഷ്യം', 'Target')}
                      </p>
                      <p className="text-xl sm:text-2xl font-extrabold text-stone-900 mt-1">
                        {formatCurrency(totals.target, h.numFormat, lang)}
                      </p>
                    </div>

                    <div className="rounded-2xl p-4 bg-emerald-50 border border-emerald-200/80">
                      <p className="text-xs sm:text-sm font-medium text-emerald-800">
                        {t('collected_label', 'ഇതുവരെ സമാഹരിച്ചത്', 'Collected')}
                      </p>
                      <p className="text-xl sm:text-2xl font-extrabold text-emerald-700 mt-1">
                        {formatCurrency(totals.collected, h.numFormat, lang)}
                      </p>
                    </div>

                    <div className="rounded-2xl p-4 bg-amber-50 border border-amber-200/80">
                      <p className="text-xs sm:text-sm font-medium text-amber-800">
                        {t('remaining_label', 'ഇനി സമാഹരിക്കേണ്ടത്', 'Remaining')}
                      </p>
                      <p className="text-xl sm:text-2xl font-extrabold text-amber-700 mt-1">
                        {formatCurrency(totals.remaining, h.numFormat, lang)}
                      </p>
                    </div>
                  </div>
                )}

                <div className="mt-5 pt-4 border-t border-stone-100 flex flex-wrap items-center justify-between gap-3 text-xs text-stone-500">
                  <span>
                    {t('last_updated_label', 'അവസാനമായി പുതുക്കിയത്', 'Last Updated')}:{' '}
                    <strong className="text-stone-700">
                      {formatLastUpdated(totals.latestUpdate, lang)}
                    </strong>
                  </span>
                  <span>
                    {contributors.filter((c) => c.isVerified).length}{' '}
                    {t('contributors_label', 'സംഭാവന നൽകിയവർ', 'Contributors')}
                  </span>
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
            className="py-10 sm:py-14 px-4"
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
            className="py-10 sm:py-14 px-4"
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
            className="py-10 sm:py-14 px-4"
            style={{ backgroundColor: sec.backgroundColor, color: sec.textColor }}
          >
            <div className="max-w-5xl mx-auto">
              {renderSectionHeader(sec, h.alignClass, h.titleSize)}

              <div
                className={`rounded-3xl overflow-hidden bg-white text-stone-900 ${h.cardSurface}`}
              >
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-stone-100 text-stone-700 text-xs sm:text-sm">
                        <th className="py-3.5 px-4 font-bold">
                          {t('materials_label', 'നിർമ്മാണ സാമഗ്രികൾ', 'Materials')}
                        </th>
                        <th className="py-3.5 px-4 font-bold text-right">
                          {lang === 'ml' ? 'പുരോഗതി' : 'Progress'}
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
                                {cat.collectedQty} / {cat.targetQty}{' '}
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
                                {formatCurrency(cat.estimatedBudget, h.numFormat, lang)}
                              </td>
                            )}
                            {h.showMoney && (
                              <td className="py-3.5 px-4 text-right font-bold text-emerald-700">
                                {formatCurrency(cat.collectedAmount, h.numFormat, lang)}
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
                            {lang === 'ml' ? 'ആകെ തുക' : 'Total'}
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
            className="py-12 sm:py-16 px-4"
            style={{ backgroundColor: sec.backgroundColor, color: sec.textColor }}
          >
            <div className="max-w-4xl mx-auto text-center">
              {renderSectionHeader(sec, 'text-center', h.titleSize)}
              <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-4">
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-3 px-8 py-4 rounded-2xl bg-amber-400 hover:bg-amber-300 text-stone-950 font-extrabold text-base sm:text-lg shadow-xl transition-transform active:scale-95"
                >
                  <MessageCircle className="w-6 h-6" />
                  {t('whatsapp_cta_button', 'വാട്സ്ആപ്പ് വഴി സംഭാവന നൽകുക', 'Donate via WhatsApp')}
                </a>
                {projectInfo.organizerPhone && (
                  <a
                    href={`tel:${projectInfo.organizerPhone.replace(/\s+/g, '')}`}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-4 rounded-2xl bg-white/15 hover:bg-white/25 border border-white/25 font-bold text-sm sm:text-base transition"
                  >
                    <Phone className="w-5 h-5" />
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
            className="py-10 sm:py-14 px-4"
            style={{ backgroundColor: sec.backgroundColor, color: sec.textColor }}
          >
            <div className="max-w-5xl mx-auto">
              {renderSectionHeader(sec, h.alignClass, h.titleSize)}
              <div className="max-w-xl">
                {/* Organizer Contact Card */}
                <div className={`rounded-3xl p-6 bg-white text-stone-900 ${h.cardSurface}`}>
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center">
                      <HeartHandshake className="w-5 h-5" />
                    </div>
                    <h3 className="font-bold text-lg">
                      {lang === 'ml' ? 'കമ്മിറ്റി വിവരങ്ങൾ' : 'Committee Coordinator'}
                    </h3>
                  </div>

                  <div className="space-y-3 text-sm">
                    <p className="font-bold text-base text-stone-900">
                      {lang === 'ml' ? projectInfo.organizerNameMl : projectInfo.organizerNameEn}
                    </p>
                    <p className="text-stone-600 flex items-center gap-2">
                      <MapPin className="w-4 h-4 text-emerald-700 shrink-0" />
                      {lang === 'ml' ? projectInfo.locationMl : projectInfo.locationEn}
                    </p>
                    <p className="text-stone-700 flex items-center gap-2 font-semibold">
                      <Phone className="w-4 h-4 text-emerald-700 shrink-0" />
                      {projectInfo.organizerPhone}
                    </p>
                    <div className="pt-2">
                      <a
                        href={whatsappHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs sm:text-sm transition"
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
            className="py-10 px-4"
            style={{ backgroundColor: sec.backgroundColor, color: sec.textColor }}
          >
            <div className="max-w-5xl mx-auto text-center space-y-1.5">
              <p className="font-bold text-base sm:text-lg">
                <strong>{footerTitle}</strong>
              </p>
              <p className="text-xs sm:text-sm opacity-85">{footerAddress}</p>
              <p className="pt-2 text-xs opacity-65">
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
      {/* Top Malayalam-friendly Navigation Bar */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-stone-200/80 shadow-xs">
        <div className="max-w-6xl mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-emerald-700 text-white flex items-center justify-center shrink-0 shadow-xs">
              <Home className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="font-extrabold text-sm sm:text-base text-stone-900 truncate">
                {t('project_title', projectInfo.titleMl, projectInfo.titleEn)}
              </p>
              <p className="text-[11px] text-emerald-700 font-semibold hidden sm:block">
                {t('live_update_badge', 'തത്സമയ വിവരങ്ങൾ', 'Live Updates')} • {totals.pct}%
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={scrollToDonate}
              className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 font-extrabold text-xs sm:text-sm shadow-xs transition"
            >
              <HeartHandshake className="w-4 h-4" />
              {t('donate_button', 'സംഭാവന നൽകാം', 'Donate Now')}
            </button>
          </div>
        </div>
      </header>

      {/* Dynamic Sections in Admin-Configured Order */}
      <main className="flex-1">
        {orderedVisibleSections.length === 0 ? (
          <div className="max-w-xl mx-auto py-20 px-4 text-center text-stone-500">
            <p className="text-base font-semibold">
              {lang === 'ml'
                ? 'നിലവിൽ ദൃശ്യമായ വിഭാഗങ്ങൾ ഒന്നുമില്ല.'
                : 'No viewer sections are currently active.'}
            </p>
          </div>
        ) : (
          orderedVisibleSections.map(renderSection)
        )}
      </main>
    </div>
  );
};
