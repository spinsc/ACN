# Plano — Telecom separa e instala (03/12/2026)

**Pedido do usuário (Matheus, 03/12/2026):** o Telecom separa material para enviar, faz atendimento em campo e faz a adaptação dos projetos de RÁDIO. Os projetos de Rádio estavam caindo no Almoxarifado (para separar) e na Adaptação (para instalar); **todos eles são separados e instalados pelo Telecom**. Refazer as abas e a organização do Telecom; **quando a mesma OP tem adaptação e rádio juntos, dividir as tarefas depois do PCP.** O Telecom usa a aba Viagens para organizar mais de um atendimento na mesma saída, provisionar etc.: os serviços do Telecom devem se ligar à viagem.

## Decisões (respostas do usuário, 03/12/2026)

| Pergunta | Decisão |
|---|---|
| Onde se instala | **Aba nova "Instalação" no Telecom**: a mesma tela de produção (`ProducaoTab`), filtrada (`setor="Telecom"`). |
| OP mista (adaptação + rádio) | **Uma OP, duas partes**: cada setor separa e instala a sua parte; a OP vai ao CQ quando as duas terminam. |
| Como reconhecer o rádio | **Marca por linha, que já existia** (`itens_vendidos[].setor`). OP do tipo Rádio é toda do Telecom. |
| Abas | Visão geral + Vendas + Separação + Instalação + Campo + Demandas, e a aba Viagens ligada ao Campo. |

## O que foi feito (tudo derivado da OP; nada gravado a mais, exceto a OP mista)

1. **Regras puras** (`SeparacaoEnvio.ts`): `setorPadraoDaVenda` (Rádio → Telecom, resto → Almoxarifado), `setoresDaSeparacao` (honra a marca da linha também nos fluxos de adaptação), `setoresDaInstalacao` / `instalaNoTelecom` / `estaNaInstalacaoDe` / `ehInstalacaoDividida` / `partesDaAdaptacao` / `instalacaoConcluida` / `aguardaOutraInstalacao`. `TelecomEtapas.ts`: a etapa de cada OP (Com o PCP, Para separar, Para embalar, Parte pronta espera o outro setor, Kit pronto com o PCP, Para instalar, Em instalação, Retrabalho, No CQ).
2. **Telecom em seis abas** (`TelecomTab.tsx`, `Rotas.ts`): Visão geral (`TelecomVisaoGeral.tsx`), Vendas, Separação e envio, **Instalação** (produção do setor), **Campo** (`TelecomCampoTela.tsx`) e Análises e demandas. O Telecom abre na Visão geral. Uma leitura a cada minuto (duas consultas pequenas: Rádio e linhas marcadas) alimenta a Visão geral e os números das abas.
3. **A Adaptação deixa de ver o Rádio** (`ProducaoTab.fetchAll` filtra por `estaNaInstalacaoDe`); o retrabalho aparece para os dois setores da OP mista; a barra de etapas da OP diz "Instalação — Telecom".
4. **OP mista, duas fases** (`oples.partes_adaptacao`, jsonb): fase `kit` (Almoxarifado e Telecom separam, cada um a sua parte; o último fecha o kit) e fase `instalacao` (Adaptação e Telecom instalam; o último leva a OP ao CQ). Gravação pela função do banco `oples_gravar_parte_adaptacao` (linha travada, tudo ou nada, `revoke` da chave pública), no mesmo padrão da venda composta do envio (`envio_partes`). **Início, pausa, responsável e tempo da instalação são POR PARTE** (`InstalacaoPorParte.ts`: cada setor vê a sua parte com o seu relógio e o seu responsável; as colunas da OP guardam os do primeiro que começa; o tempo de produção da OP mista é a SOMA do trabalho das duas partes; BOX, status e retrabalho são da OP inteira). O **kit em lote** também fecha a OP mista (cada setor fecha a sua parte de cada unidade). "Devolver ao PCP" apaga as partes.
5. **"Quem separa" por linha também em adaptação** (Nova OP, edição da OP, Configurar OP, demanda): o vendedor marca quais linhas são do Telecom.
6. **Campo** (`TelecomCampo.ts` + `TelecomCampoTela.tsx`): as viagens em curso que levam OP do Telecom (`op_ids` e vínculos do tipo OP) com o botão que abre a viagem por cima (`#/viagem/<código>`) e o atalho para a tela Viagens, e as OPs de instalação externa que passaram do kit e **não estão em nenhuma viagem** (a viagem da adaptação externa nasce sozinha quando o kit fecha; recusada não vale). **A viagem se organiza, provisiona e aprova na aba Viagens**, como sempre. **Atendimento de OS do SAC (feito em 03/12/2026, depois do primeiro corte):** a OS ganha a marca `sac_ordens_servico.atendimento_setor = 'Telecom'` (caixa na Nova OS, item no menu ⋯, selo no cartão, a cópia leva); a aba Campo lista as OS marcadas e ainda abertas, dentro das viagens (`vinculos` tipo OS ou `viagem_id`) ou em "Sem viagem". **Visita avulsa (03/12/2026, pedido do usuário):** viagem marcada `viagens.atendimento_setor = 'Telecom'` (caixa "Atendimento do Telecom" na janela da viagem; o Criar viagem e o botão **Nova visita avulsa** já a marcam; duplicar leva a marca) aparece em "Viagens em curso do Telecom", com o selo "Visita avulsa" quando não leva OP nem OS. Viagem antiga ou de outro setor só entra se alguém marcar. **Criar viagem:** marcar OPs e OS em "Sem viagem" e clicar em "Criar viagem com os N marcados" abre a Nova viagem já preenchida (título e ligações), por `__acnDeepLink.viagemNova`; **nada é gravado até salvar na tela Viagens**.

