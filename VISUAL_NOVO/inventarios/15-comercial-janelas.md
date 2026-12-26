# Inventário: etapa 15, Comercial: Contatos, arquivos do card e passar cards

**Só desta tela:** `ContactosSection.tsx`, `CrmAnexosWidget.tsx`, `PassarCarteiraTela.tsx`.
**Compartilhados que ela edita:** `ModoSplit.tsx` e `AtualizacaoEditavel.tsx` (também na licitação, etapa 16).
**Telas em que aparece:** só o Comercial / CRM.

Feito sobre `origin/main` ce5dc5e8. Rascunho de `inventario.cjs`: conferir linha por linha, dizer a função em português e preencher o destino.

**Mudou de forma (mesma condição, nada saiu; vale também para as janelas da `CrmTab.tsx`):**

| antes | agora |
|---|---|
| contato: abas Info e Histórico | as duas partes na mesma ficha, ao lado da lista |
| contato: fechar no ✕ ou clicando de novo no cartão | botão Fechar |
| janelas sem X (só Cancelar) | ganharam o X, que faz o mesmo que o Cancelar |
| Cancelar antes do botão principal | o botão principal primeiro |
| emojis em rótulos, tipos e resultados | ícone e texto; o valor gravado é o mesmo |
| "Mudar" a temperatura, dentro do card, abria atrás dele | abre por cima |
| item do checklist e processo encontrado só com o mouse | também pelo teclado |

