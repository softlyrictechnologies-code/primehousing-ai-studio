import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { auth, db, FIREBASE_PROJECT_ID, FIRESTORE_DATABASE_ID } from '../../firebase';
import { formatFirebaseError } from '../../services/firebaseUtils';
import {
  FALLBACK_HERO_BANNER_PROPERTIES_COLLECTION,
  HERO_BANNERS_COLLECTION,
  HERO_BANNERS_UPDATED_EVENT,
  HERO_BANNER_ENTITY_TYPE,
  HERO_BANNER_FALLBACK_ID_PREFIX,
  mapHeroBannerDoc,
  sortHeroBanners,
  stripHeroBannerFallbackPrefix,
} from '../../services/heroBannerService';
import { deleteStorageFile } from '../../services/storageService';
import type { HeroBanner, HeroBannerInput } from '../../types/realEstate';
import { sanitizeImageUrl, sanitizeSafeUrl } from '../../utils/urlSecurity';
import { validateTextLength, validateUrl } from '../../utils/validation';
import { logAdminAction } from './adminLogService';

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function resolveActorEmail(): string {
  return String(auth.currentUser?.email || 'admin').trim().slice(0, 254);
}

function isPermissionDeniedError(error: unknown): boolean {
  const code = (error as { code?: string })?.code || '';
  const msg = String((error as { message?: string })?.message || '').toLowerCase();
  return code === 'permission-denied' || msg.includes('insufficient permissions');
}

function isNotFoundError(error: unknown): boolean {
  const code = (error as { code?: string })?.code || '';
  const msg = String((error as { message?: string })?.message || '').toLowerCase();
  return code === 'not-found' || msg.includes('no document to update');
}

function formatHeroBannerPermissionError(error: unknown, contextLabel: string): Error {
  if (isPermissionDeniedError(error)) {
    const uid = auth.currentUser?.uid || 'not-signed-in';
    const project = FIREBASE_PROJECT_ID || 'prime-housing-72330';
    const databaseId = FIRESTORE_DATABASE_ID || '(default)';
    return new Error(
      `Missing or insufficient permissions on "heroBanners". Signed-in UID: ${uid} | Project: ${project} | Database: ${databaseId}. Confirm your "admins/${uid}" document has role "admin" or "editor" (with active: true) in that database and deploy the updated firestore.rules.`
    );
  }
  return formatFirebaseError(error, contextLabel, HERO_BANNERS_COLLECTION);
}

async function ensureAuthorizedAdminSession(): Promise<void> {
  const maybeAuth = auth as unknown as {
    currentUser: (typeof auth.currentUser & { getIdToken?: () => Promise<string> }) | null;
    authStateReady?: () => Promise<void>;
  };
  if (typeof maybeAuth.authStateReady === 'function') {
    await maybeAuth.authStateReady();
  }
  if (!maybeAuth.currentUser) {
    throw new Error('Administrator session is not active. Please sign in again before managing hero banners.');
  }
  if (typeof maybeAuth.currentUser.getIdToken === 'function') {
    await maybeAuth.currentUser.getIdToken();
  }
}

function notifyHeroBannersUpdated(): void {
  if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
    window.dispatchEvent(new CustomEvent(HERO_BANNERS_UPDATED_EVENT));
  }
}

function buildFallbackDocPayload(
  sanitized: HeroBannerInput,
  actor: string,
  options: { isCreate: boolean; createdBy?: string }
): Record<string, unknown> {
  const bannerData: Record<string, unknown> = {
    title: sanitized.title,
    altText: sanitized.altText,
    desktopImageUrl: sanitized.desktopImageUrl,
    desktopStoragePath: sanitized.desktopStoragePath || '',
    mobileImageUrl: sanitized.mobileImageUrl || '',
    mobileStoragePath: sanitized.mobileStoragePath || '',
    redirectUrl: sanitized.redirectUrl || '',
    displayOrder: sanitized.displayOrder,
    enabled: sanitized.enabled,
    status: sanitized.status,
    startDate: sanitized.startDate || '',
    endDate: sanitized.endDate || '',
    updatedBy: actor,
    ...(options.createdBy ? { createdBy: options.createdBy } : options.isCreate ? { createdBy: actor } : {}),
  };

  return {
    entityType: HERO_BANNER_ENTITY_TYPE,
    title: sanitized.title,
    location: 'Homepage Hero',
    propertyType: 'Hero Banner',
    // Draft, disabled, and unpublished banners MUST stay published: false so public queries never see them
    published: sanitized.status === 'published' && sanitized.enabled === true,
    status: sanitized.status,
    enabled: sanitized.enabled,
    bannerData,
    updatedBy: actor,
    updatedAt: serverTimestamp(),
    ...(options.isCreate ? { createdBy: actor, createdAt: serverTimestamp() } : {}),
  };
}

