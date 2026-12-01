import api from './index';

interface BackendNotificationDto {
  id: string;
  type?: string | null;
  content?: string | null;
  referenceId?: string | null;
  triggeredBy?: {
    id: string;
    username: string;
    displayName?: string | null;
    avatarUrl?: string | null;
  } | null;
  read?: boolean;
  isRead?: boolean;
  createdAt: string;
}

export interface INotificationResponseDto {
  idNotification: string;
  idPost?: string | null;
  type?: string | null;
  isRead: boolean;
  triggeredByUserName?: string | null;
  triggeredByAvatarUrl?: string | null;
  message?: string | null;
  createdAt?: string;
}

export async function getNotifications(take = 100): Promise<INotificationResponseDto[]> {
  try {
    const res = await api.get<BackendNotificationDto[]>('/notification', { params: { take } });
    return (res.data ?? []).map((n) => ({
      idNotification: n.id,
      idPost: n.referenceId ?? null,
      type: n.type ?? null,
      isRead: Boolean(n.read ?? n.isRead),
      triggeredByUserName: n.triggeredBy?.displayName || n.triggeredBy?.username || null,
      triggeredByAvatarUrl: n.triggeredBy?.avatarUrl ?? null,
      message: n.content ?? null,
      createdAt: n.createdAt,
    }));
  } catch {
    return [];
  }
}

export async function markAsRead(notificationId: string) {
  const res = await api.patch<{ message: string }>(`/notification/${notificationId}/read`);
  return res.data;
}

export async function markAllAsRead() {
  const res = await api.patch<{ updatedCount: number }>('/notification/read-all');
  return res.data;
}

export async function deleteNotification(notificationId: string) {
  const res = await api.delete<{ message: string }>(`/notification/${notificationId}`);
  return res.data;
}
