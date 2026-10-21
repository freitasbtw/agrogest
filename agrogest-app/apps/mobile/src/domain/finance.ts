import { saleGrossCents } from './cattle';
import { addDays, daysBetween, formatDate } from './dates';
import { formatCents } from './format';
import type {
  AccountKind,
  CategoryNature,
  CounterpartyKind,
  Entry,
  FinancialAccount,
  Installment,
  LedgerCategory,
  Lot,
  Payment,
  PaymentDirection,
  PaymentMethod,
  PaymentStatus,
  PurchasePartKind,
  PurchasePlan,
} from './types';

/**
 * Plano de contas padrão. IDs fixos: o servidor tem a mesma lista em
 * `private.default_categories()` e um teste confere as duas. Os nomes das despesas antigas
 * (texto livre em `category`) continuam valendo e são ligados pelo nome.
 */
export const DEFAULT_CATEGORIES: LedgerCategory[] = [
  { id: 'cat-alimentacao', name: 'Alimentação e insumos', nature: 'custo_producao' },
  { id: 'cat-mao-de-obra', name: 'Mão de obra', nature: 'custo_producao' },
  { id: 'cat-medicamentos', name: 'Medicamentos e vacinas', nature: 'custo_producao' },
  { id: 'cat-cercas', name: 'Manutenção de cercas', nature: 'custo_producao' },
  { id: 'cat-pastagem', name: 'Pastagem', nature: 'custo_producao' },
  { id: 'cat-combustivel', name: 'Combustível', nature: 'custo_producao' },
  { id: 'cat-frete', name: 'Frete', nature: 'custo_producao' },
  { id: 'cat-estoque', name: 'Compra de insumos para estoque', nature: 'aquisicao_estoque' },
  { id: 'cat-animais', name: 'Compra de animais', nature: 'investimento' },
  { id: 'cat-administrativas', name: 'Despesas administrativas', nature: 'despesa_administrativa' },
  { id: 'cat-impostos', name: 'Impostos e taxas', nature: 'imposto' },
  { id: 'cat-investimentos', name: 'Máquinas, benfeitorias e equipamentos', nature: 'investimento' },
  { id: 'cat-outros', name: 'Outros', nature: 'despesa_administrativa' },
  { id: 'cat-venda-animais', name: 'Venda de animais', nature: 'receita_operacional' },
  { id: 'cat-outras-receitas', name: 'Outras receitas', nature: 'outra_receita' },
].map((c) => ({ ...c, operationId: null, active: true }) as LedgerCategory);

export const STOCK_CATEGORY_ID = 'cat-estoque';
export const SALE_CATEGORY_ID = 'cat-venda-animais';
export const LIVESTOCK_CATEGORY_ID = 'cat-animais';

export const PART_LABEL: Record<PurchasePartKind, string> = {
  animais: 'Animais',
  comissao: 'Comissão',
  frete: 'Frete',
};

const PART_TITLE: Record<PurchasePartKind, string> = {
  animais: 'Compra de animais',
  comissao: 'Comissão da compra',
  frete: 'Frete da compra',
};

export const PURCHASE_PARTS: PurchasePartKind[] = ['animais', 'comissao', 'frete'];

/** Compras ainda sem plano, incluindo a origem de animais transferidos para o contexto. */
export function pendingLotPurchases(lots: Lot[], farmIds: ReadonlySet<string>, financeOperationIds: ReadonlySet<string>): Lot[] {
  const byId = new Map(lots.map((lot) => [lot.id, lot]));
  const relevant = new Set<string>();
  for (const lot of lots) {
    if (!farmIds.has(lot.farmId)) continue;
    let current: Lot | undefined = lot;
    while (current && !relevant.has(current.id)) {
      relevant.add(current.id);
      const sourceId: string | undefined = current.transfer?.incoming?.sourceLotId;
      current = sourceId ? byId.get(sourceId) : undefined;
    }
  }
  return lots.filter((lot) => relevant.has(lot.id) && financeOperationIds.has(lot.operationId)
    && !lot.transfer?.incoming && !lot.purchasePlan
    && lot.purchaseCents + lot.commissionCents + lot.freightCents > 0);
}

