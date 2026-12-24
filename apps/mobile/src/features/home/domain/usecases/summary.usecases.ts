import type { GroupSummary, Summary } from '../entities/Summary';
import type { SummaryRepository } from '../repositories/SummaryRepository';

export class GetSummaryUseCase {
  constructor(private readonly repo: SummaryRepository) {}
  execute() {
    return this.repo.get();
  }
}

/** Nhóm còn việc lên trước, rồi tới nhóm có hoạt động mới nhất. */
export function sortGroups(groups: GroupSummary[]): GroupSummary[] {
  const busy = (g: GroupSummary) => (g.net !== 0 || g.open !== 0 ? 1 : 0);
  return [...groups].sort(
    (a, b) => busy(b) - busy(a) || (b.lastActivityAt ?? '').localeCompare(a.lastActivityAt ?? ''),
  );
}

/** Chữ dưới số tiền của một nhóm. */
export function groupStatus(g: GroupSummary): string {
  if (g.open > 0) return 'Nhận về';
  if (g.open < 0) return 'Cần trả';
  if (g.net !== 0) return 'Chờ xác nhận';
  return g.expenseCount === 0 ? 'Chưa có khoản chi' : 'Đã xong';
}

/** Lời chào theo giờ trong ngày, như thiết kế trang chủ. */
export function greetingFor(hour: number): string {
  if (hour < 11) return 'Chào buổi sáng,';
  if (hour < 14) return 'Chào buổi trưa,';
  if (hour < 18) return 'Chào buổi chiều,';
  return 'Chào buổi tối,';
}

/** Số việc trong "Cần bạn xử lý". */
export function pendingCount(s: Summary): number {
  return s.actions.toConfirm.length + s.actions.toPay.length;
}
