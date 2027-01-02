import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useOutletContext } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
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
import {
  getPublicHeroBanners,
  subscribePublicHeroBanners,
} from '../../services/heroBannerService';
import type {
  CategoryOption,
  HeroBanner,
  LocationOption,
  Project,
  Property,
  WebsiteContent,
} from '../../types/realEstate';
import { useFavourites } from '../../hooks/useBuyerTools';
import { BuyerFaqSection } from '../../components/BuyerFaqSection';
import { CompareProperties } from '../../components/CompareProperties';
import { EnquiryModal } from '../../components/EnquiryModal';
import { FeaturedProjects } from '../../components/FeaturedProjects';
import { HeroSearch } from '../../components/HeroSearch';
import { HeroSplitSection } from '../../components/HeroSplitSection';
import { PropertyCategoryShowcase } from '../../components/PropertyCategoryShowcase';
import { PropertyGrid } from '../../components/PropertyCard';
import type { PublicLayoutOutletContext } from '../../components/PublicLayout';
import { RecentlyViewed } from '../../components/RecentlyViewed';
import { type SearchFiltersState } from '../../components/SearchPanel';
import { CtaBanner, Eyebrow } from '../../components/SectionPrimitives';
import { TrustIndicatorsSection } from '../../components/TrustIndicatorsSection';
import {
  AboutSummarySection,
  HowItWorksSection,
  OurServicesSection,
  SellYourLandSection,
} from '../../components/home/HomeSections';
import {
  FadeIn,
  FadeUp,
  ScrollReveal,
  StaggerContainer,
} from '../../components/home/ScrollMotion';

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
  const outletContext = useOutletContext<PublicLayoutOutletContext | undefined>();
  const [content, setContent] = useState<WebsiteContent>(EMPTY_WEBSITE_CONTENT);
  const [allPublished, setAllPublished] = useState<Property[]>([]);
  const [publishedProjects, setPublishedProjects] = useState<Project[]>([]);
  const [heroBanners, setHeroBanners] = useState<HeroBanner[]>([]);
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
      const [contentRes, pubRes, locsRes, projRes, bannerRes] = await Promise.allSettled([
        getPublicSiteContent(),
        getPublishedProperties({ includeResalePlots: true }),
        getActiveLocations(),
        getPublishedProjects(),
        getPublicHeroBanners(),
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

      if (bannerRes.status === 'fulfilled') {
        setHeroBanners(bannerRes.value);
      }

      setLoading(false);
    };

    loadAll();

    const unsubscribeBanners = subscribePublicHeroBanners((nextBanners) => {
      if (active) setHeroBanners(nextBanners);
    });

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
      unsubscribeBanners();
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

  const heroHeadline = content.heroHeadline || 'Find Land That Builds Your Future.';
  const heroSubheadline =
    content.heroSubheadline ||
    'Discover carefully selected residential plots, investment land, and commercial opportunities across Chennai and surrounding locations.';

  const displayedLatest = useMemo(
    () =>
      [...allPublished]
        .filter((p) => p.status !== 'sold')
        .sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime())
        .slice(0, 8),
    [allPublished]
  );

  const displayedFeatured = useMemo(() => {
    const available = allPublished.filter((p) => p.status !== 'sold');
    const featuredIds = content.featuredPropertyIds;
    if (Array.isArray(featuredIds) && featuredIds.length > 0) {
      const selected = available.filter((p) => featuredIds.includes(p.id) || p.isFeatured);
      if (selected.length > 0) return selected.slice(0, 8);
    }
    const flagged = available.filter((p) => p.isFeatured);
    const source = flagged.length > 0 ? flagged : displayedLatest;
    return source.slice(0, 8);
  }, [allPublished, content.featuredPropertyIds, displayedLatest]);

  const savedProperties = useMemo(
    () => allPublished.filter((p) => favouriteIds.includes(p.id)).slice(0, 8),
    [allPublished, favouriteIds]
  );

  const visiblePropertyGrid = featuredTab === 'saved' ? savedProperties : displayedFeatured;
  const leadProject = publishedProjects[0] || null;

  return (
    <div className="ph-home-motion w-full min-w-0">
      {/* 1. Split Hero Section (Set 1 preserved + entrance sequence) */}
      <HeroSplitSection
        eyebrow={content.tagline || 'Trusted Real Estate & Land Advisory'}
        headline={heroHeadline}
        subheadline={heroSubheadline}
        banners={heroBanners}
        onEnquireNow={() => outletContext?.onEnquireNow?.()}
      />

      {/* 2. Floating Property Search — exact 50:50 overlap across hero & trust bar boundary */}
      <div className="full-width-section bg-[#FFF8F1] relative z-20">
        <div className="page-container">
          <div className="relative h-[88px] sm:h-[78px] lg:h-[74px]">
            <div className="absolute inset-x-0 top-0 -translate-y-1/2 mx-auto w-full md:w-[88%] lg:w-[82%] max-w-[1180px]">
              {/* Opacity-only entrance on inner wrapper so positioning transform is never overridden */}
              <FadeIn immediate duration={480} delay={220}>
                <HeroSearch
                  floating
                  locations={locationOptions}
                  categories={categories}
                  featuredProject={leadProject}
                  onSearch={handleHeroSearch}
                />
              </FadeIn>
            </div>
          </div>
        </div>
      </div>

      {/* 3. Trust Indicators Strip (static 2013, animated counters 700+ & 3) */}
      <TrustIndicatorsSection />

      {/* 4. Browse by Property Category (#FFF8F1) */}
      <PropertyCategoryShowcase properties={allPublished} enableScrollAnimations />

      {/* 5. Featured Approved Projects (split-content reveal for lead project) */}
      <FeaturedProjects
        projects={publishedProjects}
        loading={loading}
        limit={3}
        enableScrollAnimations
        featuredSplit
      />

      {/* 6. Featured Properties (#FFF8F1) */}
      <section className="full-width-section bg-[#FFF8F1] py-16 lg:py-20">
        <div className="page-container">
          <FadeUp duration={550}>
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
          </FadeUp>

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
              skeletonCount={8}
              columns={4}
              onEnquire={setEnquireProperty}
              animateCards
            />
          )}
        </div>
      </section>

      {/* 7. Popular Locations (#FFFFFF) */}
      <section className="full-width-section bg-white border-y border-[#E7E0D8] py-16 lg:py-20">
        <div className="page-container">
          <FadeUp duration={500}>
            <div className="mb-6">
              <Eyebrow className="mb-1.5">Regional Coverage</Eyebrow>
              <h2 className="font-display text-3xl font-medium text-[#0C2D6B] tracking-tight mb-2">
                Popular Locations
              </h2>
              <p className="text-sm text-[#4B5563] leading-relaxed max-w-2xl">
                Explore active plotted layouts and land parcels across key growth corridors.
              </p>
            </div>
          </FadeUp>

          {popularLocations.length === 0 ? (
            <div className="p-5 bg-[#FFF8F1] border border-[#E7E0D8] rounded-xl text-sm text-[#4B5563]">
              Locations will appear as verified listings are published.
            </div>
          ) : (
            <StaggerContainer className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              {popularLocations.map((loc, idx) => (
                <FadeUp key={loc.name} delay={(idx % 4) * 55} duration={450}>
                  <Link
                    to={`/properties?location=${encodeURIComponent(loc.name)}`}
                    className="group flex items-center justify-between gap-3 px-4 py-3.5 rounded-xl bg-[#FFF8F1] border border-[#E7E0D8] hover:bg-white hover:border-[#0C2D6B]/45 hover:-translate-y-0.5 hover:shadow-sm transition-all duration-200"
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
                </FadeUp>
              ))}
            </StaggerContainer>
          )}
        </div>
      </section>

      {/* 8. Recently Viewed (renders only when buyer has valid browsing history) */}
      <RecentlyViewed
        properties={allPublished}
        onEnquire={setEnquireProperty}
        enableScrollAnimations
      />

      {/* 9. Our Services */}
      <OurServicesSection />

      {/* 10. How It Works */}
      <HowItWorksSection />

      {/* 11. About Prime Housing (short intro only — no founder/co-founder profiles) */}
      <AboutSummarySection aboutIntro={content.aboutIntro} />

      {/* 12. Why Choose Us */}
      <section className="full-width-section bg-[#FFF8F1] border-t border-[#E7E0D8] py-16 lg:py-20">
        <div className="page-container">
          <FadeUp duration={550}>
            <div className="max-w-2xl mb-10">
              <Eyebrow className="mb-1.5">Why Choose Us</Eyebrow>
              <h2 className="font-display text-3xl font-medium text-[#0C2D6B] tracking-tight">
                Trusted Guidance Since 2013
              </h2>
              <p className="mt-2 text-sm sm:text-base text-[#4B5563] leading-relaxed">
                Built on transparent documentation, specialized land expertise, and dedicated customer-first support.
              </p>
            </div>
          </FadeUp>

          <StaggerContainer className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {WHY_CHOOSE_FEATURES.map((item, idx) => {
              const Icon = item.icon;
              return (
                <FadeUp key={item.title} delay={idx * 90} duration={500} className="h-full">
                  <div className="h-full p-6 rounded-xl bg-white border border-[#E7E0D8] hover:border-[#0C2D6B]/45 hover:shadow-sm transition-all duration-200">
                    <div className="size-10 rounded-lg bg-[#EBF7F5] text-[#0F766E] grid place-items-center mb-4">
                      <Icon className="w-5 h-5" aria-hidden="true" />
                    </div>
                    <h3 className="text-base font-semibold text-[#0C2D6B] mb-1.5">{item.title}</h3>
                    <p className="text-xs sm:text-sm text-[#4B5563] leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                </FadeUp>
              );
            })}
          </StaggerContainer>
        </div>
      </section>

      {/* 13. Documentation & Approval Verification */}
      <section className="full-width-section bg-white border-t border-[#E7E0D8] py-16 lg:py-20">
        <div className="page-container">
          <div className="p-6 sm:p-8 rounded-2xl bg-[#FFF8F1] border border-[#E7E0D8]">
            <FadeUp duration={500}>
              <div className="flex items-start gap-3 mb-6 max-w-3xl">
                <FileCheck2 className="w-5 h-5 text-[#0F766E] shrink-0 mt-1" aria-hidden="true" />
                <div>
                  <h2 className="font-display text-2xl sm:text-3xl font-medium text-[#0C2D6B]">
                    Documentation &amp; Approval Verification Checklist
                  </h2>
                  <p className="mt-1.5 text-sm text-[#4B5563] leading-relaxed">
                    Key legal and layout records recommended for independent buyer review prior to booking or registration.
                  </p>
                </div>
              </div>
            </FadeUp>

            <StaggerContainer className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {VERIFICATION_GUIDE.map((step, idx) => (
                <FadeUp key={step.title} delay={idx * 90} duration={500} className="h-full">
                  <div className="h-full p-5 rounded-xl bg-white border border-[#E7E0D8]">
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="text-xs font-semibold text-[#0F766E] font-mono">
                        0{idx + 1}
                      </span>
                      <ScrollReveal variant="scale" delay={idx * 90 + 120} duration={400}>
                        <CheckCircle2
                          className="w-4 h-4 text-[#0F766E]"
                          aria-hidden="true"
                        />
                      </ScrollReveal>
                    </div>
                    <h3 className="text-sm font-semibold text-[#0C2D6B]">{step.title}</h3>
                    <p className="mt-1.5 text-xs sm:text-sm text-[#4B5563] leading-relaxed">
                      {step.detail}
                    </p>
                  </div>
                </FadeUp>
              ))}
            </StaggerContainer>
          </div>
        </div>
      </section>

      {/* 14. Sell Your Land Split Banner */}
      <SellYourLandSection />

      {/* 15. Frequently Asked Questions */}
      <BuyerFaqSection enableScrollAnimations />

      {/* 16. Final CTA Banner (Book Site Visit & Contact Our Team) */}
      <CtaBanner
        eyebrow="Plan Your Property Visit"
        title="Ready to take the next step with confidence?"
        description="Schedule a guided site visit to inspect approved layouts firsthand, or connect with our advisory team for property and documentation questions."
        primaryTo="/projects"
        primaryLabel="Book Site Visit"
        secondaryTo="/contact"
        secondaryLabel="Contact Our Team"
        enableScrollAnimations
      />

      <CompareProperties properties={allPublished} />
      <EnquiryModal property={enquireProperty} onClose={() => setEnquireProperty(null)} />
    </div>
  );
}
