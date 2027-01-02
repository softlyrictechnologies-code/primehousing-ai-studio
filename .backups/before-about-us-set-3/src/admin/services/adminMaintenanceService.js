import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { auth, db } from '../../firebase';
import { formatFirebaseError } from '../../services/firebaseUtils';
import {
  MAINTENANCE_UPDATED_EVENT,
  parseMaintenanceMode,
} from '../../services/maintenanceService';
import { logAdminAction } from './adminLogService';

const WEBSITE_CONTENT_COLLECTION = 'websiteContent';
const SITE_SETTINGS_COLLECTION = 'siteSettings';

function resolveActorEmail() {
  return String(auth.currentUser?.email || 'admin').trim().slice(0, 254);
}

/**
 * Reads the current maintenance mode state (live + draft) for the Admin Panel.
 * @returns {Promise<import('../../types/realEstate').MaintenanceModeConfig>}
 */
export async function getAdminMaintenanceConfig() {
  try {
    const snap = await getDoc(doc(db, WEBSITE_CONTENT_COLLECTION, 'main'));
    const data = snap.exists() ? snap.data() || {} : {};
    return parseMaintenanceMode(data);
  } catch (error) {
    throw formatFirebaseError(error, 'getAdminMaintenanceConfig', WEBSITE_CONTENT_COLLECTION);
  }
}

/**
 * Saves the draft toggle value in Firestore without changing the live public website.
 *
 * @param {boolean} draftEnabled
 * @returns {Promise<import('../../types/realEstate').MaintenanceModeConfig>}
 */
export async function saveMaintenanceDraftAdmin(draftEnabled) {
  try {
    const current = await getAdminMaintenanceConfig();
    const nowIso = new Date().toISOString();
    const nextConfig = {
      enabled: Boolean(current.enabled),
      draftEnabled: Boolean(draftEnabled),
      updatedAt: nowIso,
      publishedAt: current.publishedAt || null,
      updatedBy: resolveActorEmail(),
    };

    await setDoc(
      doc(db, WEBSITE_CONTENT_COLLECTION, 'main'),
      {
        maintenanceMode: nextConfig,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );

    await logAdminAction({
      action: 'SAVE_MAINTENANCE_DRAFT',
      target: WEBSITE_CONTENT_COLLECTION,
      targetId: 'main',
      details: {
        summary: `Saved maintenance mode draft (${nextConfig.draftEnabled ? 'ON' : 'OFF'})`,
        draftEnabled: nextConfig.draftEnabled,
        liveEnabled: nextConfig.enabled,
      },
    });

    return nextConfig;
  } catch (error) {
    throw formatFirebaseError(error, 'saveMaintenanceDraftAdmin', WEBSITE_CONTENT_COLLECTION);
  }
}

/**
 * Publishes Maintenance Mode ON or OFF to Firestore so the public website reflects it immediately.
 *
 * @param {boolean} enabled
 * @returns {Promise<import('../../types/realEstate').MaintenanceModeConfig>}
 */
export async function publishMaintenanceModeAdmin(enabled) {
  const isEnabled = Boolean(enabled);
  const nowIso = new Date().toISOString();
  const nextConfig = {
    enabled: isEnabled,
    draftEnabled: isEnabled,
    updatedAt: nowIso,
    publishedAt: nowIso,
    updatedBy: resolveActorEmail(),
  };

  try {
    await setDoc(
      doc(db, WEBSITE_CONTENT_COLLECTION, 'main'),
      {
        maintenanceMode: nextConfig,
        maintenanceModeEnabled: isEnabled,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );

    // Optional mirror to siteSettings/main if permitted by rules
    await setDoc(
      doc(db, SITE_SETTINGS_COLLECTION, 'main'),
      {
        maintenanceMode: nextConfig,
        maintenanceModeEnabled: isEnabled,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    ).catch((err) => {
      console.warn('[publishMaintenanceModeAdmin:siteSettings]', err?.code || err?.message);
    });

    await logAdminAction({
      action: 'PUBLISH_MAINTENANCE_MODE',
      target: WEBSITE_CONTENT_COLLECTION,
      targetId: 'main',
      details: {
        summary: isEnabled
          ? 'Published Maintenance Mode ON (public website offline)'
          : 'Published Maintenance Mode OFF (public website live)',
        enabled: isEnabled,
      },
    });

    if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
      window.dispatchEvent(new CustomEvent(MAINTENANCE_UPDATED_EVENT, { detail: nextConfig }));
    }

    return nextConfig;
  } catch (error) {
    throw formatFirebaseError(error, 'publishMaintenanceModeAdmin', WEBSITE_CONTENT_COLLECTION);
  }
}
