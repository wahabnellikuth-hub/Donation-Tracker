import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Coins,
  Home,
  Layers,
  Package,
  Sparkles,
  Truck,
  Wrench,
  Zap,
} from 'lucide-react';
import {
  CarouselSettings,
  Language,
  MaterialCategory,
  NumberFormatMode,
  ProgressBarStyle,
  ViewerSectionConfig,
  ViewerTranslation,
} from '../../types/tracker';
import {
  calcPercentage,
  formatCurrency,
  formatLastUpdated,
  formatQuantity,
  roundQuantity,
} from '../../utils/formatters';
import { ProgressBar } from './ProgressBar';

interface MaterialsCarouselSectionProps {
  categories: MaterialCategory[];
  carousel: CarouselSettings;
  section: ViewerSectionConfig;
  translations: Record<string, ViewerTranslation>;
  lang: Language;
  numberFormat: NumberFormatMode;
  progressBarStyle: ProgressBarStyle;
  showFinancialAmounts: boolean;
  showEstimatedBudgets: boolean;
}

function getCategoryIcon(icon: string) {
  switch (icon) {
    case 'layers':
      return Layers;
    case 'wrench':
      return Wrench;
    case 'truck':
      return Truck;
    case 'home':
      return Home;
    case 'zap':
      return Zap;
    case 'coins':
      return Coins;
    default:
      return Package;
  }
}

