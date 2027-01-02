import { collection, getDocs, onSnapshot, query, where } from 'firebase/firestore';
import { db } from '../firebase';
import type { HeroBanner } from '../types/realEstate';
import { sanitizeImageUrl, sanitizeSafeUrl } from '../utils/urlSecurity';
import { toIsoString } from './firebaseUtils';

export const HERO_BANNERS_COLLECTION = 'heroBanners';
export const FALLBACK_HERO_BANNER_PROPERTIES_COLLECTION = 'properties';
export const HERO_BANNER_ENTITY_TYPE = 'hero_banner';
export const HERO_BANNER_FALLBACK_ID_PREFIX = 'heroBanner_';
export const HERO_BANNERS_UPDATED_EVENT = 'prime:hero-banners-updated';

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function formatLocalDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function stripHeroBannerFallbackPrefix(docId: string): string {
  return docId.startsWith(HERO_BANNER_FALLBACK_ID_PREFIX)
    ? docId.slice(HERO_BANNER_FALLBACK_ID_PREFIX.length)
    : docId;
}

export function mapHeroBannerDoc(docSnap: { id: string; data: () => Record<string, unknown> }): HeroBanner {
  const raw = (typeof docSnap.data === 'function' ? docSnap.data() : {}) || {};
  const nested =
    raw.bannerData && typeof raw.bannerData === 'object' && !Array.isArray(raw.bannerData)
      ? (raw.bannerData as Record<string, unknown>)
      : null;
  const data = nested ? { ...raw, ...nested } : raw;
  const rawOrder = Number(data.displayOrder);
  const status = data.status === 'published' ? 'published' : 'draft';
  const cleanId = stripHeroBannerFallbackPrefix(docSnap.id);

  return {
    id: cleanId,
    title: typeof data.title === 'string' ? data.title.trim() : '',
    altText: typeof data.altText === 'string' ? data.altText.trim() : '',
    desktopImageUrl: sanitizeImageUrl(data.desktopImageUrl, { allowBlob: false, allowDataImage: false }),
    desktopStoragePath: typeof data.desktopStoragePath === 'string' ? data.desktopStoragePath.trim() : '',
    mobileImageUrl: sanitizeImageUrl(data.mobileImageUrl, { allowBlob: false, allowDataImage: false }),
    mobileStoragePath: typeof data.mobileStoragePath === 'string' ? data.mobileStoragePath.trim() : '',
    redirectUrl: sanitizeSafeUrl(data.redirectUrl, { allowRelative: true }),
    displayOrder: Number.isFinite(rawOrder) && rawOrder >= 0 ? Math.floor(rawOrder) : 0,
    enabled: Boolean(data.enabled),
    status,
    startDate:
      typeof data.startDate === 'string' && ISO_DATE_RE.test(data.startDate.trim())
        ? data.startDate.trim()
        : '',
    endDate:
      typeof data.endDate === 'string' && ISO_DATE_RE.test(data.endDate.trim())
        ? data.endDate.trim()
        : '',
    createdAt: toIsoString(data.createdAt || raw.createdAt),
    updatedAt: toIsoString(data.updatedAt || raw.updatedAt),
    createdBy: typeof data.createdBy === 'string' ? data.createdBy.trim() : '',
    updatedBy: typeof data.updatedBy === 'string' ? data.updatedBy.trim() : '',
  };
}

export function getBannerScheduleState(
  banner: Pick<HeroBanner, 'status' | 'enabled' | 'startDate' | 'endDate'>,
  now: Date = new Date()
): 'draft' | 'disabled' | 'scheduled' | 'expired' | 'live' {
  if (banner.status !== 'published') return 'draft';
  if (!banner.enabled) return 'disabled';

  const today = formatLocalDateKey(now);
  if (banner.startDate && ISO_DATE_RE.test(banner.startDate) && today < banner.startDate) {
    return 'scheduled';
  }
  if (banner.endDate && ISO_DATE_RE.test(banner.endDate) && today > banner.endDate) {
    return 'expired';
  }
  return 'live';
}

export function isBannerActiveNow(banner: HeroBanner, now: Date = new Date()): boolean {
  if (!banner.desktopImageUrl) return false;
  return getBannerScheduleState(banner, now) === 'live';
}

export function sortHeroBanners(banners: HeroBanner[]): HeroBanner[] {
  return [...banners].sort((a, b) => {
    if (a.displayOrder !== b.displayOrder) {
      return a.displayOrder - b.displayOrder;
    }
    return (a.createdAt || '').localeCompare(b.createdAt || '');
  });
}

export function filterActivePublicBanners(banners: HeroBanner[], now: Date = new Date()): HeroBanner[] {
  return sortHeroBanners(banners.filter((banner) => isBannerActiveNow(banner, now)));
}

