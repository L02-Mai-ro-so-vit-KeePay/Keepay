import { useLocalSearchParams } from 'expo-router';
import { PaymentQrScreen } from '@/features/settlement/presentation/screens/PaymentQrScreen';

export default function Route() {
  const { id, toUserId, amount, expenseId } = useLocalSearchParams<{
    id: string;
    toUserId: string;
    amount: string;
    expenseId?: string;
  }>();
  return (
    <PaymentQrScreen
      groupId={id}
      toUserId={toUserId}
      amount={Number(amount)}
      expenseId={expenseId}
    />
  );
}
