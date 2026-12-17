import { Heart } from 'lucide-react';
import { useFavourites } from '../hooks/useBuyerTools';

interface FavouriteButtonProps {
  propertyId: string;
  propertyTitle?: string;
  variant?: 'icon' | 'button';
  className?: string;
}

export function FavouriteButton({
  propertyId,
  propertyTitle = 'property',
  variant = 'icon',
  className = '',
}: FavouriteButtonProps) {
  const { isFavourite, toggleFavourite } = useFavourites();
  const saved = isFavourite(propertyId);

  if (variant === 'button') {
    return (
      <button
        type="button"
        onClick={() => toggleFavourite(propertyId)}
        aria-pressed={saved}
        aria-label={saved ? `Remove ${propertyTitle} from favourites` : `Save ${propertyTitle} to favourites`}
        className={`inline-flex items-center justify-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
          saved
            ? 'bg-[#FDF2F8] border-[#8A0257] text-[#8A0257]'
            : 'bg-white border-[#D1C9BF] text-[#374151] hover:border-[#8A0257] hover:text-[#8A0257]'
        } ${className}`}
      >
        <Heart className={`w-3.5 h-3.5 ${saved ? 'fill-[#8A0257]' : ''}`} aria-hidden="true" />
        <span>{saved ? 'Saved' : 'Save'}</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        toggleFavourite(propertyId);
      }}
      aria-pressed={saved}
      aria-label={saved ? `Remove ${propertyTitle} from favourites` : `Save ${propertyTitle} to favourites`}
      title={saved ? 'Saved to favourites' : 'Save property'}
      className={`inline-flex items-center justify-center size-9 rounded-full bg-white/95 border border-[#E7E0D8] shadow-sm transition-all duration-150 hover:scale-105 cursor-pointer ${
        saved ? 'text-[#8A0257] border-[#8A0257]/40' : 'text-[#4B5563] hover:text-[#8A0257]'
      } ${className}`}
    >
      <Heart className={`w-4 h-4 ${saved ? 'fill-[#8A0257]' : ''}`} aria-hidden="true" />
    </button>
  );
}
