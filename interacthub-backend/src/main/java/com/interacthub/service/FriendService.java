package com.interacthub.service;

import com.interacthub.dto.friend.FriendDto;
import com.interacthub.dto.friend.UserSearchResultDto;
import com.interacthub.entity.*;
import com.interacthub.entity.enums.*;
import com.interacthub.exception.*;
import com.interacthub.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.*;
import java.util.*;

@Service
@RequiredArgsConstructor
public class FriendService {
    private final FriendshipRepository friendshipRepository;
    private final UserRepository userRepository;
    private final NotificationService notificationService;

    @Transactional
    public void sendFriendRequest(String senderId, String receiverId) {
        if (senderId.equals(receiverId)) throw new BadRequestException("Cannot send request to yourself");
        if (friendshipRepository.existsBetweenUsers(senderId, receiverId)) throw new BadRequestException("Request already exists");
        User sender = userRepository.findById(senderId).orElseThrow(() -> new ResourceNotFoundException("User", "id", senderId));
        User receiver = userRepository.findById(receiverId).orElseThrow(() -> new ResourceNotFoundException("User", "id", receiverId));
        Friendship f = Friendship.builder()
            .id(new FriendshipId(senderId, receiverId))
            .sender(sender)
            .receiver(receiver)
            .status(FriendshipStatus.PENDING)
            .createdAt(LocalDateTime.now(ZoneOffset.UTC))
            .build();
        friendshipRepository.save(f);
        notificationService.createNotification(
            receiverId,
            senderId,
            NotificationType.FRIEND_REQUEST,
            null,
            (sender.getDisplayName() != null ? sender.getDisplayName() : sender.getUsername()) + " đã gửi lời mời kết bạn"
        );
    }

    @Transactional
    public void acceptFriendRequest(String receiverId, String senderId) {
        FriendshipId id = new FriendshipId(senderId, receiverId);
        Friendship f = friendshipRepository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Friend request not found"));
        if (f.getStatus() != FriendshipStatus.PENDING) throw new BadRequestException("Request is not pending");
        f.setStatus(FriendshipStatus.ACCEPTED);
        friendshipRepository.save(f);
        User accepter = f.getReceiver();
        String accepterName = accepter.getDisplayName() != null ? accepter.getDisplayName() : accepter.getUsername();
        notificationService.createNotification(
            senderId,
            receiverId,
            NotificationType.ACCEPT_REQUEST,
            null,
            accepterName + " đã chấp nhận lời mời kết bạn"
        );
    }

    @Transactional
    public void rejectFriendRequest(String receiverId, String senderId) {
        FriendshipId id = new FriendshipId(senderId, receiverId);
        Friendship f = friendshipRepository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Friend request not found"));
        friendshipRepository.delete(f);
    }

    @Transactional
    public void cancelFriendRequest(String senderId, String receiverId) {
        FriendshipId id = new FriendshipId(senderId, receiverId);
        Friendship f = friendshipRepository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Friend request not found"));
        if (f.getStatus() != FriendshipStatus.PENDING) throw new BadRequestException("Request is not pending");
        friendshipRepository.delete(f);
    }

    @Transactional
    public void unfriend(String userId, String otherUserId) {
        FriendshipId id1 = new FriendshipId(userId, otherUserId);
        FriendshipId id2 = new FriendshipId(otherUserId, userId);
        Optional<Friendship> f = friendshipRepository.findById(id1);
        if (f.isEmpty()) f = friendshipRepository.findById(id2);
        f.ifPresent(friendshipRepository::delete);
    }

    public List<FriendDto> getFriends(String userId) {
        return friendshipRepository.findAcceptedFriendships(userId).stream()
            .map(f -> {
                User other = f.getId().getSenderId().equals(userId) ? f.getReceiver() : f.getSender();
                return new FriendDto(other.getId(), other.getUsername(), other.getDisplayName(), other.getAvatarUrl());
            })
            .toList();
    }

    public List<FriendDto> getPendingRequests(String userId) {
        return friendshipRepository.findPendingRequestsReceived(userId).stream()
            .map(f -> {
                User s = f.getSender();
                return new FriendDto(s.getId(), s.getUsername(), s.getDisplayName(), s.getAvatarUrl());
            })
            .toList();
    }

    /**
     * Gợi ý những người dùng chưa có quan hệ bạn bè hoặc lời mời đang chờ với user hiện tại.
     */
    public List<FriendDto> getSuggestions(String userId, int limit) {
        Set<String> excludedIds = new HashSet<>();
        excludedIds.add(userId);
        for (Friendship f : friendshipRepository.findAllByUserId(userId)) {
            excludedIds.add(f.getId().getSenderId());
            excludedIds.add(f.getId().getReceiverId());
        }

        return userRepository.findOtherUsers(userId, PageRequest.of(0, Math.max(limit * 3, 30))).stream()
            .filter(u -> !excludedIds.contains(u.getId()))
            .limit(limit)
            .map(u -> new FriendDto(u.getId(), u.getUsername(), u.getDisplayName(), u.getAvatarUrl()))
            .toList();
    }

    /**
     * Tìm kiếm người dùng theo username, displayName hoặc email kèm trạng thái kết bạn.
     */
    public List<UserSearchResultDto> searchUsers(String currentUserId, String query, int limit) {
        String trimmed = query != null ? query.trim() : "";
        if (trimmed.isEmpty()) {
            return List.of();
        }

        Map<String, String> statusMap = buildStatusMap(currentUserId);
        List<User> users = userRepository.searchUsers(currentUserId, trimmed, PageRequest.of(0, limit));

        return users.stream()
            .map(u -> new UserSearchResultDto(
                u.getId(),
                u.getUsername(),
                u.getDisplayName(),
                u.getAvatarUrl(),
                u.getBio(),
                statusMap.getOrDefault(u.getId(), "NONE")
            ))
            .toList();
    }

    public String getFriendshipStatus(String currentUserId, String otherUserId) {
        if (currentUserId.equals(otherUserId)) return "SELF";
        return friendshipRepository.findBetweenUsers(currentUserId, otherUserId)
            .map(f -> resolveStatus(currentUserId, f))
            .orElse("NONE");
    }

    private Map<String, String> buildStatusMap(String currentUserId) {
        Map<String, String> map = new HashMap<>();
        for (Friendship f : friendshipRepository.findAllByUserId(currentUserId)) {
            String otherId = f.getId().getSenderId().equals(currentUserId)
                ? f.getId().getReceiverId()
                : f.getId().getSenderId();
            map.put(otherId, resolveStatus(currentUserId, f));
        }
        return map;
    }

    private String resolveStatus(String currentUserId, Friendship f) {
        if (f.getStatus() == FriendshipStatus.ACCEPTED) {
            return "FRIEND";
        }
        if (f.getStatus() == FriendshipStatus.PENDING) {
            return f.getId().getSenderId().equals(currentUserId) ? "REQUEST_SENT" : "REQUEST_RECEIVED";
        }
        return "NONE";
    }
}
