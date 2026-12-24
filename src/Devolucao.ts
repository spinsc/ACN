// Devolução da OP (Onda 2 do Almoxarifado, item 2.5, decisão D5 do Matheus em 11/12/2026): a devolução ao PCP ganha CATEGORIA, o PCP vê o motivo na triagem, a OP mostra
// "Devolvida N×" e o relatório por veículo diz onde a estrutura precisa ser corrigida. Regras puras (sem banco), testadas em teste_devolucao_regras.mjs.
// Por quê: em 90 dias foram 71 devoluções (51 ao PCP) e o motivo ficava num campo que só a Engenharia e os Relatórios liam; a OP voltava como se fosse nova.
import type { ItemDaDevolucao } from './DevolucaoItens';

export const CATEGORIAS_DE_DEVOLUCAO = [
  { id: 'quantidade', rotulo: 'Quantidade errada' },
  { id: 'item_faltando', rotulo: 'Item faltando na lista' },
  { id: 'item_a_mais', rotulo: 'Item a mais na lista' },
  { id: 'chicote', rotulo: 'Chicote' },
  { id: 'regra_veiculo', rotulo: 'Regra do veículo (estrutura)' },
  { id: 'venda', rotulo: 'Venda (itens vendidos)' },
  { id: 'radio_telecom', rotulo: 'Rádio é do Telecom' },
  { id: 'outro', rotulo: 'Outro' },
] as const;
// 4.2 (16/12/2026, D7): a Produção e a Instalação do Telecom devolvem pela mesma porta, com duas categorias que só fazem sentido ali
export const CARRO_NAO_CHEGOU = 'carro_nao_chegou';
export const CATEGORIAS_DA_PRODUCAO = [
  { id: CARRO_NAO_CHEGOU, rotulo: 'O carro não chegou' },
  { id: 'peca_nao_instala', rotulo: 'Peça não instala' },
] as const;
export const ETAPAS_DA_PRODUCAO = ['Aguardando Inicio Producao', 'Em Producao', 'Retrabalho', 'Em Retrabalho'];
export const ETAPA_SEM_INICIO = 'Aguardando Inicio Producao';
// 4.3 (16/12/2026, D8): o PCP devolve ao Comercial com a lista própria do Comercial (o que falta ou está errado na venda)
export const CATEGORIAS_DO_COMERCIAL = [
  { id: 'venda_errada', rotulo: 'Dado errado na venda' },
  { id: 'falta_veiculo', rotulo: 'Falta o veículo' },
  { id: 'falta_prazo', rotulo: 'Falta prazo ou previsão do carro' },
  { id: 'outro', rotulo: 'Outro' },
] as const;
// PLANO_COMERCIAL 0.5 (24/12/2026): o Fiscal devolve ao Comercial com a lista própria (o que impede a nota); decisão do Matheus
export const CATEGORIAS_DO_FISCAL = [
  { id: 'dados_cliente', rotulo: 'Dados do cliente' },
  { id: 'valor_frete', rotulo: 'Valor ou frete' },
  { id: 'empresa_nota', rotulo: 'Empresa da nota' },
  { id: 'itens_venda', rotulo: 'Itens da venda' },
  { id: 'outro', rotulo: 'Outro' },
] as const;
export type CategoriaDeDevolucao = (typeof CATEGORIAS_DE_DEVOLUCAO)[number]['id'] | (typeof CATEGORIAS_DA_PRODUCAO)[number]['id'] | (typeof CATEGORIAS_DO_COMERCIAL)[number]['id'] | (typeof CATEGORIAS_DO_FISCAL)[number]['id'];
/** A lista própria de quem devolve ao Comercial (PCP ou Fiscal); vazio = as de sempre. */
const listaDoComercial = (setorOrigem: string, destino: string): readonly { id: string; rotulo: string }[] | null =>
  destino !== 'comercial' ? null : setorOrigem === 'PCP' ? CATEGORIAS_DO_COMERCIAL : setorOrigem === 'Fiscal' ? CATEGORIAS_DO_FISCAL : null;
