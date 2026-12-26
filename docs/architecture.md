# Kiến trúc KeePay

Tài liệu cho người sửa code. Lý do chọn cấu trúc này nằm ở [ADR 0001](adr/0001-monorepo-layout.md), danh sách endpoint ở
[api.md](api.md).

## Kiến trúc & luồng dữ liệu

```mermaid
flowchart LR
  Shared["@keepay/shared<br/>VietQR, split, zod schemas"]
  DB[(Postgres)]

  subgraph Mobile[Mobile - Expo]
    M1["Presentation<br/>Screens, hooks"]
    M2["Domain<br/>Use cases"]
    M3["Data<br/>Axios repositories"]
    M1 --> M2 --> M3
    M2 -. validate .-> Shared
  end

  subgraph Server[Server - NestJS]
    S1["Controller<br/>Validate with zod"]
    S2["Service<br/>Business rules"]
    S3["Repository<br/>Abstract class"]
    S1 --> S2 --> S3
  end

  M3 -->|HTTP / JSON| S1
  S3 -->|Prisma| DB
  S1 -. schemas .-> Shared
  Shared -. shared by both sides .-> M3
```

Nguyên tắc chốt cho toàn bộ codebase:

- **`packages/shared` là nguồn sự thật duy nhất** cho: cấu trúc payload VietQR, công thức chia
  tiền, và zod schema validate request. Đổi 1 trong 3 thứ này → sửa ở đây → build lại → cả server
  lẫn mobile đều thấy lỗi type ngay nếu chưa cập nhật theo (bắt lỗi lúc build, không phải lúc chạy).
- **Server**: mỗi domain (`auth`, `groups`, `expenses`...) là 1 Nest module riêng, theo chuỗi
  `Controller → Service → Repository`. `Repository` là **abstract class** dùng làm DI token — Service
  chỉ biết interface, không biết Prisma tồn tại. Nhờ vậy test được bằng repository giả (in-memory)
  mà không cần Postgres thật đang chạy.
- **Mobile**: mỗi feature (`auth`, `group`, `expense`...) tự chứa đủ 3 tầng `presentation / domain /
data`. Tầng `domain` (use case) là TypeScript thuần, **không import React hay axios** — nên test
  được bằng Vitest thường, không cần simulator. Route (`src/app/`) chỉ 1-2 dòng, import screen từ
  `features/*/presentation/screens`.

## `packages/shared` — logic dùng chung

```
packages/shared/src/
├── vietqr/
│   ├── crc16.ts           CRC-16/CCITT-FALSE — thuật toán checksum bắt buộc của chuẩn EMVCo
│   ├── text.ts             Bỏ dấu tiếng Việt (nội dung chuyển khoản phải là ASCII)
│   ├── banks.ts            Ngân hàng và ví nhận được VietQR (mã BIN, tên) — theo api.vietqr.io
│   └── vietqr.builder.ts   buildVietQrPayload() — dựng chuỗi TLV theo chuẩn VietQR/EMVCo
│                           parseTlv() / verifyVietQrPayload() — để test và debug
├── money/
│   └── splits.ts           splitEqually() — chia đều có dư (rải 1đ cho người đầu, tổng luôn khớp)
│                           splitByPercent() — chia theo %, làm tròn dồn về người tỉ lệ lớn nhất
├── settlement/               Trạng thái trả tiền của từng phần chia, quy tắc nhắc nợ
├── schemas/
│   └── index.ts             Toàn bộ zod schema cho request: register, login, tạo nhóm, tạo khoản
│                           chi (có validate tổng splits = amount), tạo settlement, sinh QR...
└── index.ts                 Export lại tất cả — server & mobile chỉ import từ '@keepay/shared'
```

**Vì sao VietQR nằm ở đây, không ở server hay mobile riêng?** Cả hai phía đều cần: mobile cần để
hiển thị QR ngay khi có dữ liệu (không phải lúc nào cũng gọi lại server), server cần để sinh QR
và có thể verify. Viết 1 lần, hai bên dùng chung tuyệt đối giống nhau — tránh trường hợp payload
lệch 1 tag là app ngân hàng từ chối quét.

Sau khi sửa code trong `packages/shared/src`, luôn chạy `npm run build:shared` trước khi test/chạy
app khác — chúng import từ `dist/`, không phải `src/`.

## `apps/server` — chi tiết

