# Số liệu sử dụng và báo lỗi

App gửi số liệu bằng **Firebase Analytics** và báo lỗi bằng **Crashlytics**, dự án `keepay-90e02`. Chỉ APK (bản release trên
Android) gửi; bản dev, Expo Go, web và iOS không gửi, nên số liệu không lẫn lúc nhóm lập trình.

## Bật một lần trên Firebase Console

1. Project settings → Integrations → Google Analytics → Enable. Nếu Firebase đưa ra `google-services.json` mới thì thay file ở
   `apps/mobile/` rồi build lại APK.
2. Mở mục Crashlytics của app `dev.keepay.app`. Báo lỗi đầu tiên chỉ hiện sau khi app gặp lỗi và được mở lại.
3. Trong Google Analytics → Admin → Data settings → Data retention, chọn 14 tháng (mặc định 2 tháng) để còn số liệu khi viết
   báo cáo.
4. Admin → Custom definitions: thêm dimension `step`, `split`, `has_bill`, `autofill`, `action`, `route`, `status` và metric
   `duration_ms`, `people`. Tham số chưa đăng ký thì không xem được trong báo cáo, và chỉ có số liệu từ lúc đăng ký.

Báo cáo thường chậm tới 24–48 giờ. Muốn xem ngay thì mở DebugView, cắm máy và chạy:

```bash
adb shell setprop debug.firebase.analytics.app dev.keepay.app
```

## Câu hỏi của đề và nơi xem

| Cần biết            | Nguồn                                                                                              |
| ------------------- | -------------------------------------------------------------------------------------------------- |
| Thời lượng phiên    | Analytics tự đo (Engagement)                                                                       |
| Tỉ lệ quay lại      | Analytics tự đo (Retention)                                                                        |
| Tính năng được dùng | Các sự kiện trong `core/metrics/events.ts` và màn đã xem (`screen_view`)                           |
| Bỏ dở khi ghi khoản | Funnel `expense_step` với `step` = `amount` → `split` → `extras` → `expense_created`               |
| Bỏ dở khi trả tiền  | Funnel màn `group/[id]/settle` → `bank_opened` → `payment_reported`                                |
| Bỏ dở lúc bắt đầu   | Funnel `sign_up` → `friend_requested` → `group_created` → `expense_created`                        |
| Lỗi                 | Crashlytics (sập app, lỗi code không lường trước) và `api_error` (`route`, `status`)               |
| Hiệu năng           | `app_ready` (từ lúc chạy JavaScript tới màn đầu tiên), `api_slow` (yêu cầu thành công trên 3 giây) |

`payment_answered` nằm ở máy người nhận, nên đừng ghép vào funnel theo từng người dùng; so tổng số lần với `payment_reported`.

## Quyền riêng tư

- Không gửi tên, số điện thoại, số tài khoản, số tiền, nội dung khoản chi, id người dùng hay id nhóm. Route luôn ở dạng mẫu
  như `group/[id]` và `POST /groups/:id/settlements`.
- Tắt mã quảng cáo và quyền `AD_ID` (`firebase.json`, `app.json`).
- App nói rõ việc này trong màn Quyền riêng tư (`features/legal/domain/legalText.ts`). Thêm loại số liệu mới thì sửa cả đó.

## Thêm một sự kiện

1. Khai báo tên và tham số trong `MetricEvents`.
2. Thao tác có use case: bọc bằng `tracked(...)` trong `core/di/container.ts`, chỉ ghi khi thành công. Còn lại gọi `track(...)`.