export const MaterialsCarouselSection: React.FC<MaterialsCarouselSectionProps> = ({
  categories,
  carousel,
  section,
  translations,
  lang,
  numberFormat,
  progressBarStyle,
  showFinancialAmounts,
  showEstimatedBudgets,
}) => {
  const activeCategories = useMemo(
    () =>
      categories
        .filter((c) => c.isActive)
        .slice()
        .sort((a, b) => a.displayOrder - b.displayOrder),
    [categories]
  );

  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const touchStartX = useRef<number | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);

  const t = (key: string, ml: string, en: string) => {
    const entry = translations[key];
    if (!entry) return lang === 'ml' ? ml : en;
    return lang === 'ml' ? entry.textMl : entry.textEn;
  };

  useEffect(() => {
    if (activeIndex >= activeCategories.length) {
      setActiveIndex(0);
    }
  }, [activeCategories.length, activeIndex]);

  // Automatic scrolling timer (default 2000ms wait time)
  useEffect(() => {
    if (
      !carousel.autoScroll ||
      carousel.navigationMode === 'manual' ||
      isPaused ||
      activeCategories.length <= 1
    ) {
      return;
    }

    const interval = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % activeCategories.length);
    }, Math.max(800, carousel.waitTimeMs || 2000));

    return () => window.clearInterval(interval);
  }, [
    activeCategories.length,
    carousel.autoScroll,
    carousel.navigationMode,
    carousel.waitTimeMs,
    isPaused,
  ]);

  // Scroll horizontal container smoothly when activeIndex changes
  useEffect(() => {
    const container = trackRef.current;
    if (!container || activeCategories.length === 0) return;
    const child = container.children[activeIndex] as HTMLElement | undefined;
    if (child) {
      container.scrollTo({
        left: child.offsetLeft,
        behavior: 'smooth',
      });
    }
  }, [activeIndex, activeCategories.length]);

  const handleNext = () => {
    if (activeCategories.length === 0) return;
    setActiveIndex((prev) => (prev + 1) % activeCategories.length);
  };

  const handlePrev = () => {
    if (activeCategories.length === 0) return;
    setActiveIndex((prev) => (prev - 1 + activeCategories.length) % activeCategories.length);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    setIsPaused(true);
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current !== null) {
      const diff = touchStartX.current - e.changedTouches[0].clientX;
      if (Math.abs(diff) > 40) {
        if (diff > 0) handleNext();
        else handlePrev();
      }
    }
    touchStartX.current = null;
    window.setTimeout(() => setIsPaused(false), 3000);
  };

  const titleSizeClass =
    carousel.titleSize === 'sm'
      ? 'text-base'
      : carousel.titleSize === 'xl'
        ? 'text-xl sm:text-2xl'
        : carousel.titleSize === 'lg'
          ? 'text-lg sm:text-xl'
          : 'text-base sm:text-lg';

  const cardWidthClass =
    carousel.cardsVisible === 1
      ? 'w-full sm:w-full'
      : carousel.cardsVisible === 2
        ? 'w-[86%] sm:w-[calc(50%-0.5rem)]'
        : carousel.cardsVisible === 4
          ? 'w-[82%] sm:w-[calc(50%-0.5rem)] lg:w-[calc(25%-0.75rem)]'
          : 'w-[84%] sm:w-[calc(50%-0.5rem)] lg:w-[calc(33.333%-0.7rem)]';

  const showManualArrows = carousel.navigationMode !== 'auto' && activeCategories.length > 1;

  const cardBorderClass =
    section.cardStyle === 'outlined'
      ? 'border-2 border-stone-200 shadow-none'
      : section.cardStyle === 'flat'
        ? 'border border-stone-100 shadow-none'
        : section.cardStyle === 'soft'
          ? 'border border-emerald-100 shadow-sm'
          : 'border border-stone-200/80 shadow-md';

  if (activeCategories.length === 0) {
    return null;
  }

  return (
    <div
      className="relative"
      role="region"
      aria-roledescription="carousel"
      aria-label={lang === 'ml' ? 'നിർമ്മാണ സാമഗ്രികൾ' : 'Construction Materials'}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      {/* Carousel controls */}
      {showManualArrows && (
        <div className="flex items-center justify-between mb-3.5">
          <div className="flex items-center gap-1.5 text-xs opacity-80">
            {carousel.autoScroll && carousel.navigationMode !== 'manual' && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-600/10 text-emerald-700 font-semibold">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-ping" />
                {t('auto_scrolling_badge', 'സ്വയം നീങ്ങുന്നു', 'Auto-scrolling')}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Previous material category"
              className="w-11 h-11 flex items-center justify-center rounded-full border border-stone-300/80 bg-white/95 text-stone-800 hover:bg-emerald-50 active:scale-95 shadow-sm transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={handleNext}
              aria-label="Next material category"
              className="w-11 h-11 flex items-center justify-center rounded-full border border-stone-300/80 bg-white/95 text-stone-800 hover:bg-emerald-50 active:scale-95 shadow-sm transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </div>
      )}

      {/* Horizontal swipe track */}
      <div
        ref={trackRef}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        className="flex gap-4 overflow-x-auto snap-x snap-mandatory no-scrollbar pb-2"
        style={{
          scrollBehavior: 'smooth',
          transitionDuration: `${carousel.transitionDurationMs}ms`,
        }}
      >
        {activeCategories.map((cat, idx) => {
          const Icon = getCategoryIcon(cat.icon);
          const pct = calcPercentage(cat.collectedQty, cat.targetQty);
          const isQtyCompleted = cat.targetQty > 0 && cat.collectedQty >= cat.targetQty;
          const isBudgetCovered =
            cat.estimatedBudget > 0 && cat.collectedAmount >= cat.estimatedBudget;
          const isCompleted = isQtyCompleted || isBudgetCovered;
          const displayPct = isCompleted ? 100 : pct;
          const remainingQty = Math.max(0, roundQuantity(cat.targetQty - cat.collectedQty));
          const unit = lang === 'ml' ? cat.unitMl : cat.unitEn;
          const isHighlighted = idx === activeIndex;

          return (
            <article
              key={cat.id}
              data-completed={isCompleted ? 'true' : 'false'}
              className={`snap-start shrink-0 ${cardWidthClass} relative rounded-2xl p-5 overflow-hidden transition-all ${
                isCompleted
                  ? 'border-2 border-amber-300 shadow-xl shadow-emerald-600/20 text-white'
                  : `${cardBorderClass} ${isHighlighted ? 'ring-2 ring-emerald-500/40' : ''}`
              }`}
              style={{
                background: isCompleted
                  ? 'linear-gradient(135deg, #059669 0%, #0d9488 52%, #0284c7 100%)'
                  : undefined,
                backgroundColor: isCompleted ? undefined : carousel.cardBgColor || '#ffffff',
                color: isCompleted ? '#ffffff' : carousel.cardTextColor || '#1c1917',
                transitionDuration: `${carousel.transitionDurationMs}ms`,
              }}
            >
              {isCompleted && (
                <div className="absolute top-0 inset-x-0 h-1.5 bg-gradient-to-r from-amber-300 via-rose-300 to-cyan-200" />
              )}

              <div className="flex items-start justify-between gap-3 mb-4">
                <div className="flex items-center gap-3">
                  <div
                    className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
                      isCompleted
                        ? 'bg-white/20 text-amber-200 ring-1 ring-white/30 shadow-sm'
                        : 'bg-emerald-600/10 text-emerald-700'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className={`font-bold leading-snug ${titleSizeClass}`}>
                      {lang === 'ml' ? cat.nameMl : cat.nameEn}
                    </h3>
                    {carousel.showUnitPrice &&
                      showFinancialAmounts &&
                      cat.hasUnitPrice !== false &&
                      cat.unitPrice > 0 && (
                        <p className={`text-xs mt-0.5 ${isCompleted ? 'text-white/85' : 'opacity-75'}`}>
                          {formatCurrency(cat.unitPrice, numberFormat, lang)} / {unit}
                        </p>
                      )}
                  </div>
                </div>

                {isCompleted ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-extrabold bg-amber-300 text-stone-950 shadow-sm shrink-0">
                    <Sparkles className="w-3.5 h-3.5" />
                    {t('completed_badge', 'പൂർത്തിയായി', 'Completed')}
                  </span>
                ) : (
                  carousel.showPercentage && (
                    <span className="px-2.5 py-1 rounded-full text-xs font-extrabold bg-emerald-600/15 text-emerald-800 shrink-0">
                      {displayPct}%
                    </span>
                  )
                )}
              </div>

              {carousel.showProgressBar && (
                <div className="mb-4">
                  <ProgressBar
                    percentage={displayPct}
                    styleType={progressBarStyle}
                    heightClass="h-3"
                    completed={isCompleted}
                  />
                </div>
              )}

              <div
                className={`grid grid-cols-3 gap-2 text-center py-3 px-2 rounded-xl mb-3 ${
                  isCompleted ? 'bg-white/15 border border-white/20' : 'bg-black/[0.03]'
                }`}
              >
                {carousel.showTargetQty && (
                  <div>
                    <p className={`text-xs ${isCompleted ? 'text-white/85' : 'opacity-75'}`}>
                      {t('target_qty_label', 'ആകെ ആവശ്യം', 'Required')}
                    </p>
                    <p className="font-bold text-sm sm:text-base mt-0.5">
                      {formatQuantity(cat.targetQty, numberFormat)}{' '}
                      <span className="text-xs font-medium opacity-85 block sm:inline">
                        {unit}
                      </span>
                    </p>
                  </div>
                )}

                {carousel.showCollectedQty && (
                  <div>
                    <p className={`text-xs ${isCompleted ? 'text-white/85' : 'opacity-75'}`}>
                      {t('collected_qty_label', 'ലഭിച്ചത്', 'Received')}
                    </p>
                    <p
                      className={`font-bold text-sm sm:text-base mt-0.5 ${
                        isCompleted ? 'text-amber-200' : 'text-emerald-700'
                      }`}
                    >
                      {formatQuantity(cat.collectedQty, numberFormat)}{' '}
                      <span className="text-xs font-medium opacity-85 block sm:inline">
                        {unit}
                      </span>
                    </p>
                  </div>
                )}

                {carousel.showRemainingQty && (
                  <div>
                    <p className={`text-xs ${isCompleted ? 'text-white/85' : 'opacity-75'}`}>
                      {t('remaining_qty_label', 'ഇനി വേണ്ടത്', 'Needed')}
                    </p>
                    {isCompleted ? (
                      <p className="font-extrabold text-xs sm:text-sm text-emerald-100 mt-1 inline-flex items-center justify-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5 text-amber-300" />
                        100%
                      </p>
                    ) : (
                      <p className="font-bold text-sm sm:text-base text-amber-700 mt-0.5">
                        {formatQuantity(remainingQty, numberFormat)}{' '}
                        <span className="text-xs font-medium opacity-80 block sm:inline">
                          {unit}
                        </span>
                      </p>
                    )}
                  </div>
                )}
              </div>

              {carousel.showEstimatedBudget &&
                showFinancialAmounts &&
                showEstimatedBudgets &&
                cat.estimatedBudget > 0 && (
                  <div
                    className={`flex items-center justify-between text-xs pt-2 border-t ${
                      isCompleted ? 'border-white/20' : 'border-black/10'
                    }`}
                  >
                    <span className={isCompleted ? 'text-white/85' : 'opacity-75'}>
                      {isCompleted
                        ? t('budget_covered_label', 'ബജറ്റ് പൂർണ്ണമായി ലഭിച്ചു', 'Budget Fully Covered')
                        : t('estimated_budget_label', 'കണക്കാക്കിയ തുക', 'Estimated Budget')}
                    </span>
                    <span className={`font-bold ${isCompleted ? 'text-amber-200' : ''}`}>
                      {formatCurrency(cat.estimatedBudget, numberFormat, lang)}
                    </span>
                  </div>
                )}

              {carousel.showLastUpdated && (
                <div
                  className={`flex items-center gap-1.5 text-xs mt-2.5 ${
                    isCompleted ? 'text-white/85' : 'opacity-70'
                  }`}
                >
                  <Clock className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {t('last_updated_label', 'അവസാനമായി പുതുക്കിയത്', 'Last Updated')}:{' '}
                    {formatLastUpdated(cat.updatedAt, lang)}
                  </span>
                </div>
              )}
            </article>
          );
        })}
      </div>

      {/* Pagination dots */}
      {activeCategories.length > 1 && (
        <div className="flex items-center justify-center gap-1 mt-3">
          {activeCategories.map((cat, idx) => (
            <button
              key={cat.id}
              type="button"
              aria-label={`Go to ${cat.nameEn}`}
              onClick={() => setActiveIndex(idx)}
              className="p-2 flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 rounded-full"
            >
              <span
                className={`h-2 rounded-full transition-all ${
                  idx === activeIndex ? 'w-7 bg-emerald-600' : 'w-2 bg-stone-300 hover:bg-stone-400'
                }`}
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
