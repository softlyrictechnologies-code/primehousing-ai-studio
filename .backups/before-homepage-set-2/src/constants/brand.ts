export const OFFICIAL_LOGO_URL =
  'https://firebasestorage.googleapis.com/v0/b/prime-housing-72330.firebasestorage.app/o/logo.png?alt=media&token=1f4ff1d7-9db1-44dd-b7fb-92740bb7b1b7';

export const BRAND_NAME = 'PRIME HOUSING & PROPERTIES';
export const SHORT_BRAND_NAME = 'PRIME HOUSING';

export const OFFICIAL_WHATSAPP_NUMBER = '919042461234';
export const OFFICIAL_WHATSAPP_DISPLAY = '+91 90424 61234';
export const OFFICIAL_WHATSAPP_URL = 'https://wa.me/919042461234';

export const OFFICIAL_FACEBOOK_URL = 'https://www.facebook.com/primehousingproperties';
export const OFFICIAL_INSTAGRAM_URL = 'https://www.instagram.com/primehousing.properties';

export function buildWhatsAppUrl(message?: string): string {
  const cleanMessage = typeof message === 'string' ? message.trim() : '';
  if (!cleanMessage) {
    return OFFICIAL_WHATSAPP_URL;
  }
  return `${OFFICIAL_WHATSAPP_URL}?text=${encodeURIComponent(cleanMessage)}`;
}