```
apps/server/
├── prisma/
│   ├── schema.prisma    Nguồn sự thật cho DB — mọi đổi schema phải qua migration
│   └── seed.ts            Tạo 3 user (đã là bạn bè) + 1 nhóm demo (mật khẩu: password123)
├── src/
│   ├── main.ts             Bootstrap: nạp .env, validate env bằng zod (loadEnv), setGlobalPrefix('api/v1')
│   ├── app.module.ts       Import tất cả module domain
│   ├── config/env.ts        Schema zod cho biến môi trường — app FAIL FAST nếu thiếu/sai biến
│   ├── prisma/               PrismaService (kết nối lazy qua @prisma/adapter-pg) + PrismaModule (@Global)
│   ├── common/
│   │   ├── security/         SecurityModule — JwtModule + JwtAuthGuard dùng chung, module nào
│   │   │                     cần bảo vệ route chỉ cần import module này
│   │   ├── guards/            JwtAuthGuard — đọc Bearer token, gắn req.user
│   │   ├── decorators/         @CurrentUser() — lấy user đang đăng nhập trong controller
│   │   └── pipes/               ZodValidationPipe — validate body bằng schema từ @keepay/shared
│   └── modules/
│       ├── auth/         register/login bằng số điện thoại, phát JWT (7 ngày), hash bằng bcrypt;
│       │                    quên mật khẩu bằng mã 6 số gửi qua email
│       ├── account/       đổi tên, ảnh đại diện, mật khẩu, email; xoá tài khoản
│       ├── mail/          gửi email qua HTTP API của Mailjet
│       ├── users/         hồ sơ cá nhân + tài khoản ngân hàng nhận tiền (dùng để sinh VietQR)
│       ├── friends/        mời kết bạn bằng SĐT hoặc mã mời (QR / link keepay://invite/<mã>), chờ đồng ý
│       ├── groups/         tạo nhóm từ bạn bè, thêm bạn, đổi tên, rời nhóm; phân quyền
│       │                    "chỉ thành viên nhóm mới xem/sửa được" nằm ở requireMember()
│       ├── expenses/       tạo khoản chi + splits trong 1 transaction (nested write của Prisma)
│       ├── balances/       debt-simplifier.ts — thuật toán rút gọn nợ (greedy: ghép con nợ lớn
│       │                    nhất với chủ nợ lớn nhất mỗi vòng) — có property-based test 200 vòng
│       │                    ngẫu nhiên để đảm bảo số dư luôn về 0 sau khi áp dụng kết quả
│       ├── debt-links/      link web xem nợ: người nhận tiền tạo, có hạn 7 ngày, tắt được
│       ├── reminders/       "Nhắc khéo": KeePay báo cho người nợ, không nêu tên người nhắc
│       ├── settlements/     ghi nhận đã thanh toán + sinh payload VietQR (đọc tài khoản ngân
│       │                    hàng của người NHẬN). Người nợ báo chuyển → PENDING, người nhận
│       │                    xác nhận → CONFIRMED; số dư chỉ trừ lần trả đã xác nhận
│       ├── uploads/         nhận ảnh bill, lưu file (≤ 5MB, kiểm tra chữ ký jpg/png/webp), lưu ở UPLOAD_DIR
│       ├── notifications/   danh sách thông báo trong app + push qua Expo; lỗi gửi chỉ ghi log, không làm hỏng request
│       └── overview/        tổng quan trang chủ (/users/me/summary) + lịch sử nhóm phân trang
└── test/
    ├── app.e2e-spec.ts       Test nguyên luồng qua HTTP thật (supertest), nhưng override Prisma
    │                          bằng repository in-memory → không cần Postgres đang chạy
    └── support/in-memory.repositories.ts   Bộ repository giả, implement đúng abstract class —
                                            copy mẫu này nếu bạn thêm module mới cần test
```

### Mô hình dữ liệu

```mermaid
erDiagram
    User ||--o| BankAccount : "có"
    User ||--o{ GroupMember : "tham gia"
    Group ||--o{ GroupMember : "có"
    Group ||--o{ Expense : "có"
    Group ||--o{ Settlement : "có"
    User ||--o{ Expense : "trả (paidBy)"
    Expense ||--o{ ExpenseSplit : "chia cho"
    User ||--o{ ExpenseSplit : "được chia"
    User ||--o{ Settlement : "trả (from) / nhận (to)"
    Expense |o--o{ Settlement : "trả cho khoản"
    User ||--o{ Friendship : "kết bạn"
    User ||--o{ FriendRequest : "mời (from) / được mời (to)"
    User ||--o{ Notification : "nhận"
    Group ||--o{ DebtLink : "link xem nợ"
    User ||--o{ DebtLink : "người nợ / người nhận"
    Group ||--o{ DebtReminder : "lần nhắc nợ"
    User ||--o{ PushToken : "thiết bị"
    User ||--o{ EmailCode : "mã 6 số"
```

Toàn bộ số tiền lưu dạng **số nguyên VND** (không dùng float) để tránh sai số làm tròn khi chia.

### Thêm một module mới (quy trình chuẩn)

1. `*.types.ts` — định nghĩa record trả về từ DB.
2. `*.repository.ts` — abstract class khai báo các method cần (không import Prisma).
3. `prisma-*.repository.ts` — implement bằng `PrismaService`.
4. `*.service.ts` — nghiệp vụ, chỉ phụ thuộc `*.repository.ts` (interface), không phụ thuộc Prisma.
5. `*.controller.ts` — nhận request, validate bằng `ZodValidationPipe` + schema từ `@keepay/shared`.
6. `*.module.ts` — đăng ký cả 4 thứ trên, `provide: XRepository, useClass: PrismaXRepository`.
7. Import module vào `app.module.ts`.

