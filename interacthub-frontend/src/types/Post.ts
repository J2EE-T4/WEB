export interface IUserResponseDto {
  id: string;
  username: string;
  displayName?: string | null;
  avatarUrl?: string | null;
}

export interface IPostMediaDto {
  id: string;
  url: string;
  mediaType: string;
}

export interface IPostResponseDto {
  id: string;
  content: string;
  createdAt: string;
  author?: IUserResponseDto | null;
  medias: IPostMediaDto[];
  likeCount: number;
  commentCount: number;
  repostCount: number;
  liked: boolean;
  parentPost?: IPostResponseDto | null;
}

export interface ICommentResponseDto {
  id: string;
  content: string;
  createdAt: string;
  author?: IUserResponseDto | null;
  replies?: ICommentResponseDto[];
}

export interface IPostDetailResponseDto extends IPostResponseDto {
  comments: ICommentResponseDto[];
}

export interface IStoryResponseDto {
  id: string;
  author?: IUserResponseDto | null;
  mediaUrl?: string | null;
  mediaType?: string | null;
  caption?: string | null;
  createdAt: string;
  expiresAt?: string | null;
}

export interface IPost {
  id: string;
  authorId?: string;
  authorName: string;
  authorAvatar: string;
  createdAt: string;
  content: string;
  mediaUrl?: string;
  sharedPost?: IPost;
  likesCount: number;
  commentsCount: number;
  sharesCount: number;
  isLiked?: boolean;
}
