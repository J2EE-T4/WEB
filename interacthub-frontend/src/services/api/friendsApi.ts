import api from "./index";
import type { IFriend } from "../../types/Friends";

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

export const getSuggestions = async () => {
  try {
    const res = await api.get<BackendFriendDto[]>(`/friends/suggestions`);
    return {
      ...res,
      data: (res.data ?? []).map((dto) => mapFriendDto(dto, "suggest")),
    };
  } catch {
    return { data: [] as IFriend[] };
  }
};
