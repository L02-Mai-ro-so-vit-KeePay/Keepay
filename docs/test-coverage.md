# Test coverage

Mục tiêu của đề: ít nhất 70% ở các module chính. Đo ngày 25/12/2026.

```bash
npm run test:coverage                      # cả 3 package
npm run test:coverage -w @keepay/server    # từng package; báo cáo HTML ở <package>/coverage/
```

## Kết quả

| Phần                              | Statements | Branches | Functions | Lines |
| --------------------------------- | ---------- | -------- | --------- | ----- |
| Server, toàn bộ                   | 86,4%      | 72,2%    | 73,7%     | 86,7% |
| Server, riêng service (nghiệp vụ) | 96,7%      | 79,7%    | 98,2%     | 97,5% |
| Phần dùng chung (`shared`)        | 98,0%      | 94,4%    | 97,2%     | 99,2% |
| App, riêng `features/*/domain`    | 97,5%      | 91,1%    | 97,4%     | 97,7% |
| App, toàn bộ                      | 21,8%      | 14,9%    | 22,6%     | 20,8% |

Server, phần dùng chung và tầng domain của app đều đạt trên 70% ở cả bốn chỉ số. Con số toàn bộ app thấp vì tính cả 108
file giao diện `.tsx` chưa có test tự động.

## Phần chưa được test

- **Giao diện app (0%):** Vitest chạy trong Node nên không render được component React Native. Phần lớn màn chính đã xem bằng tay trên
  máy ảo Android 13.
- **Repository Prisma của server (33% dòng):** test dùng repository trong bộ nhớ, nên câu truy vấn và khoá giao dịch thật
  không được chạy trong test tự động. Các tình huống ghi cùng lúc đã thử bằng tay trên PostgreSQL thật.
- **Tầng gọi API của app (`features/*/data`, 0%):** chỉ đổi lời gọi thành request; đã thử bằng tay với server chạy trên máy.

## Đề xuất cải thiện, theo thứ tự

1. Test repository Prisma với PostgreSQL thật: CI đã có sẵn dịch vụ PostgreSQL. Đây là nơi dễ sai về tiền nhất khi hai người
   ghi cùng lúc.
2. Test vài màn chính (ghi khoản chi, trả tiền) bằng React Native Testing Library.
