type AutoSlicerLogoProps = {
  size?: number;
};

export function AutoSlicerLogo({ size = 74 }: AutoSlicerLogoProps) {
  return (
    <svg
      className="autoslicer-logo"
      width={size}
      height={size}
      viewBox="0 0 96 96"
      role="img"
      aria-label="AutoSlicer logo"
    >
      <defs>
        <clipPath id="autoslicer-logo-circle">
          <circle cx="48" cy="48" r="41" />
        </clipPath>
        <linearGradient id="autoslicer-logo-accent" x1="29" y1="75" x2="70" y2="36" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#0ea79f" />
          <stop offset="1" stopColor="#15d4ca" />
        </linearGradient>
        <filter id="autoslicer-logo-shadow" x="-20%" y="-20%" width="140%" height="140%" colorInterpolationFilters="sRGB">
          <feDropShadow dx="0" dy="5" stdDeviation="4" floodColor="#020609" floodOpacity="0.34" />
        </filter>
      </defs>

      <g filter="url(#autoslicer-logo-shadow)">
        <circle cx="48" cy="48" r="44" fill="#f7f8f3" />
        <g clipPath="url(#autoslicer-logo-circle)">
          <circle cx="38" cy="38" r="35" fill="#202423" />
          <circle cx="59" cy="61" r="34" fill="url(#autoslicer-logo-accent)" />
          <path d="M17 69 68 18 79 29 28 80Z" fill="#f7f8f3" />
          <path d="M25 77 76 26" fill="none" stroke="#dce5e2" strokeWidth="1.4" strokeLinecap="round" opacity="0.7" />
        </g>
        <circle cx="48" cy="48" r="41.5" fill="none" stroke="#e6ebe8" strokeWidth="3" />
      </g>
    </svg>
  );
}
