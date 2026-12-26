import type { Livre } from './LivreTipos';
// Catálogo das permissões do cadastro de usuários (Admin → Usuários), na ordem e com os nomes do MENU do sistema.
// 24/11/2026 (pedido do usuário: "revisão geral de permissões"): antes as 33 abas apareciam numa lista corrida com a numeração antiga ("2b. Demandas Avulsas",
// "8. Producao") e as permissões extras na ordem em que foram criadas. Aqui tudo fica agrupado como o menu lateral e com o mesmo nome que a pessoa vê nele.
// Só ORGANIZA: os ids são os de sempre (auth_usuarios.abas_permitidas e as colunas das permissões extras); nada do que já está gravado muda.

export type AbaDoCatalogo = { id: string; rotulo: string; ajuda?: string };
export type GrupoDeAbas = { titulo: string; abas: AbaDoCatalogo[] };

export const GRUPOS_DE_ABAS: GrupoDeAbas[] = [
  { titulo: 'Início e rotina', abas: [
    { id: 'dashboard', rotulo: 'Dashboard', ajuda: 'Sempre liberado para todos.' },
    { id: 'ajustes', rotulo: 'Demandas gerais' },
  ] },
  { titulo: 'Comercial', abas: [
    { id: 'comercial', rotulo: 'Comercial (propostas e OPs)' },
    { id: 'crm', rotulo: 'Comercial / CRM' },
    { id: 'licitacoes', rotulo: 'Licitações' },
    { id: 'cotacoes', rotulo: 'Cotações' },
    { id: 'clientes', rotulo: 'Clientes' },
    { id: 'marketing', rotulo: 'Marketing' },
    { id: 'viagens', rotulo: 'Viagens' },
  ] },
  { titulo: 'Preços e cadastros', abas: [
    { id: 'formacao_precos', rotulo: 'Formação de preços' },
    { id: 'cadastro_itens', rotulo: 'Cadastro de itens' },
    { id: 'cadastro_produtos', rotulo: 'Produtos e mercadorias' },
  ] },
  { titulo: 'Controle de produção', abas: [
    { id: 'engenharia', rotulo: 'Engenharia' },
    { id: 'pcp', rotulo: 'PCP' },
    { id: 'almoxarifado', rotulo: 'Almoxarifado' },
    { id: 'compras', rotulo: 'Compras' },
  ] },
  { titulo: 'Produção', abas: [
    { id: 'producao', rotulo: 'Adaptação' },
    { id: 'serralheria', rotulo: 'Serralheria' },
    { id: 'chicotes', rotulo: 'Chicotes' },
    { id: 'laboratorio', rotulo: 'Laboratório' },
    { id: 'telecom', rotulo: 'Telecom' },
  ] },
  { titulo: 'Logística', abas: [
    { id: 'logistica', rotulo: 'Logística In/Out' },
    { id: 'vistorias', rotulo: 'Vistorias de pátio' },
  ] },
  { titulo: 'Administrativo', abas: [
    { id: 'financeiro', rotulo: 'Financeiro' },
    { id: 'fiscal', rotulo: 'Fiscal' },
    { id: 'rh', rotulo: 'RH' },
    { id: 'relatorios', rotulo: 'Relatórios' },
  ] },
  { titulo: 'SAC', abas: [
    { id: 'sac', rotulo: 'SAC' },
    { id: 'nfc', rotulo: 'Dossiê NFC' },
  ] },
  { titulo: 'Sistema', abas: [
    { id: 'admin', rotulo: 'Admin', ajuda: 'A tela de administração do sistema (usuários, perfis, configurações).' },
  ] },
];

/** Telas que TODOS veem, sem depender de marcar nada (a regra está em DashboardTab.isVisible). */
export const TELAS_PARA_TODOS = 'Início, Calendário, Ponto, Minhas solicitações, Manuais, Painel TV e Serviços de terceiros';

export const IDS_DAS_ABAS: string[] = GRUPOS_DE_ABAS.flatMap(g => g.abas.map(a => a.id));

// ── Permissões extras: cada uma é uma coluna do usuário (campo) ou um item de uma lista (campo + valor) ──────────────────────────────────────
export type Extra = {
  /** Chave única da caixa. */
  chave: string;
  rotulo: string;
  ajuda?: string;
  /** Coluna booleana de auth_usuarios. */
  campo?: string;
  /** Lista (coluna array de texto) e o valor que esta caixa liga nela. */
  lista?: 'permissoes_crm' | 'permissoes_rh' | 'permissoes_terceiros';
  valor?: string;
  /** Quando a coluna é vazia = ligado (padrão "vê valores"). */
  ligadaPorPadrao?: boolean;
};
export type GrupoDeExtras = { titulo: string; extras: Extra[] };

