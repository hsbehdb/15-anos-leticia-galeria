import React from 'react';
import { Crown } from 'lucide-react';

export function EnchantedBackground({ compact = false, customCover = '' }) {
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none select-none bg-[#160829]">
      {customCover ? (
        <img
          src={customCover}
          alt="Fundo Meus 15 Anos Letícia"
          className="w-full h-full object-cover opacity-55"
        />
      ) : null}

      <div
        className="absolute inset-0"
        style={{
          background: customCover
            ? 'linear-gradient(180deg, rgba(22,8,41,0.72) 0%, rgba(49,18,92,0.68) 50%, rgba(18,7,34,0.9) 100%)'
            : 'radial-gradient(circle at 72% 26%, rgba(250, 204, 21, 0.28) 0%, rgba(147, 51, 234, 0.36) 36%, rgba(22, 8, 41, 0.96) 84%), linear-gradient(180deg, #190930 0%, #3b1670 46%, #28104d 75%, #130724 100%)',
        }}
      />

      {/* Estrelas e partículas douradas cintilantes */}
      <div className="absolute inset-0">
        {[
          { top: '7%', left: '14%', size: 4, delay: '0s' },
          { top: '13%', left: '84%', size: 5, delay: '0.7s' },
          { top: '22%', left: '26%', size: 3, delay: '1.4s' },
          { top: '31%', left: '74%', size: 6, delay: '0.3s' },
          { top: '43%', left: '11%', size: 4, delay: '2.0s' },
          { top: '51%', left: '89%', size: 5, delay: '1.0s' },
          { top: '62%', left: '33%', size: 4, delay: '1.7s' },
          { top: '72%', left: '79%', size: 3, delay: '0.5s' },
          { top: '18%', left: '53%', size: 4, delay: '2.4s' },
          { top: '83%', left: '22%', size: 4, delay: '1.2s' },
          { top: '38%', left: '58%', size: 3, delay: '2.8s' },
        ].map((star, idx) => (
          <span
            key={idx}
            style={{
              top: star.top,
              left: star.left,
              width: `${star.size}px`,
              height: `${star.size}px`,
              animationDelay: star.delay,
            }}
            className="absolute rounded-full bg-amber-200 shadow-[0_0_12px_#fde047] animate-twinkle"
          />
        ))}
      </div>

      {!compact && (
        <svg
          className="absolute inset-0 w-full h-full opacity-95"
          viewBox="0 0 400 800"
          preserveAspectRatio="xMidYMid slice"
          fill="none"
        >
          <defs>
            <radialGradient id="lanternGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#fef9c3" stopOpacity="1" />
              <stop offset="40%" stopColor="#f59e0b" stopOpacity="0.6" />
              <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="castleGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#6b21a8" stopOpacity="0.7" />
              <stop offset="100%" stopColor="#130724" stopOpacity="0.96" />
            </linearGradient>
          </defs>

          <g opacity="0.6" fill="url(#castleGrad)">
            <path d="M244 565 L244 430 L258 390 L272 430 L272 565 Z" />
            <path d="M278 565 L278 365 L298 308 L318 365 L318 565 Z" />
            <path d="M322 565 L322 410 L338 362 L354 410 L354 565 Z" />
            <path d="M230 565 L230 472 L370 472 L370 565 Z" />
            <circle cx="298" cy="382" r="3" fill="#fde047" />
            <circle cx="298" cy="408" r="3" fill="#fde047" />
            <circle cx="258" cy="442" r="2.5" fill="#fde047" />
            <circle cx="338" cy="432" r="2.5" fill="#fde047" />
          </g>

          <g opacity="0.5">
            <ellipse cx="280" cy="645" rx="95" ry="6" fill="#f59e0b" />
            <ellipse cx="258" cy="676" rx="72" ry="4" fill="#fde047" />
            <ellipse cx="295" cy="712" rx="88" ry="5" fill="#f59e0b" />
            <ellipse cx="242" cy="748" rx="62" ry="3" fill="#fde047" />
          </g>

          <g className="animate-float-slow">
            {[
              { x: 64, y: 180, r: 23 },
              { x: 326, y: 145, r: 27 },
              { x: 355, y: 505, r: 24 },
              { x: 196, y: 115, r: 17 },
            ].map((l, i) => (
              <g key={i}>
                <circle cx={l.x} cy={l.y} r={l.r} fill="url(#lanternGlow)" />
                <rect
                  x={l.x - l.r * 0.28}
                  y={l.y - l.r * 0.36}
                  width={l.r * 0.56}
                  height={l.r * 0.72}
                  rx="3.5"
                  fill="#fef3c7"
                />
              </g>
            ))}
          </g>

          <g className="animate-float-delayed">
            {[
              { x: 345, y: 268, r: 21 },
              { x: 50, y: 392, r: 19 },
              { x: 84, y: 618, r: 21 },
            ].map((l, i) => (
              <g key={i}>
                <circle cx={l.x} cy={l.y} r={l.r} fill="url(#lanternGlow)" />
                <rect
                  x={l.x - l.r * 0.28}
                  y={l.y - l.r * 0.36}
                  width={l.r * 0.56}
                  height={l.r * 0.72}
                  rx="3.5"
                  fill="#fef3c7"
                />
              </g>
            ))}
          </g>
        </svg>
      )}
    </div>
  );
}

export function EventTitleLogo({ compact = false }) {
  return (
    <div className="relative text-center select-none animate-title-levitate py-1">
      {/* Aura dourada suave atrás do nome */}
      {!compact && (
        <div
          aria-hidden="true"
          className="absolute inset-x-6 top-1/2 -translate-y-1/2 h-20 rounded-full bg-amber-400/20 blur-2xl pointer-events-none animate-pulse"
        />
      )}

      {!compact && (
        <div className="relative flex items-center justify-center gap-2.5 mb-2 text-amber-300/95">
          <span className="h-[1px] w-10 bg-gradient-to-r from-transparent via-amber-300/70 to-amber-300" />
          <Crown className="w-5 h-5 text-amber-300 drop-shadow-[0_0_12px_rgba(253,224,71,0.9)] animate-bounce" />
          <span className="h-[1px] w-10 bg-gradient-to-l from-transparent via-amber-300/70 to-amber-300" />
        </div>
      )}

      <p
        className={`relative font-serif tracking-[0.26em] text-amber-100 uppercase drop-shadow flex items-center justify-center gap-2 ${
          compact ? 'text-[9px] sm:text-[10px]' : 'text-xs sm:text-sm'
        }`}
      >
        <span className="text-amber-300 animate-sparkle-star">✦</span>
        <span>MEUS 15 ANOS</span>
        <span
          className="text-amber-300 animate-sparkle-star"
          style={{ animationDelay: '1.3s' }}
        >
          ✦
        </span>
      </p>

      <h1
        className={`relative font-serif font-black tracking-wider gold-foil-animated leading-none mt-1.5 ${
          compact ? 'text-2xl sm:text-3xl' : 'text-4xl sm:text-6xl'
        }`}
      >
        LETÍCIA
      </h1>

      {!compact && (
        <div className="relative mt-2.5 flex items-center justify-center gap-1.5">
          <span className="h-[1px] w-12 bg-gradient-to-r from-transparent to-amber-300/60" />
          <span className="w-1.5 h-1.5 rotate-45 bg-amber-300 shadow-[0_0_8px_#fde047]" />
          <span className="h-[1px] w-12 bg-gradient-to-l from-transparent to-amber-300/60" />
        </div>
      )}
    </div>
  );
}
