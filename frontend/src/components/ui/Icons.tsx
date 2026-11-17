import React from 'react';

interface IconProps {
  className?: string;
}

//shared stroke icon set so action states (liked/reblogged/etc.) can be
//driven purely by text-color classes, unlike emoji glyphs which carry
//their own fixed color and ignore currentColor
const strokeProps = {
  fill: 'none' as const,
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
};

export const HeartIcon: React.FC<IconProps & { filled?: boolean }> = ({
  className = 'w-4 h-4',
  filled = false,
}) => (
  <svg viewBox="0 0 24 24" className={className} {...strokeProps} fill={filled ? 'currentColor' : 'none'}>
    <path d="M12 19C12 19 4 13 4 8.5C4 5.4 6.4 3 9.5 3C10.9 3 12 3.9 12 5.2C12 3.9 13.1 3 14.5 3C17.6 3 20 5.4 20 8.5C20 13 12 19 12 19Z" />
  </svg>
);

export const CommentIcon: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" className={className} {...strokeProps}>
    <path d="M4 4.5h16v12H8.5L4 20.5v-16Z" />
  </svg>
);

export const RepeatIcon: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" className={className} {...strokeProps}>
    <path d="M6 8h10a2.5 2.5 0 0 1 2.5 2.5V13" />
    <path d="M9 5 6 8l3 3" />
    <path d="M18 16H8a2.5 2.5 0 0 1-2.5-2.5V11" />
    <path d="M15 19l3-3-3-3" />
  </svg>
);

export const BellIcon: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" className={className} {...strokeProps}>
    <path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15L6 16Z" />
    <path d="M10 20.5a2 2 0 0 0 4 0" />
  </svg>
);

export const CloseIcon: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" className={className} {...strokeProps}>
    <path d="M5 5l14 14M19 5 5 19" />
  </svg>
);

export const PlusIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 24 24" className={className} {...strokeProps} strokeWidth={2.4}>
    <path d="M12 5v14M5 12h14" />
  </svg>
);

export const PencilIcon: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" className={className} {...strokeProps}>
    <path d="M4 20h4L19 9l-4-4L4 16v4Z" />
    <path d="M13 7l4 4" />
  </svg>
);

export const ImageIcon: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" className={className} {...strokeProps}>
    <rect x="3.5" y="4.5" width="17" height="15" rx="2" />
    <circle cx="8.5" cy="9.5" r="1.5" />
    <path d="M20.5 15.5 15 10l-9 9" />
  </svg>
);

export const LinkIcon: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" className={className} {...strokeProps}>
    <path d="M9.5 14.5 14.5 9.5" />
    <path d="M11 6.5 12.4 5a3.5 3.5 0 0 1 5 5L16 11.5" />
    <path d="M13 17.5 11.6 19a3.5 3.5 0 0 1-5-5L8 12.5" />
  </svg>
);

export const QuoteIcon: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" className={className} {...strokeProps}>
    <path d="M5 9.5A2.5 2.5 0 0 1 7.5 7H8v3.5A2.5 2.5 0 0 1 5.5 13H5V9.5Z" />
    <path d="M13.5 9.5A2.5 2.5 0 0 1 16 7h.5v3.5A2.5 2.5 0 0 1 14 13h-.5V9.5Z" />
  </svg>
);

//envelope for the dms button next to the bell
export const MailIcon: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" className={className} {...strokeProps}>
    <rect x="3.5" y="5.5" width="17" height="13" rx="2" />
    <path d="m4 7 8 6 8-6" />
  </svg>
);

//fold a chat window down to its bar
export const ChevronDownIcon: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" className={className} {...strokeProps}>
    <path d="m6 9 6 6 6-6" />
  </svg>
);

//filled dots, the "more actions" menu
export const DotsIcon: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" className={className} fill="currentColor">
    <circle cx="5" cy="12" r="1.8" />
    <circle cx="12" cy="12" r="1.8" />
    <circle cx="19" cy="12" r="1.8" />
  </svg>
);

//moderator badge
export const ShieldIcon: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" className={className} {...strokeProps}>
    <path d="M12 3.5 5 6v5.5c0 4.2 2.9 7.6 7 9 4.1-1.4 7-4.8 7-9V6l-7-2.5Z" />
  </svg>
);

//admin badge
export const SwordIcon: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" className={className} {...strokeProps}>
    <path d="M14.5 3.5H20v5.5L10 19l-5.5-5.5 10-10Z" />
    <path d="m6.5 15.5-3 3 2 2 3-3" />
    <path d="m4 12 8 8" />
  </svg>
);
