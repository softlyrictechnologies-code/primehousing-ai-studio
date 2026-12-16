import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ChevronRight } from 'lucide-react';

interface EyebrowProps {
  children: ReactNode;
  dark?: boolean;
  centered?: boolean;
  className?: string;
}

export function Eyebrow({ children, dark = false, centered = false, className = '' }: EyebrowProps) {
  return (
    <div
      className={`inline-flex items-center gap-2.5 text-xs font-bold uppercase tracking-[0.14em] ${
        dark ? 'text-[#FDBA74]' : 'text-[#EA580C]'
      } ${centered ? 'justify-center' : ''} ${className}`}
    >
      <span
        aria-hidden="true"
        className={`h-[1.5px] w-6 shrink-0 ${dark ? 'bg-[#F47C1C]' : 'bg-[#F47C1C]'}`}
      />
      <span>{children}</span>
      {centered && (
        <span
          aria-hidden="true"
          className={`h-[1.5px] w-6 shrink-0 ${dark ? 'bg-[#F47C1C]' : 'bg-[#F47C1C]'}`}
        />
      )}
    </div>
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
        <h2 className="mt-2 font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#111827] text-balance">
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
        <h2 className="mt-2 font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#111827]">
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
          className="group inline-flex items-center gap-1.5 text-sm font-semibold text-[#8A0257] hover:text-[#6F0146] hover:underline whitespace-nowrap shrink-0"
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
}

export function CtaBanner({
  eyebrow = 'For Property & Land Owners',
  title = 'Ready to buy or list your verified land?',
  description = 'Share your plot details, location, or visit requirements with our advisory desk. Approved listings and site visits are handled directly with full documentation transparency.',
  primaryTo = '/submit-land',
  primaryLabel = 'Sell Your Plots',
  secondaryTo = '/contact',
  secondaryLabel = 'Book a Site Visit',
}: CtaBannerProps) {
  return (
    <section className="full-width-section py-14 lg:py-20 bg-[#FAF6F2]">
      <div className="page-container">
        <div className="on-dark relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#10347A] via-[#0C2D6B] to-[#071A40] px-6 py-12 sm:px-12 sm:py-16 text-white shadow-[0_24px_60px_-24px_rgba(7,26,64,0.55)]">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 -right-16 size-72 rounded-full bg-[#F47C1C]/20 blur-3xl"
          />
          <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-8">
              <Eyebrow dark>{eyebrow}</Eyebrow>
              <h2 className="mt-3 font-display text-3xl sm:text-4xl font-bold tracking-tight text-white text-balance">
                {title}
              </h2>
              <p className="mt-3 text-sm sm:text-base text-[#E2E8F0] leading-relaxed max-w-2xl">
                {description}
              </p>
            </div>

            <div className="lg:col-span-4 flex flex-wrap lg:justify-end items-center gap-3.5 shrink-0">
              <Link
                to={primaryTo}
                className="inline-flex items-center justify-center px-6 py-3 text-sm font-semibold text-white bg-[#E05E08] hover:bg-[#C64F03] active:scale-[0.98] rounded-full shadow-lg shadow-black/20 transition-all whitespace-nowrap"
              >
                {primaryLabel}
              </Link>
              <Link
                to={secondaryTo}
                className="inline-flex items-center justify-center px-6 py-3 text-sm font-semibold text-[#0C2D6B] bg-white hover:bg-[#EEF3FA] active:scale-[0.98] rounded-full transition-all whitespace-nowrap"
              >
                {secondaryLabel}
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
