import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ChevronLeft, ChevronRight, RotateCcw, X } from 'lucide-react';
import {
  filterAndSortProperties,
  getPublishedProperties,
  parseNumericFilter,
  queryProperties,
} from '../../services/propertyService';
import { getActiveLocations } from '../../services/locationService';
import { getPublicCategories } from '../../services/publicSiteContent';
import type {
  CategoryOption,
  LocationOption,
  PaginatedResult,
  Property,
  PropertyQueryFilters,
} from '../../types/realEstate';
import { useFavourites } from '../../hooks/useBuyerTools';
import { CompareProperties } from '../../components/CompareProperties';
import { EnquiryModal } from '../../components/EnquiryModal';
import { PropertyGrid } from '../../components/PropertyCard';
import {
  PropertyFilterPanel,
  type PropertyFilterValues,
} from '../../components/PropertyFilterPanel';
import { PropertySearchBar } from '../../components/PropertySearchBar';
import { RecentlyViewed } from '../../components/RecentlyViewed';
import { Breadcrumb, Eyebrow } from '../../components/SectionPrimitives';
import { formatCurrency } from '../../utils/formatters';
import {
  normalizeQueryParamEnum,
  validateAreaRange,
  validatePriceRange,
} from '../../utils/validation';

const ALLOWED_AVAILABILITY = ['all_public', 'published', 'sold'] as const;
const ALLOWED_APPROVAL = ['all', 'DTCP', 'CMDA', 'RERA', 'Patta'] as const;
const ALLOWED_SORTS = [
  'newest',
  'featured',
  'price_asc',
  'price_desc',
  'area_asc',
  'area_desc',
  'oldest',
] as const;

const PAGE_SIZE = 8;

