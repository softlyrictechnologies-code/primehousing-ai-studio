import { useEffect, useState, type FormEvent } from 'react';
import { ChevronDown, LayoutGrid, MapPin, Search, SlidersHorizontal } from 'lucide-react';
import type { CategoryOption } from '../types/realEstate';
import { validateAreaRange, validatePriceRange } from '../utils/validation';

export interface SearchFiltersState {
  q: string;
  location: string;
  type: string;
  minPrice: string;
  maxPrice: string;
  minArea: string;
  maxArea: string;
  availability: string;
  sort: string;
}

export interface SearchLocationItem {
  name: string;
  label: string;
  count?: number;
}

interface SearchPanelProps {
  variant?: 'hero' | 'catalog';
  fullWidth?: boolean;
  locations: SearchLocationItem[];
  categories: CategoryOption[];
  initialFilters?: Partial<SearchFiltersState>;
  onSearch: (filters: SearchFiltersState) => void;
}

const BUDGET_PRESETS = [
  { label: 'Any Budget', min: '', max: '' },
  { label: 'Up to ₹25L', min: '', max: '2500000' },
  { label: '₹25L – ₹50L', min: '2500000', max: '5000000' },
  { label: '₹50L – ₹1Cr', min: '5000000', max: '10000000' },
  { label: '₹1Cr – ₹2Cr', min: '10000000', max: '20000000' },
  { label: '₹2Cr+', min: '20000000', max: '' },
] as const;

