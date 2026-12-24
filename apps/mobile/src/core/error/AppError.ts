/** Lỗi nghiệp vụ/validation ở tầng domain; message đã sẵn sàng hiển thị cho người dùng. */
export class AppError extends Error {
  constructor(
    message: string,
    /** Tên trường nhập sai, để form hiện lỗi ngay dưới ô đó. */
    readonly field?: string,
  ) {
    super(message);
    this.name = 'AppError';
  }
}
