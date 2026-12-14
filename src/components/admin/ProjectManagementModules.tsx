import React, { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Download,
  Pencil,
  Plus,
  Save,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Contributor, MaterialCategory, ProjectInfo } from '../../types/tracker';
import {
  getCustomDonationsTotal,
  getEffectiveCategories,
  getEffectiveContributorAmount,
} from '../../utils/collectionSync';
import {
  buildCategoryWiseReportCsv,
  buildContributorsCsv,
  downloadCsvFile,
} from '../../utils/exportCsv';
import {
  calcPercentage,
  formatCurrency,
  formatFractionLabel,
  formatQuantity,
  parseQuantityInput,
  roundQuantity,
} from '../../utils/formatters';

function formatEditableQuantity(value: number): string {
  const safe = roundQuantity(value);
  if (safe === 0) return '0';
  const whole = Math.floor(safe);
  const frac = roundQuantity(safe - whole);
  const fracLabel = formatFractionLabel(frac);
  if (fracLabel) {
    return whole === 0 ? fracLabel : `${whole} ${fracLabel}`;
  }
  return String(safe);
}

interface QuantityFieldProps {
  label: string;
  value: number;
  onChange: (nextQty: number) => void;
  allowHalf?: boolean;
  unitLabel?: string;
}

const QuantityField: React.FC<QuantityFieldProps> = ({
  label,
  value,
  onChange,
  allowHalf = true,
  unitLabel = '',
}) => {
  const [draft, setDraft] = useState<string>(() => formatEditableQuantity(value));

  useEffect(() => {
    const parsed = parseQuantityInput(draft);
    if (parsed === null || Math.abs(parsed - roundQuantity(value)) > 0.001) {
      setDraft(formatEditableQuantity(value));
    }
  }, [value]);

  const commitValue = (next: number) => {
    const rounded = roundQuantity(next);
    setDraft(formatEditableQuantity(rounded));
    onChange(rounded);
  };

  return (
    <div>
      <label className="block text-xs font-bold text-stone-700 mb-1">{label}</label>
      <input
        type="text"
        inputMode="decimal"
        aria-label={label}
        value={draft}
        placeholder={allowHalf ? 'e.g. 1/4, 1/2, 3/4, 1 1/2, or 5' : 'e.g. 1, 5, 10'}
        onChange={(e) => {
          const nextRaw = e.target.value;
          setDraft(nextRaw);
          const parsed = parseQuantityInput(nextRaw);
          if (parsed !== null) {
            onChange(allowHalf ? parsed : Math.round(parsed));
          }
        }}
        onBlur={() => {
          const parsed = parseQuantityInput(draft);
          if (parsed === null) {
            setDraft(formatEditableQuantity(value));
          } else {
            commitValue(allowHalf ? parsed : Math.round(parsed));
          }
        }}
        className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm font-semibold"
      />
      {allowHalf ? (
        <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
          {(
            [
              [0.25, '1/4'],
              [0.5, '1/2'],
              [0.75, '3/4'],
            ] as const
          ).map(([fracVal, fracLabel]) => (
            <button
              key={fracLabel}
              type="button"
              aria-label={`Set ${label} to ${fracLabel}`}
              onClick={() => commitValue(fracVal)}
              className={`px-2 py-0.5 rounded-md text-[11px] font-bold border transition ${
                Math.abs(value - fracVal) < 0.001
                  ? 'bg-emerald-700 text-white border-emerald-700'
                  : 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
              }`}
            >
              {fracLabel}
            </button>
          ))}
          <button
            type="button"
            aria-label={`Add 1/4 to ${label}`}
            onClick={() => commitValue(value + 0.25)}
            className="px-2 py-0.5 rounded-md text-[11px] font-bold border bg-stone-50 text-stone-700 border-stone-200 hover:bg-stone-100"
          >
            + 1/4
          </button>
          <button
            type="button"
            aria-label={`Add 1/2 to ${label}`}
            onClick={() => commitValue(value + 0.5)}
            className="px-2 py-0.5 rounded-md text-[11px] font-bold border bg-stone-50 text-stone-700 border-stone-200 hover:bg-stone-100"
          >
            + 1/2
          </button>
          <button
            type="button"
            aria-label={`Subtract 1/4 from ${label}`}
            disabled={value <= 0}
            onClick={() => commitValue(Math.max(0, value - 0.25))}
            className="px-2 py-0.5 rounded-md text-[11px] font-bold border bg-stone-50 text-stone-700 border-stone-200 hover:bg-stone-100 disabled:opacity-40"
          >
            - 1/4
          </button>
          <button
            type="button"
            aria-label={`Subtract 1/2 from ${label}`}
            disabled={value <= 0}
            onClick={() => commitValue(Math.max(0, value - 0.5))}
            className="px-2 py-0.5 rounded-md text-[11px] font-bold border bg-stone-50 text-stone-700 border-stone-200 hover:bg-stone-100 disabled:opacity-40"
          >
            - 1/2
          </button>
          {value > 0 && (
            <span className="text-[11px] font-medium text-stone-500 ml-auto">
              = {formatQuantity(value, 'indian')} {unitLabel}
            </span>
          )}
        </div>
      ) : (
        <p className="text-[11px] text-stone-500 mt-1">Whole numbers enabled for this category.</p>
      )}
    </div>
  );
};

