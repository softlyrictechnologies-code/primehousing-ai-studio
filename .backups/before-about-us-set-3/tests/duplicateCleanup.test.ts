import { beforeEach, describe, expect, it, vi } from 'vitest';

const state = vi.hoisted(() => {
  const docs = new Map<string, Record<string, unknown>>();
  let autoIdCounter = 0;

  const mockAuth: {
    currentUser: { uid: string; email?: string; displayName?: string } | null;
  } = {
    currentUser: { uid: 'super-1', email: 'super@primehousing.co.in' },
  };

  const hooks = {
    permissionDeniedCollections: new Set<string>(),
    deletedStoragePaths: [] as string[],
  };

  return {
    docs,
    mockAuth,
    hooks,
    nextId: (prefix = 'doc') => {
      autoIdCounter += 1;
      return `${prefix}_${String(autoIdCounter).padStart(6, '0')}`;
    },
    reset: () => {
      docs.clear();
      autoIdCounter = 0;
      mockAuth.currentUser = { uid: 'super-1', email: 'super@primehousing.co.in' };
      hooks.permissionDeniedCollections.clear();
      hooks.deletedStoragePaths.length = 0;
    },
  };
});

function makePermissionError(message = 'Missing or insufficient permissions.') {
  const err = new Error(message) as Error & { code?: string };
  err.code = 'permission-denied';
  return err;
}

vi.mock('../src/firebase', () => ({
  app: {},
  db: { __mockDb: true },
  auth: state.mockAuth,
  storage: { __mockStorage: true },
}));

vi.mock('firebase/firestore', () => {
  const SERVER_TIMESTAMP = { __isServerTimestamp: true };

  const collection = (_db: unknown, colName: string) => ({
    __type: 'collection',
    colName,
  });

  const doc = (parentOrDb: any, colOrId?: string, maybeId?: string) => {
    if (parentOrDb?.__type === 'collection') {
      const id = colOrId || state.nextId(parentOrDb.colName);
      return {
        __type: 'doc',
        colName: parentOrDb.colName,
        id,
        path: `${parentOrDb.colName}/${id}`,
      };
    }
    const colName = String(colOrId || '');
    const id = String(maybeId || state.nextId(colName));
    return {
      __type: 'doc',
      colName,
      id,
      path: `${colName}/${id}`,
    };
  };

  const where = (field: string, op: string, value: unknown) => ({ __type: 'where', field, op, value });
  const orderBy = (field: string, direction = 'asc') => ({ __type: 'orderBy', field, direction });
  const limit = (count: number) => ({ __type: 'limit', count });
  const query = (colRef: any, ...constraints: any[]) => ({
    __type: 'query',
    colName: colRef.colName,
    constraints,
  });

  const makeSnap = (docPath: string, data: Record<string, unknown> | undefined) => ({
    id: docPath.split('/').pop() || '',
    exists: () => Boolean(data),
    data: () => (data ? { ...data } : undefined),
  });

  const getDoc = async (docRef: any) => {
    if (state.hooks.permissionDeniedCollections.has(docRef.colName)) {
      throw makePermissionError();
    }
    return makeSnap(docRef.path, state.docs.get(docRef.path));
  };

  const getDocs = async (target: any) => {
    const colName = target.colName;
    if (state.hooks.permissionDeniedCollections.has(colName)) {
      throw makePermissionError();
    }
    const entries = Array.from(state.docs.entries())
      .filter(([docPath]) => docPath.startsWith(`${colName}/`))
      .map(([docPath, data]) => ({ docPath, data }));
    return { docs: entries.map((e) => makeSnap(e.docPath, e.data)) };
  };

  const addDoc = async (colRef: any, data: Record<string, unknown>) => {
    if (state.hooks.permissionDeniedCollections.has(colRef.colName)) {
      throw makePermissionError();
    }
    const id = state.nextId(colRef.colName);
    const docPath = `${colRef.colName}/${id}`;
    state.docs.set(docPath, { ...data });
    return { id, path: docPath };
  };

  const setDoc = async (docRef: any, data: Record<string, unknown>, options?: { merge?: boolean }) => {
    if (state.hooks.permissionDeniedCollections.has(docRef.colName)) {
      throw makePermissionError();
    }
    const prev = options?.merge ? state.docs.get(docRef.path) || {} : {};
    state.docs.set(docRef.path, { ...prev, ...data });
  };

  const updateDoc = async (docRef: any, data: Record<string, unknown>) => {
    if (state.hooks.permissionDeniedCollections.has(docRef.colName)) {
      throw makePermissionError();
    }
    const prev = state.docs.get(docRef.path);
    if (!prev) {
      const err = new Error('Not found') as Error & { code?: string };
      err.code = 'not-found';
      throw err;
    }
    state.docs.set(docRef.path, { ...prev, ...data });
  };

  const deleteDoc = async (docRef: any) => {
    if (state.hooks.permissionDeniedCollections.has(docRef.colName)) {
      throw makePermissionError();
    }
    state.docs.delete(docRef.path);
  };

  return {
    collection,
    doc,
    where,
    orderBy,
    limit,
    query,
    getDoc,
    getDocs,
    addDoc,
    setDoc,
    updateDoc,
    deleteDoc,
    serverTimestamp: () => SERVER_TIMESTAMP,
  };
});

