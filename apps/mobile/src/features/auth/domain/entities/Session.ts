export interface User {
  id: string;
  displayName: string;
}
/** Người vào bằng Google lần đầu, còn thiếu số điện thoại. */
export interface GoogleSignUp {
  idToken: string;
  displayName: string;
}
export interface Session {
  accessToken: string;
  user: User;
}
