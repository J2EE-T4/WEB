import { Camera, Edit3, UserCheck, UserPlus } from 'lucide-react';
import { useRef, useState } from 'react';
import EditProfileModal from './EditProfileModal/EditProfileModal';
import type { IProfileResponseDto } from '../../types/Profile';
import { toggleFollow, uploadAvatar } from '../../services/api/profileApi';
import { useAuth } from '../../hooks/useAuth';

interface Props {
  profile?: IProfileResponseDto | null;
  onProfileUpdated?: (profile: IProfileResponseDto) => void;
}

const ProfileHeader = ({ profile, onProfileUpdated }: Props) => {
  const { user: authUser } = useAuth();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [busyFollow, setBusyFollow] = useState(false);
  const [busyAvatar, setBusyAvatar] = useState(false);
  const avatarInputRef = useRef<HTMLInputElement>(null);

  const avatarSrc = profile?.avatarUrl?.trim() ? profile.avatarUrl : undefined;
  const displayName = profile?.displayName || profile?.username || 'Tên của bạn';
  const isOwnProfile = !!profile && !!authUser?.id && profile.id === authUser.id;

  const handleAvatarSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !profile) return;
    try {
      setBusyAvatar(true);
      const { avatarUrl } = await uploadAvatar(file);
      onProfileUpdated?.({ ...profile, avatarUrl });
    } catch {
      // silent
    } finally {
      setBusyAvatar(false);
    }
  };

  const handleToggleFollow = async () => {
    if (!profile || busyFollow) return;
    try {
      setBusyFollow(true);
      const { isFollowing } = await toggleFollow(profile.id);
      onProfileUpdated?.({
        ...profile,
        following: isFollowing,
        followerCount: Math.max(0, profile.followerCount + (isFollowing ? 1 : -1)),
      });
    } catch {
      // silent
    } finally {
      setBusyFollow(false);
    }
  };

  return (
    <div className="relative bg-white shadow-sm border-b">
      <div className="h-48 sm:h-64 md:h-80 bg-linear-to-r from-blue-400 to-indigo-500 relative">
        <button className="absolute bottom-2 right-2 sm:bottom-4 sm:right-4 bg-black/50 text-white p-2 rounded-lg flex items-center space-x-2 hover:bg-black/70 transition-all active:scale-95">
          <Camera size={18} />
          <span className="hidden sm:inline text-sm">Chỉnh sửa ảnh bìa</span>
        </button>
      </div>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 -mt-12 sm:-mt-16 md:-mt-20 pb-6 relative">
        <div className="flex flex-col md:flex-row md:items-end md:space-x-5 items-center text-center md:text-left justify-between">
          <div className="relative inline-block">
            {avatarSrc ? (
              <img
                src={avatarSrc}
                alt={displayName}
                className="h-28 w-28 sm:h-32 sm:w-32 md:h-40 md:w-40 rounded-full border-4 border-white object-cover shadow-md"
              />
            ) : (
              <div className="h-28 w-28 sm:h-32 sm:w-32 md:h-40 md:w-40 rounded-full border-4 border-white bg-gray-200 shadow-md flex items-center justify-center text-3xl font-black text-gray-500">
                {displayName.charAt(0).toUpperCase()}
              </div>
            )}
            {isOwnProfile && (
              <>
                <input
                  ref={avatarInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleAvatarSelected}
                />
                <button
                  type="button"
                  disabled={busyAvatar}
                  onClick={() => avatarInputRef.current?.click()}
                  className="absolute bottom-1 right-1 sm:bottom-2 sm:right-2 bg-gray-200 p-1.5 sm:p-2 rounded-full hover:bg-gray-300 border-2 border-white shadow-sm disabled:opacity-50"
                  aria-label="Chỉnh sửa ảnh đại diện"
                  title="Chỉnh sửa ảnh đại diện"
                >
                  <Camera size={16} />
                </button>
              </>
            )}
          </div>

          <div className="mt-3 md:mt-0 flex-1">
            <h1 className="text-xl sm:text-2xl md:text-3xl font-black text-gray-900 leading-tight">
              {displayName}
            </h1>
            {profile?.username && (
              <p className="text-xs sm:text-sm text-gray-400 font-medium">@{profile.username}</p>
            )}
            <p className="text-gray-500 text-sm sm:text-base font-medium mt-0.5">
              {profile
                ? `${profile.followerCount} người theo dõi • ${profile.followingCount} đang theo dõi • ${profile.postCount} bài viết`
                : 'Đang tải...'}
            </p>
          </div>

          <div className="mt-4 md:mt-0 w-full md:w-auto">
            {profile && !isOwnProfile ? (
              <button
                type="button"
                disabled={busyFollow}
                onClick={handleToggleFollow}
                className={`w-full md:w-auto flex items-center justify-center space-x-2 px-6 py-2.5 rounded-xl font-bold transition active:scale-95 disabled:opacity-60 ${
                  profile.following
                    ? 'bg-gray-200 text-gray-800 hover:bg-gray-300'
                    : 'bg-blue-600 text-white hover:bg-blue-700'
                }`}
              >
                {profile.following ? <UserCheck size={18} /> : <UserPlus size={18} />}
                <span className="text-sm">{profile.following ? 'Đang theo dõi' : 'Theo dõi'}</span>
              </button>
            ) : (
              <button
                type="button"
                className="w-full md:w-auto flex items-center justify-center space-x-2 bg-gray-200 px-6 py-2.5 rounded-xl font-bold hover:bg-gray-300 transition active:scale-95"
                onClick={() => setIsModalOpen(true)}
                disabled={!profile}
              >
                <Edit3 size={18} />
                <span className="text-sm">Chỉnh sửa trang cá nhân</span>
              </button>
            )}
          </div>

          {isModalOpen && profile && (
            <EditProfileModal
              initialData={profile}
              onSaved={onProfileUpdated}
              onClose={() => setIsModalOpen(false)}
            />
          )}
        </div>
      </div>
    </div>
  );
};

export default ProfileHeader;