export interface HeroBannerValidationErrors {
  title?: string;
  altText?: string;
  desktopImageUrl?: string;
  mobileImageUrl?: string;
  redirectUrl?: string;
  displayOrder?: string;
  startDate?: string;
  endDate?: string;
}

export function validateHeroBannerInput(input: HeroBannerInput): {
  valid: boolean;
  errors: HeroBannerValidationErrors;
  sanitized: HeroBannerInput;
} {
  const errors: HeroBannerValidationErrors = {};

  const titleCheck = validateTextLength(input.title, 'banner title', {
    required: true,
    min: 1,
    max: 120,
  });
  if (!titleCheck.valid) errors.title = titleCheck.error;

  const altCheck = validateTextLength(input.altText, 'alternative text', {
    required: false,
    max: 240,
  });
  if (!altCheck.valid) errors.altText = altCheck.error;

  const desktopUrl = sanitizeImageUrl(input.desktopImageUrl, {
    allowBlob: false,
    allowDataImage: false,
  });
  if (!desktopUrl) {
    errors.desktopImageUrl = 'Please upload a valid desktop advertisement image.';
  } else if (desktopUrl.length > 1000) {
    errors.desktopImageUrl = 'Desktop image URL is too long.';
  }

  const rawMobile = String(input.mobileImageUrl || '').trim();
  const mobileUrl = rawMobile
    ? sanitizeImageUrl(rawMobile, { allowBlob: false, allowDataImage: false })
    : '';
  if (rawMobile && !mobileUrl) {
    errors.mobileImageUrl = 'Mobile image URL must be a valid image address.';
  } else if (mobileUrl.length > 1000) {
    errors.mobileImageUrl = 'Mobile image URL is too long.';
  }

  const rawRedirect = String(input.redirectUrl || '').trim();
  let safeRedirect = '';
  if (rawRedirect) {
    const urlCheck = validateUrl(rawRedirect, 'destination link', {
      required: false,
      allowRelative: true,
    });
    if (!urlCheck.valid) {
      errors.redirectUrl = urlCheck.error;
    } else if ((urlCheck.normalized || '').length > 1000) {
      errors.redirectUrl = 'Destination URL cannot exceed 1000 characters.';
    } else {
      safeRedirect = sanitizeSafeUrl(urlCheck.normalized, { allowRelative: true });
    }
  }

  const orderNum = Number(input.displayOrder);
  if (!Number.isFinite(orderNum) || orderNum < 0 || !Number.isInteger(orderNum)) {
    errors.displayOrder = 'Display order must be a whole number (0 or greater).';
  }

  const startDate = String(input.startDate || '').trim();
  const endDate = String(input.endDate || '').trim();
  if (startDate && !ISO_DATE_RE.test(startDate)) {
    errors.startDate = 'Start date must use YYYY-MM-DD format.';
  }
  if (endDate && !ISO_DATE_RE.test(endDate)) {
    errors.endDate = 'End date must use YYYY-MM-DD format.';
  }
  if (
    startDate &&
    endDate &&
    ISO_DATE_RE.test(startDate) &&
    ISO_DATE_RE.test(endDate) &&
    endDate < startDate
  ) {
    errors.endDate = 'End date cannot be earlier than start date.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    sanitized: {
      title: (titleCheck.normalized || '').slice(0, 120),
      altText: (altCheck.normalized || '').slice(0, 240),
      desktopImageUrl: desktopUrl,
      desktopStoragePath: String(input.desktopStoragePath || '').trim().slice(0, 400),
      mobileImageUrl: mobileUrl,
      mobileStoragePath: String(input.mobileStoragePath || '').trim().slice(0, 400),
      redirectUrl: safeRedirect,
      displayOrder: Number.isFinite(orderNum) && orderNum >= 0 ? Math.floor(orderNum) : 0,
      enabled: Boolean(input.enabled),
      status: input.status === 'published' ? 'published' : 'draft',
      startDate,
      endDate,
    },
  };
}

