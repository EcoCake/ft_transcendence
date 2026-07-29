import React from 'react';

interface TextAreaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  error?: string;
}

export const TextArea: React.FC<TextAreaProps> = ({ className = '', error, ...props }) => {
  return (
    <div className="w-full">
      <textarea
        className={`w-full bg-brand-surface/40 border border-brand-muted/20 rounded-xl p-3 text-sm text-brand-text placeholder:text-brand-muted focus:outline-none focus:border-brand-accent/50 transition-colors resize-none ${className}`}
        {...props}
      />
      {error && <p className="text-xs text-rose-500 mt-1 font-medium">{error}</p>}
    </div>
  );
};