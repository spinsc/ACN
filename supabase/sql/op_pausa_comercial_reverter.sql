-- Desfaz op_pausa_comercial.sql. OP que estiver pausada volta a andar (a justificativa continua no histórico dela). As colunas ficam (vazias), para não regravar o gatilho de pessoas.
set local lock_timeout = '4s';
drop trigger if exists oples_segurar_pausada on public.oples;
drop trigger if exists op_remessa_segurar_pausada on public.op_remessas;
drop trigger if exists frete_segurar_pausada on public.pcp_fretes;
drop function if exists public.oples_segurar_pausada();
drop function if exists public.op_remessa_segurar_pausada();
drop function if exists public.frete_segurar_pausada();
drop function if exists public.op_pausar(uuid[], text);
drop function if exists public.op_retomar(uuid[], text);
drop function if exists public.op_motivo_nao_pausa(public.oples);
drop function if exists public.op_pode_pausar();
update public.oples set pausa_comercial_em = null, pausa_comercial_motivo = null, pausa_comercial_por = null where pausa_comercial_em is not null;
-- terceiros_avancar_op: tirar a linha "if o.pausa_comercial_em is not null then return new; end if;" (com a coluna presente ela não faz mal)
