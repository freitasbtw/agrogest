import { Segmented, SwitchRow } from '@/components/ui/controls';
import { Card, Group, ListRow, Screen, Section } from '@/components/ui/layout';
import { AppText } from '@/components/ui/text';
import type { Mode } from '@/domain/types';
import { useApp } from '@/state/app-state';
import { useThemePreference } from '@/state/theme-preference';
import type { ThemePreference } from '@/theme';

const MODES: { value: Mode; label: string; description: string }[] = [
  { value: 'essencial', label: 'Essencial', description: 'Atalhos grandes para registrar no campo' },
  { value: 'gerencial', label: 'Gerencial', description: 'Resultado, custos e pendências' },
  { value: 'analitico', label: 'Analítico', description: 'Tabelas, rateios e auditoria' },
];

const THEMES: { value: ThemePreference; label: string }[] = [
  { value: 'system', label: 'Automático' },
  { value: 'light', label: 'Claro' },
  { value: 'dark', label: 'Escuro' },
];

export default function PreferenciasScreen() {
  const app = useApp();
  const theme = useThemePreference();

  return (
    <Screen>
      <Section title="Como prefere usar o AgroGest">
        <Group>
          {MODES.map((mode) => (
            <ListRow
              key={mode.value}
              title={mode.label}
              subtitle={mode.description}
              selected={app.mode === mode.value}
              onPress={() => app.setMode(mode.value)}
            />
          ))}
        </Group>
        <AppText variant="caption" tone="muted">
          Muda só a tela inicial e a densidade. Permissões e números são os mesmos.
        </AppText>
      </Section>

      <Section title="Aparência">
        <Segmented accessibilityLabel="Tema" options={THEMES} value={theme.preference} onChange={theme.setPreference} />
        <AppText variant="caption" tone="muted">
          Automático segue o tema do celular.
        </AppText>
      </Section>

      <Section title="Acessibilidade">
        <Card>
          <SwitchRow
            label="Reduzir animações"
            description="Também respeita a configuração do celular."
            value={app.reduceMotion}
            onValueChange={(value) => app.setReduceMotion(value)}
          />
        </Card>
      </Section>
    </Screen>
  );
}
