import { useState } from 'react';
import { ChevronLeft, ChevronRight, Expand, X } from 'lucide-react';
import { ResilientImage } from './ResilientImage';

interface PropertyGalleryProps {
  images: string[];
  title: string;
}

export function PropertyGallery({ images, title }: PropertyGalleryProps) {
  const validImages = Array.isArray(images) ? images.filter(Boolean) : [];
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const safeIdx = selectedIdx < validImages.length ? selectedIdx : 0;
  const activeSrc = validImages[safeIdx];

  const handlePrev = () => {
    if (validImages.length <= 1) return;
    setSelectedIdx((prev) => (prev - 1 + validImages.length) % validImages.length);
  };

  const handleNext = () => {
    if (validImages.length <= 1) return;
    setSelectedIdx((prev) => (prev + 1) % validImages.length);
  };

  return (
    <div className="space-y-3">
      <div className="relative aspect-[16/10] w-full rounded-xl overflow-hidden bg-[#EEF3FA] border border-[#E7E0D8] group">
        <ResilientImage
          src={activeSrc}
          alt={title}
          fallbackTitle={title}
          loading="eager"
          className="w-full h-full object-cover"
        />

        {validImages.length > 0 && (
          <button
            type="button"
            onClick={() => setLightboxOpen(true)}
            aria-label="View image fullscreen"
            className="absolute top-3.5 right-3.5 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#071A40]/80 text-white text-xs font-medium hover:bg-[#071A40] transition-colors cursor-pointer"
          >
            <Expand className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Expand</span>
          </button>
        )}

        {validImages.length > 1 && (
          <>
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Previous photo"
              className="absolute left-3 top-1/2 -translate-y-1/2 size-10 rounded-full bg-white/90 text-[#0C2D6B] grid place-items-center shadow-md hover:bg-white transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={handleNext}
              aria-label="Next photo"
              className="absolute right-3 top-1/2 -translate-y-1/2 size-10 rounded-full bg-white/90 text-[#0C2D6B] grid place-items-center shadow-md hover:bg-white transition-colors cursor-pointer"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
            <span className="absolute bottom-3 right-3.5 px-2.5 py-1 rounded-md bg-[#071A40]/80 text-white text-xs font-mono tabular-nums">
              {safeIdx + 1} / {validImages.length}
            </span>
          </>
        )}
      </div>

      {validImages.length > 1 && (
        <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
          {validImages.map((img, idx) => (
            <button
              key={`${img}-${idx}`}
              type="button"
              onClick={() => setSelectedIdx(idx)}
              aria-label={`View photo ${idx + 1}`}
              className={`relative shrink-0 w-20 h-14 rounded-lg overflow-hidden border-2 transition-all cursor-pointer ${
                idx === safeIdx
                  ? 'border-[#0C2D6B] ring-2 ring-[#0C2D6B]/20'
                  : 'border-[#E7E0D8] opacity-75 hover:opacity-100'
              }`}
            >
              <ResilientImage
                src={img}
                alt={`${title} thumbnail ${idx + 1}`}
                className="w-full h-full object-cover"
              />
            </button>
          ))}
        </div>
      )}

      {lightboxOpen && activeSrc && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Property image preview"
          onClick={() => setLightboxOpen(false)}
          className="fixed inset-0 z-50 bg-[#071A40]/92 flex items-center justify-center p-4"
        >
          <button
            type="button"
            onClick={() => setLightboxOpen(false)}
            aria-label="Close fullscreen preview"
            className="absolute top-4 right-4 size-10 rounded-full bg-white/15 text-white grid place-items-center hover:bg-white/25 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-5xl w-full max-h-[88vh] flex items-center justify-center"
          >
            <ResilientImage
              src={activeSrc}
              alt={title}
              className="max-h-[85vh] w-auto max-w-full object-contain rounded-lg"
            />
          </div>
        </div>
      )}
    </div>
  );
}
