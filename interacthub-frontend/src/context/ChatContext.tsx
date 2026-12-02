import React, { createContext, useContext, useEffect, useState, useCallback, useRef } from "react";
import {
  joinConversation,
  leaveConversation,
  markConversationAsReadWs,
  onConnectionStateChange,
  onMessagesMarkedAsRead,
  onReceiveChatMessage,
  onUserStoppedTyping,
  onUserTyping,
  onWebSocketReconnected,
  sendChatMessageViaWs,
  startTypingWs,
  stopTypingWs,
  type NewMessageSignalDto,
} from "../services/websocketService";
import { getStoredAuth } from "../services/authService";
import { getConversations, getMessages, getOrCreateConversation, type ConversationDto, type MessageDto } from "../services/api/chatApi";

interface ChatContextType {
  conversations: ConversationDto[];
  activeConversation: ConversationDto | null;
  messages: MessageDto[];
  isLoadingConversations: boolean;
  isLoadingMessages: boolean;
  hasMoreMessages: boolean;
  typingUsers: Record<string, boolean>;
  totalUnread: number;

  openConversation: (conv: ConversationDto) => Promise<void>;
  openChatWithUser: (otherUserId: string) => Promise<boolean>;
  closeConversation: () => Promise<void>;
  sendMessage: (content: string) => Promise<void>;
  loadMoreMessages: () => Promise<void>;
  sendTyping: () => void;
  sendStopTyping: () => void;
  refreshConversations: () => Promise<void>;
}

const ChatContext = createContext<ChatContextType | undefined>(undefined);

function getCurrentUserId(): string {
  const auth = getStoredAuth();
  return auth?.userId || auth?.user?.id || "";
}

