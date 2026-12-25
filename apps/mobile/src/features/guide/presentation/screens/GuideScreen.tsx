import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '@/shared/components/Button';
import { TopBar } from '@/shared/components/TopBar';
import { colors, space, themed } from '@/shared/theme';
import { GuideVideo } from '../components/GuideVideo';
import { guides } from '../guides';

/** Xem lại một video hướng dẫn, rồi sang video kế tiếp hoặc về danh sách. */
export function GuideScreen({ id }: { id: string }) {
  const router = useRouter();
  const index = Math.max(
    0,
    guides.findIndex((g) => g.id === id),
  );
  const guide = guides[index]!;
  const next = guides[index + 1];
  return (
    <SafeAreaView style={styles.root}>
      <TopBar title={guide.title} />
      <GuideVideo key={guide.id} guide={guide} controls />
      <View style={styles.footer}>
        {next ? (
          <Button
            title={`Xem tiếp: ${next.title}`}
            onPress={() => router.setParams({ id: next.id })}
          />
        ) : (
          <Button title="Xong" onPress={() => router.back()} />
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = themed(() =>
  StyleSheet.create({
    root: { flex: 1, backgroundColor: colors.canvas },
    footer: { paddingHorizontal: space.screen, paddingVertical: space.md },
  }),
);
