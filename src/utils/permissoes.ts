import type { UsuarioLogado, UsuarioParcial } from '../UsuarioLogado';
import type { Livre } from '../LivreTipos';
// ============================================
// ARQUIVO: src/utils/permissoes.ts
// Sistema de Permissões de Edição e Deleção
// ============================================

/**
 * Verifica se o usuário pode editar um registro
 * Regra: Apenas o setor que criou pode editar
 */
export function podeEditarRegistro(registro: Livre, usuarioAtual: UsuarioParcial): boolean {
  if (!usuarioAtual) return false;

  // Admin pode editar tudo
  if (usuarioAtual.perfil === 'Admin') {
    return true;
  }

  // Se não tem informação de quem criou, não pode editar
  if (!registro.criado_por_setor) {
    return false;
  }

  // Apenas o setor que criou pode editar
  return usuarioAtual.setor === registro.criado_por_setor;
}

/**
 * Verifica se o usuário pode deletar um registro
 * Regra: Apenas Admin pode deletar
 */
export function podeDeletarRegistro(usuarioAtual: UsuarioParcial): boolean {
  if (!usuarioAtual) return false;

  // Admin, ou quem recebeu a caixa "Excluir registros" no cadastro (24/11/2026, revisão de permissões; só regra de tela)
  return usuarioAtual.perfil === 'Admin' || usuarioAtual.pode_excluir_registros === true;
}

/**
 * Alterar o número de uma OPL ou de um PV JÁ PREENCHIDO: só Admin e gerentes
 * (qualquer perfil "Gerente ...": Comercial, Administrativo, Produção...).
 * A 1ª atribuição continua livre: o vendedor informa o PV ao enviar a
 * proposta e a OP nasce com o número na abertura.
 * A troca do número da OP é conferida de novo no banco (renomear_opl).
 */
export function podeAlterarNumeroOplPv(usuarioAtual: UsuarioParcial): boolean {
  // 24/11/2026: também quem recebeu a caixa "Alterar nº da OP/PV" (o banco, renomear_opl, confere a mesma marca)
  return temPoderDeGerente(usuarioAtual) || usuarioAtual?.pode_alterar_numero_op === true;
}

// ── Comercial/CRM e Licitações: a equipe tem os poderes do gerente do setor ──
// Decisão de 17/09/2026: limitar funções estava atrapalhando o processo. Quem é
// do setor pode fazer tudo que o seu gerente faz (sem virar Admin):
//   Comercial e CRM → Gerente Comercial · Licitações → Gerente de Licitações.
// As travas voltam aos poucos: basta tirar o perfil daqui (e de renomear_opl no banco).
// Continuam só com gerentes de verdade (conferem o perfil real, não este mapa):
// relatórios e relatório de vendedores, contatos de todos e filtro por operador,
// agenda da equipe e calendário de todos, aprovar cotação e cancelar análise de outra pessoa.
const GERENTE_DO_SETOR: Record<string, string> = {
  comercial: 'Gerente Comercial',
  crm: 'Gerente Comercial',
  licitacoes: 'Gerente de Licitações',
};
const semAcento = (v: string) => v.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

/** Perfil usado nas conferências de permissão: a equipe de Comercial/CRM e Licitações vale como o gerente do setor. */
export function perfilComPoderes(usuarioAtual: UsuarioParcial): string {
  const perfil = String(usuarioAtual?.perfil || '').trim();
  return GERENTE_DO_SETOR[semAcento(perfil)] || perfil;
}

/** Admin, gerente, ou equipe com os poderes do gerente (Comercial/CRM e Licitações). */
export function temPoderDeGerente(usuarioAtual: UsuarioParcial): boolean {
  return ehAdminOuGerente({ perfil: perfilComPoderes(usuarioAtual) });
}

/** Admin ou qualquer perfil "Gerente ..." (Comercial, Administrativo, Produção...). */
export function ehAdminOuGerente(usuarioAtual: UsuarioParcial): boolean {
  const perfil = String(usuarioAtual?.perfil || '').trim();
  return perfil === 'Admin' || /^gerente/i.test(perfil);
}

