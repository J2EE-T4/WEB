import api from './index';
import type { IPost, IPostDetailResponseDto, IPostResponseDto } from '../../types/Post';

export function mapPostDtoToIPost(dto: IPostResponseDto): IPost {
  return {
    id: dto.id,
    authorId: dto.author?.id ?? '',
    authorName: dto.author?.displayName || dto.author?.username || 'Unknown',
    authorAvatar: dto.author?.avatarUrl ?? '',
    createdAt: dto.createdAt,
    content: dto.content ?? '',
    mediaUrl: dto.medias && dto.medias.length > 0 ? dto.medias[0].url : undefined,
    sharedPost: dto.parentPost ? mapPostDtoToIPost(dto.parentPost) : undefined,
    likesCount: dto.likeCount ?? 0,
    commentsCount: dto.commentCount ?? 0,
    sharesCount: dto.repostCount ?? 0,
    isLiked: !!dto.liked,
  };
}

export async function getFeed(lastTimestamp?: string | null, limit = 10) {
  const params: Record<string, unknown> = { limit };
  if (lastTimestamp) params.lastTimestamp = lastTimestamp;

  const res = await api.get<{
    data: IPostResponseDto[];
    nextCursor: string | null;
    hasMore: boolean;
  }>('/post/feed', { params });

  const data = res.data;
  const posts: IPost[] = (data.data ?? []).map(mapPostDtoToIPost);
  return {
    posts,
    nextTimestamp: data.nextCursor ?? null,
    hasMore: !!data.hasMore,
  };
}

export async function getPostById(postId: string) {
  const res = await api.get<IPostDetailResponseDto>(`/post/${postId}`);
  return res.data;
}

export async function createPost(formData: FormData) {
  const res = await api.post<IPostResponseDto>('/post', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return res.data;
}

export async function deletePost(postId: string) {
  await api.delete(`/post/${postId}`);
}

export async function repostPost(postId: string, content?: string) {
  const res = await api.post<IPostResponseDto>(`/post/${postId}/repost`, { content: content ?? '' });
  return res.data;
}

export async function reportPost(postId: string, reason: string) {
  const res = await api.post(`/post/${postId}/report`, { reason });
  return res.data;
}

export async function searchPosts(q: string, limit = 20): Promise<IPost[]> {
  const trimmed = q.trim();
  if (!trimmed) return [];
  const res = await api.get<IPostResponseDto[]>('/post/search', {
    params: { q: trimmed, limit },
  });
  return (res.data ?? []).map(mapPostDtoToIPost);
}

export async function getUserPosts(userId: string): Promise<IPost[]> {
  const res = await api.get<IPostResponseDto[]>(`/post/user/${userId}`);
  return (res.data ?? []).map(mapPostDtoToIPost);
}
