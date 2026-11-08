import React, { useLayoutEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Spinner } from '../ui/Spinner';
import type { ChatMessage } from '../../types/chat';

interface ChatMessageListProps {
  messages: ChatMessage[];
  myId: string | undefined;
  hasMore: boolean;
  isLoading: boolean;
  error: string | null;
  onLoadOlder: () => void;
}

const TIME_GAP_MS = 15 * 60 * 1000; //show a time label when 15+ min passed between two messages
const NEAR_BOTTOM_PX = 60;
const NEAR_TOP_PX = 40;

export const ChatMessageList: React.FC<ChatMessageListProps> = ({
  messages,
  myId,
  hasMore,
  isLoading,
  error,
  onLoadOlder,
}) => {
  const { t, i18n } = useTranslation();
  const listRef = useRef<HTMLDivElement>(null);
  const nearBottomRef = useRef(true);
  const firstIdRef = useRef<string | undefined>(undefined);
  const lastIdRef = useRef<string | undefined>(undefined);
  const heightBeforeOlderRef = useRef<number | null>(null);

  //runs before paint so theres no visible jump
  //- older page prepended: keep the same messages under the users eyes
  //- new message at the bottom: follow it if we were already at the bottom or its our own
  useLayoutEffect(() => {
    const el = listRef.current;
    if (!el) return;
    const firstId = messages[0]?.id;
    const last = messages[messages.length - 1];

    if (heightBeforeOlderRef.current !== null && firstId !== firstIdRef.current) {
      el.scrollTop += el.scrollHeight - heightBeforeOlderRef.current;
      heightBeforeOlderRef.current = null;
    } else if (last?.id !== lastIdRef.current) {
      const isFirstLoad = lastIdRef.current === undefined;
      if (isFirstLoad || nearBottomRef.current || last?.sender.id === myId) {
        el.scrollTop = el.scrollHeight;
      }
    }
    firstIdRef.current = firstId;
    lastIdRef.current = last?.id;
  }, [messages, myId]);

  const handleScroll = () => {
    const el = listRef.current;
    if (!el) return;
    nearBottomRef.current = el.scrollHeight - el.scrollTop - el.clientHeight < NEAR_BOTTOM_PX;
    if (el.scrollTop < NEAR_TOP_PX && hasMore && !isLoading) {
      heightBeforeOlderRef.current = el.scrollHeight;
      onLoadOlder();
    }
  };

  const formatTime = (iso: string) =>
    new Date(iso).toLocaleString(i18n.language, { dateStyle: 'medium', timeStyle: 'short' });

  const lastMessage = messages[messages.length - 1];
  const showSeen = lastMessage?.sender.id === myId && lastMessage.readAt !== null;

  return (
    <div
      ref={listRef}
      onScroll={handleScroll}
      className="flex-1 min-h-0 overflow-y-auto px-3 py-2 space-y-1"
    >
      {isLoading && (
        <div className="flex justify-center py-2">
          <Spinner size="sm" />
        </div>
      )}
      {error && <p className="text-center text-xs text-danger break-words py-2">{error}</p>}
      {!isLoading && !error && messages.length === 0 && (
        <p className="text-center text-xs text-brand-muted py-6">
          {t('chat.emptyThread', 'Say hi 👋')}
        </p>
      )}

      {messages.map((m, i) => {
        const mine = m.sender.id === myId;
        const prev = messages[i - 1];
        const showTime =
          !prev || new Date(m.createdAt).getTime() - new Date(prev.createdAt).getTime() > TIME_GAP_MS;
        //tighter spacing inside a run of messages from the same person
        const sameSenderAsPrev = prev?.sender.id === m.sender.id && !showTime;

        return (
          <React.Fragment key={m.id}>
            {showTime && (
              <p className="text-center text-[10px] text-brand-muted/80 pt-2 pb-1">{formatTime(m.createdAt)}</p>
            )}
            <div className={`flex ${mine ? 'justify-end' : 'justify-start'} ${sameSenderAsPrev ? '' : 'pt-1'}`}>
              <p
                title={formatTime(m.createdAt)}
                className={`max-w-[80%] min-w-0 px-3 py-1.5 rounded-2xl text-xs leading-relaxed whitespace-pre-wrap break-words ${
                  mine
                    ? 'bg-brand-blush text-white rounded-br-md'
                    : 'bg-brand-bg text-brand-text rounded-bl-md'
                }`}
              >
                {m.content}
              </p>
            </div>
          </React.Fragment>
        );
      })}

      {showSeen && (
        <p className="text-right text-[10px] text-brand-muted pr-1">{t('chat.seen', 'Seen')}</p>
      )}
    </div>
  );
};