/** Valor de cada parte da compra do lote, em centavos. */
export function purchasePartCents(lot: Pick<Lot, 'purchaseCents' | 'commissionCents' | 'freightCents'>, kind: PurchasePartKind): number {
  return kind === 'animais' ? lot.purchaseCents : kind === 'comissao' ? lot.commissionCents : lot.freightCents;
}

/**
 * Parcelas do plano em ordem fixa (animais, comissão, frete; e as parcelas de cada um). O índice
 * nessa ordem identifica a conta a pagar (`lote:índice`), como as parcelas de uma despesa.
 */
export function planInstallments(plan: PurchasePlan): { kind: PurchasePartKind; counterparty: string; counterpartyId: string | null; installment: Installment }[] {
  return PURCHASE_PARTS.flatMap((kind) => {
    const part = plan.parts.find((p) => p.kind === kind);
    return part ? part.installments.map((installment) => ({ kind, counterparty: part.counterparty, counterpartyId: part.counterpartyId, installment })) : [];
  });
}

/** O plano fecha cada parte da compra do lote? Sem parte para valor zero, até 60 parcelas cada. */
export function purchasePlanError(lot: Pick<Lot, 'purchaseCents' | 'commissionCents' | 'freightCents'>, plan: PurchasePlan): string | null {
  const kinds = plan.parts.map((p) => p.kind);
  if (new Set(kinds).size !== kinds.length) return 'Cada parte da compra aparece uma vez só.';
  for (const kind of PURCHASE_PARTS) {
    const cents = purchasePartCents(lot, kind);
    const part = plan.parts.find((p) => p.kind === kind);
    if (cents > 0 && !part) return `Informe o pagamento ${kind === 'animais' ? 'dos animais' : kind === 'comissao' ? 'da comissão' : 'do frete'}.`;
    if (cents === 0 && part) return `${PART_LABEL[kind]} não tem valor no lote.`;
    if (!part) continue;
    if (part.installments.length === 0 || part.installments.length > 60) return `${PART_LABEL[kind]}: de 1 a 60 parcelas.`;
    if (part.installments.some((i) => !/^\d{4}-\d{2}-\d{2}$/.test(i.dueDate) || !Number.isInteger(i.cents) || i.cents <= 0)) {
      return `${PART_LABEL[kind]}: confira as datas e os valores das parcelas.`;
    }
    if (part.installments.reduce((acc, i) => acc + i.cents, 0) !== cents) {
      return `${PART_LABEL[kind]}: as parcelas precisam somar ${formatCents(cents)}.`;
    }
    if (part.counterparty.length > 150) return 'Use até 150 caracteres no nome.';
  }
  return null;
}

export const NATURE_LABEL: Record<CategoryNature, string> = {
  custo_producao: 'Custo de produção',
  despesa_administrativa: 'Despesa administrativa',
  investimento: 'Investimento',
  aquisicao_estoque: 'Compra para estoque',
  receita_operacional: 'Receita operacional',
  outra_receita: 'Outra receita',
  financiamento: 'Financiamento',
  movimentacao_socio: 'Movimentação de sócio',
  transferencia: 'Transferência',
  imposto: 'Imposto',
};

/** Naturezas de saída usadas em despesas (as de receita ficam para as vendas e outras receitas). */
export const EXPENSE_NATURES: CategoryNature[] = [
  'custo_producao',
  'despesa_administrativa',
  'investimento',
  'aquisicao_estoque',
  'imposto',
];

export const ACCOUNT_KIND_LABEL: Record<AccountKind, string> = {
  corrente: 'Conta corrente',
  poupanca: 'Poupança',
  caixa: 'Caixa (dinheiro)',
  investimento: 'Investimento',
};

export const COUNTERPARTY_KIND_LABEL: Record<CounterpartyKind, string> = {
  fornecedor: 'Fornecedor',
  cliente: 'Cliente',
  ambos: 'Fornecedor e cliente',
};

export const METHOD_LABEL: Record<PaymentMethod, string> = {
  pix: 'Pix',
  boleto: 'Boleto',
  transferencia: 'TED/transferência',
  dinheiro: 'Dinheiro',
  cheque: 'Cheque',
  cartao: 'Cartão',
  outro: 'Outro',
};

