import { useState, useCallback, useEffect, useMemo } from 'react';
import { api } from '../lib/api';
import { useSocket } from './useSocket';
import { useAuth } from './useAuth';
import type {
  ChatMessage,
  ConversationSummary,
  MessagesPage,
  OpenChat,
} from '../types/chat';

//history of one conversation, only loaded once its window gets opened
export interface ChatThread {
  messages: ChatMessage[]; //oldest -> newest
  hasMore: boolean;
  isLoading: boolean;
  error: string | null;
}

//how many windows fit next to each other at the bottom, opening one more drops the oldest
const MAX_OPEN_CHATS = 3;

const byNewest = (a: ConversationSummary, b: ConversationSummary) =>
  new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();

//replace (or add) one conversation and keep the list newest first
const upsert = (list: ConversationSummary[], summary: ConversationSummary) =>
  [summary, ...list.filter((c) => c.id !== summary.id)].sort(byNewest);

//append without duplicates: our own POST response and the socket echo bring the same message
const appendMessage = (thread: ChatThread, message: ChatMessage): ChatThread =>
  thread.messages.some((m) => m.id === message.id)
    ? thread
    : { ...thread, messages: [...thread.messages, message] };

const fetchAllConversations = async () => {
  const [inbox, requests] = await Promise.all([
    api.get<ConversationSummary[]>('/conversations'),
    api.get<ConversationSummary[]>('/conversations?box=requests'),
  ]);
  return [...inbox, ...requests].sort(byNewest);
};

