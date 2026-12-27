# Inventário: etapa 22, RH, Comissões e Ponto

**Só desta tela:** `RHTab`, `RelogioPonto`, `PontoTab`, `RelatorioPersonalizadoRH`, `CargosRH`, `DepartamentosRH`, `PontoRh`, `RelatorioRhModelo`, `RhCargos`, `ponto.css`.
**Novos (o `RHTab` foi dividido):** `RhColaboradores`, `RhComissoes`, `RhRelatorios`, `RhJanelas`, `RhImpressos` (os papéis, iguais: são da etapa 30), `RhPecasVn`, `RhComum`, `visual-novo-rh.css`.
**Compartilhados que ela mexe:** nenhum. Usa as molduras do Fiscal (`FiscalPecasVn`) e do PCP sem mudá-las.
**Telas:** `#/rh` (Visão geral, Colaboradores, Relógio Ponto com seis partes, Comissões, Relatórios, Autorizações), `#/ponto` (Equipe hoje, Resumo do mês, Horas extras, Meu ponto) e `#/comissoes-tecnicos` (acesso restrito).
**Permissões, iguais:** `podeAutorizar` (Admin ou `pode_autorizar_rh`) para aprovar comissão e criar autorização; `perm.verTodos` e `perm.ehRh` no ponto (quem decide é o banco).
**O que chega de fora:** `__acnDeepLink.rhAba` e `pontoVisao` (aviso do Calendário e botão da tela Ponto); `acn:ir-para-aba` na saída.

Testes de antes: 98, todos certos (abas do RH 29, partes do Relógio Ponto 31, partes do Ponto 28, mês no endereço 10).

**Mudou de forma (mesma condição, nada saiu):**

| antes | agora |
|---|---|
| quadros que se recolhem pelo título (Status, Desligados, Banco de horas, KPI, Relatórios, Uniformes, Personalizados, Técnicos, Comissões) | Colaboradores, Banco de horas e KPI seguem em blocos que se recolhem; os outros viraram partes da aba, uma de cada vez |
| Status dos Colaboradores e Desligados em duas tabelas | Lista em três grupos, com a ficha ao lado, ou as mesmas duas tabelas |
| ver a ficha só pela janela Editar | a ficha ao lado (só leitura, remuneração recolhida) e a mesma janela |
| destaque da linha com novidade | na Lista, o selo Novidade; some ao fechar a janela da pessoa, como antes |
| Hoje, A tratar, Horas extras e Vínculos em tabela; o nome abria o mês da pessoa no lugar | Lista, com a pessoa e o mês dela ao lado, ou a mesma tabela, que abre no lugar |
| Mês e Horas lançadas | continuam páginas: comparar pessoas e dias é a função delas |
| comissão: um cartão por técnico | Lista, com cada OP e OS e o Aprovar ao lado, ou os mesmos cartões, em Tabela |
| Relatório de Técnicos em sanfona, embaixo das comissões | a parte Técnicos, em Lista |
| autorizações em tabela (50 mais novas) | Lista ou Tabela, as mesmas 50, e uma busca que olha todas |
| Equipe hoje, Resumo do mês e Horas extras do Ponto em tabela | Lista ou Tabela |
| números com bolinha colorida | cartões; vermelho só no que pede ação |
| janelas com Cancelar antes do Salvar | o principal primeiro |
| "Carregando" no lugar da tela inteira a cada gravação | a tela fica, com os botões parados até a releitura |

**Leitura recusada, que antes passava calada:** colaboradores, desligados, horas e autorizações (a tela dizia que não havia ninguém), histórico de fechamentos, a tela restrita de Comissões e o ponto (A tratar dizia "Nenhuma ocorrência" ao lado do erro). Agora diz o que não veio e oferece tentar de novo.

**Travas:** nenhuma consulta, gravação ou permissão nova.

Feito sobre `origin/main` e9019352. Rascunho de `inventario.cjs`: conferir linha por linha, dizer a função em português e preencher o destino.

