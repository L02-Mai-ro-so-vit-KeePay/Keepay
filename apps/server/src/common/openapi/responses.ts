import { SETTLEMENT_STATUSES } from '@keepay/shared';
import { z } from 'zod';
import { FRIEND_RELATIONS } from '../../modules/friends/friends.types';

const id = z.string();
const money = z.number().int().describe('Số tiền VND');
const status = z.enum(SETTLEMENT_STATUSES);
const person = z.object({ id, displayName: z.string(), avatarUrl: z.string().nullable() });
const debt = z.object({ fromUserId: id, toUserId: id, amount: money });

export const healthResult = z.object({ status: z.string() });
export const sessionResult = z.object({ accessToken: z.string(), user: person });

export const googleLoginResult = z.union([
  sessionResult,
  z.object({ needsPhone: z.literal(true), displayName: z.string() }),
]);

export const bankAccountResult = z.object({
  userId: id,
  bankBin: z.string(),
  accountNumber: z.string(),
  accountHolder: z.string(),
});
export const profileResult = person.extend({
  phone: z.string(),
  email: z.string().nullable().describe('Email đã xác nhận'),
  inviteCode: z.string(),
  notificationsEnabled: z.boolean(),
  bankAccount: bankAccountResult.nullable(),
});
export const friendResult = person.extend({ phone: z.string() });
export const friendCandidateResult = person.extend({
  relation: z.enum(FRIEND_RELATIONS).describe('outgoing: tôi đã mời; incoming: họ đã mời tôi'),
});
export const friendRequestsResult = z.object({
  incoming: z.array(person),
  outgoing: z.array(person),
});

export const groupResult = z.object({
  id,
  name: z.string(),
  createdById: id,
  memberIds: z.array(id),
  formerMemberIds: z.array(id),
  archivedAt: z.date().nullable().describe('Có giá trị = đã lưu trữ, chỉ xem'),
});
export const groupDetailResult = groupResult.extend({
  members: z.array(person),
  formerMembers: z.array(person),
});

export const debtLinkResult = z.object({ debtorId: id, url: z.string(), expiresAt: z.date() });

export const settlementResult = debt.extend({
  id,
  groupId: id,
  status,
  expenseId: id.nullable(),
  respondedAt: z.date().nullable(),
  createdAt: z.date(),
});
export const expenseResult = z.object({
  id,
  groupId: id,
  paidById: id,
  description: z.string(),
  amount: money,
  billImageUrl: z.string().nullable(),
  splits: z.array(
    z.object({
      userId: id,
      amount: money,
      paidAmount: money,
      status: z.enum(['payer', 'paid', 'pending', 'unpaid']),
    }),
  ),
  settlements: z.array(debt.extend({ id, status, createdAt: z.date() })),
  progress: z.object({ paid: z.number().int(), total: z.number().int() }),
  createdAt: z.date(),
});

export const balancesResult = z.object({
  net: z.record(money).describe('Số dư theo userId: dương là được nhận, âm là cần trả'),
  debts: z.array(debt).describe('Nợ rút gọn, chỉ trừ lần trả đã xác nhận'),
  payable: z.array(debt).describe('Nợ còn phải chuyển, đã trừ cả lần trả đang chờ xác nhận'),
  pending: z.array(debt.extend({ id, expenseId: id.nullable(), createdAt: z.date() })),
});

export const paymentQrResult = z.object({
  payload: z.string().describe('Nội dung mã VietQR'),
  amount: money,
  recipient: bankAccountResult,
});

export const activityResult = z.object({
  items: z.array(
    z.union([
      z.object({
        kind: z.literal('expense'),
        id,
        createdAt: z.date(),
        paidById: id,
        description: z.string(),
        amount: money,
        billImageUrl: z.string().nullable(),
      }),
      debt.extend({
        kind: z.literal('settlement'),
        id,
        createdAt: z.date(),
        status,
        expenseId: id.nullable(),
      }),
    ]),
  ),
  nextCursor: z.string().nullable().describe('Gửi lại ở query cursor để lấy trang sau'),
});

export const notificationsResult = z.object({
  items: z.array(
    z.object({
      id,
      title: z.string(),
      body: z.string(),
      data: z.record(z.string()).describe('Cho app biết mở màn nào, giống data của push'),
      readAt: z.date().nullable(),
      createdAt: z.date(),
    }),
  ),
  nextCursor: z.string().nullable(),
});

const action = z.object({ groupId: id, groupName: z.string(), amount: money });
export const summaryResult = z.object({
  toReceive: money.describe('Còn được nhận, đã trừ các lần chuyển đang chờ'),
  toPay: money.describe('Còn phải chuyển, đã trừ các lần chuyển đang chờ'),
  pendingOut: money.describe('Tôi đã báo chuyển, chờ người nhận xác nhận'),
  pendingIn: money.describe('Người khác báo đã chuyển, chờ tôi xác nhận'),
  unreadNotifications: z.number().int(),
  people: z.array(person).describe('Những người có trong actions'),
  groups: z.array(
    z.object({
      id,
      name: z.string(),
      archived: z.boolean(),
      memberCount: z.number().int(),
      expenseCount: z.number().int(),
      net: money.describe('Số dư chỉ tính lần chuyển đã xác nhận'),
      open: money.describe('Số dư sau khi trừ cả lần chuyển đang chờ'),
      lastActivityAt: z.date().nullable(),
    }),
  ),
  actions: z.object({
    toConfirm: z.array(
      action.extend({
        settlementId: id,
        fromUserId: id,
        fromName: z.string(),
        expenseId: id.nullable(),
        createdAt: z.date(),
      }),
    ),
    toPay: z.array(
      action.extend({
        toUserId: id,
        toName: z.string(),
        remindedAt: z.date().nullable().describe('Lần gần nhất KeePay nhắc khoản này'),
      }),
    ),
  }),
});

export const uploadResult = z.object({ url: z.string() });