/** Categoria de uma despesa: pelo ID ou, nas antigas, pelo nome. */
export function categoryOf(
  payload: { categoryId?: string | null; category?: string },
  categories: LedgerCategory[],
): LedgerCategory | undefined {
  return (
    categories.find((c) => c.id === payload.categoryId) ??
    categories.find((c) => c.name.toLowerCase() === (payload.category ?? '').toLowerCase())
  );
}

/** Uma parcela a pagar ou a receber. Existe só para lançamentos aprovados. */
export interface Obligation {
  /** `entryId:índice`: estável, porque lançamento aprovado não é editado. */
  id: string;
  entryId: string;
  index: number;
  /** Posição dentro do grupo de parcelas (1 de 3), para exibir. */
  position: number;
  count: number;
  direction: PaymentDirection;
  operationId: string;
  farmId: string;
  title: string;
  counterparty: string;
  counterpartyId: string | null;
  categoryId: string | null;
  categoryName: string;
  occurredAt: string;
  dueDate: string;
  cents: number;
}

export function installmentId(entryId: string, index: number): string {
  return `${entryId}:${index}`;
}

/** Valor a receber de uma venda: bruto pela arroba menos os descontos. */
export function saleNetCents(payload: { carcassKg: number; pricePerArrobaCents: number; deductionsCents: number }): number {
  return saleGrossCents(payload.carcassKg, payload.pricePerArrobaCents) - payload.deductionsCents;
}

/** Parcelas de recebimento da venda; as antigas, sem parcelas, vencem na data da venda. */
export function saleInstallments(entry: Extract<Entry, { kind: 'venda' }>): Installment[] {
  if (entry.payload.installments && entry.payload.installments.length > 0) return entry.payload.installments;
  const net = saleNetCents(entry.payload);
  return net > 0 ? [{ dueDate: entry.occurredAt, cents: net }] : [];
}

/**
 * Contas a pagar e a receber derivadas dos lançamentos aprovados: despesas (inclusive compras
 * para o estoque), notas fiscais revisadas e vendas. Uma obrigação por fato (RN-05); despesas
 * antigas com parcelas entram aqui sem cópia nem migração de dados.
 */
export function obligations(entries: Entry[], categories: LedgerCategory[] = DEFAULT_CATEGORIES, lots: Lot[] = []): Obligation[] {
  const result: Obligation[] = [];
  // Compra do lote com o pagamento informado. Lote antigo, sem plano, não vira conta sozinho.
  const livestock = categories.find((c) => c.id === LIVESTOCK_CATEGORY_ID);
  for (const lot of lots) {
    if (!lot.purchasePlan) continue;
    const list = planInstallments(lot.purchasePlan);
    list.forEach((item, index) => {
      const sameKind = list.filter((x) => x.kind === item.kind);
      result.push({
        id: installmentId(lot.id, index),
        entryId: lot.id,
        index,
        position: sameKind.indexOf(item) + 1,
        count: sameKind.length,
        direction: 'pagar',
        operationId: lot.operationId,
        farmId: lot.farmId,
        title: `${PART_TITLE[item.kind]} · Origem ${lot.code}`,
        counterparty: item.counterparty,
        counterpartyId: item.counterpartyId,
        categoryId: livestock?.id ?? null,
        categoryName: livestock?.name ?? 'Compra de animais',
        occurredAt: lot.purchasedAt,
        dueDate: item.installment.dueDate,
        cents: item.installment.cents,
      });
    });
  }
  for (const entry of entries) {
    if (entry.status !== 'aprovado') continue;
    let direction: PaymentDirection;
    let installments: Installment[];
    let counterparty = '';
    let counterpartyId: string | null = null;
    let category: LedgerCategory | undefined;
    if (entry.kind === 'despesa') {
      direction = 'pagar';
      installments = entry.payload.installments;
      counterparty = entry.payload.supplier;
      counterpartyId = entry.payload.counterpartyId ?? null;
      category =
        entry.payload.destination === 'estoque'
          ? categories.find((c) => c.id === STOCK_CATEGORY_ID)
          : categoryOf(entry.payload, categories);
    } else if (entry.kind === 'nota_fiscal') {
      if (entry.payload.stage !== 'revisada') continue;
      direction = 'pagar';
      installments = entry.payload.installments;
      counterparty = entry.payload.extraction?.supplier ?? '';
      category = categories.find((c) => c.id === (entry.payload.destination === 'estoque' ? STOCK_CATEGORY_ID : 'cat-alimentacao'));
    } else if (entry.kind === 'venda') {
      direction = 'receber';
      installments = saleInstallments(entry);
      counterparty = entry.payload.buyer;
      counterpartyId = entry.payload.counterpartyId ?? null;
      category = categories.find((c) => c.id === SALE_CATEGORY_ID);
    } else {
      continue;
    }
    installments.forEach((item, index) => {
      result.push({
        id: installmentId(entry.id, index),
        entryId: entry.id,
        index,
        position: index + 1,
        count: installments.length,
        direction,
        operationId: entry.operationId,
        farmId: entry.farmId,
        title: entry.title,
        counterparty,
        counterpartyId,
        categoryId: category?.id ?? null,
        categoryName: category?.name ?? (entry.kind === 'despesa' ? entry.payload.category : ''),
        occurredAt: entry.occurredAt,
        dueDate: item.dueDate,
        cents: item.cents,
      });
    });
  }
  return result;
}

