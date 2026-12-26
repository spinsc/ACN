# Inventário: etapa 21, Fiscal (segunda fatia: Notas emitidas, Veículos, Cadastros fiscais, Conferidor de XML e Estoque por empresa)

**Só desta fatia:** `FiscalArquivoTela`, `FiscalVeiculosTela`, `FiscalCadastrosTela`, `FiscalRegrasTela`, `FiscalTiposDeNotaTela`, `EmissaoDeTesteTela`, `FiscalConferidorTela`, `FiscalLevantamentoTela`, `EstoquePorEmpresaTela` e a peça nova `FiscalPecasVn`.
**Compartilhados que ela mexe:** `FiscalClienteCampos` (ficha do cliente) e `FiscalItemCampos` (Cadastro de itens): só avisam quem os hospeda que gravaram; `FiscalCustoAplicarTela` (Cadastro de itens): a janela nova.
**Telas em que aparecem:** `#/fiscal/arquivo`, `veiculos`, `cadastros` (oito visões), `conferidor`, `estoque-empresa`; Veículos também em `#/financeiro/veiculos`, que ainda não migrou e mostra só a Tabela.

Feito sobre `origin/main` 91414c68. Testes de antes: telas do Fiscal 151, veículos 22 (uma falha intermitente que já existia), emissão 37, seis itens 15, aplicar custo 54, custo 31 (a falha C1 já existia; as outras três são de tempo).

**Mudou de forma (mesma condição, nada saiu):**

| antes | agora |
|---|---|
| tabela com botão Abrir, Preencher, Ver, Editar ou menu ⋯ | Lista com a ficha ao lado (as mesmas ações em botões), ou a mesma Tabela com a mesma janela |
| cartões de números no alto | no meio da tela antes de escolher, em uma linha na tela estreita e no alto da Tabela |
| barra de aplicar a vários itens sempre inteira | na Lista, os botões aparecem quando há item marcado (antes ficavam desligados); na Tabela, igual |
| Conferidor: números, Guardar e achados do conjunto no alto | primeiro item da lista (Todos os arquivos) e no meio da tela; no alto da Tabela |
| Conferidor: área de soltar grande | com arquivos lidos, uma linha |
| Estoque por empresa: botão que mostrava a segunda tabela | duas visões |
| Regras, Levantamento e Tipos de nota: títulos soltos | blocos que se recolhem |
| salvar os dados fiscais e fechar a janela relia a lista | na Lista, relê ao salvar; na janela, ao fechar, como era |

**Consultas e gravações:** nenhuma nova. A trava aponta `podeSairDoDetalhe` quatro vezes a mais: não é permissão, é a pergunta de "não salvo" ao trocar de visão, ao Atualizar e ao aplicar a vários itens com a ficha aberta ao lado.

