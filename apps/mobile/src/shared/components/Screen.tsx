import type { ReactNode } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, space } from '../theme';
import { Banner } from './Banner';

interface Props {
  children: ReactNode;
  /** Thanh trên cùng (TopBar), không cuộn theo nội dung. */
  header?: ReactNode;
  /** Thanh dưới cùng chứa nút hành động chính, luôn trong vùng ngón cái. */
  footer?: ReactNode;
  refreshing?: boolean;
  onRefresh?: () => void;
  /** Bỏ lề ngang khi nội dung tự lo lề (ví dụ header full-bleed). */
  bleed?: boolean;
  /** Màn hình trong tab: chừa chỗ cho thanh điều hướng nổi. */
  tabBarSpace?: boolean;
}

export function Screen({
  children,
  header,
  footer,
  refreshing,
  onRefresh,
  bleed,
  tabBarSpace,
}: Props) {
  return (
    <SafeAreaView style={styles.root} edges={tabBarSpace ? ['top'] : ['top', 'bottom']}>
      {header}
      <ScrollView
        style={styles.root}
        contentContainerStyle={[
          styles.content,
          bleed && styles.bleed,
          tabBarSpace && styles.tabBar,
        ]}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          onRefresh ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} /> : undefined
        }
      >
        {children}
      </ScrollView>
      {footer ? <View style={styles.footer}>{footer}</View> : null}
    </SafeAreaView>
  );
}

/** Lỗi nhỏ ngay dưới form; lỗi cả màn hình dùng Banner. */
export function ErrorText({ message }: { message?: string | null }) {
  return message ? <Banner tone="error" message={message} /> : null;
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.canvas },
  content: { padding: space.screen, gap: space.lg, paddingBottom: space.xxl },
  bleed: { paddingHorizontal: 0, paddingTop: 0 },
  tabBar: { paddingBottom: 120 },
  footer: { paddingHorizontal: space.screen, paddingVertical: space.md, gap: space.sm },
});
