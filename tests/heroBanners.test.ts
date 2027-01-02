import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  filterActivePublicBanners,
  getBannerScheduleState,
  isBannerActiveNow,
  mapHeroBannerDoc,
  sortHeroBanners,
} from '../src/services/heroBannerService';
import { validateHeroBannerInput } from '../src/admin/services/adminHeroBannerService';
import type { HeroBanner, HeroBannerInput } from '../src/types/realEstate';

function makeBanner(overrides: Partial<HeroBanner> = {}): HeroBanner {
  return {
    id: 'banner_1',
    title: 'Launch Offer',
    altText: 'Residential plots launch banner',
    desktopImageUrl: 'https://firebasestorage.googleapis.com/v0/b/demo/o/desktop.webp',
    desktopStoragePath: 'heroBanners/banner_1/desktop_1.webp',
    mobileImageUrl: '',
    mobileStoragePath: '',
    redirectUrl: '/projects/prime-enclave',
    displayOrder: 0,
    enabled: true,
    status: 'published',
    startDate: '',
    endDate: '',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    createdBy: 'admin@prime.test',
    updatedBy: 'admin@prime.test',
    ...overrides,
  };
}

function makeInput(overrides: Partial<HeroBannerInput> = {}): HeroBannerInput {
  return {
    title: 'ECR Plots Campaign',
    altText: 'ECR residential plots showcase',
    desktopImageUrl: 'https://firebasestorage.googleapis.com/v0/b/demo/o/ecr.webp',
    desktopStoragePath: 'heroBanners/b1/desktop.webp',
    mobileImageUrl: '',
    mobileStoragePath: '',
    redirectUrl: '/properties?location=ECR',
    displayOrder: 1,
    enabled: true,
    status: 'published',
    startDate: '',
    endDate: '',
    ...overrides,
  };
}

describe('heroBannerService', () => {
  const referenceNow = new Date(2026, 5, 15, 12, 0, 0); // 2026-06-15 local

  it('classifies schedule states accurately', () => {
    expect(getBannerScheduleState(makeBanner({ status: 'draft' }), referenceNow)).toBe('draft');
    expect(getBannerScheduleState(makeBanner({ enabled: false }), referenceNow)).toBe('disabled');
    expect(
      getBannerScheduleState(makeBanner({ startDate: '2026-06-20' }), referenceNow)
    ).toBe('scheduled');
    expect(
      getBannerScheduleState(makeBanner({ endDate: '2026-06-10' }), referenceNow)
    ).toBe('expired');
    expect(
      getBannerScheduleState(
        makeBanner({ startDate: '2026-06-10', endDate: '2026-06-20' }),
        referenceNow
      )
    ).toBe('live');
  });

  it('excludes drafts, disabled, scheduled, expired, and imageless banners from public carousel', () => {
    const banners = [
      makeBanner({ id: 'live-2', displayOrder: 2 }),
      makeBanner({ id: 'draft', status: 'draft', displayOrder: 0 }),
      makeBanner({ id: 'disabled', enabled: false, displayOrder: 0 }),
      makeBanner({ id: 'scheduled', startDate: '2026-07-01', displayOrder: 0 }),
      makeBanner({ id: 'expired', endDate: '2026-06-01', displayOrder: 0 }),
      makeBanner({ id: 'no-image', desktopImageUrl: '', displayOrder: 0 }),
      makeBanner({ id: 'live-1', displayOrder: 1 }),
    ];

    expect(isBannerActiveNow(banners[0], referenceNow)).toBe(true);
    expect(isBannerActiveNow(banners[1], referenceNow)).toBe(false);
    expect(isBannerActiveNow(banners[5], referenceNow)).toBe(false);

    const active = filterActivePublicBanners(banners, referenceNow);
    expect(active.map((b) => b.id)).toEqual(['live-1', 'live-2']);
  });

  it('sorts banners by displayOrder ascending then createdAt', () => {
    const sorted = sortHeroBanners([
      makeBanner({ id: 'c', displayOrder: 2, createdAt: '2026-01-01T00:00:00.000Z' }),
      makeBanner({ id: 'b', displayOrder: 0, createdAt: '2026-01-02T00:00:00.000Z' }),
      makeBanner({ id: 'a', displayOrder: 0, createdAt: '2026-01-01T00:00:00.000Z' }),
    ]);
    expect(sorted.map((b) => b.id)).toEqual(['a', 'b', 'c']);
  });

  it('sanitizes unsafe URLs when mapping Firestore banner docs', () => {
    const mapped = mapHeroBannerDoc({
      id: 'unsafe',
      data: () => ({
        title: '  Promo  ',
        desktopImageUrl: 'javascript:alert(1)',
        mobileImageUrl: 'data:text/html,<script>alert(1)</script>',
        redirectUrl: 'javascript:evil()',
        displayOrder: -5,
        status: 'invalid',
        enabled: 1,
        startDate: 'not-a-date',
        endDate: '2026-08-01',
      }),
    });

    expect(mapped.title).toBe('Promo');
    expect(mapped.desktopImageUrl).toBe('');
    expect(mapped.mobileImageUrl).toBe('');
    expect(mapped.redirectUrl).toBe('');
    expect(mapped.displayOrder).toBe(0);
    expect(mapped.status).toBe('draft');
    expect(mapped.enabled).toBe(true);
    expect(mapped.startDate).toBe('');
    expect(mapped.endDate).toBe('2026-08-01');
  });
});

