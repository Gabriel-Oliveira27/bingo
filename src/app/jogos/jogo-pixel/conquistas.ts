/*
 * As conquistas e os troféus do Jogo Pixel. Cada conquista tem bronze, prata e ouro numa métrica de conteudo.ts; a
 * descrição mostra o número do próximo nível no lugar de {n}. As contas ficam em progresso.ts.
 *
 * Nenhum nível é 1 onde a frase está no plural. Onde precisa começar em 1, a frase usa {n}x.
 */
import type { Conquista, Trofeu } from './conteudo';

export const CONQUISTAS: Conquista[] = [
  // O serviço
  { chave: 'salva-vidas', nome: 'SALVA-VIDAS', descricao: 'Resgate {n} pessoas', metrica: 'resgatados', niveis: [50, 250, 1000] },
  { chave: 'boa-pescaria', nome: 'BOA PESCARIA', descricao: 'Pesque {n} pessoas de volta da água', metrica: 'pescados', niveis: [5, 25, 100] },
  { chave: 'cacho-de-gente', nome: 'CACHO DE GENTE', descricao: 'Encha a corda {n} vezes', metrica: 'cordaCheia', niveis: [5, 25, 80] },
  { chave: 'mao-firme', nome: 'MÃO FIRME', descricao: 'Vença {n} fases sem soltar ninguém', metrica: 'semPerder', niveis: [3, 15, 40] },
  { chave: 'sem-um-arranhao', nome: 'SEM UM ARRANHÃO', descricao: 'Vença {n} fases sem sofrer dano', metrica: 'intactas', niveis: [2, 6, 15] },
  { chave: 'olho-no-funil', nome: 'OLHO NO FUNIL', descricao: 'Sobreviva a {n} tornados', metrica: 'tornados', niveis: [5, 20, 60] },
  { chave: 'entrega-do-ceu', nome: 'ENTREGA DO CÉU', descricao: 'Pegue {n} caixas de suprimento', metrica: 'caixas', niveis: [10, 50, 150] },
  // O dia a dia
  { chave: 'sempre-de-plantao', nome: 'SEMPRE DE PLANTÃO', descricao: 'Comece {n} partidas', metrica: 'partidas', niveis: [10, 40, 120] },
  { chave: 'chamado-atendido', nome: 'CHAMADO ATENDIDO', descricao: 'Vença {n} fases', metrica: 'vitorias', niveis: [5, 20, 60] },
  { chave: 'diario-de-bordo', nome: 'DIÁRIO DE BORDO', descricao: 'Voe {n} minutos', metrica: 'minutosVoo', niveis: [15, 60, 240] },
  // A história
  { chave: 'contra-a-teimosa', nome: 'CONTRA A TEIMOSA', descricao: 'Vença {n} capítulos da história', metrica: 'capitulos', niveis: [3, 6, 9] },
  { chave: 'ceu-estrelado', nome: 'CÉU ESTRELADO', descricao: 'Ganhe {n} estrelas na história', metrica: 'estrelas', niveis: [9, 18, 27] },
  { chave: 'tres-de-tres', nome: 'TRÊS DE TRÊS', descricao: 'Tire 3 estrelas em {n} capítulos', metrica: 'perfeitas', niveis: [2, 5, 9] },
  { chave: 'olho-de-gaivota', nome: 'OLHO DE GAIVOTA', descricao: 'Ache {n} estrelas escondidas', metrica: 'coletaveis', niveis: [3, 7, 12] },
  // A campanha
  { chave: 'servico-prestado', nome: 'SERVIÇO PRESTADO', descricao: 'Cumpra {n} missões da campanha', metrica: 'missoes', niveis: [3, 8, 20] },
  { chave: 'mar-grosso', nome: 'MAR GROSSO', descricao: 'Conclua a campanha {n}x', metrica: 'campanhas', niveis: [1, 2, 3] },
  // O arcade
  { chave: 'mar-sem-fim', nome: 'MAR SEM FIM', descricao: 'Resgate {n} numa partida do arcade', metrica: 'arcadeRecorde', niveis: [10, 25, 50] },
  { chave: 'corredor-aereo', nome: 'CORREDOR AÉREO', descricao: 'Cruze o corredor {n}x numa partida', metrica: 'arcadeMapas', niveis: [1, 3, 6] },
];

export const TROFEUS: Trofeu[] = [
  { chave: 'historia', nome: 'FIM DA TEIMOSA', descricao: 'Vença os 9 capítulos da história' },
  { chave: 'estrelas', nome: 'CONSTELAÇÃO', descricao: 'Ganhe as 27 estrelas da história' },
  { chave: 'coletaveis', nome: 'ACHADOS E PERDIDOS', descricao: 'Ache todas as estrelas escondidas' },
  { chave: 'campanha', nome: 'OPERAÇÃO CUMPRIDA', descricao: 'Conclua a Operação Mar Grosso' },
  { chave: 'arcade', nome: 'VOLTA AO MUNDO', descricao: 'Cruze 6 mapas numa partida do arcade' },
  { chave: 'platina', nome: 'ASAS DE PLATINA', descricao: 'Leve todas as conquistas ao ouro' },
];