## Suposições minhas, a confirmar

- O Telecom separa **sem estoque** também o Rádio com veículo e BOM (nada dá baixa, como no envio).
- O Rádio em **qualquer** fluxo (inclusive envio com adaptação de terceiro) é separado pelo Telecom.
- Qualquer OP de adaptação com item cadastrado para o Telecom vira mista.
- Na OP mista o tempo de produção é a soma do trabalho das duas partes (se trabalharem ao mesmo tempo, as horas somam).
- A visita avulsa só aparece no Campo se a viagem estiver marcada do Telecom (viagem criada fora do Campo e sem a marca não entra).
- A marca "Telecom" da OS é só informação (não muda etapa, fluxo nem comissão).

## Banco

`supabase/sql/telecom_op_mista_partes.sql` (coluna `partes_adaptacao` + função `oples_gravar_parte_adaptacao`). **Aplicado em produção em 03/12/2026** (coluna nula, nenhuma OP mexida; função ensaiada em bloco com `rollback`). Reverter: instruções no próprio arquivo.

`supabase/sql/telecom_os_atendimento_setor.sql` (coluna `sac_ordens_servico.atendimento_setor`, check 'Telecom'). **Aplicado em produção em 03/12/2026** (coluna nula, nenhuma OS mexida). Reverter: `alter table public.sac_ordens_servico drop column atendimento_setor`. Os tipos das 12 fatias do banco ganharam a coluna.

`supabase/sql/telecom_viagem_atendimento_setor.sql` (coluna `viagens.atendimento_setor`, check 'Telecom'). **Aplicado em produção em 03/12/2026** (coluna nula, nenhuma viagem mexida). Reverter: `alter table public.viagens drop column atendimento_setor`. Tipos das 4 fatias que têm `viagens` atualizados.

## Manual

`MANUAIS/telecom` (4 arquivos em `fonte/`, 8 fotos de dados inventados em `public/manuais/telecom/img`, geradas por `MANUAIS/telecom/fotos.cjs`). **Toda mudança de tela do Telecom atualiza o manual no mesmo commit**; o manual da Adaptação ganhou duas respostas (Rádio e OP mista).

## Testes

`ferramentas/teste_enderecos/teste_telecom_instalacao_regras.mjs` (63 conferências: separação, instalação, etapas, mista com relógio por parte, Campo com OS, fontes das telas, SQL), `teste_radio_sem_veiculo_regras.mjs` (88) e `teste_rotas.mjs` (1.074). No navegador, conta ZZTESTE e gravações bloqueadas: abas e Visão geral conferidas em 1500, 820 e 390 px (achado: título dos cartões cortado, corrigido).