/**
 * Cadastrar, alterar, ativar e excluir ITEM do Cadastro de itens: SÓ o Admin (pedido do usuário em 03/12/2026, "por enquanto, até não utilizarmos mais o Focco": o código do item
 * vem do Focco e item solto no sistema desencontra os dois). Os outros perfis só consultam. Só regra de tela; a política do banco ainda é "quem entrou" para a tabela inteira,
 * porque outras telas mexem em colunas do item (estoque mínimo, marca de serial) e o banco ainda não separa escrita de criação.
 */
export const podeCadastrarItens = (usuarioAtual: UsuarioParcial): boolean => String(usuarioAtual?.perfil || '').trim() === 'Admin';

/** Passar os cards e as OPs de uma pessoa para outra (25/12/2026, PLANO_COMERCIAL D40): Admin e Gerente Comercial. Só regra de tela. */
export const podePassarCarteira = (usuarioAtual: UsuarioParcial): boolean => ['Admin', 'Gerente Comercial'].includes(String(usuarioAtual?.perfil || '').trim());

/** Copiar OP (24/11/2026): poder de gerente ou a caixa "Copiar OP" do cadastro. Só regra de tela. */
export const podeCopiarOp = (usuarioAtual: UsuarioParcial): boolean => temPoderDeGerente(usuarioAtual) || usuarioAtual?.pode_copiar_op === true;

/** Corrigir a data de uma nota já emitida (24/11/2026, decidido com o usuário): Admin, gerentes e quem recebeu a caixa; ter só a aba Fiscal não basta mais. Só regra de tela. */
export const podeCorrigirDataDaNota = (usuarioAtual: UsuarioParcial): boolean => ehAdminOuGerente(usuarioAtual) || usuarioAtual?.pode_corrigir_data_nota === true;

/**
 * Quem corrige a equipe de uma OP (quem trabalhou na adaptação e na serralheria) — decidido com o
 * usuário em 30/09/2026: Admin, qualquer "Gerente ..." (o Gerente de Produção, que faz o apontamento,
 * e o Gerente administrativo, que fatura) e quem já tem a aba "Adaptação" — a mesma gente que já
 * mexia na Equipe dentro da Produção. A trava de "até o Fiscal faturar" está em EquipeDaOp.tsx.
 */
export function podeEditarEquipeDaOp(usuarioAtual: UsuarioParcial): boolean {
  if (ehAdminOuGerente(usuarioAtual)) return true;
  const abas = usuarioAtual?.abas_permitidas;
  return Array.isArray(abas) && abas.includes('producao');
}

/**
 * Retorna mensagem de erro sobre permissão
 */
export function getMensagemPermissao(acao: string, setor: string): string {
  if (acao === 'editar') {
    return `❌ Você não tem permissão para editar.\n\nApenas o setor "${setor}" que criou este registro pode editá-lo.`;
  }

  if (acao === 'deletar') {
    return `❌ Você não tem permissão para deletar.\n\nApenas Administradores podem deletar registros.`;
  }

  return 'Você não tem permissão para esta ação.';
}

/**
 * Adiciona informação de quem criou o registro
 */
export function adicionarCriador(dados: Livre, usuarioAtual: UsuarioLogado): Livre {
  return {
    ...dados,
    criado_por: usuarioAtual.email,
    criado_por_nome: usuarioAtual.nome,
    criado_por_setor: usuarioAtual.setor, // Ex: 'Comercial', 'Engenharia', etc
    data_criacao: new Date().toISOString(),
  };
}
// ─────────────────────────────────────────────────────────────────────────────
// QUEM ENXERGA QUAIS DEMANDAS (28/09/2026)
//
// Regra combinada com o usuário:
//   colaborador → só as demandas que ele mesmo abriu;
//   gerente     → as dele e as dos colaboradores do seu setor;
//   Admin       → todas.
//
// `auth_usuarios` não tem coluna de setor: o que existe é o PERFIL. Por isso o
// setor do gerente é este mapa, e não uma consulta. Está aqui à vista de
// propósito — quando a fábrica mudar de organograma, corrige-se esta lista e
// nada mais.
// ─────────────────────────────────────────────────────────────────────────────
const EQUIPE_DO_GERENTE: Record<string, string[]> = {
  'gerente comercial':      ['Gerente Comercial', 'Comercial', 'CRM'],
  'gerente de licitacoes':  ['Gerente de Licitações', 'Licitações'],
  'gerente producao':       ['Gerente Produção', 'Producao', 'Produção', 'PCP', 'Almoxarifado',
                             'Serralheria', 'Chicote', 'Chicotes', 'Laboratório', 'Laboratorio',
                             'Engenharia', 'Qualidade'],
  'gerente administrativo': ['Gerente administrativo', 'RH', 'Compras', 'Financeiro', 'Fiscal',
                             'Logistica', 'Logística', 'Marketing'],
};

