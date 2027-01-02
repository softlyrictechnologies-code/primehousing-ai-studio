import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  sanitizeAdminRedirectPath,
  sanitizeCssBackgroundUrl,
  sanitizeImageUrl,
  sanitizeMailtoHref,
  sanitizeSafeUrl,
  sanitizeTelHref,
} from '../src/utils/urlSecurity';

const mocks = vi.hoisted(() => ({
  addDoc: vi.fn(async () => ({ id: 'mock-doc-123456' })),
  setDoc: vi.fn<(_ref: unknown, _data: Record<string, unknown>) => Promise<void>>(
    async () => undefined
  ),
  collection: vi.fn((_db: unknown, name: string) => ({ name })),
  doc: vi.fn((...args: unknown[]) => ({ id: 'mock-sub-1234567890', args })),
  serverTimestamp: vi.fn(() => 'SERVER_TIMESTAMP'),
}));

vi.mock('../src/firebase', () => ({
  app: {},
  db: { __mock: true },
  auth: { currentUser: null },
  storage: {},
}));

vi.mock('firebase/firestore', () => ({
  getFirestore: vi.fn(() => ({ __mock: true })),
  initializeFirestore: vi.fn(() => ({ __mock: true })),
  addDoc: mocks.addDoc,
  setDoc: mocks.setDoc,
  collection: mocks.collection,
  doc: mocks.doc,
  serverTimestamp: mocks.serverTimestamp,
  deleteDoc: vi.fn(),
  getDocs: vi.fn(async () => ({ docs: [] })),
  orderBy: vi.fn(),
  query: vi.fn(),
}));

vi.mock('../src/services/storageService', () => ({
  uploadSellerSubmissionImage: vi.fn(async () => ({
    downloadUrl: 'https://firebasestorage.googleapis.com/v0/b/prime-housing-72330.firebasestorage.app/o/img.jpg',
    storagePath: 'sellerSubmissions/mock/img.jpg',
  })),
  deleteStorageFile: vi.fn(async () => undefined),
}));

vi.mock('../src/admin/services/adminLogService', () => ({
  logAdminAction: vi.fn(async () => undefined),
}));

import { createContactMessage } from '../src/services/contactService.js';
import { createSellerSubmission } from '../src/services/sellerService.js';
import { upsertAdminRegistryMember } from '../src/admin/services/adminUserService.js';

