import React from 'react';

export function EnchantedBackground({ compact = false, customCover = '' }) {
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none select-none bg-[#17092b]">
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
            ? 'linear-gradient(180deg, rgba(23,9,43,0.72) 0%, rgba(45,18,84,0.68) 50%, rgba(20,8,38,0.88) 100%)'
            : 'radial-gradient(circle at 75% 28%, rgba(250, 204, 21, 0.24) 0%, rgba(126, 34, 206, 0.35) 38%, rgba(23, 9, 43, 0.96) 85%), linear-gradient(180deg, #1b0a33 0%, #371669 48%, #261047 76%, #140826 100%)',
        }}
      />

      <div className="absolute inset-0">
        {[
          { top: '8%', left: '14%', size: 4, delay: '0s' },
          { top: '14%', left: '82%', size: 5, delay: '0.8s' },
          { top: '24%', left: '25%', size: 3, delay: '1.5s' },
          { top: '32%', left: '72%', size: 6, delay: '0.4s' },
          { top: '44%', left: '12%', size: 4, delay: '2.1s' },
          { top: '52%', left: '88%', size: 5, delay: '1.1s' },
          { top: '63%', left: '34%', size: 4, delay: '1.8s' },
          { top: '71%', left: '78%', size: 3, delay: '0.6s' },
          { top: '19%', left: '52%', size: 4, delay: '2.5s' },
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
            className="absolute rounded-full bg-amber-200 shadow-[0_0_10px_#fde047] animate-twinkle"
          />
        ))}
      </div>

      {!compact && (
        <svg
          className="absolute inset-0 w-full h-full opacity-90"
          viewBox="0 0 400 800"
          preserveAspectRatio="xMidYMid slice"
          fill="none"
        >
          <defs>
            <radialGradient id="lanternGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#fef08a" stopOpacity="0.95" />
              <stop offset="45%" stopColor="#f59e0b" stopOpacity="0.55" />
              <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="castleGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#581c87" stopOpacity="0.65" />
              <stop offset="100%" stopColor="#140826" stopOpacity="0.95" />
            </linearGradient>
          </defs>

          <g opacity="0.55" fill="url(#castleGrad)">
            <path d="M250 560 L250 430 L262 395 L274 430 L274 560 Z" />
            <path d="M282 560 L282 370 L298 320 L314 370 L314 560 Z" />
            <path d="M320 560 L320 410 L335 365 L350 410 L350 560 Z" />
            <path d="M235 560 L235 470 L365 470 L365 560 Z" />
            <circle cx="298" cy="390" r="3" fill="#fde047" />
            <circle cx="298" cy="415" r="3" fill="#fde047" />
            <circle cx="262" cy="445" r="2.5" fill="#fde047" />
            <circle cx="335" cy="435" r="2.5" fill="#fde047" />
          </g>

          <g opacity="0.45">
            <ellipse cx="280" cy="650" rx="90" ry="6" fill="#f59e0b" />
            <ellipse cx="260" cy="680" rx="70" ry="4" fill="#fde047" />
            <ellipse cx="295" cy="715" rx="85" ry="5" fill="#f59e0b" />
            <ellipse cx="240" cy="750" rx="60" ry="3" fill="#fde047" />
          </g>

          {[
            { x: 68, y: 185, r: 22 },
            { x: 325, y: 150, r: 26 },
            { x: 345, y: 270, r: 20 },
            { x: 52, y: 390, r: 18 },
            { x: 355, y: 510, r: 24 },
            { x: 85, y: 615, r: 20 },
            { x: 195, y: 120, r: 16 },
          ].map((l, i) => (
            <g key={i}>
              <circle cx={l.x} cy={l.y} r={l.r} fill="url(#lanternGlow)" />
              <rect
                x={l.x - l.r * 0.28}
                y={l.y - l.r * 0.36}
                width={l.r * 0.56}
                height={l.r * 0.72}
                rx="3"
                fill="#fef3c7"
              />
            </g>
          ))}
        </svg>
      )}
    </div>
  );
}

export function EventTitleLogo({ compact = false }) {
  return (
    <div className="text-center select-none">
      <p
        className={`font-serif tracking-[0.2em] text-amber-100/95 uppercase drop-shadow ${
          compact ? 'text-[9px] sm:text-[10px]' : 'text-[11px] sm:text-sm'
        }`}
      >
        ✦ MEUS 15 ANOS ✦
      </p>
      <h1
        className={`font-serif font-black tracking-wide gold-foil-text leading-none mt-1 ${
          compact ? 'text-2xl sm:text-3xl' : 'text-3xl sm:text-5xl'
        }`}
      >
        LETÍCIA
      </h1>
    </div>
  );
}