/**
 * R7 (13/10/2026): quem tem a marca "ver valores" desligada no Admin não vê valores em reais. A marca chega à sessão pelo login (função auth_login), pelo "ver como" e pela
 * atualização da sessão (DashboardTab); vazio vale como "vê" (o padrão da coluna). Antes a marca nem chegava ao navegador, então nenhuma tela podia obedecê-la.
 */
export const podeVerValores = (usuarioAtual: UsuarioParcial): boolean => usuarioAtual?.ver_valores !== false;

/**
 * `gerente` (o perfil) é gerente de quem tem o perfil `pessoa`? Usa o mesmo mapa das demandas; o próprio gerente não é gerente de si.
 * R3 (13/10/2026): é assim que o aviso de OP devolvida chega ao "gerente de quem abriu" — não existe vínculo individual no cadastro, só o perfil.
 */
export function ehGerenteDoPerfil(gerente: string, pessoa: string): boolean {
  const g = semAcento(String(gerente || ''));
  const p = semAcento(String(pessoa || ''));
  const equipe = EQUIPE_DO_GERENTE[g];
  return !!equipe && p !== g && equipe.some(e => semAcento(e) === p);
}

/**
 * Até onde a vista deste usuário alcança nas demandas.
 *   { modo: 'todas' }                    → Admin
 *   { modo: 'setor', perfis: [...] }     → gerente: o setor dele
 *   { modo: 'proprias' }                 → todo o resto
 */
export function escopoDeDemandas(usuarioAtual: UsuarioParcial): { modo: 'todas' | 'setor' | 'proprias'; perfis?: string[] } {
  const perfil = String(usuarioAtual?.perfil || '').trim();
  if (perfil === 'Admin') return { modo: 'todas' };
  const equipe = EQUIPE_DO_GERENTE[semAcento(perfil)];
  if (equipe) return { modo: 'setor', perfis: equipe };
  // gerente de um setor que ainda não está no mapa continua vendo o próprio
  // trabalho — melhor faltar gente na lista do que abrir demais sem querer
  return { modo: 'proprias' };
}

// ── Avisos do sistema (02/10/2026, pedido do usuário) ───────────────────────────────────────────────────────────────────
// Só Admin publica. Editar, pausar e excluir uma nota: só o AUTOR dela ou quem tem a marca DEV (auth_usuarios.eh_dev: Matheus e Luciano Spinelli, que são Admin e
// DEV). A marca é do cadastro e não um nome escrito aqui: assim a regra aparece no banco e muda por lá. Desde 24/12/2026 o banco confere a MESMA conta
// (políticas etapa17_autor_* de avisos_sistema, supabase/sql/etapa17_onda4e_avisos_e_plataformas.sql): mudou aqui, mudar lá.
export function podePublicarAviso(usuarioAtual: UsuarioParcial): boolean {
  return usuarioAtual?.perfil === 'Admin';
}
export function ehDev(usuarioAtual: UsuarioParcial): boolean {
  return usuarioAtual?.eh_dev === true;
}
export function ehAutorDoAviso(usuarioAtual: UsuarioParcial, aviso: Livre | null | undefined): boolean {
  const eu = String(usuarioAtual?.email || '').trim().toLowerCase();
  const autor = String(aviso?.criado_por || '').trim().toLowerCase();
  return !!eu && !!autor && eu === autor;
}
export function podeMexerNoAviso(usuarioAtual: UsuarioParcial, aviso: Livre | null | undefined): boolean {
  return podePublicarAviso(usuarioAtual) && (ehDev(usuarioAtual) || ehAutorDoAviso(usuarioAtual, aviso));
}

