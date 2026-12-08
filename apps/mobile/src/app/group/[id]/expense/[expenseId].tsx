import { useLocalSearchParams } from 'expo-router';
import { ExpenseDetailScreen } from '@/features/expense/presentation/screens/ExpenseDetailScreen';

export default function Route() {
  const { id, expenseId } = useLocalSearchParams<{ id: string; expenseId: string }>();
  return <ExpenseDetailScreen groupId={id} expenseId={expenseId} />;
}
