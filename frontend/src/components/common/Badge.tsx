import React from 'react';

interface BadgeProps {
  variant?: 'success' | 'warning' | 'error' | 'info' | 'neutral' | 'terracotta';
  size?: 'sm' | 'md';
  children: React.ReactNode;
  className?: string;
}

export const Badge: React.FC<BadgeProps> = ({
  variant = 'neutral',
  size = 'md',
  children,
  className = '',
}) => {
  const variants = {
    success: 'bg-emerald-50 text-status-success border-emerald-200',
    warning: 'bg-amber-50 text-status-warning border-amber-200',
    error: 'bg-rose-50 text-status-error border-rose-200',
    info: 'bg-blue-50 text-blue-700 border-blue-200',
    neutral: 'bg-gray-50 text-subtext border-border',
    terracotta: 'bg-terracotta-light text-terracotta-dark border-terracotta/20',
  };

  const sizes = {
    sm: 'text-xs px-2 py-0.5',
    md: 'text-xs px-2.5 py-1',
  };

  return (
    <span className={`inline-flex items-center font-medium rounded-full border ${variants[variant]} ${sizes[size]} ${className}`}>
      {children}
    </span>
  );
};

export const DietaryIcon: React.FC<{ type: 'veg' | 'non_veg' | 'egg'; size?: number }> = ({ type, size = 16 }) => {
  if (type === 'veg') {
    return (
      <span
        title="Vegetarian"
        className="inline-flex items-center justify-center border border-emerald-600 rounded p-[2px] bg-white"
        style={{ width: size, height: size }}
      >
        <span className="w-full h-full rounded-full bg-emerald-600" />
      </span>
    );
  }
  if (type === 'egg') {
    return (
      <span
        title="Contains Egg"
        className="inline-flex items-center justify-center border border-amber-500 rounded p-[2px] bg-white"
        style={{ width: size, height: size }}
      >
        <span className="w-full h-full rounded-full bg-amber-500" />
      </span>
    );
  }
  return (
    <span
      title="Non-Vegetarian"
      className="inline-flex items-center justify-center border border-rose-700 rounded p-[2px] bg-white"
      style={{ width: size, height: size }}
    >
      <span className="w-0 h-0 border-l-[4px] border-l-transparent border-r-[4px] border-r-transparent border-b-[8px] border-b-rose-700" />
    </span>
  );
};
