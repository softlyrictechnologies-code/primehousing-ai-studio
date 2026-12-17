import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Compass,
  FileCheck2,
  Heart,
  MapPin,
  ShieldCheck,
  Users,
} from 'lucide-react';
import {
  DEFAULT_PROPERTY_CATEGORIES,
  EMPTY_WEBSITE_CONTENT,
  getPublicSiteContent,
} from '../../services/publicSiteContent';
import { getPublishedProperties } from '../../services/propertyService';
import { getActiveLocations } from '../../services/locationService';
import { PROJECTS_UPDATED_EVENT, getPublishedProjects } from '../../services/projectService';
import { ASSET_IMAGES } from '../../assets/media';
import type {
  CategoryOption,
  LocationOption,
  Project,
  Property,
  WebsiteContent,
} from '../../types/realEstate';
import { useFavourites } from '../../hooks/useBuyerTools';
import { BuyerFaqSection } from '../../components/BuyerFaqSection';
import { CompareProperties } from '../../components/CompareProperties';
import { EMICalculator } from '../../components/EMICalculator';
import { EnquiryModal } from '../../components/EnquiryModal';
import { FeaturedProjects } from '../../components/FeaturedProjects';
import { HeroSearch } from '../../components/HeroSearch';
import { PropertyCategoryShowcase } from '../../components/PropertyCategoryShowcase';
import { PropertyGrid } from '../../components/PropertyCard';
import { RecentlyViewed } from '../../components/RecentlyViewed';
import { ResilientImage } from '../../components/ResilientImage';
import { type SearchFiltersState } from '../../components/SearchPanel';
import { CtaBanner, Eyebrow } from '../../components/SectionPrimitives';
import { TestimonialsSection } from '../../components/TestimonialsSection';

const WHY_CHOOSE_FEATURES = [
  {
    icon: ShieldCheck,
    title: 'Experience Since 2013',
    description:
      'Over a decade of trusted advisory with clear Patta, EC, and DTCP/CMDA layout approvals.',
  },
  {
    icon: Users,
    title: '700+ Satisfied Clients',
    description:
      'Long-term customer relationships built through ethical practices and transparent dealings.',
  },
  {
    icon: Compass,
    title: 'Specialized Expertise',
    description:
      'Dedicated focus on Land Aggregation, Layout Development, and Resale Plot Buying & Selling.',
  },
  {
    icon: MapPin,
    title: 'Customer-First Service',
    description:
      'Escorted site visits, documentation verification, and end-to-end registration guidance.',
  },
] as const;

const VERIFICATION_GUIDE = [
  {
    title: 'DTCP / CMDA Layout Approval',
    detail: 'Verify sanctioned layout plan numbers, road widths, and OSR reservations prior to booking.',
  },
  {
    title: 'Parent Deed & EC Chain',
    detail: 'Review parent title deeds and Encumbrance Certificate history with complete document access.',
  },
  {
    title: 'Patta, Chitta & Survey Sketch',
    detail: 'Cross-check FMB sketch, survey subdivision numbers, and patta details on-site and digitally.',
  },
] as const;

