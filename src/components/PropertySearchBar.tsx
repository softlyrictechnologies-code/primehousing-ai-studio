import { useEffect, useState, type FormEvent } from 'react';
import { IndianRupee, LayoutGrid, MapPin, Search } from 'lucide-react';
import type { CategoryOption } from '../types/realEstate';
import type { SearchFiltersState, SearchLocationItem } from './SearchPanel';

interface PropertySearchBarProps {
  locations: SearchLocationItem[];
  categories: CategoryOption[];
  initialKeyword?: string;
  initialLocation?: string;
  initialType?: string;
  initialMinPrice?: string;
  initialMaxPrice?: string;
  onSearch: (filters: Pick<SearchFiltersState, 'q' | 'location' | 'type' | 'minPrice' | 'maxPrice'>) => void;
}

const BUDGET_PRESETS = [
  { value: 'any', label: 'Any Budget', min: '', max: '' },
  { value: '0-2500000', label: 'Up to ₹25 Lakh', min: '', max: '2500000' },
  { value: '2500000-5000000', label: '₹25L – ₹50 Lakh', min: '2500000', max: '5000000' },
  { value: '5000000-10000000', label: '₹50L – ₹1 Cr', min: '5000000', max: '10000000' },
  { value: '10000000-20000000', label: '₹1 Cr – ₹2 Cr', min: '10000000', max: '20000000' },
  { value: '20000000-', label: '₹2 Cr+', min: '20000000', max: '' },
] as const;

export function PropertySearchBar({
  locations,
  categories,
  initialKeyword = '',
  initialLocation = 'all',
  initialType = 'all',
  initialMinPrice = '',
  initialMaxPrice = '',
  onSearch,
}: PropertySearchBarProps) {
  const [q, setQ] = useState(initialKeyword);
  const [location, setLocation] = useState(initialLocation);
  const [type, setType] = useState(initialType);
  const [minPrice, setMinPrice] = useState(initialMinPrice);
  const [maxPrice, setMaxPrice] = useState(initialMaxPrice);

  useEffect(() => {
    setQ(initialKeyword);
    setLocation(initialLocation);
    setType(initialType);
    setMinPrice(initialMinPrice);
    setMaxPrice(initialMaxPrice);
  }, [initialKeyword, initialLocation, initialType, initialMinPrice, initialMaxPrice]);

  const currentBudgetKey =
    BUDGET_PRESETS.find((b) => b.min === minPrice && b.max === maxPrice)?.value ??
    (minPrice || maxPrice ? 'custom' : 'any');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSearch({
      q: q.trim(),
      location,
      type,
      minPrice,
      maxPrice,
    });
  };

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="bg-[#FAF6F2] border border-[#E7E0D8] rounded-xl p-3.5 sm:p-4"
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-[1.45fr_1fr_1fr_0.95fr_auto] gap-3 items-end">
        <div>
          <label htmlFor="catalog-search-kw" className="block text-xs font-semibold text-[#1F2937] mb-1.5">
            Keyword / Property Ref ID
          </label>
          <div className="relative">
            <Search
              className="w-4 h-4 text-[#4B5563] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="catalog-search-kw"
              type="text"
              maxLength={120}
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Location, plot name, or ref ID..."
              className="w-full h-11 pl-9 pr-3.5 text-sm bg-white border border-[#E7E0D8] rounded-lg focus:outline-none focus:border-[#0C2D6B]"
            />
          </div>
        </div>

        <div>
          <label htmlFor="catalog-search-loc" className="block text-xs font-semibold text-[#1F2937] mb-1.5">
            Location
          </label>
          <div className="relative">
            <MapPin
              className="w-4 h-4 text-[#0F766E] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <select
              id="catalog-search-loc"
              value={location}
              onChange={(e) => {
                const val = e.target.value;
                setLocation(val);
                onSearch({ q: q.trim(), location: val, type, minPrice, maxPrice });
              }}
              className="w-full h-11 pl-9 pr-3 text-sm bg-white border border-[#E7E0D8] rounded-lg focus:outline-none focus:border-[#0C2D6B]"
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
          <label htmlFor="catalog-search-type" className="block text-xs font-semibold text-[#1F2937] mb-1.5">
            Property Type
          </label>
          <div className="relative">
            <LayoutGrid
              className="w-4 h-4 text-[#0F766E] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <select
              id="catalog-search-type"
              value={type}
              onChange={(e) => {
                const val = e.target.value;
                setType(val);
                onSearch({ q: q.trim(), location, type: val, minPrice, maxPrice });
              }}
              className="w-full h-11 pl-9 pr-3 text-sm bg-white border border-[#E7E0D8] rounded-lg focus:outline-none focus:border-[#0C2D6B]"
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

        <div>
          <label htmlFor="catalog-search-budget" className="block text-xs font-semibold text-[#1F2937] mb-1.5">
            Budget Preset
          </label>
          <div className="relative">
            <IndianRupee
              className="w-4 h-4 text-[#0F766E] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <select
              id="catalog-search-budget"
              value={currentBudgetKey}
              onChange={(e) => {
                const preset = BUDGET_PRESETS.find((b) => b.value === e.target.value);
                if (!preset) return;
                setMinPrice(preset.min);
                setMaxPrice(preset.max);
                onSearch({
                  q: q.trim(),
                  location,
                  type,
                  minPrice: preset.min,
                  maxPrice: preset.max,
                });
              }}
              className="w-full h-11 pl-9 pr-3 text-sm bg-white border border-[#E7E0D8] rounded-lg focus:outline-none focus:border-[#0C2D6B]"
            >
              {BUDGET_PRESETS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
              {currentBudgetKey === 'custom' && <option value="custom">Custom Budget</option>}
            </select>
          </div>
        </div>

        <button
          type="submit"
          className="inline-flex items-center justify-center gap-2 h-11 px-6 text-sm font-semibold text-white bg-[#0C2D6B] hover:bg-[#092252] active:scale-[0.98] rounded-lg transition-all whitespace-nowrap cursor-pointer"
        >
          <Search className="w-4 h-4" aria-hidden="true" />
          <span>Search</span>
        </button>
      </div>
    </form>
  );
}
