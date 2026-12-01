SELECT json_build_object(
  'users', (SELECT count(*) FROM users),
  'posts', (SELECT count(*) FROM posts),
  'media', (SELECT count(*) FROM post_medias),
  'comments', (SELECT count(*) FROM comments),
  'likes', (SELECT count(*) FROM likes),
  'friendships', (SELECT count(*) FROM friendships),
  'conversations', (SELECT count(*) FROM conversations),
  'messages', (SELECT count(*) FROM messages),
  'notifications', (SELECT count(*) FROM notifications),
  'reports', (SELECT count(*) FROM post_reports)
);
