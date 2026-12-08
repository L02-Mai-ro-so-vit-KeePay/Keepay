import { colors as tokens } from './tokens';

/**
 * Tên màu cũ, trỏ sang token của design system để các màn hình chưa chuyển vẫn đúng màu.
 * TODO(KeePay): xoá file này khi mọi màn hình import từ '@/shared/theme'.
 */
export const colors = {
  primary: tokens.brand,
  background: tokens.canvas,
  card: tokens.surface,
  text: tokens.ink,
  muted: tokens.textSecondary,
  border: tokens.disabled,
  danger: tokens.negative,
  success: tokens.brand,
} as const;
