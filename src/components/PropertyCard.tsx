import { Link } from 'react-router-dom';
import { MapPin } from 'lucide-react';
import type { Property } from '../types/realEstate';
import { formatArea, formatCurrency } from '../utils/formatters';
import { ResilientImage } from './ResilientImage';

interface PropertyCardProps {
  property: Property;
  onEnquire?: (property: Property) => void;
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
      className="w-4 h-4 text-[#0F766E] shrink-0"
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

export function PropertyCard({ property, onEnquire }: PropertyCardProps) {
  return (
    <article className="group flex flex-col bg-white border border-[#E7E0D8] rounded-xl overflow-hidden transition-all duration-200 hover:border-[#0C2D6B]/45 hover:shadow-md">
      <Link
        to={`/properties/${property.id}`}
        className="block relative aspect-[4/3] overflow-hidden bg-[#EEF3FA]"
      >
        <ResilientImage
          src={property.images[0]}
          alt={property.title}
          fallbackTitle={property.title}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
        {property.status === 'sold' ? (
          <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#0C2D6B]/92 text-white">
            Sold
          </span>
        ) : property.isFeatured ? (
          <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#F47C1C] text-[#1F2937]">
            Featured
          </span>
        ) : null}
      </Link>

      <div className="flex flex-col flex-1 p-5">
        <Link to={`/properties/${property.id}`} className="block mb-2.5">
          <h3 className="text-[17px] font-semibold text-[#0C2D6B] leading-snug group-hover:text-[#092252] transition-colors line-clamp-2">
            {property.title}
          </h3>
        </Link>

        <div className="space-y-1.5 mb-4 text-xs sm:text-sm text-[#374151]">
          <div className="flex items-center gap-2 min-w-0">
            <MapPin className="w-4 h-4 text-[#0F766E] shrink-0" />
            <span className="truncate">{property.location}</span>
          </div>
          <div className="flex items-center gap-2 min-w-0">
            <PlotSizeIcon />
            <span className="tabular-nums truncate">
              {formatArea(property.area, property.areaUnit)}
            </span>
            <span aria-hidden="true" className="text-[#D1C9BF]">·</span>
            <span className="truncate px-2 py-0.5 rounded bg-[#EBF7F5] text-[#0F766E] text-xs font-medium">
              {property.propertyType}
            </span>
          </div>
        </div>

        <div className="pt-3.5 mt-auto border-t border-[#E7E0D8] flex items-center justify-between gap-2.5">
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-md bg-[#FEF3E9] border border-[#F47C1C]/35 text-sm sm:text-base font-bold text-[#9A3412] tabular-nums truncate">
            {formatCurrency(property.price)}
          </span>
          <div className="flex items-center gap-2 shrink-0">
            <Link
              to={`/properties/${property.id}`}
              className="inline-flex items-center justify-center px-3 py-1.5 text-xs font-semibold text-[#0C2D6B] bg-white border border-[#0C2D6B] hover:bg-[#EEF3FA] rounded-lg transition-colors whitespace-nowrap"
            >
              Details
            </Link>
            {onEnquire && property.status !== 'sold' && (
              <button
                type="button"
                onClick={() => onEnquire(property)}
                className="inline-flex items-center justify-center px-3 py-1.5 text-xs font-semibold text-white bg-[#0C2D6B] hover:bg-[#092252] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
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
