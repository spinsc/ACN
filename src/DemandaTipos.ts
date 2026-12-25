// Tipos da demanda geral (tabela demandas_avulsas). As colunas de lista (etapas, informacoes…) são texto livre no banco: o formato delas é o daqui.
import type { Database } from './banco/tipos.demandas';
import type { ItemComRelogio } from './HorarioDemanda';

export type Demanda = Database['public']['Tables']['demandas_avulsas']['Row'];
export type AnexoDaDemanda = Database['public']['Tables']['demanda_avulsa_anexos']['Row'];

/** Uma linha do histórico da demanda. */
export type InformacaoDaDemanda = { tipo?: string; texto: string; usuario?: string; data: string };

export type EtapaDaDemanda = ItemComRelogio & {
  num: number; responsavel_nome: string; responsavel_email: string; prazo: string | null; status: string; setor?: string;
  obs_criacao: string; obs_execucao: InformacaoDaDemanda[];
  reprogramacoes?: { prazo_anterior: string | null; novo_prazo: string | null; motivo: string; usuario: string; data: string }[];
  vinculo_tipo: string | null; vinculo_id: string | null; vinculo_descricao: string | null;
};