vi.mock('firebase/storage', () => ({
  ref: (_storage: unknown, pathName: string) => ({ fullPath: pathName }),
  uploadBytesResumable: () => {
    throw new Error('Unexpected upload in unit test');
  },
  getDownloadURL: async () => 'https://example.com/mock.jpg',
  deleteObject: async (storageRef: { fullPath: string }) => {
    state.hooks.deletedStoragePaths.push(storageRef.fullPath);
  },
}));

import { analyzeCollectionsForCleanup } from '../src/admin/utils/duplicateDetection';
import {
  buildSubmissionFingerprint,
  clearSubmissionIdempotencyCache,
  runWithSubmissionIdempotency,
} from '../src/utils/submissionIdempotency';
import { savePropertyAdmin } from '../src/admin/services/adminPropertyService';
import { saveProjectAdmin } from '../src/admin/services/adminProjectService';
import { addCategoryAdmin, addLocationAdmin } from '../src/admin/services/adminInquiryService';
import {
  approveSubmissionAndCreatePropertyAdmin,
  deleteSubmissionAdmin,
} from '../src/admin/services/adminSubmissionService';
import {
  executeApprovedCleanupItem,
  executeBatchCleanup,
  fetchFullCleanupAudit,
} from '../src/admin/services/adminDataCleanupService';
// @ts-ignore — JS utility script exported for testing
import { findAuditCandidates } from '../scripts/firebase-cleanup-audit.mjs';

