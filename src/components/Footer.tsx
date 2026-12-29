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
              className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-medium text-white transition-colors"
            >
              Facebook
            </a>
            <a
              href={OFFICIAL_INSTAGRAM_URL}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="PRIME HOUSING & PROPERTIES on Instagram"
              className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-medium text-white transition-colors"
            >
              Instagram
            </a>
            <a
              href={buildWhatsAppUrl()}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="PRIME HOUSING & PROPERTIES on WhatsApp"
              className="px-3 py-1.5 rounded-lg bg-[#15803D]/90 hover:bg-[#15803D] text-xs font-medium text-white transition-colors"
            >
              WhatsApp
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
              <Link to="/maintenance" className="hover:text-white transition-colors">
                Maintenance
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
