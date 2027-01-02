import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  Award,
  Building2,
  Calendar,
  CheckCircle2,
  Compass,
  Eye,
  FileCheck2,
  FileSearch,
  FileSignature,
  Handshake,
  Layers,
  MapPin,
  Repeat,
  Scale,
  Search,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Users,
} from 'lucide-react';
import { ASSET_IMAGES } from '../../assets/media';
import {
  OFFICIAL_FACEBOOK_URL,
  OFFICIAL_INSTAGRAM_URL,
} from '../../constants/brand';
import type { ContentBlock } from '../../types/realEstate';
import { ResilientImage } from '../ResilientImage';
import { Eyebrow, SectionHeading } from '../SectionPrimitives';
import {
  FadeUp,
  SlideLeft,
  SlideRight,
  StaggerContainer,
  useInViewOnce,
} from '../home/ScrollMotion';

const JOURNEY_MILESTONES = [
  {
    badge: '2013',
    title: 'Company Established',
    description:
      'Founded in Chengalpattu by Mr. M. Senthil Kumar (B.Tech) and Mr. M. Thomas (MBA) with a focus on transparent real estate advisory.',
    icon: Award,
  },
  {
    badge: 'Growth',
    title: 'Strong Customer Relationships',
    description:
      'Over 700+ satisfied clients guided through land buying, investment selection, and resale plot transactions.',
    icon: Users,
  },
  {
    badge: 'Expansion',
    title: 'Three Core Business Verticals',
    description:
      'Dedicated advisory across Land Aggregation, Layout Development, and Resale Plot Buying & Selling.',
    icon: Layers,
  },
  {
    badge: 'Focus',
    title: 'Plotted Development Standards',
    description:
      'Emphasis on planned residential layouts, practical infrastructure, and clear documentation review support.',
    icon: Building2,
  },
] as const;

const MISSION_BULLETS = [
  'Identify and provide promising real estate investment opportunities.',
  'Develop quality residential layouts with a focus on value and convenience.',
  'Ensure transparency and trust in every property transaction.',
  'Build long-term relationships through dedicated customer service.',
  'Help every customer turn their dream of owning land into reality.',
] as const;

const DEFAULT_CORE_VALUES = [
  {
    title: 'Trust',
    description: 'Building lasting relationships through responsible business practices.',
    icon: ShieldCheck,
  },
  {
    title: 'Transparency',
    description: 'Maintaining clear communication and reliable property information.',
    icon: FileSearch,
  },
  {
    title: 'Customer Focus',
    description: 'Understanding customer needs and providing suitable guidance.',
    icon: Users,
  },
  {
    title: 'Quality Service',
    description: 'Delivering professional support throughout the property journey.',
    icon: Sparkles,
  },
  {
    title: 'Long-Term Value',
    description: 'Focusing on property opportunities aligned with customer requirements.',
    icon: TrendingUp,
  },
] as const;

const DEFAULT_VALUE_ICONS = [ShieldCheck, FileSearch, Users, Sparkles, TrendingUp] as const;

const DEFAULT_VERTICALS = [
  {
    title: 'Land Aggregation',
    description:
      'Land identification, evaluation and aggregation for suitable investment and development opportunities.',
    image: ASSET_IMAGES.propertyAgricultural,
    icon: Layers,
    to: '/properties?type=Agricultural%20Land',
    linkLabel: 'View land options',
  },
  {
    title: 'Layout Development',
    description:
      'Professional land planning and layout development with a focus on infrastructure, applicable approvals and long-term value.',
    image: ASSET_IMAGES.heroPlotsSunset,
    icon: Building2,
    to: '/projects',
    linkLabel: 'Explore projects',
  },
  {
    title: 'Resale Plot Buying & Selling',
    description:
      'Professional assistance for customers looking to buy or sell resale plots with clear coordination.',
    image: ASSET_IMAGES.catResidentialPlots,
    icon: Repeat,
    to: '/properties',
    linkLabel: 'Browse resale plots',
  },
] as const;

const APPROACH_STEPS = [
  {
    step: '01',
    title: 'Understand Your Needs',
    description: "Understand the customer's property requirements, location preferences and objectives.",
    icon: Search,
  },
  {
    step: '02',
    title: 'Identify Suitable Options',
    description: 'Identify relevant property opportunities based on customer requirements.',
    icon: Compass,
  },
  {
    step: '03',
    title: 'Site Visit & Guidance',
    description: 'Coordinate property visits and provide relevant property and documentation guidance.',
    icon: Calendar,
  },
  {
    step: '04',
    title: 'Purchase & Registration Support',
    description: 'Provide applicable assistance throughout the purchase and registration process.',
    icon: FileSignature,
  },
] as const;

