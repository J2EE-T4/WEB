# Khảo sát InteractHub trước khi chốt scope demo và triển khai AWS

Ngày khảo sát: **01/12/2026**. Phạm vi: mã nguồn và cấu hình trong checkout hiện tại tại `D:\Homework\J2EE\Project\WEB`.

**Cập nhật 02/12:** đã triển khai và kiểm chứng phần core trên EC2 tại **https://18.143.88.206/** theo phạm vi người dùng cho phép sau đó. Ảnh thật còn thiếu Cloudinary. Xem phần EC2 cuối tài liệu; các mục 1–8 và cập nhật local giữ bối cảnh của những lần trước, không phải trạng thái hiện tại.

**Kết luận hiện tại:** repo có frontend và backend cho một mạng xã hội, với nhiều luồng nghiệp vụ đã được viết. Tuy nhiên, chưa đủ bằng chứng để kết luận project chạy demo ổn định hoặc sẵn sàng triển khai: có API trả dữ liệu rỗng cố định, frontend gọi endpoint chưa được triển khai, cấu hình build chưa đồng nhất và một số rủi ro ở database/realtime cần kiểm tra khi chạy.

Quy ước bằng chứng trong báo cáo:

- **Đã xác minh từ file:** đã đọc trực tiếp mã nguồn/cấu hình; chỉ khẳng định điều file thể hiện, không đồng nghĩa đã chạy thành công.
- **Rủi ro suy ra từ mã nguồn:** có căn cứ cụ thể nhưng cần chạy để xác định biểu hiện thực tế; không coi là lỗi runtime đã tái hiện.
- **Chưa xác minh:** chưa build, chạy test, khởi động ứng dụng, gọi API, kết nối database/Cloudinary hoặc kiểm tra tài khoản AWS trong lần khảo sát này.

Chỉ dùng thao tác liệt kê, tìm kiếm và đọc file để khảo sát; chỉ tạo báo cáo này. Không sửa code/cấu hình, cài dependencies, chạy build/test/app, khởi động container hoặc tạo tài nguyên AWS. Các lệnh xác minh tiếp theo được liệt kê ở mục 7.3 và **chưa thực hiện**. Báo cáo không ghi giá trị mật khẩu, khóa API hay token. README và `migration-plan.md` được xem là tài liệu tham khảo, không phải bằng chứng tính năng đã hoàn tất.

## 1. Mục đích project và công nghệ đang dùng

InteractHub là ứng dụng mạng xã hội: tài khoản, hồ sơ, bảng tin, bài viết ảnh/video, like, bình luận, kết bạn/follow, story, chat cá nhân, thông báo và kiểm duyệt dành cho admin. Giao diện có nội dung hướng tới sinh viên, nhưng chưa thấy cơ chế xác minh sinh viên/SSO trong luồng đăng ký hiện tại. Căn cứ: [AuthService.java](interacthub-backend/src/main/java/com/interacthub/service/AuthService.java), [LoginForm.tsx](interacthub-frontend/src/components/Login/LoginForm.tsx), [App.tsx](interacthub-frontend/src/App.tsx).

| Thành phần | Công nghệ xác minh từ file | Căn cứ |
| --- | --- | --- |
| Backend | Java 21, Spring Boot 3.3.6; REST Spring MVC, Jakarta Validation, Lombok | [pom.xml](interacthub-backend/pom.xml), [build.gradle.kts](interacthub-backend/build.gradle.kts) |
| Dữ liệu | Spring Data JPA/Hibernate, PostgreSQL; H2 chỉ thuộc cấu hình test | [pom.xml](interacthub-backend/pom.xml), [application.yml](interacthub-backend/src/main/resources/application.yml), [cấu hình test](interacthub-backend/src/test/resources/application.yml) |
| Bảo mật | Spring Security, BCrypt, JJWT 0.12.6, access token và refresh token | [SecurityConfig.java](interacthub-backend/src/main/java/com/interacthub/config/SecurityConfig.java), [AuthService.java](interacthub-backend/src/main/java/com/interacthub/service/AuthService.java) |
| Realtime | Spring WebSocket/STOMP, SockJS; broker trong bộ nhớ tiến trình Java | [WebSocketConfig.java](interacthub-backend/src/main/java/com/interacthub/config/WebSocketConfig.java) |
| Redis | Spring Data Redis; presence, trending, blacklist bài viết, notification stream | [RedisConfig.java](interacthub-backend/src/main/java/com/interacthub/config/RedisConfig.java), các service tại mục 5 |
| Media | Cloudinary Java SDK 1.38.0 | [pom.xml](interacthub-backend/pom.xml), [CloudinaryService.java](interacthub-backend/src/main/java/com/interacthub/service/CloudinaryService.java) |
| OpenAPI | Springdoc 2.6.0 trong cả hai cấu hình build; README ghi 2.7.0 nên có lệch tài liệu | [pom.xml](interacthub-backend/pom.xml), [build.gradle.kts](interacthub-backend/build.gradle.kts), [README backend](interacthub-backend/README.md) |
| Frontend | React 19, TypeScript 6, React Router 7, Tailwind CSS 4, Axios, Lucide, React Player | [package.json](interacthub-frontend/package.json) |
| Build frontend | Vite: khai báo `^8.0.4`, lockfile khóa Vite 8.2.0 | [package.json](interacthub-frontend/package.json), [package-lock.json](interacthub-frontend/package-lock.json) |
| Kiểm thử | Backend JUnit/Mockito/Spring Security Test; frontend có Playwright E2E | [test backend](interacthub-backend/src/test/java/com/interacthub), [playwright.config.ts](interacthub-frontend/playwright.config.ts) |
| Công cụ đóng gói | Backend có Maven và Gradle; Compose cho hạ tầng local; Dockerfile cho frontend | [pom.xml](interacthub-backend/pom.xml), [build.gradle.kts](interacthub-backend/build.gradle.kts), [docker-compose.yml](interacthub-backend/docker-compose.yml), [Dockerfile](interacthub-frontend/Dockerfile) |

Các phiên bản trên là khai báo/khóa trong repo, chưa phải phiên bản được xác nhận đã cài trên máy hoặc đã resolve/build thành công.

## 2. Các thành phần và luồng hoạt động chính

### 2.1. Cấu trúc và quan hệ

```text
Trình duyệt chạy React
  ├─ HTTP /api/... + Bearer JWT → Controller → Service → JPA → PostgreSQL
  ├─ SockJS /ws + STOMP       → ChatWebSocketHandler → DB + broker trong Java
  └─ Tải ảnh/video trực tiếp từ URL media đã lưu

Service Java
  ├─ Redis: presence, trending, blacklist, notification stream
  ├─ Cloudinary: upload/xóa media
  └─ Tác vụ định kỳ: story, token blacklist, refresh token, rate limit
```

Frontend là ứng dụng riêng, không thấy cấu hình copy bản build React vào Spring Boot. Căn cứ: [vite.config.ts](interacthub-frontend/vite.config.ts), [API client](interacthub-frontend/src/services/api/index.ts), [pom.xml](interacthub-backend/pom.xml). Backend dùng các tầng `controller/`, `service/`, `repository/`, `entity/`, `dto/`; frontend chia `pages/`, `components/`, `hooks/`, `context/`, `services/`.

### 2.2. Các luồng nghiệp vụ