export function SearchPanel({
  variant = 'hero',
  fullWidth = false,
  locations,
  categories,
  initialFilters,
  onSearch,
}: SearchPanelProps) {
  const [q, setQ] = useState(initialFilters?.q ?? '');
  const [location, setLocation] = useState(initialFilters?.location ?? 'all');
  const [type, setType] = useState(initialFilters?.type ?? 'all');
  const [minPrice, setMinPrice] = useState(initialFilters?.minPrice ?? '');
  const [maxPrice, setMaxPrice] = useState(initialFilters?.maxPrice ?? '');
  const [minArea, setMinArea] = useState(initialFilters?.minArea ?? '');
  const [maxArea, setMaxArea] = useState(initialFilters?.maxArea ?? '');
  const [availability, setAvailability] = useState(initialFilters?.availability ?? 'all_public');
  const [sort, setSort] = useState(initialFilters?.sort ?? 'newest');
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [filterError, setFilterError] = useState('');

  useEffect(() => {
    setQ(initialFilters?.q ?? '');
    setLocation(initialFilters?.location ?? 'all');
    setType(initialFilters?.type ?? 'all');
    setMinPrice(initialFilters?.minPrice ?? '');
    setMaxPrice(initialFilters?.maxPrice ?? '');
    setMinArea(initialFilters?.minArea ?? '');
    setMaxArea(initialFilters?.maxArea ?? '');
    setAvailability(initialFilters?.availability ?? 'all_public');
    setSort(initialFilters?.sort ?? 'newest');
  }, [
    initialFilters?.q,
    initialFilters?.location,
    initialFilters?.type,
    initialFilters?.minPrice,
    initialFilters?.maxPrice,
    initialFilters?.minArea,
    initialFilters?.maxArea,
    initialFilters?.availability,
    initialFilters?.sort,
  ]);

  const buildFilters = (overrides?: Partial<SearchFiltersState>): SearchFiltersState => ({
    q,
    location,
    type,
    minPrice,
    maxPrice,
    minArea,
    maxArea,
    availability,
    sort,
    ...overrides,
  });

  const validateAndSubmit = (nextFilters: SearchFiltersState) => {
    setFilterError('');
    const priceCheck = validatePriceRange(nextFilters.minPrice, nextFilters.maxPrice);
    if (!priceCheck.valid) {
      setShowAdvanced(true);
      setFilterError(priceCheck.error || 'Please enter a valid price range.');
      return;
    }
    const areaCheck = validateAreaRange(nextFilters.minArea, nextFilters.maxArea);
    if (!areaCheck.valid) {
      setShowAdvanced(true);
      setFilterError(areaCheck.error || 'Please enter a valid size range.');
      return;
    }
    onSearch(nextFilters);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    validateAndSubmit(buildFilters());
  };

  const handleBudgetPreset = (min: string, max: string) => {
    const isSame = minPrice === min && maxPrice === max;
    const nextMin = isSame && min !== '' ? '' : min;
    const nextMax = isSame && max !== '' ? '' : max;
    setMinPrice(nextMin);
    setMaxPrice(nextMax);
    setFilterError('');
    if (variant === 'catalog') {
      onSearch(buildFilters({ minPrice: nextMin, maxPrice: nextMax }));
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className={`bg-white text-[#1F2937] rounded-2xl border border-[#E7E0D8] ${
        variant === 'hero'
          ? `${fullWidth ? 'w-full' : 'w-3/4 mx-auto'} p-3.5 sm:p-4 lg:px-5 lg:py-4 shadow-[0_24px_60px_-20px_rgba(7,26,64,0.45)]`
          : 'p-4 sm:p-5 space-y-4 shadow-sm'
      }`}
    >
      {filterError && (
        <div
          role="alert"
          className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700"
        >
          {filterError}
        </div>
      )}

      {/* Row 1 */}
      <div
        className={`grid grid-cols-1 items-end ${
          variant === 'hero'
            ? 'sm:grid-cols-[1fr_auto] gap-3'
            : 'sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_auto] gap-3.5'
        }`}
      >
        <div>
          <label
            htmlFor={`search-kw-${variant}`}
            className="block text-xs font-semibold text-[#1F2937] mb-1.5"
          >
            Keyword / Property Ref ID
          </label>
          <div className="relative">
            <Search className="w-4 h-4 text-[#6B7280] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id={`search-kw-${variant}`}
              type="text"
              maxLength={120}
              placeholder="Search by location, project or ref ID..."
              value={q}
              onChange={(e) => setQ(e.target.value)}
              className="w-full h-11 pl-9 pr-3.5 text-sm bg-[#FAF6F2] border border-[#E7E0D8] rounded-xl focus:outline-none focus:border-[#8A0257]"
            />
          </div>
        </div>

        {variant !== 'hero' && (
          <>
            <div>
              <label
                htmlFor={`search-loc-${variant}`}
                className="block text-xs font-semibold text-[#1F2937] mb-1.5"
              >
                Location / District
              </label>
              <div className="relative">
                <MapPin className="w-4 h-4 text-[#6B7280] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <select
                  id={`search-loc-${variant}`}
                  value={location}
                  onChange={(e) => {
                    const val = e.target.value;
                    setLocation(val);
                    onSearch(buildFilters({ location: val }));
                  }}
                  className="w-full h-11 pl-9 pr-3 text-sm bg-[#FAF6F2] border border-[#E7E0D8] rounded-xl focus:outline-none focus:border-[#8A0257]"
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
                htmlFor={`search-cat-${variant}`}
                className="block text-xs font-semibold text-[#1F2937] mb-1.5"
              >
                Property Category
              </label>
              <div className="relative">
                <LayoutGrid className="w-4 h-4 text-[#6B7280] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <select
                  id={`search-cat-${variant}`}
                  value={type}
                  onChange={(e) => {
                    const val = e.target.value;
                    setType(val);
                    onSearch(buildFilters({ type: val }));
                  }}
                  className="w-full h-11 pl-9 pr-3 text-sm bg-[#FAF6F2] border border-[#E7E0D8] rounded-xl focus:outline-none focus:border-[#8A0257]"
                >
                  <option value="all">All Categories</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.name}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </>
        )}

        <button
          type="submit"
          className={`inline-flex items-center justify-center gap-2 h-11 px-5 text-sm font-semibold text-white rounded-xl active:scale-[0.98] transition-all whitespace-nowrap cursor-pointer ${
            variant === 'hero'
              ? 'bg-[#E05E08] hover:bg-[#C64F03] shadow-sm'
              : 'bg-[#0C2D6B] hover:bg-[#092252] px-6'
          }`}
        >
          <Search className="w-4 h-4" />
          <span>{variant === 'hero' ? 'Search Properties' : 'Search'}</span>
        </button>
      </div>

      {variant !== 'hero' && (
        <>
          {/* Row 2: Quick Budget Pills + Advanced Filters Toggle */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="text-[#4B5563] font-medium mr-0.5">Quick budget:</span>
              {BUDGET_PRESETS.map((preset) => {
                const active = minPrice === preset.min && maxPrice === preset.max;
                return (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => handleBudgetPreset(preset.min, preset.max)}
                    className={`px-3 py-1 rounded-full border text-xs font-medium transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#8A0257] text-white border-[#8A0257]'
                        : 'bg-[#FAF6F2] text-[#374151] border-[#E7E0D8] hover:border-[#8A0257] hover:text-[#8A0257]'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setShowAdvanced((prev) => !prev)}
              aria-expanded={showAdvanced}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#0C2D6B] bg-[#EEF3FA] hover:bg-[#E2EAF7] rounded-lg transition-colors cursor-pointer"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#8A0257]" />
              <span>Advanced Filters</span>
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform duration-200 ${
                  showAdvanced ? 'rotate-180' : ''
                }`}
              />
            </button>
          </div>

          {/* Expandable Advanced Filter Grid */}
          {showAdvanced && (
            <div className="animate-fade-up pt-4 border-t border-[#E7E0D8] grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#4B5563] mb-1">Min Price (₹)</label>
                <input
                  type="number"
                  min="0"
                  inputMode="decimal"
                  step="any"
                  placeholder="e.g. 1500000"
                  value={minPrice}
                  onChange={(e) => {
                    setMinPrice(e.target.value);
                    if (filterError) setFilterError('');
                  }}
                  className="w-full px-3 py-2 text-sm bg-[#FAF6F2] border border-[#E7E0D8] rounded-lg focus:outline-none focus:border-[#8A0257]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4B5563] mb-1">Max Price (₹)</label>
                <input
                  type="number"
                  min="0"
                  inputMode="decimal"
                  step="any"
                  placeholder="e.g. 25000000"
                  value={maxPrice}
                  onChange={(e) => {
                    setMaxPrice(e.target.value);
                    if (filterError) setFilterError('');
                  }}
                  className="w-full px-3 py-2 text-sm bg-[#FAF6F2] border border-[#E7E0D8] rounded-lg focus:outline-none focus:border-[#8A0257]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4B5563] mb-1">
                  Min Size (Sq. Ft.)
                </label>
                <input
                  type="number"
                  min="0"
                  inputMode="decimal"
                  step="any"
                  placeholder="e.g. 600"
                  value={minArea}
                  onChange={(e) => {
                    setMinArea(e.target.value);
                    if (filterError) setFilterError('');
                  }}
                  className="w-full px-3 py-2 text-sm bg-[#FAF6F2] border border-[#E7E0D8] rounded-lg focus:outline-none focus:border-[#8A0257]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4B5563] mb-1">
                  Max Size (Sq. Ft.)
                </label>
                <input
                  type="number"
                  min="0"
                  inputMode="decimal"
                  step="any"
                  placeholder="e.g. 10000"
                  value={maxArea}
                  onChange={(e) => {
                    setMaxArea(e.target.value);
                    if (filterError) setFilterError('');
                  }}
                  className="w-full px-3 py-2 text-sm bg-[#FAF6F2] border border-[#E7E0D8] rounded-lg focus:outline-none focus:border-[#8A0257]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4B5563] mb-1">Availability</label>
                <select
                  value={availability}
                  onChange={(e) => {
                    const val = e.target.value;
                    setAvailability(val);
                    if (variant === 'catalog') {
                      validateAndSubmit(buildFilters({ availability: val }));
                    }
                  }}
                  className="w-full px-3 py-2 text-sm bg-[#FAF6F2] border border-[#E7E0D8] rounded-lg focus:outline-none focus:border-[#8A0257]"
                >
                  <option value="all_public">All Listings</option>
                  <option value="published">Available Only</option>
                  <option value="sold">Sold Properties</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4B5563] mb-1">Sort By</label>
                <select
                  value={sort}
                  onChange={(e) => {
                    const val = e.target.value;
                    setSort(val);
                    if (variant === 'catalog') {
                      validateAndSubmit(buildFilters({ sort: val }));
                    }
                  }}
                  className="w-full px-3 py-2 text-sm bg-[#FAF6F2] border border-[#E7E0D8] rounded-lg focus:outline-none focus:border-[#8A0257]"
                >
                  <option value="newest">Newest Listed</option>
                  <option value="featured">Featured First</option>
                  <option value="price_asc">Lowest Price First</option>
                  <option value="price_desc">Highest Price First</option>
                  <option value="area_asc">Size: Small to Large</option>
                  <option value="area_desc">Size: Large to Small</option>
                  <option value="oldest">Oldest Listed</option>
                </select>
              </div>
            </div>
          )}
        </>
      )}
    </form>
  );
}
