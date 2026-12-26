// Clientes do banco COM TIPOS, um por fatia (etapa 3 da tipagem, 27/11/2026; ver ferramentas/tipagem/gerar_tipos_banco.cjs).
//
// Em tempo de execução cada um é o MESMO objeto `supabase` (mesma conexão, mesmo crachá, mesma faixa de conexão): só muda o que o TypeScript
// sabe sobre ele — se a tabela existe, se a coluna existe e de que tipo é. Um módulo passa a usar a fatia dele trocando só a linha do import:
//   import { bancoFiscal as supabase } from './banco';
// Por que não o banco inteiro num cliente só: o `tsc` ia de 42 s para mais de 4 min (medido em 27/11/2026). Fatia nova: fatias_do_banco.json.
import type { SupabaseClient } from '@supabase/supabase-js';
import { supabase } from '../supabaseClient';
import type { Database as BancoFiscalTipos } from './tipos.fiscal';

export const bancoFiscal = supabase as unknown as SupabaseClient<BancoFiscalTipos>;
import type { Database as BancoComprasTipos } from './tipos.compras';

export const bancoCompras = supabase as unknown as SupabaseClient<BancoComprasTipos>;
import type { Database as BancoFinanceiroTipos } from './tipos.financeiro';

export const bancoFinanceiro = supabase as unknown as SupabaseClient<BancoFinanceiroTipos>;
import type { Database as BancoLogisticaTipos } from './tipos.logistica';

export const bancoLogistica = supabase as unknown as SupabaseClient<BancoLogisticaTipos>;
import type { Database as BancoAlmoxarifadoTipos } from './tipos.almoxarifado';

export const bancoAlmoxarifado = supabase as unknown as SupabaseClient<BancoAlmoxarifadoTipos>;
import type { Database as BancoCrmTipos } from './tipos.crm';

export const bancoCrm = supabase as unknown as SupabaseClient<BancoCrmTipos>;
import type { Database as BancoLicitacoesTipos } from './tipos.licitacoes';

export const bancoLicitacoes = supabase as unknown as SupabaseClient<BancoLicitacoesTipos>;
import type { Database as BancoProducaoTipos } from './tipos.producao';

export const bancoProducao = supabase as unknown as SupabaseClient<BancoProducaoTipos>;
import type { Database as BancoRhTipos } from './tipos.rh';

export const bancoRh = supabase as unknown as SupabaseClient<BancoRhTipos>;
import type { Database as BancoSacTipos } from './tipos.sac';

export const bancoSac = supabase as unknown as SupabaseClient<BancoSacTipos>;
import type { Database as BancoPcpTipos } from './tipos.pcp';

export const bancoPcp = supabase as unknown as SupabaseClient<BancoPcpTipos>;
import type { Database as BancoEngenhariaTipos } from './tipos.engenharia';

export const bancoEngenharia = supabase as unknown as SupabaseClient<BancoEngenhariaTipos>;
import type { Database as BancoViagensTipos } from './tipos.viagens';

export const bancoViagens = supabase as unknown as SupabaseClient<BancoViagensTipos>;
import type { Database as BancoTerceirosTipos } from './tipos.terceiros';

export const bancoTerceiros = supabase as unknown as SupabaseClient<BancoTerceirosTipos>;
import type { Database as BancoFormacaoTipos } from './tipos.formacao';

export const bancoFormacao = supabase as unknown as SupabaseClient<BancoFormacaoTipos>;
import type { Database as BancoCotacoesTipos } from './tipos.cotacoes';

export const bancoCotacoes = supabase as unknown as SupabaseClient<BancoCotacoesTipos>;
import type { Database as BancoChatTipos } from './tipos.chat';

export const bancoChat = supabase as unknown as SupabaseClient<BancoChatTipos>;
import type { Database as BancoCalendarioTipos } from './tipos.calendario';

export const bancoCalendario = supabase as unknown as SupabaseClient<BancoCalendarioTipos>;
import type { Database as BancoAdminTipos } from './tipos.admin';

export const bancoAdmin = supabase as unknown as SupabaseClient<BancoAdminTipos>;
import type { Database as BancoPontoTipos } from './tipos.ponto';

export const bancoPonto = supabase as unknown as SupabaseClient<BancoPontoTipos>;
import type { Database as BancoDesenvolvimentoTipos } from './tipos.desenvolvimento';

export const bancoDesenvolvimento = supabase as unknown as SupabaseClient<BancoDesenvolvimentoTipos>;
import type { Database as BancoGarantiaTipos } from './tipos.garantia';

export const bancoGarantia = supabase as unknown as SupabaseClient<BancoGarantiaTipos>;
import type { Database as BancoVistoriaTipos } from './tipos.vistoria';

export const bancoVistoria = supabase as unknown as SupabaseClient<BancoVistoriaTipos>;
import type { Database as BancoMencoesTipos } from './tipos.mencoes';

export const bancoMencoes = supabase as unknown as SupabaseClient<BancoMencoesTipos>;
import type { Database as BancoCadastrosTipos } from './tipos.cadastros';

export const bancoCadastros = supabase as unknown as SupabaseClient<BancoCadastrosTipos>;
import type { Database as BancoOpTipos } from './tipos.op';

export const bancoOp = supabase as unknown as SupabaseClient<BancoOpTipos>;
import type { Database as BancoDemandasTipos } from './tipos.demandas';

export const bancoDemandas = supabase as unknown as SupabaseClient<BancoDemandasTipos>;
import type { Database as BancoGeralTipos } from './tipos.geral';

export const bancoGeral = supabase as unknown as SupabaseClient<BancoGeralTipos>;

import type { Database as BancoLocacaoTipos } from './tipos.locacao';

export const bancoLocacao = supabase as unknown as SupabaseClient<BancoLocacaoTipos>;

// Cliente para as telas que escolhem a TABELA (ou a coluna) so em tempo de execucao: o Painel de dados e a lista de
// configuracao do Admin, e a leitura generica de valores de frete. Nome de tabela vindo de variavel nao da para o TypeScript
// conferir, entao este e o unico ponto do sistema em que o cliente fica sem tipo de proposito (30/11/2026, leva 18).
// Tela que sabe a tabela na hora de escrever usa o cliente da fatia dela, nunca este.
export const bancoDinamico = supabase as unknown as SupabaseClient<any>; // eslint-disable-line @typescript-eslint/no-explicit-any
