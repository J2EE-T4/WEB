import { useEffect, useState, useCallback, useRef } from 'react';
import type { IPost } from '../types/Post';
import * as postsApi from '../services/api/postsApi';

export default function useFeed(initialLoad = true, pageSize = 10) {
  const [posts, setPosts] = useState<IPost[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [nextTimestamp, setNextTimestamp] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState<boolean>(false);

  const loadingRef = useRef(false);
  const nextTimestampRef = useRef<string | null>(null);
  nextTimestampRef.current = nextTimestamp;

  const load = useCallback(async (refresh = false) => {
    if (loadingRef.current) return;
    loadingRef.current = true;
    setLoading(true);
    try {
      const cursor = refresh ? null : nextTimestampRef.current;
      const { posts: fetched, nextTimestamp: next, hasMore: more } = await postsApi.getFeed(cursor, pageSize);
      setPosts((prev) => {
        if (refresh) {
          return fetched;
        }
        const combined = [...prev, ...fetched];
        const seen = new Set<string>();
        const deduplicated: typeof combined = [];
        for (const post of combined) {
          if (!seen.has(post.id)) {
            seen.add(post.id);
            deduplicated.push(post);
          }
        }
        return deduplicated;
      });
      setNextTimestamp(next ?? null);
      setHasMore(!!more && fetched.length > 0);
      setError(null);
    } catch (err: any) {
      // Stop infinite-scroll retries when request fails
      setHasMore(false);
      setError(err?.response?.data?.message || err?.message || 'Lỗi khi tải bảng tin');
    } finally {
      loadingRef.current = false;
      setLoading(false);
    }
  }, [pageSize]);

  useEffect(() => {
    if (!initialLoad) return;
    void load(true);
  }, [initialLoad, load]);

  return {
    posts,
    loading,
    error,
    hasMore,
    load,
    refresh: useCallback(() => load(true), [load]),
  };
}
