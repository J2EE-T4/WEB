import { useEffect, useState, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Search as SearchIcon,
  UserPlus,
  UserCheck,
  UserX,
  Clock,
  MessageCircle,
  Users,
  FileText,
  Loader2,
  X,
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { useChat } from '../context/ChatContext';
import {
  acceptFriendRequest,
  cancelFriendRequest,
  rejectFriendRequest,
  searchUsers,
  sendFriendRequest,
} from '../services/api/friendsApi';
import { searchPosts } from '../services/api/postsApi';
import type { IUserSearchResult } from '../types/Friends';
import type { IPost } from '../types/Post';
import PostCard from '../components/Post/PostCard';

type SearchTab = 'all' | 'users' | 'posts';

const Search = () => {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const navigate = useNavigate();
  const { openChatWithUser } = useChat();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialQuery = searchParams.get('q') ?? '';
  const initialTab = (searchParams.get('tab') as SearchTab) || 'all';

  const [query, setQuery] = useState(initialQuery);
  const [activeTab, setActiveTab] = useState<SearchTab>(initialTab);
  const [users, setUsers] = useState<IUserSearchResult[]>([]);
  const [posts, setPosts] = useState<IPost[]>([]);
  const [loading, setLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [busyUserId, setBusyUserId] = useState<string | null>(null);

  const runSearch = useCallback(async (keyword: string) => {
    const trimmed = keyword.trim();
    if (!trimmed) {
      setUsers([]);
      setPosts([]);
      setHasSearched(false);
      return;
    }

    setLoading(true);
    setHasSearched(true);
    try {
      const [foundUsers, foundPosts] = await Promise.all([
        searchUsers(trimmed, 20),
        searchPosts(trimmed, 20),
      ]);
      setUsers(foundUsers);
      setPosts(foundPosts);
    } catch (e) {
      console.error('Search error:', e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const q = searchParams.get('q') ?? '';
    setQuery(q);
    if (q.trim()) {
      void runSearch(q);
    }
  }, [searchParams, runSearch]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) {
      setSearchParams({});
      setUsers([]);
      setPosts([]);
      setHasSearched(false);
      return;
    }
    setSearchParams({ q: trimmed, tab: activeTab });
  };

  const updateUserStatus = (userId: string, status: IUserSearchResult['friendshipStatus']) => {
    setUsers((prev) =>
      prev.map((u) => (u.id === userId ? { ...u, friendshipStatus: status } : u))
    );
  };

  const handleFriendAction = async (
    user: IUserSearchResult,
    action: 'send' | 'cancel' | 'accept' | 'reject'
  ) => {
    if (busyUserId) return;
    setBusyUserId(user.id);
    try {
      if (action === 'send') {
        await sendFriendRequest(user.id);
        updateUserStatus(user.id, 'REQUEST_SENT');
      } else if (action === 'cancel') {
        await cancelFriendRequest(user.id);
        updateUserStatus(user.id, 'NONE');
      } else if (action === 'accept') {
        await acceptFriendRequest(user.id);
        updateUserStatus(user.id, 'FRIEND');
      } else if (action === 'reject') {
        await rejectFriendRequest(user.id);
        updateUserStatus(user.id, 'NONE');
      }
    } catch (err) {
      console.error('Friend action error:', err);
    } finally {
      setBusyUserId(null);
    }
  };

  const handleOpenChat = async (userId: string) => {
    setBusyUserId(userId);
    try {
      const ok = await openChatWithUser(userId);
      if (ok) {
        navigate('/chat');
      }
    } finally {
      setBusyUserId(null);
    }
  };

  const showUsers = activeTab === 'all' || activeTab === 'users';
  const showPosts = activeTab === 'all' || activeTab === 'posts';

  return (
    <div className={`w-full max-w-4xl mx-auto p-4 sm:p-6 space-y-6 ${isDark ? 'text-white' : 'text-gray-900'}`}>
      {/* Search Header */}
      <div className={`p-5 rounded-3xl border shadow-sm ${isDark ? 'bg-gray-900 border-gray-800' : 'bg-white border-gray-200'}`}>
        <h1 className="text-xl sm:text-2xl font-black mb-4 flex items-center gap-2">
          <SearchIcon size={22} className="text-blue-500" />
          Tìm kiếm bạn bè & bài viết
        </h1>

        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3">
          <div
            className={`flex-1 flex items-center gap-2.5 px-4 py-3 rounded-2xl border transition-all focus-within:ring-2 focus-within:ring-blue-500 ${
              isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-gray-50 border-gray-200 text-gray-900'
            }`}
          >
            <SearchIcon size={18} className="text-gray-400 shrink-0" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Nhập tên, @username, email hoặc nội dung bài viết..."
              className="flex-1 bg-transparent outline-none text-sm"
            />
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setSearchParams({});
                  setUsers([]);
                  setPosts([]);
                  setHasSearched(false);
                }}
                className="text-gray-400 hover:text-gray-600 p-1 rounded-full"
                aria-label="Xóa từ khóa"
              >
                <X size={16} />
              </button>
            )}
          </div>
          <button
            type="submit"
            disabled={loading}
            className="px-6 py-3 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm transition-all active:scale-95 disabled:opacity-60 flex items-center justify-center gap-2"
          >
            {loading ? <Loader2 size={16} className="animate-spin" /> : <SearchIcon size={16} />}
            Tìm kiếm
          </button>
        </form>

        {/* Filter Tabs */}
        <div className="flex flex-wrap gap-2 mt-4 pt-4 border-t border-inherit">
          {[
            { id: 'all' as const, label: 'Tất cả', count: users.length + posts.length },
            { id: 'users' as const, label: 'Bạn bè / Người dùng', count: users.length, icon: Users },
            { id: 'posts' as const, label: 'Bài viết', count: posts.length, icon: FileText },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-1.5 rounded-full text-xs sm:text-sm font-bold flex items-center gap-1.5 transition-all ${
                activeTab === tab.id
                  ? 'bg-blue-600 text-white shadow-sm'
                  : isDark
                  ? 'bg-gray-800 text-gray-300 hover:bg-gray-700'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {tab.icon && <tab.icon size={14} />}
              <span>{tab.label}</span>
              {hasSearched && (
                <span className={`px-1.5 py-0.5 rounded-full text-[11px] ${activeTab === tab.id ? 'bg-white/20' : 'bg-black/10'}`}>
                  {tab.count}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Loading */}
      {loading && (
        <div className="py-16 flex flex-col items-center justify-center gap-3 text-gray-400">
          <Loader2 size={28} className="animate-spin text-blue-500" />
          <p className="text-sm">Đang tìm kiếm...</p>
        </div>
      )}

      {/* Empty prompt before searching */}
      {!loading && !hasSearched && (
        <div className={`py-16 text-center rounded-3xl border text-sm ${isDark ? 'bg-gray-900 border-gray-800 text-gray-400' : 'bg-white border-gray-200 text-gray-500'}`}>
          Nhập từ khóa để tìm kiếm người dùng (kết bạn / nhắn tin) hoặc bài viết.
        </div>
      )}

      {/* Results */}
      {!loading && hasSearched && (
        <div className="space-y-8">
          {/* Users Section */}
          {showUsers && (
            <section className="space-y-3">
              <h2 className="text-base font-black flex items-center gap-2 px-1">
                <Users size={18} className="text-blue-500" />
                Người dùng ({users.length})
              </h2>

              {users.length === 0 ? (
                <div className={`p-6 rounded-2xl border text-sm text-center ${isDark ? 'bg-gray-900 border-gray-800 text-gray-400' : 'bg-white border-gray-200 text-gray-500'}`}>
                  Không tìm thấy người dùng nào khớp với "{searchParams.get('q')}".
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {users.map((u) => {
                    const name = u.displayName || u.username;
                    const isBusy = busyUserId === u.id;
                    return (
                      <div
                        key={u.id}
                        className={`p-4 rounded-2xl border flex items-center gap-3 transition-all ${
                          isDark ? 'bg-gray-900 border-gray-800' : 'bg-white border-gray-200 shadow-sm'
                        }`}
                      >
                        <div
                          onClick={() => navigate(`/Profile/${u.id}`)}
                          className="w-12 h-12 rounded-full overflow-hidden bg-gray-200 shrink-0 cursor-pointer"
                        >
                          {u.avatarUrl ? (
                            <img src={u.avatarUrl} alt={name} className="w-full h-full object-cover" />
                          ) : (
                            <div className="w-full h-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white font-bold">
                              {name.charAt(0).toUpperCase()}
                            </div>
                          )}
                        </div>

                        <div
                          onClick={() => navigate(`/Profile/${u.id}`)}
                          className="flex-1 min-w-0 cursor-pointer"
                        >
                          <p className="font-bold text-sm truncate hover:underline">{name}</p>
                          <p className="text-xs text-gray-400 truncate">@{u.username}</p>
                          {u.bio && <p className="text-xs text-gray-500 truncate mt-0.5">{u.bio}</p>}
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {u.friendshipStatus === 'NONE' && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => void handleFriendAction(u, 'send')}
                              className="px-3 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1 disabled:opacity-60"
                            >
                              {isBusy ? <Loader2 size={14} className="animate-spin" /> : <UserPlus size={14} />}
                              Kết bạn
                            </button>
                          )}

                          {u.friendshipStatus === 'REQUEST_SENT' && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => void handleFriendAction(u, 'cancel')}
                              className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1 disabled:opacity-60 ${
                                isDark ? 'bg-gray-800 text-gray-300 hover:bg-gray-700' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                              }`}
                            >
                              {isBusy ? <Loader2 size={14} className="animate-spin" /> : <Clock size={14} />}
                              Hủy lời mời
                            </button>
                          )}

                          {u.friendshipStatus === 'REQUEST_RECEIVED' && (
                            <>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => void handleFriendAction(u, 'accept')}
                                className="px-3 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1 disabled:opacity-60"
                              >
                                <UserCheck size={14} /> Chấp nhận
                              </button>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => void handleFriendAction(u, 'reject')}
                                className={`p-2 rounded-xl text-xs font-bold disabled:opacity-60 ${
                                  isDark ? 'bg-gray-800 text-gray-300 hover:bg-gray-700' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                                }`}
                                title="Từ chối"
                              >
                                <UserX size={14} />
                              </button>
                            </>
                          )}

                          {u.friendshipStatus === 'FRIEND' && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => void handleOpenChat(u.id)}
                              className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1 disabled:opacity-60"
                            >
                              {isBusy ? <Loader2 size={14} className="animate-spin" /> : <MessageCircle size={14} />}
                              Nhắn tin
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {/* Posts Section */}
          {showPosts && (
            <section className="space-y-3">
              <h2 className="text-base font-black flex items-center gap-2 px-1">
                <FileText size={18} className="text-blue-500" />
                Bài viết ({posts.length})
              </h2>

              {posts.length === 0 ? (
                <div className={`p-6 rounded-2xl border text-sm text-center ${isDark ? 'bg-gray-900 border-gray-800 text-gray-400' : 'bg-white border-gray-200 text-gray-500'}`}>
                  Không tìm thấy bài viết nào khớp với "{searchParams.get('q')}".
                </div>
              ) : (
                <div className="space-y-4">
                  {posts.map((post) => (
                    <PostCard
                      key={post.id}
                      post={post}
                      onDeleted={(id) => setPosts((prev) => prev.filter((p) => p.id !== id))}
                    />
                  ))}
                </div>
              )}
            </section>
          )}
        </div>
      )}
    </div>
  );
};

export default Search;