1. **Đăng ký/đăng nhập:** frontend gọi `/api/auth/register` hoặc `/login`; backend kiểm tra dữ liệu, lưu/đọc user, BCrypt mật khẩu, phát JWT và refresh token. Frontend lưu thông tin auth vào `localStorage`, gắn Bearer token vào request và kết nối STOMP. Khi HTTP trả 401, API client thử refresh rồi gửi lại request. Logout thu hồi refresh token trong DB và thêm access token vào blacklist trong bộ nhớ. Căn cứ: [authService.ts](interacthub-frontend/src/services/authService.ts), [API client](interacthub-frontend/src/services/api/index.ts), [AuthService.java](interacthub-backend/src/main/java/com/interacthub/service/AuthService.java), [RefreshTokenService.java](interacthub-backend/src/main/java/com/interacthub/service/RefreshTokenService.java).
2. **Đăng bài/xem feed:** gửi multipart gồm nội dung và file; backend upload Cloudinary, lưu URL và quan hệ vào PostgreSQL, trích hashtag và tăng bộ đếm Redis. Feed đọc Redis blacklist rồi truy vấn bài theo mốc thời gian. Đây là feed theo thời gian trong code hiện tại; chưa thấy thuật toán cá nhân hóa được nối vào luồng này. Căn cứ: [PostCreated.tsx](interacthub-frontend/src/components/Post/PostCreated.tsx), [PostController.java](interacthub-backend/src/main/java/com/interacthub/controller/PostController.java), [PostService.java](interacthub-backend/src/main/java/com/interacthub/service/PostService.java), [PostRepository.java](interacthub-backend/src/main/java/com/interacthub/repository/PostRepository.java).
3. **Like và thông báo:** like lưu vào DB và ghi event vào Redis Stream khi bật stream; consumer nằm ngay trong ứng dụng Java, tạo notification trong DB rồi push STOMP. Comment và kết bạn/follow gọi notification service trực tiếp, không đi qua stream như like. Căn cứ: [InteractionService.java](interacthub-backend/src/main/java/com/interacthub/service/InteractionService.java), [RedisStreamConfig.java](interacthub-backend/src/main/java/com/interacthub/config/RedisStreamConfig.java), [NotificationService.java](interacthub-backend/src/main/java/com/interacthub/service/NotificationService.java), [CommentService.java](interacthub-backend/src/main/java/com/interacthub/service/CommentService.java), [FriendService.java](interacthub-backend/src/main/java/com/interacthub/service/FriendService.java).
4. **Chat:** REST lấy/tạo hội thoại và tải lịch sử; gửi tin qua `/app/chat.send`, lưu DB rồi phát tới topic hội thoại và queue người nhận. Có sự kiện typing/read và mã ghi nhận connect/disconnect vào Redis. Căn cứ: [chatApi.ts](interacthub-frontend/src/services/api/chatApi.ts), [websocketService.ts](interacthub-frontend/src/services/websocketService.ts), [ChatService.java](interacthub-backend/src/main/java/com/interacthub/service/ChatService.java), [ChatWebSocketHandler.java](interacthub-backend/src/main/java/com/interacthub/controller/ChatWebSocketHandler.java), [WebSocketEventListener.java](interacthub-backend/src/main/java/com/interacthub/config/WebSocketEventListener.java).
5. **Story:** upload media, đặt hạn 24 giờ; truy vấn global hoặc trong quan hệ bạn bè; có xóa story và tác vụ xóa bản ghi hết hạn mỗi giờ. Căn cứ: [StoryService.java](interacthub-backend/src/main/java/com/interacthub/service/StoryService.java), [StoryCleanupService.java](interacthub-backend/src/main/java/com/interacthub/service/StoryCleanupService.java).
6. **Report/moderation:** user gửi report; admin xem danh sách/chi tiết, xóa bài qua thao tác `approve` hoặc xóa báo cáo. Lưu ý tên `approve` trong code hiện có nghĩa **xóa bài bị báo cáo**, cần thống nhất kịch bản trình bày. Căn cứ: [PostController.java](interacthub-backend/src/main/java/com/interacthub/controller/PostController.java), [ModerationController.java](interacthub-backend/src/main/java/com/interacthub/controller/ModerationController.java), [ReportService.java](interacthub-backend/src/main/java/com/interacthub/service/ReportService.java).

## 3. Cách chạy local dựa trên cấu hình thực tế

**Đây là hướng dẫn dự kiến từ file, chưa được thực thi.** Các lệnh tương ứng, điều kiện và tác động được liệt kê ở mục 7.3.

1. Chuẩn bị JDK 21, công cụ build backend và Node/npm phù hợp. Maven là một đường chạy có cấu hình trong repo; chưa chốt công cụ build dùng khi deploy. Gradle wrapper hiện thiếu JAR, xem mục 7.
2. Chuẩn bị PostgreSQL và Redis. Nếu sau này dùng Docker local, chạy Compose từ thư mục `interacthub-backend`; file này chỉ tạo PostgreSQL `16-alpine` và Redis `7-alpine`, không chạy frontend/backend. Cổng host mặc định lần lượt 5432/6379, có thể đổi qua biến môi trường. Volume có tên `interacthub-postgres-data` và `interacthub-redis-data`.
3. Chuẩn bị cấu hình riêng cho backend theo [`.env.example`](interacthub-backend/.env.example), không đưa thông tin bí mật vào báo cáo/Git. Khi chạy từ `interacthub-backend`, Spring import tùy chọn `.env` ở thư mục đó và `../.env` ở root. Đường dẫn này phụ thuộc thư mục làm việc. Compose cũng đọc biến cho các container; cần bảo đảm DB name/user/password/port khớp với ứng dụng. Nếu dùng PostgreSQL có sẵn, database theo `DB_NAME` phải tồn tại; JPA `ddl-auto: update` không thay thế việc tạo database server/database.
4. Chạy backend từ `interacthub-backend`, ví dụ `mvn spring-boot:run` khi đã có Maven/dependencies. Port cấu hình là **8080**. `application-dev.yml` chỉ bật SQL logging và vẫn để `ddl-auto: update`; chưa thấy profile production riêng. Seeder tạo admin theo `app.seed.admin-email` nếu email chưa có; đổi `ADMIN_PASSWORD` không tự đổi mật khẩu tài khoản đã tồn tại.
5. Chuẩn bị frontend theo [`.env.example`](interacthub-frontend/.env.example): `VITE_API_URL` trỏ đến base có `/api`, `VITE_WS_URL` đến SockJS endpoint `/ws`. Giá trị mẫu hiện trỏ backend local cổng 8080. Trong lần khảo sát chưa thấy `node_modules` tại thư mục frontend; vì vậy chưa thể khẳng định chạy được ngay và chưa cài bổ sung.
6. Chạy `npm run dev` từ `interacthub-frontend` sau khi dependencies đã được chuẩn bị trong một bước được phép riêng. Repo không override port trong Vite config; Playwright đang giả định frontend ở **http://localhost:5173**. Khi chạy cần đọc URL thực tế Vite thông báo. Không thấy Vite proxy `/api`, nên frontend gọi trực tiếp URL cấu hình.
7. Swagger theo mapping bảo mật và README: `http://localhost:8080/swagger-ui.html`, OpenAPI JSON `http://localhost:8080/v3/api-docs`. Chưa gọi để xác nhận response. Cần ít nhất hai tài khoản thường và một admin nếu muốn kiểm tra tương tác/chat/moderation; seeder hiện chỉ tạo admin, không có bằng chứng bộ dữ liệu demo đầy đủ.

Căn cứ cấu hình: [application.yml](interacthub-backend/src/main/resources/application.yml), [application-dev.yml](interacthub-backend/src/main/resources/application-dev.yml), [docker-compose.yml](interacthub-backend/docker-compose.yml), [DataSeeder.java](interacthub-backend/src/main/java/com/interacthub/config/DataSeeder.java), [package.json](interacthub-frontend/package.json), [vite.config.ts](interacthub-frontend/vite.config.ts), [playwright.config.ts](interacthub-frontend/playwright.config.ts).

## 4. Chức năng đã có, phần mock và phần chưa hoàn thiện

### 4.1. Đã có mã xử lý nghiệp vụ — chưa xác nhận chạy thành công

| Nhóm | Bằng chứng triển khai | Giới hạn cần biết |
| --- | --- | --- |
| Tài khoản | Register/login/refresh/logout; JWT, BCrypt, kiểm tra email/username trùng; [AuthController.java](interacthub-backend/src/main/java/com/interacthub/controller/AuthController.java), [AuthService.java](interacthub-backend/src/main/java/com/interacthub/service/AuthService.java) | Chưa xác minh toàn luồng, hết hạn token hoặc nhiều thiết bị |
| Hồ sơ | Xem/sửa thông tin, đổi mật khẩu, upload avatar, follow/followers/following; [ProfileService.java](interacthub-backend/src/main/java/com/interacthub/service/ProfileService.java), [profileApi.ts](interacthub-frontend/src/services/api/profileApi.ts) | Follow sử dụng cùng bảng `friendships` với kết bạn, tạo trạng thái ACCEPTED trực tiếp; cần thống nhất ý nghĩa sản phẩm |
| Bài viết | Tạo, feed phân trang, chi tiết, xóa của chính mình, repost một cấp; [PostService.java](interacthub-backend/src/main/java/com/interacthub/service/PostService.java), [postsApi.ts](interacthub-frontend/src/services/api/postsApi.ts) | Backend nhận danh sách file; UI tạo bài chọn một file, mapper feed lấy media đầu tiên |
| Tương tác | Toggle like, comment, reply giới hạn một tầng; [InteractionService.java](interacthub-backend/src/main/java/com/interacthub/service/InteractionService.java), [CommentService.java](interacthub-backend/src/main/java/com/interacthub/service/CommentService.java) | Notification like phụ thuộc stream; chưa xác minh query/transaction/realtime |
| Bạn bè | Gửi/nhận/chấp nhận/từ chối/hủy lời mời, unfriend, danh sách; [FriendController.java](interacthub-backend/src/main/java/com/interacthub/controller/FriendController.java), [friendsApi.ts](interacthub-frontend/src/services/api/friendsApi.ts) | Gợi ý bạn bè chưa có endpoint tương ứng |
| Story | Upload, global/local, hết hạn 24 giờ, xóa; [StoryController.java](interacthub-backend/src/main/java/com/interacthub/controller/StoryController.java), [StoryService.java](interacthub-backend/src/main/java/com/interacthub/service/StoryService.java) | Cần Cloudinary thật để kiểm tra upload |
| Chat/thông báo | Hội thoại, lịch sử, gửi STOMP, typing/read; notification lưu DB, đọc/xóa/đánh dấu; [ChatController.java](interacthub-backend/src/main/java/com/interacthub/controller/ChatController.java), [ChatWebSocketHandler.java](interacthub-backend/src/main/java/com/interacthub/controller/ChatWebSocketHandler.java), [NotificationService.java](interacthub-backend/src/main/java/com/interacthub/service/NotificationService.java) | Có rủi ro định tuyến queue cá nhân và quyền truy cập WebSocket ở mục 7 |
| Report/admin | Ghi report, xem report, xóa bài, clear reports; REST admin yêu cầu ROLE_ADMIN; [ModerationController.java](interacthub-backend/src/main/java/com/interacthub/controller/ModerationController.java), [SecurityConfig.java](interacthub-backend/src/main/java/com/interacthub/config/SecurityConfig.java) | Nhánh tự blacklist theo số report chưa nối vào endpoint hiện tại |