export const ChatProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [conversations, setConversations] = useState<ConversationDto[]>([]);
  const [activeConversation, setActiveConversation] = useState<ConversationDto | null>(null);
  const [messages, setMessages] = useState<MessageDto[]>([]);
  const [isLoadingConversations, setIsLoadingConversations] = useState(false);
  const [isLoadingMessages, setIsLoadingMessages] = useState(false);
  const [hasMoreMessages, setHasMoreMessages] = useState(false);
  const [typingUsers, setTypingUsers] = useState<Record<string, boolean>>({});

  const activeConvRef = useRef<ConversationDto | null>(null);
  const typingTimers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const typingDebounce = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    activeConvRef.current = activeConversation;
  }, [activeConversation]);

  const totalUnread = conversations.reduce((acc, c) => acc + c.unreadCount, 0);

  const refreshConversations = useCallback(async () => {
    const auth = getStoredAuth();
    if (!auth?.token && !auth?.accessToken) return;

    setIsLoadingConversations(true);
    try {
      const data = await getConversations();
      setConversations(data);
    } finally {
      setIsLoadingConversations(false);
    }
  }, []);

  const openConversation = useCallback(async (conv: ConversationDto) => {
    if (activeConvRef.current && activeConvRef.current.idConversation !== conv.idConversation) {
      await leaveConversation(activeConvRef.current.idConversation);
    }

    setActiveConversation(conv);
    setMessages([]);
    setIsLoadingMessages(true);
    setHasMoreMessages(false);

    try {
      await joinConversation(conv.idConversation);
      markConversationAsReadWs(conv.idConversation);

      const data = await getMessages(conv.idConversation, 30);
      setMessages(data);
      setHasMoreMessages(data.length === 30);

      setConversations((prev) =>
        prev.map((c) => (c.idConversation === conv.idConversation ? { ...c, unreadCount: 0 } : c))
      );
    } finally {
      setIsLoadingMessages(false);
    }
  }, []);

  const closeConversation = useCallback(async () => {
    if (activeConvRef.current) {
      await leaveConversation(activeConvRef.current.idConversation);
    }
    setActiveConversation(null);
    setMessages([]);
  }, []);

  const openChatWithUser = useCallback(async (otherUserId: string): Promise<boolean> => {
    const conv = await getOrCreateConversation(otherUserId);
    if (!conv) return false;

    setConversations((prev) => {
      if (prev.some((c) => c.idConversation === conv.idConversation)) return prev;
      return [conv, ...prev];
    });
    await openConversation(conv);
    return true;
  }, [openConversation]);

  const sendMessage = useCallback(async (content: string) => {
    const conv = activeConvRef.current;
    if (!conv || !content.trim()) return;

    const trimmed = content.trim();
    const currentUserId = getCurrentUserId();
    const optimistic: MessageDto = {
      idMessage: `temp-${Date.now()}`,
      conversationId: conv.idConversation,
      senderId: currentUserId,
      senderName: "Bạn",
      content: trimmed,
      sentAt: new Date().toISOString(),
      isRead: false,
      isOwnMessage: true,
    };

    setMessages((prev) => [...prev, optimistic]);

    try {
      await sendChatMessageViaWs(conv.otherUserId, trimmed);
      setMessages((prev) => prev.filter((m) => m.idMessage !== optimistic.idMessage));
    } catch (err) {
      setMessages((prev) => prev.filter((m) => m.idMessage !== optimistic.idMessage));
      throw err;
    }

    setConversations((prev) =>
      prev.map((c) =>
        c.idConversation === conv.idConversation
          ? {
              ...c,
              lastMessageContent: trimmed,
              lastMessageAt: new Date().toISOString(),
              lastMessageSenderId: currentUserId,
            }
          : c
      )
    );
  }, []);

  const loadMoreMessages = useCallback(async () => {
    const conv = activeConvRef.current;
    if (!conv || messages.length === 0 || isLoadingMessages) return;

    setIsLoadingMessages(true);
    try {
      const oldest = messages[0].idMessage;
      const older = await getMessages(conv.idConversation, 30, oldest);
      setMessages((prev) => [...older, ...prev]);
      setHasMoreMessages(older.length === 30);
    } finally {
      setIsLoadingMessages(false);
    }
  }, [messages, isLoadingMessages]);

  const sendTyping = useCallback(() => {
    const conv = activeConvRef.current;
    if (!conv) return;

    if (typingDebounce.current) clearTimeout(typingDebounce.current);
    startTypingWs(conv.idConversation);

    typingDebounce.current = setTimeout(() => {
      stopTypingWs(conv.idConversation);
    }, 2000);
  }, []);

  const sendStopTyping = useCallback(() => {
    const conv = activeConvRef.current;
    if (!conv) return;
    if (typingDebounce.current) clearTimeout(typingDebounce.current);
    stopTypingWs(conv.idConversation);
  }, []);

  const handleReceiveChatMessage = useCallback((msg: NewMessageSignalDto) => {
    const currentUserId = getCurrentUserId();

    const mapped: MessageDto = {
      idMessage: msg.messageId,
      conversationId: msg.conversationId,
      senderId: msg.senderId,
      senderName: msg.senderName,
      senderAvatarUrl: msg.senderAvatarUrl,
      content: msg.content,
      sentAt: msg.sentAt,
      isRead: false,
      isOwnMessage: msg.senderId === currentUserId,
    };

    const activeConvId = activeConvRef.current?.idConversation;

    if (activeConvId === msg.conversationId) {
      setMessages((prev) => {
        if (prev.some((m) => m.idMessage === msg.messageId)) return prev;
        return [...prev, mapped];
      });
      if (msg.senderId !== currentUserId) {
        markConversationAsReadWs(msg.conversationId);
      }
    } else {
      setConversations((prev) =>
        prev.map((c) =>
          c.idConversation === msg.conversationId
            ? {
                ...c,
                unreadCount: c.unreadCount + 1,
                lastMessageContent: msg.content,
                lastMessageAt: msg.sentAt,
                lastMessageSenderId: msg.senderId,
              }
            : c
        )
      );
    }
  }, []);

  const handleMessagesMarkedAsRead = useCallback(({ conversationId }: { conversationId: string }) => {
    if (activeConvRef.current?.idConversation === conversationId) {
      setMessages((prev) => prev.map((m) => ({ ...m, isRead: true })));
    }
  }, []);

  const handleUserTyping = useCallback((conversationId: string, userId?: string) => {
    if (userId && userId === getCurrentUserId()) return;
    setTypingUsers((prev) => ({ ...prev, [conversationId]: true }));

    if (typingTimers.current[conversationId]) {
      clearTimeout(typingTimers.current[conversationId]);
    }
    typingTimers.current[conversationId] = setTimeout(() => {
      setTypingUsers((prev) => ({ ...prev, [conversationId]: false }));
    }, 3000);
  }, []);

  const handleUserStoppedTyping = useCallback((conversationId: string, userId?: string) => {
    if (userId && userId === getCurrentUserId()) return;
    if (typingTimers.current[conversationId]) {
      clearTimeout(typingTimers.current[conversationId]);
    }
    setTypingUsers((prev) => ({ ...prev, [conversationId]: false }));
  }, []);

  useEffect(() => {
    const unsubMsg = onReceiveChatMessage(handleReceiveChatMessage);
    const unsubRead = onMessagesMarkedAsRead(handleMessagesMarkedAsRead);
    const unsubTyping = onUserTyping(handleUserTyping);
    const unsubStopTyping = onUserStoppedTyping(handleUserStoppedTyping);
    const unsubConn = onConnectionStateChange((connected) => {
      if (connected) {
        void refreshConversations();
      }
    });
    const unsubReconnect = onWebSocketReconnected(() => {
      if (activeConvRef.current) {
        void joinConversation(activeConvRef.current.idConversation);
      }
      void refreshConversations();
    });

    void refreshConversations();

    return () => {
      unsubMsg();
      unsubRead();
      unsubTyping();
      unsubStopTyping();
      unsubConn();
      unsubReconnect();
    };
  }, [
    handleReceiveChatMessage,
    handleMessagesMarkedAsRead,
    handleUserTyping,
    handleUserStoppedTyping,
    refreshConversations,
  ]);

  return (
    <ChatContext.Provider
      value={{
        conversations,
        activeConversation,
        messages,
        isLoadingConversations,
        isLoadingMessages,
        hasMoreMessages,
        typingUsers,
        totalUnread,
        openConversation,
        openChatWithUser,
        closeConversation,
        sendMessage,
        loadMoreMessages,
        sendTyping,
        sendStopTyping,
        refreshConversations,
      }}
    >
      {children}
    </ChatContext.Provider>
  );
};

export const useChat = () => {
  const ctx = useContext(ChatContext);
  if (!ctx) throw new Error("useChat must be used within ChatProvider");
  return ctx;
};

export default ChatContext;
