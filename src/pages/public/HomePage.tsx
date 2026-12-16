import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  Briefcase,
  Building,
  Building2,
  ChevronDown,
  Home,
  MapPin,
  PlayCircle,
  Sprout,
  TrendingUp,
  Users,
} from 'lucide-react';
import {
  DEFAULT_PROPERTY_CATEGORIES,
  EMPTY_WEBSITE_CONTENT,
  getPublicCategories,
  getPublicSiteContent,
} from '../../services/publicSiteContent';
import { getFeaturedProperties, getLatestProperties, getPublishedProperties } from '../../services/propertyService';
import { getActiveLocations } from '../../services/locationService';
import { PROJECTS_UPDATED_EVENT, getPublishedProjects } from '../../services/projectService';
import { ASSET_IMAGES } from '../../assets/media';
import type { CategoryOption, LocationOption, Project, Property, WebsiteContent } from '../../types/realEstate';
import { PropertyGrid } from '../../components/PropertyCard';
import { EnquiryModal } from '../../components/EnquiryModal';
import { Modal } from '../../components/Modal';
import { ResilientImage } from '../../components/ResilientImage';
import { CtaBanner, Eyebrow, SectionHeading } from '../../components/SectionPrimitives';
import { SearchPanel, type SearchFiltersState } from '../../components/SearchPanel';

const CATEGORY_CARDS = [
  {
    title: 'Residential Plots',
    filterType: 'Residential Plots',
    image: ASSET_IMAGES.catResidentialPlots,
    icon: Home,
  },
  {
    title: 'Villas',
    filterType: 'Villa',
    image: ASSET_IMAGES.propertyVilla,
    icon: Building,
  },
  {
    title: 'Apartments',
    filterType: 'Apartment',
    image: ASSET_IMAGES.catApartments,
    icon: Building2,
  },
  {
    title: 'Agricultural Land',
    filterType: 'Agricultural Land',
    image: ASSET_IMAGES.propertyAgricultural,
    icon: Sprout,
  },
  {
    title: 'Commercial Properties',
    filterType: 'Commercial Plot',
    image: ASSET_IMAGES.propertyCommercial,
    icon: Briefcase,
  },
  {
    title: 'Investment Properties',
    filterType: 'Investment',
    image: ASSET_IMAGES.catInvestmentPlots,
    icon: TrendingUp,
  },
] as const;

const BUYER_REASONS = [
  {
    num: '01',
    title: 'Clear Titles & Approvals',
    description: 'Patta, EC, and DTCP/CMDA layout approvals are reviewed and shared transparently before commitment.',
  },
  {
    num: '02',
    title: 'Prime Growth Locations',
    description: 'Plots selected along key highways and developing corridors across Chennai and Chengalpattu.',
  },
  {
    num: '03',
    title: 'Fair, Transparent Pricing',
    description: 'Clear per-sq-ft and total property pricing upfront with zero unexpected hidden surcharges.',
  },
  {
    num: '04',
    title: 'Guided Site Visits',
    description: 'Schedule escorted on-site inspections to verify roads, boundaries, and surroundings first-hand.',
  },
  {
    num: '05',
    title: 'Loan & Registration Support',
    description: 'Step-by-step coordination for document verification, bank plot loans, and registration.',
  },
  {
    num: '06',
    title: 'Dedicated Advisory Team',
    description: 'From your first enquiry to final registration, our team guides every family personally.',
  },
] as const;

const BUYING_STEPS = [
  {
    step: '01',
    title: 'Enquire',
    description: 'Call, WhatsApp, or submit an enquiry online to receive verified layout details.',
  },
  {
    step: '02',
    title: 'Visit the Site',
    description: 'Walk the layout with our team and inspect road access, boundaries, and locality.',
  },
  {
    step: '03',
    title: 'Select Your Plot',
    description: 'Compare available sizes, facing, and pricing to pick the right parcel for your goals.',
  },
  {
    step: '04',
    title: 'Verify & Register',
    description: 'Complete legal verification, loan assistance if needed, and smooth registration.',
  },
] as const;

