import { useEffect, useState, type FormEvent } from 'react';
import { ChevronDown, Heart, RotateCcw, SlidersHorizontal } from 'lucide-react';
import { validateAreaRange, validatePriceRange } from '../utils/validation';

export interface PropertyFilterValues {
  district: string;
  approval: string;
  minPrice: string;
  maxPrice: string;
  minArea: string;
  maxArea: string;
  availability: string;
  sort: string;
  savedOnly: boolean;
}

interface PropertyFilterPanelProps {
  districts: string[];
  values: PropertyFilterValues;
  savedCount: number;
  onApply: (next: PropertyFilterValues) => void;
  onReset: () => void;
}

const APPROVAL_OPTIONS = [
  { value: 'all', label: 'All Approvals' },
  { value: 'DTCP', label: 'DTCP Approved' },
  { value: 'CMDA', label: 'CMDA Approved' },
  { value: 'RERA', label: 'RERA Registered' },
  { value: 'Patta', label: 'Clear Patta / Deed' },
] as const;

export function PropertyFilterPanel({
  districts,
  values,
  savedCount,
  onApply,
  onReset,
}: PropertyFilterPanelProps) {
  const [expanded, setExpanded] = useState(
    Boolean(
      values.district !== 'all' ||
        values.approval !== 'all' ||
        values.minPrice ||
        values.maxPrice ||
        values.minArea ||
        values.maxArea ||
        values.availability !== 'all_public'
    )
  );
  const [local, setLocal] = useState<PropertyFilterValues>(values);
  const [validationError, setValidationError] = useState('');

  useEffect(() => {
    setLocal(values);
  }, [values]);

  const applyWithValidation = (next: PropertyFilterValues) => {
    setValidationError('');
    const priceCheck = validatePriceRange(next.minPrice, next.maxPrice);
    if (!priceCheck.valid) {
      setValidationError(priceCheck.error || 'Please enter a valid price range.');
      return;
    }
    const areaCheck = validateAreaRange(next.minArea, next.maxArea);
    if (!areaCheck.valid) {
      setValidationError(areaCheck.error || 'Please enter a valid area range.');
      return;
    }
    onApply(next);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    applyWithValidation(local);
  };

  return (
    <div className="bg-white border border-[#E7E0D8] rounded-xl p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            aria-expanded={expanded}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-[#0C2D6B] bg-[#EEF3FA] hover:bg-[#E2EAF7] rounded-lg transition-colors cursor-pointer"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-[#0F766E]" aria-hidden="true" />
            <span>Refine Filters</span>
            <ChevronDown
              className={`w-3.5 h-3.5 transition-transform duration-150 ${expanded ? 'rotate-180' : ''}`}
              aria-hidden="true"
            />
          </button>

          <button
            type="button"
            onClick={() => {
              const next = { ...local, savedOnly: !local.savedOnly };
              setLocal(next);
              applyWithValidation(next);
            }}
            aria-pressed={local.savedOnly}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
              local.savedOnly
                ? 'bg-[#0C2D6B] text-white border-[#0C2D6B]'
                : 'bg-[#FFF8F1] text-[#374151] border-[#E7E0D8] hover:border-[#0C2D6B]'
            }`}
          >
            <Heart
              className={`w-3.5 h-3.5 ${local.savedOnly ? 'fill-white text-white' : 'text-[#F47C1C]'}`}
              aria-hidden="true"
            />
            <span>Saved ({savedCount})</span>
          </button>

          <div className="flex items-center gap-2">
            <label htmlFor="filter-approval-quick" className="sr-only">
              Approval Filter
            </label>
            <select
              id="filter-approval-quick"
              value={local.approval}
              onChange={(e) => {
                const next = { ...local, approval: e.target.value };
                setLocal(next);
                applyWithValidation(next);
              }}
              className="h-9 px-3 text-xs font-medium bg-[#FAF6F2] border border-[#E7E0D8] rounded-lg focus:outline-none focus:border-[#0C2D6B]"
            >
              {APPROVAL_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <label htmlFor="filter-sort-by" className="text-xs font-medium text-[#4B5563] whitespace-nowrap">
              Sort by:
            </label>
            <select
              id="filter-sort-by"
              value={local.sort}
              onChange={(e) => {
                const next = { ...local, sort: e.target.value };
                setLocal(next);
                applyWithValidation(next);
              }}
              className="h-9 px-3 text-xs font-semibold text-[#0C2D6B] bg-[#FAF6F2] border border-[#E7E0D8] rounded-lg focus:outline-none focus:border-[#0C2D6B]"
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

          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F766E] hover:underline cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {validationError && (
        <div role="alert" className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
          {validationError}
        </div>
      )}

      {expanded && (
        <form
          onSubmit={handleSubmit}
          noValidate
          className="pt-3 border-t border-[#E7E0D8] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end"
        >
          <div>
            <label htmlFor="filter-district" className="block text-xs font-medium text-[#4B5563] mb-1">
              District
            </label>
            <select
              id="filter-district"
              value={local.district}
              onChange={(e) => {
                const next = { ...local, district: e.target.value };
                setLocal(next);
                applyWithValidation(next);
              }}
              className="w-full h-10 px-3 text-sm bg-[#FAF6F2] border border-[#E7E0D8] rounded-lg focus:outline-none focus:border-[#0C2D6B]"
            >
              <option value="all">All Districts</option>
              {districts.map((dist) => (
                <option key={dist} value={dist}>
                  {dist}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="filter-availability" className="block text-xs font-medium text-[#4B5563] mb-1">
              Availability
            </label>
            <select
              id="filter-availability"
              value={local.availability}
              onChange={(e) => {
                const next = { ...local, availability: e.target.value };
                setLocal(next);
                applyWithValidation(next);
              }}
              className="w-full h-10 px-3 text-sm bg-[#FAF6F2] border border-[#E7E0D8] rounded-lg focus:outline-none focus:border-[#0C2D6B]"
            >
              <option value="all_public">All Listings</option>
              <option value="published">Available Only</option>
              <option value="sold">Sold Properties</option>
            </select>
          </div>

          <div>
            <label htmlFor="filter-min-price" className="block text-xs font-medium text-[#4B5563] mb-1">
              Min Price (₹)
            </label>
            <input
              id="filter-min-price"
              type="number"
              min="0"
              inputMode="decimal"
              placeholder="e.g. 1500000"
              value={local.minPrice}
              onChange={(e) => {
                setLocal({ ...local, minPrice: e.target.value });
                if (validationError) setValidationError('');
              }}
              className="w-full h-10 px-3 text-sm bg-[#FAF6F2] border border-[#E7E0D8] rounded-lg focus:outline-none focus:border-[#0C2D6B]"
            />
          </div>

          <div>
            <label htmlFor="filter-max-price" className="block text-xs font-medium text-[#4B5563] mb-1">
              Max Price (₹)
            </label>
            <input
              id="filter-max-price"
              type="number"
              min="0"
              inputMode="decimal"
              placeholder="e.g. 25000000"
              value={local.maxPrice}
              onChange={(e) => {
                setLocal({ ...local, maxPrice: e.target.value });
                if (validationError) setValidationError('');
              }}
              className="w-full h-10 px-3 text-sm bg-[#FAF6F2] border border-[#E7E0D8] rounded-lg focus:outline-none focus:border-[#0C2D6B]"
            />
          </div>

          <div>
            <label htmlFor="filter-min-area" className="block text-xs font-medium text-[#4B5563] mb-1">
              Min Area
            </label>
            <input
              id="filter-min-area"
              type="number"
              min="0"
              inputMode="decimal"
              placeholder="e.g. 600"
              value={local.minArea}
              onChange={(e) => {
                setLocal({ ...local, minArea: e.target.value });
                if (validationError) setValidationError('');
              }}
              className="w-full h-10 px-3 text-sm bg-[#FAF6F2] border border-[#E7E0D8] rounded-lg focus:outline-none focus:border-[#0C2D6B]"
            />
          </div>

          <div className="flex items-end gap-2">
            <div className="flex-1 min-w-0">
              <label htmlFor="filter-max-area" className="block text-xs font-medium text-[#4B5563] mb-1">
                Max Area
              </label>
              <input
                id="filter-max-area"
                type="number"
                min="0"
                inputMode="decimal"
                placeholder="e.g. 10000"
                value={local.maxArea}
                onChange={(e) => {
                  setLocal({ ...local, maxArea: e.target.value });
                  if (validationError) setValidationError('');
                }}
                className="w-full h-10 px-3 text-sm bg-[#FAF6F2] border border-[#E7E0D8] rounded-lg focus:outline-none focus:border-[#0C2D6B]"
              />
            </div>
            <button
              type="submit"
              className="h-10 px-4 text-xs font-semibold text-white bg-[#0C2D6B] hover:bg-[#092252] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Apply
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
