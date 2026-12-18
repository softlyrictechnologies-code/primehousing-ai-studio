import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { ChevronDown, Menu, MessageCircle, Phone } from 'lucide-react';
import { BRAND_NAME, OFFICIAL_LOGO_URL, buildWhatsAppUrl } from '../constants/brand';
import type { Project } from '../types/realEstate';
import { sanitizeTelHref } from '../utils/urlSecurity';
import { MobileNavigation } from './MobileNavigation';

interface HeaderProps {
  publishedProjects: Project[];
  contactPhone: string;
  onEnquireNow: () => void;
}

const PROPERTY_MENU_ITEMS = [
  { label: 'All Properties', to: '/properties' },
  { label: 'Residential Plots', to: '/properties?type=Residential+Land' },
  { label: 'Villas & Estates', to: '/properties?type=Estate+%26+Villa' },
  { label: 'Agricultural Land', to: '/properties?type=Agricultural+Land' },
  { label: 'Commercial Plots', to: '/properties?type=Commercial+Plot' },
  { label: 'Saved Shortlist', to: '/properties?saved=1' },
] as const;

export function Header({ publishedProjects, contactPhone, onEnquireNow }: HeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [propertiesDropdownOpen, setPropertiesDropdownOpen] = useState(false);
  const telHref = sanitizeTelHref(contactPhone);

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `px-2.5 py-1.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
      isActive
        ? 'text-[#0C2D6B] font-semibold border border-[#0C2D6B]/35 bg-[#EEF3FA]/60'
        : 'text-[#374151] hover:text-[#0C2D6B] hover:bg-[#FFF8F1]'
    }`;

  return (
    <>
      <header className="sticky top-0 z-40 w-full bg-white/95 backdrop-blur-md border-b border-[#E7E0D8]">
        <div className="page-container h-[72px] flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2.5 shrink-0" aria-label={BRAND_NAME}>
            <img
              src={OFFICIAL_LOGO_URL}
              alt={BRAND_NAME}
              referrerPolicy="no-referrer"
              className="h-11 w-auto object-contain shrink-0"
            />
          </Link>

          <nav aria-label="Primary navigation" className="hidden lg:flex items-center gap-1.5">
            <NavLink to="/" end className={navLinkClass}>
              Home
            </NavLink>
            <NavLink to="/about" className={navLinkClass}>
              About
            </NavLink>

            <div
              className="relative"
              onMouseEnter={() => setPropertiesDropdownOpen(true)}
              onMouseLeave={() => setPropertiesDropdownOpen(false)}
            >
              <NavLink
                to="/properties"
                className={({ isActive }) =>
                  `inline-flex items-center gap-1 px-2.5 py-1.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
                    isActive
                      ? 'text-[#0C2D6B] font-semibold border border-[#0C2D6B]/35 bg-[#EEF3FA]/60'
                      : 'text-[#374151] hover:text-[#0C2D6B] hover:bg-[#FFF8F1]'
                  }`
                }
              >
                <span>Properties</span>
                <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
              </NavLink>

              {propertiesDropdownOpen && (
                <div className="absolute left-0 top-full pt-1.5 w-56 z-50">
                  <div className="bg-white border border-[#E7E0D8] rounded-xl shadow-lg p-1.5 space-y-0.5">
                    {PROPERTY_MENU_ITEMS.map((item) => (
                      <Link
                        key={item.label}
                        to={item.to}
                        onClick={() => setPropertiesDropdownOpen(false)}
                        className="block px-3 py-2 text-xs font-medium text-[#374151] hover:text-[#0C2D6B] hover:bg-[#FFF8F1] rounded-lg transition-colors"
                      >
                        {item.label}
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <NavLink to="/projects" className={navLinkClass}>
              Projects
            </NavLink>
            <NavLink to="/submit-land" className={navLinkClass}>
              Submit Land
            </NavLink>
            <NavLink to="/contact" className={navLinkClass}>
              Contact
            </NavLink>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            {telHref && (
              <a
                href={telHref}
                className="hidden sm:inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#EEF3FA] hover:bg-[#E2EAF7] text-[#0C2D6B] text-xs font-semibold tabular-nums transition-colors"
              >
                <Phone className="w-3.5 h-3.5 text-[#0F766E]" aria-hidden="true" />
                <span>{contactPhone}</span>
              </a>
            )}

            <a
              href={buildWhatsAppUrl('Hello PRIME HOUSING, I would like information on available plots.')}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="WhatsApp Advisory"
              className="hidden md:inline-flex items-center justify-center size-9 rounded-lg bg-[#EBF7F5] hover:bg-[#D8EFEA] text-[#0F766E] transition-colors"
            >
              <MessageCircle className="w-4 h-4" aria-hidden="true" />
            </a>

            <button
              type="button"
              onClick={onEnquireNow}
              className="hidden sm:inline-flex items-center justify-center px-4 py-2 text-xs sm:text-sm font-semibold text-[#1F2937] bg-[#F47C1C] hover:bg-[#DF6B0E] active:scale-[0.98] rounded-lg transition-all whitespace-nowrap cursor-pointer"
            >
              Enquire Now
            </button>

            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden size-10 rounded-lg border border-[#E7E0D8] grid place-items-center text-[#0C2D6B] hover:bg-[#FFF8F1] cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      <MobileNavigation
        open={mobileOpen}
        publishedProjects={publishedProjects}
        contactPhone={contactPhone}
        onEnquireNow={onEnquireNow}
        onClose={() => setMobileOpen(false)}
      />
    </>
  );
}
