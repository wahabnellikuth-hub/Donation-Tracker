import { createDefaultTranslations, createInitialAppState } from '../data/defaultState';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import {
  AdminUserRecord,
  AppDatabaseState,
  BannerSettings,
  ConfigStage,
  Contributor,
  MaterialCategory,
  ProjectInfo,
  SecurityAuditLog,
  ViewerBundle,
  ViewerSectionConfig,
  ViewerSettings,
  ViewerTranslation,
} from '../types/tracker';

const STORAGE_KEY = 'chundamanna_mahallu_fund_state_v2';
const HIDE_INTRO_MIGRATION_KEY = 'cmh_hide_intro_migrated_v1';
const SIMPLE_TITLES_MIGRATION_KEY = 'cmh_simple_titles_migrated_v2';
const UNITS_LOAD_MIGRATION_KEY = 'cmh_units_load_migrated_v3';
const FOOTER_ADDRESS_MIGRATION_KEY = 'cmh_footer_address_migrated_v4';
const COMPACT_DONORS_MIGRATION_KEY = 'cmh_compact_donors_migrated_v5';
const ALL_TEXTS_MIGRATION_KEY = 'cmh_all_texts_migrated_v6';
const BROADCAST_CHANNEL = 'chundamanna_mahallu_realtime';

export function cloneBundleAs(bundle: ViewerBundle, stage: ConfigStage): ViewerBundle {
  return {
    settings: { ...bundle.settings, stage },
    banner: { ...bundle.banner, stage },
    sections: bundle.sections.map((s) => ({
      ...s,
      id: `${stage}-${s.sectionKey}`,
      stage,
    })),
    translations: Object.fromEntries(
      Object.entries(bundle.translations).map(([k, t]) => [
        k,
        { ...t, id: `${stage}-${k}`, stage },
      ])
    ),
  };
}

