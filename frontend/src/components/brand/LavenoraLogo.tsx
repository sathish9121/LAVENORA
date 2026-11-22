import React, { useId } from "react";

interface LavenoraLogoProps {
  size?: number;
  className?: string;
  showText?: boolean;
}

export const LavenoraLogo: React.FC<LavenoraLogoProps> = ({
  size = 40,
  className = "",
  showText = false,
}) => {
  const rawId = useId();
  const safeId = rawId.replace(/[^a-zA-Z0-9_-]/g, "");
  const gradId = `lavenoraGoldGrad-${safeId}`;
  const glowId = `coreGlow-${safeId}`;

  return (
    <div className={`inline-flex items-center gap-3 ${className}`}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 512 512"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="flex-shrink-0 transition-transform duration-300 hover:scale-105"
        suppressHydrationWarning
      >
        <defs>
          <linearGradient
            id={gradId}
            x1="64"
            y1="64"
            x2="448"
            y2="448"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#F3E7C4" />
            <stop offset="35%" stopColor="#DFC07E" />
            <stop offset="70%" stopColor="#C59E47" />
            <stop offset="100%" stopColor="#9E7B2B" />
          </linearGradient>

          <filter id={glowId} x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="8" result="blur" />
            <feComposite in="SourceGraphic" in2="blur" operator="over" />
          </filter>
        </defs>

        {/* Outer Rounded Container Base */}
        <rect width="512" height="512" rx="120" fill="#0A0A0E" suppressHydrationWarning />
        <rect
          width="510"
          height="510"
          x="1"
          y="1"
          rx="119"
          stroke="#23232C"
          strokeWidth="2"
          suppressHydrationWarning
        />

        {/* Foundational 'L' Anchor */}
        <path
          d="M148 112 H212 V320 L296 400 H196 L148 352 Z"
          fill={`url(#${gradId})`}
          suppressHydrationWarning
        />

        {/* Ascending Interlocking 'V' Apex */}
        <path
          d="M364 112 L256 372 L220 334 L292 164 H228 L256 112 H364 Z"
          fill={`url(#${gradId})`}
          fillOpacity="0.95"
          suppressHydrationWarning
        />

        {/* Central Creative Core (Focal Prism) */}
        <polygon
          points="256,180 292,260 256,310 220,260"
          fill="#FFFFFF"
          opacity="0.95"
          filter={`url(#${glowId})`}
          suppressHydrationWarning
        />
      </svg>

      {showText && (
        <div className="flex flex-col">
          <span className="text-xl font-bold tracking-widest text-gold-gradient font-sans">
            LAVENORA
          </span>
          <span className="text-[9px] tracking-[0.25em] text-gray-400 uppercase font-mono">
            IMAGINE • CREATE • BEYOND
          </span>
        </div>
      )}
    </div>
  );
};

export default LavenoraLogo;
