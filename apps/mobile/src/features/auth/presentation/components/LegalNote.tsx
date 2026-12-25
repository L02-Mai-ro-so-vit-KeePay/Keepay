import { AppText } from '@/shared/components/AppText';
import { colors } from '@/shared/theme';
import { useAppRouter } from '@/shared/hooks/useAppRouter';

function LegalLink({ title, onPress }: { title: string; onPress: () => void }) {
  return (
    <AppText
      variant="captionStrong"
      color={colors.brandText}
      accessibilityRole="link"
      onPress={onPress}
    >
      {title}
    </AppText>
  );
}

export function LegalNote() {
  const router = useAppRouter();
  return (
    <AppText variant="caption" color={colors.textSecondary} align="center">
      Khi tạo tài khoản, bạn đồng ý với{' '}
      <LegalLink title="Điều khoản sử dụng" onPress={() => router.push('/legal/terms')} /> và{' '}
      <LegalLink title="Chính sách quyền riêng tư" onPress={() => router.push('/legal/privacy')} />.
    </AppText>
  );
}
