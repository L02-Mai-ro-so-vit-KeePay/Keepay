<div align="center">

<img src="apps/mobile/assets/icon.png" alt="Logo KeePay" width="96" />

# KeePay

**Chia tiền nhóm và trả nhau bằng mã VietQR**

[![CI](https://github.com/L02-Mai-ro-so-vit-KeePay/Keepay/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/L02-Mai-ro-so-vit-KeePay/Keepay/actions/workflows/ci.yml)
![Expo SDK 57](https://img.shields.io/badge/Expo_SDK-57-1f1f1f)
![NestJS 10](https://img.shields.io/badge/NestJS-10-e0234e)
![PostgreSQL 16](https://img.shields.io/badge/PostgreSQL-16-336791)
![TypeScript 5](https://img.shields.io/badge/TypeScript-5-3178c6)

[Trang giới thiệu](https://l02-mai-ro-so-vit-keepay.github.io/Keepay/) |
[Tải APK Android](https://drive.google.com/file/d/1nbCfnBaZCPmf0iAO78oyUh8a0W43-PdL/view) |
[Tài liệu API](https://keepay-production.up.railway.app/docs)

</div>

KeePay ghi lại các khoản chi chung của nhóm, tính ai còn nợ ai và tạo sẵn mã VietQR đúng số tiền, đúng người nhận. KeePay
không giữ tiền: người dùng chuyển khoản bằng app ngân hàng của mình, và khoản nợ chỉ được trừ khi người nhận xác nhận.

<div align="center">

|                                         Trang chủ                                          |                                        Chia tiền                                         |                                   Trả bằng VietQR                                   |                                 Xác nhận đã nhận                                 |
| :----------------------------------------------------------------------------------------: | :--------------------------------------------------------------------------------------: | :---------------------------------------------------------------------------------: | :------------------------------------------------------------------------------: |
| <img src="docs/images/trang-chu.png" alt="Trang chủ với các việc cần xử lý" width="190" /> | <img src="docs/images/ghi-khoan-chi.png" alt="Màn chia tiền cho ba người" width="190" /> | <img src="docs/images/tra-tien.png" alt="Màn trả tiền với mã VietQR" width="190" /> | <img src="docs/images/xac-nhan.png" alt="Màn báo đã nhận đủ tiền" width="190" /> |

</div>

## Tính năng

- **Ghi khoản chi:** chia đều, theo số tiền hoặc theo phần trăm, kèm ảnh hoá đơn.
- **Công nợ rút gọn:** gộp các khoản chi thành ít lần chuyển tiền hơn.
- **Trả bằng VietQR:** mã có sẵn số tiền và người nhận, mở nhanh app ngân hàng hoặc lưu ảnh mã.
- **Xác nhận hai bên:** người trả báo đã chuyển, người nhận xác nhận thì nợ mới được trừ.
- **Nhắc khéo:** KeePay nhắc người nợ mà không nêu tên người nhờ nhắc.
- **Link xem nợ trên web:** gửi cho bạn chưa cài app, có hạn 7 ngày và tắt được.
- **Bạn bè và nhóm:** kết bạn bằng số điện thoại, email, mã QR hoặc link, lưu trữ nhóm khi đã huề.
- **Tài khoản:** đăng nhập bằng số điện thoại hoặc Google, lấy lại mật khẩu qua email, thông báo đẩy.

## Công nghệ

| Phần       | Thư mục           | Công nghệ                                                  |
| ---------- | ----------------- | ---------------------------------------------------------- |
| Ứng dụng   | `apps/mobile`     | React Native 0.86, Expo SDK 57, Expo Router, Redux Toolkit |
| Server     | `apps/server`     | NestJS 10, Prisma 6, PostgreSQL 16                         |
| Dùng chung | `packages/shared` | TypeScript, Zod: chia tiền, VietQR, schema của request     |
| Landing    | `apps/landing`    | HTML tĩnh trên GitHub Pages                                |

App và server cùng dùng công thức chia tiền và schema trong `packages/shared`, nên hai phía không lệch nhau. Chi tiết từng
tầng và sơ đồ dữ liệu ở [docs/architecture.md](docs/architecture.md).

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

Giao diện app chưa có test tự động. Phân tích phần còn thiếu ở [docs/test-coverage.md](docs/test-coverage.md).

## Triển khai

- **Server:** Railway build từ `apps/server/Dockerfile` khi `main` có thay đổi. Các bước và biến môi trường ở
  [docs/deploy.md](docs/deploy.md).
- **Landing:** GitHub Pages, workflow `pages.yml`.
- **APK:** build bằng EAS với profile `preview` trong `apps/mobile/eas.json`.

## Tài liệu

| Tài liệu                                       | Nội dung                                      |
| ---------------------------------------------- | --------------------------------------------- |
| [docs/architecture.md](docs/architecture.md)   | Kiến trúc, sơ đồ dữ liệu, cách thêm tính năng |
| [docs/api.md](docs/api.md)                     | Danh sách endpoint                            |
| [docs/deploy.md](docs/deploy.md)               | Triển khai server                             |
| [docs/metrics.md](docs/metrics.md)             | Firebase Analytics và Crashlytics             |
| [docs/test-coverage.md](docs/test-coverage.md) | Kết quả và phân tích độ phủ                   |
| [CONTRIBUTING.md](CONTRIBUTING.md)             | Quy ước nhánh, commit và code                 |

## Sự cố thường gặp

- **App gọi API bị timeout trên máy ảo Android:** `localhost` trong máy ảo không phải máy bạn, hãy dùng `10.0.2.2`.
- **Sửa `packages/shared` mà không thấy thay đổi:** chạy lại `npm run build:shared`, vì app và server dùng bản trong `dist/`.
- **`prisma generate` báo 403 Forbidden:** mạng đang chặn `binaries.prisma.sh`. Đặt
  `PRISMA_ENGINES_CHECKSUM_IGNORE_MISSING=1` rồi chạy lại.
- **Server báo thiếu `JWT_SECRET` hoặc `DATABASE_URL`:** kiểm tra đã tạo `apps/server/.env` từ file mẫu chưa.

## Nhóm phát triển

Nhóm Mai-rô-sơ vít, môn Phát triển ứng dụng trên thiết bị di động (CO3043), Trường Đại học Bách khoa, ĐHQG-HCM.
