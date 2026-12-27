// Tipos de domínio da Formação de Preços (PLANO_TIPAGEM.md, leva 20, 30/11/2026: a `FormacaoPrecosTab` tinha 219 `any` explícitos).
// A linha da formação (`cotacoes_precos`) já tem tipo em `DominioTipos.ts` (`Formacao`); aqui ficam só as peças que moram em colunas jsonb
// (os itens e os parâmetros globais) e o que a tela monta em cima delas.
import type { Database } from './banco/tipos.formacao';
import type { Totais } from './FormacaoCalculo';

/** Os parâmetros globais da formação (`cotacoes_precos.parametros_globais`): valem para todos os itens enquanto "usar globais" está marcado. */
export type ParamsDaFormacao = {
  ptax_dolar: number;
  ptax_euro: number;
  difal_pct: number;
  imposto_pct: number;
  custo_fixo_pct: number;
  lote_qtd: number;
  markup_pct: number;
  /** Quantidade de cada item do edital. Chave = "lote::item" (ver `qtdDoItem`). */
  lote_por_grupo: Record<string, number>;
  /** Quantidade de cada subgrupo de um item ("lote::item::subgrupo"). */
  qtd_subgrupo: Record<string, number>;
  /** O que se escreve em "Observações da Cotação" (27/12/2026: antes não era guardado em lugar nenhum). Vazio = a chave nem vai. */
  observacoes_cotacao?: string;
};

/** Uma linha (componente) da formação, como a tela e o banco a guardam (`cotacoes_precos.itens`, jsonb). Os campos numéricos vêm às vezes como texto digitado. */
export type ItemDaFormacao = {
  _id: string;
  lote_nome: string;
  grupo_nome: string;
  subgrupo_nome?: string | null;
  produto: string;
  marca: string;
  modelo: string;
  fornecedor: string;
  qt: number | string;
  moeda: string;
  custo_unit: number | string;
  ipi_pct: number | string;
  st_pct: number | string;
  tipo_calculo: string;
  markup_pct: number | string;
  difal_pct: number | string;
  imposto_pct: number | string;
  custo_fixo_pct: number | string;
  prazo_entrega: string;
  garantia: string;
  fornecedor_regime: string;
  ncm: string;
  origem_produto: string;
  icms_pct: number | string;
  iss_pct: number | string;
  /** O item do cadastro, quando a linha veio do catálogo (25/12/2026): é o que permite comparar com o custo da última nota de entrada. Some se a descrição é digitada à mão. */
  item_id?: string;
  /** Preenchidos quando a linha veio de um kit (produto composto) do catálogo. */
  kit_id?: string;
  kit_nome?: string;
  observacao_kit?: string;
};

/** O que a conta (`calcItem`) devolve para UMA linha, por unidade do componente e no total da linha. */
export type ResultadoDoItem = {
  custoUnitBrl: number;
  custoTotal: number;
  valorUnit: number;
  valorTotal: number;
  totalDifal: number;
  totalImposto: number;
  margem: number;
  lucroPct: number;
  validacao: 'OK' | 'ERRO';
};

/** Um item do catálogo (`cadastro_itens`) como a busca da formação o lê, já com custo e markup vindos da tabela de valores. */
export type ItemDoCatalogo = {
  id: string;
  codigo?: string | null;
  nome: string;
  marca?: string | null;
  fornecedor?: string | null;
  unidade?: string | null;
  moeda?: string | null;
  ipi_pct?: number | null;
  st_pct?: number | null;
  tipo_calculo?: string | null;
  difal_pct?: number | null;
  imposto_pct?: number | null;
  compra_multiplo?: number | null;
  custo_unit?: number | null;
  markup_pct?: number | null;
  custo_fixo_pct?: number | null;
};

/** Um produto composto (`cadastro_produtos`) como a busca da formação o lê. */
export type ProdutoDoCatalogo = {
  id: string;
  codigo?: string | null;
  nome: string;
  categoria?: string | null;
  unidade?: string | null;
  preco_venda?: number | null;
  markup_pct?: number | null;
  difal_pct?: number | null;
  imposto_pct?: number | null;
  custo_fixo_pct?: number | null;
};

/** Uma categoria da formação (`formacao_precos_tipos`). */
export type CategoriaDaFormacao = { id: string; nome: string; ativo?: boolean | null };

/** A OP/OS que a busca da formação mostra (`oples`). */
export type OpDaBusca = { id: string; opl: string; cliente_nome: string | null; status_geral: string | null };

/** O que a tela guarda sobre o último a mexer na formação aberta. */
export type UltimaAlteracao = { em: string; por: string | null };

/** A que processo a formação está ligada quando a tela é aberta de dentro de um card do CRM ou de uma licitação. */
export type VinculoDaFormacao = { tipo: string; id: string };

/** A ficha SEM PREÇO de uma formação (função do banco `formacao_fichas`): o que qualquer setor pode saber. Quem vê a formação inteira é decidido pelo banco (Etapa 17, onda 6e). */
export type FichaDaFormacao = Pick<Database['public']['Tables']['cotacoes_precos']['Row'],
  'id' | 'nome' | 'versao' | 'versao_raiz_id' | 'status' | 'vencedora' | 'criado_em' | 'criado_por' | 'numero_cotacao' | 'orgao_cliente'>;