### 4.2. Mock, placeholder, fallback và tích hợp còn thiếu

| Phần | Điều xác minh từ file | Ảnh hưởng tới demo |
| --- | --- | --- |
| Bài theo hashtag | [HashtagController.java](interacthub-backend/src/main/java/com/interacthub/controller/HashtagController.java) luôn trả `PagedResponse` với danh sách rỗng, cursor null, hasMore false | Đây là stub rõ ràng, chưa phải truy vấn dữ liệu thật |
| Trending hashtag | [hashtagApi.ts](interacthub-frontend/src/services/api/hashtagApi.ts) gọi `/hashtag/trending`, bắt lỗi và trả `[]`; controller hiện không có mapping này. [HashtagService.java](interacthub-backend/src/main/java/com/interacthub/service/HashtagService.java) đã có logic Redis | Có service chưa đủ để UI dùng được; sidebar có thể rỗng do lỗi API bị che |
| Lọc hashtag ở Home | [Home.tsx](interacthub-frontend/src/pages/Home.tsx) dùng `includes` lọc mảng bài đã tải | Chỉ lọc phía trình duyệt trên dữ liệu hiện có, không phải tìm toàn bộ database |
| Gợi ý bạn bè | [friendsApi.ts](interacthub-frontend/src/services/api/friendsApi.ts) gọi `/friends/suggestions`, trả `[]` khi lỗi; [FriendController.java](interacthub-backend/src/main/java/com/interacthub/controller/FriendController.java) chưa có mapping | Trang gợi ý tồn tại nhưng chưa có backend tương ứng |
| Chatbot/AI | [chatbotApi.ts](interacthub-frontend/src/services/api/chatbotApi.ts) gọi `/agent/chat` và tạo phản hồi lỗi khi không gọi được. Có [ChatbotWidget.tsx](interacthub-frontend/src/components/Chatbot/ChatbotWidget.tsx), nhưng không tìm thấy import sử dụng widget ở các file ứng dụng; backend chưa có controller agent hay cấu hình model | Chưa có bằng chứng chatbot được tích hợp và hoạt động; không suy ra cần tài khoản/khóa LLM nào |
| Online trong chat | [chatApi.ts](interacthub-frontend/src/services/api/chatApi.ts) gán `isOtherUserOnline: false` cố định | Redis presence có mã xử lý nhưng UI này chưa phản ánh presence thật |
| Lưu/chỉnh sửa/ẩn bài | [PostCard.tsx](interacthub-frontend/src/components/Post/PostCard.tsx): lưu và sửa chỉ `console.log`; ẩn chỉ đổi state component | Không coi lưu/sửa bài là chức năng hoàn thiện; ẩn chưa lưu bền vững |
| Nút trang trí/tính năng chưa nối | Nút quên mật khẩu chưa có handler trong [LoginForm.tsx](interacthub-frontend/src/components/Login/LoginForm.tsx); emoji/vị trí/bình chọn chưa có handler trong [PostCreated.tsx](interacthub-frontend/src/components/Post/PostCreated.tsx) | Có giao diện nhưng chưa có bằng chứng luồng nghiệp vụ |
| Bài viết trang cá nhân | [Profile.tsx](interacthub-frontend/src/pages/Profile.tsx) lấy tối đa 30 bài từ feed chung rồi lọc tác giả, chỉ hiển thị 3 | Có thể thiếu bài dù database có dữ liệu; chưa phải danh sách bài cá nhân đầy đủ |
| Avatar/hình mặc định | Có fallback DiceBear và ảnh Unsplash; ví dụ [CommentItem.tsx](interacthub-frontend/src/components/Comment/CommentItem.tsx), [LoginCarousel.tsx](interacthub-frontend/src/components/Login/LoginCarousel.tsx) | Là tài nguyên trình bày bên ngoài, không chứng minh dữ liệu người dùng được mock |

Không tìm thấy triển khai Neo4j hay recommendation engine trong source/dependencies backend được khảo sát. `migration-plan.md` có nội dung kế hoạch và ví dụ .NET/Neo4j; [RecommendedPostDto.java](interacthub-backend/src/main/java/com/interacthub/dto/post/RecommendedPostDto.java) chỉ là DTO, không chứng minh engine đã có. Không đưa Neo4j, LLM hay GPU vào yêu cầu chạy hiện tại khi chưa có thêm bằng chứng.

## 5. Database, lưu trữ, API, model và dịch vụ bên ngoài

### 5.1. Dữ liệu và lưu trữ

| Nơi lưu | Dữ liệu/vai trò xác minh | Điều chưa xác minh |
| --- | --- | --- |
| PostgreSQL | 14 entity có bảng: `users`, `refresh_tokens`, `posts`, `post_medias`, `post_hashtags`, `hashtags`, `comments`, `likes`, `friendships`, `conversations`, `messages`, `notifications`, `post_reports`, `stories` | Chưa kết nối DB; chưa biết dữ liệu, schema thực tế hoặc khả năng nâng cấp schema hiện có |
| Redis | Feed đọc `blacklisted_posts`; trending dùng sorted set theo ngày/tuần/tháng; presence dùng set TTL 30 phút; notification dùng stream/group | Chưa kiểm tra Redis chạy, dữ liệu hiện có, persistence và khả năng khôi phục |
| Cloudinary | Lưu file media, backend lưu URL trong DB; SDK upload với resource type tự động | Chưa kiểm tra credentials, quota, mạng, upload/download/xóa thực tế |
| Bộ nhớ Java | Broker STOMP, access-token blacklist, bộ đếm rate limit | Không bền qua restart, không tự chia sẻ giữa nhiều backend |
| Trình duyệt | Auth/refresh token trong localStorage; trạng thái UI | Chưa kiểm tra đầy đủ refresh/logout và chính sách phiên khi demo |

Căn cứ model: [entity/](interacthub-backend/src/main/java/com/interacthub/entity), đặc biệt [User.java](interacthub-backend/src/main/java/com/interacthub/entity/User.java), [Post.java](interacthub-backend/src/main/java/com/interacthub/entity/Post.java), [Conversation.java](interacthub-backend/src/main/java/com/interacthub/entity/Conversation.java), [RefreshToken.java](interacthub-backend/src/main/java/com/interacthub/entity/RefreshToken.java). Quan hệ chính: user có bài/comment/like/story; bài có media/hashtag/report và parent post cho repost; comment có parent; friendship lưu cặp sender/receiver; conversation lưu cặp user và danh sách message.

Căn cứ lưu trữ: [PostService.java](interacthub-backend/src/main/java/com/interacthub/service/PostService.java), [HashtagService.java](interacthub-backend/src/main/java/com/interacthub/service/HashtagService.java), [PresenceService.java](interacthub-backend/src/main/java/com/interacthub/service/PresenceService.java), [RedisStreamConfig.java](interacthub-backend/src/main/java/com/interacthub/config/RedisStreamConfig.java), [CloudinaryService.java](interacthub-backend/src/main/java/com/interacthub/service/CloudinaryService.java), [TokenBlacklistService.java](interacthub-backend/src/main/java/com/interacthub/security/TokenBlacklistService.java), [RateLimiterService.java](interacthub-backend/src/main/java/com/interacthub/filter/RateLimiterService.java).

JPA đang dùng `ddl-auto: update`; chưa thấy Flyway/Liquibase hoặc bộ migration có phiên bản trong cây nguồn đã khảo sát. Compose có volume cho hai database; volume không chứng minh đã có backup hoặc quy trình restore. Media hiện qua Cloudinary, chưa thấy adapter lưu file vào S3 trong source này. Đây là mô tả hiện trạng, chưa chốt phương án lưu trữ trên AWS.

### 5.2. API và model

API REST hiện chia các nhóm `/api/auth`, `/api/profile`, `/api/post`, `/api/comments`, `/api/interaction`, `/api/friends`, `/api/chat`, `/api/story`, `/api/notification`, `/api/hashtag`, `/api/admin/moderation`. Căn cứ: [controller/](interacthub-backend/src/main/java/com/interacthub/controller). JSON response gồm DTO riêng theo nghiệp vụ, một số endpoint bọc `ApiResponse`/`PagedResponse`; không giả định tất cả dùng chung một envelope. Frontend có mapper DTO sang kiểu UI trong [services/api/](interacthub-frontend/src/services/api).

Realtime dùng SockJS `/ws`, gửi STOMP `/app/chat.*`, nhận `/topic/conversation/{id}` và `/user/queue/...`; không phải SignalR trong backend Java hiện tại. Căn cứ: [WebSocketConfig.java](interacthub-backend/src/main/java/com/interacthub/config/WebSocketConfig.java), [websocketService.ts](interacthub-frontend/src/services/websocketService.ts).

“Model” đã thấy là JPA entity, DTO và TypeScript type; chưa thấy checkpoint, pipeline inference hay backend kết nối model AI. Vì thế chưa có bằng chứng về yêu cầu GPU, model server hay API AI cho luồng đang hoạt động.

### 5.3. Dịch vụ ngoài và truy cập mạng

