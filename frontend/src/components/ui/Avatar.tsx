import React from 'react';

interface AvatarProps {
  src?: string;
  alt?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  isOnline?: boolean;
  className?: string;
}

export const Avatar: React.FC<AvatarProps> = ({
  src,
  alt = 'User avatar',
  size = 'md',
  isOnline,
  className = '',
}) => {
  const sizeStyles = {
    sm: "w-8 h-8 text-xs",
    md: "w-10 h-10 text-sm",
    lg: "w-14 h-14 text-base",
    xl: "w-20 h-20 text-xl",
  };

  const statusDotSizes = {
    sm: "w-2.5 h-2.5 border",
    md: "w-3.5 h-3.5 border-2",
    lg: "w-4 h-4 border-2",
    xl: "w-5 h-5 border-2",
  };

  const fallbackChar = alt.charAt(0).toUpperCase() || 'U';

  return (
    <div className={`relative inline-block ${className}`}>
      {src ? (
        <img
          src={src}
          alt={alt}
          className={`${sizeStyles[size]} rounded-full object-cover border-2 border-brand-muted/30 shadow-sm`}
        />
      ) : (
        <div
          className={`${sizeStyles[size]} rounded-full bg-brand-highlight text-brand-text font-bold flex items-center justify-center border-2 border-brand-muted/30 shadow-sm`}
        >
          {fallbackChar}
        </div>
      )}

      {isOnline !== undefined && (
        <span
          className={`absolute bottom-0 right-0 rounded-full border-brand-surface ${
            statusDotSizes[size]
          } ${isOnline ? 'bg-success' : 'bg-brand-muted'}`}
        />
      )}
    </div>
  );
};