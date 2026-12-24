import { useLocalSearchParams } from 'expo-router';
import { ReceivedScreen } from '@/features/settlement/presentation/screens/ReceivedScreen';

export default function Route() {
  const { id, fromUserId, amount, expenseId } = useLocalSearchParams<{
    id: string;
    fromUserId: string;
    amount: string;
    expenseId?: string;
  }>();
  return (
    <ReceivedScreen
      groupId={id}
      fromUserId={fromUserId}
      amount={Number(amount)}
      expenseId={expenseId}
    />
  );
}
