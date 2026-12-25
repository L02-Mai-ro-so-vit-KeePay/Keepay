import { useLocalSearchParams } from 'expo-router';
import { EmailScreen } from '@/features/profile/presentation/screens/EmailScreen';

export default function Route() {
  const { first } = useLocalSearchParams<{ first?: string }>();
  return <EmailScreen first={first === '1'} />;
}
