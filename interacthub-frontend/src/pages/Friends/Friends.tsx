import { useNavigate } from 'react-router-dom';
import FriendCard from '../../components/Friends/FriendCard';
import { useTheme } from '../../context/ThemeContext';
import { useChat } from '../../context/ChatContext';
import { useEffect, useState, useCallback } from 'react';
import {
  acceptFriendRequest,
  cancelFriendRequest,
  getFriends,
  getFriendRequests,
  getSuggestions,
  rejectFriendRequest,
  searchUsers,
  sendFriendRequest,
} from '../../services/api/friendsApi';
import type { IFriend, IUserSearchResult } from '../../types/Friends';
import { Clock, Loader2, MessageCircle, Search, UserCheck, UserPlus, UserX, X } from 'lucide-react';

const Friends = () => {
  const navigate = useNavigate();
  const { theme } = useTheme();
  const { openChatWithUser } = useChat();
  const isDark = theme === 'dark';

  const [friendsList, setFriendsList] = useState<IFriend[]>([]);
  const [requestsList, setRequestsList] = useState<IFriend[]>([]);
  const [suggestList, setSuggestList] = useState<IFriend[]>([]);
  const [loading, setLoading] = useState(true);

  // User search right inside Friends page
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<IUserSearchResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [busyUserId, setBusyUserId] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [fRes, rRes, sRes] = await Promise.all([
        getFriends(),
        getFriendRequests(),
        getSuggestions(),
      ]);
      setFriendsList(fRes.data ?? []);
      setRequestsList(rRes.data ?? []);
      setSuggestList(sRes.data ?? []);
    } catch (e) {
      console.error('Load friends overview error:', e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleSearchSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    if (!trimmed) {
      setSearchResults([]);
      setHasSearched(false);
      return;
    }
    setSearching(true);
    setHasSearched(true);
    try {
      const data = await searchUsers(trimmed, 20);
      setSearchResults(data);
    } catch (err) {
      console.error('Search users error:', err);
    } finally {
      setSearching(false);
    }
  };

  const handleSearchAction = async (
    user: IUserSearchResult,
    action: 'send' | 'cancel' | 'accept' | 'reject' | 'chat'
  ) => {
    if (busyUserId) return;
    setBusyUserId(user.id);
    try {
      if (action === 'send') {
        await sendFriendRequest(user.id);
        setSearchResults((prev) =>
          prev.map((u) => (u.id === user.id ? { ...u, friendshipStatus: 'REQUEST_SENT' } : u))
        );
      } else if (action === 'cancel') {
        await cancelFriendRequest(user.id);
        setSearchResults((prev) =>
          prev.map((u) => (u.id === user.id ? { ...u, friendshipStatus: 'NONE' } : u))
        );
      } else if (action === 'accept') {
        await acceptFriendRequest(user.id);
        setSearchResults((prev) =>
          prev.map((u) => (u.id === user.id ? { ...u, friendshipStatus: 'FRIEND' } : u))
        );
        void loadAll();
      } else if (action === 'reject') {
        await rejectFriendRequest(user.id);
        setSearchResults((prev) =>
          prev.map((u) => (u.id === user.id ? { ...u, friendshipStatus: 'NONE' } : u))
        );
        void loadAll();
      } else if (action === 'chat') {
        const ok = await openChatWithUser(user.id);
        if (ok) navigate('/chat');
      }
    } finally {
      setBusyUserId(null);
    }
  };

  const GridHeader = ({ title, route, count }: { title: string; route: string; count?: number }) => (
    <div className="flex justify-between items-center mb-4 px-2">
      <div className="flex items-center gap-2">
        <h2 className={`text-lg font-bold ${isDark ? 'text-white' : 'text-gray-800'}`}>{title}</h2>
        {count !== undefined && !loading && (
          <span className={`text-sm font-medium px-2 py-0.5 rounded-full ${isDark ? 'bg-gray-700 text-gray-300' : 'bg-gray-100 text-gray-500'}`}>
            {count}
          </span>
        )}
      </div>
      <button
        onClick={() => navigate(route)}
        className="text-blue-600 text-sm font-medium hover:underline p-1"
      >
        Xem tất cả
      </button>
    </div>
  );

  const SkeletonCards = ({ n }: { n: number }) => (
    <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 sm:gap-4">
      {Array.from({ length: n }).map((_, i) => (
        <div key={i} className={`p-4 rounded-2xl border animate-pulse ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-100'}`}>
          <div className={`w-16 h-16 rounded-full mx-auto mb-3 ${isDark ? 'bg-gray-700' : 'bg-gray-200'}`} />
          <div className={`h-3 w-3/4 rounded mx-auto mb-2 ${isDark ? 'bg-gray-700' : 'bg-gray-200'}`} />
          <div className={`h-8 rounded-xl mt-3 ${isDark ? 'bg-gray-700' : 'bg-gray-200'}`} />
        </div>
      ))}
    </div>
  );

  return (
    <div className={`w-full max-w-6xl mx-auto p-4 sm:p-6 space-y-10 transition-colors duration-300 ${isDark ? 'text-white' : 'text-gray-900'}`}>
      {/* Search Friends Bar */}
      <section className={`p-4 sm:p-5 rounded-2xl border shadow-sm ${isDark ? 'bg-gray-900 border-gray-800' : 'bg-white border-gray-200'}`}>
        <h2 className="text-base sm:text-lg font-bold mb-3">Tìm bạn bè để kết bạn & nhắn tin</h2>
        <form onSubmit={handleSearchSubmit} className="flex flex-col sm:flex-row gap-2.5">
          <div
            className={`flex-1 flex items-center gap-2 px-3.5 py-2.5 rounded-xl border ${
              isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-gray-50 border-gray-200 text-gray-900'
            }`}
          >
            <Search size={18} className="text-gray-400 shrink-0" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm theo tên, @username hoặc email..."
              className="flex-1 bg-transparent outline-none text-sm"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSearchResults([]);
                  setHasSearched(false);
                }}
                className="text-gray-400 hover:text-gray-600 p-1"
              >
                <X size={16} />
              </button>
            )}
          </div>
          <button
            type="submit"
            disabled={searching}
            className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold flex items-center justify-center gap-2 disabled:opacity-60"
          >
            {searching ? <Loader2 size={16} className="animate-spin" /> : <Search size={16} />}
            Tìm bạn
          </button>
        </form>

        {hasSearched && (
          <div className="mt-4 pt-4 border-t border-inherit">
            {searching ? (
              <div className="py-6 flex justify-center text-gray-400">
                <Loader2 size={20} className="animate-spin" />
              </div>
            ) : searchResults.length === 0 ? (
              <p className="text-sm text-gray-500">Không tìm thấy người dùng nào.</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {searchResults.map((u) => {
                  const name = u.displayName || u.username;
                  const isBusy = busyUserId === u.id;
                  return (
                    <div
                      key={u.id}
                      className={`p-3 rounded-xl border flex items-center gap-3 ${
                        isDark ? 'bg-gray-800/60 border-gray-700' : 'bg-gray-50 border-gray-200'
                      }`}
                    >
                      <div
                        onClick={() => navigate(`/Profile/${u.id}`)}
                        className="w-11 h-11 rounded-full overflow-hidden shrink-0 cursor-pointer bg-gray-200"
                      >
                        {u.avatarUrl ? (
                          <img src={u.avatarUrl} alt={name} className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white font-bold">
                            {name.charAt(0).toUpperCase()}
                          </div>
                        )}
                      </div>
                      <div onClick={() => navigate(`/Profile/${u.id}`)} className="flex-1 min-w-0 cursor-pointer">
                        <p className="font-bold text-sm truncate hover:underline">{name}</p>
                        <p className="text-xs text-gray-400 truncate">@{u.username}</p>
                      </div>
                      <div className="shrink-0 flex items-center gap-1">
                        {u.friendshipStatus === 'NONE' && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleSearchAction(u, 'send')}
                            className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1"
                          >
                            <UserPlus size={13} /> Kết bạn
                          </button>
                        )}
                        {u.friendshipStatus === 'REQUEST_SENT' && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleSearchAction(u, 'cancel')}
                            className="px-3 py-1.5 rounded-lg bg-gray-200 text-gray-700 hover:bg-gray-300 text-xs font-bold flex items-center gap-1"
                          >
                            <Clock size={13} /> Hủy
                          </button>
                        )}
                        {u.friendshipStatus === 'REQUEST_RECEIVED' && (
                          <>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => void handleSearchAction(u, 'accept')}
                              className="px-2.5 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-bold flex items-center gap-1"
                            >
                              <UserCheck size={13} /> Chấp nhận
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => void handleSearchAction(u, 'reject')}
                              className="p-1.5 rounded-lg bg-gray-200 text-gray-700"
                              title="Từ chối"
                            >
                              <UserX size={13} />
                            </button>
                          </>
                        )}
                        {u.friendshipStatus === 'FRIEND' && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleSearchAction(u, 'chat')}
                            className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1"
                          >
                            <MessageCircle size={13} /> Nhắn tin
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </section>

      {/* 1. Lời mời kết bạn */}
      <section>
        <GridHeader title="Lời mời kết bạn" route="/friends/requests" count={requestsList.length} />
        {loading ? (
          <SkeletonCards n={2} />
        ) : requestsList.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 sm:gap-4">
            {requestsList.slice(0, 5).map((f) => (
              <FriendCard
                key={f.userId ?? f.id}
                id={f.userId ?? f.id}
                name={f.name}
                avatar={f.avatar}
                type="request"
                onAction={loadAll}
              />
            ))}
          </div>
        ) : (
          <p className={`px-2 text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
            Không có lời mời kết bạn nào.
          </p>
        )}
      </section>

      {/* 2. Bạn bè */}
      <section>
        <GridHeader title="Bạn bè" route="/friends/list" count={friendsList.length} />
        {loading ? (
          <SkeletonCards n={4} />
        ) : friendsList.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 sm:gap-4">
            {friendsList.slice(0, 5).map((f) => (
              <FriendCard
                key={f.userId ?? f.id}
                id={f.userId ?? f.id}
                name={f.name}
                avatar={f.avatar}
                type="friend"
                onAction={loadAll}
              />
            ))}
          </div>
        ) : (
          <p className={`px-2 text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
            Bạn chưa có bạn bè nào.
          </p>
        )}
      </section>

      {/* 3. Người bạn có thể biết */}
      <section>
        <GridHeader title="Những người bạn có thể biết" route="/friends/suggest" count={suggestList.length} />
        {loading ? (
          <SkeletonCards n={5} />
        ) : suggestList.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 sm:gap-4">
            {suggestList.slice(0, 5).map((f) => (
              <FriendCard
                key={f.userId ?? f.id}
                id={f.userId ?? f.id}
                name={f.name}
                avatar={f.avatar}
                type="suggest"
                mutualFriends={f.mutualFriends}
                onAction={loadAll}
              />
            ))}
          </div>
        ) : (
          <p className={`px-2 text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
            Không có gợi ý nào lúc này.
          </p>
        )}
      </section>
    </div>
  );
};

export default Friends;
