import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Building2, IndianRupee, LayoutGrid, MapPin, Search } from 'lucide-react';
import type { CategoryOption, Project } from '../types/realEstate';
import type { SearchFiltersState, SearchLocationItem } from './SearchPanel';

interface HeroSearchProps {
  locations: SearchLocationItem[];
  categories: CategoryOption[];
  featuredProject?: Project | null;
  onSearch: (filters: SearchFiltersState) => void;
}

const HERO_BUDGET_OPTIONS = [
  { value: 'any', label: 'Any Budget', min: '', max: '' },
  { value: '0-2500000', label: 'Up to ₹25 Lakh', min: '', max: '2500000' },
  { value: '2500000-5000000', label: '₹25L – ₹50 Lakh', min: '2500000', max: '5000000' },
  { value: '5000000-10000000', label: '₹50L – ₹1 Cr', min: '5000000', max: '10000000' },
  { value: '10000000-20000000', label: '₹1 Cr – ₹2 Cr', min: '10000000', max: '20000000' },
  { value: '20000000-', label: '₹2 Cr+', min: '20000000', max: '' },
] as const;

export function HeroSearch({
  locations,
  categories,
  featuredProject,
  onSearch,
}: HeroSearchProps) {
  const [q, setQ] = useState('');
  const [location, setLocation] = useState('all');
  const [type, setType] = useState('all');
  const [budgetKey, setBudgetKey] = useState('any');

  const triggerSearch = (overrides?: Partial<SearchFiltersState>) => {
    const budget = HERO_BUDGET_OPTIONS.find((b) => b.value === budgetKey) || HERO_BUDGET_OPTIONS[0];
    onSearch({
      q: q.trim(),
      location,
      type,
      minPrice: budget.min,
      maxPrice: budget.max,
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
        className="bg-white text-[#1F2937] rounded-2xl border border-[#E7E0D8] p-4 sm:p-5 shadow-[0_24px_60px_-20px_rgba(7,26,64,0.48)]"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-[1.45fr_1fr_1fr_0.95fr_auto] gap-3.5 items-end">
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

          <div>
            <label
              htmlFor="hero-search-location"
              className="block text-xs font-semibold text-[#1F2937] mb-1.5"
            >
              Location
            </label>
            <div className="relative">
              <MapPin
                className="w-4 h-4 text-[#0F766E] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <select
                id="hero-search-location"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="w-full h-11 pl-9 pr-3 text-sm bg-[#FAF6F2] border border-[#E7E0D8] rounded-xl focus:outline-none focus:border-[#0C2D6B]"
              >
                <option value="all">All Locations</option>
                {locations.map((loc) => (
                  <option key={loc.name} value={loc.name}>
                    {loc.count !== undefined ? `${loc.label} (${loc.count})` : loc.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="hero-search-type"
              className="block text-xs font-semibold text-[#1F2937] mb-1.5"
            >
              Property Type
            </label>
            <div className="relative">
              <LayoutGrid
                className="w-4 h-4 text-[#0F766E] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <select
                id="hero-search-type"
                value={type}
                onChange={(e) => setType(e.target.value)}
                className="w-full h-11 pl-9 pr-3 text-sm bg-[#FAF6F2] border border-[#E7E0D8] rounded-xl focus:outline-none focus:border-[#0C2D6B]"
              >
                <option value="all">All Property Types</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.name}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="hero-search-budget"
              className="block text-xs font-semibold text-[#1F2937] mb-1.5"
            >
              Budget Range
            </label>
            <div className="relative">
              <IndianRupee
                className="w-4 h-4 text-[#0F766E] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <select
                id="hero-search-budget"
                value={budgetKey}
                onChange={(e) => setBudgetKey(e.target.value)}
                className="w-full h-11 pl-9 pr-3 text-sm bg-[#FAF6F2] border border-[#E7E0D8] rounded-xl focus:outline-none focus:border-[#0C2D6B]"
              >
                {HERO_BUDGET_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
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
