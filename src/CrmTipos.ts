import type { resumoDasOps } from './EtapasOp';
// Tipos de domínio do CRM (PLANO_TIPAGEM.md, leva 21, 01/12/2026: a `CrmTab` tinha 201 `any` explícitos).
// O card é o `CardCrm` e a OP é a `Opl` (ver `DominioTipos.ts` e `OpTipo.ts`); aqui ficam só as peças que a tela monta em cima delas.
import type { Database } from './banco/tipos.crm';
import type { CardCrm, Cliente } from './DominioTipos';
import type { Opl } from './OpTipo';

/** Uma etapa do funil (`crm_estagios_funil`). */
export type EstagioCrm = Database['public']['Tables']['crm_estagios_funil']['Row'];

/** Uma venda do card (`crm_vendas`). */
export type VendaCrm = Database['public']['Tables']['crm_vendas']['Row'];

/**
 * Os campos do formulário do card e da venda: texto digitado, valor já formatado em pt-BR, listas (participantes) e marcas internas
 * que começam por "_". O formulário nasce de `VAZIO_OP` / `VAZIO_VENDA` e é mexido campo a campo por chave escolhida em tempo de
 * execução (`setFormOp(f => ({ ...f, [key]: valor }))`), então a chave é aberta de propósito.
 */
export interface FormDoCard { [campo: string]: any }   // any-ok: formulário de ~50 campos mexido por chave em tempo de execução
export interface FormDaVenda { [campo: string]: any }   // any-ok: idem, o formulário da venda

/** O card passado para uma janela que ainda pode estar vazia (`{}`: "nova venda direta" abre a janela antes de existir o card). */
export type CardOuVazio = Partial<CardCrm>;

/** A passagem de um card por uma porta do funil: o card e a etapa de destino (arrastar, "Mover para…"). */
export type PassagemDeCard = { op: CardCrm; estagioDestId: string };

/** Um item da lista de conferência de uma etapa do funil (`crm_checklist_itens`) e o que já foi marcado nele. */
export type ItemDeConferencia = Database['public']['Tables']['crm_checklist_itens']['Row'];
export type ProgressoDeConferencia = Database['public']['Tables']['crm_checklist_progresso']['Row'];

// do CRM na tela (Onda 8.1: o CrmTab e a janela do card usam)
export type Temperatura = ''|'frio'|'morno'|'quente';
export type CampoDeTexto = { label: string; key: string; placeholder: string; type?: string };
export type HistoricoCrm = Database['public']['Tables']['crm_historico']['Row'];
export type DocumentoDeLicitacao = Database['public']['Tables']['licitacao_documentos']['Row'];
/** as OPs de um card e o "desde quando" de cada uma (Onda 8.1: o CrmTab e o quadro usam) */
export type OpDoCard = Parameters<typeof resumoDasOps>[0][number] & { id: string };
export type { CardCrm, Cliente, Opl };