describe('URL, Contact Link & Redirect Security Helpers', () => {
  it('blocks javascript:, data:, vbscript:, file:, protocol-relative, backslash, and control chars in sanitizeSafeUrl', () => {
    expect(sanitizeSafeUrl('javascript:alert(1)')).toBe('');
    expect(sanitizeSafeUrl('  JaVaScRiPt:alert(document.cookie) ')).toBe('');
    expect(sanitizeSafeUrl('java\tscript:alert(1)')).toBe('');
    expect(sanitizeSafeUrl('data:text/html,<script>alert(1)</script>')).toBe('');
    expect(sanitizeSafeUrl('vbscript:msgbox(1)')).toBe('');
    expect(sanitizeSafeUrl('file:///etc/passwd')).toBe('');
    expect(sanitizeSafeUrl('//evil.example/phish')).toBe('');
    expect(sanitizeSafeUrl('///evil.example/phish')).toBe('');
    expect(sanitizeSafeUrl('/\\evil.example/phish')).toBe('');
    expect(sanitizeSafeUrl('/assets\\..\\secret')).toBe('');
    expect(sanitizeSafeUrl('https://primehousing.co.in/projects\nmalicious')).toBe('');

    expect(sanitizeSafeUrl('https://maps.google.com/?q=Madurai')).toBe(
      'https://maps.google.com/?q=Madurai'
    );
    expect(sanitizeSafeUrl('http://example.com/brochure.pdf')).toBe(
      'http://example.com/brochure.pdf'
    );
    expect(sanitizeSafeUrl('/assets/brochure.pdf')).toBe('/assets/brochure.pdf');
    expect(sanitizeSafeUrl('/assets/brochure.pdf', { allowRelative: false })).toBe('');
  });

  it('sanitizes image URLs and rejects SVG data URIs, backslashes, or script schemes', () => {
    expect(sanitizeImageUrl('https://cdn.example.com/plot.webp')).toBe(
      'https://cdn.example.com/plot.webp'
    );
    expect(sanitizeImageUrl('/assets/hero.jpg')).toBe('/assets/hero.jpg');
    expect(sanitizeImageUrl('blob:https://primehousing.co.in/1234-5678')).toBe(
      'blob:https://primehousing.co.in/1234-5678'
    );
    expect(sanitizeImageUrl('data:image/png;base64,iVBORw0KGgo=')).toBe(
      'data:image/png;base64,iVBORw0KGgo='
    );

    expect(sanitizeImageUrl('data:image/svg+xml;base64,PHN2Zz4=')).toBe('');
    expect(sanitizeImageUrl('javascript:alert(1)')).toBe('');
    expect(sanitizeImageUrl('java\tscript:alert(1)')).toBe('');
    expect(sanitizeImageUrl('//evil.example/tracker.png')).toBe('');
    expect(sanitizeImageUrl('///evil.example/tracker.png')).toBe('');
    expect(sanitizeImageUrl('/\\evil.example/tracker.png')).toBe('');
  });

  it('escapes CSS background url characters and blocks unsafe schemes', () => {
    expect(sanitizeCssBackgroundUrl('javascript:alert(1)')).toBe('');
    expect(sanitizeCssBackgroundUrl('data:image/png;base64,AAAA')).toBe('');
    expect(sanitizeCssBackgroundUrl('/assets/img("test").jpg')).toBe(
      '/assets/img%28%22test%22%29.jpg'
    );
  });

  it('sanitizes tel: and mailto: hrefs against header/query injection', () => {
    expect(sanitizeTelHref('+91 90424 61234')).toBe('tel:+919042461234');
    expect(sanitizeTelHref('98765-43210')).toBe('tel:9876543210');
    expect(sanitizeTelHref('javascript:alert(1)')).toBe('');
    expect(sanitizeTelHref('123')).toBe('');

    expect(sanitizeMailtoHref('info@primehousing.co.in')).toBe(
      'mailto:info@primehousing.co.in'
    );
    expect(sanitizeMailtoHref('attacker@example.com?bcc=victim@example.com')).toBe('');
    expect(sanitizeMailtoHref('user@example.com\r\nBcc:evil@example.com')).toBe('');
    expect(sanitizeMailtoHref('not-an-email')).toBe('');
  });

  it('keeps post-login admin redirects strictly scoped to /admin', () => {
    expect(sanitizeAdminRedirectPath('/admin')).toBe('/admin');
    expect(sanitizeAdminRedirectPath('/admin/projects')).toBe('/admin/projects');
    expect(sanitizeAdminRedirectPath('/admin?filter=new')).toBe('/admin?filter=new');

    expect(sanitizeAdminRedirectPath('https://evil.example/login')).toBe('/admin');
    expect(sanitizeAdminRedirectPath('//evil.example')).toBe('/admin');
    expect(sanitizeAdminRedirectPath('/\\evil.example')).toBe('/admin');
    expect(sanitizeAdminRedirectPath('/admin-fake')).toBe('/admin');
    expect(sanitizeAdminRedirectPath('/properties')).toBe('/admin');
    expect(sanitizeAdminRedirectPath(undefined)).toBe('/admin');
  });
});

