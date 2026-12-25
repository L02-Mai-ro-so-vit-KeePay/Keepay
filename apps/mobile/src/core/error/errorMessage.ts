import axios from 'axios';
import { AppError } from './AppError';

/** Mất mạng hoặc máy chủ không trả lời; màn hình dùng chuỗi này để hiện banner ngoại tuyến. */
export const OFFLINE_MESSAGE = 'Không kết nối được máy chủ. Vui lòng kiểm tra mạng.';

/** Lỗi do code sai, khác với lỗi nghiệp vụ hay lỗi mạng mà người dùng tự xử lý được. */
export const isUnexpected = (error: unknown): boolean =>
  !(error instanceof AppError) && !axios.isAxiosError(error);

/** Chuyển mọi loại lỗi (domain, axios, khác) thành thông báo thân thiện. */
export function toErrorMessage(error: unknown): string {
  if (error instanceof AppError) return error.message;
  if (axios.isAxiosError(error)) {
    if (!error.response) return OFFLINE_MESSAGE;
    const data = error.response.data as { message?: unknown; issues?: unknown } | undefined;
    // Lỗi validate chung của server chỉ có tiêu đề tiếng Anh, nội dung đọc được nằm trong issues.
    const issue = Array.isArray(data?.issues) ? (data.issues[0] as { message?: unknown }) : null;
    if (typeof issue?.message === 'string') return issue.message;
    if (typeof data?.message === 'string') return data.message;
    return `Có lỗi xảy ra (${error.response.status}).`;
  }
  return 'Có lỗi không xác định.';
}
