import { useEffect, useRef, useState, type TouchEvent } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import { ASSET_IMAGES } from '../assets/media';
import type { HeroBanner } from '../types/realEstate';
import { sanitizeImageUrl, sanitizeSafeUrl } from '../utils/urlSecurity';
import { Eyebrow } from './SectionPrimitives';
import { usePrefersReducedMotion } from './home/ScrollMotion';

interface HeroSplitSectionProps {
  eyebrow: string;
  headline: string;
  subheadline: string;
  banners: HeroBanner[];
  onEnquireNow: () => void;
}

const AUTO_ADVANCE_MS = 5500;
const SWIPE_THRESHOLD_PX = 40;

function SlideImage({
  banner,
  isFirst,
}: {
  banner: HeroBanner;
  isFirst: boolean;
}) {
  const [failed, setFailed] = useState(false);
  const desktopSrc = sanitizeImageUrl(banner.desktopImageUrl, {
    allowBlob: false,
    allowDataImage: false,
  });
  const mobileSrc = sanitizeImageUrl(banner.mobileImageUrl, {
    allowBlob: false,
    allowDataImage: false,
  });

  useEffect(() => {
    setFailed(false);
  }, [desktopSrc, mobileSrc]);

  const effectiveDesktop = !failed && desktopSrc ? desktopSrc : ASSET_IMAGES.heroEstateImg;
  const effectiveMobile = !failed && mobileSrc ? mobileSrc : '';

  return (
    <picture className="block w-full h-full">
      {effectiveMobile && <source media="(max-width: 1023px)" srcSet={effectiveMobile} />}
      <img
        src={effectiveDesktop}
        alt={banner.altText || banner.title || 'Prime Housing & Properties featured showcase'}
        loading={isFirst ? 'eager' : 'lazy'}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="w-full h-full object-cover object-center"
      />
    </picture>
  );
}

