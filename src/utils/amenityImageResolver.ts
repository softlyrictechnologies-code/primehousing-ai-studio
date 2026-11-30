import { ASSET_IMAGES } from '../assets/media';
import type { ProjectAmenity } from '../types/realEstate';

export type AmenityImageCategory =
  | 'water'
  | 'security'
  | 'lighting'
  | 'roads'
  | 'play_park'
  | 'utilities'
  | 'general';

export interface AmenityCategoryMeta {
  category: AmenityImageCategory;
  label: string;
  imageUrl: string;
  altText: string;
}

export interface ResolvedAmenityImage extends AmenityCategoryMeta {
  matchedKeyword: string | null;
}

export interface AmenityDisplayAsset {
  imageUrl: string;
  fallbackImageUrl: string;
  category: AmenityImageCategory;
  categoryLabel: string;
  source: 'auto' | 'custom';
  altText: string;
}

export const AMENITY_IMAGE_CATALOG: Record<AmenityImageCategory, AmenityCategoryMeta> = {
  water: {
    category: 'water',
    label: 'Drinking & Sweet Ground Water',
    imageUrl: ASSET_IMAGES.amenityWaterImg,
    altText: 'Clean drinking and sweet ground water supply facility at residential layout',
  },
  security: {
    category: 'security',
    label: '24x7 Security & CCTV Surveillance',
    imageUrl: ASSET_IMAGES.amenitySecurityImg,
    altText: 'Gated entrance and 24x7 CCTV security monitoring at residential layout',
  },
  lighting: {
    category: 'lighting',
    label: 'Street Lights & Avenue Illumination',
    imageUrl: ASSET_IMAGES.amenityStreetLightsImg,
    altText: 'Well-lit residential layout avenue with LED street lighting',
  },
  roads: {
    category: 'roads',
    label: 'Wide Blacktop Roads',
    imageUrl: ASSET_IMAGES.amenityRoadsImg,
    altText: 'Wide paved blacktop internal roads in a gated plot layout',
  },
  play_park: {
    category: 'play_park',
    label: "Children's Play Area & Landscaped Park",
    imageUrl: ASSET_IMAGES.amenityPlayParkImg,
    altText: "Landscaped green park and children's play area within residential layout",
  },
  utilities: {
    category: 'utilities',
    label: 'Electricity, Drainage & Infrastructure',
    imageUrl: ASSET_IMAGES.amenityUtilitiesImg,
    altText: 'Planned residential layout electricity and stormwater drainage infrastructure',
  },
  general: {
    category: 'general',
    label: 'Residential Layout Amenity',
    imageUrl: ASSET_IMAGES.heroEstateImg,
    altText: 'Planned residential plot development and avenue layout',
  },
};

const BUNDLED_AMENITY_URLS = new Set(
  Object.values(AMENITY_IMAGE_CATALOG).map((entry) => entry.imageUrl)
);

interface KeywordRule {
  category: Exclude<AmenityImageCategory, 'general'>;
  keywords: string[];
  weight: number;
}

const KEYWORD_RULES: KeywordRule[] = [
  {
    category: 'utilities',
    weight: 4,
    keywords: [
      'rainwater harvesting',
      'rain water harvesting',
      'rainwater',
      'rain water',
      'stormwater',
      'storm water',
      'drainage',
      'sewerage',
      'sewage',
      'underground cable',
      'underground eb',
      'eb connection',
      'electricity',
      'power supply',
      'transformer',
      'utility',
      'utilities',
      'solar power',
      'culvert',
    ],
  },
  {
    category: 'water',
    weight: 3,
    keywords: [
      'sweet ground water',
      'sweet groundwater',
      'ground water',
      'groundwater',
      'drinking water',
      'potable water',
      'water supply',
      'water line',
      'water tank',
      'overhead tank',
      'borewell',
      'bore well',
      'ro water',
      'ro plant',
      'water',
    ],
  },
  {
    category: 'security',
    weight: 3,
    keywords: [
      '24x7 security',
      '24/7 security',
      'cctv',
      'surveillance',
      'security',
      'gated community',
      'gated',
      'guard',
      'watchman',
      'boom barrier',
      'compound wall',
      'perimeter wall',
      'fencing',
      'arch gate',
      'entrance arch',
    ],
  },
  {
    category: 'lighting',
    weight: 3,
    keywords: [
      'street light',
      'street lights',
      'street lighting',
      'street lamp',
      'led light',
      'led street',
      'solar light',
      'solar street',
      'avenue light',
      'avenue lighting',
      'lamp post',
      'lighting',
      'light',
    ],
  },
  {
    category: 'roads',
    weight: 3,
    keywords: [
      'blacktop road',
      'blacktop roads',
      'black top road',
      'blacktop',
      'tar road',
      'tar roads',
      'asphalt road',
      'bt road',
      'concrete road',
      'cement road',
      'internal road',
      'internal roads',
      'wide road',
      'wide roads',
      'avenue road',
      'avenue tree',
      'paved road',
      'road',
      'roads',
    ],
  },
  {
    category: 'play_park',
    weight: 3,
    keywords: [
      'children play',
      'childrens play',
      'kids play',
      'play area',
      'playground',
      'landscaped park',
      'park',
      'garden',
      'walking track',
      'jogging track',
      'open space',
      'recreation',
      'senior citizen',
      'gazebo',
      'avenue trees',
      'greenery',
      'lawn',
    ],
  },
];

const resolutionCache = new Map<string, ResolvedAmenityImage>();

