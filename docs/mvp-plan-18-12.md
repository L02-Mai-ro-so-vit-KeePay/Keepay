# Kế hoạch hoàn thiện MVP KeePay — 09/12 → 18/12/2026

Căn cứ: BTL1 (mục 9, 10, 11, 13), Figma `KeePay – UI/UX MVP`, và code trên `main` (commit `2ec06e5`).
Mốc 27/11 đã qua nên áp dụng **quy tắc cắt** của BTL1: **bỏ TN 10** (công nợ chéo), **L1** (link web) chỉ làm nếu
còn dư thời gian sau 16/12. Đợt 1–2 không được cắt.

## 1. Hiện trạng so với MVP

| TN  | Tính năng                             | Hiện trạng trong code                                                       | Việc còn thiếu                                                   |
| --- | ------------------------------------- | --------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| 1   | Đăng ký bằng số điện thoại            | Đăng ký/đăng nhập bằng **email** + mật khẩu, JWT 7 ngày                     | Thêm `phone` (đăng nhập bằng SĐT + mật khẩu; **không làm OTP**)  |
| 2   | Bạn bè (link, QR, SĐT)                | Có màn hình `features/friend` nhưng **không có API/bảng bạn bè**            | Bảng `Friendship`, mã mời, thêm bằng SĐT / link / QR             |
| 3   | Nhóm chi tiêu                         | ✅ Tạo nhóm, mời bằng email                                                 | Tạo nhóm **chọn từ danh sách bạn bè**                            |
| 4   | Khoản chi, chia đều / %               | Server có; mobile **chưa nối UI chia %**                                    | UI chia % (Segmented control + Split row), push khi có khoản mới |
| 5   | Ảnh bill                              | Chỉ nhận `billImageUrl` có sẵn                                              | Chụp/chọn ảnh, nén, upload thật, hiển thị lại                    |
| 6   | VietQR                                | ✅ Sinh payload từ tài khoản người nhận                                     | Hỏi nhập tài khoản ngân hàng ở lần tạo QR đầu tiên               |
| 7   | Xác nhận đã trả (một phần, hai bên)   | `Settlement` ghi nhận ngay, **không có trạng thái chờ người nhận xác nhận** | Trạng thái `PENDING → CONFIRMED/REJECTED`, push hai chiều        |
| 8   | Công nợ trong nhóm                    | ✅ Rút gọn nợ + property test                                               | Chỉ tính settlement đã `CONFIRMED`                               |
| 9   | Lịch sử giao dịch                     | Có danh sách khoản chi, **không phân trang**, chưa gộp settlement           | Timeline khoản chi + thanh toán, phân trang, trạng thái          |
| L2  | Ảnh tổng hợp có QR gửi Zalo/Messenger | Không có                                                                    | Chụp view tổng hợp → share sheet hệ điều hành                    |
| L1  | Link xem nợ trên web                  | Không có (`apps/landing` chỉ là trang giới thiệu)                           | _Có điều kiện — chỉ làm nếu dư thời gian_                        |
| 10  | Công nợ chéo giữa nhóm                | Không có                                                                    | **Cắt** theo quy tắc BTL1                                        |
| —   | Design system Figma                   | `colors.ts` dùng bảng màu mặc định, chưa có Be Vietnam Pro                  | Token màu/chữ/khoảng cách + component dùng chung                 |
| —   | Migration                             | **Chưa có thư mục `prisma/migrations`** (CONTRIBUTING yêu cầu có)           | Tạo migration đầu tiên trước khi ai đổi schema                   |

## 2. Nguyên tắc để 5 người làm song song không đụng nhau

1. **Một PR schema duy nhất (T0.1)** gom mọi thay đổi `schema.prisma` + zod schema trong `packages/shared`, merge
   trước tối 09/12. Sau đó không ai sửa schema nếu chưa báo nhóm.
2. **Một PR design tokens (T0.2)** merge trước 10/12; màn hình mới chỉ dùng token/component, không hard-code màu.
3. Mỗi người sở hữu một module server + một feature mobile (bảng dưới). Nhánh `feature/<ma-task>-<mo-ta>`,
   PR nhỏ, `npm run check` xanh trước khi xin review.
4. Review trong ngày; PR mở quá 24h thì nhắn nhóm.

## 3. Danh sách việc

Phụ trách lấy theo bảng phân công ở mục 13.5 của BTL1, điều chỉnh để mỗi người một khu vực code.

### Đợt 0 — Nền (09/12 → 10/12)

