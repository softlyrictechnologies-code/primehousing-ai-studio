import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ChevronRight } from 'lucide-react';
import { FadeUp } from './home/ScrollMotion';

interface EyebrowProps {
  children: ReactNode;
  dark?: boolean;
  centered?: boolean;
  className?: string;
}

export function Eyebrow({ children, dark = false, centered = false, className = '' }: EyebrowProps) {
  return (
    <p
      className={`text-xs font-semibold tracking-wider uppercase ${
        dark ? 'text-[#F47C1C]' : 'font-medium text-[#0F766E]'
      } ${centered ? 'text-center' : ''} ${className}`}
    >
      {children}
    </p>
  );
}

interface SectionHeadingProps {
  eyebrow: string;
  title: string;
  description?: string;
  action?: { label: string; to: string };
  centered?: boolean;
  className?: string;
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  action,
  centered = false,
  className = '',
}: SectionHeadingProps) {
  if (centered) {
    return (
      <div className={`text-center max-w-2xl mx-auto mb-10 ${className}`}>
        <Eyebrow centered>{eyebrow}</Eyebrow>
        <h2 className="mt-2 font-display text-3xl font-medium tracking-tight text-[#0C2D6B] text-balance">
          {title}
        </h2>
        {description && (
          <p className="mt-2.5 text-sm sm:text-base text-[#4B5563] leading-relaxed">
            {description}
          </p>
        )}
      </div>
    );
  }

  return (
    <div
      className={`flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10 ${className}`}
    >
      <div className="max-w-2xl">
        <Eyebrow>{eyebrow}</Eyebrow>
        <h2 className="mt-2 font-display text-3xl font-medium tracking-tight text-[#0C2D6B]">
          {title}
        </h2>
        {description && (
          <p className="mt-2 text-sm sm:text-base text-[#4B5563] leading-relaxed">
            {description}
          </p>
        )}
      </div>

      {action && (
        <Link
          to={action.to}
          className="group inline-flex items-center gap-1.5 text-sm font-medium text-[#0F766E] hover:underline whitespace-nowrap shrink-0"
        >
          <span>{action.label}</span>
          <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5" />
        </Link>
      )}
    </div>
  );
}

export interface BreadcrumbItem {
  label: string;
  to?: string;
}

export function Breadcrumb({ items }: { items: BreadcrumbItem[] }) {
  return (
    <nav aria-label="Breadcrumb" className="mb-4 flex flex-wrap items-center gap-1.5 text-xs text-[#4B5563]">
      {items.map((item, idx) => {
        const isLast = idx === items.length - 1;
        return (
          <span key={`${item.label}-${idx}`} className="inline-flex items-center gap-1.5 min-w-0">
            {idx > 0 && <ChevronRight className="w-3.5 h-3.5 text-[#D1C9BF] shrink-0" aria-hidden="true" />}
            {item.to && !isLast ? (
              <Link to={item.to} className="hover:text-[#0C2D6B] hover:underline transition-colors">
                {item.label}
              </Link>
            ) : (
              <span className={isLast ? 'font-medium text-[#0C2D6B] truncate max-w-[260px] sm:max-w-none' : ''}>
                {item.label}
              </span>
            )}
          </span>
        );
      })}
    </nav>
  );
}

interface CtaBannerProps {
  eyebrow?: string;
  title?: string;
  description?: string;
  primaryTo?: string;
  primaryLabel?: string;
  secondaryTo?: string;
  secondaryLabel?: string;
  enableScrollAnimations?: boolean;
}

export function CtaBanner({
  eyebrow = 'For Property & Land Owners',
  title = 'Ready to buy or list your verified land?',
  description = 'Share your plot details, location, or visit requirements with our advisory desk. Approved listings and site visits are handled directly with full documentation transparency.',
  primaryTo = '/submit-land',
  primaryLabel = 'Sell Your Plots',
  secondaryTo = '/contact',
  secondaryLabel = 'Contact Our Team',
  enableScrollAnimations = false,
}: CtaBannerProps) {
  return (
    <section className="full-width-section on-dark bg-[#0C2D6B] text-white">
      <div className="page-container py-16 lg:py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <FadeUp disabled={!enableScrollAnimations} duration={600} className="lg:col-span-8">
            <Eyebrow dark>{eyebrow}</Eyebrow>
            <h2 className="mt-2.5 font-display text-3xl sm:text-4xl font-medium tracking-tight text-white text-balance">
              {title}
            </h2>
            <p className="mt-3 text-sm sm:text-base text-[#E2E8F0] leading-relaxed max-w-2xl">
              {description}
            </p>
          </FadeUp>

          <FadeUp
            disabled={!enableScrollAnimations}
            delay={120}
            duration={550}
            className="lg:col-span-4 flex flex-wrap lg:justify-end items-center gap-3.5 shrink-0"
          >
            <Link
              to={primaryTo}
              className="inline-flex items-center justify-center px-6 py-3 text-sm font-semibold text-[#1F2937] bg-[#F47C1C] hover:bg-[#DF6B0E] active:scale-[0.98] rounded-lg transition-all duration-200 whitespace-nowrap"
            >
              {primaryLabel}
            </Link>
            <Link
              to={secondaryTo}
              className="inline-flex items-center justify-center px-6 py-3 text-sm font-semibold text-white border border-white/35 hover:bg-white/10 active:scale-[0.98] rounded-lg transition-all duration-200 whitespace-nowrap"
            >
              {secondaryLabel}
            </Link>
          </FadeUp>
        </div>
      </div>
    </section>
  );
}
