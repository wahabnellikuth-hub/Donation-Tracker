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

function normalizeCollection<T>(raw: unknown, fallback: T[]): T[] {
  if (!raw) return fallback;
  if (Array.isArray(raw)) {
    return raw.filter(Boolean) as T[];
  }
  if (typeof raw === 'object') {
    return Object.values(raw as Record<string, T>).filter(Boolean);
  }
  return fallback;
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
    sections: normalizeCollection(obj.sections, fallback.sections),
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

  const categories = normalizeCollection<MaterialCategory>(
    rawPortal.categories,
    fallback.categories
  );

  const contributors = normalizeCollection<Contributor>(
    rawPortal.contributors,
    fallback.contributors
  ).sort(
    (a, b) =>
      new Date(b.contributedAt).getTime() - new Date(a.contributedAt).getTime()
  );

  const published = normalizeBundle(rawPortal.published, fallback.published);
  const draft = isAdminAuthenticated
    ? normalizeBundle(rawPortal.draft, cloneBundleAs(published, 'draft'))
    : cloneBundleAs(published, 'draft');

  const admins = isAdminAuthenticated
    ? normalizeCollection<AdminUserRecord>(rawPortal.admins, fallback.admins)
    : fallback.admins;

  const auditLogs = isAdminAuthenticated
    ? normalizeCollection<SecurityAuditLog>(rawPortal.auditLogs, fallback.auditLogs)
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

export async function saveFirebaseCategory(category: MaterialCategory): Promise<void> {
  if (!rtdb) return;
  await set(ref(rtdb, `portal/categories/${category.id}`), sanitizeForRtdb(category));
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

export async function deleteFirebaseCategory(id: string): Promise<void> {
  if (!rtdb) return;
  await remove(ref(rtdb, `portal/categories/${id}`));
}

export async function saveFirebaseContributor(contributor: Contributor): Promise<void> {
  if (!rtdb) return;
  await set(
    ref(rtdb, `portal/contributors/${contributor.id}`),
    sanitizeForRtdb(contributor)
  );
}

export async function deleteFirebaseContributor(id: string): Promise<void> {
  if (!rtdb) return;
  await remove(ref(rtdb, `portal/contributors/${id}`));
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
