import { useEffect } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Building2, MessageCircle, Phone, X } from 'lucide-react';
import { BRAND_NAME, OFFICIAL_LOGO_URL, buildWhatsAppUrl } from '../constants/brand';
import type { Project } from '../types/realEstate';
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
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  const telHref = sanitizeTelHref(contactPhone);
  const navClass = ({ isActive }: { isActive: boolean }) =>
    `block px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors ${
      isActive ? 'bg-[#0C2D6B] text-white' : 'text-[#1F2937] hover:bg-[#FFF8F1]'
    }`;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Mobile navigation menu"
      onClick={onClose}
      className="fixed inset-0 z-50 lg:hidden bg-[#071A40]/60 backdrop-blur-xs flex justify-end"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xs h-full bg-white border-l border-[#E7E0D8] flex flex-col overflow-y-auto"
      >
        <div className="px-4 py-3.5 border-b border-[#E7E0D8] flex items-center justify-between gap-3">
          <Link to="/" onClick={onClose} className="flex items-center gap-2.5 min-w-0">
            <img
              src={OFFICIAL_LOGO_URL}
              alt={BRAND_NAME}
              referrerPolicy="no-referrer"
              className="h-8 w-auto object-contain shrink-0"
            />
            <span className="font-display text-sm font-semibold text-[#0C2D6B] truncate">
              {BRAND_NAME}
            </span>
          </Link>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close menu"
            className="size-9 rounded-lg grid place-items-center text-[#4B5563] hover:bg-[#FFF8F1] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 p-4 space-y-1">
          <NavLink to="/" end onClick={onClose} className={navClass}>
            Home
          </NavLink>
          <NavLink to="/about" onClick={onClose} className={navClass}>
            About Us
          </NavLink>
          <NavLink to="/properties" onClick={onClose} className={navClass}>
            Properties Catalogue
          </NavLink>
          <NavLink to="/projects" onClick={onClose} className={navClass}>
            Projects
          </NavLink>
          {publishedProjects.length > 0 && (
            <div className="pl-4 py-1 space-y-1 border-l-2 border-[#E7E0D8] ml-3">
              {publishedProjects.slice(0, 5).map((proj) => (
                <Link
                  key={proj.id}
                  to={`/projects/${proj.slug}`}
                  onClick={onClose}
                  className="flex items-center gap-2 px-3 py-1.5 text-xs font-medium text-[#4B5563] hover:text-[#0C2D6B] rounded-md hover:bg-[#EEF3FA]"
                >
                  <Building2 className="w-3.5 h-3.5 text-[#0F766E] shrink-0" aria-hidden="true" />
                  <span className="truncate">{proj.name}</span>
                </Link>
              ))}
            </div>
          )}
          <NavLink to="/contact" onClick={onClose} className={navClass}>
            Contact
          </NavLink>
        </nav>

        <div className="p-4 border-t border-[#E7E0D8] bg-[#FFF8F1] space-y-2.5">
          {telHref && (
            <a
              href={telHref}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#EEF3FA] text-[#0C2D6B] text-xs font-semibold tabular-nums"
            >
              <Phone className="w-4 h-4 text-[#0F766E]" aria-hidden="true" />
              <span>{contactPhone}</span>
            </a>
          )}
          <a
            href={buildWhatsAppUrl('Hello PRIME HOUSING, I would like to enquire about available properties.')}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#EBF7F5] text-[#0F766E] text-xs font-semibold"
          >
            <MessageCircle className="w-4 h-4" aria-hidden="true" />
            <span>WhatsApp Advisory</span>
          </a>
          <button
            type="button"
            onClick={() => {
              onClose();
              onEnquireNow();
            }}
            className="w-full px-4 py-2.5 rounded-lg bg-[#F47C1C] hover:bg-[#DF6B0E] text-[#1F2937] text-sm font-semibold cursor-pointer"
          >
            Enquire Now
          </button>
          <Link
            to="/submit-land"
            onClick={onClose}
            className="w-full inline-flex items-center justify-center px-4 py-2.5 rounded-lg bg-[#0C2D6B] hover:bg-[#092252] text-white text-sm font-semibold transition-colors"
          >
            Submit Land
          </Link>
        </div>
      </div>
    </div>
  );
}
