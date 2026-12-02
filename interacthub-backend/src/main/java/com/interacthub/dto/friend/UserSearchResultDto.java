package com.interacthub.dto.friend;

public record UserSearchResultDto(
    String id,
    String username,
    String displayName,
    String avatarUrl,
    String bio,
    String friendshipStatus
) {}
