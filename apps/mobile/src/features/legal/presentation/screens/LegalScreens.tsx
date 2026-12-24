import { AppText } from '@/shared/components/AppText';
import { Card } from '@/shared/components/Card';
import { Screen } from '@/shared/components/Screen';
import { TopBar } from '@/shared/components/TopBar';
import { colors } from '@/shared/theme';
import { PRIVACY, TERMS, UPDATED_AT, type LegalSection } from '../../domain/legalText';

function LegalScreen({ title, sections }: { title: string; sections: LegalSection[] }) {
  return (
    <Screen header={<TopBar title={title} />}>
      <AppText variant="caption" color={colors.textSecondary}>
        Cập nhật {UPDATED_AT}
      </AppText>
      {sections.map((s) => (
        <Card key={s.title}>
          <AppText variant="title">{s.title}</AppText>
          {s.points.map((p) => (
            <AppText key={p} variant="body">
              • {p}
            </AppText>
          ))}
        </Card>
      ))}
    </Screen>
  );
}

export const TermsScreen = () => <LegalScreen title="Điều khoản sử dụng" sections={TERMS} />;
export const PrivacyScreen = () => <LegalScreen title="Quyền riêng tư" sections={PRIVACY} />;
