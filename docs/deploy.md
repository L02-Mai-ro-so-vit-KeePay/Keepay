# Deploy server lên Railway

Server chạy từ image build bằng `apps/server/Dockerfile`. Khi khởi động, container tự chạy migration rồi mới mở
cổng; migration lỗi thì server không lên. Dockerfile này dùng được trên mọi nền tảng chạy container.

Không dùng `railway.json`: Railway đã ngừng khuyến nghị file này và chỉ hỗ trợ tới 01/01/2027.

## Chi phí

Cần 2 volume (PostgreSQL và ảnh bill) nên gói Free không đủ, vì gói này chỉ cho 1 volume mỗi project. Gói Trial cho
3 volume và tặng 5 USD một lần; sau đó là Hobby 5 USD/tháng. Xem lại
[bảng giá](https://docs.railway.com/reference/pricing/plans) trước khi tạo.

## Các bước

1. Tạo project mới, thêm **PostgreSQL**.
2. Thêm service từ repo GitHub này, chọn nhánh `main`. Để trống **Root Directory**, vì image cần cả
   `packages/shared`.
3. Đặt các biến môi trường ở bảng dưới cho service server.
4. Gắn **Volume** vào service server, mount path là `/data`. Thiếu bước này, ảnh bill mất sau mỗi lần deploy.
5. Trong Settings của service:
   - **Healthcheck Path**: `/api/v1/health`
   - **Networking**: tạo domain công khai
   - **Wait for CI**: bật, để bản lỗi CI không được deploy
6. Deploy rồi mở `https://<domain>/api/v1/health`, phải thấy `{"status":"ok"}`.

| Biến                      | Giá trị                         | Ghi chú                                                   |
| ------------------------- | ------------------------------- | --------------------------------------------------------- |
| `RAILWAY_DOCKERFILE_PATH` | `apps/server/Dockerfile`        | Dockerfile không nằm ở thư mục gốc                        |
| `RAILWAY_RUN_UID`         | `0`                             | Volume của Railway thuộc root; thiếu thì server không lên |
| `DATABASE_URL`            | `${{Postgres.DATABASE_URL}}`    | `Postgres` là tên service database                        |
| `JWT_SECRET`              | chuỗi ngẫu nhiên, xem bên dưới  | Không dùng giá trị mẫu trong `.env.example`               |
| `CLIENT_IP_HEADER`        | `x-real-ip`                     | Thiếu thì mọi người dùng có thể bị tính chung một IP      |
| `MAILJET_API_KEY`         | API Key của Mailjet             | Xem mục "Gửi email bằng Mailjet"                          |
| `MAILJET_SECRET_KEY`      | Secret Key của Mailjet          | Bí mật, chỉ dán vào Railway                               |
| `MAIL_FROM`               | email đã xác nhận trong Mailjet | Địa chỉ người gửi của email mã 6 số                       |
| `GOOGLE_CLIENT_ID`        | Web client ID của Google        | Xem mục "Đăng nhập bằng Google"; bỏ trống thì tắt         |
| `EXPO_ACCESS_TOKEN`       | bỏ trống                        | Chỉ cần khi bật "Enhanced push security" trên Expo        |

`PORT` do Railway tự đặt. `UPLOAD_DIR` đã đặt sẵn là `/data/uploads` trong image.

Tạo `JWT_SECRET`, dán thẳng vào Railway, không gửi qua chat hay commit:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
```

Đổi `JWT_SECRET` sau này sẽ đăng xuất mọi người dùng.

**Không chạy seed trên server thật**: tài khoản demo có mật khẩu công khai trong `docs/development.md`.

## Gửi email bằng Mailjet

Dùng cho quên mật khẩu và xác nhận email. Thiếu một trong ba biến thì server vẫn chạy, chỉ hai chức năng này báo
"KeePay chưa bật gửi email".

1. Tạo tài khoản ở https://www.mailjet.com, gói Free (200 email/ngày).
2. Trong **Account Settings**, mục **Senders & Domains**: thêm địa chỉ email sẽ dùng để gửi, rồi bấm link xác nhận
   Mailjet gửi về hộp thư đó. Người nhận thấy địa chỉ này, nên dùng email riêng của nhóm.
3. Cũng trong **Account Settings**, mở phần quản lý API key, lấy **API Key** và **Secret Key**.
4. Trên Railway, đặt `MAILJET_API_KEY`, `MAILJET_SECRET_KEY`, `MAIL_FROM` (đúng địa chỉ ở bước 2) rồi deploy lại.
5. Thử: trong app, vào Tôi, thêm email và chờ mã. Không thấy thì xem cả thư mục Spam.

Gửi lỗi thì Deploy Logs có dòng `Không gửi được email: HTTP <số> <mã lỗi>`:

- `HTTP 401`: sai API Key hoặc Secret Key, hoặc khoá đang bị Mailjet tạm khoá (`mj-0001`, cần liên hệ hỗ trợ của họ).
- `send-0008`: `MAIL_FROM` chưa được xác nhận.

## Đăng nhập bằng Google

App lấy ID token (OpenID Connect) từ Google, server tự kiểm tra chữ ký, hạn dùng và nơi nhận rồi mới cấp phiên KeePay.
Client ID không phải bí mật; không cần client secret.

1. Firebase Console, **Project settings**, app Android `dev.keepay.app`, **Add fingerprint**: dán SHA-1 của khoá ký APK
   `75:F3:A1:93:2D:27:4D:BA:E6:BC:7A:0F:B4:A4:04:DC:06:3D:FF:74`. Đổi khoá ký trên EAS thì phải thêm SHA-1 mới.
2. **Authentication**, **Sign-in method**, bật **Google** và chọn email hỗ trợ. Firebase tự tạo OAuth client.
3. Cũng ở mục Google đó, mở **Web SDK configuration**, chép **Web client ID** (dạng `...apps.googleusercontent.com`).
4. Đặt đúng giá trị đó vào hai nơi: `GOOGLE_CLIENT_ID` trên Railway và `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` trong
   `apps/mobile/eas.json` (mục `preview.env`), rồi build APK mới.

Thiếu client ID trong app thì nút Google tự ẩn. Máy báo lỗi ngay sau khi chọn tài khoản thường do SHA-1 chưa khớp.

## Trỏ app tới server

Server đang chạy: https://keepay-production.up.railway.app/api/v1/health

Địa chỉ API của APK nằm ở `EXPO_PUBLIC_API_URL`, profile `preview` trong `apps/mobile/eas.json`. Địa chỉ này được ghi
cứng vào APK lúc build, nên đổi domain thì phải build lại.

## Thông báo đẩy trên Android

App gửi qua Expo, Expo gửi tiếp qua Firebase (dự án `keepay-90e02`). Cần hai file khác nhau:

- `apps/mobile/google-services.json`: nằm trong APK, commit được. Đổi file này thì phải build lại APK.
- Khoá service account (`…firebase-adminsdk….json`): **bí mật**, chỉ tải lên expo.dev → Project settings → Credentials →
  Android → `dev.keepay.app` → FCM V1 service account key. Không commit.

Máy ảo không đăng ký được push, phải thử trên điện thoại thật. Log server có dòng Expo từ chối khi khoá sai hoặc thiếu.

## Kiểm tra giới hạn đăng nhập sau khi deploy

Server giới hạn theo IP lấy từ header `X-Real-IP` của Railway. Đã thử ngày 24/12/2026: Railway ghi đè header này nên
người dùng không giả được. Tài liệu Railway không cam kết điều đó, nên thử lại nếu đổi nền tảng hoặc đổi domain: chạy
lệnh dưới 6 lần, mỗi lần đổi số ở `X-Real-IP`.

```bash
curl -i -X POST https://<domain>/api/v1/auth/login -H "Content-Type: application/json" -H "X-Real-IP: 9.9.9.1" -d '{"phone":"0999999999","password":"sai-mat-khau"}'
```

- Lần thứ 6 trả về `429`: Railway ghi đè header, giới hạn theo IP hoạt động đúng.
- Lần thứ 6 vẫn là `401`: header giả được. Khi đó chỉ còn giới hạn 30 lần sai cho mỗi số điện thoại trong 15 phút.

Bộ đếm nằm trong bộ nhớ của server nên về 0 sau mỗi lần deploy, và chỉ đúng khi chạy một bản server.

## Chạy thử image trên máy

```bash
docker compose up -d
docker build -f apps/server/Dockerfile -t keepay-server .
docker run --rm -p 3000:3000 -e DATABASE_URL=postgresql://keepay:keepay@host.docker.internal:5432/keepay -e JWT_SECRET=chi-dung-de-chay-thu-tren-may keepay-server
```

Lệnh cuối chạy migration trên database local.

## Xem log

Mỗi request có một dòng trong **Deploy Logs**: `GET /api/v1/groups 200 12ms user=<id> id=<mã request>`. Lỗi 500 có thêm một
dòng `[Error] id=<mã request> ...` kèm vị trí lỗi trong code; client nhận mã này ở header `X-Request-Id`, nên tìm theo mã là
ra đúng lỗi. Log không chứa body, token hay IP; message lỗi của Prisma bị bỏ vì có thể chứa số điện thoại, số tài khoản.
