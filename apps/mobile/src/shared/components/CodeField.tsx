import type { TextInputProps } from 'react-native';
import { TextField } from './TextField';

type Props = Pick<TextInputProps, 'value' | 'onSubmitEditing'> & {
  onChangeText: (code: string) => void;
};

/** Ô nhập mã 6 số gửi qua email. */
export function CodeField({ onChangeText, ...rest }: Props) {
  return (
    <TextField
      label="Mã 6 số"
      onChangeText={(text) => onChangeText(text.replace(/\D/g, '').slice(0, 6))}
      keyboardType="number-pad"
      autoComplete="one-time-code"
      textContentType="oneTimeCode"
      autoFocus
      {...rest}
    />
  );
}