export function loadLocalState(): AppDatabaseState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const initial = createInitialAppState();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
      return initial;
    }
    const parsed = JSON.parse(raw) as AppDatabaseState;
    if (!parsed.draft || !parsed.published || !parsed.projectInfo) {
      return createInitialAppState();
    }
    if (!localStorage.getItem(HIDE_INTRO_MIGRATION_KEY)) {
      const disableIntro = (sections: ViewerSectionConfig[]) =>
        sections.map((s) =>
          s.sectionKey === 'project_intro' ? { ...s, isActive: false, isVisible: false } : s
        );
      parsed.draft.sections = disableIntro(parsed.draft.sections);
      parsed.published.sections = disableIntro(parsed.published.sections);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(parsed));
      localStorage.setItem(HIDE_INTRO_MIGRATION_KEY, '1');
    }
    if (!localStorage.getItem(SIMPLE_TITLES_MIGRATION_KEY)) {
      const stripExplanations = (bundle: ViewerBundle): ViewerBundle => ({
        ...bundle,
        banner: {
          ...bundle.banner,
          descriptionMl: '',
          descriptionEn: '',
        },
        sections: bundle.sections.map((s) => ({
          ...s,
          subtitleMl: '',
          subtitleEn: '',
          descriptionMl: '',
          descriptionEn: '',
        })),
      });
      parsed.draft = stripExplanations(parsed.draft);
      parsed.published = stripExplanations(parsed.published);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(parsed));
      localStorage.setItem(SIMPLE_TITLES_MIGRATION_KEY, '1');
    }
    if (!localStorage.getItem(UNITS_LOAD_MIGRATION_KEY)) {
      parsed.categories = parsed.categories.map((c) => {
        if (c.id === 'cat-bricks') {
          return {
            ...c,
            unitMl: 'ലോഡ് (Load)',
            unitEn: 'ലോഡ് (Load)',
            targetQty: 12,
            collectedQty: 8,
            hasUnitPrice: false,
            unitPrice: 0,
            estimatedBudget: 270000,
            collectedAmount: 180000,
          };
        }
        if (c.id === 'cat-sand') {
          return {
            ...c,
            unitMl: 'ലോഡ് (Load)',
            unitEn: 'ലോഡ് (Load)',
            hasUnitPrice: true,
          };
        }
        return { ...c, hasUnitPrice: c.unitPrice > 0 };
      });
      localStorage.setItem(STORAGE_KEY, JSON.stringify(parsed));
      localStorage.setItem(UNITS_LOAD_MIGRATION_KEY, '1');
    }
    if (!localStorage.getItem(FOOTER_ADDRESS_MIGRATION_KEY)) {
      const updateFooter = (sections: ViewerSectionConfig[]) =>
        sections.map((s) =>
          s.sectionKey === 'footer'
            ? {
                ...s,
                titleMl: 'Irshadul Anam Mahallu Committee, Chundamanna',
                titleEn: 'Irshadul Anam Mahallu Committee, Chundamanna',
                descriptionMl: 'Chundamanna, Nellikuth P.O, Manjeri, Malappuram Dist, Keralam',
                descriptionEn: 'Chundamanna, Nellikuth P.O, Manjeri, Malappuram Dist, Keralam',
              }
            : s
        );
      parsed.draft.sections = updateFooter(parsed.draft.sections);
      parsed.published.sections = updateFooter(parsed.published.sections);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(parsed));
      localStorage.setItem(FOOTER_ADDRESS_MIGRATION_KEY, '1');
    }
    if (!localStorage.getItem(COMPACT_DONORS_MIGRATION_KEY)) {
      const compactBundle = (bundle: ViewerBundle): ViewerBundle => ({
        ...bundle,
        settings: {
          ...bundle.settings,
          carouselSettings: {
            ...bundle.settings.carouselSettings,
            showUnitPrice: false,
            showLastUpdated: false,
          },
          donorSettings: {
            ...bundle.settings.donorSettings,
            showAmounts: false,
            maxDisplayCount: Math.max(20, bundle.settings.donorSettings.maxDisplayCount),
          },
        },
      });
      parsed.draft = compactBundle(parsed.draft);
      parsed.published = compactBundle(parsed.published);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(parsed));
      localStorage.setItem(COMPACT_DONORS_MIGRATION_KEY, '1');
    }
    if (!localStorage.getItem(ALL_TEXTS_MIGRATION_KEY)) {
      const mergeMissingTranslations = (bundle: ViewerBundle): ViewerBundle => ({
        ...bundle,
        translations: {
          ...createDefaultTranslations(bundle.settings.stage),
          ...bundle.translations,
        },
      });
      parsed.draft = mergeMissingTranslations(parsed.draft);
      parsed.published = mergeMissingTranslations(parsed.published);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(parsed));
      localStorage.setItem(ALL_TEXTS_MIGRATION_KEY, '1');
    }
    return parsed;
  } catch {
    return createInitialAppState();
  }
}

export function saveLocalState(state: AppDatabaseState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota errors gracefully
  }
}

export function broadcastPublishedUpdate(): void {
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      const ch = new BroadcastChannel(BROADCAST_CHANNEL);
      ch.postMessage({ type: 'PUBLISHED_UPDATED', at: Date.now() });
      ch.close();
    }
  } catch {
    // Ignore if unsupported
  }
}

export function subscribeToLocalBroadcast(onUpdate: () => void): () => void {
  const handleStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) onUpdate();
  };
  window.addEventListener('storage', handleStorage);

  let ch: BroadcastChannel | null = null;
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      ch = new BroadcastChannel(BROADCAST_CHANNEL);
      ch.onmessage = () => onUpdate();
    }
  } catch {
    ch = null;
  }

  return () => {
    window.removeEventListener('storage', handleStorage);
    ch?.close();
  };
}

