upstream # 🌐 InteractHub Backend (Java Spring Boot 3.x)

## 🛠️ Công nghệ Sử dụng (Tech Stack)

| Hạng mục                  | Công nghệ                                      |    Phiên bản     |
| :------------------------ | :--------------------------------------------- | :--------------: |
| **Ngôn ngữ**              | Java (LTS)                                     |       `21`       |
| **Framework chính**       | Spring Boot                                    |     `3.3.6`      |
| **ORM / Data Access**     | Spring Data JPA (Hibernate)                    |     `3.3.6`      |
| **Cơ sở dữ liệu**         | PostgreSQL                                     |      `16+`       |
| **Xác thực & Bảo mật**    | Spring Security + JJWT (HmacSHA256)            | `6.x` / `0.12.6` |
| **Mã hóa mật khẩu**       | BCrypt Password Encoder                        |        -         |
| **Lưu trữ Media**         | Cloudinary Java SDK                            |     `1.38.0`     |
| **Tài liệu API**          | Springdoc OpenAPI (Swagger UI)                 |     `2.7.0`      |
| **Validation**            | Jakarta Bean Validation (`jakarta.validation`) |        -         |
| **Boilerplate Reduction** | Project Lombok                                 |     `1.18.x`     |
| **Testing**               | JUnit 5 + Mockito + Spring Boot Test           |        -         |
| **Công cụ Build**         | Gradle (Kotlin DSL) & Apache Maven song song   |        -         |

---

## 📁 Cấu trúc Thư mục Dự án

```
interacthub-backend/
├── build.gradle.kts                  # Cấu hình build Gradle (Kotlin DSL)
├── pom.xml                           # Cấu hình build Maven (dùng để xác minh độc lập)
├── settings.gradle.kts               # Cấu hình tên project Gradle
├── README.md                         # Tài liệu hướng dẫn này
└── src/
    ├── main/
    │   ├── java/com/interacthub/
    │   │   ├── InteractHubApplication.java  # Main Application Runner
    │   │   ├── config/               # Cấu hình Security, Cloudinary, CORS, DataSeeder
    │   │   │   ├── CloudinaryConfig.java
    │   │   │   ├── CorsConfig.java
    │   │   │   ├── DataSeeder.java   # Tự động seed tài khoản Admin khi khởi chạy
    │   │   │   └── SecurityConfig.java
    │   │   ├── controller/           # Tầng REST Controllers (11 controllers)
    │   │   │   ├── BaseController.java        # Helper trích xuất currentUserId từ Token
    │   │   │   ├── AuthController.java        # Đăng ký, Đăng nhập
    │   │   │   ├── PostController.java        # CRUD bài viết, Feed phân trang, Repost, Report
    │   │   │   ├── CommentController.java     # Bình luận gốc & Reply phân cấp
    │   │   │   ├── ProfileController.java     # Hồ sơ cá nhân, đổi mật khẩu, avatar, follow
    │   │   │   ├── InteractionController.java # Like toggle & Comment nhanh
    │   │   │   ├── FriendController.java      # Gửi/nhận lời mời, danh sách bạn bè
    │   │   │   ├── ChatController.java        # Danh sách hội thoại, lịch sử tin nhắn
    │   │   │   ├── StoryController.java       # Story 24h (global & bạn bè)
    │   │   │   ├── NotificationController.java# Xem & đánh dấu đã đọc thông báo
    │   │   │   ├── HashtagController.java     # Tra cứu bài viết theo hashtag
    │   │   │   └── ModerationController.java  # Admin kiểm duyệt bài viết vi phạm
    │   │   ├── dto/                  # Data Transfer Objects (Records & Lombok)
    │   │   │   ├── auth/             # LoginRequest, RegisterRequest, AuthResponse
    │   │   │   ├── chat/             # ConversationDto, MessageDto,...
    │   │   │   ├── comment/          # CommentRequest, RecommentRequest, CommentResponse
    │   │   │   ├── common/           # ApiResponse, PagedResponse
    │   │   │   ├── friend/           # FriendDto
    │   │   │   ├── interaction/      # LikeRequest, InteractionResponse
    │   │   │   ├── media/            # MediaUploadResultDto
    │   │   │   ├── moderation/       # ReportedPostSummaryDto, PostReportDetailDto
    │   │   │   ├── notification/     # NotificationResponse
    │   │   │   ├── post/             # PostResponse, PostDetailResponse, RepostRequest,...
    │   │   │   ├── profile/          # ProfileResponse, UpdateProfileRequest,...
    │   │   │   └── story/            # StoryResponse, CreateStoryRequest
    │   │   ├── entity/               # JPA Entities (14 entities, 3 enums, 3 embeddables)
    │   │   │   ├── User.java
    │   │   │   ├── Post.java
    │   │   │   ├── Comment.java
    │   │   │   ├── Like.java & LikeId.java
    │   │   │   ├── Conversation.java
    │   │   │   ├── Friendship.java & FriendshipId.java
    │   │   │   ├── Message.java
    │   │   │   ├── Notification.java
    │   │   │   ├── Hashtag.java
    │   │   │   ├── PostHashtag.java & PostHashtagId.java
    │   │   │   ├── PostMedia.java
    │   │   │   ├── PostReport.java
    │   │   │   ├── Story.java
    │   │   │   └── enums/            # MediaType, FriendshipStatus, NotificationType
    │   │   ├── exception/            # Xử lý ngoại lệ toàn cục
    │   │   │   ├── BadRequestException.java
    │   │   │   ├── DuplicateResourceException.java
    │   │   │   ├── ResourceNotFoundException.java
    │   │   │   ├── UnauthorizedException.java
    │   │   │   └── GlobalExceptionHandler.java # @RestControllerAdvice chuẩn hóa JSON lỗi
    │   │   ├── repository/           # Spring Data JPA Repositories (13 interfaces)
    │   │   ├── security/             # JWT & Custom UserDetails
    │   │   │   ├── JwtTokenProvider.java
    │   │   │   ├── JwtAuthenticationFilter.java
    │   │   │   ├── CustomUserDetails.java
    │   │   │   └── CustomUserDetailsService.java
    │   │   └── service/              # Nghiệp vụ hệ thống (14 services)
    │   │       ├── AuthService.java
    │   │       ├── PostService.java
    │   │       ├── CommentService.java
    │   │       ├── ProfileService.java
    │   │       ├── FriendService.java
    │   │       ├── ChatService.java
    │   │       ├── StoryService.java
    │   │       ├── InteractionService.java
    │   │       ├── NotificationService.java
    │   │       ├── HashtagService.java
    │   │       ├── CloudinaryService.java
    │   │       ├── ReportService.java
    │   │       ├── StoryCleanupService.java   # @Scheduled dọn story hết hạn mỗi 1 giờ
    │   │       └── PresenceService.java
    │   └── resources/
    │       ├── application.yml       # Cấu hình chính thức
    │       └── application-dev.yml   # Cấu hình môi trường dev (show-sql)
    └── test/
        └── java/com/interacthub/
            └── service/
                └── AuthServiceTest.java       # Unit Test với JUnit 5 & Mockito
```