// ── Tela Início (09/11/2026, pedido do RH) ─────────────────────────────────────────────────────────────────────────────
// Regra do usuário em 09/11/2026 (confirmada depois de ele ter pensado em "só o perfil RH e o Admin" e voltado atrás): VER a tela Início é de todo usuário do sistema;
// EDITAR (postar slides do carrossel, mudar a ordem, tirar do ar, apagar e lançar as datas da empresa) é só do Admin e de quem recebeu a permissão no cadastro
// (Admin → Usuários → caixa "Pode postar na tela Início", coluna auth_usuarios.pode_postar_inicio). Perfil RH sozinho NÃO basta: o RH pede ao Admin a caixa.
// O banco confere de novo: a função pode_postar_inicio() das regras das tabelas e do bucket tem exatamente esta mesma conta (perfil Admin ou a marca, usuário ativo).
export function podePostarNoInicio(usuarioAtual: UsuarioParcial): boolean {
  return usuarioAtual?.perfil === 'Admin' || usuarioAtual?.pode_postar_inicio === true;
}

// ── Cadastros fiscais (26/11/2026, preparação do módulo fiscal) ───────────────────────────────────────────────────
// Quem preenche os dados fiscais de cliente, item, empresa emitente e transportadora: Admin, gerentes e quem tem a aba Fiscal (lista de abas vazia = todas, a mesma conta de `tem_alguma_aba`
// no banco). Suposição minha, a confirmar com o usuário: quem edita o cliente ou o item no Comercial/CRM vê os dados fiscais só para leitura. As tabelas das empresas e das
// transportadoras repetem a conta no banco; as de cliente e item só pedem login (como as tabelas-mãe), então para elas quem recusa é a tela.
/**
 * Quem LÊ o arquivo de notas emitidas (26/11/2026): é a mesma conta do banco (`tem_alguma_aba(['fiscal'])`: Admin, lista de abas vazia ou a aba Fiscal). Gerente sem a aba NÃO lê:
 * o banco responde "nenhuma linha", e a tela não pode dizer "sem nota guardada" a quem não tem como ver.
 */
export function podeVerArquivoFiscal(usuarioAtual: UsuarioParcial): boolean {
  if (String(usuarioAtual?.perfil || '').trim() === 'Admin') return true;
  const abas = usuarioAtual?.abas_permitidas;
  return !Array.isArray(abas) || abas.length === 0 || abas.includes('fiscal');
}

