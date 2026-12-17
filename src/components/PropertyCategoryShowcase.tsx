import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { ASSET_IMAGES } from '../assets/media';
import { matchesPropertyCategory } from '../services/propertyService';
import type { Property } from '../types/realEstate';
import { ResilientImage } from './ResilientImage';
import { Eyebrow } from './SectionPrimitives';

interface PropertyCategoryShowcaseProps {
  properties: Property[];
}

interface VerticalItem {
  id: string;
  title: string;
  subtitle: string;
  to: string;
  image: string;
  matchCategory: string;
}

const PROPERTY_VERTICALS: VerticalItem[] = [
  {
    id: 'plots',
    title: 'Residential Plots',
    subtitle: 'DTCP & CMDA approved plotted layouts ready for construction.',
    to: '/properties?type=Residential+Plot',
    image: ASSET_IMAGES.catResidentialPlots,
    matchCategory: 'Residential Plot',
  },
  {
    id: 'villas',
    title: 'Villas & Independent Homes',
    subtitle: 'Gated community villa plots and turnkey residences.',
    to: '/properties?type=Villa',
    image: ASSET_IMAGES.propertyVilla,
    matchCategory: 'Villa',
  },
  {
    id: 'farmlands',
    title: 'Farm & Agricultural Land',
    subtitle: 'Fertile acreage and weekend retreat parcels with clear patta.',
    to: '/properties?type=Agricultural+Land',
    image: ASSET_IMAGES.propertyAgricultural,
    matchCategory: 'Agricultural Land',
  },
  {
    id: 'apartments',
    title: 'Apartments & Commercial',
    subtitle: 'Urban residential apartments and highway commercial corners.',
    to: '/properties?type=Commercial+Land',
    image: ASSET_IMAGES.catApartments,
    matchCategory: 'Commercial Land',
  },
];

export function PropertyCategoryShowcase({ properties }: PropertyCategoryShowcaseProps) {
  const counts = useMemo(() => {
    const result: Record<string, number> = {};
    PROPERTY_VERTICALS.forEach((item) => {
      result[item.id] = properties.filter(
        (p) =>
          p.status !== 'sold' &&
          (matchesPropertyCategory(p.propertyType, item.matchCategory) ||
            (item.id === 'apartments' && /apartment|flat/i.test(`${p.title} ${p.propertyType}`)))
      ).length;
    });
    return result;
  }, [properties]);

  return (
    <section className="full-width-section bg-[#FFF8F1] py-16 lg:py-20">
      <div className="page-container">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div className="max-w-2xl">
            <Eyebrow>Property Verticals</Eyebrow>
            <h2 className="mt-2 font-display text-3xl font-medium tracking-tight text-[#0C2D6B]">
              Browse by Property Category
            </h2>
            <p className="mt-2 text-sm sm:text-base text-[#4B5563] leading-relaxed">
              Explore plotted communities, independent villa holdings, agricultural acreage, and commercial opportunities curated for clear ownership.
            </p>
          </div>
          <Link
            to="/properties"
            className="group inline-flex items-center gap-1.5 text-sm font-medium text-[#0F766E] hover:underline whitespace-nowrap shrink-0"
          >
            <span>Explore full catalogue</span>
            <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {PROPERTY_VERTICALS.map((item) => {
            const count = counts[item.id] || 0;
            return (
              <Link
                key={item.id}
                to={item.to}
                className="group relative aspect-[4/5] rounded-2xl overflow-hidden bg-[#071A40] border border-[#E7E0D8] transition-all duration-200 hover:-translate-y-1 hover:shadow-xl"
              >
                <ResilientImage
                  src={item.image}
                  alt={item.title}
                  fallbackTitle={item.title}
                  className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#071A40]/95 via-[#071A40]/45 to-transparent" />

                <div className="relative h-full flex flex-col justify-end p-6 text-white">
                  <p className="text-xs font-medium text-[#F47C1C] tabular-nums mb-1">
                    {count > 0
                      ? `${count} active ${count === 1 ? 'listing' : 'listings'}`
                      : 'Verified portfolio'}
                  </p>
                  <h3 className="font-display text-xl font-medium text-white leading-snug">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 text-xs text-[#E2E8F0] leading-relaxed line-clamp-2">
                    {item.subtitle}
                  </p>
                  <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-white group-hover:text-[#F47C1C] transition-colors">
                    <span>View {item.title}</span>
                    <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
