// Leitura e gravação da passagem de cards e OPs (PassarCarteira.ts). Cada gravação só muda o registro se ele AINDA está no nome de quem a janela mostrava, e confere as
// linhas que o banco devolveu: "ok, 0 linhas" não vira "passado". Leitura recusada é erro, nunca "ninguém tem nada".
import { bancoCrm, bancoMencoes } from './banco';
import { lerTudo } from './LerPaginado';
import { explicarErroDoBanco } from './ErroDoBanco';
import { registrarNoHistorico } from './MudancaDeVendaDados';
import { logTrocasEmLote } from './AuditSystem';
import { cardEmAberto, camposDaOp, eventoNoHistorico, textoDaMencaoDaPassagem, type CardDaCarteira, type EtapaDaCarteira, type OpDaCarteira } from './PassarCarteira';
import { emAberto } from './FocoDoQuadro';
import type { UsuarioLogado } from './UsuarioLogado';
import type { Opl } from './OpTipo';

export interface Destino { id: string; nome: string }
export interface Carteira { cards: CardDaCarteira[]; ops: OpDaCarteira[]; etapas: EtapaDaCarteira[]; destinos: Destino[] }

interface UsuarioDoBanco { id: string; nome: string | null; perfil: string | null; abas_permitidas: unknown }

/** Pode receber: quem está ativo e abre o Comercial (aba CRM, ou sem lista de abas), fora a conta de teste. */
export function podeReceber(u: UsuarioDoBanco): boolean {
  if (/^ZZTESTE/i.test(String(u.nome || ''))) return false;
  const abas = Array.isArray(u.abas_permitidas) ? u.abas_permitidas as string[] : [];
  return !abas.length || abas.includes('crm');
}

export async function lerCarteira(): Promise<{ carteira: Carteira | null; erro: string }> {
  const [etapas, cards, ops, usuarios] = await Promise.all([
    bancoCrm.from('crm_estagios_funil').select('id,tipo,funil'),
    lerTudo(() => bancoCrm.from('crm_oportunidades').select('id,titulo,numero_pv,estagio_id,responsavel_nome').eq('funil', 'venda_direta').order('id')),
    lerTudo(() => bancoCrm.from('oples').select('id,opl,cliente_nome,status_geral,responsavel_comercial,vendedor').not('status_geral', 'in', '("Faturado","Cancelado")').order('id')),
    bancoCrm.from('auth_usuarios').select('id,nome,perfil,abas_permitidas').eq('ativo', true).order('nome'),
  ]);
  const falhou = etapas.error || cards.error || ops.error || usuarios.error;
  if (falhou) return { carteira: null, erro: `Não foi possível ler os cards e as OPs (${explicarErroDoBanco(falhou)}).` };
  const listaDeEtapas = (etapas.data || []) as EtapaDaCarteira[];
  return {
    erro: '',
    carteira: {
      etapas: listaDeEtapas,
      cards: ((cards.data || []) as CardDaCarteira[]).filter(c => cardEmAberto(c, listaDeEtapas)),
      ops: (ops.data || []) as OpDaCarteira[],
      destinos: ((usuarios.data || []) as unknown as UsuarioDoBanco[]).filter(podeReceber).map(u => ({ id: u.id, nome: String(u.nome) })),
    },
  };
}

/** Junta os ids pelo nome como está gravado (o `.eq` é no texto exato), em blocos de 100. */
function porNomeGravado<T extends { id: string }>(registros: readonly T[], nome: (r: T) => string | null | undefined): { nome: string | null; ids: string[] }[] {
  const grupos = new Map<string | null, string[]>();
  for (const r of registros) { const n = nome(r) ?? null; grupos.set(n, [...(grupos.get(n) || []), r.id]); }
  const lotes: { nome: string | null; ids: string[] }[] = [];
  for (const [n, ids] of grupos) for (let i = 0; i < ids.length; i += 100) lotes.push({ nome: n, ids: ids.slice(i, i + 100) });
  return lotes;
}

export interface ResultadoDaPassagem { cards: number; ops: number; naoPassaram: string[]; avisos: string[]; erro: string }

