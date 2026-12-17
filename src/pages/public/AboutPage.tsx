import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  Building2,
  CheckCircle2,
  Compass,
  Eye,
  FileCheck2,
  Headphones,
  Home,
  MapPin,
} from 'lucide-react';
import {
  OFFICIAL_FACEBOOK_URL,
  OFFICIAL_INSTAGRAM_URL,
  OFFICIAL_LOGO_URL,
} from '../../constants/brand';
import { EMPTY_WEBSITE_CONTENT, getPublicSiteContent } from '../../services/publicSiteContent';
import { PROJECTS_UPDATED_EVENT, getPublishedProjects } from '../../services/projectService';
import type { Project, WebsiteContent } from '../../types/realEstate';
import { ASSET_IMAGES } from '../../assets/media';
import { BuyerFaqSection } from '../../components/BuyerFaqSection';
import { FeaturedProjects } from '../../components/FeaturedProjects';
import { ResilientImage } from '../../components/ResilientImage';
import { Breadcrumb, Eyebrow } from '../../components/SectionPrimitives';
import { TestimonialsSection } from '../../components/TestimonialsSection';

const OFFERINGS = [
  {
    num: '01',
    title: 'Residential Plots',
    description: 'Explore land options for building your dream home.',
    icon: Home,
  },
  {
    num: '02',
    title: 'Land Opportunities',
    description: 'Discover available land options in different locations.',
    icon: MapPin,
  },
  {
    num: '03',
    title: 'Property Guidance',
    description: 'Get assistance when exploring and selecting properties.',
    icon: Compass,
  },
  {
    num: '04',
    title: 'Completed & Ongoing Projects',
    description: 'View our approved plotted developments and layout work.',
    icon: Building2,
  },
  {
    num: '05',
    title: 'Customer Support',
    description: 'Contact our team for property details, legal checks, and site visits.',
    icon: Headphones,
  },
] as const;

const WHY_CHOOSE_POINTS = [
  'Clear and accessible property information.',
  'DTCP, CMDA, RERA, Patta & Encumbrance Certificate transparency.',
  'Escorted on-site property inspections and boundary verification.',
  'Customer-focused advisory from selection through registration.',
  'Direct phone, WhatsApp, and office support in Chengalpattu.',
] as const;

const APPROVAL_PILLARS = [
  {
    title: 'DTCP & CMDA Approvals',
    description: 'Sanctioned layout maps, road width specifications, and OSR compliance verified upfront.',
  },
  {
    title: 'Patta, Chitta & FMB',
    description: 'Revenue records and survey subdivision sketches verified for clear demarcation.',
  },
  {
    title: 'Encumbrance & Title Deed Chain',
    description: 'Transparent parent deed continuity and EC history provided before any booking advance.',
  },
] as const;

