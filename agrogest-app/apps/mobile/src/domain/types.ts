import type { Position } from './geo';

export type Mode = 'essencial' | 'gerencial' | 'analitico';
export type MemberRole = 'socio' | 'funcionario';
export type EntryKind = 'pesagem' | 'despesa' | 'mortalidade' | 'venda' | 'nota_fiscal' | 'manejo';
export type EntryStatus =
  | 'rascunho'
  | 'aguardando_envio'
  | 'aguardando_aprovacao'
  | 'aprovado'
  | 'rejeitado'
  | 'conflito';
export type WeightMethod = 'medido' | 'estimado';
export type AllocationCriterion = 'cabeca' | 'peso' | 'manual';
export type Decision = 'aprovar' | 'recusar';

export interface User {
  id: string;
  name: string;
  /** Conta de acesso; pessoas só simuladas (dados de exemplo) não têm e-mail. */
  email: string | null;
}

export interface Operation {
  id: string;
  name: string;
}

export interface Membership {
  operationId: string;
  userId: string;
  role: MemberRole;
  sharePct: number | null;
}

export interface Farm {
  id: string;
  name: string;
  /** Operação padrão da fazenda (na prática, uma sociedade fixa por fazenda). */
  operationId: string;
  /** Aluguel simbólico da pastagem, em centavos por cabeça/mês. */
  pastureRentCents: number;
  city: string | null;
  /** Contorno da área desenhado no mapa: anel GeoJSON fechado de [lng, lat]. */
  boundary?: Position[] | null;
}

/**
 * Pasto (pastagem) da fazenda: área física de manejo, independente de lotes e compras.
 * Nunca é apagado depois de usado; inativar preserva o histórico de ocupação.
 */
export interface Pasture {
  id: string;
  operationId: string;
  farmId: string;
  name: string;
  /** Área útil em hectares; null só nos pastos convertidos do texto antigo do lote. */
  areaHa: number | null;
  /** Tipo(s) de capim/forrageira, como o produtor descreve. */
  forage: string;
  notes: string;
  active: boolean;
  /** Criado a partir do nome de pasto em texto livre dos lotes antigos. */
  legacy?: boolean;
  createdAt: string;
  /** Contorno opcional desenhado no satélite (anel fechado de [lng, lat]). */
  boundary?: Position[] | null;
}

/** Convite para entrar numa operação. Só vira vínculo (e passa a aprovar) quando aceito. */
export interface Invite {
  context?: { inviterName: string; operationName: string; farmNames: string[] };
  id: string;
  operationId: string;
  name: string;
  contact: string;
  role: MemberRole;
  sharePct: number | null;
  createdAt: string;
  createdBy: string;
}

/** Lote de origem: grupo comprado de um fornecedor, que preserva o custo de entrada. */
export interface LotTransfer {
  incoming?: { sourceLotId: string; farmId: string; farmName: string; at: string; weightMethod: WeightMethod };
  outgoing?: { destinationLotId: string; farmId: string; farmName: string; at: string; heads: number };
}

export interface Lot {
  transfer?: LotTransfer;
  id: string;
  code: string;
  operationId: string;
  farmId: string;
  /**
   * Nome do pasto de entrada, em texto. Mantido por compatibilidade com lotes antigos;
   * a referência estruturada é `pastureId` e a ocupação atual vem das movimentações.
   */
  managementGroup: string;
  /** Pasto onde os animais entraram (data de entrada do lote). */
  pastureId?: string | null;
  supplier: string;
  category: string;
  purchasedAt: string;
  headsPurchased: number;
  entryWeightKg: number;
  purchaseCents: number;
  commissionCents: number;
  freightCents: number;
  /** Documentos da compra, opcionais. Strings preservam zeros e séries. */
  gtaNumbers?: string[];
  invoiceNumbers?: string[];
  /** Onde o lote está no mapa da fazenda, [lng, lat]. */
  location?: Position | null;
}

/** Parte de um custo apropriada a um lote. `basis` guarda a base usada: cabeças, kg ou %. */
export interface Allocation {
  lotId: string;
  cents: number;
  basis: number;
}

export interface Installment {
  dueDate: string;
  cents: number;
}

