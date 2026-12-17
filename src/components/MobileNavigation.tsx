import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { ChevronDown, MessageCircle, Phone } from 'lucide-react';
import type { Project } from '../types/realEstate';
import { OFFICIAL_WHATSAPP_DISPLAY, buildWhatsAppUrl } from '../constants/brand';
import { sanitizeTelHref } from '../utils/urlSecurity';

interface MobileNavigationProps {
  open: boolean;
  publishedProjects: Project[];
  contactPhone: string;
  onEnquireNow: () => void;
  onClose: () => void;
}

export function MobileNavigation({
  open,
  publishedProjects,
  contactPhone,
  onEnquireNow,
  onClose,
}: MobileNavigationProps) {
  const [mobilePropsOpen, setMobilePropsOpen] = useState(false);
  const [mobileProjectsOpen, setMobileProjectsOpen] = useState(true);

  if (!open) return null;

  const phoneHref = sanitizeTelHref(contactPhone || OFFICIAL_WHATSAPP_DISPLAY);
  const whatsappUrl = buildWhatsAppUrl();

  const itemClass = ({ isActive }: { isActive: boolean }) =>
    `block px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors ${
      isActive ? 'bg-[#EEF3FA] text-[#0C2D6B] font-semibold' : 'text-[#1F2937] hover:bg-[#FFF8F1]'
    }`;

  return (
    <div className="lg:hidden bg-white border-b border-[#E7E0D8] py-4 max-h-[82vh] overflow-y-auto animate-fade-up">
      <div className="page-container space-y-1.5">
        <NavLink to="/" end onClick={onClose} className={itemClass}>
          Home
        </NavLink>
        <NavLink to="/about" onClick={onClose} className={itemClass}>
          About
        </NavLink>

        {/* Properties + Expandable Projects */}
        <div className="rounded-lg border border-[#E7E0D8] bg-[#FFF8F1]/60">
          <div className="flex items-center justify-between pr-2">
            <NavLink
              to="/properties"
              onClick={onClose}
              className="flex-1 px-3.5 py-2.5 text-sm font-medium text-[#1F2937] hover:text-[#0C2D6B]"
            >
              Properties
            </NavLink>
            <button
              type="button"
              onClick={() => setMobilePropsOpen((prev) => !prev)}
              aria-label="Toggle Properties submenu"
              aria-expanded={mobilePropsOpen}
              className="p-2 text-[#374151] cursor-pointer"
            >
              <ChevronDown
                className={`w-4 h-4 transition-transform ${mobilePropsOpen ? 'rotate-180' : ''}`}
              />
            </button>
          </div>

          {mobilePropsOpen && (
            <div className="pl-3 pr-2 pb-2.5 space-y-1.5 border-t border-[#E7E0D8]">
              <div>
                <button
                  type="button"
                  onClick={() => setMobileProjectsOpen((prev) => !prev)}
                  aria-expanded={mobileProjectsOpen}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm font-medium text-[#0C2D6B] hover:bg-white cursor-pointer"
                >
                  <span>Featured Projects</span>
                  <ChevronDown
                    className={`w-4 h-4 transition-transform ${
                      mobileProjectsOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {mobileProjectsOpen && (
                  <div className="pl-3 mt-1 space-y-1 border-l border-[#D1C9BF] ml-3">
                    <Link
                      to="/projects"
                      onClick={onClose}
                      className="block px-3 py-1.5 rounded-lg text-xs font-semibold text-[#0C2D6B] hover:bg-white"
                    >
                      All Projects
                    </Link>
                    {publishedProjects.map((project) => (
                      <Link
                        key={project.id}
                        to={`/projects/${project.slug}`}
                        onClick={onClose}
                        className="block px-3 py-1.5 rounded-lg text-sm font-medium text-[#1F2937] hover:bg-[#EBF7F5] hover:text-[#0F766E]"
                      >
                        {project.name}
                      </Link>
                    ))}
                  </div>
                )}
              </div>

              <NavLink
                to="/properties"
                onClick={onClose}
                className="block px-3 py-2 rounded-lg text-sm font-medium text-[#0F766E] bg-[#EBF7F5]"
              >
                All Plots &amp; Properties
              </NavLink>
              <div className="grid grid-cols-2 gap-1 pt-0.5">
                <Link
                  to="/properties?type=Residential+Plot"
                  onClick={onClose}
                  className="px-3 py-1.5 rounded-lg text-xs font-medium text-[#374151] hover:bg-white hover:text-[#0C2D6B]"
                >
                  Residential Plots
                </Link>
                <Link
                  to="/properties?type=Villa"
                  onClick={onClose}
                  className="px-3 py-1.5 rounded-lg text-xs font-medium text-[#374151] hover:bg-white hover:text-[#0C2D6B]"
                >
                  Villas &amp; Estates
                </Link>
                <Link
                  to="/properties?type=Agricultural+Land"
                  onClick={onClose}
                  className="px-3 py-1.5 rounded-lg text-xs font-medium text-[#374151] hover:bg-white hover:text-[#0C2D6B]"
                >
                  Farm &amp; Agri Land
                </Link>
                <Link
                  to="/properties?type=Commercial+Land"
                  onClick={onClose}
                  className="px-3 py-1.5 rounded-lg text-xs font-medium text-[#374151] hover:bg-white hover:text-[#0C2D6B]"
                >
                  Commercial &amp; Apts
                </Link>
              </div>
            </div>
          )}
        </div>

        <NavLink to="/projects" onClick={onClose} className={itemClass}>
          Projects
        </NavLink>
        <NavLink to="/submit-land" onClick={onClose} className={itemClass}>
          Submit Land
        </NavLink>
        <NavLink to="/contact" onClick={onClose} className={itemClass}>
          Contact
        </NavLink>

        {/* Verified Contact & Primary Actions */}
        <div className="pt-3 mt-2 border-t border-[#E7E0D8] grid grid-cols-2 gap-2.5">
          {phoneHref && (
            <a
              href={phoneHref}
              className="inline-flex items-center justify-center gap-2 h-11 px-3 text-xs font-semibold text-[#0C2D6B] bg-[#EEF3FA] hover:bg-[#E2EAF7] rounded-lg transition-colors whitespace-nowrap"
            >
              <Phone className="w-4 h-4 shrink-0" />
              <span className="tabular-nums">{contactPhone || OFFICIAL_WHATSAPP_DISPLAY}</span>
            </a>
          )}
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 h-11 px-3 text-xs font-semibold text-[#0F766E] bg-[#EBF7F5] hover:bg-[#D8EFEA] rounded-lg transition-colors whitespace-nowrap"
          >
            <MessageCircle className="w-4 h-4 shrink-0" />
            <span>WhatsApp</span>
          </a>
        </div>

        <div className="pt-1">
          <button
            type="button"
            onClick={() => {
              onClose();
              onEnquireNow();
            }}
            className="flex items-center justify-center w-full h-11 px-5 text-sm font-semibold text-[#1F2937] bg-[#F47C1C] hover:bg-[#DF6B0E] rounded-lg transition-colors cursor-pointer"
          >
            Enquire Now
          </button>
        </div>
      </div>
    </div>
  );
}
