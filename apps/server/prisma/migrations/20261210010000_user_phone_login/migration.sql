-- Đăng nhập bằng số điện thoại thay cho email (quyết định MVP, xem docs/mvp-plan-18-12.md).
-- User cũ chưa có số: gán số giả theo thứ tự tạo (09000000xx) để giữ ràng buộc NOT NULL/UNIQUE;
-- dữ liệu dev có thể seed lại, user thật (nếu có) cần cập nhật số qua hỗ trợ.
ALTER TABLE "User" ADD COLUMN "phone" TEXT;

WITH numbered AS (
  SELECT "id", row_number() OVER (ORDER BY "createdAt", "id") AS n FROM "User"
)
UPDATE "User" u SET "phone" = '09' || lpad(numbered.n::text, 8, '0')
FROM numbered WHERE u."id" = numbered."id";

ALTER TABLE "User" ALTER COLUMN "phone" SET NOT NULL;

-- DropIndex
DROP INDEX "User_email_key";

-- AlterTable
ALTER TABLE "User" DROP COLUMN "email";

-- CreateIndex
CREATE UNIQUE INDEX "User_phone_key" ON "User"("phone");