/** As que se escolhem, conforme onde a OP está: na produção entram "Peça não instala" e, só antes de começar e com carro que vem à fábrica, "O carro não chegou". */
export function categoriasDaDevolucao(status: string | null | undefined, esperaCarro: boolean, setorOrigem = '', destino = ''): readonly { id: string; rotulo: string }[] {
  const propria = listaDoComercial(setorOrigem, destino);
  if (propria) return propria;
  if (!ETAPAS_DA_PRODUCAO.includes(String(status))) return CATEGORIAS_DE_DEVOLUCAO;
  return [...CATEGORIAS_DA_PRODUCAO.filter((c) => c.id !== CARRO_NAO_CHEGOU || (status === ETAPA_SEM_INICIO && esperaCarro)), ...CATEGORIAS_DE_DEVOLUCAO];
}
/** "O carro não chegou": nada errado na lista nem no kit; a OP volta ao PCP com o kit pronto (decisão do Matheus, 16/12/2026). */
export const voltaComKitPronto = (destino: string, categoria: string | null | undefined): boolean => destino === 'pcp' && categoria === CARRO_NAO_CHEGOU;

/** A volta que o próprio PCP faz ao puxar a OP do Almoxarifado (4.1, 16/12/2026): não se escolhe na janela de devolver e não conta no "Devolvida N×". */
export const CATEGORIA_DO_PCP = { id: 'pcp_corrigiu', rotulo: 'O PCP corrigiu' } as const;
/** As que podem aparecer num registro: as que se escolhem e a do PCP. */
export const TODAS_AS_CATEGORIAS: readonly { id: string; rotulo: string }[] = [...CATEGORIAS_DE_DEVOLUCAO, ...CATEGORIAS_DA_PRODUCAO, ...CATEGORIAS_DO_COMERCIAL.filter((c) => c.id !== 'outro'), ...CATEGORIAS_DO_FISCAL.filter((c) => c.id !== 'outro'), CATEGORIA_DO_PCP];

export const categoriaValida = (c: unknown): c is CategoriaDeDevolucao => [...CATEGORIAS_DE_DEVOLUCAO, ...CATEGORIAS_DA_PRODUCAO, ...CATEGORIAS_DO_COMERCIAL, ...CATEGORIAS_DO_FISCAL].some((x) => x.id === c);
export const rotuloDaCategoria = (c: unknown): string => TODAS_AS_CATEGORIAS.find((x) => x.id === c)?.rotulo || 'Sem categoria';

/** A categoria é exigida em toda devolução ao PCP e ao Comercial (do Telecom, a OP direta; do PCP, desde o 4.3). A volta ao Almoxarifado segue só com o motivo. */
export const pedeCategoria = (_setorOrigem: string, destino: string): boolean => destino === 'pcp' || destino === 'comercial';
/** A devolução vira linha de `op_devolucoes` (o histórico que o PCP e o relatório leem) nos mesmos casos. */
export const registraDevolucao = pedeCategoria;

export function erroDaDevolucao({ setorOrigem, destino, categoria, motivo }: { setorOrigem: string; destino: string; categoria?: string | null; motivo?: string | null }): string {
  const propria = listaDoComercial(setorOrigem, destino);
  const daLista = propria ? propria.some((x) => x.id === categoria) : categoriaValida(categoria);
  if (pedeCategoria(setorOrigem, destino) && !daLista) return 'Escolha a categoria da devolução.';
  if (!String(motivo || '').trim()) return 'Descreva o motivo da devolução.';
  if (categoria === 'outro' && String(motivo || '').trim().length < 5) return 'Em "Outro", explique o que aconteceu (5 letras ou mais).';
  return '';
}

/** O texto que vai ao histórico da OP, ao andamento e ao campo de motivo: a categoria na frente, entre colchetes. */
export const textoDaDevolucao = (categoria: string | null | undefined, motivo: string | null | undefined): string => {
  const m = String(motivo || '').trim();
  return categoriaValida(categoria) ? `[${rotuloDaCategoria(categoria)}] ${m}` : m;
};

// ── o que o PCP lê ──
export type LinhaDeDevolucao = {
  opl_id: string; opl?: string | null; destino?: string | null; origem?: string | null; categoria?: string | null; motivo: string; criado_em: string;
  criado_por_nome?: string | null; veiculo_id?: string | null; veiculo?: string | null;
  itens?: ItemDaDevolucao[] | null;   // 3.5 (23/12/2026): os itens que a pessoa apontou (opcional); nula = não informado
};
export type ResumoDaDevolucao = { n: number; ultima: LinhaDeDevolucao };

