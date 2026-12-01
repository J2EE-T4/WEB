export interface IProfileResponseDto {
  id: string;
  username: string;
  displayName?: string | null;
  email: string;
  avatarUrl?: string | null;
  bio?: string | null;
  dateOfBirth?: string | null;
  gender?: string | null;
  address?: string | null;
  createdAt: string;
  postCount: number;
  followerCount: number;
  followingCount: number;
  following: boolean;
}

export interface IUpdateProfileRequest {
  displayName?: string;
  bio?: string;
  dateOfBirth?: string | null;
  gender?: string;
  address?: string;
}

export interface IChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}
