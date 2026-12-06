import React, { useState } from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  GripVertical,
  Minus,
  Palette,
  Plus,
  Power,
  ShieldCheck,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  AlignmentMode,
  CardStyleMode,
  FontSizeMode,
  NumberFormatMode,
  ProgressBarStyle,
  SectionKey,
  VerticalAlignmentMode,
  VerticalPaddingMode,
} from '../../types/tracker';

const FONT_SIZE_STEPS: FontSizeMode[] = ['xs', 'sm', 'md', 'lg', 'xl'];

interface PageLayoutManagerProps {
  onPreview: () => void;
}

export const PageLayoutManagerModule: React.FC<PageLayoutManagerProps> = ({ onPreview }) => {
  const { state, updateDraftSections, updateDraftSection } = useApp();
  const sections = state.draft.sections
    .slice()
    .sort((a, b) => a.sortOrder - b.sortOrder);

  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [expandedKey, setExpandedKey] = useState<SectionKey | null>(null);

  const moveSection = (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= sections.length) return;
    const copy = sections.slice();
    const [moved] = copy.splice(index, 1);
    copy.splice(targetIndex, 0, moved);
    updateDraftSections(copy);
  };

  const handleDrop = (dropIndex: number) => {
    if (dragIndex === null || dragIndex === dropIndex) {
      setDragIndex(null);
      return;
    }
    const copy = sections.slice();
    const [moved] = copy.splice(dragIndex, 1);
    copy.splice(dropIndex, 0, moved);
    updateDraftSections(copy);
    setDragIndex(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-700">
            VIEWER PAGE LAYOUT MANAGER
          </span>
          <h2 className="text-xl font-extrabold text-stone-900">
            Reorder, Activate & Customise Page Sections
          </h2>
          <p className="text-xs text-stone-500">
            Drag and drop sections or use Up/Down arrows to rearrange the public viewer page.
          </p>
        </div>

        <button
          type="button"
          onClick={onPreview}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold shadow-xs"
        >
          <Eye className="w-4 h-4" />
          Preview Before Publishing
        </button>
      </div>

      <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-3.5 flex items-center gap-2.5 text-xs text-emerald-900">
        <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" />
        <span>
          <strong>Data Safety Guarantee:</strong> Deactivating or hiding any section only hides it
          from the public viewer page. Contributor records, material budgets, and project data are
          never deleted.
        </span>
      </div>

      <div className="space-y-3">
        {sections.map((sec, idx) => {
          const isExpanded = expandedKey === sec.sectionKey;
          return (
            <div
              key={sec.sectionKey}
              draggable
              onDragStart={() => setDragIndex(idx)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => handleDrop(idx)}
              className={`bg-white rounded-2xl border transition ${
                dragIndex === idx
                  ? 'border-emerald-500 ring-2 ring-emerald-200'
                  : sec.isActive && sec.isVisible
                    ? 'border-stone-200'
                    : 'border-stone-200 bg-stone-50/70 opacity-80'
              }`}
            >
              <div className="p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className="cursor-grab active:cursor-grabbing p-1.5 rounded-lg bg-stone-100 text-stone-500 hover:text-stone-800"
                    title="Drag to reorder"
                  >
                    <GripVertical className="w-4 h-4" />
                  </div>
                  <span className="w-6 h-6 rounded-full bg-emerald-100 text-emerald-800 text-xs font-extrabold flex items-center justify-center shrink-0">
                    {idx + 1}
                  </span>
                  <div className="min-w-0">
                    <p className="font-bold text-sm text-stone-900 truncate">
                      {sec.titleEn}{' '}
                      <span className="font-normal text-stone-500 lang-ml">({sec.titleMl})</span>
                    </p>
                    <p className="text-[11px] text-stone-500">
                      Style: {sec.displayStyle} • Bg:{' '}
                      <span
                        className="inline-block w-2.5 h-2.5 rounded-full border border-stone-300 align-middle"
                        style={{ backgroundColor: sec.backgroundColor }}
                      />{' '}
                      {sec.backgroundColor}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => moveSection(idx, -1)}
                    disabled={idx === 0}
                    title="Move Up"
                    className="p-2 rounded-xl border border-stone-200 hover:bg-stone-100 disabled:opacity-30"
                  >
                    <ArrowUp className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveSection(idx, 1)}
                    disabled={idx === sections.length - 1}
                    title="Move Down"
                    className="p-2 rounded-xl border border-stone-200 hover:bg-stone-100 disabled:opacity-30"
                  >
                    <ArrowDown className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      updateDraftSection(sec.sectionKey, { isVisible: !sec.isVisible })
                    }
                    className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold border ${
                      sec.isVisible
                        ? 'bg-white border-stone-300 text-stone-700'
                        : 'bg-stone-200 border-stone-300 text-stone-600'
                    }`}
                  >
                    {sec.isVisible ? (
                      <>
                        <Eye className="w-3.5 h-3.5 text-emerald-600" /> Shown
                      </>
                    ) : (
                      <>
                        <EyeOff className="w-3.5 h-3.5" /> Hidden
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      updateDraftSection(sec.sectionKey, { isActive: !sec.isActive })
                    }
                    className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold ${
                      sec.isActive
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-red-100 text-red-700'
                    }`}
                  >
                    <Power className="w-3.5 h-3.5" />
                    {sec.isActive ? 'Active' : 'Deactivated'}
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setExpandedKey(isExpanded ? null : sec.sectionKey)
                    }
                    className="px-3 py-1.5 rounded-xl bg-stone-900 text-white text-xs font-bold"
                  >
                    {isExpanded ? 'Close' : 'Edit Section'}
                  </button>
                </div>
              </div>

              {isExpanded && (
                <div className="px-4 pb-4 pt-3 border-t border-stone-100 grid grid-cols-1 md:grid-cols-3 gap-3 bg-stone-50/60 rounded-b-2xl">
                  <div>
                    <label className="block text-xs font-bold text-stone-700 mb-1">
                      Section Title (Malayalam / English Mixed)
                    </label>
                    <input
                      value={sec.titleMl}
                      onChange={(e) =>
                        updateDraftSection(sec.sectionKey, {
                          titleMl: e.target.value,
                          titleEn: e.target.value,
                        })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm bg-white lang-ml"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-stone-700 mb-1">
                      Text Size ({sec.fontSize.toUpperCase()})
                    </label>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        aria-label={`Decrease ${sec.titleEn} size`}
                        onClick={() => {
                          const i = FONT_SIZE_STEPS.indexOf(sec.fontSize);
                          if (i > 0) {
                            updateDraftSection(sec.sectionKey, {
                              fontSize: FONT_SIZE_STEPS[i - 1],
                            });
                          }
                        }}
                        disabled={FONT_SIZE_STEPS.indexOf(sec.fontSize) <= 0}
                        className="p-2 rounded-xl border border-stone-300 bg-white hover:bg-stone-100 disabled:opacity-40"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <select
                        value={sec.fontSize}
                        onChange={(e) =>
                          updateDraftSection(sec.sectionKey, {
                            fontSize: e.target.value as FontSizeMode,
                          })
                        }
                        className="flex-1 px-2.5 py-2 rounded-xl border border-stone-300 text-xs font-bold bg-white"
                      >
                        <option value="xs">Extra Small (XS)</option>
                        <option value="sm">Small (S)</option>
                        <option value="md">Medium (M)</option>
                        <option value="lg">Large (L)</option>
                        <option value="xl">Extra Large (XL)</option>
                      </select>
                      <button
                        type="button"
                        aria-label={`Increase ${sec.titleEn} size`}
                        onClick={() => {
                          const i = FONT_SIZE_STEPS.indexOf(sec.fontSize);
                          if (i < FONT_SIZE_STEPS.length - 1) {
                            updateDraftSection(sec.sectionKey, {
                              fontSize: FONT_SIZE_STEPS[i + 1],
                            });
                          }
                        }}
                        disabled={
                          FONT_SIZE_STEPS.indexOf(sec.fontSize) >= FONT_SIZE_STEPS.length - 1
                        }
                        className="p-2 rounded-xl border border-stone-300 bg-white hover:bg-stone-100 disabled:opacity-40"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-stone-700 mb-1">
                      Horizontal Alignment
                    </label>
                    <div className="grid grid-cols-3 gap-1">
                      {(
                        [
                          ['left', 'Left', AlignLeft],
                          ['center', 'Center', AlignCenter],
                          ['right', 'Right', AlignRight],
                        ] as const
                      ).map(([al, label, Icon]) => (
                        <button
                          key={al}
                          type="button"
                          onClick={() =>
                            updateDraftSection(sec.sectionKey, { headingAlignment: al })
                          }
                          className={`flex items-center justify-center gap-1 py-2 rounded-xl border text-xs font-bold ${
                            sec.headingAlignment === al
                              ? 'bg-emerald-700 text-white border-emerald-700'
                              : 'bg-white text-stone-700 border-stone-300'
                          }`}
                        >
                          <Icon className="w-3.5 h-3.5" />
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-stone-700 mb-1">
                      Vertical Position (Up / Down)
                    </label>
                    <div className="grid grid-cols-3 gap-1">
                      {(
                        [
                          ['top', 'Up'],
                          ['center', 'Middle'],
                          ['bottom', 'Down'],
                        ] as ReadonlyArray<readonly [VerticalAlignmentMode, string]>
                      ).map(([vAlign, label]) => (
                        <button
                          key={vAlign}
                          type="button"
                          onClick={() =>
                            updateDraftSection(sec.sectionKey, { verticalAlign: vAlign })
                          }
                          className={`py-2 rounded-xl border text-xs font-bold ${
                            (sec.verticalAlign ?? 'center') === vAlign
                              ? 'bg-emerald-700 text-white border-emerald-700'
                              : 'bg-white text-stone-700 border-stone-300'
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-stone-700 mb-1">
                      Vertical Spacing
                    </label>
                    <select
                      value={sec.verticalPadding ?? 'normal'}
                      onChange={(e) =>
                        updateDraftSection(sec.sectionKey, {
                          verticalPadding: e.target.value as VerticalPaddingMode,
                        })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm bg-white"
                    >
                      <option value="compact">Compact (Tight)</option>
                      <option value="normal">Normal</option>
                      <option value="spacious">Spacious (Tall)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-stone-700 mb-1">
                      Display Style
                    </label>
                    <select
                      value={sec.displayStyle}
                      onChange={(e) =>
                        updateDraftSection(sec.sectionKey, { displayStyle: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm bg-white"
                    >
                      <option value="standard">Standard</option>
                      <option value="highlight">Highlight Card</option>
                      <option value="carousel">Carousel</option>
                      <option value="cards">Cards Grid</option>
                      <option value="list">List View</option>
                      <option value="table">Summary Table</option>
                      <option value="cta">Action Banner</option>
                      <option value="minimal">Minimal</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-stone-700 mb-1">
                      Background Colour
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={sec.backgroundColor}
                        onChange={(e) =>
                          updateDraftSection(sec.sectionKey, {
                            backgroundColor: e.target.value,
                          })
                        }
                        className="w-10 h-9 rounded-lg border border-stone-300 cursor-pointer"
                      />
                      <input
                        type="text"
                        value={sec.backgroundColor}
                        onChange={(e) =>
                          updateDraftSection(sec.sectionKey, {
                            backgroundColor: e.target.value,
                          })
                        }
                        className="flex-1 px-2.5 py-2 rounded-xl border border-stone-300 text-xs font-mono bg-white"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-stone-700 mb-1">
                      Text Colour
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={sec.textColor}
                        onChange={(e) =>
                          updateDraftSection(sec.sectionKey, {
                            textColor: e.target.value,
                          })
                        }
                        className="w-10 h-9 rounded-lg border border-stone-300 cursor-pointer"
                      />
                      <input
                        type="text"
                        value={sec.textColor}
                        onChange={(e) =>
                          updateDraftSection(sec.sectionKey, {
                            textColor: e.target.value,
                          })
                        }
                        className="flex-1 px-2.5 py-2 rounded-xl border border-stone-300 text-xs font-mono bg-white"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-stone-700 mb-1">
                      {sec.sectionKey === 'footer'
                        ? 'Footer Address Text'
                        : 'Extra Text / Subtitle (Optional)'}
                    </label>
                    <input
                      value={sec.descriptionMl}
                      onChange={(e) =>
                        updateDraftSection(sec.sectionKey, {
                          descriptionMl: e.target.value,
                          descriptionEn: e.target.value,
                        })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm bg-white lang-ml"
                    />
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const SectionVisibilityModule: React.FC = () => {
  const { state, updateDraftSection } = useApp();
  const sections = state.draft.sections.slice().sort((a, b) => a.sortOrder - b.sortOrder);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-extrabold text-stone-900">Section Visibility Controls</h2>
        <p className="text-xs text-stone-500">
          Quickly activate/deactivate sections and toggle visibility of financial amounts, contributor names, and budgets per section.
        </p>
      </div>

      <div className="bg-white rounded-2xl border border-stone-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="bg-stone-50 border-b border-stone-200 text-stone-600">
                <th className="py-3 px-4 font-bold">Section</th>
                <th className="py-3 px-3 font-bold text-center">Active</th>
                <th className="py-3 px-3 font-bold text-center">Show</th>
                <th className="py-3 px-3 font-bold text-center">Amounts</th>
                <th className="py-3 px-3 font-bold text-center">Names</th>
                <th className="py-3 px-3 font-bold text-center">Budgets</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {sections.map((sec) => (
                <tr key={sec.sectionKey} className="hover:bg-stone-50">
                  <td className="py-3 px-4">
                    <p className="font-bold text-stone-900">{sec.titleEn}</p>
                    <p className="text-xs text-stone-500 lang-ml">{sec.titleMl}</p>
                  </td>
                  <td className="py-3 px-3 text-center">
                    <input
                      type="checkbox"
                      checked={sec.isActive}
                      onChange={(e) =>
                        updateDraftSection(sec.sectionKey, { isActive: e.target.checked })
                      }
                      className="w-4 h-4 accent-emerald-700"
                    />
                  </td>
                  <td className="py-3 px-3 text-center">
                    <input
                      type="checkbox"
                      checked={sec.isVisible}
                      onChange={(e) =>
                        updateDraftSection(sec.sectionKey, { isVisible: e.target.checked })
                      }
                      className="w-4 h-4 accent-emerald-700"
                    />
                  </td>
                  <td className="py-3 px-3 text-center">
                    <input
                      type="checkbox"
                      checked={sec.showFinancialAmounts}
                      onChange={(e) =>
                        updateDraftSection(sec.sectionKey, {
                          showFinancialAmounts: e.target.checked,
                        })
                      }
                      className="w-4 h-4 accent-emerald-700"
                    />
                  </td>
                  <td className="py-3 px-3 text-center">
                    <input
                      type="checkbox"
                      checked={sec.showContributorNames}
                      onChange={(e) =>
                        updateDraftSection(sec.sectionKey, {
                          showContributorNames: e.target.checked,
                        })
                      }
                      className="w-4 h-4 accent-emerald-700"
                    />
                  </td>
                  <td className="py-3 px-3 text-center">
                    <input
                      type="checkbox"
                      checked={sec.showEstimatedBudgets}
                      onChange={(e) =>
                        updateDraftSection(sec.sectionKey, {
                          showEstimatedBudgets: e.target.checked,
                        })
                      }
                      className="w-4 h-4 accent-emerald-700"
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export const DisplayCustomisationModule: React.FC = () => {
  const { state, updateDraftSettings, updateDraftSection } = useApp();
  const settings = state.draft.settings;
  const sections = state.draft.sections.slice().sort((a, b) => a.sortOrder - b.sortOrder);
  const [selectedKey, setSelectedKey] = useState<SectionKey>('collection_progress');
  const currentSec =
    sections.find((s) => s.sectionKey === selectedKey) ?? sections[0];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-extrabold text-stone-900">Advanced Display Customisation</h2>
        <p className="text-xs text-stone-500">
          Configure global viewer number formats, progress bars, privacy visibility, and individual section styles.
        </p>
      </div>

      {/* Global Viewer Display Defaults */}
      <div className="bg-white rounded-2xl p-5 border border-stone-200 space-y-4">
        <h3 className="font-extrabold text-sm text-stone-900 flex items-center gap-2">
          <Palette className="w-4 h-4 text-emerald-700" />
          Global Viewer Display Settings
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">
              Number Display Format
            </label>
            <select
              value={settings.numberFormat}
              onChange={(e) =>
                updateDraftSettings({ numberFormat: e.target.value as NumberFormatMode })
              }
              className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
            >
              <option value="indian">Indian Format (₹1,50,000)</option>
              <option value="standard">Standard Format (₹150,000)</option>
              <option value="compact">Compact (₹1.5 ലക്ഷം / ₹1.5L)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">
              Progress Bar Style
            </label>
            <select
              value={settings.progressBarStyle}
              onChange={(e) =>
                updateDraftSettings({
                  progressBarStyle: e.target.value as ProgressBarStyle,
                })
              }
              className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
            >
              <option value="gradient">Emerald Gradient</option>
              <option value="striped">Animated Striped</option>
              <option value="rounded">Classic Rounded</option>
              <option value="minimal">Minimal Flat</option>
            </select>
          </div>

          <div className="flex flex-col justify-center gap-2 text-xs font-semibold">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.showFinancialAmounts}
                onChange={(e) =>
                  updateDraftSettings({ showFinancialAmounts: e.target.checked })
                }
                className="accent-emerald-700"
              />
              Show Financial Amounts Globally
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.showContributorNames}
                onChange={(e) =>
                  updateDraftSettings({ showContributorNames: e.target.checked })
                }
                className="accent-emerald-700"
              />
              Show Contributor Names Globally
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.showEstimatedBudgets}
                onChange={(e) =>
                  updateDraftSettings({ showEstimatedBudgets: e.target.checked })
                }
                className="accent-emerald-700"
              />
              Show Estimated Budgets Globally
            </label>
          </div>
        </div>
      </div>

      {/* Individual Section Settings */}
      <div className="bg-white rounded-2xl p-5 border border-stone-200 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-extrabold text-sm text-stone-900">
            Per-Section Typography, Colours & Card Styling
          </h3>
          <select
            value={selectedKey}
            onChange={(e) => setSelectedKey(e.target.value as SectionKey)}
            className="px-3 py-2 rounded-xl border border-stone-300 text-xs font-bold bg-stone-50"
          >
            {sections.map((s) => (
              <option key={s.sectionKey} value={s.sectionKey}>
                {s.titleEn} ({s.titleMl})
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="sm:col-span-2 lg:col-span-3">
            <label className="block text-xs font-bold text-stone-700 mb-1">
              Section Title (Malayalam / English Mixed)
            </label>
            <input
              value={currentSec.titleMl}
              onChange={(e) =>
                updateDraftSection(currentSec.sectionKey, {
                  titleMl: e.target.value,
                  titleEn: e.target.value,
                })
              }
              className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm lang-ml"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">
              Background Colour
            </label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={currentSec.backgroundColor}
                onChange={(e) =>
                  updateDraftSection(currentSec.sectionKey, {
                    backgroundColor: e.target.value,
                  })
                }
                className="w-10 h-9 rounded-lg border border-stone-300"
              />
              <input
                value={currentSec.backgroundColor}
                onChange={(e) =>
                  updateDraftSection(currentSec.sectionKey, {
                    backgroundColor: e.target.value,
                  })
                }
                className="flex-1 px-2.5 py-2 rounded-xl border border-stone-300 text-xs font-mono"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">Text Colour</label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={currentSec.textColor}
                onChange={(e) =>
                  updateDraftSection(currentSec.sectionKey, { textColor: e.target.value })
                }
                className="w-10 h-9 rounded-lg border border-stone-300"
              />
              <input
                value={currentSec.textColor}
                onChange={(e) =>
                  updateDraftSection(currentSec.sectionKey, { textColor: e.target.value })
                }
                className="flex-1 px-2.5 py-2 rounded-xl border border-stone-300 text-xs font-mono"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">
              Font Size ({currentSec.fontSize.toUpperCase()})
            </label>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                aria-label="Decrease section font size"
                onClick={() => {
                  const i = FONT_SIZE_STEPS.indexOf(currentSec.fontSize);
                  if (i > 0) {
                    updateDraftSection(currentSec.sectionKey, {
                      fontSize: FONT_SIZE_STEPS[i - 1],
                    });
                  }
                }}
                disabled={FONT_SIZE_STEPS.indexOf(currentSec.fontSize) <= 0}
                className="p-2 rounded-xl border border-stone-300 bg-white hover:bg-stone-100 disabled:opacity-40"
              >
                <Minus className="w-4 h-4" />
              </button>
              <select
                value={currentSec.fontSize}
                onChange={(e) =>
                  updateDraftSection(currentSec.sectionKey, {
                    fontSize: e.target.value as FontSizeMode,
                  })
                }
                className="flex-1 px-3 py-2 rounded-xl border border-stone-300 text-sm"
              >
                <option value="xs">Extra Small</option>
                <option value="sm">Small</option>
                <option value="md">Medium (Default)</option>
                <option value="lg">Large</option>
                <option value="xl">Extra Large</option>
              </select>
              <button
                type="button"
                aria-label="Increase section font size"
                onClick={() => {
                  const i = FONT_SIZE_STEPS.indexOf(currentSec.fontSize);
                  if (i < FONT_SIZE_STEPS.length - 1) {
                    updateDraftSection(currentSec.sectionKey, {
                      fontSize: FONT_SIZE_STEPS[i + 1],
                    });
                  }
                }}
                disabled={
                  FONT_SIZE_STEPS.indexOf(currentSec.fontSize) >= FONT_SIZE_STEPS.length - 1
                }
                className="p-2 rounded-xl border border-stone-300 bg-white hover:bg-stone-100 disabled:opacity-40"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">
              Horizontal Alignment
            </label>
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  ['left', 'Left', AlignLeft],
                  ['center', 'Center', AlignCenter],
                  ['right', 'Right', AlignRight],
                ] as const
              ).map(([al, label, Icon]) => (
                <button
                  key={al}
                  type="button"
                  onClick={() =>
                    updateDraftSection(currentSec.sectionKey, {
                      headingAlignment: al as AlignmentMode,
                    })
                  }
                  className={`flex items-center justify-center gap-1 py-2 rounded-xl border text-xs font-bold ${
                    currentSec.headingAlignment === al
                      ? 'bg-emerald-700 text-white border-emerald-700'
                      : 'bg-white text-stone-700 border-stone-300'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">
              Vertical Alignment (Up / Down)
            </label>
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  ['top', 'Up'],
                  ['center', 'Middle'],
                  ['bottom', 'Down'],
                ] as ReadonlyArray<readonly [VerticalAlignmentMode, string]>
              ).map(([vAlign, label]) => (
                <button
                  key={vAlign}
                  type="button"
                  onClick={() =>
                    updateDraftSection(currentSec.sectionKey, { verticalAlign: vAlign })
                  }
                  className={`py-2 rounded-xl border text-xs font-bold ${
                    (currentSec.verticalAlign ?? 'center') === vAlign
                      ? 'bg-emerald-700 text-white border-emerald-700'
                      : 'bg-white text-stone-700 border-stone-300'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">
              Section Spacing (Up & Down Padding)
            </label>
            <select
              value={currentSec.verticalPadding ?? 'normal'}
              onChange={(e) =>
                updateDraftSection(currentSec.sectionKey, {
                  verticalPadding: e.target.value as VerticalPaddingMode,
                })
              }
              className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
            >
              <option value="compact">Compact</option>
              <option value="normal">Normal (Default)</option>
              <option value="spacious">Spacious</option>
            </select>
          </div>

          <div className="sm:col-span-2 lg:col-span-3">
            <label className="block text-xs font-bold text-stone-700 mb-1">
              {currentSec.sectionKey === 'footer'
                ? 'Footer Address Text'
                : 'Extra Section Description (Optional)'}
            </label>
            <input
              value={currentSec.descriptionMl}
              onChange={(e) =>
                updateDraftSection(currentSec.sectionKey, {
                  descriptionMl: e.target.value,
                  descriptionEn: e.target.value,
                })
              }
              className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm lang-ml"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">Card Style</label>
            <select
              value={currentSec.cardStyle}
              onChange={(e) =>
                updateDraftSection(currentSec.sectionKey, {
                  cardStyle: e.target.value as CardStyleMode,
                })
              }
              className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
            >
              <option value="elevated">Elevated Shadow</option>
              <option value="outlined">Crisp Outlined</option>
              <option value="soft">Soft Emerald Tint</option>
              <option value="flat">Flat Minimal</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">
              Section Number Format
            </label>
            <select
              value={currentSec.numberFormat}
              onChange={(e) =>
                updateDraftSection(currentSec.sectionKey, {
                  numberFormat: e.target.value as 'inherit' | NumberFormatMode,
                })
              }
              className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
            >
              <option value="inherit">Inherit Global Setting</option>
              <option value="indian">Indian (₹1,50,000)</option>
              <option value="standard">Standard (₹150,000)</option>
              <option value="compact">Compact (₹1.5L)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">
              Section Progress Bar
            </label>
            <select
              value={currentSec.progressBarStyle}
              onChange={(e) =>
                updateDraftSection(currentSec.sectionKey, {
                  progressBarStyle: e.target.value as 'inherit' | ProgressBarStyle,
                })
              }
              className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
            >
              <option value="inherit">Inherit Global Setting</option>
              <option value="gradient">Gradient</option>
              <option value="striped">Striped</option>
              <option value="rounded">Rounded</option>
              <option value="minimal">Minimal</option>
            </select>
          </div>
        </div>
      </div>
    </div>
  );
};
