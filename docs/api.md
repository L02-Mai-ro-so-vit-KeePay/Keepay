# API reference

Tài liệu đầy đủ, gọi thử được ngay trên trang: `/docs` (local: http://localhost:3000/docs), bản JSON ở `/docs/json`.
Body lấy từ schema trong `packages/shared`; kết quả trả về khai báo ở `apps/server/src/common/openapi/responses.ts`, lệch
kiểu với service thì `typecheck` báo lỗi.

Tất cả endpoint có prefix `/api/v1`. Route có 🔒 yêu cầu header `Authorization: Bearer <token>`.

| Method    | Path                                                   | Mô tả                                                                                                              |
| --------- | ------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------ |
| GET       | `/health`                                              | Kiểm tra server sống                                                                                               |
| POST      | `/auth/register`                                       | Đăng ký `{ phone, password, displayName }` → `{ accessToken, user }`                                               |
| POST      | `/auth/login`                                          | Đăng nhập `{ phone, password }`                                                                                    |
| POST      | `/auth/google`                                         | Đăng nhập bằng Google `{ idToken }` → `{ accessToken, user }`, hoặc `{ needsPhone, displayName }` nếu là người mới |
| POST      | `/auth/google/register`                                | Tạo tài khoản bằng Google `{ idToken, phone, displayName }`                                                        |
| POST      | `/auth/forgot-password`                                | Gửi mã 6 số tới email đã xác nhận `{ phone }`; luôn 204, không lộ số nào có tài khoản                              |
| POST      | `/auth/reset-password`                                 | Đặt lại mật khẩu `{ phone, code, newPassword }` → phiên mới, các phiên cũ hết hiệu lực                             |
| 🔒 GET    | `/users/me`                                            | Hồ sơ + tài khoản ngân hàng của chính mình                                                                         |
| 🔒 PATCH  | `/users/me`                                            | Đổi tên `{ displayName }`                                                                                          |
| 🔒 POST   | `/users/me/avatar`                                     | Đổi ảnh đại diện (multipart, field `file`); `DELETE` để bỏ ảnh                                                     |
| 🔒 PUT    | `/users/me/avatar/preset`                              | Chọn một ảnh đại diện có sẵn                                                                                       |
| 🔒 POST   | `/users/me/password`                                   | Đổi mật khẩu `{ currentPassword, newPassword }` → phiên mới                                                        |
| 🔒 POST   | `/users/me/email`                                      | Gửi mã 6 số tới email mới `{ email, password }`; bỏ `password` được trong 1 giờ đầu sau đăng ký                    |
| 🔒 POST   | `/users/me/email/confirm`                              | Xác nhận email bằng `{ code }`                                                                                     |
| 🔒 POST   | `/users/me/delete`                                     | Xoá tài khoản `{ password }`; còn nợ ở nhóm nào thì 409                                                            |
| 🔒 PUT    | `/users/me/bank-account`                               | Lưu/cập nhật tài khoản nhận tiền (để sinh VietQR)                                                                  |
| 🔒 PATCH  | `/users/me/settings`                                   | `{ notificationsEnabled }`                                                                                         |
| 🔒 POST   | `/users/me/push-tokens` (`/remove`)                    | Đăng ký / gỡ Expo push token `{ token }`                                                                           |
| 🔒 GET    | `/users/me/summary`                                    | Tổng cần nhận / cần trả, nhóm, việc cần xử lý (trang chủ)                                                          |
| 🔒 GET    | `/friends`                                             | Danh sách bạn bè                                                                                                   |
| 🔒 DELETE | `/friends/:userId`                                     | Huỷ kết bạn; nhóm chung và khoản nợ giữ nguyên                                                                     |
| 🔒 POST   | `/friends/lookup`                                      | Xem người có `{ phone }`, `{ email }` hoặc `{ code }` là ai, chưa gửi lời mời                                      |
| 🔒 GET    | `/friends/requests`                                    | Lời mời đang chờ → `{ incoming, outgoing }`                                                                        |
| 🔒 POST   | `/friends/requests`                                    | Gửi lời mời bằng `{ phone }`, `{ email }` hoặc `{ code }`                                                          |
| 🔒 POST   | `/friends/requests/:userId/accept`                     | Đồng ý lời mời                                                                                                     |
| 🔒 DELETE | `/friends/requests/:userId`                            | Từ chối hoặc thu hồi lời mời                                                                                       |
| 🔒 GET    | `/users/me/notifications`                              | Thông báo của tôi, phân trang `?limit=&cursor=`                                                                    |
| 🔒 POST   | `/users/me/notifications/read`                         | Đánh dấu đã xem tới thời điểm `{ until }`                                                                          |
| 🔒 POST   | `/uploads/bills`                                       | Tải ảnh bill (multipart, field `file`) → `{ url }`                                                                 |
| 🔒 POST   | `/groups`                                              | Tạo nhóm (`{ name, memberIds }`)                                                                                   |
| 🔒 GET    | `/groups`                                              | Danh sách nhóm mình tham gia                                                                                       |
| 🔒 GET    | `/groups/:groupId`                                     | Chi tiết nhóm, kèm tên từng thành viên                                                                             |
| 🔒 PATCH  | `/groups/:groupId`                                     | Đổi tên nhóm `{ name }`                                                                                            |
| 🔒 DELETE | `/groups/:groupId/members/me`                          | Rời nhóm; 409 nếu chưa huề hoặc còn lần chuyển đang chờ                                                            |
| 🔒 POST   | `/groups/:groupId/members`                             | Thêm bạn bè vào nhóm `{ userId }`                                                                                  |
| 🔒 GET    | `/groups/:groupId/activity`                            | Lịch sử khoản chi + lần trả, phân trang `?cursor&limit`                                                            |
| 🔒 POST   | `/groups/:groupId/expenses`                            | Tạo khoản chi (`{ description, amount, paidById, splits }`)                                                        |
| 🔒 GET    | `/groups/:groupId/expenses`                            | Danh sách khoản chi của nhóm (kèm trạng thái trả từng người)                                                       |
| 🔒 GET    | `/groups/:groupId/expenses/:id`                        | Chi tiết một khoản chi                                                                                             |
| 🔒 PUT    | `/groups/:groupId/expenses/:id`                        | Người trả hộ sửa khoản chi (body như khi tạo); 409 nếu đã có lần trả chờ hoặc đã xác nhận                          |
| 🔒 DELETE | `/groups/:groupId/expenses/:id`                        | Người trả hộ xoá khoản chi, cùng điều kiện như sửa                                                                 |
| 🔒 GET    | `/groups/:groupId/balances`                            | `{ net, debts, payable, pending }` — `payable`: nợ còn phải chuyển sau khi trừ lần trả đang chờ                    |
| 🔒 POST   | `/groups/:groupId/payment-qr`                          | Sinh payload VietQR (`{ toUserId, amount }`)                                                                       |
| 🔒 PUT    | `/groups/:groupId/archived`                            | Lưu trữ nhóm khi cả nhóm đã huề, hoặc mở lại: `{ archived }`                                                       |
| 🔒 GET    | `/groups/:groupId/debt-links`                          | Link xem nợ tôi đã gửi trong nhóm và còn dùng được                                                                 |
| 🔒 POST   | `/groups/:groupId/debt-links`                          | Tạo hoặc gia hạn link 7 ngày cho người đang nợ tôi: `{ debtorId }` → `{ url }`                                     |
| 🔒 DELETE | `/groups/:groupId/debt-links/:debtorId`                | Tắt link                                                                                                           |
| 🔒 POST   | `/groups/:groupId/reminders`                           | Nhờ KeePay nhắc người nợ, không nêu tên người nhắc: `{ debtorId, expenseId? }`; mỗi cặp cách nhau 6 giờ            |
| GET       | `/no/:token` (không có `/api/v1`)                      | Trang web cho người nhận link: số tiền, mã QR, số tài khoản của người gửi                                          |
| 🔒 POST   | `/groups/:groupId/settlements`                         | Ghi nhận đã thanh toán (`{ fromUserId, toUserId, amount, expenseId? }`)                                            |
| 🔒 POST   | `/groups/:groupId/settlements/:id/confirm` (`/reject`) | Người nhận xác nhận / báo chưa nhận                                                                                |
| 🔒 DELETE | `/groups/:groupId/settlements/:id`                     | Người báo chuyển huỷ lần báo nhầm khi còn chờ xác nhận                                                             |

Body request được validate bằng đúng schema trong `packages/shared/src/schemas` — xem file đó để
biết chính xác field nào bắt buộc, giới hạn độ dài/giá trị.
