-- Desfaz fiscal_veiculos_remessa.sql. APAGA as remessas informadas, os retornos digitados, as ligações à OP e as marcas "não veio nota": só com o OK do usuário.
-- A tela publicada passa a dizer que não conseguiu ler; volte o código antes ou junto.
set local lock_timeout = '3s';
drop trigger if exists fiscal_nota_ler_retorno on public.fiscal_arquivos;
drop function if exists public.fiscal_nota_ler_retorno();
drop function if exists public.fiscal_veiculos_ler(uuid);
drop function if exists public.fiscal_veiculo_cancelar(uuid, text);
drop function if exists public.fiscal_veiculo_registrar(jsonb);
drop table if exists public.fiscal_veiculo_registros;
drop table if exists public.fiscal_notas_retornos;