describe('Service Input & Role Validation Hardening', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('rejects malformed email in createContactMessage before touching Firestore', async () => {
    await expect(
      createContactMessage({
        name: 'Aarav',
        phone: '9876543210',
        email: 'bad-email-format',
        message: 'Interested in residential plots.',
      })
    ).rejects.toThrow(/valid email/i);
    expect(mocks.addDoc).not.toHaveBeenCalled();
  });

  it('rejects malformed email, over-limit files, and filters unsafe image URLs in createSellerSubmission', async () => {
    await expect(
      createSellerSubmission({
        ownerName: 'Meena',
        phone: '9876543210',
        email: 'invalid@@example.com',
        location: 'Madurai',
        districtTownVillage: 'Kappalur',
        propertyType: 'Residential Plot',
        area: 2,
        areaUnit: 'Acres',
        expectedPrice: 2500000,
        description: 'Clear title patta land with tar road access.',
        consentGiven: true,
      })
    ).rejects.toThrow(/valid email/i);

    const tooManyFiles = Array.from({ length: 11 }, () => ({ name: 'photo.jpg' }));
    await expect(
      createSellerSubmission(
        {
          ownerName: 'Meena',
          phone: '9876543210',
          location: 'Madurai',
          districtTownVillage: 'Kappalur',
          propertyType: 'Residential Plot',
          area: 2,
          areaUnit: 'Acres',
          expectedPrice: 2500000,
          description: 'Clear title patta land with tar road access.',
          consentGiven: true,
        },
        tooManyFiles
      )
    ).rejects.toThrow(/at most 10/i);

    await createSellerSubmission({
      ownerName: 'Meena',
      phone: '9876543210',
      email: 'meena@example.com',
      location: 'Madurai',
      districtTownVillage: 'Kappalur',
      propertyType: 'Residential Plot',
      area: 2,
      areaUnit: 'Acres',
      expectedPrice: 2500000,
      description: 'Clear title patta land with tar road access.',
      consentGiven: true,
      images: [
        'javascript:alert(1)',
        'data:text/html,<svg onload=alert(1)>',
        'https://primehousing.co.in/assets/sample-plot.jpg',
      ],
    });

    expect(mocks.setDoc).toHaveBeenCalledTimes(1);
    const writtenPayload = mocks.setDoc.mock.calls[0]?.[1] as { images: string[] };
    expect(writtenPayload.images).toEqual(['https://primehousing.co.in/assets/sample-plot.jpg']);
  });

  it('validates UID, email, and role enum in upsertAdminRegistryMember', async () => {
    await expect(
      upsertAdminRegistryMember({
        uid: 'bad/uid/path',
        email: 'staff@primehousing.co.in',
        role: 'editor',
      })
    ).rejects.toThrow(/UID/i);

    await expect(
      upsertAdminRegistryMember({
        uid: 'valid-uid-1',
        email: 'not-an-email',
        role: 'editor',
      })
    ).rejects.toThrow(/email/i);

    await expect(
      upsertAdminRegistryMember({
        uid: 'valid-uid-1',
        email: 'staff@primehousing.co.in',
        role: 'system_root',
      })
    ).rejects.toThrow(/role/i);

    expect(mocks.setDoc).not.toHaveBeenCalled();

    await upsertAdminRegistryMember({
      uid: 'valid-uid-1',
      email: 'staff@primehousing.co.in',
      name: 'Staff Member',
      role: 'editor',
      active: true,
    });
    expect(mocks.setDoc).toHaveBeenCalledTimes(1);
  });

  it('resolves App Check site key safely without crashing when unset or placeholder', async () => {
    const actualFirebase = await vi.importActual<typeof import('../src/firebase.js')>('../src/firebase.js');
    expect(actualFirebase.resolveAppCheckSiteKey('')).toBe('');
    expect(actualFirebase.resolveAppCheckSiteKey('   ')).toBe('');
    expect(actualFirebase.resolveAppCheckSiteKey('MY_SITE_KEY')).toBe('');
    expect(actualFirebase.resolveAppCheckSiteKey('YOUR_RECAPTCHA_SITE_KEY')).toBe('');
    expect(actualFirebase.resolveAppCheckSiteKey(' 6LcExampleSiteKey12345 ')).toBe(
      '6LcExampleSiteKey12345'
    );
    expect(actualFirebase.appCheck).toBeNull();
  });
});
