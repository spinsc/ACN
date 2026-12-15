-- Desfaz onix_hatch_estrutura_a1896: apaga só o que foi gravado no ONIX Hatch (que não tinha nada antes)
-- e as 6 respostas dos Interled2 (225 e 226) dadas em nome do Matheus na OP A1896.2612.
delete from veiculo_regra_condicoes where regra_id in (select id from veiculo_regras where veiculo_id = 'bca99b30-2631-4e30-a63f-7990440c764a' and criado_por_nome = 'Matheus Spinelli — planilha OPL 1896 (Onix Hatch), 11/12/2026');
delete from veiculo_regra_materiais where regra_id in (select id from veiculo_regras where veiculo_id = 'bca99b30-2631-4e30-a63f-7990440c764a' and criado_por_nome = 'Matheus Spinelli — planilha OPL 1896 (Onix Hatch), 11/12/2026');
delete from veiculo_regras where veiculo_id = 'bca99b30-2631-4e30-a63f-7990440c764a' and criado_por_nome = 'Matheus Spinelli — planilha OPL 1896 (Onix Hatch), 11/12/2026';
delete from veiculo_item_materiais where veiculo_id = 'bca99b30-2631-4e30-a63f-7990440c764a' and criado_por_nome = 'Matheus Spinelli — planilha OPL 1896 (Onix Hatch), 11/12/2026';
delete from op_configuracao_respostas r using item_perguntas p, cadastro_itens i
where r.pergunta_id = p.id and p.item_id = i.id and i.codigo in ('225', '226')
  and r.opl_id = '86b1c755-2975-4cf8-9a49-8d68cddfbb9e' and r.respondido_por = 'MATHEUS SPINELLI';
