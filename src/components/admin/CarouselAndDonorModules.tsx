import React from 'react';
import { ArrowDown, ArrowUp, Sliders, Users } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { CarouselSettings, DonorDisplaySettings, FontSizeMode } from '../../types/tracker';

export const CarouselSettingsModule: React.FC = () => {
  const { state, updateDraftSettings, upsertCategory, reorderCategories } = useApp();
  const carousel = state.draft.settings.carouselSettings;
  const sortedCategories = state.categories
    .slice()
    .sort((a, b) => a.displayOrder - b.displayOrder);

  const updateCarousel = (patch: Partial<CarouselSettings>) => {
    updateDraftSettings({
      carouselSettings: { ...carousel, ...patch },
    });
  };

  const moveCat = (idx: number, dir: -1 | 1) => {
    const next = idx + dir;
    if (next < 0 || next >= sortedCategories.length) return;
    const copy = sortedCategories.slice();
    const [item] = copy.splice(idx, 1);
    copy.splice(next, 0, item);
    reorderCategories(copy.map((c) => c.id));
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-extrabold text-stone-900">
          Live Material Carousel Settings
        </h2>
        <p className="text-xs text-stone-500">
          Configure automatic scrolling, wait timing (default 2 seconds), card counts, colours,
          category order, and visible material fields.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl p-5 border border-stone-200 space-y-4">
          <h3 className="font-extrabold text-sm text-stone-900 flex items-center gap-2">
            <Sliders className="w-4 h-4 text-emerald-700" />
            Motion, Timing & Layout
          </h3>

          <label className="flex items-center justify-between p-3 rounded-xl bg-stone-50 border border-stone-200 cursor-pointer">
            <span className="text-xs font-bold text-stone-800">
              Activate Automatic Scrolling
            </span>
            <input
              type="checkbox"
              checked={carousel.autoScroll}
              onChange={(e) => updateCarousel({ autoScroll: e.target.checked })}
              className="w-4 h-4 accent-emerald-700"
            />
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">
                Wait Time Between Categories (ms)
              </label>
              <input
                type="number"
                min={800}
                max={15000}
                step={200}
                value={carousel.waitTimeMs}
                onChange={(e) => updateCarousel({ waitTimeMs: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
              />
              <p className="text-[11px] text-stone-500 mt-1">Default: 2000ms (2 seconds)</p>
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">
                Transition Duration (ms)
              </label>
              <input
                type="number"
                min={200}
                max={2000}
                step={50}
                value={carousel.transitionDurationMs}
                onChange={(e) =>
                  updateCarousel({ transitionDurationMs: Number(e.target.value) })
                }
                className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">
                Navigation Mode
              </label>
              <select
                value={carousel.navigationMode}
                onChange={(e) =>
                  updateCarousel({
                    navigationMode: e.target.value as CarouselSettings['navigationMode'],
                  })
                }
                className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
              >
                <option value="both">Automatic + Manual Arrows & Swipe</option>
                <option value="auto">Automatic Only (+ Mobile Swipe)</option>
                <option value="manual">Manual Arrows & Mobile Swipe Only</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">
                Cards Visible (Desktop)
              </label>
              <select
                value={carousel.cardsVisible}
                onChange={(e) =>
                  updateCarousel({ cardsVisible: Number(e.target.value) as 1 | 2 | 3 | 4 })
                }
                className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
              >
                <option value={1}>1 Card</option>
                <option value={2}>2 Cards</option>
                <option value={3}>3 Cards</option>
                <option value={4}>4 Cards</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">
                Card Background Colour
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={carousel.cardBgColor}
                  onChange={(e) => updateCarousel({ cardBgColor: e.target.value })}
                  className="w-10 h-9 rounded-lg border border-stone-300"
                />
                <input
                  value={carousel.cardBgColor}
                  onChange={(e) => updateCarousel({ cardBgColor: e.target.value })}
                  className="flex-1 px-2.5 py-2 rounded-xl border border-stone-300 text-xs font-mono"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">
                Card Text Colour
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={carousel.cardTextColor}
                  onChange={(e) => updateCarousel({ cardTextColor: e.target.value })}
                  className="w-10 h-9 rounded-lg border border-stone-300"
                />
                <input
                  value={carousel.cardTextColor}
                  onChange={(e) => updateCarousel({ cardTextColor: e.target.value })}
                  className="flex-1 px-2.5 py-2 rounded-xl border border-stone-300 text-xs font-mono"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">
                Category Title Size
              </label>
              <select
                value={carousel.titleSize}
                onChange={(e) =>
                  updateCarousel({ titleSize: e.target.value as FontSizeMode })
                }
                className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
              >
                <option value="sm">Small</option>
                <option value="md">Medium</option>
                <option value="lg">Large</option>
                <option value="xl">Extra Large</option>
              </select>
            </div>
          </div>

          <div className="pt-3 border-t border-stone-200">
            <p className="text-xs font-extrabold text-stone-800 mb-2.5">
              Visible Information on Each Material Card
            </p>
            <div className="grid grid-cols-2 gap-2 text-xs font-semibold">
              {(
                [
                  ['showTargetQty', 'Target Quantity'],
                  ['showCollectedQty', 'Collected Quantity'],
                  ['showRemainingQty', 'Remaining Quantity'],
                  ['showEstimatedBudget', 'Estimated Budget'],
                  ['showPercentage', 'Completion % Badge'],
                  ['showUnitPrice', 'Unit Price'],
                  ['showProgressBar', 'Progress Bar'],
                  ['showLastUpdated', 'Last Updated Time'],
                ] as const
              ).map(([field, label]) => (
                <label key={field} className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={carousel[field]}
                    onChange={(e) => updateCarousel({ [field]: e.target.checked })}
                    className="accent-emerald-700"
                  />
                  {label}
                </label>
              ))}
            </div>
          </div>
        </div>

        {/* Category Display Order & Activation */}
        <div className="bg-white rounded-2xl p-5 border border-stone-200 space-y-4">
          <h3 className="font-extrabold text-sm text-stone-900">
            Category Display Order & Active Status
          </h3>
          <div className="space-y-2">
            {sortedCategories.map((cat, idx) => (
              <div
                key={cat.id}
                className="p-3 rounded-xl border border-stone-200 flex items-center justify-between gap-2"
              >
                <div>
                  <p className="text-sm font-bold text-stone-900">
                    {cat.nameEn}{' '}
                    <span className="text-stone-500 font-normal lang-ml">({cat.nameMl})</span>
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => moveCat(idx, -1)}
                    disabled={idx === 0}
                    className="p-1.5 rounded-lg border border-stone-200 disabled:opacity-30"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveCat(idx, 1)}
                    disabled={idx === sortedCategories.length - 1}
                    className="p-1.5 rounded-lg border border-stone-200 disabled:opacity-30"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => upsertCategory({ ...cat, isActive: !cat.isActive })}
                    className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                      cat.isActive
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-stone-200 text-stone-600'
                    }`}
                  >
                    {cat.isActive ? 'Active' : 'Hidden'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export const DonorSettingsModule: React.FC = () => {
  const { state, updateDraftSettings } = useApp();
  const donor = state.draft.settings.donorSettings;

  const updateDonor = (patch: Partial<DonorDisplaySettings>) => {
    updateDraftSettings({
      donorSettings: { ...donor, ...patch },
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-extrabold text-stone-900">Donor List Display Settings</h2>
        <p className="text-xs text-stone-500">
          Control how contributor records appear on the public website without modifying or deleting
          original database records.
        </p>
      </div>

      <div className="bg-white rounded-2xl p-6 border border-stone-200 space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {(
            [
              ['showNames', 'Show Donor Names (otherwise shows Well-wisher / അഭ്യുദയകാംക്ഷി)'],
              ['showQuantities', 'Show Contribution Quantities'],
              ['showAmounts', 'Show Monetary Values per Donor (₹) on Public Page'],
              ['showDonorTotal', 'Show Donors Total toward Total Collected Amount on Public Page'],
              ['showAnonymous', 'Include Anonymous Contributors in List'],
              ['showViewAll', 'Show "View All Contributors" Button & Modal'],
            ] as const
          ).map(([field, label]) => (
            <label
              key={field}
              className="flex items-center justify-between p-3.5 rounded-xl border border-stone-200 bg-stone-50/70 cursor-pointer"
            >
              <span className="text-xs font-bold text-stone-800 pr-2">{label}</span>
              <input
                type="checkbox"
                checked={field === 'showDonorTotal' ? donor.showDonorTotal !== false : donor[field]}
                onChange={(e) => updateDonor({ [field]: e.target.checked })}
                className="w-4 h-4 accent-emerald-700 shrink-0"
              />
            </label>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-stone-200">
          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1.5">
              Contributor Sort Order
            </label>
            <select
              value={donor.sortBy}
              onChange={(e) =>
                updateDonor({ sortBy: e.target.value as DonorDisplaySettings['sortBy'] })
              }
              className="w-full px-3 py-2.5 rounded-xl border border-stone-300 text-sm"
            >
              <option value="latest">Latest Contributions First</option>
              <option value="highest">Highest Contributions First</option>
              <option value="alphabetical">Alphabetically (A–Z)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1.5">
              Maximum Donors Shown Initially
            </label>
            <input
              type="number"
              min={1}
              max={100}
              value={donor.maxDisplayCount}
              onChange={(e) => updateDonor({ maxDisplayCount: Number(e.target.value) })}
              className="w-full px-3 py-2.5 rounded-xl border border-stone-300 text-sm"
            />
          </div>
        </div>

        <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 flex items-center gap-3 text-xs text-emerald-900">
          <Users className="w-4 h-4 text-emerald-700 shrink-0" />
          <span>
            Currently {state.contributors.filter((c) => c.isVerified).length} verified contributors
            in database. Public page will display up to {donor.maxDisplayCount} sorted by{' '}
            <strong>{donor.sortBy}</strong>.
          </span>
        </div>
      </div>
    </div>
  );
};
