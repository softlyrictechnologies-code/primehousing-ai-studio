import { Link } from 'react-router-dom';
import { Mail, MapPin, Phone } from 'lucide-react';
import type { WebsiteContent } from '../types/realEstate';
import {
  BRAND_NAME,
  OFFICIAL_FACEBOOK_URL,
  OFFICIAL_INSTAGRAM_URL,
  OFFICIAL_LOGO_URL,
  OFFICIAL_WHATSAPP_DISPLAY,
  OFFICIAL_WHATSAPP_URL,
  SHORT_BRAND_NAME,
} from '../constants/brand';
import { sanitizeMailtoHref, sanitizeTelHref } from '../utils/urlSecurity';

interface FooterProps {
  content: WebsiteContent;
}

const FOOTER_LINKS = [
  { label: 'Home', to: '/' },
  { label: 'About Us', to: '/about' },
  { label: 'Properties', to: '/properties' },
  { label: 'Projects', to: '/projects' },
  { label: 'Submit Land', to: '/submit-land' },
  { label: 'Contact', to: '/contact' },
] as const;

export function Footer({ content }: FooterProps) {
  const displayBrandName =
    !content.companyName || /^prime housing$/i.test(content.companyName.trim())
      ? BRAND_NAME
      : content.companyName;

  const titleLabel =
    displayBrandName === SHORT_BRAND_NAME ? BRAND_NAME : displayBrandName;

  return (
    <footer className="site-footer on-dark bg-[#0C2D6B] text-[#E2E8F0] border-t border-[#163D85]">
      <div className="footer-container">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-[1.35fr_0.9fr_1fr_0.75fr] gap-10 pb-10 border-b border-white/15">
          {/* Column 1 — Brand & Verified Address */}
          <div className="min-w-0">
            <Link to="/" className="inline-flex items-center bg-white rounded-md p-2">
              <img
                src={OFFICIAL_LOGO_URL}
                alt="PRIME HOUSING & PROPERTIES logo"
                referrerPolicy="no-referrer"
                className="h-11 sm:h-12 w-auto object-contain shrink-0"
              />
            </Link>

            <h2 className="mt-4 font-display text-xl font-medium text-white tracking-tight">
              {titleLabel}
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

          {/* Column 2 — Quick Navigation */}
          <div className="min-w-0">
            <h3 className="text-xs font-semibold tracking-wider uppercase text-[#F47C1C] mb-4">
              Quick Links
            </h3>
            <ul className="grid grid-cols-2 sm:grid-cols-1 gap-2 text-sm text-[#CBD5E1]">
              {FOOTER_LINKS.map((item) => (
                <li key={item.to}>
                  <Link
                    to={item.to}
                    className="inline-block py-1 hover:text-white transition-colors"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 3 — Verified Contact Info */}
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
                  href={OFFICIAL_WHATSAPP_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Chat on WhatsApp (${OFFICIAL_WHATSAPP_DISPLAY})`}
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
                  <span className="tabular-nums">{OFFICIAL_WHATSAPP_DISPLAY}</span>
                </a>
              </li>
            </ul>
          </div>

          {/* Column 4 — Social Channels */}
          <div className="min-w-0">
            <h3 className="text-xs font-semibold tracking-wider uppercase text-[#F47C1C] mb-4">
              Follow Us
            </h3>
            <div className="flex items-center gap-3">
              <a
                href={OFFICIAL_INSTAGRAM_URL}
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
                href={OFFICIAL_FACEBOOK_URL}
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
                href={OFFICIAL_WHATSAPP_URL}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Chat on WhatsApp (${OFFICIAL_WHATSAPP_DISPLAY})`}
                title={`WhatsApp (${OFFICIAL_WHATSAPP_DISPLAY})`}
                className="inline-flex items-center justify-center w-10 h-10 rounded-full overflow-hidden shadow-sm ring-1 ring-white/20 transition-transform duration-200 hover:scale-105"
              >
                <svg viewBox="0 0 40 40" className="w-10 h-10" aria-hidden="true">
                  <circle cx="20" cy="20" r="20" fill="#25D366" />
                  <path
                    fill="#FFFFFF"
                    d="M20.05 9.2c-5.95 0-10.78 4.82-10.78 10.76 0 1.9.5 3.75 1.44 5.38l-1.53 5.58 5.71-1.5a10.76 10.76 0 0 0 5.16 1.32c5.94 0 10.77-4.82 10.77-10.76 0-2.88-1.12-5.58-3.16-7.62a10.7 10.7 0 0 0-7.61-3.16zm6.31 15.29c-.27.74-1.54 1.42-2.14 1.51-.56.08-1.28.12-2.07-.13-.48-.15-1.1-.36-1.89-.7-3.31-1.43-5.48-4.76-5.64-4.98-.17-.22-1.35-1.79-1.35-3.42s.85-2.43 1.15-2.76c.3-.33.66-.41.88-.41.22 0 .44 0 .64.01.2.01.48-.08.75.57.28.67.95 2.32 1.03 2.49.08.17.14.36.03.53-.1.2-.15.33-.3.5-.15.18-.32.4-.46.53-.15.15-.31.32-.13.62.18.3.78 1.29 1.68 2.09 1.16 1.03 2.13 1.35 2.43 1.5.3.15.48.13.66-.08.18-.2.83-.96 1.05-1.29.22-.33.44-.27.74-.16.3.11 1.92.9 2.25 1.07.33.17.55.25.63.39.08.14.08.79-.19 1.53z"
                  />
                </svg>
              </a>
            </div>
            <p className="mt-3 text-xs text-[#CBD5E1]">@primehousing.properties</p>
          </div>
        </div>

        <div className="py-5 border-b border-white/15 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <span className="text-[11px] font-semibold tracking-wider uppercase text-[#F47C1C] shrink-0">
            Categories &amp; Corridors
          </span>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#CBD5E1]">
            <Link
              to="/properties?type=Residential+Plot"
              className="hover:text-white transition-colors"
            >
              Residential Plots
            </Link>
            <Link to="/properties?type=Villa" className="hover:text-white transition-colors">
              Villas &amp; Estates
            </Link>
            <Link
              to="/properties?type=Agricultural+Land"
              className="hover:text-white transition-colors"
            >
              Farm &amp; Agricultural Land
            </Link>
            <Link
              to="/properties?type=Commercial+Land"
              className="hover:text-white transition-colors"
            >
              Commercial &amp; Apartments
            </Link>
            <Link to="/projects/thangaraj-city" className="hover:text-white transition-colors">
              Thangaraj City
            </Link>
            <Link
              to="/properties?location=Chengalpattu"
              className="hover:text-white transition-colors"
            >
              Chengalpattu Plots
            </Link>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#94A3B8]">
          <p>
            © {new Date().getFullYear()} {titleLabel}. All rights reserved.
          </p>
          <div className="flex items-center gap-6">
            <Link to="/properties" className="hover:text-white transition-colors">
              Browse Properties
            </Link>
            <Link
              to="/submit-land"
              className="font-medium text-[#F47C1C] hover:text-white transition-colors"
            >
              Submit Your Land
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
