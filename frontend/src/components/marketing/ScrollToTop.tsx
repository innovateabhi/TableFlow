import React from 'react';
import { ArrowUp } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { useScrollProgress } from '../../hooks/useScrollProgress';

/**
 * Animated circular Back-to-Top button with live SVG scroll-progress ring.
 */
export const ScrollToTop: React.FC = () => {
  const { scrollY, progress } = useScrollProgress();
  const isVisible = scrollY > 300;

  const size = 54;
  const strokeWidth = 2.75;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (progress / 100) * circumference;

  const handleScrollTop = () => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({
      top: 0,
      behavior: prefersReduced ? 'auto' : 'smooth',
    });
  };

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.button
          type="button"
          onClick={handleScrollTop}
          initial={{ opacity: 0, scale: 0.88, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.88, y: 12 }}
          transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
          aria-label={`Scroll back to top (${Math.round(progress)}% read)`}
          title={`Back to top (${Math.round(progress)}%)`}
          style={{ bottom: 'max(1.25rem, env(safe-area-inset-bottom))' }}
          className="group fixed right-4 sm:right-6 z-40 w-12 h-12 sm:w-[54px] sm:h-[54px] rounded-full bg-[#FFFFFF] dark:bg-[#2C241E] border border-[#E7DCCD] dark:border-[#574334] shadow-elevated text-[#38291F] dark:text-[#FFF9F0] flex items-center justify-center hover:border-[#C77928] dark:hover:border-[#E8AD68] transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C77928] dark:focus-visible:ring-[#E8AD68] focus-visible:ring-offset-2 focus-visible:ring-offset-canvas"
        >
          <svg
            width={size}
            height={size}
            viewBox={`0 0 ${size} ${size}`}
            className="absolute inset-0 w-full h-full -rotate-90 pointer-events-none"
            aria-hidden="true"
          >
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              className="stroke-[#E7DCCD] dark:stroke-[#574334]"
              strokeWidth={strokeWidth}
            />
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              className="stroke-[#C77928] dark:stroke-[#E8AD68] transition-[stroke-dashoffset] duration-100 ease-out"
              strokeWidth={strokeWidth}
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              strokeLinecap="round"
            />
          </svg>

          <ArrowUp
            size={18}
            strokeWidth={2.2}
            className="relative z-10 transition-transform duration-200 group-hover:-translate-y-0.5"
          />
        </motion.button>
      )}
    </AnimatePresence>
  );
};
