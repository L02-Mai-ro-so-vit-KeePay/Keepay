import { Feather } from '@expo/vector-icons';
import { useEventListener } from 'expo';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import intro from '../../../../../assets/intro.mp4';
import { markIntroSeen } from '@/core/storage/introSeen';
import { Button } from '@/shared/components/Button';
import { IconButton } from '@/shared/components/IconButton';
import { colors, space, themed } from '@/shared/theme';

/** Video giới thiệu, chỉ tự chạy ở lần mở app đầu tiên. Xem hết, bỏ qua hay video lỗi đều sang màn chào mừng. */
export function IntroScreen() {
  const router = useRouter();
  const [muted, setMuted] = useState(false);
  const left = useRef(false);
  const player = useVideoPlayer(intro, (p) => {
    // Không tắt nhạc người dùng đang nghe.
    p.audioMixingMode = 'mixWithOthers';
    p.play();
  });

  const leave = useCallback(() => {
    if (left.current) return;
    left.current = true;
    markIntroSeen();
    router.replace('/welcome');
  }, [router]);

  useEventListener(player, 'playToEnd', leave);
  useEventListener(player, 'statusChange', ({ status }) => {
    if (status === 'error') leave();
  });

  // Rời app thì video dừng, quay lại phải tự chạy tiếp vì màn này không có nút phát.
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active' && !left.current) player.play();
    });
    return () => subscription.remove();
  }, [player]);

  const toggleMuted = () => {
    player.muted = !muted;
    setMuted(!muted);
  };

  return (
    <View style={styles.root}>
      <StatusBar hidden />
      <VideoView
        player={player}
        style={StyleSheet.absoluteFill}
        contentFit="cover"
        nativeControls={false}
        accessible
        accessibilityLabel="Video giới thiệu: nhóm bạn đi chơi, rối chuyện chia tiền, rồi dùng KeePay để chia và trả tiền."
      />
      <SafeAreaView edges={['top']} style={styles.controls}>
        <IconButton onPress={toggleMuted} accessibilityLabel={muted ? 'Bật tiếng' : 'Tắt tiếng'}>
          <Feather name={muted ? 'volume-x' : 'volume-2'} size={20} color={colors.ink} />
        </IconButton>
        <Button compact variant="secondary" title="Bỏ qua" onPress={leave} />
      </SafeAreaView>
    </View>
  );
}

const styles = themed(() =>
  StyleSheet.create({
    root: { flex: 1, backgroundColor: colors.canvas },
    controls: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: space.lg,
      paddingTop: space.md,
    },
  }),
);
