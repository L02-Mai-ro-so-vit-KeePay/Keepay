/** Ngân hàng người dùng hay mở để trả tiền, chỉ nhớ trên máy này. */
export interface PayingBankStore {
  get(): Promise<string | null>;
  save(bin: string): Promise<void>;
}
