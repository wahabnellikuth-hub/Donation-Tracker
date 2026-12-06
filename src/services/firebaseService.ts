import { get, onValue, push, ref, remove, set, update } from 'firebase/database';
import {
  deleteObject,
  getDownloadURL,
  ref as storageRef,
  uploadBytes,
} from 'firebase/storage';
import { createInitialAppState } from '../data/defaultState';
import { firebaseStorage, rtdb } from '../lib/firebase';
import {
  AdminUserRecord,
  AppDatabaseState,
  Contributor,
  MaterialCategory,
  ProjectInfo,
  SecurityAuditLog,
  ViewerBundle,
} from '../types/tracker';
import { cloneBundleAs } from './dataService';

/**
 * Firebase Realtime Database rejects `undefined` values anywhere in payloads.
 * Recursively strips `undefined` properties before writing to RTDB.
 */
export function sanitizeForRtdb<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => sanitizeForRtdb(item)) as unknown as T;
  }
  if (value !== null && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = sanitizeForRtdb(v);
      }
    }
    return out as T;
  }
  return value;
}

function normalizeCollection<T extends { id?: string }>(
  raw: unknown,
  fallback: T[],
  useFallbackWhenMissing = true
): T[] {
  if (!raw) return useFallbackWhenMissing ? fallback : [];
  if (Array.isArray(raw)) {
    return raw
      .map((item, idx) =>
        item && typeof item === 'object'
          ? ({ ...item, id: (item as T).id || String(idx) } as T)
          : null
      )
      .filter(Boolean) as T[];
  }
  if (typeof raw === 'object') {
    return Object.entries(raw as Record<string, T>)
      .map(([key, item]) =>
        item && typeof item === 'object'
          ? ({ ...item, id: item.id || key } as T)
          : null
      )
      .filter(Boolean) as T[];
  }
  return useFallbackWhenMissing ? fallback : [];
}

function normalizeBundle(raw: unknown, fallback: ViewerBundle): ViewerBundle {
  if (!raw || typeof raw !== 'object') return fallback;
  const obj = raw as Partial<ViewerBundle>;
  return {
    settings: {
      ...fallback.settings,
      ...(obj.settings ?? {}),
      carouselSettings: {
        ...fallback.settings.carouselSettings,
        ...(obj.settings?.carouselSettings ?? {}),
      },
      donorSettings: {
        ...fallback.settings.donorSettings,
        ...(obj.settings?.donorSettings ?? {}),
      },
    },
    banner: {
      ...fallback.banner,
      ...(obj.banner ?? {}),
    },
    sections: normalizeCollection(obj.sections, fallback.sections, true),
    translations: {
      ...fallback.translations,
      ...(obj.translations ?? {}),
    },
  };
}