- **PostgreSQL và Redis:** cần cho hành vi hiện tại, đặc biệt feed gọi Redis trực tiếp. `REDIS_STREAM_ENABLED=false` chỉ tắt nhánh stream/notification like, không loại bỏ mọi phụ thuộc Redis.
- **Cloudinary:** cần cấu hình thật nếu demo upload avatar, ảnh/video hoặc story; bài chỉ có text không gọi upload trong `createPost`.
- **Tài nguyên giao diện:** browser còn tải Google Fonts, Unsplash, DiceBear và script Eruda từ jsDelivr. Căn cứ: [index.css](interacthub-frontend/src/index.css), [index.html](interacthub-frontend/index.html), [LoginCarousel.tsx](interacthub-frontend/src/components/Login/LoginCarousel.tsx), [StoryBar.tsx](interacthub-frontend/src/components/Story/StoryBar.tsx). Chưa đo hành vi khi mạng chặn các domain này.
- **Khi chuẩn bị/build sau này:** Maven Central, npm registry, nguồn tải Gradle và registry container theo file cấu hình. Chưa thử khả năng truy cập/tải artifact. Không có bằng chứng cần một worker triển khai riêng cho notification: consumer hiện là bean trong backend Java.

## 6. Yêu cầu môi trường và tên biến cần thiết

### 6.1. Công cụ và điều kiện

- **JDK 21:** cả Maven và Gradle đều cấu hình Java 21. Chưa chạy `java -version`.
- **Build backend:** Maven nếu dùng `pom.xml`, hoặc Gradle nếu hoàn thiện đường chạy Gradle; chưa xác minh công cụ có sẵn/khả năng resolve dependencies. Wrapper trỏ Gradle 9.6.0 nhưng thiếu JAR, chưa xác minh tương thích plugin.
- **Node/npm:** `package-lock.json` của Vite 8.2.0 và plugin React 6.0.1 khai báo Node `^20.19.0 || >=22.12.0`. Không có bằng chứng máy hiện đáp ứng. `node:20-alpine` trong Dockerfile chưa khóa patch, nên tên major 20 một mình chưa chứng minh đáp ứng engine.
- **PostgreSQL/Redis:** cấu hình host/port/auth phải khớp và truy cập được từ tiến trình backend. Docker chỉ cần nếu chọn chạy hạ tầng bằng Compose ở local.
- **Mạng:** backend tới DB/Redis/Cloudinary; browser tới frontend, HTTP API và SockJS, cùng tài nguyên giao diện ngoài. Khi có địa chỉ public cần xác định origin, HTTPS và đường dẫn realtime ở bước lập kế hoạch.
- Chưa có số liệu CPU/RAM/dung lượng/băng thông/concurrency; không suy ra cấu hình máy AWS từ mã nguồn.

Căn cứ: [pom.xml](interacthub-backend/pom.xml), [build.gradle.kts](interacthub-backend/build.gradle.kts), [gradle-wrapper.properties](interacthub-backend/gradle/wrapper/gradle-wrapper.properties), [package-lock.json](interacthub-frontend/package-lock.json), [Dockerfile](interacthub-frontend/Dockerfile), [application.yml](interacthub-backend/src/main/resources/application.yml).

### 6.2. Biến backend có placeholder trực tiếp trong cấu hình

Tất cả biến dưới đây có fallback trong `application.yml`; “có fallback” không có nghĩa phù hợp cho môi trường public hoặc credentials dùng được. Không chép giá trị bí mật của fallback vào báo cáo.

| Tên biến | Mục đích | Khi chuẩn bị môi trường |
| --- | --- | --- |
| `DB_HOST` | Host PostgreSQL | Xác định theo nơi database chạy |
| `DB_PORT` | Port PostgreSQL nhìn từ backend | Khớp với host/port thực tế; mặc định 5432 |
| `DB_NAME` | Tên database | Database phải tồn tại |
| `DB_USER` | User database | Cần quyền phù hợp với schema/JPA hiện tại |
| `DB_PASSWORD` | Mật khẩu database | Bí mật, phải khớp PostgreSQL |
| `REDIS_HOST` | Host Redis | Redis vẫn cần cho feed khi tắt stream |
| `REDIS_PORT` | Port Redis | Mặc định 6379 |
| `REDIS_PASSWORD` | Auth Redis nếu bật | Bí mật; phải khớp server |
| `JWT_SECRET` | Khóa ký JWT | Bí mật riêng; code dùng `Keys.hmacShaKeyFor`, chưa thử cấu hình thực tế |
| `CLOUDINARY_CLOUD_NAME` | Định danh Cloudinary | Cần account thực nếu upload |
| `CLOUDINARY_API_KEY` | Khóa API Cloudinary | Cấu hình riêng ở backend |
| `CLOUDINARY_API_SECRET` | Bí mật API Cloudinary | Bí mật, không đưa vào frontend |
| `ADMIN_PASSWORD` | Mật khẩu seed admin | Chỉ dùng khi tạo mới tài khoản seed |
| `REDIS_STREAM_ENABLED` | Bật consumer/producer notification stream | Mặc định true; false làm like không phát notification qua nhánh này |

Căn cứ: [application.yml](interacthub-backend/src/main/resources/application.yml), [`.env.example`](interacthub-backend/.env.example), [CloudinaryConfig.java](interacthub-backend/src/main/java/com/interacthub/config/CloudinaryConfig.java), [JwtTokenProvider.java](interacthub-backend/src/main/java/com/interacthub/security/JwtTokenProvider.java), [DataSeeder.java](interacthub-backend/src/main/java/com/interacthub/config/DataSeeder.java), [InteractionService.java](interacthub-backend/src/main/java/com/interacthub/service/InteractionService.java).

### 6.3. Frontend và cấu hình còn lại

| Tên biến | Vai trò | Lưu ý |
| --- | --- | --- |
| `VITE_API_URL` | Base URL REST, gồm `/api` | Giá trị đi vào frontend bundle; địa chỉ localhost chỉ dùng được với backend trên chính máy mở browser |
| `VITE_WS_URL` | URL SockJS, gồm `/ws` | Hiện client dùng SockJS, ví dụ mẫu dùng HTTP; cần cùng quy hoạch HTTPS/origin khi public |

Hai biến được đọc qua `import.meta.env` trong [API client](interacthub-frontend/src/services/api/index.ts) và [websocketService.ts](interacthub-frontend/src/services/websocketService.ts). Cần cung cấp đúng lúc build frontend, không giả định đổi env của container sau build sẽ sửa được các URL đã đóng gói. Dockerfile hiện không khai báo `ARG`/`ENV` riêng cho chúng.

Port backend, TTL token, rate limit, admin email, stream key/group hiện là property trong YAML, không có placeholder env riêng như bảng 6.2. Nếu cần đổi phải thống nhất cách override cấu hình Spring ở bước sau. `SPRING_PROFILES_ACTIVE` có thể dùng để chọn profile theo cơ chế Spring; repo chỉ thấy profile `dev` trong main resources. `JAVA_HOME` được script Gradle hỗ trợ, là biến công cụ chứ không phải bí mật ứng dụng. Căn cứ: [application.yml](interacthub-backend/src/main/resources/application.yml), [application-dev.yml](interacthub-backend/src/main/resources/application-dev.yml), [gradlew.bat](interacthub-backend/gradlew.bat).

