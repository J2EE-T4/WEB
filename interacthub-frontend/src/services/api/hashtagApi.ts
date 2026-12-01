import api from './index';

export async function getTrendingHashtags(filterType = 'daily', take = 10): Promise<string[]> {
  try {
    const res = await api.get('/hashtag/trending', { params: { filterType, take } });
    if (Array.isArray(res.data)) return res.data as string[];
    return (res.data?.data as string[]) ?? [];
  } catch {
    // Endpoint optional in backend Phase 3
    return [];
  }
}

export async function getPostsByHashtag(hashtag: string, lastTimestamp?: string | null, take = 10) {
  const params: Record<string, unknown> = { take };
  if (lastTimestamp) params.lastTimestamp = lastTimestamp;
  const res = await api.get(`/hashtag/${encodeURIComponent(hashtag)}/posts`, { params });
  return res.data;
}