export function HeroSplitSection({
  eyebrow,
  headline,
  subheadline,
  banners,
  onEnquireNow,
}: HeroSplitSectionProps) {
  const prefersReducedMotion = usePrefersReducedMotion();
  const [activeIndex, setActiveIndex] = useState(0);
  const [userPaused, setUserPaused] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const touchStartX = useRef<number | null>(null);

  const count = banners.length;
  const hasMultiple = count > 1;
  const safeIndex = count > 0 ? activeIndex % count : 0;

  useEffect(() => {
    if (safeIndex !== activeIndex) {
      setActiveIndex(safeIndex);
    }
  }, [activeIndex, safeIndex]);

  const isAutoPaused = userPaused || isHovered || isFocused || prefersReducedMotion;

  useEffect(() => {
    if (!hasMultiple || isAutoPaused) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % count);
    }, AUTO_ADVANCE_MS);
    return () => window.clearInterval(timer);
  }, [hasMultiple, isAutoPaused, count]);

  const goTo = (index: number) => {
    if (count === 0) return;
    setActiveIndex(((index % count) + count) % count);
  };

  const handlePrev = () => goTo(safeIndex - 1);
  const handleNext = () => goTo(safeIndex + 1);

  const handleTouchStart = (e: TouchEvent<HTMLDivElement>) => {
    if (!hasMultiple) return;
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: TouchEvent<HTMLDivElement>) => {
    if (!hasMultiple || touchStartX.current === null) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
    const delta = endX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(delta) >= SWIPE_THRESHOLD_PX) {
      if (delta < 0) handleNext();
      else handlePrev();
    }
  };

  return (
    <section
      aria-label="Featured real estate showcase"
      className="full-width-section on-dark relative bg-[#071A40] text-white overflow-hidden"
    >
      <div className="grid grid-cols-1 lg:grid-cols-[45%_55%] lg:min-h-[520px] xl:min-h-[560px]">
        {/* Left Fixed Navy Content Panel (~45% on desktop) */}
        <div className="relative z-10 bg-[#071A40] flex items-center">
          <div className="w-full max-w-[560px] lg:ml-auto px-4 sm:px-6 lg:pl-10 lg:pr-8 xl:pr-10 pt-10 pb-10 sm:pt-12 sm:pb-12 lg:pt-16 lg:pb-28">
            <div>
              <div
                className="ph-hero-fade"
                style={{
                  ['--ph-duration' as string]: '450ms',
                  ['--ph-delay' as string]: '0ms',
                }}
              >
                <Eyebrow dark className="mb-3">
                  {eyebrow}
                </Eyebrow>
              </div>
              <h1
                className="ph-hero-up font-display text-3xl sm:text-4xl lg:text-[2.75rem] xl:text-[3.25rem] font-semibold text-white tracking-tight leading-[1.09] text-balance mb-4"
                style={{
                  ['--ph-duration' as string]: '600ms',
                  ['--ph-delay' as string]: '80ms',
                }}
              >
                {headline}
              </h1>
              <p
                className="ph-hero-up text-sm sm:text-base lg:text-[1.05rem] text-[#E2E8F0] leading-relaxed max-w-[46ch] mb-7"
                style={{
                  ['--ph-duration' as string]: '600ms',
                  ['--ph-delay' as string]: '160ms',
                }}
              >
                {subheadline}
              </p>

              <div className="flex flex-wrap items-center gap-3.5">
                <button
                  type="button"
                  onClick={onEnquireNow}
                  className="ph-hero-up inline-flex items-center justify-center px-6 py-3 text-sm font-semibold text-[#1F2937] bg-[#F47C1C] hover:bg-[#DF6B0E] active:scale-[0.98] rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                  style={{
                    ['--ph-duration' as string]: '500ms',
                    ['--ph-delay' as string]: '240ms',
                  }}
                >
                  Enquire Now
                </button>
                <Link
                  to="/submit-land"
                  className="ph-hero-up inline-flex items-center justify-center px-6 py-3 text-sm font-semibold text-white border border-white/85 hover:bg-white/10 active:scale-[0.98] rounded-lg transition-colors whitespace-nowrap"
                  style={{
                    ['--ph-duration' as string]: '500ms',
                    ['--ph-delay' as string]: '330ms',
                  }}
                >
                  Submit Land
                </Link>
              </div>
            </div>
          </div>
        </div>

        {/* Right Advertisement Carousel Area (~55% on desktop) */}
        <div
          className="relative bg-[#0C2D6B] min-h-[260px] sm:min-h-[340px] lg:min-h-full overflow-hidden"
          role={count > 0 ? 'region' : undefined}
          aria-roledescription={count > 0 ? 'carousel' : undefined}
          aria-label={count > 0 ? 'Hero advertisements' : undefined}
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
          onFocus={() => setIsFocused(true)}
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
              setIsFocused(false);
            }
          }}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          {/* Permanent Horizontal Curved Orange Divider (mobile / tablet stacked layout) */}
          <svg
            aria-hidden="true"
            viewBox="0 0 100 12"
            preserveAspectRatio="none"
            className="lg:hidden absolute inset-x-0 -top-px w-full h-5 sm:h-6 z-20 pointer-events-none"
          >
            <path d="M0,0 L100,0 L100,3 Q50,12 0,3 Z" fill="#071A40" />
            <path d="M0,3 Q50,12 100,3" fill="none" stroke="#F47C1C" strokeWidth="1.15" />
          </svg>

          {/* Permanent Vertical Curved Orange Divider (desktop split layout) */}
          <svg
            aria-hidden="true"
            viewBox="0 0 80 400"
            preserveAspectRatio="none"
            className="hidden lg:block absolute inset-y-0 -left-px h-full w-14 xl:w-16 z-20 pointer-events-none"
          >
            <path d="M0,0 L28,0 Q76,200 28,400 L0,400 Z" fill="#071A40" />
            <path d="M28,0 Q76,200 28,400" fill="none" stroke="#F47C1C" strokeWidth="5.5" />
          </svg>

          {/* Subtle bottom gradient for carousel control contrast */}
          {hasMultiple && (
            <div
              aria-hidden="true"
              className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#071A40]/55 to-transparent z-10 pointer-events-none"
            />
          )}

          {/* Slides or Graceful Fallback Image (smooth fade-in independent of curved divider) */}
          <div
            className="ph-hero-fade w-full h-full"
            style={{
              ['--ph-duration' as string]: '650ms',
              ['--ph-delay' as string]: '140ms',
            }}
          >
            {count === 0 ? (
              <img
                src={ASSET_IMAGES.heroEstateImg}
                alt="Panoramic landscape view of plotted residential estate"
                loading="eager"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-center"
              />
            ) : (
              <div className="relative w-full h-full min-h-[260px] sm:min-h-[340px] lg:min-h-full">
              {banners.map((banner, idx) => {
                const isActive = idx === safeIndex;
                const safeHref = sanitizeSafeUrl(banner.redirectUrl, { allowRelative: true });
                const isRelative = safeHref.startsWith('/');
                const slideClasses = `absolute inset-0 w-full h-full ${
                  prefersReducedMotion ? '' : 'transition-opacity duration-700 ease-in-out'
                } ${isActive ? 'opacity-100 z-[2]' : 'opacity-0 z-[1] pointer-events-none'}`;

                if (safeHref) {
                  return isRelative ? (
                    <Link
                      key={banner.id}
                      to={safeHref}
                      aria-hidden={!isActive}
                      tabIndex={isActive ? 0 : -1}
                      aria-label={banner.altText || banner.title}
                      className={slideClasses}
                    >
                      <SlideImage banner={banner} isFirst={idx === 0} />
                    </Link>
                  ) : (
                    <a
                      key={banner.id}
                      href={safeHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-hidden={!isActive}
                      tabIndex={isActive ? 0 : -1}
                      aria-label={banner.altText || banner.title}
                      className={slideClasses}
                    >
                      <SlideImage banner={banner} isFirst={idx === 0} />
                    </a>
                  );
                }

                return (
                  <div
                    key={banner.id}
                    aria-hidden={!isActive}
                    className={slideClasses}
                  >
                    <SlideImage banner={banner} isFirst={idx === 0} />
                  </div>
                );
              })}
              </div>
            )}
          </div>

          {/* Carousel Navigation Controls (hidden when 0 or 1 banner) */}
          {hasMultiple && (
            <>
              <button
                type="button"
                onClick={handlePrev}
                aria-label="Previous banner"
                className="absolute left-3 lg:left-16 top-1/2 -translate-y-1/2 z-30 size-9 sm:size-10 rounded-full bg-[#071A40]/65 hover:bg-[#071A40]/90 text-white border border-white/25 grid place-items-center transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={handleNext}
                aria-label="Next banner"
                className="absolute right-3 sm:right-4 top-1/2 -translate-y-1/2 z-30 size-9 sm:size-10 rounded-full bg-[#071A40]/65 hover:bg-[#071A40]/90 text-white border border-white/25 grid place-items-center transition-colors cursor-pointer"
              >
                <ChevronRight className="w-5 h-5" aria-hidden="true" />
              </button>

              {/* Pagination Dots + Accessible Pause/Play Toggle (positioned above 50:50 floating search overlap) */}
              <div className="absolute inset-x-0 bottom-[92px] sm:bottom-[82px] lg:bottom-[86px] z-30 flex items-center justify-center gap-3 px-4 lg:pl-14">
                <div
                  className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#071A40]/60 backdrop-blur-[2px] border border-white/15"
                  role="tablist"
                  aria-label="Choose banner slide"
                >
                  {banners.map((banner, idx) => {
                    const active = idx === safeIndex;
                    return (
                      <button
                        key={banner.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        aria-label={`Go to banner ${idx + 1}: ${banner.title}`}
                        onClick={() => goTo(idx)}
                        className={`h-2 rounded-full transition-all cursor-pointer ${
                          active
                            ? 'w-6 bg-[#F47C1C]'
                            : 'w-2 bg-white/60 hover:bg-white/90'
                        }`}
                      />
                    );
                  })}
                </div>

                {!prefersReducedMotion && (
                  <button
                    type="button"
                    onClick={() => setUserPaused((prev) => !prev)}
                    aria-label={userPaused ? 'Resume banner slideshow' : 'Pause banner slideshow'}
                    aria-pressed={userPaused}
                    className="size-7 rounded-full bg-[#071A40]/60 hover:bg-[#071A40]/90 text-white border border-white/20 grid place-items-center transition-colors cursor-pointer"
                  >
                    {userPaused ? (
                      <Play className="w-3.5 h-3.5 ml-0.5" aria-hidden="true" />
                    ) : (
                      <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
