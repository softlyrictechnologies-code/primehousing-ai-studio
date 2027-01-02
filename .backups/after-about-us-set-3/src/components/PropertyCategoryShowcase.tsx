import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { ASSET_IMAGES } from '../assets/media';
import { matchesPropertyCategory } from '../services/propertyService';
import type { Property } from '../types/realEstate';
import { ResilientImage } from './ResilientImage';
import { SectionHeading } from './SectionPrimitives';
import { FadeUp, StaggerContainer } from './home/ScrollMotion';

interface PropertyCategoryShowcaseProps {
  properties: Property[];
  enableScrollAnimations?: boolean;
}

const PROPERTY_VERTICALS = [
  {
    title: 'Residential Plots',
    categoryParam: 'Residential Land',
    subtitle: 'DTCP & CMDA approved plots ready for immediate home construction.',
    image: ASSET_IMAGES.catResidentialPlots,
  },
  {
    title: 'Villas & Independent Homes',
    categoryParam: 'Estate & Villa',
    subtitle: 'Spacious independent residences and private gated villa parcels.',
    image: ASSET_IMAGES.propertyVilla,
  },
  {
    title: 'Farm & Agricultural Land',
    categoryParam: 'Agricultural Land',
    subtitle: 'Fertile acreage, farm plots, and weekend estate holdings.',
    image: ASSET_IMAGES.propertyAgricultural,
  },
  {
    title: 'Apartments & Commercial',
    categoryParam: 'Commercial Plot',
    subtitle: 'High-visibility commercial frontage, retail parcels, and urban flats.',
    image: ASSET_IMAGES.catApartments,
  },
] as const;

export function PropertyCategoryShowcase({
  properties,
  enableScrollAnimations = false,
}: PropertyCategoryShowcaseProps) {
  return (
    <section className="full-width-section bg-[#FFF8F1] py-16 lg:py-20">
      <div className="page-container">
        <FadeUp disabled={!enableScrollAnimations} duration={550}>
          <SectionHeading
            eyebrow="Property Verticals"
            title="Browse by Property Category"
            description="Explore verified residential layouts, independent villas, agricultural holdings, and commercial investment opportunities."
            action={{ label: 'Explore all categories', to: '/properties' }}
          />
        </FadeUp>

        <StaggerContainer className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {PROPERTY_VERTICALS.map((item, idx) => {
            const count = properties.filter((p) =>
              matchesPropertyCategory(p.propertyType, item.categoryParam)
            ).length;

            return (
              <FadeUp
                key={item.title}
                disabled={!enableScrollAnimations}
                delay={idx * 100}
                duration={550}
                className="h-full"
              >
                <Link
                  to={`/properties?type=${encodeURIComponent(item.categoryParam)}`}
                  className="group h-full flex flex-col bg-white border border-[#E7E0D8] rounded-xl overflow-hidden transition-all duration-300 ease-out hover:-translate-y-[3px] hover:border-[#0C2D6B]/45 hover:shadow-lg"
                >
                  <div className="relative aspect-[4/3] bg-[#EEF3FA] overflow-hidden">
                    <ResilientImage
                      src={item.image}
                      alt={item.title}
                      className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
                    />
                    {count > 0 && (
                      <span className="absolute top-3 left-3 px-2.5 py-1 rounded-md bg-white/95 text-[#0C2D6B] text-[11px] font-semibold tabular-nums shadow-sm">
                        {count} {count === 1 ? 'Listing' : 'Listings'}
                      </span>
                    )}
                  </div>

                  <div className="p-5 flex-1 flex flex-col justify-between gap-3">
                    <div>
                      <h3 className="font-display text-lg font-medium text-[#0C2D6B] group-hover:text-[#092252]">
                        {item.title}
                      </h3>
                      <p className="mt-1.5 text-xs sm:text-sm text-[#4B5563] leading-relaxed">
                        {item.subtitle}
                      </p>
                    </div>

                    <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F766E]">
                      <span>View listings</span>
                      <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
                    </div>
                  </div>
                </Link>
              </FadeUp>
            );
          })}
        </StaggerContainer>
      </div>
    </section>
  );
}
