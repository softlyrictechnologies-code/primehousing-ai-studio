import fs from 'node:fs';
import path from 'node:path';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  AMENITY_IMAGE_CATALOG,
  applyAmenityTitleChange,
  clearAmenityImageCache,
  getAmenityDisplayAsset,
  normalizeProjectAmenity,
  resolveAmenityImage,
  revertAmenityToAutoImage,
} from '../src/utils/amenityImageResolver';
import { INITIAL_THANGARAJ_CITY_PROJECT } from '../src/data/initialProjects';

const ROOT_DIR = path.resolve(import.meta.dirname, '..');

describe('Task 2 & Task 3 Verification: Placeholder & Automatic Amenity Image System', () => {
  beforeEach(() => {
    clearAmenityImageCache();
  });

  it('uses Indian phone placeholder "+91 XXXXX XXXXX" on Sell Your Plots form without modifying email placeholder', () => {
    const source = fs.readFileSync(
      path.join(ROOT_DIR, 'src/pages/public/SubmitLandPage.tsx'),
      'utf8'
    );
    expect(source).toContain('placeholder="+91 XXXXX XXXXX"');
    expect(source).not.toContain('+1 (555) 000-0000');
    expect(source).toContain('placeholder="owner@example.com"');
  });

  it('maps residential plot amenity keywords and synonyms to curated domain photos accurately', () => {
    expect(resolveAmenityImage('Drinking Water').category).toBe('water');
    expect(resolveAmenityImage('20 Feet Sweet Ground Water').category).toBe('water');
    expect(resolveAmenityImage('20 Feet Sweet Ground Water').imageUrl).toBe(
      AMENITY_IMAGE_CATALOG.water.imageUrl
    );

    expect(resolveAmenityImage('24×7 Security').category).toBe('security');
    expect(resolveAmenityImage('CCTV Surveillance & Gated Entry').category).toBe('security');

    expect(resolveAmenityImage('Street Lights').category).toBe('lighting');
    expect(resolveAmenityImage('LED Avenue Lighting').category).toBe('lighting');

    expect(resolveAmenityImage('30 ft & 23 ft Wide Blacktop Roads').category).toBe('roads');
    expect(resolveAmenityImage('Internal Tar Road Access').category).toBe('roads');

    expect(resolveAmenityImage("Children's Play Area").category).toBe('play_park');
    expect(resolveAmenityImage('Landscaped Community Park').category).toBe('play_park');

    expect(resolveAmenityImage('Electricity').category).toBe('utilities');
    expect(resolveAmenityImage('Stormwater Drainage System').category).toBe('utilities');
    expect(resolveAmenityImage('Rainwater Harvesting').category).toBe('utilities');

    const fallback = resolveAmenityImage('Vastu Compliant Layout');
    expect(fallback.category).toBe('general');
    expect(fallback.imageUrl).toBe(AMENITY_IMAGE_CATALOG.general.imageUrl);
  });

  it('caches repeated lookups consistently', () => {
    const first = resolveAmenityImage('24×7 Security', 'Gated security desk');
    const second = resolveAmenityImage('24×7 Security', 'Gated security desk');
    expect(second).toBe(first);
  });

  it('prioritizes custom uploaded amenity images over auto-matched images and supports reverting to auto', () => {
    const customUrl = 'https://firebasestorage.googleapis.com/v0/b/prime-housing/o/custom.jpg?alt=media';
    const customAmenity = {
      id: 'am-1',
      name: '24×7 Security',
      description: 'Security booth at entrance',
      icon: 'ShieldCheck',
      imageUrl: customUrl,
      storagePath: 'projects/thangaraj-city/amenities/custom.jpg',
      imageSource: 'custom' as const,
    };

    const displayedCustom = getAmenityDisplayAsset(customAmenity);
    expect(displayedCustom.source).toBe('custom');
    expect(displayedCustom.imageUrl).toBe(customUrl);
    expect(displayedCustom.fallbackImageUrl).toBe(AMENITY_IMAGE_CATALOG.security.imageUrl);

    // Editing title keeps custom override intact
    const editedCustom = applyAmenityTitleChange(customAmenity, 'Street Lights');
    expect(editedCustom.imageSource).toBe('custom');
    expect(editedCustom.imageUrl).toBe(customUrl);

    // Reverting to auto restores matched auto image and clears storagePath
    const reverted = revertAmenityToAutoImage(editedCustom);
    expect(reverted.imageSource).toBe('auto');
    expect(reverted.storagePath).toBe('');
    expect(reverted.imageCategory).toBe('lighting');
    expect(reverted.imageUrl).toBe(AMENITY_IMAGE_CATALOG.lighting.imageUrl);
  });

  it('updates auto-matched image immediately when editing an existing auto amenity title', () => {
    const initial = normalizeProjectAmenity({
      id: 'am-2',
      name: 'Street Lights',
      description: '',
      icon: 'Lightbulb',
    });
    expect(initial.imageCategory).toBe('lighting');
    expect(initial.imageUrl).toBe(AMENITY_IMAGE_CATALOG.lighting.imageUrl);

    const updated = applyAmenityTitleChange(initial, 'Drainage System');
    expect(updated.imageCategory).toBe('utilities');
    expect(updated.imageUrl).toBe(AMENITY_IMAGE_CATALOG.utilities.imageUrl);
    expect(updated.imageSource).toBe('auto');
  });

  it('resolves existing project amenities without stored imageUrl (including THANGARAJ CITY seed)', () => {
    expect(INITIAL_THANGARAJ_CITY_PROJECT.amenities.length).toBe(5);
    const normalized = INITIAL_THANGARAJ_CITY_PROJECT.amenities.map((am, idx) =>
      normalizeProjectAmenity(am, idx)
    );
    expect(normalized.map((am) => am.imageCategory)).toEqual([
      'water',
      'security',
      'lighting',
      'roads',
      'play_park',
    ]);
    for (const am of normalized) {
      expect(am.imageUrl).toBeTruthy();
      expect(am.imageSource).toBe('auto');
    }
  });

  it('renders responsive aspect-[4/3] photo-backed amenity cards with lazy loading and zero CLS', () => {
    const templateSrc = fs.readFileSync(
      path.join(ROOT_DIR, 'src/components/ProjectDetailsTemplate.tsx'),
      'utf8'
    );
    expect(templateSrc).toContain('getAmenityDisplayAsset');
    expect(templateSrc).toContain('aspect-[4/3]');
    expect(templateSrc).toContain('loading="lazy"');
    expect(templateSrc).toContain('referrerPolicy="no-referrer"');
    expect(templateSrc).toContain('submitLockRef');

    const modalSrc = fs.readFileSync(
      path.join(ROOT_DIR, 'src/components/ProjectFormModal.tsx'),
      'utf8'
    );
    expect(modalSrc).toContain('applyAmenityTitleChange');
    expect(modalSrc).toContain('revertAmenityToAutoImage');
    expect(modalSrc).toContain('Use Auto Image');
  });
});
