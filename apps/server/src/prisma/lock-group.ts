import type { Prisma } from '@prisma/client';

/**
 * Khoá dòng nhóm tới hết transaction và trả về id các thành viên hiện tại. Mọi thao tác ghi làm đổi
 * công nợ hoặc thành viên đều gọi hàm này trước, nên chúng chạy tuần tự trong từng nhóm.
 */
export async function lockGroup(tx: Prisma.TransactionClient, groupId: string): Promise<string[]> {
  await tx.$queryRaw`SELECT id FROM "Group" WHERE id = ${groupId} FOR UPDATE`;
  const members = await tx.groupMember.findMany({
    where: { groupId, leftAt: null },
    select: { userId: true },
  });
  return members.map((m) => m.userId);
}