export function buildStateFromPortalSnapshot(
  rawPortal: Record<string, unknown> | null,
  isAdminAuthenticated: boolean
): AppDatabaseState {
  const fallback = createInitialAppState();
  if (!rawPortal) return fallback;

  const projectInfo: ProjectInfo = rawPortal.projectInfo
    ? { ...fallback.projectInfo, ...(rawPortal.projectInfo as Partial<ProjectInfo>) }
    : fallback.projectInfo;

  const isPortalInitialized = Boolean(
    rawPortal.published || rawPortal.projectInfo || rawPortal.draft
  );

  const categories = normalizeCollection<MaterialCategory>(
    rawPortal.categories,
    fallback.categories,
    !isPortalInitialized
  );

  const contributors = normalizeCollection<Contributor>(
    rawPortal.contributors,
    fallback.contributors,
    !isPortalInitialized
  ).sort(
    (a, b) =>
      new Date(b.contributedAt).getTime() - new Date(a.contributedAt).getTime()
  );

  const published = normalizeBundle(rawPortal.published, fallback.published);
  const draft = isAdminAuthenticated
    ? normalizeBundle(rawPortal.draft, cloneBundleAs(published, 'draft'))
    : cloneBundleAs(published, 'draft');

  const admins = isAdminAuthenticated
    ? normalizeCollection<AdminUserRecord>(rawPortal.admins, fallback.admins, true)
    : fallback.admins;

  const auditLogs = isAdminAuthenticated
    ? normalizeCollection<SecurityAuditLog>(
        rawPortal.auditLogs,
        fallback.auditLogs,
        false
      )
        .slice()
        .sort(
          (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        )
    : fallback.auditLogs;

  return {
    projectInfo,
    categories,
    contributors,
    draft,
    published,
    admins,
    auditLogs,
    hasUnpublishedChanges:
      JSON.stringify(draft) !== JSON.stringify(cloneBundleAs(published, 'draft')),
  };
}

export async function seedFirebaseIfEmpty(): Promise<void> {
  if (!rtdb) return;
  try {
    const publishedSnap = await get(ref(rtdb, 'portal/published'));
    if (publishedSnap.exists()) return;

    const initial = createInitialAppState();
    await set(
      ref(rtdb, 'portal'),
      sanitizeForRtdb({
        projectInfo: initial.projectInfo,
        categories: Object.fromEntries(initial.categories.map((c) => [c.id, c])),
        contributors: Object.fromEntries(initial.contributors.map((c) => [c.id, c])),
        published: initial.published,
        draft: initial.draft,
        admins: Object.fromEntries(initial.admins.map((a) => [a.id, a])),
      })
    );
  } catch {
    // Ignore permission errors on read-only clients
  }
}

export async function fetchFirebaseState(
  isAdminAuthenticated: boolean
): Promise<AppDatabaseState | null> {
  if (!rtdb) return null;
  try {
    await seedFirebaseIfEmpty();
    const snap = await get(ref(rtdb, 'portal'));
    if (!snap.exists()) return null;
    return buildStateFromPortalSnapshot(
      snap.val() as Record<string, unknown>,
      isAdminAuthenticated
    );
  } catch {
    return null;
  }
}

export function subscribeToFirebasePortal(
  isAdminAuthenticated: boolean,
  onData: (state: AppDatabaseState) => void
): () => void {
  if (!rtdb) return () => {};
  const portalRef = ref(rtdb, 'portal');
  return onValue(
    portalRef,
    (snap) => {
      if (!snap.exists()) return;
      const next = buildStateFromPortalSnapshot(
        snap.val() as Record<string, unknown>,
        isAdminAuthenticated
      );
      onData(next);
    },
    () => {
      // Ignore permission denied on restricted paths cleanly
    }
  );
}

export async function saveFirebaseProjectInfo(projectInfo: ProjectInfo): Promise<void> {
  if (!rtdb) return;
  await set(ref(rtdb, 'portal/projectInfo'), sanitizeForRtdb(projectInfo));
}

async function upsertFirebaseCollectionItem<T extends { id: string }>(
  collectionPath: 'categories' | 'contributors',
  item: T
): Promise<void> {
  if (!rtdb) return;
  const colRef = ref(rtdb, `portal/${collectionPath}`);
  const updates: Record<string, unknown> = {
    [item.id]: sanitizeForRtdb(item),
  };

  try {
    const snap = await get(colRef);
    if (snap.exists()) {
      const val = snap.val();
      if (Array.isArray(val)) {
        val.forEach((entry, idx) => {
          if (
            entry &&
            typeof entry === 'object' &&
            (entry as { id?: string }).id === item.id &&
            String(idx) !== item.id
          ) {
            updates[String(idx)] = null;
          }
        });
      } else if (val && typeof val === 'object') {
        for (const [key, entry] of Object.entries(val as Record<string, unknown>)) {
          if (
            key !== item.id &&
            entry &&
            typeof entry === 'object' &&
            (entry as { id?: string }).id === item.id
          ) {
            updates[key] = null;
          }
        }
      }
    }
  } catch {
    // Fallback to direct key write below if collection read fails
  }

  await update(colRef, updates);
}

export async function saveFirebaseCategory(category: MaterialCategory): Promise<void> {
  await upsertFirebaseCollectionItem('categories', category);
}

export async function saveFirebaseCategoriesOrder(
  categories: MaterialCategory[]
): Promise<void> {
  if (!rtdb) return;
  await set(
    ref(rtdb, 'portal/categories'),
    sanitizeForRtdb(Object.fromEntries(categories.map((c) => [c.id, c])))
  );
}

async function deleteFirebaseCollectionItem(
  collectionPath: 'categories' | 'contributors',
  id: string
): Promise<void> {
  if (!rtdb) return;
  const colRef = ref(rtdb, `portal/${collectionPath}`);
  const snap = await get(colRef);
  if (!snap.exists()) return;

  const val = snap.val();
  const updates: Record<string, null> = {};

  if (Array.isArray(val)) {
    val.forEach((item, idx) => {
      if (
        item &&
        typeof item === 'object' &&
        ((item as { id?: string }).id === id || String(idx) === id)
      ) {
        updates[String(idx)] = null;
      }
    });
  } else if (val && typeof val === 'object') {
    for (const [key, item] of Object.entries(val as Record<string, unknown>)) {
      const itemId =
        item && typeof item === 'object' ? (item as { id?: string }).id : undefined;
      if (key === id || itemId === id) {
        updates[key] = null;
      }
    }
  }

  if (Object.keys(updates).length > 0) {
    await update(colRef, updates);
    return;
  }

  await remove(ref(rtdb, `portal/${collectionPath}/${id}`));
}

export async function deleteFirebaseCategory(id: string): Promise<void> {
  await deleteFirebaseCollectionItem('categories', id);
}

export async function saveFirebaseContributor(contributor: Contributor): Promise<void> {
  await upsertFirebaseCollectionItem('contributors', contributor);
}

export async function deleteFirebaseContributor(id: string): Promise<void> {
  await deleteFirebaseCollectionItem('contributors', id);
}

export async function saveFirebaseDraft(draft: ViewerBundle): Promise<void> {
  if (!rtdb) return;
  await set(ref(rtdb, 'portal/draft'), sanitizeForRtdb(draft));
}

export async function publishFirebaseChanges(draft: ViewerBundle): Promise<string> {
  const publishedAt = new Date().toISOString();
  if (!rtdb) return publishedAt;

  const publishedBundle = cloneBundleAs(
    {
      ...draft,
      settings: { ...draft.settings, publishedAt },
    },
    'published'
  );

  await update(ref(rtdb, 'portal'), {
    published: sanitizeForRtdb(publishedBundle),
    'draft/settings/publishedAt': publishedAt,
  });

  return publishedAt;
}

export async function uploadBannerToFirebaseStorage(
  blob: Blob,
  mimeType: string
): Promise<{ publicUrl: string; storagePath: string } | null> {
  if (!firebaseStorage) return null;
  const ext = mimeType === 'image/webp' ? 'webp' : 'jpg';
  const path = `banners/hero/banner-${Date.now()}.${ext}`;
  const fileRef = storageRef(firebaseStorage, path);
  await uploadBytes(fileRef, blob, {
    contentType: mimeType,
    cacheControl: 'public,max-age=3600',
  });
  const publicUrl = await getDownloadURL(fileRef);
  return { publicUrl, storagePath: path };
}

export async function deleteBannerFromFirebaseStorage(storagePath: string): Promise<void> {
  if (!firebaseStorage || !storagePath) return;
  try {
    await deleteObject(storageRef(firebaseStorage, storagePath));
  } catch {
    // Ignore missing object errors
  }
}

export async function saveFirebaseAdminUser(admin: AdminUserRecord): Promise<void> {
  if (!rtdb) return;
  await set(ref(rtdb, `portal/admins/${admin.id}`), sanitizeForRtdb(admin));
}

export async function appendFirebaseAuditLog(entry: SecurityAuditLog): Promise<void> {
  if (!rtdb) return;
  try {
    const logsRef = ref(rtdb, 'portal/auditLogs');
    await set(push(logsRef), sanitizeForRtdb(entry));
  } catch {
    // Ignore if audit log write fails
  }
}
