package com.interacthub.config;

import com.interacthub.service.NotificationService;
import com.interacthub.entity.enums.NotificationType;
import org.junit.jupiter.api.Test;
import org.springframework.data.redis.connection.stream.MapRecord;
import org.springframework.data.redis.connection.stream.RecordId;
import org.springframework.data.redis.core.StreamOperations;
import org.springframework.data.redis.core.StringRedisTemplate;
import java.util.Map;
import org.springframework.data.redis.RedisSystemException;
import org.springframework.test.util.ReflectionTestUtils;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class NotificationStreamListenerTest {
    @Test void existingGroupIsAcceptedOnRestartEvenWhenRedisWrapsBusyGroup() {
        var redis = mock(StringRedisTemplate.class);
        StreamOperations<String, Object, Object> streams = mock(StreamOperations.class);
        when(redis.opsForStream()).thenReturn(streams);
        when(streams.createGroup(any(), any(), any())).thenThrow(new RedisSystemException("Error in execution", new IllegalStateException("BUSYGROUP Consumer Group name already exists")));
        var config = new RedisStreamConfig(mock(NotificationService.class), redis);
        assertDoesNotThrow(() -> ReflectionTestUtils.invokeMethod(config, "ensureConsumerGroup"));
    }

    @Test void acknowledgesOnlyAfterSuccessfulPersistence() {
        var service = mock(NotificationService.class);
        var redis = mock(StringRedisTemplate.class);
        StreamOperations<String, Object, Object> streams = mock(StreamOperations.class);
        when(redis.opsForStream()).thenReturn(streams);
        var listener = new RedisStreamConfig.NotificationStreamListener(service, redis, "stream", "group");
        var record = MapRecord.create("stream", Map.of("toUserId", "alice", "senderId", "bob", "postId", "post", "notificationType", "LIKE"))
            .withId(RecordId.of("1-0"));
        listener.onMessage(record);
        var order = inOrder(service, streams);
        order.verify(service).createStreamNotification("stream:1-0", "alice", "bob", NotificationType.LIKE, "post", "Someone liked your post");
        order.verify(streams).acknowledge("stream", "group", RecordId.of("1-0"));
    }

    @Test void persistenceFailureRemainsPendingForRetry() {
        var service = mock(NotificationService.class);
        var redis = mock(StringRedisTemplate.class);
        doThrow(new IllegalStateException("Simulated DB failure")).when(service).createStreamNotification(anyString(), anyString(), anyString(), any(), anyString(), anyString());
        var listener = new RedisStreamConfig.NotificationStreamListener(service, redis, "stream", "group");
        var record = MapRecord.create("stream", Map.of("toUserId", "alice", "senderId", "bob", "postId", "post", "notificationType", "LIKE"))
            .withId(RecordId.of("2-0"));
        listener.onMessage(record);
        verifyNoInteractions(redis);
    }
}
