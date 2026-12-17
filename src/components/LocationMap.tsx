import { ExternalLink, MapPin, Navigation } from 'lucide-react';
import { sanitizeSafeUrl } from '../utils/urlSecurity';

interface NearbyHighlight {
  name: string;
  travelTime?: string;
}

interface LocationMapProps {
  title?: string;
  address: string;
  latitude?: number;
  longitude?: number;
  googleMapsUrl?: string;
  nearbyHighlights?: NearbyHighlight[];
}

export function LocationMap({
  title = 'Location & Directions',
  address,
  latitude,
  longitude,
  googleMapsUrl,
  nearbyHighlights = [],
}: LocationMapProps) {
  const hasCoordinates =
    typeof latitude === 'number' &&
    Number.isFinite(latitude) &&
    typeof longitude === 'number' &&
    Number.isFinite(longitude);

  const queryString = hasCoordinates
    ? `${latitude},${longitude}`
    : address || 'Chengalpattu, Tamil Nadu 603001';

  const embedUrl = `https://maps.google.com/maps?q=${encodeURIComponent(queryString)}&output=embed`;
  const safeExternalUrl =
    sanitizeSafeUrl(googleMapsUrl, { allowRelative: false }) ||
    `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(queryString)}`;

  return (
    <section className="bg-white border border-[#E7E0D8] rounded-xl overflow-hidden">
      <div className="p-6 sm:p-8 border-b border-[#E7E0D8] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="min-w-0">
          <h2 className="font-display text-2xl font-medium text-[#0C2D6B]">{title}</h2>
          <p className="mt-1.5 flex items-start gap-2 text-sm text-[#4B5563]">
            <MapPin className="w-4 h-4 text-[#0F766E] shrink-0 mt-0.5" aria-hidden="true" />
            <span>{address}</span>
          </p>
          {hasCoordinates && (
            <p className="mt-1 text-xs font-mono text-[#4B5563] tabular-nums">
              GPS: {latitude.toFixed(5)}, {longitude.toFixed(5)}
            </p>
          )}
        </div>

        <a
          href={safeExternalUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-[#0C2D6B] bg-[#EEF3FA] hover:bg-[#E2EAF7] rounded-lg transition-colors whitespace-nowrap shrink-0"
        >
          <Navigation className="w-3.5 h-3.5 text-[#0F766E]" aria-hidden="true" />
          <span>Open in Google Maps</span>
          <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
        </a>
      </div>

      <div className="aspect-[16/9] sm:aspect-[21/9] w-full bg-[#EEF3FA]">
        <iframe
          title={`${title} map`}
          src={embedUrl}
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          className="w-full h-full border-0"
        />
      </div>

      {nearbyHighlights.length > 0 && (
        <div className="p-6 sm:p-7 bg-[#FFF8F1] border-t border-[#E7E0D8]">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[#0F766E] mb-3">
            Verified Nearby Connectivity
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {nearbyHighlights.slice(0, 6).map((item) => (
              <div
                key={item.name}
                className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-lg bg-white border border-[#E7E0D8] text-xs"
              >
                <span className="font-medium text-[#1F2937] truncate">{item.name}</span>
                {item.travelTime && (
                  <span className="font-mono text-[11px] font-semibold text-[#0F766E] shrink-0">
                    {item.travelTime}
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
