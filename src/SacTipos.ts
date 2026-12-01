// Tipos de domínio do SAC (tipagem, leva 24, 01/12/2026): as linhas vêm do banco (fatia sac) e os itens de material e o formulário de equipamento
// são os que a tela monta na mão (a lista guardada na OS é jsonb).
import type { Database } from './banco/tipos.sac';

type Tabelas = Database['public']['Tables'];

/** A OS do SAC: a linha do banco. A chave aberta fica de propósito: as telas vizinhas (SacFluxo, resumo, impressão) leem campos que só algumas OS trazem. */
export type OrdemSac = Tabelas['sac_ordens_servico']['Row'] & { [outros: string]: any }; // any-ok: campos que só algumas OS trazem (jsonb e marcas de fluxo)
export type ChamadoNfc = Tabelas['chamados_suporte']['Row'];
export type EquipamentoSac = Tabelas['sac_equipamentos']['Row'];
export type CategoriaSac = Tabelas['sac_categorias']['Row'];
export type TipoServicoSac = Tabelas['sac_tipos_servico']['Row'];
export type FichaGarantia = Tabelas['garantia_atendimentos']['Row'];
/** O que a busca de oportunidade do CRM devolve (só as quatro colunas pedidas). */
export type OportunidadeBasica = Pick<Database['public']['Views']['crm_oportunidades_basico']['Row'], 'id' | 'titulo' | 'orgao' | 'funil'>;

/** Linha de peça ou serviço da OS (cotação, orçamento revisado ou materiais usados); `numero_serie` só vale no envio ao Fiscal. */
export type ItemSac = { codigo: string; descricao: string; quantidade: number; valor_unitario: number; numero_serie?: string };
/** Um equipamento da Nova OS: o formulário que cresce e diminui com a quantidade. */
export type EquipForm = { marca: string; modelo: string; numero_serie: string; defeito: string; chassi?: string; veiculo_id?: string };

export type DemandaSetorial = Tabelas['demandas_setoriais']['Row'];
export type DemandaSetorialNova = Tabelas['demandas_setoriais']['Insert'];
export type ChamadoNfcUpdate = Tabelas['chamados_suporte']['Update'];
/** Os campos que cada passo da OS pede mudam com o passo (SacFluxo.CAMPOS_DO_MOVIMENTO): o objeto é aberto de propósito. */
export type DadosDoPasso = Record<string, any>; // any-ok: campos que mudam com o passo
