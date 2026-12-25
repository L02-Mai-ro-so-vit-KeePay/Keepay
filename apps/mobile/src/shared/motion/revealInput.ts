interface Span {
  top: number;
  bottom: number;
}

/** Chỗ cho nhãn nằm trên ô nhập. */
const LABEL = 40;
/** Chỗ cho dòng báo lỗi hoặc nút ngay dưới ô nhập. */
const BELOW = 96;

/**
 * Cần cuộn thêm bao nhiêu để thấy trọn ô đang nhập; số âm là cuộn ngược lên.
 * Khung nhìn hẹp quá thì ưu tiên giữ nhãn và ô nhập, bỏ phần bên dưới.
 */
export function revealDelta(input: Span, view: Span): number {
  const toTop = input.top - LABEL - view.top;
  if (toTop < 0) return toTop;
  return Math.max(0, Math.min(input.bottom + BELOW - view.bottom, toTop));
}
