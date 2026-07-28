import React from 'react';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}

export const Input: React.FC<InputProps> = ({
  label,
  error,
  className = '',
  ...props
}) => {
  return (
    <div className="flex flex-col gap-1.5 w-full text-left">
      {label && (
        <label className="text-xs font-semibold text-brand-text/80 uppercase tracking-wider">
          {label}
        </label>
      )}
      <input
        className={`w-full px-4 py-2.5 bg-brand-surface text-brand-text rounded-brand border border-brand-muted/30 focus:outline-none focus:border-brand-accent focus:ring-2 focus:ring-brand-accent/30 placeholder:text-brand-muted/60 transition-all text-sm ${
          error ? 'border-danger focus:border-danger focus:ring-danger/30' : ''
        } ${className}`}
        {...props}
      />
      {error && <span className="text-xs text-danger font-medium">{error}</span>}
    </div>
  );
};