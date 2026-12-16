import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Compass,
  MapPin,
  ShieldCheck,
  Sprout,
  Trees,
  Users,
  Waves,
  Briefcase,
} from 'lucide-react';
import {
  DEFAULT_PROPERTY_CATEGORIES,
  EMPTY_WEBSITE_CONTENT,
  getPublicCategories,
  getPublicSiteContent,
} from '../../services/publicSiteContent';
import { getFeaturedProperties, getLatestProperties, getPublishedProperties } from '../../services/propertyService';
import { getActiveLocations } from '../../services/locationService';
import { ASSET_IMAGES } from '../../assets/media';
import type { CategoryOption, LocationOption, Property, WebsiteContent } from '../../types/realEstate';
import { PropertyGrid } from '../../components/PropertyCard';
import { EnquiryModal } from '../../components/EnquiryModal';
import { ResilientImage } from '../../components/ResilientImage';
import { CtaBanner, Eyebrow, SectionHeading } from '../../components/SectionPrimitives';
import { SearchPanel, type SearchFiltersState } from '../../components/SearchPanel';

const CATEGORY_CARDS = [
  {
    title: 'Residential Plot',
    filterType: 'Residential Plot',
    subtitle: 'DTCP & CMDA approved gated community villa plots',
    image: ASSET_IMAGES.heroEstateImg,
    icon: Compass,
  },
  {
    title: 'Agricultural Land',
    filterType: 'Agricultural Land',
    subtitle: 'Fertile farmland, coconut groves & farmhouse acreage',
    image: ASSET_IMAGES.propertyAgricultural,
    icon: Sprout,
  },
  {
    title: 'Estate / Farmhouse',
    filterType: 'Villa',
    subtitle: 'Villas, weekend retreats & spacious country estates',
    image: ASSET_IMAGES.propertyVilla,
    icon: Trees,
  },
  {
    title: 'Waterfront Land',
    filterType: 'Waterfront Land',
    subtitle: 'Scenic lake-view and coastal investment parcels',
    image: ASSET_IMAGES.propertyWaterfront,
    icon: Waves,
  },
  {
    title: 'Commercial Plot',
    filterType: 'Commercial Plot',
    subtitle: 'Highway-facing commercial & mixed-use corridors',
    image: ASSET_IMAGES.propertyCommercial,
    icon: Briefcase,
  },
] as const;

const WHY_CHOOSE_FEATURES = [
  {
    icon: ShieldCheck,
    title: 'Clear Titles & Approvals',
    description:
      'Patta, EC, and DTCP/CMDA layout approvals are verified transparently before commitment.',
  },
  {
    icon: MapPin,
    title: 'Prime Growth Locations',
    description:
      'Plots selected along key highways and developing corridors across Chennai and Chengalpattu.',
  },
  {
    icon: Compass,
    title: 'Guided Site Visits',
    description:
      'Schedule escorted on-site inspections to verify roads, boundaries, and surroundings first-hand.',
  },
  {
    icon: Users,
    title: 'Dedicated Advisory',
    description:
      'Personal assistance for documentation checks, bank plot loans, and smooth registration.',
  },
] as const;