//all chat state in one place: the letter dropdown and the docked windows both read from it,
//so reading a dm in a window clears the badge in the navbar at the same time
//lives in ChatProvider, components use useChat()
export const useChatState = () => {
  const { socket } = useSocket();
  const { user } = useAuth();
  const myId = user?.id;

  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [openChats, setOpenChats] = useState<OpenChat[]>([]);
  const [threads, setThreads] = useState<Record<string, ChatThread>>({});
  //a code not a text: this hook has no i18n, ChatDock translates it
  const [chatError, setChatError] = useState<'openFailed' | null>(null);
  //everyone I blocked, the profile and chat menus show "Unblock" for them
  const [blockedIds, setBlockedIds] = useState<Set<string>>(() => new Set());

  const removeConversation = useCallback((conversationId: string) => {
    setConversations((prev) => prev.filter((c) => c.id !== conversationId));
    setOpenChats((prev) => prev.filter((c) => c.conversationId !== conversationId));
    setThreads((prev) => {
      const next = { ...prev };
      delete next[conversationId];
      return next;
    });
  }, []);

  //keep empty conversations we opened ourselves (no message yet, so the backend doesnt list them)
  const mergeFetched = useCallback((fetched: ConversationSummary[]) => {
    setConversations((prev) => {
      const fetchedIds = new Set(fetched.map((c) => c.id));
      const emptyLocal = prev.filter((c) => !c.lastMessage && !fetchedIds.has(c.id));
      return [...fetched, ...emptyLocal].sort(byNewest);
    });
  }, []);

  const refresh = useCallback(async () => {
    try {
      mergeFetched(await fetchAllConversations());
    } catch {
      /* keep old state, a 401 is handled by api.ts */
    }
  }, [mergeFetched]);

  //initial load once the socket is up, same cancel pattern as useNotifications
  useEffect(() => {
    if (!socket) return;
    let cancelled = false;
    fetchAllConversations()
      .then((loaded) => !cancelled && mergeFetched(loaded))
      .catch(() => {});
    api.get<string[]>('/blocks')
      .then((ids) => !cancelled && setBlockedIds(new Set(ids)))
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [socket, mergeFetched]);

  useEffect(() => {
    if (!socket) return;

    const handleMessage = ({ message, conversation }: { message: ChatMessage; conversation: ConversationSummary }) => {
      setConversations((prev) => upsert(prev, conversation));
      setThreads((prev) => {
        const thread = prev[conversation.id];
        return thread ? { ...prev, [conversation.id]: appendMessage(thread, message) } : prev;
      });
      //someone wrote to you: pop a folded bar at the bottom like facebook, unless its already there.
      //requests dont pop up, a stranger shouldnt be able to throw windows on your screen
      if (message.sender.id !== myId && !conversation.isRequest) {
        setOpenChats((prev) =>
          prev.some((c) => c.conversationId === conversation.id)
            ? prev
            : [...prev, { conversationId: conversation.id, isMinimized: true }].slice(-MAX_OPEN_CHATS)
        );
      }
    };

    const handleRead = ({ conversationId, readerId, readAt }: { conversationId: string; readerId: string; readAt: string }) => {
      if (readerId === myId) {
        //read it in another tab -> clear the badge here too
        setConversations((prev) =>
          prev.map((c) => (c.id === conversationId ? { ...c, unreadCount: 0 } : c))
        );
        return;
      }
      //they read our messages -> "seen" under our last message
      setThreads((prev) => {
        const thread = prev[conversationId];
        if (!thread) return prev;
        const messages = thread.messages.map((m) =>
          m.sender.id === myId && !m.readAt ? { ...m, readAt } : m
        );
        return { ...prev, [conversationId]: { ...thread, messages } };
      });
    };

    const handleUpdated = (conversation: ConversationSummary) =>
      setConversations((prev) => upsert(prev, conversation));

    const handleDeleted = ({ conversationId }: { conversationId: string }) =>
      removeConversation(conversationId);

    //someone blocked/unblocked, we are one of the two. flip the flag on our conversation with the other
    //person so an open window locks or unlocks its input right away
    const handleBlock = ({ blockerId, blockedId, isBlocked }: { blockerId: string; blockedId: string; isBlocked: boolean }) => {
      const iBlocked = blockerId === myId;
      const otherId = iBlocked ? blockedId : blockerId;
      if (iBlocked) {
        setBlockedIds((prev) => {
          const next = new Set(prev);
          if (isBlocked) next.add(otherId);
          else next.delete(otherId);
          return next;
        });
      }
      setConversations((prev) =>
        prev.map((c) =>
          c.otherUser.id !== otherId
            ? c
            : iBlocked
              ? { ...c, blockedByMe: isBlocked }
              : { ...c, blockedMe: isBlocked }
        )
      );
    };

    //missed events while disconnected: reload the list and drop cached history so open windows refetch it
    const handleReconnect = () => {
      void refresh();
      setThreads({});
    };

    socket.on('message:new', handleMessage);
    socket.on('conversation:read', handleRead);
    socket.on('conversation:updated', handleUpdated);
    socket.on('conversation:deleted', handleDeleted);
    socket.on('block:changed', handleBlock);
    socket.io.on('reconnect', handleReconnect);
    return () => {
      socket.off('message:new', handleMessage);
      socket.off('conversation:read', handleRead);
      socket.off('conversation:updated', handleUpdated);
      socket.off('conversation:deleted', handleDeleted);
      socket.off('block:changed', handleBlock);
      socket.io.off('reconnect', handleReconnect);
    };
  }, [socket, myId, refresh, removeConversation]);

  //---------- windows ----------

  //open (or unfold) a window, newest goes to the right end, drops the oldest past MAX_OPEN_CHATS
  const openChat = useCallback((conversationId: string) => {
    setOpenChats((prev) =>
      [...prev.filter((c) => c.conversationId !== conversationId), { conversationId, isMinimized: false }].slice(
        -MAX_OPEN_CHATS
      )
    );
  }, []);

  //"Message" button (profile, people search): find or create the conversation, then open it
  //never throws, a failure shows the toast in ChatDock so every button gets the same feedback
  const openChatWithUser = useCallback(
    async (userId: string) => {
      try {
        const summary = await api.post<ConversationSummary>('/conversations', { userId });
        setConversations((prev) => upsert(prev, summary));
        openChat(summary.id);
      } catch {
        setChatError('openFailed');
      }
    },
    [openChat]
  );

  const clearChatError = useCallback(() => setChatError(null), []); //stable, Toast has it in an effect

  const closeChat = useCallback((conversationId: string) => {
    setOpenChats((prev) => prev.filter((c) => c.conversationId !== conversationId));
  }, []);

  const toggleMinimized = useCallback((conversationId: string) => {
    setOpenChats((prev) =>
      prev.map((c) => (c.conversationId === conversationId ? { ...c, isMinimized: !c.isMinimized } : c))
    );
  }, []);

  //---------- messages ----------

  const loadThread = useCallback(async (conversationId: string) => {
    setThreads((prev) => ({
      ...prev,
      [conversationId]: { messages: [], hasMore: false, isLoading: true, error: null },
    }));
    try {
      const page = await api.get<MessagesPage>(`/conversations/${conversationId}/messages`);
      setThreads((prev) => ({
        ...prev,
        [conversationId]: { messages: page.messages, hasMore: page.hasMore, isLoading: false, error: null },
      }));
    } catch (err) {
      setThreads((prev) => ({
        ...prev,
        [conversationId]: {
          messages: [],
          hasMore: false,
          isLoading: false,
          error: err instanceof Error ? err.message : 'Could not load messages',
        },
      }));
    }
  }, []);

  const loadOlder = useCallback(
    async (conversationId: string) => {
      const thread = threads[conversationId];
      const oldest = thread?.messages[0];
      if (!thread || !oldest || thread.isLoading || !thread.hasMore) return;

      setThreads((prev) => ({ ...prev, [conversationId]: { ...thread, isLoading: true } }));
      try {
        const page = await api.get<MessagesPage>(
          `/conversations/${conversationId}/messages?before=${oldest.id}`
        );
        setThreads((prev) => {
          const current = prev[conversationId];
          if (!current) return prev;
          return {
            ...prev,
            [conversationId]: {
              ...current,
              messages: [...page.messages, ...current.messages],
              hasMore: page.hasMore,
              isLoading: false,
            },
          };
        });
      } catch {
        setThreads((prev) => {
          const current = prev[conversationId];
          return current ? { ...prev, [conversationId]: { ...current, isLoading: false } } : prev;
        });
      }
    },
    [threads]
  );

  //throws on failure so the window can keep the text and show the error
  const sendMessage = useCallback(async (conversationId: string, content: string) => {
    const message = await api.post<ChatMessage>(`/conversations/${conversationId}/messages`, { content });
    setThreads((prev) => {
      const thread = prev[conversationId];
      return thread ? { ...prev, [conversationId]: appendMessage(thread, message) } : prev;
    });
    //the socket echo brings the full summary too, this just moves it up right away
    setConversations((prev) => {
      const current = prev.find((c) => c.id === conversationId);
      if (!current) return prev;
      return upsert(prev, {
        ...current,
        lastMessage: message,
        updatedAt: message.createdAt,
        isRequest: false, //replying to a request accepts it
      });
    });
  }, []);

  //optimistic like the bell: badge drops right away
  const markRead = useCallback(
    async (conversationId: string) => {
      setConversations((prev) =>
        prev.map((c) => (c.id === conversationId ? { ...c, unreadCount: 0 } : c))
      );
      try {
        await api.patch(`/conversations/${conversationId}/read`);
      } catch {
        void refresh();
      }
    },
    [refresh]
  );

  const acceptRequest = useCallback(async (conversationId: string) => {
    const summary = await api.post<ConversationSummary>(`/conversations/${conversationId}/accept`);
    setConversations((prev) => upsert(prev, summary));
  }, []);

  //silent decline: gone from our side for good, the sender isnt told (backend sends them nothing)
  const declineRequest = useCallback(
    async (conversationId: string) => {
      await api.delete(`/conversations/${conversationId}`);
      removeConversation(conversationId);
    },
    [removeConversation]
  );

  //rejects on failure so the menu can show it. state flips here AND from the socket echo, both are idempotent
  const setBlocked = useCallback(
    async (userId: string, block: boolean) => {
      if (block) await api.post(`/blocks/${userId}`);
      else await api.delete(`/blocks/${userId}`);
      setBlockedIds((prev) => {
        const next = new Set(prev);
        if (block) next.add(userId);
        else next.delete(userId);
        return next;
      });
      setConversations((prev) =>
        prev.map((c) => (c.otherUser.id === userId ? { ...c, blockedByMe: block } : c))
      );
    },
    []
  );

  //empty conversations (opened but nothing sent yet) stay out of the lists
  const inbox = useMemo(
    () => conversations.filter((c) => !c.isRequest && c.lastMessage),
    [conversations]
  );
  const requests = useMemo(
    () => conversations.filter((c) => c.isRequest && c.lastMessage),
    [conversations]
  );

  return {
    myId,
    conversations,
    inbox,
    requests,
    //badge = conversations with something unread, not single messages (same as facebook)
    unreadInboxCount: inbox.filter((c) => c.unreadCount > 0).length,
    unreadRequestsCount: requests.filter((c) => c.unreadCount > 0).length,
    openChats,
    threads,
    chatError,
    clearChatError,
    openChat,
    openChatWithUser,
    closeChat,
    toggleMinimized,
    loadThread,
    loadOlder,
    sendMessage,
    markRead,
    acceptRequest,
    declineRequest,
    blockedIds,
    setBlocked,
  };
};

export type ChatState = ReturnType<typeof useChatState>;
