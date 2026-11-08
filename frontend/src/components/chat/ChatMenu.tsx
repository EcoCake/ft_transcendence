import React, { useState, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence } from 'framer-motion';
import { useDismiss } from '../../hooks/useDismiss';
import { DotsIcon } from '../ui/Icons';

interface ChatMenuProps {
  username: string;
}

//the 3 dots in a chat window header
//block and report need the backend from the next step (Block table + reports), shown disabled until then
export const ChatMenu: React.FC<ChatMenuProps> = ({ username }) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  const close = useCallback(() => setIsOpen(false), []);
  useDismiss(wrapperRef, isOpen, close);

  const itemClass = 'w-full text-left px-3 py-2 text-xs font-medium transition-colors';
  const soon = (
    <span className="ml-auto shrink-0 text-[9px] font-bold uppercase tracking-wide text-brand-muted/70">
      {t('chat.soon', 'soon')}
    </span>
  );

  return (
    <div className="relative" ref={wrapperRef}>
      <button
        type="button"
        onClick={() => setIsOpen((open) => !open)}
        aria-label={t('chat.moreActions', 'More actions')}
        aria-expanded={isOpen}
        className={`p-1.5 rounded-lg transition-colors ${
          isOpen ? 'bg-brand-accent/15 text-brand-accent' : 'text-brand-muted hover:text-brand-text hover:bg-brand-muted/15'
        }`}
      >
        <DotsIcon className="w-4 h-4" />
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: -4, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.98 }}
            transition={{ duration: 0.12 }}
            className="absolute right-0 top-full mt-1 w-44 z-50 bg-brand-surface border border-brand-muted/30 rounded-xl shadow-xl overflow-hidden py-1"
          >
            <button
              type="button"
              onClick={() => {
                setIsOpen(false);
                navigate(`/profile/${username}`);
              }}
              className={`${itemClass} text-brand-text hover:bg-brand-muted/15`}
            >
              {t('chat.viewProfile', 'View profile')}
            </button>
            <button type="button" disabled className={`${itemClass} flex items-center gap-2 text-danger/50 cursor-not-allowed`}>
              {t('chat.block', 'Block')}
              {soon}
            </button>
            <button type="button" disabled className={`${itemClass} flex items-center gap-2 text-danger/50 cursor-not-allowed`}>
              {t('chat.report', 'Report')}
              {soon}
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
