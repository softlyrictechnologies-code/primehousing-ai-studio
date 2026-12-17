import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Building2, Search } from 'lucide-react';
import type { CategoryOption, Project } from '../types/realEstate';
import type { SearchFiltersState, SearchLocationItem } from './SearchPanel';

interface HeroSearchProps {
  locations?: SearchLocationItem[];
  categories?: CategoryOption[];
  featuredProject?: Project | null;
  onSearch: (filters: SearchFiltersState) => void;
}

export function HeroSearch({ featuredProject, onSearch }: HeroSearchProps) {
  const [q, setQ] = useState('');

  const triggerSearch = (overrides?: Partial<SearchFiltersState>) => {
    onSearch({
      q: q.trim(),
      location: 'all',
      type: 'all',
      minPrice: '',
      maxPrice: '',
      minArea: '',
      maxArea: '',
      availability: 'all_public',
      sort: 'newest',
      ...overrides,
    });
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    triggerSearch();
  };

  return (
    <div className="space-y-4">
      <form
        onSubmit={handleSubmit}
        noValidate
        className="w-full sm:w-3/4 mx-auto bg-white text-[#1F2937] rounded-2xl border border-[#E7E0D8] p-4 sm:p-5 shadow-[0_24px_60px_-20px_rgba(7,26,64,0.48)]"
      >
        <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-3.5 items-end">
          <div>
            <label
              htmlFor="hero-search-keyword"
              className="block text-xs font-semibold text-[#1F2937] mb-1.5"
            >
              Location or Keyword
            </label>
            <div className="relative">
              <Search
                className="w-4 h-4 text-[#4B5563] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="hero-search-keyword"
                type="text"
                maxLength={120}
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Chengalpattu, survey ref, or plot name..."
                className="w-full h-11 pl-9 pr-3.5 text-sm bg-[#FAF6F2] border border-[#E7E0D8] rounded-xl focus:outline-none focus:border-[#0C2D6B]"
              />
            </div>
          </div>

          <button
            type="submit"
            className="inline-flex items-center justify-center gap-2 h-11 px-6 text-sm font-semibold text-[#1F2937] bg-[#F47C1C] hover:bg-[#DF6B0E] active:scale-[0.98] rounded-xl transition-all whitespace-nowrap cursor-pointer"
          >
            <Search className="w-4 h-4" aria-hidden="true" />
            <span>Search Properties</span>
          </button>
        </div>
      </form>

      {/* Quick Category Links + Featured Project Call-to-Action */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-[#CBD5E1] mr-1">Quick explore:</span>
          <button
            type="button"
            onClick={() => triggerSearch({ type: 'Residential Plot' })}
            className="px-3.5 py-1.5 text-xs font-semibold text-white bg-white/12 hover:bg-white/20 border border-white/20 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            Residential Plots
          </button>
          <button
            type="button"
            onClick={() => triggerSearch({ type: 'Villa' })}
            className="px-3.5 py-1.5 text-xs font-semibold text-white bg-white/12 hover:bg-white/20 border border-white/20 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            Villas
          </button>
          <button
            type="button"
            onClick={() => triggerSearch({ q: 'Apartment' })}
            className="px-3.5 py-1.5 text-xs font-semibold text-white bg-white/12 hover:bg-white/20 border border-white/20 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            Apartments
          </button>
          <Link
            to="/projects"
            className="px-3.5 py-1.5 text-xs font-semibold text-white bg-white/12 hover:bg-white/20 border border-white/20 rounded-lg transition-colors whitespace-nowrap"
          >
            New Projects
          </Link>
        </div>

        <Link
          to={featuredProject ? `/projects/${featuredProject.slug}` : '/projects'}
          className="group inline-flex items-center gap-2 px-4 py-1.5 text-xs font-semibold text-[#F47C1C] bg-[#0C2D6B]/80 hover:bg-[#0C2D6B] border border-[#F47C1C]/45 rounded-lg transition-colors whitespace-nowrap"
        >
          <Building2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>
            {featuredProject
              ? `Featured Project: ${featuredProject.name}`
              : 'Explore Featured Projects'}
          </span>
          <ArrowRight className="w-3.5 h-3.5 transition-transform duration-150 group-hover:translate-x-0.5" />
        </Link>
      </div>
    </div>
  );
}
