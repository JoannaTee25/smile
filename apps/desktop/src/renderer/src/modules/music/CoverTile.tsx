import { useEffect, useState } from 'react';
import { coverColors, coverInitials } from '@smile/shared';
import { Heart } from 'lucide-react';

interface CoverTileProps {
  id: string;
  label: string;
  coverUrl?: string | null;
  size?: number | '100%';
  round?: boolean;
  isLiked?: boolean;
  fontSize?: number;
}

export function CoverTile({
  id,
  label,
  coverUrl,
  size = 48,
  round = false,
  isLiked = false,
  fontSize,
}: CoverTileProps) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [coverUrl]);

  const [c1, c2] = isLiked ? ['#38BDF8', '#A78BFA'] : coverColors(id);
  const dim = size === '100%' ? '100%' : `${size}px`;
  const computedFont =
    fontSize ?? (size === '100%' ? 44 : Math.max(12, Math.round(size * 0.34)));
  const showImage = Boolean(coverUrl && !isLiked && !imgFailed);

  return (
    <div
      className="cover-tile"
      style={{
        width: dim,
        height: dim,
        borderRadius: round ? '999px' : '6px',
        background: `linear-gradient(135deg, ${c1}, ${c2})`,
        fontSize: `${computedFont}px`,
        overflow: 'hidden',
      }}
    >
      {showImage ? (
        <img
          src={coverUrl!}
          alt={label}
          onError={() => setImgFailed(true)}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            display: 'block',
          }}
        />
      ) : isLiked ? (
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
