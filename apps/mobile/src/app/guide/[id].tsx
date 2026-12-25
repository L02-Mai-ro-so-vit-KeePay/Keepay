import { useLocalSearchParams } from 'expo-router';
import { GuideScreen } from '@/features/guide/presentation/screens/GuideScreen';

export default function Route() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <GuideScreen id={id} />;
}
