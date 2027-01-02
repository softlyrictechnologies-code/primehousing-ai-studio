import { Link } from 'react-router-dom';
import { Clock, Mail, MapPin, Phone } from 'lucide-react';
import {
  BRAND_NAME,
  OFFICIAL_FACEBOOK_URL,
  OFFICIAL_INSTAGRAM_URL,
  OFFICIAL_LOGO_URL,
  buildWhatsAppUrl,
} from '../constants/brand';
import type { WebsiteContent } from '../types/realEstate';
import { sanitizeMailtoHref, sanitizeTelHref } from '../utils/urlSecurity';

interface FooterProps {
  content: WebsiteContent;
}

export function Footer({ content }: FooterProps) {
  const telHref = sanitizeTelHref(content.contactPhone);
  const mailHref = sanitizeMailtoHref(content.contactEmail);
  const currentYear = new Date().getFullYear();

  return (
    <footer className="full-width-section on-dark bg-[#071A40] text-[#E2E8F0] border-t border-white/10">
      <div className="page-container py-14 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-4 space-y-4">
          <Link to="/" className="inline-flex items-center gap-3 bg-white px-3 py-2 rounded-lg">
            <img
              src={OFFICIAL_LOGO_URL}
              alt={BRAND_NAME}
              referrerPolicy="no-referrer"
              className="h-9 w-auto object-contain"
            />
          </Link>
          <p className="text-sm text-[#CBD5E1] leading-relaxed max-w-sm">
            {content.tagline ||
              'Established in 2013, specializing in Land Aggregation, Layout Development, and Resale Plot Buying and Selling with transparent transactions.'}
          </p>
          <div className="flex items-center gap-2.5 pt-1">
            <a
              href={OFFICIAL_FACEBOOK_URL}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="PRIME HOUSING & PROPERTIES on Facebook"
              title="Facebook"
              className="inline-flex items-center justify-center w-10 h-10 rounded-lg bg-white/10 hover:bg-[#1877F2] text-white transition-colors"
            >
              <svg viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5" aria-hidden="true">
                <path d="M13.5 22v-8h2.7l.4-3h-3.1V9.1c0-.87.24-1.46 1.49-1.46H16.7V4.94c-.3-.04-1.33-.13-2.53-.13-2.5 0-4.21 1.53-4.21 4.33V11H7.2v3h2.76v8h3.54z" />
              </svg>
            </a>
            <a
              href={OFFICIAL_INSTAGRAM_URL}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="PRIME HOUSING & PROPERTIES on Instagram"
              title="Instagram"
              className="inline-flex items-center justify-center w-10 h-10 rounded-lg bg-white/10 hover:bg-[#E4405F] text-white transition-colors"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5" aria-hidden="true">
                <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
              </svg>
            </a>
            <a
              href={buildWhatsAppUrl()}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="PRIME HOUSING & PROPERTIES on WhatsApp"
              title="WhatsApp"
              className="inline-flex items-center justify-center w-10 h-10 rounded-lg bg-[#15803D]/90 hover:bg-[#15803D] text-white transition-colors"
            >
              <svg viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5" aria-hidden="true">
                <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.816 9.816 0 0 0 12.04 2m5.81 14.07c-.24.68-1.42 1.31-1.97 1.38-.52.08-1.18.11-1.91-.12-.44-.14-1.01-.33-1.74-.64-3.05-1.31-5.04-4.38-5.19-4.58-.15-.2-1.24-1.65-1.24-3.15s.78-2.23 1.06-2.54c.28-.3.61-.38.81-.38.2 0 .41 0 .59.01.19.01.44-.07.69.53.26.62.87 2.14.95 2.29.08.15.13.33.03.53-.1.2-.15.33-.3.5-.15.18-.32.4-.46.53-.15.15-.31.32-.13.62.18.3.78 1.29 1.68 2.09 1.16 1.03 2.13 1.35 2.43 1.5.3.15.48.13.66-.08.18-.2.76-.88.96-1.18.2-.3.4-.25.68-.15.28.1 1.77.83 2.07.98.3.15.5.23.58.36.07.12.07.72-.17 1.4z" />
              </svg>
            </a>
          </div>
        </div>

        <div className="lg:col-span-2 space-y-3">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[#F47C1C]">
            Explore
          </h3>
          <ul className="space-y-2 text-sm">
            <li>
              <Link to="/" className="hover:text-white transition-colors">
                Home
              </Link>
            </li>
            <li>
              <Link to="/about" className="hover:text-white transition-colors">
                About Us
              </Link>
            </li>
            <li>
              <Link to="/properties" className="hover:text-white transition-colors">
                Properties
              </Link>
            </li>
            <li>
              <Link to="/projects" className="hover:text-white transition-colors">
                Plotted Projects
              </Link>
            </li>
            <li>
              <Link to="/submit-land" className="hover:text-white transition-colors">
                Submit Land
              </Link>
            </li>
            <li>
              <Link to="/contact" className="hover:text-white transition-colors">
                Contact
              </Link>
            </li>
          </ul>
        </div>

        <div className="lg:col-span-3 space-y-3">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[#F47C1C]">
            Property Categories
          </h3>
          <ul className="space-y-2 text-sm">
            <li>
              <Link to="/properties?type=Residential+Land" className="hover:text-white transition-colors">
                Residential Plots
              </Link>
            </li>
            <li>
              <Link to="/properties?type=Estate+%26+Villa" className="hover:text-white transition-colors">
                Villas &amp; Estates
              </Link>
            </li>
            <li>
              <Link to="/properties?type=Agricultural+Land" className="hover:text-white transition-colors">
                Agricultural &amp; Farm Land
              </Link>
            </li>
            <li>
              <Link to="/properties?type=Commercial+Plot" className="hover:text-white transition-colors">
                Commercial Plots
              </Link>
            </li>
            <li>
              <Link to="/properties?type=Joint+Venture+Plot" className="hover:text-white transition-colors">
                Joint Venture Holdings
              </Link>
            </li>
          </ul>
        </div>

        <div className="lg:col-span-3 space-y-3">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[#F47C1C]">
            Advisory Office
          </h3>
          <ul className="space-y-2.5 text-sm text-[#CBD5E1]">
            <li className="flex items-start gap-2.5">
              <MapPin className="w-4 h-4 text-[#F47C1C] shrink-0 mt-0.5" aria-hidden="true" />
              <span>{content.contactAddress}</span>
            </li>
            <li className="flex items-center gap-2.5">
              <Phone className="w-4 h-4 text-[#F47C1C] shrink-0" aria-hidden="true" />
              {telHref ? (
                <a href={telHref} className="hover:text-white tabular-nums">
                  {content.contactPhone}
                </a>
              ) : (
                <span className="tabular-nums">{content.contactPhone}</span>
              )}
            </li>
            <li className="flex items-center gap-2.5">
              <Mail className="w-4 h-4 text-[#F47C1C] shrink-0" aria-hidden="true" />
              {mailHref ? (
                <a href={mailHref} className="hover:text-white break-all">
                  {content.contactEmail}
                </a>
              ) : (
                <span className="break-all">{content.contactEmail}</span>
              )}
            </li>
            <li className="flex items-center gap-2.5">
              <Clock className="w-4 h-4 text-[#F47C1C] shrink-0" aria-hidden="true" />
              <span>{content.officeHours}</span>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="page-container py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#94A3B8]">
          <p>
            © {currentYear} {BRAND_NAME}. All rights reserved.
          </p>
          <p>Building Trust. Creating Value. Shaping Your Future.</p>
        </div>
      </div>
    </footer>
  );
}
