# Inventário: etapa 13, Vistorias de pátio

**Só desta tela:** `VistoriasPatio.tsx`.
**Compartilhados que ela usa (não mudam):** `AcnTabShared.tsx` (o texto do setor), `AuditSystem.tsx`, `ArquivoPrivado*.ts(x)`, `RegistroNoEndereco.ts`, `TerceirosVistoria.ts`, `Interface.tsx`, `Feedback.tsx`.
**Telas em que aparece:** só Vistorias de pátio. Chegam a ela: a Logística (Volta do pátio, recado `vistoriaRetorno`), os Serviços de terceiros (recado `vistoriaNova`), o Calendário (só troca de tela) e o link `#/vistorias/vistoria/<código>`.

Feito sobre `origin/main` ceabcea4, em 25/12/2026. Testes de antes: endereços C97 a C101, 34 de 34.

**Mudou de forma (mesma condição, nada saiu):**

| antes | agora |
|---|---|
| duas tabelas empilhadas | Lista com a vistoria ao lado, ou Tabela com as mesmas dez e oito colunas e os mesmos botões |
| Novo Envio como formulário no alto da página | janela com os mesmos campos (`VistoriasPatio.tsx`); não fecha com clique fora; o X pergunta, o Cancelar segue direto |
| VER | janela de sempre, com o mesmo endereço; ao lado da Lista a mesma ficha, com Abrir numa janela e Copiar o link |
| selo "Saiu" em âmbar | "Retorno atrasado" (vermelho), "Volta hoje" (âmbar) ou "Saiu" (neutro); o status gravado está na ficha, em Situação |
| Baixar e Baixar todos (fotos e assinaturas) | os mesmos, em `VistoriasVn.tsx` (Ficha) |
| texto fixo "Demandas Recebidas — Vistorias de Patio" | embaixo da Tabela; na Lista não aparece (não aciona nada) |
| botão de retorno sempre ligado | espera a releitura da lista terminar, para não agir sobre a situação antiga |
| alteração não vista | na ficha em janela, igual; ao lado da Lista só conta como vista se apareceu realçada |

**O que o rascunho não pega:** linha com alteração não vista (classe `acn-linha-nova`, nas duas tabelas) e o campo alterado realçado na ficha, que conta como visto ao fechar; previsão em vermelho só quando o dia já passou; Carregando e Nenhuma vistoria registrada ainda; só os 30 retornos mais recentes na tabela, com o aviso; no máximo 6 fotos; assinatura desenhada e não salva pergunta antes de registrar; clique duplo não grava duas vezes; clicar fora fecha a ficha e a janela de retorno, e o formulário (que ficava na página) não fecha assim; a tela não relê sozinha; não imprime pela página (o PDF é gerado à parte).

