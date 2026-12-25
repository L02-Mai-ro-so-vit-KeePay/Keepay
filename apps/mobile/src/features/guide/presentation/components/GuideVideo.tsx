import { useEventListener } from 'expo';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useEffect, useState } from 'react';
import { AppState, StyleSheet, View } from 'react-native';
import { AppText } from '@/shared/components/AppText';
import { ErrorText } from '@/shared/components/Screen';
import { colors, radius, space, themed } from '@/shared/theme';
import type { Guide } from '../guides';

interface Props {
  guide: Guide;
  /** Có nút dừng, tua. Tắt thì video chạy một mạch tới hết. */
  controls: boolean;
  /** Xem hết, hoặc video lỗi và đã hiện chữ thay thế. */
  onDone?: () => void;
}

export function GuideVideo({ guide, controls, onDone }: Props) {
  const [failed, setFailed] = useState(false);
  const [stage, setStage] = useState({ width: 0, height: 0 });
  const player = useVideoPlayer(guide.source, (p) => {
    // Video không có tiếng nên không được dừng nhạc người dùng đang nghe.
    p.audioMixingMode = 'mixWithOthers';
    p.play();
  });
  useEventListener(player, 'playToEnd', () => onDone?.());
  useEventListener(player, 'statusChange', ({ status }) => {
    if (status !== 'error') return;
    setFailed(true);
    onDone?.();
  });

  // Rời app thì video dừng; không có nút phát thì phải tự chạy tiếp khi quay lại.
  useEffect(() => {
    if (controls) return;
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active' && player.currentTime < player.duration) player.play();
    });
    return () => subscription.remove();
  }, [player, controls]);

  if (failed)
    return (
      <View style={styles.failed}>
        <ErrorText message="Không phát được video này." />
        <AppText variant="body">{guide.description}</AppText>
      </View>
    );
  // Khung vừa khít hình thì góc bo mới nằm đúng góc video.
  const width = Math.min(stage.width, stage.height * guide.ratio);
  return (
    <View style={styles.stage} onLayout={(e) => setStage(e.nativeEvent.layout)}>
      <VideoView
        player={player}
        style={[styles.video, { width, height: width / guide.ratio }]}
        contentFit="contain"
        // SurfaceView mặc định của Android không cắt được góc bo.
        surfaceType="textureView"
        nativeControls={controls}
        fullscreenOptions={{ enable: false }}
        accessible={!controls}
        accessibilityLabel={guide.description}
      />
    </View>
  );
}

const styles = themed(() =>
  StyleSheet.create({
    stage: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      marginHorizontal: space.screen,
    },
    video: {
      borderRadius: radius.lg,
      overflow: 'hidden',
      backgroundColor: colors.canvas,
    },
    failed: { flex: 1, padding: space.screen, gap: space.lg },
  }),
);
