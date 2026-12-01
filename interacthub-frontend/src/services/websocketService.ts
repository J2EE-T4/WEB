import { Client, type IMessage, type StompSubscription } from "@stomp/stompjs";
import SockJS from "sockjs-client";

const WS_URL = import.meta.env.VITE_WS_URL || "http://localhost:8080/ws";

// ═══════════════════════════════════════════════════════
// Types matching Spring Boot ChatWebSocketHandler & NotificationService
// ═══════════════════════════════════════════════════════

export interface NewMessageSignalDto {
  messageId: string;
  conversationId: string;
  senderId: string;
  senderName: string;
  senderAvatarUrl?: string | null;
  content: string;
  sentAt: string;
}

export interface MessagesReadSignalDto {
  conversationId: string;
  readByUserId: string;
}

export interface TypingSignalDto {
  conversationId: string;
  userId?: string;
  typing: boolean;
}

export interface NotificationSignalDto {
  id: string;
  type: string;
  content: string;
  referenceId?: string | null;
  triggeredBy?: {
    id: string;
    username: string;
    displayName?: string | null;
    avatarUrl?: string | null;
  } | null;
  read: boolean;
  createdAt: string;
}

// ═══════════════════════════════════════════════════════
// Singleton STOMP Client state
// ═══════════════════════════════════════════════════════

let client: Client | null = null;
let connectingPromise: Promise<Client> | null = null;
let currentToken: string | null = null;

// Active subscriptions keyed by topic
const activeSubscriptions = new Map<string, StompSubscription>();

// Callback registries
const notificationListeners = new Set<(data: NotificationSignalDto) => void>();
const userQueueMessageListeners = new Set<(msg: NewMessageSignalDto) => void>();
const chatMessageListeners = new Set<(msg: NewMessageSignalDto) => void>();
const messagesReadListeners = new Set<(dto: MessagesReadSignalDto) => void>();
const userTypingListeners = new Set<(conversationId: string, userId?: string) => void>();
const userStoppedTypingListeners = new Set<(conversationId: string, userId?: string) => void>();
const connectionStateListeners = new Set<(connected: boolean) => void>();
const reconnectListeners = new Set<() => void>();

// Conversation IDs currently joined (for auto re-subscribe on reconnect)
const joinedConversations = new Set<string>();

function notifyConnectionState(connected: boolean) {
  connectionStateListeners.forEach((cb) => cb(connected));
}

function subscribeCoreQueues(stompClient: Client) {
  // 1. Personal notifications (/user/queue/notifications)
  if (!activeSubscriptions.has("/user/queue/notifications")) {
    const sub = stompClient.subscribe("/user/queue/notifications", (frame: IMessage) => {
      try {
        const data = JSON.parse(frame.body) as NotificationSignalDto;
        notificationListeners.forEach((cb) => cb(data));
      } catch (e) {
        console.error("Failed to parse STOMP notification:", e);
      }
    });
    activeSubscriptions.set("/user/queue/notifications", sub);
  }

  // 2. Personal chat message queue (/user/queue/messages)
  if (!activeSubscriptions.has("/user/queue/messages")) {
    const sub = stompClient.subscribe("/user/queue/messages", (frame: IMessage) => {
      try {
        const msg = JSON.parse(frame.body) as NewMessageSignalDto;
        userQueueMessageListeners.forEach((cb) => cb(msg));
        chatMessageListeners.forEach((cb) => cb(msg));
      } catch (e) {
        console.error("Failed to parse STOMP user queue message:", e);
      }
    });
    activeSubscriptions.set("/user/queue/messages", sub);
  }
}

function subscribeConversationTopics(stompClient: Client, conversationId: string) {
  const msgTopic = `/topic/conversation/${conversationId}`;
  const typingTopic = `/topic/conversation/${conversationId}/typing`;
  const readTopic = `/topic/conversation/${conversationId}/read`;

  if (!activeSubscriptions.has(msgTopic)) {
    activeSubscriptions.set(
      msgTopic,
      stompClient.subscribe(msgTopic, (frame: IMessage) => {
        try {
          const msg = JSON.parse(frame.body) as NewMessageSignalDto;
          chatMessageListeners.forEach((cb) => cb(msg));
        } catch (e) {
          console.error("Failed to parse conversation message:", e);
        }
      })
    );
  }

  if (!activeSubscriptions.has(typingTopic)) {
    activeSubscriptions.set(
      typingTopic,
      stompClient.subscribe(typingTopic, (frame: IMessage) => {
        try {
          const signal = JSON.parse(frame.body) as TypingSignalDto;
          if (signal.typing) {
            userTypingListeners.forEach((cb) => cb(signal.conversationId, signal.userId));
          } else {
            userStoppedTypingListeners.forEach((cb) => cb(signal.conversationId, signal.userId));
          }
        } catch (e) {
          console.error("Failed to parse typing signal:", e);
        }
      })
    );
  }

  if (!activeSubscriptions.has(readTopic)) {
    activeSubscriptions.set(
      readTopic,
      stompClient.subscribe(readTopic, (frame: IMessage) => {
        try {
          const signal = JSON.parse(frame.body) as MessagesReadSignalDto;
          messagesReadListeners.forEach((cb) => cb(signal));
        } catch (e) {
          console.error("Failed to parse read signal:", e);
        }
      })
    );
  }
}

// ═══════════════════════════════════════════════════════
// Connection lifecycle
// ═══════════════════════════════════════════════════════

