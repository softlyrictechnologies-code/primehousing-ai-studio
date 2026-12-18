import { useState } from 'react';
import { ChevronDown, Heart, RotateCcw, SlidersHorizontal } from 'lucide-react';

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
  savedCount: number;
  values: PropertyFilterValues;
  onApply: (values: PropertyFilterValues) => void;
  onReset: () => void;
}

const BUDGET_PRESETS = [
  { label: 'Any Budget', min: '', max: '' },
  { label: 'Up to ₹25L', min: '', max: '2500000' },
  { label: '₹25L – ₹50L', min: '2500000', max: '5000000' },
  { label: '₹50L – ₹1Cr', min: '5000000', max: '10000000' },
  { label: '₹1Cr+', min: '10000000', max: '' },
] as const;

export function PropertyFilterPanel({
  districts,
  savedCount,
  values,
  onApply,
  onReset,
}: PropertyFilterPanelProps) {
  const [expanded, setExpanded] = useState(false);

  const updateField = <K extends keyof PropertyFilterValues>(
    key: K,
    val: PropertyFilterValues[K]
  ) => {
    onApply({ ...values, [key]: val });
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-[#4B5563]">Budget:</span>
          {BUDGET_PRESETS.map((preset) => {
            const active = values.minPrice === preset.min && values.maxPrice === preset.max;
            return (
              <button
                key={preset.label}
                type="button"
                onClick={() =>
                  onApply({
                    ...values,
                    minPrice: preset.min,
                    maxPrice: preset.max,
                  })
                }
                className={`px-3 py-1 rounded-full border text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#0C2D6B] text-white border-[#0C2D6B]'
                    : 'bg-white text-[#374151] border-[#E7E0D8] hover:border-[#0C2D6B]'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => updateField('savedOnly', !values.savedOnly)}
            aria-pressed={values.savedOnly}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
              values.savedOnly
                ? 'bg-[#FDF2F4] text-[#9F1239] border-[#FDA4AF]'
                : 'bg-white text-[#374151] border-[#E7E0D8] hover:border-[#0C2D6B]'
            }`}
          >
            <Heart
              className={`w-3.5 h-3.5 ${values.savedOnly ? 'fill-[#E11D48] text-[#E11D48]' : ''}`}
              aria-hidden="true"
            />
            <span>Saved ({savedCount})</span>
          </button>

          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            aria-expanded={expanded}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#0C2D6B] bg-[#EEF3FA] hover:bg-[#E2EAF7] rounded-lg transition-colors cursor-pointer"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-[#0F766E]" aria-hidden="true" />
            <span>More Filters</span>
            <ChevronDown
              className={`w-3.5 h-3.5 transition-transform duration-200 ${
                expanded ? 'rotate-180' : ''
              }`}
            />
          </button>
        </div>
      </div>

      {expanded && (
        <div className="p-4 rounded-xl bg-[#FAF6F2] border border-[#E7E0D8] grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-3 items-end">
          <div>
            <label htmlFor="flt-district" className="block text-xs font-medium text-[#4B5563] mb-1">
              District
            </label>
            <select
              id="flt-district"
              value={values.district}
              onChange={(e) => updateField('district', e.target.value)}
              className="w-full h-10 px-2.5 text-xs bg-white border border-[#E7E0D8] rounded-lg"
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
            <label htmlFor="flt-approval" className="block text-xs font-medium text-[#4B5563] mb-1">
              Approval
            </label>
            <select
              id="flt-approval"
              value={values.approval}
              onChange={(e) => updateField('approval', e.target.value)}
              className="w-full h-10 px-2.5 text-xs bg-white border border-[#E7E0D8] rounded-lg"
            >
              <option value="all">All Approvals</option>
              <option value="DTCP">DTCP Approved</option>
              <option value="CMDA">CMDA Approved</option>
              <option value="RERA">RERA Registered</option>
              <option value="Patta">Clear Patta</option>
            </select>
          </div>

          <div>
            <label htmlFor="flt-min-price" className="block text-xs font-medium text-[#4B5563] mb-1">
              Min Price (₹)
            </label>
            <input
              id="flt-min-price"
              type="number"
              min="0"
              placeholder="e.g. 1000000"
              value={values.minPrice}
              onChange={(e) => updateField('minPrice', e.target.value)}
              className="w-full h-10 px-2.5 text-xs bg-white border border-[#E7E0D8] rounded-lg"
            />
          </div>

          <div>
            <label htmlFor="flt-max-price" className="block text-xs font-medium text-[#4B5563] mb-1">
              Max Price (₹)
            </label>
            <input
              id="flt-max-price"
              type="number"
              min="0"
              placeholder="e.g. 10000000"
              value={values.maxPrice}
              onChange={(e) => updateField('maxPrice', e.target.value)}
              className="w-full h-10 px-2.5 text-xs bg-white border border-[#E7E0D8] rounded-lg"
            />
          </div>

          <div>
            <label htmlFor="flt-min-area" className="block text-xs font-medium text-[#4B5563] mb-1">
              Min Area
            </label>
            <input
              id="flt-min-area"
              type="number"
              min="0"
              placeholder="e.g. 600"
              value={values.minArea}
              onChange={(e) => updateField('minArea', e.target.value)}
              className="w-full h-10 px-2.5 text-xs bg-white border border-[#E7E0D8] rounded-lg"
            />
          </div>

          <div>
            <label htmlFor="flt-max-area" className="block text-xs font-medium text-[#4B5563] mb-1">
              Max Area
            </label>
            <input
              id="flt-max-area"
              type="number"
              min="0"
              placeholder="e.g. 5000"
              value={values.maxArea}
              onChange={(e) => updateField('maxArea', e.target.value)}
              className="w-full h-10 px-2.5 text-xs bg-white border border-[#E7E0D8] rounded-lg"
            />
          </div>

          <div>
            <label htmlFor="flt-avail" className="block text-xs font-medium text-[#4B5563] mb-1">
              Availability
            </label>
            <select
              id="flt-avail"
              value={values.availability}
              onChange={(e) => updateField('availability', e.target.value)}
              className="w-full h-10 px-2.5 text-xs bg-white border border-[#E7E0D8] rounded-lg"
            >
              <option value="all_public">All Listings</option>
              <option value="published">Available Only</option>
              <option value="sold">Sold Properties</option>
            </select>
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="flt-sort" className="block text-xs font-medium text-[#4B5563]">
              Sort By
            </label>
            <div className="flex items-center gap-1.5">
              <select
                id="flt-sort"
                value={values.sort}
                onChange={(e) => updateField('sort', e.target.value)}
                className="w-full h-10 px-2.5 text-xs bg-white border border-[#E7E0D8] rounded-lg"
              >
                <option value="newest">Newest</option>
                <option value="featured">Featured</option>
                <option value="price_asc">Price: Low–High</option>
                <option value="price_desc">Price: High–Low</option>
                <option value="area_asc">Size: Small–Large</option>
                <option value="area_desc">Size: Large–Small</option>
                <option value="oldest">Oldest</option>
              </select>
              <button
                type="button"
                onClick={onReset}
                title="Reset all filters"
                aria-label="Reset all filters"
                className="size-10 shrink-0 rounded-lg border border-[#E7E0D8] bg-white hover:bg-[#EEF3FA] grid place-items-center text-[#4B5563] cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