// ── Entrada de notas contra a empresa (03/12/2026, E1 de MODULO_FISCAL/PLANO_ENTRADA_DE_NOTAS.md; decisão do Matheus no mesmo dia) ──
// Quem LANÇA (carrega os XMLs): Admin ou quem tem a aba Fiscal, Financeiro ou Compras, E vê valores (o XML traz os valores). Quem LÊ a lista: essas três e a Logística; o dinheiro e o XML
// só com "Ver valores". É a mesma conta do banco (`tem_alguma_aba` + `pode_ver_valores` em `fiscal_entrada_guardar` e nas políticas): a tela só esconde o botão.
const temAlgumaAba = (usuarioAtual: UsuarioParcial, ids: string[]): boolean => {
  if (String(usuarioAtual?.perfil || '').trim() === 'Admin') return true;
  const abas = usuarioAtual?.abas_permitidas;
  return !Array.isArray(abas) || abas.length === 0 || ids.some(id => abas.includes(id));
};
/** Ver as comissões aprovadas no RH (27/12/2026): a mesma conta do banco (`pode_ver_comissoes`). Quem não vê recebe a lista VAZIA, sem erro: a tela não pode dizer que ninguém foi aprovado. */
export const podeVerComissoesAprovadas = (usuarioAtual: UsuarioParcial): boolean => temAlgumaAba(usuarioAtual, ['rh']) || (Array.isArray(usuarioAtual?.permissoes_rh) && usuarioAtual.permissoes_rh.includes('comissoes_tecnicos'));
/** Abrir um pedido de frete pela janela da OP (24/12/2026): só quem tem a aba Logística; para os outros a faixa mostra a situação sem virar atalho. */
export const podeAbrirFrete = (usuarioAtual: UsuarioParcial): boolean => temAlgumaAba(usuarioAtual, ['logistica']);
/** Roteiro de montagem (R1, 27/12/2026, decisão do Matheus): quem escreve é a aba Engenharia e o Admin (o banco confere em roteiro_ator). */
export const podeEscreverRoteiro = (usuarioAtual: UsuarioParcial): boolean => usuarioAtual?.perfil === 'Admin' || temAlgumaAba(usuarioAtual, ['engenharia']);
/** R2 (27/12/2026, D2): quem marca o roteiro na OP é a Adaptação, o Telecom e o Admin (o banco confere em roteiro_marcar). */
export const podeMarcarRoteiro = (usuarioAtual: UsuarioParcial): boolean => usuarioAtual?.perfil === 'Admin' || temAlgumaAba(usuarioAtual, ['producao', 'telecom']);
/** L3 (26/12/2026): quem abre o contrato a partir da cobrança (a locação é uma aba do Telecom). */
export const podeAbrirLocacao = (usuarioAtual: UsuarioParcial): boolean => temAlgumaAba(usuarioAtual, ['telecom']);
export const podeLerEntradaDeNotas = (usuarioAtual: UsuarioParcial): boolean => temAlgumaAba(usuarioAtual, ['fiscal', 'financeiro', 'compras', 'logistica']);
export const podeLancarEntradaDeNotas = (usuarioAtual: UsuarioParcial): boolean => temAlgumaAba(usuarioAtual, ['fiscal', 'financeiro', 'compras']) && podeVerValores(usuarioAtual);
/** E2 (03/12/2026): ligar o fornecedor de uma nota ao cadastro do Compras (e gravar o CNPJ nele). Não mexe em valores, então não pede "Ver valores"; o banco confere a mesma regra (`fiscal_entrada_fornecedor_ligar`). */
export const podeLigarFornecedorDaNota = (usuarioAtual: UsuarioParcial): boolean => temAlgumaAba(usuarioAtual, ['fiscal', 'financeiro', 'compras']);
// 08/12/2026, decisão do Matheus: nota de SERVIÇO é só do Fiscal e do Financeiro (muitas são de pessoas que prestam serviço como MEI: o nome e quanto recebem). O banco confere a mesma regra.
export const podeLerNotasDeServico = (usuarioAtual: UsuarioParcial): boolean => temAlgumaAba(usuarioAtual, ['fiscal', 'financeiro']);
export const podeLancarNotasDeServico = (usuarioAtual: UsuarioParcial): boolean => podeLerNotasDeServico(usuarioAtual) && podeVerValores(usuarioAtual);
// 08/12/2026, decisão do Matheus: o TIPO da nota de entrada é confirmado e mudado só pelo Fiscal e pelo Financeiro (o Compras vê). O banco confere a mesma regra (`fiscal_entrada_classificar`).
export const podeClassificarEntrada = (usuarioAtual: UsuarioParcial): boolean => temAlgumaAba(usuarioAtual, ['fiscal', 'financeiro']);
/** E4 (09/12/2026): ligar o produto de uma nota de entrada ao item do nosso cadastro. Os mesmos que ligam o fornecedor; o banco confere (`fiscal_produto_ligar`). */
export const podeLigarProdutoDaNota = (usuarioAtual: UsuarioParcial): boolean => temAlgumaAba(usuarioAtual, ['fiscal', 'financeiro', 'compras']);
/** E7 (09/12/2026): conferir a nota de entrada contra o pedido de compra e ligar ou desligar a nota de um fornecedor do pedido. A Logística entra porque é ela quem digita a NF no recebimento. O banco confere a mesma regra (`compras_conferencia_pode`). */
export const podeConferirNotasDoPedido = (usuarioAtual: UsuarioParcial): boolean => temAlgumaAba(usuarioAtual, ['fiscal', 'financeiro', 'compras', 'logistica']);
/** Emissor, F1 (23/12/2026): quem vê o painel das notas que o emissor entrega (as mesmas abas da entrada de notas; o banco confere a mesma regra na leitura). */
export const podeVerOEmissor = (usuarioAtual: UsuarioParcial): boolean => temAlgumaAba(usuarioAtual, ['fiscal', 'financeiro', 'compras']);
/** O botão "Ler agora": Admin ou quem tem a aba Fiscal. O banco confere a mesma regra em `emissor_pode_rodar`, e a função de servidor a repete com o crachá de quem chamou. */
export const podeLerOEmissorAgora = (usuarioAtual: UsuarioParcial): boolean => temAlgumaAba(usuarioAtual, ['fiscal']);
/** Ligar e desligar o recebimento, a ciência automática e o ambiente: só o Admin (`emissor_empresa_gravar` confere). */
export const podeConfigurarOEmissor = (usuarioAtual: UsuarioParcial): boolean => String(usuarioAtual?.perfil || '').trim() === 'Admin';
/** E7: mudar a tolerância da conferência (a diferença aceita entre o pedido e a nota): só o Admin e o gerente com a aba Financeiro, sempre com motivo. O banco confere (`compras_tolerancia_gravar`). */
/** Contas a pagar (P1, 10/12/2026, decisão do Matheus): só o Financeiro com "Ver valores" e o Admin veem e mexem nos títulos (todos têm valor e vencimento). O banco confere a mesma regra (`financeiro_titulos_le`, `financeiro_titulo_gravar`). */
// Cartões (16/12/2026): quem diz como a compra foi paga (o banco confere de novo): Compras e Financeiro.
export const podeInformarPagamento = (usuarioAtual: UsuarioParcial): boolean => temAlgumaAba(usuarioAtual, ['compras', 'financeiro']);

