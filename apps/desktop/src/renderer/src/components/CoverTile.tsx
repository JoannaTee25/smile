import { coverColors, coverInitials } from '@smile/shared';
import { Heart } from 'lucide-react';

interface CoverTileProps {
  id: string;
  label: string;
  size?: number | '100%';
  round?: boolean;
  isLiked?: boolean;
  fontSize?: number;
}

export function CoverTile({
  id,
  label,
  size = 48,
  round = false,
  isLiked = false,
  fontSize,
}: CoverTileProps) {
  const [c1, c2] = isLiked ? ['#38BDF8', '#A78BFA'] : coverColors(id);
  const dim = size === '100%' ? '100%' : `${size}px`;
  const computedFont =
    fontSize ?? (size === '100%' ? 44 : Math.max(12, Math.round(size * 0.34)));

  return (
    <div
      className="cover-tile"
      style={{
        width: dim,
        height: dim,
        borderRadius: round ? '999px' : '6px',
        background: `linear-gradient(135deg, ${c1}, ${c2})`,
        fontSize: `${computedFont}px`,
      }}
    >
      {isLiked ? (
        <Heart
          size={size === '100%' ? 64 : Math.round(size * 0.44)}
          fill="#0b0e14"
          color="#0b0e14"
        />
      ) : (
        coverInitials(label)
      )}
    </div>
  );
}
