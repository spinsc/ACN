-- Reverte financeiro_fluxo_r4 (fluxo de caixa previsto, 24/12/2026).
-- Só lê dados de outras telas, então desfazer não mexe em título, conta, OP nem contrato. As duas tabelas novas guardam o saldo informado
-- e o prazo padrão: se já houver saldo informado por alguém, este arquivo PARA sem apagar nada (apagar dado do usuário só com o OK dele).
-- Antes de rodar, tire a aba "Fluxo de caixa" do ar (sem as funções ela só mostra a faixa de falha de leitura).

do $$
begin
  if exists (select 1 from public.financeiro_fluxo_saldos) then
    raise exception 'Há saldo de conta informado no fluxo de caixa: nada foi apagado. Confirme com o Financeiro antes.';
  end if;
  drop function if exists public.financeiro_fluxo_ler();
  drop function if exists public.financeiro_fluxo_gravar(jsonb);
  drop table if exists public.financeiro_fluxo_saldos;
  drop table if exists public.financeiro_fluxo_config;
end
$$;
