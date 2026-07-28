import React from 'react';

interface BadgeProps {
  children: React.ReactNode;
  variant?: 'primary' | 'secondary' | 'success' | 'warning' | 'danger';
  className?: string;
}

export const Badge: React.FC<BadgeProps> = ({
  children,
  variant = 'primary',
  className = '',
}) => {
  const variantStyles = {
    primary: 'bg-brand-text/10 text-brand-text border border-brand-text/20',
    secondary: 'bg-brand-muted/20 text-brand-text/80 border border-brand-muted/30',
    success: 'bg-emerald-500/15 text-emerald-700 border border-emerald-500/30',
    warning: 'bg-amber-500/15 text-amber-700 border border-amber-500/30',
    danger: 'bg-rose-500/15 text-rose-700 border border-rose-500/30',
  };

  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${variantStyles[variant]} ${className}`}>
      {children}
    </span>
  );
};