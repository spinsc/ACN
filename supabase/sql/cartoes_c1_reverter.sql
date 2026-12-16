-- Desfaz cartoes_c1.sql. APAGA os cartões e os lançamentos feitos: só com o OK do usuário. Volte o código antes ou junto (a tela passa a dizer que não conseguiu ler).
set local lock_timeout = '3s';
drop function if exists public.compra_pagamento_cancelar(uuid, text);
drop function if exists public.compra_pagamento_gravar(jsonb);
drop function if exists public.cartao_parcelas(date, integer, integer, integer);
drop table if exists public.compras_pagamentos_parcelas;
drop table if exists public.compras_pagamentos_valores;
drop table if exists public.compras_pagamentos;
drop table if exists public.cartoes;
