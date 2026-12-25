import { Feather } from '@expo/vector-icons';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { container } from '@/core/di/container';
import { useAppDispatch } from '@/core/store/hooks';
import { userUpdated } from '@/features/auth/store/authSlice';
import { AppText } from '@/shared/components/AppText';
import { Avatar } from '@/shared/components/Avatar';
import { Button } from '@/shared/components/Button';
import { Card } from '@/shared/components/Card';
import { Chevron } from '@/shared/components/Chevron';
import { IconTile } from '@/shared/components/IconTile';
import { ListRow } from '@/shared/components/ListRow';
import { ErrorText, Screen } from '@/shared/components/Screen';
import { Sheet } from '@/shared/components/Sheet';
import { SkeletonList } from '@/shared/components/Skeleton';
import { TextField } from '@/shared/components/TextField';
import { showToast } from '@/shared/components/Toast';
import { TopBar } from '@/shared/components/TopBar';
import { useAsyncAction } from '@/shared/hooks/useAsyncAction';
import { colors, radius, space, themed } from '@/shared/theme';
import { pickPhoto, type PhotoSource } from '@/shared/utils/pickPhoto';
import { useAppRouter } from '@/shared/hooks/useAppRouter';
import type { Profile } from '../../domain/entities/Profile';

const AVATAR_WIDTH = 512;

/** Ảnh, tên, email, mật khẩu và xoá tài khoản. */
export function AccountScreen() {
  const router = useAppRouter();
  const dispatch = useAppDispatch();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [photoOpen, setPhotoOpen] = useState(false);
  const [nameDraft, setNameDraft] = useState<string | null>(null);
  const load = useAsyncAction();
  const photo = useAsyncAction();
  const rename = useAsyncAction();
  const runLoad = load.run;

  const reload = useCallback(
    () => runLoad(async () => setProfile(await container.profile.get.execute())),
    [runLoad],
  );
  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );

  const applied = (updated: Profile, message: string) => {
    setProfile(updated);
    dispatch(userUpdated({ id: updated.id, displayName: updated.displayName }));
    showToast(message);
  };

  const changePhoto = async (source: PhotoSource) => {
    setPhotoOpen(false);
    const updated = await photo.run(async () => {
      const uri = await pickPhoto(source, { maxWidth: AVATAR_WIDTH, square: true });
      return uri ? container.profile.setAvatar.execute(uri) : null;
    });
    if (updated) applied(updated, 'Đã đổi ảnh đại diện');
  };
  const removePhoto = async () => {
    setPhotoOpen(false);
    const updated = await photo.run(() => container.profile.removeAvatar.execute());
    if (updated) applied(updated, 'Đã bỏ ảnh đại diện');
  };
  const saveName = async () => {
    const updated = await rename.run(() => container.profile.rename.execute(nameDraft ?? ''));
    if (!updated) return;
    setNameDraft(null);
    applied(updated, 'Đã đổi tên');
  };

  return (
    <Screen header={<TopBar title="Tài khoản" />}>
      <ErrorText
        message={load.error ?? photo.error}
        onRetry={load.error ? () => void reload() : undefined}
      />
      {!profile && load.loading ? <SkeletonList /> : null}
      {profile ? (
        <>
          <View style={styles.photo}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Đổi ảnh đại diện"
              accessibilityState={{ busy: photo.loading }}
              disabled={photo.loading}
              onPress={() => setPhotoOpen(true)}
              style={photo.loading && styles.busy}
            >
              <Avatar id={profile.id} name={profile.displayName} size={104} />
              <View style={styles.camera}>
                <Feather name="camera" size={18} color={colors.onBrand} />
              </View>
            </Pressable>
            <AppText variant="caption" color={colors.textSecondary}>
              {photo.loading ? 'Đang lưu ảnh…' : 'Chạm vào ảnh để đổi'}
            </AppText>
          </View>

          <Card>
            <ListRow
              leading={
                <IconTile tone="positive">
                  <Feather name="user" size={20} color={colors.ink} />
                </IconTile>
              }
              title={profile.displayName}
              subtitle="Tên hiển thị"
              trailing={<Feather name="edit-2" size={18} color={colors.textSecondary} />}
              onPress={() => setNameDraft(profile.displayName)}
            />
            <ListRow
              leading={
                <IconTile tone="accent">
                  <Feather name="mail" size={20} color={colors.ink} />
                </IconTile>
              }
              title="Email"
              subtitle={profile.email ?? 'Chưa xác nhận'}
              trailing={<Chevron />}
              onPress={() => router.push('/account/email')}
            />
            <ListRow
              leading={
                <IconTile tone="positive">
                  <Feather name="lock" size={20} color={colors.ink} />
                </IconTile>
              }
              title="Đổi mật khẩu"
              trailing={<Chevron />}
              onPress={() => router.push('/account/password')}
            />
          </Card>
          <Button
            variant="danger"
            title="Xoá tài khoản"
            onPress={() => router.push('/account/delete')}
          />
        </>
      ) : null}

      <Sheet visible={photoOpen} onClose={() => setPhotoOpen(false)} title="Ảnh đại diện">
        <Button
          icon="smile"
          title="Chọn avatar của KeePay"
          onPress={() => {
            setPhotoOpen(false);
            router.push('/account/avatar');
          }}
        />
        <Button
          variant="secondary"
          icon="image"
          title="Chọn ảnh trong máy"
          onPress={() => void changePhoto('library')}
        />
        <Button
          variant="secondary"
          icon="camera"
          title="Chụp ảnh mới"
          onPress={() => void changePhoto('camera')}
        />
        {profile?.avatarUrl ? (
          <Button variant="danger" title="Bỏ ảnh hiện tại" onPress={() => void removePhoto()} />
        ) : null}
      </Sheet>
      <Sheet
        visible={nameDraft !== null}
        onClose={() => setNameDraft(null)}
        title="Đổi tên hiển thị"
      >
        <TextField
          label="Tên hiển thị"
          value={nameDraft ?? ''}
          onChangeText={setNameDraft}
          maxLength={50}
          autoFocus
          returnKeyType="done"
          onSubmitEditing={() => void saveName()}
        />
        <ErrorText message={rename.error} />
        <Button title="Lưu" loading={rename.loading} onPress={() => void saveName()} />
      </Sheet>
    </Screen>
  );
}

const styles = themed(() =>
  StyleSheet.create({
    photo: { alignItems: 'center', gap: space.sm },
    busy: { opacity: 0.5 },
    camera: {
      position: 'absolute',
      right: 0,
      bottom: 0,
      width: 36,
      height: 36,
      borderRadius: radius.full,
      borderWidth: 3,
      borderColor: colors.canvas,
      backgroundColor: colors.brand,
      alignItems: 'center',
      justifyContent: 'center',
    },
  }),
);
