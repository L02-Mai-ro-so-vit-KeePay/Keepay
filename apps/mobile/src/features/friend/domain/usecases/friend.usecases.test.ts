import { describe, expect, it, vi } from 'vitest';
import { AppError } from '@/core/error/AppError';
import type { GroupRepository } from '@/features/group/domain/repositories/GroupRepository';
import type { SummaryRepository } from '@/features/home/domain/repositories/SummaryRepository';
import type { Candidate } from '../entities/FriendRequest';
import type { FriendRepository } from '../repositories/FriendRepository';
import {
  AcceptFriendRequestUseCase,
  FindByInviteUseCase,
  FindByContactUseCase,
  GetFriendDebtsUseCase,
  ListFriendRequestsUseCase,
  ListFriendsUseCase,
  RemoveFriendRequestUseCase,
  SendFriendRequestUseCase,
  UnfriendUseCase,
  readInviteCode,
} from './friend.usecases';

const candidate: Candidate = { id: 'f1', displayName: 'Mai', avatarUrl: null, relation: 'none' };
const repo = () => {
  const lookup = vi.fn(async () => candidate);
  const sendRequest = vi.fn(async () => candidate);
  return { lookup, sendRequest } as unknown as FriendRepository;
};

describe('FindByContactUseCase', () => {
  it('chuẩn hoá số, chỉ tìm chứ không gửi lời mời', async () => {
    const r = repo();
    const found = await new FindByContactUseCase(r).execute('+84 901 234 567');
    expect(found).toEqual({ target: { phone: '0901234567' }, candidate });
    expect(r.lookup).toHaveBeenCalledWith({ phone: '0901234567' });
    expect(r.sendRequest).not.toHaveBeenCalled();
  });
  it('có @ thì tìm theo email', async () => {
    const r = repo();
    const found = await new FindByContactUseCase(r).execute(' An@Example.com ');
    expect(found.target).toEqual({ email: 'an@example.com' });
    expect(r.lookup).toHaveBeenCalledWith({ email: 'an@example.com' });
  });
  it('số hoặc email sai: AppError, không gọi API', async () => {
    const r = repo();
    await expect(new FindByContactUseCase(r).execute('123')).rejects.toThrow(AppError);
    await expect(new FindByContactUseCase(r).execute('an@')).rejects.toThrow('Email không hợp lệ');
    expect(r.lookup).not.toHaveBeenCalled();
  });
});

describe('FindByInviteUseCase', () => {
  it('đọc mã từ link mời, chỉ tìm chứ không gửi lời mời', async () => {
    const r = repo();
    const found = await new FindByInviteUseCase(r).execute('keepay://invite/ab12cd34');
    expect(found.target).toEqual({ code: 'AB12CD34' });
    expect(r.sendRequest).not.toHaveBeenCalled();
  });
  it('QR lạ: AppError', () => {
    expect(() => readInviteCode('https://bank.vn/pay')).toThrow(AppError);
  });
});

it('lời mời và danh sách bạn: gọi đúng thao tác với đúng người', async () => {
  const fns = {
    list: vi.fn(async () => ['bạn']),
    requests: vi.fn(async () => 'lời mời'),
    sendRequest: vi.fn(async () => candidate),
    acceptRequest: vi.fn(async () => {}),
    removeRequest: vi.fn(async () => {}),
    unfriend: vi.fn(async () => {}),
  };
  const r = fns as unknown as FriendRepository;
  expect(await new ListFriendsUseCase(r).execute()).toEqual(['bạn']);
  expect(await new ListFriendRequestsUseCase(r).execute()).toBe('lời mời');
  expect(await new SendFriendRequestUseCase(r).execute({ code: 'AB12CD34' })).toEqual(candidate);
  expect(fns.sendRequest).toHaveBeenCalledWith({ code: 'AB12CD34' });
  await new AcceptFriendRequestUseCase(r).execute('u2');
  await new RemoveFriendRequestUseCase(r).execute('u3');
  await new UnfriendUseCase(r).execute('u4');
  expect(fns.acceptRequest.mock.calls).toEqual([['u2']]);
  expect(fns.removeRequest.mock.calls).toEqual([['u3']]);
  expect(fns.unfriend.mock.calls).toEqual([['u4']]);
});

describe('GetFriendDebtsUseCase', () => {
  it('cộng nợ qua các nhóm và không đọc nhóm đã huề', async () => {
    const debt = (fromUserId: string, toUserId: string, amount: number) => ({
      net: {},
      debts: [],
      payable: [{ fromUserId, toUserId, amount }],
      pending: [],
    });
    const byGroup: Record<string, unknown> = {
      g1: debt('mai', 'toi', 100),
      g3: debt('toi', 'mai', 30),
    };
    const balances = vi.fn(async (id: string) => byGroup[id]);
    const groups = [
      { id: 'g1', name: 'Đà Lạt', net: 100, open: 100 },
      { id: 'g2', name: 'Đã huề', net: 0, open: 0 },
      { id: 'g3', name: 'Phòng trọ', net: -30, open: -30 },
    ];
    const debts = await new GetFriendDebtsUseCase(
      { get: async () => ({ groups }) } as unknown as SummaryRepository,
      { balances } as unknown as GroupRepository,
    ).execute('toi');
    expect(balances.mock.calls).toEqual([['g1'], ['g3']]);
    expect(debts).toEqual({
      mai: {
        friendId: 'mai',
        net: 70,
        pendingOut: 0,
        pendingIn: 0,
        groups: [
          { groupId: 'g1', groupName: 'Đà Lạt', amount: 100 },
          { groupId: 'g3', groupName: 'Phòng trọ', amount: -30 },
        ],
      },
    });
  });
});
