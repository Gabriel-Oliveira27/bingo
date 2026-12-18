/** Datas e horas do arquivo, sempre no horário do Ceará: o servidor da nuvem está em outro fuso. */
const FUSO = 'America/Fortaleza';

/** "24/12/2026" */
export const dia = (d: Date) => d.toLocaleDateString('pt-BR', { timeZone: FUSO });
/** "19:42:07" */
export const hora = (d: Date) => d.toLocaleTimeString('pt-BR', { timeZone: FUSO });
/** "19:42" */
export const horaCurta = (d: Date) => d.toLocaleTimeString('pt-BR', { timeZone: FUSO, hour: '2-digit', minute: '2-digit' });
/** "24/12/2026 às 19:42" */
export const diaEHora = (d: Date) => `${dia(d)} às ${horaCurta(d)}`;

/** "Em 24/12/2026, das 19:42 às 20:15". Se virou o dia: "De 24/12/2026 às 23:42 a 25/12/2026 às 00:15". */
export function periodo(de: Date, ate: Date) {
  if (dia(de) !== dia(ate)) return `De ${diaEHora(de)} a ${diaEHora(ate)}`;
  if (horaCurta(de) === horaCurta(ate)) return `Em ${diaEHora(de)}`;
  return `Em ${dia(de)}, das ${horaCurta(de)} às ${horaCurta(ate)}`;
}