/** Mercado Livre (17/12/2026): ver as compras e trazer a nota é do Compras e do Financeiro (é `podeInformarPagamento`); juntar numa cobrança é só do Financeiro. */
export const podeJuntarNoMercadoLivre = (usuarioAtual: UsuarioParcial): boolean => temAlgumaAba(usuarioAtual, ['financeiro']);

/** Cadastrar cartão e lançar gasto avulso no cartão: só o Financeiro. */
export const podeCuidarDosCartoes = (usuarioAtual: UsuarioParcial): boolean => temAlgumaAba(usuarioAtual, ['financeiro']);

export const podeVerContasAPagar = (usuarioAtual: UsuarioParcial): boolean => temAlgumaAba(usuarioAtual, ['financeiro']) && podeVerValores(usuarioAtual);
/** "Ver saldos e extratos" (decisão de 03/12/2026, feita em 26/12): o Admin ou quem tem a marca em Admin › Usuários. Cobre a conciliação bancária e o saldo do Fluxo de caixa;
 *  ter a aba Financeiro não basta. O banco confere a mesma conta (`pode_ver_saldos`). */
export const podeVerSaldos = (usuarioAtual: UsuarioParcial): boolean => usuarioAtual?.perfil === 'Admin' || usuarioAtual?.ver_saldos === true;
/** Saída conjunta de OPs de envio (11/12/2026, decisão do Matheus): pedir, incluir, tirar uma OP e desfazer = o Comercial, os gerentes e o Admin (a mesma turma que pausa a OP).
 *  O banco confere a mesma regra (`op_saida_conjunta_pode_pedir`). */
export const podePedirSaidaConjunta = (usuarioAtual: UsuarioParcial): boolean => temPoderDeGerente(usuarioAtual);
/** Registrar a saída do grupo = a Logística, os gerentes e o Admin (`op_saida_conjunta_pode_registrar`). */
export const podeRegistrarSaidaConjunta = (usuarioAtual: UsuarioParcial): boolean => ehAdminOuGerente(usuarioAtual) || temAlgumaAba(usuarioAtual, ['logistica']);

export const podeMudarToleranciaDaConferencia = (usuarioAtual: UsuarioParcial): boolean => {
  const perfil = String(usuarioAtual?.perfil || '').trim();
  return perfil === 'Admin' || (/^gerente/i.test(perfil) && temAlgumaAba(usuarioAtual, ['financeiro']));
};

export function podeEditarCadastroFiscal(usuarioAtual: UsuarioParcial): boolean {
  if (ehAdminOuGerente(usuarioAtual)) return true;
  const abas = usuarioAtual?.abas_permitidas;
  return !Array.isArray(abas) || abas.length === 0 || abas.includes('fiscal');
}

