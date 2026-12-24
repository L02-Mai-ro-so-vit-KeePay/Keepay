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

| Biến                      | Giá trị                        | Ghi chú                                                                                 |
| ------------------------- | ------------------------------ | --------------------------------------------------------------------------------------- |
| `RAILWAY_DOCKERFILE_PATH` | `apps/server/Dockerfile`       | Dockerfile không nằm ở thư mục gốc                                                      |
| `RAILWAY_RUN_UID`         | `0`                            | Volume của Railway thuộc root; thiếu thì server không lên                               |
| `DATABASE_URL`            | `${{Postgres.DATABASE_URL}}`   | `Postgres` là tên service database                                                      |
| `JWT_SECRET`              | chuỗi ngẫu nhiên, xem bên dưới | Không dùng giá trị mẫu trong `.env.example`                                             |
| `CLIENT_IP_HEADER`        | `x-real-ip`                    | Thiếu thì mọi người dùng có thể bị tính chung một IP                                    |
| `BREVO_API_KEY`           | khoá API của Brevo             | Thiếu thì quên mật khẩu và thêm email không dùng được; tắt "Authorized IPs" trong Brevo |
| `MAIL_FROM`               | email đã xác nhận trong Brevo  | Địa chỉ người gửi của email mã 6 số                                                     |
| `EXPO_ACCESS_TOKEN`       | bỏ trống                       | Chỉ cần khi bật "Enhanced push security" trên Expo                                      |

`PORT` do Railway tự đặt. `UPLOAD_DIR` đã đặt sẵn là `/data/uploads` trong image.

Khoá Brevo là bí mật: dán thẳng vào Railway. Tạo `JWT_SECRET`, cũng dán thẳng vào Railway, không gửi qua chat hay commit:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
```

Đổi `JWT_SECRET` sau này sẽ đăng xuất mọi người dùng.

**Không chạy seed trên server thật**: tài khoản demo có mật khẩu công khai trong README.

## Trỏ app tới server

Server đang chạy: https://keepay-production.up.railway.app/api/v1/health

Địa chỉ API của APK nằm ở `EXPO_PUBLIC_API_URL`, profile `preview` trong `apps/mobile/eas.json`. Địa chỉ này được ghi
cứng vào APK lúc build, nên đổi domain thì phải build lại.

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