const DUE_DILIGENCE_CHECKLIST = [
  {
    title: 'DTCP or CMDA Layout Approvals',
    detail: 'Guidance on checking sanctioned layout plans, road widths, and applicable approval numbers for the specific project.',
  },
  {
    title: 'Parent Deed & Title Verification',
    detail: 'Access to review available parent deed continuity and prior transfer records before booking.',
  },
  {
    title: 'Encumbrance Certificate (EC)',
    detail: 'Checking recorded transaction history and reported encumbrances for the relevant survey period.',
  },
  {
    title: 'Patta, Chitta & Survey Details',
    detail: 'Cross-checking available revenue records, survey subdivision numbers, and FMB sketch alignment.',
  },
  {
    title: 'Ownership Documents',
    detail: 'Reviewing seller ownership documents and boundary demarcation alongside independent legal advice.',
  },
  {
    title: 'Registration Assistance',
    detail: 'Coordinating applicable documentation steps through booking, Sub-Registrar office registration, and handover.',
  },
] as const;

const DEFAULT_WHY_CHOOSE = [
  {
    title: 'Property Verification Guidance',
    description: 'Clear checklist support for reviewing approvals, revenue records, and title documents.',
    icon: FileCheck2,
  },
  {
    title: 'Experienced Advisory Team',
    description: 'Over a decade of real estate industry experience led by dedicated founders since 2013.',
    icon: Award,
  },
  {
    title: 'Suitable Property Locations',
    description: 'Focus on residential plots and land corridors aligned with practical connectivity and growth.',
    icon: MapPin,
  },
  {
    title: 'End-to-End Customer Support',
    description: 'Attentive assistance from initial enquiry and site visit through registration coordination.',
    icon: Handshake,
  },
] as const;

const DEFAULT_WHY_ICONS = [FileCheck2, Award, MapPin, Handshake] as const;

export function AboutHeroSection({ tagline }: { tagline?: string }) {
  return (
    <section
      aria-label="About Prime Housing & Properties"
      className="full-width-section on-dark relative bg-[#071A40] text-white overflow-hidden"
    >
      <div className="grid grid-cols-1 lg:grid-cols-[45%_55%] lg:min-h-[340px] xl:min-h-[380px]">
        {/* Left Fixed Navy Panel (~45% desktop) */}
        <div className="relative z-10 bg-[#071A40] flex items-center">
          <div className="w-full max-w-[560px] lg:ml-auto px-4 sm:px-6 lg:pl-10 lg:pr-8 xl:pr-10 py-10 sm:py-12 lg:py-14">
            <div className="ph-hero-fade" style={{ ['--ph-duration' as string]: '450ms' }}>
              <nav aria-label="Breadcrumb" className="mb-4 flex items-center gap-1.5 text-xs text-[#CBD5E1]">
                <Link to="/" className="hover:text-white hover:underline transition-colors">
                  Home
                </Link>
                <span aria-hidden="true" className="text-white/40">/</span>
                <span className="font-medium text-white">About Us</span>
              </nav>
            </div>
            <div
              className="ph-hero-fade"
              style={{
                ['--ph-duration' as string]: '450ms',
                ['--ph-delay' as string]: '40ms',
              }}
            >
              <Eyebrow dark className="mb-2.5">
                ABOUT US
              </Eyebrow>
            </div>
            <h1
              className="ph-hero-up font-display text-3xl sm:text-4xl lg:text-[2.75rem] xl:text-[3rem] font-semibold text-white tracking-tight leading-[1.1] text-balance mb-3.5"
              style={{
                ['--ph-duration' as string]: '600ms',
                ['--ph-delay' as string]: '100ms',
              }}
            >
              About Prime Housing
            </h1>
            <p
              className="ph-hero-up text-sm sm:text-base text-[#E2E8F0] leading-relaxed max-w-[46ch]"
              style={{
                ['--ph-duration' as string]: '600ms',
                ['--ph-delay' as string]: '180ms',
              }}
            >
              {tagline ||
                'A trusted real estate and land advisory company committed to helping people find the right properties for living, investment and long-term value.'}
            </p>
          </div>
        </div>

        {/* Right Approved Company Image (~55% desktop) + Fixed Curved Orange Divider */}
        <div className="relative bg-[#0C2D6B] min-h-[220px] sm:min-h-[280px] lg:min-h-full overflow-hidden">
          {/* Mobile horizontal curved divider */}
          <svg
            aria-hidden="true"
            viewBox="0 0 100 12"
            preserveAspectRatio="none"
            className="lg:hidden absolute inset-x-0 -top-px w-full h-5 sm:h-6 z-20 pointer-events-none"
          >
            <path d="M0,0 L100,0 L100,3 Q50,12 0,3 Z" fill="#071A40" />
            <path d="M0,3 Q50,12 100,3" fill="none" stroke="#F47C1C" strokeWidth="1.15" />
          </svg>

          {/* Desktop vertical curved divider */}
          <svg
            aria-hidden="true"
            viewBox="0 0 80 400"
            preserveAspectRatio="none"
            className="hidden lg:block absolute inset-y-0 -left-px h-full w-14 xl:w-16 z-20 pointer-events-none"
          >
            <path d="M0,0 L28,0 Q76,200 28,400 L0,400 Z" fill="#071A40" />
            <path d="M28,0 Q76,200 28,400" fill="none" stroke="#F47C1C" strokeWidth="5.5" />
          </svg>

          <div
            className="ph-hero-fade w-full h-full"
            style={{
              ['--ph-duration' as string]: '650ms',
              ['--ph-delay' as string]: '120ms',
            }}
          >
            <ResilientImage
              src={ASSET_IMAGES.aboutOfficeImg}
              alt="PRIME HOUSING & PROPERTIES real estate advisory office"
              loading="eager"
              className="w-full h-full object-cover object-center"
            />
          </div>
        </div>
      </div>
    </section>
  );
}

