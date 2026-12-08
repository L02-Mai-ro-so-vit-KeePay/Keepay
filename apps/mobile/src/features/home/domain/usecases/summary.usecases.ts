import type { Summary } from '../entities/Summary';
import type { SummaryRepository } from '../repositories/SummaryRepository';

export class GetSummaryUseCase {
  constructor(private readonly repo: SummaryRepository) {}
  execute() {
    return this.repo.get();
  }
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
