import {
  GoogleSignin,
  isErrorWithCode,
  isSuccessResponse,
  statusCodes,
} from '@react-native-google-signin/google-signin';
import { GOOGLE_WEB_CLIENT_ID } from '@/core/config/env';
import { AppError } from '@/core/error/AppError';
import type { GoogleAccounts } from '../domain/repositories/AuthRepository';

if (GOOGLE_WEB_CLIENT_ID) GoogleSignin.configure({ webClientId: GOOGLE_WEB_CLIENT_ID });

export const googleAccounts: GoogleAccounts = {
  available: !!GOOGLE_WEB_CLIENT_ID,
  async pickIdToken() {
    try {
      await GoogleSignin.hasPlayServices();
      // Quên tài khoản lần trước, nếu không Google tự chọn lại mà không hỏi.
      await GoogleSignin.signOut();
      const response = await GoogleSignin.signIn();
      if (!isSuccessResponse(response)) return null;
      if (response.data.idToken) return response.data.idToken;
    } catch (e) {
      if (isErrorWithCode(e) && e.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE)
        throw new AppError('Máy này chưa có Google Play Services');
      if (isErrorWithCode(e) && e.code === statusCodes.IN_PROGRESS) return null;
    }
    throw new AppError('Chưa đăng nhập được bằng Google. Kiểm tra mạng rồi thử lại.');
  },
};
