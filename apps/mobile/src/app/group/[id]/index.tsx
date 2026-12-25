import { useLocalSearchParams } from 'expo-router';
import { GroupDetailScreen } from '@/features/group/presentation/screens/GroupDetailScreen';

export default function Route() {
  const { id, tab } = useLocalSearchParams<{ id: string; tab?: string }>();
  return <GroupDetailScreen groupId={id} initialTab={tab === 'debts' ? 'debts' : 'expenses'} />;
}