/** Baixas que quitam parcelas. No aparelho, as ainda não enviadas também reservam o saldo. */
export const SETTLING: PaymentStatus[] = ['efetivado', 'aguardando_envio'];
export const CONFIRMED_PAYMENTS: PaymentStatus[] = ['efetivado'];

export type InstallmentState = 'paga' | 'parcial' | 'vencida' | 'vence_hoje' | 'em_aberto';

export interface InstallmentView extends Obligation {
  paidCents: number;
  openCents: number;
  state: InstallmentState;
  /** Dias até o vencimento (negativo quando vencida). */
  daysToDue: number;
  payments: Payment[];
}

export const STATE_LABEL: Record<InstallmentState, string> = {
  paga: 'Paga',
  parcial: 'Paga em parte',
  vencida: 'Vencida',
  vence_hoje: 'Vence hoje',
  em_aberto: 'Em aberto',
};

export function settledByInstallment(payments: Payment[], statuses: PaymentStatus[] = SETTLING): Map<string, number> {
  const settled = new Map<string, number>();
  for (const payment of payments) {
    if (!statuses.includes(payment.status)) continue;
    for (const item of payment.items) {
      const id = installmentId(item.entryId, item.index);
      settled.set(id, (settled.get(id) ?? 0) + item.cents);
    }
  }
  return settled;
}

export function installmentState(cents: number, paidCents: number, dueDate: string, today: string): InstallmentState {
  if (paidCents >= cents) return 'paga';
  if (dueDate < today) return 'vencida';
  if (paidCents > 0) return 'parcial';
  if (dueDate === today) return 'vence_hoje';
  return 'em_aberto';
}

/** Situação de cada parcela com o que já foi quitado e as baixas que a citam. */
export function installmentViews(
  entries: Entry[],
  payments: Payment[],
  today: string,
  categories: LedgerCategory[] = DEFAULT_CATEGORIES,
  lots: Lot[] = [],
): InstallmentView[] {
  const settled = settledByInstallment(payments);
  return obligations(entries, categories, lots).map((o) => {
    const paidCents = Math.min(o.cents, settled.get(o.id) ?? 0);
    return {
      ...o,
      paidCents,
      openCents: o.cents - paidCents,
      state: installmentState(o.cents, paidCents, o.dueDate, today),
      daysToDue: daysBetween(today, o.dueDate),
      payments: payments.filter((p) => p.items.some((i) => installmentId(i.entryId, i.index) === o.id)),
    };
  });
}

/** Quanto saiu (ou entrou) da conta: principal + juros + multa − desconto. */
export function paymentTotal(p: Pick<Payment, 'items' | 'interestCents' | 'fineCents' | 'discountCents'>): number {
  return p.items.reduce((acc, i) => acc + i.cents, 0) + p.interestCents + p.fineCents - p.discountCents;
}

