import React, { useState } from 'react';
import { ExternalLink, Languages, MessageCircle, Plus, Save, Search, Shield, UserPlus } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { AdminUserRecord, MalayalamFontFamily } from '../../types/tracker';
import { buildWhatsAppUrl } from '../../utils/formatters';

export const WhatsAppSettingsModule: React.FC = () => {
  const { state, updateProjectInfo } = useApp();
  const [phone, setPhone] = useState(state.projectInfo.whatsappNumber);
  const [msg, setMsg] = useState(state.projectInfo.whatsappMessageMl);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateProjectInfo({
      whatsappNumber: phone,
      whatsappMessageMl: msg,
      whatsappMessageEn: msg,
    });
  };

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="bg-white rounded-2xl p-6 border border-stone-200 space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-extrabold text-stone-900">WhatsApp Donation Settings</h2>
            <p className="text-xs text-stone-500">
              Configure the committee WhatsApp number and pre-filled message (Malayalam / English mixed).
            </p>
          </div>
          <button
            type="submit"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-700 text-white text-xs font-bold"
          >
            <Save className="w-4 h-4" />
            Save WhatsApp Settings
          </button>
        </div>

        <div>
          <label className="block text-xs font-bold text-stone-700 mb-1">
            WhatsApp Number (with country code, e.g., 919876543210)
          </label>
          <input
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="w-full max-w-md px-3 py-2 rounded-xl border border-stone-300 text-sm font-mono"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-stone-700 mb-1">
            Default Message (Malayalam / English Mixed)
          </label>
          <textarea
            rows={3}
            value={msg}
            onChange={(e) => setMsg(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm lang-ml"
          />
        </div>

        <div className="pt-2">
          <a
            href={buildWhatsAppUrl(phone, msg)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold hover:bg-emerald-100"
          >
            <MessageCircle className="w-4 h-4" />
            Test WhatsApp Link
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>
    </form>
  );
};

export const LanguageSettingsModule: React.FC = () => {
  const {
    state,
    updateDraftSettings,
    updateDraftTranslation,
    updateDraftBanner,
    updateDraftSection,
  } = useApp();
  const settings = state.draft.settings;
  const banner = state.draft.banner;
  const sections = state.draft.sections.slice().sort((a, b) => a.sortOrder - b.sortOrder);
  const footerSec = sections.find((s) => s.sectionKey === 'footer');
  const [labelSearch, setLabelSearch] = useState('');

  const translations = Object.values(state.draft.translations).filter((tr) => {
    const q = labelSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      tr.translationKey.toLowerCase().includes(q) ||
      tr.textMl.toLowerCase().includes(q) ||
      tr.category.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-extrabold text-stone-900">
          All Public Page Texts & Typography
        </h2>
        <p className="text-xs text-stone-500">
          Edit every text visible on the public page—banner headings, section titles, footer
          address, buttons, and labels—from one place in Malayalam, English, or mixed text.
        </p>
      </div>

      <div className="bg-white rounded-2xl p-5 border border-stone-200">
        <div className="max-w-md">
          <label className="block text-xs font-bold text-stone-700 mb-1.5">
            Malayalam Display Font
          </label>
          <select
            value={settings.fontFamily}
            onChange={(e) =>
              updateDraftSettings({ fontFamily: e.target.value as MalayalamFontFamily })
            }
            className="w-full px-3 py-2.5 rounded-xl border border-stone-300 text-sm font-semibold"
          >
            <option value="Noto Sans Malayalam">Noto Sans Malayalam (Clean & Crisp)</option>
            <option value="Manjari">Manjari (Soft & Community Friendly)</option>
          </select>
        </div>
      </div>

      {/* Hero Banner & Footer Direct Text Editor */}
      <div className="bg-white rounded-2xl p-5 border border-stone-200 space-y-4">
        <h3 className="font-extrabold text-sm text-stone-900">
          Banner & Footer Texts
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">
              Banner Main Heading
            </label>
            <input
              value={banner.headingMl}
              onChange={(e) =>
                updateDraftBanner({ headingMl: e.target.value, headingEn: e.target.value })
              }
              className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm lang-ml"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">
              Banner Subtitle
            </label>
            <input
              value={banner.subtitleMl}
              onChange={(e) =>
                updateDraftBanner({ subtitleMl: e.target.value, subtitleEn: e.target.value })
              }
              className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm lang-ml"
            />
          </div>
          {footerSec && (
            <>
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  Footer Committee Name (Bold)
                </label>
                <input
                  value={footerSec.titleMl}
                  onChange={(e) =>
                    updateDraftSection('footer', {
                      titleMl: e.target.value,
                      titleEn: e.target.value,
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm lang-ml"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  Footer Address
                </label>
                <input
                  value={footerSec.descriptionMl}
                  onChange={(e) =>
                    updateDraftSection('footer', {
                      descriptionMl: e.target.value,
                      descriptionEn: e.target.value,
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm lang-ml"
                />
              </div>
            </>
          )}
        </div>
      </div>

      {/* All Section Headings */}
      <div className="bg-white rounded-2xl p-5 border border-stone-200 space-y-4">
        <h3 className="font-extrabold text-sm text-stone-900">All Section Titles</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {sections
            .filter((s) => s.sectionKey !== 'hero_banner' && s.sectionKey !== 'footer')
            .map((sec) => (
              <div key={sec.sectionKey}>
                <label className="block text-[11px] font-mono font-bold text-stone-500 mb-1">
                  {sec.sectionKey}
                </label>
                <input
                  value={sec.titleMl}
                  onChange={(e) =>
                    updateDraftSection(sec.sectionKey, {
                      titleMl: e.target.value,
                      titleEn: e.target.value,
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm lang-ml"
                />
              </div>
            ))}
        </div>
      </div>

      {/* Every Public Page UI Label */}
      <div className="bg-white rounded-2xl p-5 border border-stone-200 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h3 className="font-extrabold text-sm text-stone-900 flex items-center gap-2">
            <Languages className="w-4 h-4 text-emerald-700" />
            All Public Buttons, Cards & Labels ({translations.length})
          </h3>
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={labelSearch}
              onChange={(e) => setLabelSearch(e.target.value)}
              placeholder="Search label..."
              className="w-full pl-9 pr-3 py-1.5 rounded-xl border border-stone-300 text-xs"
            />
          </div>
        </div>

        <div className="space-y-2.5">
          {translations.map((tr) => (
            <div
              key={tr.translationKey}
              className="grid grid-cols-1 md:grid-cols-3 gap-3 p-3 rounded-xl bg-stone-50 border border-stone-200/80 items-center"
            >
              <div>
                <p className="text-xs font-mono font-bold text-stone-700">{tr.translationKey}</p>
                <span className="text-[10px] uppercase font-bold text-stone-400">
                  {tr.category}
                </span>
              </div>
              <input
                value={tr.textMl}
                onChange={(e) =>
                  updateDraftTranslation(tr.translationKey, {
                    textMl: e.target.value,
                    textEn: e.target.value,
                  })
                }
                placeholder="Display text (Malayalam / English)"
                className="md:col-span-2 px-3 py-2 rounded-xl border border-stone-300 text-sm bg-white lang-ml"
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export const AdminManagementModule: React.FC = () => {
  const { state, addAdminUser, toggleAdminUser } = useApp();
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState<AdminUserRecord['role']>('admin');

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !fullName) return;
    await addAdminUser({ email, fullName, role, isActive: true });
    setEmail('');
    setFullName('');
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-extrabold text-stone-900">Admin Management</h2>
        <p className="text-xs text-stone-500">
          Manage authorized Mahallu committee admins allowed to edit project records and publish
          viewer changes.
        </p>
      </div>

      <form
        onSubmit={handleAdd}
        className="bg-white rounded-2xl p-5 border border-stone-200 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
      >
        <div>
          <label className="block text-xs font-bold text-stone-700 mb-1">Full Name</label>
          <input
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Committee Member"
            className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-bold text-stone-700 mb-1">Email</label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="member@mahallu.org"
            className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-bold text-stone-700 mb-1">Role</label>
          <select
            value={role}
            onChange={(e) => setRole(e.target.value as AdminUserRecord['role'])}
            className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
          >
            <option value="admin">Admin</option>
            <option value="editor">Editor</option>
            <option value="super_admin">Super Admin</option>
          </select>
        </div>
        <button
          type="submit"
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-700 text-white text-xs font-bold"
        >
          <UserPlus className="w-4 h-4" />
          Add Admin
        </button>
      </form>

      <div className="bg-white rounded-2xl border border-stone-200 overflow-hidden">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="bg-stone-50 border-b border-stone-200 text-xs text-stone-600">
              <th className="py-3 px-4 font-bold">Name</th>
              <th className="py-3 px-4 font-bold">Email</th>
              <th className="py-3 px-4 font-bold">Role</th>
              <th className="py-3 px-4 font-bold text-right">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {state.admins.map((a) => (
              <tr key={a.id}>
                <td className="py-3 px-4 font-bold">{a.fullName}</td>
                <td className="py-3 px-4 text-stone-600">{a.email}</td>
                <td className="py-3 px-4 uppercase text-xs font-bold text-stone-500">{a.role}</td>
                <td className="py-3 px-4 text-right">
                  <button
                    type="button"
                    onClick={() => toggleAdminUser(a.id)}
                    className={`px-3 py-1 rounded-full text-xs font-bold ${
                      a.isActive
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-stone-200 text-stone-600'
                    }`}
                  >
                    {a.isActive ? 'Active' : 'Disabled'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const SecuritySettingsModule: React.FC = () => {
  const { state, backendMode, adminEmail } = useApp();

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-extrabold text-stone-900">Security & Database Settings</h2>
        <p className="text-xs text-stone-500">
          Review database connection status, draft isolation, and recent admin activity logs.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white rounded-2xl p-5 border border-stone-200 space-y-2.5">
          <div className="flex items-center gap-2 font-extrabold text-sm text-stone-900">
            <Shield className="w-4 h-4 text-emerald-700" />
            Access Control & Isolation
          </div>
          <ul className="text-xs text-stone-600 space-y-1.5 list-disc pl-4">
            <li>
              Connection mode:{' '}
              <strong className="text-stone-900">
                {backendMode === 'firebase'
                  ? 'Live Firebase Realtime Database & Storage (donate-live)'
                  : backendMode === 'supabase'
                    ? 'Live Supabase + RLS'
                    : 'Local Persistence Demo Mode'}
              </strong>
            </li>
            <li>
              Signed in admin: <strong className="text-stone-900">{adminEmail}</strong>
            </li>
            <li>
              Public users read only published configuration (<code className="bg-stone-100 px-1">portal/published</code>).
            </li>
            <li>
              Draft changes stay isolated in <code className="bg-stone-100 px-1">portal/draft</code> until{' '}
              <strong>PUBLISH CHANGES</strong> runs.
            </li>
            <li>
              Firebase security rules are provided in <code className="bg-stone-100 px-1">firebase/database.rules.json</code> and{' '}
              <code className="bg-stone-100 px-1">firebase/storage.rules</code>.
            </li>
          </ul>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-stone-200 space-y-2">
          <p className="font-extrabold text-sm text-stone-900 flex items-center gap-2">
            <Plus className="w-4 h-4 text-emerald-700" />
            Recent Admin Audit Log
          </p>
          <div className="max-h-56 overflow-y-auto divide-y divide-stone-100 text-xs">
            {state.auditLogs.map((log) => (
              <div key={log.id} className="py-2">
                <p className="font-bold text-stone-800">{log.action}</p>
                <p className="text-stone-500">{log.details}</p>
                <p className="text-[10px] text-stone-400">
                  {log.actorEmail} • {new Date(log.createdAt).toLocaleString()}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
