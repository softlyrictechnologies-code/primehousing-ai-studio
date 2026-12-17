import { Phone } from 'lucide-react';
import {
  OFFICIAL_WHATSAPP_DISPLAY,
  buildWhatsAppUrl,
} from '../constants/brand';
import { sanitizeTelHref } from '../utils/urlSecurity';

interface WhatsAppButtonProps {
  message?: string;
  label?: string;
  variant?: 'inline' | 'outline' | 'floating';
  contactPhone?: string;
  className?: string;
}

function WhatsAppIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.816 9.816 0 0 0 12.04 2m5.81 14.07c-.24.68-1.42 1.31-1.97 1.38-.52.08-1.18.11-1.91-.12-.44-.14-1.01-.33-1.74-.64-3.05-1.31-5.04-4.38-5.19-4.58-.15-.2-1.24-1.65-1.24-3.15s.78-2.23 1.06-2.54c.28-.3.61-.38.81-.38.2 0 .41 0 .59.01.19.01.44-.07.69.53.26.62.87 2.14.95 2.29.08.15.13.33.03.53-.1.2-.15.33-.3.5-.15.18-.32.4-.46.53-.15.15-.31.32-.13.62.18.3.78 1.29 1.68 2.09 1.16 1.03 2.13 1.35 2.43 1.5.3.15.48.13.66-.08.18-.2.76-.88.96-1.18.2-.3.4-.25.68-.15.28.1 1.77.83 2.07.98.3.15.5.23.58.36.07.12.07.72-.17 1.4z" />
    </svg>
  );
}

export function WhatsAppButton({
  message,
  label = 'Chat on WhatsApp',
  variant = 'inline',
  contactPhone = OFFICIAL_WHATSAPP_DISPLAY,
  className = '',
}: WhatsAppButtonProps) {
  const href = buildWhatsAppUrl(message);
  const telHref = sanitizeTelHref(contactPhone);

  if (variant === 'floating') {
    return (
      <div
        aria-label="Quick contact actions"
        className={`fixed bottom-4 right-4 z-40 flex items-center gap-2 ${className}`}
      >
        {telHref && (
          <a
            href={telHref}
            aria-label={`Call ${contactPhone}`}
            title={`Call ${contactPhone}`}
            className="inline-flex items-center justify-center gap-2 h-11 px-3.5 rounded-full bg-[#0C2D6B] hover:bg-[#092252] text-white text-xs font-semibold shadow-lg transition-transform duration-150 hover:scale-[1.03] whitespace-nowrap"
          >
            <Phone className="w-4 h-4 text-[#F47C1C] shrink-0" />
            <span className="hidden sm:inline tabular-nums">Call Desk</span>
          </a>
        )}
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Chat on WhatsApp (${OFFICIAL_WHATSAPP_DISPLAY})`}
          title={`WhatsApp (${OFFICIAL_WHATSAPP_DISPLAY})`}
          className="inline-flex items-center justify-center gap-2 h-11 px-4 rounded-full bg-[#15803D] hover:bg-[#166534] text-white text-xs font-semibold shadow-lg transition-transform duration-150 hover:scale-[1.03] whitespace-nowrap"
        >
          <WhatsAppIcon className="w-4 h-4 shrink-0" />
          <span>WhatsApp</span>
        </a>
      </div>
    );
  }

  if (variant === 'outline') {
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-[#0F766E] bg-white border border-[#0F766E]/40 hover:bg-[#EBF7F5] rounded-lg transition-colors whitespace-nowrap ${className}`}
      >
        <WhatsAppIcon className="w-4 h-4 shrink-0" />
        <span>{label}</span>
      </a>
    );
  }

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-[#0F766E] bg-[#EBF7F5] hover:bg-[#D8EFEA] rounded-lg transition-colors whitespace-nowrap ${className}`}
    >
      <WhatsAppIcon className="w-4 h-4 shrink-0" />
      <span>{label}</span>
    </a>
  );
}
