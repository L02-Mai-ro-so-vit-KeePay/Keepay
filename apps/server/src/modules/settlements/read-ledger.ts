import type { Prisma } from '@prisma/client';
import type { GroupLedger } from './settlements.types';

/** Đọc sổ của nhóm trong transaction; nơi gọi phải khoá nhóm trước bằng `lockGroup`. */
export async function readLedger(
  tx: Prisma.TransactionClient,
  groupId: string,
  memberIds: string[],
): Promise<GroupLedger> {
  const expenses = await tx.expense.findMany({
    where: { groupId },
    select: {
      id: true,
      paidById: true,
      amount: true,
      splits: { select: { userId: true, amount: true } },
    },
  });
  const settlements = await tx.settlement.findMany({ where: { groupId } });
  return { memberIds, expenses, settlements };
}
