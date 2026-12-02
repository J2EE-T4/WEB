import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { UserPlus, UserX, UserMinus, Loader2, MessageCircle, Clock } from 'lucide-react';
import {
  sendFriendRequest,
  acceptFriendRequest,
  rejectFriendRequest,
  cancelFriendRequest,
  unfriend,
} from '../../services/api/friendsApi';
import { useChat } from '../../context/ChatContext';

interface FriendCardProps {
  id?: string;
  name: string;
  avatar: string;
  type: 'friend' | 'request' | 'suggest';
  mutualFriends?: number;
  onAction?: () => void | Promise<void>;
}

const FriendCard = ({ id, name, avatar, type, mutualFriends, onAction }: FriendCardProps) => {
  const navigate = useNavigate();
  const { openChatWithUser } = useChat();
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [requestSent, setRequestSent] = useState(false);

  const run = async (apiCall: () => Promise<unknown>, hideOnSuccess = true) => {
    if (busy || !id) return;
    setBusy(true);
    try {
      await apiCall();
      if (hideOnSuccess) setDone(true);
      onAction?.();
    } catch (e) {
      console.error('FriendCard action error:', e);
    } finally {
      setBusy(false);
    }
  };

  const handleAccept = () => run(() => acceptFriendRequest(id!), true);
  const handleReject = () => run(() => rejectFriendRequest(id!), true);
  const handleAdd = async () => {
    if (busy || !id) return;
    setBusy(true);
    try {
      await sendFriendRequest(id);
      setRequestSent(true);
    } catch (e) {
      console.error('Send friend request error:', e);
    } finally {
      setBusy(false);
    }
  };
  const handleCancel = async () => {
    if (busy || !id) return;
    setBusy(true);
    try {
      await cancelFriendRequest(id);
      setRequestSent(false);
    } catch (e) {
      console.error('Cancel friend request error:', e);
    } finally {
      setBusy(false);
    }
  };
  const handleUnfriend = () => run(() => unfriend(id!), true);

  const handleMessage = async () => {
    if (busy || !id) return;
    setBusy(true);
    try {
      const ok = await openChatWithUser(id);
      if (ok) navigate('/chat');
    } finally {
      setBusy(false);
    }
  };

  const openProfile = () => {
    if (id) navigate(`/Profile/${id}`);
  };

  if (done) return null;

  return (
    <div className="bg-white p-3 sm:p-4 rounded-2xl border border-gray-100 shadow-sm flex flex-col items-center text-center group hover:shadow-md transition-all">
      <div className="relative mb-3 cursor-pointer" onClick={openProfile}>
        {avatar.trim() ? (
          <img
            src={avatar}
            className="w-16 h-16 sm:w-20 sm:h-20 rounded-full object-cover border-2 border-blue-100 group-hover:border-blue-500 transition-colors"
            alt={name}
          />
        ) : (
          <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 border-2 border-blue-100 flex items-center justify-center text-white text-xl font-black">
            {name.charAt(0).toUpperCase()}
          </div>
        )}
      </div>

      <h3
        onClick={openProfile}
        className="font-bold text-xs sm:text-sm text-gray-800 truncate w-full hover:underline cursor-pointer px-1"
      >
        {name}
      </h3>

      {mutualFriends !== undefined && (
        <p className="text-[10px] sm:text-[11px] text-gray-500 mt-1 mb-3">{mutualFriends} bạn chung</p>
      )}

      <div className="flex flex-col gap-1.5 w-full mt-auto pt-3">
        {type === 'suggest' &&
          (requestSent ? (
            <button
              onClick={() => void handleCancel()}
              disabled={busy}
              className="w-full bg-gray-100 text-gray-700 py-2 rounded-xl text-[11px] sm:text-xs font-bold flex items-center justify-center gap-1 hover:bg-gray-200 transition-all disabled:opacity-60"
            >
              {busy ? <Loader2 size={14} className="animate-spin" /> : <Clock size={14} />}
              Hủy lời mời
            </button>
          ) : (
            <button
              onClick={() => void handleAdd()}
              disabled={busy}
              className="w-full bg-blue-600 text-white py-2 rounded-xl text-[11px] sm:text-xs font-bold flex items-center justify-center gap-1 hover:bg-blue-700 transition-all disabled:opacity-60"
            >
              {busy ? <Loader2 size={14} className="animate-spin" /> : <UserPlus size={14} />}
              Thêm bạn
            </button>
          ))}

        {type === 'request' && (
          <div className="flex flex-col sm:flex-row gap-1.5 w-full">
            <button
              onClick={() => void handleAccept()}
              disabled={busy}
              className="flex-1 bg-blue-600 text-white py-2 rounded-xl text-[11px] sm:text-xs font-bold hover:bg-blue-700 transition-all disabled:opacity-60 flex items-center justify-center gap-1"
            >
              {busy ? <Loader2 size={12} className="animate-spin" /> : null}
              Xác nhận
            </button>
            <button
              onClick={() => void handleReject()}
              disabled={busy}
              className="flex-1 bg-gray-100 text-gray-700 py-2 rounded-xl text-[11px] sm:text-xs font-bold hover:bg-gray-200 transition-all disabled:opacity-60 flex items-center justify-center gap-1"
            >
              {busy ? <Loader2 size={12} className="animate-spin" /> : <UserX size={12} />}
              Xóa
            </button>
          </div>
        )}

        {type === 'friend' && (
          <>
            <button
              onClick={() => void handleMessage()}
              disabled={busy}
              className="w-full bg-blue-600 text-white py-2 rounded-xl text-[11px] sm:text-xs font-bold flex items-center justify-center gap-1 hover:bg-blue-700 transition-all disabled:opacity-60"
            >
              {busy ? <Loader2 size={14} className="animate-spin" /> : <MessageCircle size={14} />}
              Nhắn tin
            </button>
            <button
              onClick={() => void handleUnfriend()}
              disabled={busy}
              className="w-full border border-gray-200 text-gray-600 py-1.5 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1 hover:bg-red-50 hover:text-red-600 hover:border-red-200 transition-all disabled:opacity-60"
            >
              <UserMinus size={13} />
              Hủy kết bạn
            </button>
          </>
        )}
      </div>
    </div>
  );
};

export default FriendCard;