Chưa thấy ứng dụng hiện tại đọc `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, biến S3 hoặc biến khóa LLM. Chưa yêu cầu chuẩn bị các biến này ở bước khảo sát.

## 7. Những vấn đề có thể cản trở demo hoặc deploy

### 7.1. Phát hiện đã xác minh bằng đọc source/config

| Ưu tiên | Vấn đề và căn cứ | Hệ quả thực tế cần xử lý ở bước sau |
| --- | --- | --- |
| Cao | Các endpoint thiếu/stub và UI placeholder ở mục 4.2 | Chưa thể đưa vào scope dưới nhãn chức năng hoạt động đầy đủ |
| Cao | [PostController.java](interacthub-backend/src/main/java/com/interacthub/controller/PostController.java) gọi `PostService.reportPost`; hàm đó chỉ lưu report. Ngưỡng 5 report nằm ở `ReportService.reportPost` nhưng chưa thấy caller trong source hiện tại | Không có đường đi từ endpoint report hiện tại tới logic tự blacklist; chưa thể hứa demo tự ẩn bài sau 5 report |
| Cao | [SecurityConfig.java](interacthub-backend/src/main/java/com/interacthub/config/SecurityConfig.java) giới hạn CORS ở localhost/127.0.0.1 HTTP; [CorsConfig.java](interacthub-backend/src/main/java/com/interacthub/config/CorsConfig.java) lại khai báo wildcard cho MVC | Hai nơi cấu hình chưa đồng nhất; nếu frontend public khác origin cần cấu hình/kiểm thử CORS, không dựa vào wildcard MVC để coi đã xong |
| Cao | [PostService.java](interacthub-backend/src/main/java/com/interacthub/service/PostService.java) đọc Redis ngay trong `getFeed`, không thấy fallback khi Redis lỗi | Redis lỗi có thể làm feed lỗi; tắt stream không giải quyết phụ thuộc này |
| Cao | YAML có fallback cho JWT/admin/Cloudinary; [DataSeeder.java](interacthub-backend/src/main/java/com/interacthub/config/DataSeeder.java) tự tạo admin khi chưa tồn tại | Cần cấu hình bí mật riêng trước public; chưa xác minh credentials thật đã được cung cấp |
| Cao | `ddl-auto: update`, chưa thấy bộ migration/backup/restore trong repo | Khởi động có thể thay đổi schema. Chưa có cơ sở bảo đảm nâng cấp dữ liệu, rollback hoặc phục hồi |
| Vừa | Gradle có actuator, Maven không có; wrapper script gọi `gradle/wrapper/gradle-wrapper.jar` nhưng thư mục khảo sát chỉ có `.properties` | Không thể coi hai bản build tương đương hoặc wrapper dùng được ngay; chưa có health endpoint được xác nhận cho bản deploy |
| Vừa | Chỉ thấy Dockerfile frontend; Compose chỉ chứa DB/Redis; chưa thấy workflow CI/CD hay mã hạ tầng AWS trong cây file khảo sát | Chưa có quy trình build/deploy toàn bộ ứng dụng trong repo; chưa chọn cách bổ sung ở bước này |
| Vừa | Dockerfile frontend cài Vite global không khóa version và chạy `vite preview`; `COPY . .` trong khi chưa thấy `.dockerignore` | Cần đánh giá lại trước dùng cho môi trường public; phải kiểm soát build context và cấu hình frontend khi đóng gói; chưa build image để kết luận lỗi |
| Vừa | [TokenBlacklistService.java](interacthub-backend/src/main/java/com/interacthub/security/TokenBlacklistService.java), [RateLimiterService.java](interacthub-backend/src/main/java/com/interacthub/filter/RateLimiterService.java), broker STOMP đều nằm trong bộ nhớ mỗi backend | Restart làm mất blacklist/counter; nhiều backend không tự chia sẻ broker/trạng thái. Redis hiện không phải STOMP broker dùng chung |
| Vừa | [RefreshTokenService.java](interacthub-backend/src/main/java/com/interacthub/service/RefreshTokenService.java) thu hồi toàn bộ refresh token của user khi tạo token mới | Đăng nhập/refresh thiết bị khác có thể làm refresh token cũ mất hiệu lực; cần xác định kỳ vọng nhiều phiên |
| Vừa | [PostCard.tsx](interacthub-frontend/src/components/Post/PostCard.tsx) ẩn bài cả khi xóa API thất bại; admin có nút xóa nhưng `PostService.deletePost` chỉ cho tác giả | UI có thể làm người demo tưởng xóa thành công; admin cần đi đúng luồng moderation |
| Vừa | Nhiều API client bắt lỗi và trả `[]`/null: [chatApi.ts](interacthub-frontend/src/services/api/chatApi.ts), [notificationApi.ts](interacthub-frontend/src/services/api/notificationApi.ts), [friendsApi.ts](interacthub-frontend/src/services/api/friendsApi.ts) | Màn hình rỗng không chứng minh database rỗng; cần quan sát request và log khi xác minh |
| Vừa | [StoryCleanupService.java](interacthub-backend/src/main/java/com/interacthub/service/StoryCleanupService.java) chỉ xóa bản ghi hết hạn; [ReportService.java](interacthub-backend/src/main/java/com/interacthub/service/ReportService.java) xóa bài không gọi Cloudinary cleanup | Media có thể còn trên Cloudinary sau các đường xóa này; chưa kiểm tra quota/dung lượng hoặc xóa video thực tế |

### 7.2. Rủi ro cần chạy mới xác nhận biểu hiện

1. **JPA đọc dữ liệu ngoài transaction:** `open-in-view: false`, trong khi `PostService.getFeed/getPostById` không có transaction ở service; mapper truy cập các collection lazy như likes/comments/reposts. `PostRepository` feed chỉ fetch user và media. Ngoài ra entity graph chi tiết fetch nhiều collection kiểu List cùng lúc. Có nguy cơ lỗi lazy loading/fetch nhiều collection hoặc truy vấn nặng; chưa tái hiện và chưa kết luận endpoint nào trả 500. Căn cứ: [application.yml](interacthub-backend/src/main/resources/application.yml), [PostService.java](interacthub-backend/src/main/java/com/interacthub/service/PostService.java), [PostRepository.java](interacthub-backend/src/main/java/com/interacthub/repository/PostRepository.java), [Post.java](interacthub-backend/src/main/java/com/interacthub/entity/Post.java). Các luồng đọc profile/chat/story cũng cần kiểm tra quan hệ lazy tương ứng.
2. **Queue cá nhân WebSocket:** principal STOMP là authentication chứa `CustomUserDetails`, có `username` riêng với UUID `id`; notification/chat lại `convertAndSendToUser(userId, ...)`. Chưa thấy override định danh principal sang UUID. Có rủi ro queue cá nhân không khớp người nhận, dù topic hội thoại vẫn có thể nhận được. Căn cứ: [WebSocketConfig.java](interacthub-backend/src/main/java/com/interacthub/config/WebSocketConfig.java), [CustomUserDetails.java](interacthub-backend/src/main/java/com/interacthub/security/CustomUserDetails.java), [NotificationService.java](interacthub-backend/src/main/java/com/interacthub/service/NotificationService.java), [ChatWebSocketHandler.java](interacthub-backend/src/main/java/com/interacthub/controller/ChatWebSocketHandler.java).
3. **Quyền WebSocket:** interceptor hiện xử lý JWT ở CONNECT nhưng không thấy kiểm tra SUBSCRIBE theo thành viên hội thoại, không từ chối rõ CONNECT thiếu/sai token, không kiểm tra token blacklist như filter HTTP. Typing không kiểm tra `userHasAccess` như REST/read. Có khoảng trống kiểm soát quyền cần kiểm thử trước public; chưa thực hiện thử truy cập trái phép. Căn cứ: [WebSocketConfig.java](interacthub-backend/src/main/java/com/interacthub/config/WebSocketConfig.java), [ChatWebSocketHandler.java](interacthub-backend/src/main/java/com/interacthub/controller/ChatWebSocketHandler.java), [JwtAuthenticationFilter.java](interacthub-backend/src/main/java/com/interacthub/security/JwtAuthenticationFilter.java).
4. **Redis Stream khi dữ liệu mới:** `ensureConsumerGroup` gọi createGroup nhưng không thấy bước tạo stream rỗng trước; lỗi tạo group chỉ log cảnh báo. Cần thử từ Redis mới để biết có thiếu group/notification like không. Consumer ACK trong `finally` kể cả khi xử lý lỗi; chưa thấy cơ chế retry/dead-letter/thu hồi pending riêng. Căn cứ: [RedisStreamConfig.java](interacthub-backend/src/main/java/com/interacthub/config/RedisStreamConfig.java), [InteractionService.java](interacthub-backend/src/main/java/com/interacthub/service/InteractionService.java).
5. **Phụ thuộc WebSocket ngay lúc login:** [LoginForm.tsx](interacthub-frontend/src/components/Login/LoginForm.tsx) chờ `saveAuth`; `saveAuth` chờ kết nối STOMP. Trong [websocketService.ts](interacthub-frontend/src/services/websocketService.ts) chưa thấy timeout/reject cho mọi trường hợp lỗi kết nối mạng. Có rủi ro UI đăng nhập tiếp tục chờ khi backend HTTP dùng được nhưng WebSocket không kết nối; chưa thử.
6. **Địa chỉ public/HTTPS/route SPA:** frontend có fallback localhost, không có reverse proxy/TLS trong cấu hình đã đọc; dùng BrowserRouter nên cần kiểm tra tải lại trực tiếp `/Home/{id}`, `/Profile/{id}` và `/chat` ở nơi host thực tế. Chưa có bằng chứng mixed-content/CORS/SockJS/reconnect hoạt động sau public. Căn cứ: [App.tsx](interacthub-frontend/src/App.tsx), [API client](interacthub-frontend/src/services/api/index.ts), [websocketService.ts](interacthub-frontend/src/services/websocketService.ts), [Dockerfile](interacthub-frontend/Dockerfile).
7. **Rate limit khi nhiều người demo:** mặc định 100 request/60 giây, bộ đếm trong bộ nhớ; filter nhận `X-Forwarded-For` trực tiếp. Cần kiểm tra định danh client sau proxy và tải thực tế để tránh gom nhiều người vào cùng giới hạn hoặc tin header không phù hợp. Chưa đo tải. Căn cứ: [RateLimitingFilter.java](interacthub-backend/src/main/java/com/interacthub/filter/RateLimitingFilter.java), [RateLimiterService.java](interacthub-backend/src/main/java/com/interacthub/filter/RateLimiterService.java).

**Giới hạn bằng chứng kiểm thử:** có hai lớp test backend trong cây source được liệt kê: `AuthServiceTest` mock dependency, `SecurityIntegrationTest` dùng MockMvc và mock Redis/messaging/service; cấu hình test dùng H2 và tắt stream. Dù chạy pass sau này, các test đó không tự chứng minh PostgreSQL, Redis, Cloudinary và STOMP hoạt động thật. E2E hiện có dấu vết contract cũ: `auth.setup.ts` gọi cổng 5153, `/Auth/...`, payload `tenTaiKhoan`, chờ response `accessToken/user`, admin email khác seed hiện tại; backend Java hiện dùng cổng 8080, `/auth/...`, `username`, trả `AuthResponse` dạng phẳng với `token`. `hashtags.spec.ts` cũng gọi `/Hashtag/trending` chưa có. Script frontend `test` dùng `vitest run || echo ...`, nhưng chưa thấy Vitest trong dependencies; vì vậy exit code thành công của script này không đủ chứng minh unit test pass. Căn cứ: [AuthServiceTest.java](interacthub-backend/src/test/java/com/interacthub/service/AuthServiceTest.java), [SecurityIntegrationTest.java](interacthub-backend/src/test/java/com/interacthub/security/SecurityIntegrationTest.java), [application test](interacthub-backend/src/test/resources/application.yml), [auth.setup.ts](interacthub-frontend/tests/e2e/auth.setup.ts), [hashtags.spec.ts](interacthub-frontend/tests/e2e/hashtags.spec.ts), [AuthResponse.java](interacthub-backend/src/main/java/com/interacthub/dto/auth/AuthResponse.java), [RegisterRequest.java](interacthub-backend/src/main/java/com/interacthub/dto/auth/RegisterRequest.java), [package.json](interacthub-frontend/package.json).

### 7.3. Các lệnh/kiểm tra đề xuất — chỉ liệt kê, chưa thực hiện

Không có kết quả chạy từ bảng dưới đây. Chỉ thực hiện ở bước tiếp theo sau khi thống nhất phạm vi xác minh. Các lệnh có thể tải dependencies, tạo file build, container, dữ liệu hoặc file chứa token được nêu rõ; không nằm trong công việc chỉ đọc lần này.

| Thư mục thực hiện | Lệnh/kiểm tra dự kiến | Mục đích và điều kiện/tác động |
| --- | --- | --- |
| Root | `git status --short --branch` | Xác định branch và thay đổi hiện có trước bước sửa/deploy; chưa chạy nên báo cáo không khẳng định trạng thái Git sạch |
| Root | `java -version`, `mvn -version`, `node --version`, `npm --version`, `docker --version`, `docker compose version` | Xác minh phiên bản công cụ. Có binary Docker không chứng minh daemon chạy |
| Root | `docker info` | Xác minh daemon Docker nếu chọn dùng Compose local; chỉ đọc trạng thái |
| `interacthub-backend` | `docker compose up -d postgres redis` | Sau khi cấu hình env riêng: tạo/chạy container và volume local, có thể tải image; chưa làm. Không dùng lệnh xóa volume để xác minh |
| `interacthub-backend` | `docker compose ps` | Kiểm tra trạng thái/health container đã chạy, không in cấu hình secrets |
| `interacthub-backend` | `mvn test` | Build/test backend qua Maven; có thể tải artifact, ghi `target/`; không chứng minh tích hợp dịch vụ thật |
| `interacthub-backend` | `mvn package -DskipTests` | Xác minh đóng gói JAR sau khi đã xem kết quả test; có thể tải artifact, ghi build output |
| `interacthub-backend` | `mvn spring-boot:run` | Chỉ sau khi DB/Redis/env sẵn sàng; startup có thể update schema, seed admin, chạy cleanup và listener |
| `interacthub-frontend` | `npm ci` | Chỉ sau khi được phép chuẩn bị dependencies ở bước sau; tải/cài từ lockfile, tạo hoặc thay thế node_modules |
| `interacthub-frontend` | `npm run build`, `npm run lint` | Kiểm tra TypeScript/bundle và lint khi đã có deps; build ghi output. Chưa có kết luận build/lint pass |
| `interacthub-frontend` | `npm run dev` | Khởi động server giao diện sau khi cấu hình hai biến VITE; đọc URL thực tế từ terminal |
| Root | `curl.exe -i http://localhost:8080/v3/api-docs` | Sau khi app chạy: kiểm tra HTTP/OpenAPI truy cập được; không chứng minh endpoint nghiệp vụ đúng |
| Browser local | Mở frontend, theo dõi Network/Console; đăng ký hai user, đăng nhập admin bằng thông tin riêng | Xác minh từng luồng trong scope: tạo bài, tải lại feed/chi tiết, like/comment/reply/repost, bạn bè, avatar/story, report/moderation. Những bước này tạo/sửa dữ liệu; dùng môi trường demo riêng |
| Hai browser context local | Kiểm tra chat, queue notification, typing/read, reconnect, logout và trường hợp mất kết nối WebSocket | Xác minh realtime thực, đặc biệt định danh user và quyền subscribe; không suy ra từ REST test |
| `interacthub-frontend` | `npm run test:e2e` | Chỉ sau khi sửa/thống nhất contract test và chuẩn bị môi trường ở bước được phép sau. Hiện chưa thể coi suite khớp backend; test có thể tạo/xóa dữ liệu và ghi token vào `.auth/`. Không cài browser/deps trong lần khảo sát này |
| `interacthub-frontend` | `docker build -t interacthub-frontend:demo .` | Tùy chọn sau khi đã thống nhất cách đóng gói và cấu hình URL/context; kiểm tra image build, có tải/cài dependencies; chưa thực hiện |

