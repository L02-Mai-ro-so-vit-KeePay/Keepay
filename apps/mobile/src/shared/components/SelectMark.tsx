import { Feather } from '@expo/vector-icons';
import { colors } from '../theme';

/** Dấu chọn cuối dòng khi chọn được nhiều mục. */
export const SelectMark = ({ on }: { on: boolean }) => (
  <Feather
    accessibilityLabel={on ? 'Đã chọn' : 'Chưa chọn'}
    name={on ? 'check-circle' : 'circle'}
    size={24}
    color={on ? colors.brandText : colors.textSecondary}
  />
);
