import { useLocalSearchParams } from 'expo-router';
import { AcceptInviteScreen } from '@/features/friend/presentation/screens/AcceptInviteScreen';

/** Đích của deep link keepay://invite/<mã>. */
export default function Route() {
  const { code } = useLocalSearchParams<{ code: string }>();
  return <AcceptInviteScreen code={code} />;
}
