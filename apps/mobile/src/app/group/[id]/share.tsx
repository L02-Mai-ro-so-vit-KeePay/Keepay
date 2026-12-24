import { useLocalSearchParams } from 'expo-router';
import { ShareSummaryScreen } from '@/features/group/presentation/screens/ShareSummaryScreen';

export default function Route() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <ShareSummaryScreen groupId={id} />;
}