export const GRUPOS_DE_EXTRAS: GrupoDeExtras[] = [
  { titulo: 'Comercial', extras: [
    { chave: 'crm_vendedores', lista: 'permissoes_crm', valor: 'relatorio_vendedores', rotulo: 'Relatório por vendedor (CRM)' },
    { chave: 'crm_totais', lista: 'permissoes_crm', valor: 'totais_vendas', rotulo: 'Totais de vendas (CRM)' },
    { chave: 'crm_faturamentos', lista: 'permissoes_crm', valor: 'painel_faturamentos', rotulo: 'Painel de faturamentos (CRM)' },
    { chave: 'anexos_licit', campo: 'pode_deletar_anexos', rotulo: 'Excluir anexos em Licitações' },
    { chave: 'alerta_analise', campo: 'recebe_alerta_analise', rotulo: 'Receber alertas de Análise Orçamentária' },
  ] },
  { titulo: 'Compras e Financeiro', extras: [
    { chave: 'aprova_compra', campo: 'pode_aprovar_compra', rotulo: 'Aprovar compra', ajuda: 'Vale para os dois caminhos: alçada por valor e aprovação do departamento.' },
    { chave: 'tarefas_fin', campo: 've_todas_tarefas_financeiro', rotulo: 'Ver todas as tarefas do Financeiro', ajuda: 'Desmarcado, a pessoa vê só as tarefas de que é responsável.' },
    { chave: 'ver_valores', campo: 'ver_valores', ligadaPorPadrao: true, rotulo: 'Ver valores financeiros (valor total, mão de obra etc.)', ajuda: 'Desmarcado, a pessoa não vê valores em reais nas telas.' },
    { chave: 'ver_saldos', campo: 'ver_saldos', rotulo: 'Ver saldos e extratos dos bancos', ajuda: 'Conciliação bancária e o saldo no Fluxo de caixa. Ter a aba Financeiro não basta; o Admin sempre vê.' },
  ] },
  { titulo: 'RH', extras: [
    { chave: 'autorizar_rh', campo: 'pode_autorizar_rh', rotulo: 'Emitir autorizações (RH)' },
    { chave: 'rh_comissoes', lista: 'permissoes_rh', valor: 'comissoes_tecnicos', rotulo: 'Ver só as Comissões de técnicos', ajuda: 'Só vale se a aba RH acima NÃO estiver marcada: com a aba RH a pessoa já vê as comissões dentro dela.' },
  ] },
  { titulo: 'Ações sensíveis (soma ao que o perfil já faz)', extras: [
    { chave: 'excluir_op', campo: 'pode_excluir_op', rotulo: 'Excluir OP', ajuda: 'Só Admin e gerentes excluem OP por padrão. Sempre com motivo; a OP não é apagada, só some das telas.' },
    { chave: 'numero_op', campo: 'pode_alterar_numero_op', rotulo: 'Alterar o nº da OP e o PV já preenchidos', ajuda: 'Por padrão: Admin, gerentes e a equipe de Comercial, CRM e Licitações. A primeira atribuição do número é livre para todos.' },
    { chave: 'copiar_op', campo: 'pode_copiar_op', rotulo: 'Copiar OP', ajuda: 'Por padrão: quem tem poder de gerente (Admin, gerentes, Comercial, CRM e Licitações).' },
    { chave: 'excluir_formacao', campo: 'pode_excluir_formacao', rotulo: 'Excluir qualquer formação de preços', ajuda: 'Por padrão: Admin e gerentes excluem qualquer uma; quem criou exclui só a sua.' },
    { chave: 'data_nota', campo: 'pode_corrigir_data_nota', rotulo: 'Corrigir a data de uma nota emitida (Fiscal)', ajuda: 'Só Admin, gerentes e quem tem esta caixa corrigem; ter só a aba Fiscal não basta.' },
    { chave: 'excluir_registros', campo: 'pode_excluir_registros', rotulo: 'Excluir registros (hoje: cadastro de clientes)', ajuda: 'Por padrão só o Admin.' },
  ] },
  { titulo: 'Telas com edição restrita', extras: [
    { chave: 'postar_inicio', campo: 'pode_postar_inicio', rotulo: 'Postar na tela Início (slides do carrossel e datas da empresa)', ajuda: 'Todo mundo vê a tela Início; só o Admin e quem tem esta caixa edita.' },
    { chave: 'gerir_terceiros', campo: 'pode_gerir_terceiros', rotulo: 'Gerir serviços de terceiros (cadastrar prestadores e tipos de serviço, montar a ordem em lote)', ajuda: 'Prestadores e a ordem em lote: Admin, gerentes e quem tem a aba Adaptação já podem. Os tipos de serviço só o Admin e quem tem esta caixa. O modelo do contrato continua só do Admin.' },
  ] },
  // 02/12/2026 (pedido do usuário: "o máximo de controle de permissões possível" na tela de Serviços de terceiros): cada ação é uma caixa. Todas SOMAM ao que a pessoa já podia
  // (quem pediu o serviço segue mexendo no dele; Admin e gerentes seguem com tudo). Os ids são os de `terceiros_tem` no banco (supabase/sql/terceiros_permissoes_finas.sql).
  { titulo: 'Serviços de terceiros (soma ao que o perfil já faz)', extras: [
    { chave: 'terc_agendar', lista: 'permissoes_terceiros', valor: 'agendar', rotulo: 'Agendar serviços de terceiros (marcar, mudar e tirar o dia e o prestador)', ajuda: 'Vale para qualquer serviço, mesmo que a pessoa não o tenha pedido. Por padrão marcam o dia: quem pediu, os gerentes, o Admin e, nos tipos da Adaptação, a Adaptação.' },
    { chave: 'terc_realizar', lista: 'permissoes_terceiros', valor: 'realizar', rotulo: 'Dar serviços de terceiros como realizados (e reabrir)', ajuda: 'Informa o dia e o valor final cobrado. Vale para qualquer serviço.' },
    { chave: 'terc_cancelar', lista: 'permissoes_terceiros', valor: 'cancelar', rotulo: 'Cancelar serviços de terceiros', ajuda: 'Sempre com motivo; o pedido não é apagado. Vale para qualquer serviço.' },
    { chave: 'terc_editar', lista: 'permissoes_terceiros', valor: 'editar', rotulo: 'Alterar dados dos serviços de terceiros (descrição, peças, prestador, valor combinado, anexos)', ajuda: 'Vale para qualquer serviço que ainda não foi realizado nem entrou numa ordem em lote.' },
    { chave: 'terc_pagamento', lista: 'permissoes_terceiros', valor: 'pagamento', rotulo: 'Pedir ao Financeiro o pagamento de serviços de terceiros', ajuda: 'O serviço precisa estar realizado. O pedido vira cartão em Financeiro › Pagamentos de terceiros.' },
    { chave: 'terc_saida', lista: 'permissoes_terceiros', valor: 'saida', rotulo: 'Ligar a saída da Vistoria de pátio a serviços de terceiros', ajuda: 'Liga e desliga a saída (com motivo) em qualquer serviço.' },
    { chave: 'terc_ordem', lista: 'permissoes_terceiros', valor: 'ordem', rotulo: 'Mexer na ordem de serviço em lote (montar, enviar, alterar, fechar e cancelar)', ajuda: 'Por padrão: Admin, gerentes e quem tem a aba Adaptação.' },
    { chave: 'terc_prestadores', lista: 'permissoes_terceiros', valor: 'prestadores', rotulo: 'Cadastrar e corrigir prestadores de terceiros', ajuda: 'Por padrão: Admin, gerentes e quem tem a aba Adaptação.' },
    { chave: 'terc_tipos', lista: 'permissoes_terceiros', valor: 'tipos', rotulo: 'Cadastrar e corrigir tipos de serviço de terceiros', ajuda: 'Por padrão só o Admin.' },
    { chave: 'terc_contrato', lista: 'permissoes_terceiros', valor: 'contrato', rotulo: 'Editar e aprovar o modelo do contrato de terceiros', ajuda: 'Cláusulas e dados das empresas. Por padrão só o Admin. Mudar qualquer coisa depois de aprovado tira a aprovação.' },
  ] },
];