export const createWebSocketConnection = async (token: string): Promise<Client> => {
  if (client?.connected && currentToken === token) {
    return client;
  }

  if (connectingPromise && currentToken === token) {
    return connectingPromise;
  }

  if (client) {
    await disconnectWebSocket();
  }

  currentToken = token;

  connectingPromise = new Promise<Client>((resolve, reject) => {
    let resolvedOnce = false;
    let hasConnectedBefore = false;
    const connectionTimeout = setTimeout(() => {
      if (!resolvedOnce) {
        resolvedOnce = true;
        connectingPromise = null;
        reject(new Error("WebSocket connection timed out"));
      }
    }, 10000);

    const stompClient = new Client({
      webSocketFactory: () => new SockJS(WS_URL),
      connectHeaders: {
        Authorization: `Bearer ${token}`,
      },
      reconnectDelay: 5000,
      heartbeatIncoming: 10000,
      heartbeatOutgoing: 10000,
      debug: () => {
        // Silence verbose STOMP frame logs
      },
      onConnect: () => {
        clearTimeout(connectionTimeout);
        activeSubscriptions.clear();
        subscribeCoreQueues(stompClient);
        joinedConversations.forEach((convId) => subscribeConversationTopics(stompClient, convId));
        notifyConnectionState(true);

        if (hasConnectedBefore) {
          reconnectListeners.forEach((cb) => cb());
        }
        hasConnectedBefore = true;

        if (!resolvedOnce) {
          resolvedOnce = true;
          connectingPromise = null;
          resolve(stompClient);
        }
      },
      onDisconnect: () => {
        activeSubscriptions.clear();
        notifyConnectionState(false);
      },
      onWebSocketClose: () => {
        activeSubscriptions.clear();
        notifyConnectionState(false);
      },
      onStompError: (frame) => {
        clearTimeout(connectionTimeout);
        console.error("STOMP broker error:", frame.headers["message"]);
        if (!resolvedOnce) {
          resolvedOnce = true;
          connectingPromise = null;
          reject(new Error(frame.headers["message"] || "STOMP error"));
        }
      },
    });

    client = stompClient;
    stompClient.activate();
  });

  return connectingPromise;
};

export const disconnectWebSocket = async (): Promise<void> => {
  activeSubscriptions.forEach((sub) => {
    try {
      sub.unsubscribe();
    } catch {
      // silent
    }
  });
  activeSubscriptions.clear();
  joinedConversations.clear();

  if (client) {
    const oldClient = client;
    client = null;
    currentToken = null;
    connectingPromise = null;
    try {
      await oldClient.deactivate();
    } catch {
      // silent
    }
  }
  notifyConnectionState(false);
};

export const isWebSocketConnected = (): boolean => !!client?.connected;

export const onConnectionStateChange = (cb: (connected: boolean) => void) => {
  connectionStateListeners.add(cb);
  cb(isWebSocketConnected());
  return () => {
    connectionStateListeners.delete(cb);
  };
};

export const onWebSocketReconnected = (cb: () => void) => {
  reconnectListeners.add(cb);
  return () => {
    reconnectListeners.delete(cb);
  };
};

// ═══════════════════════════════════════════════════════
// Listener helpers
// ═══════════════════════════════════════════════════════

export const onReceiveNotification = (cb: (data: NotificationSignalDto) => void) => {
  notificationListeners.add(cb);
  return () => {
    notificationListeners.delete(cb);
  };
};

export const onReceiveChatMessage = (cb: (msg: NewMessageSignalDto) => void) => {
  chatMessageListeners.add(cb);
  return () => {
    chatMessageListeners.delete(cb);
  };
};

export const onMessagesMarkedAsRead = (cb: (dto: MessagesReadSignalDto) => void) => {
  messagesReadListeners.add(cb);
  return () => {
    messagesReadListeners.delete(cb);
  };
};

export const onUserTyping = (cb: (conversationId: string, userId?: string) => void) => {
  userTypingListeners.add(cb);
  return () => {
    userTypingListeners.delete(cb);
  };
};

export const onUserStoppedTyping = (cb: (conversationId: string, userId?: string) => void) => {
  userStoppedTypingListeners.add(cb);
  return () => {
    userStoppedTypingListeners.delete(cb);
  };
};

// ═══════════════════════════════════════════════════════
// Conversation subscription & STOMP publishers
// ═══════════════════════════════════════════════════════

export const joinConversation = async (conversationId: string) => {
  joinedConversations.add(conversationId);
  if (client?.connected) {
    subscribeConversationTopics(client, conversationId);
  }
};

export const leaveConversation = async (conversationId: string) => {
  joinedConversations.delete(conversationId);
  const topics = [
    `/topic/conversation/${conversationId}`,
    `/topic/conversation/${conversationId}/typing`,
    `/topic/conversation/${conversationId}/read`,
  ];
  topics.forEach((topic) => {
    const sub = activeSubscriptions.get(topic);
    if (sub) {
      try {
        sub.unsubscribe();
      } catch {
        // silent
      }
      activeSubscriptions.delete(topic);
    }
  });
};

export const sendChatMessageViaWs = async (receiverId: string, content: string) => {
  if (!client?.connected) {
    throw new Error("WebSocket is not connected");
  }
  client.publish({
    destination: "/app/chat.send",
    body: JSON.stringify({ receiverId, content }),
  });
};

export const startTypingWs = (conversationId: string) => {
  if (!client?.connected) return;
  client.publish({
    destination: "/app/chat.typing",
    body: JSON.stringify({ conversationId }),
  });
};

export const stopTypingWs = (conversationId: string) => {
  if (!client?.connected) return;
  client.publish({
    destination: "/app/chat.stopTyping",
    body: JSON.stringify({ conversationId }),
  });
};

export const markConversationAsReadWs = (conversationId: string) => {
  if (!client?.connected) return;
  client.publish({
    destination: "/app/chat.read",
    body: JSON.stringify({ conversationId }),
  });
};
