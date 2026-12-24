type Open = () => void;

let current: Open | null = null;
const waiting: Open[] = [];

function next(): void {
  current = waiting.shift() ?? null;
  current?.();
}

/**
 * iOS không mở được Modal mới khi Modal cũ còn đang đóng, nên bảng thứ hai chờ bảng trước đóng hẳn.
 * Trả về hàm nhả chỗ, gọi khi bảng đã đóng hoặc không cần mở nữa.
 */
export function acquireSheetSlot(open: Open): () => void {
  if (current) waiting.push(open);
  else {
    current = open;
    open();
  }
  return () => {
    if (current === open) {
      // Giữ chỗ thêm một nhịp để hệ điều hành gỡ xong Modal cũ.
      setTimeout(() => {
        if (current === open) next();
      }, 50);
      return;
    }
    const at = waiting.indexOf(open);
    if (at >= 0) waiting.splice(at, 1);
  };
}
