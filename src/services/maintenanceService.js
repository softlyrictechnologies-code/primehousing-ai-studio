import { collection, doc, getDoc, getDocs, limit, query, where } from 'firebase/firestore';
import { db } from '../firebase';
import { formatFirebaseError, toIsoString } from './firebaseUtils';
import { sanitizeImageUrl } from '../utils/urlSecurity';

export const MAINTENANCE_COLLECTION = 'maintenance';
export const MAINTENANCE_UPDATED_EVENT = 'prime-housing:maintenance-updated';

export const DEFAULT_MAINTENANCE_CATEGORIES = [
  'Property Maintenance',
  'Layout & Road Upkeep',
  'Plot Fencing & Boundary',
  'Water & Utility Care',
  'Security & Surveillance',
  'Maintenance Announcement',
  'Important Notice',
];

/**
 * @param {string} value
 * @returns {string}
 */
export function slugifyMaintenanceTitle(value) {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 120);
}

/**
 * @param {import('../types/realEstate').MaintenanceRecord[]} items
 * @returns {import('../types/realEstate').MaintenanceRecord[]}
 */
export function sortMaintenanceRecords(items = []) {
  return [...items].sort((a, b) => {
    const orderA = Number.isFinite(Number(a.displayOrder)) ? Number(a.displayOrder) : 9999;
    const orderB = Number.isFinite(Number(b.displayOrder)) ? Number(b.displayOrder) : 9999;
    if (orderA !== orderB) return orderA - orderB;
    const timeA = Date.parse(a.publishedAt || a.updatedAt || a.createdAt || '') || 0;
    const timeB = Date.parse(b.publishedAt || b.updatedAt || b.createdAt || '') || 0;
    return timeB - timeA;
  });
}

/**
 * @param {any} docSnap
 * @returns {import('../types/realEstate').MaintenanceRecord}
 */
export function mapMaintenanceDoc(docSnap) {
  const data = typeof docSnap.data === 'function' ? docSnap.data() : docSnap.data || docSnap;
  const rawStatus = String(data.status || 'draft').toLowerCase();
  /** @type {import('../types/realEstate').MaintenanceStatus} */
  const status =
    rawStatus === 'published'
      ? 'published'
      : rawStatus === 'unpublished'
        ? 'unpublished'
        : 'draft';

  const rawType = String(data.recordType || 'service').toLowerCase();
  /** @type {import('../types/realEstate').MaintenanceRecordType} */
  const recordType =
    rawType === 'announcement'
      ? 'announcement'
      : rawType === 'notice'
        ? 'notice'
        : 'service';

  const rawImage = typeof data.imageUrl === 'string' ? sanitizeImageUrl(data.imageUrl) : '';

  return {
    id: docSnap.id || data.id || '',
    title: data.title || '',
    slug: data.slug || slugifyMaintenanceTitle(data.title || docSnap.id),
    category: data.category || 'Property Maintenance',
    recordType,
    summary: data.summary || '',
    description: data.description || '',
    imageUrl: rawImage,
    imageStoragePath: data.imageStoragePath || '',
    status,
    published: status === 'published' && Boolean(data.published ?? true),
    displayOrder: Number.isFinite(Number(data.displayOrder)) ? Number(data.displayOrder) : 1,
    effectiveDate: data.effectiveDate || '',
    contactPhone: data.contactPhone || '',
    contactEmail: data.contactEmail || '',
    createdAt: toIsoString(data.createdAt),
    updatedAt: toIsoString(data.updatedAt || data.createdAt),
    publishedAt: toIsoString(data.publishedAt) || null,
  };
}

/**
 * Fetches only published maintenance records for the public Maintenance page.
 * Draft and unpublished items are strictly excluded at query + mapper layers.
 * @returns {Promise<import('../types/realEstate').MaintenanceRecord[]>}
 */
export async function getPublishedMaintenanceRecords() {
  try {
    const q = query(
      collection(db, MAINTENANCE_COLLECTION),
      where('status', '==', 'published'),
      limit(100)
    );
    const snapshot = await getDocs(q);
    const mapped = snapshot.docs
      .map(mapMaintenanceDoc)
      .filter((record) => record.status === 'published' && record.published);
    return sortMaintenanceRecords(mapped);
  } catch (error) {
    throw formatFirebaseError(error, 'getPublishedMaintenanceRecords', MAINTENANCE_COLLECTION);
  }
}

/**
 * Loads configured maintenance categories from websiteContent/main combined with defaults.
 * @returns {Promise<string[]>}
 */