export type PaymentInput = Omit<
  Payment,
  'id' | 'status' | 'conflictReason' | 'authorId' | 'createdAt' | 'reversedBy' | 'reversedAt' | 'reverseReason'
>;

const isCents = (n: number) => Number.isInteger(n) && n >= 0 && n <= Number.MAX_SAFE_INTEGER;

/** Erros do formulário de baixa, antes de qualquer saldo. */
export function paymentErrors(input: PaymentInput, accounts: FinancialAccount[], today: string): string | null {
  const account = accounts.find((a) => a.id === input.accountId && a.operationId === input.operationId);
  if (!account) return 'Escolha a conta de onde saiu ou entrou o dinheiro.';
  if (!account.active) return `${account.name} está inativa. Escolha outra conta.`;
  if (input.items.length === 0) return 'Escolha ao menos uma parcela.';
  if (input.items.some((i) => !isCents(i.cents) || i.cents === 0)) return 'Informe o valor de cada parcela.';
  const keys = input.items.map((i) => installmentId(i.entryId, i.index));
  if (new Set(keys).size !== keys.length) return 'A mesma parcela aparece duas vezes.';
  if (![input.interestCents, input.fineCents, input.discountCents].every(isCents)) return 'Juros, multa e desconto precisam ser valores válidos.';
  if (paymentTotal(input) < 0) return 'O desconto não pode passar do valor pago.';
  if (input.paidAt > today) return 'A data do pagamento não pode ser futura.';
  if (input.paidAt < account.openingDate) return `A conta começa em ${formatDate(account.openingDate)}. Use uma data a partir dela.`;
  if (input.proof.length > 200 || input.notes.length > 500) return 'Comprovante até 200 e observação até 500 caracteres.';
  return null;
}

/**
 * A baixa cabe nas parcelas? Só sobre obrigação aprovada, da mesma operação e direção, sem passar
 * do valor em aberto (somando as outras baixas que quitam). Igual ao servidor, que decide sob o
 * bloqueio da operação; lá, o excesso vira baixa em conflito em vez de travar a fila.
 */
export function paymentConflict(
  payment: Pick<Payment, 'id' | 'operationId' | 'direction' | 'items'>,
  entries: Entry[],
  payments: Payment[],
  statuses: PaymentStatus[] = SETTLING,
  lots: Lot[] = [],
): string | null {
  const settled = settledByInstallment(payments.filter((p) => p.id !== payment.id), statuses);
  const all = obligations(entries, DEFAULT_CATEGORIES, lots);
  for (const item of payment.items) {
    const entry = entries.find((e) => e.id === item.entryId);
    const lot = entry ? undefined : lots.find((l) => l.id === item.entryId);
    const owner = entry ?? lot;
    if (!owner || owner.operationId !== payment.operationId) return 'A conta não pertence a esta operação.';
    if (entry && entry.status !== 'aprovado') return `"${entry.title}" ainda não foi aprovada. A baixa só vale para conta aprovada.`;
    const obligation = all.find((o) => o.entryId === item.entryId && o.index === item.index);
    if (!obligation || obligation.direction !== payment.direction) return 'Parcela não encontrada.';
    const title = obligation.title;
    const open = obligation.cents - (settled.get(obligation.id) ?? 0);
    if (item.cents > open) {
      return open <= 0
        ? `A parcela ${obligation.position} de "${title}" já foi quitada, talvez em outro aparelho.`
        : `A parcela ${obligation.position} de "${title}" tem ${formatCents(open)} em aberto; a baixa pede ${formatCents(item.cents)}.`;
    }
  }
  return null;
}

/** Baixas que já quitam alguma parcela da compra do lote (efetivadas ou na fila). */
export function lotHasPayments(lotId: string, payments: Payment[]): boolean {
  return payments.some((p) => SETTLING.includes(p.status) && p.items.some((i) => i.entryId === lotId));
}

/** Sinal da baixa no caixa: recebimento entra, pagamento sai. */
export function paymentSign(direction: PaymentDirection): 1 | -1 {
  return direction === 'receber' ? 1 : -1;
}

export interface StatementLine {
  payment: Payment;
  date: string;
  cents: number;
  balanceCents: number;
}

