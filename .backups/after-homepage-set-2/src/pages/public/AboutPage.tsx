import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  Award,
  Building2,
  CheckCircle2,
  Compass,
  Eye,
  FileCheck2,
  Handshake,
  Layers,
  MapPin,
  Repeat,
  ShieldCheck,
  Users,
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

const EXPERTISE_PILLARS = [
  {
    num: '01',
    title: 'Land Aggregation',
    description:
      'Identifying and bringing together land opportunities to create promising real estate investment possibilities.',
    icon: Layers,
  },
  {
    num: '02',
    title: 'Layout Development',
    description:
      'Developing residential layouts with a focus on quality, convenience and long-term value.',
    icon: Building2,
  },
  {
    num: '03',
    title: 'Resale Plot Buying & Selling',
    description:
      'Supporting property buyers and sellers through professional guidance and transparent property transactions.',
    icon: Repeat,
  },
] as const;

const MISSION_BULLETS = [
  'Identify and provide promising real estate investment opportunities.',
  'Develop quality residential layouts with a focus on value and convenience.',
  'Ensure transparency and trust in every property transaction.',
  'Build long-term relationships through dedicated customer service.',
  'Help every customer turn their dream of owning land into reality.',
] as const;

const WHY_CHOOSE_ITEMS = [
  {
    title: 'Experience Since 2013',
    description: 'Over a decade of experience in the real estate industry.',
    icon: Award,
  },
  {
    title: 'Experienced Leadership',
    description: 'Founded and led by professionals with industry knowledge and expertise.',
    icon: Users,
  },
  {
    title: '700+ Satisfied Clients',
    description: 'A growing customer base built through trust and professional service.',
    icon: CheckCircle2,
  },
  {
    title: 'Specialized Expertise',
    description:
      'Strong focus on land aggregation, layout development and resale plot transactions.',
    icon: Compass,
  },
  {
    title: 'Transparent Approach',
    description: 'Commitment to ethical business practices and transparent dealings.',
    icon: ShieldCheck,
  },
  {
    title: 'Customer-First Service',
    description:
      'Dedicated to understanding customer requirements and delivering attentive guidance through registration.',
    icon: Handshake,
  },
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
                <Eyebrow className="mb-2">PRIME HOUSING &amp; PROPERTIES · EST. 2013</Eyebrow>
                <h1 className="font-display text-3xl sm:text-4xl lg:text-[2.75rem] font-semibold text-[#0C2D6B] tracking-tight leading-[1.12] text-balance">
                  About PRIME HOUSING &amp; PROPERTIES
                </h1>
                <p className="mt-4 text-base sm:text-lg italic font-medium text-[#0F766E] leading-relaxed">
                  Building Trust. Creating Value. Shaping Your Future.
                </p>
              </div>

              <p className="text-base sm:text-lg text-[#374151] leading-relaxed">
                Established in <strong className="font-semibold text-[#0C2D6B]">2013</strong>,{' '}
                <strong className="font-semibold text-[#0C2D6B]">Prime Housing and Properties</strong> is committed to providing reliable real estate solutions and creating valuable property investment opportunities.
              </p>
              <p className="text-sm sm:text-base text-[#374151] leading-relaxed">
                Founded by <strong className="font-semibold text-[#0C2D6B]">Mr. M. Senthil Kumar (B.Tech)</strong> and{' '}
                <strong className="font-semibold text-[#0C2D6B]">Mr. M. Thomas (MBA)</strong>, our company combines professional expertise, industry knowledge and hands-on experience to serve the diverse real estate needs of buyers, investors and landowners.
              </p>
              <p className="text-sm sm:text-base text-[#4B5563] leading-relaxed">
                With expertise in <strong className="font-semibold text-[#1F2937]">Land Aggregation, Layout Development, and Resale Plot Buying and Selling</strong>, we have successfully served <strong className="font-semibold text-[#0F766E]">700+ satisfied clients</strong> through transparent transactions, strategic property selection, and a customer-first approach.
              </p>
              <p className="text-sm sm:text-base text-[#4B5563] leading-relaxed">
                {content.aboutBackground ||
                  'At Prime Housing and Properties, we understand that owning land is more than just a purchase. It represents a dream, a valuable investment and a foundation for the future. Our commitment is to make every property journey a confident and rewarding experience.'}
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

            <div className="lg:col-span-5 flex flex-col gap-5 items-center lg:items-end">
              <div className="w-full max-w-[420px] rounded-xl overflow-hidden border border-[#E7E0D8] bg-[#FFF8F1] shadow-sm">
                <img
                  src="/assets/projects/image_3908e8ab.png"
                  alt="PRIME HOUSING & PROPERTIES — DTCP Approved Plots in Chengalpattu"
                  className="w-full h-auto block object-contain"
                />
              </div>

              <div className="w-full max-w-[420px] grid grid-cols-3 divide-x divide-[#E7E0D8] rounded-xl border border-[#E7E0D8] bg-[#FFF8F1]">
                <div className="px-4 py-3.5 text-center">
                  <p className="font-display text-xl sm:text-2xl font-semibold text-[#0C2D6B] tabular-nums">
                    2013
                  </p>
                  <p className="text-[11px] font-medium text-[#4B5563]">Established</p>
                </div>
                <div className="px-4 py-3.5 text-center">
                  <p className="font-display text-xl sm:text-2xl font-semibold text-[#0F766E] tabular-nums">
                    700+
                  </p>
                  <p className="text-[11px] font-medium text-[#4B5563]">Satisfied Clients</p>
                </div>
                <div className="px-4 py-3.5 text-center">
                  <p className="font-display text-xl sm:text-2xl font-semibold text-[#0C2D6B] tabular-nums">
                    3
                  </p>
                  <p className="text-[11px] font-medium text-[#4B5563]">Core Verticals</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Our Story & Founders Leadership (Alternating Rows) */}
      <section className="full-width-section bg-[#FFF8F1] py-16 lg:py-20">
        <div className="page-container space-y-12">
          <div className="max-w-3xl space-y-4">
            <div>
              <Eyebrow className="mb-1.5">Our Story &amp; Leadership</Eyebrow>
              <h2 className="font-display text-3xl font-medium text-[#0C2D6B] tracking-tight text-balance">
                A Journey Built on Trust Since 2013
              </h2>
            </div>
            <p className="text-sm sm:text-base text-[#374151] leading-relaxed">
              Since our establishment in 2013, Prime Housing and Properties has focused on helping people discover meaningful property opportunities—connecting buyers and landowners through transparency, professional service, and long-term relationships.
            </p>
            <div className="pt-1 flex flex-wrap items-center gap-3">
              <Link
                to="/contact"
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#0C2D6B] hover:bg-[#092252] rounded-lg transition-colors"
              >
                <span>Schedule an Advisory Meeting</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/properties"
                className="inline-flex items-center justify-center px-5 py-2.5 text-sm font-semibold text-[#0C2D6B] bg-white border border-[#E7E0D8] hover:border-[#0C2D6B] rounded-lg transition-colors"
              >
                Browse Verified Plots
              </Link>
            </div>
          </div>

          <div className="space-y-8">
            {/* Row 1: Founder — Image Left, Details Right */}
            <article className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-center rounded-2xl overflow-hidden border border-[#E7E0D8] bg-white shadow-sm p-5 sm:p-7">
              <div className="lg:col-span-5">
                <div className="aspect-[4/4] max-w-[380px] mx-auto rounded-xl overflow-hidden bg-[#EEF3FA]">
                  <ResilientImage
                    src={ASSET_IMAGES.founderSenthilkumar}
                    alt="Mr. M. Senthil Kumar (B.Tech) — Co-Founder, PRIME HOUSING & PROPERTIES"
                    className="w-full h-full object-cover object-top"
                  />
                </div>
              </div>
              <div className="lg:col-span-7 space-y-4">
                <div>
                  <span className="text-xs font-medium text-[#4B5563] font-mono">
                    Founder · Est. 2013
                  </span>
                  <h3 className="mt-1 font-display text-2xl sm:text-3xl font-medium text-[#0C2D6B]">
                    Mr. M. Senthil Kumar{' '}
                    <span className="text-base font-normal text-[#4B5563]">(B.Tech)</span>
                  </h3>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#0F766E] mt-1">
                    Founder &amp; Managing Partner
                  </p>
                </div>
                <p className="text-sm sm:text-base text-[#374151] leading-relaxed">
                  Leads layout engineering, land aggregation strategy, DTCP/CMDA approvals, and on-site technical execution across every residential layout and investment parcel.
                </p>
                <div className="pt-4 border-t border-[#E7E0D8] grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-[#374151]">
                  <div>
                    <span className="block text-[#4B5563]">Primary Focus</span>
                    <span className="font-medium text-[#0C2D6B]">Approvals &amp; Layout Execution</span>
                  </div>
                  <div>
                    <span className="block text-[#4B5563]">Office Location</span>
                    <span className="font-medium text-[#0C2D6B]">Chengalpattu, TN</span>
                  </div>
                </div>
              </div>
            </article>

            {/* Row 2: Co-Founder — Details Left, Identity Panel Right (alternating) */}
            <article className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-center rounded-2xl border border-[#E7E0D8] bg-white shadow-sm p-5 sm:p-7">
              <div className="lg:col-span-7 order-2 lg:order-1 space-y-4">
                <div>
                  <span className="text-xs font-medium text-[#4B5563] font-mono">
                    Co-Founder · Est. 2013
                  </span>
                  <h3 className="mt-1 font-display text-2xl sm:text-3xl font-medium text-[#0C2D6B]">
                    Mr. M. Thomas{' '}
                    <span className="text-base font-normal text-[#4B5563]">(MBA)</span>
                  </h3>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#0F766E] mt-1">
                    Co-Founder &amp; Strategic Director
                  </p>
                </div>
                <p className="text-sm sm:text-base text-[#374151] leading-relaxed">
                  Guides investor relations, business operations, resale plot advisory, and transparent buyer-seller coordination across Tamil Nadu growth corridors.
                </p>
                <div className="pt-4 border-t border-[#E7E0D8] grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-[#374151]">
                  <div>
                    <span className="block text-[#4B5563]">Office Location</span>
                    <span className="font-medium text-[#0C2D6B]">Chengalpattu, TN</span>
                  </div>
                  <div>
                    <span className="block text-[#4B5563]">Client Track Record</span>
                    <span className="font-medium text-[#0F766E] tabular-nums">700+ Satisfied Clients</span>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-5 order-1 lg:order-2">
                <div className="max-w-[380px] mx-auto rounded-xl bg-[#0C2D6B] text-white p-8 sm:p-10 flex flex-col items-center justify-center text-center aspect-[4/3]">
                  <div className="size-20 rounded-2xl bg-white/15 border border-white/25 font-display text-3xl font-semibold grid place-items-center mb-4">
                    MT
                  </div>
                  <p className="font-display text-xl font-medium">Mr. M. Thomas</p>
                  <p className="text-xs text-[#E2E8F0] mt-1">MBA · Co-Founder &amp; Strategic Director</p>
                </div>
              </div>
            </article>
          </div>
        </div>
      </section>

      {/* 2B. Our Vision & Our Mission */}
      <section className="full-width-section bg-white border-t border-[#E7E0D8] py-16 lg:py-20">
        <div className="page-container grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <article className="lg:col-span-5 p-7 sm:p-8 bg-[#FFF8F1] border border-[#E7E0D8] rounded-xl flex flex-col justify-between transition-all duration-200 hover:border-[#0C2D6B]/45">
            <div>
              <div className="size-12 rounded-lg bg-white border border-[#E7E0D8] text-[#0C2D6B] grid place-items-center mb-5">
                <Eye className="w-6 h-6" aria-hidden="true" />
              </div>
              <Eyebrow className="mb-1.5">Long-Term Direction</Eyebrow>
              <h2 className="font-display text-2xl sm:text-3xl font-medium text-[#0C2D6B] tracking-tight mb-3">
                Our Vision
              </h2>
              <p className="text-sm sm:text-base text-[#374151] leading-relaxed">
                To become one of the most trusted and respected real estate companies by creating lasting value through quality developments, ethical business practices and customer satisfaction.
              </p>
            </div>
            <div className="mt-6 pt-5 border-t border-[#E7E0D8] text-xs font-medium text-[#0F766E] flex items-center gap-2">
              <MapPin className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Trusted across Chengalpattu &amp; Chennai corridors since 2013</span>
            </div>
          </article>

          <article className="lg:col-span-7 p-7 sm:p-8 bg-[#FFF8F1] border border-[#E7E0D8] rounded-xl transition-all duration-200 hover:border-[#0C2D6B]/45">
            <div className="size-12 rounded-lg bg-[#EBF7F5] text-[#0F766E] grid place-items-center mb-5">
              <Compass className="w-6 h-6" aria-hidden="true" />
            </div>
            <Eyebrow className="mb-1.5">Everyday Commitment</Eyebrow>
            <h2 className="font-display text-2xl sm:text-3xl font-medium text-[#0C2D6B] tracking-tight mb-2">
              Our Mission
            </h2>
            <p className="text-sm sm:text-base font-medium text-[#1F2937] leading-relaxed mb-5">
              Our mission is to make property ownership accessible, transparent and rewarding.
            </p>
            <ul className="space-y-3">
              {MISSION_BULLETS.map((point) => (
                <li key={point} className="flex items-start gap-3 text-sm text-[#374151] leading-relaxed">
                  <CheckCircle2 className="w-4 h-4 text-[#0F766E] shrink-0 mt-1" aria-hidden="true" />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </article>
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

      {/* 4. Our Expertise & Legal Verification Pillars */}
      <section className="full-width-section bg-[#FFF8F1] py-16 lg:py-20">
        <div className="page-container space-y-12">
          <div>
            <div className="max-w-3xl mb-10">
              <Eyebrow className="mb-1.5">Our Expertise</Eyebrow>
              <h2 className="font-display text-3xl font-medium text-[#0C2D6B] tracking-tight">
                Real Estate Solutions That Create Value
              </h2>
              <p className="mt-2 text-sm sm:text-base text-[#4B5563] leading-relaxed">
                Three specialized verticals designed to serve residential homebuyers, long-term investors, and landowners.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {EXPERTISE_PILLARS.map((item) => {
                const Icon = item.icon;
                return (
                  <article
                    key={item.title}
                    className="p-6 sm:p-7 rounded-xl bg-white border border-[#E7E0D8] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#0C2D6B]/45 hover:shadow-md flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-3 mb-5">
                        <div className="size-11 rounded-lg bg-[#EBF7F5] text-[#0F766E] grid place-items-center">
                          <Icon className="w-5 h-5" aria-hidden="true" />
                        </div>
                        <span className="text-xs font-medium text-[#4B5563] font-mono">
                          {item.num}
                        </span>
                      </div>
                      <h3 className="text-lg font-semibold text-[#0C2D6B] mb-2">{item.title}</h3>
                      <p className="text-sm text-[#4B5563] leading-relaxed">{item.description}</p>
                    </div>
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
        <div className="page-container space-y-10">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-2xl">
              <Eyebrow className="mb-1.5">Why Choose Us</Eyebrow>
              <h2 className="font-display text-3xl font-medium text-[#0C2D6B] tracking-tight text-balance">
                Why Choose PRIME HOUSING AND PROPERTIES?
              </h2>
              <p className="mt-2 text-sm sm:text-base text-[#4B5563] leading-relaxed">
                Built on over a decade of transparent transactions, specialized land expertise, and dedicated customer-first guidance.
              </p>
            </div>

            <div className="inline-flex items-center gap-4 p-3.5 bg-[#FFF8F1] border border-[#E7E0D8] rounded-xl shrink-0 self-start lg:self-auto">
              <img
                src={OFFICIAL_LOGO_URL}
                alt="PRIME HOUSING & PROPERTIES logo"
                referrerPolicy="no-referrer"
                className="h-11 w-auto object-contain shrink-0"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {WHY_CHOOSE_ITEMS.map((item, idx) => {
              const Icon = item.icon;
              return (
                <article
                  key={item.title}
                  className="p-6 rounded-xl bg-[#FFF8F1] border border-[#E7E0D8] transition-colors hover:border-[#0C2D6B]/45"
                >
                  <div className="flex items-center justify-between gap-3 mb-4">
                    <div className="size-10 rounded-lg bg-white border border-[#E7E0D8] text-[#0F766E] grid place-items-center">
                      <Icon className="w-5 h-5" aria-hidden="true" />
                    </div>
                    <span className="text-xs text-[#4B5563] font-mono">
                      0{idx + 1}
                    </span>
                  </div>
                  <h3 className="text-base font-semibold text-[#0C2D6B] mb-1.5">{item.title}</h3>
                  <p className="text-xs sm:text-sm text-[#4B5563] leading-relaxed">
                    {item.description}
                  </p>
                </article>
              );
            })}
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
