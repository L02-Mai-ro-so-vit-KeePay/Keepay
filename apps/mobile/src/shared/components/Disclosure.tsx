import { useState, type ReactNode } from 'react';
import { View, StyleSheet } from 'react-native';
import { animateNextLayout } from '../motion/motion';
import { space } from '../theme';
import { Button } from './Button';

/** Phần giải thích ẩn sẵn, ai cần thì bấm xem, để màn hình chỉ còn nội dung chính. */
export function Disclosure({ title, children }: { title: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <View style={styles.box}>
      <Button
        compact
        variant="ghost"
        icon={open ? 'chevron-up' : 'chevron-down'}
        title={title}
        onPress={() => {
          animateNextLayout();
          setOpen((v) => !v);
        }}
      />
      {open ? children : null}
    </View>
  );
}

const styles = StyleSheet.create({ box: { gap: space.sm } });
