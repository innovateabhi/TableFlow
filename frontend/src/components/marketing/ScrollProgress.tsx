import React from 'react';
import { useScrollProgress } from '../../hooks/useScrollProgress';

/**
 * Minimal GPU-accelerated top scroll progress indicator for public marketing pages.
 */
export const ScrollProgress: React.FC = () => {
  const { progress } = useScrollProgress();

  return (
    <div
      aria-hidden="true"
      className="fixed top-0 left-0 right-0 z-50 h-[2.5px] bg-transparent pointer-events-none"
    >
      <div
        className="h-full bg-forest origin-left transition-transform duration-75 ease-out will-change-transform"
        style={{ transform: `scaleX(${progress / 100})` }}
      />
    </div>
  );
};
