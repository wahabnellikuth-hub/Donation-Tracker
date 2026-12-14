import React, { useState } from 'react';
import {
  BarChart3,
  Download,
  ExternalLink,
  Eye,
  FileText,
  Image,
  Languages,
  LayoutDashboard,
  LayoutList,
  LogOut,
  Menu,
  MessageCircle,
  Package,
  Palette,
  Save,
  Send,
  ShieldCheck,
  Sliders,
  ToggleLeft,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { buildFullAdminReportCsv, downloadCsvFile } from '../../utils/exportCsv';
import { AdminLogin } from './AdminLogin';
import { BannerSettingsModule } from './BannerSettingsModule';
import { CarouselSettingsModule, DonorSettingsModule } from './CarouselAndDonorModules';
import {
  AdminManagementModule,
  LanguageSettingsModule,
  SecuritySettingsModule,
  WhatsAppSettingsModule,
} from './GeneralSettingsModules';
import {
  DisplayCustomisationModule,
  PageLayoutManagerModule,
  SectionVisibilityModule,
} from './LayoutManagerModules';
import { OverviewModule } from './OverviewModule';
import { PreviewPublishModule } from './PreviewPublishModule';
import {
  CollectionSummaryModule,
  ContributorsModule,
  MaterialCategoriesModule,
  ProjectInfoModule,
} from './ProjectManagementModules';

interface NavGroup {
  group: string;
  items: Array<{
    id: string;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }>;
}

const NAV_GROUPS: NavGroup[] = [
  {
    group: 'DASHBOARD',
    items: [{ id: 'overview', label: 'Overview', icon: LayoutDashboard }],
  },
  {
    group: 'PROJECT MANAGEMENT',
    items: [
      { id: 'project-info', label: 'Project Information', icon: FileText },
      { id: 'material-categories', label: 'Material Categories', icon: Package },
      { id: 'contributors', label: 'Contributors', icon: Users },
      { id: 'collection-summary', label: 'Collection Summary', icon: BarChart3 },
    ],
  },
  {
    group: 'VIEWER PAGE MANAGEMENT',
    items: [
      { id: 'banner-settings', label: 'Banner Settings', icon: Image },
      { id: 'layout-manager', label: 'Page Layout Manager', icon: LayoutList },
      { id: 'section-visibility', label: 'Section Visibility', icon: ToggleLeft },
      { id: 'display-customisation', label: 'Display Customisation', icon: Palette },
      { id: 'carousel-settings', label: 'Carousel Settings', icon: Sliders },
      { id: 'donor-settings', label: 'Donor Display Settings', icon: UserCheck },
      { id: 'preview-publish', label: 'Preview & Publish', icon: Eye },
    ],
  },
  {
    group: 'GENERAL SETTINGS',
    items: [
      { id: 'whatsapp-settings', label: 'WhatsApp Settings', icon: MessageCircle },
      { id: 'language-settings', label: 'Language & Public Texts', icon: Languages },
      { id: 'admin-management', label: 'Admin Management', icon: Users },
      { id: 'security-settings', label: 'Security Settings', icon: ShieldCheck },
    ],
  },
];

export const AdminDashboard: React.FC = () => {
  const {
    state,
    isAdminAuthenticated,
    signOutAdmin,
    saveAsDraft,
    publishChanges,
    toastMessage,
  } = useApp();

  const [activeTab, setActiveTab] = useState<string>('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  if (!isAdminAuthenticated) {
    return <AdminLogin />;
  }

  const handleExportReport = () => {
    const csv = buildFullAdminReportCsv(
      state.projectInfo,
      state.categories,
      state.contributors
    );
    const dateTag = new Date().toISOString().slice(0, 10);
    downloadCsvFile(`donation-report-${dateTag}.csv`, csv);
  };

  const renderContent = () => {
    switch (activeTab) {
      case 'overview':
        return <OverviewModule onNavigate={setActiveTab} />;
      case 'project-info':
        return <ProjectInfoModule />;
      case 'material-categories':
        return <MaterialCategoriesModule />;
      case 'contributors':
        return <ContributorsModule />;
      case 'collection-summary':
        return <CollectionSummaryModule />;
      case 'banner-settings':
        return <BannerSettingsModule />;
      case 'layout-manager':
        return <PageLayoutManagerModule onPreview={() => setActiveTab('preview-publish')} />;
      case 'section-visibility':
        return <SectionVisibilityModule />;
      case 'display-customisation':
        return <DisplayCustomisationModule />;
      case 'carousel-settings':
        return <CarouselSettingsModule />;
      case 'donor-settings':
        return <DonorSettingsModule />;
      case 'preview-publish':
        return <PreviewPublishModule />;
      case 'whatsapp-settings':
        return <WhatsAppSettingsModule />;
      case 'language-settings':
        return <LanguageSettingsModule />;
      case 'admin-management':
        return <AdminManagementModule />;
      case 'security-settings':
        return <SecuritySettingsModule />;
      default:
        return <OverviewModule onNavigate={setActiveTab} />;
    }
  };

  const SidebarContent = (
    <div className="flex flex-col h-full bg-stone-950 text-stone-200">
      <div className="p-5 border-b border-stone-800 flex items-center justify-between">
        <div>
          <p className="text-xs font-extrabold uppercase tracking-wider text-emerald-400">
            Mahallu Admin
          </p>
          <p className="text-sm font-bold text-white mt-0.5">Chundamanna Housing</p>
        </div>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden p-1.5 rounded-lg hover:bg-stone-800"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto p-3 space-y-5">
        {NAV_GROUPS.map((group) => (
          <div key={group.group}>
            <p className="px-3 text-[10px] font-extrabold tracking-widest text-stone-500 uppercase mb-1.5">
              {group.group}
            </p>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.id);
                      setSidebarOpen(false);
                    }}
                    className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold transition ${
                      active
                        ? 'bg-emerald-700 text-white shadow-sm'
                        : 'text-stone-300 hover:bg-stone-900 hover:text-white'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="p-3 border-t border-stone-800 space-y-2">
        <a
          href="/"
          target="_blank"
          rel="noopener noreferrer"
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-stone-900 hover:bg-stone-800 text-xs font-bold text-emerald-300"
        >
          <ExternalLink className="w-3.5 h-3.5" />
          Open Public Viewer
        </a>
        <button
          type="button"
          onClick={signOutAdmin}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl border border-stone-800 hover:bg-stone-900 text-xs font-bold text-stone-400"
        >
          <LogOut className="w-3.5 h-3.5" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-stone-100 text-stone-900 flex lang-en">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-68 shrink-0 sticky top-0 h-screen">
        {SidebarContent}
      </aside>

      {/* Mobile Sidebar Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-72 h-full shadow-2xl">{SidebarContent}</div>
          <div
            className="flex-1 bg-black/50"
            onClick={() => setSidebarOpen(false)}
          />
        </div>
      )}

      {/* Main Panel */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Action Bar */}
        <header className="sticky top-0 z-30 bg-white border-b border-stone-200 px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-xl border border-stone-200 hover:bg-stone-100"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span
                  className={`w-2 h-2 rounded-full ${
                    state.hasUnpublishedChanges ? 'bg-amber-500 animate-pulse' : 'bg-emerald-500'
                  }`}
                />
                <span className="text-xs font-bold text-stone-700 truncate">
                  {state.hasUnpublishedChanges
                    ? 'Draft has unpublished changes'
                    : 'All changes published live'}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleExportReport}
              aria-label="Export report"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-stone-300 bg-white hover:bg-stone-50 text-stone-800 text-xs font-bold"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Export</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('preview-publish')}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-stone-300 bg-white hover:bg-stone-50 text-xs font-bold"
            >
              <Eye className="w-3.5 h-3.5" />
              Preview
            </button>

            <button
              type="button"
              onClick={saveAsDraft}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-emerald-700 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 text-xs font-extrabold"
            >
              <Save className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">SAVE AS DRAFT</span>
              <span className="sm:hidden">Draft</span>
            </button>

            <button
              type="button"
              onClick={publishChanges}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-extrabold shadow-xs"
            >
              <Send className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">PUBLISH CHANGES</span>
              <span className="sm:hidden">Publish</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-6xl w-full mx-auto">
          {renderContent()}
        </main>
      </div>

      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 px-4 py-3 rounded-2xl bg-stone-900 text-white text-xs font-bold shadow-xl border border-stone-700">
          {toastMessage}
        </div>
      )}
    </div>
  );
};