## src/VistoriasPatio.tsx (80)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| botão ou clique | canvas: [onTouchStart={start}] | VistoriasPatio.tsx:90 | sempre | VistoriasPatio.tsx:89 |
| botão ou clique | Botao: Limpar [onClick={clear}] | VistoriasPatio.tsx:94 | sempre | VistoriasPatio.tsx:91 |
| botão ou clique | Botao: Salvar [onClick={save}] | VistoriasPatio.tsx:95 | disabled={!has} | VistoriasPatio.tsx:92 |
| botão ou clique | div: Vistoria — Fotos de Saida: Assinatura Envio: Assinatura Recebimento: Assinatura Retorno: Gerar PDF Fecha… | VistoriasPatio.tsx:133 | sempre | VistoriasVn.tsx:85 |
| botão ou clique | Botao: "Copiar o link desta vistoria" [onClick={() => copiarLinkDoRegistroComAviso('vistorias', 'vistoria'…] | VistoriasPatio.tsx:137 | sempre | VistoriasVn.tsx:86 |
| link e endereço | copiarLinkDoRegistroComAviso('vistorias', 'vistoria', v.id, 'da vistoria') | VistoriasPatio.tsx:137 | sempre | VistoriasVn.tsx:86 |
| link | (sem texto) | VistoriasPatio.tsx:158 | Array.isArray(v.fotos_saida) && v.fotos_saida.length > 0 | VistoriasVn.tsx:58 |
| botão ou clique | Botao: Gerar PDF [onClick={()=>gerarPDF(v)}] | VistoriasPatio.tsx:189 | sempre | VistoriasVn.tsx:87 |
| botão ou clique | Botao: Fechar [onClick={fechar}] | VistoriasPatio.tsx:190 | sempre | VistoriasVn.tsx:87 |
| link e endereço | useRegistroNoEndereco({ tela: 'vistorias', tipo: 'vistoria', rotulo: 'a vistoria de pátio', aberto: modalVer?… | VistoriasPatio.tsx:227 | sempre | VistoriasPatio.tsx:174 |
| chega de fora | pend = window.__acnDeepLink | VistoriasPatio.tsx:237 | sempre | VistoriasPatio.tsx:164 |
| chega de fora | window.__acnDeepLink = null | VistoriasPatio.tsx:239 | sempre | VistoriasPatio.tsx:164 |
| chega de fora | pend = window.__acnDeepLink | VistoriasPatio.tsx:256 | sempre | VistoriasPatio.tsx:164 |
| chega de fora | (window).__acnDeepLink = null | VistoriasPatio.tsx:258 | sempre | VistoriasPatio.tsx:168 |
| mensagem | 'Não encontrei essa saída na lista da vistoria. Atualize a tela e tente de novo.' | VistoriasPatio.tsx:261 | se !v | VistoriasPatio.tsx:169 |
| mensagem | 'Preencha placa e responsavel!' | VistoriasPatio.tsx:303 | se !form.veiculo_placa \|\| !form.responsavel_envio | VistoriasPatio.tsx:211 |
| mensagem | 'Informe a previsão de retorno: tudo que sai da vistoria tem que voltar, e a Logística acompanha a volta por … | VistoriasPatio.tsx:305 | se !form.previsao_retorno | VistoriasPatio.tsx:213 |
| pergunta | AVISO_ASSINATURA | VistoriasPatio.tsx:308 | (rascunho.envio \|\| rascunho.receb) | VistoriasPatio.tsx:263 |
| mensagem | 'Não foi possível enviar ' + e.message + '. A saída não foi registrada: tente de novo.' | VistoriasPatio.tsx:316 | sempre | VistoriasPatio.tsx:267 |
| mensagem | 'Erro ao salvar: ' + error.message | VistoriasPatio.tsx:333 | se error | VistoriasPatio.tsx:241 |
| mensagem | 'A saída foi registrada, mas não foi possível ligá-la ao serviço de terceiros ' + terceiroLigado.numeros + ' … | VistoriasPatio.tsx:338 | se nova?.id && terceiroLigado?.ids?.length E se !lig.ok | VistoriasPatio.tsx:246 |
| mensagem | 'Preencha o responsavel pelo recebimento!' | VistoriasPatio.tsx:354 | se !retornoForm.responsavel_recebimento.trim() | VistoriasPatio.tsx:262 |
| pergunta | AVISO_ASSINATURA | VistoriasPatio.tsx:355 | rascunho.ret | VistoriasPatio.tsx:278 |
| mensagem | 'Não foi possível enviar ' + e.message + '. O retorno não foi registrado: tente de novo.' | VistoriasPatio.tsx:359 | sempre | VistoriasPatio.tsx:267 |
| mensagem | 'Não foi possível registrar o retorno: ' + error.message | VistoriasPatio.tsx:369 | se error | VistoriasPatio.tsx:278 |
| mensagem | 'Não foi possível registrar o retorno: outra pessoa já o registrou. Nada foi trocado.' | VistoriasPatio.tsx:370 | se !gravadas?.length | VistoriasPatio.tsx:279 |
| mensagem | 'Erro ao carregar biblioteca PDF. Verifique sua conexao.' | VistoriasPatio.tsx:388 | sempre | VistoriasPatio.tsx:296 |
| botão ou clique | Botao: + Novo Envio [onClick={()=>{setForm(formVazio(currentUser));setFotos([]);setSigEn…] | VistoriasPatio.tsx:519 | !showForm | VistoriasPatio.tsx:435 |
| aviso ou selo | Esta saída será ligada ao serviço de terceiros : o retorno que você registrar aqui aparece lá sozinho. Confir… | VistoriasPatio.tsx:529 | showForm E terceiroLigado | VistoriasPatio.tsx:475 |
| campo | select {form.tipo_servico} | VistoriasPatio.tsx:534 | showForm | VistoriasPatio.tsx:480 |
| campo | input "ABC-1234" | VistoriasPatio.tsx:540 | showForm | VistoriasPatio.tsx:486 |
| campo | input {form.veiculo_modelo} | VistoriasPatio.tsx:544 | showForm | VistoriasPatio.tsx:490 |
| campo | input {form.km_saida} | VistoriasPatio.tsx:548 | showForm | VistoriasPatio.tsx:494 |
| campo | select {form.tipo_documento} | VistoriasPatio.tsx:554 | showForm | VistoriasPatio.tsx:500 |
| campo | input "Ex: 1230" | VistoriasPatio.tsx:563 | showForm | VistoriasPatio.tsx:509 |
| campo | input "Nome do solicitante..." | VistoriasPatio.tsx:567 | showForm | VistoriasPatio.tsx:513 |
| campo | input {form.destino} | VistoriasPatio.tsx:573 | showForm | VistoriasPatio.tsx:519 |
| campo | input {form.responsavel_envio} | VistoriasPatio.tsx:577 | showForm | VistoriasPatio.tsx:523 |
| campo | input {form.data_saida} | VistoriasPatio.tsx:581 | showForm | VistoriasPatio.tsx:529 |
| campo | input {form.previsao_retorno} | VistoriasPatio.tsx:585 | showForm | VistoriasPatio.tsx:533 |
| campo | input {form.observacoes} | VistoriasPatio.tsx:590 | showForm | VistoriasPatio.tsx:538 |
| botão ou clique | BotaoTirarFoto: [onClick={async ()=>{ if (!await confirmarRemocao('esta foto')) retu…] | VistoriasPatio.tsx:600 | showForm | VistoriasPatio.tsx:548 |
| pergunta | 'esta foto' | VistoriasPatio.tsx:600 | showForm | VistoriasPatio.tsx:548 |
| botão ou clique | Botao: + Foto [onClick={()=>fileRef.current?.click()}] | VistoriasPatio.tsx:604 | showForm E fotos.length < 6 | VistoriasPatio.tsx:552 |
| campo | input | VistoriasPatio.tsx:606 | showForm | VistoriasPatio.tsx:554 |
| botão ou clique | Botao: Salvando... Registrar Saida [onClick={salvar}] | VistoriasPatio.tsx:617 | showForm E disabled={uploading} | VistoriasPatio.tsx:470 |
| botão ou clique | Botao: Cancelar [onClick={()=>{setShowForm(false);setFotos([]);setTerceiroLigado(nul…] | VistoriasPatio.tsx:620 | showForm | VistoriasPatio.tsx:471 |
| aviso ou selo | Não foi possível ler as vistorias ( ). Isso não quer dizer que não haja veículos em campo. | VistoriasPatio.tsx:627 | erroLista | VistoriasPatio.tsx:443 |
| botão ou clique | Botao: Tentar de novo [onClick={fetchAll}] | VistoriasPatio.tsx:627 | erroLista | VistoriasPatio.tsx:443 |
| coluna | Tipo Servico | VistoriasPatio.tsx:643 | pendentes.length > 0 | VistoriasVn.tsx:139 |
| coluna | Documento | VistoriasPatio.tsx:643 | pendentes.length > 0 | VistoriasVn.tsx:139 |
| coluna | Solicitante | VistoriasPatio.tsx:643 | pendentes.length > 0 | VistoriasVn.tsx:139 |
| coluna | Placa | VistoriasPatio.tsx:643 | pendentes.length > 0 | VistoriasVn.tsx:139 |
| coluna | Modelo | VistoriasPatio.tsx:643 | pendentes.length > 0 | VistoriasVn.tsx:139 |
| coluna | Destino | VistoriasPatio.tsx:643 | pendentes.length > 0 | VistoriasVn.tsx:139 |
| coluna | Saida | VistoriasPatio.tsx:643 | pendentes.length > 0 | VistoriasVn.tsx:139 |
| coluna | Prev. Retorno | VistoriasPatio.tsx:644 | pendentes.length > 0 | VistoriasVn.tsx:139 |
| coluna | Status | VistoriasPatio.tsx:644 | pendentes.length > 0 | VistoriasVn.tsx:139 |
| coluna | Acoes | VistoriasPatio.tsx:644 | pendentes.length > 0 | VistoriasVn.tsx:139 |
| aviso ou selo | <Selo familia={FAMILIA_STATUS[v.status] \|\| 'neutro'}> | VistoriasPatio.tsx:661 | pendentes.length > 0 | VistoriasVn.tsx:152 |
| botão ou clique | Botao: VER [onClick={()=>setModalVer(v)}] | VistoriasPatio.tsx:664 | pendentes.length > 0 | VistoriasVn.tsx:182 |
| botão ou clique | Botao: RETORNO [onClick={()=>abrirRetorno(v)}] | VistoriasPatio.tsx:665 | pendentes.length > 0 | VistoriasVn.tsx:169 |
| botão ou clique | Botao: PDF [onClick={()=>gerarPDF(v)}] | VistoriasPatio.tsx:666 | pendentes.length > 0 | VistoriasVn.tsx:183 |
| coluna | Tipo Servico | VistoriasPatio.tsx:686 | concluidas.length > 0 | VistoriasVn.tsx:169 |
| coluna | Placa | VistoriasPatio.tsx:686 | concluidas.length > 0 | VistoriasVn.tsx:169 |
| coluna | Modelo | VistoriasPatio.tsx:686 | concluidas.length > 0 | VistoriasVn.tsx:169 |
| coluna | Destino | VistoriasPatio.tsx:686 | concluidas.length > 0 | VistoriasVn.tsx:169 |
| coluna | Saida | VistoriasPatio.tsx:686 | concluidas.length > 0 | VistoriasVn.tsx:169 |
| coluna | Retorno | VistoriasPatio.tsx:686 | concluidas.length > 0 | VistoriasVn.tsx:169 |
| coluna | Resp. Retorno | VistoriasPatio.tsx:686 | concluidas.length > 0 | VistoriasVn.tsx:169 |
| coluna | Acoes | VistoriasPatio.tsx:686 | concluidas.length > 0 | VistoriasVn.tsx:169 |
| botão ou clique | Botao: VER [onClick={()=>setModalVer(v)}] | VistoriasPatio.tsx:700 | concluidas.length > 0 | VistoriasVn.tsx:182 |
| botão ou clique | Botao: PDF [onClick={()=>gerarPDF(v)}] | VistoriasPatio.tsx:701 | concluidas.length > 0 | VistoriasVn.tsx:183 |
| janela ou peça | ModalVerVistoria: [onClose={()=>setModalVer(null)}] | VistoriasPatio.tsx:718 | modalVer | VistoriasPatio.tsx:464 |
| janela | "modal-overlay" | VistoriasPatio.tsx:722 | modalRetorno | VistoriasPatio.tsx:568 |
| campo | input {retornoForm.km_retorno} | VistoriasPatio.tsx:734 | modalRetorno | VistoriasPatio.tsx:578 |
| campo | input {retornoForm.responsavel_recebimento} | VistoriasPatio.tsx:739 | modalRetorno | VistoriasPatio.tsx:583 |
| campo | textarea {retornoForm.obs_retorno} | VistoriasPatio.tsx:745 | modalRetorno | VistoriasPatio.tsx:589 |
| botão ou clique | Botao: Registrando... CONFIRMAR RETORNO [onClick={registrarRetorno}] | VistoriasPatio.tsx:753 | modalRetorno E disabled={retornando} | VistoriasPatio.tsx:571 |
| botão ou clique | Botao: Cancelar [onClick={()=>setModalRetorno(null)}] | VistoriasPatio.tsx:756 | modalRetorno | VistoriasPatio.tsx:572 |

