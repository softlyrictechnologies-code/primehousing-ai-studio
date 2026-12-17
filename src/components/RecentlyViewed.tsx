import { useMemo } from 'react';
import { History, Trash2 } from 'lucide-react';
import type { Property } from '../types/realEstate';
import { useRecentlyViewed } from '../hooks/useBuyerTools';
import { PropertyGrid } from './PropertyCard';
import { Eyebrow } from './SectionPrimitives';

interface RecentlyViewedProps {
  properties: Property[];
  excludeId?: string;
  onEnquire?: (property: Property) => void;
}

export function RecentlyViewed({
  properties,
  excludeId,
  onEnquire,
}: RecentlyViewedProps) {
  const { recentIds, clearRecentlyViewed } = useRecentlyViewed();

  const recentProperties = useMemo(() => {
    const byId = new Map(properties.map((p) => [p.id, p]));
    return recentIds
      .filter((id) => id !== excludeId)
      .map((id) => byId.get(id))
      .filter((p): p is Property => Boolean(p))
      .slice(0, 4);
  }, [properties, recentIds, excludeId]);

  if (recentProperties.length === 0) {
    return null;
  }

  return (
    <section className="full-width-section bg-[#FFF8F1] border-t border-[#E7E0D8] py-12 lg:py-16">
      <div className="page-container">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <Eyebrow>Your Activity</Eyebrow>
            <h2 className="mt-1.5 font-display text-2xl sm:text-3xl font-medium text-[#0C2D6B] flex items-center gap-2.5">
              <History className="w-6 h-6 text-[#0F766E]" aria-hidden="true" />
              <span>Recently Viewed Properties</span>
            </h2>
          </div>

          <button
            type="button"
            onClick={clearRecentlyViewed}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#4B5563] hover:text-[#0C2D6B] cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Clear history</span>
          </button>
        </div>

        <PropertyGrid
          properties={recentProperties}
          columns={4}
          onEnquire={onEnquire}
        />
      </div>
    </section>
  );
}
