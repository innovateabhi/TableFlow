import React from 'react';
import tableflowLogoIcon from '../../assets/tableflow-logo-icon.png';

interface TableFlowLogoProps {
  variant?: 'dark' | 'light' | 'auto';
  size?: 'sm' | 'md' | 'lg';
  showSubtitle?: boolean;
  iconOnly?: boolean;
  className?: string;
}

/**
 * Official TableFlow Brand Icon — By Softrenix Technologies
 * Uses the approved TF cloche & saffron ribbon icon inside a crisp,
 * warm ivory container (#FFF9F0) so it remains sharp on both light and dark surfaces.
 */
export const TableFlowIcon: React.FC<{ size?: number; className?: string }> = ({
  size = 36,
  className = '',
}) => {
  return (
    <div
      style={{ width: size, height: size }}
      className={`shrink-0 rounded-xl bg-[#FFF9F0] border border-[#E7DCCD] p-1 flex items-center justify-center shadow-subtle ${className}`}
    >
      <img
        src={tableflowLogoIcon}
        alt="TableFlow Icon"
        className="w-full h-full object-contain"
      />
    </div>
  );
};

export const TableFlowLogo: React.FC<TableFlowLogoProps> = ({
  variant = 'auto',
  size = 'md',
  showSubtitle = true,
  iconOnly = false,
  className = '',
}) => {
  const iconSizes = { sm: 32, md: 38, lg: 44 };
  const titleSizes = { sm: 'text-sm', md: 'text-base', lg: 'text-xl' };

  const titleColor =
    variant === 'dark'
      ? 'text-[#FFFFFF]'
      : variant === 'light'
      ? 'text-[#38291F]'
      : 'text-[#38291F] dark:text-[#FFFFFF]';

  const subtitleColor =
    variant === 'dark'
      ? 'text-[#E4D3C1]'
      : variant === 'light'
      ? 'text-[#75695D]'
      : 'text-[#75695D] dark:text-[#E4D3C1]';

  return (
    <div className={`flex items-center gap-2.5 select-none ${className}`}>
      <TableFlowIcon size={iconSizes[size]} />
      {!iconOnly && (
        <div className="leading-tight">
          <span className={`font-heading font-extrabold tracking-tight block ${titleSizes[size]} ${titleColor}`}>
            TableFlow
          </span>
          {showSubtitle && (
            <span className={`text-[10px] font-medium tracking-wide block ${subtitleColor}`}>
              By Softrenix Technologies
            </span>
          )}
        </div>
      )}
    </div>
  );
};

export const TableFlowBrand = TableFlowLogo;
export default TableFlowLogo;
