import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useChat } from '../../hooks/useChat';
import { usePresence } from '../../hooks/usePresence';
import { usePageVisible } from '../../hooks/useVisibility';
import { Avatar } from '../ui/Avatar';
import { Button } from '../ui/Button';
import { ChevronDownIcon, CloseIcon } from '../ui/Icons';
import { ChatMenu } from './ChatMenu';
import { ChatMessageList } from './ChatMessageList';
import { ChatComposer } from './ChatComposer';
import type { ConversationSummary } from '../../types/chat';

interface ChatWindowProps {
  conversation: ConversationSummary;
  isShown: boolean; //false for the windows a phone screen hides
}

//an unfolded chat: header (3 dots, fold down, close), the messages and the input
export const ChatWindow: React.FC<ChatWindowProps> = ({ conversation, isShown }) => {
  const { t } = useTranslation();
  const {
    myId,
    threads,
    loadThread,
    loadOlder,
    sendMessage,
    markRead,
    toggleMinimized,
    closeChat,
    acceptRequest,
    declineRequest,
    setBlocked,
  } = useChat();
  const { isUserOnline } = usePresence();
  const [requestError, setRequestError] = useState<string | null>(null);
  const [isAnswering, setIsAnswering] = useState(false);

  const { id, otherUser, isRequest, isPending, unreadCount, blockedByMe, blockedMe } = conversation;
  const [blockError, setBlockError] = useState<string | null>(null);

  const toggleBlock = async () => {
    setBlockError(null);
    try {
      await setBlocked(otherUser.id, !blockedByMe);
    } catch (err) {
      setBlockError(err instanceof Error ? err.message : t('chat.requestError', 'Something went wrong'));
    }
  };
  const thread = threads[id];
  const isOnline = isUserOnline(otherUser.id);

  //history is loaded the first time the window opens (and again after a reconnect cleared it)
  useEffect(() => {
    if (!thread) void loadThread(id);
  }, [thread, id, loadThread]);

  //window open, on screen and the tab in front = you actually see the messages, so they count as read
  //coming back to the tab later marks them then. unreadCount drops to 0 right away (optimistic) so this doesnt loop
  const pageVisible = usePageVisible();
  const canSee = isShown && pageVisible;
  useEffect(() => {
    if (canSee && unreadCount > 0) void markRead(id);
  }, [canSee, unreadCount, id, markRead]);

  const answerRequest = async (action: (conversationId: string) => Promise<void>) => {
    setIsAnswering(true);
    setRequestError(null);
    try {
      await action(id);
    } catch (err) {
      setRequestError(err instanceof Error ? err.message : t('chat.requestError', 'Something went wrong'));
    } finally {
      setIsAnswering(false);
    }
  };

  return (
    <section
      aria-label={t('chat.windowLabel', 'Chat with {{name}}', { name: otherUser.name })}
      className="w-full sm:w-80 h-[26rem] max-h-[calc(100vh-7rem)] flex flex-col bg-brand-surface border border-b-0 border-brand-muted/30 rounded-t-xl shadow-xl"
    >
      {/* header, clicking the name also folds it down like facebook */}
      <header className="shrink-0 flex items-center gap-1 pl-2 pr-1 py-1.5 border-b border-brand-muted/15">
        <button
          type="button"
          onClick={() => toggleMinimized(id)}
          className="min-w-0 flex-1 flex items-center gap-2 text-left rounded-lg px-1 py-0.5 hover:bg-brand-muted/10"
        >
          <Avatar src={otherUser.avatar} alt={otherUser.username} size="sm" isOnline={isOnline} className="shrink-0" />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-xs font-bold text-brand-text">{otherUser.name}</span>
            <span className="block truncate text-[10px] text-brand-muted">
              {isOnline ? t('chat.online', 'Active now') : `@${otherUser.username}`}
            </span>
          </span>
        </button>
        <div className="shrink-0 flex items-center">
          <ChatMenu username={otherUser.username} isBlocked={blockedByMe} onToggleBlock={() => void toggleBlock()} />
          <button
            type="button"
            onClick={() => toggleMinimized(id)}
            aria-label={t('chat.minimize', 'Fold down')}
            className="p-1.5 rounded-lg text-brand-muted hover:text-brand-text hover:bg-brand-muted/15 transition-colors"
          >
            <ChevronDownIcon className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => closeChat(id)}
            aria-label={t('chat.close', 'Close chat')}
            className="p-1.5 rounded-lg text-brand-muted hover:text-brand-text hover:bg-brand-muted/15 transition-colors"
          >
            <CloseIcon className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* someone you dont follow mutually wrote to you. hidden once you blocked them, nothing to accept then */}
      {isRequest && !blockedByMe && (
        <div className="shrink-0 px-3 py-2.5 bg-brand-accent/10 border-b border-brand-muted/15 space-y-2">
          <p className="text-[11px] text-brand-text break-words">
            {t('chat.requestBanner', "{{name}} wants to send you a message. They won't know you've seen it until you accept.", {
              name: otherUser.name,
            })}
          </p>
          {requestError && <p className="text-[11px] text-danger break-words">{requestError}</p>}
          <div className="flex gap-2">
            <Button
              type="button"
              size="sm"
              disabled={isAnswering}
              onClick={() => void answerRequest(acceptRequest)}
              className="flex-1 whitespace-nowrap !py-1.5"
            >
              {t('chat.accept', 'Accept')}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={isAnswering}
              onClick={() => void answerRequest(declineRequest)}
              className="flex-1 whitespace-nowrap !py-1.5"
            >
              {t('chat.decline', 'Decline')}
            </Button>
          </div>
        </div>
      )}

      {isPending && (
        <p className="shrink-0 px-3 py-2 bg-brand-bg/50 border-b border-brand-muted/15 text-[11px] text-brand-muted break-words">
          {t('chat.pendingBanner', "Message request sent. It shows up in {{name}}'s requests until they accept.", {
            name: otherUser.name,
          })}
        </p>
      )}

      <ChatMessageList
        messages={thread?.messages ?? []}
        myId={myId}
        hasMore={thread?.hasMore ?? false}
        isLoading={thread?.isLoading ?? true}
        error={thread?.error ?? null}
        onLoadOlder={() => void loadOlder(id)}
      />

      {/* blocked either way: no input. I blocked them -> unblock right here, they blocked me -> a neutral note
          (same wording messenger uses, doesnt spell out that you got blocked) */}
      {blockedByMe ? (
        <div className="shrink-0 px-3 py-2.5 border-t border-brand-muted/15 space-y-1.5 text-center">
          <p className="text-[11px] text-brand-muted break-words">
            {t('chat.youBlocked', 'You blocked {{name}}. They can’t message you.', { name: otherUser.name })}
          </p>
          {blockError && <p className="text-[11px] text-danger break-words">{blockError}</p>}
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => void toggleBlock()}
            className="shrink-0 whitespace-nowrap !py-1"
          >
            {t('chat.unblock', 'Unblock')}
          </Button>
        </div>
      ) : blockedMe ? (
        <p className="shrink-0 px-3 py-3 border-t border-brand-muted/15 text-[11px] text-brand-muted text-center break-words">
          {t('chat.cantReply', "You can't reply to this conversation.")}
        </p>
      ) : (
        <>
          {blockError && <p className="shrink-0 px-3 pt-1 text-[11px] text-danger break-words">{blockError}</p>}
          <ChatComposer onSend={(content) => sendMessage(id, content)} autoFocus />
        </>
      )}
    </section>
  );
};
