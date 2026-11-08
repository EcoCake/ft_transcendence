import React from 'react';
import { useTranslation } from 'react-i18next';
import { useChat } from '../../hooks/useChat';
import { useIsDesktop } from '../../hooks/useVisibility';
import { Toast } from '../ui/Toast';
import { ChatWindow } from './ChatWindow';
import { ChatBar } from './ChatBar';

//fb style dock: open chats sit side by side along the bottom, newest on the right
//right-24 on desktop keeps it clear of the FAB column, bottom-12 sits right on top of the fixed footer
//on phones theres only room for one, so only the newest one is shown
export const ChatDock: React.FC = () => {
  const { t } = useTranslation();
  const { openChats, conversations, chatError, clearChatError } = useChat();
  const isDesktop = useIsDesktop();

  const chats = openChats.flatMap((open) => {
    const summary = conversations.find((c) => c.id === open.conversationId);
    return summary ? [{ open, summary }] : [];
  });

  return (
    <>
      {chats.length > 0 && (
        //pointer-events-none on the strip so the empty space between windows doesnt eat clicks on the page
        <div className="fixed bottom-12 inset-x-2 sm:left-auto sm:right-24 z-50 flex items-end justify-end gap-3 pointer-events-none">
          {chats.map(({ open, summary }, index) => {
            const isNewest = index === chats.length - 1;
            return (
              <div
                key={open.conversationId}
                className={`pointer-events-auto min-w-0 ${isNewest ? 'flex w-full sm:w-auto' : 'hidden sm:flex'}`}
              >
                {open.isMinimized ? (
                  <ChatBar conversation={summary} />
                ) : (
                  //hidden windows on phones stay mounted (keep their scroll/draft) but must not mark anything read
                  <ChatWindow conversation={summary} isShown={isDesktop || isNewest} />
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* "Message" buttons (profile, people search) report failures here */}
      {chatError === 'openFailed' && (
        <Toast
          message={t('chat.openError', "Couldn't open the chat, try again")}
          type="error"
          onClose={clearChatError}
        />
      )}
    </>
  );
};