export function HomePage() {
  const navigate = useNavigate();
  const [content, setContent] = useState<WebsiteContent>(EMPTY_WEBSITE_CONTENT);
  const [allPublished, setAllPublished] = useState<Property[]>([]);
  const [featured, setFeatured] = useState<Property[]>([]);
  const [latest, setLatest] = useState<Property[]>([]);
  const [locations, setLocations] = useState<LocationOption[]>([]);
  const [categories, setCategories] = useState<CategoryOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [enquireProperty, setEnquireProperty] = useState<Property | null>(null);

  useEffect(() => {
    document.title = 'PRIME HOUSING & PROPERTIES | Your Trusted Real Estate Partner';
  }, [content.companyName]);

  useEffect(() => {
    let active = true;
    const loadAll = async () => {
      let wc = EMPTY_WEBSITE_CONTENT;
      try {
        wc = await getPublicSiteContent();
        if (active) setContent(wc);
      } catch (err) {
        console.error('[HomePage:websiteContent]', err);
      }

      const [pubRes, featRes, latRes, locsRes, catsRes] = await Promise.allSettled([
        getPublishedProperties(),
        getFeaturedProperties(wc.featuredPropertyIds),
        getLatestProperties(4),
        getActiveLocations(),
        getPublicCategories(),
      ]);

      if (!active) return;

      if (pubRes.status === 'fulfilled') setAllPublished(pubRes.value);
      if (featRes.status === 'fulfilled') setFeatured(featRes.value);
      if (latRes.status === 'fulfilled') setLatest(latRes.value);
      if (locsRes.status === 'fulfilled') setLocations(locsRes.value);
      if (catsRes.status === 'fulfilled') setCategories(catsRes.value);
      else setCategories(DEFAULT_PROPERTY_CATEGORIES);

      if (featRes.status === 'rejected' && latRes.status === 'rejected') {
        setLoadError(
          featRes.reason instanceof Error
            ? featRes.reason.message
            : 'Unable to load listings from Firebase.'
        );
      }

      setLoading(false);
    };
    loadAll();

    return () => {
      active = false;
    };
  }, []);

  const countPlotsForLocation = (locName: string) => {
    const q = locName.toLowerCase();
    return allPublished.filter(
      (p) =>
        p.location.toLowerCase().includes(q) ||
        p.district.toLowerCase().includes(q) ||
        p.town.toLowerCase().includes(q) ||
        p.village.toLowerCase().includes(q)
    ).length;
  };

  const locationOptions = useMemo(() => {
    const map = new Map<string, { name: string; label: string; count?: number }>();
    locations.forEach((loc) => {
      if (loc.name) {
        map.set(loc.name.toLowerCase(), {
          name: loc.name,
          label: loc.district && loc.district !== loc.name ? `${loc.name} (${loc.district})` : loc.name,
        });
      }
    });
    allPublished.forEach((p) => {
      const locName = (p.location || p.district || '').trim();
      if (locName && !map.has(locName.toLowerCase())) {
        map.set(locName.toLowerCase(), { name: locName, label: locName });
      }
    });
    return Array.from(map.values()).map((item) => ({
      ...item,
      count: allPublished.length > 0 ? countPlotsForLocation(item.name) : undefined,
    }));
  }, [locations, allPublished]);

  const popularLocations = useMemo(() => {
    const base =
      content.popularLocationNames && content.popularLocationNames.length > 0
        ? content.popularLocationNames
        : locationOptions.map((loc) => loc.name);
    return base.slice(0, 8).map((locName) => ({
      name: locName,
      count: countPlotsForLocation(locName),
    }));
  }, [content.popularLocationNames, locationOptions, allPublished]);

  const handleHeroSearch = (filters: SearchFiltersState) => {
    const params = new URLSearchParams();
    if (filters.q.trim()) params.set('q', filters.q.trim());
    if (filters.location !== 'all') params.set('location', filters.location);
    if (filters.type !== 'all') params.set('type', filters.type);
    if (filters.minPrice.trim()) params.set('minPrice', filters.minPrice.trim());
    if (filters.maxPrice.trim()) params.set('maxPrice', filters.maxPrice.trim());
    if (filters.minArea.trim()) params.set('minArea', filters.minArea.trim());
    if (filters.maxArea.trim()) params.set('maxArea', filters.maxArea.trim());
    if (filters.availability !== 'all_public') params.set('availability', filters.availability);
    if (filters.sort !== 'newest') params.set('sort', filters.sort);
    navigate(`/properties${params.toString() ? `?${params.toString()}` : ''}`);
  };

  const heroHeadline = content.heroHeadline || 'Find the Right Land for Your Future.';
  const heroSubheadline =
    content.heroSubheadline ||
    'Discover verified residential plots, agricultural acreage, waterfront parcels, and commercial land across Tamil Nadu.';

  const displayedFeatured = useMemo(() => {
    const source = featured.length > 0 ? featured : latest;
    return source.slice(0, 4);
  }, [featured, latest]);

  const displayedLatest = useMemo(() => latest.slice(0, 4), [latest]);

  return (
    <div className="w-full min-w-0">
      {/* 1. Full-Bleed Hero + Integrated Search Panel */}
      <section className="full-width-section on-dark relative bg-[#071A40] text-white overflow-hidden">
        <div className="absolute inset-0">
          <ResilientImage
            src={ASSET_IMAGES.heroEstateImg}
            alt="Panoramic landscape view of plotted residential estate"
            loading="eager"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#071A40]/92 via-[#0C2D6B]/75 to-[#0C2D6B]/50" />
        </div>

        <div className="page-container relative pt-14 pb-12 sm:pt-20 sm:pb-16 lg:pt-24 lg:pb-20">
          <div className="max-w-3xl mb-10 animate-fade-up">
            <Eyebrow dark className="mb-3">
              {content.tagline || 'Trusted Real Estate & Land Advisory'}
            </Eyebrow>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.5rem] font-medium text-white tracking-tight leading-[1.08] text-balance mb-4">
              {heroHeadline}
            </h1>
            <p className="text-base sm:text-lg text-[#E2E8F0] leading-relaxed max-w-2xl mb-7">
              {heroSubheadline}
            </p>
            <div className="flex flex-wrap items-center gap-3.5">
              <Link
                to="/properties"
                className="group inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-[#0C2D6B] bg-white hover:bg-[#EEF3FA] active:scale-[0.98] rounded-lg shadow-sm transition-all"
              >
                <span>Explore Properties</span>
                <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5" />
              </Link>
              <Link
                to="/submit-land"
                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-[#1F2937] bg-[#F47C1C] hover:bg-[#DF6B0E] active:scale-[0.98] rounded-lg transition-all"
              >
                <span>Sell Your Plots</span>
              </Link>
            </div>
          </div>

          <div className="animate-fade-up">
            <SearchPanel
              variant="hero"
              locations={locationOptions}
              categories={categories}
              onSearch={handleHeroSearch}
            />
          </div>
        </div>
      </section>

      {/* 2. Featured Properties (#FFF8F1) */}
      <section className="full-width-section bg-[#FFF8F1] py-16 lg:py-20">
        <div className="page-container">
          <SectionHeading
            eyebrow="Curated Portfolio"
            title="Featured Properties"
            description="Selected residential, commercial, and agricultural plots vetted for clear titles and strong growth potential."
            action={{ label: 'View all properties', to: '/properties' }}
          />

          {loadError ? (
            <div className="p-6 bg-red-50 border border-red-200 rounded-xl text-center text-sm text-red-700">
              {loadError}
            </div>
          ) : !loading && displayedFeatured.length === 0 ? (
            <div className="p-10 bg-white border border-[#E7E0D8] rounded-xl text-center text-sm text-[#4B5563]">
              New verified listings are being added.{' '}
              <Link to="/properties" className="font-semibold text-[#0C2D6B] underline">
                Browse full catalogue
              </Link>
            </div>
          ) : (
            <PropertyGrid
              properties={displayedFeatured}
              loading={loading}
              skeletonCount={4}
              columns={4}
              onEnquire={setEnquireProperty}
            />
          )}
        </div>
      </section>

      {/* 3. Regional Coverage & Classifications (#FFFFFF) */}
      <section className="full-width-section bg-white border-y border-[#E7E0D8] py-16 lg:py-20">
        <div className="page-container grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          {/* Left 5 columns: Popular Locations */}
          <div className="lg:col-span-5">
            <Eyebrow className="mb-1.5">Regional Coverage</Eyebrow>
            <h2 className="font-display text-3xl font-medium text-[#0C2D6B] tracking-tight mb-3">
              Popular Locations
            </h2>
            <p className="text-sm text-[#4B5563] leading-relaxed mb-6">
              Explore active plotted layouts and land parcels across key growth corridors.
            </p>

            <div className="bg-[#FFF8F1] border border-[#E7E0D8] rounded-xl divide-y divide-[#E7E0D8]">
              {popularLocations.length === 0 ? (
                <div className="p-5 text-sm text-[#4B5563]">
                  Locations will appear as verified listings are published.
                </div>
              ) : (
                popularLocations.map((loc) => (
                  <Link
                    key={loc.name}
                    to={`/properties?location=${encodeURIComponent(loc.name)}`}
                    className="group flex items-center justify-between gap-3 px-5 py-3.5 hover:bg-white transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <MapPin className="w-4 h-4 text-[#0F766E] shrink-0" />
                      <span className="text-sm font-medium text-[#1F2937] group-hover:text-[#0C2D6B] truncate">
                        {loc.name}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {loc.count > 0 && (
                        <span className="text-xs font-medium text-[#0F766E] bg-[#EBF7F5] px-2.5 py-0.5 rounded-full tabular-nums">
                          {loc.count} {loc.count === 1 ? 'listing' : 'listings'}
                        </span>
                      )}
                      <ArrowRight className="w-3.5 h-3.5 text-[#4B5563] group-hover:text-[#0C2D6B] transition-transform group-hover:translate-x-0.5" />
                    </div>
                  </Link>
                ))
              )}
            </div>
          </div>

          {/* Right 7 columns: Property Categories */}
          <div className="lg:col-span-7">
            <Eyebrow className="mb-1.5">Property Classifications</Eyebrow>
            <h2 className="font-display text-3xl font-medium text-[#0C2D6B] tracking-tight mb-3">
              Property Categories
            </h2>
            <p className="text-sm text-[#4B5563] leading-relaxed mb-6">
              Browse holdings filtered by land zoning, residential use, or investment horizon.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {CATEGORY_CARDS.map((cat) => {
                const Icon = cat.icon;
                return (
                  <Link
                    key={cat.title}
                    to={`/properties?type=${encodeURIComponent(cat.filterType)}`}
                    className="group flex items-center gap-4 p-3.5 rounded-xl bg-[#FFF8F1] border border-[#E7E0D8] hover:bg-white hover:border-[#0C2D6B]/45 hover:shadow-md transition-all duration-200"
                  >
                    <div className="w-20 h-20 rounded-lg overflow-hidden bg-[#EEF3FA] shrink-0">
                      <ResilientImage
                        src={cat.image}
                        alt={cat.title}
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 text-[#0F766E] mb-1">
                        <Icon className="w-3.5 h-3.5 shrink-0" />
                        <span className="text-xs font-semibold text-[#0C2D6B] group-hover:underline truncate">
                          {cat.title}
                        </span>
                      </div>
                      <p className="text-xs text-[#4B5563] leading-relaxed line-clamp-2">
                        {cat.subtitle}
                      </p>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* 4. Latest Verified Listings (#FFF8F1) */}
      <section className="full-width-section bg-[#FFF8F1] py-16 lg:py-20">
        <div className="page-container">
          <SectionHeading
            eyebrow="Fresh Inventory"
            title="Latest Verified Listings"
            description="Newly added plots and land opportunities reviewed by our advisory desk."
            action={{ label: 'View all', to: '/properties' }}
          />

          {!loading && displayedLatest.length === 0 ? (
            <div className="p-10 bg-white border border-[#E7E0D8] rounded-xl text-center text-sm text-[#4B5563]">
              Listings are updated regularly. Check back soon or contact our desk directly.
            </div>
          ) : (
            <PropertyGrid
              properties={displayedLatest}
              loading={loading}
              skeletonCount={4}
              columns={4}
              onEnquire={setEnquireProperty}
            />
          )}
        </div>
      </section>

      {/* 5. About & Why Choose Us (#FFFFFF) */}
      <section className="full-width-section bg-white border-y border-[#E7E0D8] py-16 lg:py-20">
        <div className="page-container space-y-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            <div className="lg:col-span-5">
              <div className="aspect-[4/3] rounded-xl overflow-hidden border border-[#E7E0D8] bg-[#EEF3FA]">
                <ResilientImage
                  src={ASSET_IMAGES.aboutOfficeImg}
                  alt="PRIME HOUSING & PROPERTIES Advisory Office"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>

            <div className="lg:col-span-7 space-y-4">
              <Eyebrow>About Our Company</Eyebrow>
              <h2 className="font-display text-3xl sm:text-4xl font-medium text-[#0C2D6B] tracking-tight text-balance">
                Transparent Land &amp; Property Advisory Built on Clear Titles
              </h2>
              <p className="text-sm sm:text-base text-[#374151] leading-relaxed">
                {content.aboutIntro ||
                  'Led by Founder & Managing Director Mr. Senthilkumar, PRIME HOUSING & PROPERTIES helps families and investors discover verified residential plots, agricultural land, and commercial holdings with straightforward pricing and complete legal documentation support.'}
              </p>
              <div className="pt-2 flex flex-wrap items-center gap-3.5">
                <Link
                  to="/about"
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-[#0C2D6B] bg-white border border-[#0C2D6B] hover:bg-[#EEF3FA] rounded-lg transition-colors"
                >
                  <span>Read Our Story</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to="/contact"
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#0C2D6B] hover:bg-[#092252] rounded-lg transition-colors"
                >
                  <span>Contact Our Team</span>
                </Link>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 pt-4 border-t border-[#E7E0D8]">
            {WHY_CHOOSE_FEATURES.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="p-6 rounded-xl bg-[#FFF8F1] border border-[#E7E0D8] hover:border-[#0C2D6B]/45 transition-colors"
                >
                  <div className="size-10 rounded-lg bg-[#EBF7F5] text-[#0F766E] grid place-items-center mb-4">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="text-base font-semibold text-[#0C2D6B] mb-1.5">{item.title}</h3>
                  <p className="text-xs sm:text-sm text-[#4B5563] leading-relaxed">
                    {item.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 6. Landowner CTA Banner (#0C2D6B) */}
      <CtaBanner />

      <EnquiryModal property={enquireProperty} onClose={() => setEnquireProperty(null)} />
    </div>
  );
}