/** Por OP: quantas vezes voltou ao PCP e a devolução mais recente (só as devoluções ao PCP). */
export function resumoPorOp(linhas: readonly LinhaDeDevolucao[]): Map<string, ResumoDaDevolucao> {
  const mapa = new Map<string, ResumoDaDevolucao>();
  for (const l of linhas) {
    if (l.destino && l.destino !== 'pcp') continue;
    if (l.categoria === CATEGORIA_DO_PCP.id) continue;   // o PCP puxou: não é problema de quem devolveu
    const atual = mapa.get(l.opl_id);
    if (!atual) mapa.set(l.opl_id, { n: 1, ultima: l });
    else { atual.n += 1; if (String(l.criado_em) > String(atual.ultima.criado_em)) atual.ultima = l; }
  }
  return mapa;
}
export const seloDaDevolucao = (r: ResumoDaDevolucao | null | undefined): string => (r ? `Devolvida ${r.n}×` : '');
export const frasePcpVe = (r: ResumoDaDevolucao): string => `${rotuloDaCategoria(r.ultima.categoria)}: ${r.ultima.motivo}${r.ultima.origem ? ` (${r.ultima.origem})` : ''}`;

// ── OP mista: o que a devolução descarta ──
type PartesNaOp = { kit?: Record<string, { concluida_em?: unknown }>; instalacao?: Record<string, { concluida_em?: unknown }> };
/** A OP mista que volta perde as partes já feitas (o kit e a instalação de cada setor). Devolve as frases para o aviso da janela; vazio = nada a perder. */
export function partesQueSeraoDescartadas(partes: PartesNaOp | null | undefined): string[] {
  const saida: string[] = [];
  for (const [fase, rotulo] of [['kit', 'separação do kit'], ['instalacao', 'instalação']] as const) {
    for (const setor of Object.keys(partes?.[fase] || {})) {
      if (partes?.[fase]?.[setor]?.concluida_em) saida.push(`a ${rotulo} do ${setor}`);
    }
  }
  return saida;
}

// ── quem é avisado ──
export type UsuarioParaAviso = { id: string; nome: string; ativo?: boolean | null; perfil?: string | null; abas_permitidas?: unknown };
export type ResponsavelPorPerfil = { perfil: string; usuario_id: string };
const ehContaDeTeste = (u: UsuarioParaAviso) => /^ZZTESTE/i.test(String(u?.nome || ''));
/** O PCP: os responsáveis cadastrados para o perfil PCP e quem tem a aba PCP (fora o Admin); a mesma regra do aviso de "veículo chegou". Nunca quem devolve e nunca a conta de teste. */
export function quemRecebeNoPcp({ usuarios, responsaveis, autorId = null }: { usuarios: readonly UsuarioParaAviso[]; responsaveis: readonly ResponsavelPorPerfil[]; autorId?: string | null }): { id: string; nome: string }[] {
  const abasDe = (u: UsuarioParaAviso): string[] => (Array.isArray(u.abas_permitidas) ? (u.abas_permitidas as string[]) : []);
  const ehResp = (u: UsuarioParaAviso) => responsaveis.some((r) => String(r.perfil) === 'PCP' && String(r.usuario_id) === String(u.id));
  const saida: { id: string; nome: string }[] = [];
  for (const u of usuarios) {
    if (!u || u.ativo === false || ehContaDeTeste(u)) continue;
    if (!(ehResp(u) || (u.perfil !== 'Admin' && abasDe(u).includes('pcp')))) continue;
    if (autorId && String(u.id) === String(autorId)) continue;
    saida.push({ id: String(u.id), nome: u.nome });
  }
  return saida;
}
export const textoDoAvisoDeDevolucao = ({ opl, origem, destino, categoria, motivo }: { opl: string; origem: string; destino: string; categoria?: string | null; motivo: string }): string =>
  `OP ${opl} devolvida ${destino === 'pcp' ? 'ao PCP' : 'ao Comercial'} ${origem === 'Produção' ? 'pela' : 'pelo'} ${origem}: ${textoDaDevolucao(categoria, motivo)}`
  + (voltaComKitPronto(destino, categoria) ? '. O kit continua pronto: libere a produção quando o carro chegar.' : '');

// ── o relatório por veículo ──
export type GrupoPorVeiculo = { chave: string; veiculo: string; total: number; ops: number; porCategoria: Record<string, number>; ultimas: LinhaDeDevolucao[]; semCategoria: number };
export const SEM_VEICULO = 'Sem veículo do catálogo';

