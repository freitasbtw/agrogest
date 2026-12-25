import { formatDate } from './dates';
import { toSpreadsheet, type Sheet } from './export';
import { VACCINATION_AGES, vaccinationTotals, type VaccinationEntry } from './vaccination';

type ReportRow = { entry: VaccinationEntry; farm: string; author: string; status: string };

// SpreadsheetML cannot contain control characters outside the XML character set.
const xmlText = (text: string) => text.replace(/[^\t\n\r\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu, '');

export function vaccinationReport(rows: ReportRow[], format: 'txt' | 'excel'): string {
  if (format === 'txt') {
    return `Vacinações\r\n\r\n${rows.map(({ entry, farm, author, status }) => {
      const { vaccine, batch, counts } = entry.payload;
      const { males, females, total } = vaccinationTotals(counts);
      return [
        `${formatDate(entry.occurredAt)} · ${farm}`,
        `Vacina: ${vaccine || '—'}  |  Lote da vacina: ${batch || '—'}`,
        `Registrado por: ${author}  |  Situação: ${status}`,
        ...VACCINATION_AGES.map(({ key, label }) => `${label}: ${counts[key].macho} M · ${counts[key].femea} F`),
        `Total: ${total} (${males} M · ${females} F)`,
      ].join('\r\n');
    }).join('\r\n\r\n')}`;
  }

  const summary: Sheet = { name: 'Vacinações', rows: [['Data', 'Fazenda', 'Vacina', 'Lote da vacina', 'Registrado por', 'Situação', 'Machos', 'Fêmeas', 'Total', 'Registro']] };
  const countsByAge: Sheet = { name: 'Faixas etárias', rows: [['Data', 'Fazenda', 'Vacina', 'Faixa etária', 'Machos', 'Fêmeas', 'Total', 'Registro']] };
  for (const { entry, farm, author, status } of rows) {
    const { vaccine, batch, counts } = entry.payload;
    const { males, females, total } = vaccinationTotals(counts);
    const fields = [formatDate(entry.occurredAt), xmlText(farm), xmlText(vaccine)];
    summary.rows.push([...fields, xmlText(batch), xmlText(author), status, males, females, total, entry.id]);
    for (const { key, label } of VACCINATION_AGES) {
      const { macho, femea } = counts[key];
      countsByAge.rows.push([...fields, label, macho, femea, macho + femea, entry.id]);
    }
  }
  return toSpreadsheet([summary, countsByAge]);
}
