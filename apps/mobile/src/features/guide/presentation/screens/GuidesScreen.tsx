import { Feather } from '@expo/vector-icons';
import { Card } from '@/shared/components/Card';
import { IconTile } from '@/shared/components/IconTile';
import { ListRow } from '@/shared/components/ListRow';
import { Screen } from '@/shared/components/Screen';
import { TopBar } from '@/shared/components/TopBar';
import { useAppRouter } from '@/shared/hooks/useAppRouter';
import { colors } from '@/shared/theme';
import { guides } from '../guides';

/** Danh sách video ngắn chỉ cách dùng app. */
export function GuidesScreen() {
  const router = useAppRouter();
  return (
    <Screen header={<TopBar title="Hướng dẫn" />}>
      {guides.map((g) => (
        <Card
          key={g.id}
          onPress={() => router.push(`/guide/${g.id}`)}
          accessibilityLabel={`Xem video ${g.title}`}
        >
          <ListRow
            leading={
              <IconTile tone={g.tone}>
                <Feather name={g.icon} size={20} color={colors.ink} />
              </IconTile>
            }
            title={g.title}
            subtitle={g.subtitle}
            trailing={<Feather name="play-circle" size={24} color={colors.brandText} />}
          />
        </Card>
      ))}
    </Screen>
  );
}