// ---------------------------------------------------------------------------
// Supabase Remote Sync Helpers (used when VITE_SUPABASE_URL & KEY are present)
// ---------------------------------------------------------------------------
function mapProjectFromDb(row: Record<string, unknown>): ProjectInfo {
  return {
    id: String(row.id ?? 'main'),
    titleMl: String(row.title_ml ?? ''),
    titleEn: String(row.title_en ?? ''),
    headingMl: String(row.heading_ml ?? ''),
    headingEn: String(row.heading_en ?? ''),
    introMl: String(row.intro_ml ?? ''),
    introEn: String(row.intro_en ?? ''),
    detailsMl: String(row.details_ml ?? ''),
    detailsEn: String(row.details_en ?? ''),
    locationMl: String(row.location_ml ?? ''),
    locationEn: String(row.location_en ?? ''),
    targetAmount: Number(row.target_amount ?? 0),
    bankName: String(row.bank_name ?? ''),
    accountNumber: String(row.account_number ?? ''),
    ifscCode: String(row.ifsc_code ?? ''),
    upiId: String(row.upi_id ?? ''),
    whatsappNumber: String(row.whatsapp_number ?? ''),
    whatsappMessageMl: String(row.whatsapp_message_ml ?? ''),
    whatsappMessageEn: String(row.whatsapp_message_en ?? ''),
    organizerNameMl: String(row.organizer_name_ml ?? ''),
    organizerNameEn: String(row.organizer_name_en ?? ''),
    organizerPhone: String(row.organizer_phone ?? ''),
    updatedAt: String(row.updated_at ?? new Date().toISOString()),
  };
}

function mapCategoryFromDb(row: Record<string, unknown>): MaterialCategory {
  return {
    id: String(row.id),
    slug: String(row.slug ?? ''),
    nameMl: String(row.name_ml ?? ''),
    nameEn: String(row.name_en ?? ''),
    unitMl: String(row.unit_ml ?? ''),
    unitEn: String(row.unit_en ?? ''),
    targetQty: Number(row.target_qty ?? 0),
    collectedQty: Number(row.collected_qty ?? 0),
    unitPrice: Number(row.unit_price ?? 0),
    estimatedBudget: Number(row.estimated_budget ?? 0),
    collectedAmount: Number(row.collected_amount ?? 0),
    displayOrder: Number(row.display_order ?? 0),
    isActive: Boolean(row.is_active ?? true),
    icon: String(row.icon ?? 'package'),
    updatedAt: String(row.updated_at ?? new Date().toISOString()),
  };
}

function mapContributorFromDb(row: Record<string, unknown>): Contributor {
  return {
    id: String(row.id),
    categoryId: String(row.category_id ?? ''),
    contributorName: String(row.contributor_name ?? ''),
    isAnonymous: Boolean(row.is_anonymous ?? false),
    quantity: Number(row.quantity ?? 0),
    amount: Number(row.amount ?? 0),
    noteMl: String(row.note_ml ?? ''),
    noteEn: String(row.note_en ?? ''),
    contributedAt: String(row.contributed_at ?? new Date().toISOString()),
    isVerified: Boolean(row.is_verified ?? true),
    isPaid: Boolean(row.is_paid ?? false),
    createdAt: String(row.created_at ?? new Date().toISOString()),
  };
}

function mapSettingsFromDb(row: Record<string, unknown>, stage: ConfigStage): ViewerSettings {
  return {
    stage,
    defaultLanguage: (row.default_language as 'ml' | 'en') ?? 'ml',
    fontFamily: (row.font_family as ViewerSettings['fontFamily']) ?? 'Noto Sans Malayalam',
    numberFormat: (row.number_format as ViewerSettings['numberFormat']) ?? 'indian',
    progressBarStyle: (row.progress_bar_style as ViewerSettings['progressBarStyle']) ?? 'gradient',
    showFinancialAmounts: Boolean(row.show_financial_amounts ?? true),
    showContributorNames: Boolean(row.show_contributor_names ?? true),
    showEstimatedBudgets: Boolean(row.show_estimated_budgets ?? true),
    carouselSettings: row.carousel_settings as ViewerSettings['carouselSettings'],
    donorSettings: row.donor_settings as ViewerSettings['donorSettings'],
    updatedAt: String(row.updated_at ?? new Date().toISOString()),
    publishedAt: row.published_at ? String(row.published_at) : null,
  };
}

