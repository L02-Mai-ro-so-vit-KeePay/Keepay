import { AppText } from '@/shared/components/AppText';
import { EmptyState } from '@/shared/components/EmptyState';
import { Screen } from '@/shared/components/Screen';

/** TODO(team-social): danh sách bạn bè + lời mời. Xem docs/backlog.md. */
export function FriendsScreen() {
  return (
    <Screen tabBarSpace>
      <AppText variant="h1">Bạn bè</AppText>
      <EmptyState icon="users" title="Tính năng bạn bè sẽ sớm có mặt" />
    </Screen>
  );
}
