import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Heart, MapPin } from 'lucide-react';
import type { Property } from '../types/realEstate';
import { formatArea, formatCompactCurrency } from '../utils/formatters';
import { ResilientImage } from './ResilientImage';

const SAVED_PROPERTIES_STORAGE_KEY = 'prime_housing_saved_properties';

function getSavedIds(): string[] {
  try {
    const raw = window.localStorage.getItem(SAVED_PROPERTIES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((id) => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

interface PropertyCardProps {
  property: Property;
  onEnquire?: (property: Property) => void;
  showEnquireButton?: boolean;
}

function PlotSizeIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="w-4 h-4 text-[#8A0257] shrink-0"
      aria-hidden="true"
    >
      <rect x="4" y="4" width="3" height="3" rx="0.5" />
      <rect x="17" y="4" width="3" height="3" rx="0.5" />
      <rect x="4" y="17" width="3" height="3" rx="0.5" />
      <rect x="17" y="17" width="3" height="3" rx="0.5" />
      <path d="M7 5.5h3M14 5.5h3M7 18.5h3M14 18.5h3M5.5 7v3M5.5 14v3M18.5 7v3M18.5 14v3" />
      <path d="M12 9.5v5M9.5 12h5" />
    </svg>
  );
}

export function PropertyCard({
  property,
  onEnquire,
  showEnquireButton = false,
}: PropertyCardProps) {
  const isSold = property.status === 'sold';
  const isUnavailable = property.status === 'unavailable';
  const [saved, setSaved] = useState(() => getSavedIds().includes(property.id));

  const toggleSaved = () => {
    const current = getSavedIds();
    const next = current.includes(property.id)
      ? current.filter((id) => id !== property.id)
      : [...current, property.id];
    try {
      window.localStorage.setItem(SAVED_PROPERTIES_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors cleanly
    }
    setSaved(next.includes(property.id));
  };

  return (
    <article className="group flex flex-col bg-white border border-[#E7E0D8] rounded-2xl overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:border-[#8A0257]/35 hover:shadow-[0_18px_38px_-16px_rgba(17,24,39,0.18)]">
      <div className="relative aspect-[16/10] overflow-hidden bg-[#EEF3FA]">
        <Link to={`/properties/${property.id}`} className="block w-full h-full">
          <ResilientImage
            src={property.images[0]}
            alt={property.title}
            fallbackTitle={property.title}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
        </Link>

        {isSold ? (
          <span className="absolute top-3 left-3 px-3 py-1 rounded-full text-[11px] font-semibold tracking-wide bg-[#0C2D6B] text-white shadow-sm">
            Sold
          </span>
        ) : property.isFeatured ? (
          <span className="absolute top-3 left-3 px-3 py-1 rounded-full text-[11px] font-semibold tracking-wide bg-[#8A0257] text-white shadow-sm">
            Featured
          </span>
        ) : isUnavailable ? (
          <span className="absolute top-3 left-3 px-3 py-1 rounded-full text-[11px] font-semibold tracking-wide bg-white/95 text-[#0C2D6B] shadow-sm">
            Under Negotiation
          </span>
        ) : null}

        <button
          type="button"
          onClick={toggleSaved}
          aria-pressed={saved}
          aria-label={saved ? `Remove ${property.title} from saved properties` : `Save ${property.title}`}
          className="absolute top-3 right-3 size-9 rounded-full bg-white/95 backdrop-blur-sm border border-[#E7E0D8]/80 grid place-items-center text-[#8A0257] shadow-sm hover:scale-105 active:scale-95 transition-transform cursor-pointer"
        >
          <Heart className={`w-4 h-4 ${saved ? 'fill-[#8A0257]' : ''}`} />
        </button>

        {property.propertyRef && (
          <span className="absolute bottom-3 right-3 rounded-md bg-[#071A40]/75 px-2 py-0.5 font-mono text-[10px] font-medium text-white backdrop-blur-sm">
            {property.propertyRef}
          </span>
        )}
      </div>

      <div className="flex flex-col flex-1 p-5">
        <Link to={`/properties/${property.id}`} className="block mb-2.5">
          <h3 className="text-[17px] font-bold text-[#111827] leading-snug group-hover:text-[#8A0257] transition-colors line-clamp-2">
            {property.title}
          </h3>
        </Link>

        <div className="space-y-1.5 mb-4 text-xs sm:text-sm text-[#4B5563]">
          <div className="flex items-center gap-2 min-w-0">
            <MapPin className="w-4 h-4 text-[#8A0257] shrink-0" />
            <span className="truncate">{property.location}</span>
          </div>
          <div className="flex items-center gap-2 min-w-0">
            <PlotSizeIcon />
            <span className="tabular-nums truncate font-medium text-[#374151]">
              {formatArea(property.area, property.areaUnit)}
            </span>
            <span aria-hidden="true" className="text-[#D1C9BF]">
              ·
            </span>
            <span className="truncate text-[#4B5563]">{property.propertyType}</span>
          </div>
        </div>

        <div className="pt-3.5 mt-auto border-t border-[#EFE8E0] flex items-center justify-between gap-2.5">
          <span className="text-base sm:text-lg font-extrabold text-[#E05E08] tabular-nums truncate">
            {formatCompactCurrency(property.price)}
          </span>
          <div className="flex items-center gap-2 shrink-0">
            <Link
              to={`/properties/${property.id}`}
              className="group/btn inline-flex items-center justify-center gap-1.5 h-9 px-3.5 text-xs font-semibold text-[#8A0257] bg-white border border-[#8A0257]/35 hover:bg-[#8A0257] hover:text-white hover:border-[#8A0257] rounded-lg transition-colors whitespace-nowrap"
            >
              <span>View Details</span>
              <ArrowRight className="w-3.5 h-3.5 transition-transform duration-150 group-hover/btn:translate-x-0.5" />
            </Link>
            {showEnquireButton && onEnquire && !isSold && (
              <button
                type="button"
                onClick={() => onEnquire(property)}
                className="inline-flex items-center justify-center h-9 px-3 text-xs font-semibold text-white bg-[#0C2D6B] hover:bg-[#092252] active:scale-[0.97] rounded-lg transition-all whitespace-nowrap cursor-pointer"
              >
                Enquire
              </button>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}

export function PropertyCardSkeleton() {
  return (
    <div className="flex flex-col bg-white border border-[#E7E0D8] rounded-2xl overflow-hidden animate-pulse">
      <div className="aspect-[16/10] bg-[#EEF3FA]" />
      <div className="p-5 space-y-3">
        <div className="h-5 bg-[#EEF3FA] rounded w-4/5" />
        <div className="h-4 bg-[#FAF6F2] rounded w-3/5" />
        <div className="h-4 bg-[#FAF6F2] rounded w-2/3" />
        <div className="pt-3.5 border-t border-[#EFE8E0] flex items-center justify-between">
          <div className="h-6 bg-[#FEF3E9] rounded w-24" />
          <div className="h-9 w-24 bg-[#FDF2F8] rounded-lg" />
        </div>
      </div>
    </div>
  );
}

interface PropertyGridProps {
  properties: Property[];
  loading?: boolean;
  skeletonCount?: number;
  onEnquire?: (property: Property) => void;
  dimmed?: boolean;
  columns?: 3 | 4;
  showEnquireButton?: boolean;
}

export function PropertyGrid({
  properties,
  loading = false,
  skeletonCount = 3,
  onEnquire,
  dimmed = false,
  columns = 4,
  showEnquireButton = true,
}: PropertyGridProps) {
  const gridColsClass =
    columns === 3
      ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
      : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4';

  if (loading) {
    return (
      <div className={`grid ${gridColsClass} gap-6`}>
        {Array.from({ length: skeletonCount }).map((_, idx) => (
          <PropertyCardSkeleton key={idx} />
        ))}
      </div>
    );
  }

  return (
    <div
      className={`grid ${gridColsClass} gap-6 transition-opacity duration-200 ${
        dimmed ? 'opacity-60' : 'opacity-100'
      }`}
    >
      {properties.map((property) => (
        <PropertyCard
          key={property.id}
          property={property}
          onEnquire={onEnquire}
          showEnquireButton={showEnquireButton}
        />
      ))}
    </div>
  );
}
