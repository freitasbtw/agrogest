import type { Entry, EntryKind, Membership, User } from './types';

const FINANCIAL_KINDS: EntryKind[] = ['despesa', 'venda', 'nota_fiscal'];

export function isFinancial(kind: EntryKind): boolean {
  return FINANCIAL_KINDS.includes(kind);
}

/**
 * Motivo pelo qual `userId` não pode aprovar o lançamento, ou null se pode.
 * RN-01: ninguém aprova o próprio lançamento. RN-02: financeiro só por outro sócio da operação.
 * O modo de experiência não entra aqui (RN-16).
 */
export function approvalBlockReason(
  userId: string,
  entry: Pick<Entry, 'authorId' | 'operationId' | 'kind'>,
  memberships: Membership[],
): string | null {
  if (entry.authorId === userId) {
    return 'Você criou este lançamento. Outra pessoa precisa aprová-lo.';
  }
  const membership = memberships.find((m) => m.operationId === entry.operationId && m.userId === userId);
  if (!membership) return 'Você não tem vínculo com esta operação.';
  if (isFinancial(entry.kind) && membership.role !== 'socio') {
    return 'Lançamentos financeiros só podem ser aprovados por outro sócio da operação.';
  }
  return null;
}

export function eligibleApprovers(
  entry: Pick<Entry, 'authorId' | 'operationId' | 'kind'>,
  memberships: Membership[],
  users: User[],
): User[] {
  return users.filter((u) => approvalBlockReason(u.id, entry, memberships) === null);
}
