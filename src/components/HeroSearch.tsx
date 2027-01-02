import { Link } from 'react-router-dom';
import { ArrowRight, Building2 } from 'lucide-react';
import type { CategoryOption, Project } from '../types/realEstate';
import { SearchPanel, type SearchFiltersState, type SearchLocationItem } from './SearchPanel';

interface HeroSearchProps {
  floating?: boolean;
  locations?: SearchLocationItem[];
  categories?: CategoryOption[];
  featuredProject?: Project | null;
  onSearch: (filters: SearchFiltersState) => void;
}

export function HeroSearch({
  floating = false,
  locations = [],
  categories = [],
  featuredProject = null,
  onSearch,
}: HeroSearchProps) {
  return (
    <div className={floating ? 'space-y-3' : 'space-y-4'}>
      <SearchPanel
        variant="hero"
        fullWidth={floating}
        locations={locations}
        categories={categories}
        onSearch={onSearch}
      />

      {featuredProject && (
        <div
          className={
            floating
              ? 'w-full flex justify-end'
              : 'w-full sm:w-3/4 mx-auto flex justify-end pt-1'
          }
        >
          <Link
            to={`/projects/${featuredProject.slug}`}
            className={
              floating
                ? 'inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg bg-white hover:bg-[#EEF3FA] border border-[#E7E0D8] hover:border-[#0C2D6B]/30 text-xs font-semibold text-[#0C2D6B] shadow-xs transition-colors'
                : 'inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg bg-[#071A40]/70 hover:bg-[#071A40] border border-[#F47C1C]/50 text-xs font-semibold text-[#F47C1C] transition-colors'
            }
          >
            <Building2
              className={`w-3.5 h-3.5 shrink-0 ${floating ? 'text-[#F47C1C]' : ''}`}
              aria-hidden="true"
            />
            <span>Featured Project: {featuredProject.name}</span>
            <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          </Link>
        </div>
      )}
    </div>
  );
}
