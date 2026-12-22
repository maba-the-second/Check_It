interface CheckItLogoProps {
  animated?: boolean;
  className?: string;
}

export function CheckItLogo({ animated = false, className = 'h-6 sm:h-7 w-auto overflow-visible' }: CheckItLogoProps) {
  const clipPrefix = animated ? 'splash' : 'hdr';
  return (
    <svg
      className={`${animated ? 'animate ' : ''}${className}`}
      viewBox="0 0 460 120"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="Check It Logo"
    >
      <defs>
        <clipPath id={`${clipPrefix}-chec-clip`}>
          <rect x="0" y="0" width="272" height="120" />
        </clipPath>
        <clipPath id={`${clipPrefix}-it-clip`}>
          <rect x="330" y="0" width="130" height="120" />
        </clipPath>
        <clipPath id={`${clipPrefix}-check-bounds`}>
          <rect x="260" y="18" width="95" height="79" />
        </clipPath>
      </defs>
      <g clipPath={animated ? `url(#${clipPrefix}-chec-clip)` : undefined}>
        <text className={`logo-text ${animated ? 'text-chec' : ''}`} x="34" y="96">
          Chec
        </text>
      </g>
      <g clipPath={animated ? `url(#${clipPrefix}-it-clip)` : undefined}>
        <text className={`logo-text ${animated ? 'text-it' : ''}`} x="348" y="96">
          IT
        </text>
      </g>
      <polygon className={animated ? 'k-leg' : ''} fill="#FFFFFF" points="301,67 319,67 344,96 322,96" />
      <g clipPath={`url(#${clipPrefix}-check-bounds)`}>
        <rect
          className={animated ? 'check-vertical' : ''}
          fill="#32CFA0"
          x="275"
          y="42"
          width="17.5"
          height="55"
        />
        <line
          className={animated ? 'check-diag' : ''}
          fill="none"
          stroke="#32CFA0"
          strokeWidth="17.5"
          x1="281"
          y1="98"
          x2="344"
          y2="12"
        />
      </g>
    </svg>
  );
}
