import { useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Building2, ChevronDown, ChevronRight, Menu, Phone } from 'lucide-react';
import { BRAND_NAME, OFFICIAL_LOGO_URL } from '../constants/brand';
import type { Project } from '../types/realEstate';
import { sanitizeTelHref } from '../utils/urlSecurity';
import { MobileNavigation } from './MobileNavigation';

interface HeaderProps {
  publishedProjects: Project[];
  contactPhone: string;
  onEnquireNow: () => void;
}

export function Header({ publishedProjects, contactPhone, onEnquireNow }: HeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [propertiesDropdownOpen, setPropertiesDropdownOpen] = useState(false);
  const [projectsSubmenuOpen, setProjectsSubmenuOpen] = useState(false);
  const { pathname } = useLocation();
  const telHref = sanitizeTelHref(contactPhone);

  const isPropertiesActive =
    pathname.startsWith('/properties') || pathname.startsWith('/projects');

  const closeMenus = () => {
    setPropertiesDropdownOpen(false);
    setProjectsSubmenuOpen(false);
  };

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
              onMouseLeave={closeMenus}
            >
              <button
                type="button"
                aria-haspopup="true"
                aria-expanded={propertiesDropdownOpen}
                onClick={() =>
                  setPropertiesDropdownOpen((prev) => {
                    if (prev) setProjectsSubmenuOpen(false);
                    return !prev;
                  })
                }
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  isPropertiesActive
                    ? 'text-[#0C2D6B] font-semibold border border-[#0C2D6B]/35 bg-[#EEF3FA]/60'
                    : 'text-[#374151] hover:text-[#0C2D6B] hover:bg-[#FFF8F1]'
                }`}
              >
                <span>Properties</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform duration-150 ${
                    propertiesDropdownOpen ? 'rotate-180' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>

              {propertiesDropdownOpen && (
                <div className="absolute left-0 top-full pt-1.5 w-56 z-50">
                  <div className="bg-white border border-[#E7E0D8] rounded-xl shadow-lg p-1.5 space-y-0.5">
                    <Link
                      to="/properties"
                      onClick={closeMenus}
                      className={`block px-3 py-2 text-xs font-medium rounded-lg transition-colors ${
                        pathname.startsWith('/properties')
                          ? 'text-[#0C2D6B] bg-[#EEF3FA] font-semibold'
                          : 'text-[#374151] hover:text-[#0C2D6B] hover:bg-[#FFF8F1]'
                      }`}
                    >
                      Resale Plots
                    </Link>

                    <div
                      className="relative"
                      onMouseEnter={() => setProjectsSubmenuOpen(true)}
                      onMouseLeave={() => setProjectsSubmenuOpen(false)}
                    >
                      <button
                        type="button"
                        aria-haspopup="true"
                        aria-expanded={projectsSubmenuOpen}
                        onClick={() => setProjectsSubmenuOpen((prev) => !prev)}
                        className={`w-full flex items-center justify-between gap-2 px-3 py-2 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
                          pathname.startsWith('/projects') || projectsSubmenuOpen
                            ? 'text-[#0C2D6B] bg-[#FFF8F1] font-semibold'
                            : 'text-[#374151] hover:text-[#0C2D6B] hover:bg-[#FFF8F1]'
                        }`}
                      >
                        <span>Projects</span>
                        <ChevronRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      </button>

                      {projectsSubmenuOpen && (
                        <div className="absolute left-full top-0 pl-1.5 w-60 z-50">
                          <div className="bg-white border border-[#E7E0D8] rounded-xl shadow-lg p-1.5 space-y-0.5">
                            {publishedProjects.length > 0 ? (
                              publishedProjects.map((proj) => (
                                <Link
                                  key={proj.id}
                                  to={`/projects/${proj.slug}`}
                                  onClick={closeMenus}
                                  className={`flex items-center gap-2 px-3 py-2 text-xs font-medium rounded-lg transition-colors ${
                                    pathname === `/projects/${proj.slug}`
                                      ? 'text-[#0C2D6B] bg-[#EEF3FA] font-semibold'
                                      : 'text-[#374151] hover:text-[#0C2D6B] hover:bg-[#FFF8F1]'
                                  }`}
                                >
                                  <Building2
                                    className="w-3.5 h-3.5 text-[#0F766E] shrink-0"
                                    aria-hidden="true"
                                  />
                                  <span className="truncate">{proj.name}</span>
                                </Link>
                              ))
                            ) : (
                              <p className="px-3 py-2 text-xs text-[#6B7280]">
                                No projects available yet
                              </p>
                            )}

                            <div className="my-1 border-t border-[#E7E0D8]" />

                            <Link
                              to="/projects"
                              onClick={closeMenus}
                              className="block px-3 py-2 text-xs font-semibold text-[#0F766E] hover:text-[#0C2D6B] hover:bg-[#EBF7F5] rounded-lg transition-colors"
                            >
                              View All Projects
                            </Link>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>

            <NavLink to="/maintenance" className={navLinkClass}>
              Maintenance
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

            <button
              type="button"
              onClick={onEnquireNow}
              className="hidden sm:inline-flex items-center justify-center px-4 py-2 text-xs sm:text-sm font-semibold text-[#1F2937] bg-[#F47C1C] hover:bg-[#DF6B0E] active:scale-[0.98] rounded-lg transition-all whitespace-nowrap cursor-pointer"
            >
              Enquire Now
            </button>

            <Link
              to="/submit-land"
              className="hidden sm:inline-flex items-center justify-center px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#0C2D6B] hover:bg-[#092252] active:scale-[0.98] rounded-lg transition-all whitespace-nowrap"
            >
              Submit Land
            </Link>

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
