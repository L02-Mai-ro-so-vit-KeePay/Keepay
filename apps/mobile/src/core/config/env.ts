export const API_URL: string = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3000/api/v1';

/** OAuth client ID loại Web của Google; bỏ trống thì ẩn nút đăng nhập bằng Google. */
export const GOOGLE_WEB_CLIENT_ID: string | undefined =
  process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID || undefined;

/** App ngân hàng mở link này sau khi chuyển xong; server chuyển tiếp về KeePay. */
export const BANK_RETURN_URL = `${API_URL.replace(/\/api\/v1\/?$/, '')}/bank-return`;