function mapSectionFromDb(row: Record<string, unknown>): ViewerSectionConfig {
  return {
    id: String(row.id),
    stage: row.stage as ConfigStage,
    sectionKey: row.section_key as ViewerSectionConfig['sectionKey'],
    titleMl: String(row.title_ml ?? ''),
    titleEn: String(row.title_en ?? ''),
    subtitleMl: String(row.subtitle_ml ?? ''),
    subtitleEn: String(row.subtitle_en ?? ''),
    descriptionMl: String(row.description_ml ?? ''),
    descriptionEn: String(row.description_en ?? ''),
    isActive: Boolean(row.is_active ?? true),
    isVisible: Boolean(row.is_visible ?? true),
    sortOrder: Number(row.sort_order ?? 0),
    backgroundColor: String(row.background_color ?? '#ffffff'),
    textColor: String(row.text_color ?? '#1c1917'),
    fontSize: (row.font_size as ViewerSectionConfig['fontSize']) ?? 'md',
    headingAlignment: (row.heading_alignment as ViewerSectionConfig['headingAlignment']) ?? 'left',
    cardStyle: (row.card_style as ViewerSectionConfig['cardStyle']) ?? 'elevated',
    displayStyle: String(row.display_style ?? 'standard'),
    numberFormat: (row.number_format as ViewerSectionConfig['numberFormat']) ?? 'inherit',
    progressBarStyle: (row.progress_bar_style as ViewerSectionConfig['progressBarStyle']) ?? 'inherit',
    showFinancialAmounts: Boolean(row.show_financial_amounts ?? true),
    showContributorNames: Boolean(row.show_contributor_names ?? true),
    showEstimatedBudgets: Boolean(row.show_estimated_budgets ?? true),
    updatedAt: String(row.updated_at ?? new Date().toISOString()),
  };
}

function mapBannerFromDb(row: Record<string, unknown>, stage: ConfigStage): BannerSettings {
  return {
    stage,
    isActive: Boolean(row.is_active ?? true),
    imageUrl: String(row.image_url ?? ''),
    storagePath: String(row.storage_path ?? ''),
    headingMl: String(row.heading_ml ?? ''),
    headingEn: String(row.heading_en ?? ''),
    subtitleMl: String(row.subtitle_ml ?? ''),
    subtitleEn: String(row.subtitle_en ?? ''),
    descriptionMl: String(row.description_ml ?? ''),
    descriptionEn: String(row.description_en ?? ''),
    heightPx: Number(row.height_px ?? 420),
    displayStyle: (row.display_style as BannerSettings['displayStyle']) ?? 'overlay',
    textAlignment: (row.text_alignment as BannerSettings['textAlignment']) ?? 'center',
    textColor: String(row.text_color ?? '#ffffff'),
    brightness: Number(row.brightness ?? 90),
    overlayOpacity: Number(row.overlay_opacity ?? 45),
    imageFit: (row.image_fit as BannerSettings['imageFit']) ?? 'cover',
    imagePosition: (row.image_position as BannerSettings['imagePosition']) ?? 'center',
    scheduleEnabled: Boolean(row.schedule_enabled ?? false),
    scheduleStart: row.schedule_start ? String(row.schedule_start) : '',
    scheduleEnd: row.schedule_end ? String(row.schedule_end) : '',
    updatedAt: String(row.updated_at ?? new Date().toISOString()),
  };
}