describe('Duplicate Detection, Idempotency & Safe Cleanup', () => {
  beforeEach(() => {
    state.reset();
    clearSubmissionIdempotencyCache();
  });

  it('detects confirmed multi-field duplicates across collections without false name-only collisions', () => {
    const report = analyzeCollectionsForCleanup({
      properties: [
        {
          id: 'prop-canon',
          data: {
            title: 'DTCP Corner Plot',
            location: 'Chengalpattu',
            propertyType: 'Residential Plot',
            propertyRef: 'PH-101',
            areaSqFt: 1200,
            price: 1800000,
            published: true,
            storagePaths: ['properties/shared/img1.jpg'],
            createdAt: '2026-06-01T10:00:00.000Z',
          },
        },
        {
          id: 'prop-dup',
          data: {
            title: '  dtcp  corner plot ',
            location: 'chengalpattu',
            propertyType: 'Residential Plot',
            propertyRef: 'PH-101',
            areaSqFt: 1200,
            price: 1800000,
            published: false,
            images: [
              'https://firebasestorage.googleapis.com/v0/b/prime-housing-72330.firebasestorage.app/o/properties%2Fshared%2Fimg1.jpg?alt=media',
            ],
            createdAt: '2026-06-02T10:00:00.000Z',
          },
        },
        {
          id: 'prop-distinct',
          data: {
            title: 'DTCP Corner Plot',
            location: 'Chengalpattu',
            propertyType: 'Residential Plot',
            propertyRef: 'PH-102',
            areaSqFt: 2400,
            price: 3600000,
            published: true,
          },
        },
      ],
      projects: [
        {
          id: 'thangaraj-city',
          data: {
            name: 'THANGARAJ CITY',
            slug: 'thangaraj-city',
            location: 'Tambaram',
            status: 'published',
            createdAt: '2026-05-01T00:00:00.000Z',
          },
        },
        {
          id: 'project_thangaraj-city',
          data: {
            entityType: 'project',
            name: 'THANGARAJ CITY',
            slug: 'thangaraj-city',
            location: 'Tambaram',
            status: 'draft',
            createdAt: '2026-05-10T00:00:00.000Z',
          },
        },
      ],
      inquiries: [
        {
          id: 'inq-1',
          data: {
            name: 'Arun',
            phone: '+91 98400 11223',
            projectId: 'thangaraj-city',
            message: 'Send layout brochure',
            createdAt: '2026-07-01T10:00:00.000Z',
          },
        },
        {
          id: 'inq-2',
          data: {
            name: 'Arun',
            phone: '9840011223',
            projectId: 'thangaraj-city',
            message: 'Send   layout brochure',
            createdAt: '2026-07-01T10:04:00.000Z',
          },
        },
        {
          id: 'inq-later',
          data: {
            name: 'Arun',
            phone: '9840011223',
            projectId: 'thangaraj-city',
            message: 'Need corner plot quote',
            createdAt: '2026-07-01T10:06:00.000Z',
          },
        },
      ],
      websiteContent: [
        {
          id: 'main',
          data: {
            propertyCategories: [
              { id: 'cat-1', name: 'Residential Plots', active: true },
              { id: 'cat-dup', name: 'residential  plots ', active: true },
            ],
          },
        },
      ],
    });

    const propGroup = report.duplicateGroups.find((g) => g.collection === 'properties');
    expect(propGroup).toBeDefined();
    expect(propGroup?.canonicalId).toBe('prop-canon');
    expect(propGroup?.redundantIds).toEqual(['prop-dup']);
    // Distinct 2400 sqft property must NOT be grouped
    expect(propGroup?.records.some((r) => r.id === 'prop-distinct')).toBe(false);

    const projGroup = report.duplicateGroups.find((g) => g.collection === 'projects');
    expect(projGroup?.canonicalId).toBe('thangaraj-city');
    expect(projGroup?.redundantIds).toEqual(['project_thangaraj-city']);

    const inqGroup = report.duplicateGroups.find((g) => g.collection === 'inquiries');
    expect(inqGroup?.confidence).toBe('confirmed');
    expect(inqGroup?.redundantIds).toEqual(['inq-2']);
    expect(inqGroup?.records.some((r) => r.id === 'inq-later')).toBe(false);

    const catGroup = report.duplicateGroups.find((g) => g.collection === 'categories');
    expect(catGroup?.redundantIds).toEqual(['cat-dup']);

    // Shared Storage detection matches storagePath against encoded downloadUrl
    expect(report.sharedStorageReferences).toHaveLength(1);
    expect(report.sharedStorageReferences[0].usedBy).toEqual([
      'properties/prop-canon',
      'properties/prop-dup',
    ]);
  });

  it('preserves locations/sample-chennai until a canonical Chennai location exists and flags named test candidates', () => {
    const withoutCanonical = analyzeCollectionsForCleanup({
      locations: [
        { id: 'sample-chennai', data: { name: 'Chennai', district: 'Chennai', type: 'District', active: true } },
      ],
      properties: [
        { id: 'demo-ecr-azure', data: { title: 'Azure Waters Coastal Avenue', published: true } },
        { id: 'sample-property-1', data: { title: 'Sample 3BHK Apartment', published: true } },
      ],
      insights: [
        { id: 'sample-insight-1', data: { title: 'Sample market insight', published: true } },
      ],
      inquiries: [
        { id: 'YnfvOZUz38kDPu8fWwf6', data: { name: 'Real Buyer', message: 'Call me back' } },
      ],
    });

    const sampleLoc = withoutCanonical.testCandidates.find((t) => t.id === 'sample-chennai');
    expect(sampleLoc?.action).toBe('preserve');
    expect(withoutCanonical.testCandidates.find((t) => t.id === 'demo-ecr-azure')?.action).toBe('safe_to_remove');
    expect(withoutCanonical.testCandidates.find((t) => t.id === 'sample-property-1')?.action).toBe('safe_to_remove');
    expect(withoutCanonical.testCandidates.find((t) => t.id === 'sample-insight-1')?.action).toBe('safe_to_remove');
    // Unclear lead doc without explicit [TEST]/dummy markers requires manual review
    expect(withoutCanonical.testCandidates.find((t) => t.id === 'YnfvOZUz38kDPu8fWwf6')?.action).toBe('needs_manual_review');

    const withCanonical = analyzeCollectionsForCleanup({
      locations: [
        { id: 'sample-chennai', data: { name: 'Chennai', district: 'Chennai', type: 'District', active: true } },
        { id: 'chennai', data: { name: 'Chennai', district: 'Chennai', type: 'District', active: true } },
      ],
    });
    expect(withCanonical.testCandidates.find((t) => t.id === 'sample-chennai')?.action).toBe('safe_to_remove');
  });

  it('prevents double submissions via runWithSubmissionIdempotency and clears lock on failure', async () => {
    let calls = 0;
    const submitFn = async () => {
      calls += 1;
      return { id: `res-${calls}` };
    };

    const fp1 = buildSubmissionFingerprint('inquiries', { phone: '9840011223', msg: 'Hi' });
    const fpSameNormalized = buildSubmissionFingerprint('inquiries', { phone: '9840011223', msg: '  hi  ' });
    const fpDistinct = buildSubmissionFingerprint('inquiries', { phone: '9840011223', msg: 'Different' });
    const fpRetry = buildSubmissionFingerprint('inquiries', { phone: '9000000000', msg: 'Retry test' });

    const first = await runWithSubmissionIdempotency(fp1, submitFn);
    const second = await runWithSubmissionIdempotency(fpSameNormalized, submitFn);
    expect(first).toEqual({ id: 'res-1' });
    expect(second).toEqual({ id: 'res-1' });
    expect(calls).toBe(1);

    // Distinct payload still executes
    const third = await runWithSubmissionIdempotency(fpDistinct, submitFn);
    expect(third).toEqual({ id: 'res-2' });
    expect(calls).toBe(2);

    // Failed submission unlocks immediately for retry
    let failCount = 0;
    await expect(
      runWithSubmissionIdempotency(fpRetry, async () => {
        failCount += 1;
        throw new Error('Network error');
      })
    ).rejects.toThrow('Network error');

    const retried = await runWithSubmissionIdempotency(
      fpRetry,
      async () => ({ id: 'recovered' })
    );
    expect(failCount).toBe(1);
    expect(retried).toEqual({ id: 'recovered' });
  });

  it('blocks duplicate property, project, location, category, and submission re-conversion in admin services', async () => {
    await savePropertyAdmin({
      title: 'DTCP Approved Residential Plot',
      propertyRef: 'PH-DUP-1',
      location: 'Chengalpattu',
      propertyType: 'Residential Plot',
      area: 1200,
      areaUnit: 'Sq. Ft.',
      price: 1500000,
      status: 'draft',
    });

    await expect(
      savePropertyAdmin({
        title: 'Another Title That Is Distinct',
        propertyRef: 'ph-dup-1',
        location: 'Madurai',
        propertyType: 'Residential Plot',
        area: 1800,
        areaUnit: 'Sq. Ft.',
        price: 2200000,
        status: 'draft',
      })
    ).rejects.toThrow('Duplicate property reference ID');

    await expect(
      savePropertyAdmin({
        title: 'dtcp approved   residential plot',
        location: 'chengalpattu',
        propertyType: 'Residential Plot',
        area: 1200,
        areaUnit: 'Sq. Ft.',
        price: 1500000,
        status: 'draft',
      })
    ).rejects.toThrow('Duplicate property detected');

    await saveProjectAdmin({
      name: 'Emerald Enclave',
      slug: 'emerald-enclave',
      location: 'Tambaram',
      status: 'draft',
    });

    await expect(
      saveProjectAdmin({
        name: 'Emerald Enclave',
        location: 'Tambaram',
        status: 'draft',
      })
    ).rejects.toThrow('Duplicate project');

    await addLocationAdmin({ name: 'Guduvanchery', district: 'Chengalpattu', type: 'Town' });
    await expect(
      addLocationAdmin({ name: 'guduvanchery', district: 'chengalpattu', type: 'Town' })
    ).rejects.toThrow('Duplicate location detected');

    await addCategoryAdmin({ name: 'Farm Land', description: 'Agricultural parcels' });
    await expect(
      addCategoryAdmin({ name: 'farm land', description: 'Duplicate' })
    ).rejects.toThrow('Duplicate property category');

    // Prevent double conversion of sellerSubmissions -> properties
    state.docs.set('sellerSubmissions/sub-1', {
      sellerName: 'Suresh',
      sellerPhone: '9840099887',
      location: 'OMR',
      propertyType: 'Residential Land',
      areaSqFt: 1200,
      areaValue: 1200,
      areaUnit: 'Sq. Ft.',
      expectedPrice: 2000000,
      convertedPropertyId: 'existing-prop-1',
    });
    await expect(
      approveSubmissionAndCreatePropertyAdmin('sub-1', 'ok', {
        title: 'Duplicate Conversion Plot',
        location: 'OMR',
        area: 1200,
        price: 2000000,
      })
    ).rejects.toThrow('Duplicate conversion prevented');
  });

  it('safely executes cleanup, preserves shared Storage files, blocks unsafe deletes, and deletes submissions cleanly', async () => {
    state.docs.set('locations/sample-chennai', {
      name: 'Chennai',
      district: 'Chennai',
      type: 'District',
      active: true,
    });
    state.docs.set('admins/super-1', {
      uid: 'super-1',
      email: 'super@primehousing.co.in',
      role: 'super_admin',
      active: true,
    });
    state.docs.set('properties/prop-canon', {
      title: 'Canonical Plot',
      location: 'ECR',
      storagePaths: ['properties/shared/photo.jpg'],
      published: true,
    });
    state.docs.set('properties/prop-dup', {
      title: 'Canonical Plot',
      location: 'ECR',
      storagePaths: ['properties/shared/photo.jpg', 'properties/dup-only/extra.jpg'],
      published: false,
    });
    state.docs.set('sellerSubmissions/sub-unused', {
      sellerName: 'Test Seller',
      storagePaths: ['sellerSubmissions/sub-unused/doc1.jpg'],
    });
    state.docs.set('adminLogs/log-1', { action: 'CREATE_PROPERTY' });

    const audit = await fetchFullCleanupAudit('super-1');
    expect(audit.report.sharedStorageReferences[0].pathOrUrl).toBe('properties/shared/photo.jpg');

    // Safety aborts
    await expect(
      executeApprovedCleanupItem({
        collection: 'locations',
        id: 'sample-chennai',
        allRawCollections: audit.rawCollections,
      })
    ).rejects.toThrow('locations/sample-chennai is preserved');

    await expect(
      executeApprovedCleanupItem({
        collection: 'admins',
        id: 'super-1',
        allRawCollections: audit.rawCollections,
        currentAdminUid: 'super-1',
      })
    ).rejects.toThrow('Cannot delete your own currently signed-in administrator record');

    await expect(
      executeApprovedCleanupItem({
        collection: 'adminLogs',
        id: 'log-1',
        allRawCollections: audit.rawCollections,
      })
    ).rejects.toThrow('immutable');

    // Deleting prop-dup deletes ONLY dup-only/extra.jpg and keeps shared/photo.jpg
    const res = await executeApprovedCleanupItem({
      collection: 'properties',
      id: 'prop-dup',
      allRawCollections: audit.rawCollections,
    });
    expect(res.deleted).toBe(true);
    expect(res.preservedStorageAssets).toEqual(['properties/shared/photo.jpg']);
    expect(state.hooks.deletedStoragePaths).toEqual(['properties/dup-only/extra.jpg']);
    expect(state.docs.has('properties/prop-dup')).toBe(false);
    expect(state.docs.has('properties/prop-canon')).toBe(true);

    // Delete submission cleans its unlinked storage
    await deleteSubmissionAdmin('sub-unused');
    expect(state.docs.has('sellerSubmissions/sub-unused')).toBe(false);
    expect(state.hooks.deletedStoragePaths).toContain('sellerSubmissions/sub-unused/doc1.jpg');

    // Batch cleanup records partial errors cleanly without hiding successes
    const batch = await executeBatchCleanup(
      [
        { collection: 'locations', id: 'sample-chennai' },
        { collection: 'adminLogs', id: 'log-1' },
      ],
      { allRawCollections: audit.rawCollections, currentAdminUid: 'super-1' }
    );
    expect(batch.succeeded).toHaveLength(0);
    expect(batch.failed).toHaveLength(2);
  });

  it('CLI audit analyzer finds duplicates across all collections and preserves locations/sample-chennai', () => {
    const cliFindings = findAuditCandidates({
      authUsers: [{ uid: 'u1', email: 'super@primehousing.co.in', displayName: 'Super' }],
      collections: {
        admins: [{ id: 'u1', data: { email: 'super@primehousing.co.in', role: 'super_admin' } }],
        users: [],
        adminLogs: [],
        properties: [
          { id: 'demo-ecr-azure', data: { title: 'Azure Waters Coastal Avenue', price: 100, areaSqFt: 100, location: 'ECR' } },
          { id: 'p1', data: { title: 'Plot A', location: 'OMR', propertyType: 'Residential Plot', areaSqFt: 1200, price: 1500000 } },
          { id: 'p2', data: { title: 'plot a', location: 'omr', propertyType: 'Residential Plot', areaSqFt: 1200, price: 1500000 } },
        ],
        projects: [],
        locations: [{ id: 'sample-chennai', data: { name: 'Chennai', active: true } }],
        insights: [{ id: 'sample-insight-1', data: { title: 'Sample market insight' } }],
        inquiries: [],
        contactMessages: [],
        sellerSubmissions: [],
        websiteContent: [{ id: 'main', data: { propertyCategories: [{ id: 'c1', name: 'Plots' }, { id: 'c2', name: 'plots' }] } }],
      },
    });

    expect(cliFindings.duplicateGroups.some((g: any) => g.collection === 'properties')).toBe(true);
    expect(cliFindings.duplicateGroups.some((g: any) => g.collection === 'categories')).toBe(true);
    expect(cliFindings.testRecordCandidates.find((t: any) => t.docId === 'sample-chennai')?.action).toBe('preserve');
    expect(cliFindings.testRecordCandidates.some((t: any) => t.docId === 'demo-ecr-azure')).toBe(true);
  });
});
