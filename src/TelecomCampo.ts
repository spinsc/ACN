// ─────────────────────────────────────────────────────────────────────────────
// CAMPO DO TELECOM — as viagens que levam trabalho do Telecom (pedido do usuário em 03/12/2026)
//
// O Telecom faz atendimento em campo e instala fora da fábrica, e a aba Viagens é onde se organiza mais de um atendimento na mesma saída, se provisiona o dinheiro e se aprova.
// Esta regra só LÊ as viagens e as OPs do Telecom e diz (1) quais viagens em aberto levam OP do Telecom e (2) quais OPs de instalação externa ainda não têm viagem. Nada é gravado
// aqui: a viagem nasce, se aprova e se preenche na própria aba Viagens (a da OP de adaptação externa nasce sozinha, pelo banco, quando o kit fecha: `viagens_gerar_da_op`).
// A ligação é a que a viagem já guarda: `op_ids` (as OPs que a geraram) e `vinculos` (o que se ligou à mão, tipo 'op').
// ─────────────────────────────────────────────────────────────────────────────
import { instalaNoTelecom } from './SeparacaoEnvio';
import { etapaDoTelecom, type EtapaDoTelecom, type OpDoTelecom } from './TelecomEtapas';

/** A viagem como a leitura do Campo a traz. */
export type ViagemDoCampo = { id: string; titulo?: string | null; status?: string | null; data_saida?: string | null; op_ids?: string[] | null; vinculos?: unknown };
export type OpDoCampo = OpDoTelecom & { id: string; opl?: string | null };

/** Os status que encerram a viagem (a finalizada) ou a recusam (a recusada não leva ninguém a lugar nenhum), com os nomes de antes do quadro de 22/10/2026 (`realizada`, `cancelada`).
 * Fica aqui, e não em `statusDaViagem` (ViagemFluxo.ts), porque aquele arquivo puxa o banco e esta regra precisa rodar sem ele, no teste de regras. */
const ENCERRADAS = ['finalizada', 'realizada'];
const RECUSADAS = ['nao_aprovada', 'cancelada'];
const statusDe = (v: ViagemDoCampo): string => String(v?.status || '');
export const viagemEmCurso = (v: ViagemDoCampo): boolean => !ENCERRADAS.includes(statusDe(v)) && !RECUSADAS.includes(statusDe(v));

/** Os ids das OPs ligadas à viagem: as que a geraram (`op_ids`) e as ligadas à mão (`vinculos` do tipo 'op'). */
export function idsDasOpsDaViagem(v: ViagemDoCampo): string[] {
  const ids = new Set<string>();
  for (const id of Array.isArray(v?.op_ids) ? v.op_ids : []) if (id) ids.add(String(id));
  for (const x of Array.isArray(v?.vinculos) ? (v.vinculos as unknown[]) : []) {
    const e = x as { tipo?: unknown; id?: unknown } | null;
    if (e && e.tipo === 'op' && e.id) ids.add(String(e.id));
  }
  return [...ids];
}

/** A OP é instalação do Telecom FORA da fábrica (adaptação externa): é a que precisa de viagem. */
export const ehInstalacaoExternaDoTelecom = (o: OpDoTelecom): boolean => instalaNoTelecom(o) && String(o.fluxo_entrega ?? '') === 'adaptacao_externa';

/** As viagens em curso que levam OP do Telecom, com as OPs do Telecom de cada uma; a mais próxima de sair primeiro (sem data de saída, no fim). */
export function viagensDoTelecom<V extends ViagemDoCampo, O extends OpDoCampo>(viagens: V[], ops: O[]): { viagem: V; ops: O[] }[] {
  const porId = new Map(ops.map(o => [String(o.id), o]));
  const saida: { viagem: V; ops: O[] }[] = [];
  for (const v of viagens) {
    if (!viagemEmCurso(v)) continue;
    const doTelecom = idsDasOpsDaViagem(v).map(id => porId.get(id)).filter((o): o is O => !!o);
    if (doTelecom.length) saida.push({ viagem: v, ops: doTelecom });
  }
  return saida.sort((a, b) => String(a.viagem.data_saida || '9999').localeCompare(String(b.viagem.data_saida || '9999')) || String(a.viagem.titulo || '').localeCompare(String(b.viagem.titulo || '')));
}

/** As etapas em que a viagem já deveria existir: o kit fechou (a viagem nasce nesse momento) e a instalação ainda não acabou. */
const ETAPAS_COM_VIAGEM_ESPERADA: EtapaDoTelecom[] = ['kit_pronto', 'instalar', 'instalando', 'retrabalho', 'aguardando_outro'];

/** As OPs de instalação externa do Telecom que já passaram do kit e NÃO estão em nenhuma viagem (a recusada não vale: a OP segue sem saída). */
export function opsDeCampoSemViagem<O extends OpDoCampo>(ops: O[], viagens: ViagemDoCampo[]): O[] {
  const comViagem = new Set<string>();
  for (const v of viagens) {
    if (RECUSADAS.includes(statusDe(v))) continue;
    for (const id of idsDasOpsDaViagem(v)) comViagem.add(id);
  }
  return ops
    .filter(o => ehInstalacaoExternaDoTelecom(o) && ETAPAS_COM_VIAGEM_ESPERADA.includes(etapaDoTelecom(o) as EtapaDoTelecom) && !comViagem.has(String(o.id)))
    .sort((a, b) => String(a.opl || '').localeCompare(String(b.opl || '')));
}
