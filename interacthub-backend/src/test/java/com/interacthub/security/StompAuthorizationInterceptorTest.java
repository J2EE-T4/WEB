package com.interacthub.security;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.interacthub.service.ChatService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.messaging.Message;
import org.springframework.messaging.simp.stomp.StompCommand;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.messaging.support.MessageBuilder;
import org.springframework.security.access.AccessDeniedException;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.List;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class StompAuthorizationInterceptorTest {
    private final JwtTokenProvider tokens = mock(JwtTokenProvider.class);
    private final TokenBlacklistService blacklist = mock(TokenBlacklistService.class);
    private final CustomUserDetailsService users = mock(CustomUserDetailsService.class);
    private final ChatService chat = mock(ChatService.class);
    private final StompAuthorizationInterceptor interceptor = new StompAuthorizationInterceptor(tokens, blacklist, users, chat, new ObjectMapper());

    @BeforeEach void setup() {
        when(tokens.validateToken("valid")).thenReturn(true);
        when(tokens.getUserIdFromToken("valid")).thenReturn("uuid-a");
        when(users.loadUserById("uuid-a")).thenReturn(new CustomUserDetails("uuid-a", "different-username", "a@example.test", "unused", List.of()));
    }
    private Message<byte[]> message(StompHeaderAccessor accessor, String body) {
        return MessageBuilder.createMessage(body.getBytes(StandardCharsets.UTF_8), accessor.getMessageHeaders());
    }
    private StompHeaderAccessor connected() {
        var a = StompHeaderAccessor.create(StompCommand.CONNECT);
        a.setSessionAttributes(new HashMap<>());
        a.setNativeHeader("Authorization", "Bearer valid");
        a.setLeaveMutable(true);
        interceptor.preSend(message(a, ""), null);
        return a;
    }
    private StompHeaderAccessor frame(StompHeaderAccessor connected, StompCommand command, String destination) {
        var a = StompHeaderAccessor.create(command);
        a.setUser(connected.getUser()); a.setSessionAttributes(connected.getSessionAttributes());
        a.setDestination(destination); a.setLeaveMutable(true); return a;
    }
    @Test void rejectsMissingInvalidAndRevokedJwt() {
        var a = StompHeaderAccessor.create(StompCommand.CONNECT);
        a.setLeaveMutable(true);
        assertThrows(AccessDeniedException.class, () -> interceptor.preSend(message(a, ""), null));
        a.setNativeHeader("Authorization", "Bearer invalid");
        assertThrows(AccessDeniedException.class, () -> interceptor.preSend(message(a, ""), null));
        when(blacklist.isBlacklisted("valid")).thenReturn(true);
        assertThrows(AccessDeniedException.class, this::connected);
    }
    @Test void personalQueueUsesDatabaseIdInsteadOfUsername() {
        var a = connected(); assertEquals("uuid-a", a.getUser().getName());
        assertDoesNotThrow(() -> interceptor.preSend(message(frame(a, StompCommand.SUBSCRIBE, "/user/queue/messages"), ""), null));
    }
    @Test void rejectsOutsiderSubscriptionAndBrokerSpoofing() {
        var a = connected();
        assertThrows(AccessDeniedException.class, () -> interceptor.preSend(message(frame(a, StompCommand.SUBSCRIBE, "/topic/conversation/private"), ""), null));
        assertThrows(AccessDeniedException.class, () -> interceptor.preSend(message(frame(a, StompCommand.SEND, "/topic/conversation/private"), "{}"), null));
        assertThrows(AccessDeniedException.class, () -> interceptor.preSend(message(frame(a, StompCommand.SUBSCRIBE, "/queue/messages"), ""), null));
    }
    @Test void membershipRequiredForTypingAndRead() {
        var a = connected();
        assertThrows(AccessDeniedException.class, () -> interceptor.preSend(message(frame(a, StompCommand.SEND, "/app/chat.typing"), "{\"conversationId\":\"private\"}"), null));
        when(chat.userHasAccess("mine", "uuid-a")).thenReturn(true);
        assertDoesNotThrow(() -> interceptor.preSend(message(frame(a, StompCommand.SEND, "/app/chat.read"), "{\"conversationId\":\"mine\"}"), null));
    }
    @Test void rejectsFramesWhenAlreadyConnectedTokenIsRevokedOrExpired() {
        var a = connected();
        when(blacklist.isBlacklisted("valid")).thenReturn(true);
        assertThrows(AccessDeniedException.class, () -> interceptor.preSend(message(frame(a, StompCommand.SUBSCRIBE, "/user/queue/notifications"), ""), null));
        when(blacklist.isBlacklisted("valid")).thenReturn(false);
        when(tokens.validateToken("valid")).thenReturn(false);
        assertThrows(AccessDeniedException.class, () -> interceptor.preSend(message(frame(a, StompCommand.SEND, "/app/chat.send"), "{}"), null));
    }
}
