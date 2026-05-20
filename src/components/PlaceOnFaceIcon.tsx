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
      <path d="M6.7 7.8 12 4.6l5.3 3.2-5.3 3.2-5.3-3.2Z" />
      <path d="M6.7 7.8v6.2l5.3 3.2 5.3-3.2V7.8" />
      <path d="M12 11v6.2" />
    </svg>
  );
}
