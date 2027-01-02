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
import { auth, db } from '../../firebase';
import { formatFirebaseError } from '../../services/firebaseUtils';
import {
  HERO_BANNERS_COLLECTION,
  HERO_BANNERS_UPDATED_EVENT,
  mapHeroBannerDoc,
  sortHeroBanners,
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

function notifyHeroBannersUpdated(): void {
  if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
    window.dispatchEvent(new CustomEvent(HERO_BANNERS_UPDATED_EVENT));
  }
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
  try {
    const snap = await getDocs(collection(db, HERO_BANNERS_COLLECTION));
    return sortHeroBanners(snap.docs.map((docSnap) => mapHeroBannerDoc(docSnap)));
  } catch (error) {
    throw formatFirebaseError(error, 'getAdminHeroBanners', HERO_BANNERS_COLLECTION);
  }
}

export async function createHeroBannerAdmin(
  input: HeroBannerInput,
  preferredId?: string
): Promise<HeroBanner> {
  const { valid, errors, sanitized } = validateHeroBannerInput(input);
  if (!valid) {
    const firstMsg = Object.values(errors).find(Boolean) || 'Invalid hero banner details.';
    throw new Error(firstMsg);
  }

  const actor = resolveActorEmail();
  const docRef = preferredId
    ? doc(db, HERO_BANNERS_COLLECTION, preferredId)
    : doc(collection(db, HERO_BANNERS_COLLECTION));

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

    await logAdminAction({
      action: sanitized.status === 'published' ? 'PUBLISH_HERO_BANNER' : 'CREATE_HERO_BANNER',
      target: HERO_BANNERS_COLLECTION,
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
    throw formatFirebaseError(error, 'createHeroBannerAdmin', HERO_BANNERS_COLLECTION);
  }
}

export async function updateHeroBannerAdmin(
  id: string,
  input: HeroBannerInput,
  previous?: Pick<HeroBanner, 'desktopStoragePath' | 'mobileStoragePath' | 'createdAt' | 'createdBy'>
): Promise<HeroBanner> {
  const { valid, errors, sanitized } = validateHeroBannerInput(input);
  if (!valid) {
    const firstMsg = Object.values(errors).find(Boolean) || 'Invalid hero banner details.';
    throw new Error(firstMsg);
  }

  const actor = resolveActorEmail();
  const docRef = doc(db, HERO_BANNERS_COLLECTION, id);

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
      target: HERO_BANNERS_COLLECTION,
      targetId: id,
      details: {
        summary: `Updated hero banner "${sanitized.title}" (${sanitized.status}, ${sanitized.enabled ? 'enabled' : 'disabled'})`,
        status: sanitized.status,
        enabled: sanitized.enabled,
      },
    });

    notifyHeroBannersUpdated();

    const nowIso = new Date().toISOString();
    return {
      id,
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
    throw formatFirebaseError(error, 'updateHeroBannerAdmin', HERO_BANNERS_COLLECTION);
  }
}

export async function deleteHeroBannerAdmin(banner: HeroBanner): Promise<void> {
  try {
    await deleteDoc(doc(db, HERO_BANNERS_COLLECTION, banner.id));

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
      target: HERO_BANNERS_COLLECTION,
      targetId: banner.id,
      details: {
        summary: `Deleted hero banner "${banner.title}"`,
      },
    });

    notifyHeroBannersUpdated();
  } catch (error) {
    throw formatFirebaseError(error, 'deleteHeroBannerAdmin', HERO_BANNERS_COLLECTION);
  }
}

export async function reorderHeroBannersAdmin(orderedBanners: HeroBanner[]): Promise<void> {
  const actor = resolveActorEmail();
  try {
    const batch = writeBatch(db);
    orderedBanners.forEach((banner, idx) => {
      batch.update(doc(db, HERO_BANNERS_COLLECTION, banner.id), {
        displayOrder: idx,
        updatedBy: actor,
        updatedAt: serverTimestamp(),
      });
    });
    await batch.commit();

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
    throw formatFirebaseError(error, 'reorderHeroBannersAdmin', HERO_BANNERS_COLLECTION);
  }
}