// ── Serviços de terceiros (22/11/2026, pedido do usuário; PLANO_SERVICOS_TERCEIROS.md) ───────────────────────────────────────────────
// Cadastro de PRESTADORES: Admin, qualquer "Gerente …" e quem tem a aba Adaptação (`producao`; lista de abas vazia = todas, a mesma regra do menu). É a conta da função do banco
// `terceiros_pode_gerir_prestadores()`, que as políticas da tabela usam: a tela só esconde o botão, quem recusa é o banco. Os TIPOS de serviço são só do Admin (`eh_admin()` no banco).
// As duas regras são suposições minhas, a confirmar com o usuário (plano, seção 6). Na fatia T1 a aba só aparece para quem cadastra; da T2 em diante todos veem e todos pedem.
// 02/12/2026 (pedido do usuário): permissões FINAS de Serviços de terceiros, dadas pessoa a pessoa em Admin → Usuários (`auth_usuarios.permissoes_terceiros`, lista de texto).
// SÓ SOMAM ao que a pessoa já podia; o banco repete a conta (`terceiros_tem` nas funções `terceiros_*`), a tela só esconde o botão. Os ids são os mesmos do SQL.
export type PermissaoDeTerceiros = 'agendar' | 'realizar' | 'cancelar' | 'editar' | 'pagamento' | 'saida' | 'ordem' | 'prestadores' | 'tipos' | 'contrato';
export function temPermissaoDeTerceiros(usuarioAtual: UsuarioParcial, permissao: PermissaoDeTerceiros): boolean {
  const lista = (usuarioAtual as { permissoes_terceiros?: unknown } | null | undefined)?.permissoes_terceiros;
  return Array.isArray(lista) && lista.includes(permissao);
}
export function podeGerirPrestadoresDeTerceiros(usuarioAtual: UsuarioParcial): boolean {
  if (ehAdminOuGerente(usuarioAtual)) return true;
  if (temPermissaoDeTerceiros(usuarioAtual, 'prestadores')) return true;
  // 24/11/2026 (pedido do usuário): o Admin pode dar a permissão a uma pessoa (Admin → Usuários, caixa "Pode gerir serviços de terceiros"); o banco repete a conta
  if (usuarioAtual?.pode_gerir_terceiros === true) return true;
  const abas = usuarioAtual?.abas_permitidas;
  return !Array.isArray(abas) || abas.length === 0 || abas.includes('producao');
}
// 24/11/2026 (pedido do usuário): os TIPOS de serviço também podem ser dados pessoa a pessoa, pela mesma caixa "Pode gerir serviços de terceiros" (o banco confere em terceiros_pode_gerir_tipos).
export function podeEditarTiposDeTerceiros(usuarioAtual: UsuarioParcial): boolean {
  return usuarioAtual?.perfil === 'Admin' || usuarioAtual?.pode_gerir_terceiros === true || temPermissaoDeTerceiros(usuarioAtual, 'tipos');
}
// T4 (23/11/2026, decidido com o usuário): montar, enviar, alterar, cancelar e fechar a ORDEM DE SERVIÇO EM LOTE é do Admin, dos gerentes e da Adaptação (a mesma conta de quem cadastra prestador);
// quem só pediu o serviço vê a ordem e o selo, mas não mexe. É a conta da função do banco `terceiros_pode_ordem`, que as funções `terceiros_ordem_*` conferem de novo.
// O texto do MODELO DO CONTRATO (as cláusulas) é só do Admin: o banco confere em `terceiros_config_salvar`.
// 02/12/2026: a ordem em lote tem permissão própria ("ordem"); quem cadastra prestador só por causa da permissão "prestadores" NÃO monta ordem (o banco, em terceiros_pode_ordem, faz a mesma conta).
export const podeMontarOrdemDeTerceiros = (usuarioAtual: UsuarioParcial): boolean =>
  ehAdminOuGerente(usuarioAtual) || usuarioAtual?.pode_gerir_terceiros === true || temPermissaoDeTerceiros(usuarioAtual, 'ordem')
  || (!Array.isArray(usuarioAtual?.abas_permitidas) || usuarioAtual.abas_permitidas.length === 0 || usuarioAtual.abas_permitidas.includes('producao'));
export const podeEditarModeloDoContrato = (usuarioAtual: UsuarioParcial): boolean => usuarioAtual?.perfil === 'Admin' || temPermissaoDeTerceiros(usuarioAtual, 'contrato');

