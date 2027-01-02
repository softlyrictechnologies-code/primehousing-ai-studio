import { MessageCircle } from 'lucide-react';
import { OFFICIAL_WHATSAPP_NUMBER, buildWhatsAppUrl } from '../constants/brand';

interface WhatsAppButtonProps {
  variant?: 'floating' | 'outline' | 'solid';
  contactPhone?: string;
  label?: string;
  className?: string;
  message?: string;
}

function buildPhoneWhatsAppHref(contactPhone?: string, message?: string): string {
  const digits = String(contactPhone || '').replace(/\D/g, '');
  const normalizedDigits =
    digits.length === 10
      ? `91${digits}`
      : digits.length >= 10 && digits.length <= 15
        ? digits
        : OFFICIAL_WHATSAPP_NUMBER;

  if (normalizedDigits === OFFICIAL_WHATSAPP_NUMBER) {
    return buildWhatsAppUrl(message);
  }
  const cleanMsg = typeof message === 'string' ? message.trim() : '';
  return cleanMsg
    ? `https://wa.me/${normalizedDigits}?text=${encodeURIComponent(cleanMsg)}`
    : `https://wa.me/${normalizedDigits}`;
}

export function WhatsAppButton({
  variant = 'outline',
  contactPhone,
  label = 'Chat on WhatsApp',
  className = '',
  message,
}: WhatsAppButtonProps) {
  const href = buildPhoneWhatsAppHref(contactPhone, message);

  if (variant === 'floating') {
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat with PRIME HOUSING & PROPERTIES on WhatsApp"
        className={`fixed bottom-4 right-4 z-40 inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#15803D] hover:bg-[#166534] text-white text-xs sm:text-sm font-semibold shadow-lg transition-all hover:scale-[1.03] ${className}`}
      >
        <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span>WhatsApp</span>
      </a>
    );
  }

  if (variant === 'solid') {
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#15803D] hover:bg-[#166534] text-white text-xs font-semibold transition-colors ${className}`}
      >
        <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span>{label}</span>
      </a>
    );
  }

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#EBF7F5] hover:bg-[#D8EFEA] text-[#0F766E] border border-[#0F766E]/25 text-xs font-semibold transition-colors ${className}`}
    >
      <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </a>
  );
}
