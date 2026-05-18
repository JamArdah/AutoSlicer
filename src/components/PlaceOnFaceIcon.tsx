import type { SVGProps } from "react";

type PlaceOnFaceIconProps = SVGProps<SVGSVGElement> & {
  size?: number | string;
  strokeWidth?: number | string;
};

export function PlaceOnFaceIcon({ size = 24, strokeWidth = 1.8, ...props }: PlaceOnFaceIconProps) {
  return (
    <svg
      aria-hidden="true"
      fill="none"
      height={size}
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={strokeWidth}
      viewBox="0 0 24 24"
      width={size}
      {...props}
    >
      <path d="M4 19h16" />
      <path d="M5.7 17.1h12.6l1.2 1.9h-15l1.2-1.9Z" fill="currentColor" fillOpacity="0.14" />
      <path d="M7 9.2 12 6l5 3.2-5 3.2-5-3.2Z" fill="currentColor" fillOpacity="0.1" />
      <path d="M7 9.2v5.3l5 3.2v-5.3L7 9.2Z" fill="currentColor" fillOpacity="0.08" />
      <path d="M17 9.2v5.3l-5 3.2v-5.3l5-3.2Z" fill="currentColor" fillOpacity="0.18" />
      <path d="M7 9.2 12 6l5 3.2-5 3.2-5-3.2Z" />
      <path d="M7 9.2v5.3l5 3.2 5-3.2V9.2" />
      <path d="M12 12.4v5.3" />
      <path d="M7.9 15.1 12 17.7l4.1-2.6" />
    </svg>
  );
}
