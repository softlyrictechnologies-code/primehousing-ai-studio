import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { ChevronDown, ChevronRight, Mail, MapPin, Menu, Phone, X } from 'lucide-react';
import { EMPTY_WEBSITE_CONTENT, getPublicSiteContent } from '../services/publicSiteContent';
import { PROJECTS_UPDATED_EVENT, getPublishedProjects } from '../services/projectService';
import type { Project, WebsiteContent } from '../types/realEstate';
import { SocialSidebar } from './SocialSidebar';
import { sanitizeMailtoHref, sanitizeTelHref } from '../utils/urlSecurity';

const BRAND_NAME = 'PRIME HOUSING';
const LOGO_URL =
  'https://firebasestorage.googleapis.com/v0/b/prime-housing-72330.firebasestorage.app/o/logo.png?alt=media&token=1f4ff1d7-9db1-44dd-b7fb-92740bb7b1b7';
const WHATSAPP_URL = 'https://wa.me/919042461234';
const WHATSAPP_DISPLAY = '+91 90424 61234';
const INSTAGRAM_URL = 'https://www.instagram.com/primehousing.properties';
const FACEBOOK_URL = 'https://www.facebook.com/primehousingproperties';

export function PublicLayout() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [desktopPropsOpen, setDesktopPropsOpen] = useState(false);
  const [desktopProjectsOpen, setDesktopProjectsOpen] = useState(false);
  const [mobilePropsOpen, setMobilePropsOpen] = useState(false);
  const [mobileProjectsOpen, setMobileProjectsOpen] = useState(true);

  const [content, setContent] = useState<WebsiteContent>(EMPTY_WEBSITE_CONTENT);
  const [publishedProjects, setPublishedProjects] = useState<Project[]>([]);

  const dropdownRef = useRef<HTMLDivElement>(null);
  const location = useLocation();
  const displayBrandName =
    !content.companyName || /^prime housing$/i.test(content.companyName.trim())
      ? BRAND_NAME
      : content.companyName;

  useEffect(() => {
    setMobileMenuOpen(false);
    setDesktopPropsOpen(false);
    setDesktopProjectsOpen(false);
  }, [location.pathname, location.search]);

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

  useEffect(() => {
    let active = true;
    getPublicSiteContent()
      .then((data) => {
        if (active) setContent(data);
      })
      .catch((err) => {
        console.error('[PublicLayout:siteContent]', err);
      });

    const loadProjects = () => {
      getPublishedProjects()
        .then((list) => {
          if (active) setPublishedProjects(list);
        })
        .catch((err) => {
          console.error('[PublicLayout:projects]', err);
        });
    };

    loadProjects();
    window.addEventListener(PROJECTS_UPDATED_EVENT, loadProjects);

    return () => {
      active = false;
      window.removeEventListener(PROJECTS_UPDATED_EVENT, loadProjects);
    };
  }, []);

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `whitespace-nowrap shrink-0 text-sm font-medium transition-colors py-1.5 border-b-2 ${
      isActive
        ? 'text-[#8A0257] border-[#8A0257] font-semibold'
        : 'text-[#374151] border-transparent hover:text-[#8A0257] hover:border-[#8A0257]/40'
    }`;

  const isPropertiesSectionActive =
    location.pathname.startsWith('/properties') ||
    location.pathname.startsWith('/projects') ||
    location.pathname.startsWith('/submit-land');

  const safePhoneHref = sanitizeTelHref(content.contactPhone);

  return (
    <div className="min-h-screen w-full flex flex-col bg-[#FAF6F2] text-[#1F2937]">
      {/* Sticky Top Bar following strict 3-zone contract */}
      <header className="full-width-section sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-[#E7E0D8]">
        <div className="page-container h-[74px] sm:h-[84px] flex items-center justify-between gap-4 lg:gap-8">
          {/* Zone 1: Brand Logo */}
          <Link to="/" className="inline-flex items-center shrink-0">
            <img
              src={LOGO_URL}
              alt="PRIME HOUSING & PROPERTIES logo"
              className="w-[116px] sm:w-[144px] h-auto object-contain shrink-0"
            />
          </Link>

          {/* Zone 2: Concise single-line navigation links with Properties dropdown */}
          <nav className="hidden md:flex items-center gap-6 lg:gap-7" aria-label="Main navigation">
            <NavLink to="/" end className={navLinkClass}>
              Home
            </NavLink>

            {/* Properties Hover & Click Centered Dropdown */}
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
                    `whitespace-nowrap shrink-0 text-sm font-medium transition-colors py-1.5 border-b-2 ${
                      isPropertiesSectionActive
                        ? 'text-[#8A0257] border-[#8A0257] font-semibold'
                        : 'text-[#374151] border-transparent hover:text-[#8A0257] hover:border-[#8A0257]/40'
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
                  className="p-0.5 text-[#374151] hover:text-[#8A0257] cursor-pointer"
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
                    {/* Option 1: Projects (Nested Hover & Click Dropdown) */}
                    <div
                      className="relative"
                      onMouseEnter={() => setDesktopProjectsOpen(true)}
                      onMouseLeave={() => setDesktopProjectsOpen(false)}
                    >
                      <button
                        type="button"
                        onClick={() => setDesktopProjectsOpen((prev) => !prev)}
                        aria-expanded={desktopProjectsOpen}
                        className="w-full px-4 py-2.5 text-left text-sm font-medium text-[#1F2937] hover:bg-[#FAF6F2] hover:text-[#8A0257] flex items-center justify-between gap-2 transition-colors cursor-pointer"
                      >
                        <span>Projects</span>
                        <ChevronRight className="w-4 h-4 text-[#E05E08]" />
                      </button>

                      {desktopProjectsOpen && (
                        <div className="absolute left-full top-0 pl-1.5 w-64 z-50">
                          <div className="bg-white border border-[#E7E0D8] rounded-xl shadow-[0_18px_40px_-12px_rgba(12,45,107,0.22)] py-1.5 max-h-80 overflow-y-auto animate-modal-in">
                            {publishedProjects.length === 0 ? (
                              <div className="px-4 py-2.5 text-xs text-[#4B5563]">
                                No published projects available
                              </div>
                            ) : (
                              publishedProjects.map((project) => (
                                <Link
                                  key={project.id}
                                  to={`/projects/${project.slug}`}
                                  className="block px-4 py-2.5 text-sm font-medium text-[#1F2937] hover:bg-[#FDF2F8] hover:text-[#8A0257] transition-colors truncate"
                                >
                                  {project.name}
                                </Link>
                              ))
                            )}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Option 2: Resale Plots */}
                    <Link
                      to="/properties"
                      className="block px-4 py-2.5 text-sm font-medium text-[#1F2937] hover:bg-[#FDF2F8] hover:text-[#8A0257] transition-colors"
                    >
                      Resale Plots
                    </Link>
                  </div>
                </div>
              )}
            </div>

            <NavLink to="/about" className={navLinkClass}>
              About Us
            </NavLink>
            <NavLink to="/contact" className={navLinkClass}>
              Contact Us
            </NavLink>
          </nav>

          {/* Zone 3: Direct Phone + Primary Orange CTA + Mobile menu toggle */}
          <div className="flex items-center gap-4 shrink-0">
            {content.contactPhone && safePhoneHref && (
              <a
                href={safePhoneHref}
                aria-label={`Call ${content.contactPhone}`}
                className="hidden lg:inline-flex items-center gap-2 text-sm font-semibold text-[#8A0257] hover:text-[#6F0146] transition-colors whitespace-nowrap shrink-0 tabular-nums"
              >
                <Phone className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{content.contactPhone}</span>
              </a>
            )}
            <Link
              to="/submit-land"
              className="hidden sm:inline-flex items-center justify-center gap-2 h-10 px-4 lg:px-5 text-sm font-semibold text-white bg-[#E05E08] hover:bg-[#C64F03] active:scale-[0.98] rounded-lg shadow-sm transition-all whitespace-nowrap shrink-0"
            >
              <span>Sell Your Plots</span>
            </Link>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg text-[#1F2937] hover:bg-[#FAF6F2] cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden bg-white border-b border-[#E7E0D8] py-4 max-h-[80vh] overflow-y-auto animate-fade-up">
            <div className="page-container space-y-1.5">
              <NavLink
                to="/"
                end
                className="block px-3 py-2.5 rounded-lg text-sm font-medium text-[#1F2937] hover:bg-[#FFF8F1]"
              >
                Home
              </NavLink>

              {/* Mobile Properties Expandable Dropdown */}
              <div className="rounded-lg border border-[#E7E0D8] bg-[#FFF8F1]/70">
                <div className="flex items-center justify-between pr-2">
                  <NavLink
                    to="/properties"
                    className="flex-1 px-3 py-2.5 text-sm font-medium text-[#1F2937] hover:text-[#0C2D6B]"
                  >
                    Properties
                  </NavLink>
                  <button
                    type="button"
                    onClick={() => setMobilePropsOpen((prev) => !prev)}
                    aria-label="Toggle Properties submenu"
                    aria-expanded={mobilePropsOpen}
                    className="p-2 text-[#374151]"
                  >
                    <ChevronDown
                      className={`w-4 h-4 transition-transform ${mobilePropsOpen ? 'rotate-180' : ''}`}
                    />
                  </button>
                </div>

                {mobilePropsOpen && (
                  <div className="pl-3 pr-2 pb-2.5 space-y-1.5 border-t border-[#E7E0D8]">
                    {/* Mobile Projects Dropdown */}
                    <div>
                      <button
                        type="button"
                        onClick={() => setMobileProjectsOpen((prev) => !prev)}
                        aria-expanded={mobileProjectsOpen}
                        className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm font-medium text-[#0C2D6B] hover:bg-white"
                      >
                        <span>Projects</span>
                        <ChevronDown
                          className={`w-4 h-4 transition-transform ${
                            mobileProjectsOpen ? 'rotate-180' : ''
                          }`}
                        />
                      </button>

                      {mobileProjectsOpen && (
                        <div className="pl-3 mt-1 space-y-1 border-l border-[#D1C9BF] ml-3">
                          {publishedProjects.length === 0 ? (
                            <span className="block px-3 py-1.5 text-xs text-[#4B5563]">
                              No published projects
                            </span>
                          ) : (
                            publishedProjects.map((project) => (
                              <Link
                                key={project.id}
                                to={`/projects/${project.slug}`}
                                className="block px-3 py-2 rounded-lg text-sm font-medium text-[#1F2937] hover:bg-[#EBF7F5] hover:text-[#0F766E]"
                              >
                                {project.name}
                              </Link>
                            ))
                          )}
                        </div>
                      )}
                    </div>

                    {/* Mobile Resale Plots */}
                    <NavLink
                      to="/properties"
                      className="block px-3 py-2 rounded-lg text-sm font-medium text-[#0F766E] bg-[#EBF7F5]"
                    >
                      Resale Plots
                    </NavLink>
                  </div>
                )}
              </div>

              <NavLink
                to="/about"
                className="block px-3 py-2.5 rounded-lg text-sm font-medium text-[#1F2937] hover:bg-[#FFF8F1]"
              >
                About Us
              </NavLink>
              <NavLink
                to="/contact"
                className="block px-3 py-2.5 rounded-lg text-sm font-medium text-[#1F2937] hover:bg-[#FFF8F1]"
              >
                Contact Us
              </NavLink>

              <div className="pt-2">
                <Link
                  to="/submit-land"
                  className="flex items-center justify-center w-full h-11 px-5 text-sm font-semibold text-[#1F2937] bg-[#F47C1C] hover:bg-[#DF6B0E] rounded-lg transition-colors"
                >
                  Sell Your Plots
                </Link>
              </div>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1 w-full min-w-0">
        <Outlet />
      </main>

      <SocialSidebar contactPhone={content.contactPhone} />

      {/* Official Three-Column Footer — Navy Blue #0C2D6B */}
      <footer className="site-footer on-dark bg-[#0C2D6B] text-[#E2E8F0] border-t border-[#163D85]">
        <div className="footer-container">
          <div className="footer-grid pb-10 border-b border-white/15">
            {/* Column 1 — PRIME HOUSING & PROPERTIES */}
            <div className="min-w-0">
              <div className="inline-flex items-center bg-white rounded-md p-2">
                <img
                  src={LOGO_URL}
                  alt="PRIME HOUSING logo"
                  className="h-11 sm:h-12 w-auto object-contain shrink-0"
                />
              </div>

              <h2 className="mt-4 font-display text-xl font-medium text-white tracking-tight">
                {displayBrandName === BRAND_NAME ? 'PRIME HOUSING & PROPERTIES' : displayBrandName}
              </h2>
              <p className="mt-1 text-xs font-semibold uppercase tracking-wider text-[#F47C1C]">
                {content.tagline || 'Verified Land & Property Advisory'}
              </p>

              {content.contactAddress && (
                <div className="mt-4 max-w-sm">
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                      content.contactAddress
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Open ${content.contactAddress} on Google Maps`}
                    className="inline-flex items-start gap-2.5 text-sm text-[#CBD5E1] hover:text-white leading-relaxed transition-colors py-1"
                  >
                    <MapPin className="w-4 h-4 text-[#F47C1C] shrink-0 mt-1" aria-hidden="true" />
                    <span>{content.contactAddress}</span>
                  </a>
                </div>
              )}
            </div>

            {/* Column 2 — CONTACT US */}
            <div className="min-w-0">
              <h3 className="text-xs font-semibold tracking-wider uppercase text-[#F47C1C] mb-4">
                Contact Us
              </h3>
              <ul className="flex flex-col gap-2 text-sm text-[#CBD5E1]">
                {content.contactPhone && (
                  <li>
                    {sanitizeTelHref(content.contactPhone) ? (
                      <a
                        href={sanitizeTelHref(content.contactPhone)}
                        aria-label={`Call ${content.contactPhone}`}
                        className="inline-flex items-center gap-3 py-1.5 hover:text-white transition-colors"
                      >
                        <Phone className="w-4 h-4 text-[#F47C1C] shrink-0" aria-hidden="true" />
                        <span className="tabular-nums">{content.contactPhone}</span>
                      </a>
                    ) : (
                      <span className="inline-flex items-center gap-3 py-1.5">
                        <Phone className="w-4 h-4 text-[#F47C1C] shrink-0" aria-hidden="true" />
                        <span className="tabular-nums">{content.contactPhone}</span>
                      </span>
                    )}
                  </li>
                )}

                {content.contactEmail && (
                  <li>
                    {sanitizeMailtoHref(content.contactEmail) ? (
                      <a
                        href={sanitizeMailtoHref(content.contactEmail)}
                        aria-label={`Email ${content.contactEmail}`}
                        className="inline-flex items-center gap-3 py-1.5 hover:text-white transition-colors break-all sm:break-normal"
                      >
                        <Mail className="w-4 h-4 text-[#F47C1C] shrink-0" aria-hidden="true" />
                        <span>{content.contactEmail}</span>
                      </a>
                    ) : (
                      <span className="inline-flex items-center gap-3 py-1.5 break-all sm:break-normal">
                        <Mail className="w-4 h-4 text-[#F47C1C] shrink-0" aria-hidden="true" />
                        <span>{content.contactEmail}</span>
                      </span>
                    )}
                  </li>
                )}

                <li>
                  <a
                    href={WHATSAPP_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Chat on WhatsApp (${WHATSAPP_DISPLAY})`}
                    className="inline-flex items-center gap-3 py-1.5 hover:text-white transition-colors"
                  >
                    <svg
                      viewBox="0 0 24 24"
                      fill="currentColor"
                      className="w-4 h-4 text-[#F47C1C] shrink-0"
                      aria-hidden="true"
                    >
                      <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.816 9.816 0 0 0 12.04 2m5.81 14.07c-.24.68-1.42 1.31-1.97 1.38-.52.08-1.18.11-1.91-.12-.44-.14-1.01-.33-1.74-.64-3.05-1.31-5.04-4.38-5.19-4.58-.15-.2-1.24-1.65-1.24-3.15s.78-2.23 1.06-2.54c.28-.3.61-.38.81-.38.2 0 .41 0 .59.01.19.01.44-.07.69.53.26.62.87 2.14.95 2.29.08.15.13.33.03.53-.1.2-.15.33-.3.5-.15.18-.32.4-.46.53-.15.15-.31.32-.13.62.18.3.78 1.29 1.68 2.09 1.16 1.03 2.13 1.35 2.43 1.5.3.15.48.13.66-.08.18-.2.76-.88.96-1.18.2-.3.4-.25.68-.15.28.1 1.77.83 2.07.98.3.15.5.23.58.36.07.12.07.72-.17 1.4z" />
                    </svg>
                    <span className="tabular-nums">{WHATSAPP_DISPLAY}</span>
                  </a>
                </li>
              </ul>
            </div>

            {/* Column 3 — FOLLOW US */}
            <div className="min-w-0">
              <h3 className="text-xs font-semibold tracking-wider uppercase text-[#F47C1C] mb-4">
                Follow Us
              </h3>
              <div className="flex items-center gap-3">
                <a
                  href={INSTAGRAM_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Follow PRIME HOUSING on Instagram"
                  title="Instagram"
                  className="inline-flex items-center justify-center w-10 h-10 rounded-full overflow-hidden shadow-sm ring-1 ring-white/20 transition-transform duration-200 hover:scale-105"
                >
                  <svg viewBox="0 0 40 40" className="w-10 h-10" aria-hidden="true">
                    <defs>
                      <linearGradient id="ig-footer-grad" x1="12%" y1="88%" x2="88%" y2="12%">
                        <stop offset="0%" stopColor="#F58529" />
                        <stop offset="35%" stopColor="#DD2A7B" />
                        <stop offset="70%" stopColor="#8134AF" />
                        <stop offset="100%" stopColor="#515BD4" />
                      </linearGradient>
                    </defs>
                    <circle cx="20" cy="20" r="20" fill="url(#ig-footer-grad)" />
                    <rect
                      x="11.5"
                      y="11.5"
                      width="17"
                      height="17"
                      rx="5"
                      fill="none"
                      stroke="#FFFFFF"
                      strokeWidth="2.1"
                    />
                    <circle
                      cx="20"
                      cy="20"
                      r="4.1"
                      fill="none"
                      stroke="#FFFFFF"
                      strokeWidth="2.1"
                    />
                    <circle cx="24.9" cy="15.1" r="1.25" fill="#FFFFFF" />
                  </svg>
                </a>

                <a
                  href={FACEBOOK_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Follow PRIME HOUSING on Facebook"
                  title="Facebook"
                  className="inline-flex items-center justify-center w-10 h-10 rounded-full overflow-hidden shadow-sm ring-1 ring-white/20 transition-transform duration-200 hover:scale-105"
                >
                  <svg viewBox="0 0 40 40" className="w-10 h-10" aria-hidden="true">
                    <circle cx="20" cy="20" r="20" fill="#1877F2" />
                    <path
                      fill="#FFFFFF"
                      d="M25.6 25.4l.8-5.1h-4.9v-3.3c0-1.4.7-2.8 2.9-2.8h2.2v-4.3s-2-.3-3.9-.3c-4 0-6.6 2.4-6.6 6.8v3.9h-4.5v5.1h4.5V39.6a19.7 19.7 0 0 0 5.4 0V25.4h4.1z"
                    />
                  </svg>
                </a>

                <a
                  href={WHATSAPP_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Chat on WhatsApp (${WHATSAPP_DISPLAY})`}
                  title={`WhatsApp (${WHATSAPP_DISPLAY})`}
                  className="inline-flex items-center justify-center w-10 h-10 rounded-full overflow-hidden shadow-sm ring-1 ring-white/20 transition-transform duration-200 hover:scale-105"
                >
                  <svg viewBox="0 0 40 40" className="w-10 h-10" aria-hidden="true">
                    <circle cx="20" cy="20" r="20" fill="#25D366" />
                    <path
                      fill="#FFFFFF"
                      d="M20.05 9.2c-5.95 0-10.78 4.82-10.78 10.76 0 1.9.5 3.75 1.44 5.38l-1.53 5.58 5.71-1.5a10.76 10.76 0 0 0 5.16 1.32c5.94 0 10.77-4.82 10.77-10.76 0-2.88-1.12-5.58-3.16-7.62a10.7 10.7 0 0 0-7.61-3.16zm6.31 15.29c-.27.74-1.54 1.42-2.14 1.51-.56.08-1.28.12-2.07-.13-.48-.15-1.1-.36-1.89-.7-3.31-1.43-5.48-4.76-5.64-4.98-.17-.22-1.35-1.79-1.35-3.42s.85-2.43 1.15-2.76c.3-.33.66-.41.88-.41.22 0 .44 0 .64.01.2.01.48-.08.75.57.28.67.95 2.32 1.03 2.49.08.17.14.36.03.58-.11.22-.17.36-.33.55-.17.19-.35.43-.5.58-.16.16-.34.34-.14.67.2.33.85 1.4 1.83 2.27 1.26 1.12 2.32 1.47 2.64 1.63.33.17.52.14.71-.08.19-.22.83-.96 1.05-1.29.22-.33.44-.27.74-.16.3.11 1.92.9 2.25 1.07.33.17.55.25.63.39.08.14.08.79-.19 1.53z"
                    />
                  </svg>
                </a>
              </div>
              <p className="mt-3 text-xs text-[#CBD5E1]">@primehousing.properties</p>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#94A3B8]">
            <p>
              © {new Date().getFullYear()} {displayBrandName}. All rights reserved.
            </p>
            <div className="flex items-center gap-6">
              <Link
                to="/submit-land"
                className="font-medium text-[#F47C1C] hover:text-white transition-colors"
              >
                Sell Your Plots
              </Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
