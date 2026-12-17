import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BadgeCheck,
  FileSearch,
  Handshake,
  MapPin,
  Scale,
} from 'lucide-react';
import {
  DEFAULT_PROPERTY_CATEGORIES,
  EMPTY_WEBSITE_CONTENT,
  getPublicCategories,
  getPublicSiteContent,
} from '../../services/publicSiteContent';
import {
  getFeaturedProperties,
  getLatestProperties,
  getPublishedProperties,
  matchesPropertyCategory,
} from '../../services/propertyService';
import { getActiveLocations } from '../../services/locationService';
import { ASSET_IMAGES } from '../../assets/media';
import type { CategoryOption, LocationOption, Property, WebsiteContent } from '../../types/realEstate';
import { PropertyGrid } from '../../components/PropertyCard';
import { EnquiryModal } from '../../components/EnquiryModal';
import { ResilientImage } from '../../components/ResilientImage';
import { CtaBanner, Eyebrow, SectionHeading } from '../../components/SectionPrimitives';
import { SearchPanel, type SearchFiltersState } from '../../components/SearchPanel';

const WHY_ICONS = [FileSearch, BadgeCheck, Scale, Handshake];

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

  const countPlotsForCategory = (catName: string) =>
    allPublished.filter((p) => matchesPropertyCategory(p.propertyType, catName)).length;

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

  const popularLocationsList = useMemo(() => {
    if (content.popularLocationNames.length > 0) {
      return content.popularLocationNames;
    }
    return locationOptions.map((o) => o.name);
  }, [content.popularLocationNames, locationOptions]);

  const maxLocationPlots = useMemo(() => {
    if (popularLocationsList.length === 0) return 1;
    const counts = popularLocationsList.map((loc) => countPlotsForLocation(loc));
    return Math.max(1, ...counts);
  }, [popularLocationsList, allPublished]);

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

  const heroHeadline =
    content.heroHeadline || 'Verified Land & Approved Plots Across Growth Corridors.';
  const heroSubheadline =
    content.heroSubheadline ||
    'Direct title verification, clear road access, and transparent pricing across residential layouts, estates, and investment land.';

  return (
    <div className="w-full min-w-0">
      {/* 1. Full-Bleed Hero + Elevated Search Panel */}
      <section className="full-width-section on-dark relative bg-[#071A40] text-white overflow-hidden">
        <div className="absolute inset-0">
          <ResilientImage
            src={ASSET_IMAGES.heroEstateImg}
            alt="Panoramic view of verified prime estate land"
            loading="eager"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#071A40]/92 via-[#0C2D6B]/75 to-[#0C2D6B]/50" />
        </div>

        <div className="page-container relative py-16 sm:py-20 lg:py-24">
          <div className="max-w-4xl mb-10 animate-fade-up">
            {content.tagline && (
              <Eyebrow dark className="mb-3">
                {content.tagline}
              </Eyebrow>
            )}
            <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.5rem] font-medium text-white tracking-tight leading-[1.08] mb-5">
              {heroHeadline}
            </h1>
            <p className="text-base sm:text-lg text-[#E2E8F0] leading-relaxed max-w-3xl mb-8">
              {heroSubheadline}
            </p>
            <div className="flex flex-wrap items-center gap-4">
              <Link
                to="/properties"
                className="group inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-[#0C2D6B] bg-white hover:bg-[#EEF3FA] active:scale-[0.98] rounded-lg transition-all"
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

      {/* 2. Featured Property Listings */}
      <section className="full-width-section py-16 lg:py-20">
        <div className="page-container">
          <SectionHeading
            eyebrow="Curated Portfolio"
            title="Featured Properties"
            action={{ label: 'Browse all listings', to: '/properties' }}
          />

          {loadError ? (
            <div className="p-6 bg-red-50 border border-red-200 rounded-xl text-center text-sm text-red-700">
              {loadError}
            </div>
          ) : !loading && featured.length === 0 ? (
            <div className="p-8 bg-white border border-[#E7E0D8] rounded-xl text-center text-sm text-[#4B5563]">
              Featured listings are currently being updated. View our full property catalogue below.
            </div>
          ) : (
            <PropertyGrid
              properties={featured}
              loading={loading}
              skeletonCount={4}
              onEnquire={setEnquireProperty}
            />
          )}
        </div>
      </section>

      {/* 3. Regional Coverage & Land Classifications */}
      <section className="full-width-section bg-white border-y border-[#E7E0D8]">
        <div className="page-container py-16 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12">
          {/* Left 5 cols: Popular Locations with Proportional Teal Bar */}
          <div className="lg:col-span-5">
            <Eyebrow className="mb-1.5">Regional Coverage</Eyebrow>
            <h2 className="font-display text-3xl font-medium text-[#0C2D6B] tracking-tight mb-3">
              Popular Locations
            </h2>
            <p className="text-sm text-[#4B5563] leading-relaxed mb-6">
              Explore verified land parcels and private estates across our primary advisory districts and growth corridors.
            </p>
            <div className="divide-y divide-[#E7E0D8] border-y border-[#E7E0D8]">
              {popularLocationsList.map((locName) => {
                const locMeta = locations.find((l) => l.name === locName);
                const plotCount = countPlotsForLocation(locName);
                const barWidth =
                  plotCount > 0
                    ? Math.max(12, Math.round((plotCount / maxLocationPlots) * 100))
                    : 0;
                return (
                  <Link
                    key={locName}
                    to={`/properties?location=${encodeURIComponent(locName)}`}
                    className="block py-3.5 group"
                  >
                    <div className="flex items-center justify-between gap-3 text-sm">
                      <span className="flex items-center gap-2.5 font-medium text-[#1F2937] group-hover:text-[#0C2D6B] transition-colors min-w-0">
                        <MapPin className="w-4 h-4 text-[#0F766E] shrink-0" />
                        <span className="truncate">{locName}</span>
                        {locMeta && locMeta.district !== locName && (
                          <span className="text-xs font-normal text-[#4B5563] truncate">
                            · {locMeta.district}
                          </span>
                        )}
                      </span>
                      <span className="inline-flex items-center gap-2 text-xs text-[#4B5563] tabular-nums shrink-0">
                        <span>
                          {plotCount} {plotCount === 1 ? 'Plot' : 'Plots'}
                        </span>
                        <ArrowRight className="w-4 h-4 text-[#4B5563] transition-all duration-200 group-hover:translate-x-0.5 group-hover:text-[#0F766E]" />
                      </span>
                    </div>
                    <div className="mt-2 h-1 w-full rounded-full bg-[#EEF3FA] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#0F766E]/75 transition-all duration-300 group-hover:bg-[#0F766E]"
                        style={{ width: `${barWidth}%` }}
                      />
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>

          {/* Right 7 cols: Bento Category Grid */}
          <div className="lg:col-span-7">
            <Eyebrow className="mb-1.5">Land Classifications</Eyebrow>
            <h2 className="font-display text-3xl font-medium text-[#0C2D6B] tracking-tight mb-3">
              Property Categories
            </h2>
            <p className="text-sm text-[#4B5563] leading-relaxed mb-6">
              Filter directly by zoning classification and intended land use.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {categories.map((cat, idx) => {
                const catCount = countPlotsForCategory(cat.name);
                const isLead = idx === 0;
                return (
                  <Link
                    key={cat.id}
                    to={`/properties?type=${encodeURIComponent(cat.name)}`}
                    className={`flex flex-col justify-between p-5 rounded-xl bg-[#FFF8F1] border border-[#E7E0D8] hover:border-[#0C2D6B] hover:-translate-y-0.5 hover:shadow-md transition-all duration-200 group ${
                      isLead ? 'sm:col-span-2' : ''
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3 mb-3">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#EBF7F5] text-[#0F766E] text-xs font-semibold">
                          {cat.name}
                        </span>
                        <span className="font-display text-3xl font-medium text-[#0C2D6B] tabular-nums leading-none">
                          {catCount}
                        </span>
                      </div>
                      <p className="text-xs sm:text-sm text-[#4B5563] leading-relaxed">
                        {cat.description}
                      </p>
                    </div>
                    <div className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F766E] group-hover:underline">
                      <span>Browse listings</span>
                      <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* 4. Latest Verified Listings */}
      <section className="full-width-section py-16 lg:py-20">
        <div className="page-container">
          <SectionHeading
            eyebrow="Recently Published"
            title="Latest Verified Listings"
            action={{ label: 'See newest additions', to: '/properties?sort=newest' }}
          />

          <PropertyGrid
            properties={latest}
            loading={loading}
            skeletonCount={4}
            onEnquire={setEnquireProperty}
          />
        </div>
      </section>

      {/* 5. About & Why Choose Us */}
      <section className="full-width-section bg-white border-t border-[#E7E0D8]">
        <div className="page-container py-16 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center mb-14">
            <div className="lg:col-span-7 space-y-5">
              <div>
                <Eyebrow className="mb-2">About {content.companyName}</Eyebrow>
                <h2 className="font-display text-3xl font-medium text-[#0C2D6B] tracking-tight">
                  Built on verified deeds, clear boundaries, and direct counsel.
                </h2>
              </div>
              {content.aboutIntro && (
                <p className="text-base text-[#374151] leading-relaxed">{content.aboutIntro}</p>
              )}
              {content.aboutBackground && (
                <p className="text-sm text-[#4B5563] leading-relaxed">{content.aboutBackground}</p>
              )}
              <div className="pt-1">
                <Link
                  to="/about"
                  className="group inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-[#0C2D6B] bg-white border border-[#0C2D6B] hover:bg-[#EEF3FA] rounded-lg transition-colors"
                >
                  <span>Read Our Story</span>
                  <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                </Link>
              </div>
            </div>
            <div className="lg:col-span-5 flex justify-center lg:justify-end">
              <div className="w-full max-w-[400px] rounded-xl overflow-hidden border border-[#E7E0D8] bg-[#FFF8F1] shadow-sm">
                <img
                  src="/assets/aistudio/image_3908e8ab.png"
                  alt="PRIME HOUSING & PROPERTIES — DTCP Approved Plots in Chengalpattu"
                  loading="lazy"
                  className="w-full h-auto block object-contain"
                />
              </div>
            </div>
          </div>

          {content.whyChooseUs.length > 0 && (
            <div className="pt-12 border-t border-[#E7E0D8]">
              <h3 className="font-display text-2xl font-medium text-[#0C2D6B] mb-8">
                Why Landowners &amp; Buyers Choose Us
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-6">
                {content.whyChooseUs.map((item, idx) => {
                  const Icon = WHY_ICONS[idx % WHY_ICONS.length];
                  return (
                    <div
                      key={item.title}
                      className="p-6 rounded-xl bg-[#FFF8F1] border border-[#E7E0D8]"
                    >
                      <div className="size-11 rounded-lg bg-[#EBF7F5] text-[#0F766E] grid place-items-center mb-4">
                        <Icon className="w-5 h-5" />
                      </div>
                      <h4 className="text-sm font-semibold text-[#0C2D6B] mb-2">{item.title}</h4>
                      <p className="text-xs text-[#4B5563] leading-relaxed">{item.description}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* 6. Architectural Landowner Promotional CTA Banner */}
      <CtaBanner />

      <EnquiryModal property={enquireProperty} onClose={() => setEnquireProperty(null)} />
    </div>
  );
}