export async function getAdminHeroBanners(): Promise<HeroBanner[]> {
  await ensureAuthorizedAdminSession();

  const byId = new Map<string, HeroBanner>();
  let primaryError: unknown = null;
  let fallbackError: unknown = null;

  try {
    const snap = await getDocs(collection(db, HERO_BANNERS_COLLECTION));
    snap.docs.forEach((docSnap) => {
      const mapped = mapHeroBannerDoc(docSnap);
      byId.set(mapped.id, mapped);
    });
  } catch (err) {
    primaryError = err;
    if (!isPermissionDeniedError(err)) {
      console.warn('[getAdminHeroBanners:primary]', (err as Error)?.message || err);
    }
  }

  try {
    const fbSnap = await getDocs(collection(db, FALLBACK_HERO_BANNER_PROPERTIES_COLLECTION));
    fbSnap.docs.forEach((docSnap) => {
      const raw = docSnap.data() || {};
      if (raw.entityType === HERO_BANNER_ENTITY_TYPE) {
        const mapped = mapHeroBannerDoc(docSnap);
        if (!byId.has(mapped.id)) {
          byId.set(mapped.id, mapped);
        }
      }
    });
  } catch (err) {
    fallbackError = err;
  }

  if (primaryError && fallbackError) {
    throw formatHeroBannerPermissionError(primaryError, 'getAdminHeroBanners');
  }
  if (!primaryError && fallbackError && !isPermissionDeniedError(fallbackError)) {
    console.warn('[getAdminHeroBanners:fallback]', (fallbackError as Error)?.message || fallbackError);
  }
  if (primaryError && !isPermissionDeniedError(primaryError) && byId.size === 0) {
    throw formatHeroBannerPermissionError(primaryError, 'getAdminHeroBanners');
  }

  return sortHeroBanners(Array.from(byId.values()));
}

