import { Link } from 'react-router-dom';
import { GitCompareArrows, MapPin } from 'lucide-react';
import type { Property } from '../types/realEstate';
import { formatArea, formatCompactCurrency } from '../utils/formatters';
import { useCompareProperties } from '../hooks/useBuyerTools';
import { ApprovalBadge } from './ApprovalBadge';
import { FavouriteButton } from './FavouriteButton';
import { ResilientImage } from './ResilientImage';
import { FadeUp } from './home/ScrollMotion';

interface PropertyCardProps {
  property: Property;
  onEnquire?: (property: Property) => void;
  showEnquireButton?: boolean;
  showCompare?: boolean;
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

export function PropertyCard({
  property,
  onEnquire,
  showEnquireButton = true,
  showCompare = true,
}: PropertyCardProps) {
  const isSold = property.status === 'sold';
  const isUnavailable = property.status === 'unavailable';
  const { isCompared, toggleCompare } = useCompareProperties();
  const compared = isCompared(property.id);

  const statusText = isSold
    ? 'Sold'
    : isUnavailable
      ? 'Under Negotiation'
      : 'Available';

  return (
    <article className="group h-full flex flex-col bg-white border border-[#E7E0D8] rounded-xl overflow-hidden transition-all duration-300 ease-out hover:-translate-y-[3px] hover:border-[#0C2D6B]/45 hover:shadow-lg">
      <div className="relative aspect-[4/3] overflow-hidden bg-[#EEF3FA]">
        <Link to={`/properties/${property.id}`} className="block w-full h-full">
          <ResilientImage
            src={property.images[0]}
            alt={property.title}
            fallbackTitle={property.title}
            className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
          />
        </Link>

        <div className="absolute top-3 left-3 flex items-center gap-1.5">
          {isSold ? (
            <span className="px-2.5 py-1 rounded-md text-[11px] font-semibold tracking-wide bg-[#0C2D6B]/92 text-white shadow-sm">
              Sold
            </span>
          ) : property.isFeatured ? (
            <span className="px-2.5 py-1 rounded-md text-[11px] font-semibold tracking-wide bg-[#F47C1C] text-[#1F2937] shadow-sm">
              Featured
            </span>
          ) : isUnavailable ? (
            <span className="px-2.5 py-1 rounded-md text-[11px] font-semibold tracking-wide bg-white/95 text-[#0C2D6B] shadow-sm">
              Under Negotiation
            </span>
          ) : (
            <span className="px-2.5 py-1 rounded-md text-[11px] font-semibold tracking-wide bg-white/95 text-[#0F766E] shadow-sm">
              {statusText}
            </span>
          )}
        </div>

        <div className="absolute top-3 right-3 flex items-center gap-1.5">
          {showCompare && (
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                toggleCompare(property.id);
              }}
              aria-pressed={compared}
              aria-label={
                compared
                  ? `Remove ${property.title} from comparison`
                  : `Compare ${property.title}`
              }
              title={compared ? 'Added to comparison' : 'Compare property'}
              className={`inline-flex items-center justify-center size-9 rounded-full bg-white/95 border shadow-sm transition-all duration-150 hover:scale-105 cursor-pointer ${
                compared
                  ? 'border-[#0C2D6B] text-[#0C2D6B] bg-[#EEF3FA]'
                  : 'border-[#E7E0D8] text-[#4B5563] hover:text-[#0C2D6B]'
              }`}
            >
              <GitCompareArrows className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
          <FavouriteButton propertyId={property.id} propertyTitle={property.title} />
        </div>
      </div>

      <div className="flex flex-col flex-1 p-5">
        <div className="flex items-center justify-between gap-2 text-xs text-[#4B5563] mb-1.5">
          <span className="font-medium text-[#0F766E] truncate">{property.propertyType}</span>
          {property.propertyRef && (
            <span className="font-mono text-[11px] text-[#4B5563] shrink-0">
              {property.propertyRef}
            </span>
          )}
        </div>

        <Link to={`/properties/${property.id}`} className="block mb-2.5">
          <h3 className="text-[17px] font-semibold text-[#0C2D6B] leading-snug group-hover:text-[#092252] transition-colors line-clamp-2">
            {property.title}
          </h3>
        </Link>

        <div className="space-y-1.5 mb-3.5 text-xs sm:text-sm text-[#4B5563]">
          <div className="flex items-center gap-2 min-w-0">
            <MapPin className="w-4 h-4 text-[#0F766E] shrink-0" aria-hidden="true" />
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
            <span className="text-xs text-[#4B5563] truncate">{statusText}</span>
          </div>
        </div>

        {property.approvalDetails && (
          <div className="mb-4">
            <ApprovalBadge approvalText={property.approvalDetails} compact />
          </div>
        )}

        <div className="pt-3.5 mt-auto border-t border-[#E7E0D8] flex items-center justify-between gap-2.5">
          <span className="inline-flex items-center px-2.5 py-1 rounded-md bg-[#FEF3E9] border border-[#F47C1C]/35 text-[#9A3412] text-sm font-bold tabular-nums truncate">
            {formatCompactCurrency(property.price)}
          </span>
          <div className="flex items-center gap-2 shrink-0">
            <Link
              to={`/properties/${property.id}`}
              className="inline-flex items-center justify-center h-9 px-3 text-xs font-semibold text-[#0C2D6B] bg-white border border-[#0C2D6B] hover:bg-[#EEF3FA] rounded-lg transition-colors whitespace-nowrap"
            >
              View Details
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
    <div className="flex flex-col bg-white border border-[#E7E0D8] rounded-xl overflow-hidden animate-pulse">
      <div className="aspect-[4/3] bg-[#EEF3FA]" />
      <div className="p-5 space-y-3">
        <div className="h-3 bg-[#EEF3FA] rounded w-1/3" />
        <div className="h-5 bg-[#EEF3FA] rounded w-4/5" />
        <div className="h-4 bg-[#FFF8F1] rounded w-3/5" />
        <div className="h-4 bg-[#FFF8F1] rounded w-2/3" />
        <div className="pt-3.5 border-t border-[#E7E0D8] flex items-center justify-between">
          <div className="h-7 bg-[#FEF3E9] rounded w-24" />
          <div className="h-9 w-28 bg-[#EEF3FA] rounded-lg" />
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
  showCompare?: boolean;
  animateCards?: boolean;
}

export function PropertyGrid({
  properties,
  loading = false,
  skeletonCount = 4,
  onEnquire,
  dimmed = false,
  columns = 4,
  showEnquireButton = true,
  showCompare = true,
  animateCards = false,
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
      {properties.map((property, idx) =>
        animateCards ? (
          <FadeUp
            key={property.id}
            delay={(idx % columns) * 85}
            duration={550}
            className="h-full"
          >
            <PropertyCard
              property={property}
              onEnquire={onEnquire}
              showEnquireButton={showEnquireButton}
              showCompare={showCompare}
            />
          </FadeUp>
        ) : (
          <PropertyCard
            key={property.id}
            property={property}
            onEnquire={onEnquire}
            showEnquireButton={showEnquireButton}
            showCompare={showCompare}
          />
        )
      )}
    </div>
  );
}