/** Extrato da conta: saldo inicial e cada baixa que conta, em ordem de data. */
export function statement(account: FinancialAccount, payments: Payment[], statuses: PaymentStatus[] = SETTLING): StatementLine[] {
  let balance = account.openingBalanceCents;
  return payments
    .filter((p) => p.accountId === account.id && statuses.includes(p.status))
    .sort((a, b) => a.paidAt.localeCompare(b.paidAt) || a.createdAt.localeCompare(b.createdAt))
    .map((payment) => {
      const cents = paymentSign(payment.direction) * paymentTotal(payment);
      balance += cents;
      return { payment, date: payment.paidAt, cents, balanceCents: balance };
    });
}

export function accountBalance(account: FinancialAccount, payments: Payment[], statuses: PaymentStatus[] = SETTLING): number {
  const lines = statement(account, payments, statuses);
  return lines.length > 0 ? lines[lines.length - 1].balanceCents : account.openingBalanceCents;
}

export interface AccountInput {
  name: string;
  kind: AccountKind;
  bank: string;
  agency: string;
  number: string;
  openingBalanceCents: number;
  openingDate: string;
  active: boolean;
}

export function accountErrors(input: AccountInput, others: Pick<FinancialAccount, 'name'>[]): string | null {
  const name = input.name.trim();
  if (!name || name.length > 100) return 'Dê um nome à conta (até 100 caracteres).';
  if (others.some((o) => o.name.trim().toLowerCase() === name.toLowerCase())) return 'Já existe uma conta com este nome.';
  if (!Number.isInteger(input.openingBalanceCents) || Math.abs(input.openingBalanceCents) > Number.MAX_SAFE_INTEGER) return 'Saldo inicial inválido.';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.openingDate)) return 'Informe a data do saldo inicial.';
  if ([input.bank, input.agency, input.number].some((v) => v.length > 60)) return 'Use até 60 caracteres nos dados bancários.';
  return null;
}

/** Quantos dias antes do vencimento o aparelho avisa (0 = no dia). */
export const ALERT_DAYS = [3, 0];
/** Hora local dos avisos. */
export const ALERT_HOUR = 8;

export interface DueAlert {
  id: string;
  /** Dia do aviso (AAAA-MM-DD), às `ALERT_HOUR`. */
  date: string;
  title: string;
  body: string;
}

/** Avisos de vencimento das parcelas em aberto, a partir de hoje e mais próximos primeiro. */
export function dueAlerts(views: InstallmentView[], today: string, limit = 60): DueAlert[] {
  const alerts: DueAlert[] = [];
  for (const v of views) {
    if (v.openCents <= 0) continue;
    for (const days of ALERT_DAYS) {
      const date = addDays(v.dueDate, -days);
      if (date < today) continue;
      const verb = v.direction === 'pagar' ? 'Pagar' : 'Receber';
      alerts.push({
        id: `${v.id}:${days}`,
        date,
        title: days === 0 ? `${verb} hoje: ${formatCents(v.openCents)}` : `${verb} em ${days} dias: ${formatCents(v.openCents)}`,
        body: `${v.title}${v.count > 1 ? ` · parcela ${v.position}/${v.count}` : ''}${v.counterparty ? ` · ${v.counterparty}` : ''} · vence ${formatDate(v.dueDate)}`,
      });
    }
  }
  return alerts.sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id)).slice(0, limit);
}

export interface DueSummary {
  overdueCents: number;
  overdueCount: number;
  next7Cents: number;
  next7Count: number;
  openCents: number;
}

export function dueSummary(views: InstallmentView[], direction: PaymentDirection): DueSummary {
  const open = views.filter((v) => v.direction === direction && v.openCents > 0);
  const overdue = open.filter((v) => v.daysToDue < 0);
  const next7 = open.filter((v) => v.daysToDue >= 0 && v.daysToDue <= 7);
  const sum = (list: InstallmentView[]) => list.reduce((acc, v) => acc + v.openCents, 0);
  return {
    overdueCents: sum(overdue),
    overdueCount: overdue.length,
    next7Cents: sum(next7),
    next7Count: next7.length,
    openCents: sum(open),
  };
}
