import { AVATAR_SETS, avatarsOf, type AvatarSetId } from '@keepay/shared';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { container } from '@/core/di/container';
import { useAppSelector } from '@/core/store/hooks';
import { presetImages } from '@/shared/avatar/presets';
import { AppText } from '@/shared/components/AppText';
import { Avatar } from '@/shared/components/Avatar';
import { Button } from '@/shared/components/Button';
import { Chip } from '@/shared/components/Chip';
import { ErrorText, Screen } from '@/shared/components/Screen';
import { showToast } from '@/shared/components/Toast';
import { TopBar } from '@/shared/components/TopBar';
import { useAsyncAction } from '@/shared/hooks/useAsyncAction';
import { hapticLight } from '@/shared/motion/haptics';
import { colors, radius, space, themed } from '@/shared/theme';

const PREVIEW = 128;

/** Chọn avatar vẽ sẵn theo nhóm; xem trước ở trên, bấm nút dưới mới lưu. */
export function AvatarScreen() {
  const router = useRouter();
  const user = useAppSelector((s) => s.auth.user);
  const [set, setSet] = useState<AvatarSetId>('tam');
  const [chosen, setChosen] = useState<string | null>(null);
  const save = useAsyncAction();
  const setName = AVATAR_SETS.find((s) => s.id === set)?.name ?? '';

  const submit = async () => {
    if (!chosen) return;
    const updated = await save.run(() => container.profile.setAvatarPreset.execute(chosen));
    if (!updated) return;
    showToast('Đã đổi ảnh đại diện');
    router.back();
  };

  return (
    <Screen
      header={<TopBar title="Chọn avatar" />}
      footer={
        <>
          <ErrorText message={save.error} />
          <Button
            title={chosen ? 'Dùng avatar này' : 'Chọn một hình bên trên'}
            disabled={!chosen}
            loading={save.loading}
            onPress={() => void submit()}
          />
        </>
      }
    >
      <View style={styles.preview}>
        {chosen ? (
          <Image source={presetImages[chosen]} style={styles.big} transition={150} />
        ) : (
          <Avatar id={user?.id ?? 'me'} name={user?.displayName ?? '?'} size={PREVIEW} />
        )}
        <AppText variant="caption" color={colors.textSecondary}>
          {chosen ? 'Xem trước' : 'Ảnh hiện tại'}
        </AppText>
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.tabs}
        contentContainerStyle={styles.tabsContent}
      >
        {AVATAR_SETS.map((s) => (
          <Chip key={s.id} label={s.name} selected={s.id === set} onPress={() => setSet(s.id)} />
        ))}
      </ScrollView>
      <View style={styles.grid}>
        {avatarsOf(set).map((id, i) => (
          <Pressable
            key={id}
            accessibilityRole="button"
            accessibilityLabel={`${setName}, hình ${i + 1}`}
            accessibilityState={{ selected: id === chosen }}
            onPress={() => {
              hapticLight();
              setChosen(id);
            }}
            style={styles.cell}
          >
            <Image
              source={presetImages[id]}
              style={[styles.image, id === chosen && styles.chosen]}
              accessible={false}
            />
          </Pressable>
        ))}
      </View>
    </Screen>
  );
}

const styles = themed(() =>
  StyleSheet.create({
    preview: { alignItems: 'center', gap: space.sm },
    big: { width: PREVIEW, height: PREVIEW, borderRadius: radius.full },
    // Kéo ra sát mép màn hình để thấy còn nhóm phía sau.
    tabs: { marginHorizontal: -space.screen, flexGrow: 0 },
    tabsContent: { paddingHorizontal: space.screen, gap: space.sm },
    grid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -space.xs },
    cell: { width: '25%', padding: space.xs },
    image: {
      width: '100%',
      aspectRatio: 1,
      borderRadius: radius.full,
      borderWidth: 4,
      borderColor: 'transparent',
    },
    chosen: { borderColor: colors.brandText },
  }),
);
