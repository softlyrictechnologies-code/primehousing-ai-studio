import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { db } from '../../firebase';
import { formatFirebaseError } from '../../services/firebaseUtils';
import {
  DEFAULT_MAINTENANCE_CATEGORIES,
  DEFAULT_SITE_MAINTENANCE_CONFIG,
  MAINTENANCE_COLLECTION,
  MAINTENANCE_UPDATED_EVENT,
  mapMaintenanceDoc,
  normalizeSiteMaintenanceConfig,
  slugifyMaintenanceTitle,
  sortMaintenanceRecords,
} from '../../services/maintenanceService';
import { deleteStorageFile } from '../../services/storageService';
import { sanitizeImageUrl } from '../../utils/urlSecurity';
import { validateEmail, validateEnum, validateTextLength } from '../../utils/validation';
import { logAdminAction } from './adminLogService';

const ALLOWED_STATUSES = ['draft', 'published', 'unpublished'];
const ALLOWED_TYPES = ['service', 'announcement', 'notice'];

function notifyMaintenanceUpdated() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(MAINTENANCE_UPDATED_EVENT));
  }
}

function generateMaintenanceId(title) {
  const slugPart = slugifyMaintenanceTitle(title).slice(0, 48) || 'record';
  const rand = Math.random().toString(36).slice(2, 8);
  return `maint_${slugPart}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '_');
}

/**
 * Validates and prepares payload fields matching firestore.rules strictly.
 * @param {Partial<import('../../types/realEstate').MaintenanceRecord>} input
 * @param {import('../../types/realEstate').MaintenanceRecord | null} [previousRecord]
 */
function buildValidatedPayload(input, previousRecord = null) {
  const titleCheck = validateTextLength(input.title, 'Maintenance title', {
    required: true,
    min: 2,
    max: 160,
  });
  if (!titleCheck.valid) throw new Error(titleCheck.error);

  const categoryCheck = validateTextLength(input.category, 'Maintenance category', {
    required: true,
    min: 2,
    max: 80,
  });
  if (!categoryCheck.valid) throw new Error(categoryCheck.error);

  const typeValue = String(input.recordType || 'service').toLowerCase();
  const typeCheck = validateEnum(typeValue, ALLOWED_TYPES, 'maintenance record type');
  if (!typeCheck.valid) throw new Error(typeCheck.error);

  const summaryCheck = validateTextLength(input.summary || '', 'Summary', {
    required: false,
    min: 0,
    max: 300,
  });
  if (!summaryCheck.valid) throw new Error(summaryCheck.error);

  const descCheck = validateTextLength(input.description, 'Maintenance description', {
    required: true,
    min: 5,
    max: 5000,
  });
  if (!descCheck.valid) throw new Error(descCheck.error);

  const statusValue = String(input.status || 'draft').toLowerCase();
  const statusCheck = validateEnum(statusValue, ALLOWED_STATUSES, 'maintenance status');
  if (!statusCheck.valid) throw new Error(statusCheck.error);

  const effectiveCheck = validateTextLength(input.effectiveDate || '', 'Effective date', {
    required: false,
    min: 0,
    max: 60,
  });
  if (!effectiveCheck.valid) throw new Error(effectiveCheck.error);

  const phoneCheck = validateTextLength(input.contactPhone || '', 'Contact phone', {
    required: false,
    min: 0,
    max: 40,
  });
  if (!phoneCheck.valid) throw new Error(phoneCheck.error);

  const emailCheck = validateEmail(input.contactEmail || '', { required: false });
  if (!emailCheck.valid) throw new Error(emailCheck.error);

  const rawOrder = Number(input.displayOrder);
  const displayOrder =
    Number.isFinite(rawOrder) && rawOrder >= 0 ? Math.min(10000, Math.floor(rawOrder)) : 1;

  const cleanImageUrl = input.imageUrl ? sanitizeImageUrl(input.imageUrl) : '';
  if (input.imageUrl && !cleanImageUrl) {
    throw new Error('Image URL is invalid or uses an unsupported scheme.');
  }

  const cleanSlug =
    slugifyMaintenanceTitle(input.slug || titleCheck.normalized) ||
    slugifyMaintenanceTitle(previousRecord?.id || 'maintenance-item');

  /** @type {import('../../types/realEstate').MaintenanceStatus} */
  const status = /** @type {any} */ (statusValue);
  const isPublished = status === 'published';

  let publishedAtValue = null;
  if (isPublished) {
    publishedAtValue = serverTimestamp();
  } else {
    publishedAtValue = null;
  }

  return {
    title: titleCheck.normalized,
    slug: cleanSlug,
    category: categoryCheck.normalized,
    recordType: /** @type {import('../../types/realEstate').MaintenanceRecordType} */ (typeValue),
    summary: summaryCheck.normalized || '',
    description: descCheck.normalized,
    imageUrl: cleanImageUrl,
    imageStoragePath: String(input.imageStoragePath || '').trim().slice(0, 500),
    status,
    published: isPublished,
    displayOrder,
    effectiveDate: effectiveCheck.normalized || '',
    contactPhone: phoneCheck.normalized || '',
    contactEmail: emailCheck.normalized || '',
    publishedAt: publishedAtValue,
  };
}

/**
 * Fetches all maintenance records (draft, published, unpublished) for Admin.
 * @returns {Promise<import('../../types/realEstate').MaintenanceRecord[]>}
 */
export async function getAllMaintenanceAdmin() {
  try {
    const q = query(collection(db, MAINTENANCE_COLLECTION), limit(200));
    const snapshot = await getDocs(q);
    return sortMaintenanceRecords(snapshot.docs.map(mapMaintenanceDoc));
  } catch (error) {
    throw formatFirebaseError(error, 'getAllMaintenanceAdmin', MAINTENANCE_COLLECTION);
  }
}

/**
 * Creates or updates a maintenance record, cleaning up orphaned images when replaced.
 * @param {Partial<import('../../types/realEstate').MaintenanceRecord>} input
 * @param {import('../../types/realEstate').MaintenanceRecord | null} [previousRecord]
 * @returns {Promise<import('../../types/realEstate').MaintenanceRecord>}
 */
export async function saveMaintenanceAdmin(input, previousRecord = null) {
  const isUpdate = Boolean(previousRecord?.id);
  const docId = String(previousRecord?.id || input.id || generateMaintenanceId(input.title || 'item'));
  if (!/^[a-zA-Z0-9_-]{1,128}$/.test(docId)) {
    throw new Error('Invalid maintenance record ID format.');
  }

  const payload = buildValidatedPayload(input, previousRecord);

  try {
    const docRef = doc(db, MAINTENANCE_COLLECTION, docId);
    if (isUpdate) {
      await updateDoc(docRef, {
        id: docId,
        ...payload,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(docRef, {
        id: docId,
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    // Remove previous image from Storage if replaced or cleared
    const prevImg = previousRecord?.imageStoragePath || previousRecord?.imageUrl || '';
    const nextImg = payload.imageStoragePath || payload.imageUrl || '';
    if (
      prevImg &&
      prevImg !== nextImg &&
      (previousRecord?.imageStoragePath || prevImg.includes('firebasestorage'))
    ) {
      await deleteStorageFile(previousRecord?.imageStoragePath || previousRecord?.imageUrl).catch(
        (err) => console.warn('[adminMaintenanceService:cleanupImage]', err?.message)
      );
    }

    await logAdminAction({
      action: isUpdate ? 'UPDATE_MAINTENANCE' : 'CREATE_MAINTENANCE',
      target: MAINTENANCE_COLLECTION,
      targetId: docId,
      details: {
        summary: `${isUpdate ? 'Updated' : 'Created'} maintenance record "${payload.title}" (${payload.status})`,
        status: payload.status,
        category: payload.category,
      },
    });

    notifyMaintenanceUpdated();

    const nowIso = new Date().toISOString();
    return {
      id: docId,
      title: payload.title,
      slug: payload.slug,
      category: payload.category,
      recordType: payload.recordType,
      summary: payload.summary,
      description: payload.description,
      imageUrl: payload.imageUrl,
      imageStoragePath: payload.imageStoragePath,
      status: payload.status,
      published: payload.published,
      displayOrder: payload.displayOrder,
      effectiveDate: payload.effectiveDate,
      contactPhone: payload.contactPhone,
      contactEmail: payload.contactEmail,
      createdAt: previousRecord?.createdAt || nowIso,
      updatedAt: nowIso,
      publishedAt: payload.status === 'published' ? nowIso : null,
    };
  } catch (error) {
    throw formatFirebaseError(error, 'saveMaintenanceAdmin', MAINTENANCE_COLLECTION);
  }
}

/**
 * Transitions a maintenance record between draft, published, and unpublished states.
 * @param {import('../../types/realEstate').MaintenanceRecord} record
 * @param {import('../../types/realEstate').MaintenanceStatus} nextStatus
 */
export async function updateMaintenanceStatusAdmin(record, nextStatus) {
  if (!record?.id) throw new Error('Maintenance record ID is required.');
  const statusCheck = validateEnum(nextStatus, ALLOWED_STATUSES, 'maintenance status');
  if (!statusCheck.valid) throw new Error(statusCheck.error);

  const isPublished = nextStatus === 'published';
  try {
    await updateDoc(doc(db, MAINTENANCE_COLLECTION, record.id), {
      status: nextStatus,
      published: isPublished,
      publishedAt: isPublished ? serverTimestamp() : null,
      updatedAt: serverTimestamp(),
    });

    await logAdminAction({
      action: isPublished ? 'PUBLISH_MAINTENANCE' : 'UNPUBLISH_MAINTENANCE',
      target: MAINTENANCE_COLLECTION,
      targetId: record.id,
      details: {
        summary: `Maintenance "${record.title}" set to ${nextStatus}`,
        status: nextStatus,
      },
    });

    notifyMaintenanceUpdated();
  } catch (error) {
    throw formatFirebaseError(error, 'updateMaintenanceStatusAdmin', MAINTENANCE_COLLECTION);
  }
}

/**
 * Persists displayOrder changes for reordered maintenance records.
 * @param {Array<{ id: string; displayOrder: number }>} updates
 */
export async function updateMaintenanceOrderAdmin(updates = []) {
  if (!Array.isArray(updates) || updates.length === 0) return;
  try {
    for (const item of updates) {
      if (!item?.id) continue;
      const safeOrder = Math.max(0, Math.min(10000, Math.floor(Number(item.displayOrder) || 0)));
      await updateDoc(doc(db, MAINTENANCE_COLLECTION, item.id), {
        displayOrder: safeOrder,
        updatedAt: serverTimestamp(),
      });
    }

    await logAdminAction({
      action: 'REORDER_MAINTENANCE',
      target: MAINTENANCE_COLLECTION,
      targetId: updates.map((u) => u.id).join(',').slice(0, 120),
      details: {
        summary: `Updated display order for ${updates.length} maintenance item(s)`,
      },
    });

    notifyMaintenanceUpdated();
  } catch (error) {
    throw formatFirebaseError(error, 'updateMaintenanceOrderAdmin', MAINTENANCE_COLLECTION);
  }
}

/**
 * Deletes a maintenance record and cleans up any associated Firebase Storage image.
 * @param {import('../../types/realEstate').MaintenanceRecord} record
 */
export async function deleteMaintenanceAdmin(record) {
  if (!record?.id) throw new Error('Maintenance record ID is required.');
  try {
    await deleteDoc(doc(db, MAINTENANCE_COLLECTION, record.id));

    const storageTarget = record.imageStoragePath || (record.imageUrl?.includes('firebasestorage') ? record.imageUrl : '');
    if (storageTarget) {
      await deleteStorageFile(storageTarget).catch((err) =>
        console.warn('[adminMaintenanceService:deleteImage]', err?.message)
      );
    }

    await logAdminAction({
      action: 'DELETE_MAINTENANCE',
      target: MAINTENANCE_COLLECTION,
      targetId: record.id,
      details: {
        summary: `Deleted maintenance record "${record.title}"`,
      },
    });

    notifyMaintenanceUpdated();
  } catch (error) {
    throw formatFirebaseError(error, 'deleteMaintenanceAdmin', MAINTENANCE_COLLECTION);
  }
}

/**
 * Saves managed maintenance categories to websiteContent/main.
 * @param {string[]} categories
 * @returns {Promise<string[]>}
 */
export async function saveMaintenanceCategoriesAdmin(categories = []) {
  const seen = new Set();
  const clean = [];
  for (const raw of categories) {
    const trimmed = String(raw || '').trim();
    if (!trimmed) continue;
    if (trimmed.length > 80) {
      throw new Error(`Category "${trimmed.slice(0, 24)}..." must be 80 characters or fewer.`);
    }
    if (!seen.has(trimmed.toLowerCase())) {
      seen.add(trimmed.toLowerCase());
      clean.push(trimmed);
    }
  }

  const finalList = clean.length > 0 ? clean : [...DEFAULT_MAINTENANCE_CATEGORIES];

  try {
    await setDoc(
      doc(db, 'websiteContent', 'main'),
      {
        maintenanceCategories: finalList,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );

    await logAdminAction({
      action: 'UPDATE_MAINTENANCE_CATEGORIES',
      target: 'websiteContent',
      targetId: 'main',
      details: {
        summary: `Saved ${finalList.length} maintenance categories`,
      },
    });

    notifyMaintenanceUpdated();
    return finalList;
  } catch (error) {
    throw formatFirebaseError(error, 'saveMaintenanceCategoriesAdmin', 'websiteContent');
  }
}

function validateSiteMaintenanceDraft(input) {
  const headlineCheck = validateTextLength(input?.draftHeadline, 'Maintenance page headline', {
    required: true,
    min: 3,
    max: 160,
  });
  if (!headlineCheck.valid) throw new Error(headlineCheck.error);

  const messageCheck = validateTextLength(input?.draftMessage, 'Maintenance page message', {
    required: true,
    min: 5,
    max: 2500,
  });
  if (!messageCheck.valid) throw new Error(messageCheck.error);

  const resumeCheck = validateTextLength(input?.draftExpectedResume || '', 'Expected resume time', {
    required: false,
    min: 0,
    max: 120,
  });
  if (!resumeCheck.valid) throw new Error(resumeCheck.error);

  const cleanImageUrl = input?.draftImageUrl ? sanitizeImageUrl(input.draftImageUrl) : '';
  if (input?.draftImageUrl && !cleanImageUrl) {
    throw new Error('Maintenance screen image URL is invalid.');
  }

  return {
    draftHeadline: headlineCheck.normalized,
    draftMessage: messageCheck.normalized,
    draftExpectedResume: resumeCheck.normalized || '',
    draftImageUrl: cleanImageUrl,
    draftImageStoragePath: String(input?.draftImageStoragePath || '').trim().slice(0, 500),
    draftShowEnquiry: input?.draftShowEnquiry !== false,
  };
}

/**
 * Saves draft changes to the site-wide Maintenance Screen without altering live activeMode or published copy.
 * @param {Partial<import('../../types/realEstate').SiteMaintenanceConfig>} draftInput
 * @param {import('../../types/realEstate').SiteMaintenanceConfig} [previousConfig]
 * @returns {Promise<import('../../types/realEstate').SiteMaintenanceConfig>}
 */
export async function saveSiteMaintenanceDraftAdmin(
  draftInput,
  previousConfig = DEFAULT_SITE_MAINTENANCE_CONFIG
) {
  const prev = normalizeSiteMaintenanceConfig(previousConfig);
  const validated = validateSiteMaintenanceDraft({ ...prev, ...draftInput });

  const nextPayload = {
    activeMode: prev.activeMode,
    draftHeadline: validated.draftHeadline,
    draftMessage: validated.draftMessage,
    draftExpectedResume: validated.draftExpectedResume,
    draftImageUrl: validated.draftImageUrl,
    draftImageStoragePath: validated.draftImageStoragePath,
    draftShowEnquiry: validated.draftShowEnquiry,
    publishedHeadline: prev.publishedHeadline,
    publishedMessage: prev.publishedMessage,
    publishedExpectedResume: prev.publishedExpectedResume,
    publishedImageUrl: prev.publishedImageUrl,
    publishedImageStoragePath: prev.publishedImageStoragePath,
    publishedShowEnquiry: prev.publishedShowEnquiry,
    hasUnpublishedChanges: true,
    updatedAt: new Date().toISOString(),
    publishedAt: prev.publishedAt || null,
  };

  try {
    await setDoc(
      doc(db, 'websiteContent', 'main'),
      {
        siteMaintenance: nextPayload,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );

    await logAdminAction({
      action: 'SAVE_SITE_MAINTENANCE_DRAFT',
      target: 'websiteContent',
      targetId: 'main',
      details: {
        summary: `Saved draft Maintenance Page screen (live mode remains "${prev.activeMode}")`,
      },
    });

    notifyMaintenanceUpdated();
    return nextPayload;
  } catch (error) {
    throw formatFirebaseError(error, 'saveSiteMaintenanceDraftAdmin', 'websiteContent');
  }
}

/**
 * Publishes either the Main Website live ('main') or the Site Maintenance Page ('maintenance') to the public.
 * @param {import('../../types/realEstate').PublicSiteMode} nextMode
 * @param {Partial<import('../../types/realEstate').SiteMaintenanceConfig>} [draftInput]
 * @param {import('../../types/realEstate').SiteMaintenanceConfig} [previousConfig]
 * @returns {Promise<import('../../types/realEstate').SiteMaintenanceConfig>}
 */
export async function publishSiteDisplayModeAdmin(
  nextMode,
  draftInput = {},
  previousConfig = DEFAULT_SITE_MAINTENANCE_CONFIG
) {
  const modeCheck = validateEnum(nextMode, ['main', 'maintenance'], 'public display mode');
  if (!modeCheck.valid) throw new Error(modeCheck.error);

  const prev = normalizeSiteMaintenanceConfig(previousConfig);
  const merged = { ...prev, ...draftInput };
  const validated = validateSiteMaintenanceDraft(merged);
  const nowIso = new Date().toISOString();

  const shouldPublishMaintenanceCopy = nextMode === 'maintenance';
  const nextPayload = {
    activeMode: /** @type {import('../../types/realEstate').PublicSiteMode} */ (nextMode),
    draftHeadline: validated.draftHeadline,
    draftMessage: validated.draftMessage,
    draftExpectedResume: validated.draftExpectedResume,
    draftImageUrl: validated.draftImageUrl,
    draftImageStoragePath: validated.draftImageStoragePath,
    draftShowEnquiry: validated.draftShowEnquiry,
    publishedHeadline: shouldPublishMaintenanceCopy
      ? validated.draftHeadline
      : prev.publishedHeadline,
    publishedMessage: shouldPublishMaintenanceCopy
      ? validated.draftMessage
      : prev.publishedMessage,
    publishedExpectedResume: shouldPublishMaintenanceCopy
      ? validated.draftExpectedResume
      : prev.publishedExpectedResume,
    publishedImageUrl: shouldPublishMaintenanceCopy
      ? validated.draftImageUrl
      : prev.publishedImageUrl,
    publishedImageStoragePath: shouldPublishMaintenanceCopy
      ? validated.draftImageStoragePath
      : prev.publishedImageStoragePath,
    publishedShowEnquiry: shouldPublishMaintenanceCopy
      ? validated.draftShowEnquiry
      : prev.publishedShowEnquiry,
    hasUnpublishedChanges: shouldPublishMaintenanceCopy ? false : prev.hasUnpublishedChanges,
    updatedAt: nowIso,
    publishedAt: shouldPublishMaintenanceCopy ? nowIso : prev.publishedAt || null,
  };

  try {
    await setDoc(
      doc(db, 'websiteContent', 'main'),
      {
        siteMaintenance: nextPayload,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );

    if (
      shouldPublishMaintenanceCopy &&
      prev.publishedImageStoragePath &&
      prev.publishedImageStoragePath !== nextPayload.publishedImageStoragePath
    ) {
      await deleteStorageFile(prev.publishedImageStoragePath).catch((err) =>
        console.warn('[adminMaintenanceService:cleanupSiteBanner]', err?.message)
      );
    }

    await logAdminAction({
      action: nextMode === 'maintenance' ? 'PUBLISH_SITE_MAINTENANCE' : 'PUBLISH_MAIN_WEBSITE',
      target: 'websiteContent',
      targetId: 'main',
      details: {
        summary:
          nextMode === 'maintenance'
            ? `Published Maintenance Page live to public visitors`
            : `Published Main Website live to public visitors`,
        activeMode: nextMode,
      },
    });

    notifyMaintenanceUpdated();
    return nextPayload;
  } catch (error) {
    throw formatFirebaseError(error, 'publishSiteDisplayModeAdmin', 'websiteContent');
  }
}