export function StoryAndJourneySection({
  aboutIntro,
  aboutBackground,
}: {
  aboutIntro?: string;
  aboutBackground?: string;
}) {
  const { ref: timelineRef, isVisible: timelineVisible, ready: timelineReady } =
    useInViewOnce<HTMLDivElement>({
      threshold: 0.2,
      rootMargin: '0px 0px -40px 0px',
    });

  return (
    <>
      {/* Our Story — Editorial Section */}
      <section
        id="our-story"
        className="full-width-section bg-white border-b border-[#E7E0D8] py-12 lg:py-16"
      >
        <div className="page-container">
          <FadeUp duration={600} className="max-w-4xl mx-auto space-y-4">
            <div>
              <Eyebrow className="mb-1.5">OUR STORY</Eyebrow>
              <h2 className="font-display text-3xl sm:text-[2.15rem] font-medium text-[#0C2D6B] tracking-tight leading-tight text-balance">
                From Land Advisory to Trusted Real Estate Partner
              </h2>
              <div aria-hidden="true" className="mt-3 h-1 w-14 rounded-full bg-[#F47C1C]" />
            </div>

            <p className="text-base italic font-medium text-[#0F766E] leading-relaxed">
              Building Trust. Creating Value. Shaping Your Future.
            </p>

            <p className="text-sm sm:text-base text-[#374151] leading-relaxed">
              {aboutIntro ||
                'Established in 2013, Prime Housing and Properties is committed to providing reliable real estate solutions and creating valuable property investment opportunities.'}
            </p>

            <p className="text-sm sm:text-base text-[#374151] leading-relaxed">
              Founded by{' '}
              <strong className="font-semibold text-[#0C2D6B]">Mr. M. Senthil Kumar (B.Tech)</strong>{' '}
              and <strong className="font-semibold text-[#0C2D6B]">Mr. M. Thomas (MBA)</strong>, the
              company combines professional expertise, industry knowledge and hands-on experience to
              serve buyers, investors and landowners.
            </p>

            <p className="text-sm sm:text-base text-[#4B5563] leading-relaxed">
              {aboutBackground ||
                'With specialized focus across Land Aggregation, Layout Development, and Resale Plot Buying and Selling, we have served 700+ satisfied clients through transparent transactions, practical guidance and a customer-first approach.'}
            </p>
          </FadeUp>
        </div>
      </section>

      {/* Our Journey & Key Milestones — Full-Width Section directly below Our Story */}
      <section
        id="our-journey"
        className="full-width-section bg-[#FFF8F1] border-b border-[#E7E0D8] py-12 lg:py-16"
      >
        <div className="page-container">
          <FadeUp duration={550}>
            <SectionHeading
              eyebrow="OUR JOURNEY"
              title="Our Journey & Key Milestones"
              description="Key milestones shaping our growth, client trust, and real estate advisory focus since 2013."
              centered
            />
          </FadeUp>

          <div ref={timelineRef} className="relative">
            {/* Desktop horizontal orange connecting line */}
            <div
              aria-hidden="true"
              className="hidden lg:block absolute top-[26px] left-[12.5%] right-[12.5%] h-0.5 bg-[#E7E0D8] overflow-hidden"
            >
              <div
                data-ph-ready={timelineReady ? 'true' : undefined}
                data-ph-visible={timelineVisible ? 'true' : 'false'}
                className="ph-process-line w-full h-full bg-[#F47C1C]"
                style={{ ['--ph-delay' as string]: '180ms' }}
              />
            </div>

            {/* Mobile vertical orange connecting line */}
            <div
              aria-hidden="true"
              className="lg:hidden absolute left-[19px] top-4 bottom-4 w-0.5 bg-[#F47C1C]/35"
            />

            <div className="relative grid grid-cols-1 lg:grid-cols-4 gap-5">
              {JOURNEY_MILESTONES.map((item, idx) => {
                const Icon = item.icon;
                return (
                  <FadeUp
                    key={item.title}
                    delay={idx * 100}
                    duration={520}
                    className="h-full pl-12 lg:pl-0 relative"
                  >
                    {/* Mobile dot on vertical line */}
                    <span
                      aria-hidden="true"
                      className="lg:hidden absolute left-0 top-5 size-10 rounded-full bg-white border-2 border-[#F47C1C] text-[#F47C1C] grid place-items-center"
                    >
                      <Icon className="w-4 h-4" strokeWidth={2} />
                    </span>

                    <div className="h-full flex flex-col lg:items-center lg:text-center">
                      {/* Desktop node on horizontal line */}
                      <span
                        aria-hidden="true"
                        className="hidden lg:grid size-[52px] rounded-full bg-white border-2 border-[#F47C1C] text-[#F47C1C] place-items-center mb-5 shrink-0"
                      >
                        <Icon className="w-5 h-5" strokeWidth={1.9} />
                      </span>

                      <div className="w-full h-full p-5 rounded-xl bg-white border border-[#E7E0D8] transition-colors hover:border-[#0C2D6B]/35">
                        <span className="inline-block text-[11px] font-semibold uppercase tracking-wider text-[#F47C1C] font-mono mb-1">
                          {item.badge}
                        </span>
                        <h3 className="text-base font-semibold text-[#0C2D6B]">{item.title}</h3>
                        <p className="mt-1.5 text-xs sm:text-sm text-[#4B5563] leading-relaxed">
                          {item.description}
                        </p>
                      </div>
                    </div>
                  </FadeUp>
                );
              })}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

export function LeadershipAlternatingSection() {
  return (
    <section
      id="our-leadership"
      className="full-width-section bg-white border-b border-[#E7E0D8] py-12 lg:py-16 overflow-x-clip"
    >
      <div className="page-container space-y-10 lg:space-y-12">
        <FadeUp duration={550}>
          <SectionHeading
            eyebrow="Leadership"
            title="Our Leadership"
            description="Led by founders combining engineering discipline, strategic planning, and a customer-first real estate approach."
            centered
          />
        </FadeUp>

        {/* Founder Block: Image Left (40%) / Content Right (60%) — Mobile: Image First */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-12 items-center max-w-5xl mx-auto">
          <SlideLeft duration={650} className="lg:col-span-5">
            <div className="aspect-[4/5] max-w-[360px] mx-auto rounded-2xl overflow-hidden border border-[#E7E0D8] bg-[#EEF3FA] shadow-xs">
              <ResilientImage
                src="/assets/aistudio/M._Senthil_Kumar_e3945d41.png"
                alt="Mr. M. Senthil Kumar (B.Tech) — Founder & Managing Partner, PRIME HOUSING & PROPERTIES"
                className="w-full h-full object-cover object-top"
              />
            </div>
          </SlideLeft>

          <SlideRight duration={650} delay={80} className="lg:col-span-7 space-y-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#F47C1C] mb-1.5">
                FOUNDER MESSAGE
              </p>
              <h3 className="font-display text-2xl sm:text-3xl font-medium text-[#0C2D6B] tracking-tight">
                A Word From Our Founder
              </h3>
            </div>
            <p className="text-sm sm:text-base text-[#374151] leading-relaxed">
              Co-founding Prime Housing and Properties in 2013, Mr. M. Senthil Kumar leads land
              aggregation strategy, layout engineering, statutory DTCP/CMDA approval coordination,
              and on-site technical execution.
            </p>
            <p className="text-sm sm:text-base text-[#4B5563] leading-relaxed">
              His focus remains on connecting buyers and landowners with well-planned layouts,
              clear documentation review support, and dependable project execution across
              Chengalpattu and Chennai growth corridors.
            </p>
            <div className="pt-3 border-t border-[#E7E0D8]">
              <p className="font-display text-lg font-semibold text-[#0C2D6B]">
                Mr. M. Senthil Kumar <span className="text-sm font-normal text-[#4B5563]">(B.Tech)</span>
              </p>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#0F766E] mt-0.5">
                Founder &amp; Managing Partner
              </p>
            </div>
          </SlideRight>
        </div>

        <div aria-hidden="true" className="max-w-5xl mx-auto border-t border-[#E7E0D8]" />

        {/* Co-Founder Block: Content Left (60%) / Image Right (40%) — Mobile: Image First */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-12 items-center max-w-5xl mx-auto">
          <SlideLeft duration={650} delay={80} className="lg:col-span-7 order-2 lg:order-1 space-y-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#F47C1C] mb-1.5">
                CO-FOUNDER MESSAGE
              </p>
              <h3 className="font-display text-2xl sm:text-3xl font-medium text-[#0C2D6B] tracking-tight">
                A Word From Our Co-Founder
              </h3>
            </div>
            <p className="text-sm sm:text-base text-[#374151] leading-relaxed">
              As Co-Founder of Prime Housing and Properties since 2013, Mr. M. Thomas guides
              investor relations, business operations, resale plot advisory, and transparent
              buyer-seller coordination.
            </p>
            <p className="text-sm sm:text-base text-[#4B5563] leading-relaxed">
              Through attentive customer guidance and ethical transaction practices, he supports
              families and investors in evaluating properties suited to their long-term objectives.
            </p>
            <div className="pt-3 border-t border-[#E7E0D8]">
              <p className="font-display text-lg font-semibold text-[#0C2D6B]">
                Mr. M. Thomas <span className="text-sm font-normal text-[#4B5563]">(MBA)</span>
              </p>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#0F766E] mt-0.5">
                Co-Founder &amp; Strategic Director
              </p>
            </div>
          </SlideLeft>

          <SlideRight duration={650} className="lg:col-span-5 order-1 lg:order-2">
            <div className="aspect-[4/5] max-w-[360px] mx-auto rounded-2xl overflow-hidden border border-[#E7E0D8] bg-[#EEF3FA] shadow-xs">
              <ResilientImage
                src="/assets/aistudio/M._Thomas_f4573636.jpeg"
                alt="Mr. M. Thomas (MBA) — Co-Founder & Strategic Director, PRIME HOUSING & PROPERTIES"
                className="w-full h-full object-cover object-top"
              />
            </div>
          </SlideRight>
        </div>
      </div>
    </section>
  );
}

export function VisionMissionValuesSection({
  cmsValues = [],
}: {
  cmsValues?: ContentBlock[];
}) {
  const values =
    cmsValues.length > 0
      ? cmsValues.map((val, idx) => ({
          title: val.title,
          description: val.description,
          icon: DEFAULT_VALUE_ICONS[idx % DEFAULT_VALUE_ICONS.length],
        }))
      : DEFAULT_CORE_VALUES;

  return (
    <section
      id="vision-mission-values"
      className="full-width-section bg-[#FFF8F1] border-b border-[#E7E0D8] py-12 lg:py-16"
    >
      <div className="page-container space-y-12">
        {/* Vision & Mission — Two Equal Balanced Blocks */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
          <FadeUp duration={550} className="h-full">
            <article className="h-full p-7 sm:p-8 bg-white border border-[#E7E0D8] rounded-xl flex flex-col justify-between transition-colors hover:border-[#0C2D6B]/35">
              <div>
                <div className="size-11 rounded-lg bg-[#FEF3E9] border border-[#F47C1C]/25 text-[#F47C1C] grid place-items-center mb-5">
                  <Eye className="w-5 h-5" strokeWidth={1.85} aria-hidden="true" />
                </div>
                <Eyebrow className="mb-1.5">Long-Term Direction</Eyebrow>
                <h2 className="font-display text-2xl sm:text-3xl font-medium text-[#0C2D6B] tracking-tight mb-3">
                  Our Vision
                </h2>
                <p className="text-sm sm:text-base text-[#374151] leading-relaxed">
                  To become one of the most trusted and respected real estate companies by creating
                  lasting value through quality developments, ethical business practices and
                  customer satisfaction.
                </p>
              </div>
              <div className="mt-6 pt-4 border-t border-[#E7E0D8] text-xs font-medium text-[#0F766E] flex items-center gap-2">
                <MapPin className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Serving Chengalpattu &amp; Chennai corridors since 2013</span>
              </div>
            </article>
          </FadeUp>

          <FadeUp delay={100} duration={550} className="h-full">
            <article className="h-full p-7 sm:p-8 bg-white border border-[#E7E0D8] rounded-xl transition-colors hover:border-[#0C2D6B]/35">
              <div className="size-11 rounded-lg bg-[#FEF3E9] border border-[#F47C1C]/25 text-[#F47C1C] grid place-items-center mb-5">
                <Compass className="w-5 h-5" strokeWidth={1.85} aria-hidden="true" />
              </div>
              <Eyebrow className="mb-1.5">Everyday Commitment</Eyebrow>
              <h2 className="font-display text-2xl sm:text-3xl font-medium text-[#0C2D6B] tracking-tight mb-2">
                Our Mission
              </h2>
              <p className="text-sm sm:text-base font-medium text-[#1F2937] leading-relaxed mb-4">
                Our mission is to make property ownership accessible, transparent and rewarding.
              </p>
              <ul className="space-y-2.5">
                {MISSION_BULLETS.map((point) => (
                  <li key={point} className="flex items-start gap-2.5 text-sm text-[#374151] leading-relaxed">
                    <CheckCircle2 className="w-4 h-4 text-[#F47C1C] shrink-0 mt-1" aria-hidden="true" />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </article>
          </FadeUp>
        </div>

        {/* Our Core Values — Compact Icon Grid */}
        <div>
          <FadeUp duration={520}>
            <div className="text-center max-w-2xl mx-auto mb-8">
              <Eyebrow centered className="mb-1.5">What Guides Us</Eyebrow>
              <h2 className="font-display text-2xl sm:text-3xl font-medium text-[#0C2D6B] tracking-tight">
                Our Core Values
              </h2>
            </div>
          </FadeUp>

          <StaggerContainer className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {values.map((val, idx) => {
              const Icon = val.icon;
              return (
                <FadeUp key={val.title} delay={idx * 80} duration={480} className="h-full">
                  <div className="h-full p-5 rounded-xl bg-white border border-[#E7E0D8] flex flex-col items-start transition-colors hover:border-[#0C2D6B]/35">
                    <span className="size-9 rounded-lg bg-[#FEF3E9] text-[#F47C1C] border border-[#F47C1C]/20 grid place-items-center mb-3.5 shrink-0">
                      <Icon className="w-4 h-4" strokeWidth={1.9} aria-hidden="true" />
                    </span>
                    <h3 className="text-sm font-semibold text-[#0C2D6B] mb-1">{val.title}</h3>
                    <p className="text-xs text-[#4B5563] leading-relaxed">{val.description}</p>
                  </div>
                </FadeUp>
              );
            })}
          </StaggerContainer>
        </div>
      </div>
    </section>
  );
}

export function BusinessVerticalsSection({
  cmsServices = [],
}: {
  cmsServices?: ContentBlock[];
}) {
  const verticals = DEFAULT_VERTICALS.map((def, idx) => {
    const override = cmsServices[idx];
    return {
      ...def,
      title: override?.title?.trim() || def.title,
      description: override?.description?.trim() || def.description,
    };
  });

  return (
    <section
      id="core-verticals"
      className="full-width-section bg-white border-b border-[#E7E0D8] py-12 lg:py-16"
    >
      <div className="page-container">
        <FadeUp duration={550}>
          <SectionHeading
            eyebrow="OUR EXPERTISE"
            title="Complete Real Estate Solutions"
            description="Three specialized verticals supporting homebuyers, investors, and landowners."
          />
        </FadeUp>

        <StaggerContainer className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {verticals.map((item, idx) => {
            const Icon = item.icon;
            return (
              <FadeUp key={item.title} delay={idx * 100} duration={550} className="h-full">
                <article className="group h-full rounded-xl bg-[#FFF8F1] border border-[#E7E0D8] overflow-hidden flex flex-col transition-all duration-300 ease-out hover:-translate-y-[3px] hover:border-[#0C2D6B]/45 hover:shadow-lg">
                  <div className="relative aspect-[16/10] bg-[#EEF3FA] overflow-hidden">
                    <ResilientImage
                      src={item.image}
                      alt={item.title}
                      className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
                    />
                  </div>
                  <div className="p-6 flex-1 flex flex-col justify-between gap-4">
                    <div>
                      <div className="size-10 rounded-lg bg-[#FEF3E9] text-[#F47C1C] border border-[#F47C1C]/20 grid place-items-center mb-3.5">
                        <Icon className="w-5 h-5" strokeWidth={1.85} aria-hidden="true" />
                      </div>
                      <h3 className="font-display text-xl font-medium text-[#0C2D6B] mb-2">
                        {item.title}
                      </h3>
                      <p className="text-sm text-[#4B5563] leading-relaxed">{item.description}</p>
                    </div>
                    <Link
                      to={item.to}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F766E] hover:underline w-fit"
                    >
                      <span>{item.linkLabel}</span>
                      <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden="true" />
                    </Link>
                  </div>
                </article>
              </FadeUp>
            );
          })}
        </StaggerContainer>
      </div>
    </section>
  );
}

export function OurApproachSection() {
  const { ref, isVisible, ready } = useInViewOnce<HTMLDivElement>({
    threshold: 0.2,
    rootMargin: '0px 0px -40px 0px',
  });

  return (
    <section
      id="our-approach"
      className="full-width-section bg-[#FFF8F1] border-b border-[#E7E0D8] py-12 lg:py-16"
    >
      <div className="page-container">
        <FadeUp duration={550}>
          <SectionHeading
            eyebrow="How We Work"
            title="Our Approach"
            description="A simple and transparent process for a better property experience."
            centered
          />
        </FadeUp>

        <div ref={ref} className="relative">
          <div
            aria-hidden="true"
            className="hidden lg:block absolute top-11 left-[12.5%] right-[12.5%] h-px bg-[#E7E0D8] overflow-hidden"
          >
            <div
              data-ph-ready={ready ? 'true' : undefined}
              data-ph-visible={isVisible ? 'true' : 'false'}
              className="ph-process-line w-full h-full bg-[#F47C1C]"
              style={{ ['--ph-delay' as string]: '200ms' }}
            />
          </div>

          <div className="relative grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {APPROACH_STEPS.map((item, idx) => {
              const Icon = item.icon;
              return (
                <FadeUp key={item.step} delay={idx * 100} duration={500} className="h-full">
                  <div className="h-full p-6 rounded-xl bg-white border border-[#E7E0D8] flex flex-col items-start lg:items-center lg:text-center transition-colors hover:border-[#0C2D6B]/35">
                    <div className="size-11 rounded-full bg-white border-2 border-[#F47C1C] text-[#F47C1C] grid place-items-center mb-4 shrink-0">
                      <Icon className="w-5 h-5" strokeWidth={1.85} aria-hidden="true" />
                    </div>
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[#F47C1C] font-mono mb-1">
                      Step {item.step}
                    </span>
                    <h3 className="text-base font-semibold text-[#0C2D6B] mb-2">{item.title}</h3>
                    <p className="text-xs sm:text-sm text-[#4B5563] leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                </FadeUp>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

export function DueDiligenceSection() {
  return (
    <section
      id="due-diligence"
      className="full-width-section bg-[#FFF8F1] border-b border-[#E7E0D8] py-12 lg:py-16 overflow-x-clip"
    >
      <div className="page-container">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          <div className="lg:col-span-7 space-y-6">
            <FadeUp duration={550}>
              <Eyebrow className="mb-1.5">Documentation Guidance</Eyebrow>
              <h2 className="font-display text-3xl font-medium text-[#0C2D6B] tracking-tight">
                Approvals &amp; Title Due Diligence
              </h2>
              <p className="mt-2 text-sm sm:text-base text-[#4B5563] leading-relaxed">
                Approval status varies by individual property. We encourage buyers to review the
                following key records independently before booking or registration.
              </p>
            </FadeUp>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {DUE_DILIGENCE_CHECKLIST.map((item, idx) => (
                <FadeUp key={item.title} delay={idx * 70} duration={460} className="h-full">
                  <div className="h-full p-4 rounded-xl bg-white border border-[#E7E0D8] flex items-start gap-3">
                    <Scale className="w-4 h-4 text-[#F47C1C] shrink-0 mt-1" aria-hidden="true" />
                    <div className="min-w-0">
                      <h3 className="text-sm font-semibold text-[#0C2D6B]">{item.title}</h3>
                      <p className="mt-1 text-xs text-[#4B5563] leading-relaxed">{item.detail}</p>
                    </div>
                  </div>
                </FadeUp>
              ))}
            </div>
          </div>

          <SlideRight duration={650} delay={90} className="lg:col-span-5">
            <div className="rounded-2xl overflow-hidden border border-[#E7E0D8] bg-white shadow-xs">
              <div className="aspect-[4/3] bg-[#EEF3FA]">
                <ResilientImage
                  src={ASSET_IMAGES.amenityRoadsImg}
                  alt="Developed layout road infrastructure supporting plotted property inspection"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-4 sm:p-5 border-t border-[#E7E0D8] bg-white">
                <p className="text-xs font-medium text-[#0C2D6B]">
                  Independent verification recommended for every transaction.
                </p>
                <p className="text-xs text-[#4B5563] mt-1">
                  Speak with our team to request available layout plans and copy documents for a
                  specific listing.
                </p>
              </div>
            </div>
          </SlideRight>
        </div>
      </div>
    </section>
  );
}

export function WhyChooseAboutSection({
  cmsWhyChoose = [],
}: {
  cmsWhyChoose?: ContentBlock[];
}) {
  const items =
    cmsWhyChoose.length >= 4
      ? cmsWhyChoose.slice(0, 4).map((item, idx) => ({
          title: item.title,
          description: item.description || DEFAULT_WHY_CHOOSE[idx % DEFAULT_WHY_CHOOSE.length].description,
          icon: DEFAULT_WHY_ICONS[idx % DEFAULT_WHY_ICONS.length],
        }))
      : DEFAULT_WHY_CHOOSE;

  return (
    <section
      id="why-choose-prime"
      className="full-width-section bg-white border-b border-[#E7E0D8] py-12 lg:py-16"
    >
      <div className="page-container">
        <FadeUp duration={550}>
          <SectionHeading
            eyebrow="Why Choose Us"
            title="Why Choose Prime Housing"
            description="Practical experience, transparent communication, and attentive guidance across every stage."
          />
        </FadeUp>

        <StaggerContainer className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {items.map((item, idx) => {
            const Icon = item.icon;
            return (
              <FadeUp key={item.title} delay={idx * 90} duration={500} className="h-full">
                <article className="h-full p-6 rounded-xl bg-[#FFF8F1] border border-[#E7E0D8] transition-colors hover:border-[#0C2D6B]/40">
                  <span className="size-10 rounded-lg bg-[#FEF3E9] text-[#F47C1C] border border-[#F47C1C]/20 grid place-items-center mb-4">
                    <Icon className="w-5 h-5" strokeWidth={1.85} aria-hidden="true" />
                  </span>
                  <h3 className="text-base font-semibold text-[#0C2D6B] mb-1.5">{item.title}</h3>
                  <p className="text-xs sm:text-sm text-[#4B5563] leading-relaxed">
                    {item.description}
                  </p>
                </article>
              </FadeUp>
            );
          })}
        </StaggerContainer>
      </div>
    </section>
  );
}

export function AboutFinalCtaSection() {
  return (
    <section className="full-width-section on-dark bg-[#0C2D6B] text-white">
      <div className="page-container py-12 lg:py-16 space-y-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <FadeUp duration={600} className="lg:col-span-7 space-y-3">
            <Eyebrow dark>Plan Your Visit</Eyebrow>
            <h2 className="font-display text-3xl sm:text-4xl font-medium tracking-tight text-white text-balance">
              Ready to Find Your Ideal Property?
            </h2>
            <p className="text-sm sm:text-base text-[#E2E8F0] leading-relaxed max-w-2xl">
              Connect with our team for professional property guidance and site visit assistance.
            </p>
          </FadeUp>

          <FadeUp
            delay={120}
            duration={550}
            className="lg:col-span-5 flex flex-wrap lg:justify-end items-center gap-3.5 shrink-0"
          >
            <Link
              to="/projects"
              className="inline-flex items-center justify-center px-6 py-3 text-sm font-semibold text-[#1F2937] bg-[#F47C1C] hover:bg-[#DF6B0E] active:scale-[0.98] rounded-lg transition-all duration-200 whitespace-nowrap"
            >
              Book Site Visit
            </Link>
            <Link
              to="/contact"
              className="inline-flex items-center justify-center px-6 py-3 text-sm font-semibold text-white border border-white/80 hover:bg-white/10 active:scale-[0.98] rounded-lg transition-all duration-200 whitespace-nowrap"
            >
              Contact Our Team
            </Link>
          </FadeUp>
        </div>

        {/* Preserved unique Connect With Us official links */}
        <div className="pt-6 border-t border-white/15 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <p className="text-xs font-medium text-[#E2E8F0]">
            Connect With Us on official social channels for updates and property information.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <a
              href={OFFICIAL_FACEBOOK_URL}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Follow PRIME HOUSING & PROPERTIES on Facebook (opens in a new tab)"
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-white/10 hover:bg-white/15 border border-white/20 text-xs font-medium text-white transition-colors"
            >
              <span>Facebook</span>
              <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
            <a
              href={OFFICIAL_INSTAGRAM_URL}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Follow PRIME HOUSING & PROPERTIES on Instagram (opens in a new tab)"
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-white/10 hover:bg-white/15 border border-white/20 text-xs font-medium text-white transition-colors"
            >
              <span>Instagram</span>
              <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
