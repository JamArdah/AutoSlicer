type IconProps = {
  name:
    | "home"
    | "plug"
    | "project"
    | "tune"
    | "lock"
    | "spark"
    | "history"
    | "learn"
    | "shield"
    | "settings"
    | "upload"
    | "status"
    | "warning"
    | "ai"
    | "layout"
    | "menu"
    | "window"
    | "refresh"
    | "save"
    | "back"
    | "forward"
    | "plus"
    | "folder"
    | "filter"
    | "check";
  className?: string;
};

export function Icon({ name, className }: IconProps) {
  const common = {
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: "1.8",
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    className
  };

  switch (name) {
    case "home":
      return (
        <svg {...common}>
          <path d="M4 11.5 12 4l8 7.5" />
          <path d="M6.5 10.5V20h11V10.5" />
        </svg>
      );
    case "plug":
      return (
        <svg {...common}>
          <path d="M9 3v6" />
          <path d="M15 3v6" />
          <path d="M7 9h10" />
          <path d="M9 9v4a3 3 0 0 0 6 0V9" />
        </svg>
      );
    case "project":
      return (
        <svg {...common}>
          <path d="M4 6h16v12H4z" />
          <path d="M8 10h8" />
          <path d="M8 14h5" />
        </svg>
      );
    case "tune":
      return (
        <svg {...common}>
          <path d="M4 7h9" />
          <path d="M17 7h3" />
          <path d="M4 12h3" />
          <path d="M11 12h9" />
          <path d="M4 17h13" />
          <path d="M19 17h1" />
          <circle cx="15" cy="7" r="2" />
          <circle cx="8" cy="12" r="2" />
          <circle cx="18" cy="17" r="2" />
        </svg>
      );
    case "lock":
      return (
        <svg {...common}>
          <rect x="5.5" y="10" width="13" height="10" rx="2" />
          <path d="M8 10V7a4 4 0 0 1 8 0v3" />
        </svg>
      );
    case "spark":
      return (
        <svg {...common}>
          <path d="M12 3.5 13.8 8l4.6 1.8-4.6 1.7L12 16.5l-1.8-4.9-4.6-1.7L10.2 8z" />
        </svg>
      );
    case "history":
      return (
        <svg {...common}>
          <path d="M4 7h12" />
          <path d="M4 12h16" />
          <path d="M4 17h10" />
          <path d="M18 16.5 20 18.5 22 16.5" />
        </svg>
      );
    case "learn":
      return (
        <svg {...common}>
          <path d="m4 12 5-5 3 3 8-8" />
          <path d="M17 2h3v3" />
          <path d="M4 20h16" />
        </svg>
      );
    case "shield":
      return (
        <svg {...common}>
          <path d="M12 3 19 6v5c0 4.5-3 7.8-7 10-4-2.2-7-5.5-7-10V6z" />
          <path d="m9.5 12 1.8 1.8 3.7-4.1" />
        </svg>
      );
    case "settings":
      return (
        <svg {...common}>
          <path d="M11.5 4h1" />
          <path d="M11.5 20h1" />
          <path d="M4 11.5v1" />
          <path d="M20 11.5v1" />
          <path d="m6.2 6.2.7.7" />
          <path d="m17.1 17.1.7.7" />
          <path d="m17.1 6.9.7-.7" />
          <path d="m6.2 17.8.7-.7" />
          <circle cx="12" cy="12" r="3.2" />
        </svg>
      );
    case "upload":
      return (
        <svg {...common}>
          <path d="M12 16V4" />
          <path d="m7.5 8.5 4.5-4.5 4.5 4.5" />
          <path d="M5 16v4h14v-4" />
        </svg>
      );
    case "status":
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="8" />
          <path d="m8.5 12 2.2 2.2L15.8 9.2" />
        </svg>
      );
    case "warning":
      return (
        <svg {...common}>
          <path d="M12 4 3.5 19h17z" />
          <path d="M12 9v4" />
          <circle cx="12" cy="16.4" r="1" fill="currentColor" stroke="none" />
        </svg>
      );
    case "ai":
      return (
        <svg {...common}>
          <rect x="7" y="7" width="10" height="10" rx="2" />
          <path d="M9 4v3M15 4v3M9 17v3M15 17v3M4 9h3M4 15h3M17 9h3M17 15h3" />
          <path d="M10.5 10.5h3v3h-3z" />
        </svg>
      );
    case "layout":
      return (
        <svg {...common}>
          <rect x="4" y="4" width="7" height="16" rx="1.8" />
          <rect x="13" y="4" width="7" height="7" rx="1.8" />
          <rect x="13" y="13" width="7" height="7" rx="1.8" />
        </svg>
      );
    case "menu":
      return (
        <svg {...common}>
          <path d="M4 6h16" />
          <path d="M4 12h16" />
          <path d="M4 18h16" />
        </svg>
      );
    case "window":
      return (
        <svg {...common}>
          <rect x="4" y="5" width="16" height="14" rx="2" />
          <path d="M4 9h16" />
        </svg>
      );
    case "refresh":
      return (
        <svg {...common}>
          <path d="M20 11a8 8 0 1 0-2.4 5.7" />
          <path d="M20 5v6h-6" />
        </svg>
      );
    case "save":
      return (
        <svg {...common}>
          <path d="M5 4h11l3 3v13H5z" />
          <path d="M8 4v5h6V4" />
          <path d="M8 18h8" />
        </svg>
      );
    case "back":
      return (
        <svg {...common}>
          <path d="m14 6-6 6 6 6" />
        </svg>
      );
    case "forward":
      return (
        <svg {...common}>
          <path d="m10 6 6 6-6 6" />
        </svg>
      );
    case "plus":
      return (
        <svg {...common}>
          <path d="M12 5v14" />
          <path d="M5 12h14" />
        </svg>
      );
    case "folder":
      return (
        <svg {...common}>
          <path d="M3.5 7h6l2 2h9v9a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z" />
        </svg>
      );
    case "filter":
      return (
        <svg {...common}>
          <path d="M4 6h16l-6 6v5l-4 1v-6z" />
        </svg>
      );
    case "check":
      return (
        <svg {...common}>
          <path d="m5.5 12 4.1 4.1L18.5 7.2" />
        </svg>
      );
  }
}