export async function passarCarteira({ de, nomeDe, para, cards, ops, etapas, usuario }: {
  de: string; nomeDe: string; para: Destino; cards: readonly CardDaCarteira[]; ops: readonly OpDaCarteira[]; etapas: readonly EtapaDaCarteira[]; usuario: UsuarioLogado;
}): Promise<ResultadoDaPassagem> {
  const r: ResultadoDaPassagem = { cards: 0, ops: 0, naoPassaram: [], avisos: [], erro: '' };
  const cardsPassados = new Set<string>();
  const camposPassados = new Map<string, ('responsavel_comercial' | 'vendedor')[]>();   // por OP: o que mudou de fato
  const abertas = etapas.filter(e => emAberto(e.tipo)).map(e => e.id);

  // o card só muda se AINDA está em aberto e no nome de quem a janela mostrava
  for (const semEtapa of [false, true]) {
    for (const lote of porNomeGravado(cards.filter(c => !c.estagio_id === semEtapa), c => c.responsavel_nome)) {
      if (r.erro) break;
      let consulta = bancoCrm.from('crm_oportunidades').update({ responsavel_nome: para.nome, responsavel_nome_pessoa_id: para.id }).in('id', lote.ids);
      consulta = lote.nome === null ? consulta.is('responsavel_nome', null) : consulta.eq('responsavel_nome', lote.nome);
      consulta = semEtapa ? consulta.is('estagio_id', null) : consulta.in('estagio_id', abertas);
      const { data, error } = await consulta.select('id');
      if (error) { r.erro = `Falha ao passar os cards (${explicarErroDoBanco(error)}).`; break; }
      (data || []).forEach(x => cardsPassados.add(String(x.id)));
    }
  }

  // a OP tem dois campos de pessoa: cada um só muda se era da pessoa de origem, e só em OP ainda não entregue
  for (const campo of ['responsavel_comercial', 'vendedor'] as const) {
    if (r.erro) break;
    const desta = ops.filter(o => camposDaOp(o, de).includes(campo));
    for (const lote of porNomeGravado(desta, o => o[campo])) {
      if (lote.nome === null) continue;
      const mudanca = campo === 'vendedor' ? { vendedor: para.nome, vendedor_pessoa_id: para.id } : { responsavel_comercial: para.nome, responsavel_comercial_pessoa_id: para.id };
      const { data, error } = await bancoCrm.from('oples').update(mudanca).in('id', lote.ids).eq(campo, lote.nome).not('status_geral', 'in', '("Faturado","Cancelado")').select('id');
      if (error) { r.erro = `Falha ao passar as OPs (${explicarErroDoBanco(error)}).`; break; }
      (data || []).forEach(x => camposPassados.set(String(x.id), [...(camposPassados.get(String(x.id)) || []), campo]));
    }
  }

  // a OP só conta como passada se TODOS os campos da pessoa nela mudaram
  const inteira = (o: OpDaCarteira) => (camposPassados.get(o.id)?.length || 0) === camposDaOp(o, de).length;
  r.cards = cardsPassados.size;
  r.ops = ops.filter(inteira).length;
  r.naoPassaram = [
    ...cards.filter(c => !cardsPassados.has(c.id)).map(c => c.titulo || 'card sem título'),
    ...ops.filter(o => !inteira(o)).map(o => camposPassados.has(o.id) ? `OP ${o.opl} (só em parte)` : `OP ${o.opl}`),
  ];

  // o registro do que passou: no histórico do card, no da OP e na auditoria
  if (cardsPassados.size) {
    const evento = eventoNoHistorico(nomeDe, para.nome);
    const { error } = await bancoCrm.from('crm_historico').insert([...cardsPassados].map(id => ({ oportunidade_id: id, tipo: 'observacao', texto: evento, usuario_nome: usuario?.nome || '' })));
    if (error) r.avisos.push(`A passagem não ficou no histórico dos cards (${explicarErroDoBanco(error)}).`);
  }
  const porEvento = new Map<string, OpDaCarteira[]>();
  for (const o of ops) {
    const campos = camposPassados.get(o.id);
    if (!campos) continue;
    const evento = eventoNoHistorico(nomeDe, para.nome, campos);
    porEvento.set(evento, [...(porEvento.get(evento) || []), o]);
  }
  for (const [evento, lista] of porEvento) {
    const aviso = await registrarNoHistorico(lista as unknown as Opl[], evento, usuario);
    if (aviso) r.avisos.push(aviso);
  }
  await logTrocasEmLote([
    ...[...cardsPassados].map(id => ({ module: 'crm', entityType: 'crm_oportunidades', entityId: id, campo: 'responsavel_nome', antes: nomeDe, depois: para.nome })),
    ...[...camposPassados].flatMap(([id, campos]) => campos.map(campo => ({ module: 'comercial', entityType: 'oples', entityId: id, campo, antes: nomeDe, depois: para.nome }))),
  ], usuario);

  if ((cardsPassados.size || camposPassados.size) && para.id !== String(usuario?.id || '')) {
    const { error } = await bancoMencoes.from('mencoes').insert([{
      mencionado_id: para.id, mencionado_nome: para.nome, mencionante_id: String(usuario?.id || ''), mencionante_nome: usuario?.nome || '',
      contexto: 'carteira', contexto_id: para.id, contexto_descricao: 'Cards e OPs passados para você', campo: 'passagem_de_carteira',
      texto_trecho: textoDaMencaoDaPassagem(nomeDe, cardsPassados.size, camposPassados.size, usuario?.nome || 'Um gerente'), aba_destino: 'crm', lida: false,
    }]);
    if (error) r.avisos.push(`${para.nome} não recebeu o aviso (${explicarErroDoBanco(error)}).`);
  }
  return r;
}
