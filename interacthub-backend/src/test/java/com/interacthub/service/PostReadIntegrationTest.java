package com.interacthub.service;

import com.interacthub.entity.User;
import com.interacthub.dto.media.MediaUploadResultDto;
import com.interacthub.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.data.redis.core.SetOperations;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.mock.web.MockMultipartFile;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.*;

// Real JPA/H2 with OSIV disabled. Redis and Cloudinary are explicitly mocked.
@SpringBootTest(properties = {
    "spring.jpa.open-in-view=false",
    "spring.jpa.properties.hibernate.query.fail_on_pagination_over_collection_fetch=true"
})
class PostReadIntegrationTest {
    @Autowired PostService posts;
    @Autowired CommentService comments;
    @Autowired UserRepository users;
    @MockBean StringRedisTemplate redis;
    @MockBean CloudinaryService cloudinary;
    @MockBean SimpMessagingTemplate messaging;

    @Test void paginatesPostsAndReadsMultipleCollectionsWithoutOpenSessionInView() {
        SetOperations<String, String> sets = mock(SetOperations.class);
        when(redis.opsForSet()).thenReturn(sets);
        when(sets.members(anyString())).thenReturn(Set.of());
        when(cloudinary.uploadFile(any())).thenReturn(new MediaUploadResultDto("https://example.test/demo.png", "IMAGE"));
        var suffix = UUID.randomUUID().toString();
        var user = users.saveAndFlush(User.builder().id(suffix).username(suffix).email(suffix + "@example.test")
            .passwordHash("unused").role("ROLE_USER").build());
        var file = new MockMultipartFile("files", "demo.png", "image/png", new byte[]{1});
        var post = posts.createPost(user.getId(), "Multiple images", List.of(file, file));
        comments.createComment(user.getId(), post.getId(), "Read outside request persistence context");
        var detail = posts.getPostById(post.getId(), user.getId());
        assertEquals(2, detail.getMedias().size());
        assertEquals(1, detail.getComments().size());
        posts.createPost(user.getId(), "Second", null);
        var feed = posts.getFeed(user.getId(), null, 1);
        assertEquals(1, feed.data().size());
        assertTrue(feed.hasMore());
    }
}
