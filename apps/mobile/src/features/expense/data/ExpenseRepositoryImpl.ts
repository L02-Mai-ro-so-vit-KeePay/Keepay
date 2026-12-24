import type { AxiosInstance } from 'axios';
import type { CreateExpenseInput } from '@keepay/shared';
import type { Expense } from '../domain/entities/Expense';
import type { ExpenseRepository } from '../domain/repositories/ExpenseRepository';

export class ExpenseRepositoryImpl implements ExpenseRepository {
  constructor(private readonly http: AxiosInstance) {}
  create(groupId: string, input: CreateExpenseInput) {
    return this.http.post<Expense>(`/groups/${groupId}/expenses`, input).then((r) => r.data);
  }
  update(groupId: string, expenseId: string, input: CreateExpenseInput) {
    return this.http
      .put<Expense>(`/groups/${groupId}/expenses/${expenseId}`, input)
      .then((r) => r.data);
  }
  async remove(groupId: string, expenseId: string) {
    await this.http.delete(`/groups/${groupId}/expenses/${expenseId}`);
  }
  list(groupId: string) {
    return this.http.get<Expense[]>(`/groups/${groupId}/expenses`).then((r) => r.data);
  }
  get(groupId: string, expenseId: string) {
    return this.http.get<Expense>(`/groups/${groupId}/expenses/${expenseId}`).then((r) => r.data);
  }
  async uploadBill(localUri: string) {
    const form = new FormData();
    // React Native nhận object {uri, name, type} làm file trong FormData.
    form.append('file', { uri: localUri, name: 'bill.jpg', type: 'image/jpeg' } as unknown as Blob);
    const res = await this.http.post<{ url: string }>('/uploads/bills', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 60_000,
    });
    return res.data.url;
  }
}
