import { doc, getDoc, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase';
import { formatFirebaseError, toIsoString } from './firebaseUtils';

const WEBSITE_CONTENT_COLLECTION = 'websiteContent';
const SITE_SETTINGS_COLLECTION = 'siteSettings';

export const MAINTENANCE_UPDATED_EVENT = 'prime:maintenance-updated';

/** @type {import('../types/realEstate').MaintenanceModeConfig} */
export const DEFAULT_MAINTENANCE_MODE = {
  enabled: false,
  draftEnabled: false,
  updatedAt: '',
  publishedAt: null,
  updatedBy: '',
};

let inFlightStatusPromise = null;

/**
 * @param {Record<string, any> | null | undefined} data
 * @returns {import('../types/realEstate').MaintenanceModeConfig}
 */
export function parseMaintenanceMode(data) {
  if (!data || typeof data !== 'object') {
    return { ...DEFAULT_MAINTENANCE_MODE };
  }

  const raw =
    data.maintenanceMode && typeof data.maintenanceMode === 'object'
      ? data.maintenanceMode
      : null;

  const enabled = raw
    ? Boolean(raw.enabled)
    : Boolean(data.maintenanceModeEnabled ?? data.maintenanceEnabled ?? false);

  const draftEnabled = raw && 'draftEnabled' in raw ? Boolean(raw.draftEnabled) : enabled;

  const updatedAt = raw?.updatedAt ? toIsoString(raw.updatedAt) : toIsoString(data.updatedAt);
  const publishedAt = raw?.publishedAt ? toIsoString(raw.publishedAt) || null : null;
  const updatedBy = typeof raw?.updatedBy === 'string' ? raw.updatedBy.trim() : '';

  return {
    enabled,
    draftEnabled,
    updatedAt,
    publishedAt,
    updatedBy,
  };
}

/**
 * Fetches authoritative maintenance mode status from Firestore BEFORE rendering public pages.
 * Throws on backend error so callers render a safe fallback instead of flashing the homepage.
 *
 * @returns {Promise<import('../types/realEstate').MaintenanceModeConfig>}
 */
export async function getPublicMaintenanceStatus() {
  if (inFlightStatusPromise) {
    return inFlightStatusPromise;
  }

  inFlightStatusPromise = (async () => {
    try {
      const mainSnap = await getDoc(doc(db, WEBSITE_CONTENT_COLLECTION, 'main'));
      if (mainSnap.exists()) {
        const mainData = mainSnap.data() || {};
        if (
          mainData.maintenanceMode ||
          'maintenanceModeEnabled' in mainData ||
          'maintenanceEnabled' in mainData
        ) {
          return parseMaintenanceMode(mainData);
        }
      }

      // Optional legacy fallback check on siteSettings/main (only if readable)
      try {
        const settingsSnap = await getDoc(doc(db, SITE_SETTINGS_COLLECTION, 'main'));
        if (settingsSnap.exists()) {
          return parseMaintenanceMode(settingsSnap.data());
        }
      } catch {
        // Ignore if siteSettings is restricted or absent
      }

      return { ...DEFAULT_MAINTENANCE_MODE };
    } catch (error) {
      throw formatFirebaseError(error, 'getPublicMaintenanceStatus', WEBSITE_CONTENT_COLLECTION);
    } finally {
      inFlightStatusPromise = null;
    }
  })();

  return inFlightStatusPromise;
}

/**
 * Subscribes to live maintenance mode updates on websiteContent/main so open public tabs
 * respond immediately when an administrator publishes or disables maintenance mode.
 *
 * @param {(config: import('../types/realEstate').MaintenanceModeConfig) => void} onStatus
 * @param {(error: Error) => void} [onError]
 * @returns {() => void}
 */
export function subscribePublicMaintenanceStatus(onStatus, onError) {
  let active = true;
  let unsubscribeSnapshot = () => undefined;

  if (typeof onSnapshot === 'function') {
    unsubscribeSnapshot = onSnapshot(
      doc(db, WEBSITE_CONTENT_COLLECTION, 'main'),
      (snap) => {
        if (!active) return;
        const data = snap.exists() ? snap.data() || {} : {};
        onStatus(parseMaintenanceMode(data));
      },
      (err) => {
        if (!active) return;
        if (onError) {
          onError(formatFirebaseError(err, 'subscribePublicMaintenanceStatus', WEBSITE_CONTENT_COLLECTION));
        }
      }
    );
  }

  const handleLocalEvent = (event) => {
    if (!active) return;
    const detail = event?.detail;
    if (detail && typeof detail.enabled === 'boolean') {
      onStatus(detail);
      return;
    }
    getPublicMaintenanceStatus()
      .then((status) => {
        if (active) onStatus(status);
      })
      .catch(() => undefined);
  };

  if (typeof window !== 'undefined') {
    window.addEventListener(MAINTENANCE_UPDATED_EVENT, handleLocalEvent);
  }

  return () => {
    active = false;
    unsubscribeSnapshot();
    if (typeof window !== 'undefined') {
      window.removeEventListener(MAINTENANCE_UPDATED_EVENT, handleLocalEvent);
    }
  };
}