// ── Parecer da análise entre setores (07/10/2026, pedido do usuário) ───────────────────────────────────────────────────
// Depois de concluído, o parecer de um setor (analise_setores.notas) pode ser editado SÓ por quem fez a análise (analise_setores.analisado_por): nem Admin nem
// Gerente — foi o que o usuário pediu, para o parecer continuar sendo a palavra de quem o assinou. A comparação é pelo nome (ou e-mail), sem diferenciar maiúscula,
// como em podeCancelarAnalise; e, como o resto do sistema, é regra de tela (o login é próprio, não o do Supabase).
export function ehAutorDaAnalise(usuarioAtual: UsuarioParcial, setor: Livre): boolean {
  const autor = String(setor?.analisado_por || '').trim().toLowerCase();
  if (!autor) return false;
  return autor === String(usuarioAtual?.nome || '').trim().toLowerCase()
      || autor === String(usuarioAtual?.email || '').trim().toLowerCase();
}
export function podeEditarParecerDaAnalise(usuarioAtual: UsuarioParcial, setor: Livre): boolean {
  return setor?.status === 'analisado' && ehAutorDaAnalise(usuarioAtual, setor);
}

// ── Atualização (andamento) dos cards de Comercial e Licitações (07/10/2026, decidido com o usuário) ───────────────────────────────────────────
// Editar uma atualização já registrada: só o AUTOR dela e quem tem a marca DEV (a mesma regra dos avisos do sistema). Admin e gerente, por si, não editam a palavra de outra pessoa.
// O autor é comparado por nome ou e-mail, sem diferenciar maiúscula (crm_historico guarda só o nome; licitacao_documentos guarda os dois).
export function podeEditarAtualizacao(usuarioAtual: UsuarioParcial, autorNome?: unknown, autorEmail?: unknown): boolean {
  if (ehDev(usuarioAtual)) return true;
  const eu = [usuarioAtual?.nome, usuarioAtual?.email].map(v => String(v || '').trim().toLowerCase()).filter(Boolean);
  const autor = [autorNome, autorEmail].map(v => String(v || '').trim().toLowerCase()).filter(Boolean);
  return eu.some(v => autor.includes(v));
}

/**
 * G5 (20/10/2026): quem é copiado numa garantia recebe o aviso mesmo sem ter a aba SAC liberada, e o link do aviso abre SÓ a Garantia dentro da tela SAC (as outras abas ficam fechadas).
 * Voltou a valer em 26/11/2026: desde a Fase 1 do plano de endereços toda troca de tela confere a permissão da tela, e o aviso dessa pessoa caía em "sem acesso". A casca (DashboardTab) usa esta regra
 * para deixar a tela SAC abrir para ela pelo endereço, mas NÃO a põe no menu; quem decide o que ela vê lá dentro é o SacTab (só a Garantia) e a regra de cada ficha (quem abriu, o responsável, os copiados).
 * Mesma regra de visibilidade do menu (DashboardTab.isVisible): Admin e lista de abas vazia (= todas) têm a aba.
 */
/**
 * Simulador de viagens (pedido do usuário em 09/12/2026): quem faz orçamento no Comercial, no CRM e nas Licitações usa o Simulador mesmo sem ter a aba Viagens. Para essas pessoas a tela Viagens
 * abre SÓ com o Simulador (não lê nem lista viagem nenhuma); a casca (DashboardTab) a põe no menu. Quem tem a aba Viagens (ou é Admin, ou tem a lista de abas vazia = todas) vê a tela inteira.
 * As abas que contam são as mesmas que valem como "Comercial" na parte do Comercial da viagem (permissoesDaViagem).
 */
export const soSimuladorDeViagens = (u: Livre) => {
  if (!u || u.perfil === 'Admin') return false;
  const abas = u.abas_permitidas;
  return Array.isArray(abas) && abas.length > 0 && !abas.includes('viagens') && ['crm', 'licitacoes', 'comercial'].some(a => abas.includes(a));
};

export const semAcessoAoSac = (u: Livre) => {
  if (!u || u.perfil === 'Admin') return false;
  const abas = u.abas_permitidas;
  return Array.isArray(abas) && abas.length > 0 && !abas.includes('sac');
};
