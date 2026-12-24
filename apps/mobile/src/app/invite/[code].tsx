import { useLocalSearchParams } from 'expo-router';
import { InviteScreen } from '@/features/friend/presentation/screens/InviteScreen';

/** Đích của deep link keepay://invite/<mã>. */
export default function Route() {
  const { code } = useLocalSearchParams<{ code: string }>();
  return <InviteScreen code={code} />;
}
