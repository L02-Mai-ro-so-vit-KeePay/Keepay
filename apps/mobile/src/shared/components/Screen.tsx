import { useState, type ReactNode } from 'react';
import { KeyboardAvoidingView, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useIsFocused } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView } from 'react-native-safe-area-context';
import { OFFLINE_MESSAGE } from '@/core/error/errorMessage';
import { useRetryWhileOffline } from '../hooks/useRetryWhileOffline';
import { useRevealInput } from '../hooks/useRevealInput';
import { colors, space, themed } from '../theme';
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
  /** Màn có đầu trang xanh: tô xanh cả vùng status bar và đổi chữ status bar sang sáng. */
  brandTop?: boolean;
  /** Cả màn nền xanh, cho màn báo thành công. */
  brand?: boolean;
}

export function Screen({
  children,
  header,
  footer,
  refreshing,
  onRefresh,
  bleed,
  tabBarSpace,
  brandTop,
  brand,
}: Props) {
  const focused = useIsFocused();
  const reveal = useRevealInput();
  return (
    <SafeAreaView
      style={[styles.root, (brandTop || brand) && styles.brandTop]}
      edges={tabBarSpace ? ['top'] : ['top', 'bottom']}
    >
      {(brandTop || brand) && focused ? <StatusBar style="light" /> : null}
      {header}
      <KeyboardAvoidingView behavior="padding" style={styles.fill}>
        <ScrollView
          {...reveal}
          style={[styles.root, brand && styles.brandTop]}
          contentContainerStyle={[
            styles.content,
            bleed && styles.bleed,
            tabBarSpace && styles.tabBar,
          ]}
          keyboardShouldPersistTaps="handled"
          refreshControl={
            onRefresh ? (
              <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} />
            ) : undefined
          }
        >
          {children}
        </ScrollView>
        {footer ? <View style={styles.footer}>{footer}</View> : null}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

interface ErrorTextProps {
  message?: string | null;
  /** Trả về promise để nút "Thử lại" xoay tới khi tải xong. */
  onRetry?: () => Promise<unknown>;
}

/** Lỗi nhỏ ngay dưới form; lỗi cả màn hình dùng Banner. */
export function ErrorText({ message, onRetry }: ErrorTextProps) {
  const [retrying, setRetrying] = useState(false);
  const retry = () => {
    if (!onRetry) return;
    setRetrying(true);
    void onRetry().finally(() => setRetrying(false));
  };
  const focused = useIsFocused();
  useRetryWhileOffline(focused && message === OFFLINE_MESSAGE, onRetry);
  return message ? (
    <Banner
      tone={message === OFFLINE_MESSAGE ? 'offline' : 'error'}
      message={message}
      actionLabel="Thử lại"
      onAction={onRetry && retry}
      busy={retrying}
    />
  ) : null;
}

const styles = themed(() =>
  StyleSheet.create({
    fill: { flex: 1 },
    root: { flex: 1, backgroundColor: colors.canvas },
    content: { padding: space.screen, gap: space.lg, paddingBottom: space.xxl },
    brandTop: { backgroundColor: colors.brand },
    bleed: { paddingHorizontal: 0, paddingTop: 0 },
    tabBar: { paddingBottom: 120 },
    footer: { paddingHorizontal: space.screen, paddingVertical: space.md, gap: space.sm },
  }),
);