export interface PesagemPayload {
  lotId: string;
  method: WeightMethod;
  avgWeightKg: number;
  headsWeighed: number;
  notes: string;
  /** Pasto do grupo pesado. Obrigatório quando o lote está dividido em mais de um pasto. */
  pastureId?: string | null;
}

export interface DespesaPayload {
  category: string;
  description: string;
  supplier: string;
  document: string;
  installments: Installment[];
  criterion: AllocationCriterion;
  allocations: Allocation[];
}

export interface MortalidadePayload {
  lotId: string;
  heads: number;
  cause: string;
  notes: string;
  /** Pasto de onde saíram os animais, quando o lote está em mais de um. */
  pastureId?: string | null;
}

export interface VendaPayload {
  lotId: string;
  buyer: string;
  heads: number;
  carcassKg: number;
  pricePerArrobaCents: number;
  deductionsCents: number;
  /** Pasto de onde saíram os animais, quando o lote está em mais de um. */
  pastureId?: string | null;
}

/** Movimentação de animais entre pastos da mesma fazenda. Não é compra, venda nem transferência. */
export interface ManejoPayload {
  lotId: string;
  fromPastureId: string;
  toPastureId: string;
  heads: number;
  notes: string;
}

export type FieldConfidence = 'alta' | 'baixa' | 'ausente';
export type NfField = 'supplier' | 'number' | 'issuedAt' | 'items' | 'total' | 'installments' | 'farm';

export interface NfItem {
  description: string;
  quantity: number;
  unit: string;
  unitPriceCents: number;
  totalCents: number;
}

export interface NfExtraction {
  supplier: string;
  supplierDoc: string;
  number: string;
  series: string;
  issuedAt: string;
  items: NfItem[];
  totalCents: number;
  paymentHint: string | null;
  confidence: Record<NfField, FieldConfidence>;
  /** Trecho da nota que sustenta o campo, para conferência. */
  evidence: Partial<Record<NfField, string>>;
}

export type NfDestination = 'estoque' | 'despesa';

export interface NotaFiscalPayload {
  stage: 'aguardando_conexao' | 'pronta_para_revisao' | 'revisada';
  fileName: string;
  fileKind: 'imagem' | 'pdf' | 'exemplo';
  extraction: NfExtraction | null;
  edited: NfField[];
  destination: NfDestination;
  installments: Installment[];
  criterion: AllocationCriterion;
  allocations: Allocation[];
}

export type HistoryAction =
  | 'criado'
  | 'enviado'
  | 'recebido'
  | 'ia_extraiu'
  | 'revisado'
  | 'intencao_aprovar'
  | 'intencao_recusar'
  | 'intencao_descartada'
  | 'aprovado'
  | 'recusado'
  | 'efetivado'
  | 'conflito';

export interface HistoryItem {
  at: string;
  by: string;
  action: HistoryAction;
  note?: string;
}

interface EntryBase {
  /** Server revision, used to reject stale offline edits/approvals. */
  version?: number;
  id: string;
  status: EntryStatus;
  operationId: string;
  farmId: string;
  authorId: string;
  title: string;
  amountCents: number | null;
  /** Data da ocorrência (competência), diferente da captura e da aprovação. */
  occurredAt: string;
  createdAt: string;
  decidedBy: string | null;
  decidedAt: string | null;
  decisionNote: string | null;
  /** Decisão tomada offline: só vale depois de validada na sincronização. */
  pendingDecision: Decision | null;
  pendingDecisionBy: string | null;
  pendingDecisionNote: string | null;
  conflictReason: string | null;
  history: HistoryItem[];
}

export type EntryContent =
  | { kind: 'pesagem'; payload: PesagemPayload }
  | { kind: 'despesa'; payload: DespesaPayload }
  | { kind: 'mortalidade'; payload: MortalidadePayload }
  | { kind: 'venda'; payload: VendaPayload }
  | { kind: 'nota_fiscal'; payload: NotaFiscalPayload }
  | { kind: 'manejo'; payload: ManejoPayload };

/** Lançamento: fato de negócio sujeito a aprovação por segunda pessoa, quando houver quem aprove. */
export type Entry = EntryBase & EntryContent;
