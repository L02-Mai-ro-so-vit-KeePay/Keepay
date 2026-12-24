import type { AxiosInstance } from 'axios';
import type { Summary } from '../domain/entities/Summary';
import type { SummaryRepository } from '../domain/repositories/SummaryRepository';

export class SummaryRepositoryImpl implements SummaryRepository {
  constructor(private readonly http: AxiosInstance) {}
  get() {
    return this.http.get<Summary>('/users/me/summary').then((r) => r.data);
  }
}
