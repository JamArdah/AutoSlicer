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
        <clipPath id="autoslicer-logo-clip">
          <circle cx="48" cy="48" r="40.5" />
        </clipPath>
        <linearGradient id="autoslicer-logo-teal" x1="31" y1="71" x2="72" y2="33" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#0ea79f" />
          <stop offset="1" stopColor="#15d4ca" />
        </linearGradient>
      </defs>

      <g>
        <circle cx="48" cy="48" r="44" fill="#f6f7f2" />
        <g clipPath="url(#autoslicer-logo-clip)">
          <circle cx="39" cy="37" r="27" fill="#252a2d" />
          <circle cx="58" cy="62" r="28" fill="url(#autoslicer-logo-teal)" />
          <path d="M19 70 69 20 78 29 28 79Z" fill="#f6f7f2" />
          <path d="M21 74 76 28" fill="none" stroke="#e8ece7" strokeWidth="1.8" strokeLinecap="round" />
        </g>
        <circle cx="48" cy="48" r="41.5" fill="none" stroke="#dfe4df" strokeWidth="2.5" />
        <circle cx="48" cy="48" r="44" fill="none" stroke="#ffffff" strokeOpacity="0.72" strokeWidth="1" />
      </g>
    </svg>
  );
}