export function AboutPage() {
  const [content, setContent] = useState<WebsiteContent>(EMPTY_WEBSITE_CONTENT);
  const [projects, setProjects] = useState<Project[]>([]);
  const [projectsLoading, setProjectsLoading] = useState(true);

  useEffect(() => {
    document.title = 'About Us — PRIME HOUSING & PROPERTIES';
  }, []);

  useEffect(() => {
    let active = true;
    getPublicSiteContent()
      .then((data) => {
        if (active) setContent(data);
      })
      .catch((err) => {
        console.error('[AboutPage:siteContent]', err);
      });

    const loadProjects = () => {
      getPublishedProjects()
        .then((list) => {
          if (active) setProjects(list);
        })
        .catch((err) => {
          console.error('[AboutPage:projects]', err);
        })
        .finally(() => {
          if (active) setProjectsLoading(false);
        });
    };

    loadProjects();
    window.addEventListener(PROJECTS_UPDATED_EVENT, loadProjects);

    return () => {
      active = false;
      window.removeEventListener(PROJECTS_UPDATED_EVENT, loadProjects);
    };
  }, []);

  return (
    <div className="w-full min-w-0">
      {/* 1. Hero / Intro Band */}
      <section className="full-width-section bg-white border-b border-[#E7E0D8]">
        <div className="page-container py-14 lg:py-20">
          <Breadcrumb items={[{ label: 'Home', to: '/' }, { label: 'About Us' }]} />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center animate-fade-up">
            <div className="lg:col-span-7 space-y-5">
              <div>
                <Eyebrow className="mb-2">PRIME HOUSING &amp; PROPERTIES</Eyebrow>
                <h1 className="font-display text-3xl sm:text-4xl lg:text-[2.75rem] font-medium text-[#0C2D6B] tracking-tight leading-[1.12] text-balance">
                  About PRIME HOUSING &amp; PROPERTIES
                </h1>
                <p className="mt-4 text-base sm:text-lg italic font-medium text-[#0F766E] leading-relaxed">
                  Building Trust. Finding the Right Land. Creating Better Opportunities.
                </p>
              </div>

              <p className="text-base sm:text-lg text-[#374151] leading-relaxed">
                Welcome to <strong className="font-semibold text-[#0C2D6B]">PRIME HOUSING &amp; PROPERTIES</strong>, your destination for land and property opportunities. We make property search simple, transparent, and convenient by helping customers explore suitable properties backed by verified documentation.
              </p>
              <p className="text-sm sm:text-base text-[#4B5563] leading-relaxed">
                {content.aboutBackground ||
                  'Whether you are looking for residential plots, plotted developments, investment land, or a location to build your dream home, our advisory team helps you take the next step with confidence.'}
              </p>

              <div className="pt-2 flex flex-wrap items-center gap-3.5">
                <Link
                  to="/properties"
                  className="group inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#0C2D6B] hover:bg-[#092252] active:scale-[0.98] rounded-lg transition-all whitespace-nowrap"
                >
                  <span>Explore Properties</span>
                  <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                </Link>
                <Link
                  to="/projects"
                  className="inline-flex items-center justify-center px-5 py-2.5 text-sm font-semibold text-[#0C2D6B] bg-white border border-[#0C2D6B] hover:bg-[#EEF3FA] rounded-lg transition-colors whitespace-nowrap"
                >
                  View Projects
                </Link>
                <Link
                  to="/contact"
                  className="inline-flex items-center justify-center px-5 py-2.5 text-sm font-semibold text-[#1F2937] bg-[#F47C1C] hover:bg-[#DF6B0E] rounded-lg transition-colors whitespace-nowrap"
                >
                  Contact Us
                </Link>
              </div>
            </div>

            <div className="lg:col-span-5 flex justify-center lg:justify-end">
              <div className="w-full max-w-[420px] rounded-xl overflow-hidden border border-[#E7E0D8] bg-[#FFF8F1] shadow-sm">
                <img
                  src="/assets/projects/image_3908e8ab.png"
                  alt="PRIME HOUSING & PROPERTIES — DTCP Approved Plots in Chengalpattu"
                  className="w-full h-auto block object-contain"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Our Mission & Our Vision */}
      <section className="full-width-section py-16 lg:py-20">
        <div className="page-container grid grid-cols-1 md:grid-cols-2 gap-6">
          <article className="p-7 sm:p-8 bg-white border border-[#E7E0D8] rounded-xl transition-all duration-200 hover:-translate-y-0.5 hover:border-[#0C2D6B]/45 hover:shadow-md">
            <div className="size-12 rounded-lg bg-[#EBF7F5] text-[#0F766E] grid place-items-center mb-5">
              <Compass className="w-6 h-6" aria-hidden="true" />
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-medium text-[#0C2D6B] tracking-tight mb-3">
              Our Mission
            </h2>
            <p className="text-sm sm:text-base text-[#374151] leading-relaxed">
              Our mission is to make property discovery easier by providing clear information, helpful guidance, and a smooth customer experience throughout the property selection process.
            </p>
          </article>

          <article className="p-7 sm:p-8 bg-white border border-[#E7E0D8] rounded-xl transition-all duration-200 hover:-translate-y-0.5 hover:border-[#0C2D6B]/45 hover:shadow-md">
            <div className="size-12 rounded-lg bg-[#EEF3FA] text-[#0C2D6B] grid place-items-center mb-5">
              <Eye className="w-6 h-6" aria-hidden="true" />
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-medium text-[#0C2D6B] tracking-tight mb-3">
              Our Vision
            </h2>
            <p className="text-sm sm:text-base text-[#374151] leading-relaxed">
              To become a trusted name in the real estate sector by focusing on customer satisfaction, transparency, and long-term relationships.
            </p>
          </article>
        </div>
      </section>

      {/* 2B. Leadership Spotlight — Founder & Managing Director */}
      <section className="full-width-section bg-white border-t border-[#E7E0D8] py-14 lg:py-16">
        <div className="page-container">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            <div className="lg:col-span-4 flex justify-center lg:justify-start">
              <div className="w-full max-w-[320px] rounded-2xl overflow-hidden border border-[#E7E0D8] bg-[#FFF8F1] shadow-sm">
                <div className="aspect-[4/5] bg-[#EEF3FA]">
                  <ResilientImage
                    src={ASSET_IMAGES.founderSenthilkumar}
                    alt="Mr. Senthilkumar — Founder & Managing Director, PRIME HOUSING & PROPERTIES"
                    className="w-full h-full object-cover object-top"
                  />
                </div>
                <div className="px-5 py-4 border-t border-[#E7E0D8] bg-white">
                  <p className="font-display text-lg font-medium text-[#0C2D6B]">
                    Mr. Senthilkumar
                  </p>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#0F766E]">
                    Founder &amp; Managing Director
                  </p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-8 space-y-4">
              <Eyebrow>Leadership &amp; Advisory</Eyebrow>
              <h2 className="font-display text-3xl font-medium text-[#0C2D6B] tracking-tight text-balance">
                Committed to Clear-Title Land Ownership Across Tamil Nadu
              </h2>
              <p className="text-sm sm:text-base text-[#374151] leading-relaxed">
                Under the leadership of <strong className="font-semibold text-[#0C2D6B]">Mr. Senthilkumar</strong>, PRIME HOUSING &amp; PROPERTIES prioritizes documented transparency over sales pressure. Every residential plot, plotted community, and agricultural holding presented to buyers undergoes verification of DTCP or CMDA layout approvals, parent title deeds, Encumbrance Certificates, and Patta records.
              </p>
              <p className="text-sm text-[#4B5563] leading-relaxed">
                From our Chengalpattu advisory office, our team supports families, NRIs, and long-term investors with escorted site visits, boundary checks, bank loan paperwork coordination, and sub-registrar registration guidance.
              </p>
              <div className="pt-2 flex flex-wrap items-center gap-3">
                <Link
                  to="/contact"
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#0C2D6B] hover:bg-[#092252] rounded-lg transition-colors"
                >
                  <span>Schedule an Advisory Meeting</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to="/properties"
                  className="inline-flex items-center justify-center px-5 py-2.5 text-sm font-semibold text-[#0C2D6B] bg-[#FFF8F1] border border-[#E7E0D8] hover:border-[#0C2D6B] rounded-lg transition-colors"
                >
                  Browse Verified Plots
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Projects Gallery */}
      <FeaturedProjects
        projects={projects}
        loading={projectsLoading}
        eyebrow="Development Track Record"
        title="Our Plotted Developments"
        description="Explore approved layout developments currently open for inspection and buyer enquiries."
      />

      {/* 4. What We Offer & Legal Verification Pillars */}
      <section className="full-width-section bg-[#FFF8F1] py-16 lg:py-20">
        <div className="page-container space-y-12">
          <div>
            <div className="max-w-3xl mb-10">
              <Eyebrow className="mb-1.5">Property Offerings</Eyebrow>
              <h2 className="font-display text-3xl font-medium text-[#0C2D6B] tracking-tight">
                What We Offer
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-6">
              {OFFERINGS.map((item, idx) => {
                const Icon = item.icon;
                const spanClass =
                  idx < 2
                    ? 'lg:col-span-3'
                    : idx === 4
                      ? 'sm:col-span-2 lg:col-span-2'
                      : 'lg:col-span-2';
                return (
                  <article
                    key={item.title}
                    className={`${spanClass} p-6 sm:p-7 rounded-xl bg-white border border-[#E7E0D8] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#0C2D6B]/45 hover:shadow-md`}
                  >
                    <div className="flex items-center justify-between gap-3 mb-5">
                      <div className="size-11 rounded-lg bg-[#EBF7F5] text-[#0F766E] grid place-items-center">
                        <Icon className="w-5 h-5" aria-hidden="true" />
                      </div>
                      <span className="font-mono text-xs font-medium text-[#4B5563] tabular-nums">
                        {item.num}
                      </span>
                    </div>
                    <h3 className="text-lg font-semibold text-[#0C2D6B] mb-2">{item.title}</h3>
                    <p className="text-sm text-[#4B5563] leading-relaxed">{item.description}</p>
                  </article>
                );
              })}
            </div>
          </div>

          <div className="p-6 sm:p-8 rounded-2xl bg-white border border-[#E7E0D8]">
            <div className="flex items-center gap-2.5 mb-5">
              <FileCheck2 className="w-5 h-5 text-[#0F766E]" aria-hidden="true" />
              <h2 className="font-display text-2xl font-medium text-[#0C2D6B]">
                Approval &amp; Title Due Diligence
              </h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {APPROVAL_PILLARS.map((pillar) => (
                <div key={pillar.title} className="p-5 rounded-xl bg-[#FFF8F1] border border-[#E7E0D8]">
                  <h3 className="text-sm font-semibold text-[#0C2D6B]">{pillar.title}</h3>
                  <p className="mt-1.5 text-xs sm:text-sm text-[#4B5563] leading-relaxed">
                    {pillar.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 5. Why Choose PRIME HOUSING & PROPERTIES? */}
      <section className="full-width-section bg-white border-t border-[#E7E0D8] py-16 lg:py-20">
        <div className="page-container grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          <div className="lg:col-span-5 space-y-6">
            <div>
              <Eyebrow className="mb-1.5">Our Approach</Eyebrow>
              <h2 className="font-display text-3xl font-medium text-[#0C2D6B] tracking-tight text-balance">
                Why Choose PRIME HOUSING &amp; PROPERTIES?
              </h2>
            </div>

            <div className="inline-flex items-center gap-4 p-4 bg-[#FFF8F1] border border-[#E7E0D8] rounded-xl">
              <img
                src={OFFICIAL_LOGO_URL}
                alt="PRIME HOUSING & PROPERTIES logo"
                referrerPolicy="no-referrer"
                className="h-12 w-auto object-contain shrink-0"
              />
            </div>
          </div>

          <div className="lg:col-span-7 bg-[#FFF8F1] border border-[#E7E0D8] rounded-xl divide-y divide-[#E7E0D8]">
            {WHY_CHOOSE_POINTS.map((point, idx) => (
              <div
                key={point}
                className="flex items-center gap-4 p-5 sm:px-6 transition-colors hover:bg-white/70"
              >
                <div className="size-10 rounded-lg bg-[#EEF3FA] text-[#0C2D6B] grid place-items-center shrink-0">
                  <CheckCircle2 className="w-5 h-5 text-[#0F766E]" aria-hidden="true" />
                </div>
                <p className="text-sm sm:text-base font-medium text-[#1F2937] flex-1">
                  {point}
                </p>
                <span className="hidden sm:inline font-mono text-xs text-[#4B5563] tabular-nums">
                  0{idx + 1}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Buyer Frequently Asked Questions */}
      <BuyerFaqSection />

      {/* Conditional Real CMS Testimonials */}
      <TestimonialsSection testimonials={content.testimonials} />

      {/* 6. CTA Banner */}
      <section className="full-width-section on-dark relative overflow-hidden bg-[#0C2D6B] text-white">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.08]"
          style={{
            backgroundImage:
              'linear-gradient(to right, #ffffff 1px, transparent 1px), linear-gradient(to bottom, #ffffff 1px, transparent 1px)',
            backgroundSize: '56px 56px',
          }}
        />
        <div className="page-container relative py-16 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-8 space-y-3">
            <Eyebrow dark>Start Your Search</Eyebrow>
            <h2 className="font-display text-3xl font-medium tracking-tight text-white">
              Let&apos;s Find the Right Property for You
            </h2>
            <p className="text-sm sm:text-base text-[#E2E8F0] leading-relaxed max-w-3xl">
              Your property journey starts with the right information. Connect with PRIME HOUSING &amp; PROPERTIES to explore available properties and discuss your requirements.
            </p>
            <p className="text-sm sm:text-base font-semibold text-[#F47C1C]">
              Contact us today and take the next step towards your property goals.
            </p>
          </div>

          <div className="lg:col-span-4 flex flex-wrap lg:justify-end items-center gap-3.5 shrink-0">
            <Link
              to="/contact"
              className="inline-flex items-center justify-center px-6 py-3 text-sm font-semibold text-[#1F2937] bg-[#F47C1C] hover:bg-[#DF6B0E] active:scale-[0.98] rounded-lg transition-all whitespace-nowrap"
            >
              Contact Us
            </Link>
            <Link
              to="/properties"
              className="inline-flex items-center justify-center px-6 py-3 text-sm font-medium text-white border border-white/35 hover:bg-white/10 active:scale-[0.98] rounded-lg transition-all whitespace-nowrap"
            >
              Explore Properties
            </Link>
          </div>
        </div>
      </section>

      {/* 7. Connect With Us */}
      <section className="full-width-section bg-white border-t border-[#E7E0D8]">
        <div className="page-container py-14 lg:py-16 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
          <div className="max-w-xl">
            <Eyebrow className="mb-1.5">Official Social Media</Eyebrow>
            <h2 className="font-display text-3xl font-medium text-[#0C2D6B] tracking-tight">
              Connect With Us
            </h2>
            <p className="mt-2.5 text-sm sm:text-base text-[#4B5563] leading-relaxed">
              Follow our official social media pages for updates and property information.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 shrink-0">
            <a
              href={OFFICIAL_FACEBOOK_URL}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Follow PRIME HOUSING & PROPERTIES on Facebook (opens in a new tab)"
              className="group flex items-center gap-4 p-4 sm:px-5 rounded-xl bg-[#FFF8F1] border border-[#E7E0D8] hover:border-[#0C2D6B] hover:-translate-y-0.5 hover:shadow-md transition-all duration-200 min-w-[240px]"
            >
              <span className="size-11 rounded-lg bg-[#1877F2]/10 text-[#1877F2] grid place-items-center shrink-0 transition-transform duration-200 group-hover:scale-105">
                <svg viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5" aria-hidden="true">
                  <path d="M13.5 22v-8h2.7l.4-3h-3.1V9.1c0-.87.24-1.46 1.49-1.46H16.7V4.94c-.3-.04-1.33-.13-2.53-.13-2.5 0-4.21 1.53-4.21 4.33V11H7.2v3h2.76v8h3.54z" />
                </svg>
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-[#0C2D6B]">Facebook</p>
                <p className="text-xs text-[#4B5563] truncate">/primehousingproperties</p>
              </div>
              <ArrowUpRight className="w-4 h-4 text-[#4B5563] group-hover:text-[#0C2D6B] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 shrink-0" />
            </a>

            <a
              href={OFFICIAL_INSTAGRAM_URL}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Follow PRIME HOUSING & PROPERTIES on Instagram (opens in a new tab)"
              className="group flex items-center gap-4 p-4 sm:px-5 rounded-xl bg-[#FFF8F1] border border-[#E7E0D8] hover:border-[#0C2D6B] hover:-translate-y-0.5 hover:shadow-md transition-all duration-200 min-w-[240px]"
            >
              <span className="size-11 rounded-lg bg-[#E4405F]/10 text-[#E4405F] grid place-items-center shrink-0 transition-transform duration-200 group-hover:scale-105">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="w-5 h-5"
                  aria-hidden="true"
                >
                  <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                  <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                  <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
                </svg>
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-[#0C2D6B]">Instagram</p>
                <p className="text-xs text-[#4B5563] truncate">@primehousing.properties</p>
              </div>
              <ArrowUpRight className="w-4 h-4 text-[#4B5563] group-hover:text-[#0C2D6B] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 shrink-0" />
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
