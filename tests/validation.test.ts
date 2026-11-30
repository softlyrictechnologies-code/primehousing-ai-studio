import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  isStrictEmailFormat,
  normalizeQueryParamEnum,
  validateAreaRange,
  validateBooleanConsent,
  validateEmail,
  validateEnum,
  validateFileCount,
  validateFileSize,
  validateFileType,
  validateFirebaseUid,
  validateIndianMobile,
  validateLatitude,
  validateLongitude,
  validatePositiveNumber,
  validatePriceRange,
  validateSlug,
  validateTextLength,
  validateUrl,
} from '../src/utils/validation';

const mocks = vi.hoisted(() => ({
  addDoc: vi.fn(async () => ({ id: 'mock-doc-1' })),
  setDoc: vi.fn(async () => undefined),
  updateDoc: vi.fn(async () => undefined),
  getDoc: vi.fn(async () => ({ exists: () => false, data: () => undefined })),
  getDocs: vi.fn(async () => ({ docs: [] })),
  collection: vi.fn((_db: unknown, name: string) => ({ name })),
  doc: vi.fn((...args: unknown[]) => ({ id: 'mock-id-1', args })),
  serverTimestamp: vi.fn(() => 'SERVER_TIMESTAMP'),
}));

vi.mock('../src/firebase', () => ({
  app: {},
  db: { __mock: true },
  auth: { currentUser: { uid: 'admin-uid-1', email: 'admin@example.com' } },
  storage: {},
}));

vi.mock('firebase/firestore', () => ({
  getFirestore: vi.fn(() => ({ __mock: true })),
  addDoc: mocks.addDoc,
  setDoc: mocks.setDoc,
  updateDoc: mocks.updateDoc,
  getDoc: mocks.getDoc,
  getDocs: mocks.getDocs,
  deleteDoc: vi.fn(),
  collection: mocks.collection,
  doc: mocks.doc,
  orderBy: vi.fn(),
  query: vi.fn(),
  where: vi.fn(),
  limit: vi.fn(),
  serverTimestamp: mocks.serverTimestamp,
}));

vi.mock('../src/services/storageService', () => ({
  uploadSellerSubmissionImage: vi.fn(async () => ({
    downloadUrl: 'https://firebasestorage.googleapis.com/v0/b/prime-housing-72330.firebasestorage.app/o/sample.jpg',
    storagePath: 'sellerSubmissions/mock/sample.jpg',
  })),
  deleteStorageFile: vi.fn(async () => undefined),
}));

vi.mock('../src/admin/services/adminLogService', () => ({
  logAdminAction: vi.fn(async () => undefined),
}));

import { normalizePhone } from '../src/services/firebaseUtils.js';
import { createInquiry } from '../src/services/inquiryService.js';
import { createContactMessage } from '../src/services/contactService.js';
import { createSellerSubmission } from '../src/services/sellerService.js';
import { addLocationAdmin, updateInquiryAdmin } from '../src/admin/services/adminInquiryService.js';
import { upsertAdminRegistryMember } from '../src/admin/services/adminUserService.js';

describe('Strict Email & Indian Mobile Validation', () => {
  it('validates email addresses strictly and trims outer whitespace', () => {
    expect(isStrictEmailFormat('user@example.com')).toBe(true);
    expect(isStrictEmailFormat(' user@example.com ')).toBe(true);
    expect(validateEmail(' user@example.com ', { required: true })).toEqual({
      valid: true,
      normalized: 'user@example.com',
    });

    expect(isStrictEmailFormat('missing-at-domain.com')).toBe(false);
    expect(isStrictEmailFormat('user@@example.com')).toBe(false);
    expect(isStrictEmailFormat('user name@example.com')).toBe(false);
    expect(isStrictEmailFormat('a..b@domain.com')).toBe(false);
    expect(isStrictEmailFormat('.a@domain.com')).toBe(false);
    expect(isStrictEmailFormat('a@domain.')).toBe(false);
    expect(isStrictEmailFormat('a@b.c')).toBe(false);

    expect(validateEmail('', { required: false }).valid).toBe(true);
    expect(validateEmail('', { required: true }).valid).toBe(false);
  });

  it('validates exact 10-digit Indian mobile numbers and rejects embedded letters or symbols', () => {
    expect(validateIndianMobile('9876543210')).toEqual({ valid: true, normalized: '9876543210' });
    expect(validateIndianMobile('+91 98765 43210')).toEqual({
      valid: true,
      normalized: '9876543210',
    });
    expect(validateIndianMobile('09876543210')).toEqual({ valid: true, normalized: '9876543210' });
    expect(validateIndianMobile('00919876543210')).toEqual({
      valid: true,
      normalized: '9876543210',
    });
    expect(validateIndianMobile('919876543210')).toEqual({
      valid: true,
      normalized: '9876543210',
    });

    expect(validateIndianMobile('98abc76543210').valid).toBe(false);
    expect(validateIndianMobile('98@76#54!3210').valid).toBe(false);
    expect(validateIndianMobile('12345').valid).toBe(false);
    expect(validateIndianMobile('9876543210123').valid).toBe(false);
    expect(validateIndianMobile('0000000000').valid).toBe(false);
    expect(validateIndianMobile('98765\t43210').valid).toBe(false);
    expect(validateIndianMobile('98765  43210').valid).toBe(false);
  });

  it('ensures normalizePhone refuses embedded letters/symbols rather than truncating', () => {
    expect(normalizePhone('98abc76543210')).toBe('');
    expect(normalizePhone('98@76#54!3210')).toBe('');
    expect(normalizePhone('+91 98765 43210')).toBe('9876543210');
    expect(normalizePhone('12345')).toBe('12345');
  });
});