---

## 🚀 Hướng dẫn Cài đặt & Khởi chạy (Getting Started)

### 1. Yêu cầu Tiên quyết (Prerequisites)

- **JDK 21** trở lên ([Eclipse Adoptium Temurin 21](https://adoptium.net/))
- **PostgreSQL 14+** đang chạy trên máy hoặc qua Docker
- **Maven 3.9+** hoặc **Gradle 8.5+**

### 2. Cấu hình Cơ sở Dữ liệu & Môi trường

Tạo cơ sở dữ liệu PostgreSQL:

```sql
CREATE DATABASE interacthub;
```

Cập nhật thông số kết nối trong [`src/main/resources/application.yml`](src/main/resources/application.yml) hoặc khai báo qua biến môi trường:

```yaml
spring:
  datasource:
    url: jdbc:postgresql://localhost:5432/interacthub
    username: postgres
    password: ${DB_PASSWORD:postgres}

app:
  jwt:
    secret: ${JWT_SECRET:defaultSecretKeyThatShouldBeChangedInProductionAndMustBeLongEnoughForHS256Algorithm}
    expiration-ms: 86400000 # 24 giờ
  cloudinary:
    cloud-name: ${CLOUDINARY_CLOUD_NAME:demo}
    api-key: ${CLOUDINARY_API_KEY:key}
    api-secret: ${CLOUDINARY_API_SECRET:secret}
  seed:
    admin-email: admin@interacthub.com
    admin-password: ${ADMIN_PASSWORD:Admin@123}
```

> [!NOTE]
> Khi ứng dụng khởi động lần đầu, `DataSeeder` sẽ tự động tạo tài khoản quản trị viên:
>
> - **Email:** `admin@interacthub.com`
> - **Mật khẩu:** `Admin@123`
> - **Role:** `ROLE_ADMIN`

### 3. Biên dịch và Khởi chạy Ứng dụng

**Sử dụng Maven:**

```bash
# Biên dịch
mvn clean compile

# Chạy ứng dụng
mvn spring-boot:run
```

**Sử dụng Gradle (nếu máy đã cài Gradle):**

```bash
# Biên dịch
gradle build -x test

# Chạy ứng dụng
gradle bootRun
```

Ứng dụng sẽ khởi động tại cổng mặc định: `http://localhost:8080`.

### 4. Tài liệu Swagger UI / OpenAPI

Sau khi chạy ứng dụng, truy cập giao diện tương tác API tại:

- **Swagger UI:** [http://localhost:8080/swagger-ui.html](http://localhost:8080/swagger-ui.html)
- **OpenAPI JSON Spec:** [http://localhost:8080/v3/api-docs](http://localhost:8080/v3/api-docs)

---

## 📡 Danh mục API Endpoints Chính

Tất cả các endpoint (trừ Auth và Swagger) đều yêu cầu Header: `Authorization: Bearer <JWT_TOKEN>`.

### 1. Xác thực (`/api/auth`)

| Method | Endpoint             | Mô tả                              | Quyền  |
| :----: | :------------------- | :--------------------------------- | :----: |
| `POST` | `/api/auth/register` | Đăng ký tài khoản người dùng mới   | Public |
| `POST` | `/api/auth/login`    | Đăng nhập và nhận JWT Bearer Token | Public |

### 2. Bài viết (`/api/post`)

|  Method  | Endpoint                    | Mô tả                                                          | Quyền |
| :------: | :-------------------------- | :------------------------------------------------------------- | :---: |
|  `GET`   | `/api/post/feed`            | Lấy bảng tin bài viết phân trang (Cursor-based)                | User  |
|  `GET`   | `/api/post/{postId}`        | Chi tiết bài viết kèm danh sách bình luận đệ quy               | User  |
|  `POST`  | `/api/post`                 | Đăng bài viết mới (hỗ trợ `multipart/form-data` kèm ảnh/video) | User  |
| `DELETE` | `/api/post/{postId}`        | Xóa bài viết cá nhân                                           | User  |
|  `POST`  | `/api/post/{postId}/repost` | Chia sẻ lại (Repost - giới hạn 1 cấp lồng nhau)                | User  |
|  `POST`  | `/api/post/{postId}/report` | Báo cáo vi phạm bài viết                                       | User  |

### 3. Bình luận (`/api/comments`)

| Method | Endpoint                         | Mô tả                                        | Quyền |
| :----: | :------------------------------- | :------------------------------------------- | :---: |
| `GET`  | `/api/comments/post/{postId}`    | Danh sách cây bình luận của bài viết         | User  |
| `POST` | `/api/comments`                  | Thêm bình luận gốc vào bài viết              | User  |
| `POST` | `/api/comments/{parentId}/reply` | Trả lời bình luận (giới hạn phân cấp 1 tầng) | User  |

### 4. Hồ sơ Cá nhân (`/api/profile`)

| Method | Endpoint                          | Mô tả                                          | Quyền |
| :----: | :-------------------------------- | :--------------------------------------------- | :---: |
| `GET`  | `/api/profile/me`                 | Xem thông tin tài khoản hiện tại               | User  |
| `GET`  | `/api/profile/{userId}`           | Xem trang cá nhân người dùng khác              | User  |
| `PUT`  | `/api/profile/me`                 | Cập nhật thông tin tiểu sử, ngày sinh, địa chỉ | User  |
| `POST` | `/api/profile/change-password`    | Đổi mật khẩu cá nhân                           | User  |
| `POST` | `/api/profile/upload-avatar`      | Upload ảnh đại diện lên Cloudinary             | User  |
| `POST` | `/api/profile/{userId}/follow`    | Bật/tắt theo dõi (Follow / Unfollow toggle)    | User  |
| `GET`  | `/api/profile/{userId}/followers` | Danh sách người đang theo dõi                  | User  |
| `GET`  | `/api/profile/{userId}/following` | Danh sách người mình đang theo dõi             | User  |

### 5. Tương tác Nhanh (`/api/interaction`)

| Method | Endpoint                   | Mô tả                                     | Quyền |
| :----: | :------------------------- | :---------------------------------------- | :---: |
| `POST` | `/api/interaction/like`    | Thả / Bỏ tim bài viết (Idempotent toggle) | User  |
| `POST` | `/api/interaction/comment` | Bình luận nhanh bài viết                  | User  |

### 6. Bạn bè (`/api/friends`)

| Method | Endpoint                         | Mô tả                             | Quyền |
| :----: | :------------------------------- | :-------------------------------- | :---: |
| `POST` | `/api/friends/request/{userId}`  | Gửi lời mời kết bạn               | User  |
| `POST` | `/api/friends/accept/{senderId}` | Chấp nhận lời mời kết bạn         | User  |
| `POST` | `/api/friends/reject/{senderId}` | Từ chối lời mời kết bạn           | User  |
| `POST` | `/api/friends/cancel/{userId}`   | Hủy lời mời kết bạn đã gửi        | User  |
| `POST` | `/api/friends/unfriend/{userId}` | Hủy quan hệ bạn bè                | User  |
| `GET`  | `/api/friends/list`              | Danh sách bạn bè hiện tại         | User  |
| `GET`  | `/api/friends/requests`          | Danh sách lời mời kết bạn đã nhận | User  |

### 7. Trò chuyện (`/api/chat`)

| Method | Endpoint                                | Mô tả                                              | Quyền |
| :----: | :-------------------------------------- | :------------------------------------------------- | :---: |
| `GET`  | `/api/chat/conversations`               | Danh sách các cuộc trò chuyện gần nhất             | User  |
| `POST` | `/api/chat/conversations`               | Tạo mới hoặc mở cuộc trò chuyện 1-1                | User  |
| `GET`  | `/api/chat/conversations/{id}/messages` | Lấy lịch sử tin nhắn (phân trang lùi theo cursor)  | User  |
| `PUT`  | `/api/chat/conversations/{id}/read`     | Đánh dấu tất cả tin nhắn trong hội thoại là đã đọc | User  |

### 8. Tin 24 Giờ (`/api/story`)

|  Method  | Endpoint               | Mô tả                                          | Quyền |
| :------: | :--------------------- | :--------------------------------------------- | :---: |
|  `GET`   | `/api/story/global`    | Danh sách tin công khai còn hiệu lực 24h       | User  |
|  `GET`   | `/api/story/local`     | Danh sách tin từ bạn bè/following còn hiệu lực | User  |
|  `POST`  | `/api/story`           | Đăng story kèm ảnh/video và caption            | User  |
| `DELETE` | `/api/story/{storyId}` | Xóa story cá nhân                              | User  |

### 9. Thông báo (`/api/notification`)

|  Method  | Endpoint                      | Mô tả                               | Quyền |
| :------: | :---------------------------- | :---------------------------------- | :---: |
|  `GET`   | `/api/notification`           | Danh sách thông báo mới nhất        | User  |
| `PATCH`  | `/api/notification/{id}/read` | Đánh dấu thông báo cụ thể là đã đọc | User  |
| `PATCH`  | `/api/notification/read-all`  | Đánh dấu tất cả thông báo là đã đọc | User  |
| `DELETE` | `/api/notification/{id}`      | Xóa thông báo                       | User  |

### 10. Hashtag (`/api/hashtag`)

| Method | Endpoint                       | Mô tả                               | Quyền |
| :----: | :----------------------------- | :---------------------------------- | :---: |
| `GET`  | `/api/hashtag/{hashtag}/posts` | Lọc danh sách bài viết theo hashtag | User  |

### 11. Kiểm duyệt Quản trị (`/api/admin/moderation`)

|  Method  | Endpoint                                       | Mô tả                                         | Quyền |
| :------: | :--------------------------------------------- | :-------------------------------------------- | :---: |
|  `GET`   | `/api/admin/moderation/reported-posts`         | Thống kê danh sách bài viết bị báo cáo        | Admin |
|  `GET`   | `/api/admin/moderation/posts/{postId}/reports` | Xem chi tiết lý do và người báo cáo bài viết  | Admin |
|  `POST`  | `/api/admin/moderation/posts/{postId}/approve` | Duyệt xử phạt và xóa bài viết vi phạm         | Admin |
| `DELETE` | `/api/admin/moderation/posts/{postId}/reports` | Hủy bỏ các báo cáo cho bài viết không vi phạm | Admin |

---

## 🧪 Kiểm thử (Testing)

Dự án áp dụng kiểm thử đơn vị với **JUnit 5** và **Mockito**:

```bash
mvn test
```

Kết quả kiểm thử lớp dịch vụ xác thực:

```text
[INFO] Running com.interacthub.service.AuthServiceTest
[INFO] Tests run: 4, Failures: 0, Errors: 0, Skipped: 0, Time elapsed: 2.061 s
[INFO] BUILD SUCCESS
```

---

## 🗺️ Lộ trình Chuyển đổi (Migration Roadmap)

- [x] **Phase 1: Core Foundation & Basic CRUD**
  - Khởi tạo kiến trúc phân tầng Spring Boot 3.x với Java 21.
  - Chuyển đổi toàn diện 14 Entities sang JPA/Hibernate, hỗ trợ PostgreSQL.
  - Triển khai 14 Services, 13 JpaRepositories và 11 REST Controllers.
  - Hoàn thiện 100% biên dịch sạch và kiểm thử đơn vị cơ bản.
- [ ] **Phase 2: Security & Authentication**
  - Làm mịn luồng JWT (Refresh Token, Token Revocation, Blacklist).
  - Phân quyền động chi tiết (Method Security `@PreAuthorize`).
  - Thêm bộ lọc giới hạn tần suất request (Rate Limiting Filter / Bucket4j).
- [ ] **Phase 3: Real-time Communication & Caching**
  - Thay thế SignalR bằng **Spring WebSocket + STOMP** (`/topic`, `/queue`).
  - Tích hợp **Spring Data Redis**: Cache bài viết hot, Redis Set lưu Presence (Online/Offline) và Blacklist bài viết.
  - Tích hợp Redis Streams & Consumer Container thay thế Worker microservice.
- [ ] **Phase 4: Graph Database & Production Deployment**
  - Tích hợp **Spring Data Neo4j**: Quản lý đồ thị quan hệ bạn bè, thuật toán gợi ý bài viết (3-hop Cypher traversal).
  - Cấu hình Dockerfile đa tầng & Docker Compose (Spring Boot + PostgreSQL + Redis + Neo4j).

## Demo 02/12/2026 — cấu hình Compose đang kiểm chứng

Stack demo mới ở [compose.yml](compose.yml) gồm Nginx/React, Spring Boot, PostgreSQL và Redis; media vẫn qua Cloudinary. Không dùng Neo4j cho scope demo này. Compose hạ tầng cũ tại backend được giữ nguyên.

**Trạng thái cập nhật 02/12:** Docker local đã dừng và volumes local được giữ. Đã triển khai lên EC2 theo phạm vi được cho phép sau đó; xem mục EC2 cuối trang và [kết quả kiểm chứng](PROJECT_AUDIT.md). Các lệnh ngay dưới đây mô tả cách chạy Compose cơ bản; bản EC2 dùng thêm `compose.ec2.yml`.

Các lệnh dưới đây là hướng dẫn cho lần kiểm chứng tiếp theo, không tự tạo tài nguyên AWS:

```sh
# Từ root repo trên máy kiểm thử Linux có Python 3 và Docker Compose:
python3 scripts/init-demo.py
# Điền Cloudinary trong .env.demo qua kênh riêng; không in hoặc commit secrets.
docker compose --env-file .env.demo -p interacthub-demo-20261202 config --quiet
docker compose --env-file .env.demo -p interacthub-demo-20261202 up -d --build --wait
node scripts/verify-demo.mjs
# Sau khi xác minh lần đầu thành công, kiểm tra restart và dữ liệu:
docker compose --env-file .env.demo -p interacthub-demo-20261202 restart
docker compose --env-file .env.demo -p interacthub-demo-20261202 up -d --wait
node scripts/verify-demo.mjs --restart-check
# Dừng/gỡ container và network, giữ database:
docker compose --env-file .env.demo -p interacthub-demo-20261202 down
```

`init-demo.py` tạo secrets ngẫu nhiên nếu `.env.demo` chưa tồn tại và không ghi đè file đã có. Ba biến ảnh thật cần điền là `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`. Web mặc định chỉ bind localhost cổng 18080; chưa cấu hình public access/TLS cho EC2.

Script HTTP/STOMP cần Node 22+; script browser cần dependencies frontend và Chrome, có thể đặt đường dẫn qua `DEMO_CHROME`. Suite E2E cũ còn contract khác backend Java; kết quả kiểm chứng EC2 bên dưới dùng các script trong `scripts/`. Khi dùng lại dữ liệu, giữ đúng `.env.demo` và tên project để gắn lại các volume. Không chạy `down -v`, volume prune hoặc reset Docker Desktop để dọn demo.

## EC2 demo đang chạy — cập nhật 02/12/2026

Link: **https://18.143.88.206/**. HTTP chuyển sang HTTPS, certificate IP Let’s Encrypt được tin cậy, hiện hết hạn ngày 08/12/2026. Tự kiểm tra gia hạn hai lần/ngày bằng `interacthub-cert-renew.timer`; thử gia hạn bằng staging đã thành công và không thay certificate production.

Server thực tế là Ubuntu **26.04.1**, khác thông tin 24.04 ban đầu. Thư mục triển khai: `/home/ubuntu/interacthub-demo`. Chỉ web mở cổng 80/443; DB/Redis/backend không publish cổng host. Cổng 18080 chỉ bind loopback. Không tạo tài nguyên AWS mới.

Đã pass: 20 test Maven (có mock và H2), kiểm chứng HTTP/STOMP với PostgreSQL/Redis thật, 6 kiểm tra Chrome từ bên ngoài gồm login/feed/tạo bài/deep link/chat hai tài khoản/admin và không có lỗi JavaScript chưa bắt/HTTP 5xx ở các trang kiểm tra. Đã restart đầy đủ stack, số dòng các bảng nghiệp vụ không đổi, Redis canary còn nguyên; đọc lại profile/post/comment/like/friend/chat/notification và chat sau restart pass. Chưa kiểm chứng ảnh thật vì Cloudinary chưa được cấu hình.

File `.local-demo/demo-access.json` trên máy local có hai tài khoản thường và admin để demo, chỉ lưu riêng và không commit. Không đưa mật khẩu/token vào issue hoặc log. Bạn cũng có thể đăng ký tài khoản mới trên giao diện.

Các lệnh quản lý sau chạy **trên EC2**:

```sh
cd /home/ubuntu/interacthub-demo
sudo bash deploy/demo-compose.sh ps
DEMO_URL=https://18.143.88.206 node scripts/verify-demo.mjs
sudo bash deploy/backup-demo.sh
# Gián đoạn ngắn để kiểm tra restart; không xóa dữ liệu:
sudo bash deploy/verify-restart.sh
```

Backup nằm trong `backups/<UTC timestamp>/`: `postgres.dump`, `redis.rdb`, `private-config.tar.gz`, TOC và checksum. Script đã chạy thực tế; dump PostgreSQL được đọc bằng `pg_restore --list`. Archive cấu hình chứa secrets/khóa certificate, phải giữ riêng; các file mode 600. Backup trên cùng EC2 chưa bảo vệ trước việc xóa ổ EBS, nên cần tải bản backup ra nơi lưu riêng trước khi hủy máy.

Khôi phục phải thực hiện vào môi trường/database mới, kiểm tra backup trước; không dùng lệnh restore có tùy chọn xóa dữ liệu lên database đang demo. Redis snapshot cần mật khẩu/cấu hình khớp. Chưa thực hiện khôi phục đầy đủ vào một server mới.

Sau buổi demo, **dừng container không dừng phí EC2**. Nếu cần giữ máy/dữ liệu, dùng EC2 Console → Instance state → Stop instance; EBS vẫn phát sinh phí lưu trữ. Nếu muốn kết thúc hoàn toàn, tải/kiểm tra backup rồi tự chọn Terminate instance và kiểm tra các EBS volume/snapshot còn giữ lại trước khi quyết định xóa. Task này không tự stop/terminate EC2, xóa volume hay tạo snapshot. Xem [AWS: stop/start](https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/how-ec2-instance-stop-start-works.html), [AWS: kiểm tra tài nguyên còn tính phí](https://docs.aws.amazon.com/awsaccountbilling/latest/aboutv2/checklistforunwantedcharges.html).

Public IP tự cấp có thể thay đổi sau Stop/Start; khi đó phải cập nhật origin/nginx và cấp lại chứng chỉ cho IP mới. Mục tiêu 5 USD là mục tiêu sử dụng, chưa phải giới hạn tự động; task chưa truy cập hóa đơn để xác nhận chi phí thực tế.
