import { useState } from 'react';
import { Modal } from 'react-native';

import { BrandPreview } from '@/components/brand';
import { AppHeader } from '@/components/header';
import { AnimatedSplash } from '@/components/splash';
import { Button, Segmented, SwitchRow } from '@/components/ui/controls';
import { Card, Divider, Group, ListRow, Screen, Section } from '@/components/ui/layout';
import { AppText } from '@/components/ui/text';
import type { Mode } from '@/domain/types';
import { useApp } from '@/state/app-state';
import { useBrandPreference, type BrandVersion } from '@/state/brand-preference';
import { useThemePreference } from '@/state/theme-preference';
import type { ThemePreference } from '@/theme';

const MODES: { value: Mode; label: string; description: string }[] = [
  { value: 'essencial', label: 'Essencial', description: 'Atalhos grandes para registrar no campo' },
  { value: 'gerencial', label: 'Gerencial', description: 'Resultado, custos e aprovações' },
  { value: 'analitico', label: 'Analítico', description: 'Tabelas, rateios e auditoria' },
];

const THEMES: { value: ThemePreference; label: string }[] = [
  { value: 'system', label: 'Automático' },
  { value: 'light', label: 'Claro' },
  { value: 'dark', label: 'Escuro' },
];

const BRANDS: { value: BrandVersion; label: string }[] = [
  { value: 'v1', label: 'V1' },
  { value: 'v2', label: 'V2' },
];

export default function MaisScreen() {
  const app = useApp();
  const theme = useThemePreference();
  const brand = useBrandPreference();
  const [confirmReset, setConfirmReset] = useState(false);
  const [previewSplash, setPreviewSplash] = useState(false);

  const describe = (userId: string) =>
    app
      .membershipsOf(userId)
      .map((m) => `${m.role === 'socio' ? 'Sócio' : 'Funcionário'} · ${m.operation.name}${m.sharePct ? ` ${m.sharePct}%` : ''}`)
      .join('\n');

  return (
    <Screen tab header={<AppHeader title="Mais" />}>
      <Group>
        <ListRow icon="account-outline" title={app.user.name} subtitle={describe(app.user.id)} />
      </Group>

      <Section title="Aparência">
        <Segmented accessibilityLabel="Tema" options={THEMES} value={theme.preference} onChange={theme.setPreference} />
        <AppText variant="caption" tone="faint">
          Automático segue o tema do celular.
        </AppText>
      </Section>

      <Section title="Marca do aplicativo">
        <Segmented accessibilityLabel="Versão da marca" options={BRANDS} value={brand.version} onChange={brand.setVersion} />
        <Card>
          <BrandPreview />
        </Card>
        <AppText variant="caption" tone="faint">
          Alterne entre V1 e V2 e teste também nos temas claro e escuro. A escolha fica salva neste aparelho.
        </AppText>
        <Button title="Ver tela de abertura" variant="secondary" onPress={() => setPreviewSplash(true)} />
      </Section>

      <Section title="Modo de uso">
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
        <AppText variant="caption" tone="faint">
          Muda só a apresentação. Permissões e aprovações continuam iguais.
        </AppText>
      </Section>

      <Section title="Simulação">
        <Card>
          <SwitchRow
            label="Internet"
            description="Desligue para testar o uso offline."
            value={app.online}
            onValueChange={(value) => app.setOnline(value)}
          />
          <Divider />
          <SwitchRow label="Reduzir animações" value={app.reduceMotion} onValueChange={(value) => app.setReduceMotion(value)} />
        </Card>
      </Section>

      <Section title="Entrar como">
        <Group>
          {app.users.map((u) => (
            <ListRow
              key={u.id}
              title={u.name}
              subtitle={describe(u.id)}
              selected={u.id === app.user.id}
              onPress={() => app.switchUser(u.id)}
            />
          ))}
        </Group>
        <AppText variant="caption" tone="faint">
          Quem cria não aprova. Despesas só com outro sócio da operação.
        </AppText>
      </Section>

      <Section title="Em breve">
        <AppText tone="faint">Financeiro, custos e rateios, estoques, documentos, sócios e usuários.</AppText>
      </Section>

      <Section title="Dados de exemplo">
        <Button
          title={confirmReset ? 'Toque de novo para restaurar' : 'Restaurar dados de exemplo'}
          variant={confirmReset ? 'danger' : 'secondary'}
          icon="restore"
          onPress={async () => {
            if (!confirmReset) {
              setConfirmReset(true);
              return;
            }
            await app.resetDemo();
            setConfirmReset(false);
          }}
        />
        <AppText variant="caption" tone="faint">
          Protótipo 0.2 · tudo fica neste aparelho. Sincronização e IA são simuladas.
        </AppText>
      </Section>
      <Modal visible={previewSplash} transparent animationType="none" onRequestClose={() => setPreviewSplash(false)}>
        {previewSplash ? <AnimatedSplash ready onDone={() => setPreviewSplash(false)} /> : null}
      </Modal>
    </Screen>
  );
}
