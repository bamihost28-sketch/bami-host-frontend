import { cn } from "@/lib/utils";

/** The Bami Host symbol: a roof, a water drop and a bolt. White roof, for use on the brand green. */
export const BrandMark = ({ className }: { className?: string }) => (
  <svg viewBox="0 5 108 112" className={cn("shrink-0", className)} role="img" aria-label="Bami Host" xmlns="http://www.w3.org/2000/svg">
    <path d="M60 8 C46 26 42 34 42 42 a18 18 0 0 0 36 0 C78 34 74 26 60 8 Z" fill="#5BB4EA" />
    <g transform="translate(30 84)">
      <path d="M-25 6 L0 -18 L25 6 M-16 3 V24 H16 V3" fill="none" stroke="#FFFFFF" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
    </g>
    <g transform="translate(90 84)">
      <path d="M8 -28 L-14 5 L-2 5 L-8 28 L14 -8 L2 -8 Z" fill="#F2A93B" stroke="#F2A93B" strokeWidth="3" strokeLinejoin="round" />
    </g>
  </svg>
);