function isUnavailableOrPermissionError(error: unknown): boolean {
  const code = (error as { code?: string })?.code || '';
  const message = String((error as { message?: string })?.message || '').toLowerCase();
  return code === 'permission-denied' || message.includes('insufficient permissions');
}

function mergeBannerSources(primary: HeroBanner[], fallback: HeroBanner[]): HeroBanner[] {
  const byId = new Map<string, HeroBanner>();
  fallback.forEach((b) => {
    if (b?.id) byId.set(b.id, b);
  });
  primary.forEach((b) => {
    if (b?.id) byId.set(b.id, b);
  });
  return filterActivePublicBanners(Array.from(byId.values()));
}

export async function getPublicHeroBanners(): Promise<HeroBanner[]> {
  let primaryBanners: HeroBanner[] = [];
  let fallbackBanners: HeroBanner[] = [];

  try {
    const q = query(
      collection(db, HERO_BANNERS_COLLECTION),
      where('status', '==', 'published'),
      where('enabled', '==', true)
    );
    const snap = await getDocs(q);
    primaryBanners = snap.docs.map((docSnap) => mapHeroBannerDoc(docSnap));
  } catch (error) {
    if (!isUnavailableOrPermissionError(error)) {
      console.warn('[heroBannerService:getPublicHeroBanners:primary]', error);
    }
  }

  try {
    const qFallback = query(
      collection(db, FALLBACK_HERO_BANNER_PROPERTIES_COLLECTION),
      where('published', '==', true)
    );
    const fbSnap = await getDocs(qFallback);
    fallbackBanners = fbSnap.docs
      .filter((docSnap) => docSnap.data()?.entityType === HERO_BANNER_ENTITY_TYPE)
      .map((docSnap) => mapHeroBannerDoc(docSnap));
  } catch (error) {
    if (!isUnavailableOrPermissionError(error)) {
      console.warn('[heroBannerService:getPublicHeroBanners:fallback]', error);
    }
  }

  return mergeBannerSources(primaryBanners, fallbackBanners);
}

export function subscribePublicHeroBanners(
  onBanners: (banners: HeroBanner[]) => void,
  onError?: (error: unknown) => void
): () => void {
  let active = true;
  let primaryList: HeroBanner[] = [];
  let fallbackList: HeroBanner[] = [];
  let primarySettled = false;
  let fallbackSettled = false;

  const emit = () => {
    if (!active) return;
    if (primarySettled || fallbackSettled) {
      onBanners(mergeBannerSources(primaryList, fallbackList));
    }
  };

  let unsubscribePrimary = () => {};
  try {
    const q = query(
      collection(db, HERO_BANNERS_COLLECTION),
      where('status', '==', 'published'),
      where('enabled', '==', true)
    );
    unsubscribePrimary = onSnapshot(
      q,
      (snap) => {
        if (!active) return;
        primaryList = snap.docs.map((docSnap) => mapHeroBannerDoc(docSnap));
        primarySettled = true;
        emit();
      },
      (err) => {
        if (!active) return;
        primarySettled = true;
        if (!isUnavailableOrPermissionError(err)) {
          console.warn('[heroBannerService:subscribe:primary]', err);
        }
        emit();
      }
    );
  } catch (err) {
    primarySettled = true;
    if (onError) onError(err);
  }

  let unsubscribeFallback = () => {};
  try {
    const qFallback = query(
      collection(db, FALLBACK_HERO_BANNER_PROPERTIES_COLLECTION),
      where('published', '==', true)
    );
    unsubscribeFallback = onSnapshot(
      qFallback,
      (snap) => {
        if (!active) return;
        fallbackList = snap.docs
          .filter((docSnap) => docSnap.data()?.entityType === HERO_BANNER_ENTITY_TYPE)
          .map((docSnap) => mapHeroBannerDoc(docSnap));
        fallbackSettled = true;
        emit();
      },
      (err) => {
        if (!active) return;
        fallbackSettled = true;
        if (!isUnavailableOrPermissionError(err)) {
          console.warn('[heroBannerService:subscribe:fallback]', err);
        }
        emit();
      }
    );
  } catch (err) {
    fallbackSettled = true;
    if (onError) onError(err);
  }

  const handleLocalRefresh = () => {
    if (!active) return;
    getPublicHeroBanners()
      .then((list) => {
        if (active) onBanners(list);
      })
      .catch(() => {});
  };

  if (typeof window !== 'undefined') {
    window.addEventListener(HERO_BANNERS_UPDATED_EVENT, handleLocalRefresh);
  }

  return () => {
    active = false;
    unsubscribePrimary();
    unsubscribeFallback();
    if (typeof window !== 'undefined') {
      window.removeEventListener(HERO_BANNERS_UPDATED_EVENT, handleLocalRefresh);
    }
  };
}