## src/RHTab.tsx (286)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| campo | CampoTelefone {placeholder} | RHTab.tsx:235 | type === 'tel' | RhJanelas.tsx:78 |
| campo | input {placeholder} | RHTab.tsx:236 | NÃO (type === 'tel') | RhJanelas.tsx:79 |
| aba ou filtro | Chips {options.map(([val, label]) => ({ id: val, rotulo: label }))} | RHTab.tsx:240 | sempre | RhJanelas.tsx:83 |
| mensagem | 'Informe o nome!' | RHTab.tsx:244 | se !form.nome.trim() | RhJanelas.tsx:87 |
| mensagem | 'A data de nascimento não é válida: ela não pode ser no futuro nem antes de 1900.' | RHTab.tsx:246 | se form.data_nascimento && (form.data_nascimento > hojeISO() \|\| form.data_nascimento < '1900-01-01') | RhJanelas.tsx:89 |
| mensagem | recusaCep | RHTab.tsx:249 | se recusaCep | RhJanelas.tsx:93 |
| mensagem | recusaTel | RHTab.tsx:251 | se recusaTel | RhJanelas.tsx:58 |
| mensagem | recusaHorario | RHTab.tsx:254 | se recusaHorario | RhJanelas.tsx:96 |
| mensagem | 'Não foi possível salvar o colaborador: ' + error.message | RHTab.tsx:285 | se func E se error | RhJanelas.tsx:128 |
| mensagem | 'Não foi possível cadastrar o colaborador: ' + (error?.message \|\| 'sem resposta') | RHTab.tsx:291 | se error \|\| !novo?.id | RhJanelas.tsx:134 |
| mensagem | 'O colaborador foi salvo, mas os departamentos não: ' + erroDep + '.\n\nAbra o cadastro dele de novo e marque… | RHTab.tsx:299 | se !erroDepartamentos && departamentos.length E se erroDep | RhJanelas.tsx:142 |
| mensagem | 'O colaborador foi salvo, mas os cargos não: ' + erroCar + '.\n\nAbra o cadastro dele de novo e escolha os ca… | RHTab.tsx:304 | se !erroCargos && cargos.length && (form.cargo_ids.length \|\| (func?.cargo_ids \|\| []).length) E se erroCar | RhJanelas.tsx:147 |
| botão ou clique | div: Editar Colaborador Novo Colaborador Tipo de Vínculo Funcionário Funcionário Terceiro Terceiro tipo_colab… | RHTab.tsx:317 | sempre | RhJanelas.tsx:161 |
| botão ou clique | Botao: "Fechar" [onClick={fecharModal}] | RHTab.tsx:321 | sempre | RhJanelas.tsx:160 |
| campo | input {form.data_nascimento} | RHTab.tsx:342 | sempre | RhJanelas.tsx:184 |
| aviso ou selo | Não foi possível carregar os cargos ( ). O cargo que a pessoa já tem não será mexido. | RHTab.tsx:347 | erroCargos | RhJanelas.tsx:189 |
| campo | SelectMultiplo {cargos.length ? 'Escolha os cargos…' : 'Cadastre os cargos no botão "Cargos" do RH'} | RHTab.tsx:348 | NÃO (erroCargos) | RhJanelas.tsx:190 |
| aba ou filtro | Chips {[{ id: 'nao', rotulo: 'Não informado' }, { id: 'Masculino', rotulo: 'Masculino' }, { id: 'Feminino', r… | RHTab.tsx:356 | sempre | RhJanelas.tsx:198 |
| campo | select "Empresa" | RHTab.tsx:361 | sempre | RhJanelas.tsx:203 |
| aba ou filtro | Chips {[{ id: 'nao', rotulo: 'Bate ponto' }, { id: 'sim', rotulo: 'Não bate ponto' }]} | RHTab.tsx:371 | isFuncionario | RhJanelas.tsx:213 |
| campo | input "rh-jornada-entrada" | RHTab.tsx:383 | isFuncionario && !form.nao_bate_ponto | RhJanelas.tsx:225 |
| campo | input "rh-jornada-saida" | RHTab.tsx:387 | isFuncionario && !form.nao_bate_ponto | RhJanelas.tsx:229 |
| botão ou clique | Botao: Voltar ao padrão [onClick={() => { set('jornada_entrada', ''); set('jornada_saida', '…] | RHTab.tsx:392 | isFuncionario && !form.nao_bate_ponto E form.jornada_entrada \|\| form.jornada_saida | RhJanelas.tsx:234 |
| aviso ou selo | Não foi possível carregar os departamentos ( ). Os que a pessoa já tem não serão mexidos. | RHTab.tsx:401 | erroDepartamentos | RhJanelas.tsx:243 |
| campo | SelectMultiplo "Escolha os departamentos…" | RHTab.tsx:402 | NÃO (erroDepartamentos) | RhJanelas.tsx:244 |
| campo | input {form.data_admissao} | RHTab.tsx:416 | sempre | RhJanelas.tsx:258 |
| campo | select {`Tamanho ${l}`} | RHTab.tsx:427 | sempre | RhJanelas.tsx:269 |
| campo | CampoCep | RHTab.tsx:444 | sempre | RhJanelas.tsx:286 |
| campo | select "UF" | RHTab.tsx:458 | sempre | RhJanelas.tsx:300 |
| campo | select "Parentesco" | RHTab.tsx:473 | sempre | RhJanelas.tsx:315 |
| campo | CampoMoeda "Ex: 3500,00" | RHTab.tsx:489 | isFuncionario | RhJanelas.tsx:331 |
| campo | CampoMoeda "Ex: 5000,00" | RHTab.tsx:495 | NÃO (isFuncionario) | RhJanelas.tsx:337 |
| aba ou filtro | Chips {[{ id: 'nao', rotulo: 'Não' }, { id: 'sim', rotulo: 'Sim' }]} | RHTab.tsx:502 | sempre | RhJanelas.tsx:344 |
| campo | CampoMoeda "Ex: 1045,97" | RHTab.tsx:508 | form.cargo_confianca | RhJanelas.tsx:350 |
| campo | input "Ex: 40" | RHTab.tsx:518 | isFuncionario | RhJanelas.tsx:360 |
| campo | CampoMoeda "Ex: 648,40" | RHTab.tsx:523 | isFuncionario | RhJanelas.tsx:365 |
| campo | CampoMoeda "Ex: 359,00" | RHTab.tsx:530 | isFuncionario | RhJanelas.tsx:372 |
| campo | CampoMoeda "Ex: 436,00" | RHTab.tsx:535 | isFuncionario | RhJanelas.tsx:377 |
| aba ou filtro | Chips {[{ id: 'sim', rotulo: 'Recebe Comissão' }, { id: 'nao', rotulo: 'Sem Comissão' }]} | RHTab.tsx:555 | sempre | RhJanelas.tsx:397 |
| campo | input "Ex: 5.0" | RHTab.tsx:562 | form.recebe_comissao | RhJanelas.tsx:360 |
| campo | input {form.percentual_comissao \|\| 'geral'} | RHTab.tsx:571 | form.recebe_comissao | RhJanelas.tsx:360 |
| aviso ou selo | Estes dados serão usados para cálculo automático de comissões nos relatórios futuros. | RHTab.tsx:583 | form.recebe_comissao | RhJanelas.tsx:161 |
| campo | textarea "O que a pessoa faz na empresa" | RHTab.tsx:595 | sempre | RhJanelas.tsx:437 |
| campo | textarea "Outros trabalhos fora da empresa (se houver)" | RHTab.tsx:599 | sempre | RhJanelas.tsx:441 |
| botão ou clique | Botao: Cancelar [onClick={fecharModal}] | RHTab.tsx:606 | sempre | RhJanelas.tsx:160 |
| botão ou clique | Botao: ... Salvar Colaborador [onClick={salvar}] | RHTab.tsx:607 | disabled={salvando} | RhJanelas.tsx:161 |
| mensagem | 'Selecione o funcionário!' | RHTab.tsx:636 | se !form.funcionario_id | RhJanelas.tsx:467 |
| mensagem | 'Informe horas/minutos!' | RHTab.tsx:638 | se totalMin === 0 && !['Falta','Atestado','Férias','Folga','Viagem'].includes(form.tipo) | RhJanelas.tsx:469 |
| mensagem | 'Erro ao salvar lançamento: ' + erro.message | RHTab.tsx:661 | se erro | RhJanelas.tsx:492 |
| botão ou clique | div: Editar Novo Lançamento Funcionário * Selecione... Data * Tipo * Crédito ↑ Crédito no banco de horas Débi… | RHTab.tsx:669 | sempre | RhJanelas.tsx:162 |
| botão ou clique | Botao: "Fechar" [onClick={onClose}] | RHTab.tsx:673 | sempre | RhJanelas.tsx:500 |
| campo | select {form.funcionario_id} | RHTab.tsx:678 | sempre | RhJanelas.tsx:507 |
| campo | input {form.data} | RHTab.tsx:685 | sempre | RhJanelas.tsx:514 |
| aba ou filtro | Chips {TIPOS_LANCAMENTO.map(t => ({ id: t.v, rotulo: t.v }))} | RHTab.tsx:689 | sempre | RhJanelas.tsx:518 |
| campo | input {form.horas} | RHTab.tsx:702 | !semDuracao | RhJanelas.tsx:531 |
| campo | input {form.minutos_rest} | RHTab.tsx:704 | !semDuracao | RhJanelas.tsx:533 |
| aviso ou selo | Falta Será descontado 1 dia (8h47min) do banco de horas. Atestado Falta abonada — sem desconto no banco de ho… | RHTab.tsx:711 | semDuracao | RhJanelas.tsx:540 |
| campo | textarea {form.obs} | RHTab.tsx:719 | sempre | RhJanelas.tsx:548 |
| botão ou clique | Botao: Cancelar [onClick={onClose}] | RHTab.tsx:723 | sempre | RhJanelas.tsx:162 |
| botão ou clique | Botao: ... Salvar [onClick={salvar}] | RHTab.tsx:724 | disabled={salvando} | RhJanelas.tsx:161 |
| mensagem | 'Selecione o colaborador!' | RHTab.tsx:770 | se !form.funcionario_id | RhJanelas.tsx:589 |
| mensagem | 'Informe o horário!' | RHTab.tsx:771 | se !form.hora_saida | RhJanelas.tsx:590 |
| mensagem | 'Informe o motivo!' | RHTab.tsx:772 | se !form.motivo.trim() | RhJanelas.tsx:591 |
| pergunta | 'Não foi possível registrar a autorização no sistema (' + error.message + '). Imprimir mesmo assim, SEM regis… | RHTab.tsx:777 | error | RhJanelas.tsx:596 |
| impressão ou planilha | imprimirAutorizacao | RHTab.tsx:778 | sempre | RhJanelas.tsx:21 |
| botão ou clique | div: Terceiro — documento gerado como Comunicação (sem necessidade de assinatura de autorização) Colaborador … | RHTab.tsx:783 | sempre | RhJanelas.tsx:234 |
| botão ou clique | Botao: "Fechar" [onClick={onClose}] | RHTab.tsx:787 | sempre | RhJanelas.tsx:500 |
| aviso ou selo | Terceiro — documento gerado como Comunicação (sem necessidade de assinatura de autorização) | RHTab.tsx:792 | isTerceiro | RhJanelas.tsx:540 |
| campo | select {form.funcionario_id} | RHTab.tsx:798 | sempre | RhJanelas.tsx:572 |
| aba ou filtro | Chips {tiposDisponiveis.map(t => ({ id: t, rotulo: t }))} | RHTab.tsx:805 | sempre | RhJanelas.tsx:518 |
| campo | input {form.data} | RHTab.tsx:809 | sempre | RhJanelas.tsx:514 |
| campo | input {form.hora_saida} | RHTab.tsx:816 | sempre | RhJanelas.tsx:633 |
| campo | input {form.hora_retorno} | RHTab.tsx:822 | sempre | RhJanelas.tsx:639 |
| campo | textarea {form.motivo} | RHTab.tsx:827 | sempre | RhJanelas.tsx:644 |
| campo | input "Nome do gerente responsável" | RHTab.tsx:831 | sempre | RhJanelas.tsx:648 |
| botão ou clique | Botao: Cancelar [onClick={onClose}] | RHTab.tsx:836 | sempre | RhJanelas.tsx:162 |
| botão ou clique | Botao: ... Salvar e Imprimir [onClick={salvarEImprimir}] | RHTab.tsx:837 | disabled={salvando} | RhJanelas.tsx:588 |
| mensagem | 'Não foi possível mudar a situação de ' + f.nome + ': ' + (error?.message \|\| 'nada foi gravado') + '.' | RHTab.tsx:859 | se error \|\| !gravadas?.length | RhColaboradores.tsx:54 |
| botão ou clique | div: Status dos Colaboradores ( ) [onClick={() => setCollapsed(c => !c)}] | RHTab.tsx:867 | sempre | RhColaboradores.tsx:86 |
| botão ou clique | Botao: {collapsed ? 'Abrir' : 'Recolher'} [onClick={e => { e.stopPropagation(); setCollapsed(c => !c); }}] | RHTab.tsx:869 | sempre | RhColaboradores.tsx:192 |
| coluna | Nome | RHTab.tsx:879 | !collapsed E NÃO (ativos.length === 0) | RhColaboradores.tsx:196 |
| coluna | Tipo | RHTab.tsx:880 | !collapsed E NÃO (ativos.length === 0) | RhColaboradores.tsx:196 |
| coluna | Cargo / Depto. | RHTab.tsx:881 | !collapsed E NÃO (ativos.length === 0) | RhColaboradores.tsx:196 |
| coluna | Status | RHTab.tsx:882 | !collapsed E NÃO (ativos.length === 0) | RhColaboradores.tsx:196 |
| coluna | Ações | RHTab.tsx:883 | !collapsed E NÃO (ativos.length === 0) | RhColaboradores.tsx:196 |
| aviso ou selo | Funcionário | RHTab.tsx:891 | !collapsed E NÃO (ativos.length === 0) | RhColaboradores.tsx:71 |
| campo | select {`Status de ${f.nome}`} | RHTab.tsx:899 | !collapsed E NÃO (ativos.length === 0) | RhColaboradores.tsx:62 |
| botão ou clique | Botao: {`Editar ${f.nome}`} [onClick={() => onEdit(f)}] | RHTab.tsx:910 | !collapsed E NÃO (ativos.length === 0) | RhColaboradores.tsx:91 |
| botão ou clique | Botao: {`Excluir ${f.nome}`} [onClick={() => onDelete(f)}] | RHTab.tsx:911 | !collapsed E NÃO (ativos.length === 0) | RhColaboradores.tsx:90 |
| mensagem | 'Informe a data do desligamento.' | RHTab.tsx:950 | se !data | RhJanelas.tsx:681 |
| mensagem | 'Escolha o motivo: demissão ou pedido de demissão.' | RHTab.tsx:951 | se !motivo | RhJanelas.tsx:682 |
| mensagem | `A data do desligamento não pode ser anterior à da admissão (${diaBR(admissao)}).` | RHTab.tsx:953 | se admissao && data < admissao | RhJanelas.tsx:684 |
| mensagem | 'Não foi possível salvar: ' + error.message | RHTab.tsx:958 | se error | RhJanelas.tsx:689 |
| botão ou clique | div: Corrigir desligamento Desligar colaborador — A pessoa sai das listas de trabalho (seletor de responsável… | RHTab.tsx:965 | sempre | RhJanelas.tsx:234 |
| botão ou clique | div: Corrigir desligamento Desligar colaborador — A pessoa sai das listas de trabalho (seletor de responsável… | RHTab.tsx:966 | sempre | RhJanelas.tsx:234 |
| campo | input {data} | RHTab.tsx:977 | sempre | RhJanelas.tsx:710 |
| campo | select {motivo} | RHTab.tsx:981 | sempre | RhJanelas.tsx:714 |
| botão ou clique | Botao: Salvando... Salvar Confirmar desligamento [onClick={salvar}] | RHTab.tsx:987 | disabled={salvando} | RhJanelas.tsx:161 |
| botão ou clique | Botao: Cancelar [onClick={onClose}] | RHTab.tsx:990 | disabled={salvando} | RhJanelas.tsx:698 |
| botão ou clique | div: Desligados [onClick={() => setCollapsed(c => !c)}] | RHTab.tsx:1002 | sempre | RhColaboradores.tsx:91 |
| aviso ou selo | <Selo familia="neutro" ponto={false}> | RHTab.tsx:1003 | sempre | RhColaboradores.tsx:36 |
| botão ou clique | Botao: {collapsed ? 'Abrir' : 'Recolher'} [onClick={e => { e.stopPropagation(); setCollapsed(c => !c); }}] | RHTab.tsx:1004 | sempre | RhColaboradores.tsx:192 |
| coluna | Nome | RHTab.tsx:1014 | !collapsed E NÃO (desligados.length === 0) | RhColaboradores.tsx:196 |
| coluna | Tipo | RHTab.tsx:1014 | !collapsed E NÃO (desligados.length === 0) | RhColaboradores.tsx:196 |
| coluna | Cargo / Depto. | RHTab.tsx:1014 | !collapsed E NÃO (desligados.length === 0) | RhColaboradores.tsx:196 |
| coluna | Desligado em | RHTab.tsx:1014 | !collapsed E NÃO (desligados.length === 0) | RhColaboradores.tsx:224 |
| coluna | Motivo | RHTab.tsx:1014 | !collapsed E NÃO (desligados.length === 0) | RhColaboradores.tsx:224 |
| coluna | Ações | RHTab.tsx:1014 | !collapsed E NÃO (desligados.length === 0) | RhColaboradores.tsx:196 |
| botão ou clique | Botao: Corrigir [onClick={() => onCorrigir(f)}] | RHTab.tsx:1027 | !collapsed E NÃO (desligados.length === 0) | RhColaboradores.tsx:87 |
| botão ou clique | Botao: Reativar [onClick={() => onReativar(f)}] | RHTab.tsx:1028 | !collapsed E NÃO (desligados.length === 0) | RhColaboradores.tsx:86 |
| pergunta | `Fechar banco de horas de ${mesNome(mes)}/${ano} para este funcionário? Saldo atual: ${fmtMin(saldo)}` | RHTab.tsx:1061 | sempre | RHTab.tsx:139 |
| mensagem | 'Não foi possível fechar o mês: ' + error.message | RHTab.tsx:1068 | se error | RHTab.tsx:146 |
| botão ou clique | div: Banco de Horas [onClick={()=>setCollapsed(c=>!c)}] | RHTab.tsx:1074 | sempre | RHTab.tsx:247 |
| botão ou clique | div: [onClick={e=>e.stopPropagation()}] | RHTab.tsx:1076 | sempre | RHTab.tsx:247 |
| campo | select "Mês" | RHTab.tsx:1077 | sempre | RHTab.tsx:233 |
| campo | select "Ano" | RHTab.tsx:1080 | sempre | RHTab.tsx:233 |
| botão ou clique | Botao: {collapsed ? 'Abrir' : 'Recolher'} [onClick={e=>{e.stopPropagation();setCollapsed(c=>!c);}}] | RHTab.tsx:1083 | sempre | RHTab.tsx:232 |
| coluna | Funcionário | RHTab.tsx:1090 | !collapsed | RHTab.tsx:298 |
| coluna | Cargo | RHTab.tsx:1090 | !collapsed | RHTab.tsx:155 |
| coluna | Hora Extra | RHTab.tsx:1091 | !collapsed | RHTab.tsx:156 |
| coluna | Atrasos/Débitos | RHTab.tsx:1092 | !collapsed | RHTab.tsx:157 |
| coluna | Saldo | RHTab.tsx:1093 | !collapsed | RHTab.tsx:158 |
| coluna | Fechar Mês | RHTab.tsx:1094 | !collapsed | RHTab.tsx:159 |
| botão ou clique | Botao: ... Fechar [onClick={()=>fecharMes(f.id, saldo)}] | RHTab.tsx:1112 | !collapsed E disabled={fechando===f.id} | RHTab.tsx:177 |
| botão ou clique | div: KPI — Absenteísmo & Horas Todos os funcionários Todos os tipos [onClick={()=>setCollapsed(c=>!c)}] | RHTab.tsx:1167 | sempre | RHTab.tsx:247 |
| botão ou clique | div: Todos os funcionários Todos os tipos [onClick={e=>e.stopPropagation()}] | RHTab.tsx:1169 | sempre | RHTab.tsx:247 |
| campo | select "Funcionário" | RHTab.tsx:1170 | sempre | RHTab.tsx:233 |
| campo | select "Tipo de lançamento" | RHTab.tsx:1174 | sempre | RHTab.tsx:237 |
| campo | select "Mês" | RHTab.tsx:1178 | sempre | RHTab.tsx:237 |
| campo | select "Ano" | RHTab.tsx:1181 | sempre | RHTab.tsx:237 |
| botão ou clique | Botao: {collapsed ? 'Abrir' : 'Recolher'} [onClick={e=>{e.stopPropagation();setCollapsed(c=>!c);}}] | RHTab.tsx:1184 | sempre | RHTab.tsx:232 |
| botão ou clique | Botao: Ver gráfico e lançamentos Recolher detalhes [onClick={()=>setCollapsed(c=>!c)}] | RHTab.tsx:1204 | sempre | RHTab.tsx:248 |
| coluna | Data | RHTab.tsx:1258 | !collapsed E NÃO (filtered.length === 0) | RHTab.tsx:298 |
| coluna | Funcionário | RHTab.tsx:1258 | !collapsed E NÃO (filtered.length === 0) | RHTab.tsx:298 |
| coluna | Tipo | RHTab.tsx:1258 | !collapsed E NÃO (filtered.length === 0) | RHTab.tsx:298 |
| coluna | Duração | RHTab.tsx:1258 | !collapsed E NÃO (filtered.length === 0) | RHTab.tsx:298 |
| coluna | Observação | RHTab.tsx:1258 | !collapsed E NÃO (filtered.length === 0) | RHTab.tsx:298 |
| aviso ou selo | <Selo familia={FAMILIA_LANCAMENTO[l.tipo] \|\| 'neutro'} ponto={false}> | RHTab.tsx:1268 | !collapsed E NÃO (filtered.length === 0) | RHTab.tsx:308 |
| botão ou clique | div: Autorizações de Saída / Entrada ( ) [onClick={()=>setCollapsed(c=>!c)}] | RHTab.tsx:1292 | sempre | RHTab.tsx:247 |
| botão ou clique | Botao: {collapsed ? 'Abrir' : 'Recolher'} [onClick={e=>{e.stopPropagation();setCollapsed(c=>!c);}}] | RHTab.tsx:1294 | sempre | RHTab.tsx:328 |
| coluna | Data | RHTab.tsx:1303 | !collapsed E NÃO (autorizacoes.length === 0) | RHTab.tsx:298 |
| coluna | Funcionário | RHTab.tsx:1303 | !collapsed E NÃO (autorizacoes.length === 0) | RHTab.tsx:298 |
| coluna | Tipo | RHTab.tsx:1303 | !collapsed E NÃO (autorizacoes.length === 0) | RHTab.tsx:298 |
| coluna | Saída | RHTab.tsx:1303 | !collapsed E NÃO (autorizacoes.length === 0) | RHTab.tsx:371 |
| coluna | Retorno | RHTab.tsx:1303 | !collapsed E NÃO (autorizacoes.length === 0) | RHTab.tsx:371 |
| coluna | Motivo | RHTab.tsx:1303 | !collapsed E NÃO (autorizacoes.length === 0) | RHTab.tsx:371 |
| coluna | Aprovado por | RHTab.tsx:1303 | !collapsed E NÃO (autorizacoes.length === 0) | RHTab.tsx:371 |
| coluna | (sem texto) | RHTab.tsx:1303 | !collapsed E NÃO (autorizacoes.length === 0) | RHTab.tsx:298 |
| aviso ou selo | <Selo familia={(a.tipo\|\|'').includes('Saída') ? 'atencao' : 'info'} ponto={false}> | RHTab.tsx:1312 | !collapsed E NÃO (autorizacoes.length === 0) | RHTab.tsx:339 |
| botão ou clique | Botao: {`Imprimir autorização de ${func?.nome \|\| 'colaborador'}`} [onClick={()=>onImprimir(a, func)}] | RHTab.tsx:1318 | !collapsed E NÃO (autorizacoes.length === 0) | RHTab.tsx:355 |
| aviso ou selo | <Selo familia={FAMILIA_LANCAMENTO[tipo]} ponto={false}> | RHTab.tsx:1448 | n > 0 | RhRelatorios.tsx:45 |
| coluna | Funcionário | RHTab.tsx:1453 | sempre | RhRelatorios.tsx:50 |
| coluna | Créditos | RHTab.tsx:1454 | sempre | RhRelatorios.tsx:51 |
| coluna | Débitos | RHTab.tsx:1455 | sempre | RhRelatorios.tsx:52 |
| coluna | Saldo | RHTab.tsx:1456 | sempre | RhRelatorios.tsx:53 |
| coluna | Faltas | RHTab.tsx:1457 | sempre | RhRelatorios.tsx:54 |
| coluna | Atestados | RHTab.tsx:1458 | sempre | RhRelatorios.tsx:55 |
| coluna | Declarações | RHTab.tsx:1459 | sempre | RhRelatorios.tsx:56 |
| coluna | Saídas Ant. | RHTab.tsx:1460 | sempre | RhRelatorios.tsx:57 |
| coluna | Entradas Ant. | RHTab.tsx:1461 | sempre | RhRelatorios.tsx:58 |
| botão ou clique | div: Relatório de Uniformes Todos Funcionários Terceiros Imprimir [onClick={()=>setCollapsed(c=>!c)}] | RHTab.tsx:1563 | sempre | RhRelatorios.tsx:150 |
| botão ou clique | div: Todos Funcionários Terceiros Imprimir [onClick={e=>e.stopPropagation()}] | RHTab.tsx:1565 | sempre | RhRelatorios.tsx:150 |
| campo | select "Tipo de colaborador" | RHTab.tsx:1566 | sempre | RhRelatorios.tsx:147 |
| botão ou clique | Botao: Imprimir [onClick={imprimir}] | RHTab.tsx:1569 | sempre | RhRelatorios.tsx:150 |
| botão ou clique | Botao: {collapsed ? 'Abrir' : 'Recolher'} [onClick={e=>{e.stopPropagation();setCollapsed(c=>!c);}}] | RHTab.tsx:1570 | sempre | RhRelatorios.tsx:27 |
| coluna | Nome | RHTab.tsx:1611 | !collapsed | RhRelatorios.tsx:187 |
| coluna | Cargo | RHTab.tsx:1611 | !collapsed | RhRelatorios.tsx:187 |
| coluna | Camiseta | RHTab.tsx:1611 | !collapsed | RhRelatorios.tsx:187 |
| coluna | Calça | RHTab.tsx:1611 | !collapsed | RhRelatorios.tsx:187 |
| coluna | Sapato | RHTab.tsx:1611 | !collapsed | RhRelatorios.tsx:187 |
| campo | select "Mês" | RHTab.tsx:1680 | sempre | RhRelatorios.tsx:254 |
| campo | select "Ano" | RHTab.tsx:1683 | sempre | RhRelatorios.tsx:254 |
| campo | select "Funcionário" | RHTab.tsx:1690 | sempre | RhRelatorios.tsx:254 |
| botão ou clique | div: Relatórios de Horas [onClick={()=>setCollapsed(c=>!c)}] | RHTab.tsx:1699 | sempre | RhRelatorios.tsx:150 |
| botão ou clique | Botao: {collapsed ? 'Abrir' : 'Recolher'} [onClick={e=>{e.stopPropagation();setCollapsed(c=>!c);}}] | RHTab.tsx:1701 | sempre | RhRelatorios.tsx:27 |
| aba ou filtro | Chips {[ { id:'individual', rotulo:'Individual', icone:mdiAccountOutline }, { id:'parcial', rotulo:'Parcial p… | RHTab.tsx:1707 | !collapsed | RhRelatorios.tsx:264 |
| botão ou clique | Botao: Imprimir [onClick={() => { if (!funcId) { alert('Selecione um funcionário!');…] | RHTab.tsx:1720 | !collapsed E aba === 'individual' | RhRelatorios.tsx:277 |
| mensagem | 'Selecione um funcionário!' | RHTab.tsx:1722 | !collapsed E aba === 'individual' E se !funcId | RhRelatorios.tsx:279 |
| impressão ou planilha | imprimirRelatorio | RHTab.tsx:1724 | !collapsed E aba === 'individual' | RhRelatorios.tsx:282 |
| campo | input "Data inicial" | RHTab.tsx:1744 | !collapsed E aba === 'parcial' | RhRelatorios.tsx:301 |
| campo | input "Data final" | RHTab.tsx:1746 | !collapsed E aba === 'parcial' | RhRelatorios.tsx:303 |
| botão ou clique | Botao: Imprimir [onClick={() => { if (!dtInicio \\|\\| !dtFim) { alert('Selecione o pe…] | RHTab.tsx:1748 | !collapsed E aba === 'parcial' | RhRelatorios.tsx:277 |
| mensagem | 'Selecione o período!' | RHTab.tsx:1750 | !collapsed E aba === 'parcial' E se !dtInicio \|\| !dtFim | RhRelatorios.tsx:307 |
| impressão ou planilha | imprimirRelatorio | RHTab.tsx:1752 | !collapsed E aba === 'parcial' | RhRelatorios.tsx:310 |
| botão ou clique | Botao: Imprimir [onClick={() => imprimirRelatorio( 'Fechamento Consolidado — Todos o…] | RHTab.tsx:1770 | !collapsed E aba === 'consolidado' | RhRelatorios.tsx:277 |
| impressão ou planilha | imprimirRelatorio | RHTab.tsx:1771 | !collapsed E aba === 'consolidado' | RhRelatorios.tsx:281 |
| botão ou clique | div: Relatório de Técnicos Imprimir [onClick={()=>setCollapsed(c=>!c)}] | RHTab.tsx:1922 | sempre | RhComissoes.tsx:460 |
| botão ou clique | div: Imprimir [onClick={e=>e.stopPropagation()}] | RHTab.tsx:1924 | sempre | RhComissoes.tsx:460 |
| campo | input "Filtrar por nome..." | RHTab.tsx:1925 | sempre | RhComissoes.tsx:502 |
| botão ou clique | Botao: Imprimir [onClick={imprimir}] | RHTab.tsx:1927 | sempre | RhComissoes.tsx:460 |
| botão ou clique | Botao: {collapsed ? 'Abrir' : 'Recolher'} [onClick={e=>{e.stopPropagation();setCollapsed(c=>!c);}}] | RHTab.tsx:1928 | sempre | RhComissoes.tsx:447 |
| aviso ou selo | <Faixa tom="erro"> | RHTab.tsx:1933 | !collapsed E erro | RhComissoes.tsx:464 |
| botão ou clique | div: ! — · — Funcionário Informar o responsável nestas OPs Nao cadastrado no RH OS OP [onClick={()=>setExpand… | RHTab.tsx:1940 | !collapsed E NÃO (loading) E NÃO (filtrado.length === 0) | RhComissoes.tsx:138 |
| aviso ou selo | Funcionário | RHTab.tsx:1949 | !collapsed E NÃO (loading) E NÃO (filtrado.length === 0) E tec.func | RhComissoes.tsx:162 |
| aviso ou selo | OS | RHTab.tsx:1955 | !collapsed E NÃO (loading) E NÃO (filtrado.length === 0) E tec.totalOS > 0 | RhComissoes.tsx:517 |
| aviso ou selo | OP | RHTab.tsx:1956 | !collapsed E NÃO (loading) E NÃO (filtrado.length === 0) E tec.totalOP > 0 | RhComissoes.tsx:466 |
| aviso ou selo | Estas OPs estão sem responsável comercial. Abra cada OP e informe quem é o responsável; o cadastro de pessoas… | RHTab.tsx:1963 | !collapsed E NÃO (loading) E NÃO (filtrado.length === 0) E expandido === tec.nome E tec.semResp | RhComissoes.tsx:466 |
| coluna | OS | RHTab.tsx:1971 | !collapsed E NÃO (loading) E NÃO (filtrado.length === 0) E expandido === tec.nome E tec.os.length > 0 | RhComissoes.tsx:179 |
| coluna | Cliente / Veículo | RHTab.tsx:1972 | !collapsed E NÃO (loading) E NÃO (filtrado.length === 0) E expandido === tec.nome E tec.os.length > 0 | RhComissoes.tsx:180 |
| coluna | Tipo | RHTab.tsx:1973 | !collapsed E NÃO (loading) E NÃO (filtrado.length === 0) E expandido === tec.nome E tec.os.length > 0 | RhComissoes.tsx:361 |
| coluna | Status | RHTab.tsx:1974 | !collapsed E NÃO (loading) E NÃO (filtrado.length === 0) E expandido === tec.nome E tec.os.length > 0 | RhComissoes.tsx:602 |
| coluna | Início | RHTab.tsx:1975 | !collapsed E NÃO (loading) E NÃO (filtrado.length === 0) E expandido === tec.nome E tec.os.length > 0 | RhComissoes.tsx:183 |
| coluna | Conclusão | RHTab.tsx:1976 | !collapsed E NÃO (loading) E NÃO (filtrado.length === 0) E expandido === tec.nome E tec.os.length > 0 | RhComissoes.tsx:184 |
| aviso ou selo | — | RHTab.tsx:1983 | !collapsed E NÃO (loading) E NÃO (filtrado.length === 0) E expandido === tec.nome E tec.os.length > 0 | RhComissoes.tsx:191 |
| aviso ou selo | <Selo familia={familiaStatusOS(o.status)} ponto={false}> | RHTab.tsx:1984 | !collapsed E NÃO (loading) E NÃO (filtrado.length === 0) E expandido === tec.nome E tec.os.length > 0 E o.status | RhComissoes.tsx:517 |
| coluna | OP | RHTab.tsx:2000 | !collapsed E NÃO (loading) E NÃO (filtrado.length === 0) E expandido === tec.nome E tec.op.length > 0 | RhComissoes.tsx:208 |
| coluna | Cliente | RHTab.tsx:2001 | !collapsed E NÃO (loading) E NÃO (filtrado.length === 0) E expandido === tec.nome E tec.op.length > 0 | RhComissoes.tsx:363 |
| coluna | Status | RHTab.tsx:2002 | !collapsed E NÃO (loading) E NÃO (filtrado.length === 0) E expandido === tec.nome E tec.op.length > 0 | RhComissoes.tsx:602 |
| coluna | Data | RHTab.tsx:2003 | !collapsed E NÃO (loading) E NÃO (filtrado.length === 0) E expandido === tec.nome E tec.op.length > 0 | RhComissoes.tsx:604 |
| mensagem | 'Informe as duas datas do período.' | RHTab.tsx:2075 | se modoPeriodo === 'intervalo' E se !dataDe \|\| !dataAte | RhComissoes.tsx:282 |
| mensagem | 'Sem permissão para aprovar comissões.' | RHTab.tsx:2096 | se !podeAutorizar | RhComissoes.tsx:305 |
| mensagem | 'Erro: ' + error.message | RHTab.tsx:2114 | se error | RhComissoes.tsx:575 |
| mensagem | 'Não foi possível gerar o documento: ' + ((e as Error \| undefined)?.message \|\| e) | RHTab.tsx:2130 | se !tratarFalhaDeArquivoNovo(e) | RhComissoes.tsx:339 |
| botão ou clique | div: Comissões de Técnicos [onClick={()=>setCollapsed(c=>!c)}] | RHTab.tsx:2139 | sempre | RhComissoes.tsx:488 |
| botão ou clique | div: [onClick={e=>e.stopPropagation()}] | RHTab.tsx:2141 | sempre | RhComissoes.tsx:488 |
| aba ou filtro | Chips {[ { id:'calculo', rotulo:'Cálculo' }, { id:'relatorio', rotulo:'Histórico' }, ]} | RHTab.tsx:2142 | sempre | RhComissoes.tsx:447 |
| botão ou clique | Botao: {collapsed ? 'Abrir' : 'Recolher'} [onClick={e=>{e.stopPropagation();setCollapsed(c=>!c);}}] | RHTab.tsx:2146 | sempre | RhComissoes.tsx:447 |
| aba ou filtro | Chips {[ { id:'faturada', rotulo:'Faturada', icone:mdiCheckCircleOutline, titulo:'OPs/OSs com NF emitida dent… | RHTab.tsx:2154 | !collapsed && abaComissao === 'calculo' | RhComissoes.tsx:492 |
| aba ou filtro | Chips {[ { id:'mes', rotulo:'Mês/Ano' }, { id:'intervalo', rotulo:'Período (De/Até)' }, ]} | RHTab.tsx:2158 | !collapsed && abaComissao === 'calculo' | RhComissoes.tsx:496 |
| campo | select "Mês" | RHTab.tsx:2164 | !collapsed && abaComissao === 'calculo' E modoPeriodo === 'mes' | RhComissoes.tsx:507 |
| campo | select "Ano" | RHTab.tsx:2167 | !collapsed && abaComissao === 'calculo' E modoPeriodo === 'mes' | RhComissoes.tsx:507 |
| campo | input "Data inicial" | RHTab.tsx:2173 | !collapsed && abaComissao === 'calculo' E NÃO (modoPeriodo === 'mes') | RhComissoes.tsx:502 |
| campo | input "Data final" | RHTab.tsx:2175 | !collapsed && abaComissao === 'calculo' E NÃO (modoPeriodo === 'mes') | RhComissoes.tsx:504 |
| campo | select "Origem" | RHTab.tsx:2178 | !collapsed && abaComissao === 'calculo' | RhComissoes.tsx:507 |
| botão ou clique | Botao: Calculando... Calcular [onClick={calcular}] | RHTab.tsx:2182 | !collapsed && abaComissao === 'calculo' E disabled={loading} | RhComissoes.tsx:488 |
| botão ou clique | Botao: Gerando… Emitir documento (PDF) [onClick={emitirDocumentoPdf}] | RHTab.tsx:2185 | !collapsed && abaComissao === 'calculo' E disabled={emitindo \|\| loading \|\| !rotuloCalculo \|\| (dados.length === 0 && semTecnico.length === 0)} | RhComissoes.tsx:484 |
| aviso ou selo | equipe Equipe dupla Dupla Individual | RHTab.tsx:2206 | !collapsed && abaComissao === 'calculo' E grupos.length > 0 | RhComissoes.tsx:412 |
| aviso ou selo | OP/OS com faturamento no período SEM técnico apontado (não geram comissão de produção): , ` e mais ${semTecni… | RHTab.tsx:2225 | !collapsed && abaComissao === 'calculo' E semTecnico.length > 0 | RhComissoes.tsx:478 |
| botão ou clique | Botao: ... Aprovar [onClick={()=>aprovar(tec)}] | RHTab.tsx:2259 | !collapsed && abaComissao === 'calculo' E podeAutorizar && !aprov && modoPeriodo === 'mes' && modoFatura === 'faturada' E disabled={aprovando===tec.tecnicoId} | RhComissoes.tsx:350 |
| coluna | Tipo | RHTab.tsx:2268 | !collapsed && abaComissao === 'calculo' | RhComissoes.tsx:361 |
| coluna | Nº | RHTab.tsx:2269 | !collapsed && abaComissao === 'calculo' | RhComissoes.tsx:362 |
| coluna | Cliente | RHTab.tsx:2270 | !collapsed && abaComissao === 'calculo' | RhComissoes.tsx:363 |
| coluna | Valor Total | RHTab.tsx:2271 | !collapsed && abaComissao === 'calculo' | RhComissoes.tsx:364 |
| coluna | Mão de Obra | RHTab.tsx:2272 | !collapsed && abaComissao === 'calculo' | RhComissoes.tsx:365 |
| coluna | Base Cálculo | RHTab.tsx:2273 | !collapsed && abaComissao === 'calculo' | RhComissoes.tsx:366 |
| coluna | Comissão | RHTab.tsx:2274 | !collapsed && abaComissao === 'calculo' | RhComissoes.tsx:601 |
| coluna | faturada Fat. Concl. | RHTab.tsx:2275 | !collapsed && abaComissao === 'calculo' | RhComissoes.tsx:493 |
| aviso ou selo | <Selo familia={item.tipo==='OP' ? 'ok' : 'info'} ponto={false}> | RHTab.tsx:2283 | !collapsed && abaComissao === 'calculo' | RhComissoes.tsx:478 |
| aviso ou selo | APOIO | RHTab.tsx:2284 | !collapsed && abaComissao === 'calculo' E item.papel==='apoio' | RhComissoes.tsx:478 |
| aviso ou selo | SERRALHERIA | RHTab.tsx:2285 | !collapsed && abaComissao === 'calculo' E item.papel==='serralheria' | RhComissoes.tsx:378 |
| aviso ou selo | lote/ | RHTab.tsx:2290 | !collapsed && abaComissao === 'calculo' E item.qtdVeiculosLote! > 1 | RhComissoes.tsx:410 |
| campo | select "Mês" | RHTab.tsx:2347 | sempre | RhComissoes.tsx:507 |
| campo | select "Ano" | RHTab.tsx:2350 | sempre | RhComissoes.tsx:507 |
| botão ou clique | Botao: Buscando... Buscar [onClick={buscar}] | RHTab.tsx:2353 | disabled={loading} | RhComissoes.tsx:586 |
| coluna | Técnico | RHTab.tsx:2364 | dados.length > 0 | RhComissoes.tsx:595 |
| coluna | Incide em | RHTab.tsx:2365 | dados.length > 0 | RhComissoes.tsx:596 |
| coluna | % | RHTab.tsx:2366 | dados.length > 0 | RhComissoes.tsx:597 |
| coluna | OPs | RHTab.tsx:2367 | dados.length > 0 | RhComissoes.tsx:598 |
| coluna | OSs | RHTab.tsx:2368 | dados.length > 0 | RhComissoes.tsx:599 |
| coluna | Base | RHTab.tsx:2369 | dados.length > 0 | RhComissoes.tsx:600 |
| coluna | Comissão | RHTab.tsx:2370 | dados.length > 0 | RhComissoes.tsx:601 |
| coluna | Status | RHTab.tsx:2371 | dados.length > 0 | RhComissoes.tsx:602 |
| coluna | Aprovado por | RHTab.tsx:2372 | dados.length > 0 | RhComissoes.tsx:603 |
| coluna | Data | RHTab.tsx:2373 | dados.length > 0 | RhComissoes.tsx:604 |
| aviso ou selo | aprovado Aprovado Pendente | RHTab.tsx:2386 | dados.length > 0 | RhComissoes.tsx:546 |
| botão ou clique | Botao: Abrir o Relógio Ponto [onClick={() => onIrPara('ponto')}] | RHTab.tsx:2451 | sempre | RHTab.tsx:55 |
| aviso ou selo | Não foi possível ler o ponto de hoje: | RHTab.tsx:2455 | NÃO (!devem.length) E NÃO (e.carregando) E e.erro | RHTab.tsx:58 |
| botão ou clique | Botao: Relatórios [onClick={() => onIrPara('relatorios')}] | RHTab.tsx:2490 | sempre | RHTab.tsx:90 |
| aviso ou selo | hoje | RHTab.tsx:2497 | NÃO (!aniversariantes.length) E dia === diaHoje | RHTab.tsx:96 |
| aviso ou selo | Todas as fichas ativas estão completas. | RHTab.tsx:2506 | !incompletos.length | RHTab.tsx:105 |
| coluna | Pessoa | RHTab.tsx:2509 | NÃO (!incompletos.length) | RHTab.tsx:108 |
| coluna | O que falta | RHTab.tsx:2509 | NÃO (!incompletos.length) | RHTab.tsx:108 |
| coluna | (sem texto) | RHTab.tsx:2509 | NÃO (!incompletos.length) | RHTab.tsx:343 |
| aviso ou selo | <Selo key={x} familia={x === 'CPF' ? 'erro' : 'atencao'} ponto={false}> | RHTab.tsx:2514 | NÃO (!incompletos.length) | RHTab.tsx:380 |
| botão ou clique | Botao: Abrir ficha [onClick={() => onAbrirFicha(f)}] | RHTab.tsx:2515 | NÃO (!incompletos.length) | RHTab.tsx:114 |
| chega de fora | window.__acnDeepLink?.pontoVisao | RHTab.tsx:2549 | sempre | RHTab.tsx:425 |
| link e endereço | useAbaNoEndereco({ tela: 'rh', inicial: () => { const pedida = window.__acnDeepLink?.rhAba; if (pedida) { win… | RHTab.tsx:2552 | sempre | RHTab.tsx:518 |
| chega de fora | window.__acnDeepLink?.rhAba | RHTab.tsx:2553 | sempre | RHTab.tsx:518 |
| chega de fora | window.__acnDeepLink = null | RHTab.tsx:2554 | se pedida | RHTab.tsx:518 |
| atualização periódica | intervaloVisivel(()=>fetch(true), 60000) | RHTab.tsx:2584 | sempre | RHTab.tsx:555 |
| pergunta | `Reativar "${f.nome}"?\n\nEla volta para as listas de trabalho com o status Ativo.` | RHTab.tsx:2590 | sempre | RHTab.tsx:521 |
| mensagem | 'Não foi possível reativar: ' + error.message | RHTab.tsx:2593 | se error | RHTab.tsx:477 |
| aba ou filtro | Abas {itensAbas} | RHTab.tsx:2621 | sempre | RHTab.tsx:515 |
| botão ou clique | Botao: Colaborador [onClick={()=>setModalFunc('new')}] | RHTab.tsx:2630 | NÃO (loading) E NÃO (aba === 'geral') E aba === 'colaboradores' | RHTab.tsx:520 |
| botão ou clique | Botao: Departamentos [onClick={()=>setModalDeptos(true)}] | RHTab.tsx:2631 | NÃO (loading) E NÃO (aba === 'geral') E aba === 'colaboradores' | RHTab.tsx:520 |
| botão ou clique | Botao: Cargos [onClick={()=>setModalCargos(true)}] | RHTab.tsx:2632 | NÃO (loading) E NÃO (aba === 'geral') E aba === 'colaboradores' | RHTab.tsx:520 |
| pergunta | `Excluir o funcionário "${f.nome}"?\n\nEsta ação irá desativá-lo do sistema.` | RHTab.tsx:2641 | NÃO (loading) E NÃO (aba === 'geral') E aba === 'colaboradores' | RHTab.tsx:504 |
| mensagem | 'Não foi possível desativar ' + f.nome + ': ' + (error?.message \|\| 'nada foi gravado') + '.' | RHTab.tsx:2643 | NÃO (loading) E NÃO (aba === 'geral') E aba === 'colaboradores' E se error \|\| !gravadas?.length | RHTab.tsx:506 |
| botão ou clique | Botao: Nova autorização [onClick={()=>setModalAut(true)}] | RHTab.tsx:2684 | NÃO (loading) E NÃO (aba === 'geral') E NÃO (aba === 'colaboradores') E NÃO (aba === 'ponto') E NÃO (aba === 'comissoes') E NÃO (aba === 'relatorios') E podeAutorizar | RHTab.tsx:538 |
| impressão ou planilha | imprimirAutorizacao | RHTab.tsx:2690 | NÃO (loading) E NÃO (aba === 'geral') E NÃO (aba === 'colaboradores') E NÃO (aba === 'ponto') E NÃO (aba === 'comissoes') E NÃO (aba === 'relatorios') | RHTab.tsx:386 |
| janela ou peça | ModalFuncionario: [onClose={()=>setModalFunc(null)}] | RHTab.tsx:2698 | modalFunc | RHTab.tsx:581 |
| janela ou peça | ModalCargos: [onClose={()=>setModalCargos(false)}] | RHTab.tsx:2710 | modalCargos | RHTab.tsx:581 |
| janela ou peça | ModalDepartamentos: [onClose={()=>setModalDeptos(false)}] | RHTab.tsx:2714 | modalDeptos | RHTab.tsx:581 |
| janela ou peça | ModalLancamento: [onClose={()=>setModalLanc(false)}] | RHTab.tsx:2718 | modalLanc | RHTab.tsx:581 |
| janela ou peça | ModalAutorizacao: [onClose={()=>setModalAut(false)}] | RHTab.tsx:2726 | modalAut | RHTab.tsx:581 |
| janela ou peça | ModalDesligar: [onClose={()=>setModalDesligar(null)}] | RHTab.tsx:2733 | modalDesligar | RHTab.tsx:581 |

## src/RelogioPonto.tsx (91)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| botão ou clique | BotaoLink: [onClick={onClick}] | RelogioPonto.tsx:63 | sempre | RelogioPonto.tsx:78 |
| aviso ou selo | Nenhum CLT da Detech ativo no cadastro do RH. | RelogioPonto.tsx:82 | se !devem.length | RelogioPonto.tsx:99 |
| aba ou filtro | Chips {[ { id: 'todos', rotulo: 'Todos', contagem: linhas.length }, { id: 'nao_bateu', rotulo: 'Ainda não bat… | RelogioPonto.tsx:92 | sempre | RelogioPonto.tsx:110 |
| coluna | Pessoa | RelogioPonto.tsx:98 | sempre | RelogioPonto.tsx:139 |
| coluna | Departamento | RelogioPonto.tsx:98 | sempre | RelogioPonto.tsx:139 |
| coluna | Horário | RelogioPonto.tsx:98 | sempre | RelogioPonto.tsx:139 |
| coluna | Jornada de hoje | RelogioPonto.tsx:98 | sempre | RelogioPonto.tsx:139 |
| coluna | Batidas de hoje | RelogioPonto.tsx:98 | sempre | RelogioPonto.tsx:139 |
| coluna | Situação | RelogioPonto.tsx:98 | sempre | RelogioPonto.tsx:139 |
| botão ou clique | LinkPessoa: [onClick={() => abrir(p)}] | RelogioPonto.tsx:102 | sempre | RelogioPonto.tsx:143 |
| aviso ou selo | próprio | RelogioPonto.tsx:104 | horario.proprio | RelogioPonto.tsx:128 |
| aviso ou selo | {sit.dica} | RelogioPonto.tsx:107 | sempre | RelogioPonto.tsx:127 |
| impressão ou planilha | baixarPlanilha | RelogioPonto.tsx:126 | sempre | RelogioPonto.tsx:167 |
| aviso ou selo | Como tratar: o sistema só mostra o ponto, a correção é feita na Secullum — incluir a batida que faltou, lança… | RelogioPonto.tsx:138 | sempre | RelogioPonto.tsx:182 |
| aba ou filtro | Chips {[ { id: 'ajusta', rotulo: 'Precisam de ajuste', contagem: c.ajusta }, ...TIPOS_DE_OCORRENCIA.map(t => … | RelogioPonto.tsx:143 | sempre | RelogioPonto.tsx:187 |
| campo | select "Filtrar por pessoa" | RelogioPonto.tsx:148 | sempre | RelogioPonto.tsx:192 |
| botão ou clique | Botao: Baixar planilha [onClick={baixar}] | RelogioPonto.tsx:152 | disabled={!vistas.length} | RelogioPonto.tsx:196 |
| aviso ou selo | Nada neste filtro. `Nenhuma ocorrência em ${rotuloDoMes(mes)}.` | RelogioPonto.tsx:155 | !vistas.length | RelogioPonto.tsx:199 |
| coluna | Data | RelogioPonto.tsx:159 | NÃO (!vistas.length) | RelogioPonto.tsx:223 |
| coluna | Pessoa | RelogioPonto.tsx:159 | NÃO (!vistas.length) | RelogioPonto.tsx:223 |
| coluna | Departamento | RelogioPonto.tsx:159 | NÃO (!vistas.length) | RelogioPonto.tsx:223 |
| coluna | Ocorrência | RelogioPonto.tsx:159 | NÃO (!vistas.length) | RelogioPonto.tsx:223 |
| coluna | Detalhe | RelogioPonto.tsx:159 | NÃO (!vistas.length) | RelogioPonto.tsx:223 |
| botão ou clique | LinkPessoa: [onClick={() => abrir(p!)}] | RelogioPonto.tsx:166 | NÃO (!vistas.length) | RelogioPonto.tsx:230 |
| aviso ou selo | {t.dica} | RelogioPonto.tsx:168 | NÃO (!vistas.length) | RelogioPonto.tsx:209 |
| aviso ou selo | Não há ponto guardado de . | RelogioPonto.tsx:190 | se !linhas.length | RelogioPonto.tsx:254 |
| impressão ou planilha | baixarPlanilha | RelogioPonto.tsx:193 | sempre | RelogioPonto.tsx:257 |
| coluna | Pessoa | RelogioPonto.tsx:220 | sempre | RelogioPonto.tsx:284 |
| coluna | {rotuloDoDia(d)} | RelogioPonto.tsx:223 | sempre | RelogioPonto.tsx:287 |
| coluna | (sem texto) | RelogioPonto.tsx:230 | sempre | RelogioPonto.tsx:294 |
| botão ou clique | LinkPessoa: [onClick={() => abrir(p)}] | RelogioPonto.tsx:230 | sempre | RelogioPonto.tsx:294 |
| botão ou clique | button: {`${rotuloDoDia(d)} · ${nome(p)} · ${c.titulo}`} [onClick={() => abrir(p)}] | RelogioPonto.tsx:235 | sempre | RelogioPonto.tsx:299 |
| botão ou clique | Botao: Baixar planilha [onClick={baixar}] | RelogioPonto.tsx:248 | sempre | RelogioPonto.tsx:312 |
| coluna | Pessoa | RelogioPonto.tsx:252 | sempre | RelogioPonto.tsx:316 |
| coluna | Departamento | RelogioPonto.tsx:252 | sempre | RelogioPonto.tsx:316 |
| coluna | Dias trabalhados | RelogioPonto.tsx:252 | sempre | RelogioPonto.tsx:316 |
| coluna | Normais | RelogioPonto.tsx:252 | sempre | RelogioPonto.tsx:316 |
| coluna | Extras | RelogioPonto.tsx:252 | sempre | RelogioPonto.tsx:316 |
| coluna | Faltas | RelogioPonto.tsx:252 | sempre | RelogioPonto.tsx:316 |
| coluna | Atrasos | RelogioPonto.tsx:252 | sempre | RelogioPonto.tsx:316 |
| coluna | Banco de horas | RelogioPonto.tsx:252 | sempre | RelogioPonto.tsx:316 |
| coluna | A ajustar | RelogioPonto.tsx:252 | sempre | RelogioPonto.tsx:316 |
| botão ou clique | LinkPessoa: [onClick={() => abrir(p)}] | RelogioPonto.tsx:256 | sempre | RelogioPonto.tsx:320 |
| aviso ou selo | Não há ponto guardado de . | RelogioPonto.tsx:290 | se dados.totais.size === 0 | RelogioPonto.tsx:354 |
| aviso ou selo | Ninguém tem hora extra em . | RelogioPonto.tsx:291 | se !linhas.length | RelogioPonto.tsx:355 |
| impressão ou planilha | baixarPlanilha | RelogioPonto.tsx:292 | sempre | RelogioPonto.tsx:356 |
| botão ou clique | Botao: Baixar planilha [onClick={baixar}] | RelogioPonto.tsx:304 | sempre | RelogioPonto.tsx:366 |
| coluna | Pessoa | RelogioPonto.tsx:308 | sempre | RelogioPonto.tsx:405 |
| coluna | Departamento | RelogioPonto.tsx:308 | sempre | RelogioPonto.tsx:372 |
| coluna | (sem texto) | RelogioPonto.tsx:308 | sempre | RelogioPonto.tsx:393 |
| coluna | Total | RelogioPonto.tsx:308 | sempre | RelogioPonto.tsx:405 |
| coluna | Dias | RelogioPonto.tsx:308 | sempre | RelogioPonto.tsx:405 |
| coluna | (sem texto) | RelogioPonto.tsx:308 | sempre | RelogioPonto.tsx:393 |
| botão ou clique | LinkPessoa: [onClick={() => abrir(l.p)}] | RelogioPonto.tsx:314 | sempre | RelogioPonto.tsx:411 |
| botão ou clique | Botao: Fechar dias Ver dias [onClick={() => setAberta(abertaAqui ? '' : l.p.id)}] | RelogioPonto.tsx:319 | disabled={!l.dias.length} | RelogioPonto.tsx:416 |
| coluna | Departamento | RelogioPonto.tsx:342 | porDepto.length > 1 | RelogioPonto.tsx:405 |
| coluna | Horas extras | RelogioPonto.tsx:342 | porDepto.length > 1 | RelogioPonto.tsx:372 |
| pergunta | `Ligar a ficha de "${nome(l.p)}" ao usuário "${alvo.nome}"?\n\nÉ com essa ligação que ${nome(l.p).split(' ')[… | RelogioPonto.tsx:378 | sempre | RelogioPonto.tsx:464 |
| pergunta | `Desfazer a ligação manual de "${nome(l.p)}" com o usuário?\n\nO sistema volta a procurar pelo e-mail e pelo … | RelogioPonto.tsx:388 | sempre | RelogioPonto.tsx:474 |
| aviso ou selo | Como o sistema liga cada pessoa. (1) Ficha do RH ↔ Secullum: pelo CPF (11 dígitos, igual nos dois lados); nom… | RelogioPonto.tsx:400 | sempre | RelogioPonto.tsx:486 |
| aviso ou selo | <Faixa tom={aviso.tom}> | RelogioPonto.tsx:405 | aviso | RelogioPonto.tsx:494 |
| coluna | Pessoa (ficha do RH) | RelogioPonto.tsx:414 | sempre | RelogioPonto.tsx:565 |
| coluna | CPF da ficha | RelogioPonto.tsx:414 | sempre | RelogioPonto.tsx:565 |
| coluna | Na Secullum | RelogioPonto.tsx:414 | sempre | RelogioPonto.tsx:565 |
| coluna | Usuário do sistema | RelogioPonto.tsx:414 | sempre | RelogioPonto.tsx:565 |
| coluna | Ligar ao usuário | RelogioPonto.tsx:414 | sempre | RelogioPonto.tsx:565 |
| botão ou clique | BotaoLink: "Abrir a ficha para corrigir CPF, e-mail ou nome" [onClick={() => abrirFicha(l.p)}] | RelogioPonto.tsx:419 | sempre | RelogioPonto.tsx:570 |
| aviso ou selo | {l.sec.dica} | RelogioPonto.tsx:424 | sempre | RelogioPonto.tsx:535 |
| aviso ou selo | Sem usuário | RelogioPonto.tsx:431 | NÃO (l.lig.usuario) | RelogioPonto.tsx:532 |
| botão ou clique | Botao: Desfazer ligação [onClick={() => desligar(l)}] | RelogioPonto.tsx:435 | l.lig.como === 'marca' E disabled={gravando === l.p.id} | RelogioPonto.tsx:502 |
| campo | select {`Ligar ${nome(l.p)} a um usuário`} | RelogioPonto.tsx:437 | NÃO (l.lig.como === 'marca') E disabled={gravando === l.p.id} | RelogioPonto.tsx:504 |
| aviso ou selo | Todos os CLT da Detech estão ligados à Secullum e a um usuário do sistema. | RelogioPonto.tsx:448 | pendentes === 0 | RelogioPonto.tsx:511 |
| aviso ou selo | Todo cadastro ativo da Secullum tem ficha no RH. | RelogioPonto.tsx:454 | NÃO (soNaLista === null) E !soNaLista.length | RelogioPonto.tsx:515 |
| coluna | Nome na Secullum | RelogioPonto.tsx:458 | NÃO (soNaLista === null) E NÃO (!soNaLista.length) | RelogioPonto.tsx:519 |
| coluna | CPF | RelogioPonto.tsx:458 | NÃO (soNaLista === null) E NÃO (!soNaLista.length) | RelogioPonto.tsx:519 |
| coluna | Admissão | RelogioPonto.tsx:458 | NÃO (soNaLista === null) E NÃO (!soNaLista.length) | RelogioPonto.tsx:519 |
| link e endereço | useAbaNoEndereco({ tela: 'rh', nivel: 1, pai: 'ponto', inicial: () => visaoInicial }) | RelogioPonto.tsx:478 | sempre | RelogioPonto.tsx:605 |
| aviso ou selo | Não foi possível conferir as suas permissões do ponto: | RelogioPonto.tsx:522 | se perm.erro | RelogioPonto.tsx:656 |
| aviso ou selo | O Relógio Ponto da equipe é de quem tem a permissão de ver o ponto de todos (RH, Admin e gerentes). O seu pró… | RelogioPonto.tsx:524 | se !perm.verTodos | RelogioPonto.tsx:658 |
| botão ou clique | Botao: Atualizando… Atualizar ponto agora [onClick={atualizar}] | RelogioPonto.tsx:547 | disabled={atualizando} | RelogioPonto.tsx:706 |
| aviso ou selo | <Faixa tom={aviso.ok ? 'ok' : 'erro'}> | RelogioPonto.tsx:552 | aviso | RelogioPonto.tsx:718 |
| aviso ou selo | A atualização automática do ponto não rodou há mais de horas ` (a última boa foi em ${quandoFoi(ultimaBoa.ini… | RelogioPonto.tsx:553 | naoRodou | RelogioPonto.tsx:718 |
| aviso ou selo | A última atualização falhou: sem detalhe . Os dados mostrados são os da atualização anterior. | RelogioPonto.tsx:554 | !naoRodou && falhouAgora | RelogioPonto.tsx:719 |
| aviso ou selo | Não foi possível ler a lista de usuários do sistema ( ): a parte Vínculos fica incompleta. | RelogioPonto.tsx:555 | erroUsuarios | RelogioPonto.tsx:719 |
| aviso ou selo | Não foi possível ler o ponto: | RelogioPonto.tsx:556 | base.erro | RelogioPonto.tsx:721 |
| aba ou filtro | Chips {itens} | RelogioPonto.tsx:558 | sempre | RelogioPonto.tsx:702 |
| aba ou filtro | Chips {listaDeMeses.map(m => ({ id: m, rotulo: rotuloDoMes(m) }))} | RelogioPonto.tsx:560 | mostraMes && listaDeMeses.length > 1 | RelogioPonto.tsx:702 |
| botão ou clique | Botao: ← Voltar [onClick={() => setAberta(null)}] | RelogioPonto.tsx:566 | aberta | RelogioPonto.tsx:726 |
| botão ou clique | Botao: Abrir ficha [onClick={() => onAbrirFicha(aberta.ficha)}] | RelogioPonto.tsx:569 | aberta | RelogioPonto.tsx:729 |
| aviso ou selo | Aqui ficam as horas que o RH lança à mão (hora extra, atraso, falta, atestado…) e o banco de horas manual. El… | RelogioPonto.tsx:585 | NÃO (aberta) E NÃO (base.carregando && visao !== 'horas') E NÃO (visao === 'hoje') E NÃO (visao === 'tratar') E NÃO (visao === 'mes') E NÃO (visao === 'extras') E visao === 'horas' | RelogioPonto.tsx:747 |
| botão ou clique | Botao: Lançar horas [onClick={onLancarHoras}] | RelogioPonto.tsx:585 | NÃO (aberta) E NÃO (base.carregando && visao !== 'horas') E NÃO (visao === 'hoje') E NÃO (visao === 'tratar') E NÃO (visao === 'mes') E NÃO (visao === 'extras') E visao === 'horas' | RelogioPonto.tsx:747 |

## src/PontoTab.tsx (48)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| aviso ou selo | Não foi possível ler o ponto: | PontoTab.tsx:60 | se estado.erro | PontoTab.tsx:63 |
| aviso ou selo | Não há ponto seu guardado em . Só os funcionários da Detech batem ponto na Secullum; se você é da Detech e de… | PontoTab.tsx:63 | se !estado.totais && !estado.dias.length E ehMeu | PontoTab.tsx:66 |
| aviso ou selo | Ainda não há ponto guardado de para esta pessoa. Ele aparece depois da próxima atualização (8h30 e 20h30). | PontoTab.tsx:64 | se !estado.totais && !estado.dias.length E NÃO (ehMeu) | PontoTab.tsx:67 |
| coluna | Dia | PontoTab.tsx:88 | sempre | PontoTab.tsx:91 |
| coluna | Entrada | PontoTab.tsx:89 | sempre | RhJanelas.tsx:224 |
| coluna | Saída | PontoTab.tsx:89 | sempre | RhJanelas.tsx:228 |
| coluna | Normais | PontoTab.tsx:90 | sempre | PontoTab.tsx:93 |
| coluna | Extras | PontoTab.tsx:90 | sempre | PontoTab.tsx:93 |
| coluna | Banco do dia | PontoTab.tsx:90 | sempre | PontoTab.tsx:93 |
| coluna | Situação | PontoTab.tsx:90 | sempre | PontoTab.tsx:93 |
| aviso ou selo | {sit.dica} | PontoTab.tsx:104 | sempre | PontoTab.tsx:107 |
| aviso ou selo | Não foi possível ler o ponto da equipe: | PontoTab.tsx:146 | se estado.erro | PontoTab.tsx:155 |
| aviso ou selo | Ainda não há ponto guardado. A primeira atualização é às 8h30 ou pelo botão "Atualizar ponto agora". | PontoTab.tsx:147 | se !estado.linhas.length | PontoTab.tsx:156 |
| coluna | Pessoa | PontoTab.tsx:160 | sempre | PontoTab.tsx:185 |
| coluna | Departamento | PontoTab.tsx:160 | sempre | PontoTab.tsx:185 |
| coluna | Batidas de hoje | PontoTab.tsx:160 | sempre | PontoTab.tsx:185 |
| coluna | Situação | PontoTab.tsx:160 | sempre | PontoTab.tsx:185 |
| botão ou clique | BotaoLink: [onClick={() => abrirPessoa(l.id, l.pessoa?.nome)}] | PontoTab.tsx:164 | sempre | PontoTab.tsx:189 |
| aviso ou selo | {l.sit.dica} | PontoTab.tsx:167 | sempre | PontoTab.tsx:192 |
| aviso ou selo | Não foi possível ler os totais do mês: | PontoTab.tsx:200 | se estado.erro | PontoTab.tsx:225 |
| aviso ou selo | Não há ponto guardado de . | PontoTab.tsx:201 | se !estado.linhas.length | PontoTab.tsx:226 |
| aviso ou selo | Ninguém tem hora extra em (até o dia - / ). | PontoTab.tsx:209 | soExtras && !linhas.length | PontoTab.tsx:249 |
| coluna | Pessoa | PontoTab.tsx:215 | NÃO (soExtras && !linhas.length) E soExtras | PontoTab.tsx:255 |
| coluna | Departamento | PontoTab.tsx:215 | NÃO (soExtras && !linhas.length) E soExtras | PontoTab.tsx:255 |
| coluna | Total de extras | PontoTab.tsx:215 | NÃO (soExtras && !linhas.length) E soExtras | PontoTab.tsx:255 |
| coluna | De que tipo | PontoTab.tsx:215 | NÃO (soExtras && !linhas.length) E soExtras | PontoTab.tsx:255 |
| coluna | Pessoa | PontoTab.tsx:217 | NÃO (soExtras && !linhas.length) E NÃO (soExtras) | PontoTab.tsx:255 |
| coluna | Departamento | PontoTab.tsx:217 | NÃO (soExtras && !linhas.length) E NÃO (soExtras) | PontoTab.tsx:255 |
| coluna | Normais | PontoTab.tsx:217 | NÃO (soExtras && !linhas.length) E NÃO (soExtras) | PontoTab.tsx:257 |
| coluna | Extras | PontoTab.tsx:217 | NÃO (soExtras && !linhas.length) E NÃO (soExtras) | PontoTab.tsx:257 |
| coluna | Faltas | PontoTab.tsx:217 | NÃO (soExtras && !linhas.length) E NÃO (soExtras) | PontoTab.tsx:257 |
| coluna | Atrasos | PontoTab.tsx:217 | NÃO (soExtras && !linhas.length) E NÃO (soExtras) | PontoTab.tsx:257 |
| coluna | Banco de horas | PontoTab.tsx:217 | NÃO (soExtras && !linhas.length) E NÃO (soExtras) | PontoTab.tsx:257 |
| botão ou clique | BotaoLink: [onClick={() => abrirPessoa(l.id, l.pessoa?.nome)}] | PontoTab.tsx:223 | NÃO (soExtras && !linhas.length) | PontoTab.tsx:263 |
| link e endereço | useFiltroNoEndereco({ tela: 'ponto', chave: 'mes', padrao: primeiroDiaDoMes(hoje), validar: v => /^\d{4}-\d{2… | PontoTab.tsx:259 | sempre | PontoTab.tsx:299 |
| link e endereço | useAbaNoEndereco({ tela: 'ponto' }) | PontoTab.tsx:262 | sempre | PontoTab.tsx:303 |
| botão ou clique | Botao: Abrir RH › Relógio Ponto [onClick={() => { window.__acnDeepLink = { rhAba: 'ponto' }; window.…] | PontoTab.tsx:319 | perm.ehRh | PontoTab.tsx:386 |
| chega de fora | window.__acnDeepLink = { rhAba: 'ponto' } | PontoTab.tsx:319 | perm.ehRh | PontoTab.tsx:386 |
| aba ou filtro | Chips {opcoes} | PontoTab.tsx:324 | sempre | PontoTab.tsx:381 |
| aviso ou selo | <Faixa tom={aviso.ok ? 'ok' : 'erro'}> | PontoTab.tsx:327 | aviso | PontoTab.tsx:398 |
| aviso ou selo | Não foi possível conferir as suas permissões do ponto: | PontoTab.tsx:328 | perm.erro | PontoTab.tsx:398 |
| aviso ou selo | A atualização automática do ponto não rodou há mais de horas ` (a última boa foi em ${quandoFoi(ultimaOk.inic… | PontoTab.tsx:329 | naoRodou | PontoTab.tsx:399 |
| aviso ou selo | A última atualização falhou: sem detalhe . Os dados mostrados são os da atualização anterior. | PontoTab.tsx:330 | !naoRodou && falhouAgora | PontoTab.tsx:400 |
| aviso ou selo | Não foram achadas na Secullum, pelo CPF, pessoa(s) do RH (CLT da Detech): , . Confira o CPF no cadastro do RH… | PontoTab.tsx:332 | perm.verTodos && semPar.length > 0 | PontoTab.tsx:400 |
| aviso ou selo | Esta é a sua folha de ponto. A equipe toda, as ocorrências a tratar, as horas extras e a conferência de quem … | PontoTab.tsx:334 | perm.ehRh | RhComissoes.tsx:382 |
| aba ou filtro | Chips {listaDeMeses.map(m => ({ id: m, rotulo: rotuloDoMes(m) }))} | PontoTab.tsx:337 | mostraMes && listaDeMeses.length > 1 | PontoTab.tsx:381 |
| botão ou clique | Botao: ← Voltar para a equipe [onClick={() => setAberta(null)}] | PontoTab.tsx:343 | aberta | PontoTab.tsx:409 |
| aviso ou selo | O sistema não achou a sua ficha do RH, ou você não bate ponto na Secullum (só os funcionários da Detech batem… | PontoTab.tsx:357 | NÃO (aberta) E NÃO (visao === 'hoje') E NÃO (visao === 'mes') E NÃO (visao === 'extras') E NÃO (perm.meuRhId) | PontoTab.tsx:402 |

## src/RelatorioPersonalizadoRH.tsx (28)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| botão ou clique | div: Relatórios personalizados [onClick={() => setAberto(a => !a)}] | RelatorioPersonalizadoRH.tsx:128 | sempre | RelatorioPersonalizadoRH.tsx:198 |
| botão ou clique | div: [onClick={e => e.stopPropagation()}] | RelatorioPersonalizadoRH.tsx:130 | sempre | RelatorioPersonalizadoRH.tsx:198 |
| botão ou clique | Botao: {aberto ? 'Recolher' : 'Abrir'} [onClick={() => setAberto(a => !a)}] | RelatorioPersonalizadoRH.tsx:131 | sempre | RelatorioPersonalizadoRH.tsx:205 |
| aba ou filtro | Chips {modelosVisiveis.map(m => ({ id: m.id, rotulo: m.rotulo, titulo: m.ajuda }))} | RelatorioPersonalizadoRH.tsx:136 | aberto | RelatorioPersonalizadoRH.tsx:125 |
| campo | select "Situação" | RelatorioPersonalizadoRH.tsx:141 | aberto | RelatorioPersonalizadoRH.tsx:130 |
| campo | select "Tipo de colaborador" | RelatorioPersonalizadoRH.tsx:145 | aberto | RelatorioPersonalizadoRH.tsx:134 |
| campo | select "Empresa" | RelatorioPersonalizadoRH.tsx:149 | aberto | RelatorioPersonalizadoRH.tsx:138 |
| campo | select "Departamento" | RelatorioPersonalizadoRH.tsx:153 | aberto | RelatorioPersonalizadoRH.tsx:142 |
| campo | select "Função ou cargo" | RelatorioPersonalizadoRH.tsx:157 | aberto | RelatorioPersonalizadoRH.tsx:146 |
| campo | select "Sexo" | RelatorioPersonalizadoRH.tsx:161 | aberto | RelatorioPersonalizadoRH.tsx:150 |
| campo | select "Mês de aniversário" | RelatorioPersonalizadoRH.tsx:165 | aberto | RelatorioPersonalizadoRH.tsx:154 |
| campo | input "Admitidos a partir de" | RelatorioPersonalizadoRH.tsx:169 | aberto | RelatorioPersonalizadoRH.tsx:158 |
| campo | input "Admitidos até" | RelatorioPersonalizadoRH.tsx:171 | aberto | RelatorioPersonalizadoRH.tsx:160 |
| campo | input "nome, função, e-mail…" | RelatorioPersonalizadoRH.tsx:173 | aberto | RelatorioPersonalizadoRH.tsx:162 |
| campo | select "Mês do ponto" | RelatorioPersonalizadoRH.tsx:179 | aberto E usaPonto && podePonto | RelatorioPersonalizadoRH.tsx:168 |
| campo | select "Quem entra no relatório de ponto" | RelatorioPersonalizadoRH.tsx:183 | aberto E usaPonto && podePonto | RelatorioPersonalizadoRH.tsx:172 |
| aviso ou selo | Não foi possível ler o ponto de ( ). As colunas de ponto ficam em branco: tente de novo. | RelatorioPersonalizadoRH.tsx:188 | aberto E usaPonto && podePonto && erroPonto | RelatorioPersonalizadoRH.tsx:177 |
| aba ou filtro | ChipsMultiplos {colunasEscolhiveis.map(c => ({ id: c.id, rotulo: c.rotulo }))} | RelatorioPersonalizadoRH.tsx:193 | aberto | RelatorioPersonalizadoRH.tsx:182 |
| campo | select "Agrupar por" | RelatorioPersonalizadoRH.tsx:201 | aberto | RelatorioPersonalizadoRH.tsx:190 |
| campo | select "Ordenar por" | RelatorioPersonalizadoRH.tsx:205 | aberto | RelatorioPersonalizadoRH.tsx:194 |
| botão ou clique | Botao: Crescente Decrescente [onClick={() => mudar({ crescente: !cfg.crescente })}] | RelatorioPersonalizadoRH.tsx:209 | aberto | RelatorioPersonalizadoRH.tsx:198 |
| botão ou clique | Botao: Refazer do modelo [onClick={() => aplicarModelo(modeloId \\|\\| MODELO_INICIAL.id)}] | RelatorioPersonalizadoRH.tsx:216 | aberto | RelatorioPersonalizadoRH.tsx:205 |
| botão ou clique | Botao: Planilha (CSV) [onClick={baixarCsv}] | RelatorioPersonalizadoRH.tsx:217 | aberto E disabled={!lista.length \|\| !colunas.length} | RelatorioPersonalizadoRH.tsx:206 |
| botão ou clique | Botao: Imprimir [onClick={imprimir}] | RelatorioPersonalizadoRH.tsx:218 | aberto E disabled={!lista.length \|\| !colunas.length} | RelatorioPersonalizadoRH.tsx:207 |
| aviso ou selo | pessoa ficou pessoas ficaram de fora porque não tem não têm a data de nascimento cadastrada. Preencha na fich… | RelatorioPersonalizadoRH.tsx:221 | aberto E semNascimento > 0 | RelatorioPersonalizadoRH.tsx:210 |
| aviso ou selo | pessoa não tem pessoas não têm ponto lido em : fica ficam com as colunas de ponto em branco (não bate ponto, … | RelatorioPersonalizadoRH.tsx:222 | aberto E semLeituraDoMes > 0 | RelatorioPersonalizadoRH.tsx:211 |
| aviso ou selo | pessoa ficou pessoas ficaram de fora porque não tem não têm a data de admissão ou de início cadastrada. | RelatorioPersonalizadoRH.tsx:223 | aberto E semAdmissao > 0 | RelatorioPersonalizadoRH.tsx:212 |
| coluna | (sem texto) | RelatorioPersonalizadoRH.tsx:228 | aberto E NÃO (!lista.length) | RelatorioPersonalizadoRH.tsx:216 |

## src/CargosRH.tsx (8)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| pergunta | `Excluir o cargo "${c.nome}"?` + (n ? `\n\n${n} pessoa${n !== 1 ? 's ficam' : ' fica'} sem ele (o cadastro ${… | CargosRH.tsx:32 | sempre | CargosRH.tsx:33 |
| botão ou clique | div: Cargos Esta é a lista de cargos do RH. Na ficha do colaborador, escolha um ou mais cargos desta lista. O… | CargosRH.tsx:43 | sempre | CargosRH.tsx:44 |
| botão ou clique | Botao: "Fechar" [onClick={onClose}] | CargosRH.tsx:47 | sempre | RhJanelas.tsx:234 |
| aviso ou selo | Não foi possível carregar os cargos ( ). | CargosRH.tsx:51 | erroCargos | CargosRH.tsx:46 |
| aviso ou selo | <Faixa tom="erro"> | CargosRH.tsx:52 | erro | CargosRH.tsx:49 |
| botão ou clique | Botao: {`Excluir o cargo ${c.nome}`} [onClick={() => excluir(c)}] | CargosRH.tsx:63 | disabled={ocupado} | CargosRH.tsx:58 |
| campo | input "Novo cargo (ex.: SOLDADOR)" | CargosRH.tsx:69 | sempre | CargosRH.tsx:64 |
| botão ou clique | Botao: Adicionar [onClick={adicionar}] | CargosRH.tsx:71 | disabled={ocupado \|\| !novo.trim()} | CargosRH.tsx:65 |

## src/DepartamentosRH.tsx (7)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| pergunta | `Excluir o departamento "${d.nome}"?` + (n ? `\n\n${n} pessoa${n !== 1 ? 's ficam' : ' fica'} sem ele (o cada… | DepartamentosRH.tsx:33 | sempre | DepartamentosRH.tsx:33 |
| botão ou clique | div: Departamentos Esta é a lista de departamentos do RH. Cada colaborador pode estar em um ou mais. As telas… | DepartamentosRH.tsx:44 | sempre | DepartamentosRH.tsx:44 |
| botão ou clique | Botao: "Fechar" [onClick={onClose}] | DepartamentosRH.tsx:48 | sempre | RhJanelas.tsx:234 |
| aviso ou selo | <Faixa tom="erro"> | DepartamentosRH.tsx:52 | erro | DepartamentosRH.tsx:48 |
| botão ou clique | Botao: {`Excluir o departamento ${d.nome}`} [onClick={() => excluir(d)}] | DepartamentosRH.tsx:63 | disabled={ocupado} | DepartamentosRH.tsx:57 |
| campo | input "Novo departamento (ex.: FINANCEIRO)" | DepartamentosRH.tsx:69 | sempre | DepartamentosRH.tsx:63 |
| botão ou clique | Botao: Adicionar [onClick={adicionar}] | DepartamentosRH.tsx:71 | disabled={ocupado \|\| !novo.trim()} | DepartamentosRH.tsx:64 |

