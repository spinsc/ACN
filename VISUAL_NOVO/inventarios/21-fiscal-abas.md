# Inventário

Feito sobre `origin/main` 91414c68. Rascunho de `inventario.cjs`: conferir linha por linha, dizer a função em português e preencher o destino.

## src/FiscalArquivoTela.tsx (60)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| mensagem | ok ? 'Chave copiada.' : 'Não foi possível copiar: selecione a chave e copie à mão.' | FiscalArquivoTela.tsx:51 | sempre |  |
| janela ou peça | Janela: bloqueio(s) ao guardar alerta(s) ao guardar Emissão Emitente — ( ) Cliente — ` · ${formatarDocumento(… | FiscalArquivoTela.tsx:54 | sempre |  |
| botão ou clique | Botao: Baixar o XML [onClick={() => baixarTexto(`NFe${n.chave}.xml`, xml.texto)}] | FiscalArquivoTela.tsx:55 | xml.texto |  |
| botão ou clique | Botao: Fechar [onClick={onClose}] | FiscalArquivoTela.tsx:55 | sempre |  |
| aviso ou selo | <Selo familia={FAMILIA_DA_SITUACAO[sit]} ponto={false}> | FiscalArquivoTela.tsx:56 | sempre |  |
| aviso ou selo | bloqueio(s) ao guardar | FiscalArquivoTela.tsx:57 | n.bloqueios > 0 |  |
| aviso ou selo | alerta(s) ao guardar | FiscalArquivoTela.tsx:58 | n.alertas > 0 |  |
| botão ou clique | Botao: "Copiar a chave" [onClick={copiar}] | FiscalArquivoTela.tsx:69 | sempre |  |
| aviso ou selo | 110111 Cancelamento 110110 Carta de correção | FiscalArquivoTela.tsx:73 | dele.length > 0 |  |
| aviso ou selo | <Faixa tom="erro"> | FiscalArquivoTela.tsx:79 | NÃO (!verValores) E NÃO (!xml.lido) E xml.erro |  |
| aviso ou selo | Nenhum achado | FiscalArquivoTela.tsx:80 | NÃO (!verValores) E NÃO (!xml.lido) E NÃO (xml.erro) E !achados!.length |  |
| aviso ou selo | bloqueia Bloqueia Alerta | FiscalArquivoTela.tsx:83 | NÃO (!verValores) E NÃO (!xml.lido) E NÃO (xml.erro) E NÃO (!achados!.length) |  |
| link e endereço | useAbaNoEndereco({ tela: 'fiscal', nivel: 1, pai: 'arquivo' }) | FiscalArquivoTela.tsx:94 | sempre |  |
| impressão ou planilha | baixarPlanilha | FiscalArquivoTela.tsx:148 | sempre |  |
| impressão ou planilha | baixarPlanilha | FiscalArquivoTela.tsx:150 | sempre |  |
| impressão ou planilha | baixarPlanilha | FiscalArquivoTela.tsx:152 | sempre |  |
| aba ou filtro | Chips {[ { id: 'notas', rotulo: 'Notas', contagem: d ? resumo.total : null }, { id: 'numeracao', rotulo: 'Num… | FiscalArquivoTela.tsx:159 | sempre |  |
| aviso ou selo | Não foi possível ler ; . A lista está incompleta e os números abaixo estão errados. O que depende disso apare… | FiscalArquivoTela.tsx:164 | erros.length > 0 |  |
| botão ou clique | Botao: Tentar de novo [onClick={carregar}] | FiscalArquivoTela.tsx:164 | erros.length > 0 |  |
| aviso ou selo | Não foi possível ler as empresas emitentes ( ): a empresa de cada nota aparece pelo CNPJ e a ligação com a OP… | FiscalArquivoTela.tsx:165 | erroEmit |  |
| botão ou clique | Botao: Ir ao Conferidor de XML [onClick={aoIrAoConferidor}] | FiscalArquivoTela.tsx:170 | vazio && visao === 'notas' |  |
| campo | input "Número, cliente, chave, OP…" | FiscalArquivoTela.tsx:183 | NÃO (vazio && visao === 'notas') E visao === 'notas' |  |
| campo | select "Empresa" | FiscalArquivoTela.tsx:184 | NÃO (vazio && visao === 'notas') E visao === 'notas' |  |
| campo | select "Ano" | FiscalArquivoTela.tsx:185 | NÃO (vazio && visao === 'notas') E visao === 'notas' |  |
| campo | select "Série" | FiscalArquivoTela.tsx:186 | NÃO (vazio && visao === 'notas') E visao === 'notas' |  |
| botão ou clique | Botao: Atualizar [onClick={carregar}] | FiscalArquivoTela.tsx:187 | NÃO (vazio && visao === 'notas') E visao === 'notas' E disabled={carregando} |  |
| botão ou clique | Botao: Baixar planilha [onClick={exportarNotas}] | FiscalArquivoTela.tsx:188 | NÃO (vazio && visao === 'notas') E visao === 'notas' E disabled={carregando \|\| !filtradas.length} |  |
| aba ou filtro | Chips {[ { id: 'todas', rotulo: 'Todas' }, { id: 'emitida', rotulo: 'Emitidas' }, { id: 'cancelada', rotulo: … | FiscalArquivoTela.tsx:190 | NÃO (vazio && visao === 'notas') E visao === 'notas' |  |
| aviso ou selo | Mostrando as primeiras de notas. Use a busca ou os filtros; a planilha leva todas. | FiscalArquivoTela.tsx:193 | NÃO (vazio && visao === 'notas') E visao === 'notas' E filtradas.length > LIMITE_NA_TELA |  |
| coluna | Nota | FiscalArquivoTela.tsx:196 | NÃO (vazio && visao === 'notas') E visao === 'notas' |  |
| coluna | Emissão | FiscalArquivoTela.tsx:196 | NÃO (vazio && visao === 'notas') E visao === 'notas' |  |
| coluna | Cliente | FiscalArquivoTela.tsx:196 | NÃO (vazio && visao === 'notas') E visao === 'notas' |  |
| coluna | Valor | FiscalArquivoTela.tsx:196 | NÃO (vazio && visao === 'notas') E visao === 'notas' E verValores |  |
| coluna | Situação | FiscalArquivoTela.tsx:196 | NÃO (vazio && visao === 'notas') E visao === 'notas' |  |
| coluna | OP | FiscalArquivoTela.tsx:196 | NÃO (vazio && visao === 'notas') E visao === 'notas' |  |
| coluna | Conferência | FiscalArquivoTela.tsx:196 | NÃO (vazio && visao === 'notas') E visao === 'notas' |  |
| coluna | Ações | FiscalArquivoTela.tsx:196 | NÃO (vazio && visao === 'notas') E visao === 'notas' |  |
| aviso ou selo | <Selo familia={FAMILIA_DA_SITUACAO[l.sit]} ponto={false}> | FiscalArquivoTela.tsx:204 | NÃO (vazio && visao === 'notas') E visao === 'notas' |  |
| aviso ou selo | bloqueio(s) | FiscalArquivoTela.tsx:206 | NÃO (vazio && visao === 'notas') E visao === 'notas' E l.n.bloqueios > 0 |  |
| aviso ou selo | alerta(s) | FiscalArquivoTela.tsx:206 | NÃO (vazio && visao === 'notas') E visao === 'notas' E l.n.alertas > 0 |  |
| aviso ou selo | Nenhum | FiscalArquivoTela.tsx:206 | NÃO (vazio && visao === 'notas') E visao === 'notas' E !l.n.bloqueios && !l.n.alertas |  |
| botão ou clique | Botao: Abrir [onClick={() => setAberta(l)}] | FiscalArquivoTela.tsx:207 | NÃO (vazio && visao === 'notas') E visao === 'notas' |  |
| botão ou clique | Botao: Baixar planilha [onClick={exportarNumeracao}] | FiscalArquivoTela.tsx:220 | NÃO (vazio && visao === 'notas') E visao === 'numeracao' E disabled={!grupos.length} |  |
| coluna | Empresa | FiscalArquivoTela.tsx:223 | NÃO (vazio && visao === 'notas') E visao === 'numeracao' |  |
| coluna | Série | FiscalArquivoTela.tsx:223 | NÃO (vazio && visao === 'notas') E visao === 'numeracao' |  |
| coluna | Guardadas | FiscalArquivoTela.tsx:223 | NÃO (vazio && visao === 'notas') E visao === 'numeracao' |  |
| coluna | Primeiro → último | FiscalArquivoTela.tsx:223 | NÃO (vazio && visao === 'notas') E visao === 'numeracao' |  |
| coluna | Inutilizadas | FiscalArquivoTela.tsx:223 | NÃO (vazio && visao === 'notas') E visao === 'numeracao' |  |
| coluna | Faltam | FiscalArquivoTela.tsx:223 | NÃO (vazio && visao === 'notas') E visao === 'numeracao' |  |
| coluna | Repetidas | FiscalArquivoTela.tsx:223 | NÃO (vazio && visao === 'notas') E visao === 'numeracao' |  |
| aviso ou selo | número(s) | FiscalArquivoTela.tsx:232 | NÃO (vazio && visao === 'notas') E visao === 'numeracao' E g.faltam.length |  |
| aviso ou selo | Nenhum | FiscalArquivoTela.tsx:232 | NÃO (vazio && visao === 'notas') E visao === 'numeracao' E NÃO (g.faltam.length) |  |
| aviso ou selo | número(s) | FiscalArquivoTela.tsx:233 | NÃO (vazio && visao === 'notas') E visao === 'numeracao' E g.repetidas.length |  |
| botão ou clique | Botao: Baixar planilha [onClick={exportarSemXml}] | FiscalArquivoTela.tsx:246 | NÃO (vazio && visao === 'notas') E visao === 'sem_xml' E disabled={!semXml.length} |  |
| botão ou clique | Botao: Ir ao Conferidor de XML [onClick={aoIrAoConferidor}] | FiscalArquivoTela.tsx:246 | NÃO (vazio && visao === 'notas') E visao === 'sem_xml' E aoIrAoConferidor |  |
| aviso ou selo | Mostrando as primeiras de . A planilha leva todas. | FiscalArquivoTela.tsx:247 | NÃO (vazio && visao === 'notas') E visao === 'sem_xml' E semXml.length > LIMITE_NA_TELA |  |
| coluna | OP | FiscalArquivoTela.tsx:250 | NÃO (vazio && visao === 'notas') E visao === 'sem_xml' |  |
| coluna | Empresa que faturou | FiscalArquivoTela.tsx:250 | NÃO (vazio && visao === 'notas') E visao === 'sem_xml' |  |
| coluna | Nota digitada | FiscalArquivoTela.tsx:250 | NÃO (vazio && visao === 'notas') E visao === 'sem_xml' |  |
| janela ou peça | NotaModal: [onClose={() => setAberta(null)}] | FiscalArquivoTela.tsx:261 | aberta |  |

## src/FiscalVeiculosTela.tsx (71)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| link e endereço | useFiltroNoEndereco({ tela, aba: 'veiculos', chave: 'visao', padrao: 'veiculos', validar: v => VISOES.some(x … | FiscalVeiculosTela.tsx:34 | sempre |  |
| link e endereço | useFiltroNoEndereco({ tela, aba: 'veiculos', chave: 'mostrar', padrao: 'faltam', validar: mostrarValido }) | FiscalVeiculosTela.tsx:35 | sempre |  |
| link e endereço | useFiltroNoEndereco({ tela, aba: 'veiculos', chave: 'empresa', padrao: 'todas', validar: filtroDeEmpresaValid… | FiscalVeiculosTela.tsx:36 | sempre |  |
| link e endereço | useFiltroNoEndereco({ tela, aba: 'veiculos', chave: 'natureza', padrao: 'todas', validar: v => NATUREZAS.some… | FiscalVeiculosTela.tsx:37 | sempre |  |
| mensagem | r.erro | FiscalVeiculosTela.tsx:59 | se !r.ok |  |
| mensagem | dito | FiscalVeiculosTela.tsx:60 | sempre |  |
| pergunta | pergunta + '\n\nEscreva o motivo:' | FiscalVeiculosTela.tsx:65 | sempre |  |
| mensagem | recusa | FiscalVeiculosTela.tsx:68 | se recusa |  |
| mensagem | r.erro | FiscalVeiculosTela.tsx:70 | se !r.ok |  |
| pergunta | `OP ${o.op.opl}: a concessionária não enviou nota de remessa?\n\nEscreva o que aconteceu:` | FiscalVeiculosTela.tsx:74 | sempre |  |
| mensagem | recusa | FiscalVeiculosTela.tsx:77 | se recusa |  |
| item de menu | 'Informar o retorno' | FiscalVeiculosTela.tsx:82 | oculto=!!l.retorno \|\| l.situacao === 'remessa_cancelada' |  |
| item de menu | 'Tirar o retorno digitado' | FiscalVeiculosTela.tsx:83 | oculto=!l.retorno?.manual |  |
| item de menu | 'Ligar a uma OP' | FiscalVeiculosTela.tsx:84 | oculto=!!l.vinculoId |  |
| item de menu | 'Desfazer a ligação à OP' | FiscalVeiculosTela.tsx:85 | oculto=!l.vinculoId |  |
| item de menu | 'Tirar o anexo do controle' | FiscalVeiculosTela.tsx:86 | oculto=l.origem !== 'anexo' |  |
| impressão ou planilha | baixarPlanilha | FiscalVeiculosTela.tsx:90 | sempre |  |
| botão ou clique | button: — [onClick={() => { setVisao('veiculos'); setMostrar(destino); }}] | FiscalVeiculosTela.tsx:98 | sempre |  |
| botão ou clique | button: [onClick={() => abrirOpPeloEndereco(opl)}] | FiscalVeiculosTela.tsx:102 | sempre |  |
| link e endereço | abrirOpPeloEndereco(opl) | FiscalVeiculosTela.tsx:102 | sempre |  |
| aviso ou selo | Não foi possível ler o controle dos veículos: | FiscalVeiculosTela.tsx:107 | erro |  |
| botão ou clique | Botao: Tentar de novo [onClick={() => void ler()}] | FiscalVeiculosTela.tsx:107 | erro |  |
| aba ou filtro | Chips {VISOES.map(v => ({ ...v, contagem: v.id === 'sem_nota' && semNotaAbertas ? semNotaAbertas : null }))} | FiscalVeiculosTela.tsx:114 | sempre |  |
| campo | input "Buscar chassi, OP, cliente ou nota" | FiscalVeiculosTela.tsx:116 | sempre |  |
| aba ou filtro | Chips {[...OPCOES_DO_FILTRO_DE_EMPRESA]} | FiscalVeiculosTela.tsx:117 | sempre |  |
| campo | select "Tipo de remessa" | FiscalVeiculosTela.tsx:118 | visao !== 'sem_nota' |  |
| botão ou clique | Botao: Lendo… Atualizar [onClick={() => void ler()}] | FiscalVeiculosTela.tsx:119 | disabled={lendo} |  |
| botão ou clique | Botao: Planilha [onClick={() => void planilha()}] | FiscalVeiculosTela.tsx:120 | disabled={!lido} |  |
| aba ou filtro | Chips {MOSTRAR_VEICULOS.map(m => ({ ...m, contagem: m.id === 'urgentes' && resumo.urgentes ? resumo.urgentes … | FiscalVeiculosTela.tsx:125 | visao === 'veiculos' |  |
| coluna | Situação | FiscalVeiculosTela.tsx:128 | visao === 'veiculos' |  |
| coluna | Chassi | FiscalVeiculosTela.tsx:128 | visao === 'veiculos' |  |
| coluna | Nota de remessa | FiscalVeiculosTela.tsx:128 | visao === 'veiculos' |  |
| coluna | Concessionária | FiscalVeiculosTela.tsx:128 | visao === 'veiculos' |  |
| coluna | OP | FiscalVeiculosTela.tsx:128 | visao === 'veiculos' |  |
| coluna | Nota de retorno | FiscalVeiculosTela.tsx:128 | visao === 'veiculos' |  |
| coluna | Nota de venda | FiscalVeiculosTela.tsx:128 | visao === 'veiculos' |  |
| coluna | Ações | FiscalVeiculosTela.tsx:128 | visao === 'veiculos' |  |
| aviso ou selo | <Selo familia={FAMILIA[l.situacao]}> | FiscalVeiculosTela.tsx:132 | visao === 'veiculos' |  |
| link | ver arquivo | FiscalVeiculosTela.tsx:137 | visao === 'veiculos' E l.arquivo |  |
| aviso ou selo | Sem OP | FiscalVeiculosTela.tsx:140 | visao === 'veiculos' E NÃO (l.op) |  |
| menu | menu ⋯ | FiscalVeiculosTela.tsx:143 | visao === 'veiculos' |  |
| coluna | OP | FiscalVeiculosTela.tsx:158 | visao === 'sem_nota' |  |
| coluna | Cliente | FiscalVeiculosTela.tsx:158 | visao === 'sem_nota' |  |
| coluna | Chassi | FiscalVeiculosTela.tsx:158 | visao === 'sem_nota' |  |
| coluna | Etapa | FiscalVeiculosTela.tsx:158 | visao === 'sem_nota' |  |
| coluna | Anotação | FiscalVeiculosTela.tsx:158 | visao === 'sem_nota' |  |
| coluna | Ações | FiscalVeiculosTela.tsx:158 | visao === 'sem_nota' |  |
| aviso ou selo | Chassi incompleto | FiscalVeiculosTela.tsx:163 | visao === 'sem_nota' E o.chassiRuim |  |
| botão ou clique | Botao: Desfazer [onClick={() => void tirar(o.semNotaId, `Desfazer a anotação de que …] | FiscalVeiculosTela.tsx:167 | visao === 'sem_nota' E o.semNotaId |  |
| botão ou clique | Botao: Não veio nota [onClick={() => void naoVeioNota(o)}] | FiscalVeiculosTela.tsx:168 | visao === 'sem_nota' E NÃO (o.semNotaId) |  |
| coluna | Concessionária | FiscalVeiculosTela.tsx:181 | visao === 'concessionarias' |  |
| coluna | Carros com remessa | FiscalVeiculosTela.tsx:181 | visao === 'concessionarias' |  |
| coluna | Com retorno | FiscalVeiculosTela.tsx:181 | visao === 'concessionarias' |  |
| coluna | Falta o retorno | FiscalVeiculosTela.tsx:181 | visao === 'concessionarias' |  |
| coluna | Saiu sem retorno | FiscalVeiculosTela.tsx:181 | visao === 'concessionarias' |  |
| aviso ou selo | <Selo familia="erro" ponto={false}> | FiscalVeiculosTela.tsx:186 | visao === 'concessionarias' E g.urgentes |  |
| janela ou peça | ModalDoRetorno: [onClose={() => setRetornoDe(null)}] | FiscalVeiculosTela.tsx:195 | retornoDe |  |
| janela ou peça | ModalDeLigar: [onClose={() => setLigarDe(null)}] | FiscalVeiculosTela.tsx:198 | ligarDe |  |
| janela ou peça | Janela: Remessa nº — de concessionária . Número da nota de retorno Dia da nota Empresa que emitiu Escolha… [o… | FiscalVeiculosTela.tsx:221 | sempre |  |
| botão ou clique | Botao: Cancelar [onClick={onClose}] | FiscalVeiculosTela.tsx:222 | sempre |  |
| botão ou clique | Botao: Salvando… Salvar [onClick={() => void salvar()}] | FiscalVeiculosTela.tsx:222 | disabled={ocupado} |  |
| aviso ou selo | <Faixa tom="erro"> | FiscalVeiculosTela.tsx:224 | erro |  |
| campo | input {numero} | FiscalVeiculosTela.tsx:225 | sempre |  |
| campo | input {dia} | FiscalVeiculosTela.tsx:226 | sempre |  |
| campo | select {empresa} | FiscalVeiculosTela.tsx:228 | sempre |  |
| janela ou peça | Janela: Procure pelo número da OP, pelo cliente ou pelo chassi (3 letras ou mais). O chassi da nota está inco… | FiscalVeiculosTela.tsx:251 | sempre |  |
| botão ou clique | Botao: Fechar [onClick={onClose}] | FiscalVeiculosTela.tsx:251 | sempre |  |
| aviso ou selo | Não foi possível procurar a OP: | FiscalVeiculosTela.tsx:253 | !procurando && achado?.erro |  |
| campo | input "Buscar OP, cliente ou chassi" | FiscalVeiculosTela.tsx:254 | sempre |  |
| botão ou clique | Botao: Ligar [onClick={() => void escolher(o.id)}] | FiscalVeiculosTela.tsx:259 | disabled={ocupado} |  |
| pergunta | o.id | FiscalVeiculosTela.tsx:259 | sempre |  |

## src/FiscalCadastrosTela.tsx (160)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| janela | "modal-overlay" | FiscalCadastrosTela.tsx:52 | sempre |  |
| botão ou clique | Botao: "Fechar" [onClick={onClose}] | FiscalCadastrosTela.tsx:54 | sempre |  |
| janela ou peça | Janela: O certificado digital (A1) e a senha dele não se cadastram aqui : vão direto ao serviço de emissão, e… | FiscalCadastrosTela.tsx:79 | sempre |  |
| botão ou clique | Botao: Cancelar [onClick={onClose}] | FiscalCadastrosTela.tsx:80 | sempre |  |
| botão ou clique | Botao: Salvando… Salvar [onClick={salvar}] | FiscalCadastrosTela.tsx:80 | disabled={ocupado} |  |
| aviso ou selo | O certificado digital (A1) e a senha dele não se cadastram aqui : vão direto ao serviço de emissão, entregues… | FiscalCadastrosTela.tsx:81 | sempre |  |
| campo | input "em-razao" | FiscalCadastrosTela.tsx:83 | sempre |  |
| campo | input "em-fant" | FiscalCadastrosTela.tsx:84 | sempre |  |
| campo | input "00.000.000/0000-00" | FiscalCadastrosTela.tsx:85 | sempre |  |
| campo | select "em-crt" | FiscalCadastrosTela.tsx:87 | sempre |  |
| campo | input "em-ie" | FiscalCadastrosTela.tsx:88 | sempre |  |
| campo | input "em-im" | FiscalCadastrosTela.tsx:89 | sempre |  |
| campo | input "em-cnae" | FiscalCadastrosTela.tsx:90 | sempre |  |
| campo | CampoCep "em-cep" | FiscalCadastrosTela.tsx:91 | sempre |  |
| campo | input "em-rua" | FiscalCadastrosTela.tsx:93 | sempre |  |
| campo | input "em-num" | FiscalCadastrosTela.tsx:94 | sempre |  |
| campo | input "em-comp" | FiscalCadastrosTela.tsx:95 | sempre |  |
| campo | input "em-bai" | FiscalCadastrosTela.tsx:96 | sempre |  |
| campo | input "em-cid" | FiscalCadastrosTela.tsx:97 | sempre |  |
| campo | select "em-uf" | FiscalCadastrosTela.tsx:98 | sempre |  |
| campo | input "em-ibge" | FiscalCadastrosTela.tsx:99 | sempre |  |
| campo | CampoTelefone "em-tel" | FiscalCadastrosTela.tsx:100 | sempre |  |
| campo | input "em-mail" | FiscalCadastrosTela.tsx:101 | sempre |  |
| campo | input "em-serie" | FiscalCadastrosTela.tsx:102 | sempre |  |
| campo | input "em-serie-n" | FiscalCadastrosTela.tsx:103 | sempre |  |
| campo | input "em-serie-s" | FiscalCadastrosTela.tsx:104 | sempre |  |
| campo | textarea "em-obs" | FiscalCadastrosTela.tsx:105 | sempre |  |
| aviso ou selo | <Faixa tom="erro"> | FiscalCadastrosTela.tsx:107 | erro |  |
| aviso ou selo | Não foi possível ler as empresas ( ). | FiscalCadastrosTela.tsx:121 | dados.erro |  |
| coluna | Empresa | FiscalCadastrosTela.tsx:124 | sempre |  |
| coluna | CNPJ | FiscalCadastrosTela.tsx:124 | sempre |  |
| coluna | Regime | FiscalCadastrosTela.tsx:124 | sempre |  |
| coluna | Série da NF-e | FiscalCadastrosTela.tsx:124 | sempre |  |
| coluna | Cadastro | FiscalCadastrosTela.tsx:124 | sempre |  |
| coluna | Ações | FiscalCadastrosTela.tsx:124 | podeEditar |  |
| aviso ou selo | Faltam | FiscalCadastrosTela.tsx:134 | falta.length |  |
| aviso ou selo | Completo | FiscalCadastrosTela.tsx:134 | NÃO (falta.length) |  |
| botão ou clique | Botao: {`Editar ${e.codigo}`} [onClick={() => setModal(e)}] | FiscalCadastrosTela.tsx:136 | podeEditar |  |
| janela ou peça | ModalEmitente: [onClose={() => setModal(null)}] | FiscalCadastrosTela.tsx:145 | modal |  |
| janela ou peça | Janela: UF [onClose={onClose}] | FiscalCadastrosTela.tsx:167 | sempre |  |
| botão ou clique | Botao: Cancelar [onClick={onClose}] | FiscalCadastrosTela.tsx:168 | sempre |  |
| botão ou clique | Botao: Salvando… Salvar Cadastrar [onClick={salvar}] | FiscalCadastrosTela.tsx:168 | disabled={ocupado} |  |
| campo | input "tr-nome" | FiscalCadastrosTela.tsx:170 | sempre |  |
| campo | input "tr-razao" | FiscalCadastrosTela.tsx:171 | sempre |  |
| campo | input "00.000.000/0000-00" | FiscalCadastrosTela.tsx:172 | sempre |  |
| campo | input "tr-ie" | FiscalCadastrosTela.tsx:173 | sempre |  |
| campo | input "tr-rntrc" | FiscalCadastrosTela.tsx:174 | sempre |  |
| campo | CampoCep "tr-cep" | FiscalCadastrosTela.tsx:175 | sempre |  |
| campo | input "tr-rua" | FiscalCadastrosTela.tsx:177 | sempre |  |
| campo | input "tr-num" | FiscalCadastrosTela.tsx:178 | sempre |  |
| campo | input "tr-comp" | FiscalCadastrosTela.tsx:179 | sempre |  |
| campo | input "tr-bai" | FiscalCadastrosTela.tsx:180 | sempre |  |
| campo | input "tr-cid" | FiscalCadastrosTela.tsx:181 | sempre |  |
| campo | select "tr-uf" | FiscalCadastrosTela.tsx:182 | sempre |  |
| campo | CampoTelefone "tr-tel" | FiscalCadastrosTela.tsx:183 | sempre |  |
| campo | input "tr-mail" | FiscalCadastrosTela.tsx:184 | sempre |  |
| campo | textarea "tr-obs" | FiscalCadastrosTela.tsx:185 | sempre |  |
| aviso ou selo | <Faixa tom="erro"> | FiscalCadastrosTela.tsx:187 | erro |  |
| pergunta | `Desativar a transportadora "${t.nome}"?\n\nEla deixa de aparecer para escolher em notas novas. Nada é apagad… | FiscalCadastrosTela.tsx:206 | !ativo |  |
| botão ou clique | Botao: Cadastrar transportadora [onClick={() => setModal({})}] | FiscalCadastrosTela.tsx:216 | podeEditar |  |
| campo | input "Nome, CNPJ, cidade…" | FiscalCadastrosTela.tsx:219 | sempre |  |
| aba ou filtro | Chips {[{ id: 'ativos', rotulo: 'Ativas' }, { id: 'inativos', rotulo: 'Inativas' }, { id: 'todos', rotulo: 'T… | FiscalCadastrosTela.tsx:220 | sempre |  |
| aviso ou selo | Não foi possível ler as transportadoras ( ). A lista pode estar incompleta. | FiscalCadastrosTela.tsx:224 | dados.erro |  |
| aviso ou selo | <Faixa tom="erro"> | FiscalCadastrosTela.tsx:225 | aviso |  |
| coluna | Transportadora | FiscalCadastrosTela.tsx:228 | sempre |  |
| coluna | CNPJ / CPF | FiscalCadastrosTela.tsx:228 | sempre |  |
| coluna | Inscrição estadual | FiscalCadastrosTela.tsx:228 | sempre |  |
| coluna | Cidade | FiscalCadastrosTela.tsx:228 | sempre |  |
| coluna | Contato | FiscalCadastrosTela.tsx:228 | sempre |  |
| coluna | Ações | FiscalCadastrosTela.tsx:228 | podeEditar |  |
| aviso ou selo | Inativa | FiscalCadastrosTela.tsx:232 | !t.ativo |  |
| aviso ou selo | Sem CNPJ | FiscalCadastrosTela.tsx:233 | sempre |  |
| botão ou clique | Botao: {`Editar ${t.nome}`} [onClick={() => setModal({ t })}] | FiscalCadastrosTela.tsx:238 | podeEditar |  |
| botão ou clique | Botao: {`Desativar ${t.nome}`} [onClick={() => mudarAtivo(t, false)}] | FiscalCadastrosTela.tsx:239 | podeEditar E t.ativo |  |
| botão ou clique | Botao: {`Reativar ${t.nome}`} [onClick={() => mudarAtivo(t, true)}] | FiscalCadastrosTela.tsx:240 | podeEditar E NÃO (t.ativo) |  |
| janela ou peça | ModalTransportadora: [onClose={() => setModal(null)}] | FiscalCadastrosTela.tsx:249 | modal |  |
| impressão ou planilha | baixarPlanilha | FiscalCadastrosTela.tsx:282 | sempre |  |
| aviso ou selo | Não foi possível ler os clientes os dados fiscais ( ). Os números abaixo estão errados: tudo apareceria como … | FiscalCadastrosTela.tsx:289 | d.erro |  |
| botão ou clique | Botao: Tentar de novo [onClick={carregar}] | FiscalCadastrosTela.tsx:289 | d.erro |  |
| campo | input "Nome, CNPJ/CPF, cidade…" | FiscalCadastrosTela.tsx:295 | sempre |  |
| campo | select "Filtrar pelo que falta" | FiscalCadastrosTela.tsx:296 | sempre |  |
| aba ou filtro | Chips {[{ id: '', rotulo: 'PF e PJ' }, { id: 'PJ', rotulo: 'PJ' }, { id: 'PF', rotulo: 'PF' }]} | FiscalCadastrosTela.tsx:297 | sempre |  |
| aba ou filtro | Chips {[{ id: 'sim', rotulo: 'Só com pendência' }, { id: 'nao', rotulo: 'Todos' }]} | FiscalCadastrosTela.tsx:298 | sempre |  |
| botão ou clique | Botao: Atualizar [onClick={carregar}] | FiscalCadastrosTela.tsx:299 | disabled={carregando} |  |
| botão ou clique | Botao: Baixar planilha [onClick={exportar}] | FiscalCadastrosTela.tsx:300 | disabled={carregando \|\| !filtradas.length} |  |
| aviso ou selo | Mostrando os primeiros de clientes. Use a busca ou os filtros; a planilha leva todos. | FiscalCadastrosTela.tsx:302 | filtradas.length > LIMITE_NA_TELA |  |
| coluna | Cliente | FiscalCadastrosTela.tsx:305 | sempre |  |
| coluna | Tipo | FiscalCadastrosTela.tsx:305 | sempre |  |
| coluna | Cidade | FiscalCadastrosTela.tsx:305 | sempre |  |
| coluna | O que falta | FiscalCadastrosTela.tsx:305 | sempre |  |
| coluna | Ações | FiscalCadastrosTela.tsx:305 | sempre |  |
| aviso ou selo | <Selo familia={c.tipo === 'PJ' ? 'info' : 'ok'} ponto={false}> | FiscalCadastrosTela.tsx:310 | sempre |  |
| aviso ou selo | <Selo key={f} familia="atencao" ponto={false}> | FiscalCadastrosTela.tsx:312 | falta.length |  |
| aviso ou selo | Completo | FiscalCadastrosTela.tsx:312 | NÃO (falta.length) |  |
| botão ou clique | Botao: Preencher Ver [onClick={() => setAberto(c)}] | FiscalCadastrosTela.tsx:313 | sempre |  |
| janela ou peça | Janela: / · . O endereço, o telefone e o resto do cadastro se corrigem em Clientes. [onClose={() => { setAber… | FiscalCadastrosTela.tsx:321 | aberto |  |
| botão ou clique | Botao: Fechar [onClick={() => { setAberto(null); carregar(); }}] | FiscalCadastrosTela.tsx:322 | aberto |  |
| pergunta | `Aplicar "${descricao}" a ${marcados.size} ${marcados.size === 1 ? 'item' : 'itens'}?\n\nSó esse campo muda: … | FiscalCadastrosTela.tsx:367 | sempre |  |
| impressão ou planilha | baixarPlanilha | FiscalCadastrosTela.tsx:378 | sempre |  |
| aviso ou selo | Não foi possível ler os itens os dados fiscais ( ). Os números abaixo estão errados: tudo apareceria como "fa… | FiscalCadastrosTela.tsx:385 | d.erro |  |
| botão ou clique | Botao: Tentar de novo [onClick={carregar}] | FiscalCadastrosTela.tsx:385 | d.erro |  |
| campo | input "Nome, código, NCM…" | FiscalCadastrosTela.tsx:391 | sempre |  |
| campo | select "Filtrar pelo que falta" | FiscalCadastrosTela.tsx:392 | sempre |  |
| aba ou filtro | Chips {[{ id: 'sim', rotulo: 'Só com pendência' }, { id: 'nao', rotulo: 'Todos' }]} | FiscalCadastrosTela.tsx:393 | sempre |  |
| botão ou clique | Botao: Atualizar [onClick={carregar}] | FiscalCadastrosTela.tsx:394 | disabled={carregando} |  |
| botão ou clique | Botao: Baixar planilha [onClick={exportar}] | FiscalCadastrosTela.tsx:395 | disabled={carregando \|\| !filtradas.length} |  |
| botão ou clique | Botao: Marcar os da lista [onClick={marcarFiltrados}] | FiscalCadastrosTela.tsx:400 | podeEditar E disabled={!filtradas.length} |  |
| botão ou clique | Botao: Limpar [onClick={() => setMarcados(new Set())}] | FiscalCadastrosTela.tsx:401 | podeEditar E disabled={!marcados.size} |  |
| campo | select "Origem a aplicar" | FiscalCadastrosTela.tsx:402 | podeEditar |  |
| botão ou clique | Botao: Aplicar origem [onClick={() => aplicar({ origem_fiscal: Number(origemLote) }, `Orig…] | FiscalCadastrosTela.tsx:403 | podeEditar E disabled={!marcados.size \|\| aplicando} |  |
| botão ou clique | Botao: Não é monofásico [onClick={() => aplicar({ monofasico: false }, 'Não é monofásico')}] | FiscalCadastrosTela.tsx:404 | podeEditar E disabled={!marcados.size \|\| aplicando} |  |
| botão ou clique | Botao: É monofásico [onClick={() => aplicar({ monofasico: true }, 'É monofásico')}] | FiscalCadastrosTela.tsx:405 | podeEditar E disabled={!marcados.size \|\| aplicando} |  |
| botão ou clique | Botao: CEST não se aplica [onClick={() => aplicar({ cest_nao_se_aplica: true }, 'CEST não se a…] | FiscalCadastrosTela.tsx:406 | podeEditar E disabled={!marcados.size \|\| aplicando} |  |
| aviso ou selo | <Faixa tom={aviso.tom}> | FiscalCadastrosTela.tsx:409 | aviso |  |
| aviso ou selo | Mostrando os primeiros de itens. "Marcar os da lista" marca todos, não só os da tela; a planilha também leva … | FiscalCadastrosTela.tsx:410 | filtradas.length > LIMITE_NA_TELA |  |
| coluna | (sem texto) | FiscalCadastrosTela.tsx:413 | podeEditar |  |
| coluna | Código | FiscalCadastrosTela.tsx:413 | sempre |  |
| coluna | Item | FiscalCadastrosTela.tsx:413 | sempre |  |
| coluna | NCM | FiscalCadastrosTela.tsx:413 | sempre |  |
| coluna | O que falta | FiscalCadastrosTela.tsx:413 | sempre |  |
| coluna | Ações | FiscalCadastrosTela.tsx:413 | sempre |  |
| campo | input {`Marcar ${it.nome}`} | FiscalCadastrosTela.tsx:417 | podeEditar |  |
| aviso ou selo | Sem NCM | FiscalCadastrosTela.tsx:420 | NÃO (it.ncm) |  |
| aviso ou selo | <Selo key={f} familia="atencao" ponto={false}> | FiscalCadastrosTela.tsx:421 | falta.length |  |
| aviso ou selo | Completo | FiscalCadastrosTela.tsx:421 | NÃO (falta.length) |  |
| botão ou clique | Botao: Preencher Ver [onClick={() => setAberto(it)}] | FiscalCadastrosTela.tsx:422 | sempre |  |
| janela ou peça | Janela: `NCM ${formatarNcm(aberto.ncm)}` sem NCM · . O NCM e o IPI (%) se corrigem no Cadastro de itens. [onC… | FiscalCadastrosTela.tsx:430 | aberto |  |
| botão ou clique | Botao: Fechar [onClick={() => { setAberto(null); carregar(); }}] | FiscalCadastrosTela.tsx:431 | aberto |  |
| pergunta | `Ligar ${n === 1 ? 'a OP' : `as ${n} OPs`} do cliente "${g.nome}" ao cadastro "${cliente.nome}"${cliente.docu… | FiscalCadastrosTela.tsx:474 | sempre |  |
| pergunta | `Ligar ${resumo.opsComSugestao} OPs (${lista.length} ${lista.length === 1 ? 'cliente' : 'clientes'}) ao cadas… | FiscalCadastrosTela.tsx:486 | sempre |  |
| impressão ou planilha | baixarPlanilha | FiscalCadastrosTela.tsx:501 | sempre |  |
| aviso ou selo | documento achado pelo CPF/CNPJ nome idêntico | FiscalCadastrosTela.tsx:506 | g.sugestao.situacao === 'achado' |  |
| aviso ou selo | Mais de um cadastro: escolha | FiscalCadastrosTela.tsx:507 | NÃO (g.sugestao.situacao === 'achado') E g.sugestao.situacao === 'ambiguo' |  |
| aviso ou selo | OP sem nome de cliente | FiscalCadastrosTela.tsx:508 | NÃO (g.sugestao.situacao === 'achado') E NÃO (g.sugestao.situacao === 'ambiguo') E g.sugestao.situacao === 'sem_nome' |  |
| aviso ou selo | Não achei no cadastro | FiscalCadastrosTela.tsx:509 | NÃO (g.sugestao.situacao === 'achado') E NÃO (g.sugestao.situacao === 'ambiguo') E NÃO (g.sugestao.situacao === 'sem_nome') |  |
| aviso ou selo | Não foi possível ler as OPs ou os clientes ( ). A lista abaixo está incompleta. | FiscalCadastrosTela.tsx:514 | d.erro |  |
| botão ou clique | Botao: Tentar de novo [onClick={carregar}] | FiscalCadastrosTela.tsx:514 | d.erro |  |
| campo | input "Cliente, número da OP…" | FiscalCadastrosTela.tsx:520 | sempre |  |
| aba ou filtro | Chips {[{ id: 'todos', rotulo: 'Todos' }, { id: 'com', rotulo: 'Com cadastro achado' }, { id: 'sem', rotulo: … | FiscalCadastrosTela.tsx:521 | sempre |  |
| botão ou clique | Botao: Atualizar [onClick={carregar}] | FiscalCadastrosTela.tsx:522 | disabled={carregando \|\| gravando} |  |
| botão ou clique | Botao: Baixar planilha [onClick={exportar}] | FiscalCadastrosTela.tsx:523 | disabled={carregando \|\| !filtrados.length} |  |
| botão ou clique | Botao: Ligando… `Ligar as ${resumo.opsComSugestao} OPs que o cadastro achou` [onClick={ligarOsAchados}] | FiscalCadastrosTela.tsx:528 | podeEditar E disabled={!resumo.nomesComSugestao \|\| gravando} |  |
| aviso ou selo | <Faixa tom={aviso.tom}> | FiscalCadastrosTela.tsx:531 | aviso |  |
| aviso ou selo | Mostrando os primeiros de clientes. Use a busca ou os filtros; a planilha leva todos. | FiscalCadastrosTela.tsx:532 | filtrados.length > LIMITE_NA_TELA |  |
| coluna | Cliente escrito na OP | FiscalCadastrosTela.tsx:535 | sempre |  |
| coluna | OPs | FiscalCadastrosTela.tsx:535 | sempre |  |
| coluna | Cadastro | FiscalCadastrosTela.tsx:535 | sempre |  |
| coluna | Ações | FiscalCadastrosTela.tsx:535 | sempre |  |
| botão ou clique | Botao: Ligar [onClick={() => ligar(g, g.sugestao.cliente!)}] | FiscalCadastrosTela.tsx:543 | podeEditar && g.sugestao.situacao === 'achado' E disabled={gravando} |  |
| botão ou clique | Botao: achado Outro cliente… Escolher o cliente… [onClick={() => { setBuscaCadastro(''); setEscolhendo(g); }}] | FiscalCadastrosTela.tsx:544 | podeEditar && g.chave E disabled={gravando} |  |
| janela ou peça | Janela: A OP `As ${escolhendo.ops.length} OPs` , e outras passam a usar o cadastro que você escolher. Cliente… | FiscalCadastrosTela.tsx:553 | escolhendo |  |
| botão ou clique | Botao: Cancelar [onClick={() => setEscolhendo(null)}] | FiscalCadastrosTela.tsx:554 | escolhendo |  |
| campo | input {`Buscar no cadastro (começa por "${escolhendo.nome}")`} | FiscalCadastrosTela.tsx:556 | escolhendo |  |
| coluna | Cliente | FiscalCadastrosTela.tsx:559 | escolhendo |  |
| coluna | CPF/CNPJ | FiscalCadastrosTela.tsx:559 | escolhendo |  |
| coluna | Cidade | FiscalCadastrosTela.tsx:559 | escolhendo |  |
| coluna | Ações | FiscalCadastrosTela.tsx:559 | escolhendo |  |
| botão ou clique | Botao: Ligar a este [onClick={() => ligar(escolhendo, c)}] | FiscalCadastrosTela.tsx:566 | escolhendo E disabled={gravando} |  |
| link e endereço | useAbaNoEndereco({ tela: 'fiscal', nivel: 1, pai: 'cadastros' }) | FiscalCadastrosTela.tsx:581 | sempre |  |
| aba ou filtro | Chips {[ { id: 'empresas', rotulo: 'Empresas emitentes' }, { id: 'transportadoras', rotulo: 'Transportadoras'… | FiscalCadastrosTela.tsx:586 | sempre |  |

## src/FiscalRegrasTela.tsx (70)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| janela | "modal-overlay" | FiscalRegrasTela.tsx:34 | sempre |  |
| botão ou clique | Botao: "Fechar" [onClick={onClose}] | FiscalRegrasTela.tsx:36 | sempre |  |
| janela ou peça | Janela: Escreva a situação (o que for deixado em branco vale para qualquer caso) e o que o sistema deve manda… | FiscalRegrasTela.tsx:60 | sempre |  |
| botão ou clique | Botao: Salvando… Salvar regra [onClick={salvar}] | FiscalRegrasTela.tsx:62 | disabled={ocupado} |  |
| botão ou clique | Botao: Cancelar [onClick={onClose}] | FiscalRegrasTela.tsx:63 | sempre |  |
| aviso ou selo | <Faixa tom="erro"> | FiscalRegrasTela.tsx:66 | erro |  |
| campo | input "Ex.: Venda de mercadoria dentro do estado" | FiscalRegrasTela.tsx:69 | sempre |  |
| campo | select "rg-emit" | FiscalRegrasTela.tsx:74 | sempre |  |
| campo | select "rg-op" | FiscalRegrasTela.tsx:77 | sempre |  |
| campo | select "rg-dest" | FiscalRegrasTela.tsx:80 | sempre |  |
| campo | select "rg-org" | FiscalRegrasTela.tsx:83 | sempre |  |
| campo | select "rg-ie" | FiscalRegrasTela.tsx:86 | sempre |  |
| campo | input "Qualquer NCM" | FiscalRegrasTela.tsx:88 | sempre |  |
| campo | select "rg-orig" | FiscalRegrasTela.tsx:90 | sempre |  |
| campo | select "rg-mono" | FiscalRegrasTela.tsx:93 | sempre |  |
| campo | input "4 números" | FiscalRegrasTela.tsx:98 | sempre |  |
| campo | input "rg-cst" | FiscalRegrasTela.tsx:99 | sempre |  |
| campo | input "rg-ali" | FiscalRegrasTela.tsx:100 | sempre |  |
| campo | input "rg-cb" | FiscalRegrasTela.tsx:101 | sempre |  |
| campo | textarea "rg-info" | FiscalRegrasTela.tsx:102 | sempre |  |
| campo | input | FiscalRegrasTela.tsx:103 | sempre |  |
| campo | input | FiscalRegrasTela.tsx:107 | sempre |  |
| campo | input "rg-fonte" | FiscalRegrasTela.tsx:108 | sempre |  |
| campo | textarea "rg-obs" | FiscalRegrasTela.tsx:109 | sempre |  |
| campo | select "sm-emit" | FiscalRegrasTela.tsx:129 | sempre |  |
| campo | select "sm-op" | FiscalRegrasTela.tsx:130 | sempre |  |
| campo | select "sm-dest" | FiscalRegrasTela.tsx:131 | sempre |  |
| campo | select "sm-org" | FiscalRegrasTela.tsx:132 | sempre |  |
| campo | select "sm-ie" | FiscalRegrasTela.tsx:133 | sempre |  |
| campo | input "Não sei" | FiscalRegrasTela.tsx:134 | sempre |  |
| campo | select "sm-orig" | FiscalRegrasTela.tsx:135 | sempre |  |
| campo | select "sm-mono" | FiscalRegrasTela.tsx:136 | sempre |  |
| aviso ou selo | <Selo familia={familia} ponto={false}> | FiscalRegrasTela.tsx:139 | sempre |  |
| pergunta | vigente ? `Abrir um rascunho novo, começando como cópia da versão ${vigente.numero} (a vigente)?\n\nA vigente… | FiscalRegrasTela.tsx:197 | sempre |  |
| pergunta | `Descartar o rascunho (versão ${versao.numero}) com as ${regras.length} regra(s) dele?\n\nA versão vigente nã… | FiscalRegrasTela.tsx:206 | sempre |  |
| pergunta | `Aprovar a versão ${versao.numero} com ${regras.length} regra(s)?\n\nDepois de aprovada ela fica CONGELADA (p… | FiscalRegrasTela.tsx:216 | sempre |  |
| pergunta | 'Nota da aprovação: o que mudou e quem conferiu (pelo menos 5 letras).' | FiscalRegrasTela.tsx:217 | sempre |  |
| pergunta | `Tirar a regra "${regra.rotulo}" do rascunho?` | FiscalRegrasTela.tsx:226 | sempre |  |
| aviso ou selo | <Faixa tom={aviso.tom} acao={<Botao pequeno variante="discreto" aria-label="Fechar aviso" icone={mdiClose} on… | FiscalRegrasTela.tsx:238 | aviso |  |
| botão ou clique | Botao: "Fechar aviso" [onClick={() => setAviso(null)}] | FiscalRegrasTela.tsx:238 | aviso |  |
| aviso ou selo | Não foi possível ler as versões das regras ( ). Não dá para dizer que não existe nenhuma. | FiscalRegrasTela.tsx:239 | v.erro |  |
| botão ou clique | Botao: Tentar de novo [onClick={() => lerVersoes()}] | FiscalRegrasTela.tsx:239 | v.erro |  |
| botão ou clique | Botao: Nova versão [onClick={novaVersao}] | FiscalRegrasTela.tsx:243 | podeEditar && !rascunho && v.lido && !v.erro E disabled={ocupado} |  |
| coluna | Versão | FiscalRegrasTela.tsx:249 | sempre |  |
| coluna | Situação | FiscalRegrasTela.tsx:249 | sempre |  |
| coluna | Última alteração | FiscalRegrasTela.tsx:249 | sempre |  |
| coluna | Aprovação | FiscalRegrasTela.tsx:249 | sempre |  |
| coluna | (sem texto) | FiscalRegrasTela.tsx:249 | sempre |  |
| aviso ou selo | <Selo familia={SITUACAO[x.situacao].familia} ponto={false}> | FiscalRegrasTela.tsx:254 | sempre |  |
| botão ou clique | Botao: Aberta Abrir [onClick={() => { setEscolhida(x.id); setAviso(null); }}] | FiscalRegrasTela.tsx:257 | disabled={x.id === escolhida} |  |
| aviso ou selo | <Selo familia={SITUACAO[versao.situacao].familia} ponto={false}> | FiscalRegrasTela.tsx:267 | versao |  |
| botão ou clique | Botao: Nova regra [onClick={() => setJanela({ regra: null })}] | FiscalRegrasTela.tsx:269 | versao E editavel E disabled={ocupado} |  |
| botão ou clique | Botao: Aprovar esta versão [onClick={aprovar}] | FiscalRegrasTela.tsx:270 | versao E versao.situacao === 'rascunho' && podeAprovar E disabled={ocupado \|\| problemas.length > 0 \|\| !!rg.erro \|\| rg.lendo} |  |
| botão ou clique | Botao: Descartar rascunho [onClick={descartar}] | FiscalRegrasTela.tsx:271 | versao E versao.situacao === 'rascunho' && podeEditar E disabled={ocupado} |  |
| aviso ou selo | Não foi possível ler as regras desta versão ( ). | FiscalRegrasTela.tsx:274 | versao E rg.erro |  |
| botão ou clique | Botao: Tentar de novo [onClick={() => lerRegras(versao)}] | FiscalRegrasTela.tsx:274 | versao E rg.erro |  |
| aviso ou selo | Para aprovar, falta resolver: | FiscalRegrasTela.tsx:276 | versao E versao.situacao === 'rascunho' && !rg.erro && !rg.lendo && problemas.length > 0 |  |
| aviso ou selo | Tudo pronto: a versão pode ser aprovada por você um gerente ou o Admin (mas como foi você quem editou por últ… | FiscalRegrasTela.tsx:278 | versao E versao.situacao === 'rascunho' && !rg.erro && !rg.lendo && !problemas.length |  |
| coluna | Regra | FiscalRegrasTela.tsx:282 | versao |  |
| coluna | Quando vale | FiscalRegrasTela.tsx:282 | versao |  |
| coluna | O sistema manda | FiscalRegrasTela.tsx:282 | versao |  |
| coluna | Situação | FiscalRegrasTela.tsx:282 | versao |  |
| coluna | (sem texto) | FiscalRegrasTela.tsx:282 | versao E editavel |  |
| aviso ou selo | <Selo key={c} familia="neutro" ponto={false}> | FiscalRegrasTela.tsx:289 | versao E conds.length |  |
| aviso ou selo | Confirmada | FiscalRegrasTela.tsx:291 | versao E r.confirmada |  |
| aviso ou selo | A confirmar | FiscalRegrasTela.tsx:291 | versao E NÃO (r.confirmada) |  |
| botão ou clique | Botao: {`Editar ${r.rotulo}`} [onClick={() => setJanela({ regra: r })}] | FiscalRegrasTela.tsx:292 | versao E editavel |  |
| botão ou clique | Botao: {`Tirar ${r.rotulo}`} [onClick={() => tirar(r)}] | FiscalRegrasTela.tsx:292 | versao E editavel E disabled={ocupado} |  |
| aviso ou selo | nova Nova tirada Tirada Mudou | FiscalRegrasTela.tsx:307 | versao E mudancas.length > 0 |  |
| janela ou peça | ModalRegra: [onClose={() => setJanela(null)}] | FiscalRegrasTela.tsx:317 | janela && versao |  |

## src/FiscalTiposDeNotaTela.tsx (21)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| impressão ou planilha | baixarPlanilha | FiscalTiposDeNotaTela.tsx:39 | sempre |  |
| coluna | Origem | FiscalTiposDeNotaTela.tsx:50 | sempre |  |
| coluna | Nota | FiscalTiposDeNotaTela.tsx:50 | sempre |  |
| coluna | Situação | FiscalTiposDeNotaTela.tsx:50 | sempre |  |
| coluna | O sistema reconhece | FiscalTiposDeNotaTela.tsx:50 | sempre |  |
| coluna | Como reconhece | FiscalTiposDeNotaTela.tsx:50 | sempre |  |
| aviso ou selo | historico O histórico confirma A confirmar com a contabilidade | FiscalTiposDeNotaTela.tsx:56 | sempre |  |
| aviso ou selo | <Selo familia={FAMILIA_SABE[o.sistemaSabe]} ponto={false}> | FiscalTiposDeNotaTela.tsx:57 | sempre |  |
| botão ou clique | Botao: Conferindo… Conferir de novo Conferir as OPs com nota [onClick={conferir}] | FiscalTiposDeNotaTela.tsx:68 | disabled={carregando} |  |
| campo | input "OP, cliente, nota…" | FiscalTiposDeNotaTela.tsx:71 | d.lido && !d.erro |  |
| aba ou filtro | Chips {[{ id: 'diverge', rotulo: `Divergem (${resumo.diverge})` }, { id: 'sem_base', rotulo: `Sem como confer… | FiscalTiposDeNotaTela.tsx:72 | d.lido && !d.erro |  |
| botão ou clique | Botao: Baixar planilha [onClick={exportar}] | FiscalTiposDeNotaTela.tsx:73 | d.lido && !d.erro E disabled={!filtradas.length} |  |
| aviso ou selo | Não foi possível ler as OPs ( ). Nada foi conferido. | FiscalTiposDeNotaTela.tsx:77 | d.erro |  |
| botão ou clique | Botao: Tentar de novo [onClick={conferir}] | FiscalTiposDeNotaTela.tsx:77 | d.erro |  |
| aviso ou selo | Mostrando as primeiras de OPs. Use a busca ou o filtro; a planilha leva todas. | FiscalTiposDeNotaTela.tsx:83 | d.lido && !d.erro E filtradas.length > LIMITE_NA_TELA |  |
| coluna | OP | FiscalTiposDeNotaTela.tsx:86 | d.lido && !d.erro |  |
| coluna | Cliente | FiscalTiposDeNotaTela.tsx:86 | d.lido && !d.erro |  |
| coluna | A OP vende | FiscalTiposDeNotaTela.tsx:86 | d.lido && !d.erro |  |
| coluna | Nota informada | FiscalTiposDeNotaTela.tsx:86 | d.lido && !d.erro |  |
| coluna | Situação | FiscalTiposDeNotaTela.tsx:86 | d.lido && !d.erro |  |
| aviso ou selo | <Selo familia={SITUACAO[conferencia.situacao].familia} ponto={false}> | FiscalTiposDeNotaTela.tsx:95 | d.lido && !d.erro |  |

## src/EmissaoDeTesteTela.tsx (43)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| janela | "modal-overlay" | EmissaoDeTesteTela.tsx:29 | sempre |  |
| botão ou clique | Botao: "Fechar" [onClick={onClose}] | EmissaoDeTesteTela.tsx:31 | sempre |  |
| pergunta | `Enviar esta nota de TESTE pela ${empresa} ao emissor? Ela vai ao ambiente de teste e não vale como nota fisc… | EmissaoDeTesteTela.tsx:53 | sempre |  |
| janela ou peça | Janela: Ambiente de TESTE do emissor: nada aqui vale como nota fiscal. O sistema não acrescenta, tira nem tro… | EmissaoDeTesteTela.tsx:63 | sempre |  |
| botão ou clique | Botao: Cancelar [onClick={onClose}] | EmissaoDeTesteTela.tsx:63 | disabled={ocupado} |  |
| botão ou clique | Botao: Enviando… Enviar ao emissor (teste) [onClick={enviar}] | EmissaoDeTesteTela.tsx:63 | disabled={ocupado} |  |
| aviso ou selo | Ambiente de TESTE do emissor: nada aqui vale como nota fiscal. O sistema não acrescenta, tira nem troca nenhu… | EmissaoDeTesteTela.tsx:64 | sempre |  |
| aviso ou selo | <Faixa tom="erro"> | EmissaoDeTesteTela.tsx:65 | erro |  |
| campo | select "emis-empresa" | EmissaoDeTesteTela.tsx:69 | sempre |  |
| campo | input "Ex.: teste da conexão, venda simples" | EmissaoDeTesteTela.tsx:76 | sempre |  |
| campo | textarea {CORPO_DE_EXEMPLO_AJUDA} | EmissaoDeTesteTela.tsx:81 | sempre |  |
| pergunta | 'Por que esta emissão de teste será encerrada? (5 letras ou mais). Ela vira "erro" e libera a vaga; se a nota… | EmissaoDeTesteTela.tsx:91 | sempre |  |
| janela ou peça | Janela: Corpo enviado e resposta do emissor Lendo… Não foi possível ler o corpo e a resposta: O corpo e a res… | EmissaoDeTesteTela.tsx:108 | sempre |  |
| botão ou clique | Botao: Encerrando… Encerrar esta emissão [onClick={encerrar}] | EmissaoDeTesteTela.tsx:108 | admin && estaEmAndamento(emissao.situacao) E disabled={encerrando} |  |
| botão ou clique | Botao: Fechar [onClick={onClose}] | EmissaoDeTesteTela.tsx:108 | sempre |  |
| aviso ou selo | <Selo familia={FAMILIA[s.tom]}> | EmissaoDeTesteTela.tsx:109 | sempre |  |
| aviso ou selo | <Faixa tom={s.tom === 'erro' ? 'erro' : 'info'}> | EmissaoDeTesteTela.tsx:110 | emissao.mensagem |  |
| coluna | (sem texto) | EmissaoDeTesteTela.tsx:111 | sempre |  |
| aviso ou selo | Não foi possível ler o corpo e a resposta: | EmissaoDeTesteTela.tsx:114 | valores?.erro |  |
| atualização periódica | intervaloVisivel(carregar, 60_000) | EmissaoDeTesteTela.tsx:145 | sempre |  |
| pergunta | pergunta | EmissaoDeTesteTela.tsx:158 | sempre |  |
| botão ou clique | Botao: rodar Atualizando… Atualizar agora [onClick={atualizar}] | EmissaoDeTesteTela.tsx:189 | admin && ligadas.length > 0 E disabled={!!ocupado} |  |
| botão ou clique | Botao: Nova emissão de teste [onClick={() => setPedindo(true)}] | EmissaoDeTesteTela.tsx:190 | admin && ligadas.length > 0 E disabled={!!ocupado} |  |
| aviso ou selo | Aqui só se emite em TESTE (ambiente de homologação do emissor). Nenhuma nota gerada aqui vale como nota fisca… | EmissaoDeTesteTela.tsx:193 | sempre |  |
| aviso ou selo | Não foi possível ler as emissões: | EmissaoDeTesteTela.tsx:194 | lida?.erro |  |
| botão ou clique | Botao: Tentar de novo [onClick={carregar}] | EmissaoDeTesteTela.tsx:194 | lida?.erro |  |
| aviso ou selo | <Faixa tom={resultado.tom}> | EmissaoDeTesteTela.tsx:195 | resultado |  |
| aviso ou selo | emissão(ões) de teste com problema (rejeitada, denegada ou com erro). Abra “Detalhes” para ler o motivo que o… | EmissaoDeTesteTela.tsx:196 | resumo.comProblema > 0 |  |
| coluna | Empresa | EmissaoDeTesteTela.tsx:200 | empresas.length > 0 |  |
| coluna | Emissão de teste | EmissaoDeTesteTela.tsx:200 | empresas.length > 0 |  |
| coluna | Configurar | EmissaoDeTesteTela.tsx:200 | empresas.length > 0 E admin |  |
| aviso ou selo | Ligada Desligada | EmissaoDeTesteTela.tsx:205 | empresas.length > 0 |  |
| botão ou clique | Botao: `cfg-${e.empresa}` Salvando… Desligar Ligar [onClick={() => ligar(e)}] | EmissaoDeTesteTela.tsx:206 | empresas.length > 0 E admin E disabled={!!ocupado} |  |
| coluna | Pedida | EmissaoDeTesteTela.tsx:215 | sempre |  |
| coluna | Empresa | EmissaoDeTesteTela.tsx:215 | sempre |  |
| coluna | Descrição | EmissaoDeTesteTela.tsx:215 | sempre |  |
| coluna | Situação | EmissaoDeTesteTela.tsx:215 | sempre |  |
| coluna | Nota | EmissaoDeTesteTela.tsx:215 | sempre |  |
| coluna | Detalhes | EmissaoDeTesteTela.tsx:215 | sempre |  |
| aviso ou selo | <Selo familia={FAMILIA[s.tom]}> | EmissaoDeTesteTela.tsx:225 | sempre |  |
| botão ou clique | Botao: Detalhes [onClick={() => setAbertaId(e.id)}] | EmissaoDeTesteTela.tsx:230 | sempre |  |
| janela ou peça | JanelaDoPedido: [onClose={() => setPedindo(false)}] | EmissaoDeTesteTela.tsx:239 | pedindo |  |
| janela ou peça | JanelaDoDetalhe: [onClose={() => setAbertaId(null)}] | EmissaoDeTesteTela.tsx:242 | aberta |  |

## src/FiscalConferidorTela.tsx (27)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| impressão ou planilha | baixarPlanilha | FiscalConferidorTela.tsx:90 | sempre |  |
| aviso ou selo | Não foi possível ler as empresas emitentes ( ). A conferência do regime (CRT) da nota fica de fora. | FiscalConferidorTela.tsx:119 | erroEmit |  |
| arrastar | div: Solte os arquivos .xml aqui ou escolha no computador Escolher arquivos Limpar Lendo de … [onDragOver={e … | FiscalConferidorTela.tsx:121 | sempre |  |
| campo | input "Escolher arquivos XML" | FiscalConferidorTela.tsx:125 | sempre |  |
| botão ou clique | Botao: Escolher arquivos [onClick={() => entrada.current?.click()}] | FiscalConferidorTela.tsx:128 | disabled={!!progresso} |  |
| botão ou clique | Botao: Limpar [onClick={limpar}] | FiscalConferidorTela.tsx:129 | (arquivos.length > 0 \|\| progresso) |  |
| aba ou filtro | Chips {[{ id: 'conferencia', rotulo: 'Conferência das notas' }, { id: 'levantamento', rotulo: 'Levantamento d… | FiscalConferidorTela.tsx:142 | arquivos.length > 0 |  |
| botão ou clique | Botao: `Guardando… ${guardando.feitas} de ${guardando.total}` Guardar no arquivo [onClick={guardar}] | FiscalConferidorTela.tsx:158 | arquivos.length > 0 E visao === 'conferencia' E disabled={!podeGuardar \|\| !!guardando \|\| !!progresso \|\| (!resumo.notas && !resumo.eventos && !lote.inutilizacoes.length)} |  |
| aviso ou selo | Só guarda quem tem a aba Fiscal e vê valores (o XML traz os valores). Você pode conferir os arquivos normalme… | FiscalConferidorTela.tsx:162 | arquivos.length > 0 E visao === 'conferencia' E !podeGuardar |  |
| aviso ou selo | <Faixa tom={guardou.tom}> | FiscalConferidorTela.tsx:163 | arquivos.length > 0 E visao === 'conferencia' E guardou |  |
| aviso ou selo | arquivo(s) não foram lidos como nota, evento ou inutilização: `${o.arquivo} (${o.motivo})` ; … | FiscalConferidorTela.tsx:166 | arquivos.length > 0 E visao === 'conferencia' E lote.outros.length > 0 |  |
| aviso ou selo | bloqueia Bloqueia Alerta | FiscalConferidorTela.tsx:175 | arquivos.length > 0 E visao === 'conferencia' E achadosDoLote.length > 0 |  |
| campo | input "Número, cliente, chave, achado…" | FiscalConferidorTela.tsx:184 | arquivos.length > 0 E visao === 'conferencia' |  |
| aba ou filtro | Chips {[ { id: 'todas', rotulo: 'Todas', contagem: resumo.notas }, { id: 'bloqueio', rotulo: 'Com bloqueio', … | FiscalConferidorTela.tsx:185 | arquivos.length > 0 E visao === 'conferencia' |  |
| botão ou clique | Botao: Baixar planilha [onClick={exportar}] | FiscalConferidorTela.tsx:191 | arquivos.length > 0 E visao === 'conferencia' E disabled={!linhas.length} |  |
| aviso ou selo | Mostrando as primeiras de notas. Use a busca ou os filtros; a planilha leva todas. | FiscalConferidorTela.tsx:193 | arquivos.length > 0 E visao === 'conferencia' E filtradas.length > LIMITE_NA_TELA |  |
| coluna | Nota | FiscalConferidorTela.tsx:197 | arquivos.length > 0 E visao === 'conferencia' |  |
| coluna | Emissão | FiscalConferidorTela.tsx:197 | arquivos.length > 0 E visao === 'conferencia' |  |
| coluna | Destinatário | FiscalConferidorTela.tsx:197 | arquivos.length > 0 E visao === 'conferencia' |  |
| coluna | Valor | FiscalConferidorTela.tsx:197 | arquivos.length > 0 E visao === 'conferencia' |  |
| coluna | Situação | FiscalConferidorTela.tsx:197 | arquivos.length > 0 E visao === 'conferencia' |  |
| coluna | Achados | FiscalConferidorTela.tsx:197 | arquivos.length > 0 E visao === 'conferencia' |  |
| aviso ou selo | Cancelada | FiscalConferidorTela.tsx:205 | arquivos.length > 0 E visao === 'conferencia' E l.cancelada |  |
| aviso ou selo | Não autorizada | FiscalConferidorTela.tsx:205 | arquivos.length > 0 E visao === 'conferencia' E NÃO (l.cancelada) E l.n.autorizada === false |  |
| aviso ou selo | Emitida | FiscalConferidorTela.tsx:205 | arquivos.length > 0 E visao === 'conferencia' E NÃO (l.cancelada) E NÃO (l.n.autorizada === false) |  |
| aviso ou selo | Nenhum | FiscalConferidorTela.tsx:207 | arquivos.length > 0 E visao === 'conferencia' E !l.achados.length |  |
| aviso ou selo | bloqueia Bloqueia Alerta | FiscalConferidorTela.tsx:211 | arquivos.length > 0 E visao === 'conferencia' E NÃO (!l.achados.length) |  |

## src/FiscalLevantamentoTela.tsx (35)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| impressão ou planilha | baixarPlanilha | FiscalLevantamentoTela.tsx:38 | sempre |  |
| pergunta | `Colocar ${prop.propostas.length} proposta(s) de regra num rascunho das regras fiscais?\n\nTodas entram "a co… | FiscalLevantamentoTela.tsx:50 | sempre |  |
| aviso ou selo | Nenhuma nota válida para levantar: `${lev.canceladas} cancelada(s)` ` ${lev.naoAutorizadas} não autorizada(s)… | FiscalLevantamentoTela.tsx:59 | se !lev.consideradas |  |
| aviso ou selo | nota(s) são de empresa que não está no cadastro de emitentes: entram no levantamento, mas não viram proposta … | FiscalLevantamentoTela.tsx:73 | lev.semEmitenteCadastrado > 0 |  |
| coluna | Natureza da operação | FiscalLevantamentoTela.tsx:79 | sempre |  |
| coluna | Notas | FiscalLevantamentoTela.tsx:79 | sempre |  |
| coluna | Itens | FiscalLevantamentoTela.tsx:79 | sempre |  |
| coluna | Acumulado | FiscalLevantamentoTela.tsx:79 | sempre |  |
| coluna | É a operação… | FiscalLevantamentoTela.tsx:79 | sempre |  |
| campo | select {`Operação do sistema para a natureza ${n.nome \|\| 'sem natureza'}`} | FiscalLevantamentoTela.tsx:88 | sempre |  |
| aba ou filtro | Chips {[ { id: 'todos', rotulo: 'Todas', contagem: lev.grupos.length }, { id: 'variaram', rotulo: 'Só as que … | FiscalLevantamentoTela.tsx:102 | sempre |  |
| botão ou clique | Botao: Baixar planilha para a contabilidade [onClick={exportar}] | FiscalLevantamentoTela.tsx:106 | sempre |  |
| aviso ou selo | Mostrando as maiores de . A planilha leva todas. | FiscalLevantamentoTela.tsx:108 | grupos.length > LIMITE_NA_TELA |  |
| coluna | Empresa | FiscalLevantamentoTela.tsx:111 | sempre |  |
| coluna | Caso | FiscalLevantamentoTela.tsx:111 | sempre |  |
| coluna | CFOP | FiscalLevantamentoTela.tsx:111 | sempre |  |
| coluna | CST/CSOSN | FiscalLevantamentoTela.tsx:111 | sempre |  |
| coluna | ICMS | FiscalLevantamentoTela.tsx:111 | sempre |  |
| coluna | Benefício | FiscalLevantamentoTela.tsx:111 | sempre |  |
| coluna | Itens | FiscalLevantamentoTela.tsx:111 | sempre |  |
| coluna | Notas | FiscalLevantamentoTela.tsx:111 | sempre |  |
| coluna | Exemplos | FiscalLevantamentoTela.tsx:111 | sempre |  |
| aviso ou selo | variou | FiscalLevantamentoTela.tsx:121 | g.variacao |  |
| aviso ou selo | Nenhum caso saiu de jeitos diferentes: cada situação teve sempre o mesmo tratamento. | FiscalLevantamentoTela.tsx:131 | !lev.variacoes.length |  |
| aviso ou selo | jeitos | FiscalLevantamentoTela.tsx:137 | NÃO (!lev.variacoes.length) |  |
| aviso ou selo | Escolha, na tabela 1, a operação do sistema de cada natureza para o sistema propor regras. Só propõe onde tod… | FiscalLevantamentoTela.tsx:148 | !escolhidas |  |
| coluna | Quando | FiscalLevantamentoTela.tsx:157 | NÃO (!escolhidas) E prop.propostas.length > 0 |  |
| coluna | CFOP | FiscalLevantamentoTela.tsx:157 | NÃO (!escolhidas) E prop.propostas.length > 0 |  |
| coluna | CST/CSOSN | FiscalLevantamentoTela.tsx:157 | NÃO (!escolhidas) E prop.propostas.length > 0 |  |
| coluna | ICMS | FiscalLevantamentoTela.tsx:157 | NÃO (!escolhidas) E prop.propostas.length > 0 |  |
| coluna | Itens | FiscalLevantamentoTela.tsx:157 | NÃO (!escolhidas) E prop.propostas.length > 0 |  |
| aviso ou selo | Casos ambíguos (o mesmo caso saiu de jeitos diferentes; ficam para a contabilidade decidir): : tratamentos em… | FiscalLevantamentoTela.tsx:172 | NÃO (!escolhidas) E prop.ambiguas.length > 0 |  |
| aviso ou selo | <Faixa tom={aviso.tom}> | FiscalLevantamentoTela.tsx:174 | NÃO (!escolhidas) E aviso |  |
| botão ou clique | Botao: Montando… `Criar rascunho com ${prop.propostas.length} regra(s)` [onClick={criarRascunho}] | FiscalLevantamentoTela.tsx:180 | NÃO (!escolhidas) E disabled={!podeCriar \|\| ocupado \|\| !prop.propostas.length} |  |
| aviso ou selo | Só quem tem a aba Fiscal monta o rascunho. Você pode ver o levantamento e baixar a planilha. | FiscalLevantamentoTela.tsx:182 | NÃO (!escolhidas) E !podeCriar |  |

## src/EstoquePorEmpresaTela.tsx (22)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| impressão ou planilha | baixarPlanilha | EstoquePorEmpresaTela.tsx:36 | sempre |  |
| aviso ou selo | Não foi possível ler os movimentos do estoque ( ). | EstoquePorEmpresaTela.tsx:50 | erro |  |
| botão ou clique | Botao: Tentar de novo [onClick={ler}] | EstoquePorEmpresaTela.tsx:50 | erro |  |
| campo | input "Item, código ou OP" | EstoquePorEmpresaTela.tsx:60 | r && resumo |  |
| botão ou clique | Botao: Atualizar [onClick={ler}] | EstoquePorEmpresaTela.tsx:61 | r && resumo |  |
| botão ou clique | Botao: Baixar planilha [onClick={exportar}] | EstoquePorEmpresaTela.tsx:62 | r && resumo E disabled={!emprestimos.length && !itens.length} |  |
| coluna | Dia | EstoquePorEmpresaTela.tsx:66 | r && resumo |  |
| coluna | Item | EstoquePorEmpresaTela.tsx:66 | r && resumo |  |
| coluna | Quem usou | EstoquePorEmpresaTela.tsx:66 | r && resumo |  |
| coluna | De quem era | EstoquePorEmpresaTela.tsx:66 | r && resumo |  |
| coluna | Quantidade | EstoquePorEmpresaTela.tsx:66 | r && resumo |  |
| coluna | OP | EstoquePorEmpresaTela.tsx:66 | r && resumo |  |
| aviso ou selo | <Selo familia="erro" ponto={false}> | EstoquePorEmpresaTela.tsx:72 | r && resumo |  |
| botão ou clique | Botao: Esconder o que cada uma comprou e usou `Ver o que cada uma comprou e usou (${itens.length} itens)` [on… | EstoquePorEmpresaTela.tsx:82 | r && resumo |  |
| coluna | Item | EstoquePorEmpresaTela.tsx:86 | r && resumo E verItens |  |
| coluna | ACN comprou | EstoquePorEmpresaTela.tsx:86 | r && resumo E verItens |  |
| coluna | DETECH comprou | EstoquePorEmpresaTela.tsx:86 | r && resumo E verItens |  |
| coluna | ACN usou | EstoquePorEmpresaTela.tsx:86 | r && resumo E verItens |  |
| coluna | DETECH usou | EstoquePorEmpresaTela.tsx:86 | r && resumo E verItens |  |
| coluna | Sem dono | EstoquePorEmpresaTela.tsx:86 | r && resumo E verItens |  |
| aviso ou selo | Mostrando de ; a planilha leva todos. | EstoquePorEmpresaTela.tsx:98 | r && resumo E verItens E itens.length > LIMITE |  |
| aviso ou selo | Mostrando os primeiros de ; a planilha leva todos. | EstoquePorEmpresaTela.tsx:101 | r && resumo E emprestimos.length > LIMITE |  |

