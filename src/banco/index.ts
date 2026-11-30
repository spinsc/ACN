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
