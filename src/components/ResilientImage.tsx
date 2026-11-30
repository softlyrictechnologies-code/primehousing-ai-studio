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
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#F3EDF7] via-[#F7F6FA] to-[#E5E3EC] text-[#5B105C]/70 p-4 text-center ${className}`}
      >
        <Mountain className="w-8 h-8 mb-2 stroke-[1.5]" />
        {fallbackTitle && (
          <span className="text-xs font-medium text-[#181826]/70 max-w-[200px] truncate">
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
