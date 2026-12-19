import React, { useEffect, useRef, useState } from 'react';
import { X, Maximize2, Minimize2, Sparkles, Pause, QrCode } from 'lucide-react';
import QRCode from 'qrcode';
import { EnchantedBackground, EventTitleLogo } from './EnchantedArtwork';
import { MediaThumb } from './MediaThumb';
import { getDisplayImageUrl, getOptimizedVideoUrl } from '../utils/mediaUtils';

export function TelaoMode({ publications, eventSettings, onExit }) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [useRawVideo, setUseRawVideo] = useState(false);
  const videoRef = useRef(null);

  const visibleItems = publications.filter((p) => p.status === 'approved');
  const mode = eventSettings?.slideshowMode || 'alternating';
  const intervalMs = Math.max(3, Number(eventSettings?.slideshowInterval || 6)) * 1000;
  const isPaused = Boolean(eventSettings?.slideshowPaused);

  useEffect(() => {
    const url = window.location.origin;
    QRCode.toDataURL(url, {
      width: 180,
      margin: 1,
      color: { dark: '#1e0b36', light: '#ffffff' },
    })
      .then(setQrDataUrl)
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (visibleItems.length > 0 && currentIndex >= visibleItems.length) {
      setCurrentIndex(0);
    }
  }, [visibleItems.length, currentIndex]);

  const currentItem = visibleItems[currentIndex] || null;

  useEffect(() => {
    setUseRawVideo(false);
  }, [currentItem?.id]);

  useEffect(() => {
    if (mode === 'mosaic' || isPaused || visibleItems.length <= 1 || !currentItem) {
      return;
    }

    if (currentItem.mediaType === 'video') {
      const fallbackTimer = setTimeout(() => {
        setCurrentIndex((prev) => (prev + 1) % visibleItems.length);
      }, 28000);
      return () => clearTimeout(fallbackTimer);
    }

    const timer = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % visibleItems.length);
    }, intervalMs);

    return () => clearInterval(timer);
  }, [mode, isPaused, visibleItems.length, currentItem, intervalMs]);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
        setIsFullscreen(true);
      } else {
        await document.exitFullscreen();
        setIsFullscreen(false);
      }
    } catch {
      // Alguns navegadores de TV já rodam em tela cheia
    }
  };

  const activeVideoSrc =
    currentItem?.mediaType === 'video'
      ? useRawVideo
        ? currentItem.mediaUrl
        : getOptimizedVideoUrl(currentItem.mediaUrl, 720)
      : '';

  return (
    <div className="fixed inset-0 z-50 bg-[#140826] text-white flex flex-col overflow-hidden select-none">
      <EnchantedBackground customCover={eventSettings?.eventCover} />

      <div className="relative z-20 flex flex-wrap items-center justify-between gap-2 px-4 sm:px-6 py-3 sm:py-4 bg-gradient-to-b from-black/50 to-transparent">
        <div className="flex items-center gap-3 sm:gap-4">
          <EventTitleLogo compact />
          <span className="hidden md:inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-amber-400/20 border border-amber-300/35 text-amber-200 text-xs font-medium backdrop-blur-md">
            <Sparkles className="w-3.5 h-3.5 animate-pulse" />
            Galeria ao Vivo ({visibleItems.length} {visibleItems.length === 1 ? 'lembrança' : 'lembranças'})
          </span>
          {isPaused && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-500/30 border border-red-400/50 text-red-100 text-xs font-semibold">
              <Pause className="w-3.5 h-3.5" />
              Pausado pelo ADM
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 opacity-80 hover:opacity-100 transition">
          <button
            onClick={toggleFullscreen}
            className="p-2.5 rounded-full bg-white/15 hover:bg-white/25 text-white transition"
            title="Tela Cheia"
          >
            {isFullscreen ? <Minimize2 className="w-5 h-5" /> : <Maximize2 className="w-5 h-5" />}
          </button>
          <button
            onClick={onExit}
            className="px-3.5 sm:px-4 py-2 rounded-full bg-white/15 hover:bg-white/25 text-white text-xs font-semibold flex items-center gap-1.5 transition"
          >
            <X className="w-4 h-4" />
            Sair do Telão
          </button>
        </div>
      </div>

      <div className="relative z-10 flex-1 flex items-center justify-center px-3 sm:px-8 py-2 overflow-hidden">
        {visibleItems.length === 0 ? (
          <div className="text-center max-w-lg space-y-4 bg-black/35 backdrop-blur-md p-6 sm:p-8 rounded-3xl border border-amber-300/30 animate-scale-in">
            <Sparkles className="w-12 h-12 text-amber-300 mx-auto animate-float-slow" />
            <h2 className="font-serif text-xl sm:text-3xl font-bold text-amber-200">
              Aguardando as primeiras lembranças!
            </h2>
            <p className="text-purple-100 text-sm sm:text-base">
              Escaneie o QR Code na sua mesa, entre na plataforma e envie sua foto ou vídeo para aparecer aqui no telão!
            </p>
          </div>
        ) : mode === 'mosaic' ? (
          /* No modo Mosaico, exibe capas JPG estáticas dos vídeos para economizar banda durante toda a festa */
          <div className="w-full h-full grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4 overflow-hidden">
            {visibleItems.slice(0, 8).map((item) => (
              <div
                key={item.id}
                className="relative rounded-2xl sm:rounded-3xl overflow-hidden bg-purple-950/40 border border-amber-300/35 shadow-2xl flex flex-col animate-scale-in"
              >
                <div className="flex-1 overflow-hidden">
                  <MediaThumb
                    item={item}
                    className="w-full h-full object-cover"
                    showPlayButton={item.mediaType === 'video'}
                    playButtonSize="sm"
                  />
                </div>
                <div className="px-3 sm:px-4 py-2 bg-gradient-to-t from-[#140826] via-[#140826]/90 to-transparent">
                  <p className="text-amber-300 font-bold text-xs sm:text-sm truncate">{item.userName}</p>
                  {item.caption && (
                    <p className="text-white/85 text-[11px] sm:text-xs truncate">{item.caption}</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          currentItem && (
            <div
              key={currentItem.id}
              className="w-full h-full flex flex-col items-center justify-center animate-scale-in"
            >
              {currentItem.mediaType === 'video' ? (
                <video
                  ref={videoRef}
                  src={activeVideoSrc}
                  autoPlay
                  muted
                  playsInline
                  preload="auto"
                  onError={() => {
                    if (!useRawVideo) setUseRawVideo(true);
                  }}
                  onEnded={() =>
                    setCurrentIndex((prev) => (prev + 1) % visibleItems.length)
                  }
                  className="block max-w-[92vw] max-h-[68vh] sm:max-h-[73vh] w-auto h-auto object-contain rounded-[24px] sm:rounded-[32px] border-2 border-amber-300/55 shadow-[0_0_70px_rgba(250,204,21,0.28)]"
                />
              ) : (
                <img
                  src={getDisplayImageUrl(currentItem.mediaUrl)}
                  alt={currentItem.userName}
                  className="block max-w-[92vw] max-h-[68vh] sm:max-h-[73vh] w-auto h-auto object-contain rounded-[24px] sm:rounded-[32px] border-2 border-amber-300/55 shadow-[0_0_70px_rgba(250,204,21,0.28)]"
                />
              )}

              <div className="mt-3 sm:mt-4 px-5 sm:px-8 py-2.5 sm:py-3 rounded-full bg-gradient-to-r from-purple-950/80 via-[#2b1052]/85 to-purple-950/80 backdrop-blur-md border border-amber-300/40 shadow-xl text-center max-w-[92vw] sm:max-w-2xl">
                <p className="text-amber-300 font-serif font-bold text-sm sm:text-xl truncate">
                  ✦ {currentItem.userName} ✦
                </p>
                {currentItem.caption && (
                  <p className="text-white/95 text-xs sm:text-base mt-0.5 line-clamp-2">
                    “{currentItem.caption}”
                  </p>
                )}
              </div>
            </div>
          )
        )}
      </div>

      {qrDataUrl && (
        <div className="fixed bottom-4 right-4 z-20 hidden md:flex items-center gap-3 bg-white/95 text-purple-950 p-2.5 pr-4 rounded-2xl shadow-2xl border-2 border-amber-400">
          <img src={qrDataUrl} alt="QR Code Festa" className="w-14 h-14 lg:w-16 lg:h-16 rounded-lg" />
          <div className="text-left leading-tight">
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-purple-800 flex items-center gap-1">
              <QrCode className="w-3.5 h-3.5" /> Participe!
            </p>
            <p className="text-xs font-semibold text-slate-800">
              Aponte a câmera e<br />envie sua foto!
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
