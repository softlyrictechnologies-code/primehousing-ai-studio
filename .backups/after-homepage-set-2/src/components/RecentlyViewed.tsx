import { useMemo } from 'react';
import { History } from 'lucide-react';
import { useRecentlyViewed } from '../hooks/useBuyerTools';
import type { Property } from '../types/realEstate';
import { PropertyGrid } from './PropertyCard';
import { Eyebrow } from './SectionPrimitives';
import { FadeUp } from './home/ScrollMotion';

interface RecentlyViewedProps {
  properties: Property[];
  excludeId?: string;
  onEnquire?: (property: Property) => void;
  enableScrollAnimations?: boolean;
}

export function RecentlyViewed({
  properties,
  excludeId,
  onEnquire,
  enableScrollAnimations = false,
}: RecentlyViewedProps) {
  const { viewedIds, clearViewed } = useRecentlyViewed();

  const recentProperties = useMemo(() => {
    const byId = new Map(properties.map((p) => [p.id, p]));
    return viewedIds
      .filter((id) => id !== excludeId)
      .map((id) => byId.get(id))
      .filter((p): p is Property => Boolean(p))
      .slice(0, 4);
  }, [viewedIds, properties, excludeId]);

  if (recentProperties.length === 0) {
    return null;
  }

  return (
    <section className="full-width-section bg-[#FFF8F1] border-t border-[#E7E0D8] py-14 lg:py-16">
      <div className="page-container">
        <FadeUp disabled={!enableScrollAnimations} duration={550}>
          <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
            <div>
              <Eyebrow>Continue Browsing</Eyebrow>
              <h2 className="mt-1.5 font-display text-2xl sm:text-3xl font-medium text-[#0C2D6B] tracking-tight flex items-center gap-2.5">
                <History className="w-6 h-6 text-[#0F766E]" aria-hidden="true" />
                <span>Recently Viewed Properties</span>
              </h2>
            </div>

            <button
              type="button"
              onClick={clearViewed}
              className="text-xs font-semibold text-[#4B5563] hover:text-[#0C2D6B] hover:underline cursor-pointer"
            >
              Clear history
            </button>
          </div>
        </FadeUp>

        <PropertyGrid
          properties={recentProperties}
          columns={4}
          onEnquire={onEnquire}
          animateCards={enableScrollAnimations}
        />
      </div>
    </section>
  );
}
