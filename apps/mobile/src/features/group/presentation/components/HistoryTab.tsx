import { useCallback, useEffect, useState } from 'react';
import { container } from '@/core/di/container';
import { Avatar } from '@/shared/components/Avatar';
import { Button } from '@/shared/components/Button';
import { Card } from '@/shared/components/Card';
import { EmptyState } from '@/shared/components/EmptyState';
import { ListRow } from '@/shared/components/ListRow';
import { ErrorText } from '@/shared/components/Screen';
import { SkeletonList } from '@/shared/components/Skeleton';
import { StatusBadge } from '@/shared/components/StatusBadge';
import { useAsyncAction } from '@/shared/hooks/useAsyncAction';
import { formatCurrency } from '@/shared/utils/formatCurrency';
import { timeAgo } from '@/shared/utils/timeAgo';
import type { ActivityItem } from '../../domain/entities/Group';

const statusBadge = {
  PENDING: { label: 'Chờ xác nhận', tone: 'pending' },
  CONFIRMED: { label: 'Đã nhận', tone: 'done' },
  REJECTED: { label: 'Chưa nhận', tone: 'rejected' },
} as const;

interface Props {
  groupId: string;
  meId: string;
  nameOf: (id: string) => string;
  onOpenExpense: (expenseId: string) => void;
  /** Màn chứa tab đã báo lỗi tải thì tab không báo lại lần nữa. */
  parentFailed: boolean;
}

/** Lịch sử giao dịch, tải thêm theo trang (con trỏ do server cấp). */
export function HistoryTab({ groupId, meId, nameOf, onOpenExpense, parentFailed }: Props) {
  const [items, setItems] = useState<ActivityItem[] | null>(null);
  const [cursor, setCursor] = useState<string | null>(null);
  const { loading, error, run } = useAsyncAction();
  const who = (id: string) => (id === meId ? 'Bạn' : nameOf(id));

  const loadPage = useCallback(
    (from: string | null) =>
      run(async () => {
        const page = await container.group.activity.execute(groupId, from);
        setItems((prev) => (from && prev ? [...prev, ...page.items] : page.items));
        setCursor(page.nextCursor);
      }),
    [groupId, run],
  );

  // Chạy lại khi màn chứa tab vừa tải lại được, để có mạng là tab cũng có dữ liệu.
  useEffect(() => {
    if (!parentFailed) void loadPage(null);
  }, [loadPage, parentFailed]);

  if (!items)
    return error && parentFailed ? null : error ? (
      <ErrorText message={error} onRetry={() => void loadPage(null)} />
    ) : (
      <SkeletonList />
    );
  if (items.length === 0)
    return (
      <EmptyState mood="history" title="Chưa có hoạt động" message="Ghi khoản chi đầu tiên nhé." />
    );

  return (
    <>
      <Card>
        {items.map((it) => {
          if (it.kind === 'expense')
            return (
              <ListRow
                key={`e-${it.id}`}
                leading={<Avatar id={it.paidById} name={nameOf(it.paidById)} />}
                title={it.description}
                subtitle={`${who(it.paidById)} trả ${formatCurrency(it.amount)}, ${timeAgo(it.createdAt).toLowerCase()}`}
                onPress={() => onOpenExpense(it.id)}
              />
            );
          const expenseId = it.expenseId;
          return (
            <ListRow
              key={`s-${it.id}`}
              leading={<Avatar id={it.fromUserId} name={nameOf(it.fromUserId)} />}
              title={`${who(it.fromUserId)} chuyển ${who(it.toUserId)}`}
              subtitle={`${formatCurrency(it.amount)}, ${timeAgo(it.createdAt).toLowerCase()}`}
              trailing={<StatusBadge {...statusBadge[it.status]} />}
              onPress={expenseId ? () => onOpenExpense(expenseId) : undefined}
            />
          );
        })}
      </Card>
      <ErrorText message={error} />
      {cursor ? (
        <Button
          variant="secondary"
          title="Xem cũ hơn"
          loading={loading}
          onPress={() => void loadPage(cursor)}
        />
      ) : null}
    </>
  );
}
