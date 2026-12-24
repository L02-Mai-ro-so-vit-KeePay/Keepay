import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { container } from '@/core/di/container';
import { Button } from '@/shared/components/Button';
import { ErrorText } from '@/shared/components/Screen';
import { Sheet } from '@/shared/components/Sheet';
import { TextField } from '@/shared/components/TextField';
import { useAsyncAction } from '@/shared/hooks/useAsyncAction';
import type { Friend } from '../../domain/entities/Friend';

interface Props {
  visible: boolean;
  onClose: () => void;
  onAdded: (friend: Friend) => void;
}

/** Ba cách kết bạn: số điện thoại, quét mã của bạn bè, đưa mã của tôi. */
export function AddFriendSheet({ visible, onClose, onAdded }: Props) {
  const router = useRouter();
  const [phone, setPhone] = useState('');
  const add = useAsyncAction();
  useEffect(() => {
    if (visible) setPhone('');
  }, [visible]);

  const submit = async () => {
    const friend = await add.run(() => container.friend.addByPhone.execute(phone));
    if (friend) onAdded(friend);
  };
  const open = (path: '/friends/scan' | '/friends/my-qr') => {
    onClose();
    router.push(path);
  };

  return (
    <Sheet visible={visible} onClose={onClose} title="Thêm bạn">
      <TextField
        label="Số điện thoại của bạn ấy"
        value={phone}
        onChangeText={setPhone}
        keyboardType="phone-pad"
        placeholder="0901 234 567"
      />
      <ErrorText message={add.error} />
      <Button
        title="Kết bạn"
        loading={add.loading}
        disabled={!phone.trim()}
        onPress={() => void submit()}
      />
      <Button
        variant="secondary"
        icon="maximize"
        title="Quét mã QR của bạn bè"
        onPress={() => open('/friends/scan')}
      />
      <Button
        variant="secondary"
        icon="grid"
        title="Đưa mã QR của tôi"
        onPress={() => open('/friends/my-qr')}
      />
    </Sheet>
  );
}