export function normalizeAmenityText(value: string): string {
  return String(value || '')
    .toLowerCase()
    .replace(/×/g, 'x')
    .replace(/['’`]/g, '')
    .replace(/[^a-z0-9/+\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function clearAmenityImageCache(): void {
  resolutionCache.clear();
}

export function resolveAmenityImage(title: string, description = ''): ResolvedAmenityImage {
  const normalizedTitle = normalizeAmenityText(title);
  const normalizedDesc = normalizeAmenityText(description);
  const cacheKey = `${normalizedTitle}::${normalizedDesc}`;

  const cached = resolutionCache.get(cacheKey);
  if (cached) {
    return cached;
  }

  let bestCategory: AmenityImageCategory = 'general';
  let bestScore = 0;
  let bestKeyword: string | null = null;

  for (const rule of KEYWORD_RULES) {
    let ruleScore = 0;
    let firstMatchedKw: string | null = null;

    for (const kw of rule.keywords) {
      const inTitle = normalizedTitle.includes(kw);
      const inDesc = normalizedDesc.includes(kw);
      if (inTitle || inDesc) {
        const specificityBonus = kw.length;
        const locationWeight = inTitle ? 2 : 1;
        const candidateScore = rule.weight * 100 * locationWeight + specificityBonus;
        if (candidateScore > ruleScore) {
          ruleScore = candidateScore;
          firstMatchedKw = kw;
        }
      }
    }

    if (ruleScore > bestScore) {
      bestScore = ruleScore;
      bestCategory = rule.category;
      bestKeyword = firstMatchedKw;
    }
  }

  const meta = AMENITY_IMAGE_CATALOG[bestCategory];
  const resolved: ResolvedAmenityImage = {
    ...meta,
    matchedKeyword: bestKeyword,
  };

  resolutionCache.set(cacheKey, resolved);
  return resolved;
}

export function hasCustomAmenityImage(amenity?: Partial<ProjectAmenity> | null): boolean {
  if (!amenity) return false;
  if (amenity.storagePath && String(amenity.storagePath).trim().length > 0) {
    return true;
  }
  const url = String(amenity.imageUrl || '').trim();
  if (!url) return false;
  if (amenity.imageSource === 'custom') return true;
  if (amenity.imageSource === 'auto') return false;
  // Existing documents saved prior to imageSource metadata that contain a real custom URL
  return !BUNDLED_AMENITY_URLS.has(url);
}

export function getAmenityDisplayAsset(
  amenity?: Partial<ProjectAmenity> | null
): AmenityDisplayAsset {
  const title = amenity?.name || '';
  const description = amenity?.description || '';
  const resolved = resolveAmenityImage(title, description);

  if (hasCustomAmenityImage(amenity) && amenity?.imageUrl?.trim()) {
    return {
      imageUrl: amenity.imageUrl.trim(),
      fallbackImageUrl: resolved.imageUrl,
      category: resolved.category,
      categoryLabel: resolved.label,
      source: 'custom',
      altText: title ? `${title} amenity` : resolved.altText,
    };
  }

  return {
    imageUrl: resolved.imageUrl,
    fallbackImageUrl: AMENITY_IMAGE_CATALOG.general.imageUrl,
    category: resolved.category,
    categoryLabel: resolved.label,
    source: 'auto',
    altText: title ? `${title} — ${resolved.label}` : resolved.altText,
  };
}

export function normalizeProjectAmenity(amenity: Partial<ProjectAmenity>, index = 0): ProjectAmenity {
  const name = String(amenity?.name || '').trim();
  const description = String(amenity?.description || '').trim();
  const icon = String(amenity?.icon || 'Trees').trim() || 'Trees';
  const id = String(amenity?.id || `am-${index + 1}`).trim();
  const resolved = resolveAmenityImage(name, description);

  if (hasCustomAmenityImage(amenity) && amenity?.imageUrl?.trim()) {
    return {
      id,
      name,
      description,
      icon,
      imageUrl: amenity.imageUrl.trim(),
      storagePath: String(amenity.storagePath || '').trim(),
      imageCategory: amenity.imageCategory || resolved.category,
      imageSource: 'custom',
    };
  }

  return {
    id,
    name,
    description,
    icon,
    imageUrl: resolved.imageUrl,
    storagePath: '',
    imageCategory: resolved.category,
    imageSource: 'auto',
  };
}

export function applyAmenityTitleChange(
  amenity: ProjectAmenity,
  nextName: string,
  nextDescription?: string
): ProjectAmenity {
  const updatedDesc = nextDescription !== undefined ? nextDescription : amenity.description;
  const resolved = resolveAmenityImage(nextName, updatedDesc);

  if (hasCustomAmenityImage(amenity)) {
    return {
      ...amenity,
      name: nextName,
      description: updatedDesc,
      imageCategory: resolved.category,
      imageSource: 'custom',
    };
  }

  return {
    ...amenity,
    name: nextName,
    description: updatedDesc,
    imageUrl: resolved.imageUrl,
    storagePath: '',
    imageCategory: resolved.category,
    imageSource: 'auto',
  };
}

export function revertAmenityToAutoImage(amenity: ProjectAmenity): ProjectAmenity {
  const resolved = resolveAmenityImage(amenity.name, amenity.description);
  return {
    ...amenity,
    imageUrl: resolved.imageUrl,
    storagePath: '',
    imageCategory: resolved.category,
    imageSource: 'auto',
  };
}
