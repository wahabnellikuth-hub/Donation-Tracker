import React, { useState } from 'react';
import {
  CheckCircle2,
  Monitor,
  RotateCcw,
  Save,
  Send,
  Smartphone,
  Tablet,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { PublicViewer } from '../viewer/PublicViewer';

type DeviceMode = 'mobile' | 'tablet' | 'desktop';

export const PreviewPublishModule: React.FC = () => {
  const { state, saveAsDraft, publishChanges, discardDraftChanges } = useApp();
  const [device, setDevice] = useState<DeviceMode>('mobile');
  const [previewStage, setPreviewStage] = useState<'draft' | 'published'>('draft');
  const [publishing, setPublishing] = useState(false);

  const bundle = previewStage === 'draft' ? state.draft : state.published;

  const frameWidth =
    device === 'mobile' ? 'max-w-[390px]' : device === 'tablet' ? 'max-w-[780px]' : 'max-w-full';

  const handlePublish = async () => {
    setPublishing(true);
    try {
      await publishChanges();
    } finally {
      setPublishing(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Action Header */}
      <div className="bg-white rounded-2xl p-5 border border-stone-200 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-stone-900">
            Viewer Page Preview & Publishing
          </h2>
          <p className="text-xs text-stone-500 mt-0.5">
            Test Malayalam typography, hero banner, section ordering, and responsive layout across
            Mobile, Tablet, and Desktop before publishing live.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {state.hasUnpublishedChanges && (
            <button
              type="button"
              onClick={discardDraftChanges}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-stone-300 bg-white hover:bg-stone-50 text-stone-700 text-xs font-bold"
            >
              <RotateCcw className="w-4 h-4" />
              Discard Draft
            </button>
          )}

          <button
            type="button"
            onClick={saveAsDraft}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-emerald-700 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 text-xs font-extrabold"
          >
            <Save className="w-4 h-4" />
            SAVE AS DRAFT
          </button>

          <button
            type="button"
            disabled={publishing}
            onClick={handlePublish}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-extrabold shadow-md disabled:opacity-60"
          >
            <Send className="w-4 h-4" />
            {publishing ? 'PUBLISHING...' : 'PUBLISH CHANGES'}
          </button>
        </div>
      </div>

      {/* Preview Toolbar */}
      <div className="bg-white rounded-2xl px-4 py-3 border border-stone-200 flex flex-wrap items-center justify-between gap-3">
        {/* Device Switcher */}
        <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-stone-100">
          {(
            [
              ['mobile', 'Mobile (390px)', Smartphone],
              ['tablet', 'Tablet (780px)', Tablet],
              ['desktop', 'Desktop', Monitor],
            ] as const
          ).map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              onClick={() => setDevice(id)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                device === id
                  ? 'bg-white text-emerald-800 shadow-xs'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              <Icon className="w-4 h-4" />
              {label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Draft vs Published Switcher */}
          <div className="inline-flex items-center p-1 rounded-xl bg-stone-100 text-xs">
            <button
              type="button"
              onClick={() => setPreviewStage('draft')}
              className={`px-3 py-1.5 rounded-lg font-bold ${
                previewStage === 'draft'
                  ? 'bg-amber-400 text-stone-950 shadow-xs'
                  : 'text-stone-600'
              }`}
            >
              Draft Preview
            </button>
            <button
              type="button"
              onClick={() => setPreviewStage('published')}
              className={`px-3 py-1.5 rounded-lg font-bold ${
                previewStage === 'published'
                  ? 'bg-emerald-700 text-white shadow-xs'
                  : 'text-stone-600'
              }`}
            >
              Live Published
            </button>
          </div>
        </div>
      </div>

      {/* Status Notice */}
      <div className="flex items-center gap-2 text-xs text-stone-600 px-1">
        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
        <span>
          Viewing <strong>{previewStage === 'draft' ? 'Draft' : 'Live Published'}</strong> in{' '}
          <strong>{device.toUpperCase()}</strong> viewport.
          Draft changes do not affect the public website until you click{' '}
          <strong>PUBLISH CHANGES</strong>.
        </span>
      </div>

      {/* Device Frame */}
      <div className="bg-stone-200/80 rounded-3xl p-4 sm:p-6 border border-stone-300 overflow-x-auto">
        <div
          className={`mx-auto ${frameWidth} bg-white rounded-3xl shadow-2xl border-4 border-stone-800 overflow-hidden transition-all duration-300`}
        >
          <div className="max-h-[75vh] overflow-y-auto">
            <PublicViewer
              bundle={bundle}
              projectInfo={state.projectInfo}
              categories={state.categories}
              contributors={state.contributors}
              lang="ml"
              isPreview
            />
          </div>
        </div>
      </div>
    </div>
  );
};