const HOME_FAQS = [
  {
    q: 'Are your plotted layouts DTCP or CMDA approved?',
    a: 'Approval details for each project and resale parcel are clearly stated on its listing page, and supporting approval copies are shared during enquiry and site visits.',
  },
  {
    q: 'Can I arrange a site visit before deciding?',
    a: 'Yes. You can call us directly, message on WhatsApp, or submit an enquiry on any property or project page to schedule a guided site visit.',
  },
  {
    q: 'Do you assist with documentation and bank loans?',
    a: 'Yes. Our advisory team guides buyers through title document checks, home or plot loan paperwork with partner banks, and final registration.',
  },
  {
    q: 'Can I list my residential plot or land through Prime Housing?',
    a: 'Yes. Use the Sell Your Plots form to share your parcel location, size, and photos privately with our verification desk.',
  },
] as const;

export function HomePage() {
  const navigate = useNavigate();
  const [content, setContent] = useState<WebsiteContent>(EMPTY_WEBSITE_CONTENT);
  const [allPublished, setAllPublished] = useState<Property[]>([]);
  const [featured, setFeatured] = useState<Property[]>([]);
  const [latest, setLatest] = useState<Property[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [locations, setLocations] = useState<LocationOption[]>([]);
  const [categories, setCategories] = useState<CategoryOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [enquireProperty, setEnquireProperty] = useState<Property | null>(null);
  const [visionModalOpen, setVisionModalOpen] = useState(false);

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

      const [pubRes, featRes, latRes, locsRes, catsRes, projRes] = await Promise.allSettled([
        getPublishedProperties(),
        getFeaturedProperties(wc.featuredPropertyIds),
        getLatestProperties(6),
        getActiveLocations(),
        getPublicCategories(),
        getPublishedProjects(),
      ]);

      if (!active) return;

      if (pubRes.status === 'fulfilled') setAllPublished(pubRes.value);
      if (featRes.status === 'fulfilled') setFeatured(featRes.value);
      if (latRes.status === 'fulfilled') setLatest(latRes.value);
      if (locsRes.status === 'fulfilled') setLocations(locsRes.value);
      if (catsRes.status === 'fulfilled') setCategories(catsRes.value);
      else setCategories(DEFAULT_PROPERTY_CATEGORIES);
      if (projRes.status === 'fulfilled') setProjects(projRes.value);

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

    const reloadProjects = () => {
      getPublishedProjects()
        .then((list) => {
          if (active) setProjects(list);
        })
        .catch((err) => {
          console.error('[HomePage:reloadProjects]', err);
        });
    };
    window.addEventListener(PROJECTS_UPDATED_EVENT, reloadProjects);

    return () => {
      active = false;
      window.removeEventListener(PROJECTS_UPDATED_EVENT, reloadProjects);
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
    'Discover residential plots, villas, apartments and investment opportunities across Chennai, Chengalpattu and surrounding growth corridors.';

  const displayedFeatured = useMemo(() => {
    const source = featured.length > 0 ? featured : latest;
    return source.slice(0, 3);
  }, [featured, latest]);

  return (
    <div className="w-full min-w-0">
      {/* 1. Full-Bleed Sunset Hero + Anchored Search Bar */}
      <section className="full-width-section on-dark relative bg-[#071A40] text-white overflow-hidden">
        <div className="absolute inset-0">
          <ResilientImage
            src={ASSET_IMAGES.heroPlotsSunset}
            alt="Aerial golden hour view of residential plotted layout"
            loading="eager"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#071A40]/92 via-[#0A1F4D]/72 to-[#071A40]/30" />
        </div>

        <div className="page-container relative pt-14 pb-12 sm:pt-20 sm:pb-14 lg:pt-24 lg:pb-16">
          <div className="max-w-3xl mb-10 animate-fade-up">
            <Eyebrow dark className="mb-3">
              WELCOME TO {content.companyName || 'PRIME HOUSING & PROPERTIES'}
            </Eyebrow>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.5rem] font-extrabold text-white tracking-tight leading-[1.08] text-balance mb-4">
              {heroHeadline}
            </h1>
            <p className="text-base sm:text-lg text-[#E2E8F0] leading-relaxed max-w-2xl mb-7">
              {heroSubheadline}
            </p>
            <div className="flex flex-wrap items-center gap-3.5">
              <Link
                to="/properties"
                className="group inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#E05E08] hover:bg-[#C64F03] active:scale-[0.98] rounded-xl shadow-lg shadow-black/25 transition-all"
              >
                <span>Explore Properties</span>
                <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5" />
              </Link>
              <Link
                to="/submit-land"
                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#071A40]/55 hover:bg-[#071A40]/80 border border-white/45 backdrop-blur-sm active:scale-[0.98] rounded-xl transition-all"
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

      {/* 2. Meet Our Founder Section */}
      <section className="full-width-section bg-[#FAF6F2] py-16 lg:py-24">
        <div className="page-container grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
          {/* Portrait with warm orange accent offset */}
          <div className="lg:col-span-5 flex justify-center">
            <div className="relative w-full max-w-[380px]">
              <div
                aria-hidden="true"
                className="absolute -left-3.5 top-8 bottom-8 w-1/2 rounded-3xl bg-[#F47C1C]"
              />
              <div
                aria-hidden="true"
                className="absolute -right-3 -bottom-3 h-2/5 w-2/5 rounded-3xl border-2 border-[#8A0257]/30"
              />
              <div className="relative rounded-3xl overflow-hidden bg-white border border-[#E7E0D8] shadow-[0_24px_50px_-15px_rgba(12,45,107,0.2)]">
                <ResilientImage
                  src={ASSET_IMAGES.founderSenthilkumar}
                  alt="Mr. Senthilkumar — Founder and Managing Director of PRIME HOUSING & PROPERTIES"
                  loading="eager"
                  className="w-full aspect-[1/1] object-cover object-top block"
                />
              </div>
            </div>
          </div>

          {/* Founder Editorial Details */}
          <div className="lg:col-span-7 space-y-5">
            <div>
              <Eyebrow className="mb-2">MEET OUR FOUNDER</Eyebrow>
              <h2 className="font-display text-3xl sm:text-[2.6rem] font-extrabold text-[#8A0257] tracking-tight leading-[1.1]">
                Mr. Senthilkumar
              </h2>
              <p className="mt-1.5 text-base font-bold text-[#111827]">
                Founder &amp; Managing Director
              </p>
            </div>

            <p className="text-base text-[#374151] leading-relaxed max-w-2xl">
              The driving force behind Prime Housing &amp; Properties, Mr. Senthilkumar established
              the company with a clear vision — to make trusted and transparent property
              opportunities accessible to everyone. With a strong focus on customer satisfaction
              and long-term value, he leads the team in helping people find the right land and
              property for their needs.
            </p>

            {/* 3 Inline Value Highlights */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 pb-1">
              <div className="flex items-center gap-3">
                <span className="size-10 rounded-xl bg-white border border-[#E7E0D8] text-[#E05E08] grid place-items-center shrink-0">
                  <Award className="w-5 h-5" />
                </span>
                <span className="text-sm font-bold text-[#111827] leading-snug">
                  Trusted Guidance
                </span>
              </div>
              <div className="flex items-center gap-3">
                <span className="size-10 rounded-xl bg-white border border-[#E7E0D8] text-[#E05E08] grid place-items-center shrink-0">
                  <Users className="w-5 h-5" />
                </span>
                <span className="text-sm font-bold text-[#111827] leading-snug">
                  Customer-First Approach
                </span>
              </div>
              <div className="flex items-center gap-3">
                <span className="size-10 rounded-xl bg-white border border-[#E7E0D8] text-[#E05E08] grid place-items-center shrink-0">
                  <TrendingUp className="w-5 h-5" />
                </span>
                <span className="text-sm font-bold text-[#111827] leading-snug">
                  Long-Term Value
                </span>
              </div>
            </div>

            <div className="pt-2 flex flex-wrap items-center gap-3.5">
              <Link
                to="/about"
                className="group inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#8A0257] hover:bg-[#6F0146] active:scale-[0.98] rounded-xl transition-all"
              >
                <span>About Our Company</span>
                <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5" />
              </Link>
              <button
                type="button"
                onClick={() => setVisionModalOpen(true)}
                className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-[#8A0257] bg-white border border-[#8A0257]/35 hover:bg-[#FDF2F8] active:scale-[0.98] rounded-xl transition-all cursor-pointer"
              >
                <PlayCircle className="w-4 h-4" />
                <span>Our Vision &amp; Promise</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Property Categories Grid */}
      <section className="full-width-section bg-white border-y border-[#E7E0D8] py-16 lg:py-20">
        <div className="page-container">
          <SectionHeading
            centered
            eyebrow="EXPLORE OUR OFFERINGS"
            title="Property Categories"
            description="Discover a wide range of property options to match your needs and investment goals."
          />

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 sm:gap-5">
            {CATEGORY_CARDS.map((cat) => {
              const Icon = cat.icon;
              return (
                <Link
                  key={cat.title}
                  to={`/properties?type=${encodeURIComponent(cat.filterType)}`}
                  className="group flex flex-col rounded-2xl bg-[#FAF6F2] border border-[#EDE6DE] overflow-hidden hover:border-[#8A0257]/45 hover:-translate-y-1 hover:shadow-[0_14px_30px_-14px_rgba(138,2,87,0.22)] transition-all duration-200"
                >
                  <div className="h-28 sm:h-32 w-full overflow-hidden bg-[#EEF3FA]">
                    <ResilientImage
                      src={cat.image}
                      alt={cat.title}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  </div>
                  <div className="relative z-10 -mt-6 mx-auto size-11 rounded-full bg-white border border-[#EDE6DE] shadow-sm grid place-items-center text-[#1F2937] group-hover:text-[#8A0257] transition-colors">
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="px-3 pt-2.5 pb-4 text-center flex-1 flex items-center justify-center">
                    <span className="text-sm font-bold text-[#111827] group-hover:text-[#8A0257] transition-colors leading-snug">
                      {cat.title}
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. Featured Properties Showcase */}
      <section className="full-width-section bg-[#FAF6F2] py-16 lg:py-20">
        <div className="page-container">
          <SectionHeading
            eyebrow="HANDPICKED FOR YOU"
            title="Featured Properties"
            description="Explore our selected properties offering great value and prime locations."
            action={{ label: 'View All Properties', to: '/properties' }}
          />

          {loadError ? (
            <div className="p-6 bg-red-50 border border-red-200 rounded-2xl text-center text-sm text-red-700">
              {loadError}
            </div>
          ) : !loading && displayedFeatured.length === 0 ? (
            <div className="p-10 bg-white border border-[#E7E0D8] rounded-2xl text-center text-sm text-[#4B5563]">
              New verified listings are being added.{' '}
              <Link to="/properties" className="font-semibold text-[#8A0257] underline">
                Browse full catalogue
              </Link>
            </div>
          ) : (
            <PropertyGrid
              properties={displayedFeatured}
              loading={loading}
              skeletonCount={3}
              columns={3}
              showEnquireButton={false}
              onEnquire={setEnquireProperty}
            />
          )}
        </div>
      </section>

      {/* 5. Approved Layouts & Developments (inspired by osbp-web) */}
      {projects.length > 0 && (
        <section className="full-width-section bg-white border-y border-[#E7E0D8] py-16 lg:py-20">
          <div className="page-container">
            <SectionHeading
              eyebrow="OUR DEVELOPMENTS"
              title="Layouts Designed for Tomorrow"
              description="Explore our approved residential layouts with clear roads, legal documentation, and ready-to-build infrastructure."
              action={{ label: 'Browse Resale & All Listings', to: '/properties' }}
            />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {projects.slice(0, 4).map((project) => {
                const coverImg =
                  project.images?.entranceImage?.url ||
                  project.images?.heroImage?.url ||
                  ASSET_IMAGES.heroPlotsSunset;
                return (
                  <Link
                    key={project.id}
                    to={`/projects/${project.slug}`}
                    className="group relative isolate flex overflow-hidden rounded-3xl bg-[#071A40] text-white shadow-lg aspect-[16/10]"
                  >
                    <ResilientImage
                      src={coverImg}
                      alt={project.name}
                      className="absolute inset-0 -z-20 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 -z-10 bg-gradient-to-t from-[#071A40]/95 via-[#071A40]/45 to-transparent"
                    />
                    <div className="absolute top-4 left-4 flex flex-wrap gap-2">
                      {project.approvalType && (
                        <span className="rounded-full bg-white/95 px-3 py-1 text-xs font-semibold text-[#0F766E]">
                          {project.approvalType}
                        </span>
                      )}
                      {project.propertyType && (
                        <span className="rounded-full border border-white/35 bg-black/35 px-3 py-1 text-xs font-semibold text-white backdrop-blur-sm">
                          {project.propertyType}
                        </span>
                      )}
                    </div>
                    <div className="mt-auto flex w-full items-end justify-between gap-4 p-6 sm:p-8">
                      <div className="space-y-1.5 min-w-0">
                        <h3 className="font-display text-2xl sm:text-3xl font-bold text-white truncate">
                          {project.name}
                        </h3>
                        <p className="flex items-center gap-1.5 text-sm text-white/85 truncate">
                          <MapPin className="w-4 h-4 text-[#F47C1C] shrink-0" />
                          <span className="truncate">{project.location}</span>
                        </p>
                      </div>
                      <span
                        aria-hidden="true"
                        className="grid size-12 shrink-0 place-items-center rounded-full bg-[#E05E08] text-white transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                      >
                        <ArrowRight className="w-5 h-5" />
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* 6. Simple Buying Process (Dark Showcase Band inspired by osbp-web) */}
      <section className="full-width-section on-dark relative overflow-hidden bg-[#091836] text-white py-16 lg:py-20">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-32 -left-24 size-96 rounded-full bg-[#8A0257]/20 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-32 -right-24 size-96 rounded-full bg-[#F47C1C]/15 blur-3xl"
        />
        <div className="page-container relative">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <Eyebrow dark centered>
              HOW IT WORKS
            </Eyebrow>
            <h2 className="mt-2 font-display text-3xl sm:text-4xl font-bold tracking-tight text-white">
              Our Simple Buying <span className="text-[#F47C1C]">Process</span>
            </h2>
            <p className="mt-3 text-sm sm:text-base text-[#CBD5E1] leading-relaxed">
              A clear, transparent path from your first enquiry to legal registration.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {BUYING_STEPS.map((item) => (
              <div
                key={item.step}
                className="rounded-2xl border border-white/10 bg-white/[0.04] p-6 transition-colors hover:border-[#F47C1C]/50 hover:bg-white/[0.07]"
              >
                <span className="inline-block font-display text-3xl font-extrabold text-[#F47C1C] tabular-nums mb-4">
                  {item.step}
                </span>
                <h3 className="text-lg font-bold text-white mb-2">{item.title}</h3>
                <p className="text-sm text-[#CBD5E1] leading-relaxed">{item.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 7. Six Reasons Families Choose Us + FAQ */}
      <section className="full-width-section bg-white border-b border-[#E7E0D8] py-16 lg:py-20">
        <div className="page-container space-y-16">
          <div>
            <SectionHeading
              centered
              eyebrow="WHY CHOOSE US"
              title="Six Reasons Families Choose Prime Housing"
              description="What you can expect from our advisory team from the first call through registration."
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {BUYER_REASONS.map((reason) => (
                <div
                  key={reason.num}
                  className="p-6 rounded-2xl bg-[#FAF6F2] border border-[#EDE6DE] hover:border-[#8A0257]/35 transition-colors"
                >
                  <span className="font-mono text-xs font-bold text-[#8A0257] tabular-nums">
                    {reason.num}
                  </span>
                  <h3 className="mt-2 text-lg font-bold text-[#111827]">{reason.title}</h3>
                  <p className="mt-2 text-sm text-[#4B5563] leading-relaxed">
                    {reason.description}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 pt-4 border-t border-[#E7E0D8]">
            <div className="lg:col-span-5">
              <Eyebrow className="mb-2">FAQ</Eyebrow>
              <h2 className="font-display text-3xl font-bold text-[#111827] tracking-tight text-balance">
                Quick, Clear Answers to Your Questions
              </h2>
              <p className="mt-3 text-sm sm:text-base text-[#4B5563] leading-relaxed">
                Have specific questions about layout approvals, plot sizes, or selling your land?
                Our team is ready to help.
              </p>
              <Link
                to="/contact"
                className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#8A0257] hover:bg-[#6F0146] rounded-xl transition-colors"
              >
                <span>Ask Us Anything</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="lg:col-span-7 divide-y divide-[#E7E0D8] border border-[#E7E0D8] rounded-2xl bg-[#FAF6F2]/60">
              {HOME_FAQS.map((faq) => (
                <details key={faq.q} className="group px-5 sm:px-6 py-1">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 text-left text-base font-bold text-[#111827] [&::-webkit-details-marker]:hidden">
                    <span>{faq.q}</span>
                    <ChevronDown className="w-4 h-4 text-[#8A0257] shrink-0 transition-transform duration-200 group-open:rotate-180" />
                  </summary>
                  <p className="pb-4 text-sm text-[#4B5563] leading-relaxed">{faq.a}</p>
                </details>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 8. Bottom Rounded Navy CTA Banner */}
      <CtaBanner />

      {/* Founder Vision Modal */}
      <Modal
        open={visionModalOpen}
        onClose={() => setVisionModalOpen(false)}
        titleId="founder-vision-title"
      >
        <div className="p-6 sm:p-7 space-y-4 text-sm text-[#374151] leading-relaxed">
          <h2 id="founder-vision-title" className="font-display text-xl font-bold text-[#111827] pr-8">
            Founder&apos;s Vision &amp; Commitment
          </h2>
          <div className="flex items-center gap-4 pb-3 border-b border-[#E7E0D8]">
            <img
              src={ASSET_IMAGES.founderSenthilkumar}
              alt="Mr. Senthilkumar"
              className="size-16 rounded-full object-cover object-top border border-[#E7E0D8] shrink-0"
            />
            <div>
              <p className="font-display text-lg font-bold text-[#8A0257]">Mr. Senthilkumar</p>
              <p className="text-xs font-semibold text-[#111827]">
                Founder &amp; Managing Director — PRIME HOUSING &amp; PROPERTIES
              </p>
            </div>
          </div>
          <p>
            &ldquo;Our mission is to make property discovery easier by providing clear information,
            helpful guidance, and a smooth customer experience throughout the property selection
            process.&rdquo;
          </p>
          <p>
            &ldquo;We aim to become a trusted name in the real estate sector by focusing on
            customer satisfaction, transparency, and long-term relationships.&rdquo;
          </p>
          <div className="pt-2 flex flex-wrap gap-3">
            <Link
              to="/about"
              onClick={() => setVisionModalOpen(false)}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#8A0257] hover:bg-[#6F0146] rounded-lg transition-colors"
            >
              <span>Read Full Company Story</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
            <Link
              to="/contact"
              onClick={() => setVisionModalOpen(false)}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#8A0257] border border-[#8A0257]/35 hover:bg-[#FDF2F8] rounded-lg transition-colors"
            >
              <span>Schedule a Consultation</span>
            </Link>
          </div>
        </div>
      </Modal>

      <EnquiryModal property={enquireProperty} onClose={() => setEnquireProperty(null)} />
    </div>
  );
}
