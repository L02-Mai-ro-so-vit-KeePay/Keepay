import { describe, expect, it, vi } from 'vitest';
import { AppError } from '@/core/error/AppError';
import type { Group } from '../entities/Group';
import type { GroupRepository } from '../repositories/GroupRepository';
import {
  AddMemberUseCase,
  CreateGroupUseCase,
  GetGroupActivityUseCase,
  GetGroupBalancesUseCase,
  GetGroupDetailUseCase,
  LeaveGroupUseCase,
  ListOpenGroupsUseCase,
  RenameGroupUseCase,
  SetGroupArchivedUseCase,
} from './group.usecases';

const group = (id: string, archivedAt: string | null = null): Group => ({
  id,
  name: id,
  createdById: 'a',
  memberIds: ['a'],
  archivedAt,
});
const fakeRepo = () => {
  const fns = {
    list: vi.fn(async () => [group('g1'), group('g2', '2026-12-24T00:00:00Z')]),
    create: vi.fn(async () => group('moi')),
    get: vi.fn(async () => 'chi tiết'),
    balances: vi.fn(async () => 'công nợ'),
    activity: vi.fn(async () => 'lịch sử'),
    addMember: vi.fn(async () => 'đã thêm'),
    rename: vi.fn(async () => 'đã đổi tên'),
    leave: vi.fn(async () => 'đã rời'),
    setArchived: vi.fn(async () => 'đã lưu trữ'),
  };
  return { fns, repo: fns as unknown as GroupRepository };
};

it('ListOpenGroupsUseCase bỏ nhóm đã lưu trữ', async () => {
  const groups = await new ListOpenGroupsUseCase(fakeRepo().repo).execute();
  expect(groups.map((g) => g.id)).toEqual(['g1']);
});

describe('CreateGroupUseCase', () => {
  it('bỏ khoảng trắng thừa ở tên', async () => {
    const { fns, repo } = fakeRepo();
    await new CreateGroupUseCase(repo).execute({ name: '  Đà Lạt ', memberIds: ['b'] });
    expect(fns.create).toHaveBeenCalledWith({ name: 'Đà Lạt', memberIds: ['b'] });
  });
  it('tên trống: AppError, không gọi API', () => {
    const { fns, repo } = fakeRepo();
    expect(() => new CreateGroupUseCase(repo).execute({ name: '  ', memberIds: ['b'] })).toThrow(
      AppError,
    );
    expect(fns.create).not.toHaveBeenCalled();
  });
});

describe('RenameGroupUseCase', () => {
  it('gửi tên đã chuẩn hoá', async () => {
    const { fns, repo } = fakeRepo();
    await new RenameGroupUseCase(repo).execute('g1', ' Tên mới ');
    expect(fns.rename).toHaveBeenCalledWith('g1', 'Tên mới');
  });
  it('tên trống: AppError, không gọi API', () => {
    const { fns, repo } = fakeRepo();
    expect(() => new RenameGroupUseCase(repo).execute('g1', '   ')).toThrow(AppError);
    expect(fns.rename).not.toHaveBeenCalled();
  });
});

it('AddMemberUseCase: thiếu người thì báo lỗi, có thì thêm đúng nhóm', async () => {
  const { fns, repo } = fakeRepo();
  expect(() => new AddMemberUseCase(repo).execute('g1', '')).toThrow(AppError);
  expect(fns.addMember).not.toHaveBeenCalled();
  await new AddMemberUseCase(repo).execute('g1', 'b');
  expect(fns.addMember).toHaveBeenCalledWith('g1', 'b');
});

it('các thao tác còn lại truyền đúng tham số và trả về kết quả của máy chủ', async () => {
  const { fns, repo } = fakeRepo();
  expect(await new SetGroupArchivedUseCase(repo).execute('g1', false)).toBe('đã lưu trữ');
  expect(fns.setArchived).toHaveBeenCalledWith('g1', false);
  expect(await new GetGroupActivityUseCase(repo).execute('g1', 'c2')).toBe('lịch sử');
  expect(fns.activity).toHaveBeenCalledWith('g1', 'c2');
  expect(await new GetGroupDetailUseCase(repo).execute('g1')).toBe('chi tiết');
  expect(fns.get).toHaveBeenCalledWith('g1');
  expect(await new GetGroupBalancesUseCase(repo).execute('g1')).toBe('công nợ');
  expect(fns.balances).toHaveBeenCalledWith('g1');
  expect(await new LeaveGroupUseCase(repo).execute('g1')).toBe('đã rời');
  expect(fns.leave).toHaveBeenCalledWith('g1');
});
