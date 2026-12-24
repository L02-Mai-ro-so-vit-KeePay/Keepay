import { POPULAR_BANKS, type Bank } from '@keepay/shared';
import { Feather } from '@expo/vector-icons';
import { useMemo, useState } from 'react';
import { Pressable, SectionList, StyleSheet, useWindowDimensions, View } from 'react-native';
import { AppText } from '../components/AppText';
import { SearchField } from '../components/SearchField';
import { Sheet } from '../components/Sheet';
import { colors, radius, space, themed } from '../theme';
import { BankLogo } from './BankLogo';
import { searchBanks } from './searchBanks';

interface Props {
  visible: boolean;
  banks: readonly Bank[];
  value?: string;
  title?: string;
  onClose: () => void;
  onPick: (bin: string) => void;
}

const popular = new Set(POPULAR_BANKS.map((b) => b.bin));

export function BankPickerSheet({ title = 'Chọn ngân hàng', visible, onClose, ...rest }: Props) {
  return (
    <Sheet visible={visible} onClose={onClose} title={title}>
      <BankList {...rest} />
    </Sheet>
  );
}

/** Tách riêng để nội dung tìm kiếm tự xoá mỗi lần đóng bảng. */
function BankList({ banks, value, onPick }: Pick<Props, 'banks' | 'value' | 'onPick'>) {
  const [query, setQuery] = useState('');
  const { height } = useWindowDimensions();
  const sections = useMemo(() => {
    if (query.trim()) return [{ title: '', data: searchBanks(banks, query) }];
    return [
      { title: 'Phổ biến', data: banks.filter((b) => popular.has(b.bin)) },
      { title: 'Ngân hàng khác', data: banks.filter((b) => !popular.has(b.bin)) },
    ].filter((s) => s.data.length > 0);
  }, [banks, query]);

  return (
    <View style={[styles.body, { height: height * 0.7 }]}>
      <SearchField value={query} onChangeText={setQuery} placeholder="Tìm tên hoặc mã ngân hàng" />
      <SectionList
        sections={sections}
        keyExtractor={(b) => b.bin}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        stickySectionHeadersEnabled={false}
        initialNumToRender={12}
        contentContainerStyle={styles.list}
        renderSectionHeader={({ section }) =>
          section.title ? (
            <AppText
              variant="captionStrong"
              color={colors.textSecondary}
              style={styles.sectionTitle}
            >
              {section.title}
            </AppText>
          ) : null
        }
        renderSectionFooter={({ section }) =>
          section.data.length === 0 ? (
            <AppText variant="body" color={colors.textSecondary} align="center">
              Không tìm thấy ngân hàng phù hợp.
            </AppText>
          ) : null
        }
        renderItem={({ item }) => (
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ selected: item.bin === value }}
            accessibilityLabel={`${item.name}, ${item.fullName}`}
            onPress={() => onPick(item.bin)}
            style={({ pressed }) => [
              styles.row,
              item.bin === value && styles.selected,
              pressed && styles.pressed,
            ]}
          >
            <BankLogo bin={item.bin} />
            <View style={styles.text}>
              <AppText variant="bodyStrong">{item.name}</AppText>
              <AppText variant="caption" color={colors.textSecondary} numberOfLines={1}>
                {item.fullName}
              </AppText>
            </View>
            {item.bin === value ? (
              <Feather name="check" size={20} color={colors.brandText} />
            ) : null}
          </Pressable>
        )}
      />
    </View>
  );
}

const styles = themed(() =>
  StyleSheet.create({
    body: { flexShrink: 1, gap: space.md },
    list: { paddingBottom: space.xxl },
    sectionTitle: { paddingTop: space.md, paddingBottom: space.xs },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.md,
      padding: space.sm,
      borderRadius: radius.sm,
    },
    selected: { backgroundColor: colors.positiveSoft },
    pressed: { backgroundColor: colors.subtle },
    text: { flex: 1 },
  }),
);
