-- Pedido do Matheus Spinelli em 08/12/2026 ("iguale as 11"): quem tinha um nome no RH e outro no usuário passou a usar o
-- nome do RH. Aplicado no banco no mesmo dia: 11 usuários renomeados, 23.340 registros acompanharam pelo ID.
--
-- Como foi feito (registro do que rodou):
--   1) migração unificar_nomes_rh_e_usuario_20261208_copia_do_antes: os pares em unificacao_nomes_20261208_rh_pares e o
--      valor de cada campo antes da troca em unificacao_nomes_20261208_rh_antes (as duas trancadas: RLS sem política);
--   2) o update abaixo, em três levas curtas (0,8 s, 1,1 s e 1,3 s), para não segurar as tabelas: o gatilho do usuário
--      leva o nome novo a tudo (inclusive históricos e listas de participantes).
-- Desfazer: unificar_nomes_rh_e_usuario_20261208_reverter.sql.
set local lock_timeout = '5s';

update public.auth_usuarios u set nome = p.depois
  from public.unificacao_nomes_20261208_rh_pares p
 where u.id = p.uid and u.nome = p.antes;

update public.usuarios_renomeios r set feito_por = 'Matheus Spinelli'
  from public.unificacao_nomes_20261208_rh_pares p
 where r.usuario_id = p.uid and r.nome_depois = p.depois and r.feito_por = 'sistema';
