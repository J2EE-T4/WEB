export interface IFriend {
  id?: string;
  userId?: string;
  name: string;
  avatar: string;
  type: 'friend' | 'request' | 'suggest';
  mutualFriends?: number;
}

export type FriendshipStatusType =
  | 'NONE'
  | 'FRIEND'
  | 'REQUEST_SENT'
  | 'REQUEST_RECEIVED'
  | 'SELF';

export interface IUserSearchResult {
  id: string;
  username: string;
  displayName?: string | null;
  avatarUrl?: string | null;
  bio?: string | null;
  friendshipStatus: FriendshipStatusType;
}
