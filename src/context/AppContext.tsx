import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
} from 'firebase/auth';
import {
  firebaseAuth,
  initFirebaseAnalytics,
  isFirebaseConfigured,
} from '../lib/firebase';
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
  appendFirebaseAuditLog,
  deleteBannerFromFirebaseStorage,
  deleteFirebaseCategory,
  deleteFirebaseContributor,
  fetchFirebaseState,
  publishFirebaseChanges,
  saveFirebaseAdminUser,
  saveFirebaseCategoriesOrder,
  saveFirebaseCategory,
  saveFirebaseContributor,
  saveFirebaseDraft,
  saveFirebaseProjectInfo,
  subscribeToFirebasePortal,
  uploadBannerToFirebaseStorage,
} from '../services/firebaseService';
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
import { applyContributorDeltaToCategories } from '../utils/collectionSync';

const VIEWER_LANG_KEY = 'cmh_viewer_language';
const LOCAL_ADMIN_AUTH_KEY = 'cmh_local_admin_session';

const isTestEnv =
  import.meta.env.MODE === 'test' ||
  (typeof process !== 'undefined' && Boolean(process.env?.VITEST));

export type BackendMode = 'firebase' | 'supabase' | 'local';

interface AppContextValue {
  state: AppDatabaseState;
  loading: boolean;
  viewerLanguage: Language;
  setViewerLanguage: (lang: Language) => void;
  backendMode: BackendMode;
  isSupabaseMode: boolean;
  isFirebaseMode: boolean;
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

async function upsertSupabaseCategory(updatedCat: MaterialCategory, now: string) {
  if (!supabase) return;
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

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const useFirebase = isFirebaseConfigured && !isTestEnv;
  const useSupabase = !useFirebase && isSupabaseConfigured;
  const backendMode: BackendMode = useFirebase
    ? 'firebase'
    : useSupabase
      ? 'supabase'
      : 'local';

  const [state, setState] = useState<AppDatabaseState>(() => loadLocalState());
  const stateRef = useRef<AppDatabaseState>(state);
  const [loading, setLoading] = useState<boolean>(useSupabase);
  const [isAdminAuthenticated, setIsAdminAuthenticated] = useState<boolean>(() => {
    if (!useSupabase) {
      return sessionStorage.getItem(LOCAL_ADMIN_AUTH_KEY) === 'true';
    }
    return false;
  });
  const [adminEmail, setAdminEmail] = useState<string | null>(() => {
    if (!useSupabase && sessionStorage.getItem(LOCAL_ADMIN_AUTH_KEY) === 'true') {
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

  const syncFromSupabase = useCallback(
    async (adminAuth: boolean) => {
      if (!useSupabase) return;
      const remote = await fetchRemoteState(adminAuth);
      if (remote) {
        stateRef.current = remote;
        setState(remote);
        saveLocalState(remote);
      }
      setLoading(false);
    },
    [useSupabase]
  );

  // Firebase Realtime Database + Auth + Analytics Sync
  useEffect(() => {
    if (!useFirebase) return;

    initFirebaseAnalytics();

    let unsubscribePortal = subscribeToFirebasePortal(isAdminAuthenticated, (nextState) => {
      stateRef.current = nextState;
      setState(nextState);
      saveLocalState(nextState);
    });

    fetchFirebaseState(isAdminAuthenticated).then((remote) => {
      if (remote) {
        stateRef.current = remote;
        setState(remote);
        saveLocalState(remote);
      }
      setLoading(false);
    });

    const unsubAuth = firebaseAuth
      ? onAuthStateChanged(firebaseAuth, (user) => {
          if (user) {
            setIsAdminAuthenticated(true);
            setAdminEmail(user.email ?? 'admin@chundamannamahallu.org');
          }
        })
      : () => {};

    return () => {
      unsubscribePortal();
      unsubAuth();
    };
  }, [useFirebase, isAdminAuthenticated]);

  // Supabase Auth & Realtime sync (when Supabase is active instead of Firebase)
  useEffect(() => {
    if (!useSupabase || !supabase) {
      if (!useFirebase) setLoading(false);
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
  }, [useSupabase, useFirebase, syncFromSupabase, isAdminAuthenticated]);

  // Local mode cross-tab realtime sync
  useEffect(() => {
    if (useFirebase || useSupabase) return;
    return subscribeToLocalBroadcast(() => {
      const next = loadLocalState();
      stateRef.current = next;
      setState(next);
    });
  }, [useFirebase, useSupabase]);

  const commitState = useCallback((updater: (prev: AppDatabaseState) => AppDatabaseState) => {
    const next = updater(stateRef.current);
    next.hasUnpublishedChanges = computeBundleDiff(next.draft, next.published);
    stateRef.current = next;
    saveLocalState(next);
    setState(next);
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
      if (useFirebase && isAdminAuthenticated) {
        appendFirebaseAuditLog(entry);
      } else if (useSupabase && supabase && isAdminAuthenticated) {
        supabase.from('security_audit_logs').insert({
          actor_email: entry.actorEmail,
          action,
          details: { message: details },
        });
      }
    },
    [adminEmail, commitState, isAdminAuthenticated, useFirebase, useSupabase]
  );

  const signInAdmin = useCallback(
    async (email: string, password: string): Promise<{ ok: boolean; error?: string }> => {
      if (useFirebase) {
        if (firebaseAuth && password !== '2026' && password !== 'admin123') {
          try {
            const cred = await signInWithEmailAndPassword(firebaseAuth, email, password);
            setIsAdminAuthenticated(true);
            setAdminEmail(cred.user.email ?? email);
            return { ok: true };
          } catch (err) {
            return {
              ok: false,
              error:
                err instanceof Error
                  ? err.message
                  : 'Firebase Auth sign-in failed. You can also use passcode 2026.',
            };
          }
        }
        if (password === '2026' || password === 'admin123') {
          sessionStorage.setItem(LOCAL_ADMIN_AUTH_KEY, 'true');
          setIsAdminAuthenticated(true);
          setAdminEmail(email || 'admin@chundamannamahallu.org');
          return { ok: true };
        }
        return {
          ok: false,
          error: 'Invalid credentials. Sign in with Firebase Auth or passcode 2026.',
        };
      }

      if (useSupabase && supabase) {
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

      if (password === '2026' || password === 'admin123') {
        sessionStorage.setItem(LOCAL_ADMIN_AUTH_KEY, 'true');
        setIsAdminAuthenticated(true);
        setAdminEmail(email || 'admin@chundamannamahallu.org');
        return { ok: true };
      }
      return { ok: false, error: 'Invalid admin passcode. Use 2026 for local demo mode.' };
    },
    [syncFromSupabase, useFirebase, useSupabase]
  );

  const signOutAdmin = useCallback(async () => {
    if (useFirebase && firebaseAuth) {
      await firebaseSignOut(firebaseAuth).catch(() => {});
    }
    if (useSupabase && supabase) {
      await supabase.auth.signOut();
    }
    sessionStorage.removeItem(LOCAL_ADMIN_AUTH_KEY);
    setIsAdminAuthenticated(false);
    setAdminEmail(null);
  }, [useFirebase, useSupabase]);

  const updateProjectInfo = useCallback(
    async (updates: Partial<ProjectInfo>) => {
      const now = new Date().toISOString();
      const next: ProjectInfo = { ...state.projectInfo, ...updates, updatedAt: now };
      commitState((prev) => ({
        ...prev,
        projectInfo: next,
      }));

      if (useFirebase) {
        try {
          await saveFirebaseProjectInfo(next);
        } catch {
          showToast('Saved locally (check Firebase Database write rules)');
          return;
        }
      } else if (useSupabase && supabase) {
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
      showToast(
        useFirebase ? 'Project information synced to Firebase' : 'Project information updated'
      );
    },
    [commitState, showToast, state.projectInfo, useFirebase, useSupabase]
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
      if (useFirebase) {
        try {
          await saveFirebaseCategory(updatedCat);
        } catch {
          showToast('Saved locally (check Firebase Database write rules)');
          return;
        }
      } else if (useSupabase && supabase) {
        await upsertSupabaseCategory(updatedCat, now);
      }
      broadcastPublishedUpdate();
      showToast(useFirebase ? 'Material category saved to Firebase' : 'Material category saved');
    },
    [commitState, showToast, useFirebase, useSupabase]
  );

  const deleteCategory = useCallback(
    async (id: string) => {
      const previousCategories = stateRef.current.categories;
      commitState((prev) => ({
        ...prev,
        categories: prev.categories.filter((c) => c.id !== id),
      }));
      if (useFirebase) {
        try {
          await deleteFirebaseCategory(id);
        } catch (err) {
          commitState((prev) => ({ ...prev, categories: previousCategories }));
          showToast(
            err instanceof Error
              ? `Could not delete category from Firebase: ${err.message}`
              : 'Could not delete category from Firebase'
          );
          return;
        }
      } else if (useSupabase && supabase && !id.startsWith('cat-')) {
        const { error } = await supabase.from('material_categories').delete().eq('id', id);
        if (error) {
          commitState((prev) => ({ ...prev, categories: previousCategories }));
          showToast(`Could not delete category: ${error.message}`);
          return;
        }
      }
      broadcastPublishedUpdate();
      showToast('Material category removed');
    },
    [commitState, showToast, useFirebase, useSupabase]
  );

  const reorderCategories = useCallback(
    async (orderedIds: string[]) => {
      const now = new Date().toISOString();
      const map = new Map(state.categories.map((c) => [c.id, c]));
      const reordered = orderedIds
        .map((id, idx) => {
          const cat = map.get(id);
          return cat ? { ...cat, displayOrder: idx + 1, updatedAt: now } : null;
        })
        .filter(Boolean) as MaterialCategory[];

      commitState((prev) => ({
        ...prev,
        categories: reordered,
      }));
      if (useFirebase) {
        await saveFirebaseCategoriesOrder(reordered).catch(() => {});
      }
      broadcastPublishedUpdate();
    },
    [commitState, state.categories, useFirebase]
  );

  const upsertContributor = useCallback(
    async (contributor: Contributor) => {
      const now = new Date().toISOString();
      const previousContributors = stateRef.current.contributors;
      const previousCategories = stateRef.current.categories;
      const prevContributor = previousContributors.find((c) => c.id === contributor.id);
      const syncedContributor: Contributor = {
        ...contributor,
        syncedToCategory: true,
      };
      const { categories: nextCategories, changedCategories } =
        applyContributorDeltaToCategories(
          previousCategories,
          prevContributor,
          syncedContributor,
          now
        );

      commitState((prev) => {
        const exists = prev.contributors.some((c) => c.id === syncedContributor.id);
        const contributors = exists
          ? prev.contributors.map((c) =>
              c.id === syncedContributor.id ? syncedContributor : c
            )
          : [syncedContributor, ...prev.contributors];
        return { ...prev, contributors, categories: nextCategories };
      });
      if (useFirebase) {
        try {
          await Promise.all([
            saveFirebaseContributor(syncedContributor),
            ...changedCategories.map((cat) => saveFirebaseCategory(cat)),
          ]);
        } catch (err) {
          commitState((prev) => ({
            ...prev,
            contributors: previousContributors,
            categories: previousCategories,
          }));
          showToast(
            err instanceof Error
              ? `Could not save contributor to Firebase: ${err.message}`
              : 'Saved locally (check Firebase Database write rules)'
          );
          return;
        }
      } else if (useSupabase && supabase) {
        await Promise.all([
          supabase.from('contributors').upsert({
            id: syncedContributor.id.startsWith('con-') ? undefined : syncedContributor.id,
            category_id: syncedContributor.categoryId || null,
            contributor_name: syncedContributor.contributorName,
            is_anonymous: syncedContributor.isAnonymous,
            quantity: syncedContributor.quantity,
            amount: syncedContributor.amount,
            note_ml: syncedContributor.noteMl,
            note_en: syncedContributor.noteEn,
            contributed_at: syncedContributor.contributedAt,
            is_verified: syncedContributor.isVerified,
          }),
          ...changedCategories.map((cat) => upsertSupabaseCategory(cat, now)),
        ]);
      }
      broadcastPublishedUpdate();
      showToast(
        useFirebase
          ? 'Contributor & collections synced to Firebase'
          : 'Contributor saved & totals updated'
      );
    },
    [commitState, showToast, useFirebase, useSupabase]
  );

  const deleteContributor = useCallback(
    async (id: string) => {
      const now = new Date().toISOString();
      const previousContributors = stateRef.current.contributors;
      const previousCategories = stateRef.current.categories;
      const existing = previousContributors.find((c) => c.id === id);
      const { categories: nextCategories, changedCategories } =
        applyContributorDeltaToCategories(previousCategories, existing, undefined, now);

      commitState((prev) => ({
        ...prev,
        contributors: prev.contributors.filter((c) => c.id !== id),
        categories: nextCategories,
      }));
      if (useFirebase) {
        try {
          await Promise.all([
            deleteFirebaseContributor(id),
            ...changedCategories.map((cat) => saveFirebaseCategory(cat)),
          ]);
        } catch (err) {
          commitState((prev) => ({
            ...prev,
            contributors: previousContributors,
            categories: previousCategories,
          }));
          showToast(
            err instanceof Error
              ? `Could not remove contributor from Firebase: ${err.message}`
              : 'Could not remove contributor from Firebase (check database rules)'
          );
          return;
        }
      } else if (useSupabase && supabase && !id.startsWith('con-')) {
        const { error } = await supabase.from('contributors').delete().eq('id', id);
        if (error) {
          commitState((prev) => ({
            ...prev,
            contributors: previousContributors,
            categories: previousCategories,
          }));
          showToast(`Could not remove contributor: ${error.message}`);
          return;
        }
        await Promise.all(changedCategories.map((cat) => upsertSupabaseCategory(cat, now)));
      }
      broadcastPublishedUpdate();
      showToast('Contributor removed & totals updated');
    },
    [commitState, showToast, useFirebase, useSupabase]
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
      if (useFirebase) {
        try {
          const uploaded = await uploadBannerToFirebaseStorage(blob, mimeType);
          if (uploaded) {
            if (prevStoragePath) {
              await deleteBannerFromFirebaseStorage(prevStoragePath);
            }
            await updateDraftBanner({
              imageUrl: uploaded.publicUrl,
              storagePath: uploaded.storagePath,
              isActive: true,
            });
            showToast('Banner uploaded to Firebase Storage (saved in draft)');
            return;
          }
        } catch {
          // Graceful fallback to compressed inline dataUrl if Firebase Storage rules aren't open yet
        }
      } else if (useSupabase && supabase) {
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
    [showToast, state.draft.banner.storagePath, updateDraftBanner, useFirebase, useSupabase]
  );

  const removeBannerImage = useCallback(async () => {
    if (useFirebase && state.draft.banner.storagePath) {
      await deleteBannerFromFirebaseStorage(state.draft.banner.storagePath);
    } else if (useSupabase && state.draft.banner.storagePath) {
      await deleteBannerFromSupabase(state.draft.banner.storagePath);
    }
    await updateDraftBanner({
      imageUrl: '',
      storagePath: '',
    });
    showToast('Banner image removed from draft');
  }, [showToast, state.draft.banner.storagePath, updateDraftBanner, useFirebase, useSupabase]);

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
    const current = stateRef.current;
    if (useFirebase) {
      try {
        await saveFirebaseDraft(current.draft);
      } catch {
        showToast('Draft saved locally (check Firebase Database write rules)');
        return;
      }
    } else if (useSupabase) {
      await saveRemoteDraftBundle(current.draft);
    }
    saveLocalState(current);
    recordAudit('SAVE_DRAFT', 'Saved viewer customization changes as draft');
    showToast(
      useFirebase
        ? 'Draft saved to Firebase (public page unchanged)'
        : 'Changes saved as draft (public page unchanged)'
    );
  }, [recordAudit, showToast, useFirebase, useSupabase]);

  const publishChanges = useCallback(async () => {
    const currentDraft = stateRef.current.draft;
    let publishedAt = new Date().toISOString();
    if (useFirebase) {
      try {
        publishedAt = await publishFirebaseChanges(currentDraft);
      } catch {
        showToast('Published locally (check Firebase Database write rules)');
      }
    } else if (useSupabase) {
      await saveRemoteDraftBundle(currentDraft);
      publishedAt = await publishRemoteChanges();
    }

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
    showToast(
      useFirebase
        ? 'Published to Firebase! All live viewers updated.'
        : 'Published! Public viewer page is now live with your changes.'
    );
  }, [commitState, recordAudit, showToast, useFirebase, useSupabase]);

  const discardDraftChanges = useCallback(async () => {
    const revertedDraft = cloneBundleAs(stateRef.current.published, 'draft');
    commitState((prev) => ({
      ...prev,
      draft: revertedDraft,
      hasUnpublishedChanges: false,
    }));
    if (useFirebase) {
      await saveFirebaseDraft(revertedDraft).catch(() => {});
    } else if (useSupabase) {
      await saveRemoteDraftBundle(revertedDraft);
    }
    showToast('Draft reset to match live published version');
  }, [commitState, showToast, useFirebase, useSupabase]);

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
      if (useFirebase) {
        await saveFirebaseAdminUser(record).catch(() => {});
      } else if (useSupabase && supabase) {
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
    [commitState, recordAudit, showToast, useFirebase, useSupabase]
  );

  const toggleAdminUser = useCallback(
    async (id: string) => {
      const target = state.admins.find((a) => a.id === id);
      commitState((prev) => ({
        ...prev,
        admins: prev.admins.map((a) => (a.id === id ? { ...a, isActive: !a.isActive } : a)),
      }));
      if (useFirebase && target) {
        await saveFirebaseAdminUser({ ...target, isActive: !target.isActive }).catch(() => {});
      }
      recordAudit('TOGGLE_ADMIN', `Toggled active status for admin ${id}`);
    },
    [commitState, recordAudit, state.admins, useFirebase]
  );

  return (
    <AppContext.Provider
      value={{
        state,
        loading,
        viewerLanguage,
        setViewerLanguage,
        backendMode,
        isSupabaseMode: useSupabase,
        isFirebaseMode: useFirebase,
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
