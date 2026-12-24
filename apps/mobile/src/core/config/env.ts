export const API_URL: string = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3000/api/v1';

/** App ngân hàng mở link này sau khi chuyển xong; server chuyển tiếp về KeePay. */
export const BANK_RETURN_URL = `${API_URL.replace(/\/api\/v1\/?$/, '')}/bank-return`;