export async function createHeroBannerAdmin(
  input: HeroBannerInput,
  preferredId?: string
): Promise<HeroBanner> {
  await ensureAuthorizedAdminSession();

  const { valid, errors, sanitized } = validateHeroBannerInput(input);
  if (!valid) {
    const firstMsg = Object.values(errors).find(Boolean) || 'Invalid hero banner details.';
    throw new Error(firstMsg);
  }

  const actor = resolveActorEmail();
  const cleanPreferredId = preferredId ? stripHeroBannerFallbackPrefix(preferredId) : '';
  const docRef = cleanPreferredId
    ? doc(db, HERO_BANNERS_COLLECTION, cleanPreferredId)
    : doc(collection(db, HERO_BANNERS_COLLECTION));

  let savedTarget = HERO_BANNERS_COLLECTION;

  try {
    try {
      await setDoc(docRef, {
        title: sanitized.title,
        altText: sanitized.altText,
        desktopImageUrl: sanitized.desktopImageUrl,
        desktopStoragePath: sanitized.desktopStoragePath || '',
        mobileImageUrl: sanitized.mobileImageUrl || '',
        mobileStoragePath: sanitized.mobileStoragePath || '',
        redirectUrl: sanitized.redirectUrl || '',
        displayOrder: sanitized.displayOrder,
        enabled: sanitized.enabled,
        status: sanitized.status,
        startDate: sanitized.startDate || '',
        endDate: sanitized.endDate || '',
        createdBy: actor,
        updatedBy: actor,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (primaryErr) {
      if (!isPermissionDeniedError(primaryErr)) {
        throw primaryErr;
      }
      savedTarget = FALLBACK_HERO_BANNER_PROPERTIES_COLLECTION;
      const fallbackRef = doc(
        db,
        FALLBACK_HERO_BANNER_PROPERTIES_COLLECTION,
        `${HERO_BANNER_FALLBACK_ID_PREFIX}${docRef.id}`
      );
      await setDoc(fallbackRef, buildFallbackDocPayload(sanitized, actor, { isCreate: true }));
    }

    await logAdminAction({
      action: sanitized.status === 'published' ? 'PUBLISH_HERO_BANNER' : 'CREATE_HERO_BANNER',
      target: savedTarget,
      targetId: docRef.id,
      details: {
        summary: `${sanitized.status === 'published' ? 'Published' : 'Saved draft'} hero banner "${sanitized.title}"`,
        status: sanitized.status,
        enabled: sanitized.enabled,
      },
    });

    notifyHeroBannersUpdated();

    const nowIso = new Date().toISOString();
    return {
      id: docRef.id,
      title: sanitized.title,
      altText: sanitized.altText,
      desktopImageUrl: sanitized.desktopImageUrl,
      desktopStoragePath: sanitized.desktopStoragePath || '',
      mobileImageUrl: sanitized.mobileImageUrl || '',
      mobileStoragePath: sanitized.mobileStoragePath || '',
      redirectUrl: sanitized.redirectUrl || '',
      displayOrder: sanitized.displayOrder,
      enabled: sanitized.enabled,
      status: sanitized.status,
      startDate: sanitized.startDate || '',
      endDate: sanitized.endDate || '',
      createdAt: nowIso,
      updatedAt: nowIso,
      createdBy: actor,
      updatedBy: actor,
    };
  } catch (error) {
    throw formatHeroBannerPermissionError(error, 'createHeroBannerAdmin');
  }
}

export async function updateHeroBannerAdmin(
  id: string,
  input: HeroBannerInput,
  previous?: Pick<HeroBanner, 'desktopStoragePath' | 'mobileStoragePath' | 'createdAt' | 'createdBy'>
): Promise<HeroBanner> {
  await ensureAuthorizedAdminSession();

  const { valid, errors, sanitized } = validateHeroBannerInput(input);
  if (!valid) {
    const firstMsg = Object.values(errors).find(Boolean) || 'Invalid hero banner details.';
    throw new Error(firstMsg);
  }

  const cleanId = stripHeroBannerFallbackPrefix(id);
  const actor = resolveActorEmail();
  const docRef = doc(db, HERO_BANNERS_COLLECTION, cleanId);
  let savedTarget = HERO_BANNERS_COLLECTION;

  try {
    try {
      await updateDoc(docRef, {
        title: sanitized.title,
        altText: sanitized.altText,
        desktopImageUrl: sanitized.desktopImageUrl,
        desktopStoragePath: sanitized.desktopStoragePath || '',
        mobileImageUrl: sanitized.mobileImageUrl || '',
        mobileStoragePath: sanitized.mobileStoragePath || '',
        redirectUrl: sanitized.redirectUrl || '',
        displayOrder: sanitized.displayOrder,
        enabled: sanitized.enabled,
        status: sanitized.status,
        startDate: sanitized.startDate || '',
        endDate: sanitized.endDate || '',
        updatedBy: actor,
        updatedAt: serverTimestamp(),
      });
    } catch (primaryErr) {
      if (!isPermissionDeniedError(primaryErr) && !isNotFoundError(primaryErr)) {
        throw primaryErr;
      }
      savedTarget = FALLBACK_HERO_BANNER_PROPERTIES_COLLECTION;
      const fallbackRef = doc(
        db,
        FALLBACK_HERO_BANNER_PROPERTIES_COLLECTION,
        `${HERO_BANNER_FALLBACK_ID_PREFIX}${cleanId}`
      );
      await setDoc(
        fallbackRef,
        buildFallbackDocPayload(sanitized, actor, {
          isCreate: !previous?.createdAt,
          createdBy: previous?.createdBy || actor,
        }),
        { merge: true }
      );
    }

    // Clean up replaced Storage files safely (non-fatal)
    if (
      previous?.desktopStoragePath &&
      previous.desktopStoragePath !== sanitized.desktopStoragePath
    ) {
      await deleteStorageFile(previous.desktopStoragePath).catch((err) => {
        console.warn('[heroBanner:cleanupDesktop]', err?.message || err);
      });
    }
    if (
      previous?.mobileStoragePath &&
      previous.mobileStoragePath !== sanitized.mobileStoragePath
    ) {
      await deleteStorageFile(previous.mobileStoragePath).catch((err) => {
        console.warn('[heroBanner:cleanupMobile]', err?.message || err);
      });
    }

    await logAdminAction({
      action: sanitized.status === 'published' ? 'PUBLISH_HERO_BANNER' : 'UPDATE_HERO_BANNER',
      target: savedTarget,
      targetId: cleanId,
      details: {
        summary: `Updated hero banner "${sanitized.title}" (${sanitized.status}, ${sanitized.enabled ? 'enabled' : 'disabled'})`,
        status: sanitized.status,
        enabled: sanitized.enabled,
      },
    });

    notifyHeroBannersUpdated();

    const nowIso = new Date().toISOString();
    return {
      id: cleanId,
      title: sanitized.title,
      altText: sanitized.altText,
      desktopImageUrl: sanitized.desktopImageUrl,
      desktopStoragePath: sanitized.desktopStoragePath || '',
      mobileImageUrl: sanitized.mobileImageUrl || '',
      mobileStoragePath: sanitized.mobileStoragePath || '',
      redirectUrl: sanitized.redirectUrl || '',
      displayOrder: sanitized.displayOrder,
      enabled: sanitized.enabled,
      status: sanitized.status,
      startDate: sanitized.startDate || '',
      endDate: sanitized.endDate || '',
      createdAt: previous?.createdAt || nowIso,
      updatedAt: nowIso,
      createdBy: previous?.createdBy || actor,
      updatedBy: actor,
    };
  } catch (error) {
    throw formatHeroBannerPermissionError(error, 'updateHeroBannerAdmin');
  }
}

export async function deleteHeroBannerAdmin(banner: HeroBanner): Promise<void> {
  await ensureAuthorizedAdminSession();
  const cleanId = stripHeroBannerFallbackPrefix(banner.id);

  let primaryError: unknown = null;
  let fallbackError: unknown = null;

  try {
    await deleteDoc(doc(db, HERO_BANNERS_COLLECTION, cleanId));
  } catch (err) {
    if (!isNotFoundError(err)) {
      primaryError = err;
    }
  }

  try {
    await deleteDoc(
      doc(
        db,
        FALLBACK_HERO_BANNER_PROPERTIES_COLLECTION,
        `${HERO_BANNER_FALLBACK_ID_PREFIX}${cleanId}`
      )
    );
  } catch (err) {
    if (!isNotFoundError(err)) {
      fallbackError = err;
    }
  }

  if (primaryError && fallbackError) {
    throw formatHeroBannerPermissionError(primaryError, 'deleteHeroBannerAdmin');
  }

  if (banner.desktopStoragePath) {
    await deleteStorageFile(banner.desktopStoragePath).catch((err) => {
      console.warn('[heroBanner:deleteDesktopAsset]', err?.message || err);
    });
  }
  if (banner.mobileStoragePath) {
    await deleteStorageFile(banner.mobileStoragePath).catch((err) => {
      console.warn('[heroBanner:deleteMobileAsset]', err?.message || err);
    });
  }

  await logAdminAction({
    action: 'DELETE_HERO_BANNER',
    target: primaryError ? FALLBACK_HERO_BANNER_PROPERTIES_COLLECTION : HERO_BANNERS_COLLECTION,
    targetId: cleanId,
    details: {
      summary: `Deleted hero banner "${banner.title}"`,
    },
  });

  notifyHeroBannersUpdated();
}

export async function reorderHeroBannersAdmin(orderedBanners: HeroBanner[]): Promise<void> {
  await ensureAuthorizedAdminSession();
  const actor = resolveActorEmail();

  try {
    try {
      const batch = writeBatch(db);
      orderedBanners.forEach((banner, idx) => {
        const cleanId = stripHeroBannerFallbackPrefix(banner.id);
        batch.update(doc(db, HERO_BANNERS_COLLECTION, cleanId), {
          displayOrder: idx,
          updatedBy: actor,
          updatedAt: serverTimestamp(),
        });
      });
      await batch.commit();
    } catch (primaryErr) {
      if (!isPermissionDeniedError(primaryErr) && !isNotFoundError(primaryErr)) {
        throw primaryErr;
      }
      await Promise.all(
        orderedBanners.map((banner, idx) => {
          const cleanId = stripHeroBannerFallbackPrefix(banner.id);
          const fallbackRef = doc(
            db,
            FALLBACK_HERO_BANNER_PROPERTIES_COLLECTION,
            `${HERO_BANNER_FALLBACK_ID_PREFIX}${cleanId}`
          );
          return setDoc(
            fallbackRef,
            buildFallbackDocPayload(
              {
                title: banner.title,
                altText: banner.altText,
                desktopImageUrl: banner.desktopImageUrl,
                desktopStoragePath: banner.desktopStoragePath,
                mobileImageUrl: banner.mobileImageUrl,
                mobileStoragePath: banner.mobileStoragePath,
                redirectUrl: banner.redirectUrl,
                displayOrder: idx,
                enabled: banner.enabled,
                status: banner.status,
                startDate: banner.startDate,
                endDate: banner.endDate,
              },
              actor,
              {
                isCreate: !banner.createdAt,
                createdBy: banner.createdBy || actor,
              }
            ),
            { merge: true }
          );
        })
      );
    }

    await logAdminAction({
      action: 'REORDER_HERO_BANNERS',
      target: HERO_BANNERS_COLLECTION,
      targetId: 'order',
      details: {
        summary: `Reordered ${orderedBanners.length} hero banner(s)`,
      },
    });

    notifyHeroBannersUpdated();
  } catch (error) {
    throw formatHeroBannerPermissionError(error, 'reorderHeroBannersAdmin');
  }
}
