import React, { useState } from 'react';
import { Play, Film } from 'lucide-react';
import { getThumbnailUrl, getVideoPosterUrl } from '../utils/mediaUtils';

export function MediaThumb({
  item,
  className = 'w-full h-auto block',
  showPlayButton = true,
  playButtonSize = 'md',
}) {
  const [posterFailed, setPosterFailed] = useState(false);

  if (item.mediaType === 'video') {
    const posterUrl = getVideoPosterUrl(item.mediaUrl, 540);
    const usePoster = Boolean(posterUrl && !posterFailed);

    return (
      <div className="relative w-full overflow-hidden">
        {usePoster ? (
          <img
            src={posterUrl}
            alt={item.caption || item.userName || 'Vídeo da festa'}
            loading="lazy"
            decoding="async"
            onError={() => setPosterFailed(true)}
            className={`${className} min-h-[140px] object-cover`}
          />
        ) : (
          <video
            src={item.mediaUrl}
            muted
            playsInline
            preload="none"
            className={`${className} min-h-[140px] bg-purple-950/80`}
          />
        )}

        {showPlayButton && (
          <div className="absolute inset-0 bg-purple-950/15 flex items-center justify-center pointer-events-none">
            <div
              className={`rounded-full bg-white/95 text-purple-950 flex items-center justify-center shadow-lg transition group-hover:scale-110 ${
                playButtonSize === 'sm' ? 'w-9 h-9' : 'w-11 h-11 sm:w-12 sm:h-12'
              }`}
            >
              {usePoster ? (
                <Play className={`${playButtonSize === 'sm' ? 'w-4 h-4' : 'w-5 h-5'} fill-current ml-0.5`} />
              ) : (
                <Film className={playButtonSize === 'sm' ? 'w-4 h-4' : 'w-5 h-5'} />
              )}
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <img
      src={getThumbnailUrl(item.mediaUrl, 'photo')}
      alt={item.caption || item.userName || 'Foto da festa'}
      loading="lazy"
      decoding="async"
      className={className}
    />
  );
}
