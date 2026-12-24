import { useLocalSearchParams } from 'expo-router';
import { CreateExpenseScreen } from '@/features/expense/presentation/screens/CreateExpenseScreen';

export default function Route() {
  const { id, expenseId } = useLocalSearchParams<{ id: string; expenseId: string }>();
  return <CreateExpenseScreen groupId={id} expenseId={expenseId} />;
}