export async function fetchRemoteState(isAdminAuthenticated: boolean): Promise<AppDatabaseState | null> {
  if (!isSupabaseConfigured || !supabase) return null;

  const fallback = createInitialAppState();

  try {
    const [projRes, catRes, conRes, setRes, secRes, banRes, trRes] = await Promise.all([
      supabase.from('project_info').select('*').eq('id', 'main').maybeSingle(),
      supabase.from('material_categories').select('*').order('display_order', { ascending: true }),
      supabase.from('contributors').select('*').order('contributed_at', { ascending: false }),
      supabase.from('viewer_settings').select('*'),
      supabase.from('viewer_sections').select('*').order('sort_order', { ascending: true }),
      supabase.from('banner_settings').select('*'),
      supabase.from('viewer_translations').select('*'),
    ]);

    const projectInfo = projRes.data ? mapProjectFromDb(projRes.data) : fallback.projectInfo;
    const categories = catRes.data?.length
      ? catRes.data.map(mapCategoryFromDb)
      : fallback.categories;
    const contributors = conRes.data?.length
      ? conRes.data.map(mapContributorFromDb)
      : fallback.contributors;

    const extractBundle = (stage: ConfigStage): ViewerBundle => {
      const sRow = setRes.data?.find((r) => r.stage === stage);
      const bRow = banRes.data?.find((r) => r.stage === stage);
      const secRows = secRes.data?.filter((r) => r.stage === stage) ?? [];
      const trRows = trRes.data?.filter((r) => r.stage === stage) ?? [];

      const base = stage === 'draft' ? fallback.draft : fallback.published;
      const translations: Record<string, ViewerTranslation> = { ...base.translations };
      for (const r of trRows) {
        const key = String(r.translation_key);
        translations[key] = {
          id: String(r.id),
          stage,
          translationKey: key,
          textMl: String(r.text_ml ?? ''),
          textEn: String(r.text_en ?? ''),
          category: String(r.category ?? 'general'),
          updatedAt: String(r.updated_at ?? new Date().toISOString()),
        };
      }

      return {
        settings: sRow ? mapSettingsFromDb(sRow, stage) : base.settings,
        banner: bRow ? mapBannerFromDb(bRow, stage) : base.banner,
        sections: secRows.length ? secRows.map(mapSectionFromDb) : base.sections,
        translations,
      };
    };

    const published = extractBundle('published');
    const draft = isAdminAuthenticated ? extractBundle('draft') : cloneBundleAs(published, 'draft');

    let admins: AdminUserRecord[] = fallback.admins;
    let auditLogs: SecurityAuditLog[] = fallback.auditLogs;

    if (isAdminAuthenticated) {
      const [admRes, logRes] = await Promise.all([
        supabase.from('admin_users').select('*').order('created_at', { ascending: true }),
        supabase.from('security_audit_logs').select('*').order('created_at', { ascending: false }).limit(30),
      ]);
      if (admRes.data) {
        admins = admRes.data.map((r) => ({
          id: String(r.id),
          email: String(r.email),
          fullName: String(r.full_name),
          role: r.role as AdminUserRecord['role'],
          isActive: Boolean(r.is_active),
          createdAt: String(r.created_at),
        }));
      }
      if (logRes.data) {
        auditLogs = logRes.data.map((r) => ({
          id: String(r.id),
          actorEmail: String(r.actor_email),
          action: String(r.action),
          details: JSON.stringify(r.details ?? {}),
          createdAt: String(r.created_at),
        }));
      }
    }

    return {
      projectInfo,
      categories,
      contributors,
      draft,
      published,
      admins,
      auditLogs,
      hasUnpublishedChanges: JSON.stringify(draft) !== JSON.stringify(cloneBundleAs(published, 'draft')),
    };
  } catch {
    return null;
  }
}

export async function uploadBannerToSupabase(
  blob: Blob,
  mimeType: string
): Promise<{ publicUrl: string; storagePath: string } | null> {
  if (!isSupabaseConfigured || !supabase) return null;

  const ext = mimeType === 'image/webp' ? 'webp' : 'jpg';
  const path = `hero/banner-${Date.now()}.${ext}`;

  const { error } = await supabase.storage.from('banners').upload(path, blob, {
    contentType: mimeType,
    upsert: true,
    cacheControl: '3600',
  });

  if (error) throw error;

  const { data } = supabase.storage.from('banners').getPublicUrl(path);
  return {
    publicUrl: data.publicUrl,
    storagePath: path,
  };
}

