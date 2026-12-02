package com.interacthub.repository;

import com.interacthub.entity.Post;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;
import java.time.LocalDateTime;
import java.util.*;

public interface PostRepository extends JpaRepository<Post, String> {

    @EntityGraph(attributePaths = {"user"})
    Optional<Post> findWithDetailsById(String id);

    @Query("SELECT p FROM Post p JOIN FETCH p.user WHERE p.createdAt < :cursor ORDER BY p.createdAt DESC")
    List<Post> findFeedPosts(@Param("cursor") LocalDateTime cursor, Pageable pageable);

    @Query("SELECT p FROM Post p JOIN FETCH p.user WHERE p.createdAt < :cursor AND p.id NOT IN :blacklistedIds ORDER BY p.createdAt DESC")
    List<Post> findFeedPostsExcluding(@Param("cursor") LocalDateTime cursor, @Param("blacklistedIds") List<String> blacklistedIds, Pageable pageable);

    @Query("""
        SELECT p FROM Post p JOIN FETCH p.user
        WHERE LOWER(p.content) LIKE LOWER(CONCAT('%', :query, '%'))
           OR LOWER(p.user.username) LIKE LOWER(CONCAT('%', :query, '%'))
           OR LOWER(COALESCE(p.user.displayName, '')) LIKE LOWER(CONCAT('%', :query, '%'))
        ORDER BY p.createdAt DESC
        """)
    List<Post> searchPosts(@Param("query") String query, Pageable pageable);

    List<Post> findByUserIdOrderByCreatedAtDesc(String userId);
    long countByUserId(String userId);
}
