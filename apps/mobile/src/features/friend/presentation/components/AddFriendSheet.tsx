import { useEffect, useState } from 'react';
import { container } from '@/core/di/container';
import { Button } from '@/shared/components/Button';
import { ErrorText } from '@/shared/components/Screen';
import { Sheet } from '@/shared/components/Sheet';
import { TextField } from '@/shared/components/TextField';
import { useAsyncAction } from '@/shared/hooks/useAsyncAction';
import { useAppRouter } from '@/shared/hooks/useAppRouter';
import type { FoundPerson } from '../../domain/entities/FriendRequest';
import { CandidateCard } from './CandidateCard';

interface Props {
  visible: boolean;
  onClose: () => void;
}

/** Ba cách tìm bạn: số điện thoại hoặc email, quét mã của bạn bè, đưa mã của tôi. Cách nào cũng chờ đồng ý. */
export function AddFriendSheet({ visible, onClose }: Props) {
  const router = useAppRouter();
  const [contact, setContact] = useState('');
  const [found, setFound] = useState<FoundPerson | null>(null);
  const find = useAsyncAction();
  useEffect(() => {
    if (!visible) return;
    setContact('');
    setFound(null);
  }, [visible]);

  const search = async () => {
    setFound(null);
    const person = await find.run(() => container.friend.findByContact.execute(contact));
    if (person) setFound(person);
  };
  const open = (path: '/friends/scan' | '/friends/my-qr') => {
    onClose();
    router.push(path);
  };

  return (
    <Sheet visible={visible} onClose={onClose} title="Thêm bạn">
      <TextField
        label="Số điện thoại hoặc email"
        value={contact}
        onChangeText={(text) => {
          setContact(text);
          setFound(null);
        }}
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        placeholder="0901 234 567 hoặc an@gmail.com"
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
            disabled={!contact.trim()}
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