Chưa đề xuất chạy lệnh AWS hoặc đăng nhập AWS ở bước này. Cần thêm kiểm tra backup/restore, restart và dữ liệu bền vững sau khi chốt yêu cầu giữ dữ liệu; chưa chọn công cụ/thực thi để tránh tác động dữ liệu hiện tại.

## 8. Những câu hỏi cần quyết định trước khi lập kế hoạch

1. **Mục tiêu buổi demo là gì?** Chấm môn học, giới thiệu sản phẩm hay cho người dùng thử? Ngày demo, thời lượng và tiêu chí được coi là thành công?
2. **Những luồng nào bắt buộc?** Chọn ưu tiên trong: auth/profile; bài viết/like/comment/repost; bạn bè/follow; media/story; chat/realtime; report/admin. Hashtag/gợi ý/chatbot và các nút placeholder ở mục 4.2 sẽ loại khỏi demo, ghi rõ giới hạn hay cần hoàn thiện trước?
3. **Nghiệp vụ cần hiểu thế nào?** Follow và kết bạn có cần tách ý nghĩa? Có bắt buộc tự ẩn bài sau nhiều report? Thao tác admin “approve” có đúng kỳ vọng xóa bài? Có cần giữ đăng nhập đồng thời nhiều thiết bị?
4. **Ai sẽ truy cập và bao nhiêu người cùng lúc?** Chỉ người trình bày, một nhóm có tài khoản sẵn, hay mở đăng ký public? Có cần truy cập bằng điện thoại và nhiều mạng khác nhau? Thông tin này ảnh hưởng kiểm tra tải và mức bảo vệ cần có.
5. **Demo mở theo buổi hay chạy liên tục?** Khoảng thời gian cần online, có chấp nhận thời gian bật lại trước demo hoặc downtime bảo trì không?
6. **Ngân sách AWS được phép dùng là bao nhiêu?** Có credits hiện còn hiệu lực không, trần chi phí theo tháng/toàn kỳ, và ai chịu trách nhiệm theo dõi/dừng tài nguyên? Chưa kiểm tra số dư hay áp dụng ngân sách từ các trao đổi cũ.
7. **Dữ liệu demo cần giữ đến khi nào?** Có cho phép dùng dữ liệu giả do nhóm chuẩn bị, reset trước buổi demo, mất dữ liệu khi làm lại môi trường không? Nếu cần giữ thì yêu cầu backup/restore và thời gian phục hồi là gì?
8. **Có tiếp tục dùng Cloudinary không?** Account/quota thuộc ai quản lý; có cần ảnh, video, avatar và story trong scope không? Chỉ xác nhận khả năng cung cấp credentials qua kênh cấu hình riêng, không gửi giá trị bí mật vào báo cáo/chat.
9. **Tài khoản và dữ liệu trình diễn chuẩn bị ra sao?** Cần bao nhiêu user/admin, ai tạo nội dung, có cần dữ liệu sẵn để tránh feed rỗng? Admin seed hiện không tạo bộ dữ liệu demo đầy đủ.
10. **Địa chỉ truy cập mong muốn?** Có domain sẵn không, cần HTTPS và link chia sẻ ổn định trong khoảng thời gian nào? Chưa chọn dịch vụ host, proxy hay TLS trong bước này.
11. **Công cụ build/đóng gói nào sẽ là nguồn chuẩn?** Maven và Gradle hiện khác nhau; chọn một đường build được xác minh trước khi lập quy trình deploy. Có yêu cầu container hóa không? Có cần CI/CD ngay cho demo hay cập nhật theo thao tác thủ công đã ghi lại?
12. **Ai vận hành và mức tự động hóa mong muốn?** Ai giữ quyền tài khoản AWS, cấu hình bí mật, xem log, cập nhật phiên bản và dọn tài nguyên? Vì chưa có kinh nghiệm cloud, hướng dẫn triển khai sau này cần bao gồm thao tác kiểm tra hoạt động, dừng dịch vụ và kiểm soát chi phí ở mức nào?
13. **Bước tiếp theo được phép làm đến đâu?** Có cho phép cài dependencies/build/test, chạy container local và tạo dữ liệu demo trong môi trường riêng không; sau đó có cho phép sửa các vấn đề đã xác nhận? Việc tạo tài nguyên cloud cần là bước riêng sau khi đã duyệt scope và kế hoạch.