## `apps/mobile` — chi tiết

```
apps/mobile/src/
├── app/                          Expo Router — CHỈ ROUTING, mỗi file 1-2 dòng
│   ├── _layout.tsx                 Provider Redux + AuthGate (chặn vào app khi chưa đăng nhập)
│   ├── (auth)/login.tsx, register.tsx
│   ├── (main)/_layout.tsx           Bottom tabs: Trang chủ / Bạn bè / Thông báo / Tôi + xin quyền thông báo
│   ├── friends/, invite/[code].tsx   QR mời bạn, quét mã, mở link mời
│   └── group/[id]/                   Chi tiết nhóm, tạo khoản chi, chi tiết khoản chi,
│                                     QR thanh toán, ảnh tổng kết để chia sẻ
│
├── features/<tên-feature>/        Mỗi feature tự chứa đủ 3 tầng:
│   ├── domain/
│   │   ├── entities/                 Kiểu dữ liệu thuần (User, Group, Expense...)
│   │   ├── repositories/              Interface — domain KHÔNG biết axios tồn tại
│   │   └── usecases/                   Business logic + validate zod; ném AppError khi sai —
│   │                                  đây là phần được UNIT TEST (xem *.test.ts cạnh mỗi usecase)
│   ├── data/                          Implement interface trên bằng axios thật (*RepositoryImpl.ts)
│   ├── store/                          Redux slice (chỉ có ở auth — feature nào cần state
│   │                                  toàn cục mới có slice; phần lớn state là cục bộ trong screen)
│   └── presentation/
│       ├── screens/                    Màn hình đầy đủ
│       ├── components/                  UI con riêng của feature
│       └── hooks/                        Custom hook riêng của feature
│
├── core/                            Hạ tầng dùng chung, KHÔNG thuộc feature nào
│   ├── di/container.ts               ⭐ Composition root — nơi DUY NHẤT nối domain với data.
│   │                                 Thêm feature mới = viết xong bước trên, rồi "new UseCase(repo)"
│   │                                 ở đây. Không sửa file nào khác.
│   ├── api/httpClient.ts              axios instance, tự đính Bearer token vào mọi request
│   ├── store/                          configureStore — tiêm `container` vào mọi thunk qua
│   │                                  `extraArgument` (xem authSlice.ts để thấy cách dùng)
│   ├── storage/tokenStorage.ts         Access token lưu trong SecureStore (Keychain/Keystore),
│   │                                  không phải AsyncStorage — tránh lộ token nếu máy bị root/jailbreak
│   ├── error/                          AppError (lỗi domain) + toErrorMessage() (gộp mọi loại lỗi
│   │                                  thành 1 message tiếng Việt để hiển thị)
│   ├── validation/parseOrThrow.ts       Validate bằng schema từ @keepay/shared, ném AppError
│   └── push/                           Đăng ký Expo push token, mở đúng màn khi chạm thông báo
│
└── shared/                          UI & tiện ích dùng chung nhiều feature
    ├── components/                    Button, TextField, Screen (khung có ScrollView + style chuẩn)
    ├── vietqr/VietQRViewer.tsx          CHỈ vẽ QR từ payload có sẵn — không có logic VietQR ở đây
    ├── theme/                          Token của design system (màu, khoảng cách, chữ)
    └── utils/formatCurrency.ts
```

### Vì sao tách domain/data/presentation ngay cả ở mobile?

Để đổi backend, đổi thư viện HTTP, hay viết test mà **không đụng vào UI**. Ví dụ
`CreateExpenseUseCase` (trong `features/expense/domain/usecases`) hoàn toàn không biết `axios` hay
`react-native` tồn tại — nó chỉ nhận input thô, validate, gọi qua interface `ExpenseRepository`.
Nhờ vậy các test của tầng domain chạy bằng Vitest thường (không cần simulator, không cần mở app),
và khi cần đổi từ REST sang GraphQL sau này thì chỉ viết lại `data/`, `domain/` giữ nguyên.

### Thêm một feature mới (quy trình chuẩn)

Copy cấu trúc của `features/expense` (feature vừa đủ phức tạp để làm mẫu):

1. `domain/entities` → kiểu dữ liệu.
2. `domain/repositories` → interface.
3. `domain/usecases` → logic + validate, kèm `*.test.ts`.
4. `data/*RepositoryImpl.ts` → implement bằng `httpClient` từ `core/api`.
5. Đăng ký use case trong `core/di/container.ts`.
6. `presentation/screens` → màn hình, gọi qua `container.<feature>.<usecase>.execute(...)`.
7. Route trong `app/` chỉ import và render screen đó.
