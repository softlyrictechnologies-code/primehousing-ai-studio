import fs from 'node:fs';
import path from 'node:path';
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import firebase from 'firebase/compat/app';
import 'firebase/compat/firestore';

const ROOT_DIR = path.resolve(import.meta.dirname, '..');
const PROJECT_ID = 'demo-prime-housing-test';
const FIRESTORE_RULES = fs.readFileSync(path.join(ROOT_DIR, 'firestore.rules'), 'utf8');

let testEnv: RulesTestEnvironment;

function serverTs() {
  return firebase.firestore.FieldValue.serverTimestamp();
}

function validInquiryPayload(overrides: Record<string, unknown> = {}) {
  return {
    name: 'Test Buyer',
    phone: '9876543210',
    email: 'buyer@example.com',
    address: 'Madurai',
    message: 'Interested in visiting this residential plot.',
    propertyId: 'prop-1',
    propertyTitle: 'Green Valley Plot',
    projectId: '',
    projectName: '',
    projectSlug: '',
    enquiryCategory: '',
    source: 'property-detail',
    status: 'new',
    createdAt: serverTs(),
    ...overrides,
  };
}

function validContactPayload(overrides: Record<string, unknown> = {}) {
  return {
    name: 'Test Visitor',
    email: 'visitor@example.com',
    phone: '9876543210',
    subject: 'General Contact Enquiry',
    message: 'Requesting information about approved residential plots.',
    status: 'new',
    source: 'contact-page',
    createdAt: serverTs(),
    ...overrides,
  };
}

function validSellerSubmissionPayload(overrides: Record<string, unknown> = {}) {
  return {
    title: 'Agricultural Land in Pollachi',
    sellerName: 'Test Landowner',
    sellerPhone: '9876543210',
    sellerEmail: 'owner@example.com',
    location: 'Pollachi',
    districtTownVillage: 'Coimbatore',
    propertyType: 'Agricultural Land',
    areaSqFt: 43560,
    area: '1 Acres',
    areaUnit: 'Acres',
    areaValue: 1,
    expectedPrice: 3500000,
    description: 'Fertile agricultural parcel with clear patta and 30ft road access.',
    roadAccess: '30 ft Tar Road',
    approvalDetails: 'Clear Patta',
    additionalNotes: '',
    images: [],
    storagePaths: [],
    status: 'pending',
    reviewStatus: 'pending',
    consentToContact: true,
    createdAt: serverTs(),
    updatedAt: serverTs(),
    ...overrides,
  };
}

