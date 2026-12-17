import React from 'react';

/**
 * Open purple/indigo book with sparkles from the top-left sidebar of the mockup.
 */
export const BrandLogo: React.FC<{ size?: number; className?: string }> = ({
  size = 46,
  className = '',
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 56 56"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`shrink-0 ${className}`}
    aria-hidden="true"
  >
    {/* Soft ambient glow behind book */}
    <circle cx="28" cy="30" r="20" fill="url(#bookGlow)" opacity="0.35" />

    {/* Sparkles above open book */}
    <path
      d="M28 6L29.4 9.8L33.2 11.2L29.4 12.6L28 16.4L26.6 12.6L22.8 11.2L26.6 9.8L28 6Z"
      fill="#F472B6"
    />
    <path
      d="M19 10L19.8 12.1L21.9 12.9L19.8 13.7L19 15.8L18.2 13.7L16.1 12.9L18.2 12.1L19 10Z"
      fill="#A5B4FC"
    />
    <path
      d="M37.5 9.5L38.2 11.3L40 12L38.2 12.7L37.5 14.5L36.8 12.7L35 12L36.8 11.3L37.5 9.5Z"
      fill="#F9A8D4"
    />

    {/* Left book page */}
    <path
      d="M10 21C10 19.3431 11.3431 18 13 18H23C25.7614 18 28 20.2386 28 23V44C28 42.3431 26.6569 41 25 41H13C11.3431 41 10 39.6569 10 38V21Z"
      fill="url(#leftPage)"
    />
    {/* Right book page */}
    <path
      d="M46 21C46 19.3431 44.6569 18 43 18H33C30.2386 18 28 20.2386 28 23V44C28 42.3431 29.3431 41 31 41H43C44.6569 41 46 39.6569 46 38V21Z"
      fill="url(#rightPage)"
    />
    {/* Subtle page highlight lines */}
    <path
      d="M14 24H23M14 28.5H23M14 33H21"
      stroke="rgba(255,255,255,0.32)"
      strokeWidth="1.6"
      strokeLinecap="round"
    />
    <path
      d="M33 24H42M33 28.5H42M35 33H42"
      stroke="rgba(255,255,255,0.25)"
      strokeWidth="1.6"
      strokeLinecap="round"
    />

    <defs>
      <radialGradient id="bookGlow" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(28 30) scale(20)">
        <stop stopColor="#818CF8" />
        <stop offset="1" stopColor="#5B4CF5" stopOpacity="0" />
      </radialGradient>
      <linearGradient id="leftPage" x1="10" y1="18" x2="28" y2="44" gradientUnits="userSpaceOnUse">
        <stop stopColor="#A5B4FC" />
        <stop offset="1" stopColor="#6366F1" />
      </linearGradient>
      <linearGradient id="rightPage" x1="28" y1="18" x2="46" y2="44" gradientUnits="userSpaceOnUse">
        <stop stopColor="#818CF8" />
        <stop offset="1" stopColor="#4F46E5" />
      </linearGradient>
    </defs>
  </svg>
);

/**
 * Friendly glowing blue-indigo AI Robot avatar matching the chat messages in the mockup.
 */
export const PartnerAvatar: React.FC<{ size?: number }> = ({ size = 40 }) => (
  <div
    style={{ width: size, height: size }}
    className="rounded-full shrink-0 select-none flex items-center justify-center relative"
    aria-hidden="true"
  >
    <svg
      width={size}
      height={size}
      viewBox="0 0 44 44"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      {/* Subtle outer halo */}
      <circle cx="22" cy="24" r="18" fill="url(#botHalo)" opacity="0.45" />
      {/* Antenna */}
      <line x1="22" y1="6" x2="22" y2="11" stroke="#93C5FD" strokeWidth="2.2" strokeLinecap="round" />
      <circle cx="22" cy="5.5" r="2.3" fill="#60A5FA" />

      {/* Side ear headphones */}
      <rect x="4.5" y="18.5" width="4" height="9" rx="2" fill="#4F46E5" />
      <rect x="35.5" y="18.5" width="4" height="9" rx="2" fill="#4F46E5" />

      {/* Robot head shell */}
      <rect
        x="8"
        y="11"
        width="28"
        height="24"
        rx="11"
        fill="url(#botShell)"
        stroke="#A5B4FC"
        strokeWidth="1.2"
      />

      {/* Dark visor screen */}
      <rect x="11.5" y="15.5" width="21" height="13" rx="6.5" fill="#0F172A" />

      {/* Glowing friendly eyes */}
      <circle cx="17.5" cy="22" r="2.4" fill="#60A5FA" />
      <circle cx="18.1" cy="21.3" r="0.8" fill="#FFFFFF" />
      <circle cx="26.5" cy="22" r="2.4" fill="#60A5FA" />
      <circle cx="27.1" cy="21.3" r="0.8" fill="#FFFFFF" />

      {/* Subtle friendly smile arc */}
      <path
        d="M19.5 31C20.3 31.8 23.7 31.8 24.5 31"
        stroke="#E0E7FF"
        strokeWidth="1.5"
        strokeLinecap="round"
      />

      <defs>
        <radialGradient id="botHalo" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(22 24) scale(18)">
          <stop stopColor="#6366F1" />
          <stop offset="1" stopColor="#6366F1" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="botShell" x1="10" y1="11" x2="34" y2="35" gradientUnits="userSpaceOnUse">
          <stop stopColor="#E0E7FF" />
          <stop offset="0.55" stopColor="#93C5FD" />
          <stop offset="1" stopColor="#6366F1" />
        </linearGradient>
      </defs>
    </svg>
  </div>
);

/**
 * Circular learner profile avatar shown in top-right header & beside user chat bubbles.
 */
export const UserAvatar: React.FC<{ name?: string; size?: number }> = ({
  size = 36,
}) => (
  <div
    style={{ width: size, height: size }}
    className="rounded-full shrink-0 overflow-hidden border-2 border-white/15 bg-gradient-to-b from-slate-200 to-slate-300 flex items-center justify-center select-none shadow-sm"
    aria-hidden="true"
  >
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <rect width="40" height="40" fill="#E2E8F0" />
      {/* Shirt / shoulders */}
      <path
        d="M8 39C8 32.8 13.2 28.5 20 28.5C26.8 28.5 32 32.8 32 39"
        fill="#1E293B"
      />
      <path d="M16.5 28.5L20 33L23.5 28.5" fill="#F8FAFC" />
      {/* Neck & face */}
      <rect x="17.5" y="23" width="5" height="6" rx="2" fill="#D99B78" />
      <circle cx="20" cy="17.5" r="7" fill="#E6A987" />
      {/* Hair */}
      <path
        d="M13 16.5C13 11.8 16 9.2 20.2 9.2C24.4 9.2 27 11.8 27 16.2C25.5 14 23.2 13 19.8 13C16.5 13 14.3 14.2 13 16.5Z"
        fill="#1E1B18"
      />
      {/* Eyes & smile */}
      <circle cx="17.6" cy="17.5" r="0.85" fill="#1E293B" />
      <circle cx="22.4" cy="17.5" r="0.85" fill="#1E293B" />
      <path
        d="M18 20.6C18.8 21.4 21.2 21.4 22 20.6"
        stroke="#7C3F23"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
    </svg>
  </div>
);

export const TrophyBadgeIcon: React.FC<{ size?: number }> = ({ size = 28 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 32 32"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className="shrink-0"
  >
    <path
      d="M9 6H23V13C23 16.866 19.866 20 16 20C12.134 20 9 16.866 9 13V6Z"
      fill="url(#goldCup)"
    />
    <path
      d="M9 8H6.5C5.67157 8 5 8.67157 5 9.5V11C5 13.2091 6.79086 15 9 15M23 8H25.5C26.3284 8 27 8.67157 27 9.5V11C27 13.2091 25.2091 15 23 15"
      stroke="#F59E0B"
      strokeWidth="2.2"
      strokeLinecap="round"
    />
    <rect x="14.5" y="20" width="3" height="5" fill="#D97706" />
    <rect x="10.5" y="24.5" width="11" height="3" rx="1.5" fill="#F59E0B" />
    <defs>
      <linearGradient id="goldCup" x1="9" y1="6" x2="23" y2="20" gradientUnits="userSpaceOnUse">
        <stop stopColor="#FDE047" />
        <stop offset="1" stopColor="#F59E0B" />
      </linearGradient>
    </defs>
  </svg>
);
