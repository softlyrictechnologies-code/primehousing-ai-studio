import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  Calendar,
  FileCheck2,
  FileSignature,
  Layers,
  Repeat,
  Search,
} from 'lucide-react';
import { ASSET_IMAGES } from '../../assets/media';
import { ResilientImage } from '../ResilientImage';
import { Eyebrow, SectionHeading } from '../SectionPrimitives';
import {
  FadeUp,
  SlideLeft,
  SlideRight,
  StaggerContainer,
  useInViewOnce,
} from './ScrollMotion';

const SERVICE_ITEMS = [
  {
    num: '01',
    title: 'Land Aggregation',
    description:
      'Identifying and consolidating clear-title land parcels to unlock residential, commercial, and long-term investment opportunities.',
    icon: Layers,
  },
  {
    num: '02',
    title: 'Layout Development',
    description:
      'Planning and developing gated residential layouts with blacktop roads, utilities, and statutory DTCP/CMDA approvals.',
    icon: Building2,
  },
  {
    num: '03',
    title: 'Resale Plot Buying & Selling',
    description:
      'Guiding buyers and landowners through fair valuation, documentation review, and transparent resale plot transactions.',
    icon: Repeat,
  },
] as const;

const PROCESS_STEPS = [
  {
    step: '01',
    title: 'Discover Property',
    description: 'Browse plots and approved layouts matched to your location and budget.',
    icon: Search,
  },
  {
    step: '02',
    title: 'Book a Site Visit',
    description: 'Schedule an escorted inspection to evaluate roads, boundaries, and surroundings.',
    icon: Calendar,
  },
  {
    step: '03',
    title: 'Verify Documents',
    description: 'Review parent deeds, EC history, patta, FMB sketch, and layout approvals.',
    icon: FileCheck2,
  },
  {
    step: '04',
    title: 'Complete Registration',
    description: 'Proceed with transparent documentation support through registration and handover.',
    icon: FileSignature,
  },
] as const;

export function OurServicesSection() {
  return (
    <section
      id="services"
      className="full-width-section bg-white border-t border-[#E7E0D8] py-16 lg:py-20"
    >
      <div className="page-container">
        <FadeUp duration={550}>
          <SectionHeading
            eyebrow="Our Services"
            title="Specialized Real Estate Verticals"
            description="Focused expertise serving homebuyers, investors, and landowners across Chennai and Chengalpattu corridors."
          />
        </FadeUp>

        <StaggerContainer className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {SERVICE_ITEMS.map((item, idx) => {
            const Icon = item.icon;
            return (
              <FadeUp key={item.title} delay={idx * 100} duration={550} className="h-full">
                <article className="h-full p-6 sm:p-7 rounded-xl bg-[#FFF8F1] border border-[#E7E0D8] transition-all duration-300 ease-out hover:-translate-y-[3px] hover:border-[#0C2D6B]/45 hover:shadow-lg flex flex-col">
                  <div className="flex items-center justify-between gap-3 mb-5">
                    <div className="size-11 rounded-lg bg-white border border-[#E7E0D8] text-[#0F766E] grid place-items-center shrink-0">
                      <Icon className="w-5 h-5" aria-hidden="true" />
                    </div>
                    <span className="text-xs font-medium text-[#4B5563] font-mono">
                      {item.num}
                    </span>
                  </div>
                  <h3 className="font-display text-xl font-medium text-[#0C2D6B] mb-2">
                    {item.title}
                  </h3>
                  <p className="text-sm text-[#4B5563] leading-relaxed">{item.description}</p>
                </article>
              </FadeUp>
            );
          })}
        </StaggerContainer>
      </div>
    </section>
  );
}