/** Agrupa as devoluções por veículo (o do catálogo quando há; senão o texto da OP; senão "Sem veículo"), do que mais volta para o que menos volta. */
export function agruparPorVeiculo(linhas: readonly LinhaDeDevolucao[]): GrupoPorVeiculo[] {
  const grupos = new Map<string, GrupoPorVeiculo & { _opls: Set<string> }>();
  for (const l of linhas) {
    const nome = String(l.veiculo || '').trim();
    const chave = l.veiculo_id ? `id:${l.veiculo_id}` : nome ? `txt:${nome.toLowerCase()}` : 'sem';
    let g = grupos.get(chave);
    if (!g) { g = { chave, veiculo: nome || SEM_VEICULO, total: 0, ops: 0, porCategoria: {}, ultimas: [], semCategoria: 0, _opls: new Set() }; grupos.set(chave, g); }
    if (nome && g.veiculo === SEM_VEICULO) g.veiculo = nome;
    g.total += 1; g._opls.add(l.opl_id);
    const cat = String(l.categoria || '');
    if (TODAS_AS_CATEGORIAS.some((x) => x.id === cat)) g.porCategoria[cat] = (g.porCategoria[cat] || 0) + 1; else g.semCategoria += 1;
    g.ultimas.push(l);
  }
  return [...grupos.values()]
    .map(({ _opls, ...g }) => ({ ...g, ops: _opls.size, ultimas: [...g.ultimas].sort((a, b) => String(b.criado_em).localeCompare(String(a.criado_em))).slice(0, 5) }))
    .sort((a, b) => b.total - a.total || a.veiculo.localeCompare(b.veiculo));
}

/** Devolução de ANTES da categoria, lida do histórico da OP ("Devolvida ao PCP para rever a BOM. Motivo: …"): vira uma linha sem categoria. Outra frase não é devolução. */
export function devolucaoDoHistorico(l: { opl_id: string; numero_opl?: string | null; evento?: string | null; data_hora: string; usuario_nome?: string | null; setor?: string | null }): LinhaDeDevolucao | null {
  const m = /^Devolvida (?:ao PCP para rever a BOM|para PCP)\. Motivo: (.*)$/s.exec(String(l.evento || ''));   // "para PCP" é a frase antiga da Produção
  if (!m || !m[1].trim()) return null;
  return { opl_id: l.opl_id, opl: l.numero_opl || null, destino: 'pcp', origem: l.setor === 'Producao' ? 'Produção' : l.setor || null, categoria: null, motivo: m[1].trim(), criado_em: l.data_hora, criado_por_nome: l.usuario_nome || null };
}

/** Une as devoluções já registradas (com categoria) às de antes da categoria (lidas do histórico). A mesma devolução aparece nos dois lugares (o histórico da OP sempre ganhou a linha):
 *  a do histórico que cai a menos de 2 minutos de uma registrada da mesma OP é a mesma e fica de fora. Da mais nova para a mais antiga. */
export function juntarDevolucoes(registradas: readonly LinhaDeDevolucao[], doHistorico: readonly LinhaDeDevolucao[], janelaEmMs = 120000): LinhaDeDevolucao[] {
  const tempos = new Map<string, number[]>();
  for (const r of registradas) {
    const t = Date.parse(r.criado_em);
    if (Number.isNaN(t)) continue;
    const lista = tempos.get(r.opl_id);
    if (lista) lista.push(t); else tempos.set(r.opl_id, [t]);
  }
  const soDoHistorico = doHistorico.filter((h) => {
    const t = Date.parse(h.criado_em);
    return Number.isNaN(t) || !(tempos.get(h.opl_id) || []).some((x) => Math.abs(x - t) <= janelaEmMs);
  });
  return [...registradas, ...soDoHistorico].sort((a, b) => String(b.criado_em).localeCompare(String(a.criado_em)));
}

// ── o reenvio, no Comercial ──
/** Para onde a OP devolvida ao Comercial volta quando ele a reenvia. O Fiscal devolve ao Fiscal; o Telecom devolve ao Telecom a OP que nasceu direto nele (sem passar pelo PCP) e só enquanto ela
 *  continua direta (se o Comercial escolheu um veículo do catálogo, ela já pertence ao PCP); o resto volta ao PCP. `direta` = nasceu direto no Telecom e ainda é direta (`nasceuDiretoNoTelecom`). */
export function destinoDoReenvio(setorQueDevolveu: string | null | undefined, direta: boolean): { setor: 'Fiscal' | 'Telecom' | 'PCP'; para: string; status: string } {
  if (setorQueDevolveu === 'Fiscal') return { setor: 'Fiscal', para: 'o Fiscal', status: 'Aguarda Emissao NF' };
  if (setorQueDevolveu === 'Telecom' && direta) return { setor: 'Telecom', para: 'o Telecom', status: 'Aguardando Almox' };
  return { setor: 'PCP', para: 'o PCP', status: 'Em Espera PCP' };
}
