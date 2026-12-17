import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { ResilientImage } from './ResilientImage';

interface PropertyGalleryProps {
  images: string[];
  title: string;
}

export function PropertyGallery({ images, title }: PropertyGalleryProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const safeImages = images.length > 0 ? images : [''];
  const currentIdx = Math.min(activeIndex, safeImages.length - 1);
  const activeImage = safeImages[currentIdx];

  const handlePrev = () => {
    setActiveIndex((prev) => (prev <= 0 ? safeImages.length - 1 : prev - 1));
  };

  const handleNext = () => {
    setActiveIndex((prev) => (prev >= safeImages.length - 1 ? 0 : prev + 1));
  };

  return (
    <div className="space-y-3">
      <div className="relative aspect-[16/10] rounded-xl overflow-hidden bg-[#EEF3FA] border border-[#E7E0D8]">
        <ResilientImage
          src={activeImage}
          alt={title}
          fallbackTitle={title}
          loading="eager"
          className="w-full h-full object-cover"
        />

        {safeImages.length > 1 && (
          <>
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Previous property photo"
              className="absolute left-3 top-1/2 -translate-y-1/2 inline-flex items-center justify-center size-10 rounded-full bg-white/90 hover:bg-white text-[#0C2D6B] shadow-md transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={handleNext}
              aria-label="Next property photo"
              className="absolute right-3 top-1/2 -translate-y-1/2 inline-flex items-center justify-center size-10 rounded-full bg-white/90 hover:bg-white text-[#0C2D6B] shadow-md transition-colors cursor-pointer"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
            <div className="absolute bottom-3 right-3 px-2.5 py-1 rounded bg-[#071A40]/85 text-white text-xs font-mono tabular-nums">
              {currentIdx + 1} / {safeImages.length}
            </div>
          </>
        )}
      </div>

      {safeImages.length > 1 && (
        <div className="flex gap-3 overflow-x-auto no-scrollbar pb-1">
          {safeImages.map((img, idx) => (
            <button
              key={`${img}-${idx}`}
              type="button"
              onClick={() => setActiveIndex(idx)}
              aria-label={`View photo ${idx + 1}`}
              aria-current={idx === currentIdx ? 'true' : undefined}
              className={`w-24 sm:w-28 shrink-0 aspect-[4/3] rounded-lg overflow-hidden border-2 transition-all cursor-pointer ${
                idx === currentIdx
                  ? 'border-[#0C2D6B] opacity-100'
                  : 'border-transparent opacity-70 hover:opacity-100'
              }`}
            >
              <ResilientImage
                src={img}
                alt={`${title} view ${idx + 1}`}
                className="w-full h-full object-cover"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
