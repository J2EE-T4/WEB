import api from "./index";
import type { IPostReportDetail, IReportedPostSummary } from "../../types/Moderation";

interface BackendReportedPostSummary {
  postId: string;
  postContent?: string | null;
  postAuthor?: {
    id: string;
    username: string;
    displayName?: string | null;
    avatarUrl?: string | null;
  } | null;
  reportCount: number;
  lastReportedAt?: string | null;
  blacklisted?: boolean;
  isBlacklisted?: boolean;
}

interface BackendPostReportDetail {
  reportId: string;
  reporter?: {
    id: string;
    username: string;
    displayName?: string | null;
    avatarUrl?: string | null;
  } | null;
  reason?: string | null;
  createdAt?: string | null;
}

export const getReportedPosts = async (): Promise<IReportedPostSummary[]> => {
  const response = await api.get<BackendReportedPostSummary[]>("/admin/moderation/reported-posts");
  return (response.data ?? []).map((item) => ({
    postId: item.postId,
    content: item.postContent ?? null,
    authorId: item.postAuthor?.id ?? null,
    authorName: item.postAuthor?.displayName || item.postAuthor?.username || null,
    authorAvatarUrl: item.postAuthor?.avatarUrl ?? null,
    reportCount: item.reportCount ?? 0,
    lastReportedAt: item.lastReportedAt ?? null,
    isBlacklisted: Boolean(item.blacklisted ?? item.isBlacklisted),
  }));
};

export const getReportsByPost = async (postId: string): Promise<IPostReportDetail[]> => {
  const response = await api.get<BackendPostReportDetail[]>(`/admin/moderation/posts/${postId}/reports`);
  return (response.data ?? []).map((r) => ({
    reportId: r.reportId,
    postId,
    reporterId: r.reporter?.id ?? null,
    reporterName: r.reporter?.displayName || r.reporter?.username || null,
    reporterAvatarUrl: r.reporter?.avatarUrl ?? null,
    reason: r.reason ?? null,
    createdAt: r.createdAt ?? null,
  }));
};

export const removeFromBlacklist = async (postId: string) => {
  const response = await api.delete(`/admin/moderation/posts/${postId}/reports`);
  return response.data as { message?: string };
};

export const approveAndDeletePost = async (postId: string) => {
  const response = await api.post(`/admin/moderation/posts/${postId}/approve`, {});
  return response.data as { message?: string };
};

export const clearReports = async (postId: string) => {
  const response = await api.delete(`/admin/moderation/posts/${postId}/reports`);
  return response.data as { message?: string };
};
