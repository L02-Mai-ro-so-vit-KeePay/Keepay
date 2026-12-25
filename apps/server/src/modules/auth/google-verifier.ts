export interface GoogleIdentity {
  /** Claim `sub`: mã cố định của tài khoản Google. */
  googleId: string;
  email: string;
  displayName: string;
  /** Google chính là nơi quản lý hộp thư này, nên người đăng nhập chắc chắn đang giữ nó. */
  ownsMailbox: boolean;
}

/** Nơi kiểm tra ID token của Google; tách ra để test không cần gọi Google. */
export abstract class GoogleVerifier {
  /** 401 nếu token sai hoặc hết hạn, 503 nếu server chưa cấu hình hoặc không hỏi được Google. */
  abstract verify(idToken: string): Promise<GoogleIdentity>;
}
