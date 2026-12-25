import type { GoogleAccounts } from '../domain/repositories/AuthRepository';

/** Bản web và iOS chưa có đăng nhập bằng Google. */
export const googleAccounts: GoogleAccounts = {
  available: false,
  pickIdToken: () => Promise.resolve(null),
};
