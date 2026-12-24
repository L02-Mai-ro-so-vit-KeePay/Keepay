import { duration, isReduceMotion } from './motion';

/** Vào màn con thì trượt ngang; bật "Giảm chuyển động" thì chỉ mờ dần. */
export const pushTransition = () => ({
  animation: isReduceMotion() ? ('fade' as const) : ('ios_from_right' as const),
  animationDuration: duration.slow,
});

/** Màn tạo mới mở từ dưới lên, như một việc riêng có thể bỏ dở. */
export const createTransition = () => ({
  animation: isReduceMotion() ? ('fade' as const) : ('slide_from_bottom' as const),
  animationDuration: duration.slow,
});

/** Đổi hẳn ngữ cảnh (đăng nhập, về trang chủ) chứ không đi sâu thêm một cấp. */
export const fadeTransition = () => ({
  animation: 'fade' as const,
  animationDuration: duration.base,
});
