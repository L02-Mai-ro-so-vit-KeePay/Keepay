/** Vuốt nhanh (px/ms) thì đóng dù chưa kéo xa. */
const FLICK = 0.6;
const FAR = 0.3;

/** Thả tay khi đang kéo bảng: đóng hay bật về chỗ cũ. */
export const shouldDismiss = (dy: number, vy: number, sheetHeight: number): boolean =>
  dy > 0 && (vy > FLICK || dy > sheetHeight * FAR);
