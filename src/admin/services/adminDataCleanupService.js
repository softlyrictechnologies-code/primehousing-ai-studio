import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
} from 'firebase/firestore';
import { auth, db } from '../../firebase';
import { deleteStorageFile } from '../../services/storageService';
import {
  analyzeCollectionsForCleanup,
  extractStorageAssetsFromRecord,
  normalizeAuditText,
} from '../utils/duplicateDetection';
import { deleteCategoryAdmin } from './adminInquiryService';
import { logAdminAction } from './adminLogService';

export const AUDIT_COLLECTIONS = [
  'properties',
  'projects',
  'inquiries',
  'sellerSubmissions',
  'contactMessages',
  'locations',
  'websiteContent',
  'insights',
  'admins',
  'users',
  'adminLogs',
  'siteSettings',
];

export function normalizeStorageAssetKey(pathOrUrl) {
  const raw = String(pathOrUrl || '').trim();
  if (!raw) return '';
  if (raw.startsWith('http://') || raw.startsWith('https://')) {
    try {
      const urlObj = new URL(raw);
      const match = urlObj.pathname.match(/\/o\/(.+)$/);
      if (match) {
        return decodeURIComponent(match[1]).replace(/^\/+/, '');
      }
    } catch {
      return raw;
    }
  }
  return raw.replace(/^\/+/, '');
}

function mapAuditError(err) {
  const code = err?.code || '';
  const msg = String(err?.message || 'Unable to inspect collection.');
  if (code === 'permission-denied' || msg.toLowerCase().includes('permission')) {
    return 'Missing or insufficient permissions (403 PERMISSION_DENIED)';
  }
  return msg;
}

/**
 * Reads all collections accessible to the signed-in admin and analyzes duplicates + test data.
 * Never swallows per-collection access errors silently — records them in `collectionErrors`.
 */
export async function fetchFullCleanupAudit(currentAdminUid = auth.currentUser?.uid || '') {
  /** @type {Record<string, Array<{ id: string, data: Record<string, any> }>>} */
  const rawCollections = {};
  /** @type {Record<string, string>} */
  const collectionErrors = {};

  await Promise.all(
    AUDIT_COLLECTIONS.map(async (colName) => {
      try {
        const snap = await getDocs(collection(db, colName));
        rawCollections[colName] = snap.docs.map((docSnap) => ({
          id: docSnap.id,
          data: docSnap.data() || {},
        }));
      } catch (err) {
        rawCollections[colName] = [];
        collectionErrors[colName] = mapAuditError(err);
      }
    })
  );

  // Map sub-collection/composite error keys used in summaries
  if (collectionErrors.websiteContent && !collectionErrors.categories) {
    collectionErrors.categories = collectionErrors.websiteContent;
  }
  const otherErrors = ['websiteContent', 'insights', 'adminLogs']
    .filter((k) => collectionErrors[k])
    .map((k) => `${k}: ${collectionErrors[k]}`);
  if (otherErrors.length > 0) {
    collectionErrors.other = otherErrors.join(' | ');
  }

  const report = analyzeCollectionsForCleanup(rawCollections, {
    currentAdminUid,
    collectionErrors,
  });

  return {
    report,
    rawCollections,
    collectionErrors,
  };
}

export function buildCleanupBackupPayload(auditState) {
  return {
    exportedAt: new Date().toISOString(),
    projectId: 'prime-housing-72330',
    auditedAt: auditState?.report?.auditedAt || new Date().toISOString(),
    rawCollections: auditState?.rawCollections || {},
    report: auditState?.report || null,
  };
}

function collectRemainingAssetKeys(allRawCollections, targetCollection, targetId) {
  const used = new Set();
  for (const [col, docs] of Object.entries(allRawCollections || {})) {
    for (const item of docs || []) {
      const isSameTarget =
        (col === targetCollection && item.id === targetId) ||
        (targetCollection === 'projects' &&
          col === 'properties' &&
          (item.id === targetId || item.id === `project_${targetId}`));
      if (isSameTarget) continue;
      const assets = extractStorageAssetsFromRecord(col, item.id, item.data || {});
      for (const a of assets) {
        const key = normalizeStorageAssetKey(a);
        if (key) used.add(key);
      }
    }
  }
  return used;
}

/**
 * Safely deletes a single confirmed duplicate or test record after safety checks.
 * Preserves shared Firebase Storage files referenced by any surviving record.
 */
