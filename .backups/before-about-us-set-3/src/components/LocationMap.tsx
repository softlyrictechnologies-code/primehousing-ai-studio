import { ExternalLink, MapPin, Navigation } from 'lucide-react';

interface LocationMapProps {
  title?: string;
  address: string;
  latitude?: number;
  longitude?: number;
}

export function LocationMap({
  title = 'Location & Directions',
  address,
  latitude,
  longitude,
}: LocationMapProps) {
  const hasCoords =
    typeof latitude === 'number' &&
    Number.isFinite(latitude) &&
    typeof longitude === 'number' &&
    Number.isFinite(longitude);

  const queryText = hasCoords ? `${latitude},${longitude}` : address;
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(queryText)}`;
  const embedUrl = `https://maps.google.com/maps?q=${encodeURIComponent(queryText)}&t=&z=14&ie=UTF8&iwloc=&output=embed`;

  return (
    <section className="bg-white border border-[#E7E0D8] rounded-xl overflow-hidden">
      <div className="px-6 py-5 border-b border-[#E7E0D8] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="size-10 rounded-lg bg-[#EBF7F5] text-[#0F766E] grid place-items-center shrink-0">
            <MapPin className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="font-display text-xl font-medium text-[#0C2D6B]">{title}</h2>
            <p className="text-xs sm:text-sm text-[#4B5563] mt-0.5 leading-relaxed">{address}</p>
            {hasCoords && (
              <p className="text-[11px] font-mono text-[#0F766E] mt-1">
                GPS: {latitude.toFixed(5)}, {longitude.toFixed(5)}
              </p>
            )}
          </div>
        </div>

        <a
          href={mapsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#0C2D6B] bg-[#EEF3FA] hover:bg-[#E2EAF7] rounded-lg transition-colors whitespace-nowrap self-start sm:self-center"
        >
          <Navigation className="w-3.5 h-3.5 text-[#0F766E]" aria-hidden="true" />
          <span>Open in Google Maps</span>
          <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
        </a>
      </div>

      <div className="aspect-[16/9] sm:aspect-[21/9] w-full bg-[#EEF3FA]">
        <iframe
          title={title}
          src={embedUrl}
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          className="w-full h-full border-0"
        />
      </div>
    </section>
  );
}
