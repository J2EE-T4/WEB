import api from './index';
import type { ICommentResponseDto } from '../../types/Post';

export async function getCommentsByPost(postId: string): Promise<ICommentResponseDto[]> {
  const res = await api.get<ICommentResponseDto[]>(`/comments/post/${postId}`);
  return Array.isArray(res.data) ? res.data : [];
}

export async function createComment(postId: string, content: string): Promise<ICommentResponseDto> {
  const res = await api.post<ICommentResponseDto>('/comments', { postId, content });
  return res.data;
}

export async function replyToComment(
  parentCommentId: string,
  postId: string,
  content: string
): Promise<ICommentResponseDto> {
  const res = await api.post<ICommentResponseDto>(`/comments/${parentCommentId}/reply`, {
    postId,
    content,
  });
  return res.data;
}
