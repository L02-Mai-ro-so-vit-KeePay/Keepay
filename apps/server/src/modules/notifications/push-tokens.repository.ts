export abstract class PushTokensRepository {
  /** Token đã thuộc user khác (đổi tài khoản trên cùng máy) thì chuyển sang user mới. */
  abstract save(userId: string, token: string): Promise<void>;
  abstract remove(userId: string, token: string): Promise<void>;
  /** Token của những user trong danh sách mà đang BẬT thông báo, trong một truy vấn. */
  abstract listForUsers(userIds: string[]): Promise<{ userId: string; token: string }[]>;
  abstract deleteTokens(tokens: string[]): Promise<void>;
}
