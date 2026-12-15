-- Desfaz africa_twin_estrutura_a1794.sql: apaga a estrutura gravada em 14/12/2026, volta o veículo a
-- "carros" e devolve as respostas da A1794.2611 como estavam (rubi 4 e branco 2 na frente, lateral "Não").
-- O registro da auditoria fica.
do $$
declare
  v uuid := 'e850f777-26bd-4a0b-862b-a44c87da5eb5';
  op uuid := 'cdefacac-b33a-47a5-8215-31b11b95a0e5';
  autor text := 'Matheus Spinelli — planilha OPL 1794 (Africa Twin), 14/12/2026';
begin
  delete from veiculo_item_materiais where veiculo_id = v and criado_por_nome = autor;
  delete from veiculo_regra_materiais where regra_id in (select id from veiculo_regras where veiculo_id = v and criado_por_nome = autor);
  delete from veiculo_regra_condicoes where regra_id in (select id from veiculo_regras where veiculo_id = v and criado_por_nome = autor);
  delete from veiculo_regras where veiculo_id = v and criado_por_nome = autor;

  delete from op_configuracao_respostas where opl_id = op and pergunta_id in (
    'fc85a976-e812-4823-a419-ff89b34a3963', 'eee46cf6-6fa5-452c-849f-0d43785efe06',
    'f012a65b-7480-480a-9007-c1aed2b6db68', '753cc0c8-1126-4413-8d9d-62e832f21969');
  update op_configuracao_respostas set valor_numerico = 4 where opl_id = op and pergunta_id = '13655e90-2b98-4ced-9765-282c10c069ce';
  update op_configuracao_respostas set valor_numerico = 2 where opl_id = op and pergunta_id = 'd66a77fc-3575-48cd-b017-f57962c947d3';
  update op_configuracao_respostas set opcao_id = '2b10e213-64dd-4195-a51c-06cd20883ed2' where opl_id = op and pergunta_id = 'd18bbc4b-7a15-49f1-9d8b-4e2cc3562057';

  update veiculos set tipo = 'carros' where id = v and tipo = 'motos';
end $$;
