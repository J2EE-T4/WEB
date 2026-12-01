import api from './index';
import { getStoredAuth } from '../authService';

// ──────────────────────── Backend DTOs ────────────────────────

interface BackendUserResponse {
  id: string;
  username: string;
  displayName?: string | null;
  avatarUrl?: string | null;
}

interface BackendMessageDto {
  id: string;
  senderId: string;
  senderUsername: string;
  senderAvatarUrl?: string | null;
  content: string;
  createdAt: string;
  isRead?: boolean;
  read?: boolean;
}

interface BackendConversationDto {
  id: string;
  otherUser?: BackendUserResponse | null;
  lastMessage?: BackendMessageDto | null;
  unreadCount: number;
}

// ──────────────────────── Normalized UI Types ────────────────────────

export interface ConversationDto {
  idConversation: string;
  otherUserId: string;
  otherUserName: string;
  otherUserAvatarUrl?: string | null;
  isOtherUserOnline: boolean;
  lastMessageContent?: string | null;
  lastMessageSenderId?: string | null;
  lastMessageAt: string;
  unreadCount: number;
}

export interface MessageDto {
  idMessage: string;
  conversationId: string;
  senderId: string;
  senderName: string;
  senderAvatarUrl?: string | null;
  content: string;
  sentAt: string;
  isRead: boolean;
  isOwnMessage: boolean;
}

function getCurrentUserId(): string {
  const auth = getStoredAuth();
  return auth?.userId || auth?.user?.id || '';
}

function mapConversation(raw: BackendConversationDto): ConversationDto {
  return {
    idConversation: raw.id,
    otherUserId: raw.otherUser?.id ?? '',
    otherUserName: raw.otherUser?.displayName || raw.otherUser?.username || 'Người dùng',
    otherUserAvatarUrl: raw.otherUser?.avatarUrl ?? null,
    isOtherUserOnline: false,
    lastMessageContent: raw.lastMessage?.content ?? null,
    lastMessageSenderId: raw.lastMessage?.senderId ?? null,
    lastMessageAt: raw.lastMessage?.createdAt ?? new Date().toISOString(),
    unreadCount: raw.unreadCount ?? 0,
  };
}

function mapMessage(raw: BackendMessageDto, conversationId: string): MessageDto {
  const currentUserId = getCurrentUserId();
  return {
    idMessage: raw.id,
    conversationId,
    senderId: raw.senderId,
    senderName: raw.senderUsername ?? 'Người dùng',
    senderAvatarUrl: raw.senderAvatarUrl ?? null,
    content: raw.content,
    sentAt: raw.createdAt,
    isRead: Boolean(raw.isRead ?? raw.read),
    isOwnMessage: raw.senderId === currentUserId,
  };
}

// ──────────────────────── API Calls ────────────────────────

export async function getConversations(): Promise<ConversationDto[]> {
  try {
    const res = await api.get<BackendConversationDto[]>('/chat/conversations');
    return (res.data ?? []).map(mapConversation);
  } catch {
    return [];
  }
}

export async function getOrCreateConversation(otherUserId: string): Promise<ConversationDto | null> {
  try {
    const res = await api.post<BackendConversationDto>('/chat/conversations', { otherUserId });
    return res.data ? mapConversation(res.data) : null;
  } catch {
    return null;
  }
}

export async function getMessages(
  conversationId: string,
  take = 30,
  beforeMessageId?: string
): Promise<MessageDto[]> {
  try {
    const res = await api.get<BackendMessageDto[]>(`/chat/conversations/${conversationId}/messages`, {
      params: { take, ...(beforeMessageId ? { beforeMessageId } : {}) },
    });
    return (res.data ?? []).map((m) => mapMessage(m, conversationId));
  } catch {
    return [];
  }
}

export async function markConversationAsRead(conversationId: string): Promise<void> {
  try {
    await api.put(`/chat/conversations/${conversationId}/read`);
  } catch {
    // silent
  }
}