export function HomePage() {
  const navigate = useNavigate();
  const [content, setContent] = useState<WebsiteContent>(EMPTY_WEBSITE_CONTENT);
  const [allPublished, setAllPublished] = useState<Property[]>([]);
  const [publishedProjects, setPublishedProjects] = useState<Project[]>([]);
  const [locations, setLocations] = useState<LocationOption[]>([]);
  const [categories, setCategories] = useState<CategoryOption[]>(DEFAULT_PROPERTY_CATEGORIES);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [enquireProperty, setEnquireProperty] = useState<Property | null>(null);
  const [featuredTab, setFeaturedTab] = useState<'all' | 'saved'>('all');

  const { favouriteIds } = useFavourites();

  useEffect(() => {
    document.title = 'PRIME HOUSING & PROPERTIES | Your Trusted Real Estate Partner';
  }, [content.companyName]);

  useEffect(() => {
    let active = true;
    const loadAll = async () => {
      const [contentRes, pubRes, locsRes, projRes] = await Promise.allSettled([
        getPublicSiteContent(),
        getPublishedProperties(),
        getActiveLocations(),
        getPublishedProjects(),
      ]);

      if (!active) return;

      if (contentRes.status === 'fulfilled') {
        const wc = contentRes.value;
        setContent(wc);
        const cats =
          Array.isArray(wc.propertyCategories) && wc.propertyCategories.length > 0
            ? wc.propertyCategories.filter((c) => c && c.active !== false)
            : DEFAULT_PROPERTY_CATEGORIES;
        setCategories(cats.length > 0 ? cats : DEFAULT_PROPERTY_CATEGORIES);
      } else {
        console.error('[HomePage:websiteContent]', contentRes.reason);
      }

      if (pubRes.status === 'fulfilled') {
        setAllPublished(pubRes.value);
      } else {
        setLoadError(
          pubRes.reason instanceof Error
            ? pubRes.reason.message
            : 'Unable to load listings from Firebase.'
        );
      }

      if (locsRes.status === 'fulfilled') {
        setLocations(locsRes.value);
      }

      if (projRes.status === 'fulfilled') {
        setPublishedProjects(projRes.value);
      }

      setLoading(false);
    };

    loadAll();

    const refreshProjects = () => {
      getPublishedProjects()
        .then((list) => {
          if (active) setPublishedProjects(list);
        })
        .catch(() => {});
    };
    window.addEventListener(PROJECTS_UPDATED_EVENT, refreshProjects);

    return () => {
      active = false;
      window.removeEventListener(PROJECTS_UPDATED_EVENT, refreshProjects);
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
    'Discover verified residential plots, villas, apartments, and plotted projects across Tamil Nadu.';

  const displayedLatest = useMemo(
    () =>
      [...allPublished]
        .filter((p) => p.status !== 'sold')
        .sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime())
        .slice(0, 4),
    [allPublished]
  );

  const displayedFeatured = useMemo(() => {
    const available = allPublished.filter((p) => p.status !== 'sold');
    const featuredIds = content.featuredPropertyIds;
    if (Array.isArray(featuredIds) && featuredIds.length > 0) {
      const selected = available.filter((p) => featuredIds.includes(p.id) || p.isFeatured);
      if (selected.length > 0) return selected.slice(0, 4);
    }
    const flagged = available.filter((p) => p.isFeatured);
    const source = flagged.length > 0 ? flagged : displayedLatest;
    return source.slice(0, 4);
  }, [allPublished, content.featuredPropertyIds, displayedLatest]);

  const savedProperties = useMemo(
    () => allPublished.filter((p) => favouriteIds.includes(p.id)).slice(0, 4),
    [allPublished, favouriteIds]
  );

  const visiblePropertyGrid = featuredTab === 'saved' ? savedProperties : displayedFeatured;
  const leadProject = publishedProjects[0] || null;
  const defaultEmiPrice = displayedFeatured[0]?.price || allPublished[0]?.price || 2500000;

  return (
    <div className="w-full min-w-0">
      {/* 1. Hero Section + Integrated Search Bar */}
      <section className="full-width-section on-dark relative bg-[#071A40] text-white overflow-hidden">
        <div className="absolute inset-0">
          <ResilientImage
            src={ASSET_IMAGES.heroEstateImg}
            alt="Panoramic landscape view of plotted residential estate"
            loading="eager"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#071A40]/92 via-[#0C2D6B]/78 to-[#0C2D6B]/55" />
        </div>

        <div className="page-container relative pt-14 pb-12 sm:pt-18 sm:pb-16 lg:pt-22 lg:pb-20">
          <div className="max-w-3xl mb-8 animate-fade-up">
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
                <span>Submit Land</span>
              </Link>
            </div>
          </div>

          <div className="animate-fade-up">
            <HeroSearch
              locations={locationOptions}
              categories={categories}
              featuredProject={leadProject}
              onSearch={handleHeroSearch}
            />
          </div>

          <div className="mt-7 grid grid-cols-2 lg:grid-cols-4 gap-3 animate-fade-up">
            {[
              { title: 'DTCP & CMDA Approved', detail: 'Sanctioned layout compliance' },
              { title: 'Verified Patta & EC Chain', detail: 'Parent deed due diligence' },
              { title: 'Escorted Site Visits', detail: 'Guided boundary inspections' },
              { title: 'Chengalpattu & Chennai', detail: 'High-growth residential corridors' },
            ].map((item) => (
              <div
                key={item.title}
                className="px-4 py-3 rounded-xl bg-white/10 backdrop-blur-sm border border-white/15"
              >
                <p className="text-xs sm:text-sm font-semibold text-white">{item.title}</p>
                <p className="mt-0.5 text-[11px] sm:text-xs text-[#CBD5E1]">{item.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 2. Property Verticals Showcase (#FFF8F1) */}
      <PropertyCategoryShowcase properties={allPublished} />

      {/* 3. Featured Projects Showcase (#FFFFFF) */}
      <FeaturedProjects projects={publishedProjects} loading={loading} limit={3} />

      {/* 3. Featured Properties (#FFF8F1) */}
      <section className="full-width-section bg-[#FFF8F1] py-16 lg:py-20">
        <div className="page-container">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div className="max-w-2xl">
              <Eyebrow>Curated Portfolio</Eyebrow>
              <h2 className="mt-2 font-display text-3xl font-medium tracking-tight text-[#0C2D6B]">
                Featured Properties
              </h2>
              <p className="mt-2 text-sm sm:text-base text-[#4B5563] leading-relaxed">
                Selected residential plots, villas, apartments, and commercial parcels vetted for clear titles and growth potential.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <div className="inline-flex p-1 rounded-lg bg-white border border-[#E7E0D8]">
                <button
                  type="button"
                  onClick={() => setFeaturedTab('all')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                    featuredTab === 'all' ? 'bg-[#0C2D6B] text-white' : 'text-[#4B5563] hover:text-[#0C2D6B]'
                  }`}
                >
                  Featured
                </button>
                <button
                  type="button"
                  onClick={() => setFeaturedTab('saved')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                    featuredTab === 'saved' ? 'bg-[#0C2D6B] text-white' : 'text-[#4B5563] hover:text-[#0C2D6B]'
                  }`}
                >
                  <Heart className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Saved ({savedProperties.length})</span>
                </button>
              </div>
              <Link
                to="/properties"
                className="group inline-flex items-center gap-1.5 text-sm font-medium text-[#0F766E] hover:underline whitespace-nowrap"
              >
                <span>View all properties</span>
                <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5" />
              </Link>
            </div>
          </div>

          {loadError ? (
            <div className="p-6 bg-red-50 border border-red-200 rounded-xl text-center text-sm text-red-700">
              {loadError}
            </div>
          ) : !loading && visiblePropertyGrid.length === 0 ? (
            <div className="p-10 bg-white border border-[#E7E0D8] rounded-xl text-center text-sm text-[#4B5563]">
              {featuredTab === 'saved' ? (
                <>
                  You haven&apos;t shortlisted any properties yet. Click the heart icon on any listing to save it here.
                </>
              ) : (
                <>
                  New verified listings are being added.{' '}
                  <Link to="/properties" className="font-semibold text-[#0C2D6B] underline">
                    Browse full catalogue
                  </Link>
                </>
              )}
            </div>
          ) : (
            <PropertyGrid
              properties={visiblePropertyGrid}
              loading={loading}
              skeletonCount={4}
              columns={4}
              onEnquire={setEnquireProperty}
            />
          )}
        </div>
      </section>

      {/* 4. Regional Coverage (#FFFFFF) */}
      <section className="full-width-section bg-white border-y border-[#E7E0D8] py-16 lg:py-20">
        <div className="page-container">
          <div className="mb-6">
            <Eyebrow className="mb-1.5">Regional Coverage</Eyebrow>
            <h2 className="font-display text-3xl font-medium text-[#0C2D6B] tracking-tight mb-2">
              Popular Locations
            </h2>
            <p className="text-sm text-[#4B5563] leading-relaxed max-w-2xl">
              Explore active plotted layouts and land parcels across key growth corridors.
            </p>
          </div>

          {popularLocations.length === 0 ? (
            <div className="p-5 bg-[#FFF8F1] border border-[#E7E0D8] rounded-xl text-sm text-[#4B5563]">
              Locations will appear as verified listings are published.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              {popularLocations.map((loc) => (
                <Link
                  key={loc.name}
                  to={`/properties?location=${encodeURIComponent(loc.name)}`}
                  className="group flex items-center justify-between gap-3 px-4 py-3.5 rounded-xl bg-[#FFF8F1] border border-[#E7E0D8] hover:bg-white hover:border-[#0C2D6B]/45 transition-colors"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <MapPin className="w-4 h-4 text-[#0F766E] shrink-0" aria-hidden="true" />
                    <span className="text-sm font-medium text-[#1F2937] group-hover:text-[#0C2D6B] truncate">
                      {loc.name}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {loc.count > 0 && (
                      <span className="text-xs font-medium text-[#0F766E] bg-[#EBF7F5] px-2 py-0.5 rounded-full tabular-nums">
                        {loc.count}
                      </span>
                    )}
                    <ArrowRight className="w-3.5 h-3.5 text-[#4B5563] group-hover:text-[#0C2D6B] transition-transform group-hover:translate-x-0.5" />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 5. Buyer Planning Tool — EMI Calculator (#FFF8F1) */}
      <section className="full-width-section bg-[#FFF8F1] border-t border-[#E7E0D8] py-16 lg:py-20">
        <div className="page-container space-y-8">
          <EMICalculator initialPrice={defaultEmiPrice} />
        </div>
      </section>

      {/* 6. Recently Viewed (renders only when buyer has viewed listings) */}
      <RecentlyViewed properties={allPublished} onEnquire={setEnquireProperty} />

      {/* 7. About, Leadership, Why Choose Us & Approval Verification Guide (#FFFFFF) */}
      <section className="full-width-section bg-white border-t border-[#E7E0D8] py-16 lg:py-20">
        <div className="page-container space-y-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            <div className="lg:col-span-5 flex justify-center lg:justify-start">
              <div className="w-full max-w-[380px] rounded-2xl overflow-hidden border border-[#E7E0D8] bg-[#FFF8F1] shadow-sm">
                <div className="aspect-[4/4] bg-[#EEF3FA]">
                  <ResilientImage
                    src={ASSET_IMAGES.founderSenthilkumar}
                    alt="Mr. M. Senthil Kumar (B.Tech) — Co-Founder, PRIME HOUSING & PROPERTIES"
                    className="w-full h-full object-cover object-top"
                  />
                </div>
                <div className="px-5 py-4 border-t border-[#E7E0D8] bg-[#FFF8F1] space-y-2">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="font-display text-base font-medium text-[#0C2D6B]">
                        Mr. M. Senthil Kumar (B.Tech)
                      </p>
                      <p className="font-display text-sm font-medium text-[#0C2D6B]">
                        &amp; Mr. M. Thomas (MBA)
                      </p>
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-[#0F766E] mt-0.5">
                        Founders · Est. 2013
                      </p>
                    </div>
                    <Link
                      to="/about"
                      className="text-xs font-semibold text-[#0C2D6B] hover:text-[#F47C1C] transition-colors whitespace-nowrap shrink-0"
                    >
                      Our Story →
                    </Link>
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 space-y-4">
              <Eyebrow>About Prime Housing &amp; Properties · Est. 2013</Eyebrow>
              <h2 className="font-display text-3xl sm:text-4xl font-medium text-[#0C2D6B] tracking-tight text-balance">
                Building Trust. Creating Value. Shaping Your Future.
              </h2>
              <p className="text-sm sm:text-base text-[#374151] leading-relaxed">
                {content.aboutIntro ||
                  'Established in 2013 and founded by Mr. M. Senthil Kumar (B.Tech) and Mr. M. Thomas (MBA), Prime Housing and Properties specializes in Land Aggregation, Layout Development, and Resale Plot Buying and Selling—having served 700+ satisfied clients with transparent transactions.'}
              </p>
              <p className="text-sm text-[#4B5563] leading-relaxed">
                We understand that owning land is more than just a purchase; it represents a dream, a valuable investment, and a foundation for the future.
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
                    <Icon className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <h3 className="text-base font-semibold text-[#0C2D6B] mb-1.5">{item.title}</h3>
                  <p className="text-xs sm:text-sm text-[#4B5563] leading-relaxed">
                    {item.description}
                  </p>
                </div>
              );
            })}
          </div>

          <div className="p-6 sm:p-8 rounded-2xl bg-[#FFF8F1] border border-[#E7E0D8]">
            <div className="flex items-center gap-2.5 mb-5">
              <FileCheck2 className="w-5 h-5 text-[#0F766E]" aria-hidden="true" />
              <h3 className="font-display text-xl sm:text-2xl font-medium text-[#0C2D6B]">
                Our Documentation &amp; Approval Verification Checklist
              </h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {VERIFICATION_GUIDE.map((step, idx) => (
                <div key={step.title} className="p-5 rounded-xl bg-white border border-[#E7E0D8]">
                  <span className="font-mono text-xs font-semibold text-[#0F766E]">
                    0{idx + 1}
                  </span>
                  <h4 className="mt-1 text-sm font-semibold text-[#0C2D6B]">{step.title}</h4>
                  <p className="mt-1.5 text-xs sm:text-sm text-[#4B5563] leading-relaxed">
                    {step.detail}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 8. Buyer Guide & Investment FAQs (#FFF8F1) */}
      <BuyerFaqSection />

      {/* 9. Real CMS Testimonials (hidden cleanly unless published testimonials exist) */}
      <TestimonialsSection testimonials={content.testimonials} />

      {/* 10. Landowner CTA Banner (#0C2D6B) */}
      <CtaBanner />

      <CompareProperties properties={allPublished} />
      <EnquiryModal property={enquireProperty} onClose={() => setEnquireProperty(null)} />
    </div>
  );
}
