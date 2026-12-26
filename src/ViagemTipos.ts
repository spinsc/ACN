// VIAGENS — os tipos do módulo (25/12/2026, etapa 14 do visual novo): a viagem é a linha do banco; o que mora nas colunas jsonb tem o formato escrito aqui.
import type { Database } from './banco/tipos.viagens';
import type { VinculoValue } from './VinculoPicker';
import type { Ponto } from './ViagemRota';

/** A viagem como o banco a devolve. */
export type Viagem = Database['public']['Tables']['viagens']['Row'];
export type VeiculoDaFrota = Database['public']['Tables']['frota_veiculos']['Row'];
export type Manutencao = Database['public']['Tables']['frota_manutencoes']['Row'];

/** Uma parada do roteiro (`dias` = dias no local). */
export type Parada = Ponto & { id: string; dias?: number };
export type PessoaDaEquipe = { id: string; nome: string };
export type LigacaoDaViagem = VinculoValue & { auto?: boolean };
/** O arquivo guardado numa coluna da viagem: contrato ou comprovante (`item`). */
export type ArquivoDaViagem = { nome: string; url: string; path?: string; item?: string };

/** A viagem na janela: a gravada ou a nova, que ainda não tem código nem as colunas do banco. */
export type ViagemNaJanela = Partial<Viagem> & Pick<Viagem, 'titulo' | 'status' | 'data_saida' | 'pessoas' | 'vinculo' | 'vinculos' | 'origem' | 'paradas' | 'ida_e_volta' | 'otimizar_ordem' | 'rota' | 'custos'>;
