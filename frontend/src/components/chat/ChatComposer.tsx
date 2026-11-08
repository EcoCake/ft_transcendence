import React, { useState, useRef, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '../ui/Button';
import { ApiError } from '../../lib/api';
import { CHAT_MESSAGE_MAX_LENGTH } from '../../types/chat';

interface ChatComposerProps {
  onSend: (content: string) => Promise<void>;
  autoFocus?: boolean;
}

const MAX_HEIGHT_PX = 120; //same as the comment box
const SHOW_COUNTER_FROM = CHAT_MESSAGE_MAX_LENGTH - 100;
const ERROR_VISIBLE_MS = 5000;

//same rules as the comment box: grows up to 120px, Enter sends, Shift+Enter is a new line
export const ChatComposer: React.FC<ChatComposerProps> = ({ onSend, autoFocus }) => {
  const { t } = useTranslation();
  const [text, setText] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const canSend = text.trim().length > 0 && !isSending;

  //reset to auto first so scrollHeight measures the content, not the old fixed height
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, MAX_HEIGHT_PX)}px`;
  }, [text]);

  //errors go away by themselves, by then the rate limit window has mostly passed
  useEffect(() => {
    if (!error) return;
    const timer = setTimeout(() => setError(null), ERROR_VISIBLE_MS);
    return () => clearTimeout(timer);
  }, [error]);

  const submit = async () => {
    if (!canSend) return;
    setIsSending(true);
    setError(null);
    try {
      await onSend(text.trim());
      setText('');
    } catch (err) {
      //keep the text so nothing typed gets lost
      //429 = the backend rate limit on sending (40 per 10s), nests raw "ThrottlerException" text isnt for users
      if (err instanceof ApiError && err.status === 429) {
        setError(t('chat.tooFast', "You're sending messages too fast. Wait a few seconds."));
      } else {
        setError(err instanceof Error ? err.message : t('chat.sendError', 'Could not send message'));
      }
    } finally {
      setIsSending(false);
      textareaRef.current?.focus();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    //isComposing: dont send halfway through an IME input (japanese, chinese...)
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      void submit();
    }
  };

  return (
    <div className="shrink-0 border-t border-brand-muted/15 px-2 py-2 space-y-1">
      {error && <p className="px-1 text-[11px] text-danger break-words">{error}</p>}
      <div className="flex items-end gap-2">
        <textarea
          ref={textareaRef}
          rows={1}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={handleKeyDown}
          maxLength={CHAT_MESSAGE_MAX_LENGTH}
          autoFocus={autoFocus}
          placeholder={t('chat.placeholder', 'Write a message...')}
          aria-label={t('chat.placeholder', 'Write a message...')}
          className="flex-1 min-w-0 bg-brand-bg/60 border border-brand-muted/20 rounded-xl px-3 py-2 text-xs text-brand-text placeholder:text-brand-muted focus:outline-none focus:border-brand-accent/50 resize-none leading-relaxed max-h-[120px] overflow-y-auto"
        />
        <Button
          type="button"
          size="sm"
          onClick={() => void submit()}
          disabled={!canSend}
          className="shrink-0 whitespace-nowrap !py-2"
        >
          {t('chat.send', 'Send')}
        </Button>
      </div>
      {text.length >= SHOW_COUNTER_FROM && (
        <p className="px-1 text-right text-[10px] text-brand-muted">
          {text.length}/{CHAT_MESSAGE_MAX_LENGTH}
        </p>
      )}
    </div>
  );
};