describe('validateHeroBannerInput', () => {
  it('accepts valid banner input with relative or https redirect URLs', () => {
    const relResult = validateHeroBannerInput(makeInput());
    expect(relResult.valid).toBe(true);
    expect(relResult.sanitized.redirectUrl).toBe('/properties?location=ECR');

    const httpsResult = validateHeroBannerInput(
      makeInput({ redirectUrl: 'https://primehousing.in/projects' })
    );
    expect(httpsResult.valid).toBe(true);
    expect(httpsResult.sanitized.redirectUrl).toBe('https://primehousing.in/projects');
  });

  it('rejects missing title, missing desktop image, unsafe redirect URL, and invalid dates/order', () => {
    const bad = validateHeroBannerInput(
      makeInput({
        title: '   ',
        desktopImageUrl: '',
        redirectUrl: 'javascript:alert(1)',
        displayOrder: -2,
        startDate: '2026-09-10',
        endDate: '2026-09-01',
      })
    );

    expect(bad.valid).toBe(false);
    expect(bad.errors.title).toBeTruthy();
    expect(bad.errors.desktopImageUrl).toBeTruthy();
    expect(bad.errors.redirectUrl).toBeTruthy();
    expect(bad.errors.displayOrder).toBeTruthy();
    expect(bad.errors.endDate).toBeTruthy();
  });

  it('rejects non-integer display orders', () => {
    const res = validateHeroBannerInput(makeInput({ displayOrder: 1.5 }));
    expect(res.valid).toBe(false);
    expect(res.errors.displayOrder).toBeTruthy();
  });
});

describe('Firebase configuration & firestore.rules heroBanners/admins invariants', () => {
  it('exports prime-housing-72330 projectId and (default) databaseId from src/firebase.js', async () => {
    const firebaseModule = await import('../src/firebase.js');
    expect(firebaseModule.FIREBASE_PROJECT_ID).toBe('prime-housing-72330');
    expect(firebaseModule.FIRESTORE_DATABASE_ID).toBe('(default)');
  });

  it('keeps heroBanners public-read / editor+ write-delete, admins/{uid} self-read / no-write, and no allow write: if true', () => {
    const rules = fs.readFileSync(path.resolve(import.meta.dirname, '..', 'firestore.rules'), 'utf8');
    expect(rules).not.toMatch(/allow\s+write\s*:\s*if\s+true/);
    expect(rules).not.toMatch(/allow\s+read\s*,\s*write\s*:\s*if\s+true/);

    const heroBlock = rules.match(/match \/heroBanners\/\{bannerId\}\s*\{[\s\S]*?\n\s*\}/)?.[0] || '';
    expect(heroBlock).toContain('allow read: if true;');
    expect(heroBlock).toContain('allow create: if isEditorOrAbove()');
    expect(heroBlock).toContain('allow update: if isEditorOrAbove()');
    expect(heroBlock).toContain('allow delete: if isEditorOrAbove()');

    const adminsBlock = rules.match(/match \/admins\/\{uid\}\s*\{[\s\S]*?\n\s*\}/)?.[0] || '';
    expect(adminsBlock).toContain('allow get: if isSignedIn() && request.auth.uid == uid;');
    expect(adminsBlock).toContain('allow list: if false;');
    expect(adminsBlock).toContain('allow write: if false;');
  });
});
