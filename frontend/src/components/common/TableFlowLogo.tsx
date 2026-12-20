import React from 'react';

interface TableFlowLogoProps {
  variant?: 'dark' | 'light';
  size?: 'sm' | 'md' | 'lg';
  showSubtitle?: boolean;
  className?: string;
}

/**
 * Signature Terracotta Vector Mark for TableFlow QR by Softrenix Technologies
 * Features a warm terracotta squircle badge with dining table geometry,
 * crisp white TF typography, and radiating contactless QR wave signals.
 */
export const TableFlowIcon: React.FC<{ size?: number; className?: string }> = ({
  size = 40,
  className = '',
}) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 ${className}`}
    >
      <defs>
        {/* Signature Terracotta Gradient */}
        <linearGradient id="tf-terracotta-grad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#C96537" />
          <stop offset="50%" stopColor="#B96339" />
          <stop offset="100%" stopColor="#9C4B24" />
        </linearGradient>

        {/* Soft Ambient Inner Glow */}
        <linearGradient id="tf-inner-highlight" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.25" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0.1" />
        </linearGradient>
      </defs>

      {/* Terracotta Squircle Badge */}
      <rect
        x="1"
        y="1"
        width="46"
        height="46"
        rx="13"
        fill="url(#tf-terracotta-grad)"
        stroke="rgba(255, 255, 255, 0.18)"
        strokeWidth="1.2"
      />
      <rect
        x="1.5"
        y="1.5"
        width="45"
        height="45"
        rx="12"
        fill="url(#tf-inner-highlight)"
      />

      {/* Stylized 'T' & 'F' Monogram fused with Dining Table & QR contactless wave */}
      {/* T top bar */}
      <path
        d="M10 16.5C10 15.6716 10.6716 15 11.5 15H25.5C26.3284 15 27 15.6716 27 16.5C27 17.3284 26.3284 18 25.5 18H11.5C10.6716 18 10 17.3284 10 16.5Z"
        fill="#FFFFFF"
      />
      {/* T stem */}
      <path
        d="M17 17.5V34C17 34.8284 17.6716 35.5 18.5 35.5C19.3284 35.5 20 34.8284 20 34V17.5H17Z"
        fill="#FFFFFF"
      />

      {/* F upper horizontal bar */}
      <path
        d="M26 15.5C26 15.2239 26.2239 15 26.5 15H37C37.8284 15 38.5 15.6716 38.5 16.5C38.5 17.3284 37.8284 18 37 18H29V22.5H35C35.8284 22.5 36.5 23.1716 36.5 24C36.5 24.8284 35.8284 25.5 35 25.5H29V34C29 34.8284 28.3284 35.5 27.5 35.5C26.6716 35.5 26 34.8284 26 34V15.5Z"
        fill="#FFFFFF"
      />

      {/* Contactless QR Wave Beam above T & F */}
      <path
        d="M19 11.5C21.8 9.5 26.2 9.5 29 11.5"
        stroke="#FFFFFF"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeOpacity="0.9"
      />
      <circle cx="24" cy="7.2" r="1.3" fill="#FFFFFF" fillOpacity="0.95" />
    </svg>
  );
};

/**
 * Complete TableFlow QR Brand Lockup
 * Matches reference styling: Terracotta Badge + TableFlow QR + BY SOFTRENIX
 */
export const TableFlowLogo: React.FC<TableFlowLogoProps> = ({
  variant = 'dark',
  size = 'md',
  showSubtitle = true,
  className = '',
}) => {
  const isDark = variant === 'dark';

  const iconSizes = {
    sm: 32,
    md: 40,
    lg: 48,
  };

  const titleSizes = {
    sm: 'text-sm',
    md: 'text-base sm:text-lg',
    lg: 'text-xl sm:text-2xl',
  };

  return (
    <div className={`flex items-center gap-3 select-none ${className}`}>
      <TableFlowIcon size={iconSizes[size]} />
      <div className="leading-tight">
        <div className="flex items-center gap-1.5">
          <span
            className={`font-black tracking-tight ${titleSizes[size]} ${
              isDark ? 'text-white' : 'text-heading'
            }`}
          >
            TableFlow QR
          </span>
        </div>
        {showSubtitle && (
          <span className="text-[10px] uppercase tracking-wider font-bold block mt-0.5 text-terracotta">
            BY SOFTRENIX
          </span>
        )}
      </div>
    </div>
  );
};

export default TableFlowLogo;