export async function executeApprovedCleanupItem({
  collection: targetCollection,
  id: targetId,
  allRawCollections = {},
  currentAdminUid = auth.currentUser?.uid || '',
  allowSampleChennaiRemoval = false,
}) {
  if (!targetCollection || !targetId) {
    throw new Error('Target collection and document ID are required.');
  }

  if (targetCollection === 'adminLogs') {
    throw new Error('adminLogs are immutable audit records and cannot be deleted.');
  }

  if (targetCollection === 'categories') {
    await deleteCategoryAdmin(targetId);
    return { deleted: true, path: `categories/${targetId}`, preservedStorageAssets: [] };
  }

  if (targetCollection === 'admins') {
    if (currentAdminUid && targetId === currentAdminUid) {
      throw new Error('Cannot delete your own currently signed-in administrator record.');
    }
    const adminDocs = allRawCollections.admins || [];
    const targetAdmin = adminDocs.find((a) => a.id === targetId);
    if (
      targetAdmin &&
      String(targetAdmin.data?.role || '').toLowerCase() === 'super_admin' &&
      targetAdmin.data?.active !== false
    ) {
      const remainingSuper = adminDocs.filter(
        (a) =>
          a.id !== targetId &&
          String(a.data?.role || '').toLowerCase() === 'super_admin' &&
          a.data?.active !== false
      );
      if (remainingSuper.length === 0) {
        throw new Error('Safety abort: cannot delete the last remaining active super_admin.');
      }
    }
  }

  if (targetCollection === 'locations' && targetId === 'sample-chennai' && !allowSampleChennaiRemoval) {
    const locDocs = allRawCollections.locations || [];
    const hasCanonicalChennai = locDocs.some(
      (loc) =>
        loc.id !== 'sample-chennai' &&
        normalizeAuditText(loc.data?.name) === 'chennai' &&
        loc.data?.active !== false
    );
    if (!hasCanonicalChennai) {
      throw new Error(
        'locations/sample-chennai is preserved because no canonical active Chennai location exists yet.'
      );
    }
  }

  // Locate target data for Storage asset check
  let targetData = {};
  const foundInSnapshot = (allRawCollections[targetCollection] || []).find((d) => d.id === targetId);
  if (foundInSnapshot) {
    targetData = foundInSnapshot.data || {};
  }

  const deletedPaths = [];
  if (targetCollection === 'projects') {
    // Projects may exist in projects/{id} and/or fallback properties/project_{id} or properties/{id}
    const primaryRef = doc(db, 'projects', targetId);
    const primarySnap = await getDoc(primaryRef).catch(() => null);
    if (primarySnap?.exists()) {
      targetData = primarySnap.data() || targetData;
      await deleteDoc(primaryRef);
      deletedPaths.push(`projects/${targetId}`);
    }

    const fallbackIds = targetId.startsWith('project_')
      ? [targetId]
      : [`project_${targetId}`, targetId];
    for (const fbId of fallbackIds) {
      const fbRef = doc(db, 'properties', fbId);
      const fbSnap = await getDoc(fbRef).catch(() => null);
      if (fbSnap?.exists() && fbSnap.data()?.entityType === 'project') {
        targetData = fbSnap.data() || targetData;
        await deleteDoc(fbRef);
        deletedPaths.push(`properties/${fbId}`);
      }
    }
    if (deletedPaths.length === 0) {
      // Attempt direct delete on projects/{id} if getDoc was skipped or mocked
      await deleteDoc(primaryRef);
      deletedPaths.push(`projects/${targetId}`);
    }
  } else {
    const docRef = doc(db, targetCollection, targetId);
    const snap = await getDoc(docRef).catch(() => null);
    if (snap?.exists()) {
      targetData = snap.data() || targetData;
    }
    await deleteDoc(docRef);
    deletedPaths.push(`${targetCollection}/${targetId}`);
  }

  // Only delete Storage files that are NOT referenced by any surviving record
  const candidateAssets = extractStorageAssetsFromRecord(targetCollection, targetId, targetData);
  const remainingUsedKeys = collectRemainingAssetKeys(allRawCollections, targetCollection, targetId);
  const preservedStorageAssets = [];
  const deletedStorageAssets = [];

  for (const asset of candidateAssets) {
    const key = normalizeStorageAssetKey(asset);
    if (!key) continue;
    if (remainingUsedKeys.has(key)) {
      preservedStorageAssets.push(asset);
      continue;
    }
    await deleteStorageFile(asset).catch(() => undefined);
    deletedStorageAssets.push(asset);
  }

  await logAdminAction({
    action: 'DATA_CLEANUP_DELETE',
    target: targetCollection,
    targetId,
    details: {
      summary: `Cleanup removed ${deletedPaths.join(', ')}`,
      preservedAssets: preservedStorageAssets.length,
    },
  });

  return {
    deleted: true,
    path: deletedPaths[0],
    deletedPaths,
    deletedStorageAssets,
    preservedStorageAssets,
  };
}

export async function executeBatchCleanup(items, context) {
  const succeeded = [];
  const failed = [];

  // Work on a mutable copy of rawCollections so subsequent items see prior deletions
  const workingCollections = {};
  for (const [k, v] of Object.entries(context?.allRawCollections || {})) {
    workingCollections[k] = Array.isArray(v) ? [...v] : [];
  }

  for (const item of items || []) {
    try {
      const result = await executeApprovedCleanupItem({
        ...item,
        allRawCollections: workingCollections,
        currentAdminUid: context?.currentAdminUid,
        allowSampleChennaiRemoval: context?.allowSampleChennaiRemoval,
      });
      succeeded.push({ collection: item.collection, id: item.id, ...result });
      if (workingCollections[item.collection]) {
        workingCollections[item.collection] = workingCollections[item.collection].filter(
          (d) => d.id !== item.id
        );
      }
      if (item.collection === 'projects' && workingCollections.properties) {
        workingCollections.properties = workingCollections.properties.filter(
          (d) => d.id !== item.id && d.id !== `project_${item.id}`
        );
      }
    } catch (err) {
      failed.push({
        collection: item.collection,
        id: item.id,
        error: err instanceof Error ? err.message : 'Deletion failed',
      });
    }
  }

  return { succeeded, failed };
}
