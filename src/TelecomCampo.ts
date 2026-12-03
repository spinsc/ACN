// ─────────────────────────────────────────────────────────────────────────────
// CAMPO DO TELECOM — as viagens que levam trabalho do Telecom (pedido do usuário em 03/12/2026)
//
// O Telecom faz atendimento em campo e instala fora da fábrica, e a aba Viagens é onde se organiza mais de um atendimento na mesma saída, se provisiona o dinheiro e se aprova.
// Esta regra só LÊ as viagens, as OPs e as OS do Telecom e diz (1) quais viagens em aberto levam OP ou OS do Telecom, (2) quais OPs de instalação externa e quais OS do Telecom ainda não
// têm viagem e (3) o que o botão "Criar viagem" leva para a Nova viagem. Nada é gravado aqui: a viagem nasce, se aprova e se preenche na própria aba Viagens (a da OP de adaptação
// externa nasce sozinha, pelo banco, quando o kit fecha: `viagens_gerar_da_op`).
// A ligação é a que a viagem já guarda: `op_ids` (as OPs que a geraram) e `vinculos` (o que se ligou à mão, tipo 'op' ou 'os'), mais `sac_ordens_servico.viagem_id` (a OS aberta pela viagem).
// A viagem é "do Telecom" também quando carrega a marca `viagens.atendimento_setor` = 'Telecom' (caixa na viagem e botão "Nova visita avulsa" do Campo): é como a visita avulsa, sem OP nem OS, aparece aqui.
// A OS é "do Telecom" quando `sac_ordens_servico.atendimento_setor` = 'Telecom' (marca opcional, na Nova OS e no menu ⋯ da OS).
// ─────────────────────────────────────────────────────────────────────────────
import { instalaNoTelecom } from './SeparacaoEnvio';
import { etapaDoTelecom, type EtapaDoTelecom, type OpDoTelecom } from './TelecomEtapas';

/** A viagem como a leitura do Campo a traz. */
export type ViagemDoCampo = { id: string; titulo?: string | null; status?: string | null; data_saida?: string | null; op_ids?: string[] | null; vinculos?: unknown; atendimento_setor?: string | null };
export type OpDoCampo = OpDoTelecom & { id: string; opl?: string | null; cliente_nome?: string | null };
/** A OS do SAC cujo atendimento em campo é do Telecom. */
export type OsDoCampo = { id: string; numero_os?: string | null; cliente_nome?: string | null; status?: string | null; viagem_id?: string | null };

/** Os status que encerram a viagem (a finalizada) ou a recusam (a recusada não leva ninguém a lugar nenhum), com os nomes de antes do quadro de 22/10/2026 (`realizada`, `cancelada`).
 * Fica aqui, e não em `statusDaViagem` (ViagemFluxo.ts), porque aquele arquivo puxa o banco e esta regra precisa rodar sem ele, no teste de regras. */
const ENCERRADAS = ['finalizada', 'realizada'];
const RECUSADAS = ['nao_aprovada', 'cancelada'];
const statusDe = (v: ViagemDoCampo): string => String(v?.status || '');

/** A viagem foi marcada como atendimento do Telecom (a marca é opcional; nula = ninguém marcou). */
export const viagemMarcadaDoTelecom = (v: ViagemDoCampo): boolean => String(v?.atendimento_setor ?? '') === 'Telecom';

/** Viagem ainda em curso: nem encerrada nem recusada. */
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

/** Os ids das OS ligadas à viagem: as que apontam para ela (`viagem_id`, a ligação automática) e as ligadas à mão (`vinculos` do tipo 'os'). */
export function idsDasOsDaViagem(v: ViagemDoCampo, oss: OsDoCampo[] = []): string[] {
  const ids = new Set<string>();
  for (const o of oss) if (o.viagem_id && String(o.viagem_id) === String(v.id)) ids.add(String(o.id));
  for (const x of Array.isArray(v?.vinculos) ? (v.vinculos as unknown[]) : []) {
    const e = x as { tipo?: unknown; id?: unknown } | null;
    if (e && e.tipo === 'os' && e.id) ids.add(String(e.id));
  }
  return [...ids];
}

/** OS já encerrada (entregue ou cancelada): não precisa mais de viagem. */
export const osEncerrada = (o: OsDoCampo): boolean => ['Entregue', 'Cancelada'].includes(String(o?.status ?? ''));

