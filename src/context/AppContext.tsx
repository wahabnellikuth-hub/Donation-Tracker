import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import {
  broadcastPublishedUpdate,
  cloneBundleAs,
  deleteBannerFromSupabase,
  fetchRemoteState,
  loadLocalState,
  publishRemoteChanges,
  saveLocalState,
  saveRemoteDraftBundle,
  subscribeToLocalBroadcast,
  uploadBannerToSupabase,
} from '../services/dataService';
import {
  AdminUserRecord,
  AppDatabaseState,
  BannerSettings,
  Contributor,
  Language,
  MaterialCategory,
  ProjectInfo,
  ViewerBundle,
  ViewerSectionConfig,
  ViewerSettings,
  ViewerTranslation,
} from '../types/tracker';

const VIEWER_LANG_KEY = 'cmh_viewer_language';
const LOCAL_ADMIN_AUTH_KEY = 'cmh_local_admin_session';

interface AppContextValue {
  state: AppDatabaseState;
  loading: boolean;
  viewerLanguage: Language;
  setViewerLanguage: (lang: Language) => void;
  isSupabaseMode: boolean;
  isAdminAuthenticated: boolean;
  adminEmail: string | null;
  signInAdmin: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  signOutAdmin: () => Promise<void>;
  updateProjectInfo: (updates: Partial<ProjectInfo>) => Promise<void>;
  upsertCategory: (category: MaterialCategory) => Promise<void>;
  deleteCategory: (id: string) => Promise<void>;
  reorderCategories: (orderedIds: string[]) => Promise<void>;
  upsertContributor: (contributor: Contributor) => Promise<void>;
  deleteContributor: (id: string) => Promise<void>;
  updateDraftSettings: (updates: Partial<ViewerSettings>) => Promise<void>;
  updateDraftBanner: (updates: Partial<BannerSettings>) => Promise<void>;
  uploadBannerImage: (blob: Blob, dataUrl: string, mimeType: string) => Promise<void>;
  removeBannerImage: () => Promise<void>;
  updateDraftSections: (sections: ViewerSectionConfig[]) => Promise<void>;
  updateDraftSection: (
    sectionKey: ViewerSectionConfig['sectionKey'],
    updates: Partial<ViewerSectionConfig>
  ) => Promise<void>;
  updateDraftTranslation: (
    translationKey: string,
    updates: Partial<ViewerTranslation>
  ) => Promise<void>;
  saveAsDraft: () => Promise<void>;
  publishChanges: () => Promise<void>;
  discardDraftChanges: () => Promise<void>;
  addAdminUser: (admin: Omit<AdminUserRecord, 'id' | 'createdAt'>) => Promise<void>;
  toggleAdminUser: (id: string) => Promise<void>;
  recordAudit: (action: string, details: string) => void;
  toastMessage: string | null;
  showToast: (msg: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

function computeBundleDiff(draft: ViewerBundle, published: ViewerBundle): boolean {
  const norm = (b: ViewerBundle) =>
    JSON.stringify({
      settings: { ...b.settings, stage: 'x', updatedAt: '', publishedAt: null },
      banner: { ...b.banner, stage: 'x', updatedAt: '' },
      sections: b.sections
        .slice()
        .sort((a, c) => a.sortOrder - c.sortOrder)
        .map((s) => ({ ...s, id: s.sectionKey, stage: 'x', updatedAt: '' })),
      translations: Object.keys(b.translations)
        .sort()
        .map((k) => ({
          k,
          ml: b.translations[k].textMl,
          en: b.translations[k].textEn,
        })),
    });
  return norm(draft) !== norm(published);
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<AppDatabaseState>(() => loadLocalState());
  const [loading, setLoading] = useState<boolean>(isSupabaseConfigured);
  const [isAdminAuthenticated, setIsAdminAuthenticated] = useState<boolean>(() => {
    if (!isSupabaseConfigured) {
      return sessionStorage.getItem(LOCAL_ADMIN_AUTH_KEY) === 'true';
    }
    return false;
  });
  const [adminEmail, setAdminEmail] = useState<string | null>(() => {
    if (!isSupabaseConfigured && sessionStorage.getItem(LOCAL_ADMIN_AUTH_KEY) === 'true') {
      return 'admin@chundamannamahallu.org';
    }
    return null;
  });

  const [viewerLanguage, setViewerLanguageState] = useState<Language>(() => {
    const saved = localStorage.getItem(VIEWER_LANG_KEY);
    if (saved === 'ml' || saved === 'en') return saved;
    return state.published.settings.defaultLanguage || 'ml';
  });

  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3200);
  }, []);

  const setViewerLanguage = useCallback((lang: Language) => {
    setViewerLanguageState(lang);
    localStorage.setItem(VIEWER_LANG_KEY, lang);
  }, []);

  const syncFromSupabase = useCallback(async (adminAuth: boolean) => {
    if (!isSupabaseConfigured) return;
    const remote = await fetchRemoteState(adminAuth);
    if (remote) {
      setState(remote);
      saveLocalState(remote);
    }
    setLoading(false);
  }, []);

  // Auth & initial remote sync
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setLoading(false);
      return;
    }

    supabase.auth.getSession().then(async ({ data }) => {
      const user = data.session?.user;
      const authOk = Boolean(user);
      setIsAdminAuthenticated(authOk);
      setAdminEmail(user?.email ?? null);
      await syncFromSupabase(authOk);
    });

    const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
      const authOk = Boolean(session?.user);
      setIsAdminAuthenticated(authOk);
      setAdminEmail(session?.user?.email ?? null);
      syncFromSupabase(authOk);
    });

    const channel = supabase
      .channel('public-viewer-realtime')
      .on('postgres_changes', { event: '*', schema: 'public' }, () => {
        syncFromSupabase(isAdminAuthenticated);
      })
      .subscribe();

    return () => {
      authListener.subscription.unsubscribe();
      supabase?.removeChannel(channel);
    };
  }, [syncFromSupabase, isAdminAuthenticated]);

  // Local mode cross-tab realtime sync
  useEffect(() => {
    if (isSupabaseConfigured) return;
    return subscribeToLocalBroadcast(() => {
      setState(loadLocalState());
    });
  }, []);

  const commitState = useCallback((updater: (prev: AppDatabaseState) => AppDatabaseState) => {
    setState((prev) => {
      const next = updater(prev);
      next.hasUnpublishedChanges = computeBundleDiff(next.draft, next.published);
      saveLocalState(next);
      return next;
    });
  }, []);

  const recordAudit = useCallback(
    (action: string, details: string) => {
      const entry = {
        id: `log-${Date.now()}`,
        actorEmail: adminEmail ?? 'admin@chundamannamahallu.org',
        action,
        details,
        createdAt: new Date().toISOString(),
      };
      commitState((prev) => ({
        ...prev,
        auditLogs: [entry, ...prev.auditLogs].slice(0, 50),
      }));
      if (isSupabaseConfigured && supabase && isAdminAuthenticated) {
        supabase.from('security_audit_logs').insert({
          actor_email: entry.actorEmail,
          action,
          details: { message: details },
        });
      }
    },
    [adminEmail, commitState, isAdminAuthenticated]
  );

  const signInAdmin = useCallback(
    async (email: string, password: string): Promise<{ ok: boolean; error?: string }> => {
      if (isSupabaseConfigured && supabase) {
        const { data, error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) return { ok: false, error: error.message };
        const { data: adminRow } = await supabase
          .from('admin_users')
          .select('*')
          .eq('user_id', data.user.id)
          .eq('is_active', true)
          .maybeSingle();
        if (!adminRow) {
          await supabase.auth.signOut();
          return { ok: false, error: 'Account is not authorized in admin_users.' };
        }
        setIsAdminAuthenticated(true);
        setAdminEmail(data.user.email ?? email);
        await syncFromSupabase(true);
        return { ok: true };
      }

      // Local mode auth (passcode '2026' or 'admin123')
      if (password === '2026' || password === 'admin123') {
        sessionStorage.setItem(LOCAL_ADMIN_AUTH_KEY, 'true');
        setIsAdminAuthenticated(true);
        setAdminEmail(email || 'admin@chundamannamahallu.org');
        return { ok: true };
      }
      return { ok: false, error: 'Invalid admin passcode. Use 2026 for local demo mode.' };
    },
    [syncFromSupabase]
  );

  const signOutAdmin = useCallback(async () => {
    if (isSupabaseConfigured && supabase) {
      await supabase.auth.signOut();
    }
    sessionStorage.removeItem(LOCAL_ADMIN_AUTH_KEY);
    setIsAdminAuthenticated(false);
    setAdminEmail(null);
  }, []);

  const updateProjectInfo = useCallback(
    async (updates: Partial<ProjectInfo>) => {
      const now = new Date().toISOString();
      commitState((prev) => ({
        ...prev,
        projectInfo: { ...prev.projectInfo, ...updates, updatedAt: now },
      }));
      if (isSupabaseConfigured && supabase) {
        const next = { ...state.projectInfo, ...updates, updatedAt: now };
        await supabase.from('project_info').upsert({
          id: 'main',
          title_ml: next.titleMl,
          title_en: next.titleEn,
          heading_ml: next.headingMl,
          heading_en: next.headingEn,
          intro_ml: next.introMl,
          intro_en: next.introEn,
          details_ml: next.detailsMl,
          details_en: next.detailsEn,
          location_ml: next.locationMl,
          location_en: next.locationEn,
          target_amount: next.targetAmount,
          bank_name: next.bankName,
          account_number: next.accountNumber,
          ifsc_code: next.ifscCode,
          upi_id: next.upiId,
          whatsapp_number: next.whatsappNumber,
          whatsapp_message_ml: next.whatsappMessageMl,
          whatsapp_message_en: next.whatsappMessageEn,
          organizer_name_ml: next.organizerNameMl,
          organizer_name_en: next.organizerNameEn,
          organizer_phone: next.organizerPhone,
          updated_at: now,
        });
      }
      broadcastPublishedUpdate();
      showToast('Project information updated');
    },
    [commitState, showToast, state.projectInfo]
  );

  const upsertCategory = useCallback(
    async (category: MaterialCategory) => {
      const now = new Date().toISOString();
      const updatedCat = { ...category, updatedAt: now };
      commitState((prev) => {
        const exists = prev.categories.some((c) => c.id === updatedCat.id);
        const categories = exists
          ? prev.categories.map((c) => (c.id === updatedCat.id ? updatedCat : c))
          : [...prev.categories, updatedCat];
        return { ...prev, categories };
      });
      if (isSupabaseConfigured && supabase) {
        await supabase.from('material_categories').upsert({
          id: updatedCat.id.startsWith('cat-') ? undefined : updatedCat.id,
          slug: updatedCat.slug,
          name_ml: updatedCat.nameMl,
          name_en: updatedCat.nameEn,
          unit_ml: updatedCat.unitMl,
          unit_en: updatedCat.unitEn,
          target_qty: updatedCat.targetQty,
          collected_qty: updatedCat.collectedQty,
          unit_price: updatedCat.unitPrice,
          estimated_budget: updatedCat.estimatedBudget,
          collected_amount: updatedCat.collectedAmount,
          display_order: updatedCat.displayOrder,
          is_active: updatedCat.isActive,
          icon: updatedCat.icon,
          updated_at: now,
        });
      }
      broadcastPublishedUpdate();
      showToast('Material category saved');
    },
    [commitState, showToast]
  );

  const deleteCategory = useCallback(
    async (id: string) => {
      commitState((prev) => ({
        ...prev,
        categories: prev.categories.filter((c) => c.id !== id),
      }));
      if (isSupabaseConfigured && supabase && !id.startsWith('cat-')) {
        await supabase.from('material_categories').delete().eq('id', id);
      }
      broadcastPublishedUpdate();
      showToast('Material category removed');
    },
    [commitState, showToast]
  );

  const reorderCategories = useCallback(
    async (orderedIds: string[]) => {
      const now = new Date().toISOString();
      commitState((prev) => {
        const map = new Map(prev.categories.map((c) => [c.id, c]));
        const reordered = orderedIds
          .map((id, idx) => {
            const cat = map.get(id);
            return cat ? { ...cat, displayOrder: idx + 1, updatedAt: now } : null;
          })
          .filter(Boolean) as MaterialCategory[];
        return { ...prev, categories: reordered };
      });
      broadcastPublishedUpdate();
    },
    [commitState]
  );

  const upsertContributor = useCallback(
    async (contributor: Contributor) => {
      commitState((prev) => {
        const exists = prev.contributors.some((c) => c.id === contributor.id);
        const contributors = exists
          ? prev.contributors.map((c) => (c.id === contributor.id ? contributor : c))
          : [contributor, ...prev.contributors];
        return { ...prev, contributors };
      });
      if (isSupabaseConfigured && supabase) {
        await supabase.from('contributors').upsert({
          id: contributor.id.startsWith('con-') ? undefined : contributor.id,
          category_id: contributor.categoryId || null,
          contributor_name: contributor.contributorName,
          is_anonymous: contributor.isAnonymous,
          quantity: contributor.quantity,
          amount: contributor.amount,
          note_ml: contributor.noteMl,
          note_en: contributor.noteEn,
          contributed_at: contributor.contributedAt,
          is_verified: contributor.isVerified,
        });
      }
      broadcastPublishedUpdate();
      showToast('Contributor saved');
    },
    [commitState, showToast]
  );

  const deleteContributor = useCallback(
    async (id: string) => {
      commitState((prev) => ({
        ...prev,
        contributors: prev.contributors.filter((c) => c.id !== id),
      }));
      if (isSupabaseConfigured && supabase && !id.startsWith('con-')) {
        await supabase.from('contributors').delete().eq('id', id);
      }
      broadcastPublishedUpdate();
      showToast('Contributor removed');
    },
    [commitState, showToast]
  );

  const updateDraftSettings = useCallback(
    async (updates: Partial<ViewerSettings>) => {
      const now = new Date().toISOString();
      commitState((prev) => ({
        ...prev,
        draft: {
          ...prev.draft,
          settings: { ...prev.draft.settings, ...updates, updatedAt: now },
        },
      }));
    },
    [commitState]
  );

  const updateDraftBanner = useCallback(
    async (updates: Partial<BannerSettings>) => {
      const now = new Date().toISOString();
      commitState((prev) => ({
        ...prev,
        draft: {
          ...prev.draft,
          banner: { ...prev.draft.banner, ...updates, updatedAt: now },
        },
      }));
    },
    [commitState]
  );

  const uploadBannerImage = useCallback(
    async (blob: Blob, dataUrl: string, mimeType: string) => {
      const prevStoragePath = state.draft.banner.storagePath;
      if (isSupabaseConfigured && supabase) {
        const uploaded = await uploadBannerToSupabase(blob, mimeType);
        if (uploaded) {
          if (prevStoragePath) {
            await deleteBannerFromSupabase(prevStoragePath);
          }
          await updateDraftBanner({
            imageUrl: uploaded.publicUrl,
            storagePath: uploaded.storagePath,
            isActive: true,
          });
          showToast('Banner uploaded & optimized to Supabase Storage (saved in draft)');
          return;
        }
      }
      await updateDraftBanner({
        imageUrl: dataUrl,
        storagePath: '',
        isActive: true,
      });
      showToast('Banner image optimized and saved to draft');
    },
    [showToast, state.draft.banner.storagePath, updateDraftBanner]
  );

  const removeBannerImage = useCallback(async () => {
    if (isSupabaseConfigured && state.draft.banner.storagePath) {
      await deleteBannerFromSupabase(state.draft.banner.storagePath);
    }
    await updateDraftBanner({
      imageUrl: '',
      storagePath: '',
    });
    showToast('Banner image removed from draft');
  }, [showToast, state.draft.banner.storagePath, updateDraftBanner]);

  const updateDraftSections = useCallback(
    async (sections: ViewerSectionConfig[]) => {
      const now = new Date().toISOString();
      const normalized = sections.map((s, idx) => ({
        ...s,
        sortOrder: idx + 1,
        updatedAt: now,
      }));
      commitState((prev) => ({
        ...prev,
        draft: {
          ...prev.draft,
          sections: normalized,
        },
      }));
    },
    [commitState]
  );

  const updateDraftSection = useCallback(
    async (
      sectionKey: ViewerSectionConfig['sectionKey'],
      updates: Partial<ViewerSectionConfig>
    ) => {
      const now = new Date().toISOString();
      commitState((prev) => ({
        ...prev,
        draft: {
          ...prev.draft,
          sections: prev.draft.sections.map((s) =>
            s.sectionKey === sectionKey ? { ...s, ...updates, updatedAt: now } : s
          ),
        },
      }));
    },
    [commitState]
  );

  const updateDraftTranslation = useCallback(
    async (translationKey: string, updates: Partial<ViewerTranslation>) => {
      const now = new Date().toISOString();
      commitState((prev) => {
        const existing = prev.draft.translations[translationKey];
        if (!existing) return prev;
        return {
          ...prev,
          draft: {
            ...prev.draft,
            translations: {
              ...prev.draft.translations,
              [translationKey]: { ...existing, ...updates, updatedAt: now },
            },
          },
        };
      });
    },
    [commitState]
  );

  const saveAsDraft = useCallback(async () => {
    if (isSupabaseConfigured) {
      await saveRemoteDraftBundle(state.draft);
    }
    saveLocalState(state);
    recordAudit('SAVE_DRAFT', 'Saved viewer customization changes as draft');
    showToast('Changes saved as draft (public page unchanged)');
  }, [recordAudit, showToast, state]);

  const publishChanges = useCallback(async () => {
    const publishedAt = isSupabaseConfigured
      ? await (async () => {
          await saveRemoteDraftBundle(state.draft);
          return await publishRemoteChanges();
        })()
      : new Date().toISOString();

    commitState((prev) => {
      const nextDraft: ViewerBundle = {
        ...prev.draft,
        settings: { ...prev.draft.settings, publishedAt },
      };
      return {
        ...prev,
        draft: nextDraft,
        published: cloneBundleAs(nextDraft, 'published'),
        hasUnpublishedChanges: false,
      };
    });

    broadcastPublishedUpdate();
    recordAudit('PUBLISH_CHANGES', 'Published draft viewer settings to live website');
    showToast('Published! Public viewer page is now live with your changes.');
  }, [commitState, recordAudit, showToast, state.draft]);

  const discardDraftChanges = useCallback(async () => {
    commitState((prev) => ({
      ...prev,
      draft: cloneBundleAs(prev.published, 'draft'),
      hasUnpublishedChanges: false,
    }));
    if (isSupabaseConfigured) {
      await saveRemoteDraftBundle(cloneBundleAs(state.published, 'draft'));
    }
    showToast('Draft reset to match live published version');
  }, [commitState, showToast, state.published]);

  const addAdminUser = useCallback(
    async (admin: Omit<AdminUserRecord, 'id' | 'createdAt'>) => {
      const record: AdminUserRecord = {
        ...admin,
        id: `admin-${Date.now()}`,
        createdAt: new Date().toISOString(),
      };
      commitState((prev) => ({
        ...prev,
        admins: [...prev.admins, record],
      }));
      if (isSupabaseConfigured && supabase) {
        await supabase.from('admin_users').insert({
          email: record.email,
          full_name: record.fullName,
          role: record.role,
          is_active: record.isActive,
        });
      }
      recordAudit('ADD_ADMIN', `Added admin user ${record.email} (${record.role})`);
      showToast('Admin user added');
    },
    [commitState, recordAudit, showToast]
  );

  const toggleAdminUser = useCallback(
    async (id: string) => {
      commitState((prev) => ({
        ...prev,
        admins: prev.admins.map((a) => (a.id === id ? { ...a, isActive: !a.isActive } : a)),
      }));
      recordAudit('TOGGLE_ADMIN', `Toggled active status for admin ${id}`);
    },
    [commitState, recordAudit]
  );

  return (
    <AppContext.Provider
      value={{
        state,
        loading,
        viewerLanguage,
        setViewerLanguage,
        isSupabaseMode: isSupabaseConfigured,
        isAdminAuthenticated,
        adminEmail,
        signInAdmin,
        signOutAdmin,
        updateProjectInfo,
        upsertCategory,
        deleteCategory,
        reorderCategories,
        upsertContributor,
        deleteContributor,
        updateDraftSettings,
        updateDraftBanner,
        uploadBannerImage,
        removeBannerImage,
        updateDraftSections,
        updateDraftSection,
        updateDraftTranslation,
        saveAsDraft,
        publishChanges,
        discardDraftChanges,
        addAdminUser,
        toggleAdminUser,
        recordAudit,
        toastMessage,
        showToast,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used within AppProvider');
  }
  return ctx;
}
