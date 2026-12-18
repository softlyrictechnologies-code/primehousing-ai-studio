import { Heart } from 'lucide-react';
import { useFavourites } from '../hooks/useBuyerTools';

interface FavouriteButtonProps {
  propertyId: string;
  propertyTitle: string;
  variant?: 'icon' | 'button';
}

export function FavouriteButton({
  propertyId,
  propertyTitle,
  variant = 'icon',
}: FavouriteButtonProps) {
  const { isFavourite, toggleFavourite } = useFavourites();
  const saved = isFavourite(propertyId);

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    toggleFavourite(propertyId);
  };

  if (variant === 'button') {
    return (
      <button
        type="button"
        onClick={handleClick}
        aria-pressed={saved}
        aria-label={
          saved
            ? `Remove ${propertyTitle} from saved properties`
            : `Save ${propertyTitle} to shortlist`
        }
        className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
          saved
            ? 'bg-[#FDF2F4] text-[#9F1239] border-[#FDA4AF]'
            : 'bg-white text-[#374151] border-[#E7E0D8] hover:border-[#0C2D6B]'
        }`}
      >
        <Heart
          className={`w-4 h-4 ${saved ? 'fill-[#E11D48] text-[#E11D48]' : ''}`}
          aria-hidden="true"
        />
        <span>{saved ? 'Saved' : 'Save'}</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-pressed={saved}
      aria-label={
        saved
          ? `Remove ${propertyTitle} from saved properties`
          : `Save ${propertyTitle} to shortlist`
      }
      title={saved ? 'Remove from saved' : 'Save to shortlist'}
      className={`inline-flex items-center justify-center size-9 rounded-full bg-white/95 border shadow-sm transition-all duration-150 hover:scale-105 cursor-pointer ${
        saved
          ? 'border-[#FDA4AF] text-[#E11D48] bg-[#FDF2F4]'
          : 'border-[#E7E0D8] text-[#4B5563] hover:text-[#E11D48]'
      }`}
    >
      <Heart
        className={`w-4 h-4 ${saved ? 'fill-[#E11D48] text-[#E11D48]' : ''}`}
        aria-hidden="true"
      />
    </button>
  );
}
