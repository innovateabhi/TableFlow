import React from 'react';

interface TableFlowLogoProps {
  variant?: 'dark' | 'light' | 'auto';
  size?: 'sm' | 'md' | 'lg';
  showSubtitle?: boolean;
  className?: string;
}

/**
 * Original TableFlow Vector Mark — By Softrenix Technologies
 * Minimal dining table surface + 4 corner QR finder nodes + subtle copper center dot.
 * Legible at 16px favicon size, mobile headers, dark/light surfaces, and print cards.
 */
export const TableFlowIcon: React.FC<{ size?: number; className?: string }> = ({
  size = 36,
  className = '',
}) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 ${className}`}
      aria-hidden="true"
    >
      <rect x="2" y="2" width="36" height="36" rx="10" fill="#34483B" />
      <rect x="2.75" y="2.75" width="34.5" height="34.5" rx="9.25" stroke="rgba(255,255,255,0.16)" strokeWidth="1.5" />
      {/* Dining table top */}
      <rect x="10" y="13" width="20" height="4" rx="2" fill="#F7F7F2" />
      {/* Table pedestal */}
      <rect x="18" y="17" width="4" height="12" rx="1.5" fill="#F7F7F2" />
      <rect x="13" y="27" width="14" height="3" rx="1.5" fill="#F7F7F2" />
      {/* QR corner accents */}
      <rect x="8.5" y="8.5" width="3" height="3" rx="0.8" fill="#B87A56" />
      <rect x="28.5" y="8.5" width="3" height="3" rx="0.8" fill="#B87A56" />
      <circle cx="20" cy="10" r="1.6" fill="#91AA87" />
    </svg>
  );
};

export const TableFlowLogo: React.FC<TableFlowLogoProps> = ({
  variant = 'auto',
  size = 'md',
  showSubtitle = true,
  className = '',
}) => {
  const iconSizes = { sm: 30, md: 36, lg: 44 };
  const titleSizes = { sm: 'text-sm', md: 'text-base', lg: 'text-xl' };

  const titleColor =
    variant === 'dark'
      ? 'text-white'
      : variant === 'light'
      ? 'text-[#252A27]'
      : 'text-heading';

  const subtitleColor =
    variant === 'dark'
      ? 'text-[#91AA87]'
      : variant === 'light'
      ? 'text-[#5E6661]'
      : 'text-subtext';

  return (
    <div className={`flex items-center gap-2.5 select-none ${className}`}>
      <TableFlowIcon size={iconSizes[size]} />
      <div className="leading-tight">
        <span className={`font-heading font-bold tracking-tight block ${titleSizes[size]} ${titleColor}`}>
          TableFlow
        </span>
        {showSubtitle && (
          <span className={`text-[10px] font-semibold tracking-wide block ${subtitleColor}`}>
            By Softrenix Technologies
          </span>
        )}
      </div>
    </div>
  );
};

export default TableFlowLogo;