/** Os itens SEM PREÇO da formação de um card ou de uma licitação (função `formacao_itens_da_venda`): servem para lançar a OP e montar a lista da ata. */
export type FormacaoDaVenda = Pick<FichaDaFormacao, 'id' | 'nome' | 'versao' | 'status' | 'vencedora' | 'criado_em'> & {
  /** achada pela tabela de vínculos; falso = só pela coluna antiga da própria formação */
  por_vinculo: boolean;
  itens: Partial<Pick<ItemDaFormacao, 'produto' | 'qt' | 'marca' | 'modelo' | 'lote_nome' | 'grupo_nome' | 'subgrupo_nome' | 'kit_id' | 'item_id'>>[];
  parametros_globais: Partial<Pick<ParamsDaFormacao, 'lote_qtd' | 'lote_por_grupo' | 'qtd_subgrupo'>>;
};

/** A ligação de uma formação com um processo (`cotacoes_precos_vinculos`). */
export type VinculoDeCotacao = Database['public']['Tables']['cotacoes_precos_vinculos']['Row'];

/** O formulário do item novo do catálogo, criado de dentro da formação. */
export type FormDoItemNovo = {
  nome: string; marca: string; fornecedor: string; moeda: string; unidade: string; tipo_calculo: string; ativo: boolean;
  custo_unit: number | string; ipi_pct: number | string; st_pct: number | string; markup_pct: number | string;
  difal_pct: number | string; imposto_pct: number | string; custo_fixo_pct: number | string;
};

/** O pedaço de uma formação que as telas de ligação (formações vinculadas entre si) leem: identificação, versão e, quando precisa do total, os itens e os parâmetros. */
export type FormacaoVinculada = {
  id: string; nome: string; versao: number | null; versao_raiz_id: string | null; criado_em: string | null; orgao_cliente: string | null;
  itens?: ItemDaFormacao[] | null; parametros_globais?: Partial<ParamsDaFormacao> | null; status?: string | null;
};

/** A proposta gerada de uma formação (`cotacoes_propostas`). */
export type PropostaDaFormacao = Database['public']['Tables']['cotacoes_propostas']['Row'];

/** A plataforma de licitação (`plataformas_licitacao`): o desconto e a retenção que ela cobra. */
export type PlataformaDaFormacao = Database['public']['Tables']['plataformas_licitacao']['Row'];

/** O que o resumo da formação mostra da plataforma escolhida (os valores já calculados em reais). */
export type ResumoDePlataforma = { nome: string; desconto: number; retencao: number; liquido: number };

/** Uma linha do resumo impresso e da janela de resumo: o lote, o item ou o subgrupo, com o unitário e o total. */
export type LinhaDoResumo = {
  tipo: 'lote' | 'item' | 'sub'; nome: string; qtd: number | string; unit: Totais; total: Totais; medio?: boolean;
};

/** Os parâmetros como se gravam na formação: os globais mais as duas marcas de "usar global". */
export type ParametrosGravados = Partial<ParamsDaFormacao> & { usar_globais?: boolean; usar_markup_global?: boolean };

/** O que a tela guarda como rascunho no navegador (e compara para saber se há alteração não salva). */
export type EdicaoDaFormacao = {
  nome: string; empresa: string; plataforma_id: string | null; params: ParametrosGravados; itens: Omit<ItemDaFormacao, '_id'>[]; desconto_maximo_pct: number;
};
export type RascunhoDaFormacao = { conteudo: EdicaoDaFormacao; salvoEm?: string; usuario?: string | null; id: string | null; plataformaPorCodigo?: boolean };

/** O que se grava na linha da formação (`cotacoes_precos`) ao salvar, criar versão ou finalizar. */
export type PayloadDaFormacao = Database['public']['Tables']['cotacoes_precos']['Insert'];

/** O aviso de conflito: alguém salvou a formação por cima, e o que a pessoa estava gravando fica guardado para virar nova versão. */
export type ConflitoDeEdicao = { payload: PayloadDaFormacao; dono: string; quando: string | null };

/** Uma linha do resumo por composição: o rótulo, qual total mostrar e como formatar. */
export type LinhaDeComposicao = { label: string; k: keyof Totais; fmt: (v: number) => string; semUnitario?: boolean };

/** Uma linha do histórico de alterações da formação (`cotacoes_precos_log`). */
export type LogDaFormacao = Database['public']['Tables']['cotacoes_precos_log']['Row'];

/** Uma versão da formação como o histórico a mostra. */
export type VersaoDoHistorico = Pick<Database['public']['Tables']['cotacoes_precos']['Row'], 'id' | 'versao' | 'finalizada_por_nome' | 'finalizada_em' | 'vencedora' | 'status'>;

/** O que a janela de excluir formação precisa saber da formação (ou versão) escolhida. */
export type FormacaoParaExcluir = { id: string; nome: string; versao_raiz_id: string | null; atualizado_em: string | null };
