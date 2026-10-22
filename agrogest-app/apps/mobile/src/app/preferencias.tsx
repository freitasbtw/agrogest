import { Chip, ChipWrap, Segmented, SwitchRow } from '@/components/ui/controls';
import { Card, Group, ListRow, Screen, Section } from '@/components/ui/layout';
import { AppText, type IconName } from '@/components/ui/text';
import { ALERT_DAY_OPTIONS } from '@/domain/finance';
import type { Mode } from '@/domain/types';
import { useApp } from '@/state/app-state';
import { useThemePreference } from '@/state/theme-preference';
import type { ThemePreference } from '@/theme';

const MODES: { value: Mode; label: string; description: string; icon: IconName }[] = [
  {
    value: 'essencial',
    label: 'Essencial',
    description: 'Para quem está no campo: rebanho de hoje, mapa e lotes para pesar. Sem valores em reais.',
    icon: 'cow',
  },
  {
    value: 'gerencial',
    label: 'Gerencial',
    description: 'Para quem acompanha o negócio: resultado, o mês, custos por mês e aprovações.',
    icon: 'chart-box-outline',
  },
  {
    value: 'analitico',
    label: 'Analítico',
    description: 'Para comparar: indicadores do rebanho e do dinheiro e lotes lado a lado.',
    icon: 'chart-bar',
  },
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
              icon={mode.icon}
              iconTone={app.mode === mode.value ? 'accent' : 'neutral'}
              title={mode.label}
              subtitle={mode.description}
              selected={app.mode === mode.value}
              onPress={() => app.setMode(mode.value)}
            />
          ))}
        </Group>
        <AppText variant="caption" tone="muted">
          Muda só o que aparece no Início. O que cada pessoa pode ver e os números são os mesmos.
        </AppText>
      </Section>

      <Section title="Aparência">
        <Segmented accessibilityLabel="Tema" options={THEMES} value={theme.preference} onChange={theme.setPreference} />
        <AppText variant="caption" tone="muted">
          Automático segue o tema do celular.
        </AppText>
      </Section>

      {app.scopedFarms.some((f) => app.canSeeFinance(f.operationId)) ? (
        <Section title="Avisos de vencimento">
          <ChipWrap>
            {ALERT_DAY_OPTIONS.map((d) => {
              const days = app.alertOptions.days ?? [];
              const selected = days.includes(d);
              return (
                <Chip
                  key={d}
                  label={d === 0 ? 'No dia' : d === 1 ? '1 dia antes' : `${d} dias antes`}
                  selected={selected}
                  onPress={() => void app.setAlertPreferences(selected ? days.filter((x) => x !== d) : [...days, d].sort((a, b) => b - a), app.alertOptions.overdueReminder ?? true)}
                />
              );
            })}
          </ChipWrap>
          <Card>
            <SwitchRow
              label="Lembrar das contas vencidas"
              description="Um aviso por dia, por uma semana, enquanto houver conta a pagar vencida."
              value={app.alertOptions.overdueReminder ?? true}
              onValueChange={(value) => void app.setAlertPreferences(app.alertOptions.days ?? [], value)}
            />
          </Card>
          <AppText variant="caption" tone="muted">
            Os avisos ficam agendados neste aparelho e funcionam sem internet, às 8h. Valem para as parcelas, as faturas do cartão e as despesas recorrentes de todas as operações em que você é sócio.
          </AppText>
        </Section>
      ) : null}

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
