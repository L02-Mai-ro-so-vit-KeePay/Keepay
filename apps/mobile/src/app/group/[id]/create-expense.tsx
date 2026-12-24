import { useLocalSearchParams } from 'expo-router';
import { CreateExpenseScreen } from '@/features/expense/presentation/screens/CreateExpenseScreen';

export default function Route() {
  const { id, description } = useLocalSearchParams<{ id: string; description?: string }>();
  return <CreateExpenseScreen groupId={id} initialDescription={description} />;
}