Chưa chốt dịch vụ, kiến trúc AWS, loại máy, vùng triển khai hay chi phí dự tính trong báo cáo này. Các quyết định đó cần dựa trên câu trả lời ở mục 8 và kết quả xác minh local ở mục 7.3.

## Cập nhật kiểm chứng local và dung lượng Docker — 01/12/2026

### Phạm vi hiện tại và quyết định dừng build mới

Theo yêu cầu sau audit: demo chiều 02/12/2026; hướng đã chọn là một EC2 Linux chạy Compose với Nginx phục vụ React/proxy `/api`, `/ws`, Spring Boot build Maven, PostgreSQL, Redis; giữ Cloudinary. **Chưa tạo tài nguyên hay triển khai AWS, chưa push Git.**

Sau yêu cầu kiểm soát ổ đĩa, không chạy thêm build Docker. Dung lượng đo được chưa chứng minh ổ đã cạn và chưa gặp lỗi “no space left on device”; việc dừng build mới nhằm tránh tiếp tục tăng cache trong khi chuyển công việc sang bước bàn giao. Không khẳng định máy chắc chắn không đủ cho một build nhỏ tiếp theo. Kiểm chứng Docker đầy đủ trên EC2 là công việc còn lại, chưa thực hiện.

### Dung lượng đo thực tế

Nguồn: `[System.IO.DriveInfo]::GetDrives()`, `docker system df`, `docker system df -v`, `docker buildx du`, `docker buildx history ls`. Không chạy lệnh prune/reset/xóa volume.

| Ổ | Tổng dung lượng | Còn trống ở lần đo đầu | Đã dùng ở lần đo đầu |
| --- | ---: | ---: | ---: |
| C | 246,87 GiB | 16,20 GiB | 230,67 GiB |
| D | 217,16 GiB | 24,08 GiB | 193,08 GiB |

**Diễn biến sau đó:** C giảm tiếp xuống 12,06 GiB rồi **11,01 GiB** ở lần đo cuối; D vẫn 24,08 GiB. Trong khoảng này không chạy thêm build và số liệu Docker cuối vẫn khoảng 3,419 GB images / 2,50 GB cache / 49,35 MB volumes; kích thước tệp Docker VHDX vẫn 5,13 GiB. **Chưa xác định nguyên nhân dung lượng trống C tiếp tục giảm**, không quy toàn bộ phần giảm cho Docker hoặc suy ra từ số liệu dung lượng logic của Docker. Vì biên trống đang giảm, giữ quyết định dừng build lặp ở local.

| Loại Docker trước cleanup container | Số lượng | Dung lượng Docker báo | Ghi chú |
| --- | ---: | ---: | --- |
| Images | 6 | 3,42 GB | Docker báo reclaimable 2,625 GB ở thời điểm đo; chưa xóa |
| Build cache | 68 records | 2,50 GB | `buildx du`: shared 1,283 GB, private 1,217 GB; chưa dọn |
| Containers | 9 | 2,351 MB | Gồm 4 container demo và 5 container cũ; không phải phần chiếm đáng kể |
| Volumes | 2 | 49,25 MB | PostgreSQL demo khoảng 49,24 MB, Redis khoảng 3,952 kB lúc đo; giữ nguyên |

Image được liệt kê: backend demo khoảng 543 MB; web demo 96 MB; PostgreSQL 420 MB; Redis 58 MB; Maven/JDK 21 795 MB; image `abcdockertest` cũ 183 MB. Cache có layer lớn nhất khoảng 569 MB, Maven cache mount khoảng 126 MB. Các hàng có layer dùng chung và các cách đo khác nhau; không cộng trực tiếp để dự đoán dung lượng Windows chắc chắn thu hồi được.

Tệp đĩa Docker tìm thấy tại `C:\Users\LENOVO\AppData\Local\Docker\wsl\disk\docker_data.vhdx`, kích thước tệp theo metadata khoảng **5,13 GiB**. Đây không phải phép đo riêng các block vật lý đang cấp phát. Dữ liệu Docker nằm trên C dù source repo ở D. Không resize/compact/reset tệp này.

Lịch sử Buildx không có build trạng thái đang chạy tại các lần kiểm tra; các build gần nhất đã Completed/Error. Tiến trình nền `com.docker.build` tồn tại không tự chứng minh đang có một build hoạt động.

### Kiểm tra build context

- [Backend .dockerignore](interacthub-backend/.dockerignore): mặc định loại mọi thứ, chỉ cho phép `pom.xml` và `src/`.
- [Frontend .dockerignore](interacthub-frontend/.dockerignore): chỉ cho phép package/lock/config build, `index.html`, `nginx.conf`, `src/`, `public/`.
- Đã bổ sung loại trừ tường minh sau allowlist cho các thư mục lồng `node_modules`, `target`, `.git`, file `.env*`, log; frontend còn loại `dist` và kết quả Playwright. Hai build context là thư mục frontend/backend riêng, không phải root repo.
- Log build backend đã ghi transfer context 24,57 kB ở một lần build tăng dần. Đây là dữ liệu transfer của lần đó, không phải tổng kích thước source hay bằng chứng đã đo toàn bộ context sạch.
- Không build lại chỉ để kiểm tra thay đổi `.dockerignore`, nhằm tránh tăng dung lượng. Các quy tắc mới đã được kiểm tra bằng đọc file; chưa có phép chạy build xác minh chúng sau lần chỉnh cuối.

### Những gì đã thực hiện và xác minh

Trạng thái Git ban đầu: `main...origin/main`, chưa có source diff; `.codex/` và `PROJECT_AUDIT.md` chưa tracked được giữ lại. Không tìm thấy `AGENTS.md` ở repo/các cấp cha đã kiểm tra. Không reset/checkout/ghi đè thay đổi của nhóm.

| Kiểm tra | Kết quả thực tế |
| --- | --- |
| Công cụ | Maven 3.9.9, Node 22.20.0, npm 11.17.0, Docker 29.0.1, Compose 2.40.3; Java host mặc định 27 |
| Maven trên host Java 27 | Compile lỗi phần sinh mã Lombok/annotation processing; không coi là project build được bằng Java 27 |
| Maven trong container JDK 21 | Build/package thành công; 11 test ban đầu pass. Một bản sửa tiếp theo build thành công với **19 test pass** |
| Phân loại 19 test | Auth, Security MockMvc, STOMP và ACK Redis có mock; một test tích hợp JPA/H2 thực với OSIV tắt, Redis/Cloudinary/messaging mock. Không phải 19 test end-to-end với PostgreSQL/Redis/Cloudinary thật |
| Frontend | `npm ci` và `npm run build` thành công; image React qua Nginx build thành công |
| Lint frontend | 22 lỗi, 2 cảnh báo ở baseline; chưa dọn toàn bộ ngoài scope |
| Stack trước sửa | Cả 4 container từng healthy, web mở riêng `127.0.0.1:18080` |
| HTTP với PostgreSQL/Redis thật ở baseline | Register/login/refresh, kiểm tra quyền admin, xem/sửa profile và gửi/chấp nhận lời mời kết bạn pass |
| Lỗi được tái hiện ở baseline | Feed 500 khi phân trang fetch collection; admin đọc report gặp lazy-loading 500; queue chat cá nhân thiếu message; STOMP không từ chối token thiếu/sai/thu hồi và subscribe trái quyền |
| Redis dữ liệu mới | Consumer group được tạo thành công; audit ban đầu về khả năng thiếu group chưa trở thành lỗi tái hiện. Có timeout làm subscription dừng trong cấu hình cũ |
| Sau các bản sửa | Có lần startup lỗi vòng phụ thuộc executor, đã tách bean. Lần tiếp theo startup lỗi `BUSYGROUP` bị bọc trong exception; đã sửa source để đọc nguyên nhân gốc, **chưa build/test bản sửa cuối** |
| Browser | Có script Playwright dùng Chrome đã cài nhưng chưa chạy xác minh UI. Yêu cầu tải Chromium trước đó bị ngắt; không khẳng định browser test pass |
| Restart và dữ liệu | **Chưa hoàn thành** bài kiểm tra restart/end-to-end và so sánh dữ liệu sau restart |
| Cloudinary | **Bị chặn cấu hình**: chưa có `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`; chưa upload/read ảnh thật |
| Kiểm tra nhẹ cuối | `node --check` pass cho hai script kiểm chứng; `git diff --check` pass |

### Các thay đổi source và cấu hình đang giữ lại