export const TODOS_OS_EXTRAS: Extra[] = GRUPOS_DE_EXTRAS.flatMap(g => g.extras);
/** As colunas de lista de auth_usuarios (cada uma guarda vários itens de permissão). */
export const LISTAS_DE_PERMISSAO = ['permissoes_crm', 'permissoes_rh', 'permissoes_terceiros'] as const;

/** A caixa está marcada para esta pessoa (`u` = o formulário ou a linha de auth_usuarios)? */
export function extraLigada(u: Livre, e: Extra): boolean {
  if (e.lista) return Array.isArray(u?.[e.lista]) && u[e.lista].includes(e.valor);
  const v = u?.[e.campo as string];
  return e.ligadaPorPadrao ? v !== false : v === true;
}

/** Os campos a gravar quando a caixa muda. */
export function mudarExtra(u: Livre, e: Extra, ligar: boolean): Record<string, unknown> {
  if (e.lista) {
    const atual: string[] = Array.isArray(u?.[e.lista]) ? u[e.lista] : [];
    return { [e.lista]: ligar ? Array.from(new Set([...atual, e.valor as string])) : atual.filter(x => x !== e.valor) };
  }
  return { [e.campo as string]: ligar };
}

/** Os nomes curtos do que a pessoa tem além das abas, para a lista de usuários. */
export function resumoDosExtras(u: Livre): string[] {
  return TODOS_OS_EXTRAS.filter(e => e.ligadaPorPadrao ? !extraLigada(u, e) : extraLigada(u, e)).map(e => e.ligadaPorPadrao ? 'Sem ver valores' : e.rotulo.replace(/ \(.*$/, ''));
}

// ── Modelos de perfil (admin_perfis_sistema.extras; 24/11/2026) ────────────────────────────────────────────────────────────────────────────
// O modelo guarda só o que LIGA ({campo: true, permissoes_crm: [...], permissoes_rh: [...]}). Aplicar o modelo a uma pessoa liga estas permissões e NUNCA tira as que ela já tem:
// permissões como "aprovar compra" são dadas pessoa a pessoa, e um perfil sem a caixa não pode apagá-las. (As abas continuam sendo substituídas, como sempre foram.)
// "Ver valores" fica fora do modelo: a caixa vem ligada para todos e o modelo só liga.
const EXTRAS_DO_MODELO = TODOS_OS_EXTRAS.filter(e => !e.ligadaPorPadrao);

/** As caixas marcadas no formulário do modelo, no formato guardado. */
export function extrasMarcadosDoForm(form: Livre): Livre {
  const r: Livre = {};
  for (const e of EXTRAS_DO_MODELO) {
    if (e.lista) { const v = Array.isArray(form?.[e.lista]) ? form[e.lista] : []; if (v.length) r[e.lista] = Array.from(new Set([...(r[e.lista] || []), ...v])); }
    else if (form?.[e.campo as string] === true) r[e.campo as string] = true;
  }
  return r;
}

/** O formulário do modelo a partir do que está guardado. */
export function formDosExtras(extras: Livre): Livre {
  const f: Livre = { permissoes_crm: [], permissoes_rh: [], permissoes_terceiros: [] };
  for (const e of EXTRAS_DO_MODELO) if (!e.lista) f[e.campo as string] = extras?.[e.campo as string] === true;
  for (const lista of LISTAS_DE_PERMISSAO) if (Array.isArray(extras?.[lista])) f[lista] = extras[lista];
  return f;
}

/** O que o modelo liga numa pessoa (o formulário dela é `u`): só acrescenta. */
export function ligarExtrasDoModelo(u: Livre, extras: Livre): Record<string, unknown> {
  const patch: Record<string, unknown> = {};
  for (const e of EXTRAS_DO_MODELO) {
    if (e.lista) continue;
    if (extras?.[e.campo as string] === true) patch[e.campo as string] = true;
  }
  for (const lista of LISTAS_DE_PERMISSAO) {
    if (Array.isArray(extras?.[lista]) && extras[lista].length) patch[lista] = Array.from(new Set([...(Array.isArray(u?.[lista]) ? u[lista] : []), ...extras[lista]]));
  }
  return patch;
}

/** Quantas permissões extras o modelo liga (para a lista de perfis). */
export const contarExtrasDoModelo = (extras: Livre): number =>
  EXTRAS_DO_MODELO.filter(e => e.lista ? false : extras?.[e.campo as string] === true).length
  + LISTAS_DE_PERMISSAO.reduce((n, lista) => n + (Array.isArray(extras?.[lista]) ? extras[lista].length : 0), 0);
