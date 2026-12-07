-- Desfaz sinalizadores_perguntas_da_lateral.sql. ATENÇÃO: apaga as perguntas da lateral dos sinalizadores e, junto (em cascata), as opções, as perguntas
-- seguintes e TODAS as respostas dadas a elas nas OPs, inclusive as que a equipe tiver respondido depois.
delete from public.item_perguntas where texto = 'Vai na lateral?' and criado_por_nome in ('Matheus Spinelli', 'MATHEUS COUTO SPINELLI');