- [compose.yml](compose.yml): stack 4 dịch vụ, healthcheck/dependency, network nội bộ, volume có tiền tố project; không mở cổng DB/Redis/backend ra host. Không thay Compose hạ tầng cũ.
- [Dockerfile backend](interacthub-backend/Dockerfile): Maven/JDK 21 build nhiều giai đoạn, chạy test khi package, runtime JRE với user không phải root. Maven bổ sung actuator cho healthcheck.
- [Dockerfile frontend](interacthub-frontend/Dockerfile), [nginx.conf](interacthub-frontend/nginx.conf): phục vụ static bundle, proxy REST/SockJS/WebSocket, SPA fallback; URL frontend `/api`, `/ws` cùng origin.
- [PostRepository.java](interacthub-backend/src/main/java/com/interacthub/repository/PostRepository.java) bỏ collection fetch khỏi query phân trang và graph nhiều List; các service đọc giữ transaction trong lúc map DTO. Có test JPA/H2 đọc nhiều media và phân trang.
- [StompAuthorizationInterceptor.java](interacthub-backend/src/main/java/com/interacthub/security/StompAuthorizationInterceptor.java): xác thực CONNECT; principal tên UUID; hạn chế SEND/SUBSCRIBE; kiểm tra thành viên hội thoại và token hết hạn/blacklist ở các frame tiếp theo. Cấu hình origin dùng chung property. Các thay đổi cần chạy lại với broker thật sau bản cuối.
- [RedisStreamConfig.java](interacthub-backend/src/main/java/com/interacthub/config/RedisStreamConfig.java): không hủy subscription do lỗi đọc tạm thời, ACK sau khi xử lý thành công, nhận lại pending; consumer cố định cho triển khai một backend. Notification có ID từ stream event để tránh insert trùng khi retry. Bản sửa xử lý nested `BUSYGROUP` và test bổ sung hiện **chưa được build lại**; không tính test mới vào số 19 đã pass.
- [PostController.java](interacthub-backend/src/main/java/com/interacthub/controller/PostController.java) nối report vào ReportService có logic blacklist; frontend login không chờ vô hạn vào STOMP và có timeout kết nối. Các luồng này chưa được xác nhận end-to-end sau toàn bộ thay đổi.
- [scripts/](scripts/): sinh env local riêng, kiểm chứng HTTP/STOMP, kiểm chứng browser; [`.env.example`](.env.example) chỉ có tên biến/giá trị không bí mật.

### Cleanup và mức sẵn sàng bàn giao

Đã chạy `docker compose --env-file .env.demo -p interacthub-demo-20261202 down --timeout 20`, **không có `-v`**. Đã xác nhận không còn container chạy của project demo và hai volume vẫn tồn tại:

- `interacthub-demo-20261202_postgres-demo`
- `interacthub-demo-20261202_redis-demo`

Sau cleanup: 5 container cũ còn nguyên và đều dừng; images khoảng 3,419 GB, cache 2,50 GB vẫn giữ; hai volume khoảng 49,35 MB vẫn giữ. Docker có thể đánh dấu volume không gắn container là reclaimable; điều này không có nghĩa được phép xóa database. Không chạy prune, xóa image/cache, reset Docker Desktop hay xóa tệp VHDX.

Đã xóa file state kiểm thử tạm có token trong `.local-demo/state.json`. Giữ `.env.demo` riêng, bị Git ignore, vì chứa cấu hình cần để dùng lại database demo; không in giá trị. Giữ các build log/kết quả không chứa secrets dưới `.local-demo/`, cũng bị Git ignore.

**Mức sẵn sàng:** đã có cấu hình để tiếp tục build/kiểm thử trên Linux, nhưng **chưa đủ để tuyên bố sẵn sàng demo hoặc deploy EC2**. Còn phải build/test source cuối; khởi động đạt health; chạy lại các luồng thật đặc biệt feed/report/STOMP/Redis; điền Cloudinary và kiểm tra ảnh thật; chạy browser và restart/persistence. Không tiếp tục build local trong phần điều chỉnh dung lượng này; không tự triển khai EC2.

## Kết quả triển khai EC2 — cập nhật 02/12/2026

Phạm vi AWS đã được người dùng cho phép thay cho giới hạn trước đó: dùng SSH/SCP trên EC2 riêng `18.143.88.206`, cài Docker, chuyển source chưa commit, build/chạy/sửa trong scope demo và HTTPS. Không tạo thêm EC2/EBS/domain/load balancer hay tài nguyên AWS khác; không push Git. Docker local không được khởi động lại, volumes local giữ nguyên.

### Kết quả thực tế

| Hạng mục | Kết quả |
| --- | --- |
| Server | Ubuntu 26.04.1 thực tế; lúc đầu còn 36 GiB trống, khoảng 7,1 GiB RAM khả dụng. Sau build khoảng 32 GiB ổ trống |
| Công cụ trên EC2 | Docker Engine 29.10.1, Compose 5.8.1, Node 22.22.1; backend build bằng Maven/JDK 21 trong container |
| Chuyển source | Gói đầu khoảng 265 KB; SHA-256 từng file đối chiếu thành công cho 251 file ở lần chuyển đầu, bao gồm source chưa commit. Không có .git/node_modules/target/cache/key/env thật trong archive; các cập nhật sau được chuyển qua SCP |
| Secrets | `.env.demo` chuyển riêng qua SCP, mode 600, thư mục app mode 700. Không in giá trị. Bản sao SSH key dùng ACL riêng; key gốc không bị sửa |
| Web | https://18.143.88.206/ trả 200 từ bên ngoài; HTTP 301 sang HTTPS, không dùng tùy chọn bỏ qua xác minh TLS |
| Certificate | Let’s Encrypt IP certificate production, hết hạn 08/12/2026; timer renewal bật, dry-run renewal thành công. Không mua SSL hoặc domain. [Cơ chế chứng chỉ IP](https://letsencrypt.org/2026/03/11/shorter-certs-certbot) |
| Health/network | 4 dịch vụ healthy; chỉ web public 80/443; PostgreSQL/Redis/backend nằm nội bộ; 18080 chỉ loopback |
| Maven | **20 test pass** trên EC2; gồm unit/mock, MockMvc và JPA/H2 với Redis/Cloudinary mock. Đây không phải 20 test tích hợp mọi dịch vụ thật |
| HTTP/STOMP thật | Register/login/refresh/logout, profile, text post/feed/detail, trending Redis, like/comment và notification, friend request/accept/list, private chat queue/history/typing/read đều pass |
| Phân quyền thật | STOMP thiếu/sai/revoked JWT bị chặn; outsider không subscribe/typing hội thoại riêng, không publish giả vào broker, không subscribe queue trực tiếp; REST admin chặn user thường |
| Report/admin thật | Ghi/xem/clear report, tự blacklist sau ngưỡng, feed loại bài blacklist, admin xóa bài kiểm thử đều pass |
| Browser bên ngoài | **6 nhóm kiểm tra Chrome pass**: đăng nhập/feed, tạo bài React, refresh deep links, chat hai tài khoản qua SockJS, admin page, không lỗi JavaScript chưa bắt hoặc HTTP 5xx trên các trang đã đi qua |
| Restart | Restart cả stack, so sánh số dòng bảng nghiệp vụ trước/sau không đổi; Redis canary còn nguyên. Profile/post/comment/like/friendship/chat/notification đọc lại đúng và private chat sau restart pass |
| Backup | Đã tạo backup PostgreSQL/Redis/config riêng; `pg_restore --list` đọc được dump. Backup mới sau kiểm tra restart: `/home/ubuntu/interacthub-demo/backups/20261201T183225Z` (UTC). File riêng mode 600; chưa thử full restore sang một máy mới |
| Cloudinary | Vẫn **BLOCKED** vì thiếu `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`; chưa thể xác nhận upload/read ảnh thật |

Lỗi được xử lý khi kiểm chứng EC2: nested `BUSYGROUP` và vòng phụ thuộc executor đã hết cản startup; các sửa JPA/feed/queue/auth/report trước đó được kiểm chứng với dịch vụ thật. Browser phát hiện `/api/hashtag/trending` trả 500; đã bổ sung mapping tới HashtagService Redis có sẵn, giới hạn tham số và chạy lại browser pass. Có hai lỗi trong harness được chỉnh rõ: payload like cần `userId` theo DTO hiện tại và test POST phải dùng HTTPS trực tiếp sau khi bật redirect HTTP 301.

### Giới hạn và việc còn lại

- **Có thể demo phần core đã kiểm chứng tại link HTTPS. Chưa hoàn tất toàn bộ scope có ảnh** cho đến khi cấu hình Cloudinary và kiểm tra upload/read thật. Avatar/story/video cũng chưa được xác nhận qua Cloudinary.
- Script browser kiểm tra những trang/luồng nêu trên, không phải toàn bộ thiết bị/trình duyệt, tải lớn hoặc kiểm toán bảo mật đầy đủ. Lint cũ 22 lỗi/2 cảnh báo chưa được dọn toàn bộ.
- API bài theo hashtag vẫn là stub, gợi ý bạn bè/chatbot và các placeholder UI đã liệt kê ở mục 4 chưa trở thành chức năng hoàn thiện. Không đưa chúng vào phần demo cam kết.
- Access-token blacklist và rate limiter vẫn nằm trong bộ nhớ backend; riêng kết quả chặn token thu hồi đã kiểm tra trong cùng vòng đời tiến trình, không khẳng định token blacklist bền qua restart. Chưa triển khai nhiều backend.
- Tài khoản demo và admin được lưu trong file riêng `.local-demo/demo-access.json`, không có mật khẩu/token trong báo cáo. Tài khoản/dữ liệu kiểm thử riêng được tạo, không xóa dữ liệu có sẵn của nhóm.
- Giữ EC2 chạy để phục vụ demo; chưa stop/terminate máy hay xóa volume. Hướng dẫn backup, khôi phục thận trọng và dọn tài nguyên nằm trong [README](README.md). Mục tiêu 5 USD không tự giới hạn hóa đơn; task chưa xác minh số tiền thực tế trên AWS Billing.
