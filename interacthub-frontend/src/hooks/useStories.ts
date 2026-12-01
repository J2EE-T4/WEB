import { useEffect, useState } from 'react';
import { getLocalStories } from '../services/api/storyApi';
import type { IStoryResponseDto } from '../types/Post';

export interface UserStory {
  userId: string;
  userName: string;
  userAvatar: string;
  stories: { id: string; url: string }[];
}

function groupStoriesByUser(stories: IStoryResponseDto[]): UserStory[] {
  const map = new Map<string, UserStory>();

  for (const s of stories) {
    const userId = s.author?.id ?? 'unknown';
    if (!map.has(userId)) {
      map.set(userId, {
        userId,
        userName: s.author?.displayName || s.author?.username || 'Unknown',
        userAvatar: s.author?.avatarUrl ?? '',
        stories: [],
      });
    }
    map.get(userId)!.stories.push({
      id: s.id,
      url: s.mediaUrl ?? '',
    });
  }

  return Array.from(map.values());
}

export default function useStories(take = 20) {
  const [userStories, setUserStories] = useState<UserStory[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    getLocalStories(take)
      .then((list) => {
        if (mounted) setUserStories(groupStoriesByUser(list));
      })
      .catch(() => {
        // Keep empty on error
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [take]);

  return { userStories, loading };
}