## src/ContactosSection.tsx (47)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| mensagem | 'Informe o nome do contato.' | ContactosSection.tsx:167 | se !formC.nome?.trim() | ContactosSection.tsx:175 |
| mensagem | recusaTel | ContactosSection.tsx:170 | se recusaTel | ContactosSection.tsx:178 |
| mensagem | 'Não foi possível salvar o contato: ' + explicarErroDoBanco(erro) | ContactosSection.tsx:199 | se erro | ContactosSection.tsx:207 |
| pergunta | `Excluir "${c.nome}"?` + (junto ? '\n\n' + junto : '') | ContactosSection.tsx:211 | sempre | ContactosSection.tsx:219 |
| mensagem | 'Não foi possível excluir o contato: ' + explicarErroDoBanco(error) | ContactosSection.tsx:213 | se error | ContactosSection.tsx:221 |
| mensagem | 'Escreva o resumo da interação.' | ContactosSection.tsx:223 | se !formI.descricao?.trim() | ContactosSection.tsx:231 |
| mensagem | 'Não foi possível salvar a interação: ' + explicarErroDoBanco(erro) | ContactosSection.tsx:236 | se erro | ContactosSection.tsx:244 |
| mensagem | 'Não foi possível enviar o áudio: ' + explicarErroDeEnvio(error, file) | ContactosSection.tsx:251 | se error \|\| !data | ContactosSection.tsx:259 |
| mensagem | 'Erro na transcrição: ' + (e ? explicarErroDoBanco(e) : 'Verifique a Edge Function e a chave OpenAI.') | ContactosSection.tsx:271 | sempre | ContactosSection.tsx:279 |
| botão ou clique | div: · 💬 📧 interações interação 👤 [onClick={() => { setContatoSel(isSel ? null : c); setAbaDetalhe('in…] | ContactosSection.tsx:285 | sempre | ContactosSection.tsx:333 |
| botão ou clique | Botao: ✕ [onClick={() => setContatoSel(null)}] | ContactosSection.tsx:350 | sempre | ContactosSection.tsx:297 |
| botão ou clique | Botao: + Registrar contato [onClick={() => { setModalInteracao({ contato: c }); setFormI(intera…] | ContactosSection.tsx:355 | sempre | ContactosSection.tsx:299 |
| botão ou clique | Botao: ✏️ Editar [onClick={() => { setFormC({ ...VAZIO_CONTATO, ...c }); setModalCont…] | ContactosSection.tsx:359 | sempre | ContactosSection.tsx:300 |
| botão ou clique | Botao: ✕ [onClick={() => excluirContato(c)}] | ContactosSection.tsx:364 | (veTodos \|\| ehEu(currentUser, c, 'operador_nome')) | ContactosSection.tsx:298 |
| botão ou clique | div: [onClick={() => setAbaDetalhe(aba)}] | ContactosSection.tsx:376 | sempre | ContactosSection.tsx:309 |
| link | {link} | ContactosSection.tsx:401 | abaDetalhe === 'info' E link | ContactosSection.tsx:293 |
| botão ou clique | Botao: + Nova interação [onClick={() => { setModalInteracao({ contato: c }); setFormI(intera…] | ContactosSection.tsx:443 | abaDetalhe === 'historico' | ContactosSection.tsx:309 |
| link | 🎵 Ouvir áudio | ContactosSection.tsx:481 | abaDetalhe === 'historico' E NÃO (interacoesC.length === 0) E i.audio_url && !i.transcricao | ContactosSection.tsx:321 |
| botão ou clique | Botao: + Novo Contato [onClick={() => { setFormC({ ...VAZIO_CONTATO, operador_nome: curren…] | ContactosSection.tsx:506 | sempre | ContactosSection.tsx:346 |
| campo | input "🔍 Nome, empresa, telefone..." | ContactosSection.tsx:510 | sempre | ContactosSection.tsx:347 |
| campo | select {filtroOp} | ContactosSection.tsx:516 | veTodos && operadoresUnicos.length > 1 | ContactosSection.tsx:349 |
| aviso ou selo | Não foi possível carregar os contatos as interações as oportunidades os clientes , ( ; ). | ContactosSection.tsx:529 | Object.keys(falhas).length > 0 | ContactosSection.tsx:359 |
| botão ou clique | Botao: Tentar de novo [onClick={() => load()}] | ContactosSection.tsx:529 | Object.keys(falhas).length > 0 | ContactosSection.tsx:359 |
| botão ou clique | div: ✏️ Editar Contato + Novo Contato Nome * Cargo Empresa / Órgão Vincular a Cliente Cadastrado (opcional) —… | ContactosSection.tsx:555 | modalContato !== null | ContactosSection.tsx:373 |
| campo | input "Nome completo" | ContactosSection.tsx:567 | modalContato !== null | ContactosSection.tsx:382 |
| campo | input "Ex: Diretor de Compras" | ContactosSection.tsx:576 | modalContato !== null | ContactosSection.tsx:391 |
| campo | input "Ex: Prefeitura de SP" | ContactosSection.tsx:585 | modalContato !== null | ContactosSection.tsx:400 |
| campo | select {formC.cliente_id\|\|''} | ContactosSection.tsx:594 | modalContato !== null | ContactosSection.tsx:409 |
| campo | CampoTelefone "(11) 98765-4321" | ContactosSection.tsx:604 | modalContato !== null | ContactosSection.tsx:419 |
| campo | input "contato@empresa.com" | ContactosSection.tsx:613 | modalContato !== null | ContactosSection.tsx:428 |
| campo | CampoTelefone "(11) 3000-0000" | ContactosSection.tsx:622 | modalContato !== null | ContactosSection.tsx:437 |
| campo | input "https://linkedin.com/in/..." | ContactosSection.tsx:631 | modalContato !== null | ContactosSection.tsx:446 |
| campo | ColaboradorSelect "Selecione o operador" | ContactosSection.tsx:641 | modalContato !== null E isGerente | ContactosSection.tsx:456 |
| campo | RichTextInput "Notas importantes sobre este contato... (selecione um trecho pra formatar)" | ContactosSection.tsx:652 | modalContato !== null | ContactosSection.tsx:467 |
| campo | input "ID do contato no Sistema Foco" | ContactosSection.tsx:663 | modalContato !== null | ContactosSection.tsx:478 |
| botão ou clique | Botao: Cancelar [onClick={() => setModalContato(null)}] | ContactosSection.tsx:671 | modalContato !== null | ContactosSection.tsx:376 |
| botão ou clique | Botao: Salvando... Salvar Contato [onClick={salvarContato}] | ContactosSection.tsx:673 | modalContato !== null E disabled={salvando} | ContactosSection.tsx:375 |
| botão ou clique | div: 📋 Registrar Interação Contato: Tipo de Interação ligacao whatsapp email reuniao visita outro Resultado … | ContactosSection.tsx:684 | modalInteracao | ContactosSection.tsx:489 |
| botão ou clique | Botao: [onClick={() => setFormI((f: Livre) => ({...f, tipo:t}))}] | ContactosSection.tsx:700 | modalInteracao | ContactosSection.tsx:496 |
| botão ou clique | Botao: [onClick={() => setFormI((f: Livre) => ({...f, resultado:r}))}] | ContactosSection.tsx:713 | modalInteracao | ContactosSection.tsx:500 |
| campo | input {formI.data_interacao} | ContactosSection.tsx:724 | modalInteracao | ContactosSection.tsx:505 |
| campo | textarea "O que foi conversado? Qual o próximo passo?" | ContactosSection.tsx:733 | modalInteracao | ContactosSection.tsx:517 |
| campo | select {formI.oportunidade_id\|\|''} | ContactosSection.tsx:742 | modalInteracao | ContactosSection.tsx:509 |
| campo | input | ContactosSection.tsx:755 | modalInteracao E disabled={enviandoAudio} | ContactosSection.tsx:524 |
| botão ou clique | Botao: ⏳ Transcrevendo... 🎙️ Transcrever (IA) [onClick={transcreverAudio}] | ContactosSection.tsx:762 | modalInteracao E formI.audio_url E disabled={transcrevendo} | ContactosSection.tsx:528 |
| botão ou clique | Botao: Cancelar [onClick={() => setModalInteracao(null)}] | ContactosSection.tsx:778 | modalInteracao | ContactosSection.tsx:492 |
| botão ou clique | Botao: Salvando... Salvar Interação [onClick={salvarInteracao}] | ContactosSection.tsx:780 | modalInteracao E disabled={salvando \|\| enviandoAudio} | ContactosSection.tsx:491 |

## src/CrmAnexosWidget.tsx (14)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| mensagem | `Falha ao enviar ${falhas.length} arquivo${falhas.length>1?'s':''}:\n\n${falhas.join('\n')}` | CrmAnexosWidget.tsx:122 | se falhas.length > 0 | CrmAnexosWidget.tsx:125 |
| pergunta | 'Remover este arquivo?' | CrmAnexosWidget.tsx:130 | sempre | CrmAnexosWidget.tsx:133 |
| botão ou clique | div: Documentos e Imagens `· ${op.numero_edital}` Enviando... `${tipoAtual.label} — Anexar` todos os formatos… | CrmAnexosWidget.tsx:147 | sempre | CrmAnexosWidget.tsx:150 |
| arrastar | div: Documentos e Imagens `· ${op.numero_edital}` Enviando... `${tipoAtual.label} — Anexar` todos os formatos… | CrmAnexosWidget.tsx:149 | sempre | CrmAnexosWidget.tsx:150 |
| botão ou clique | Botao: "Fechar" [onClick={onClose}] | CrmAnexosWidget.tsx:160 | sempre | CrmAnexosWidget.tsx:150 |
| aba ou filtro | Chips {TIPOS.map(t => ({ id: t.id, rotulo: t.label, icone: t.icone }))} | CrmAnexosWidget.tsx:166 | sempre | CrmAnexosWidget.tsx:157 |
| campo | input | CrmAnexosWidget.tsx:171 | disabled={uploading} | CrmAnexosWidget.tsx:162 |
| aba ou filtro | Chips {[{ id: 'todos', rotulo: `Todos (${anexos.length})` }, ...TIPOS.filter(t => anexos.some(a => a.tipo ===… | CrmAnexosWidget.tsx:185 | anexos.length > 0 | CrmAnexosWidget.tsx:176 |
| link | (sem texto) | CrmAnexosWidget.tsx:219 | NÃO (loading) E NÃO (anexosFiltrados.length === 0) | CrmAnexosWidget.tsx:210 |
| link | Abrir | CrmAnexosWidget.tsx:228 | NÃO (loading) E NÃO (anexosFiltrados.length === 0) | CrmAnexosWidget.tsx:219 |
| botão ou clique | Botao: "Remover arquivo" [onClick={() => excluir(a.id, a.url)}] | CrmAnexosWidget.tsx:232 | NÃO (loading) E NÃO (anexosFiltrados.length === 0) | CrmAnexosWidget.tsx:223 |
| botão ou clique | Botao: Fechar [onClick={onClose}] | CrmAnexosWidget.tsx:245 | sempre | CrmAnexosWidget.tsx:152 |
| botão ou clique | Botao: … [onClick={() => setModal(true)}] | CrmAnexosWidget.tsx:279 | sempre | CrmAnexosWidget.tsx:263 |
| janela ou peça | ModalAnexos: [onClose={() => { setModal(false); loadCount(); }}] | CrmAnexosWidget.tsx:286 | modal | CrmAnexosWidget.tsx:273 |

## src/PassarCarteiraTela.tsx (13)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| pergunta | perguntaDaPassagem(nomeDe, destino.nome, cards.length, ops.length) | PassarCarteiraTela.tsx:42 | sempre | PassarCarteiraTela.tsx:45 |
| mensagem | linhas.join('\n') \|\| 'Nada mudou.' | PassarCarteiraTela.tsx:51 | sempre | PassarCarteiraTela.tsx:54 |
| botão ou clique | Botao: Marcar todos [onClick={() => marcar(itens.map(i => i.id), true)}] | PassarCarteiraTela.tsx:63 | itens.length > 0 | PassarCarteiraTela.tsx:66 |
| botão ou clique | Botao: Nenhum [onClick={() => marcar(itens.map(i => i.id), false)}] | PassarCarteiraTela.tsx:64 | itens.length > 0 | PassarCarteiraTela.tsx:67 |
| campo | input | PassarCarteiraTela.tsx:70 | itens.length > 0 | PassarCarteiraTela.tsx:73 |
| janela | "modal-overlay" | PassarCarteiraTela.tsx:79 | sempre | PassarCarteiraTela.tsx:82 |
| botão ou clique | BotaoFechar: [onClick={() => { if (!passando) onFechar(); }}] | PassarCarteiraTela.tsx:81 | sempre | PassarCarteiraTela.tsx:82 |
| aviso ou selo | <Faixa tom="erro" acao={<Botao pequeno onClick={carregar}>Tentar de novo</Botao>}> | PassarCarteiraTela.tsx:82 | erro | PassarCarteiraTela.tsx:89 |
| botão ou clique | Botao: Tentar de novo [onClick={carregar}] | PassarCarteiraTela.tsx:82 | erro | PassarCarteiraTela.tsx:89 |
| campo | select "carteira-de" | PassarCarteiraTela.tsx:88 | carteira | PassarCarteiraTela.tsx:95 |
| campo | select "carteira-para" | PassarCarteiraTela.tsx:95 | carteira | PassarCarteiraTela.tsx:102 |
| botão ou clique | Botao: Cancelar [onClick={onFechar}] | PassarCarteiraTela.tsx:107 | disabled={passando} | PassarCarteiraTela.tsx:87 |
| botão ou clique | Botao: Passando… Passar `Passar ${oQueVai(cards.length, ops.length)}` [onClick={() => { void passar(); }}] | PassarCarteiraTela.tsx:108 | disabled={!!motivo \|\| passando} | PassarCarteiraTela.tsx:84 |