export async function getMaintenanceCategories() {
  const seen = new Set();
  const list = [];
  const pushCat = (val) => {
    const clean = String(val || '').trim();
    if (clean && !seen.has(clean.toLowerCase())) {
      seen.add(clean.toLowerCase());
      list.push(clean);
    }
  };

  try {
    const snap = await getDoc(doc(db, 'websiteContent', 'main'));
    if (snap.exists()) {
      const configured = snap.data()?.maintenanceCategories;
      if (Array.isArray(configured)) {
        configured.forEach(pushCat);
      }
    }
  } catch {
    // Fall back to default categories cleanly
  }

  DEFAULT_MAINTENANCE_CATEGORIES.forEach(pushCat);
  return list;
}

export const DEFAULT_SITE_MAINTENANCE_CONFIG = {
  activeMode: /** @type {import('../types/realEstate').PublicSiteMode} */ ('main'),
  draftHeadline: 'Website Under Scheduled Maintenance',
  draftMessage:
    'We are currently updating our property listings, layout plans, and advisory tools. Please reach out to our Chengalpattu advisory desk directly by phone, email, or enquiry form.',
  draftExpectedResume: 'Shortly — Same Business Day',
  draftImageUrl: '',
  draftImageStoragePath: '',
  draftShowEnquiry: true,
  publishedHeadline: 'Website Under Scheduled Maintenance',
  publishedMessage:
    'We are currently updating our property listings, layout plans, and advisory tools. Please reach out to our Chengalpattu advisory desk directly by phone, email, or enquiry form.',
  publishedExpectedResume: 'Shortly — Same Business Day',
  publishedImageUrl: '',
  publishedImageStoragePath: '',
  publishedShowEnquiry: true,
  hasUnpublishedChanges: false,
  updatedAt: '',
  publishedAt: null,
};

/**
 * Normalizes site-wide Main vs Maintenance mode configuration from websiteContent/main.
 * @param {any} raw
 * @returns {import('../types/realEstate').SiteMaintenanceConfig}
 */
export function normalizeSiteMaintenanceConfig(raw = {}) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const mode = String(src.activeMode || 'main').toLowerCase() === 'maintenance' ? 'maintenance' : 'main';
  const pubHeadline =
    typeof src.publishedHeadline === 'string' && src.publishedHeadline.trim()
      ? src.publishedHeadline.trim()
      : DEFAULT_SITE_MAINTENANCE_CONFIG.publishedHeadline;
  const pubMessage =
    typeof src.publishedMessage === 'string' && src.publishedMessage.trim()
      ? src.publishedMessage.trim()
      : DEFAULT_SITE_MAINTENANCE_CONFIG.publishedMessage;
  const pubResume =
    typeof src.publishedExpectedResume === 'string'
      ? src.publishedExpectedResume.trim()
      : DEFAULT_SITE_MAINTENANCE_CONFIG.publishedExpectedResume;
  const pubImg = typeof src.publishedImageUrl === 'string' ? sanitizeImageUrl(src.publishedImageUrl) : '';

  const draftHeadline =
    typeof src.draftHeadline === 'string' && src.draftHeadline.trim()
      ? src.draftHeadline.trim()
      : pubHeadline;
  const draftMessage =
    typeof src.draftMessage === 'string' && src.draftMessage.trim()
      ? src.draftMessage.trim()
      : pubMessage;
  const draftResume =
    typeof src.draftExpectedResume === 'string'
      ? src.draftExpectedResume.trim()
      : pubResume;
  const draftImg =
    typeof src.draftImageUrl === 'string'
      ? sanitizeImageUrl(src.draftImageUrl)
      : pubImg;

  return {
    activeMode: mode,
    draftHeadline,
    draftMessage,
    draftExpectedResume: draftResume,
    draftImageUrl: draftImg,
    draftImageStoragePath: String(src.draftImageStoragePath || src.publishedImageStoragePath || ''),
    draftShowEnquiry: src.draftShowEnquiry !== false,
    publishedHeadline: pubHeadline,
    publishedMessage: pubMessage,
    publishedExpectedResume: pubResume,
    publishedImageUrl: pubImg,
    publishedImageStoragePath: String(src.publishedImageStoragePath || ''),
    publishedShowEnquiry: src.publishedShowEnquiry !== false,
    hasUnpublishedChanges: Boolean(src.hasUnpublishedChanges),
    updatedAt: toIsoString(src.updatedAt),
    publishedAt: toIsoString(src.publishedAt) || null,
  };
}

/**
 * Loads site-wide display mode (Main Website vs Site Maintenance Page) from websiteContent/main.
 * @returns {Promise<import('../types/realEstate').SiteMaintenanceConfig>}
 */
export async function getSiteMaintenanceConfig() {
  try {
    const snap = await getDoc(doc(db, 'websiteContent', 'main'));
    if (snap.exists()) {
      return normalizeSiteMaintenanceConfig(snap.data()?.siteMaintenance || {});
    }
  } catch {
    // Fail open to normal Main Website when offline or missing
  }
  return { ...DEFAULT_SITE_MAINTENANCE_CONFIG };
}

