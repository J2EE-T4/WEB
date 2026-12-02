package com.interacthub.security;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.interacthub.service.ChatService;
import lombok.RequiredArgsConstructor;
import org.springframework.messaging.Message;
import org.springframework.messaging.MessageChannel;
import org.springframework.messaging.simp.stomp.StompCommand;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.messaging.support.ChannelInterceptor;
import org.springframework.messaging.support.MessageHeaderAccessor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.stereotype.Component;

import java.util.Set;
import java.util.regex.Pattern;

/** Authenticate STOMP itself and authorize every application/broker destination. */
@Component
@RequiredArgsConstructor
public class StompAuthorizationInterceptor implements ChannelInterceptor {
    private static final String SESSION_TOKEN = StompAuthorizationInterceptor.class.getName() + ".token";
    private static final Set<String> PRIVATE_QUEUES = Set.of("/user/queue/messages", "/user/queue/notifications");
    private static final Set<String> SEND_DESTINATIONS = Set.of("/app/chat.send", "/app/chat.typing", "/app/chat.stopTyping", "/app/chat.read");
    private static final Pattern CONVERSATION_TOPIC = Pattern.compile("^/topic/conversation/([a-zA-Z0-9-]+)(?:/(?:typing|read))?$");
    private final JwtTokenProvider tokens;
    private final TokenBlacklistService blacklist;
    private final CustomUserDetailsService users;
    private final ChatService chat;
    private final ObjectMapper json;

    @Override
    public Message<?> preSend(Message<?> message, MessageChannel channel) {
        var accessor = MessageHeaderAccessor.getAccessor(message, StompHeaderAccessor.class);
        if (accessor == null || accessor.getCommand() == null) return message;
        var command = accessor.getCommand();
        if (command == StompCommand.DISCONNECT || command == StompCommand.UNSUBSCRIBE) return message;
        if (command == StompCommand.CONNECT) {
            var header = accessor.getFirstNativeHeader("Authorization");
            if (header == null || !header.startsWith("Bearer ")) throw denied();
            var token = header.substring(7);
            requireValidToken(token);
            var user = users.loadUserById(tokens.getUserIdFromToken(token));
            // Spring's user destinations resolve Principal.getName(). Use the DB
            // UUID here while preserving CustomUserDetails for existing handlers.
            var auth = new UsernamePasswordAuthenticationToken(user, null, user.getAuthorities()) {
                @Override public String getName() { return ((CustomUserDetails) getPrincipal()).getId(); }
            };
            accessor.setUser(auth);
            if (accessor.getSessionAttributes() == null) throw denied();
            accessor.getSessionAttributes().put(SESSION_TOKEN, token);
            return message;
        }
        if (!(accessor.getUser() instanceof UsernamePasswordAuthenticationToken auth)
                || !(auth.getPrincipal() instanceof CustomUserDetails user)) throw denied();
        var attributes = accessor.getSessionAttributes();
        requireValidToken(attributes == null ? null : (String) attributes.get(SESSION_TOKEN));
        var destination = accessor.getDestination();
        if (command == StompCommand.SUBSCRIBE) {
            if (PRIVATE_QUEUES.contains(destination)) return message;
            var match = CONVERSATION_TOPIC.matcher(destination == null ? "" : destination);
            if (!match.matches()) throw denied();
            requireMember(match.group(1), user.getId());
        } else if (command == StompCommand.SEND) {
            if (!SEND_DESTINATIONS.contains(destination)) throw denied();
            if (!"/app/chat.send".equals(destination)) {
                try {
                    var body = json.readTree((byte[]) message.getPayload());
                    requireMember(body.path("conversationId").asText(), user.getId());
                } catch (AccessDeniedException e) { throw e; }
                catch (Exception e) { throw denied(); }
            }
        } else {
            throw denied();
        }
        return message;
    }

    private void requireValidToken(String token) {
        if (token == null || blacklist.isBlacklisted(token) || !tokens.validateToken(token)) throw denied();
    }

    private void requireMember(String conversationId, String userId) {
        try { if (!chat.userHasAccess(conversationId, userId)) throw denied(); }
        catch (RuntimeException e) { throw denied(); }
    }

    private static AccessDeniedException denied() {
        // Do not include headers, payloads or credentials in errors.
        return new AccessDeniedException("STOMP access denied");
    }
}
