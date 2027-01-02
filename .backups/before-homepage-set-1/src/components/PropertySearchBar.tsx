import { useEffect, useState, type FormEvent } from 'react';
import { LayoutGrid, MapPin, Search } from 'lucide-react';
import type { CategoryOption } from '../types/realEstate';
import type { SearchLocationItem } from './SearchPanel';

interface PropertySearchBarProps {
  locations: SearchLocationItem[];
  categories: CategoryOption[];
  initialKeyword: string;
  initialLocation: string;
  initialType: string;
  initialMinPrice: string;
  initialMaxPrice: string;
  onSearch: (filters: {
    q: string;
    location: string;
    type: string;
    minPrice: string;
    maxPrice: string;
  }) => void;
}

export function PropertySearchBar({
  locations,
  categories,
  initialKeyword,
  initialLocation,
  initialType,
  initialMinPrice,
  initialMaxPrice,
  onSearch,
}: PropertySearchBarProps) {
  const [q, setQ] = useState(initialKeyword);
  const [location, setLocation] = useState(initialLocation || 'all');
  const [type, setType] = useState(initialType || 'all');

  useEffect(() => {
    setQ(initialKeyword);
    setLocation(initialLocation || 'all');
    setType(initialType || 'all');
  }, [initialKeyword, initialLocation, initialType]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSearch({
      q,
      location,
      type,
      minPrice: initialMinPrice,
      maxPrice: initialMaxPrice,
    });
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="p-4 sm:p-5 rounded-xl bg-[#FAF6F2] border border-[#E7E0D8] grid grid-cols-1 md:grid-cols-[1.4fr_1fr_1fr_auto] gap-3.5 items-end"
    >
      <div>
        <label htmlFor="cat-search-q" className="block text-xs font-semibold text-[#1F2937] mb-1.5">
          Location or Keyword
        </label>
        <div className="relative">
          <Search className="w-4 h-4 text-[#6B7280] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            id="cat-search-q"
            type="text"
            value={q}
            maxLength={120}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search by plot name, village, or ref ID..."
            className="w-full h-11 pl-9 pr-3.5 text-sm bg-white border border-[#E7E0D8] rounded-lg focus:outline-none focus:border-[#0C2D6B]"
          />
        </div>
      </div>

      <div>
        <label htmlFor="cat-search-loc" className="block text-xs font-semibold text-[#1F2937] mb-1.5">
          Location
        </label>
        <div className="relative">
          <MapPin className="w-4 h-4 text-[#6B7280] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <select
            id="cat-search-loc"
            value={location}
            onChange={(e) => {
              const val = e.target.value;
              setLocation(val);
              onSearch({
                q,
                location: val,
                type,
                minPrice: initialMinPrice,
                maxPrice: initialMaxPrice,
              });
            }}
            className="w-full h-11 pl-9 pr-3 text-sm bg-white border border-[#E7E0D8] rounded-lg focus:outline-none focus:border-[#0C2D6B]"
          >
            <option value="all">All Locations</option>
            {locations.map((loc) => (
              <option key={loc.name} value={loc.name}>
                {loc.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label htmlFor="cat-search-type" className="block text-xs font-semibold text-[#1F2937] mb-1.5">
          Property Category
        </label>
        <div className="relative">
          <LayoutGrid className="w-4 h-4 text-[#6B7280] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <select
            id="cat-search-type"
            value={type}
            onChange={(e) => {
              const val = e.target.value;
              setType(val);
              onSearch({
                q,
                location,
                type: val,
                minPrice: initialMinPrice,
                maxPrice: initialMaxPrice,
              });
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

      <button
        type="submit"
        className="h-11 px-6 inline-flex items-center justify-center gap-2 text-sm font-semibold text-white bg-[#0C2D6B] hover:bg-[#092252] rounded-lg transition-colors cursor-pointer whitespace-nowrap"
      >
        <Search className="w-4 h-4" />
        <span>Search</span>
      </button>
    </form>
  );
}