export async function deleteBannerFromSupabase(storagePath: string): Promise<void> {
  if (!isSupabaseConfigured || !supabase || !storagePath) return;
  await supabase.storage.from('banners').remove([storagePath]);
}

export async function saveRemoteDraftBundle(bundle: ViewerBundle): Promise<void> {
  if (!isSupabaseConfigured || !supabase) return;

  const now = new Date().toISOString();
  await supabase.from('viewer_settings').upsert({
    stage: 'draft',
    default_language: bundle.settings.defaultLanguage,
    font_family: bundle.settings.fontFamily,
    number_format: bundle.settings.numberFormat,
    progress_bar_style: bundle.settings.progressBarStyle,
    show_financial_amounts: bundle.settings.showFinancialAmounts,
    show_contributor_names: bundle.settings.showContributorNames,
    show_estimated_budgets: bundle.settings.showEstimatedBudgets,
    carousel_settings: bundle.settings.carouselSettings,
    donor_settings: bundle.settings.donorSettings,
    updated_at: now,
  });

  await supabase.from('banner_settings').upsert({
    stage: 'draft',
    is_active: bundle.banner.isActive,
    image_url: bundle.banner.imageUrl,
    storage_path: bundle.banner.storagePath,
    heading_ml: bundle.banner.headingMl,
    heading_en: bundle.banner.headingEn,
    subtitle_ml: bundle.banner.subtitleMl,
    subtitle_en: bundle.banner.subtitleEn,
    description_ml: bundle.banner.descriptionMl,
    description_en: bundle.banner.descriptionEn,
    height_px: bundle.banner.heightPx,
    display_style: bundle.banner.displayStyle,
    text_alignment: bundle.banner.textAlignment,
    text_color: bundle.banner.textColor,
    brightness: bundle.banner.brightness,
    overlay_opacity: bundle.banner.overlayOpacity,
    image_fit: bundle.banner.imageFit,
    image_position: bundle.banner.imagePosition,
    schedule_enabled: bundle.banner.scheduleEnabled,
    schedule_start: bundle.banner.scheduleStart || null,
    schedule_end: bundle.banner.scheduleEnd || null,
    updated_at: now,
  });

  await supabase.from('viewer_sections').upsert(
    bundle.sections.map((s) => ({
      stage: 'draft',
      section_key: s.sectionKey,
      title_ml: s.titleMl,
      title_en: s.titleEn,
      subtitle_ml: s.subtitleMl,
      subtitle_en: s.subtitleEn,
      description_ml: s.descriptionMl,
      description_en: s.descriptionEn,
      is_active: s.isActive,
      is_visible: s.isVisible,
      sort_order: s.sortOrder,
      background_color: s.backgroundColor,
      text_color: s.textColor,
      font_size: s.fontSize,
      heading_alignment: s.headingAlignment,
      card_style: s.cardStyle,
      display_style: s.displayStyle,
      number_format: s.numberFormat,
      progress_bar_style: s.progressBarStyle,
      show_financial_amounts: s.showFinancialAmounts,
      show_contributor_names: s.showContributorNames,
      show_estimated_budgets: s.showEstimatedBudgets,
      updated_at: now,
    })),
    { onConflict: 'stage,section_key' }
  );

  await supabase.from('viewer_translations').upsert(
    Object.values(bundle.translations).map((t) => ({
      stage: 'draft',
      translation_key: t.translationKey,
      text_ml: t.textMl,
      text_en: t.textEn,
      category: t.category,
      updated_at: now,
    })),
    { onConflict: 'stage,translation_key' }
  );
}

export async function publishRemoteChanges(): Promise<string> {
  if (!isSupabaseConfigured || !supabase) {
    return new Date().toISOString();
  }
  const { data, error } = await supabase.rpc('publish_viewer_changes');
  if (error) throw error;
  return String(data ?? new Date().toISOString());
}
