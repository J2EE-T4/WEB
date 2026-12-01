import api from './index';
import type { IStoryResponseDto } from '../../types/Post';

export async function getGlobalStories(take = 20): Promise<IStoryResponseDto[]> {
  const res = await api.get<{ data: IStoryResponseDto[]; hasMore: boolean }>('/story/global', {
    params: { take },
  });
  return res.data?.data ?? [];
}

export async function getLocalStories(take = 20): Promise<IStoryResponseDto[]> {
  const res = await api.get<IStoryResponseDto[]>('/story/local', { params: { take } });
  return Array.isArray(res.data) ? res.data : [];
}

export async function createStory(formData: FormData) {
  const res = await api.post<IStoryResponseDto>('/story', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return res.data;
}

export async function deleteStory(storyId: string) {
  await api.delete(`/story/${storyId}`);
}
