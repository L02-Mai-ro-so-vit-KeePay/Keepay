import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { container } from '@/core/di/container';
import { Button } from '@/shared/components/Button';
import { ErrorText } from '@/shared/components/Screen';
import { Sheet } from '@/shared/components/Sheet';
import { TextField } from '@/shared/components/TextField';
import { useAsyncAction } from '@/shared/hooks/useAsyncAction';
import type { FoundPerson } from '../../domain/entities/FriendRequest';
import { CandidateCard } from './CandidateCard';

interface Props {
  visible: boolean;
  onClose: () => void;
}

/** Ba cách tìm bạn: số điện thoại, quét mã của bạn bè, đưa mã của tôi. Cách nào cũng chờ đồng ý. */
export function AddFriendSheet({ visible, onClose }: Props) {
  const router = useRouter();
  const [phone, setPhone] = useState('');
  const [found, setFound] = useState<FoundPerson | null>(null);
  const find = useAsyncAction();
  useEffect(() => {
    if (!visible) return;
    setPhone('');
    setFound(null);
  }, [visible]);

  const search = async () => {
    setFound(null);
    const person = await find.run(() => container.friend.findByPhone.execute(phone));
    if (person) setFound(person);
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
        onChangeText={(text) => {
          setPhone(text);
          setFound(null);
        }}
        keyboardType="phone-pad"
        placeholder="0901 234 567"
        returnKeyType="search"
        onSubmitEditing={() => void search()}
      />
      <ErrorText message={find.error} />
      {found ? (
        <CandidateCard found={found} />
      ) : (
        <>
          <Button
            icon="search"
            title="Tìm"
            loading={find.loading}
            disabled={!phone.trim()}
            onPress={() => void search()}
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
        </>
      )}
    </Sheet>
  );
}
