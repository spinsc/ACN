-- Comercial, Onda 2 (PLANO_COMERCIAL 2.2; decisões do Matheus em 24/12/2026): o vendedor é chamado quando a venda dele fica pronta para liberar ao Fiscal e quando a nota sai.
-- A OP chega a essas etapas por vários caminhos (Adaptação, Telecom, saída do frete, serviço de terceiro, Fiscal), por isso o aviso nasce aqui, no banco.
--   * Uma Menção por VENDA (o card do CRM; sem card, o número da OP sem o /NN), na primeira unidade pronta; outra só depois que a pendente for encerrada (ter sido lida não basta: num lote viraria um aviso por unidade).
--   * Quem recebe: responsável comercial e vendedor da OP (pelo ID da pessoa); sem nenhum ativo, quem abriu. Nunca quem fez a mudança nem a conta de teste.
--   * A venda saiu da etapa (nenhuma OP dela espera mais): o aviso pendente é encerrado sozinho.
-- Só OPs que mudam de etapa a partir de agora: as vendas já paradas não são avisadas (aparecem na contagem da tela).
-- A conta de "o que é uma venda" é a mesma de src/VendasEsperando.ts (chaveDaVenda): mudou uma, mudar a outra.
-- OP de garantia não avisa (vai direto ao Fiscal e não é venda). "Quem fez" é a pessoa real (auth.uid()), não a vista no "Ver como".
-- Aplicado em 24/12/2026 (migração comercial_avisos_de_venda). Mudança futura: ensaiar antes com supabase/sql/ensaio_de_custo.sql e conferir depois com /saude-banco.
-- Reverter: comercial_avisos_de_venda_reverter.sql. Teste (tudo desfeito): comercial_avisos_de_venda_teste.sql.

set local lock_timeout = '3s';   -- o gatilho pede trava na oples: se houver consulta longa na frente, desiste em vez de enfileirar o sistema

create or replace function public.op_venda_chave(p_opl text, p_card text)
returns text language sql immutable set search_path to 'public', 'pg_temp' as $$
  select coalesce(nullif(p_card, ''), regexp_replace(trim(coalesce(p_opl, '')), '/[0-9]+$', ''));
$$;

create or replace function public.oples_avisar_venda()
returns trigger language plpgsql security definer set search_path to 'public', 'pg_temp' as $$
declare
  r record;
  v_venda text := public.op_venda_chave(new.opl, new.crm_oportunidade_id::text);
  v_ator uuid;
  v_ator_nome text;
  v_alvos uuid[];
begin
  if new.garantia_id is not null or new.tipo_projeto = 'Garantia' then return new; end if;
  begin
    perform pg_advisory_xact_lock(hashtextextended('aviso_de_venda:' || v_venda, 0));   -- duas unidades da mesma venda ao mesmo tempo: uma de cada vez
    -- a pessoa real; nulo quando quem move é uma rotina do servidor
    select id, nome into v_ator, v_ator_nome from public.auth_usuarios where auth_id = auth.uid() and coalesce(ativo, false) limit 1;

    for r in
      select * from (values
        ('liberar_fiscal', array['Aguardando Liberacao Comercial', 'Aprovado CQ - Aguardando Liberacao Comercial'], 'está pronta para você liberar ao Fiscal.'),
        ('nota_emitida', array['Faturado e Disponivel para Entrega'], 'teve a nota emitida: combine a entrega com o cliente e confirme.')
      ) t(campo, etapas, frase)
    loop
      -- saiu da etapa e nenhuma outra OP da venda está nela: o aviso pendente deixa de valer
      if coalesce(old.status_geral, '') = any(r.etapas) and not coalesce(new.status_geral, '') = any(r.etapas)
         and not exists (select 1 from public.oples o where o.id <> new.id and o.excluida_em is null and o.status_geral = any(r.etapas)
                          and public.op_venda_chave(o.opl, o.crm_oportunidade_id::text) = v_venda) then
        update public.mencoes m set resolvida = true, resolvida_em = now(), resolvida_por = coalesce(v_ator_nome, 'Sistema'), lida = true
         where m.contexto = 'op' and m.campo = r.campo and coalesce(m.resolvida, false) = false
           and m.contexto_id in (select o.opl from public.oples o where public.op_venda_chave(o.opl, o.crm_oportunidade_id::text) = v_venda);
      end if;

      -- entrou na etapa: chama o vendedor, se ele ainda não tem um aviso desta venda em aberto (lido ou não: num lote, um só por vez)
      if new.excluida_em is null and coalesce(new.status_geral, '') = any(r.etapas) and not coalesce(old.status_geral, '') = any(r.etapas) then
        select array_agg(u.id) into v_alvos from public.auth_usuarios u
         where coalesce(u.ativo, false) and u.id in (new.responsavel_comercial_pessoa_id, new.vendedor_pessoa_id);
        if v_alvos is null then
          select array_agg(u.id) into v_alvos from public.auth_usuarios u
           where coalesce(u.ativo, false) and (u.id in (new.criado_por_nome_pessoa_id, new.criado_por_pessoa_id) or lower(u.email) = lower(coalesce(new.criado_por, '')));
        end if;

        insert into public.mencoes (mencionado_id, mencionado_nome, mencionante_id, mencionante_nome, contexto, contexto_id, contexto_descricao, campo, texto_trecho, aba_destino, lida, criado_em)
        select u.id::text, u.nome, coalesce(v_ator::text, ''), coalesce(v_ator_nome, 'Sistema'), 'op', new.opl,
               'OP ' || new.opl || coalesce(' — ' || nullif(trim(new.cliente_nome), ''), ''), r.campo, 'OP ' || new.opl || ' ' || r.frase, 'crm', false, now()
          from public.auth_usuarios u
         where u.id = any(v_alvos) and u.nome !~* '^zzteste' and (v_ator is null or u.id <> v_ator)
           and not exists (select 1 from public.mencoes m join public.oples o on o.opl = m.contexto_id
                            where m.mencionado_id = u.id::text and m.contexto = 'op' and m.campo = r.campo and coalesce(m.resolvida, false) = false
                              and public.op_venda_chave(o.opl, o.crm_oportunidade_id::text) = v_venda);
      end if;
    end loop;
  exception when others then
    -- o aviso nunca pode impedir a OP de andar; o erro fica no registro do banco
    raise warning 'oples_avisar_venda (OP %): %', new.opl, sqlerrm;
  end;
  return new;
end;
$$;

revoke all on function public.op_venda_chave(text, text) from public, anon, authenticated;
revoke all on function public.oples_avisar_venda() from public, anon, authenticated;

drop trigger if exists oples_avisar_venda on public.oples;
create trigger oples_avisar_venda after update of status_geral on public.oples
  for each row
  when (old.status_geral is distinct from new.status_geral
        and (old.status_geral in ('Aguardando Liberacao Comercial', 'Aprovado CQ - Aguardando Liberacao Comercial', 'Faturado e Disponivel para Entrega')
             or new.status_geral in ('Aguardando Liberacao Comercial', 'Aprovado CQ - Aguardando Liberacao Comercial', 'Faturado e Disponivel para Entrega')))
  execute function public.oples_avisar_venda();
