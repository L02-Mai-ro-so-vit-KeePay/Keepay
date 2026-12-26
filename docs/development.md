# Hướng dẫn cho lập trình viên

## Công nghệ

| Phần       | Thư mục           | Công nghệ                                                  |
| ---------- | ----------------- | ---------------------------------------------------------- |
| Ứng dụng   | `apps/mobile`     | React Native 0.86, Expo SDK 57, Expo Router, Redux Toolkit |
| Server     | `apps/server`     | NestJS 10, Prisma 6, PostgreSQL 16                         |
| Dùng chung | `packages/shared` | TypeScript, Zod: chia tiền, VietQR, schema của request     |
| Landing    | `apps/landing`    | HTML tĩnh trên GitHub Pages                                |

App và server cùng dùng công thức chia tiền và schema trong `packages/shared`, nên hai phía không lệch nhau. Chi tiết từng
tầng và sơ đồ dữ liệu ở [architecture.md](architecture.md).

## Chạy trên máy

Cần Node.js 20 trở lên (repo dùng 22, xem `.nvmrc`) và Docker.

```bash
npm install
npm run build:shared

cp apps/server/.env.example apps/server/.env
cp apps/mobile/.env.example apps/mobile/.env

docker compose up -d
npm run prisma:migrate -w @keepay/server
npm run prisma:seed -w @keepay/server

npm run start:dev -w @keepay/server
```

Mở `http://localhost:3000/api/v1/health`, thấy `{"status":"ok"}` là server đã chạy. Ở terminal khác, chạy app rồi quét mã
bằng Expo Go hoặc bấm `a` để mở máy ảo Android:

```bash
npm run start -w @keepay/mobile
```

Đăng nhập bằng tài khoản mẫu `0900000001`, `0900000002` hoặc `0900000003`, mật khẩu `password123`. Các tài khoản này chỉ có
sau khi seed trên máy bạn, không có trên server thật.

**Địa chỉ API của app** nằm ở `EXPO_PUBLIC_API_URL` trong `apps/mobile/.env`:

| Chạy app trên   | Giá trị                               |
| --------------- | ------------------------------------- |
| Máy ảo Android  | `http://10.0.2.2:3000/api/v1`         |
| iOS simulator   | `http://localhost:3000/api/v1`        |
| Điện thoại thật | `http://<IP LAN của máy>:3000/api/v1` |

## Kiểm thử

```bash
npm run check           # lint, format, typecheck và test cả ba phần
npm run test:coverage   # đo độ phủ
npm test -w @keepay/server -- debt-simplifier   # chạy riêng một test
```

Test không cần Docker hay file `.env`. Độ phủ theo dòng, đo ngày 25/12/2026:

| Phần                         | Độ phủ |
| ---------------------------- | -----: |
| `packages/shared`            |  99,3% |
| Server, tầng service         |  97,5% |
| Server, toàn bộ              |  86,8% |
| App, tầng domain             |  93,8% |
| App, toàn bộ (gồm giao diện) |  20,9% |

Giao diện app chưa có test tự động. Phân tích phần còn thiếu ở [test-coverage.md](test-coverage.md).

## Triển khai

- **Server:** Railway build từ `apps/server/Dockerfile` khi `main` có thay đổi. Các bước và biến môi trường ở
  [deploy.md](deploy.md).
- **Landing:** GitHub Pages, workflow `pages.yml`.
- **APK:** build bằng EAS với profile `preview` trong `apps/mobile/eas.json`.

## Sự cố thường gặp

- **App gọi API bị timeout trên máy ảo Android:** `localhost` trong máy ảo không phải máy bạn, hãy dùng `10.0.2.2`.
- **Sửa `packages/shared` mà không thấy thay đổi:** chạy lại `npm run build:shared`, vì app và server dùng bản trong `dist/`.
- **`prisma generate` báo 403 Forbidden:** mạng đang chặn `binaries.prisma.sh`. Đặt
  `PRISMA_ENGINES_CHECKSUM_IGNORE_MISSING=1` rồi chạy lại.
- **Server báo thiếu `JWT_SECRET` hoặc `DATABASE_URL`:** kiểm tra đã tạo `apps/server/.env` từ file mẫu chưa.
