import React from 'react';

interface CardProps {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
}

export const Card: React.FC<CardProps> = ({ children, className = '', onClick }) => {
  return (
    <div
      onClick={onClick}
      className={`bg-white rounded-xl border border-border shadow-card p-5 ${onClick ? 'cursor-pointer hover:border-gray-300 transition-colors' : ''} ${className}`}
    >
      {children}
    </div>
  );
};
