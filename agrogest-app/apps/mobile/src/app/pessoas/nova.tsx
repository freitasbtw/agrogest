import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppLottie } from '@/components/animation';
import { IllustrationHeader } from '@/components/illustration-header';
import { FarmPicker } from '@/components/pickers';
import { Button, Note } from '@/components/ui/controls';
import { Field, TextField } from '@/components/ui/form';
import { Group, ListRow, Screen, Section } from '@/components/ui/layout';
import { FadeIn } from '@/components/ui/motion';
import { AppText } from '@/components/ui/text';
import type { Invite, MemberRole } from '@/domain/types';
import { firstName, useApp } from '@/state/app-state';
import { space } from '@/theme';

const ROLES: { value: MemberRole; title: string; description: string }[] = [
  { value: 'socio', title: 'Sócio', description: 'Vê custos e resultados e aprova despesas' },
  { value: 'funcionario', title: 'Funcionário', description: 'Registra no campo, sem acesso a valores' },
];

export default function ConvidarPessoaScreen() {
  const app = useApp();
  const [name, setName] = useState('');
  const [contact, setContact] = useState('');
  const [role, setRole] = useState<MemberRole | null>(null);
  const [farmId, setFarmId] = useState(app.defaultFarmId);
  const [touched, setTouched] = useState(false);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState<Invite | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const farm = app.farm(farmId);
  const errors = {
    name: name.trim().length < 2 ? 'Informe o nome.' : null,
    contact: app.cloudMode ? (/^\S+@\S+\.\S+$/.test(contact.trim()) ? null : 'Informe o e-mail da conta convidada.') : (contact.trim().length < 5 ? 'Informe o WhatsApp ou o e-mail.' : null),
    role: role ? null : 'Escolha o papel.',
  };

  if (sent) {
    const channel = sent.contact.includes('@') ? 'e-mail' : 'WhatsApp';
    return (
      <Screen footer={<Button title="Concluir" size="lg" onPress={() => router.back()} />}>
        <View style={styles.done}>
          <AppLottie name="success" size={140} />
          <AppText variant="title" style={styles.center} accessibilityRole="header">
            Convite criado
          </AppText>
          <AppText tone="muted" style={styles.center}>
            {app.cloudMode ? `${firstName(sent.name)} verá o convite em Pessoas ao entrar com ${sent.contact}. O acesso começa quando a pessoa aceitar.` : `Quando o login estiver ativo, ${firstName(sent.name)} recebe o convite por ${channel}. Até aceitar, a operação continua só com você e seus registros entram direto.`}
          </AppText>
        </View>
      </Screen>
    );
  }

  const save = async () => {
    setTouched(true);
    if (errors.name || errors.contact || !role || !farm) return;
    setBusy(true);
    setFormError(null);
    try {
      const invite = await app.invitePerson({
      operationId: farm.operationId,
      name: name.trim(),
      contact: contact.trim(),
      role,
      sharePct: null,
      });
      setSent(invite);
    } catch (error) { setFormError(error instanceof Error ? error.message : 'Não foi possível criar o convite.'); }
    finally { setBusy(false); }
  };

  return (
    <Screen footer={<Button title="Criar convite" size="lg" disabled={busy} onPress={save} />}>
      <FadeIn>
        {formError ? <Note tone="danger">{formError}</Note> : null}
        <IllustrationHeader name="team" title="A fazenda se faz em equipe" description="Convide quem trabalha com você e escolha o papel de cada pessoa." />
        <Field label="Nome" error={touched ? errors.name : null}>
          <TextField
            value={name}
            onChangeText={setName}
            invalid={touched && !!errors.name}
            placeholder="Nome e sobrenome"
            autoCapitalize="words"
            autoComplete="name"
          />
        </Field>
        <Field label={app.cloudMode ? 'E-mail da pessoa' : 'WhatsApp ou e-mail'} hint="Use o mesmo e-mail da conta convidada." error={touched ? errors.contact : null}>
          <TextField
            value={contact}
            onChangeText={setContact}
            invalid={touched && !!errors.contact}
            placeholder="(34) 99999-0000 ou nome@exemplo.com"
            autoCapitalize="none"
            autoCorrect={false}
          />
        </Field>
        <Section title="Papel">
          <Group>
            {ROLES.map((r) => (
              <ListRow
                key={r.value}
                title={r.title}
                subtitle={r.description}
                selected={role === r.value}
                onPress={() => setRole(r.value)}
              />
            ))}
          </Group>
          {touched && errors.role ? (
            <AppText variant="caption" tone="danger">
              {errors.role}
            </AppText>
          ) : null}
        </Section>
        <FarmPicker value={farmId} onChange={setFarmId} />
      </FadeIn>
    </Screen>
  );
}

const styles = StyleSheet.create({
  done: { alignItems: 'center', gap: space.md, paddingTop: space.xxl, paddingHorizontal: space.md },
  center: { textAlign: 'center' },
});
