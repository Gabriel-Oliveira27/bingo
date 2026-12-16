/**
 * Nome como vai aparecer no telão: sem caracteres invisíveis ou de controle (que deixariam o nome em branco ou
 * embaralhado), espaços normalizados e no máximo 40 letras, sem cortar emoji ao meio.
 */
export function limparNome(bruto: unknown) {
  if (typeof bruto !== 'string') return '';
  const limpo = bruto.normalize('NFC').replace(/\p{C}/gu, '').trim().replace(/\s+/g, ' ');
  return Array.from(limpo).slice(0, 40).join('').trim();
}
