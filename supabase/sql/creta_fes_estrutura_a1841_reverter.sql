-- Desfaz creta_fes_estrutura_a1841.sql: devolve a OP A1841.2612 à Creta Comfort e apaga só o veículo à parte e o que foi gravado nele.
-- Não mexe em lista de material já salva na OP.
do $$
declare
  v_creta constant uuid := '4819e790-0405-42b1-b81a-51a55e010938';
  v_marca constant text := 'Matheus Spinelli — planilha OPL A1841 (Creta FES), 14/12/2026';
  v_novo uuid;
  v_outras int;
begin
  select id into v_novo from veiculos where criado_por_nome = v_marca;
  if v_novo is null then raise exception 'O veículo à parte não existe: nada a desfazer'; end if;
  select count(*) into v_outras from oples where veiculo_id = v_novo and opl <> 'A1841.2612';
  if v_outras <> 0 then raise exception 'Há outra OP neste veículo (%): nada foi desfeito', v_outras; end if;

  update oples set veiculo_id = v_creta where opl = 'A1841.2612' and veiculo_id = v_novo;
  delete from veiculo_regra_materiais where regra_id in (select id from veiculo_regras where veiculo_id = v_novo);
  delete from veiculo_regra_condicoes where regra_id in (select id from veiculo_regras where veiculo_id = v_novo);
  delete from veiculo_regras where veiculo_id = v_novo;
  delete from veiculo_item_materiais where veiculo_id = v_novo;
  delete from veiculos where id = v_novo;
end $$;
