-- Trước đây nhiều tài khoản dùng chung được một email. Giữ email ở tài khoản tạo sớm nhất;
-- các tài khoản còn lại phải xác nhận email khác.
UPDATE "User" u
SET "email" = NULL
WHERE EXISTS (
  SELECT 1 FROM "User" older
  WHERE older."email" = u."email"
    AND (older."createdAt", older."id") < (u."createdAt", u."id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");