| Mã   | Việc                                                                                                                                                                              | Phụ trách | Xong khi                                                                                 |
| ---- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- | ---------------------------------------------------------------------------------------- |
| T0.1 | PR schema: migration khởi tạo; thêm `User.phone` (unique), `Friendship`, `User.inviteCode`, `Settlement.status` + `confirmedAt`, `PushToken`; zod schema tương ứng trong `shared` | Nhật Linh | `prisma migrate dev` chạy sạch trên DB trống, seed chạy được, `npm run check` xanh       |
| T0.2 | Design tokens từ Figma: màu (`bg/brand #24624F`, `bg/accent #F4C55C`, `bg/action #E8794A`, `bg/canvas #F7F6EF`…), 14 text style, spacing, radius; nạp font Be Vietnam Pro         | Minh Thư  | `shared/theme` export token; màn hình đăng nhập hiển thị đúng font và màu Figma          |
| T0.3 | Component dùng chung theo Figma: Button, Text field, Top bar, Bottom nav, List row, Status badge, Toast, Dialog, Keypad                                                           | Minh Thư  | Các component có ở `shared/components`, dùng token, có trạng thái disabled/loading/error |

### Đợt 1–2 — Tính năng bắt buộc (10/12 → 14/12)

| Mã  | Việc                                                                                                                                                                   | TN / US               | Phụ trách | Phụ thuộc | Xong khi                                                                                                      |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------- | --------- | --------- | ------------------------------------------------------------------------------------------------------------- |
| T1  | Đăng ký / đăng nhập bằng SĐT + mật khẩu; giữ phiên                                                                                                                     | TN1 · US-01           | Nhật Linh | T0.1      | Đăng ký bằng SĐT, mở lại app vẫn đăng nhập; không hỏi tài khoản ngân hàng ở bước này                          |
| T2  | Module bạn bè: thêm bằng SĐT, bằng mã mời (link `keepay://invite/<code>`) và QR; danh sách bạn; chặn trùng                                                             | TN2 · US-02           | Thành Lộc | T0.1      | Thêm được bạn bằng cả 3 cách; link mời gửi được qua share sheet; không thêm trùng                             |
| T3  | Tạo nhóm chọn nhiều bạn từ danh sách bạn bè                                                                                                                            | TN3 · US-03           | Nhật Linh | T2        | Đặt tên, chọn nhiều bạn; thành viên thấy nhóm trong danh sách                                                 |
| T4  | Form khoản chi theo Figma: Keypad nhập tiền, chọn người trả, Segmented control "Chia đều / Theo %", Split row; chặn tổng ≠ 100%                                        | TN4 · US-04           | Nhật Linh | T0.3      | Tạo được khoản chia đều và theo %; tổng splits = số tiền (dùng `splitByPercent` của `shared`)                 |
| T5  | Ảnh bill: chụp / chọn thư viện (`expo-image-picker`), nén, upload (lưu đĩa server hoặc Cloudinary free tier — chốt trong ngày 10/12); từ chối quyền vẫn tạo được khoản | TN5 · US-05           | Nhật Tân  | T0.1      | Ảnh hiển thị lại trong chi tiết khoản chi; từ chối camera không chặn luồng                                    |
| T6  | QR: nếu chưa có tài khoản ngân hàng thì mở form nhập một lần rồi quay lại màn QR; số tài khoản chỉ trả về cho thành viên cùng nhóm                                     | TN6 · US-06           | Phú Tài   | —         | Quét được bằng app ngân hàng thật (thử ít nhất 2 ngân hàng); người ngoài nhóm gọi API bị 403                  |
| T7  | Xác nhận hai bên: người nợ ghi "Tôi đã chuyển" (đủ hoặc một phần) → `PENDING`; người nhận Xác nhận / Từ chối; số dư chỉ trừ khi `CONFIRMED`                            | TN7, 8 · US-08, US-09 | Phú Tài   | T0.1      | Trả một phần cập nhật đúng số dư còn lại; test service cho 3 trạng thái; balances bỏ qua `PENDING`/`REJECTED` |
| T8  | Push notification (Expo Push): lưu token, gửi khi có khoản chi mới, khi có người báo đã chuyển, khi được xác nhận; cho phép tắt; **không nhắc định kỳ**                | TN4, 7 · N6           | Thành Lộc | T0.1, T7  | Máy thật nhận đủ 3 loại thông báo; tắt trong Cá nhân thì không nhận                                           |
| T9  | Lịch sử nhóm: gộp khoản chi + thanh toán, mới nhất trước, phân trang (cursor), có trạng thái, mở chi tiết + ảnh bill                                                   | TN9 · US-11           | Nhật Tân  | T7        | Cuộn tải thêm trang; mỗi dòng có ngày, người trả, số tiền, trạng thái                                         |
| T10 | Màn "Bạn nợ" của một khoản: phần của tôi, người nhận, ảnh bill, mã QR trên cùng một màn                                                                                | TN4, 6 · US-07        | Phú Tài   | T5, T6    | Đủ 4 thông tin trên một màn, khớp Figma luồng 4                                                               |
| L2  | Ảnh tổng hợp công nợ có QR: render view → ảnh (`react-native-view-shot`) → share sheet (Zalo/Messenger)                                                                | L2 · N10              | Nhật Tân  | T6        | Gửi được ảnh qua Zalo từ máy thật; ảnh có tên nhóm, số tiền từng người, QR quét được                          |

