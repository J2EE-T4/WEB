package com.interacthub.repository;

import com.interacthub.entity.User;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface UserRepository extends JpaRepository<User, String> {
    Optional<User> findByEmail(String email);
    Optional<User> findByUsername(String username);
    boolean existsByEmail(String email);
    boolean existsByUsername(String username);

    @Query("""
        SELECT u FROM User u
        WHERE u.id <> :currentUserId
          AND (
            LOWER(u.username) LIKE LOWER(CONCAT('%', :query, '%'))
            OR LOWER(COALESCE(u.displayName, '')) LIKE LOWER(CONCAT('%', :query, '%'))
            OR LOWER(u.email) LIKE LOWER(CONCAT('%', :query, '%'))
          )
        ORDER BY u.displayName ASC, u.username ASC
        """)
    List<User> searchUsers(@Param("currentUserId") String currentUserId,
                           @Param("query") String query,
                           Pageable pageable);

    @Query("SELECT u FROM User u WHERE u.id <> :currentUserId ORDER BY u.createdAt DESC")
    List<User> findOtherUsers(@Param("currentUserId") String currentUserId, Pageable pageable);
}