## src/FiscalArquivoTela.tsx (60)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| mensagem | ok ? 'Chave copiada.' : 'Não foi possível copiar: selecione a chave e copie à mão.' | FiscalArquivoTela.tsx:51 | sempre | FiscalArquivoTela.tsx:64 |
| janela ou peça | Janela: bloqueio(s) ao guardar alerta(s) ao guardar Emissão Emitente — ( ) Cliente — ` · ${formatarDocumento(… | FiscalArquivoTela.tsx:54 | sempre | FiscalArquivoTela.tsx:71 |
| botão ou clique | Botao: Baixar o XML [onClick={() => baixarTexto(`NFe${n.chave}.xml`, xml.texto)}] | FiscalArquivoTela.tsx:55 | xml.texto | FiscalArquivoTela.tsx:71 |
| botão ou clique | Botao: Fechar [onClick={onClose}] | FiscalArquivoTela.tsx:55 | sempre | FiscalArquivoTela.tsx:71 |
| aviso ou selo | <Selo familia={FAMILIA_DA_SITUACAO[sit]} ponto={false}> | FiscalArquivoTela.tsx:56 | sempre | FiscalArquivoTela.tsx:90 |
| aviso ou selo | bloqueio(s) ao guardar | FiscalArquivoTela.tsx:57 | n.bloqueios > 0 | FiscalArquivoTela.tsx:90 |
| aviso ou selo | alerta(s) ao guardar | FiscalArquivoTela.tsx:58 | n.alertas > 0 | FiscalArquivoTela.tsx:69 |
| botão ou clique | Botao: "Copiar a chave" [onClick={copiar}] | FiscalArquivoTela.tsx:69 | sempre | FiscalArquivoTela.tsx:85 |
| aviso ou selo | 110111 Cancelamento 110110 Carta de correção | FiscalArquivoTela.tsx:73 | dele.length > 0 | FiscalArquivoTela.tsx:90 |
| aviso ou selo | <Faixa tom="erro"> | FiscalArquivoTela.tsx:79 | NÃO (!verValores) E NÃO (!xml.lido) E xml.erro | FiscalArquivoTela.tsx:97 |
| aviso ou selo | Nenhum achado | FiscalArquivoTela.tsx:80 | NÃO (!verValores) E NÃO (!xml.lido) E NÃO (xml.erro) E !achados!.length | FiscalArquivoTela.tsx:97 |
| aviso ou selo | bloqueia Bloqueia Alerta | FiscalArquivoTela.tsx:83 | NÃO (!verValores) E NÃO (!xml.lido) E NÃO (xml.erro) E NÃO (!achados!.length) | FiscalArquivoTela.tsx:100 |
| link e endereço | useAbaNoEndereco({ tela: 'fiscal', nivel: 1, pai: 'arquivo' }) | FiscalArquivoTela.tsx:94 | sempre | FiscalArquivoTela.tsx:125 |
| impressão ou planilha | baixarPlanilha | FiscalArquivoTela.tsx:148 | sempre | FiscalArquivoTela.tsx:181 |
| impressão ou planilha | baixarPlanilha | FiscalArquivoTela.tsx:150 | sempre | FiscalArquivoTela.tsx:181 |
| impressão ou planilha | baixarPlanilha | FiscalArquivoTela.tsx:152 | sempre | FiscalArquivoTela.tsx:183 |
| aba ou filtro | Chips {[ { id: 'notas', rotulo: 'Notas', contagem: d ? resumo.total : null }, { id: 'numeracao', rotulo: 'Num… | FiscalArquivoTela.tsx:159 | sempre | FiscalArquivoTela.tsx:203 |
| aviso ou selo | Não foi possível ler ; . A lista está incompleta e os números abaixo estão errados. O que depende disso apare… | FiscalArquivoTela.tsx:164 | erros.length > 0 | FiscalArquivoTela.tsx:210 |
| botão ou clique | Botao: Tentar de novo [onClick={carregar}] | FiscalArquivoTela.tsx:164 | erros.length > 0 | FiscalArquivoTela.tsx:210 |
| aviso ou selo | Não foi possível ler as empresas emitentes ( ): a empresa de cada nota aparece pelo CNPJ e a ligação com a OP… | FiscalArquivoTela.tsx:165 | erroEmit | FiscalArquivoTela.tsx:198 |
| botão ou clique | Botao: Ir ao Conferidor de XML [onClick={aoIrAoConferidor}] | FiscalArquivoTela.tsx:170 | vazio && visao === 'notas' | FiscalArquivoTela.tsx:226 |
| campo | input "Número, cliente, chave, OP…" | FiscalArquivoTela.tsx:183 | NÃO (vazio && visao === 'notas') E visao === 'notas' | FiscalArquivoTela.tsx:217 |
| campo | select "Empresa" | FiscalArquivoTela.tsx:184 | NÃO (vazio && visao === 'notas') E visao === 'notas' | FiscalArquivoTela.tsx:215 |
| campo | select "Ano" | FiscalArquivoTela.tsx:185 | NÃO (vazio && visao === 'notas') E visao === 'notas' | FiscalArquivoTela.tsx:216 |
| campo | select "Série" | FiscalArquivoTela.tsx:186 | NÃO (vazio && visao === 'notas') E visao === 'notas' | FiscalArquivoTela.tsx:217 |
| botão ou clique | Botao: Atualizar [onClick={carregar}] | FiscalArquivoTela.tsx:187 | NÃO (vazio && visao === 'notas') E visao === 'notas' E disabled={carregando} | FiscalArquivoTela.tsx:231 |
| botão ou clique | Botao: Baixar planilha [onClick={exportarNotas}] | FiscalArquivoTela.tsx:188 | NÃO (vazio && visao === 'notas') E visao === 'notas' E disabled={carregando \|\| !filtradas.length} | FiscalArquivoTela.tsx:211 |
| aba ou filtro | Chips {[ { id: 'todas', rotulo: 'Todas' }, { id: 'emitida', rotulo: 'Emitidas' }, { id: 'cancelada', rotulo: … | FiscalArquivoTela.tsx:190 | NÃO (vazio && visao === 'notas') E visao === 'notas' | FiscalArquivoTela.tsx:218 |
| aviso ou selo | Mostrando as primeiras de notas. Use a busca ou os filtros; a planilha leva todas. | FiscalArquivoTela.tsx:193 | NÃO (vazio && visao === 'notas') E visao === 'notas' E filtradas.length > LIMITE_NA_TELA | FiscalArquivoTela.tsx:198 |
| coluna | Nota | FiscalArquivoTela.tsx:196 | NÃO (vazio && visao === 'notas') E visao === 'notas' | FiscalArquivoTela.tsx:258 |
| coluna | Emissão | FiscalArquivoTela.tsx:196 | NÃO (vazio && visao === 'notas') E visao === 'notas' | FiscalArquivoTela.tsx:258 |
| coluna | Cliente | FiscalArquivoTela.tsx:196 | NÃO (vazio && visao === 'notas') E visao === 'notas' | FiscalArquivoTela.tsx:258 |
| coluna | Valor | FiscalArquivoTela.tsx:196 | NÃO (vazio && visao === 'notas') E visao === 'notas' E verValores | FiscalArquivoTela.tsx:258 |
| coluna | Situação | FiscalArquivoTela.tsx:196 | NÃO (vazio && visao === 'notas') E visao === 'notas' | FiscalArquivoTela.tsx:258 |
| coluna | OP | FiscalArquivoTela.tsx:196 | NÃO (vazio && visao === 'notas') E visao === 'notas' | FiscalArquivoTela.tsx:258 |
| coluna | Conferência | FiscalArquivoTela.tsx:196 | NÃO (vazio && visao === 'notas') E visao === 'notas' | FiscalArquivoTela.tsx:258 |
| coluna | Ações | FiscalArquivoTela.tsx:196 | NÃO (vazio && visao === 'notas') E visao === 'notas' | FiscalArquivoTela.tsx:258 |
| aviso ou selo | <Selo familia={FAMILIA_DA_SITUACAO[l.sit]} ponto={false}> | FiscalArquivoTela.tsx:204 | NÃO (vazio && visao === 'notas') E visao === 'notas' | FiscalArquivoTela.tsx:245 |
| aviso ou selo | bloqueio(s) | FiscalArquivoTela.tsx:206 | NÃO (vazio && visao === 'notas') E visao === 'notas' E l.n.bloqueios > 0 | FiscalArquivoTela.tsx:266 |
| aviso ou selo | alerta(s) | FiscalArquivoTela.tsx:206 | NÃO (vazio && visao === 'notas') E visao === 'notas' E l.n.alertas > 0 | FiscalArquivoTela.tsx:266 |
| aviso ou selo | Nenhum | FiscalArquivoTela.tsx:206 | NÃO (vazio && visao === 'notas') E visao === 'notas' E !l.n.bloqueios && !l.n.alertas | FiscalArquivoTela.tsx:266 |
| botão ou clique | Botao: Abrir [onClick={() => setAberta(l)}] | FiscalArquivoTela.tsx:207 | NÃO (vazio && visao === 'notas') E visao === 'notas' | FiscalArquivoTela.tsx:269 |
| botão ou clique | Botao: Baixar planilha [onClick={exportarNumeracao}] | FiscalArquivoTela.tsx:220 | NÃO (vazio && visao === 'notas') E visao === 'numeracao' E disabled={!grupos.length} | FiscalArquivoTela.tsx:225 |
| coluna | Empresa | FiscalArquivoTela.tsx:223 | NÃO (vazio && visao === 'notas') E visao === 'numeracao' | FiscalArquivoTela.tsx:282 |
| coluna | Série | FiscalArquivoTela.tsx:223 | NÃO (vazio && visao === 'notas') E visao === 'numeracao' | FiscalArquivoTela.tsx:282 |
| coluna | Guardadas | FiscalArquivoTela.tsx:223 | NÃO (vazio && visao === 'notas') E visao === 'numeracao' | FiscalArquivoTela.tsx:282 |
| coluna | Primeiro → último | FiscalArquivoTela.tsx:223 | NÃO (vazio && visao === 'notas') E visao === 'numeracao' | FiscalArquivoTela.tsx:282 |
| coluna | Inutilizadas | FiscalArquivoTela.tsx:223 | NÃO (vazio && visao === 'notas') E visao === 'numeracao' | FiscalArquivoTela.tsx:282 |
| coluna | Faltam | FiscalArquivoTela.tsx:223 | NÃO (vazio && visao === 'notas') E visao === 'numeracao' | FiscalArquivoTela.tsx:282 |
| coluna | Repetidas | FiscalArquivoTela.tsx:223 | NÃO (vazio && visao === 'notas') E visao === 'numeracao' | FiscalArquivoTela.tsx:282 |
| aviso ou selo | número(s) | FiscalArquivoTela.tsx:232 | NÃO (vazio && visao === 'notas') E visao === 'numeracao' E g.faltam.length | FiscalArquivoTela.tsx:291 |
| aviso ou selo | Nenhum | FiscalArquivoTela.tsx:232 | NÃO (vazio && visao === 'notas') E visao === 'numeracao' E NÃO (g.faltam.length) | FiscalArquivoTela.tsx:291 |
| aviso ou selo | número(s) | FiscalArquivoTela.tsx:233 | NÃO (vazio && visao === 'notas') E visao === 'numeracao' E g.repetidas.length | FiscalArquivoTela.tsx:291 |
| botão ou clique | Botao: Baixar planilha [onClick={exportarSemXml}] | FiscalArquivoTela.tsx:246 | NÃO (vazio && visao === 'notas') E visao === 'sem_xml' E disabled={!semXml.length} | FiscalArquivoTela.tsx:226 |
| botão ou clique | Botao: Ir ao Conferidor de XML [onClick={aoIrAoConferidor}] | FiscalArquivoTela.tsx:246 | NÃO (vazio && visao === 'notas') E visao === 'sem_xml' E aoIrAoConferidor | FiscalArquivoTela.tsx:226 |
| aviso ou selo | Mostrando as primeiras de . A planilha leva todas. | FiscalArquivoTela.tsx:247 | NÃO (vazio && visao === 'notas') E visao === 'sem_xml' E semXml.length > LIMITE_NA_TELA | FiscalArquivoTela.tsx:303 |
| coluna | OP | FiscalArquivoTela.tsx:250 | NÃO (vazio && visao === 'notas') E visao === 'sem_xml' | FiscalArquivoTela.tsx:306 |
| coluna | Empresa que faturou | FiscalArquivoTela.tsx:250 | NÃO (vazio && visao === 'notas') E visao === 'sem_xml' | FiscalArquivoTela.tsx:306 |
| coluna | Nota digitada | FiscalArquivoTela.tsx:250 | NÃO (vazio && visao === 'notas') E visao === 'sem_xml' | FiscalArquivoTela.tsx:306 |
| janela ou peça | NotaModal: [onClose={() => setAberta(null)}] | FiscalArquivoTela.tsx:261 | aberta | FiscalArquivoTela.tsx:314 |

## src/FiscalVeiculosTela.tsx (71)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| link e endereço | useFiltroNoEndereco({ tela, aba: 'veiculos', chave: 'visao', padrao: 'veiculos', validar: v => VISOES.some(x … | FiscalVeiculosTela.tsx:34 | sempre | FiscalVeiculosTela.tsx:40 |
| link e endereço | useFiltroNoEndereco({ tela, aba: 'veiculos', chave: 'mostrar', padrao: 'faltam', validar: mostrarValido }) | FiscalVeiculosTela.tsx:35 | sempre | FiscalVeiculosTela.tsx:42 |
| link e endereço | useFiltroNoEndereco({ tela, aba: 'veiculos', chave: 'empresa', padrao: 'todas', validar: filtroDeEmpresaValid… | FiscalVeiculosTela.tsx:36 | sempre | FiscalVeiculosTela.tsx:42 |
| link e endereço | useFiltroNoEndereco({ tela, aba: 'veiculos', chave: 'natureza', padrao: 'todas', validar: v => NATUREZAS.some… | FiscalVeiculosTela.tsx:37 | sempre | FiscalVeiculosTela.tsx:44 |
| mensagem | r.erro | FiscalVeiculosTela.tsx:59 | se !r.ok | FiscalVeiculosTela.tsx:68 |
| mensagem | dito | FiscalVeiculosTela.tsx:60 | sempre | FiscalVeiculosTela.tsx:69 |
| pergunta | pergunta + '\n\nEscreva o motivo:' | FiscalVeiculosTela.tsx:65 | sempre | FiscalVeiculosTela.tsx:74 |
| mensagem | recusa | FiscalVeiculosTela.tsx:68 | se recusa | FiscalVeiculosTela.tsx:77 |
| mensagem | r.erro | FiscalVeiculosTela.tsx:70 | se !r.ok | FiscalVeiculosTela.tsx:79 |
| pergunta | `OP ${o.op.opl}: a concessionária não enviou nota de remessa?\n\nEscreva o que aconteceu:` | FiscalVeiculosTela.tsx:74 | sempre | FiscalVeiculosTela.tsx:83 |
| mensagem | recusa | FiscalVeiculosTela.tsx:77 | se recusa | FiscalVeiculosTela.tsx:87 |
| item de menu | 'Informar o retorno' | FiscalVeiculosTela.tsx:82 | oculto=!!l.retorno \|\| l.situacao === 'remessa_cancelada' | FiscalVeiculosTela.tsx:91 |
| item de menu | 'Tirar o retorno digitado' | FiscalVeiculosTela.tsx:83 | oculto=!l.retorno?.manual | FiscalVeiculosTela.tsx:92 |
| item de menu | 'Ligar a uma OP' | FiscalVeiculosTela.tsx:84 | oculto=!!l.vinculoId | FiscalVeiculosTela.tsx:93 |
| item de menu | 'Desfazer a ligação à OP' | FiscalVeiculosTela.tsx:85 | oculto=!l.vinculoId | FiscalVeiculosTela.tsx:94 |
| item de menu | 'Tirar o anexo do controle' | FiscalVeiculosTela.tsx:86 | oculto=l.origem !== 'anexo' | FiscalVeiculosTela.tsx:95 |
| impressão ou planilha | baixarPlanilha | FiscalVeiculosTela.tsx:90 | sempre | FiscalVeiculosTela.tsx:99 |
| botão ou clique | button: — [onClick={() => { setVisao('veiculos'); setMostrar(destino); }}] | FiscalVeiculosTela.tsx:98 | sempre | FiscalVeiculosTela.tsx:111 |
| botão ou clique | button: [onClick={() => abrirOpPeloEndereco(opl)}] | FiscalVeiculosTela.tsx:102 | sempre | FiscalVeiculosTela.tsx:111 |
| link e endereço | abrirOpPeloEndereco(opl) | FiscalVeiculosTela.tsx:102 | sempre | FiscalVeiculosTela.tsx:111 |
| aviso ou selo | Não foi possível ler o controle dos veículos: | FiscalVeiculosTela.tsx:107 | erro | FiscalVeiculosTela.tsx:134 |
| botão ou clique | Botao: Tentar de novo [onClick={() => void ler()}] | FiscalVeiculosTela.tsx:107 | erro | FiscalVeiculosTela.tsx:134 |
| aba ou filtro | Chips {VISOES.map(v => ({ ...v, contagem: v.id === 'sem_nota' && semNotaAbertas ? semNotaAbertas : null }))} | FiscalVeiculosTela.tsx:114 | sempre | FiscalVeiculosTela.tsx:43 |
| campo | input "Buscar chassi, OP, cliente ou nota" | FiscalVeiculosTela.tsx:116 | sempre | FiscalVeiculosTela.tsx:305 |
| aba ou filtro | Chips {[...OPCOES_DO_FILTRO_DE_EMPRESA]} | FiscalVeiculosTela.tsx:117 | sempre | FiscalVeiculosTela.tsx:140 |
| campo | select "Tipo de remessa" | FiscalVeiculosTela.tsx:118 | visao !== 'sem_nota' | FiscalVeiculosTela.tsx:139 |
| botão ou clique | Botao: Lendo… Atualizar [onClick={() => void ler()}] | FiscalVeiculosTela.tsx:119 | disabled={lendo} | FiscalVeiculosTela.tsx:144 |
| botão ou clique | Botao: Planilha [onClick={() => void planilha()}] | FiscalVeiculosTela.tsx:120 | disabled={!lido} | FiscalVeiculosTela.tsx:135 |
| aba ou filtro | Chips {MOSTRAR_VEICULOS.map(m => ({ ...m, contagem: m.id === 'urgentes' && resumo.urgentes ? resumo.urgentes … | FiscalVeiculosTela.tsx:125 | visao === 'veiculos' | FiscalVeiculosTela.tsx:141 |
| coluna | Situação | FiscalVeiculosTela.tsx:128 | visao === 'veiculos' | FiscalVeiculosTela.tsx:182 |
| coluna | Chassi | FiscalVeiculosTela.tsx:128 | visao === 'veiculos' | FiscalVeiculosTela.tsx:182 |
| coluna | Nota de remessa | FiscalVeiculosTela.tsx:128 | visao === 'veiculos' | FiscalVeiculosTela.tsx:182 |
| coluna | Concessionária | FiscalVeiculosTela.tsx:128 | visao === 'veiculos' | FiscalVeiculosTela.tsx:182 |
| coluna | OP | FiscalVeiculosTela.tsx:128 | visao === 'veiculos' | FiscalVeiculosTela.tsx:182 |
| coluna | Nota de retorno | FiscalVeiculosTela.tsx:128 | visao === 'veiculos' | FiscalVeiculosTela.tsx:182 |
| coluna | Nota de venda | FiscalVeiculosTela.tsx:128 | visao === 'veiculos' | FiscalVeiculosTela.tsx:182 |
| coluna | Ações | FiscalVeiculosTela.tsx:128 | visao === 'veiculos' | FiscalVeiculosTela.tsx:182 |
| aviso ou selo | <Selo familia={FAMILIA[l.situacao]}> | FiscalVeiculosTela.tsx:132 | visao === 'veiculos' | FiscalVeiculosTela.tsx:153 |
| link | ver arquivo | FiscalVeiculosTela.tsx:137 | visao === 'veiculos' E l.arquivo | FiscalVeiculosTela.tsx:158 |
| aviso ou selo | Sem OP | FiscalVeiculosTela.tsx:140 | visao === 'veiculos' E NÃO (l.op) | FiscalVeiculosTela.tsx:167 |
| menu | menu ⋯ | FiscalVeiculosTela.tsx:143 | visao === 'veiculos' | FiscalVeiculosTela.tsx:200 |
| coluna | OP | FiscalVeiculosTela.tsx:158 | visao === 'sem_nota' | FiscalVeiculosTela.tsx:182 |
| coluna | Cliente | FiscalVeiculosTela.tsx:158 | visao === 'sem_nota' | FiscalVeiculosTela.tsx:211 |
| coluna | Chassi | FiscalVeiculosTela.tsx:158 | visao === 'sem_nota' | FiscalVeiculosTela.tsx:182 |
| coluna | Etapa | FiscalVeiculosTela.tsx:158 | visao === 'sem_nota' | FiscalVeiculosTela.tsx:211 |
| coluna | Anotação | FiscalVeiculosTela.tsx:158 | visao === 'sem_nota' | FiscalVeiculosTela.tsx:211 |
| coluna | Ações | FiscalVeiculosTela.tsx:158 | visao === 'sem_nota' | FiscalVeiculosTela.tsx:182 |
| aviso ou selo | Chassi incompleto | FiscalVeiculosTela.tsx:163 | visao === 'sem_nota' E o.chassiRuim | FiscalVeiculosTela.tsx:194 |
| botão ou clique | Botao: Desfazer [onClick={() => void tirar(o.semNotaId, `Desfazer a anotação de que …] | FiscalVeiculosTela.tsx:167 | visao === 'sem_nota' E o.semNotaId | FiscalVeiculosTela.tsx:114 |
| botão ou clique | Botao: Não veio nota [onClick={() => void naoVeioNota(o)}] | FiscalVeiculosTela.tsx:168 | visao === 'sem_nota' E NÃO (o.semNotaId) | FiscalVeiculosTela.tsx:115 |
| coluna | Concessionária | FiscalVeiculosTela.tsx:181 | visao === 'concessionarias' | FiscalVeiculosTela.tsx:232 |
| coluna | Carros com remessa | FiscalVeiculosTela.tsx:181 | visao === 'concessionarias' | FiscalVeiculosTela.tsx:232 |
| coluna | Com retorno | FiscalVeiculosTela.tsx:181 | visao === 'concessionarias' | FiscalVeiculosTela.tsx:232 |
| coluna | Falta o retorno | FiscalVeiculosTela.tsx:181 | visao === 'concessionarias' | FiscalVeiculosTela.tsx:232 |
| coluna | Saiu sem retorno | FiscalVeiculosTela.tsx:181 | visao === 'concessionarias' | FiscalVeiculosTela.tsx:232 |
| aviso ou selo | <Selo familia="erro" ponto={false}> | FiscalVeiculosTela.tsx:186 | visao === 'concessionarias' E g.urgentes | FiscalVeiculosTela.tsx:216 |
| janela ou peça | ModalDoRetorno: [onClose={() => setRetornoDe(null)}] | FiscalVeiculosTela.tsx:195 | retornoDe | FiscalVeiculosTela.tsx:232 |
| janela ou peça | ModalDeLigar: [onClose={() => setLigarDe(null)}] | FiscalVeiculosTela.tsx:198 | ligarDe | FiscalVeiculosTela.tsx:250 |
| janela ou peça | Janela: Remessa nº — de concessionária . Número da nota de retorno Dia da nota Empresa que emitiu Escolha… [o… | FiscalVeiculosTela.tsx:221 | sempre | FiscalVeiculosTela.tsx:272 |
| botão ou clique | Botao: Cancelar [onClick={onClose}] | FiscalVeiculosTela.tsx:222 | sempre | FiscalVeiculosTela.tsx:273 |
| botão ou clique | Botao: Salvando… Salvar [onClick={() => void salvar()}] | FiscalVeiculosTela.tsx:222 | disabled={ocupado} | FiscalVeiculosTela.tsx:273 |
| aviso ou selo | <Faixa tom="erro"> | FiscalVeiculosTela.tsx:224 | erro | FiscalVeiculosTela.tsx:276 |
| campo | input {numero} | FiscalVeiculosTela.tsx:225 | sempre | FiscalVeiculosTela.tsx:276 |
| campo | input {dia} | FiscalVeiculosTela.tsx:226 | sempre | FiscalVeiculosTela.tsx:277 |
| campo | select {empresa} | FiscalVeiculosTela.tsx:228 | sempre | FiscalVeiculosTela.tsx:279 |
| janela ou peça | Janela: Procure pelo número da OP, pelo cliente ou pelo chassi (3 letras ou mais). O chassi da nota está inco… | FiscalVeiculosTela.tsx:251 | sempre | FiscalVeiculosTela.tsx:302 |
| botão ou clique | Botao: Fechar [onClick={onClose}] | FiscalVeiculosTela.tsx:251 | sempre | FiscalVeiculosTela.tsx:302 |
| aviso ou selo | Não foi possível procurar a OP: | FiscalVeiculosTela.tsx:253 | !procurando && achado?.erro | FiscalVeiculosTela.tsx:304 |
| campo | input "Buscar OP, cliente ou chassi" | FiscalVeiculosTela.tsx:254 | sempre | FiscalVeiculosTela.tsx:305 |
| botão ou clique | Botao: Ligar [onClick={() => void escolher(o.id)}] | FiscalVeiculosTela.tsx:259 | disabled={ocupado} | FiscalVeiculosTela.tsx:310 |
| pergunta | o.id | FiscalVeiculosTela.tsx:259 | sempre | FiscalVeiculosTela.tsx:310 |

## src/FiscalCadastrosTela.tsx (160)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| janela | "modal-overlay" | FiscalCadastrosTela.tsx:52 | sempre | FiscalCadastrosTela.tsx:70 |
| botão ou clique | Botao: "Fechar" [onClick={onClose}] | FiscalCadastrosTela.tsx:54 | sempre | FiscalCadastrosTela.tsx:72 |
| janela ou peça | Janela: O certificado digital (A1) e a senha dele não se cadastram aqui : vão direto ao serviço de emissão, e… | FiscalCadastrosTela.tsx:79 | sempre | FiscalCadastrosTela.tsx:97 |
| botão ou clique | Botao: Cancelar [onClick={onClose}] | FiscalCadastrosTela.tsx:80 | sempre | FiscalCadastrosTela.tsx:98 |
| botão ou clique | Botao: Salvando… Salvar [onClick={salvar}] | FiscalCadastrosTela.tsx:80 | disabled={ocupado} | FiscalCadastrosTela.tsx:98 |
| aviso ou selo | O certificado digital (A1) e a senha dele não se cadastram aqui : vão direto ao serviço de emissão, entregues… | FiscalCadastrosTela.tsx:81 | sempre | FiscalCadastrosTela.tsx:99 |
| campo | input "em-razao" | FiscalCadastrosTela.tsx:83 | sempre | FiscalCadastrosTela.tsx:101 |
| campo | input "em-fant" | FiscalCadastrosTela.tsx:84 | sempre | FiscalCadastrosTela.tsx:102 |
| campo | input "00.000.000/0000-00" | FiscalCadastrosTela.tsx:85 | sempre | FiscalCadastrosTela.tsx:103 |
| campo | select "em-crt" | FiscalCadastrosTela.tsx:87 | sempre | FiscalCadastrosTela.tsx:105 |
| campo | input "em-ie" | FiscalCadastrosTela.tsx:88 | sempre | FiscalCadastrosTela.tsx:106 |
| campo | input "em-im" | FiscalCadastrosTela.tsx:89 | sempre | FiscalCadastrosTela.tsx:107 |
| campo | input "em-cnae" | FiscalCadastrosTela.tsx:90 | sempre | FiscalCadastrosTela.tsx:108 |
| campo | CampoCep "em-cep" | FiscalCadastrosTela.tsx:91 | sempre | FiscalCadastrosTela.tsx:109 |
| campo | input "em-rua" | FiscalCadastrosTela.tsx:93 | sempre | FiscalCadastrosTela.tsx:111 |
| campo | input "em-num" | FiscalCadastrosTela.tsx:94 | sempre | FiscalCadastrosTela.tsx:112 |
| campo | input "em-comp" | FiscalCadastrosTela.tsx:95 | sempre | FiscalCadastrosTela.tsx:113 |
| campo | input "em-bai" | FiscalCadastrosTela.tsx:96 | sempre | FiscalCadastrosTela.tsx:114 |
| campo | input "em-cid" | FiscalCadastrosTela.tsx:97 | sempre | FiscalCadastrosTela.tsx:115 |
| campo | select "em-uf" | FiscalCadastrosTela.tsx:98 | sempre | FiscalCadastrosTela.tsx:116 |
| campo | input "em-ibge" | FiscalCadastrosTela.tsx:99 | sempre | FiscalCadastrosTela.tsx:117 |
| campo | CampoTelefone "em-tel" | FiscalCadastrosTela.tsx:100 | sempre | FiscalCadastrosTela.tsx:118 |
| campo | input "em-mail" | FiscalCadastrosTela.tsx:101 | sempre | FiscalCadastrosTela.tsx:119 |
| campo | input "em-serie" | FiscalCadastrosTela.tsx:102 | sempre | FiscalCadastrosTela.tsx:120 |
| campo | input "em-serie-n" | FiscalCadastrosTela.tsx:103 | sempre | FiscalCadastrosTela.tsx:121 |
| campo | input "em-serie-s" | FiscalCadastrosTela.tsx:104 | sempre | FiscalCadastrosTela.tsx:122 |
| campo | textarea "em-obs" | FiscalCadastrosTela.tsx:105 | sempre | FiscalCadastrosTela.tsx:123 |
| aviso ou selo | <Faixa tom="erro"> | FiscalCadastrosTela.tsx:107 | erro | FiscalCadastrosTela.tsx:142 |
| aviso ou selo | Não foi possível ler as empresas ( ). | FiscalCadastrosTela.tsx:121 | dados.erro | FiscalCadastrosTela.tsx:142 |
| coluna | Empresa | FiscalCadastrosTela.tsx:124 | sempre | FiscalCadastrosTela.tsx:164 |
| coluna | CNPJ | FiscalCadastrosTela.tsx:124 | sempre | FiscalCadastrosTela.tsx:164 |
| coluna | Regime | FiscalCadastrosTela.tsx:124 | sempre | FiscalCadastrosTela.tsx:164 |
| coluna | Série da NF-e | FiscalCadastrosTela.tsx:124 | sempre | FiscalCadastrosTela.tsx:164 |
| coluna | Cadastro | FiscalCadastrosTela.tsx:124 | sempre | FiscalCadastrosTela.tsx:164 |
| coluna | Ações | FiscalCadastrosTela.tsx:124 | podeEditar | FiscalCadastrosTela.tsx:164 |
| aviso ou selo | Faltam | FiscalCadastrosTela.tsx:134 | falta.length | FiscalCadastrosTela.tsx:174 |
| aviso ou selo | Completo | FiscalCadastrosTela.tsx:134 | NÃO (falta.length) | FiscalCadastrosTela.tsx:174 |
| botão ou clique | Botao: {`Editar ${e.codigo}`} [onClick={() => setModal(e)}] | FiscalCadastrosTela.tsx:136 | podeEditar | FiscalCadastrosTela.tsx:176 |
| janela ou peça | ModalEmitente: [onClose={() => setModal(null)}] | FiscalCadastrosTela.tsx:145 | modal | FiscalCadastrosTela.tsx:185 |
| janela ou peça | Janela: UF [onClose={onClose}] | FiscalCadastrosTela.tsx:167 | sempre | FiscalCadastrosTela.tsx:206 |
| botão ou clique | Botao: Cancelar [onClick={onClose}] | FiscalCadastrosTela.tsx:168 | sempre | FiscalCadastrosTela.tsx:207 |
| botão ou clique | Botao: Salvando… Salvar Cadastrar [onClick={salvar}] | FiscalCadastrosTela.tsx:168 | disabled={ocupado} | FiscalCadastrosTela.tsx:207 |
| campo | input "tr-nome" | FiscalCadastrosTela.tsx:170 | sempre | FiscalCadastrosTela.tsx:209 |
| campo | input "tr-razao" | FiscalCadastrosTela.tsx:171 | sempre | FiscalCadastrosTela.tsx:210 |
| campo | input "00.000.000/0000-00" | FiscalCadastrosTela.tsx:172 | sempre | FiscalCadastrosTela.tsx:211 |
| campo | input "tr-ie" | FiscalCadastrosTela.tsx:173 | sempre | FiscalCadastrosTela.tsx:212 |
| campo | input "tr-rntrc" | FiscalCadastrosTela.tsx:174 | sempre | FiscalCadastrosTela.tsx:213 |
| campo | CampoCep "tr-cep" | FiscalCadastrosTela.tsx:175 | sempre | FiscalCadastrosTela.tsx:214 |
| campo | input "tr-rua" | FiscalCadastrosTela.tsx:177 | sempre | FiscalCadastrosTela.tsx:216 |
| campo | input "tr-num" | FiscalCadastrosTela.tsx:178 | sempre | FiscalCadastrosTela.tsx:217 |
| campo | input "tr-comp" | FiscalCadastrosTela.tsx:179 | sempre | FiscalCadastrosTela.tsx:218 |
| campo | input "tr-bai" | FiscalCadastrosTela.tsx:180 | sempre | FiscalCadastrosTela.tsx:219 |
| campo | input "tr-cid" | FiscalCadastrosTela.tsx:181 | sempre | FiscalCadastrosTela.tsx:220 |
| campo | select "tr-uf" | FiscalCadastrosTela.tsx:182 | sempre | FiscalCadastrosTela.tsx:221 |
| campo | CampoTelefone "tr-tel" | FiscalCadastrosTela.tsx:183 | sempre | FiscalCadastrosTela.tsx:222 |
| campo | input "tr-mail" | FiscalCadastrosTela.tsx:184 | sempre | FiscalCadastrosTela.tsx:223 |
| campo | textarea "tr-obs" | FiscalCadastrosTela.tsx:185 | sempre | FiscalCadastrosTela.tsx:224 |
| aviso ou selo | <Faixa tom="erro"> | FiscalCadastrosTela.tsx:187 | erro | FiscalCadastrosTela.tsx:226 |
| pergunta | `Desativar a transportadora "${t.nome}"?\n\nEla deixa de aparecer para escolher em notas novas. Nada é apagad… | FiscalCadastrosTela.tsx:206 | !ativo | FiscalCadastrosTela.tsx:246 |
| botão ou clique | Botao: Cadastrar transportadora [onClick={() => setModal({})}] | FiscalCadastrosTela.tsx:216 | podeEditar | FiscalCadastrosTela.tsx:281 |
| campo | input "Nome, CNPJ, cidade…" | FiscalCadastrosTela.tsx:219 | sempre | FiscalCadastrosTela.tsx:224 |
| aba ou filtro | Chips {[{ id: 'ativos', rotulo: 'Ativas' }, { id: 'inativos', rotulo: 'Inativas' }, { id: 'todos', rotulo: 'T… | FiscalCadastrosTela.tsx:220 | sempre | FiscalCadastrosTela.tsx:261 |
| aviso ou selo | Não foi possível ler as transportadoras ( ). A lista pode estar incompleta. | FiscalCadastrosTela.tsx:224 | dados.erro | FiscalCadastrosTela.tsx:264 |
| aviso ou selo | <Faixa tom="erro"> | FiscalCadastrosTela.tsx:225 | aviso | FiscalCadastrosTela.tsx:291 |
| coluna | Transportadora | FiscalCadastrosTela.tsx:228 | sempre | FiscalCadastrosTela.tsx:291 |
| coluna | CNPJ / CPF | FiscalCadastrosTela.tsx:228 | sempre | FiscalCadastrosTela.tsx:291 |
| coluna | Inscrição estadual | FiscalCadastrosTela.tsx:228 | sempre | FiscalCadastrosTela.tsx:291 |
| coluna | Cidade | FiscalCadastrosTela.tsx:228 | sempre | FiscalCadastrosTela.tsx:291 |
| coluna | Contato | FiscalCadastrosTela.tsx:228 | sempre | FiscalCadastrosTela.tsx:291 |
| coluna | Ações | FiscalCadastrosTela.tsx:228 | podeEditar | FiscalCadastrosTela.tsx:291 |
| aviso ou selo | Inativa | FiscalCadastrosTela.tsx:232 | !t.ativo | FiscalCadastrosTela.tsx:295 |
| aviso ou selo | Sem CNPJ | FiscalCadastrosTela.tsx:233 | sempre | FiscalCadastrosTela.tsx:296 |
| botão ou clique | Botao: {`Editar ${t.nome}`} [onClick={() => setModal({ t })}] | FiscalCadastrosTela.tsx:238 | podeEditar | FiscalCadastrosTela.tsx:301 |
| botão ou clique | Botao: {`Desativar ${t.nome}`} [onClick={() => mudarAtivo(t, false)}] | FiscalCadastrosTela.tsx:239 | podeEditar E t.ativo | FiscalCadastrosTela.tsx:302 |
| botão ou clique | Botao: {`Reativar ${t.nome}`} [onClick={() => mudarAtivo(t, true)}] | FiscalCadastrosTela.tsx:240 | podeEditar E NÃO (t.ativo) | FiscalCadastrosTela.tsx:303 |
| janela ou peça | ModalTransportadora: [onClose={() => setModal(null)}] | FiscalCadastrosTela.tsx:249 | modal | FiscalCadastrosTela.tsx:312 |
| impressão ou planilha | baixarPlanilha | FiscalCadastrosTela.tsx:282 | sempre | FiscalCadastrosTela.tsx:348 |
| aviso ou selo | Não foi possível ler os clientes os dados fiscais ( ). Os números abaixo estão errados: tudo apareceria como … | FiscalCadastrosTela.tsx:289 | d.erro | FiscalCadastrosTela.tsx:374 |
| botão ou clique | Botao: Tentar de novo [onClick={carregar}] | FiscalCadastrosTela.tsx:289 | d.erro | FiscalCadastrosTela.tsx:374 |
| campo | input "Nome, CNPJ/CPF, cidade…" | FiscalCadastrosTela.tsx:295 | sempre | FiscalCadastrosTela.tsx:369 |
| campo | select "Filtrar pelo que falta" | FiscalCadastrosTela.tsx:296 | sempre | FiscalCadastrosTela.tsx:369 |
| aba ou filtro | Chips {[{ id: '', rotulo: 'PF e PJ' }, { id: 'PJ', rotulo: 'PJ' }, { id: 'PF', rotulo: 'PF' }]} | FiscalCadastrosTela.tsx:297 | sempre | FiscalCadastrosTela.tsx:371 |
| aba ou filtro | Chips {[{ id: 'sim', rotulo: 'Só com pendência' }, { id: 'nao', rotulo: 'Todos' }]} | FiscalCadastrosTela.tsx:298 | sempre | FiscalCadastrosTela.tsx:371 |
| botão ou clique | Botao: Atualizar [onClick={carregar}] | FiscalCadastrosTela.tsx:299 | disabled={carregando} | FiscalCadastrosTela.tsx:374 |
| botão ou clique | Botao: Baixar planilha [onClick={exportar}] | FiscalCadastrosTela.tsx:300 | disabled={carregando \|\| !filtradas.length} | FiscalCadastrosTela.tsx:365 |
| aviso ou selo | Mostrando os primeiros de clientes. Use a busca ou os filtros; a planilha leva todos. | FiscalCadastrosTela.tsx:302 | filtradas.length > LIMITE_NA_TELA | FiscalCadastrosTela.tsx:359 |
| coluna | Cliente | FiscalCadastrosTela.tsx:305 | sempre | FiscalCadastrosTela.tsx:393 |
| coluna | Tipo | FiscalCadastrosTela.tsx:305 | sempre | FiscalCadastrosTela.tsx:393 |
| coluna | Cidade | FiscalCadastrosTela.tsx:305 | sempre | FiscalCadastrosTela.tsx:393 |
| coluna | O que falta | FiscalCadastrosTela.tsx:305 | sempre | FiscalCadastrosTela.tsx:393 |
| coluna | Ações | FiscalCadastrosTela.tsx:305 | sempre | FiscalCadastrosTela.tsx:393 |
| aviso ou selo | <Selo familia={c.tipo === 'PJ' ? 'info' : 'ok'} ponto={false}> | FiscalCadastrosTela.tsx:310 | sempre | FiscalCadastrosTela.tsx:400 |
| aviso ou selo | <Selo key={f} familia="atencao" ponto={false}> | FiscalCadastrosTela.tsx:312 | falta.length | FiscalCadastrosTela.tsx:400 |
| aviso ou selo | Completo | FiscalCadastrosTela.tsx:312 | NÃO (falta.length) | FiscalCadastrosTela.tsx:400 |
| botão ou clique | Botao: Preencher Ver [onClick={() => setAberto(c)}] | FiscalCadastrosTela.tsx:313 | sempre | FiscalCadastrosTela.tsx:401 |
| janela ou peça | Janela: / · . O endereço, o telefone e o resto do cadastro se corrigem em Clientes. [onClose={() => { setAber… | FiscalCadastrosTela.tsx:321 | aberto | FiscalCadastrosTela.tsx:410 |
| botão ou clique | Botao: Fechar [onClick={() => { setAberto(null); carregar(); }}] | FiscalCadastrosTela.tsx:322 | aberto | FiscalCadastrosTela.tsx:410 |
| pergunta | `Aplicar "${descricao}" a ${marcados.size} ${marcados.size === 1 ? 'item' : 'itens'}?\n\nSó esse campo muda: … | FiscalCadastrosTela.tsx:367 | sempre | FiscalCadastrosTela.tsx:472 |
| impressão ou planilha | baixarPlanilha | FiscalCadastrosTela.tsx:378 | sempre | FiscalCadastrosTela.tsx:484 |
| aviso ou selo | Não foi possível ler os itens os dados fiscais ( ). Os números abaixo estão errados: tudo apareceria como "fa… | FiscalCadastrosTela.tsx:385 | d.erro | FiscalCadastrosTela.tsx:480 |
| botão ou clique | Botao: Tentar de novo [onClick={carregar}] | FiscalCadastrosTela.tsx:385 | d.erro | FiscalCadastrosTela.tsx:480 |
| campo | input "Nome, código, NCM…" | FiscalCadastrosTela.tsx:391 | sempre | FiscalCadastrosTela.tsx:503 |
| campo | select "Filtrar pelo que falta" | FiscalCadastrosTela.tsx:392 | sempre | FiscalCadastrosTela.tsx:520 |
| aba ou filtro | Chips {[{ id: 'sim', rotulo: 'Só com pendência' }, { id: 'nao', rotulo: 'Todos' }]} | FiscalCadastrosTela.tsx:393 | sempre | FiscalCadastrosTela.tsx:521 |
| botão ou clique | Botao: Atualizar [onClick={carregar}] | FiscalCadastrosTela.tsx:394 | disabled={carregando} | FiscalCadastrosTela.tsx:511 |
| botão ou clique | Botao: Baixar planilha [onClick={exportar}] | FiscalCadastrosTela.tsx:395 | disabled={carregando \|\| !filtradas.length} | FiscalCadastrosTela.tsx:483 |
| botão ou clique | Botao: Marcar os da lista [onClick={marcarFiltrados}] | FiscalCadastrosTela.tsx:400 | podeEditar E disabled={!filtradas.length} | FiscalCadastrosTela.tsx:500 |
| botão ou clique | Botao: Limpar [onClick={() => setMarcados(new Set())}] | FiscalCadastrosTela.tsx:401 | podeEditar E disabled={!marcados.size} | FiscalCadastrosTela.tsx:502 |
| campo | select "Origem a aplicar" | FiscalCadastrosTela.tsx:402 | podeEditar | FiscalCadastrosTela.tsx:503 |
| botão ou clique | Botao: Aplicar origem [onClick={() => aplicar({ origem_fiscal: Number(origemLote) }, `Orig…] | FiscalCadastrosTela.tsx:403 | podeEditar E disabled={!marcados.size \|\| aplicando} | FiscalCadastrosTela.tsx:504 |
| botão ou clique | Botao: Não é monofásico [onClick={() => aplicar({ monofasico: false }, 'Não é monofásico')}] | FiscalCadastrosTela.tsx:404 | podeEditar E disabled={!marcados.size \|\| aplicando} | FiscalCadastrosTela.tsx:505 |
| botão ou clique | Botao: É monofásico [onClick={() => aplicar({ monofasico: true }, 'É monofásico')}] | FiscalCadastrosTela.tsx:405 | podeEditar E disabled={!marcados.size \|\| aplicando} | FiscalCadastrosTela.tsx:506 |
| botão ou clique | Botao: CEST não se aplica [onClick={() => aplicar({ cest_nao_se_aplica: true }, 'CEST não se a…] | FiscalCadastrosTela.tsx:406 | podeEditar E disabled={!marcados.size \|\| aplicando} | FiscalCadastrosTela.tsx:507 |
| aviso ou selo | <Faixa tom={aviso.tom}> | FiscalCadastrosTela.tsx:409 | aviso | FiscalCadastrosTela.tsx:495 |
| aviso ou selo | Mostrando os primeiros de itens. "Marcar os da lista" marca todos, não só os da tela; a planilha também leva … | FiscalCadastrosTela.tsx:410 | filtradas.length > LIMITE_NA_TELA | FiscalCadastrosTela.tsx:495 |
| coluna | (sem texto) | FiscalCadastrosTela.tsx:413 | podeEditar | FiscalCadastrosTela.tsx:547 |
| coluna | Código | FiscalCadastrosTela.tsx:413 | sempre | FiscalCadastrosTela.tsx:547 |
| coluna | Item | FiscalCadastrosTela.tsx:413 | sempre | FiscalCadastrosTela.tsx:547 |
| coluna | NCM | FiscalCadastrosTela.tsx:413 | sempre | FiscalCadastrosTela.tsx:547 |
| coluna | O que falta | FiscalCadastrosTela.tsx:413 | sempre | FiscalCadastrosTela.tsx:547 |
| coluna | Ações | FiscalCadastrosTela.tsx:413 | sempre | FiscalCadastrosTela.tsx:547 |
| campo | input {`Marcar ${it.nome}`} | FiscalCadastrosTela.tsx:417 | podeEditar | FiscalCadastrosTela.tsx:532 |
| aviso ou selo | Sem NCM | FiscalCadastrosTela.tsx:420 | NÃO (it.ncm) | FiscalCadastrosTela.tsx:530 |
| aviso ou selo | <Selo key={f} familia="atencao" ponto={false}> | FiscalCadastrosTela.tsx:421 | falta.length | FiscalCadastrosTela.tsx:530 |
| aviso ou selo | Completo | FiscalCadastrosTela.tsx:421 | NÃO (falta.length) | FiscalCadastrosTela.tsx:530 |
| botão ou clique | Botao: Preencher Ver [onClick={() => setAberto(it)}] | FiscalCadastrosTela.tsx:422 | sempre | FiscalCadastrosTela.tsx:556 |
| janela ou peça | Janela: `NCM ${formatarNcm(aberto.ncm)}` sem NCM · . O NCM e o IPI (%) se corrigem no Cadastro de itens. [onC… | FiscalCadastrosTela.tsx:430 | aberto | FiscalCadastrosTela.tsx:565 |
| botão ou clique | Botao: Fechar [onClick={() => { setAberto(null); carregar(); }}] | FiscalCadastrosTela.tsx:431 | aberto | FiscalCadastrosTela.tsx:511 |
| pergunta | `Ligar ${n === 1 ? 'a OP' : `as ${n} OPs`} do cliente "${g.nome}" ao cadastro "${cliente.nome}"${cliente.docu… | FiscalCadastrosTela.tsx:474 | sempre | FiscalCadastrosTela.tsx:604 |
| pergunta | `Ligar ${resumo.opsComSugestao} OPs (${lista.length} ${lista.length === 1 ? 'cliente' : 'clientes'}) ao cadas… | FiscalCadastrosTela.tsx:486 | sempre | FiscalCadastrosTela.tsx:609 |
| impressão ou planilha | baixarPlanilha | FiscalCadastrosTela.tsx:501 | sempre | FiscalCadastrosTela.tsx:631 |
| aviso ou selo | documento achado pelo CPF/CNPJ nome idêntico | FiscalCadastrosTela.tsx:506 | g.sugestao.situacao === 'achado' | FiscalCadastrosTela.tsx:637 |
| aviso ou selo | Mais de um cadastro: escolha | FiscalCadastrosTela.tsx:507 | NÃO (g.sugestao.situacao === 'achado') E g.sugestao.situacao === 'ambiguo' | FiscalCadastrosTela.tsx:637 |
| aviso ou selo | OP sem nome de cliente | FiscalCadastrosTela.tsx:508 | NÃO (g.sugestao.situacao === 'achado') E NÃO (g.sugestao.situacao === 'ambiguo') E g.sugestao.situacao === 'sem_nome' | FiscalCadastrosTela.tsx:638 |
| aviso ou selo | Não achei no cadastro | FiscalCadastrosTela.tsx:509 | NÃO (g.sugestao.situacao === 'achado') E NÃO (g.sugestao.situacao === 'ambiguo') E NÃO (g.sugestao.situacao === 'sem_nome') | FiscalCadastrosTela.tsx:639 |
| aviso ou selo | Não foi possível ler as OPs ou os clientes ( ). A lista abaixo está incompleta. | FiscalCadastrosTela.tsx:514 | d.erro | FiscalCadastrosTela.tsx:663 |
| botão ou clique | Botao: Tentar de novo [onClick={carregar}] | FiscalCadastrosTela.tsx:514 | d.erro | FiscalCadastrosTela.tsx:663 |
| campo | input "Cliente, número da OP…" | FiscalCadastrosTela.tsx:520 | sempre | FiscalCadastrosTela.tsx:520 |
| aba ou filtro | Chips {[{ id: 'todos', rotulo: 'Todos' }, { id: 'com', rotulo: 'Com cadastro achado' }, { id: 'sem', rotulo: … | FiscalCadastrosTela.tsx:521 | sempre | FiscalCadastrosTela.tsx:668 |
| botão ou clique | Botao: Atualizar [onClick={carregar}] | FiscalCadastrosTela.tsx:522 | disabled={carregando \|\| gravando} | FiscalCadastrosTela.tsx:663 |
| botão ou clique | Botao: Baixar planilha [onClick={exportar}] | FiscalCadastrosTela.tsx:523 | disabled={carregando \|\| !filtrados.length} | FiscalCadastrosTela.tsx:664 |
| botão ou clique | Botao: Ligando… `Ligar as ${resumo.opsComSugestao} OPs que o cadastro achou` [onClick={ligarOsAchados}] | FiscalCadastrosTela.tsx:528 | podeEditar E disabled={!resumo.nomesComSugestao \|\| gravando} | FiscalCadastrosTela.tsx:653 |
| aviso ou selo | <Faixa tom={aviso.tom}> | FiscalCadastrosTela.tsx:531 | aviso | FiscalCadastrosTela.tsx:649 |
| aviso ou selo | Mostrando os primeiros de clientes. Use a busca ou os filtros; a planilha leva todos. | FiscalCadastrosTela.tsx:532 | filtrados.length > LIMITE_NA_TELA | FiscalCadastrosTela.tsx:649 |
| coluna | Cliente escrito na OP | FiscalCadastrosTela.tsx:535 | sempre | FiscalCadastrosTela.tsx:695 |
| coluna | OPs | FiscalCadastrosTela.tsx:535 | sempre | FiscalCadastrosTela.tsx:695 |
| coluna | Cadastro | FiscalCadastrosTela.tsx:535 | sempre | FiscalCadastrosTela.tsx:695 |
| coluna | Ações | FiscalCadastrosTela.tsx:535 | sempre | FiscalCadastrosTela.tsx:695 |
| botão ou clique | Botao: Ligar [onClick={() => ligar(g, g.sugestao.cliente!)}] | FiscalCadastrosTela.tsx:543 | podeEditar && g.sugestao.situacao === 'achado' E disabled={gravando} | FiscalCadastrosTela.tsx:657 |
| botão ou clique | Botao: achado Outro cliente… Escolher o cliente… [onClick={() => { setBuscaCadastro(''); setEscolhendo(g); }}] | FiscalCadastrosTela.tsx:544 | podeEditar && g.chave E disabled={gravando} | FiscalCadastrosTela.tsx:658 |
| janela ou peça | Janela: A OP `As ${escolhendo.ops.length} OPs` , e outras passam a usar o cadastro que você escolher. Cliente… | FiscalCadastrosTela.tsx:553 | escolhendo | FiscalCadastrosTela.tsx:713 |
| botão ou clique | Botao: Cancelar [onClick={() => setEscolhendo(null)}] | FiscalCadastrosTela.tsx:554 | escolhendo | FiscalCadastrosTela.tsx:713 |
| campo | input {`Buscar no cadastro (começa por "${escolhendo.nome}")`} | FiscalCadastrosTela.tsx:556 | escolhendo | FiscalCadastrosTela.tsx:209 |
| coluna | Cliente | FiscalCadastrosTela.tsx:559 | escolhendo | FiscalCadastrosTela.tsx:719 |
| coluna | CPF/CNPJ | FiscalCadastrosTela.tsx:559 | escolhendo | FiscalCadastrosTela.tsx:719 |
| coluna | Cidade | FiscalCadastrosTela.tsx:559 | escolhendo | FiscalCadastrosTela.tsx:719 |
| coluna | Ações | FiscalCadastrosTela.tsx:559 | escolhendo | FiscalCadastrosTela.tsx:695 |
| botão ou clique | Botao: Ligar a este [onClick={() => ligar(escolhendo, c)}] | FiscalCadastrosTela.tsx:566 | escolhendo E disabled={gravando} | FiscalCadastrosTela.tsx:726 |
| link e endereço | useAbaNoEndereco({ tela: 'fiscal', nivel: 1, pai: 'cadastros' }) | FiscalCadastrosTela.tsx:581 | sempre | FiscalCadastrosTela.tsx:740 |
| aba ou filtro | Chips {[ { id: 'empresas', rotulo: 'Empresas emitentes' }, { id: 'transportadoras', rotulo: 'Transportadoras'… | FiscalCadastrosTela.tsx:586 | sempre | FiscalCadastrosTela.tsx:740 |

## src/FiscalRegrasTela.tsx (70)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| janela | "modal-overlay" | FiscalRegrasTela.tsx:34 | sempre | FiscalRegrasTela.tsx:227 |
| botão ou clique | Botao: "Fechar" [onClick={onClose}] | FiscalRegrasTela.tsx:36 | sempre | FiscalRegrasTela.tsx:227 |
| janela ou peça | Janela: Escreva a situação (o que for deixado em branco vale para qualquer caso) e o que o sistema deve manda… | FiscalRegrasTela.tsx:60 | sempre | FiscalRegrasTela.tsx:50 |
| botão ou clique | Botao: Salvando… Salvar regra [onClick={salvar}] | FiscalRegrasTela.tsx:62 | disabled={ocupado} | FiscalRegrasTela.tsx:52 |
| botão ou clique | Botao: Cancelar [onClick={onClose}] | FiscalRegrasTela.tsx:63 | sempre | FiscalRegrasTela.tsx:53 |
| aviso ou selo | <Faixa tom="erro"> | FiscalRegrasTela.tsx:66 | erro | FiscalRegrasTela.tsx:57 |
| campo | input "Ex.: Venda de mercadoria dentro do estado" | FiscalRegrasTela.tsx:69 | sempre | FiscalRegrasTela.tsx:59 |
| campo | select "rg-emit" | FiscalRegrasTela.tsx:74 | sempre | FiscalRegrasTela.tsx:64 |
| campo | select "rg-op" | FiscalRegrasTela.tsx:77 | sempre | FiscalRegrasTela.tsx:67 |
| campo | select "rg-dest" | FiscalRegrasTela.tsx:80 | sempre | FiscalRegrasTela.tsx:70 |
| campo | select "rg-org" | FiscalRegrasTela.tsx:83 | sempre | FiscalRegrasTela.tsx:73 |
| campo | select "rg-ie" | FiscalRegrasTela.tsx:86 | sempre | FiscalRegrasTela.tsx:76 |
| campo | input "Qualquer NCM" | FiscalRegrasTela.tsx:88 | sempre | FiscalRegrasTela.tsx:78 |
| campo | select "rg-orig" | FiscalRegrasTela.tsx:90 | sempre | FiscalRegrasTela.tsx:80 |
| campo | select "rg-mono" | FiscalRegrasTela.tsx:93 | sempre | FiscalRegrasTela.tsx:83 |
| campo | input "4 números" | FiscalRegrasTela.tsx:98 | sempre | FiscalRegrasTela.tsx:88 |
| campo | input "rg-cst" | FiscalRegrasTela.tsx:99 | sempre | FiscalRegrasTela.tsx:89 |
| campo | input "rg-ali" | FiscalRegrasTela.tsx:100 | sempre | FiscalRegrasTela.tsx:90 |
| campo | input "rg-cb" | FiscalRegrasTela.tsx:101 | sempre | FiscalRegrasTela.tsx:91 |
| campo | textarea "rg-info" | FiscalRegrasTela.tsx:102 | sempre | FiscalRegrasTela.tsx:92 |
| campo | input | FiscalRegrasTela.tsx:103 | sempre | FiscalRegrasTela.tsx:93 |
| campo | input | FiscalRegrasTela.tsx:107 | sempre | FiscalRegrasTela.tsx:97 |
| campo | input "rg-fonte" | FiscalRegrasTela.tsx:108 | sempre | FiscalRegrasTela.tsx:98 |
| campo | textarea "rg-obs" | FiscalRegrasTela.tsx:109 | sempre | FiscalRegrasTela.tsx:99 |
| campo | select "sm-emit" | FiscalRegrasTela.tsx:129 | sempre | FiscalRegrasTela.tsx:118 |
| campo | select "sm-op" | FiscalRegrasTela.tsx:130 | sempre | FiscalRegrasTela.tsx:119 |
| campo | select "sm-dest" | FiscalRegrasTela.tsx:131 | sempre | FiscalRegrasTela.tsx:120 |
| campo | select "sm-org" | FiscalRegrasTela.tsx:132 | sempre | FiscalRegrasTela.tsx:121 |
| campo | select "sm-ie" | FiscalRegrasTela.tsx:133 | sempre | FiscalRegrasTela.tsx:122 |
| campo | input "Não sei" | FiscalRegrasTela.tsx:134 | sempre | FiscalRegrasTela.tsx:123 |
| campo | select "sm-orig" | FiscalRegrasTela.tsx:135 | sempre | FiscalRegrasTela.tsx:124 |
| campo | select "sm-mono" | FiscalRegrasTela.tsx:136 | sempre | FiscalRegrasTela.tsx:125 |
| aviso ou selo | <Selo familia={familia} ponto={false}> | FiscalRegrasTela.tsx:139 | sempre | FiscalRegrasTela.tsx:128 |
| pergunta | vigente ? `Abrir um rascunho novo, começando como cópia da versão ${vigente.numero} (a vigente)?\n\nA vigente… | FiscalRegrasTela.tsx:197 | sempre | FiscalRegrasTela.tsx:186 |
| pergunta | `Descartar o rascunho (versão ${versao.numero}) com as ${regras.length} regra(s) dele?\n\nA versão vigente nã… | FiscalRegrasTela.tsx:206 | sempre | FiscalRegrasTela.tsx:195 |
| pergunta | `Aprovar a versão ${versao.numero} com ${regras.length} regra(s)?\n\nDepois de aprovada ela fica CONGELADA (p… | FiscalRegrasTela.tsx:216 | sempre | FiscalRegrasTela.tsx:205 |
| pergunta | 'Nota da aprovação: o que mudou e quem conferiu (pelo menos 5 letras).' | FiscalRegrasTela.tsx:217 | sempre | FiscalRegrasTela.tsx:206 |
| pergunta | `Tirar a regra "${regra.rotulo}" do rascunho?` | FiscalRegrasTela.tsx:226 | sempre | FiscalRegrasTela.tsx:215 |
| aviso ou selo | <Faixa tom={aviso.tom} acao={<Botao pequeno variante="discreto" aria-label="Fechar aviso" icone={mdiClose} on… | FiscalRegrasTela.tsx:238 | aviso | FiscalRegrasTela.tsx:227 |
| botão ou clique | Botao: "Fechar aviso" [onClick={() => setAviso(null)}] | FiscalRegrasTela.tsx:238 | aviso | FiscalRegrasTela.tsx:227 |
| aviso ou selo | Não foi possível ler as versões das regras ( ). Não dá para dizer que não existe nenhuma. | FiscalRegrasTela.tsx:239 | v.erro | FiscalRegrasTela.tsx:228 |
| botão ou clique | Botao: Tentar de novo [onClick={() => lerVersoes()}] | FiscalRegrasTela.tsx:239 | v.erro | FiscalRegrasTela.tsx:228 |
| botão ou clique | Botao: Nova versão [onClick={novaVersao}] | FiscalRegrasTela.tsx:243 | podeEditar && !rascunho && v.lido && !v.erro E disabled={ocupado} | FiscalRegrasTela.tsx:234 |
| coluna | Versão | FiscalRegrasTela.tsx:249 | sempre | FiscalRegrasTela.tsx:240 |
| coluna | Situação | FiscalRegrasTela.tsx:249 | sempre | FiscalRegrasTela.tsx:240 |
| coluna | Última alteração | FiscalRegrasTela.tsx:249 | sempre | FiscalRegrasTela.tsx:240 |
| coluna | Aprovação | FiscalRegrasTela.tsx:249 | sempre | FiscalRegrasTela.tsx:240 |
| coluna | (sem texto) | FiscalRegrasTela.tsx:249 | sempre | FiscalRegrasTela.tsx:244 |
| aviso ou selo | <Selo familia={SITUACAO[x.situacao].familia} ponto={false}> | FiscalRegrasTela.tsx:254 | sempre | FiscalRegrasTela.tsx:247 |
| botão ou clique | Botao: Aberta Abrir [onClick={() => { setEscolhida(x.id); setAviso(null); }}] | FiscalRegrasTela.tsx:257 | disabled={x.id === escolhida} | FiscalRegrasTela.tsx:248 |
| aviso ou selo | <Selo familia={SITUACAO[versao.situacao].familia} ponto={false}> | FiscalRegrasTela.tsx:267 | versao | FiscalRegrasTela.tsx:264 |
| botão ou clique | Botao: Nova regra [onClick={() => setJanela({ regra: null })}] | FiscalRegrasTela.tsx:269 | versao E editavel E disabled={ocupado} | FiscalRegrasTela.tsx:261 |
| botão ou clique | Botao: Aprovar esta versão [onClick={aprovar}] | FiscalRegrasTela.tsx:270 | versao E versao.situacao === 'rascunho' && podeAprovar E disabled={ocupado \|\| problemas.length > 0 \|\| !!rg.erro \|\| rg.lendo} | FiscalRegrasTela.tsx:264 |
| botão ou clique | Botao: Descartar rascunho [onClick={descartar}] | FiscalRegrasTela.tsx:271 | versao E versao.situacao === 'rascunho' && podeEditar E disabled={ocupado} | FiscalRegrasTela.tsx:263 |
| aviso ou selo | Não foi possível ler as regras desta versão ( ). | FiscalRegrasTela.tsx:274 | versao E rg.erro | FiscalRegrasTela.tsx:266 |
| botão ou clique | Botao: Tentar de novo [onClick={() => lerRegras(versao)}] | FiscalRegrasTela.tsx:274 | versao E rg.erro | FiscalRegrasTela.tsx:266 |
| aviso ou selo | Para aprovar, falta resolver: | FiscalRegrasTela.tsx:276 | versao E versao.situacao === 'rascunho' && !rg.erro && !rg.lendo && problemas.length > 0 | FiscalRegrasTela.tsx:268 |
| aviso ou selo | Tudo pronto: a versão pode ser aprovada por você um gerente ou o Admin (mas como foi você quem editou por últ… | FiscalRegrasTela.tsx:278 | versao E versao.situacao === 'rascunho' && !rg.erro && !rg.lendo && !problemas.length | FiscalRegrasTela.tsx:270 |
| coluna | Regra | FiscalRegrasTela.tsx:282 | versao | FiscalRegrasTela.tsx:274 |
| coluna | Quando vale | FiscalRegrasTela.tsx:282 | versao | FiscalRegrasTela.tsx:274 |
| coluna | O sistema manda | FiscalRegrasTela.tsx:282 | versao | FiscalRegrasTela.tsx:274 |
| coluna | Situação | FiscalRegrasTela.tsx:282 | versao | FiscalRegrasTela.tsx:274 |
| coluna | (sem texto) | FiscalRegrasTela.tsx:282 | versao E editavel | FiscalRegrasTela.tsx:274 |
| aviso ou selo | <Selo key={c} familia="neutro" ponto={false}> | FiscalRegrasTela.tsx:289 | versao E conds.length | FiscalRegrasTela.tsx:281 |
| aviso ou selo | Confirmada | FiscalRegrasTela.tsx:291 | versao E r.confirmada | FiscalRegrasTela.tsx:283 |
| aviso ou selo | A confirmar | FiscalRegrasTela.tsx:291 | versao E NÃO (r.confirmada) | FiscalRegrasTela.tsx:283 |
| botão ou clique | Botao: {`Editar ${r.rotulo}`} [onClick={() => setJanela({ regra: r })}] | FiscalRegrasTela.tsx:292 | versao E editavel | FiscalRegrasTela.tsx:284 |
| botão ou clique | Botao: {`Tirar ${r.rotulo}`} [onClick={() => tirar(r)}] | FiscalRegrasTela.tsx:292 | versao E editavel E disabled={ocupado} | FiscalRegrasTela.tsx:284 |
| aviso ou selo | nova Nova tirada Tirada Mudou | FiscalRegrasTela.tsx:307 | versao E mudancas.length > 0 | FiscalRegrasTela.tsx:299 |
| janela ou peça | ModalRegra: [onClose={() => setJanela(null)}] | FiscalRegrasTela.tsx:317 | janela && versao | FiscalRegrasTela.tsx:311 |

## src/FiscalTiposDeNotaTela.tsx (21)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| impressão ou planilha | baixarPlanilha | FiscalTiposDeNotaTela.tsx:39 | sempre | FiscalTiposDeNotaTela.tsx:40 |
| coluna | Origem | FiscalTiposDeNotaTela.tsx:50 | sempre | FiscalTiposDeNotaTela.tsx:51 |
| coluna | Nota | FiscalTiposDeNotaTela.tsx:50 | sempre | FiscalTiposDeNotaTela.tsx:51 |
| coluna | Situação | FiscalTiposDeNotaTela.tsx:50 | sempre | FiscalTiposDeNotaTela.tsx:51 |
| coluna | O sistema reconhece | FiscalTiposDeNotaTela.tsx:50 | sempre | FiscalTiposDeNotaTela.tsx:51 |
| coluna | Como reconhece | FiscalTiposDeNotaTela.tsx:50 | sempre | FiscalTiposDeNotaTela.tsx:51 |
| aviso ou selo | historico O histórico confirma A confirmar com a contabilidade | FiscalTiposDeNotaTela.tsx:56 | sempre | FiscalTiposDeNotaTela.tsx:57 |
| aviso ou selo | <Selo familia={FAMILIA_SABE[o.sistemaSabe]} ponto={false}> | FiscalTiposDeNotaTela.tsx:57 | sempre | FiscalTiposDeNotaTela.tsx:58 |
| botão ou clique | Botao: Conferindo… Conferir de novo Conferir as OPs com nota [onClick={conferir}] | FiscalTiposDeNotaTela.tsx:68 | disabled={carregando} | FiscalTiposDeNotaTela.tsx:69 |
| campo | input "OP, cliente, nota…" | FiscalTiposDeNotaTela.tsx:71 | d.lido && !d.erro | FiscalTiposDeNotaTela.tsx:74 |
| aba ou filtro | Chips {[{ id: 'diverge', rotulo: `Divergem (${resumo.diverge})` }, { id: 'sem_base', rotulo: `Sem como confer… | FiscalTiposDeNotaTela.tsx:72 | d.lido && !d.erro | FiscalTiposDeNotaTela.tsx:75 |
| botão ou clique | Botao: Baixar planilha [onClick={exportar}] | FiscalTiposDeNotaTela.tsx:73 | d.lido && !d.erro E disabled={!filtradas.length} | FiscalTiposDeNotaTela.tsx:76 |
| aviso ou selo | Não foi possível ler as OPs ( ). Nada foi conferido. | FiscalTiposDeNotaTela.tsx:77 | d.erro | FiscalTiposDeNotaTela.tsx:80 |
| botão ou clique | Botao: Tentar de novo [onClick={conferir}] | FiscalTiposDeNotaTela.tsx:77 | d.erro | FiscalTiposDeNotaTela.tsx:80 |
| aviso ou selo | Mostrando as primeiras de OPs. Use a busca ou o filtro; a planilha leva todas. | FiscalTiposDeNotaTela.tsx:83 | d.lido && !d.erro E filtradas.length > LIMITE_NA_TELA | FiscalTiposDeNotaTela.tsx:84 |
| coluna | OP | FiscalTiposDeNotaTela.tsx:86 | d.lido && !d.erro | FiscalTiposDeNotaTela.tsx:87 |
| coluna | Cliente | FiscalTiposDeNotaTela.tsx:86 | d.lido && !d.erro | FiscalTiposDeNotaTela.tsx:87 |
| coluna | A OP vende | FiscalTiposDeNotaTela.tsx:86 | d.lido && !d.erro | FiscalTiposDeNotaTela.tsx:87 |
| coluna | Nota informada | FiscalTiposDeNotaTela.tsx:86 | d.lido && !d.erro | FiscalTiposDeNotaTela.tsx:87 |
| coluna | Situação | FiscalTiposDeNotaTela.tsx:86 | d.lido && !d.erro | FiscalTiposDeNotaTela.tsx:87 |
| aviso ou selo | <Selo familia={SITUACAO[conferencia.situacao].familia} ponto={false}> | FiscalTiposDeNotaTela.tsx:95 | d.lido && !d.erro | FiscalTiposDeNotaTela.tsx:96 |

## src/EmissaoDeTesteTela.tsx (43)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| janela | "modal-overlay" | EmissaoDeTesteTela.tsx:29 | sempre | EmissaoDeTesteTela.tsx:171 |
| botão ou clique | Botao: "Fechar" [onClick={onClose}] | EmissaoDeTesteTela.tsx:31 | sempre | EmissaoDeTesteTela.tsx:178 |
| pergunta | `Enviar esta nota de TESTE pela ${empresa} ao emissor? Ela vai ao ambiente de teste e não vale como nota fisc… | EmissaoDeTesteTela.tsx:53 | sempre | EmissaoDeTesteTela.tsx:41 |
| janela ou peça | Janela: Ambiente de TESTE do emissor: nada aqui vale como nota fiscal. O sistema não acrescenta, tira nem tro… | EmissaoDeTesteTela.tsx:63 | sempre | EmissaoDeTesteTela.tsx:51 |
| botão ou clique | Botao: Cancelar [onClick={onClose}] | EmissaoDeTesteTela.tsx:63 | disabled={ocupado} | EmissaoDeTesteTela.tsx:51 |
| botão ou clique | Botao: Enviando… Enviar ao emissor (teste) [onClick={enviar}] | EmissaoDeTesteTela.tsx:63 | disabled={ocupado} | EmissaoDeTesteTela.tsx:51 |
| aviso ou selo | Ambiente de TESTE do emissor: nada aqui vale como nota fiscal. O sistema não acrescenta, tira nem troca nenhu… | EmissaoDeTesteTela.tsx:64 | sempre | EmissaoDeTesteTela.tsx:52 |
| aviso ou selo | <Faixa tom="erro"> | EmissaoDeTesteTela.tsx:65 | erro | EmissaoDeTesteTela.tsx:57 |
| campo | select "emis-empresa" | EmissaoDeTesteTela.tsx:69 | sempre | EmissaoDeTesteTela.tsx:57 |
| campo | input "Ex.: teste da conexão, venda simples" | EmissaoDeTesteTela.tsx:76 | sempre | EmissaoDeTesteTela.tsx:64 |
| campo | textarea {CORPO_DE_EXEMPLO_AJUDA} | EmissaoDeTesteTela.tsx:81 | sempre | EmissaoDeTesteTela.tsx:69 |
| pergunta | 'Por que esta emissão de teste será encerrada? (5 letras ou mais). Ela vira "erro" e libera a vaga; se a nota… | EmissaoDeTesteTela.tsx:91 | sempre | EmissaoDeTesteTela.tsx:79 |
| janela ou peça | Janela: Corpo enviado e resposta do emissor Lendo… Não foi possível ler o corpo e a resposta: O corpo e a res… | EmissaoDeTesteTela.tsx:108 | sempre | EmissaoDeTesteTela.tsx:96 |
| botão ou clique | Botao: Encerrando… Encerrar esta emissão [onClick={encerrar}] | EmissaoDeTesteTela.tsx:108 | admin && estaEmAndamento(emissao.situacao) E disabled={encerrando} | EmissaoDeTesteTela.tsx:96 |
| botão ou clique | Botao: Fechar [onClick={onClose}] | EmissaoDeTesteTela.tsx:108 | sempre | EmissaoDeTesteTela.tsx:96 |
| aviso ou selo | <Selo familia={FAMILIA[s.tom]}> | EmissaoDeTesteTela.tsx:109 | sempre | EmissaoDeTesteTela.tsx:100 |
| aviso ou selo | <Faixa tom={s.tom === 'erro' ? 'erro' : 'info'}> | EmissaoDeTesteTela.tsx:110 | emissao.mensagem | EmissaoDeTesteTela.tsx:100 |
| coluna | (sem texto) | EmissaoDeTesteTela.tsx:111 | sempre | EmissaoDeTesteTela.tsx:100 |
| aviso ou selo | Não foi possível ler o corpo e a resposta: | EmissaoDeTesteTela.tsx:114 | valores?.erro | EmissaoDeTesteTela.tsx:102 |
| atualização periódica | intervaloVisivel(carregar, 60_000) | EmissaoDeTesteTela.tsx:145 | sempre | EmissaoDeTesteTela.tsx:133 |
| pergunta | pergunta | EmissaoDeTesteTela.tsx:158 | sempre | EmissaoDeTesteTela.tsx:146 |
| botão ou clique | Botao: rodar Atualizando… Atualizar agora [onClick={atualizar}] | EmissaoDeTesteTela.tsx:189 | admin && ligadas.length > 0 E disabled={!!ocupado} | EmissaoDeTesteTela.tsx:178 |
| botão ou clique | Botao: Nova emissão de teste [onClick={() => setPedindo(true)}] | EmissaoDeTesteTela.tsx:190 | admin && ligadas.length > 0 E disabled={!!ocupado} | EmissaoDeTesteTela.tsx:179 |
| aviso ou selo | Aqui só se emite em TESTE (ambiente de homologação do emissor). Nenhuma nota gerada aqui vale como nota fisca… | EmissaoDeTesteTela.tsx:193 | sempre | EmissaoDeTesteTela.tsx:183 |
| aviso ou selo | Não foi possível ler as emissões: | EmissaoDeTesteTela.tsx:194 | lida?.erro | EmissaoDeTesteTela.tsx:183 |
| botão ou clique | Botao: Tentar de novo [onClick={carregar}] | EmissaoDeTesteTela.tsx:194 | lida?.erro | EmissaoDeTesteTela.tsx:183 |
| aviso ou selo | <Faixa tom={resultado.tom}> | EmissaoDeTesteTela.tsx:195 | resultado | EmissaoDeTesteTela.tsx:186 |
| aviso ou selo | emissão(ões) de teste com problema (rejeitada, denegada ou com erro). Abra “Detalhes” para ler o motivo que o… | EmissaoDeTesteTela.tsx:196 | resumo.comProblema > 0 | EmissaoDeTesteTela.tsx:186 |
| coluna | Empresa | EmissaoDeTesteTela.tsx:200 | empresas.length > 0 | EmissaoDeTesteTela.tsx:189 |
| coluna | Emissão de teste | EmissaoDeTesteTela.tsx:200 | empresas.length > 0 | EmissaoDeTesteTela.tsx:189 |
| coluna | Configurar | EmissaoDeTesteTela.tsx:200 | empresas.length > 0 E admin | EmissaoDeTesteTela.tsx:189 |
| aviso ou selo | Ligada Desligada | EmissaoDeTesteTela.tsx:205 | empresas.length > 0 | EmissaoDeTesteTela.tsx:194 |
| botão ou clique | Botao: `cfg-${e.empresa}` Salvando… Desligar Ligar [onClick={() => ligar(e)}] | EmissaoDeTesteTela.tsx:206 | empresas.length > 0 E admin E disabled={!!ocupado} | EmissaoDeTesteTela.tsx:195 |
| coluna | Pedida | EmissaoDeTesteTela.tsx:215 | sempre | EmissaoDeTesteTela.tsx:204 |
| coluna | Empresa | EmissaoDeTesteTela.tsx:215 | sempre | EmissaoDeTesteTela.tsx:204 |
| coluna | Descrição | EmissaoDeTesteTela.tsx:215 | sempre | EmissaoDeTesteTela.tsx:204 |
| coluna | Situação | EmissaoDeTesteTela.tsx:215 | sempre | EmissaoDeTesteTela.tsx:204 |
| coluna | Nota | EmissaoDeTesteTela.tsx:215 | sempre | EmissaoDeTesteTela.tsx:204 |
| coluna | Detalhes | EmissaoDeTesteTela.tsx:215 | sempre | EmissaoDeTesteTela.tsx:204 |
| aviso ou selo | <Selo familia={FAMILIA[s.tom]}> | EmissaoDeTesteTela.tsx:225 | sempre | EmissaoDeTesteTela.tsx:216 |
| botão ou clique | Botao: Detalhes [onClick={() => setAbertaId(e.id)}] | EmissaoDeTesteTela.tsx:230 | sempre | EmissaoDeTesteTela.tsx:219 |
| janela ou peça | JanelaDoPedido: [onClose={() => setPedindo(false)}] | EmissaoDeTesteTela.tsx:239 | pedindo | EmissaoDeTesteTela.tsx:228 |
| janela ou peça | JanelaDoDetalhe: [onClose={() => setAbertaId(null)}] | EmissaoDeTesteTela.tsx:242 | aberta | EmissaoDeTesteTela.tsx:231 |

## src/FiscalConferidorTela.tsx (27)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| impressão ou planilha | baixarPlanilha | FiscalConferidorTela.tsx:90 | sempre | FiscalConferidorTela.tsx:111 |
| aviso ou selo | Não foi possível ler as empresas emitentes ( ). A conferência do regime (CRT) da nota fica de fora. | FiscalConferidorTela.tsx:119 | erroEmit | FiscalConferidorTela.tsx:140 |
| arrastar | div: Solte os arquivos .xml aqui ou escolha no computador Escolher arquivos Limpar Lendo de … [onDragOver={e … | FiscalConferidorTela.tsx:121 | sempre | FiscalConferidorTela.tsx:146 |
| campo | input "Escolher arquivos XML" | FiscalConferidorTela.tsx:125 | sempre | FiscalConferidorTela.tsx:150 |
| botão ou clique | Botao: Escolher arquivos [onClick={() => entrada.current?.click()}] | FiscalConferidorTela.tsx:128 | disabled={!!progresso} | FiscalConferidorTela.tsx:153 |
| botão ou clique | Botao: Limpar [onClick={limpar}] | FiscalConferidorTela.tsx:129 | (arquivos.length > 0 \|\| progresso) | FiscalConferidorTela.tsx:154 |
| aba ou filtro | Chips {[{ id: 'conferencia', rotulo: 'Conferência das notas' }, { id: 'levantamento', rotulo: 'Levantamento d… | FiscalConferidorTela.tsx:142 | arquivos.length > 0 | FiscalConferidorTela.tsx:199 |
| botão ou clique | Botao: `Guardando… ${guardando.feitas} de ${guardando.total}` Guardar no arquivo [onClick={guardar}] | FiscalConferidorTela.tsx:158 | arquivos.length > 0 E visao === 'conferencia' E disabled={!podeGuardar \|\| !!guardando \|\| !!progresso \|\| (!resumo.notas && !resumo.eventos && !lote.inutilizacoes.length)} | FiscalConferidorTela.tsx:186 |
| aviso ou selo | Só guarda quem tem a aba Fiscal e vê valores (o XML traz os valores). Você pode conferir os arquivos normalme… | FiscalConferidorTela.tsx:162 | arquivos.length > 0 E visao === 'conferencia' E !podeGuardar | FiscalConferidorTela.tsx:190 |
| aviso ou selo | <Faixa tom={guardou.tom}> | FiscalConferidorTela.tsx:163 | arquivos.length > 0 E visao === 'conferencia' E guardou | FiscalConferidorTela.tsx:168 |
| aviso ou selo | arquivo(s) não foram lidos como nota, evento ou inutilização: `${o.arquivo} (${o.motivo})` ; … | FiscalConferidorTela.tsx:166 | arquivos.length > 0 E visao === 'conferencia' E lote.outros.length > 0 | FiscalConferidorTela.tsx:179 |
| aviso ou selo | bloqueia Bloqueia Alerta | FiscalConferidorTela.tsx:175 | arquivos.length > 0 E visao === 'conferencia' E achadosDoLote.length > 0 | FiscalConferidorTela.tsx:229 |
| campo | input "Número, cliente, chave, achado…" | FiscalConferidorTela.tsx:184 | arquivos.length > 0 E visao === 'conferencia' | FiscalConferidorTela.tsx:207 |
| aba ou filtro | Chips {[ { id: 'todas', rotulo: 'Todas', contagem: resumo.notas }, { id: 'bloqueio', rotulo: 'Com bloqueio', … | FiscalConferidorTela.tsx:185 | arquivos.length > 0 E visao === 'conferencia' | FiscalConferidorTela.tsx:208 |
| botão ou clique | Botao: Baixar planilha [onClick={exportar}] | FiscalConferidorTela.tsx:191 | arquivos.length > 0 E visao === 'conferencia' E disabled={!linhas.length} | FiscalConferidorTela.tsx:204 |
| aviso ou selo | Mostrando as primeiras de notas. Use a busca ou os filtros; a planilha leva todas. | FiscalConferidorTela.tsx:193 | arquivos.length > 0 E visao === 'conferencia' E filtradas.length > LIMITE_NA_TELA | FiscalConferidorTela.tsx:142 |
| coluna | Nota | FiscalConferidorTela.tsx:197 | arquivos.length > 0 E visao === 'conferencia' | FiscalConferidorTela.tsx:249 |
| coluna | Emissão | FiscalConferidorTela.tsx:197 | arquivos.length > 0 E visao === 'conferencia' | FiscalConferidorTela.tsx:249 |
| coluna | Destinatário | FiscalConferidorTela.tsx:197 | arquivos.length > 0 E visao === 'conferencia' | FiscalConferidorTela.tsx:249 |
| coluna | Valor | FiscalConferidorTela.tsx:197 | arquivos.length > 0 E visao === 'conferencia' | FiscalConferidorTela.tsx:249 |
| coluna | Situação | FiscalConferidorTela.tsx:197 | arquivos.length > 0 E visao === 'conferencia' | FiscalConferidorTela.tsx:249 |
| coluna | Achados | FiscalConferidorTela.tsx:197 | arquivos.length > 0 E visao === 'conferencia' | FiscalConferidorTela.tsx:249 |
| aviso ou selo | Cancelada | FiscalConferidorTela.tsx:205 | arquivos.length > 0 E visao === 'conferencia' E l.cancelada | FiscalConferidorTela.tsx:257 |
| aviso ou selo | Não autorizada | FiscalConferidorTela.tsx:205 | arquivos.length > 0 E visao === 'conferencia' E NÃO (l.cancelada) E l.n.autorizada === false | FiscalConferidorTela.tsx:257 |
| aviso ou selo | Emitida | FiscalConferidorTela.tsx:205 | arquivos.length > 0 E visao === 'conferencia' E NÃO (l.cancelada) E NÃO (l.n.autorizada === false) | FiscalConferidorTela.tsx:257 |
| aviso ou selo | Nenhum | FiscalConferidorTela.tsx:207 | arquivos.length > 0 E visao === 'conferencia' E !l.achados.length | FiscalConferidorTela.tsx:235 |
| aviso ou selo | bloqueia Bloqueia Alerta | FiscalConferidorTela.tsx:211 | arquivos.length > 0 E visao === 'conferencia' E NÃO (!l.achados.length) | FiscalConferidorTela.tsx:229 |

## src/FiscalLevantamentoTela.tsx (35)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| impressão ou planilha | baixarPlanilha | FiscalLevantamentoTela.tsx:38 | sempre | FiscalLevantamentoTela.tsx:39 |
| pergunta | `Colocar ${prop.propostas.length} proposta(s) de regra num rascunho das regras fiscais?\n\nTodas entram "a co… | FiscalLevantamentoTela.tsx:50 | sempre | FiscalLevantamentoTela.tsx:51 |
| aviso ou selo | Nenhuma nota válida para levantar: `${lev.canceladas} cancelada(s)` ` ${lev.naoAutorizadas} não autorizada(s)… | FiscalLevantamentoTela.tsx:59 | se !lev.consideradas | FiscalLevantamentoTela.tsx:60 |
| aviso ou selo | nota(s) são de empresa que não está no cadastro de emitentes: entram no levantamento, mas não viram proposta … | FiscalLevantamentoTela.tsx:73 | lev.semEmitenteCadastrado > 0 | FiscalLevantamentoTela.tsx:74 |
| coluna | Natureza da operação | FiscalLevantamentoTela.tsx:79 | sempre | FiscalLevantamentoTela.tsx:80 |
| coluna | Notas | FiscalLevantamentoTela.tsx:79 | sempre | FiscalLevantamentoTela.tsx:80 |
| coluna | Itens | FiscalLevantamentoTela.tsx:79 | sempre | FiscalLevantamentoTela.tsx:80 |
| coluna | Acumulado | FiscalLevantamentoTela.tsx:79 | sempre | FiscalLevantamentoTela.tsx:80 |
| coluna | É a operação… | FiscalLevantamentoTela.tsx:79 | sempre | FiscalLevantamentoTela.tsx:80 |
| campo | select {`Operação do sistema para a natureza ${n.nome \|\| 'sem natureza'}`} | FiscalLevantamentoTela.tsx:88 | sempre | FiscalLevantamentoTela.tsx:89 |
| aba ou filtro | Chips {[ { id: 'todos', rotulo: 'Todas', contagem: lev.grupos.length }, { id: 'variaram', rotulo: 'Só as que … | FiscalLevantamentoTela.tsx:102 | sempre | FiscalLevantamentoTela.tsx:105 |
| botão ou clique | Botao: Baixar planilha para a contabilidade [onClick={exportar}] | FiscalLevantamentoTela.tsx:106 | sempre | FiscalLevantamentoTela.tsx:109 |
| aviso ou selo | Mostrando as maiores de . A planilha leva todas. | FiscalLevantamentoTela.tsx:108 | grupos.length > LIMITE_NA_TELA | FiscalLevantamentoTela.tsx:111 |
| coluna | Empresa | FiscalLevantamentoTela.tsx:111 | sempre | FiscalLevantamentoTela.tsx:114 |
| coluna | Caso | FiscalLevantamentoTela.tsx:111 | sempre | FiscalLevantamentoTela.tsx:114 |
| coluna | CFOP | FiscalLevantamentoTela.tsx:111 | sempre | FiscalLevantamentoTela.tsx:114 |
| coluna | CST/CSOSN | FiscalLevantamentoTela.tsx:111 | sempre | FiscalLevantamentoTela.tsx:114 |
| coluna | ICMS | FiscalLevantamentoTela.tsx:111 | sempre | FiscalLevantamentoTela.tsx:114 |
| coluna | Benefício | FiscalLevantamentoTela.tsx:111 | sempre | FiscalLevantamentoTela.tsx:114 |
| coluna | Itens | FiscalLevantamentoTela.tsx:111 | sempre | FiscalLevantamentoTela.tsx:114 |
| coluna | Notas | FiscalLevantamentoTela.tsx:111 | sempre | FiscalLevantamentoTela.tsx:114 |
| coluna | Exemplos | FiscalLevantamentoTela.tsx:111 | sempre | FiscalLevantamentoTela.tsx:114 |
| aviso ou selo | variou | FiscalLevantamentoTela.tsx:121 | g.variacao | FiscalLevantamentoTela.tsx:124 |
| aviso ou selo | Nenhum caso saiu de jeitos diferentes: cada situação teve sempre o mesmo tratamento. | FiscalLevantamentoTela.tsx:131 | !lev.variacoes.length | FiscalLevantamentoTela.tsx:136 |
| aviso ou selo | jeitos | FiscalLevantamentoTela.tsx:137 | NÃO (!lev.variacoes.length) | FiscalLevantamentoTela.tsx:142 |
| aviso ou selo | Escolha, na tabela 1, a operação do sistema de cada natureza para o sistema propor regras. Só propõe onde tod… | FiscalLevantamentoTela.tsx:148 | !escolhidas | FiscalLevantamentoTela.tsx:154 |
| coluna | Quando | FiscalLevantamentoTela.tsx:157 | NÃO (!escolhidas) E prop.propostas.length > 0 | FiscalLevantamentoTela.tsx:164 |
| coluna | CFOP | FiscalLevantamentoTela.tsx:157 | NÃO (!escolhidas) E prop.propostas.length > 0 | FiscalLevantamentoTela.tsx:164 |
| coluna | CST/CSOSN | FiscalLevantamentoTela.tsx:157 | NÃO (!escolhidas) E prop.propostas.length > 0 | FiscalLevantamentoTela.tsx:164 |
| coluna | ICMS | FiscalLevantamentoTela.tsx:157 | NÃO (!escolhidas) E prop.propostas.length > 0 | FiscalLevantamentoTela.tsx:164 |
| coluna | Itens | FiscalLevantamentoTela.tsx:157 | NÃO (!escolhidas) E prop.propostas.length > 0 | FiscalLevantamentoTela.tsx:164 |
| aviso ou selo | Casos ambíguos (o mesmo caso saiu de jeitos diferentes; ficam para a contabilidade decidir): : tratamentos em… | FiscalLevantamentoTela.tsx:172 | NÃO (!escolhidas) E prop.ambiguas.length > 0 | FiscalLevantamentoTela.tsx:179 |
| aviso ou selo | <Faixa tom={aviso.tom}> | FiscalLevantamentoTela.tsx:174 | NÃO (!escolhidas) E aviso | FiscalLevantamentoTela.tsx:184 |
| botão ou clique | Botao: Montando… `Criar rascunho com ${prop.propostas.length} regra(s)` [onClick={criarRascunho}] | FiscalLevantamentoTela.tsx:180 | NÃO (!escolhidas) E disabled={!podeCriar \|\| ocupado \|\| !prop.propostas.length} | FiscalLevantamentoTela.tsx:187 |
| aviso ou selo | Só quem tem a aba Fiscal monta o rascunho. Você pode ver o levantamento e baixar a planilha. | FiscalLevantamentoTela.tsx:182 | NÃO (!escolhidas) E !podeCriar | FiscalLevantamentoTela.tsx:189 |

## src/EstoquePorEmpresaTela.tsx (22)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| impressão ou planilha | baixarPlanilha | EstoquePorEmpresaTela.tsx:36 | sempre | EstoquePorEmpresaTela.tsx:54 |
| aviso ou selo | Não foi possível ler os movimentos do estoque ( ). | EstoquePorEmpresaTela.tsx:50 | erro | EstoquePorEmpresaTela.tsx:94 |
| botão ou clique | Botao: Tentar de novo [onClick={ler}] | EstoquePorEmpresaTela.tsx:50 | erro | EstoquePorEmpresaTela.tsx:94 |
| campo | input "Item, código ou OP" | EstoquePorEmpresaTela.tsx:60 | r && resumo | EstoquePorEmpresaTela.tsx:91 |
| botão ou clique | Botao: Atualizar [onClick={ler}] | EstoquePorEmpresaTela.tsx:61 | r && resumo | EstoquePorEmpresaTela.tsx:87 |
| botão ou clique | Botao: Baixar planilha [onClick={exportar}] | EstoquePorEmpresaTela.tsx:62 | r && resumo E disabled={!emprestimos.length && !itens.length} | EstoquePorEmpresaTela.tsx:88 |
| coluna | Dia | EstoquePorEmpresaTela.tsx:66 | r && resumo | EstoquePorEmpresaTela.tsx:126 |
| coluna | Item | EstoquePorEmpresaTela.tsx:66 | r && resumo | EstoquePorEmpresaTela.tsx:126 |
| coluna | Quem usou | EstoquePorEmpresaTela.tsx:66 | r && resumo | EstoquePorEmpresaTela.tsx:126 |
| coluna | De quem era | EstoquePorEmpresaTela.tsx:66 | r && resumo | EstoquePorEmpresaTela.tsx:126 |
| coluna | Quantidade | EstoquePorEmpresaTela.tsx:66 | r && resumo | EstoquePorEmpresaTela.tsx:126 |
| coluna | OP | EstoquePorEmpresaTela.tsx:66 | r && resumo | EstoquePorEmpresaTela.tsx:126 |
| aviso ou selo | <Selo familia="erro" ponto={false}> | EstoquePorEmpresaTela.tsx:72 | r && resumo | EstoquePorEmpresaTela.tsx:132 |
| botão ou clique | Botao: Esconder o que cada uma comprou e usou `Ver o que cada uma comprou e usou (${itens.length} itens)` [on… | EstoquePorEmpresaTela.tsx:82 | r && resumo | EstoquePorEmpresaTela.tsx:94 |
| coluna | Item | EstoquePorEmpresaTela.tsx:86 | r && resumo E verItens | EstoquePorEmpresaTela.tsx:126 |
| coluna | ACN comprou | EstoquePorEmpresaTela.tsx:86 | r && resumo E verItens | EstoquePorEmpresaTela.tsx:143 |
| coluna | DETECH comprou | EstoquePorEmpresaTela.tsx:86 | r && resumo E verItens | EstoquePorEmpresaTela.tsx:143 |
| coluna | ACN usou | EstoquePorEmpresaTela.tsx:86 | r && resumo E verItens | EstoquePorEmpresaTela.tsx:143 |
| coluna | DETECH usou | EstoquePorEmpresaTela.tsx:86 | r && resumo E verItens | EstoquePorEmpresaTela.tsx:143 |
| coluna | Sem dono | EstoquePorEmpresaTela.tsx:86 | r && resumo E verItens | EstoquePorEmpresaTela.tsx:143 |
| aviso ou selo | Mostrando de ; a planilha leva todos. | EstoquePorEmpresaTela.tsx:98 | r && resumo E verItens E itens.length > LIMITE | EstoquePorEmpresaTela.tsx:77 |
| aviso ou selo | Mostrando os primeiros de ; a planilha leva todos. | EstoquePorEmpresaTela.tsx:101 | r && resumo E emprestimos.length > LIMITE | EstoquePorEmpresaTela.tsx:77 |

