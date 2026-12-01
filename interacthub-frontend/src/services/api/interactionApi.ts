import api from './index';
import { getStoredAuth } from '../authService';

export interface AddCommentRequest {
  postId: string;
  content: string;
}

export interface AddLikeRequest {
  postId: string;
  userId?: string;
}

export async function addComment(request: AddCommentRequest) {
  const res = await api.post('/interaction/comment', request);
  return res.data;
}

export async function toggleLike(request: AddLikeRequest) {
  const auth = getStoredAuth();
  const userId = request.userId || auth?.userId || auth?.user?.id || '';
  const res = await api.post('/interaction/like', {
    postId: request.postId,
    userId,
  });
  return res.data as { success: boolean; message: string; data: unknown };
}

export const addLike = toggleLike;
