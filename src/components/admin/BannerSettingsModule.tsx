import React, { useRef, useState } from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Calendar,
  Eye,
  ImagePlus,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { BannerDisplayStyle, VerticalAlignmentMode } from '../../types/tracker';
import { formatBytes, optimizeBannerImage } from '../../utils/imageOptimizer';
import { HeroBannerSection } from '../viewer/HeroBannerSection';

export const BannerSettingsModule: React.FC = () => {
  const { state, updateDraftBanner, uploadBannerImage, removeBannerImage } = useApp();
  const banner = state.draft.banner;
  const heroSection =
    state.draft.sections.find((s) => s.sectionKey === 'hero_banner') ??
    state.draft.sections[0];

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [optimizing, setOptimizing] = useState(false);
  const [optimizationStats, setOptimizationStats] = useState<string | null>(null);

  const handleFileSelected = async (file: File | undefined) => {
    if (!file) return;
    setOptimizing(true);
    try {
      const result = await optimizeBannerImage(file);
      await uploadBannerImage(result.blob, result.dataUrl, result.mimeType);
      setOptimizationStats(
        `Optimized: ${formatBytes(result.originalBytes)} → ${formatBytes(
          result.optimizedBytes
        )} (${result.width}×${result.height}px)`
      );
    } catch (err) {
      setOptimizationStats(
        err instanceof Error ? err.message : 'Failed to optimize selected image'
      );
    } finally {
      setOptimizing(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-700">
            VIEWER PAGE DESIGN & BANNER SETTINGS
          </span>
          <h2 className="text-xl font-extrabold text-stone-900">Hero Banner Management</h2>
          <p className="text-xs text-stone-500">
            Upload from mobile or desktop with automatic image optimization, customize Malayalam &
            English text, adjust styling, and preview before publishing.
          </p>
        </div>
        <label className="inline-flex items-center gap-2.5 px-4 py-2 rounded-xl bg-white border border-stone-200 cursor-pointer shadow-xs">
          <input
            type="checkbox"
            checked={banner.isActive}
            onChange={(e) => updateDraftBanner({ isActive: e.target.checked })}
            className="w-4 h-4 accent-emerald-700"
          />
          <span className="text-xs font-bold text-stone-800">
            {banner.isActive ? 'Banner Active' : 'Banner Deactivated'}
          </span>
        </label>
      </div>

      {/* Live Inline Banner Preview */}
      <div className="bg-white rounded-2xl border border-stone-200 overflow-hidden shadow-xs">
        <div className="px-4 py-3 bg-stone-50 border-b border-stone-200 flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-stone-700">
            <Eye className="w-4 h-4 text-emerald-700" />
            Live Draft Banner Preview
          </span>
        </div>
        <div className="lang-ml">
          <HeroBannerSection
            banner={banner}
            section={heroSection}
            projectInfo={state.projectInfo}
            translations={state.draft.translations}
            lang="ml"
            isPreview
          />
        </div>
      </div>

      {/* Upload & Image Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl p-5 border border-stone-200 space-y-4">
          <h3 className="font-extrabold text-sm text-stone-900">
            1. Banner Image (Mobile & Desktop Upload)
          </h3>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={(e) => handleFileSelected(e.target.files?.[0])}
            className="hidden"
          />

          <div className="border-2 border-dashed border-stone-300 rounded-2xl p-6 text-center bg-stone-50/70">
            <ImagePlus className="w-8 h-8 mx-auto text-emerald-700 mb-2" />
            <p className="text-sm font-bold text-stone-800">
              Upload or Replace Hero Banner Image
            </p>
            <p className="text-xs text-stone-500 mt-1">
              Supports phone gallery, camera, PNG, JPG, WebP. Auto-resized & compressed for fast
              WhatsApp loading.
            </p>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                disabled={optimizing}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold shadow-xs"
              >
                <RefreshCw className={`w-4 h-4 ${optimizing ? 'animate-spin' : ''}`} />
                {optimizing
                  ? 'Optimizing Image...'
                  : banner.imageUrl
                    ? 'Replace Banner Image'
                    : 'Upload Banner Image'}
              </button>

              {banner.imageUrl && (
                <button
                  type="button"
                  onClick={removeBannerImage}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-red-200 bg-red-50 text-red-700 hover:bg-red-100 text-xs font-bold"
                >
                  <Trash2 className="w-4 h-4" />
                  Delete Banner
                </button>
              )}
            </div>
            {optimizationStats && (
              <p className="mt-3 text-xs font-semibold text-emerald-700">{optimizationStats}</p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3 pt-2">
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">
                Display Style
              </label>
              <select
                value={banner.displayStyle}
                onChange={(e) =>
                  updateDraftBanner({ displayStyle: e.target.value as BannerDisplayStyle })
                }
                className="w-full px-3 py-2 rounded-xl border border-stone-300 text-xs font-semibold"
              >
                <option value="overlay">Full Overlay</option>
                <option value="gradient">Emerald Gradient Blend</option>
                <option value="split">Split Image + Card</option>
                <option value="minimal">Minimal Clean Text</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">
                Image Fit
              </label>
              <select
                value={banner.imageFit}
                onChange={(e) =>
                  updateDraftBanner({ imageFit: e.target.value as 'cover' | 'contain' })
                }
                className="w-full px-3 py-2 rounded-xl border border-stone-300 text-xs font-semibold"
              >
                <option value="cover">Cover (Fill Frame)</option>
                <option value="contain">Contain (Show Full Image)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">
                Image Position
              </label>
              <select
                value={banner.imagePosition}
                onChange={(e) =>
                  updateDraftBanner({
                    imagePosition: e.target.value as 'center' | 'top' | 'bottom',
                  })
                }
                className="w-full px-3 py-2 rounded-xl border border-stone-300 text-xs font-semibold"
              >
                <option value="center">Center</option>
                <option value="top">Top</option>
                <option value="bottom">Bottom</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">
                Text Colour
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={banner.textColor}
                  onChange={(e) => updateDraftBanner({ textColor: e.target.value })}
                  className="w-10 h-9 rounded-lg border border-stone-300 cursor-pointer"
                />
                <input
                  type="text"
                  value={banner.textColor}
                  onChange={(e) => updateDraftBanner({ textColor: e.target.value })}
                  className="flex-1 px-2.5 py-2 rounded-xl border border-stone-300 text-xs font-mono"
                />
              </div>
            </div>
          </div>

          <div className="space-y-3 pt-2">
            <div>
              <div className="flex justify-between text-xs font-bold text-stone-700 mb-1">
                <span>Banner Height</span>
                <span>{banner.heightPx}px</span>
              </div>
              <input
                type="range"
                min={240}
                max={640}
                step={10}
                value={banner.heightPx}
                onChange={(e) => updateDraftBanner({ heightPx: Number(e.target.value) })}
                className="w-full accent-emerald-700"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs font-bold text-stone-700 mb-1">
                <span>Image Brightness</span>
                <span>{banner.brightness}%</span>
              </div>
              <input
                type="range"
                min={30}
                max={140}
                step={5}
                value={banner.brightness}
                onChange={(e) => updateDraftBanner({ brightness: Number(e.target.value) })}
                className="w-full accent-emerald-700"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs font-bold text-stone-700 mb-1">
                <span>Dark Overlay Opacity</span>
                <span>{banner.overlayOpacity}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={85}
                step={5}
                value={banner.overlayOpacity}
                onChange={(e) => updateDraftBanner({ overlayOpacity: Number(e.target.value) })}
                className="w-full accent-emerald-700"
              />
            </div>
          </div>
        </div>

        {/* Text & Scheduling Controls */}
        <div className="bg-white rounded-2xl p-5 border border-stone-200 space-y-4">
          <h3 className="font-extrabold text-sm text-stone-900">
            2. Banner Text (Malayalam & English) & Alignment
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
                ).map(([align, label, Icon]) => (
                  <button
                    key={align}
                    type="button"
                    onClick={() => updateDraftBanner({ textAlignment: align })}
                    className={`flex items-center justify-center gap-1 py-2 rounded-xl border text-xs font-bold ${
                      banner.textAlignment === align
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
                    onClick={() => updateDraftBanner({ verticalAlignment: vAlign })}
                    className={`py-2 rounded-xl border text-xs font-bold ${
                      (banner.verticalAlignment ?? 'center') === vAlign
                        ? 'bg-emerald-700 text-white border-emerald-700'
                        : 'bg-white text-stone-700 border-stone-300'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3">
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">
                Banner Heading (Malayalam / English Mixed)
              </label>
              <input
                type="text"
                value={banner.headingMl}
                onChange={(e) =>
                  updateDraftBanner({ headingMl: e.target.value, headingEn: e.target.value })
                }
                className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm lang-ml"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">
                Banner Subtitle (Malayalam / English Mixed)
              </label>
              <input
                type="text"
                value={banner.subtitleMl}
                onChange={(e) =>
                  updateDraftBanner({ subtitleMl: e.target.value, subtitleEn: e.target.value })
                }
                className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm lang-ml"
              />
            </div>
          </div>

          {/* Banner Schedule Visibility */}
          <div className="pt-3 border-t border-stone-200 space-y-3">
            <label className="flex items-center justify-between cursor-pointer">
              <span className="inline-flex items-center gap-2 text-xs font-bold text-stone-800">
                <Calendar className="w-4 h-4 text-emerald-700" />
                Schedule Banner Visibility Window
              </span>
              <input
                type="checkbox"
                checked={banner.scheduleEnabled}
                onChange={(e) => updateDraftBanner({ scheduleEnabled: e.target.checked })}
                className="w-4 h-4 accent-emerald-700"
              />
            </label>

            {banner.scheduleEnabled && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-stone-600 mb-1">
                    Visible From
                  </label>
                  <input
                    type="datetime-local"
                    value={banner.scheduleStart ? banner.scheduleStart.slice(0, 16) : ''}
                    onChange={(e) => updateDraftBanner({ scheduleStart: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-stone-600 mb-1">
                    Visible Until
                  </label>
                  <input
                    type="datetime-local"
                    value={banner.scheduleEnd ? banner.scheduleEnd.slice(0, 16) : ''}
                    onChange={(e) => updateDraftBanner({ scheduleEnd: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 text-xs"
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
