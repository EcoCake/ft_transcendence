import React, { useState, useRef, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence } from 'framer-motion';
import { PencilIcon, ImageIcon, LinkIcon, QuoteIcon, PlusIcon } from '../ui/Icons';
import type { PostType } from '../../types/post';

interface WheelOption {
  type: PostType;
  label: string;
  icon: React.FC<{ className?: string }>;
  color: string;
}

interface FloatingActionButtonProps {
  onSelectType: (type: PostType) => void;
}

//wheel buttons fan out along a quarter circle from left (180deg) to
//straight up (270deg), anchored bottom-right so they stay on screen
const RADIUS = 92;
const START_ANGLE = 180;
const END_ANGLE = 270;

export const FloatingActionButton: React.FC<FloatingActionButtonProps> = ({
  onSelectType,
}) => {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const options: WheelOption[] = [
    { type: 'text', label: t('composer.typeText', 'Text'), icon: PencilIcon, color: 'bg-brand-highlight' },
    { type: 'photo', label: t('composer.typePhoto', 'Photo'), icon: ImageIcon, color: 'bg-brand-accent' },
    { type: 'link', label: t('composer.typeLink', 'Link'), icon: LinkIcon, color: 'bg-brand-blush' },
    { type: 'quote', label: t('composer.typeQuote', 'Quote'), icon: QuoteIcon, color: 'bg-brand-rose' },
  ];

  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [isOpen]);

  const handleSelect = (type: PostType) => {
    setIsOpen(false);
    onSelectType(type);
  };

  const step = (END_ANGLE - START_ANGLE) / (options.length - 1);

  return (
    <div
      ref={containerRef}
      className="fixed bottom-20 right-5 sm:bottom-24 sm:right-8 z-50"
    >
      <AnimatePresence>
        {isOpen &&
          options.map((option, i) => {
            //convert degrees to radians and place each button on the arc,
            //negative sin at these angles moves it up instead of down
            const angle = ((START_ANGLE + step * i) * Math.PI) / 180;
            const x = RADIUS * Math.cos(angle);
            const y = RADIUS * Math.sin(angle);

            return (
              <motion.button
                key={option.type}
                type="button"
                onClick={() => handleSelect(option.type)}
                initial={{ opacity: 0, x: 0, y: 0, scale: 0.4 }}
                animate={{ opacity: 1, x, y, scale: 1 }}
                exit={{ opacity: 0, x: 0, y: 0, scale: 0.4 }}
                transition={{
                  type: 'spring',
                  stiffness: 380,
                  damping: 22,
                  delay: i * 0.04,
                }}
                whileHover={{ scale: 1.12 }}
                whileTap={{ scale: 0.92 }}
                className={`absolute bottom-0 right-0 w-12 h-12 rounded-full ${option.color} text-white shadow-xl flex items-center justify-center border-2 border-white/50 shrink-0`}
                title={option.label}
                aria-label={option.label}
              >
                <option.icon className="w-5 h-5" />
              </motion.button>
            );
          })}
      </AnimatePresence>

      <motion.button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.9 }}
        animate={{ rotate: isOpen ? 45 : 0 }}
        transition={{ type: 'spring', stiffness: 400, damping: 20 }}
        className="relative w-14 h-14 rounded-full bg-brand-accent text-white shadow-xl flex items-center justify-center shrink-0"
        title={t('composer.newPost', 'New post')}
        aria-label={t('composer.newPost', 'New post')}
        aria-expanded={isOpen}
      >
        <PlusIcon className="w-6 h-6" />
      </motion.button>
    </div>
  );
};