export function PropertiesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [locations, setLocations] = useState<LocationOption[]>([]);
  const [allPublished, setAllPublished] = useState<Property[]>([]);
  const [categories, setCategories] = useState<CategoryOption[]>([]);
  const [result, setResult] = useState<PaginatedResult<Property>>({
    items: [],
    total: 0,
    page: 1,
    pageSize: PAGE_SIZE,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [enquireProperty, setEnquireProperty] = useState<Property | null>(null);
  const resultsTopRef = useRef<HTMLDivElement>(null);

  const { favouriteIds } = useFavourites();

  const locationFilter = searchParams.get('location') || 'all';
  const districtFilter = searchParams.get('district') || 'all';
  const typeFilter = searchParams.get('type') || 'all';
  const approvalFilter = normalizeQueryParamEnum(
    searchParams.get('approval'),
    ALLOWED_APPROVAL,
    'all'
  );
  const availabilityFilter = normalizeQueryParamEnum(
    searchParams.get('availability'),
    ALLOWED_AVAILABILITY,
    'all_public'
  ) as NonNullable<PropertyQueryFilters['availability']>;
  const minPrice = searchParams.get('minPrice') || '';
  const maxPrice = searchParams.get('maxPrice') || '';
  const minArea = searchParams.get('minArea') || '';
  const maxArea = searchParams.get('maxArea') || '';
  const sortBy = normalizeQueryParamEnum(
    searchParams.get('sort'),
    ALLOWED_SORTS,
    'newest'
  ) as NonNullable<PropertyQueryFilters['sortBy']>;
  const keyword = searchParams.get('q') || '';
  const savedOnly = searchParams.get('saved') === '1';
  const parsedPage = Number(searchParams.get('page') || '1');
  const page = Number.isFinite(parsedPage) ? Math.max(1, Math.floor(parsedPage)) : 1;

  const priceRangeCheck = useMemo(() => validatePriceRange(minPrice, maxPrice), [minPrice, maxPrice]);
  const areaRangeCheck = useMemo(() => validateAreaRange(minArea, maxArea), [minArea, maxArea]);
  const filterValidationError = !priceRangeCheck.valid
    ? priceRangeCheck.error || 'Please enter a valid non-negative price range.'
    : !areaRangeCheck.valid
      ? areaRangeCheck.error || 'Please enter a valid non-negative size range.'
      : '';

  useEffect(() => {
    document.title = 'Properties Catalogue — PRIME HOUSING & PROPERTIES';
  }, []);

  useEffect(() => {
    Promise.all([
      getActiveLocations(),
      getPublicCategories(),
      getPublishedProperties({ includeResalePlots: true }),
    ])
      .then(([locs, cats, props]) => {
        setLocations(locs);
        setCategories(cats);
        setAllPublished(props);
      })
      .catch((err) => {
        console.error('[PropertiesPage:filters]', err);
      });
  }, []);

  const locationOptions = useMemo(() => {
    const map = new Map<string, { name: string; label: string }>();
    locations.forEach((loc) => {
      if (loc.name) {
        map.set(loc.name.toLowerCase(), {
          name: loc.name,
          label: loc.district && loc.district !== loc.name ? `${loc.name} · ${loc.district}` : loc.name,
        });
      }
    });
    allPublished.forEach((p) => {
      const locName = (p.location || p.district || '').trim();
      if (locName && !map.has(locName.toLowerCase())) {
        map.set(locName.toLowerCase(), { name: locName, label: locName });
      }
    });
    return Array.from(map.values());
  }, [locations, allPublished]);

  const districtOptions = useMemo(() => {
    const set = new Set<string>();
    locations.forEach((loc) => {
      if (loc.district) set.add(loc.district.trim());
    });
    allPublished.forEach((p) => {
      if (p.district) set.add(p.district.trim());
    });
    return Array.from(set).filter(Boolean).sort((a, b) => a.localeCompare(b));
  }, [locations, allPublished]);

  useEffect(() => {
    let active = true;
    const runQuery = async () => {
      setLoading(true);
      setError('');
      if (filterValidationError) {
        if (active) {
          setResult({
            items: [],
            total: 0,
            page: 1,
            pageSize: PAGE_SIZE,
            totalPages: 1,
          });
          setLoading(false);
        }
        return;
      }

      try {
        if (savedOnly) {
          const favSet = new Set(favouriteIds);
          const source =
            allPublished.length > 0
              ? allPublished
              : await getPublishedProperties({ includeResalePlots: true });
          const savedSource = source.filter((p) => favSet.has(p.id));
          const res = filterAndSortProperties(savedSource, {
            location: locationFilter,
            district: districtFilter,
            propertyType: typeFilter,
            approval: approvalFilter,
            availability: availabilityFilter,
            minPrice: priceRangeCheck.normalized?.min,
            maxPrice: priceRangeCheck.normalized?.max,
            minArea: areaRangeCheck.normalized?.min,
            maxArea: areaRangeCheck.normalized?.max,
            sortBy,
            search: keyword,
            page,
            pageSize: PAGE_SIZE,
          });
          if (active) {
            setResult(res);
          }
          return;
        }

        const res = await queryProperties(
          {
            location: locationFilter,
            district: districtFilter,
            propertyType: typeFilter,
            approval: approvalFilter,
            availability: availabilityFilter,
            minPrice: priceRangeCheck.normalized?.min,
            maxPrice: priceRangeCheck.normalized?.max,
            minArea: areaRangeCheck.normalized?.min,
            maxArea: areaRangeCheck.normalized?.max,
            sortBy,
            search: keyword,
            page,
            pageSize: PAGE_SIZE,
          },
          { includeResalePlots: true }
        );
        if (active) setResult(res);
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : 'Unable to load property listings. Please refresh and try again.'
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    runQuery();
    return () => {
      active = false;
    };
  }, [
    locationFilter,
    districtFilter,
    typeFilter,
    approvalFilter,
    availabilityFilter,
    priceRangeCheck,
    areaRangeCheck,
    filterValidationError,
    sortBy,
    keyword,
    savedOnly,
    favouriteIds,
    allPublished,
    page,
  ]);

  const handleSearchBar = (filters: {
    q: string;
    location: string;
    type: string;
    minPrice: string;
    maxPrice: string;
  }) => {
    const next = new URLSearchParams(searchParams);
    if (filters.q.trim()) next.set('q', filters.q.trim());
    else next.delete('q');

    if (filters.location && filters.location !== 'all') next.set('location', filters.location);
    else next.delete('location');

    if (filters.type && filters.type !== 'all') next.set('type', filters.type);
    else next.delete('type');

    if (filters.minPrice.trim()) next.set('minPrice', filters.minPrice.trim());
    else next.delete('minPrice');

    if (filters.maxPrice.trim()) next.set('maxPrice', filters.maxPrice.trim());
    else next.delete('maxPrice');

    next.delete('page');
    setSearchParams(next);
  };

  const handleFilterPanel = (values: PropertyFilterValues) => {
    const next = new URLSearchParams(searchParams);

    if (values.district && values.district !== 'all') next.set('district', values.district);
    else next.delete('district');

    if (values.approval && values.approval !== 'all') next.set('approval', values.approval);
    else next.delete('approval');

    if (values.minPrice.trim()) next.set('minPrice', values.minPrice.trim());
    else next.delete('minPrice');

    if (values.maxPrice.trim()) next.set('maxPrice', values.maxPrice.trim());
    else next.delete('maxPrice');

    if (values.minArea.trim()) next.set('minArea', values.minArea.trim());
    else next.delete('minArea');

    if (values.maxArea.trim()) next.set('maxArea', values.maxArea.trim());
    else next.delete('maxArea');

    if (values.availability && values.availability !== 'all_public') {
      next.set('availability', values.availability);
    } else {
      next.delete('availability');
    }

    if (values.sort && values.sort !== 'newest') next.set('sort', values.sort);
    else next.delete('sort');

    if (values.savedOnly) next.set('saved', '1');
    else next.delete('saved');

    next.delete('page');
    setSearchParams(next);
  };

  const updateParam = (key: string, value: string, resetPage = true) => {
    const next = new URLSearchParams(searchParams);
    if (!value || value === 'all' || (key === 'availability' && value === 'all_public')) {
      next.delete(key);
    } else {
      next.set(key, value);
    }
    if (resetPage && key !== 'page') {
      next.delete('page');
    }
    setSearchParams(next);
  };

  const goToPage = (nextPage: number) => {
    updateParam('page', String(nextPage), false);
    resultsTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const resetAllFilters = () => {
    setSearchParams(new URLSearchParams());
  };

  const hasActiveFilters = Array.from(searchParams.keys()).some((k) => k !== 'page');

  const parsedMinPrice = parseNumericFilter(minPrice);
  const parsedMaxPrice = parseNumericFilter(maxPrice);
  const parsedMinArea = parseNumericFilter(minArea);
  const parsedMaxArea = parseNumericFilter(maxArea);

  const activeFilterChips = [
    keyword ? { key: 'q', label: `Keyword: ${keyword}` } : null,
    locationFilter !== 'all' ? { key: 'location', label: `Location: ${locationFilter}` } : null,
    districtFilter !== 'all' ? { key: 'district', label: `District: ${districtFilter}` } : null,
    typeFilter !== 'all' ? { key: 'type', label: `Category: ${typeFilter}` } : null,
    approvalFilter !== 'all' ? { key: 'approval', label: `Approval: ${approvalFilter}` } : null,
    savedOnly ? { key: 'saved', label: 'Saved Favourites' } : null,
    availabilityFilter !== 'all_public'
      ? {
          key: 'availability',
          label: availabilityFilter === 'published' ? 'Available Only' : 'Sold Properties',
        }
      : null,
    parsedMinPrice !== undefined
      ? { key: 'minPrice', label: `Min: ${formatCurrency(parsedMinPrice)}` }
      : null,
    parsedMaxPrice !== undefined
      ? { key: 'maxPrice', label: `Max: ${formatCurrency(parsedMaxPrice)}` }
      : null,
    parsedMinArea !== undefined
      ? { key: 'minArea', label: `Min Area: ${parsedMinArea}` }
      : null,
    parsedMaxArea !== undefined
      ? { key: 'maxArea', label: `Max Area: ${parsedMaxArea}` }
      : null,
  ].filter(Boolean) as { key: string; label: string }[];

  const startItem = result.total === 0 ? 0 : (result.page - 1) * result.pageSize + 1;
  const endItem = Math.min(result.total, result.page * result.pageSize);

  const pageNumbers = useMemo(() => {
    const pages: number[] = [];
    for (let i = 1; i <= result.totalPages; i += 1) {
      pages.push(i);
    }
    return pages;
  }, [result.totalPages]);

  const savedInPublishedCount = useMemo(() => {
    const favSet = new Set(favouriteIds);
    return allPublished.filter((p) => favSet.has(p.id)).length;
  }, [allPublished, favouriteIds]);

  return (
    <div className="w-full min-w-0">
      {/* Top White Search & Filter Band */}
      <section className="full-width-section bg-white border-b border-[#E7E0D8]">
        <div className="page-container py-10 lg:py-12 space-y-5">
          <div>
            <Breadcrumb items={[{ label: 'Home', to: '/' }, { label: 'Properties' }]} />
            <div className="max-w-3xl">
              <Eyebrow>Verified Catalogue</Eyebrow>
              <h1 className="mt-2 font-display text-3xl sm:text-4xl font-semibold text-[#0C2D6B] tracking-tight">
                Browse Available Properties &amp; Land
              </h1>
              <p className="mt-2.5 text-sm sm:text-base text-[#4B5563] leading-relaxed">
                Search across DTCP, CMDA, and RERA vetted residential plots, villas, estates, and commercial holdings.
              </p>
            </div>
          </div>

          <PropertySearchBar
            locations={locationOptions}
            categories={categories}
            initialKeyword={keyword}
            initialLocation={locationFilter}
            initialType={typeFilter}
            initialMinPrice={minPrice}
            initialMaxPrice={maxPrice}
            onSearch={handleSearchBar}
          />

          <PropertyFilterPanel
            districts={districtOptions}
            savedCount={savedInPublishedCount}
            values={{
              district: districtFilter,
              approval: approvalFilter,
              minPrice,
              maxPrice,
              minArea,
              maxArea,
              availability: availabilityFilter,
              sort: sortBy,
              savedOnly,
            }}
            onApply={handleFilterPanel}
            onReset={resetAllFilters}
          />
        </div>
      </section>

      {/* Results Band */}
      <section ref={resultsTopRef} className="full-width-section py-10 lg:py-12">
        <div className="page-container">
          {filterValidationError && (
            <div
              role="alert"
              className="mb-6 p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700"
            >
              {filterValidationError}
            </div>
          )}

          {/* Results Counter & Active Filter Chips */}
          <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-sm text-[#4B5563] tabular-nums mr-2">
                {result.total > 0 ? (
                  <>
                    Showing <span className="font-semibold text-[#0C2D6B]">{startItem}–{endItem}</span> of{' '}
                    <span className="font-semibold text-[#0C2D6B]">{result.total}</span> verified{' '}
                    {result.total === 1 ? 'property' : 'properties'}
                  </>
                ) : (
                  'Showing 0 verified properties'
                )}
              </p>

              {activeFilterChips.map((chip) => (
                <button
                  key={chip.key}
                  type="button"
                  onClick={() => updateParam(chip.key, '')}
                  className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium bg-[#EBF7F5] text-[#0F766E] border border-[#0F766E]/30 rounded-full hover:border-[#0F766E] transition-colors cursor-pointer"
                >
                  <span>{chip.label}</span>
                  <X className="w-3.5 h-3.5 text-[#0F766E]" />
                </button>
              ))}
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetAllFilters}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F766E] hover:underline cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Clear all</span>
              </button>
            )}
          </div>

          {error ? (
            <div className="p-8 bg-red-50 border border-red-200 rounded-xl text-center text-sm text-red-700">
              {error}
            </div>
          ) : loading && result.items.length === 0 ? (
            <PropertyGrid properties={[]} loading skeletonCount={8} />
          ) : result.items.length === 0 ? (
            <div className="p-12 bg-white border border-[#E7E0D8] rounded-xl text-center max-w-xl mx-auto">
              <h2 className="font-display text-2xl font-medium text-[#0C2D6B] mb-2">
                {savedOnly ? 'No Saved Properties Found' : 'No Properties Match Your Filters'}
              </h2>
              <p className="text-sm text-[#4B5563] mb-6">
                {savedOnly
                  ? 'Click the heart icon on any property card to save listings to your shortlist.'
                  : 'Try widening your price or area range, selecting a broader district, or clearing active filters.'}
              </p>
              <button
                type="button"
                onClick={resetAllFilters}
                className="px-5 py-2.5 text-sm font-semibold text-white bg-[#0C2D6B] hover:bg-[#092252] rounded-lg transition-colors cursor-pointer"
              >
                View All Properties
              </button>
            </div>
          ) : (
            <>
              <PropertyGrid
                properties={result.items}
                dimmed={loading}
                onEnquire={setEnquireProperty}
              />

              {result.totalPages > 1 && (
                <nav
                  aria-label="Catalogue pagination"
                  className="mt-10 flex flex-wrap items-center justify-center gap-1.5"
                >
                  <button
                    type="button"
                    disabled={result.page <= 1}
                    onClick={() => goToPage(result.page - 1)}
                    className="inline-flex items-center gap-1 h-10 px-3.5 text-xs font-medium bg-white border border-[#E7E0D8] rounded-lg hover:bg-[#EEF3FA] hover:border-[#0C2D6B]/40 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    <span>Prev</span>
                  </button>

                  {pageNumbers.map((num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => goToPage(num)}
                      aria-current={num === result.page ? 'page' : undefined}
                      className={`inline-flex items-center justify-center size-10 text-xs font-semibold rounded-lg tabular-nums transition-colors cursor-pointer ${
                        num === result.page
                          ? 'bg-[#0C2D6B] text-white'
                          : 'bg-white text-[#374151] border border-[#E7E0D8] hover:bg-[#EEF3FA]'
                      }`}
                    >
                      {num}
                    </button>
                  ))}

                  <button
                    type="button"
                    disabled={result.page >= result.totalPages}
                    onClick={() => goToPage(result.page + 1)}
                    className="inline-flex items-center gap-1 h-10 px-3.5 text-xs font-medium bg-white border border-[#E7E0D8] rounded-lg hover:bg-[#EEF3FA] hover:border-[#0C2D6B]/40 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                  >
                    <span>Next</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </nav>
              )}
            </>
          )}
        </div>
      </section>

      <RecentlyViewed properties={allPublished} onEnquire={setEnquireProperty} />
      <CompareProperties properties={allPublished} />
      <EnquiryModal property={enquireProperty} onClose={() => setEnquireProperty(null)} />
    </div>
  );
}
