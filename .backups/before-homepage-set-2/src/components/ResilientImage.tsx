import { useState } from 'react';
import { Mountain } from 'lucide-react';
import { sanitizeImageUrl } from '../utils/urlSecurity';

interface ResilientImageProps {
  src?: string;
  alt: string;
  className?: string;
  loading?: 'lazy' | 'eager';
  fallbackTitle?: string;
}

export function ResilientImage({
  src,
  alt,
  className = '',
  loading = 'lazy',
  fallbackTitle,
}: ResilientImageProps) {
  const [hasError, setHasError] = useState(false);
  const safeSrc = sanitizeImageUrl(src);

  if (!safeSrc || hasError) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center bg-[#EEF3FA] text-[#0C2D6B]/80 p-4 text-center ${className}`}
      >
        <Mountain className="w-8 h-8 mb-2 stroke-[1.5]" />
        {fallbackTitle && (
          <span className="text-xs font-medium text-[#1F2937]/80 max-w-[200px] truncate">
            {fallbackTitle}
          </span>
        )}
      </div>
    );
  }

  return (
    <img
      src={safeSrc}
      alt={alt}
      loading={loading}
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={className}
    />
  );
}
