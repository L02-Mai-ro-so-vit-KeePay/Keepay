import { z } from 'zod';

/** Nguồn sự thật duy nhất cho request contract: server validate, mobile dùng chung type. */
const MAX_VND = 1_000_000_000;
export const vnd = z.number().int().positive().max(MAX_VND);

/** Di động VN dạng 0xxxxxxxxx (đầu 3/5/7/8/9). */
export const PHONE_REGEX = /^0[35789]\d{8}$/;

/** Chấp nhận +84/84, khoảng trắng, dấu chấm/gạch; trả về dạng 0xxxxxxxxx để lưu và so khớp. */
export function normalizePhone(raw: string): string {
  const digits = raw.replace(/[\s.\-()]/g, '');
  if (digits.startsWith('+84')) return `0${digits.slice(3)}`;
  if (digits.startsWith('84') && digits.length === 11) return `0${digits.slice(2)}`;
  return digits;
}

export const phoneSchema = z
  .string()
  .transform(normalizePhone)
  .refine((v) => PHONE_REGEX.test(v), { message: 'Số điện thoại không hợp lệ' });

export const registerSchema = z.object({
  phone: phoneSchema,
  password: z.string().min(8).max(72),
  displayName: z.string().min(1).max(50),
});
export const loginSchema = z.object({ phone: phoneSchema, password: z.string().min(1) });

export const bankAccountSchema = z.object({
  bankBin: z.string().regex(/^\d{6}$/),
  accountNumber: z.string().regex(/^[A-Za-z0-9]{1,19}$/),
  accountHolder: z.string().min(1).max(100),
});

export const createGroupSchema = z.object({
  name: z.string().min(1).max(80),
  memberIds: z.array(z.string().min(1)).max(50).default([]),
});

export const renameGroupSchema = z.object({ name: z.string().trim().min(1).max(80) });

export const createExpenseSchema = z
  .object({
    description: z.string().min(1).max(200),
    amount: vnd,
    paidById: z.string().min(1),
    splits: z
      .array(z.object({ userId: z.string().min(1), amount: z.number().int().nonnegative() }))
      .min(1),
    billImageUrl: z.string().url().optional(),
  })
  .refine((v) => v.splits.reduce((s, x) => s + x.amount, 0) === v.amount, {
    message: 'Tổng các khoản chia phải bằng số tiền của khoản chi',
    path: ['splits'],
  });

export const createSettlementSchema = z.object({
  fromUserId: z.string().min(1),
  toUserId: z.string().min(1),
  amount: vnd,
  /** Gắn lần trả với một khoản chi để hiện tiến độ; bỏ trống = trả chung công nợ nhóm. */
  expenseId: z.string().min(1).optional(),
});

/** Chỉ thêm được bạn bè vào nhóm, nên client gửi id lấy từ danh sách bạn. */
export const addMemberSchema = z.object({ userId: z.string().min(1) });

export const addFriendSchema = z.object({ phone: phoneSchema });

/** Mã mời in hoa, không phân biệt hoa thường khi nhập tay. */
export const inviteCodeSchema = z.object({
  code: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9]{6,12}$/, 'Mã mời không hợp lệ'),
});

/** Link mời dạng keepay://invite/<code>; QR kết bạn mã hoá chính link này. */
export const INVITE_LINK_PREFIX = 'keepay://invite/';
export function buildInviteLink(code: string): string {
  return `${INVITE_LINK_PREFIX}${code}`;
}
/** Nhận link hoặc mã trần (quét QR / dán tay); trả về mã đã chuẩn hoá hoặc null. */
export function parseInviteCode(raw: string): string | null {
  const text = raw.trim();
  const code = text.toLowerCase().startsWith(INVITE_LINK_PREFIX)
    ? text.slice(INVITE_LINK_PREFIX.length)
    : text;
  const r = inviteCodeSchema.safeParse({ code });
  return r.success ? r.data.code : null;
}

export const userSettingsSchema = z.object({ notificationsEnabled: z.boolean() });

/** Token do expo-notifications cấp: ExponentPushToken[...] hoặc ExpoPushToken[...]. */
export const pushTokenSchema = z.object({
  token: z.string().regex(/^Expo(nent)?PushToken\[[^\]]+\]$/, 'Push token không hợp lệ'),
});

/** Lịch sử phân trang theo con trỏ (mới nhất trước); limit lấy từ query string nên cần coerce. */
export const ACTIVITY_PAGE_MAX = 50;
export const activityQuerySchema = z.object({
  cursor: z.string().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(ACTIVITY_PAGE_MAX).default(20),
});

export const paymentQrSchema = z.object({
  toUserId: z.string().min(1),
  amount: vnd,
  /** Mặc định là người đang đăng nhập. */
  fromUserId: z.string().min(1).optional(),
});

export type AddMemberInput = z.infer<typeof addMemberSchema>;
export type AddFriendInput = z.infer<typeof addFriendSchema>;
export type InviteCodeInput = z.infer<typeof inviteCodeSchema>;
export type PaymentQrInput = z.infer<typeof paymentQrSchema>;
export type ActivityQuery = z.infer<typeof activityQuerySchema>;
export type UserSettingsInput = z.infer<typeof userSettingsSchema>;
export type PushTokenInput = z.infer<typeof pushTokenSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type BankAccountInput = z.infer<typeof bankAccountSchema>;
export type CreateGroupInput = z.infer<typeof createGroupSchema>;
export type RenameGroupInput = z.infer<typeof renameGroupSchema>;
export type CreateExpenseInput = z.infer<typeof createExpenseSchema>;
export type CreateSettlementInput = z.infer<typeof createSettlementSchema>;

/** Một khoản "A nợ B" sau khi đã rút gọn. */
export interface DebtEdge {
  fromUserId: string;
  toUserId: string;
  amount: number;
}
