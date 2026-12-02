import api from "./index";
import type { FriendshipStatusType, IFriend, IUserSearchResult } from "../../types/Friends";

interface BackendFriendDto {
  id: string;
  username: string;
  displayName?: string | null;
  avatarUrl?: string | null;
}

function mapFriendDto(dto: BackendFriendDto, type: IFriend["type"]): IFriend {
  return {
    id: dto.id,
    userId: dto.id,
    name: dto.displayName || dto.username,
    avatar: dto.avatarUrl ?? "",
    type,
  };
}

export const sendFriendRequest = (userId: string) => {
  return api.post(`/friends/request/${userId}`);
};

export const acceptFriendRequest = (senderId: string) => {
  return api.post(`/friends/accept/${senderId}`);
};

export const rejectFriendRequest = (senderId: string) => {
  return api.post(`/friends/reject/${senderId}`);
};

export const cancelFriendRequest = (userId: string) => {
  return api.post(`/friends/cancel/${userId}`);
};

export const unfriend = (userId: string) => {
  return api.post(`/friends/unfriend/${userId}`);
};

export const getFriends = async () => {
  const res = await api.get<BackendFriendDto[]>(`/friends/list`);
  return {
    ...res,
    data: (res.data ?? []).map((dto) => mapFriendDto(dto, "friend")),
  };
};

export const getFriendRequests = async () => {
  const res = await api.get<BackendFriendDto[]>(`/friends/requests`);
  return {
    ...res,
    data: (res.data ?? []).map((dto) => mapFriendDto(dto, "request")),
  };
};

export const getRequests = getFriendRequests;

export const getSuggestions = async (limit = 20) => {
  const res = await api.get<BackendFriendDto[]>(`/friends/suggestions`, {
    params: { limit },
  });
  return {
    ...res,
    data: (res.data ?? []).map((dto) => mapFriendDto(dto, "suggest")),
  };
};

export const searchUsers = async (q: string, limit = 20): Promise<IUserSearchResult[]> => {
  const trimmed = q.trim();
  if (!trimmed) return [];
  const res = await api.get<IUserSearchResult[]>(`/friends/search`, {
    params: { q: trimmed, limit },
  });
  return res.data ?? [];
};

export const getFriendshipStatus = async (otherUserId: string): Promise<FriendshipStatusType> => {
  const res = await api.get<{ status: FriendshipStatusType }>(`/friends/status/${otherUserId}`);
  return res.data?.status ?? "NONE";
};