describe('Firestore Security Rules & RBAC', () => {
  beforeAll(async () => {
    testEnv = await initializeTestEnvironment({
      projectId: PROJECT_ID,
      firestore: {
        host: '127.0.0.1',
        port: 8080,
        rules: FIRESTORE_RULES,
      },
    });
  });

  afterAll(async () => {
    if (testEnv) {
      await testEnv.cleanup();
    }
  });

  beforeEach(async () => {
    await testEnv.clearFirestore();
    await testEnv.withSecurityRulesDisabled(async (context) => {
      const db = context.firestore();

      await db.doc('admins/super-uid').set({ role: 'super_admin', active: true, name: 'Super Admin' });
      await db.doc('admins/admin-uid').set({ role: 'admin', active: true, name: 'Ops Admin' });
      await db.doc('admins/editor-uid').set({ role: 'editor', active: true, name: 'Catalog Editor' });
      await db.doc('admins/support-uid').set({ role: 'support', active: true, name: 'Support Desk' });
      await db.doc('admins/deactivated-uid').set({
        role: 'super_admin',
        active: false,
        name: 'Disabled Account',
      });

      await db.doc('websiteContent/main').set({
        companyName: 'PRIME HOUSING',
        published: true,
      });
      await db.doc('properties/prop-pub').set({
        title: 'Published Plot',
        published: true,
        status: 'published',
      });
      await db.doc('properties/prop-draft').set({
        title: 'Draft Plot',
        published: false,
        status: 'draft',
      });
      await db.doc('projects/proj-open').set({
        name: 'Open Project',
        slug: 'open-project',
        status: 'published',
        published: true,
        editPermissions: {
          accessMode: 'all_admins',
          allowedRoles: ['super_admin', 'admin', 'editor'],
        },
      });
      await db.doc('projects/proj-locked').set({
        name: 'Locked Project',
        slug: 'locked-project',
        status: 'draft',
        published: false,
        editPermissions: {
          accessMode: 'super_admin_only',
          allowedRoles: ['super_admin'],
        },
      });
      await db.doc('projects/proj-custom-admin').set({
        name: 'Admin Only Custom Project',
        slug: 'admin-custom',
        status: 'published',
        published: true,
        editPermissions: {
          accessMode: 'custom_roles',
          allowedRoles: ['super_admin', 'admin'],
        },
      });
      await db.doc('locations/loc-active').set({ name: 'Madurai', active: true });
      await db.doc('locations/loc-inactive').set({ name: 'Hidden', active: false });
      await db.doc('insights/ins-pub').set({ title: 'Published Insight', published: true });
      await db.doc('insights/ins-draft').set({ title: 'Draft Insight', published: false });
      await db.doc('inquiries/inq-1').set({
        name: 'Seed Buyer',
        phone: '9876543210',
        message: 'Sample test enquiry',
        status: 'new',
      });
      await db.doc('contactMessages/msg-1').set({
        name: 'Seed Contact',
        phone: '9876543210',
        message: 'Sample contact message',
        status: 'new',
      });
      await db.doc('sellerSubmissions/sub-1').set({
        sellerName: 'Seed Seller',
        sellerPhone: '9876543210',
        status: 'pending',
        reviewStatus: 'pending',
        consentToContact: true,
      });
      await db.doc('adminLogs/log-1').set({
        action: 'SEED',
        userId: 'super-uid',
        adminUid: 'super-uid',
      });
      await db.doc('users/user-a').set({
        uid: 'user-a',
        name: 'User A',
        email: 'a@example.com',
        phone: '9876543210',
      });
      await db.doc('users/user-b').set({
        uid: 'user-b',
        name: 'User B',
        email: 'b@example.com',
        phone: '9876543210',
      });
    });
  });

  it('enforces public read visibility on published catalog only and blocks private reads', async () => {
    const anonDb = testEnv.unauthenticatedContext().firestore();

    await assertSucceeds(anonDb.doc('websiteContent/main').get());
    await assertSucceeds(anonDb.doc('properties/prop-pub').get());
    await assertSucceeds(anonDb.doc('projects/proj-open').get());
    await assertSucceeds(anonDb.doc('locations/loc-active').get());
    await assertSucceeds(anonDb.doc('insights/ins-pub').get());

    await assertFails(anonDb.doc('properties/prop-draft').get());
    await assertFails(anonDb.doc('projects/proj-locked').get());
    await assertFails(anonDb.doc('locations/loc-inactive').get());
    await assertFails(anonDb.doc('insights/ins-draft').get());
    await assertFails(anonDb.doc('properties/missing-prop').get());
    await assertFails(anonDb.doc('projects/missing-proj').get());
    await assertFails(anonDb.doc('locations/missing-loc').get());
    await assertFails(anonDb.doc('insights/missing-ins').get());
    await assertFails(anonDb.doc('websiteContent/missing-doc').get());
    await assertFails(anonDb.doc('inquiries/inq-1').get());
    await assertFails(anonDb.doc('contactMessages/msg-1').get());
    await assertFails(anonDb.doc('sellerSubmissions/sub-1').get());
    await assertFails(anonDb.doc('admins/super-uid').get());
    await assertFails(anonDb.doc('adminLogs/log-1').get());
    await assertFails(anonDb.doc('users/user-a').get());
    await assertFails(anonDb.doc('unknownCollection/item-1').get());
  });

  it('validates strict schemas for public inquiry, contact, and seller submission creation', async () => {
    const anonDb = testEnv.unauthenticatedContext().firestore();
    const supportDb = testEnv.authenticatedContext('support-uid').firestore();
    const adminDb = testEnv.authenticatedContext('admin-uid').firestore();
    const editorDb = testEnv.authenticatedContext('editor-uid').firestore();
    const userADb = testEnv.authenticatedContext('user-a').firestore();

    await assertSucceeds(anonDb.collection('inquiries').add(validInquiryPayload()));

    // THANGARAJ CITY project-detail public inquiry flow
    await assertSucceeds(
      anonDb.collection('inquiries').add(
        validInquiryPayload({
          propertyId: '',
          propertyTitle: 'THANGARAJ CITY — Plot Availability',
          projectId: 'thangaraj-city',
          projectName: 'THANGARAJ CITY',
          projectSlug: 'thangaraj-city',
          enquiryCategory: 'Plot Availability',
          message: '[Plot Availability] Looking for a corner plot on SH-58.',
          source: 'project-detail',
          email: '',
        })
      )
    );
    await assertSucceeds(
      anonDb.collection('inquiries').add(
        validInquiryPayload({
          propertyId: '',
          propertyTitle: 'THANGARAJ CITY — Site Visit',
          projectId: 'thangaraj-city',
          projectName: 'THANGARAJ CITY',
          projectSlug: 'thangaraj-city',
          enquiryCategory: 'Site Visit',
          email: 'visitor@example.com',
          message: '[Site Visit] Schedule visit this weekend.',
          source: 'project-detail',
        })
      )
    );

    // Invalid project-detail / inquiry payloads must fail
    await assertFails(anonDb.collection('inquiries').add(validInquiryPayload({ phone: '12345' })));
    await assertFails(anonDb.collection('inquiries').add(validInquiryPayload({ email: 'not-an-email' })));
    await assertFails(anonDb.collection('inquiries').add(validInquiryPayload({ email: 'a..b@example.com' })));
    await assertFails(anonDb.collection('inquiries').add(validInquiryPayload({ email: '.user@example.com' })));
    await assertFails(anonDb.collection('inquiries').add(validInquiryPayload({ status: 'closed' })));
    await assertFails(anonDb.collection('inquiries').add(validInquiryPayload({ extraAdminFlag: true })));
    await assertFails(
      anonDb.collection('inquiries').add(
        validInquiryPayload({
          projectId: 'thangaraj-city',
          projectName: '',
          enquiryCategory: 'Plot Availability',
          source: 'project-detail',
        })
      )
    );
    await assertFails(
      anonDb.collection('inquiries').add(
        validInquiryPayload({
          projectId: 'thangaraj-city',
          projectName: 'THANGARAJ CITY',
          enquiryCategory: '',
          source: 'project-detail',
        })
      )
    );

    // Private read and role-based delete enforcement on inquiries
    await assertFails(anonDb.collection('inquiries').get());
    await assertFails(anonDb.doc('inquiries/inq-1').get());
    await assertFails(userADb.doc('inquiries/inq-1').get());
    await assertSucceeds(supportDb.doc('inquiries/inq-1').get());
    await assertSucceeds(adminDb.collection('inquiries').get());
    await assertFails(anonDb.doc('inquiries/inq-1').delete());
    await assertFails(userADb.doc('inquiries/inq-1').delete());
    await assertFails(supportDb.doc('inquiries/inq-1').delete());
    await assertFails(editorDb.doc('inquiries/inq-1').delete());

    await assertSucceeds(anonDb.collection('contactMessages').add(validContactPayload()));
    await assertFails(anonDb.collection('contactMessages').add(validContactPayload({ email: 'bad-email' })));
    await assertFails(anonDb.collection('contactMessages').add(validContactPayload({ message: '' })));
    await assertFails(anonDb.collection('contactMessages').add(validContactPayload({ role: 'admin' })));

    await assertSucceeds(anonDb.collection('sellerSubmissions').add(validSellerSubmissionPayload()));
    await assertFails(
      anonDb.collection('sellerSubmissions').add(validSellerSubmissionPayload({ sellerEmail: 'bad-email' }))
    );
    await assertFails(
      anonDb.collection('sellerSubmissions').add(validSellerSubmissionPayload({ consentToContact: false }))
    );
    await assertFails(
      anonDb.collection('sellerSubmissions').add(validSellerSubmissionPayload({ expectedPrice: 0 }))
    );
    await assertFails(
      anonDb.collection('sellerSubmissions').add(validSellerSubmissionPayload({ sellerId: 'forged-uid' }))
    );
    await assertFails(
      anonDb.collection('sellerSubmissions').add(validSellerSubmissionPayload({ extraField: 'unexpected' }))
    );
  });

  it('prevents normal authenticated users from escalating privileges or accessing staff collections', async () => {
    const userADb = testEnv.authenticatedContext('user-a').firestore();

    await assertSucceeds(userADb.doc('users/user-a').get());
    await assertSucceeds(
      userADb.doc('users/user-a').update({
        uid: 'user-a',
        name: 'Updated User A',
        updatedAt: serverTs(),
      })
    );

    await assertFails(
      userADb.doc('users/user-a').update({
        role: 'super_admin',
        updatedAt: serverTs(),
      })
    );
    await assertFails(userADb.doc('users/user-b').get());
    await assertFails(userADb.doc('admins/user-a').set({ role: 'super_admin', active: true }));
    await assertFails(userADb.doc('properties/prop-new').set({ title: 'Unauthorized', published: true }));
    await assertFails(userADb.collection('inquiries').get());
    await assertFails(userADb.collection('adminLogs').get());
  });

  it('rejects deactivated admin accounts even if they hold legacy custom claims', async () => {
    const deactivatedDb = testEnv
      .authenticatedContext('deactivated-uid', { superAdmin: true, role: 'super_admin' })
      .firestore();

    await assertFails(deactivatedDb.doc('properties/prop-draft').get());
    await assertFails(deactivatedDb.doc('properties/prop-pub').update({ title: 'Tampered' }));
    await assertFails(deactivatedDb.collection('inquiries').get());
    await assertFails(
      deactivatedDb.collection('adminLogs').add({
        action: 'ATTEMPT',
        target: 'properties',
        targetId: 'prop-pub',
        details: {},
        adminEmail: 'disabled@example.com',
        adminUid: 'deactivated-uid',
        userId: 'deactivated-uid',
        createdAt: serverTs(),
      })
    );

    // Claim-vs-doc disagreement must fail closed in both directions
    const escalatedConflictDb = testEnv
      .authenticatedContext('support-uid', { admin: true, role: 'admin' })
      .firestore();
    await assertFails(escalatedConflictDb.doc('properties/prop-draft').get());
    await assertFails(escalatedConflictDb.doc('properties/prop-pub').delete());

    const downgradedConflictDb = testEnv
      .authenticatedContext('super-uid', { role: 'support' })
      .firestore();
    await assertFails(downgradedConflictDb.doc('properties/prop-draft').get());
    await assertFails(downgradedConflictDb.doc('admins/new-staff').set({ role: 'editor', active: true }));
  });

  it('enforces support, editor, admin, and super_admin permissions accurately', async () => {
    const supportDb = testEnv.authenticatedContext('support-uid').firestore();
    const editorDb = testEnv.authenticatedContext('editor-uid').firestore();
    const adminDb = testEnv.authenticatedContext('admin-uid').firestore();
    const superDb = testEnv.authenticatedContext('super-uid').firestore();

    // Support: read & update enquiries/submissions, cannot write catalog or delete anything
    await assertSucceeds(supportDb.doc('inquiries/inq-1').get());
    await assertSucceeds(supportDb.doc('inquiries/inq-1').update({ status: 'contacted' }));
    await assertSucceeds(supportDb.doc('sellerSubmissions/sub-1').update({ reviewStatus: 'rejected' }));
    await assertFails(supportDb.doc('inquiries/inq-1').delete());
    await assertFails(supportDb.doc('contactMessages/msg-1').delete());
    await assertFails(supportDb.doc('sellerSubmissions/sub-1').delete());
    await assertFails(supportDb.doc('properties/prop-pub').delete());
    await assertFails(supportDb.doc('projects/proj-open').delete());
    await assertFails(supportDb.doc('users/user-a').delete());
    await assertFails(supportDb.doc('admins/support-uid').delete());
    await assertFails(supportDb.doc('properties/prop-pub').update({ title: 'Support Blocked' }));
    await assertFails(supportDb.doc('locations/loc-active').update({ active: false }));

    // Editor: create/update properties & open projects; blocked from deleting or touching admin-custom/locked projects
    await assertSucceeds(editorDb.doc('properties/prop-pub').update({ title: 'Editor Updated Plot' }));
    await assertSucceeds(editorDb.doc('projects/proj-open').update({ location: 'Madurai South' }));
    await assertFails(editorDb.doc('properties/prop-pub').delete());
    await assertFails(editorDb.doc('inquiries/inq-1').delete());
    await assertFails(editorDb.doc('projects/proj-custom-admin').update({ name: 'Blocked For Editor' }));
    await assertFails(editorDb.doc('projects/proj-locked').update({ name: 'Blocked For Editor' }));
    await assertFails(editorDb.doc('admins/new-editor').set({ role: 'editor', active: true }));

    // Admin: can delete properties/inquiries & edit custom-admin projects; blocked from super_admin_only projects & admins registry
    await assertSucceeds(adminDb.doc('projects/proj-custom-admin').update({ location: 'Coimbatore' }));
    await assertSucceeds(adminDb.doc('properties/prop-draft').delete());
    await assertSucceeds(adminDb.doc('inquiries/inq-1').delete());
    await assertFails(adminDb.doc('projects/proj-locked').update({ name: 'Admin Blocked' }));
    await assertFails(adminDb.doc('projects/proj-locked').delete());
    await assertFails(adminDb.doc('admins/editor-uid').update({ role: 'super_admin' }));
    await assertFails(adminDb.doc('admins/new-admin-created').set({ role: 'support', active: true }));
    await assertFails(adminDb.doc('admins/support-uid').delete());

    // Super Admin: full access including locked projects and validated admins registry writes
    await assertSucceeds(superDb.doc('projects/proj-locked').update({ name: 'Super Admin Unlocked' }));
    await assertSucceeds(
      superDb.doc('admins/new-staff').set({
        uid: 'new-staff',
        email: 'new-staff@example.com',
        role: 'editor',
        active: true,
      })
    );
    await assertFails(
      superDb.doc('admins/bad-role').set({
        uid: 'bad-role',
        email: 'bad@example.com',
        role: 'system_root',
        active: true,
      })
    );
    await assertFails(
      superDb.doc('admins/forged-uid').set({
        uid: 'different-uid',
        email: 'forged@example.com',
        role: 'editor',
        active: true,
      })
    );
    await assertFails(
      superDb.doc('admins/upper-email').set({
        uid: 'upper-email',
        email: 'UpperCase@Example.com',
        role: 'editor',
        active: true,
      })
    );
    await assertFails(superDb.doc('admins/super-uid').delete());
    await assertSucceeds(superDb.doc('admins/support-uid').delete());
    await assertSucceeds(superDb.doc('projects/proj-locked').delete());
  });

  it('enforces immutable append-only adminLogs bound to the caller uid', async () => {
    const editorDb = testEnv.authenticatedContext('editor-uid').firestore();
    const superDb = testEnv.authenticatedContext('super-uid').firestore();

    await assertSucceeds(
      editorDb.collection('adminLogs').add({
        action: 'UPDATE_PROPERTY',
        target: 'properties',
        targetId: 'prop-pub',
        details: { summary: 'Updated listing' },
        adminEmail: 'editor@example.com',
        adminUid: 'editor-uid',
        userId: 'editor-uid',
        createdAt: serverTs(),
      })
    );

    // Forged userId/adminUid rejected
    await assertFails(
      editorDb.collection('adminLogs').add({
        action: 'FORGED',
        target: 'properties',
        targetId: 'prop-pub',
        details: {},
        adminEmail: 'super@example.com',
        adminUid: 'super-uid',
        userId: 'super-uid',
        createdAt: serverTs(),
      })
    );

    // Update & delete denied even for super_admin
    await assertFails(superDb.doc('adminLogs/log-1').update({ action: 'TAMPERED' }));
    await assertFails(superDb.doc('adminLogs/log-1').delete());

    // Oversized details map (> 10 keys) rejected
    const oversizedDetails: Record<string, string> = {};
    for (let i = 0; i < 11; i += 1) {
      oversizedDetails[`k${i}`] = 'v';
    }
    await assertFails(
      editorDb.collection('adminLogs').add({
        action: 'OVERSIZED_LOG',
        target: 'properties',
        targetId: 'prop-pub',
        details: oversizedDetails,
        adminEmail: 'editor@example.com',
        adminUid: 'editor-uid',
        userId: 'editor-uid',
        createdAt: serverTs(),
      })
    );
  });

  it('prevents staff from altering customer PII fields on inquiries, contactMessages, and sellerSubmissions', async () => {
    const supportDb = testEnv.authenticatedContext('support-uid').firestore();
    const adminDb = testEnv.authenticatedContext('admin-uid').firestore();

    // Legitimate triage updates succeed
    await assertSucceeds(
      supportDb.doc('inquiries/inq-1').update({
        status: 'contacted',
        adminNotes: 'Called customer at 4 PM',
        updatedAt: serverTs(),
      })
    );
    await assertSucceeds(
      supportDb.doc('contactMessages/msg-1').update({
        status: 'closed',
        adminNotes: 'Resolved',
        updatedAt: serverTs(),
      })
    );
    await assertSucceeds(
      adminDb.doc('sellerSubmissions/sub-1').update({
        status: 'approved',
        reviewStatus: 'approved',
        adminNotes: 'Title verified',
        convertedPropertyId: 'prop-draft',
        reviewedAt: serverTs(),
        updatedAt: serverTs(),
      })
    );

    // Tampering with visitor/landowner PII fields or invalid status fails even for admin
    await assertFails(adminDb.doc('inquiries/inq-1').update({ phone: '9999999999' }));
    await assertFails(supportDb.doc('inquiries/inq-1').update({ message: 'Altered message' }));
    await assertFails(supportDb.doc('inquiries/inq-1').update({ status: 'hacked' }));
    await assertFails(adminDb.doc('contactMessages/msg-1').update({ email: 'spoof@example.com' }));
    await assertFails(adminDb.doc('sellerSubmissions/sub-1').update({ sellerPhone: '9999999999' }));
    await assertFails(adminDb.doc('sellerSubmissions/sub-1').update({ consentToContact: false }));
  });

  it('enforces maintenance collection draft privacy, schema validation, and role-based CRUD', async () => {
    const anonDb = testEnv.unauthenticatedContext().firestore();
    const editorDb = testEnv.authenticatedContext('editor-uid').firestore();
    const supportDb = testEnv.authenticatedContext('support-uid').firestore();
    const adminDb = testEnv.authenticatedContext('admin-uid').firestore();

    await testEnv.withSecurityRulesDisabled(async (context) => {
      const db = context.firestore();
      await db.doc('maintenance/maint-pub').set({
        id: 'maint-pub',
        title: 'Boundary Fencing Care',
        slug: 'boundary-fencing-care',
        category: 'Plot Fencing & Boundary',
        recordType: 'service',
        summary: 'Quarterly inspection.',
        description: 'Scheduled boundary inspection across all layouts.',
        imageUrl: '',
        imageStoragePath: '',
        status: 'published',
        published: true,
        displayOrder: 1,
        effectiveDate: '',
        contactPhone: '',
        contactEmail: '',
        createdAt: new Date('2026-05-01T00:00:00Z'),
        updatedAt: new Date('2026-05-01T00:00:00Z'),
        publishedAt: new Date('2026-05-01T00:00:00Z'),
      });
      await db.doc('maintenance/maint-draft').set({
        id: 'maint-draft',
        title: 'Draft Drainage Schedule',
        slug: 'draft-drainage-schedule',
        category: 'Layout & Road Upkeep',
        recordType: 'announcement',
        summary: '',
        description: 'Internal draft schedule awaiting review.',
        imageUrl: '',
        imageStoragePath: '',
        status: 'draft',
        published: false,
        displayOrder: 2,
        effectiveDate: '',
        contactPhone: '',
        contactEmail: '',
        createdAt: new Date('2026-05-01T00:00:00Z'),
        updatedAt: new Date('2026-05-01T00:00:00Z'),
        publishedAt: null,
      });
    });

    // Public visitor can read published doc & published query, never draft doc
    await assertSucceeds(anonDb.doc('maintenance/maint-pub').get());
    await assertSucceeds(anonDb.collection('maintenance').where('status', '==', 'published').get());
    await assertFails(anonDb.doc('maintenance/maint-draft').get());
    await assertFails(anonDb.collection('maintenance').get());

    // Support cannot create/update/delete; Editor can create draft & publish; Admin can delete
    await assertFails(
      supportDb.doc('maintenance/maint-support').set({
        id: 'maint-support',
        title: 'Unauthorized',
        slug: 'unauthorized',
        category: 'Property Maintenance',
        recordType: 'service',
        description: 'Should be rejected.',
        imageUrl: '',
        imageStoragePath: '',
        status: 'draft',
        published: false,
        displayOrder: 1,
        createdAt: serverTs(),
        updatedAt: serverTs(),
        publishedAt: null,
      })
    );

    await assertSucceeds(
      editorDb.doc('maintenance/maint-new').set({
        id: 'maint-new',
        title: 'Solar Streetlight Servicing',
        slug: 'solar-streetlight-servicing',
        category: 'Water & Utility Care',
        recordType: 'service',
        summary: 'Battery & fixture check.',
        description: 'Bi-annual servicing of avenue solar streetlights.',
        imageUrl: '',
        imageStoragePath: '',
        status: 'draft',
        published: false,
        displayOrder: 3,
        effectiveDate: 'June 2026',
        contactPhone: '',
        contactEmail: '',
        createdAt: serverTs(),
        updatedAt: serverTs(),
        publishedAt: null,
      })
    );

    // Status vs published mismatch fails
    await assertFails(
      editorDb.doc('maintenance/maint-bad').set({
        id: 'maint-bad',
        title: 'Mismatch Item',
        slug: 'mismatch-item',
        category: 'Property Maintenance',
        recordType: 'service',
        description: 'Published flag disagrees with draft status.',
        imageUrl: '',
        imageStoragePath: '',
        status: 'draft',
        published: true,
        displayOrder: 1,
        createdAt: serverTs(),
        updatedAt: serverTs(),
        publishedAt: null,
      })
    );

    // Editor cannot delete; Admin can delete
    await assertFails(editorDb.doc('maintenance/maint-draft').delete());
    await assertSucceeds(adminDb.doc('maintenance/maint-draft').delete());
  });
});