describe('Numeric, Range, URL, Query Param & File Upload Validators', () => {
  it('validates prices, areas, ranges, coordinates without phone formatting rules', () => {
    expect(validatePositiveNumber('1500000', 'Asking Price')).toEqual({
      valid: true,
      normalized: 1500000,
    });
    expect(validatePositiveNumber('0', 'Land Area').valid).toBe(false);
    expect(validatePositiveNumber('-25', 'Asking Price').valid).toBe(false);

    expect(validatePriceRange('1000000', '2500000').valid).toBe(true);
    expect(validatePriceRange('5000000', '2000000').valid).toBe(false);
    expect(validatePriceRange('-100', '').valid).toBe(false);

    expect(validateAreaRange('500', '2400').valid).toBe(true);
    expect(validateAreaRange('3000', '1200').valid).toBe(false);

    expect(validateLatitude('12.6918').valid).toBe(true);
    expect(validateLatitude('95').valid).toBe(false);
    expect(validateLongitude('79.9765').valid).toBe(true);
    expect(validateLongitude('-190').valid).toBe(false);
  });

  it('validates slugs, URLs, query enums, consent, UIDs, and uploaded files', () => {
    expect(normalizeQueryParamEnum('sort_invalid', ['newest', 'price_asc'], 'newest')).toBe(
      'newest'
    );
    expect(normalizeQueryParamEnum('price_asc', ['newest', 'price_asc'], 'newest')).toBe(
      'price_asc'
    );

    expect(validateSlug('thangaraj-city').valid).toBe(true);
    expect(validateSlug('Invalid Slug!').valid).toBe(false);
    expect(validateUrl('https://maps.google.com/?q=Chengalpattu', 'Google Maps URL').valid).toBe(
      true
    );
    expect(validateUrl('javascript:alert(1)', 'Google Maps URL').valid).toBe(false);
    expect(validateFirebaseUid('user-uid-123').valid).toBe(true);
    expect(validateFirebaseUid('bad/uid path').valid).toBe(false);
    expect(validateBooleanConsent(true).valid).toBe(true);
    expect(validateBooleanConsent(false).valid).toBe(false);

    expect(validateFileCount(4, 3, 6).valid).toBe(false);
    expect(validateFileCount(4, 2, 6).valid).toBe(true);
    expect(
      validateFileType({ name: 'plot.jpg', type: 'image/jpeg' }, ['image/jpeg', 'image/png']).valid
    ).toBe(true);
    expect(
      validateFileType({ name: 'payload.svg', type: 'image/svg+xml' }, ['image/jpeg']).valid
    ).toBe(false);
    expect(validateFileSize({ name: 'plot.jpg', size: 1024 }, 5 * 1024 * 1024).valid).toBe(true);
    expect(validateFileSize({ name: 'empty.jpg', size: 0 }, 5 * 1024 * 1024).valid).toBe(false);
    expect(validateEnum('admin', ['super_admin', 'admin', 'editor', 'support'], 'role').valid).toBe(
      true
    );
    expect(validateTextLength('Arjun Kumar', 'Full name', { min: 2, max: 100 }).valid).toBe(true);
  });
});

describe('Service Validation Contracts', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('rejects invalid phone, malformed email, and short/empty messages at service layer', async () => {
    await expect(
      createInquiry({
        name: 'Arjun Kumar',
        phone: '98abc76543210',
        message: 'Looking for corner residential plot.',
      })
    ).rejects.toThrow(/mobile number/i);

    await expect(
      createContactMessage({
        name: 'Arjun Kumar',
        phone: '9876543210',
        email: 'a..b@domain.com',
        message: 'Requesting call back regarding site visits.',
      })
    ).rejects.toThrow(/valid email/i);

    await expect(
      createSellerSubmission({
        ownerName: 'Arjun Kumar',
        phone: '9876543210',
        location: 'Chengalpattu',
        districtTownVillage: 'Chengalpattu',
        propertyType: 'Residential Plots',
        area: 2,
        areaUnit: 'Acres',
        expectedPrice: 2500000,
        description: 'Clear title plot near highway.',
        consentGiven: false,
      })
    ).rejects.toThrow(/consent/i);

    await expect(updateInquiryAdmin('inq-1', 'InvalidStatus', 'notes')).rejects.toThrow(/status/i);
    await expect(
      addLocationAdmin({ name: 'A', district: 'Chengalpattu', type: 'District', active: true })
    ).rejects.toThrow(/at least 2/i);
    await expect(
      upsertAdminRegistryMember({ uid: 'uid-1', email: 'a@domain.', role: 'admin', active: true })
    ).rejects.toThrow(/email/i);
    expect(mocks.addDoc).not.toHaveBeenCalled();
  });
});
