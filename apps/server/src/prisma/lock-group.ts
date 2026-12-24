import { ConflictException } from '@nestjs/common';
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

/** Lưu trữ là chỉ xem, nên mọi đường ghi vào nhóm đều gọi hàm này. */
export function assertNotArchived(group: { archivedAt: Date | null } | null | undefined): void {
  if (group?.archivedAt)
    throw new ConflictException('Nhóm đã lưu trữ. Mở lại nhóm rồi mới ghi tiếp được');
}

/** Như `lockGroup`, nhưng từ chối nhóm đã lưu trữ. */
export async function lockOpenGroup(
  tx: Prisma.TransactionClient,
  groupId: string,
): Promise<string[]> {
  const memberIds = await lockGroup(tx, groupId);
  assertNotArchived(
    await tx.group.findUnique({ where: { id: groupId }, select: { archivedAt: true } }),
  );
  return memberIds;
}
