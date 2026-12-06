import React from 'react';
import { HeartHandshake, Sparkles } from 'lucide-react';
import {
  BannerSettings,
  Language,
  ProjectInfo,
  ViewerSectionConfig,
  ViewerTranslation,
} from '../../types/tracker';
import { buildWhatsAppUrl, isBannerScheduleActive } from '../../utils/formatters';

interface HeroBannerSectionProps {
  banner: BannerSettings;
  section: ViewerSectionConfig;
  projectInfo: ProjectInfo;
  translations: Record<string, ViewerTranslation>;
  lang: Language;
  isPreview?: boolean;
  onDonateClick?: () => void;
}

export const HeroBannerSection: React.FC<HeroBannerSectionProps> = ({
  banner,
  section,
  projectInfo,
  translations,
  lang,
  isPreview = false,
  onDonateClick,
}) => {
  const scheduleActive = isBannerScheduleActive(banner);
  if (!scheduleActive && !isPreview) {
    return null;
  }

  const t = (key: string, fallbackMl: string, fallbackEn: string) => {
    const entry = translations[key];
    if (!entry) return lang === 'ml' ? fallbackMl : fallbackEn;
    return lang === 'ml' ? entry.textMl : entry.textEn;
  };

  const heading =
    (lang === 'ml' ? banner.headingMl : banner.headingEn) ||
    t('main_heading', 'നമ്മുടെ കൂട്ടായ്മയിൽ ഒരു ഭവനം', 'A Home Built Together');
  const subtitle =
    (lang === 'ml' ? banner.subtitleMl : banner.subtitleEn) ||
    t('project_title', projectInfo.titleMl, projectInfo.titleEn);
  const liveBadge = t('live_update_badge', 'തത്സമയ വിവരങ്ങൾ', 'Live Updates');
  const donateLabel = t('donate_button', 'സംഭാവന നൽകാം', 'Donate Now');

  const alignClass =
    banner.textAlignment === 'left'
      ? 'text-left items-start'
      : banner.textAlignment === 'right'
        ? 'text-right items-end'
        : 'text-center items-center';

  const objectPosition =
    banner.imagePosition === 'top'
      ? 'object-top'
      : banner.imagePosition === 'bottom'
        ? 'object-bottom'
        : 'object-center';

  const objectFit = banner.imageFit === 'contain' ? 'object-contain' : 'object-cover';

  const whatsappHref = buildWhatsAppUrl(
    projectInfo.whatsappNumber,
    lang === 'ml' ? projectInfo.whatsappMessageMl : projectInfo.whatsappMessageEn
  );

  const handleDonate = (e: React.MouseEvent) => {
    if (onDonateClick) {
      e.preventDefault();
      onDonateClick();
    }
  };

  // Split display style
  if (banner.displayStyle === 'split') {
    return (
      <section
        className="w-full py-6 sm:py-10 px-4"
        style={{ backgroundColor: section.backgroundColor, color: banner.textColor }}
      >
        <div className="max-w-6xl mx-auto rounded-3xl overflow-hidden shadow-xl border border-white/15 bg-emerald-950/30 backdrop-blur-sm grid grid-cols-1 md:grid-cols-2">
          <div
            className="relative w-full overflow-hidden bg-emerald-950"
            style={{ minHeight: `${Math.max(240, Math.min(banner.heightPx, 460))}px` }}
          >
            {banner.imageUrl ? (
              <img
                src={banner.imageUrl}
                alt={heading}
                className={`w-full h-full ${objectFit} ${objectPosition}`}
                style={{ filter: `brightness(${banner.brightness}%)` }}
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-emerald-800 to-teal-900" />
            )}
          </div>
          <div className={`p-6 sm:p-10 flex flex-col ${
            banner.verticalAlignment === 'top'
              ? 'justify-start'
              : banner.verticalAlignment === 'bottom'
                ? 'justify-end'
                : 'justify-center'
          } gap-4 ${alignClass}`}>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-400/20 border border-emerald-300/30">
              <Sparkles className="w-3.5 h-3.5" />
              {liveBadge}
            </span>
            <p className="text-sm sm:text-base font-medium opacity-90">{subtitle}</p>
            <h1 className="text-2xl sm:text-4xl font-extrabold leading-tight">{heading}</h1>
            <div className="pt-2 flex flex-wrap gap-3">
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                onClick={handleDonate}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 font-bold shadow-lg transition-transform active:scale-95"
              >
                <HeartHandshake className="w-5 h-5" />
                {donateLabel}
              </a>
            </div>
          </div>
        </div>
      </section>
    );
  }

  // Minimal display style
  if (banner.displayStyle === 'minimal') {
    return (
      <section
        className="w-full py-10 px-4 border-b border-black/10"
        style={{ backgroundColor: section.backgroundColor, color: banner.textColor }}
      >
        <div className={`max-w-5xl mx-auto flex flex-col gap-4 ${alignClass}`}>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-white/15">
            <span className="w-2 h-2 rounded-full bg-emerald-300 animate-pulse" />
            {liveBadge}
          </span>
          <p className="text-sm sm:text-base font-semibold opacity-85">{subtitle}</p>
          <h1 className="text-3xl sm:text-5xl font-extrabold max-w-3xl">{heading}</h1>
          <div className="pt-2">
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              onClick={handleDonate}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 font-bold shadow-md transition"
            >
              <HeartHandshake className="w-5 h-5" />
              {donateLabel}
            </a>
          </div>
        </div>
      </section>
    );
  }

  const verticalAlignClass =
    banner.verticalAlignment === 'top'
      ? 'items-start'
      : banner.verticalAlignment === 'bottom'
        ? 'items-end'
        : 'items-center';

  // Overlay & Gradient full-width hero styles
  const mobileMinHeight = Math.min(banner.heightPx, 300);

  return (
    <section
      className={`relative w-full overflow-hidden flex ${verticalAlignClass} min-h-[var(--banner-mobile-h)] sm:min-h-[var(--banner-desktop-h)]`}
      style={{
        ['--banner-mobile-h' as string]: `${mobileMinHeight}px`,
        ['--banner-desktop-h' as string]: `${banner.heightPx}px`,
        backgroundColor: section.backgroundColor,
        color: banner.textColor,
      }}
    >
      {banner.imageUrl && (
        <img
          src={banner.imageUrl}
          alt={heading}
          className={`absolute inset-0 w-full h-full ${objectFit} ${objectPosition}`}
          style={{ filter: `brightness(${banner.brightness}%)` }}
        />
      )}

      {/* Overlay / Gradient scrim */}
      <div
        className="absolute inset-0"
        style={{
          background:
            banner.displayStyle === 'gradient'
              ? `linear-gradient(135deg, rgba(6,78,59,${Math.min(0.95, banner.overlayOpacity / 100 + 0.25)}) 0%, rgba(15,118,110,${banner.overlayOpacity / 100}) 100%)`
              : `rgba(0, 0, 0, ${banner.overlayOpacity / 100})`,
        }}
      />

      {!scheduleActive && isPreview && (
        <div className="absolute top-3 right-3 z-20 px-3 py-1 rounded-full bg-amber-500 text-stone-950 text-xs font-bold shadow">
          Scheduled Inactive (Preview Only)
        </div>
      )}

      <div className="relative z-10 w-full max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-14">
        <div className={`flex flex-col gap-3 sm:gap-4 ${alignClass}`}>
          <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-semibold bg-white/15 backdrop-blur-md border border-white/25 shadow-sm">
            <span className="w-2 h-2 rounded-full bg-emerald-300 animate-pulse" />
            {liveBadge}
          </span>

          <p className="text-sm sm:text-lg font-semibold opacity-95 drop-shadow-sm">
            {subtitle}
          </p>

          <h1 className="text-2xl sm:text-4xl md:text-5xl font-extrabold max-w-3xl drop-shadow-md">
            {heading}
          </h1>

          <div className="pt-1.5 flex flex-wrap items-center gap-3">
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              onClick={handleDonate}
              className="min-h-[48px] inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-amber-400 hover:bg-amber-300 text-stone-950 font-extrabold text-sm sm:text-base shadow-xl transition-transform active:scale-95 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-amber-200"
            >
              <HeartHandshake className="w-5 h-5" />
              {donateLabel}
            </a>
          </div>
        </div>
      </div>
    </section>
  );
};
