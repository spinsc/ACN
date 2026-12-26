# Inventário: etapa 15, Comercial: Contatos, arquivos do card e passar cards

**Só desta tela:** `ContactosSection.tsx`, `CrmAnexosWidget.tsx`, `PassarCarteiraTela.tsx`.
**Compartilhados que ela edita:** `ModoSplit.tsx` e `AtualizacaoEditavel.tsx` (também na licitação, etapa 16).
**Telas em que aparece:** só o Comercial / CRM.

Feito sobre `origin/main` ce5dc5e8. Rascunho de `inventario.cjs`: conferir linha por linha, dizer a função em português e preencher o destino.

## src/ContactosSection.tsx (47)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| mensagem | 'Informe o nome do contato.' | ContactosSection.tsx:167 | se !formC.nome?.trim() |  |
| mensagem | recusaTel | ContactosSection.tsx:170 | se recusaTel |  |
| mensagem | 'Não foi possível salvar o contato: ' + explicarErroDoBanco(erro) | ContactosSection.tsx:199 | se erro |  |
| pergunta | `Excluir "${c.nome}"?` + (junto ? '\n\n' + junto : '') | ContactosSection.tsx:211 | sempre |  |
| mensagem | 'Não foi possível excluir o contato: ' + explicarErroDoBanco(error) | ContactosSection.tsx:213 | se error |  |
| mensagem | 'Escreva o resumo da interação.' | ContactosSection.tsx:223 | se !formI.descricao?.trim() |  |
| mensagem | 'Não foi possível salvar a interação: ' + explicarErroDoBanco(erro) | ContactosSection.tsx:236 | se erro |  |
| mensagem | 'Não foi possível enviar o áudio: ' + explicarErroDeEnvio(error, file) | ContactosSection.tsx:251 | se error \|\| !data |  |
| mensagem | 'Erro na transcrição: ' + (e ? explicarErroDoBanco(e) : 'Verifique a Edge Function e a chave OpenAI.') | ContactosSection.tsx:271 | sempre |  |
| botão ou clique | div: · 💬 📧 interações interação 👤 [onClick={() => { setContatoSel(isSel ? null : c); setAbaDetalhe('in…] | ContactosSection.tsx:285 | sempre |  |
| botão ou clique | Botao: ✕ [onClick={() => setContatoSel(null)}] | ContactosSection.tsx:350 | sempre |  |
| botão ou clique | Botao: + Registrar contato [onClick={() => { setModalInteracao({ contato: c }); setFormI(intera…] | ContactosSection.tsx:355 | sempre |  |
| botão ou clique | Botao: ✏️ Editar [onClick={() => { setFormC({ ...VAZIO_CONTATO, ...c }); setModalCont…] | ContactosSection.tsx:359 | sempre |  |
| botão ou clique | Botao: ✕ [onClick={() => excluirContato(c)}] | ContactosSection.tsx:364 | (veTodos \|\| ehEu(currentUser, c, 'operador_nome')) |  |
| botão ou clique | div: [onClick={() => setAbaDetalhe(aba)}] | ContactosSection.tsx:376 | sempre |  |
| link | {link} | ContactosSection.tsx:401 | abaDetalhe === 'info' E link |  |
| botão ou clique | Botao: + Nova interação [onClick={() => { setModalInteracao({ contato: c }); setFormI(intera…] | ContactosSection.tsx:443 | abaDetalhe === 'historico' |  |
| link | 🎵 Ouvir áudio | ContactosSection.tsx:481 | abaDetalhe === 'historico' E NÃO (interacoesC.length === 0) E i.audio_url && !i.transcricao |  |
| botão ou clique | Botao: + Novo Contato [onClick={() => { setFormC({ ...VAZIO_CONTATO, operador_nome: curren…] | ContactosSection.tsx:506 | sempre |  |
| campo | input "🔍 Nome, empresa, telefone..." | ContactosSection.tsx:510 | sempre |  |
| campo | select {filtroOp} | ContactosSection.tsx:516 | veTodos && operadoresUnicos.length > 1 |  |
| aviso ou selo | Não foi possível carregar os contatos as interações as oportunidades os clientes , ( ; ). | ContactosSection.tsx:529 | Object.keys(falhas).length > 0 |  |
| botão ou clique | Botao: Tentar de novo [onClick={() => load()}] | ContactosSection.tsx:529 | Object.keys(falhas).length > 0 |  |
| botão ou clique | div: ✏️ Editar Contato + Novo Contato Nome * Cargo Empresa / Órgão Vincular a Cliente Cadastrado (opcional) —… | ContactosSection.tsx:555 | modalContato !== null |  |
| campo | input "Nome completo" | ContactosSection.tsx:567 | modalContato !== null |  |
| campo | input "Ex: Diretor de Compras" | ContactosSection.tsx:576 | modalContato !== null |  |
| campo | input "Ex: Prefeitura de SP" | ContactosSection.tsx:585 | modalContato !== null |  |
| campo | select {formC.cliente_id\|\|''} | ContactosSection.tsx:594 | modalContato !== null |  |
| campo | CampoTelefone "(11) 98765-4321" | ContactosSection.tsx:604 | modalContato !== null |  |
| campo | input "contato@empresa.com" | ContactosSection.tsx:613 | modalContato !== null |  |
| campo | CampoTelefone "(11) 3000-0000" | ContactosSection.tsx:622 | modalContato !== null |  |
| campo | input "https://linkedin.com/in/..." | ContactosSection.tsx:631 | modalContato !== null |  |
| campo | ColaboradorSelect "Selecione o operador" | ContactosSection.tsx:641 | modalContato !== null E isGerente |  |
| campo | RichTextInput "Notas importantes sobre este contato... (selecione um trecho pra formatar)" | ContactosSection.tsx:652 | modalContato !== null |  |
| campo | input "ID do contato no Sistema Foco" | ContactosSection.tsx:663 | modalContato !== null |  |
| botão ou clique | Botao: Cancelar [onClick={() => setModalContato(null)}] | ContactosSection.tsx:671 | modalContato !== null |  |
| botão ou clique | Botao: Salvando... Salvar Contato [onClick={salvarContato}] | ContactosSection.tsx:673 | modalContato !== null E disabled={salvando} |  |
| botão ou clique | div: 📋 Registrar Interação Contato: Tipo de Interação ligacao whatsapp email reuniao visita outro Resultado … | ContactosSection.tsx:684 | modalInteracao |  |
| botão ou clique | Botao: [onClick={() => setFormI((f: Livre) => ({...f, tipo:t}))}] | ContactosSection.tsx:700 | modalInteracao |  |
| botão ou clique | Botao: [onClick={() => setFormI((f: Livre) => ({...f, resultado:r}))}] | ContactosSection.tsx:713 | modalInteracao |  |
| campo | input {formI.data_interacao} | ContactosSection.tsx:724 | modalInteracao |  |
| campo | textarea "O que foi conversado? Qual o próximo passo?" | ContactosSection.tsx:733 | modalInteracao |  |
| campo | select {formI.oportunidade_id\|\|''} | ContactosSection.tsx:742 | modalInteracao |  |
| campo | input | ContactosSection.tsx:755 | modalInteracao E disabled={enviandoAudio} |  |
| botão ou clique | Botao: ⏳ Transcrevendo... 🎙️ Transcrever (IA) [onClick={transcreverAudio}] | ContactosSection.tsx:762 | modalInteracao E formI.audio_url E disabled={transcrevendo} |  |
| botão ou clique | Botao: Cancelar [onClick={() => setModalInteracao(null)}] | ContactosSection.tsx:778 | modalInteracao |  |
| botão ou clique | Botao: Salvando... Salvar Interação [onClick={salvarInteracao}] | ContactosSection.tsx:780 | modalInteracao E disabled={salvando \|\| enviandoAudio} |  |

## src/CrmAnexosWidget.tsx (14)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| mensagem | `Falha ao enviar ${falhas.length} arquivo${falhas.length>1?'s':''}:\n\n${falhas.join('\n')}` | CrmAnexosWidget.tsx:122 | se falhas.length > 0 |  |
| pergunta | 'Remover este arquivo?' | CrmAnexosWidget.tsx:130 | sempre |  |
| botão ou clique | div: Documentos e Imagens `· ${op.numero_edital}` Enviando... `${tipoAtual.label} — Anexar` todos os formatos… | CrmAnexosWidget.tsx:147 | sempre |  |
| arrastar | div: Documentos e Imagens `· ${op.numero_edital}` Enviando... `${tipoAtual.label} — Anexar` todos os formatos… | CrmAnexosWidget.tsx:149 | sempre |  |
| botão ou clique | Botao: "Fechar" [onClick={onClose}] | CrmAnexosWidget.tsx:160 | sempre |  |
| aba ou filtro | Chips {TIPOS.map(t => ({ id: t.id, rotulo: t.label, icone: t.icone }))} | CrmAnexosWidget.tsx:166 | sempre |  |
| campo | input | CrmAnexosWidget.tsx:171 | disabled={uploading} |  |
| aba ou filtro | Chips {[{ id: 'todos', rotulo: `Todos (${anexos.length})` }, ...TIPOS.filter(t => anexos.some(a => a.tipo ===… | CrmAnexosWidget.tsx:185 | anexos.length > 0 |  |
| link | (sem texto) | CrmAnexosWidget.tsx:219 | NÃO (loading) E NÃO (anexosFiltrados.length === 0) |  |
| link | Abrir | CrmAnexosWidget.tsx:228 | NÃO (loading) E NÃO (anexosFiltrados.length === 0) |  |
| botão ou clique | Botao: "Remover arquivo" [onClick={() => excluir(a.id, a.url)}] | CrmAnexosWidget.tsx:232 | NÃO (loading) E NÃO (anexosFiltrados.length === 0) |  |
| botão ou clique | Botao: Fechar [onClick={onClose}] | CrmAnexosWidget.tsx:245 | sempre |  |
| botão ou clique | Botao: … [onClick={() => setModal(true)}] | CrmAnexosWidget.tsx:279 | sempre |  |
| janela ou peça | ModalAnexos: [onClose={() => { setModal(false); loadCount(); }}] | CrmAnexosWidget.tsx:286 | modal |  |

## src/PassarCarteiraTela.tsx (13)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| pergunta | perguntaDaPassagem(nomeDe, destino.nome, cards.length, ops.length) | PassarCarteiraTela.tsx:42 | sempre |  |
| mensagem | linhas.join('\n') \|\| 'Nada mudou.' | PassarCarteiraTela.tsx:51 | sempre |  |
| botão ou clique | Botao: Marcar todos [onClick={() => marcar(itens.map(i => i.id), true)}] | PassarCarteiraTela.tsx:63 | itens.length > 0 |  |
| botão ou clique | Botao: Nenhum [onClick={() => marcar(itens.map(i => i.id), false)}] | PassarCarteiraTela.tsx:64 | itens.length > 0 |  |
| campo | input | PassarCarteiraTela.tsx:70 | itens.length > 0 |  |
| janela | "modal-overlay" | PassarCarteiraTela.tsx:79 | sempre |  |
| botão ou clique | BotaoFechar: [onClick={() => { if (!passando) onFechar(); }}] | PassarCarteiraTela.tsx:81 | sempre |  |
| aviso ou selo | <Faixa tom="erro" acao={<Botao pequeno onClick={carregar}>Tentar de novo</Botao>}> | PassarCarteiraTela.tsx:82 | erro |  |
| botão ou clique | Botao: Tentar de novo [onClick={carregar}] | PassarCarteiraTela.tsx:82 | erro |  |
| campo | select "carteira-de" | PassarCarteiraTela.tsx:88 | carteira |  |
| campo | select "carteira-para" | PassarCarteiraTela.tsx:95 | carteira |  |
| botão ou clique | Botao: Cancelar [onClick={onFechar}] | PassarCarteiraTela.tsx:107 | disabled={passando} |  |
| botão ou clique | Botao: Passando… Passar `Passar ${oQueVai(cards.length, ops.length)}` [onClick={() => { void passar(); }}] | PassarCarteiraTela.tsx:108 | disabled={!!motivo \|\| passando} |  |

