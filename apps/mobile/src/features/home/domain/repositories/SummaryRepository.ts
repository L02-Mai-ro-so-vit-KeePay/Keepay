import type { Summary } from '../entities/Summary';

export interface SummaryRepository {
  get(): Promise<Summary>;
}
