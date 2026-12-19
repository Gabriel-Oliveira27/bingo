/** Quantos da mesa grande aparecem no celular em pé. */
const PERTO = 4;

/**
 * Os que estão perto da vez, na ordem do jogo: quem acabou de jogar, quem joga e os seguintes. Eu entro na roda, mas não
 * na conta: o meu lugar já aparece embaixo.
 */
export function pertoDaVez(outros: number[], vez: number | null, eu: number | null): number[] {
  if (outros.length <= PERTO) return outros;
  const roda = eu === null ? outros : [...outros, eu];
  const k = vez === null ? -1 : roda.indexOf(vez);
  const inicio = k < 0 ? 0 : k - 1 + roda.length;
  const perto: number[] = [];
  for (let i = 0; perto.length < PERTO; i++) {
    const n = roda[(inicio + i) % roda.length];
    if (n !== eu) perto.push(n);
  }
  return perto;
}