/** A OP é instalação do Telecom FORA da fábrica (adaptação externa): é a que precisa de viagem. */
export const ehInstalacaoExternaDoTelecom = (o: OpDoTelecom): boolean => instalaNoTelecom(o) && String(o.fluxo_entrega ?? '') === 'adaptacao_externa';

/** As viagens em curso do Telecom: as que levam OP ou OS do Telecom e as marcadas como atendimento do Telecom, com as OPs e as OS do Telecom de cada uma; a mais próxima de sair primeiro
 * (sem data de saída, no fim). `avulsa` = marcada do Telecom e SEM nenhuma OP nem OS ligada (a visita avulsa). */
export function viagensDoTelecom<V extends ViagemDoCampo, O extends OpDoCampo, S extends OsDoCampo = OsDoCampo>(viagens: V[], ops: O[], oss: S[] = []): { viagem: V; ops: O[]; oss: S[]; avulsa: boolean }[] {
  const opPorId = new Map(ops.map(o => [String(o.id), o]));
  const osPorId = new Map(oss.map(o => [String(o.id), o]));
  const saida: { viagem: V; ops: O[]; oss: S[]; avulsa: boolean }[] = [];
  for (const v of viagens) {
    if (!viagemEmCurso(v)) continue;
    const doTelecom = idsDasOpsDaViagem(v).map(id => opPorId.get(id)).filter((o): o is O => !!o);
    const osDoTelecom = idsDasOsDaViagem(v, oss).map(id => osPorId.get(id)).filter((o): o is S => !!o);
    const marcada = viagemMarcadaDoTelecom(v);
    if (doTelecom.length || osDoTelecom.length || marcada) saida.push({ viagem: v, ops: doTelecom, oss: osDoTelecom, avulsa: marcada && !idsDasOpsDaViagem(v).length && !idsDasOsDaViagem(v, oss).length });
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

/** As OS do Telecom ainda abertas que NÃO estão em nenhuma viagem (a recusada não vale: a OS segue sem saída). */
export function osDeCampoSemViagem<S extends OsDoCampo>(oss: S[], viagens: ViagemDoCampo[]): S[] {
  const comViagem = new Set<string>();
  for (const v of viagens) {
    if (RECUSADAS.includes(statusDe(v))) continue;
    for (const id of idsDasOsDaViagem(v, oss)) comViagem.add(id);
  }
  return oss.filter(o => !osEncerrada(o) && !comViagem.has(String(o.id))).sort((a, b) => String(a.numero_os || '').localeCompare(String(b.numero_os || '')));
}

/** O que o botão "Criar viagem" leva para a Nova viagem: o título e as ligações (o mesmo formato do `VinculoPicker`: tipo, id e descrição). Nada é gravado: quem salva é a tela Viagens. */
export function novaViagemDoCampo(ops: OpDoCampo[], oss: OsDoCampo[]): { atendimento_setor: 'Telecom'; titulo: string; vinculos: { tipo: 'op' | 'os'; id: string; descricao: string }[] } {
  const com = (nome: unknown, cliente: unknown) => String(nome ?? '') + (cliente ? ' — ' + String(cliente) : '');
  const vinculos = [
    ...ops.map(o => ({ tipo: 'op' as const, id: String(o.id), descricao: com(o.opl, o.cliente_nome) })),
    ...oss.map(o => ({ tipo: 'os' as const, id: String(o.id), descricao: com(o.numero_os, o.cliente_nome) })),
  ];
  const clientes = [...new Set([...ops.map(o => o.cliente_nome), ...oss.map(o => o.cliente_nome)].map(c => String(c ?? '').trim()).filter(Boolean))];
  const titulo = 'Telecom em campo' + (clientes.length ? ' — ' + (clientes.length > 2 ? clientes.slice(0, 2).join(', ') + ' e mais ' + (clientes.length - 2) : clientes.join(', ')) : '');
  return { atendimento_setor: 'Telecom', titulo, vinculos };
}

/** O que o botão "Nova visita avulsa" leva para a Nova viagem: só a marca do Telecom (sem OP, sem OS, sem título). Nada é gravado: quem salva é a tela Viagens. */
export function novaVisitaAvulsaDoCampo(): { atendimento_setor: 'Telecom' } {
  return { atendimento_setor: 'Telecom' };
}
