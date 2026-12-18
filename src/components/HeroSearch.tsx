import { Link } from 'react-router-dom';
import { ArrowRight, Building2 } from 'lucide-react';
import type { CategoryOption, Project } from '../types/realEstate';
import { SearchPanel, type SearchFiltersState, type SearchLocationItem } from './SearchPanel';

interface HeroSearchProps {
  locations?: SearchLocationItem[];
  categories?: CategoryOption[];
  featuredProject?: Project | null;
  onSearch: (filters: SearchFiltersState) => void;
}

const QUICK_EXPLORE_LINKS = [
  { label: 'Residential Plots', to: '/properties?type=Residential+Land' },
  { label: 'Villas', to: '/properties?type=Estate+%26+Villa' },
  { label: 'Apartments', to: '/properties?type=Apartment' },
  { label: 'New Projects', to: '/projects' },
] as const;

export function HeroSearch({
  locations = [],
  categories = [],
  featuredProject = null,
  onSearch,
}: HeroSearchProps) {
  return (
    <div className="space-y-4">
      <SearchPanel
        variant="hero"
        locations={locations}
        categories={categories}
        onSearch={onSearch}
      />

      <div className="w-full sm:w-3/4 mx-auto flex flex-wrap items-center justify-between gap-3 pt-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-[#CBD5E1] mr-1">Quick explore:</span>
          {QUICK_EXPLORE_LINKS.map((item) => (
            <Link
              key={item.label}
              to={item.to}
              className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-medium text-white transition-colors"
            >
              {item.label}
            </Link>
          ))}
        </div>

        {featuredProject && (
          <Link
            to={`/projects/${featuredProject.slug}`}
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg bg-[#071A40]/70 hover:bg-[#071A40] border border-[#F47C1C]/50 text-xs font-semibold text-[#F47C1C] transition-colors"
          >
            <Building2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Featured Project: {featuredProject.name}</span>
            <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          </Link>
        )}
      </div>
    </div>
  );
}
