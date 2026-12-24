import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import * as bcrypt from 'bcryptjs';

/**
 * Dữ liệu demo cho môi trường dev: 3 user (mật khẩu: password123) đã là bạn của nhau + 1 nhóm.
 * Chạy lại không tạo trùng.
 */
async function main() {
  const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
  });
  const passwordHash = await bcrypt.hash('password123', 10);
  const demo = [
    { phone: '0900000001', displayName: 'An' },
    { phone: '0900000002', displayName: 'Bình' },
    { phone: '0900000003', displayName: 'Chi' },
  ];
  const users = await Promise.all(
    demo.map((u) =>
      prisma.user.upsert({ where: { phone: u.phone }, update: {}, create: { ...u, passwordHash } }),
    ),
  );
  // Nhóm chỉ thêm được bạn bè, nên các user demo kết bạn sẵn (mỗi cặp 2 dòng, như FriendsService).
  await prisma.friendship.createMany({
    data: users.flatMap((a) =>
      users.filter((b) => b.id !== a.id).map((b) => ({ userId: a.id, friendId: b.id })),
    ),
    skipDuplicates: true,
  });
  const exists = await prisma.group.findFirst({
    where: { name: 'Nhóm demo', createdById: users[0]!.id },
  });
  if (!exists)
    await prisma.group.create({
      data: {
        name: 'Nhóm demo',
        createdById: users[0]!.id,
        members: { create: users.map((u) => ({ userId: u.id })) },
      },
    });
  await prisma.$disconnect();
}
void main();
