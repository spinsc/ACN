// Tipos de domínio da Produção (tipagem, leva 23, 01/12/2026): as linhas vêm do banco (fatia produção) e os itens de material e de voucher
// são os que a tela monta na mão (a lista guardada no banco é jsonb).
import type { Database } from './banco/tipos.producao';

type Tabelas = Database['public']['Tables'];

export type OrdemServico = Tabelas['sac_ordens_servico']['Row'];
export type AgendamentoManutencao = Tabelas['agendamentos_manutencao']['Row'];
export type EquipeProducao = Tabelas['producao_equipes']['Row'];
export type ResponsavelProducao = Tabelas['responsaveis_producao']['Row'];
/** O voucher: a linha do banco mais três colunas de antes da lista de itens (valor, chassi/placa e modelo), que os vouchers antigos ainda podem trazer. */
export type VoucherServico = Tabelas['vouchers_servico']['Row'] & { valor_voucher?: number | null; chassi_placa?: string | null; modelo_carro?: string | null };
export type TipoServicoVoucher = Tabelas['tipos_servico_voucher']['Row'];

export type OplUpdate = Tabelas['oples']['Update'];
export type OsUpdate = Tabelas['sac_ordens_servico']['Update'];
export type LogMovimentacaoInsert = Tabelas['logs_movimentacao_opl']['Insert'];

/** Linha da lista de material de uma OS (cotação, execução ou materiais usados). A quantidade e o valor são digitados como texto ou número. */
export type ItemMaterial = { codigo: string; descricao: string; quantidade: number | string; valor_unitario: number | string };
/** Linha do voucher de serviço: o veículo atendido e o valor cobrado por ele. */
export type ItemVoucher = { placa_chassi: string; modelo: string; valor: number | string };
