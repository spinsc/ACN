// Pendências de fabricação e compra: "esperando quem" e a previsão de chegada (item 4.5 do PLANO_PCP.md, 23/12/2026). Regras puras, sem banco.
//
// A pendência de uma OP fecha em três etapas (OpPendencias.tsx): o setor conclui, o Almoxarifado confirma o recebimento e o PCP libera para a produção.
// Até aqui só a tela do PCP dizia, em duas frases soltas, o que faltava; e a previsão de chegada da compra morava só na fila do Almoxarifado. Agora toda tela que
// desenha o checklist (PCP, Almoxarifado, Produção, dossiê da OP) diz, em cada linha, QUEM está esperando quem e, para a compra que ainda não chegou, QUANDO deve chegar.

/** Os nomes dos botões do checklist (decidido com o Matheus em 23/12/2026: nomes que dizem o que o clique faz). Moram aqui para a tela e os testes lerem do mesmo lugar. */
export const ROTULO_DO_RECEBI = 'Confirmar: material recebido';
export const ROTULO_DO_LIBERAR = 'Liberar pendência para a produção';

/** O que as regras leem de cada pendência do checklist (o resto da linha não interessa aqui). */
export type PendenciaParaEspera = { setor?: unknown; tipo?: unknown; grupo?: unknown; previsao?: unknown; detalhe?: unknown };
export type EtapasDaPendencia = { setor: boolean; recebido: boolean; liberado: boolean };
export type Esperando = { quem: 'setor' | 'almoxarifado' | 'pcp'; texto: string };

const norm = (s: unknown) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

/** O que o setor tem de fazer para concluir, dito de forma que a pessoa entenda de quem é a vez. */
function fraseDoSetor(v: PendenciaParaEspera): string {
  if (v?.tipo === 'engenharia_desenvolvimento') return 'esperando a Engenharia entregar o desenvolvimento';
  const s = norm(v?.setor);
  if (s === 'compras' || v?.grupo === 'compra') return 'esperando a compra chegar';
  if (s === 'serralheria') return 'esperando a Serralheria concluir';
  if (s === 'chicotes') return 'esperando os Chicotes concluírem';
  return v?.setor ? `esperando o setor ${v.setor} concluir` : 'esperando o setor concluir';
}

/** De quem é a vez nesta pendência. `null` quando as três etapas estão cumpridas (nada a esperar). */
export function esperandoQuem(v: PendenciaParaEspera, e: EtapasDaPendencia): Esperando | null {
  if (!e.setor) return { quem: 'setor', texto: fraseDoSetor(v) };
  if (!e.recebido) return { quem: 'almoxarifado', texto: 'esperando o Almoxarifado receber' };
  if (!e.liberado) return { quem: 'pcp', texto: 'pronta: falta o PCP liberar' };
  return null;
}

const dia = (iso: unknown): string | null => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || '')); return m ? `${m[1]}-${m[2]}-${m[3]}` : null; };
const diaMes = (iso: string): string => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;

/**
 * A previsão de chegada da compra que ainda não chegou. Só a compra tem previsão (a demanda de fabricação não tem data prometida); depois que chegou
 * (`e.setor`), não há mais o que prever. `hoje` é o dia de agora (AAAA-MM-DD). Atrasada = a data já passou e a compra segue aberta.
 */
export function previsaoDaPendencia(v: PendenciaParaEspera, e: EtapasDaPendencia, hoje: string): { texto: string; atrasada: boolean; detalhe: string | null } | null {
  if (e.setor) return null;
  if (!(norm(v?.setor) === 'compras' || v?.grupo === 'compra')) return null;
  const d = dia(v?.previsao);
  if (!d) return null;
  const atrasada = d < hoje;
  return { texto: atrasada ? `previsão ${diaMes(d)}, atrasada` : `previsão ${diaMes(d)}`, atrasada, detalhe: v?.detalhe ? String(v.detalhe) : null };
}