### Đợt 3 — Hoàn thiện & thử nghiệm (15/12 → 17/12)

| Mã  | Việc                                                                                                                    | Phụ trách | Xong khi                                                                           |
| --- | ----------------------------------------------------------------------------------------------------------------------- | --------- | ---------------------------------------------------------------------------------- |
| T11 | Rà UI từng màn theo Figma luồng 1–8: trạng thái rỗng, đang tải (Skeleton), lỗi (Banner/Dialog), mất mạng, từ chối quyền | Minh Thư  | Checklist từng màn đạt; ảnh chụp so sánh Figma ↔ app                               |
| T12 | Kiểm thử end-to-end trên 2 máy thật (Android + iOS nếu có) đúng 3 luồng ở mục 12 BTL1                                   | Cả nhóm   | Ghi lỗi vào GitHub Project; lỗi chặn luồng phải sửa xong trước 17/12               |
| T13 | Thử nghiệm A4 với 3–5 nhóm bạn thật (mục 3c BTL1): đo 4 chỉ số; **chỉ ghi số liệu thật**                                | Thành Lộc | Bảng kết quả có số nhóm, số vòng hoàn tất, số nhóm dùng lại, thời gian thu đủ tiền |
| T14 | Đánh giá bằng chứng sau thử nghiệm, cập nhật Keep / Revise / Investigate                                                | Phú Tài   | Mục đánh giá trong báo cáo cập nhật theo T13                                       |
| L1  | _(Chỉ khi T1–T10, L2 đã ổn trước 16/12)_ Trang web xem nợ chỉ-đọc qua link có token                                     | Nhật Linh | Mở link trên trình duyệt thấy khoản nợ + QR, không cần đăng nhập                   |

### Nộp bài (18/12)

| Mã  | Việc                                                                                                                   | Phụ trách |
| --- | ---------------------------------------------------------------------------------------------------------------------- | --------- |
| T15 | Build bản demo (Expo / APK), cập nhật README, kiểm tra mọi link công khai (GitHub, Figma, landing, demo) truy cập được | Nhật Linh |
| T16 | Video / kịch bản demo đi hết luồng cốt lõi bằng dữ liệu seed                                                           | Minh Thư  |

## 4. Lịch theo ngày

| Ngày  | Mục tiêu cuối ngày                                 |
| ----- | -------------------------------------------------- |
| 09/12 | T0.1 merge; T0.2 mở PR; chốt nơi lưu ảnh bill (T5) |
| 10/12 | T0.2, T0.3 merge; T1, T2, T6, T7 bắt đầu           |
| 11/12 | T1, T6 merge; T4, T5 mở PR                         |
| 12/12 | T2, T3, T7 merge                                   |
| 13/12 | T4, T5, T8 merge                                   |
| 14/12 | T9, T10, L2 merge — **đóng băng tính năng**        |
| 15/12 | T11, T12; bắt đầu T13 với nhóm bạn thật            |
| 16/12 | Sửa lỗi từ T12; quyết định làm L1 hay không        |
| 17/12 | T13, T14 xong; sửa lỗi chặn cuối cùng; build demo  |
| 18/12 | T15, T16; nộp bài                                  |

## 5. Rủi ro và cách xử lý

| Rủi ro                                      | Xử lý                                                                                 |
| ------------------------------------------- | ------------------------------------------------------------------------------------- |
| Trễ T0.1 làm cả nhóm chờ                    | T0.1 làm trong ngày 09/12; người khác làm phần UI/mock trong lúc chờ                  |
| Push không chạy trên Expo Go (iOS)          | Thử Android trước; nếu iOS không được thì ghi rõ giới hạn trong báo cáo               |
| Upload ảnh tốn thời gian hạ tầng            | Ưu tiên lưu file trên server (đủ cho demo); Cloudinary chỉ khi deploy server ra ngoài |
| Không kịp thử nghiệm A4 với người dùng thật | Tối thiểu 3 nhóm; không đủ thì báo cáo đúng số đã làm, không điền số giả định         |
| Lỗ hổng `npm audit` (3 critical)            | Kiểm tra trong T15; chỉ nâng phiên bản nếu không phá build                            |
