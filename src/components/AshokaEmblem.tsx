import React from 'react';

interface AshokaEmblemProps {
  className?: string;
}

/**
 * 24-spoke Ashoka Chakra emblem SVG.
 */
export function AshokaEmblem({ className = 'h-6 w-6' }: AshokaEmblemProps) {
  return (
    <svg
      viewBox="0 0 64 64"
      className={className}
      fill="none"
      stroke="currentColor"
      aria-hidden="true"
    >
      <circle cx="32" cy="32" r="26" strokeWidth="3" />
      <circle cx="32" cy="32" r="5" fill="currentColor" stroke="none" />
      {Array.from({ length: 24 }).map((_, idx) => {
        const angle = (idx * 15 * Math.PI) / 180;
        const x1 = 32 + 6 * Math.cos(angle);
        const y1 = 32 + 6 * Math.sin(angle);
        const x2 = 32 + 25 * Math.cos(angle);
        const y2 = 32 + 25 * Math.sin(angle);
        return (
          <line
            key={idx}
            x1={x1}
            y1={y1}
            x2={x2}
            y2={y2}
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        );
      })}
    </svg>
  );
}
