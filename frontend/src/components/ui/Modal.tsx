import React, { useEffect } from 'react';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
}

export const Modal: React.FC<ModalProps> = ({
  isOpen,
  onClose,
  title,
  children,
}) => {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (isOpen) document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-brand-text/30 backdrop-blur-sm p-4">
      <div className="fixed inset-0" onClick={onClose} />

      <div className="relative z-10 w-full max-w-md bg-brand-surface border-2 border-brand-muted/30 rounded-brand p-6 shadow-xl">
        <div className="flex items-center justify-between pb-3 mb-4 border-b border-brand-muted/20">
          {title && <h3 className="text-lg font-bold text-brand-text">{title}</h3>}
          <button
            onClick={onClose}
            className="text-brand-muted hover:text-brand-text transition-colors px-2 py-1 rounded-brand hover:bg-brand-bg text-sm font-bold cursor-pointer"
          >
            ✕
          </button>
        </div>
        <div>{children}</div>
      </div>
    </div>
  );
};