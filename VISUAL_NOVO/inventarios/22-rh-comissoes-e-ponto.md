# Inventário

Feito sobre `origin/main` e9019352. Rascunho de `inventario.cjs`: conferir linha por linha, dizer a função em português e preencher o destino.

## src/RHTab.tsx (286)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| campo | CampoTelefone {placeholder} | RHTab.tsx:235 | type === 'tel' |  |
| campo | input {placeholder} | RHTab.tsx:236 | NÃO (type === 'tel') |  |
| aba ou filtro | Chips {options.map(([val, label]) => ({ id: val, rotulo: label }))} | RHTab.tsx:240 | sempre |  |
| mensagem | 'Informe o nome!' | RHTab.tsx:244 | se !form.nome.trim() |  |
| mensagem | 'A data de nascimento não é válida: ela não pode ser no futuro nem antes de 1900.' | RHTab.tsx:246 | se form.data_nascimento && (form.data_nascimento > hojeISO() \|\| form.data_nascimento < '1900-01-01') |  |
| mensagem | recusaCep | RHTab.tsx:249 | se recusaCep |  |
| mensagem | recusaTel | RHTab.tsx:251 | se recusaTel |  |
| mensagem | recusaHorario | RHTab.tsx:254 | se recusaHorario |  |
| mensagem | 'Não foi possível salvar o colaborador: ' + error.message | RHTab.tsx:285 | se func E se error |  |
| mensagem | 'Não foi possível cadastrar o colaborador: ' + (error?.message \|\| 'sem resposta') | RHTab.tsx:291 | se error \|\| !novo?.id |  |
| mensagem | 'O colaborador foi salvo, mas os departamentos não: ' + erroDep + '.\n\nAbra o cadastro dele de novo e marque… | RHTab.tsx:299 | se !erroDepartamentos && departamentos.length E se erroDep |  |
| mensagem | 'O colaborador foi salvo, mas os cargos não: ' + erroCar + '.\n\nAbra o cadastro dele de novo e escolha os ca… | RHTab.tsx:304 | se !erroCargos && cargos.length && (form.cargo_ids.length \|\| (func?.cargo_ids \|\| []).length) E se erroCar |  |
| botão ou clique | div: Editar Colaborador Novo Colaborador Tipo de Vínculo Funcionário Funcionário Terceiro Terceiro tipo_colab… | RHTab.tsx:317 | sempre |  |
| botão ou clique | Botao: "Fechar" [onClick={fecharModal}] | RHTab.tsx:321 | sempre |  |
| campo | input {form.data_nascimento} | RHTab.tsx:342 | sempre |  |
| aviso ou selo | Não foi possível carregar os cargos ( ). O cargo que a pessoa já tem não será mexido. | RHTab.tsx:347 | erroCargos |  |
| campo | SelectMultiplo {cargos.length ? 'Escolha os cargos…' : 'Cadastre os cargos no botão "Cargos" do RH'} | RHTab.tsx:348 | NÃO (erroCargos) |  |
| aba ou filtro | Chips {[{ id: 'nao', rotulo: 'Não informado' }, { id: 'Masculino', rotulo: 'Masculino' }, { id: 'Feminino', r… | RHTab.tsx:356 | sempre |  |
| campo | select "Empresa" | RHTab.tsx:361 | sempre |  |
| aba ou filtro | Chips {[{ id: 'nao', rotulo: 'Bate ponto' }, { id: 'sim', rotulo: 'Não bate ponto' }]} | RHTab.tsx:371 | isFuncionario |  |
| campo | input "rh-jornada-entrada" | RHTab.tsx:383 | isFuncionario && !form.nao_bate_ponto |  |
| campo | input "rh-jornada-saida" | RHTab.tsx:387 | isFuncionario && !form.nao_bate_ponto |  |
| botão ou clique | Botao: Voltar ao padrão [onClick={() => { set('jornada_entrada', ''); set('jornada_saida', '…] | RHTab.tsx:392 | isFuncionario && !form.nao_bate_ponto E form.jornada_entrada \|\| form.jornada_saida |  |
| aviso ou selo | Não foi possível carregar os departamentos ( ). Os que a pessoa já tem não serão mexidos. | RHTab.tsx:401 | erroDepartamentos |  |
| campo | SelectMultiplo "Escolha os departamentos…" | RHTab.tsx:402 | NÃO (erroDepartamentos) |  |
| campo | input {form.data_admissao} | RHTab.tsx:416 | sempre |  |
| campo | select {`Tamanho ${l}`} | RHTab.tsx:427 | sempre |  |
| campo | CampoCep | RHTab.tsx:444 | sempre |  |
| campo | select "UF" | RHTab.tsx:458 | sempre |  |
| campo | select "Parentesco" | RHTab.tsx:473 | sempre |  |
| campo | CampoMoeda "Ex: 3500,00" | RHTab.tsx:489 | isFuncionario |  |
| campo | CampoMoeda "Ex: 5000,00" | RHTab.tsx:495 | NÃO (isFuncionario) |  |
| aba ou filtro | Chips {[{ id: 'nao', rotulo: 'Não' }, { id: 'sim', rotulo: 'Sim' }]} | RHTab.tsx:502 | sempre |  |
| campo | CampoMoeda "Ex: 1045,97" | RHTab.tsx:508 | form.cargo_confianca |  |
| campo | input "Ex: 40" | RHTab.tsx:518 | isFuncionario |  |
| campo | CampoMoeda "Ex: 648,40" | RHTab.tsx:523 | isFuncionario |  |
| campo | CampoMoeda "Ex: 359,00" | RHTab.tsx:530 | isFuncionario |  |
| campo | CampoMoeda "Ex: 436,00" | RHTab.tsx:535 | isFuncionario |  |
| aba ou filtro | Chips {[{ id: 'sim', rotulo: 'Recebe Comissão' }, { id: 'nao', rotulo: 'Sem Comissão' }]} | RHTab.tsx:555 | sempre |  |
| campo | input "Ex: 5.0" | RHTab.tsx:562 | form.recebe_comissao |  |
| campo | input {form.percentual_comissao \|\| 'geral'} | RHTab.tsx:571 | form.recebe_comissao |  |
| aviso ou selo | Estes dados serão usados para cálculo automático de comissões nos relatórios futuros. | RHTab.tsx:583 | form.recebe_comissao |  |
| campo | textarea "O que a pessoa faz na empresa" | RHTab.tsx:595 | sempre |  |
| campo | textarea "Outros trabalhos fora da empresa (se houver)" | RHTab.tsx:599 | sempre |  |
| botão ou clique | Botao: Cancelar [onClick={fecharModal}] | RHTab.tsx:606 | sempre |  |
| botão ou clique | Botao: ... Salvar Colaborador [onClick={salvar}] | RHTab.tsx:607 | disabled={salvando} |  |
| mensagem | 'Selecione o funcionário!' | RHTab.tsx:636 | se !form.funcionario_id |  |
| mensagem | 'Informe horas/minutos!' | RHTab.tsx:638 | se totalMin === 0 && !['Falta','Atestado','Férias','Folga','Viagem'].includes(form.tipo) |  |
| mensagem | 'Erro ao salvar lançamento: ' + erro.message | RHTab.tsx:661 | se erro |  |
| botão ou clique | div: Editar Novo Lançamento Funcionário * Selecione... Data * Tipo * Crédito ↑ Crédito no banco de horas Débi… | RHTab.tsx:669 | sempre |  |
| botão ou clique | Botao: "Fechar" [onClick={onClose}] | RHTab.tsx:673 | sempre |  |
| campo | select {form.funcionario_id} | RHTab.tsx:678 | sempre |  |
| campo | input {form.data} | RHTab.tsx:685 | sempre |  |
| aba ou filtro | Chips {TIPOS_LANCAMENTO.map(t => ({ id: t.v, rotulo: t.v }))} | RHTab.tsx:689 | sempre |  |
| campo | input {form.horas} | RHTab.tsx:702 | !semDuracao |  |
| campo | input {form.minutos_rest} | RHTab.tsx:704 | !semDuracao |  |
| aviso ou selo | Falta Será descontado 1 dia (8h47min) do banco de horas. Atestado Falta abonada — sem desconto no banco de ho… | RHTab.tsx:711 | semDuracao |  |
| campo | textarea {form.obs} | RHTab.tsx:719 | sempre |  |
| botão ou clique | Botao: Cancelar [onClick={onClose}] | RHTab.tsx:723 | sempre |  |
| botão ou clique | Botao: ... Salvar [onClick={salvar}] | RHTab.tsx:724 | disabled={salvando} |  |
| mensagem | 'Selecione o colaborador!' | RHTab.tsx:770 | se !form.funcionario_id |  |
| mensagem | 'Informe o horário!' | RHTab.tsx:771 | se !form.hora_saida |  |
| mensagem | 'Informe o motivo!' | RHTab.tsx:772 | se !form.motivo.trim() |  |
| pergunta | 'Não foi possível registrar a autorização no sistema (' + error.message + '). Imprimir mesmo assim, SEM regis… | RHTab.tsx:777 | error |  |
| impressão ou planilha | imprimirAutorizacao | RHTab.tsx:778 | sempre |  |
| botão ou clique | div: Terceiro — documento gerado como Comunicação (sem necessidade de assinatura de autorização) Colaborador … | RHTab.tsx:783 | sempre |  |
| botão ou clique | Botao: "Fechar" [onClick={onClose}] | RHTab.tsx:787 | sempre |  |
| aviso ou selo | Terceiro — documento gerado como Comunicação (sem necessidade de assinatura de autorização) | RHTab.tsx:792 | isTerceiro |  |
| campo | select {form.funcionario_id} | RHTab.tsx:798 | sempre |  |
| aba ou filtro | Chips {tiposDisponiveis.map(t => ({ id: t, rotulo: t }))} | RHTab.tsx:805 | sempre |  |
| campo | input {form.data} | RHTab.tsx:809 | sempre |  |
| campo | input {form.hora_saida} | RHTab.tsx:816 | sempre |  |
| campo | input {form.hora_retorno} | RHTab.tsx:822 | sempre |  |
| campo | textarea {form.motivo} | RHTab.tsx:827 | sempre |  |
| campo | input "Nome do gerente responsável" | RHTab.tsx:831 | sempre |  |
| botão ou clique | Botao: Cancelar [onClick={onClose}] | RHTab.tsx:836 | sempre |  |
| botão ou clique | Botao: ... Salvar e Imprimir [onClick={salvarEImprimir}] | RHTab.tsx:837 | disabled={salvando} |  |
| mensagem | 'Não foi possível mudar a situação de ' + f.nome + ': ' + (error?.message \|\| 'nada foi gravado') + '.' | RHTab.tsx:859 | se error \|\| !gravadas?.length |  |
| botão ou clique | div: Status dos Colaboradores ( ) [onClick={() => setCollapsed(c => !c)}] | RHTab.tsx:867 | sempre |  |
| botão ou clique | Botao: {collapsed ? 'Abrir' : 'Recolher'} [onClick={e => { e.stopPropagation(); setCollapsed(c => !c); }}] | RHTab.tsx:869 | sempre |  |
| coluna | Nome | RHTab.tsx:879 | !collapsed E NÃO (ativos.length === 0) |  |
| coluna | Tipo | RHTab.tsx:880 | !collapsed E NÃO (ativos.length === 0) |  |
| coluna | Cargo / Depto. | RHTab.tsx:881 | !collapsed E NÃO (ativos.length === 0) |  |
| coluna | Status | RHTab.tsx:882 | !collapsed E NÃO (ativos.length === 0) |  |
| coluna | Ações | RHTab.tsx:883 | !collapsed E NÃO (ativos.length === 0) |  |
| aviso ou selo | Funcionário | RHTab.tsx:891 | !collapsed E NÃO (ativos.length === 0) |  |
| campo | select {`Status de ${f.nome}`} | RHTab.tsx:899 | !collapsed E NÃO (ativos.length === 0) |  |
| botão ou clique | Botao: {`Editar ${f.nome}`} [onClick={() => onEdit(f)}] | RHTab.tsx:910 | !collapsed E NÃO (ativos.length === 0) |  |
| botão ou clique | Botao: {`Excluir ${f.nome}`} [onClick={() => onDelete(f)}] | RHTab.tsx:911 | !collapsed E NÃO (ativos.length === 0) |  |
| mensagem | 'Informe a data do desligamento.' | RHTab.tsx:950 | se !data |  |
| mensagem | 'Escolha o motivo: demissão ou pedido de demissão.' | RHTab.tsx:951 | se !motivo |  |
| mensagem | `A data do desligamento não pode ser anterior à da admissão (${diaBR(admissao)}).` | RHTab.tsx:953 | se admissao && data < admissao |  |
| mensagem | 'Não foi possível salvar: ' + error.message | RHTab.tsx:958 | se error |  |
| botão ou clique | div: Corrigir desligamento Desligar colaborador — A pessoa sai das listas de trabalho (seletor de responsável… | RHTab.tsx:965 | sempre |  |
| botão ou clique | div: Corrigir desligamento Desligar colaborador — A pessoa sai das listas de trabalho (seletor de responsável… | RHTab.tsx:966 | sempre |  |
| campo | input {data} | RHTab.tsx:977 | sempre |  |
| campo | select {motivo} | RHTab.tsx:981 | sempre |  |
| botão ou clique | Botao: Salvando... Salvar Confirmar desligamento [onClick={salvar}] | RHTab.tsx:987 | disabled={salvando} |  |
| botão ou clique | Botao: Cancelar [onClick={onClose}] | RHTab.tsx:990 | disabled={salvando} |  |
| botão ou clique | div: Desligados [onClick={() => setCollapsed(c => !c)}] | RHTab.tsx:1002 | sempre |  |
| aviso ou selo | <Selo familia="neutro" ponto={false}> | RHTab.tsx:1003 | sempre |  |
| botão ou clique | Botao: {collapsed ? 'Abrir' : 'Recolher'} [onClick={e => { e.stopPropagation(); setCollapsed(c => !c); }}] | RHTab.tsx:1004 | sempre |  |
| coluna | Nome | RHTab.tsx:1014 | !collapsed E NÃO (desligados.length === 0) |  |
| coluna | Tipo | RHTab.tsx:1014 | !collapsed E NÃO (desligados.length === 0) |  |
| coluna | Cargo / Depto. | RHTab.tsx:1014 | !collapsed E NÃO (desligados.length === 0) |  |
| coluna | Desligado em | RHTab.tsx:1014 | !collapsed E NÃO (desligados.length === 0) |  |
| coluna | Motivo | RHTab.tsx:1014 | !collapsed E NÃO (desligados.length === 0) |  |
| coluna | Ações | RHTab.tsx:1014 | !collapsed E NÃO (desligados.length === 0) |  |
| botão ou clique | Botao: Corrigir [onClick={() => onCorrigir(f)}] | RHTab.tsx:1027 | !collapsed E NÃO (desligados.length === 0) |  |
| botão ou clique | Botao: Reativar [onClick={() => onReativar(f)}] | RHTab.tsx:1028 | !collapsed E NÃO (desligados.length === 0) |  |
| pergunta | `Fechar banco de horas de ${mesNome(mes)}/${ano} para este funcionário? Saldo atual: ${fmtMin(saldo)}` | RHTab.tsx:1061 | sempre |  |
| mensagem | 'Não foi possível fechar o mês: ' + error.message | RHTab.tsx:1068 | se error |  |
| botão ou clique | div: Banco de Horas [onClick={()=>setCollapsed(c=>!c)}] | RHTab.tsx:1074 | sempre |  |
| botão ou clique | div: [onClick={e=>e.stopPropagation()}] | RHTab.tsx:1076 | sempre |  |
| campo | select "Mês" | RHTab.tsx:1077 | sempre |  |
| campo | select "Ano" | RHTab.tsx:1080 | sempre |  |
| botão ou clique | Botao: {collapsed ? 'Abrir' : 'Recolher'} [onClick={e=>{e.stopPropagation();setCollapsed(c=>!c);}}] | RHTab.tsx:1083 | sempre |  |
| coluna | Funcionário | RHTab.tsx:1090 | !collapsed |  |
| coluna | Cargo | RHTab.tsx:1090 | !collapsed |  |
| coluna | Hora Extra | RHTab.tsx:1091 | !collapsed |  |
| coluna | Atrasos/Débitos | RHTab.tsx:1092 | !collapsed |  |
| coluna | Saldo | RHTab.tsx:1093 | !collapsed |  |
| coluna | Fechar Mês | RHTab.tsx:1094 | !collapsed |  |
| botão ou clique | Botao: ... Fechar [onClick={()=>fecharMes(f.id, saldo)}] | RHTab.tsx:1112 | !collapsed E disabled={fechando===f.id} |  |
| botão ou clique | div: KPI — Absenteísmo & Horas Todos os funcionários Todos os tipos [onClick={()=>setCollapsed(c=>!c)}] | RHTab.tsx:1167 | sempre |  |
| botão ou clique | div: Todos os funcionários Todos os tipos [onClick={e=>e.stopPropagation()}] | RHTab.tsx:1169 | sempre |  |
| campo | select "Funcionário" | RHTab.tsx:1170 | sempre |  |
| campo | select "Tipo de lançamento" | RHTab.tsx:1174 | sempre |  |
| campo | select "Mês" | RHTab.tsx:1178 | sempre |  |
| campo | select "Ano" | RHTab.tsx:1181 | sempre |  |
| botão ou clique | Botao: {collapsed ? 'Abrir' : 'Recolher'} [onClick={e=>{e.stopPropagation();setCollapsed(c=>!c);}}] | RHTab.tsx:1184 | sempre |  |
| botão ou clique | Botao: Ver gráfico e lançamentos Recolher detalhes [onClick={()=>setCollapsed(c=>!c)}] | RHTab.tsx:1204 | sempre |  |
| coluna | Data | RHTab.tsx:1258 | !collapsed E NÃO (filtered.length === 0) |  |
| coluna | Funcionário | RHTab.tsx:1258 | !collapsed E NÃO (filtered.length === 0) |  |
| coluna | Tipo | RHTab.tsx:1258 | !collapsed E NÃO (filtered.length === 0) |  |
| coluna | Duração | RHTab.tsx:1258 | !collapsed E NÃO (filtered.length === 0) |  |
| coluna | Observação | RHTab.tsx:1258 | !collapsed E NÃO (filtered.length === 0) |  |
| aviso ou selo | <Selo familia={FAMILIA_LANCAMENTO[l.tipo] \|\| 'neutro'} ponto={false}> | RHTab.tsx:1268 | !collapsed E NÃO (filtered.length === 0) |  |
| botão ou clique | div: Autorizações de Saída / Entrada ( ) [onClick={()=>setCollapsed(c=>!c)}] | RHTab.tsx:1292 | sempre |  |
| botão ou clique | Botao: {collapsed ? 'Abrir' : 'Recolher'} [onClick={e=>{e.stopPropagation();setCollapsed(c=>!c);}}] | RHTab.tsx:1294 | sempre |  |
| coluna | Data | RHTab.tsx:1303 | !collapsed E NÃO (autorizacoes.length === 0) |  |
| coluna | Funcionário | RHTab.tsx:1303 | !collapsed E NÃO (autorizacoes.length === 0) |  |
| coluna | Tipo | RHTab.tsx:1303 | !collapsed E NÃO (autorizacoes.length === 0) |  |
| coluna | Saída | RHTab.tsx:1303 | !collapsed E NÃO (autorizacoes.length === 0) |  |
| coluna | Retorno | RHTab.tsx:1303 | !collapsed E NÃO (autorizacoes.length === 0) |  |
| coluna | Motivo | RHTab.tsx:1303 | !collapsed E NÃO (autorizacoes.length === 0) |  |
| coluna | Aprovado por | RHTab.tsx:1303 | !collapsed E NÃO (autorizacoes.length === 0) |  |
| coluna | (sem texto) | RHTab.tsx:1303 | !collapsed E NÃO (autorizacoes.length === 0) |  |
| aviso ou selo | <Selo familia={(a.tipo\|\|'').includes('Saída') ? 'atencao' : 'info'} ponto={false}> | RHTab.tsx:1312 | !collapsed E NÃO (autorizacoes.length === 0) |  |
| botão ou clique | Botao: {`Imprimir autorização de ${func?.nome \|\| 'colaborador'}`} [onClick={()=>onImprimir(a, func)}] | RHTab.tsx:1318 | !collapsed E NÃO (autorizacoes.length === 0) |  |
| aviso ou selo | <Selo familia={FAMILIA_LANCAMENTO[tipo]} ponto={false}> | RHTab.tsx:1448 | n > 0 |  |
| coluna | Funcionário | RHTab.tsx:1453 | sempre |  |
| coluna | Créditos | RHTab.tsx:1454 | sempre |  |
| coluna | Débitos | RHTab.tsx:1455 | sempre |  |
| coluna | Saldo | RHTab.tsx:1456 | sempre |  |
| coluna | Faltas | RHTab.tsx:1457 | sempre |  |
| coluna | Atestados | RHTab.tsx:1458 | sempre |  |
| coluna | Declarações | RHTab.tsx:1459 | sempre |  |
| coluna | Saídas Ant. | RHTab.tsx:1460 | sempre |  |
| coluna | Entradas Ant. | RHTab.tsx:1461 | sempre |  |
| botão ou clique | div: Relatório de Uniformes Todos Funcionários Terceiros Imprimir [onClick={()=>setCollapsed(c=>!c)}] | RHTab.tsx:1563 | sempre |  |
| botão ou clique | div: Todos Funcionários Terceiros Imprimir [onClick={e=>e.stopPropagation()}] | RHTab.tsx:1565 | sempre |  |
| campo | select "Tipo de colaborador" | RHTab.tsx:1566 | sempre |  |
| botão ou clique | Botao: Imprimir [onClick={imprimir}] | RHTab.tsx:1569 | sempre |  |
| botão ou clique | Botao: {collapsed ? 'Abrir' : 'Recolher'} [onClick={e=>{e.stopPropagation();setCollapsed(c=>!c);}}] | RHTab.tsx:1570 | sempre |  |
| coluna | Nome | RHTab.tsx:1611 | !collapsed |  |
| coluna | Cargo | RHTab.tsx:1611 | !collapsed |  |
| coluna | Camiseta | RHTab.tsx:1611 | !collapsed |  |
| coluna | Calça | RHTab.tsx:1611 | !collapsed |  |
| coluna | Sapato | RHTab.tsx:1611 | !collapsed |  |
| campo | select "Mês" | RHTab.tsx:1680 | sempre |  |
| campo | select "Ano" | RHTab.tsx:1683 | sempre |  |
| campo | select "Funcionário" | RHTab.tsx:1690 | sempre |  |
| botão ou clique | div: Relatórios de Horas [onClick={()=>setCollapsed(c=>!c)}] | RHTab.tsx:1699 | sempre |  |
| botão ou clique | Botao: {collapsed ? 'Abrir' : 'Recolher'} [onClick={e=>{e.stopPropagation();setCollapsed(c=>!c);}}] | RHTab.tsx:1701 | sempre |  |
| aba ou filtro | Chips {[ { id:'individual', rotulo:'Individual', icone:mdiAccountOutline }, { id:'parcial', rotulo:'Parcial p… | RHTab.tsx:1707 | !collapsed |  |
| botão ou clique | Botao: Imprimir [onClick={() => { if (!funcId) { alert('Selecione um funcionário!');…] | RHTab.tsx:1720 | !collapsed E aba === 'individual' |  |
| mensagem | 'Selecione um funcionário!' | RHTab.tsx:1722 | !collapsed E aba === 'individual' E se !funcId |  |
| impressão ou planilha | imprimirRelatorio | RHTab.tsx:1724 | !collapsed E aba === 'individual' |  |
| campo | input "Data inicial" | RHTab.tsx:1744 | !collapsed E aba === 'parcial' |  |
| campo | input "Data final" | RHTab.tsx:1746 | !collapsed E aba === 'parcial' |  |
| botão ou clique | Botao: Imprimir [onClick={() => { if (!dtInicio \\|\\| !dtFim) { alert('Selecione o pe…] | RHTab.tsx:1748 | !collapsed E aba === 'parcial' |  |
| mensagem | 'Selecione o período!' | RHTab.tsx:1750 | !collapsed E aba === 'parcial' E se !dtInicio \|\| !dtFim |  |
| impressão ou planilha | imprimirRelatorio | RHTab.tsx:1752 | !collapsed E aba === 'parcial' |  |
| botão ou clique | Botao: Imprimir [onClick={() => imprimirRelatorio( 'Fechamento Consolidado — Todos o…] | RHTab.tsx:1770 | !collapsed E aba === 'consolidado' |  |
| impressão ou planilha | imprimirRelatorio | RHTab.tsx:1771 | !collapsed E aba === 'consolidado' |  |
| botão ou clique | div: Relatório de Técnicos Imprimir [onClick={()=>setCollapsed(c=>!c)}] | RHTab.tsx:1922 | sempre |  |
| botão ou clique | div: Imprimir [onClick={e=>e.stopPropagation()}] | RHTab.tsx:1924 | sempre |  |
| campo | input "Filtrar por nome..." | RHTab.tsx:1925 | sempre |  |
| botão ou clique | Botao: Imprimir [onClick={imprimir}] | RHTab.tsx:1927 | sempre |  |
| botão ou clique | Botao: {collapsed ? 'Abrir' : 'Recolher'} [onClick={e=>{e.stopPropagation();setCollapsed(c=>!c);}}] | RHTab.tsx:1928 | sempre |  |
| aviso ou selo | <Faixa tom="erro"> | RHTab.tsx:1933 | !collapsed E erro |  |
| botão ou clique | div: ! — · — Funcionário Informar o responsável nestas OPs Nao cadastrado no RH OS OP [onClick={()=>setExpand… | RHTab.tsx:1940 | !collapsed E NÃO (loading) E NÃO (filtrado.length === 0) |  |
| aviso ou selo | Funcionário | RHTab.tsx:1949 | !collapsed E NÃO (loading) E NÃO (filtrado.length === 0) E tec.func |  |
| aviso ou selo | OS | RHTab.tsx:1955 | !collapsed E NÃO (loading) E NÃO (filtrado.length === 0) E tec.totalOS > 0 |  |
| aviso ou selo | OP | RHTab.tsx:1956 | !collapsed E NÃO (loading) E NÃO (filtrado.length === 0) E tec.totalOP > 0 |  |
| aviso ou selo | Estas OPs estão sem responsável comercial. Abra cada OP e informe quem é o responsável; o cadastro de pessoas… | RHTab.tsx:1963 | !collapsed E NÃO (loading) E NÃO (filtrado.length === 0) E expandido === tec.nome E tec.semResp |  |
| coluna | OS | RHTab.tsx:1971 | !collapsed E NÃO (loading) E NÃO (filtrado.length === 0) E expandido === tec.nome E tec.os.length > 0 |  |
| coluna | Cliente / Veículo | RHTab.tsx:1972 | !collapsed E NÃO (loading) E NÃO (filtrado.length === 0) E expandido === tec.nome E tec.os.length > 0 |  |
| coluna | Tipo | RHTab.tsx:1973 | !collapsed E NÃO (loading) E NÃO (filtrado.length === 0) E expandido === tec.nome E tec.os.length > 0 |  |
| coluna | Status | RHTab.tsx:1974 | !collapsed E NÃO (loading) E NÃO (filtrado.length === 0) E expandido === tec.nome E tec.os.length > 0 |  |
| coluna | Início | RHTab.tsx:1975 | !collapsed E NÃO (loading) E NÃO (filtrado.length === 0) E expandido === tec.nome E tec.os.length > 0 |  |
| coluna | Conclusão | RHTab.tsx:1976 | !collapsed E NÃO (loading) E NÃO (filtrado.length === 0) E expandido === tec.nome E tec.os.length > 0 |  |
| aviso ou selo | — | RHTab.tsx:1983 | !collapsed E NÃO (loading) E NÃO (filtrado.length === 0) E expandido === tec.nome E tec.os.length > 0 |  |
| aviso ou selo | <Selo familia={familiaStatusOS(o.status)} ponto={false}> | RHTab.tsx:1984 | !collapsed E NÃO (loading) E NÃO (filtrado.length === 0) E expandido === tec.nome E tec.os.length > 0 E o.status |  |
| coluna | OP | RHTab.tsx:2000 | !collapsed E NÃO (loading) E NÃO (filtrado.length === 0) E expandido === tec.nome E tec.op.length > 0 |  |
| coluna | Cliente | RHTab.tsx:2001 | !collapsed E NÃO (loading) E NÃO (filtrado.length === 0) E expandido === tec.nome E tec.op.length > 0 |  |
| coluna | Status | RHTab.tsx:2002 | !collapsed E NÃO (loading) E NÃO (filtrado.length === 0) E expandido === tec.nome E tec.op.length > 0 |  |
| coluna | Data | RHTab.tsx:2003 | !collapsed E NÃO (loading) E NÃO (filtrado.length === 0) E expandido === tec.nome E tec.op.length > 0 |  |
| mensagem | 'Informe as duas datas do período.' | RHTab.tsx:2075 | se modoPeriodo === 'intervalo' E se !dataDe \|\| !dataAte |  |
| mensagem | 'Sem permissão para aprovar comissões.' | RHTab.tsx:2096 | se !podeAutorizar |  |
| mensagem | 'Erro: ' + error.message | RHTab.tsx:2114 | se error |  |
| mensagem | 'Não foi possível gerar o documento: ' + ((e as Error \| undefined)?.message \|\| e) | RHTab.tsx:2130 | se !tratarFalhaDeArquivoNovo(e) |  |
| botão ou clique | div: Comissões de Técnicos [onClick={()=>setCollapsed(c=>!c)}] | RHTab.tsx:2139 | sempre |  |
| botão ou clique | div: [onClick={e=>e.stopPropagation()}] | RHTab.tsx:2141 | sempre |  |
| aba ou filtro | Chips {[ { id:'calculo', rotulo:'Cálculo' }, { id:'relatorio', rotulo:'Histórico' }, ]} | RHTab.tsx:2142 | sempre |  |
| botão ou clique | Botao: {collapsed ? 'Abrir' : 'Recolher'} [onClick={e=>{e.stopPropagation();setCollapsed(c=>!c);}}] | RHTab.tsx:2146 | sempre |  |
| aba ou filtro | Chips {[ { id:'faturada', rotulo:'Faturada', icone:mdiCheckCircleOutline, titulo:'OPs/OSs com NF emitida dent… | RHTab.tsx:2154 | !collapsed && abaComissao === 'calculo' |  |
| aba ou filtro | Chips {[ { id:'mes', rotulo:'Mês/Ano' }, { id:'intervalo', rotulo:'Período (De/Até)' }, ]} | RHTab.tsx:2158 | !collapsed && abaComissao === 'calculo' |  |
| campo | select "Mês" | RHTab.tsx:2164 | !collapsed && abaComissao === 'calculo' E modoPeriodo === 'mes' |  |
| campo | select "Ano" | RHTab.tsx:2167 | !collapsed && abaComissao === 'calculo' E modoPeriodo === 'mes' |  |
| campo | input "Data inicial" | RHTab.tsx:2173 | !collapsed && abaComissao === 'calculo' E NÃO (modoPeriodo === 'mes') |  |
| campo | input "Data final" | RHTab.tsx:2175 | !collapsed && abaComissao === 'calculo' E NÃO (modoPeriodo === 'mes') |  |
| campo | select "Origem" | RHTab.tsx:2178 | !collapsed && abaComissao === 'calculo' |  |
| botão ou clique | Botao: Calculando... Calcular [onClick={calcular}] | RHTab.tsx:2182 | !collapsed && abaComissao === 'calculo' E disabled={loading} |  |
| botão ou clique | Botao: Gerando… Emitir documento (PDF) [onClick={emitirDocumentoPdf}] | RHTab.tsx:2185 | !collapsed && abaComissao === 'calculo' E disabled={emitindo \|\| loading \|\| !rotuloCalculo \|\| (dados.length === 0 && semTecnico.length === 0)} |  |
| aviso ou selo | equipe Equipe dupla Dupla Individual | RHTab.tsx:2206 | !collapsed && abaComissao === 'calculo' E grupos.length > 0 |  |
| aviso ou selo | OP/OS com faturamento no período SEM técnico apontado (não geram comissão de produção): , ` e mais ${semTecni… | RHTab.tsx:2225 | !collapsed && abaComissao === 'calculo' E semTecnico.length > 0 |  |
| botão ou clique | Botao: ... Aprovar [onClick={()=>aprovar(tec)}] | RHTab.tsx:2259 | !collapsed && abaComissao === 'calculo' E podeAutorizar && !aprov && modoPeriodo === 'mes' && modoFatura === 'faturada' E disabled={aprovando===tec.tecnicoId} |  |
| coluna | Tipo | RHTab.tsx:2268 | !collapsed && abaComissao === 'calculo' |  |
| coluna | Nº | RHTab.tsx:2269 | !collapsed && abaComissao === 'calculo' |  |
| coluna | Cliente | RHTab.tsx:2270 | !collapsed && abaComissao === 'calculo' |  |
| coluna | Valor Total | RHTab.tsx:2271 | !collapsed && abaComissao === 'calculo' |  |
| coluna | Mão de Obra | RHTab.tsx:2272 | !collapsed && abaComissao === 'calculo' |  |
| coluna | Base Cálculo | RHTab.tsx:2273 | !collapsed && abaComissao === 'calculo' |  |
| coluna | Comissão | RHTab.tsx:2274 | !collapsed && abaComissao === 'calculo' |  |
| coluna | faturada Fat. Concl. | RHTab.tsx:2275 | !collapsed && abaComissao === 'calculo' |  |
| aviso ou selo | <Selo familia={item.tipo==='OP' ? 'ok' : 'info'} ponto={false}> | RHTab.tsx:2283 | !collapsed && abaComissao === 'calculo' |  |
| aviso ou selo | APOIO | RHTab.tsx:2284 | !collapsed && abaComissao === 'calculo' E item.papel==='apoio' |  |
| aviso ou selo | SERRALHERIA | RHTab.tsx:2285 | !collapsed && abaComissao === 'calculo' E item.papel==='serralheria' |  |
| aviso ou selo | lote/ | RHTab.tsx:2290 | !collapsed && abaComissao === 'calculo' E item.qtdVeiculosLote! > 1 |  |
| campo | select "Mês" | RHTab.tsx:2347 | sempre |  |
| campo | select "Ano" | RHTab.tsx:2350 | sempre |  |
| botão ou clique | Botao: Buscando... Buscar [onClick={buscar}] | RHTab.tsx:2353 | disabled={loading} |  |
| coluna | Técnico | RHTab.tsx:2364 | dados.length > 0 |  |
| coluna | Incide em | RHTab.tsx:2365 | dados.length > 0 |  |
| coluna | % | RHTab.tsx:2366 | dados.length > 0 |  |
| coluna | OPs | RHTab.tsx:2367 | dados.length > 0 |  |
| coluna | OSs | RHTab.tsx:2368 | dados.length > 0 |  |
| coluna | Base | RHTab.tsx:2369 | dados.length > 0 |  |
| coluna | Comissão | RHTab.tsx:2370 | dados.length > 0 |  |
| coluna | Status | RHTab.tsx:2371 | dados.length > 0 |  |
| coluna | Aprovado por | RHTab.tsx:2372 | dados.length > 0 |  |
| coluna | Data | RHTab.tsx:2373 | dados.length > 0 |  |
| aviso ou selo | aprovado Aprovado Pendente | RHTab.tsx:2386 | dados.length > 0 |  |
| botão ou clique | Botao: Abrir o Relógio Ponto [onClick={() => onIrPara('ponto')}] | RHTab.tsx:2451 | sempre |  |
| aviso ou selo | Não foi possível ler o ponto de hoje: | RHTab.tsx:2455 | NÃO (!devem.length) E NÃO (e.carregando) E e.erro |  |
| botão ou clique | Botao: Relatórios [onClick={() => onIrPara('relatorios')}] | RHTab.tsx:2490 | sempre |  |
| aviso ou selo | hoje | RHTab.tsx:2497 | NÃO (!aniversariantes.length) E dia === diaHoje |  |
| aviso ou selo | Todas as fichas ativas estão completas. | RHTab.tsx:2506 | !incompletos.length |  |
| coluna | Pessoa | RHTab.tsx:2509 | NÃO (!incompletos.length) |  |
| coluna | O que falta | RHTab.tsx:2509 | NÃO (!incompletos.length) |  |
| coluna | (sem texto) | RHTab.tsx:2509 | NÃO (!incompletos.length) |  |
| aviso ou selo | <Selo key={x} familia={x === 'CPF' ? 'erro' : 'atencao'} ponto={false}> | RHTab.tsx:2514 | NÃO (!incompletos.length) |  |
| botão ou clique | Botao: Abrir ficha [onClick={() => onAbrirFicha(f)}] | RHTab.tsx:2515 | NÃO (!incompletos.length) |  |
| chega de fora | window.__acnDeepLink?.pontoVisao | RHTab.tsx:2549 | sempre |  |
| link e endereço | useAbaNoEndereco({ tela: 'rh', inicial: () => { const pedida = window.__acnDeepLink?.rhAba; if (pedida) { win… | RHTab.tsx:2552 | sempre |  |
| chega de fora | window.__acnDeepLink?.rhAba | RHTab.tsx:2553 | sempre |  |
| chega de fora | window.__acnDeepLink = null | RHTab.tsx:2554 | se pedida |  |
| atualização periódica | intervaloVisivel(()=>fetch(true), 60000) | RHTab.tsx:2584 | sempre |  |
| pergunta | `Reativar "${f.nome}"?\n\nEla volta para as listas de trabalho com o status Ativo.` | RHTab.tsx:2590 | sempre |  |
| mensagem | 'Não foi possível reativar: ' + error.message | RHTab.tsx:2593 | se error |  |
| aba ou filtro | Abas {itensAbas} | RHTab.tsx:2621 | sempre |  |
| botão ou clique | Botao: Colaborador [onClick={()=>setModalFunc('new')}] | RHTab.tsx:2630 | NÃO (loading) E NÃO (aba === 'geral') E aba === 'colaboradores' |  |
| botão ou clique | Botao: Departamentos [onClick={()=>setModalDeptos(true)}] | RHTab.tsx:2631 | NÃO (loading) E NÃO (aba === 'geral') E aba === 'colaboradores' |  |
| botão ou clique | Botao: Cargos [onClick={()=>setModalCargos(true)}] | RHTab.tsx:2632 | NÃO (loading) E NÃO (aba === 'geral') E aba === 'colaboradores' |  |
| pergunta | `Excluir o funcionário "${f.nome}"?\n\nEsta ação irá desativá-lo do sistema.` | RHTab.tsx:2641 | NÃO (loading) E NÃO (aba === 'geral') E aba === 'colaboradores' |  |
| mensagem | 'Não foi possível desativar ' + f.nome + ': ' + (error?.message \|\| 'nada foi gravado') + '.' | RHTab.tsx:2643 | NÃO (loading) E NÃO (aba === 'geral') E aba === 'colaboradores' E se error \|\| !gravadas?.length |  |
| botão ou clique | Botao: Nova autorização [onClick={()=>setModalAut(true)}] | RHTab.tsx:2684 | NÃO (loading) E NÃO (aba === 'geral') E NÃO (aba === 'colaboradores') E NÃO (aba === 'ponto') E NÃO (aba === 'comissoes') E NÃO (aba === 'relatorios') E podeAutorizar |  |
| impressão ou planilha | imprimirAutorizacao | RHTab.tsx:2690 | NÃO (loading) E NÃO (aba === 'geral') E NÃO (aba === 'colaboradores') E NÃO (aba === 'ponto') E NÃO (aba === 'comissoes') E NÃO (aba === 'relatorios') |  |
| janela ou peça | ModalFuncionario: [onClose={()=>setModalFunc(null)}] | RHTab.tsx:2698 | modalFunc |  |
| janela ou peça | ModalCargos: [onClose={()=>setModalCargos(false)}] | RHTab.tsx:2710 | modalCargos |  |
| janela ou peça | ModalDepartamentos: [onClose={()=>setModalDeptos(false)}] | RHTab.tsx:2714 | modalDeptos |  |
| janela ou peça | ModalLancamento: [onClose={()=>setModalLanc(false)}] | RHTab.tsx:2718 | modalLanc |  |
| janela ou peça | ModalAutorizacao: [onClose={()=>setModalAut(false)}] | RHTab.tsx:2726 | modalAut |  |
| janela ou peça | ModalDesligar: [onClose={()=>setModalDesligar(null)}] | RHTab.tsx:2733 | modalDesligar |  |

## src/RelogioPonto.tsx (91)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| botão ou clique | BotaoLink: [onClick={onClick}] | RelogioPonto.tsx:63 | sempre |  |
| aviso ou selo | Nenhum CLT da Detech ativo no cadastro do RH. | RelogioPonto.tsx:82 | se !devem.length |  |
| aba ou filtro | Chips {[ { id: 'todos', rotulo: 'Todos', contagem: linhas.length }, { id: 'nao_bateu', rotulo: 'Ainda não bat… | RelogioPonto.tsx:92 | sempre |  |
| coluna | Pessoa | RelogioPonto.tsx:98 | sempre |  |
| coluna | Departamento | RelogioPonto.tsx:98 | sempre |  |
| coluna | Horário | RelogioPonto.tsx:98 | sempre |  |
| coluna | Jornada de hoje | RelogioPonto.tsx:98 | sempre |  |
| coluna | Batidas de hoje | RelogioPonto.tsx:98 | sempre |  |
| coluna | Situação | RelogioPonto.tsx:98 | sempre |  |
| botão ou clique | LinkPessoa: [onClick={() => abrir(p)}] | RelogioPonto.tsx:102 | sempre |  |
| aviso ou selo | próprio | RelogioPonto.tsx:104 | horario.proprio |  |
| aviso ou selo | {sit.dica} | RelogioPonto.tsx:107 | sempre |  |
| impressão ou planilha | baixarPlanilha | RelogioPonto.tsx:126 | sempre |  |
| aviso ou selo | Como tratar: o sistema só mostra o ponto, a correção é feita na Secullum — incluir a batida que faltou, lança… | RelogioPonto.tsx:138 | sempre |  |
| aba ou filtro | Chips {[ { id: 'ajusta', rotulo: 'Precisam de ajuste', contagem: c.ajusta }, ...TIPOS_DE_OCORRENCIA.map(t => … | RelogioPonto.tsx:143 | sempre |  |
| campo | select "Filtrar por pessoa" | RelogioPonto.tsx:148 | sempre |  |
| botão ou clique | Botao: Baixar planilha [onClick={baixar}] | RelogioPonto.tsx:152 | disabled={!vistas.length} |  |
| aviso ou selo | Nada neste filtro. `Nenhuma ocorrência em ${rotuloDoMes(mes)}.` | RelogioPonto.tsx:155 | !vistas.length |  |
| coluna | Data | RelogioPonto.tsx:159 | NÃO (!vistas.length) |  |
| coluna | Pessoa | RelogioPonto.tsx:159 | NÃO (!vistas.length) |  |
| coluna | Departamento | RelogioPonto.tsx:159 | NÃO (!vistas.length) |  |
| coluna | Ocorrência | RelogioPonto.tsx:159 | NÃO (!vistas.length) |  |
| coluna | Detalhe | RelogioPonto.tsx:159 | NÃO (!vistas.length) |  |
| botão ou clique | LinkPessoa: [onClick={() => abrir(p!)}] | RelogioPonto.tsx:166 | NÃO (!vistas.length) |  |
| aviso ou selo | {t.dica} | RelogioPonto.tsx:168 | NÃO (!vistas.length) |  |
| aviso ou selo | Não há ponto guardado de . | RelogioPonto.tsx:190 | se !linhas.length |  |
| impressão ou planilha | baixarPlanilha | RelogioPonto.tsx:193 | sempre |  |
| coluna | Pessoa | RelogioPonto.tsx:220 | sempre |  |
| coluna | {rotuloDoDia(d)} | RelogioPonto.tsx:223 | sempre |  |
| coluna | (sem texto) | RelogioPonto.tsx:230 | sempre |  |
| botão ou clique | LinkPessoa: [onClick={() => abrir(p)}] | RelogioPonto.tsx:230 | sempre |  |
| botão ou clique | button: {`${rotuloDoDia(d)} · ${nome(p)} · ${c.titulo}`} [onClick={() => abrir(p)}] | RelogioPonto.tsx:235 | sempre |  |
| botão ou clique | Botao: Baixar planilha [onClick={baixar}] | RelogioPonto.tsx:248 | sempre |  |
| coluna | Pessoa | RelogioPonto.tsx:252 | sempre |  |
| coluna | Departamento | RelogioPonto.tsx:252 | sempre |  |
| coluna | Dias trabalhados | RelogioPonto.tsx:252 | sempre |  |
| coluna | Normais | RelogioPonto.tsx:252 | sempre |  |
| coluna | Extras | RelogioPonto.tsx:252 | sempre |  |
| coluna | Faltas | RelogioPonto.tsx:252 | sempre |  |
| coluna | Atrasos | RelogioPonto.tsx:252 | sempre |  |
| coluna | Banco de horas | RelogioPonto.tsx:252 | sempre |  |
| coluna | A ajustar | RelogioPonto.tsx:252 | sempre |  |
| botão ou clique | LinkPessoa: [onClick={() => abrir(p)}] | RelogioPonto.tsx:256 | sempre |  |
| aviso ou selo | Não há ponto guardado de . | RelogioPonto.tsx:290 | se dados.totais.size === 0 |  |
| aviso ou selo | Ninguém tem hora extra em . | RelogioPonto.tsx:291 | se !linhas.length |  |
| impressão ou planilha | baixarPlanilha | RelogioPonto.tsx:292 | sempre |  |
| botão ou clique | Botao: Baixar planilha [onClick={baixar}] | RelogioPonto.tsx:304 | sempre |  |
| coluna | Pessoa | RelogioPonto.tsx:308 | sempre |  |
| coluna | Departamento | RelogioPonto.tsx:308 | sempre |  |
| coluna | (sem texto) | RelogioPonto.tsx:308 | sempre |  |
| coluna | Total | RelogioPonto.tsx:308 | sempre |  |
| coluna | Dias | RelogioPonto.tsx:308 | sempre |  |
| coluna | (sem texto) | RelogioPonto.tsx:308 | sempre |  |
| botão ou clique | LinkPessoa: [onClick={() => abrir(l.p)}] | RelogioPonto.tsx:314 | sempre |  |
| botão ou clique | Botao: Fechar dias Ver dias [onClick={() => setAberta(abertaAqui ? '' : l.p.id)}] | RelogioPonto.tsx:319 | disabled={!l.dias.length} |  |
| coluna | Departamento | RelogioPonto.tsx:342 | porDepto.length > 1 |  |
| coluna | Horas extras | RelogioPonto.tsx:342 | porDepto.length > 1 |  |
| pergunta | `Ligar a ficha de "${nome(l.p)}" ao usuário "${alvo.nome}"?\n\nÉ com essa ligação que ${nome(l.p).split(' ')[… | RelogioPonto.tsx:378 | sempre |  |
| pergunta | `Desfazer a ligação manual de "${nome(l.p)}" com o usuário?\n\nO sistema volta a procurar pelo e-mail e pelo … | RelogioPonto.tsx:388 | sempre |  |
| aviso ou selo | Como o sistema liga cada pessoa. (1) Ficha do RH ↔ Secullum: pelo CPF (11 dígitos, igual nos dois lados); nom… | RelogioPonto.tsx:400 | sempre |  |
| aviso ou selo | <Faixa tom={aviso.tom}> | RelogioPonto.tsx:405 | aviso |  |
| coluna | Pessoa (ficha do RH) | RelogioPonto.tsx:414 | sempre |  |
| coluna | CPF da ficha | RelogioPonto.tsx:414 | sempre |  |
| coluna | Na Secullum | RelogioPonto.tsx:414 | sempre |  |
| coluna | Usuário do sistema | RelogioPonto.tsx:414 | sempre |  |
| coluna | Ligar ao usuário | RelogioPonto.tsx:414 | sempre |  |
| botão ou clique | BotaoLink: "Abrir a ficha para corrigir CPF, e-mail ou nome" [onClick={() => abrirFicha(l.p)}] | RelogioPonto.tsx:419 | sempre |  |
| aviso ou selo | {l.sec.dica} | RelogioPonto.tsx:424 | sempre |  |
| aviso ou selo | Sem usuário | RelogioPonto.tsx:431 | NÃO (l.lig.usuario) |  |
| botão ou clique | Botao: Desfazer ligação [onClick={() => desligar(l)}] | RelogioPonto.tsx:435 | l.lig.como === 'marca' E disabled={gravando === l.p.id} |  |
| campo | select {`Ligar ${nome(l.p)} a um usuário`} | RelogioPonto.tsx:437 | NÃO (l.lig.como === 'marca') E disabled={gravando === l.p.id} |  |
| aviso ou selo | Todos os CLT da Detech estão ligados à Secullum e a um usuário do sistema. | RelogioPonto.tsx:448 | pendentes === 0 |  |
| aviso ou selo | Todo cadastro ativo da Secullum tem ficha no RH. | RelogioPonto.tsx:454 | NÃO (soNaLista === null) E !soNaLista.length |  |
| coluna | Nome na Secullum | RelogioPonto.tsx:458 | NÃO (soNaLista === null) E NÃO (!soNaLista.length) |  |
| coluna | CPF | RelogioPonto.tsx:458 | NÃO (soNaLista === null) E NÃO (!soNaLista.length) |  |
| coluna | Admissão | RelogioPonto.tsx:458 | NÃO (soNaLista === null) E NÃO (!soNaLista.length) |  |
| link e endereço | useAbaNoEndereco({ tela: 'rh', nivel: 1, pai: 'ponto', inicial: () => visaoInicial }) | RelogioPonto.tsx:478 | sempre |  |
| aviso ou selo | Não foi possível conferir as suas permissões do ponto: | RelogioPonto.tsx:522 | se perm.erro |  |
| aviso ou selo | O Relógio Ponto da equipe é de quem tem a permissão de ver o ponto de todos (RH, Admin e gerentes). O seu pró… | RelogioPonto.tsx:524 | se !perm.verTodos |  |
| botão ou clique | Botao: Atualizando… Atualizar ponto agora [onClick={atualizar}] | RelogioPonto.tsx:547 | disabled={atualizando} |  |
| aviso ou selo | <Faixa tom={aviso.ok ? 'ok' : 'erro'}> | RelogioPonto.tsx:552 | aviso |  |
| aviso ou selo | A atualização automática do ponto não rodou há mais de horas ` (a última boa foi em ${quandoFoi(ultimaBoa.ini… | RelogioPonto.tsx:553 | naoRodou |  |
| aviso ou selo | A última atualização falhou: sem detalhe . Os dados mostrados são os da atualização anterior. | RelogioPonto.tsx:554 | !naoRodou && falhouAgora |  |
| aviso ou selo | Não foi possível ler a lista de usuários do sistema ( ): a parte Vínculos fica incompleta. | RelogioPonto.tsx:555 | erroUsuarios |  |
| aviso ou selo | Não foi possível ler o ponto: | RelogioPonto.tsx:556 | base.erro |  |
| aba ou filtro | Chips {itens} | RelogioPonto.tsx:558 | sempre |  |
| aba ou filtro | Chips {listaDeMeses.map(m => ({ id: m, rotulo: rotuloDoMes(m) }))} | RelogioPonto.tsx:560 | mostraMes && listaDeMeses.length > 1 |  |
| botão ou clique | Botao: ← Voltar [onClick={() => setAberta(null)}] | RelogioPonto.tsx:566 | aberta |  |
| botão ou clique | Botao: Abrir ficha [onClick={() => onAbrirFicha(aberta.ficha)}] | RelogioPonto.tsx:569 | aberta |  |
| aviso ou selo | Aqui ficam as horas que o RH lança à mão (hora extra, atraso, falta, atestado…) e o banco de horas manual. El… | RelogioPonto.tsx:585 | NÃO (aberta) E NÃO (base.carregando && visao !== 'horas') E NÃO (visao === 'hoje') E NÃO (visao === 'tratar') E NÃO (visao === 'mes') E NÃO (visao === 'extras') E visao === 'horas' |  |
| botão ou clique | Botao: Lançar horas [onClick={onLancarHoras}] | RelogioPonto.tsx:585 | NÃO (aberta) E NÃO (base.carregando && visao !== 'horas') E NÃO (visao === 'hoje') E NÃO (visao === 'tratar') E NÃO (visao === 'mes') E NÃO (visao === 'extras') E visao === 'horas' |  |

## src/PontoTab.tsx (48)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| aviso ou selo | Não foi possível ler o ponto: | PontoTab.tsx:60 | se estado.erro |  |
| aviso ou selo | Não há ponto seu guardado em . Só os funcionários da Detech batem ponto na Secullum; se você é da Detech e de… | PontoTab.tsx:63 | se !estado.totais && !estado.dias.length E ehMeu |  |
| aviso ou selo | Ainda não há ponto guardado de para esta pessoa. Ele aparece depois da próxima atualização (8h30 e 20h30). | PontoTab.tsx:64 | se !estado.totais && !estado.dias.length E NÃO (ehMeu) |  |
| coluna | Dia | PontoTab.tsx:88 | sempre |  |
| coluna | Entrada | PontoTab.tsx:89 | sempre |  |
| coluna | Saída | PontoTab.tsx:89 | sempre |  |
| coluna | Normais | PontoTab.tsx:90 | sempre |  |
| coluna | Extras | PontoTab.tsx:90 | sempre |  |
| coluna | Banco do dia | PontoTab.tsx:90 | sempre |  |
| coluna | Situação | PontoTab.tsx:90 | sempre |  |
| aviso ou selo | {sit.dica} | PontoTab.tsx:104 | sempre |  |
| aviso ou selo | Não foi possível ler o ponto da equipe: | PontoTab.tsx:146 | se estado.erro |  |
| aviso ou selo | Ainda não há ponto guardado. A primeira atualização é às 8h30 ou pelo botão "Atualizar ponto agora". | PontoTab.tsx:147 | se !estado.linhas.length |  |
| coluna | Pessoa | PontoTab.tsx:160 | sempre |  |
| coluna | Departamento | PontoTab.tsx:160 | sempre |  |
| coluna | Batidas de hoje | PontoTab.tsx:160 | sempre |  |
| coluna | Situação | PontoTab.tsx:160 | sempre |  |
| botão ou clique | BotaoLink: [onClick={() => abrirPessoa(l.id, l.pessoa?.nome)}] | PontoTab.tsx:164 | sempre |  |
| aviso ou selo | {l.sit.dica} | PontoTab.tsx:167 | sempre |  |
| aviso ou selo | Não foi possível ler os totais do mês: | PontoTab.tsx:200 | se estado.erro |  |
| aviso ou selo | Não há ponto guardado de . | PontoTab.tsx:201 | se !estado.linhas.length |  |
| aviso ou selo | Ninguém tem hora extra em (até o dia - / ). | PontoTab.tsx:209 | soExtras && !linhas.length |  |
| coluna | Pessoa | PontoTab.tsx:215 | NÃO (soExtras && !linhas.length) E soExtras |  |
| coluna | Departamento | PontoTab.tsx:215 | NÃO (soExtras && !linhas.length) E soExtras |  |
| coluna | Total de extras | PontoTab.tsx:215 | NÃO (soExtras && !linhas.length) E soExtras |  |
| coluna | De que tipo | PontoTab.tsx:215 | NÃO (soExtras && !linhas.length) E soExtras |  |
| coluna | Pessoa | PontoTab.tsx:217 | NÃO (soExtras && !linhas.length) E NÃO (soExtras) |  |
| coluna | Departamento | PontoTab.tsx:217 | NÃO (soExtras && !linhas.length) E NÃO (soExtras) |  |
| coluna | Normais | PontoTab.tsx:217 | NÃO (soExtras && !linhas.length) E NÃO (soExtras) |  |
| coluna | Extras | PontoTab.tsx:217 | NÃO (soExtras && !linhas.length) E NÃO (soExtras) |  |
| coluna | Faltas | PontoTab.tsx:217 | NÃO (soExtras && !linhas.length) E NÃO (soExtras) |  |
| coluna | Atrasos | PontoTab.tsx:217 | NÃO (soExtras && !linhas.length) E NÃO (soExtras) |  |
| coluna | Banco de horas | PontoTab.tsx:217 | NÃO (soExtras && !linhas.length) E NÃO (soExtras) |  |
| botão ou clique | BotaoLink: [onClick={() => abrirPessoa(l.id, l.pessoa?.nome)}] | PontoTab.tsx:223 | NÃO (soExtras && !linhas.length) |  |
| link e endereço | useFiltroNoEndereco({ tela: 'ponto', chave: 'mes', padrao: primeiroDiaDoMes(hoje), validar: v => /^\d{4}-\d{2… | PontoTab.tsx:259 | sempre |  |
| link e endereço | useAbaNoEndereco({ tela: 'ponto' }) | PontoTab.tsx:262 | sempre |  |
| botão ou clique | Botao: Abrir RH › Relógio Ponto [onClick={() => { window.__acnDeepLink = { rhAba: 'ponto' }; window.…] | PontoTab.tsx:319 | perm.ehRh |  |
| chega de fora | window.__acnDeepLink = { rhAba: 'ponto' } | PontoTab.tsx:319 | perm.ehRh |  |
| aba ou filtro | Chips {opcoes} | PontoTab.tsx:324 | sempre |  |
| aviso ou selo | <Faixa tom={aviso.ok ? 'ok' : 'erro'}> | PontoTab.tsx:327 | aviso |  |
| aviso ou selo | Não foi possível conferir as suas permissões do ponto: | PontoTab.tsx:328 | perm.erro |  |
| aviso ou selo | A atualização automática do ponto não rodou há mais de horas ` (a última boa foi em ${quandoFoi(ultimaOk.inic… | PontoTab.tsx:329 | naoRodou |  |
| aviso ou selo | A última atualização falhou: sem detalhe . Os dados mostrados são os da atualização anterior. | PontoTab.tsx:330 | !naoRodou && falhouAgora |  |
| aviso ou selo | Não foram achadas na Secullum, pelo CPF, pessoa(s) do RH (CLT da Detech): , . Confira o CPF no cadastro do RH… | PontoTab.tsx:332 | perm.verTodos && semPar.length > 0 |  |
| aviso ou selo | Esta é a sua folha de ponto. A equipe toda, as ocorrências a tratar, as horas extras e a conferência de quem … | PontoTab.tsx:334 | perm.ehRh |  |
| aba ou filtro | Chips {listaDeMeses.map(m => ({ id: m, rotulo: rotuloDoMes(m) }))} | PontoTab.tsx:337 | mostraMes && listaDeMeses.length > 1 |  |
| botão ou clique | Botao: ← Voltar para a equipe [onClick={() => setAberta(null)}] | PontoTab.tsx:343 | aberta |  |
| aviso ou selo | O sistema não achou a sua ficha do RH, ou você não bate ponto na Secullum (só os funcionários da Detech batem… | PontoTab.tsx:357 | NÃO (aberta) E NÃO (visao === 'hoje') E NÃO (visao === 'mes') E NÃO (visao === 'extras') E NÃO (perm.meuRhId) |  |

## src/RelatorioPersonalizadoRH.tsx (28)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| botão ou clique | div: Relatórios personalizados [onClick={() => setAberto(a => !a)}] | RelatorioPersonalizadoRH.tsx:128 | sempre |  |
| botão ou clique | div: [onClick={e => e.stopPropagation()}] | RelatorioPersonalizadoRH.tsx:130 | sempre |  |
| botão ou clique | Botao: {aberto ? 'Recolher' : 'Abrir'} [onClick={() => setAberto(a => !a)}] | RelatorioPersonalizadoRH.tsx:131 | sempre |  |
| aba ou filtro | Chips {modelosVisiveis.map(m => ({ id: m.id, rotulo: m.rotulo, titulo: m.ajuda }))} | RelatorioPersonalizadoRH.tsx:136 | aberto |  |
| campo | select "Situação" | RelatorioPersonalizadoRH.tsx:141 | aberto |  |
| campo | select "Tipo de colaborador" | RelatorioPersonalizadoRH.tsx:145 | aberto |  |
| campo | select "Empresa" | RelatorioPersonalizadoRH.tsx:149 | aberto |  |
| campo | select "Departamento" | RelatorioPersonalizadoRH.tsx:153 | aberto |  |
| campo | select "Função ou cargo" | RelatorioPersonalizadoRH.tsx:157 | aberto |  |
| campo | select "Sexo" | RelatorioPersonalizadoRH.tsx:161 | aberto |  |
| campo | select "Mês de aniversário" | RelatorioPersonalizadoRH.tsx:165 | aberto |  |
| campo | input "Admitidos a partir de" | RelatorioPersonalizadoRH.tsx:169 | aberto |  |
| campo | input "Admitidos até" | RelatorioPersonalizadoRH.tsx:171 | aberto |  |
| campo | input "nome, função, e-mail…" | RelatorioPersonalizadoRH.tsx:173 | aberto |  |
| campo | select "Mês do ponto" | RelatorioPersonalizadoRH.tsx:179 | aberto E usaPonto && podePonto |  |
| campo | select "Quem entra no relatório de ponto" | RelatorioPersonalizadoRH.tsx:183 | aberto E usaPonto && podePonto |  |
| aviso ou selo | Não foi possível ler o ponto de ( ). As colunas de ponto ficam em branco: tente de novo. | RelatorioPersonalizadoRH.tsx:188 | aberto E usaPonto && podePonto && erroPonto |  |
| aba ou filtro | ChipsMultiplos {colunasEscolhiveis.map(c => ({ id: c.id, rotulo: c.rotulo }))} | RelatorioPersonalizadoRH.tsx:193 | aberto |  |
| campo | select "Agrupar por" | RelatorioPersonalizadoRH.tsx:201 | aberto |  |
| campo | select "Ordenar por" | RelatorioPersonalizadoRH.tsx:205 | aberto |  |
| botão ou clique | Botao: Crescente Decrescente [onClick={() => mudar({ crescente: !cfg.crescente })}] | RelatorioPersonalizadoRH.tsx:209 | aberto |  |
| botão ou clique | Botao: Refazer do modelo [onClick={() => aplicarModelo(modeloId \\|\\| MODELO_INICIAL.id)}] | RelatorioPersonalizadoRH.tsx:216 | aberto |  |
| botão ou clique | Botao: Planilha (CSV) [onClick={baixarCsv}] | RelatorioPersonalizadoRH.tsx:217 | aberto E disabled={!lista.length \|\| !colunas.length} |  |
| botão ou clique | Botao: Imprimir [onClick={imprimir}] | RelatorioPersonalizadoRH.tsx:218 | aberto E disabled={!lista.length \|\| !colunas.length} |  |
| aviso ou selo | pessoa ficou pessoas ficaram de fora porque não tem não têm a data de nascimento cadastrada. Preencha na fich… | RelatorioPersonalizadoRH.tsx:221 | aberto E semNascimento > 0 |  |
| aviso ou selo | pessoa não tem pessoas não têm ponto lido em : fica ficam com as colunas de ponto em branco (não bate ponto, … | RelatorioPersonalizadoRH.tsx:222 | aberto E semLeituraDoMes > 0 |  |
| aviso ou selo | pessoa ficou pessoas ficaram de fora porque não tem não têm a data de admissão ou de início cadastrada. | RelatorioPersonalizadoRH.tsx:223 | aberto E semAdmissao > 0 |  |
| coluna | (sem texto) | RelatorioPersonalizadoRH.tsx:228 | aberto E NÃO (!lista.length) |  |

## src/CargosRH.tsx (8)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| pergunta | `Excluir o cargo "${c.nome}"?` + (n ? `\n\n${n} pessoa${n !== 1 ? 's ficam' : ' fica'} sem ele (o cadastro ${… | CargosRH.tsx:32 | sempre |  |
| botão ou clique | div: Cargos Esta é a lista de cargos do RH. Na ficha do colaborador, escolha um ou mais cargos desta lista. O… | CargosRH.tsx:43 | sempre |  |
| botão ou clique | Botao: "Fechar" [onClick={onClose}] | CargosRH.tsx:47 | sempre |  |
| aviso ou selo | Não foi possível carregar os cargos ( ). | CargosRH.tsx:51 | erroCargos |  |
| aviso ou selo | <Faixa tom="erro"> | CargosRH.tsx:52 | erro |  |
| botão ou clique | Botao: {`Excluir o cargo ${c.nome}`} [onClick={() => excluir(c)}] | CargosRH.tsx:63 | disabled={ocupado} |  |
| campo | input "Novo cargo (ex.: SOLDADOR)" | CargosRH.tsx:69 | sempre |  |
| botão ou clique | Botao: Adicionar [onClick={adicionar}] | CargosRH.tsx:71 | disabled={ocupado \|\| !novo.trim()} |  |

## src/DepartamentosRH.tsx (7)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| pergunta | `Excluir o departamento "${d.nome}"?` + (n ? `\n\n${n} pessoa${n !== 1 ? 's ficam' : ' fica'} sem ele (o cada… | DepartamentosRH.tsx:33 | sempre |  |
| botão ou clique | div: Departamentos Esta é a lista de departamentos do RH. Cada colaborador pode estar em um ou mais. As telas… | DepartamentosRH.tsx:44 | sempre |  |
| botão ou clique | Botao: "Fechar" [onClick={onClose}] | DepartamentosRH.tsx:48 | sempre |  |
| aviso ou selo | <Faixa tom="erro"> | DepartamentosRH.tsx:52 | erro |  |
| botão ou clique | Botao: {`Excluir o departamento ${d.nome}`} [onClick={() => excluir(d)}] | DepartamentosRH.tsx:63 | disabled={ocupado} |  |
| campo | input "Novo departamento (ex.: FINANCEIRO)" | DepartamentosRH.tsx:69 | sempre |  |
| botão ou clique | Botao: Adicionar [onClick={adicionar}] | DepartamentosRH.tsx:71 | disabled={ocupado \|\| !novo.trim()} |  |

