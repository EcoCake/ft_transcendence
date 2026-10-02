import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from 'react-i18next';

interface ToastProps {
  message: string;
  type?: 'success' | 'error' | 'info';
  onClose: () => void;
  duration?: number;
}

export const Toast: React.FC<ToastProps> = ({
  message,
  type = 'success',
  onClose,
  duration = 3000,
}) => {
  const { t } = useTranslation();
  const [isHovered, setIsHovered] = useState(false);

  useEffect(() => {
    if (isHovered) return;
    const timer = setTimeout(() => {
      onClose();
    }, duration);
    return () => clearTimeout(timer);
  }, [duration, onClose, isHovered]);

  const typeStyles = {
    success: 'bg-emerald-600 text-white border-emerald-500 shadow-xl',
    error: 'bg-rose-600 text-white border-rose-500 shadow-xl',
    info: 'bg-sky-600 text-white border-sky-500 shadow-xl',
  };

  return createPortal(
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: 20, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 15, scale: 0.95 }}
        transition={{ type: 'spring', stiffness: 400, damping: 25 }}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        className={`fixed bottom-14 right-6 sm:right-8 z-[9999] flex items-center justify-between gap-4 px-5 py-3.5 rounded-2xl border ${typeStyles[type]}`}
      >
        <span className="text-sm font-semibold tracking-wide min-w-0">{message}</span>
        <button
          onClick={onClose}
          className="hover:opacity-75 font-bold text-xs shrink-0"
          aria-label={t('common.close', 'Close')}
        >
          ✕
        </button>
      </motion.div>
    </AnimatePresence>,
    document.body
  );
};