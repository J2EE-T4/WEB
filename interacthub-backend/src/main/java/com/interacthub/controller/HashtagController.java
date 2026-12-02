package com.interacthub.controller;

import com.interacthub.dto.common.PagedResponse;
import com.interacthub.dto.post.PostResponse;
import com.interacthub.service.HashtagService;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Pattern;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.validation.annotation.Validated;

import java.time.LocalDateTime;
import java.util.List;

@RestController
@RequestMapping("/api/hashtag")
@RequiredArgsConstructor
@Validated
public class HashtagController {
    private final HashtagService hashtagService;

    @GetMapping("/trending")
    public ResponseEntity<List<String>> getTrending(
            @RequestParam(defaultValue = "daily") @Pattern(regexp = "daily|weekly|monthly") String filterType,
            @RequestParam(defaultValue = "10") @Min(1) @Max(50) int take) {
        return ResponseEntity.ok(hashtagService.getTopHashtags(filterType, take));
    }

    @GetMapping("/{hashtag}/posts")
    public ResponseEntity<PagedResponse<PostResponse>> getPostsByHashtag(
            @PathVariable String hashtag,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime lastTimestamp,
            @RequestParam(defaultValue = "10") int take) {
        return ResponseEntity.ok(new PagedResponse<>(List.of(), null, false));
    }
}