const UNIT_PRESETS = [
  'ലോഡ് (Load)',
  'കിലോ (Kg)',
  'ചാക്ക് (Bag)',
  'എണ്ണം (Per Unit)',
  'ച.അടി (Sq.Ft)',
  'സെറ്റ് (Set)',
  'ടിപ്പർ (Tipper)',
  'യൂണിറ്റ് (Unit)',
];

export const ProjectInfoModule: React.FC = () => {
  const { state, updateProjectInfo } = useApp();
  const [form, setForm] = useState<ProjectInfo>(state.projectInfo);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateProjectInfo(form);
  };

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="bg-white rounded-2xl p-6 border border-stone-200 space-y-5">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-extrabold text-stone-900">Project Information</h2>
            <p className="text-xs text-stone-500">
              Manage project title, target amount, location, and organizer contact details in
              Malayalam, English, or mixed text.
            </p>
          </div>
          <button
            type="submit"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold shadow-xs"
          >
            <Save className="w-4 h-4" />
            Save Project Info
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">
              Project Title (Malayalam / English Mixed)
            </label>
            <input
              type="text"
              value={form.titleMl}
              onChange={(e) =>
                setForm({ ...form, titleMl: e.target.value, titleEn: e.target.value })
              }
              className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm lang-ml"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">
              Main Heading (Malayalam / English Mixed)
            </label>
            <input
              type="text"
              value={form.headingMl}
              onChange={(e) =>
                setForm({ ...form, headingMl: e.target.value, headingEn: e.target.value })
              }
              className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm lang-ml"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">
              Location (Malayalam / English Mixed)
            </label>
            <input
              type="text"
              value={form.locationMl}
              onChange={(e) =>
                setForm({ ...form, locationMl: e.target.value, locationEn: e.target.value })
              }
              className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm lang-ml"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">
              Committee / Organizer Name (Malayalam / English Mixed)
            </label>
            <input
              type="text"
              value={form.organizerNameMl}
              onChange={(e) =>
                setForm({
                  ...form,
                  organizerNameMl: e.target.value,
                  organizerNameEn: e.target.value,
                })
              }
              className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm lang-ml"
            />
          </div>
        </div>

        <div className="pt-4 border-t border-stone-200 grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">
              Overall Target Amount (₹)
            </label>
            <input
              type="number"
              min={0}
              value={form.targetAmount}
              onChange={(e) => setForm({ ...form, targetAmount: Number(e.target.value) })}
              className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm font-bold"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">
              Organizer Phone
            </label>
            <input
              type="text"
              value={form.organizerPhone}
              onChange={(e) => setForm({ ...form, organizerPhone: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
            />
          </div>
        </div>
      </div>
    </form>
  );
};

export const MaterialCategoriesModule: React.FC = () => {
  const { state, upsertCategory, deleteCategory, reorderCategories } = useApp();
  const effectiveMap = new Map(
    getEffectiveCategories(state.categories, state.contributors).map((c) => [c.id, c])
  );
  const sorted = state.categories.slice().sort((a, b) => a.displayOrder - b.displayOrder);

  const [editing, setEditing] = useState<MaterialCategory | null>(null);

  const startNew = () => {
    setEditing({
      id: `cat-${Date.now()}`,
      slug: `item-${Date.now()}`,
      nameMl: '',
      nameEn: '',
      unitMl: 'ലോഡ് (Load)',
      unitEn: 'ലോഡ് (Load)',
      targetQty: 10,
      collectedQty: 0,
      allowHalf: true,
      hasUnitPrice: false,
      unitPrice: 0,
      estimatedBudget: 0,
      collectedAmount: 0,
      displayOrder: sorted.length + 1,
      isActive: true,
      icon: 'package',
      updatedAt: new Date().toISOString(),
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    await upsertCategory({
      ...editing,
      nameEn: editing.nameMl,
      unitEn: editing.unitMl,
      unitPrice: editing.hasUnitPrice === false ? 0 : editing.unitPrice,
    });
    setEditing(null);
  };

  const move = (idx: number, dir: -1 | 1) => {
    const nextIdx = idx + dir;
    if (nextIdx < 0 || nextIdx >= sorted.length) return;
    const copy = sorted.slice();
    const [item] = copy.splice(idx, 1);
    copy.splice(nextIdx, 0, item);
    reorderCategories(copy.map((c) => c.id));
  };

  const adjustCollectedQty = async (cat: MaterialCategory, delta: number) => {
    const nextQty = Math.max(0, roundQuantity(cat.collectedQty + delta));
    const nextAmount =
      cat.hasUnitPrice !== false && cat.unitPrice > 0
        ? Math.round(nextQty * cat.unitPrice)
        : cat.collectedAmount;
    await upsertCategory({
      ...cat,
      collectedQty: nextQty,
      collectedAmount: nextAmount,
    });
  };

  const handleExportCategories = () => {
    const csv = buildCategoryWiseReportCsv(state.categories, state.contributors);
    const dateTag = new Date().toISOString().slice(0, 10);
    downloadCsvFile(`categories-contributors-${dateTag}.csv`, csv);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-extrabold text-stone-900">Material Categories</h2>
          <p className="text-xs text-stone-500">
            Add materials by Load, Kg, Bag, or Per Unit. Individual unit price is optional—ideal
            for bricks, M-sand, or load-based donations.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExportCategories}
            aria-label="Export categories and contributors"
            className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-white hover:bg-stone-50 border border-stone-300 text-stone-800 text-xs font-bold"
          >
            <Download className="w-4 h-4" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={startNew}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold"
          >
            <Plus className="w-4 h-4" />
            Add Material Category
          </button>
        </div>
      </div>

      {editing && (
        <form
          onSubmit={handleSave}
          className="bg-white rounded-2xl p-5 border-2 border-emerald-500 space-y-4 shadow-md"
        >
          <h3 className="font-bold text-sm text-stone-900">
            {editing.nameMl ? `Edit ${editing.nameMl}` : 'New Material Category'}
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">
                Category Name (Malayalam / English Mixed)
              </label>
              <input
                required
                placeholder="e.g. ചെങ്കല്ല് / Bricks or സിമന്റ് (Cement)"
                value={editing.nameMl}
                onChange={(e) =>
                  setEditing({ ...editing, nameMl: e.target.value, nameEn: e.target.value })
                }
                className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm lang-ml"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">
                Unit (Load / Kg / Bag / Per Unit / Custom)
              </label>
              <input
                required
                list="unit-presets"
                placeholder="e.g. ലോഡ് (Load), കിലോ (Kg), എണ്ണം"
                value={editing.unitMl}
                onChange={(e) =>
                  setEditing({ ...editing, unitMl: e.target.value, unitEn: e.target.value })
                }
                className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm lang-ml"
              />
              <datalist id="unit-presets">
                {UNIT_PRESETS.map((u) => (
                  <option key={u} value={u} />
                ))}
              </datalist>
              <div className="flex flex-wrap gap-1 mt-1.5">
                {['ലോഡ് (Load)', 'കിലോ (Kg)', 'ചാക്ക് (Bag)', 'എണ്ണം (Unit)'].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() =>
                      setEditing({ ...editing, unitMl: preset, unitEn: preset })
                    }
                    className={`px-2 py-0.5 rounded-md text-[11px] font-semibold border ${
                      editing.unitMl === preset
                        ? 'bg-emerald-700 text-white border-emerald-700'
                        : 'bg-stone-50 text-stone-700 border-stone-200 hover:bg-stone-100'
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">Icon</label>
              <select
                value={editing.icon}
                onChange={(e) => setEditing({ ...editing, icon: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
              >
                <option value="layers">Layers (Cement)</option>
                <option value="wrench">Wrench (Steel)</option>
                <option value="brick">Blocks (Bricks)</option>
                <option value="truck">Truck (Load / Sand / Aggregate)</option>
                <option value="home">Home (Roofing / Timber)</option>
                <option value="zap">Zap (Electrical / Plumbing)</option>
                <option value="coins">Coins (Cash Fund)</option>
                <option value="package">Package (General)</option>
              </select>
            </div>

            <QuantityField
              label={`Needed / Target Qty (${editing.unitMl || 'Unit'})`}
              value={editing.targetQty}
              allowHalf={editing.allowHalf !== false}
              unitLabel={editing.unitMl || ''}
              onChange={(targetQty) =>
                setEditing({
                  ...editing,
                  targetQty,
                  estimatedBudget:
                    editing.hasUnitPrice !== false && editing.unitPrice > 0
                      ? Math.round(targetQty * editing.unitPrice)
                      : editing.estimatedBudget,
                })
              }
            />

            <QuantityField
              label={`Collected Qty (${editing.unitMl || 'Unit'})`}
              value={editing.collectedQty}
              allowHalf={editing.allowHalf !== false}
              unitLabel={editing.unitMl || ''}
              onChange={(collectedQty) =>
                setEditing({
                  ...editing,
                  collectedQty,
                  collectedAmount:
                    editing.hasUnitPrice !== false && editing.unitPrice > 0
                      ? Math.round(collectedQty * editing.unitPrice)
                      : editing.collectedAmount,
                })
              }
            />

            <div className="flex flex-col justify-center gap-2">
              <label className="inline-flex items-center gap-2 text-xs font-bold text-stone-800 cursor-pointer p-2.5 rounded-xl bg-emerald-50/70 border border-emerald-200">
                <input
                  type="checkbox"
                  checked={editing.allowHalf !== false}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      allowHalf: e.target.checked,
                    })
                  }
                  className="w-4 h-4 accent-emerald-700"
                />
                Allow 1/4, 1/2, 3/4 Fractions (e.g. 1/4, 1/2, 3/4 {editing.unitMl || 'unit'})
              </label>
              <label className="inline-flex items-center gap-2 text-xs font-bold text-stone-800 cursor-pointer p-2.5 rounded-xl bg-stone-50 border border-stone-200">
                <input
                  type="checkbox"
                  checked={editing.hasUnitPrice !== false}
                  onChange={(e) => {
                    const enabled = e.target.checked;
                    setEditing({
                      ...editing,
                      hasUnitPrice: enabled,
                      unitPrice: enabled ? editing.unitPrice : 0,
                    });
                  }}
                  className="w-4 h-4 accent-emerald-700"
                />
                Has Individual Unit Price (per {editing.unitMl || 'unit'})
              </label>
            </div>

            {editing.hasUnitPrice !== false && (
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  Unit Price (₹ per {editing.unitMl || 'unit'})
                </label>
                <input
                  type="number"
                  min={0}
                  value={editing.unitPrice}
                  onChange={(e) => {
                    const unitPrice = Number(e.target.value);
                    setEditing({
                      ...editing,
                      unitPrice,
                      estimatedBudget: editing.targetQty * unitPrice,
                      collectedAmount: editing.collectedQty * unitPrice,
                    });
                  }}
                  className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">
                Estimated Total Budget (₹ — optional)
              </label>
              <input
                type="number"
                min={0}
                value={editing.estimatedBudget}
                onChange={(e) =>
                  setEditing({ ...editing, estimatedBudget: Number(e.target.value) })
                }
                className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">
                Collected Amount (₹ — optional)
              </label>
              <input
                type="number"
                min={0}
                value={editing.collectedAmount}
                onChange={(e) =>
                  setEditing({ ...editing, collectedAmount: Number(e.target.value) })
                }
                className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="px-4 py-2 rounded-xl border border-stone-300 text-xs font-bold text-stone-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-emerald-700 text-white text-xs font-bold"
            >
              Save Category
            </button>
          </div>
        </form>
      )}

      <div className="bg-white rounded-2xl border border-stone-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-stone-50 border-b border-stone-200 text-xs text-stone-600">
                <th className="py-3 px-4 font-bold">Order</th>
                <th className="py-3 px-4 font-bold">Category</th>
                <th className="py-3 px-4 font-bold">Progress</th>
                <th className="py-3 px-4 font-bold">Budget / Unit Price</th>
                <th className="py-3 px-4 font-bold">Status</th>
                <th className="py-3 px-4 font-bold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {sorted.map((cat, idx) => {
                const displayCat = effectiveMap.get(cat.id) ?? cat;
                return (
                <tr key={cat.id} className="hover:bg-stone-50">
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => move(idx, -1)}
                        disabled={idx === 0}
                        className="p-1 rounded hover:bg-stone-200 disabled:opacity-30"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => move(idx, 1)}
                        disabled={idx === sorted.length - 1}
                        className="p-1 rounded hover:bg-stone-200 disabled:opacity-30"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    <p className="font-bold text-stone-900 lang-ml">{cat.nameMl}</p>
                  </td>
                  <td className="py-3 px-4">
                    <p className="font-semibold">
                      {formatQuantity(displayCat.collectedQty, 'indian')} /{' '}
                      {formatQuantity(displayCat.targetQty, 'indian')} {cat.unitMl}
                    </p>
                    <div className="flex flex-wrap items-center gap-1.5 mt-1">
                      <span className="text-xs text-emerald-700 font-bold mr-1">
                        {calcPercentage(displayCat.collectedQty, displayCat.targetQty)}%
                      </span>
                      {cat.allowHalf !== false && (
                        <>
                          <button
                            type="button"
                            aria-label={`Add 1/4 to ${cat.nameMl}`}
                            onClick={() => adjustCollectedQty(cat, 0.25)}
                            className="px-2 py-0.5 rounded-md bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 text-[11px] font-bold"
                          >
                            + 1/4
                          </button>
                          <button
                            type="button"
                            aria-label={`Add 1/2 to ${cat.nameMl}`}
                            onClick={() => adjustCollectedQty(cat, 0.5)}
                            className="px-2 py-0.5 rounded-md bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 text-[11px] font-bold"
                          >
                            + 1/2
                          </button>
                          <button
                            type="button"
                            aria-label={`Add 3/4 to ${cat.nameMl}`}
                            onClick={() => adjustCollectedQty(cat, 0.75)}
                            className="px-2 py-0.5 rounded-md bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 text-[11px] font-bold"
                          >
                            + 3/4
                          </button>
                          <button
                            type="button"
                            aria-label={`Subtract 1/4 from ${cat.nameMl}`}
                            disabled={cat.collectedQty < 0.25}
                            onClick={() => adjustCollectedQty(cat, -0.25)}
                            className="px-2 py-0.5 rounded-md bg-stone-50 hover:bg-stone-100 border border-stone-200 text-stone-700 text-[11px] font-bold disabled:opacity-35"
                          >
                            - 1/4
                          </button>
                          <button
                            type="button"
                            aria-label={`Subtract 1/2 from ${cat.nameMl}`}
                            disabled={cat.collectedQty < 0.5}
                            onClick={() => adjustCollectedQty(cat, -0.5)}
                            className="px-2 py-0.5 rounded-md bg-stone-50 hover:bg-stone-100 border border-stone-200 text-stone-700 text-[11px] font-bold disabled:opacity-35"
                          >
                            - 1/2
                          </button>
                        </>
                      )}
                      <button
                        type="button"
                        aria-label={`Add 1 to ${cat.nameMl}`}
                        onClick={() => adjustCollectedQty(cat, 1)}
                        className="px-2 py-0.5 rounded-md bg-stone-50 hover:bg-stone-100 border border-stone-200 text-stone-700 text-[11px] font-bold"
                      >
                        + 1
                      </button>
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    {displayCat.collectedAmount > 0 || displayCat.estimatedBudget > 0 ? (
                      <>
                        <p className="font-bold text-emerald-700">
                          {formatCurrency(displayCat.collectedAmount, 'indian', 'en')}
                        </p>
                        <p className="text-xs text-stone-500">
                          Est: {formatCurrency(displayCat.estimatedBudget, 'indian', 'en')}
                        </p>
                      </>
                    ) : (
                      <span className="text-xs text-stone-500">Qty only (No unit price)</span>
                    )}
                  </td>
                  <td className="py-3 px-4">
                    <button
                      type="button"
                      onClick={() => upsertCategory({ ...cat, isActive: !cat.isActive })}
                      className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                        cat.isActive
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-stone-200 text-stone-600'
                      }`}
                    >
                      {cat.isActive ? 'Active' : 'Inactive'}
                    </button>
                  </td>
                  <td className="py-3 px-4 text-right space-x-2">
                    <button
                      type="button"
                      onClick={() => setEditing(cat)}
                      className="text-xs font-bold text-emerald-700 hover:underline"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteCategory(cat.id)}
                      className="text-xs font-bold text-red-600 hover:underline"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export const ContributorsModule: React.FC = () => {
  const { state, upsertContributor, deleteContributor } = useApp();
  const catMap = new Map(state.categories.map((c) => [c.id, c]));

  const [editing, setEditing] = useState<Contributor | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [paidFilter, setPaidFilter] = useState<'all' | 'paid' | 'offered'>('all');
  const [togglingPaidId, setTogglingPaidId] = useState<string | null>(null);

  const startNew = () => {
    setEditing({
      id: `con-${Date.now()}`,
      categoryId: state.categories[0]?.id ?? '',
      contributorName: '',
      isAnonymous: false,
      quantity: 1,
      amount: 0,
      noteMl: '',
      noteEn: '',
      contributedAt: new Date().toISOString(),
      isVerified: true,
      isPaid: false,
      createdAt: new Date().toISOString(),
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    await upsertContributor({
      ...editing,
      noteEn: editing.noteMl,
    });
    setEditing(null);
  };

  const handleConfirmDelete = async (id: string) => {
    setDeletingId(id);
    try {
      await deleteContributor(id);
      if (editing?.id === id) {
        setEditing(null);
      }
      setConfirmDeleteId(null);
    } finally {
      setDeletingId(null);
    }
  };

  const handleTogglePaid = async (contributor: Contributor) => {
    setTogglingPaidId(contributor.id);
    try {
      await upsertContributor({
        ...contributor,
        isPaid: !contributor.isPaid,
      });
    } finally {
      setTogglingPaidId(null);
    }
  };

  const filteredContributors = state.contributors.filter((c) => {
    if (categoryFilter === 'custom' && c.categoryId) return false;
    if (categoryFilter !== 'all' && categoryFilter !== 'custom' && c.categoryId !== categoryFilter) {
      return false;
    }
    if (paidFilter === 'paid' && !c.isPaid) return false;
    if (paidFilter === 'offered' && c.isPaid) return false;
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    const cat = c.categoryId ? catMap.get(c.categoryId) : undefined;
    return (
      c.contributorName.toLowerCase().includes(q) ||
      c.noteMl.toLowerCase().includes(q) ||
      (cat?.nameMl.toLowerCase().includes(q) ?? 'custom donation'.includes(q))
    );
  });

  const selectedCat = editing && editing.categoryId ? catMap.get(editing.categoryId) : undefined;
  const verifiedContributorsTotal = state.contributors
    .filter((c) => c.isVerified)
    .reduce(
      (sum, c) =>
        sum + getEffectiveContributorAmount(c, c.categoryId ? catMap.get(c.categoryId) : undefined),
      0
    );
  const overallCollectedTotal =
    getEffectiveCategories(state.categories, state.contributors)
      .filter((c) => c.isActive)
      .reduce((sum, c) => sum + c.collectedAmount, 0) +
    getCustomDonationsTotal(state.contributors);

  const handleExportContributors = () => {
    const csv = buildContributorsCsv(filteredContributors, state.categories);
    const dateTag = new Date().toISOString().slice(0, 10);
    downloadCsvFile(`contributors-${dateTag}.csv`, csv);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-extrabold text-stone-900">
            Contributors ({state.contributors.length})
          </h2>
          <p className="text-xs text-stone-500">
            Add, edit, or remove contributors. Verified donations automatically update the category
            collecting list and total collection.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExportContributors}
            className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-white hover:bg-stone-50 border border-stone-300 text-stone-800 text-xs font-bold shadow-xs"
          >
            <Download className="w-4 h-4" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={startNew}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold shadow-xs"
          >
            <Plus className="w-4 h-4" />
            Add Contributor
          </button>
        </div>
      </div>

      {/* Live Donor Contribution -> Total Collection Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold text-emerald-900">From Recorded Donors</p>
            <p className="text-[11px] text-emerald-700">
              {state.contributors.filter((c) => c.isVerified).length} verified •{' '}
              {state.contributors.filter((c) => c.isPaid).length} paid
            </p>
          </div>
          <p className="text-xl font-extrabold text-emerald-800 tabular-nums">
            {formatCurrency(verifiedContributorsTotal, 'indian', 'en')}
          </p>
        </div>
        <div className="bg-white border border-stone-200 rounded-2xl p-4 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold text-stone-700">Total Collected (All Categories)</p>
            <p className="text-[11px] text-stone-500">
              Shown in Collection Progress & Public Page
            </p>
          </div>
          <p className="text-xl font-extrabold text-stone-900 tabular-nums">
            {formatCurrency(overallCollectedTotal, 'indian', 'en')}
          </p>
        </div>
      </div>

      {/* Search & Category Filter */}
      <div className="bg-white rounded-2xl p-3.5 border border-stone-200 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search contributor name, note, or material..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          aria-label="Filter contributors by category"
          className="px-3 py-2 rounded-xl border border-stone-300 text-sm bg-white"
        >
          <option value="all">All Categories</option>
          <option value="custom">Custom Donations (No Category)</option>
          {state.categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.nameMl}
            </option>
          ))}
        </select>
        <select
          value={paidFilter}
          onChange={(e) => setPaidFilter(e.target.value as 'all' | 'paid' | 'offered')}
          aria-label="Filter contributors by payment status"
          className="px-3 py-2 rounded-xl border border-stone-300 text-sm bg-white"
        >
          <option value="all">All Status</option>
          <option value="paid">Paid</option>
          <option value="offered">Offered (Unpaid)</option>
        </select>
      </div>

      {/* Add / Edit Contributor Modal */}
      {editing && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Edit Contributor"
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-end sm:items-center justify-center sm:p-4"
        >
          <form
            onSubmit={handleSave}
            className="bg-white rounded-t-3xl sm:rounded-2xl p-5 sm:p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto space-y-4 shadow-2xl border border-stone-200"
          >
            <div className="flex items-center justify-between border-b border-stone-100 pb-3">
              <h3 className="font-extrabold text-base text-stone-900">
                {state.contributors.some((c) => c.id === editing.id)
                  ? 'Edit Contributor'
                  : 'Add Contributor'}
              </h3>
              <button
                type="button"
                aria-label="Close contributor editor"
                onClick={() => setEditing(null)}
                className="p-2 rounded-full hover:bg-stone-100 text-stone-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  Donor Name (Malayalam / English)
                </label>
                <input
                  required
                  value={editing.contributorName}
                  onChange={(e) =>
                    setEditing({ ...editing, contributorName: e.target.value })
                  }
                  placeholder="Name in Malayalam or English"
                  className="w-full px-3 py-2.5 rounded-xl border border-stone-300 text-sm lang-ml"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">Category</label>
                <select
                  aria-label="Contributor Category"
                  value={editing.categoryId}
                  onChange={(e) => {
                    const nextCategoryId = e.target.value;
                    setEditing({
                      ...editing,
                      categoryId: nextCategoryId,
                      quantity: nextCategoryId ? (editing.quantity || 1) : 0,
                    });
                  }}
                  className="w-full px-3 py-2.5 rounded-xl border border-stone-300 text-sm"
                >
                  <option value="">Custom Donation (Not for any category)</option>
                  {state.categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.nameMl} ({c.unitMl})
                    </option>
                  ))}
                </select>
              </div>
              <QuantityField
                label={
                  selectedCat
                    ? `Quantity (${selectedCat.unitMl})`
                    : 'Quantity (Optional for Custom)'
                }
                value={editing.quantity}
                allowHalf={selectedCat?.allowHalf !== false}
                unitLabel={selectedCat?.unitMl ?? ''}
                onChange={(quantity) => setEditing({ ...editing, quantity })}
              />
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  Amount (₹ — optional for material loads)
                </label>
                <input
                  type="number"
                  min={0}
                  value={editing.amount}
                  onChange={(e) =>
                    setEditing({ ...editing, amount: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2.5 rounded-xl border border-stone-300 text-sm"
                />
                {selectedCat &&
                  selectedCat.hasUnitPrice !== false &&
                  selectedCat.unitPrice > 0 &&
                  editing.quantity > 0 && (
                    <div className="flex items-center justify-between gap-2 mt-1 text-[11px] text-stone-500">
                      <span>
                        {editing.amount === 0
                          ? `Auto-adds ${formatCurrency(Math.round(editing.quantity * selectedCat.unitPrice), 'indian', 'en')} to ${selectedCat.nameMl} & Total`
                          : `Est: ${formatCurrency(Math.round(editing.quantity * selectedCat.unitPrice), 'indian', 'en')}`}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setEditing({
                            ...editing,
                            amount: Math.round(editing.quantity * selectedCat.unitPrice),
                          })
                        }
                        className="font-bold text-emerald-700 hover:underline"
                      >
                        Apply est.
                      </button>
                    </div>
                  )}
              </div>
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  Note (Optional — Malayalam / English Mixed)
                </label>
                <input
                  value={editing.noteMl}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      noteMl: e.target.value,
                      noteEn: e.target.value,
                    })
                  }
                  placeholder="e.g. 2 Load Bricks / 50 ചാക്ക് സിമന്റ്"
                  className="w-full px-3 py-2.5 rounded-xl border border-stone-300 text-sm lang-ml"
                />
              </div>
            </div>

            <div className="rounded-xl border border-stone-200 bg-stone-50/70 p-3 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-bold text-stone-800">Payment Status</p>
                <p className="text-[11px] text-stone-500">
                  Tick if already paid while adding, or leave unticked if offered first.
                </p>
              </div>
              <label
                className={`inline-flex items-center gap-2 cursor-pointer px-3 py-1.5 rounded-xl border text-xs font-bold transition select-none ${
                  editing.isPaid
                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                    : 'bg-white text-stone-700 border-stone-300 hover:bg-emerald-50'
                }`}
              >
                <input
                  type="checkbox"
                  checked={Boolean(editing.isPaid)}
                  onChange={(e) =>
                    setEditing({ ...editing, isPaid: e.target.checked })
                  }
                  className="w-4 h-4 accent-emerald-600 rounded"
                />
                <span>{editing.isPaid ? 'Paid' : 'Mark as Paid'}</span>
              </label>
            </div>

            <div className="flex flex-wrap items-center gap-6 text-xs font-semibold pt-1">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editing.isAnonymous}
                  onChange={(e) =>
                    setEditing({ ...editing, isAnonymous: e.target.checked })
                  }
                />
                Anonymous Contributor
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editing.isVerified}
                  onChange={(e) =>
                    setEditing({ ...editing, isVerified: e.target.checked })
                  }
                />
                Verified (Visible on Public Site)
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-stone-100">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="px-4 py-2.5 rounded-xl border border-stone-300 text-xs font-bold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold"
              >
                Save Contributor
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Mobile Card List (no horizontal scrolling needed) */}
      <div className="sm:hidden space-y-3">
        {filteredContributors.map((c) => {
          const cat = catMap.get(c.categoryId);
          const effectiveAmount = getEffectiveContributorAmount(c, cat);
          const isConfirming = confirmDeleteId === c.id;
          return (
            <div
              key={c.id}
              className={`rounded-2xl p-4 border space-y-2.5 shadow-xs transition ${
                c.isPaid
                  ? 'bg-emerald-50/60 border-emerald-300 border-l-4 border-l-emerald-600'
                  : 'bg-white border-stone-200'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-bold text-stone-900 lang-ml">{c.contributorName}</p>
                  <p className="text-xs text-stone-600 mt-0.5 lang-ml">
                    {cat ? cat.nameMl : 'Custom Donation'}
                    {c.quantity > 0
                      ? ` • ${formatQuantity(c.quantity, 'indian')} ${cat?.unitMl ?? ''}`
                      : c.noteMl
                        ? ` • ${c.noteMl}`
                        : ''}
                  </p>
                </div>
                <div className="flex flex-col items-end gap-1.5 shrink-0">
                  {effectiveAmount > 0 && (
                    <span className="font-extrabold text-sm text-emerald-700">
                      {formatCurrency(effectiveAmount, 'indian', 'en')}
                    </span>
                  )}
                  <button
                    type="button"
                    disabled={togglingPaidId === c.id}
                    onClick={() => handleTogglePaid(c)}
                    aria-pressed={Boolean(c.isPaid)}
                    aria-label={
                      c.isPaid
                        ? `Paid: ${c.contributorName} (click to mark offered)`
                        : `Mark ${c.contributorName} as paid`
                    }
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border transition ${
                      c.isPaid
                        ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                        : 'bg-stone-50 text-stone-700 border-stone-300 hover:bg-emerald-50 hover:border-emerald-300'
                    }`}
                  >
                    <span
                      className={`w-3.5 h-3.5 rounded flex items-center justify-center border ${
                        c.isPaid
                          ? 'bg-white/20 border-white/60 text-white'
                          : 'bg-white border-stone-400 text-transparent'
                      }`}
                    >
                      <Check className="w-2.5 h-2.5 stroke-[3]" />
                    </span>
                    {c.isPaid ? 'Paid' : 'Mark Paid'}
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-stone-100">
                <button
                  type="button"
                  onClick={() => setEditing(c)}
                  className="flex-1 min-h-[38px] inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  Edit
                </button>

                {isConfirming ? (
                  <div className="flex-1 flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={deletingId === c.id}
                      onClick={() => handleConfirmDelete(c.id)}
                      className="flex-1 min-h-[38px] px-3 py-1.5 rounded-xl bg-red-600 text-white text-xs font-bold disabled:opacity-50"
                    >
                      {deletingId === c.id ? 'Removing...' : 'Confirm'}
                    </button>
                    <button
                      type="button"
                      disabled={deletingId === c.id}
                      onClick={() => setConfirmDeleteId(null)}
                      className="min-h-[38px] px-2.5 py-1.5 rounded-xl border border-stone-300 text-xs font-bold text-stone-700 disabled:opacity-50"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(c.id)}
                    className="flex-1 min-h-[38px] inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-bold"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Remove
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Tablet & Desktop Table */}
      <div className="hidden sm:block bg-white rounded-2xl border border-stone-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-stone-50 border-b border-stone-200 text-xs text-stone-600">
                <th className="py-3 px-4 font-bold">Contributor</th>
                <th className="py-3 px-4 font-bold">Category</th>
                <th className="py-3 px-4 font-bold">Qty</th>
                <th className="py-3 px-4 font-bold">Amount</th>
                <th className="py-3 px-4 font-bold text-center">Paid</th>
                <th className="py-3 px-4 font-bold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {filteredContributors.map((c) => {
                const cat = catMap.get(c.categoryId);
                const effectiveAmount = getEffectiveContributorAmount(c, cat);
                const isConfirming = confirmDeleteId === c.id;
                return (
                  <tr
                    key={c.id}
                    className={`transition ${
                      c.isPaid
                        ? 'bg-emerald-50/55 hover:bg-emerald-50'
                        : 'hover:bg-stone-50'
                    }`}
                  >
                    <td className="py-3 px-4">
                      <p className="font-bold text-stone-900 lang-ml">{c.contributorName}</p>
                      <div className="flex items-center gap-2 text-xs text-stone-500 mt-0.5">
                        {c.isAnonymous && (
                          <span className="px-2 py-0.5 rounded bg-stone-200 text-stone-700 font-semibold">
                            Anonymous
                          </span>
                        )}
                        {!c.isVerified && (
                          <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-800 font-semibold">
                            Pending
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-xs font-semibold text-stone-700 lang-ml">
                      {cat ? (
                        cat.nameMl
                      ) : (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-semibold">
                          Custom Donation
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      {c.quantity > 0
                        ? `${formatQuantity(c.quantity, 'indian')} ${cat?.unitMl ?? ''}`
                        : '—'}
                    </td>
                    <td className="py-3 px-4 font-bold text-emerald-700">
                      {effectiveAmount > 0 ? formatCurrency(effectiveAmount, 'indian', 'en') : '—'}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <button
                        type="button"
                        disabled={togglingPaidId === c.id}
                        onClick={() => handleTogglePaid(c)}
                        aria-pressed={Boolean(c.isPaid)}
                        aria-label={
                          c.isPaid
                            ? `Paid: ${c.contributorName} (click to mark offered)`
                            : `Mark ${c.contributorName} as paid`
                        }
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold border transition cursor-pointer ${
                          c.isPaid
                            ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs hover:bg-emerald-700'
                            : 'bg-white text-stone-600 border-stone-300 hover:bg-emerald-50 hover:text-emerald-800 hover:border-emerald-300'
                        }`}
                      >
                        <span
                          className={`w-3.5 h-3.5 rounded flex items-center justify-center border ${
                            c.isPaid
                              ? 'bg-white/20 border-white/60 text-white'
                              : 'bg-stone-50 border-stone-400 text-transparent'
                          }`}
                        >
                          <Check className="w-2.5 h-2.5 stroke-[3]" />
                        </span>
                        {c.isPaid ? 'Paid' : 'Mark Paid'}
                      </button>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setEditing(c)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-bold border border-emerald-200"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          Edit
                        </button>
                        {isConfirming ? (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              disabled={deletingId === c.id}
                              onClick={() => handleConfirmDelete(c.id)}
                              className="px-2.5 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-bold disabled:opacity-50"
                            >
                              {deletingId === c.id ? 'Removing...' : 'Confirm'}
                            </button>
                            <button
                              type="button"
                              disabled={deletingId === c.id}
                              onClick={() => setConfirmDeleteId(null)}
                              className="px-2 py-1.5 rounded-lg border border-stone-300 text-stone-700 text-xs font-bold disabled:opacity-50"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(c.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 text-xs font-bold border border-red-200"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            Remove
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
              {filteredContributors.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-xs text-stone-500">
                    No matching contributors found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export const CollectionSummaryModule: React.FC = () => {
  const { state } = useApp();
  const active = getEffectiveCategories(state.categories, state.contributors).filter(
    (c) => c.isActive
  );
  const customTotal = getCustomDonationsTotal(state.contributors);
  const totalEst = active.reduce((s, c) => s + c.estimatedBudget, 0);
  const totalCol = active.reduce((s, c) => s + c.collectedAmount, 0) + customTotal;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-extrabold text-stone-900">Collection Summary</h2>
        <p className="text-xs text-stone-500">
          Consolidated financial overview across all material categories.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl p-5 border border-stone-200">
          <p className="text-xs font-semibold text-stone-500">Estimated Total Budget</p>
          <p className="text-2xl font-extrabold text-stone-900 mt-1">
            {formatCurrency(totalEst, 'indian', 'en')}
          </p>
        </div>
        <div className="bg-white rounded-2xl p-5 border border-stone-200">
          <p className="text-xs font-semibold text-stone-500">Total Collected</p>
          <p className="text-2xl font-extrabold text-emerald-700 mt-1">
            {formatCurrency(totalCol, 'indian', 'en')}
          </p>
        </div>
        <div className="bg-white rounded-2xl p-5 border border-stone-200">
          <p className="text-xs font-semibold text-stone-500">Remaining Needed</p>
          <p className="text-2xl font-extrabold text-amber-700 mt-1">
            {formatCurrency(Math.max(0, state.projectInfo.targetAmount - totalCol), 'indian', 'en')}
          </p>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-stone-200 overflow-hidden">
        <table className="w-full text-left border-collapse text-sm">
          <thead>
            <tr className="bg-stone-50 border-b border-stone-200 text-xs text-stone-600">
              <th className="py-3 px-4 font-bold">Category</th>
              <th className="py-3 px-4 font-bold text-right">Estimated</th>
              <th className="py-3 px-4 font-bold text-right">Collected</th>
              <th className="py-3 px-4 font-bold text-right">Remaining</th>
              <th className="py-3 px-4 font-bold text-right">%</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {active.map((c) => (
              <tr key={c.id}>
                <td className="py-3 px-4 font-semibold lang-ml">{c.nameMl}</td>
                <td className="py-3 px-4 text-right">
                  {c.estimatedBudget > 0 ? formatCurrency(c.estimatedBudget, 'indian', 'en') : '—'}
                </td>
                <td className="py-3 px-4 text-right font-bold text-emerald-700">
                  {c.collectedAmount > 0 ? formatCurrency(c.collectedAmount, 'indian', 'en') : '—'}
                </td>
                <td className="py-3 px-4 text-right text-amber-700">
                  {c.estimatedBudget > 0
                    ? formatCurrency(Math.max(0, c.estimatedBudget - c.collectedAmount), 'indian', 'en')
                    : '—'}
                </td>
                <td className="py-3 px-4 text-right font-bold">
                  {calcPercentage(c.collectedQty, c.targetQty)}%
                </td>
              </tr>
            ))}
            {customTotal > 0 && (
              <tr>
                <td className="py-3 px-4 font-semibold text-amber-900">
                  Custom Donations (No Category)
                </td>
                <td className="py-3 px-4 text-right">—</td>
                <td className="py-3 px-4 text-right font-bold text-emerald-700">
                  {formatCurrency(customTotal, 'indian', 'en')}
                </td>
                <td className="py-3 px-4 text-right">—</td>
                <td className="py-3 px-4 text-right">—</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
