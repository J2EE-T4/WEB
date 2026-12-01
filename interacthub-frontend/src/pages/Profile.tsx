import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import PostCard from '../components/Post/PostCard';
import ProfileHeader from '../components/Profile/ProfileHeader';
import ProfileSidebar from '../components/Profile/ProfileSidebar';
import FriendsGrid from '../components/Profile/FriendsGrid';
import { useTheme } from '../context/ThemeContext';
import type { IProfileResponseDto } from '../types/Profile';
import type { IPost } from '../types/Post';
import { getMyProfile, getUserProfile, getFollowers } from '../services/api/profileApi';
import { getFeed } from '../services/api/postsApi';

const Profile = () => {
  const { theme } = useTheme();
  const { userId } = useParams<{ userId?: string }>();
  const isDark = theme === 'dark';
  const [profile, setProfile] = useState<IProfileResponseDto | null>(null);
  const [followers, setFollowers] = useState<IProfileResponseDto[]>([]);
  const [userPosts, setUserPosts] = useState<IPost[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [, setIsLoading] = useState(true);

  useEffect(() => {
    const loadProfile = async () => {
      try {
        setIsLoading(true);
        console.log('Loading profile with userId:', userId);
        // Nếu có userId trong URL, fetch profile của user đó; ngược lại fetch profile của mình
        const currentProfile = userId ? await getUserProfile(userId) : await getMyProfile();
        console.log('Profile loaded:', currentProfile);
        setProfile(currentProfile);
        const followerList = await getFollowers(currentProfile.id, 1, 10);
        setFollowers(followerList);

        const feed = await getFeed(null, 30);
        setUserPosts(feed.posts.filter(post => post.authorId === currentProfile.id).slice(0, 3));
      } catch (error) {
        console.error('Error loading profile:', error);
        setError(error instanceof Error ? error.message : 'Không tải được profile.');
      } finally {
        setIsLoading(false);
      }
    };

    void loadProfile();
  }, [userId]);

  return (
    <div className={`w-full min-h-screen transition-colors duration-300
      ${isDark ? 'bg-gray-950 text-white' : 'bg-gray-100 text-gray-900'}`}>

      <ProfileHeader profile={profile} onProfileUpdated={setProfile} />

      <div className="max-w-6xl mx-auto w-full px-4 sm:px-6 lg:px-8 mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 self-start">
        {error && (
          <div className="lg:col-span-12 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-bold text-red-600">
            {error}
          </div>
        )}

        <div className="lg:col-span-5 space-y-6 order-2 lg:order-1 md:sticky md:top-20 h-fit">
          <ProfileSidebar profile={profile} />
          <FriendsGrid friends={followers} subtitle={profile ? `${profile.followerCount} người theo dõi` : undefined} />
        </div>

        <div className="lg:col-span-7 space-y-6 order-1 lg:order-2">
          <div className={`p-4 rounded-xl shadow-sm border ${isDark ? 'bg-gray-900 border-gray-800' : 'bg-white border-gray-200'}`}>
            <h2 className="text-xl font-bold">Bài viết</h2>
          </div>

          <div className="space-y-4">
            {userPosts.map(post => (
              <PostCard key={post.id} post={post} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Profile;



