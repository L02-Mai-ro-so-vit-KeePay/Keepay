# Test coverage

Mục tiêu của đề: ít nhất 70% ở các module chính. Đo ngày 25/12/2026 trên code của APK bản 8 (`85a7d3f`).

```bash
npm run test:coverage                      # cả 3 package
npm run test:coverage -w @keepay/server    # từng package; báo cáo HTML ở <package>/coverage/
```

## Kết quả

| Phần                              | Statements | Branches | Functions | Lines |
| --------------------------------- | ---------- | -------- | --------- | ----- |
| Server, toàn bộ                   | 86,4%      | 73,7%    | 73,7%     | 86,8% |
| Server, riêng service (nghiệp vụ) | 96,8%      | 81,8%    | 97,3%     | 97,5% |
| Phần dùng chung (`shared`)        | 98,2%      | 94,9%    | 97,7%     | 99,3% |
| App, riêng `features/*/domain`    | 93,3%      | 92,4%    | 94,7%     | 93,8% |
| App, toàn bộ                      | 21,8%      | 16,1%    | 21,1%     | 20,9% |

Server, phần dùng chung và tầng domain của app đều đạt trên 70% ở cả bốn chỉ số. Con số toàn bộ app thấp vì tính cả 143
file giao diện `.tsx` chưa có test tự động.

## Phần chưa được test

- **Tầng domain của app:** còn `notification/domain/unread.ts` và `legal/domain/legalText.ts` chưa có test.
- **Giao diện app (0%):** Vitest chạy trong Node nên không render được component React Native. Phần lớn màn chính đã xem bằng tay trên
  máy ảo Android 13.
- **Repository Prisma của server (31% dòng):** test dùng repository trong bộ nhớ, nên câu truy vấn và khoá giao dịch thật
  không được chạy trong test tự động. Các tình huống ghi cùng lúc đã thử bằng tay trên PostgreSQL thật.
- **Tầng gọi API của app (`features/*/data`, 0%):** chỉ đổi lời gọi thành request; đã thử bằng tay với server chạy trên máy.

## Đề xuất cải thiện, theo thứ tự

1. Test repository Prisma với PostgreSQL thật: CI đã có sẵn dịch vụ PostgreSQL. Đây là nơi dễ sai về tiền nhất khi hai người
   ghi cùng lúc.
2. Test vài màn chính (ghi khoản chi, trả tiền) bằng React Native Testing Library.
