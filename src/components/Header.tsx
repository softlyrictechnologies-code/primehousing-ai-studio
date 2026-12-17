import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { ChevronDown, ChevronRight, Menu, MessageCircle, Phone, X } from 'lucide-react';
import type { Project } from '../types/realEstate';
import {
  OFFICIAL_LOGO_URL,
  OFFICIAL_WHATSAPP_DISPLAY,
  buildWhatsAppUrl,
} from '../constants/brand';
import { sanitizeTelHref } from '../utils/urlSecurity';
import { MobileNavigation } from './MobileNavigation';

interface HeaderProps {
  publishedProjects: Project[];
  contactPhone: string;
  onEnquireNow: () => void;
}

export function Header({ publishedProjects, contactPhone, onEnquireNow }: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [desktopPropsOpen, setDesktopPropsOpen] = useState(false);
  const [desktopProjectsOpen, setDesktopProjectsOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  const dropdownRef = useRef<HTMLDivElement>(null);
  const location = useLocation();

  useEffect(() => {
    setMobileMenuOpen(false);
    setDesktopPropsOpen(false);
    setDesktopProjectsOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDesktopPropsOpen(false);
        setDesktopProjectsOpen(false);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setDesktopPropsOpen(false);
        setDesktopProjectsOpen(false);
        setMobileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    window.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      window.removeEventListener('keydown', handleEscape);
    };
  }, []);

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `whitespace-nowrap shrink-0 text-sm font-medium transition-colors py-1 border-b-2 ${
      isActive
        ? 'text-[#0C2D6B] border-[#0C2D6B]'
        : 'text-[#374151] border-transparent hover:text-[#0C2D6B]'
    }`;

  const isPropertiesSectionActive = location.pathname.startsWith('/properties');
  const isProjectsSectionActive = location.pathname.startsWith('/projects');
  const resolvedPhone = contactPhone || OFFICIAL_WHATSAPP_DISPLAY;
  const phoneHref = sanitizeTelHref(resolvedPhone);
  const whatsappUrl = buildWhatsAppUrl();

  return (
    <header
      className={`full-width-section sticky top-0 z-40 transition-shadow duration-200 border-b border-[#E7E0D8] ${
        scrolled
          ? 'bg-white/98 backdrop-blur-md shadow-[0_8px_24px_-14px_rgba(12,45,107,0.22)]'
          : 'bg-white/95 backdrop-blur-sm'
      }`}
    >
      <div className="page-container h-[78px] sm:h-[88px] flex items-center justify-between gap-4 xl:gap-8">
        {/* Zone 1: PRIME Brand Logo */}
        <Link to="/" className="inline-flex items-center shrink-0" aria-label="PRIME HOUSING & PROPERTIES Home">
          <img
            src={OFFICIAL_LOGO_URL}
            alt="PRIME HOUSING & PROPERTIES logo"
            referrerPolicy="no-referrer"
            className="w-[128px] sm:w-[156px] h-auto object-contain shrink-0"
          />
        </Link>

        {/* Zone 2: Single-line Primary Navigation */}
        <nav className="hidden lg:flex items-center gap-5 xl:gap-6" aria-label="Main navigation">
          <NavLink to="/" end className={navLinkClass}>
            Home
          </NavLink>

          <NavLink to="/about" className={navLinkClass}>
            About
          </NavLink>

          {/* Properties Hover & Click Dropdown */}
          <div
            ref={dropdownRef}
            className="relative"
            onMouseEnter={() => setDesktopPropsOpen(true)}
            onMouseLeave={() => {
              setDesktopPropsOpen(false);
              setDesktopProjectsOpen(false);
            }}
          >
            <div className="inline-flex items-center gap-1">
              <NavLink
                to="/properties"
                className={() =>
                  `whitespace-nowrap shrink-0 text-sm font-medium transition-colors py-1 border-b-2 ${
                    isPropertiesSectionActive
                      ? 'text-[#0C2D6B] border-[#0C2D6B]'
                      : 'text-[#374151] border-transparent hover:text-[#0C2D6B]'
                  }`
                }
              >
                Properties
              </NavLink>
              <button
                type="button"
                aria-label="Toggle Properties menu"
                aria-expanded={desktopPropsOpen}
                onClick={() => setDesktopPropsOpen((prev) => !prev)}
                className="p-0.5 text-[#374151] hover:text-[#0C2D6B] cursor-pointer"
              >
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform duration-150 ${
                    desktopPropsOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>
            </div>

            {desktopPropsOpen && (
              <div className="absolute left-1/2 -translate-x-1/2 top-full pt-2.5 w-56 z-50">
                <div className="bg-white border border-[#E7E0D8] rounded-xl shadow-[0_18px_40px_-12px_rgba(12,45,107,0.22)] py-1.5 animate-modal-in">
                  <div
                    className="relative"
                    onMouseEnter={() => setDesktopProjectsOpen(true)}
                    onMouseLeave={() => setDesktopProjectsOpen(false)}
                  >
                    <button
                      type="button"
                      onClick={() => setDesktopProjectsOpen((prev) => !prev)}
                      aria-expanded={desktopProjectsOpen}
                      className="w-full px-4 py-2.5 text-left text-sm font-medium text-[#1F2937] hover:bg-[#FFF8F1] hover:text-[#0C2D6B] flex items-center justify-between gap-2 transition-colors cursor-pointer"
                    >
                      <span>Projects</span>
                      <ChevronRight className="w-4 h-4 text-[#0F766E]" />
                    </button>

                    {desktopProjectsOpen && (
                      <div className="absolute left-full top-0 pl-1.5 w-64 z-50">
                        <div className="bg-white border border-[#E7E0D8] rounded-xl shadow-[0_18px_40px_-12px_rgba(12,45,107,0.22)] py-1.5 max-h-80 overflow-y-auto animate-modal-in">
                          <Link
                            to="/projects"
                            className="block px-4 py-2 text-xs font-semibold text-[#0C2D6B] hover:bg-[#EEF3FA] border-b border-[#E7E0D8]"
                          >
                            All Published Projects
                          </Link>
                          {publishedProjects.length === 0 ? (
                            <div className="px-4 py-2.5 text-xs text-[#4B5563]">
                              No published projects available
                            </div>
                          ) : (
                            publishedProjects.map((project) => (
                              <Link
                                key={project.id}
                                to={`/projects/${project.slug}`}
                                className="block px-4 py-2.5 text-sm font-medium text-[#1F2937] hover:bg-[#EBF7F5] hover:text-[#0F766E] transition-colors truncate"
                              >
                                {project.name}
                              </Link>
                            ))
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  <Link
                    to="/properties"
                    className="block px-4 py-2.5 text-sm font-medium text-[#1F2937] hover:bg-[#EBF7F5] hover:text-[#0F766E] transition-colors"
                  >
                    All Plots &amp; Properties
                  </Link>
                  <Link
                    to="/properties?type=Residential+Plot"
                    className="block px-4 py-2 text-xs font-medium text-[#4B5563] hover:bg-[#FFF8F1] hover:text-[#0C2D6B] transition-colors"
                  >
                    Residential Plots
                  </Link>
                  <Link
                    to="/properties?type=Villa"
                    className="block px-4 py-2 text-xs font-medium text-[#4B5563] hover:bg-[#FFF8F1] hover:text-[#0C2D6B] transition-colors"
                  >
                    Villas &amp; Estates
                  </Link>
                  <Link
                    to="/properties?type=Agricultural+Land"
                    className="block px-4 py-2 text-xs font-medium text-[#4B5563] hover:bg-[#FFF8F1] hover:text-[#0C2D6B] transition-colors"
                  >
                    Farm &amp; Agricultural Land
                  </Link>
                  <Link
                    to="/properties?type=Commercial+Land"
                    className="block px-4 py-2 text-xs font-medium text-[#4B5563] hover:bg-[#FFF8F1] hover:text-[#0C2D6B] transition-colors"
                  >
                    Commercial &amp; Apartments
                  </Link>
                </div>
              </div>
            )}
          </div>

          <NavLink
            to="/projects"
            className={() =>
              `whitespace-nowrap shrink-0 text-sm font-medium transition-colors py-1 border-b-2 ${
                isProjectsSectionActive
                  ? 'text-[#0C2D6B] border-[#0C2D6B]'
                  : 'text-[#374151] border-transparent hover:text-[#0C2D6B]'
              }`
            }
          >
            Projects
          </NavLink>

          <NavLink to="/submit-land" className={navLinkClass}>
            Submit Land
          </NavLink>

          <NavLink to="/contact" className={navLinkClass}>
            Contact
          </NavLink>
        </nav>

        {/* Zone 3: Click-to-call, WhatsApp & Prominent Enquire Now CTA */}
        <div className="flex items-center gap-2.5 shrink-0">
          {phoneHref && (
            <a
              href={phoneHref}
              aria-label={`Call ${resolvedPhone}`}
              title={`Call ${resolvedPhone}`}
              className="hidden sm:inline-flex items-center justify-center gap-1.5 h-10 px-3 text-xs font-semibold text-[#0C2D6B] bg-[#EEF3FA] hover:bg-[#E2EAF7] rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <Phone className="w-3.5 h-3.5 text-[#0F766E] shrink-0" />
              <span className="hidden xl:inline tabular-nums">{resolvedPhone}</span>
            </a>
          )}

          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Chat on WhatsApp (${OFFICIAL_WHATSAPP_DISPLAY})`}
            title={`WhatsApp (${OFFICIAL_WHATSAPP_DISPLAY})`}
            className="hidden sm:inline-flex items-center justify-center w-10 h-10 text-[#0F766E] bg-[#EBF7F5] hover:bg-[#D8EFEA] rounded-lg transition-colors shrink-0"
          >
            <MessageCircle className="w-4 h-4" />
          </a>

          <button
            type="button"
            onClick={onEnquireNow}
            className="hidden sm:inline-flex items-center justify-center gap-2 h-10 px-4 xl:px-5 text-sm font-semibold text-[#1F2937] bg-[#F47C1C] hover:bg-[#DF6B0E] active:scale-[0.98] rounded-lg transition-all whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>Enquire Now</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg text-[#1F2937] hover:bg-[#FFF8F1] cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      <MobileNavigation
        open={mobileMenuOpen}
        publishedProjects={publishedProjects}
        contactPhone={resolvedPhone}
        onEnquireNow={onEnquireNow}
        onClose={() => setMobileMenuOpen(false)}
      />
    </header>
  );
}
