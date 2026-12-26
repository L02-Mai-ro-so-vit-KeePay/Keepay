import { useIsFocused } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { Modal, StyleSheet, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { markGuideSeen, useGuideSeen } from '@/core/storage/guidesSeen';
import { isDarkTheme } from '@/core/theme/themePreference';
import { AppText } from '@/shared/components/AppText';
import { Button } from '@/shared/components/Button';
import { acquireSheetSlot } from '@/shared/motion/sheetQueue';
import { colors, space, themed } from '@/shared/theme';
import { guides, type GuideId } from '../guides';
import { GuideVideo } from './GuideVideo';

/**
 * Đặt trong màn của một tính năng: lần đầu vào thì chiếu hướng dẫn và phải xem hết, từ lần sau không
 * hiện nữa. Xem lại trong tab Tôi, mục Hướng dẫn.
 */
export function FirstGuide({ id }: { id: GuideId }) {
  const focused = useIsFocused();
  const wanted = !useGuideSeen(id) && focused;
  const [open, setOpen] = useState(false);
  const [done, setDone] = useState(false);
  const guide = guides.find((g) => g.id === id)!;
  // Xếp hàng cùng các bảng, vì iOS không mở được bảng mới khi hướng dẫn còn đang đóng.
  useEffect(() => (wanted ? acquireSheetSlot(() => setOpen(true)) : undefined), [wanted]);
  if (!wanted || !open) return null;
  return (
    // Không đóng bằng nút quay lại của máy vì lần đầu phải xem hết.
    <Modal visible animationType="fade" statusBarTranslucent navigationBarTranslucent>
      <SafeAreaProvider>
        <StatusBar style={isDarkTheme() ? 'light' : 'dark'} />
        <SafeAreaView style={styles.root}>
          <View style={styles.head}>
            <AppText variant="h2" align="center">
              {guide.title}
            </AppText>
            <AppText variant="caption" color={colors.textSecondary} align="center">
              Chỉ chiếu lần đầu. Xem lại trong Tôi, mục Hướng dẫn.
            </AppText>
          </View>
          <GuideVideo guide={guide} controls={false} onDone={() => setDone(true)} />
          <View style={styles.footer}>
            <Button
              title={done ? 'Đã hiểu' : 'Xem hết video để tiếp tục'}
              disabled={!done}
              onPress={() => markGuideSeen(id)}
            />
          </View>
        </SafeAreaView>
      </SafeAreaProvider>
    </Modal>
  );
}

const styles = themed(() =>
  StyleSheet.create({
    root: { flex: 1, backgroundColor: colors.canvas },
    head: { padding: space.screen, gap: space.xs },
    footer: { paddingHorizontal: space.screen, paddingVertical: space.md },
  }),
);