export function HowItWorksSection() {
  const { ref, isVisible, ready } = useInViewOnce<HTMLDivElement>({
    threshold: 0.2,
    rootMargin: '0px 0px -40px 0px',
  });

  return (
    <section
      id="how-it-works"
      className="full-width-section bg-[#FFF8F1] border-t border-[#E7E0D8] py-16 lg:py-20"
    >
      <div className="page-container">
        <FadeUp duration={550}>
          <SectionHeading
            eyebrow="How It Works"
            title="Your Four-Step Property Journey"
            description="A clear, guided process from initial plot discovery through final registration."
            centered
          />
        </FadeUp>

        <div ref={ref} className="relative">
          {/* Desktop horizontal connecting line progression */}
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

          <div className="relative grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-5">
            {PROCESS_STEPS.map((item, idx) => {
              const Icon = item.icon;
              return (
                <FadeUp
                  key={item.step}
                  delay={idx * 110}
                  duration={520}
                  className="h-full"
                >
                  <div className="h-full p-6 rounded-xl bg-white border border-[#E7E0D8] flex flex-col items-start lg:items-center lg:text-center transition-colors hover:border-[#0C2D6B]/35">
                    <div className="relative size-11 rounded-full bg-[#0C2D6B] text-white grid place-items-center mb-4 shrink-0">
                      <Icon className="w-5 h-5" aria-hidden="true" />
                    </div>
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[#F47C1C] font-mono mb-1">
                      Step {item.step}
                    </span>
                    <h3 className="text-base font-semibold text-[#0C2D6B] mb-2">
                      {item.title}
                    </h3>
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

interface AboutSummarySectionProps {
  aboutIntro?: string;
}

export function AboutSummarySection({ aboutIntro }: AboutSummarySectionProps) {
  return (
    <section
      id="about-prime"
      className="full-width-section bg-white border-t border-[#E7E0D8] py-16 lg:py-20 overflow-x-clip"
    >
      <div className="page-container">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          <SlideLeft duration={650} className="lg:col-span-6 space-y-4">
            <Eyebrow>About Prime Housing &amp; Properties · Est. 2013</Eyebrow>
            <h2 className="font-display text-3xl sm:text-4xl font-medium text-[#0C2D6B] tracking-tight text-balance">
              Building Trust. Creating Value. Shaping Your Future.
            </h2>
            <p className="text-sm sm:text-base text-[#374151] leading-relaxed">
              {aboutIntro ||
                'Established in 2013, Prime Housing and Properties specializes in Land Aggregation, Layout Development, and Resale Plot Buying and Selling—serving 700+ satisfied clients with transparent transactions and customer-first guidance.'}
            </p>
            <p className="text-sm text-[#4B5563] leading-relaxed">
              We understand that owning land is more than a purchase; it represents a family goal, a long-term investment, and a foundation for the future.
            </p>
            <div className="pt-2 flex flex-wrap items-center gap-3.5">
              <Link
                to="/about"
                className="group inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#0C2D6B] hover:bg-[#092252] active:scale-[0.98] rounded-lg transition-all duration-200 whitespace-nowrap"
              >
                <span>Read More</span>
                <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden="true" />
              </Link>
              <Link
                to="/contact"
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-[#0C2D6B] bg-white border border-[#0C2D6B] hover:bg-[#EEF3FA] rounded-lg transition-colors whitespace-nowrap"
              >
                <span>Contact Our Team</span>
              </Link>
            </div>
          </SlideLeft>

          <SlideRight duration={650} delay={90} className="lg:col-span-6">
            <div className="rounded-2xl overflow-hidden border border-[#E7E0D8] bg-[#FFF8F1] shadow-sm">
              <div className="aspect-[16/10] bg-[#EEF3FA]">
                <ResilientImage
                  src={ASSET_IMAGES.aboutOfficeImg}
                  alt="PRIME HOUSING & PROPERTIES advisory office"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </SlideRight>
        </div>
      </div>
    </section>
  );
}

export function SellYourLandSection() {
  return (
    <section
      id="sell-your-land"
      className="full-width-section bg-[#FFF8F1] border-t border-[#E7E0D8] py-16 lg:py-20 overflow-x-clip"
    >
      <div className="page-container">
        <div className="rounded-2xl bg-white border border-[#E7E0D8] overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-center">
          <SlideLeft duration={650} className="lg:col-span-6 p-7 sm:p-10 lg:p-12 space-y-4">
            <Eyebrow>For Landowners &amp; Sellers</Eyebrow>
            <h2 className="font-display text-3xl sm:text-4xl font-medium text-[#0C2D6B] tracking-tight text-balance">
              Sell Your Land With Clarity &amp; Fair Valuation
            </h2>
            <p className="text-sm sm:text-base text-[#4B5563] leading-relaxed">
              Submit your plot or acreage details for direct resale, outright purchase evaluation, or layout development partnership across Chennai and Chengalpattu corridors.
            </p>
            <div className="pt-2">
              <Link
                to="/submit-land"
                className="group inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-[#1F2937] bg-[#F47C1C] hover:bg-[#DF6B0E] active:scale-[0.98] rounded-lg transition-all duration-200 whitespace-nowrap"
              >
                <span>Submit Your Land</span>
                <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden="true" />
              </Link>
            </div>
          </SlideLeft>

          <SlideRight duration={650} delay={90} className="lg:col-span-6 h-full">
            <div className="aspect-[16/10] lg:aspect-auto lg:h-full min-h-[260px] bg-[#EEF3FA] overflow-hidden">
              <ResilientImage
                src={ASSET_IMAGES.heroPlotsSunset}
                alt="Developed land and plotted layout ready for valuation"
                className="w-full h-full object-cover"
              />
            </div>
          </SlideRight>
        </div>
      </div>
    </section>
  );
}
