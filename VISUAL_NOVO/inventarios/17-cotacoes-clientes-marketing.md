# Inventário: etapa 17, Cotações, Clientes e Marketing

**Só desta tela:** `CotacoesTab.tsx`, `CotacoesFormularios.ts`, `ClientesTab.tsx`, `MarketingTab.tsx`.
**Compartilhados que elas usam (não mudam):** `ClienteUtils.tsx`, `FiscalClienteCampos.tsx` (também em Fiscal › Cadastros), `AcnTabShared.tsx`, `AuditSystem.tsx`, `FormacaoCalculo.ts`, `Interface.tsx`, `Feedback.tsx`.
**Telas em que aparecem:** cada uma na sua; o painel `CotacoesCrmPanel` e a janela Gerar Proposta aparecem também no card do CRM (aba Cotações).


Feito sobre `origin/main` 05c99eba. Rascunho de `inventario.cjs`: conferir linha por linha, dizer a função em português e preencher o destino.

## src/CotacoesTab.tsx (137)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| aviso ou selo | <Selo familia={FAMILIA_COTACAO[status!] \|\| 'neutro'} ponto={false}> | CotacoesTab.tsx:81 | sempre |  |
| mensagem | 'Permita pop-ups para gerar a proposta.' | CotacoesTab.tsx:302 | se !win |  |
| mensagem | 'A proposta foi aberta, mas o novo prazo de entrega NÃO foi gravado (' + error.message + ').' | CotacoesTab.tsx:308 | se proposta?.id && prazoEntrega !== (proposta?.prazo_entrega \|\| '') E se error |  |
| mensagem | 'Informe o e-mail do cliente.' | CotacoesTab.tsx:319 | se !emailCliente.trim() |  |
| janela | "modal-overlay acn-cot-overlay acn-cot-ov-emitir" | CotacoesTab.tsx:337 | sempre |  |
| botão ou clique | Botao: "Fechar" [onClick={onClose}] | CotacoesTab.tsx:341 | sempre |  |
| campo | input "Nome do órgão ou cliente..." | CotacoesTab.tsx:346 | sempre |  |
| campo | input "Ex: Reforma cela PCSC Palhoça" | CotacoesTab.tsx:353 | sempre |  |
| campo | input {validade} | CotacoesTab.tsx:359 | sempre |  |
| campo | input "Número da OP, OS ou PV..." | CotacoesTab.tsx:363 | sempre |  |
| campo | input "Ex: 15 dias úteis" | CotacoesTab.tsx:368 | sempre |  |
| campo | input {val} | CotacoesTab.tsx:378 | sempre |  |
| campo | input | CotacoesTab.tsx:387 | sempre |  |
| campo | input "email@cliente.com.br" | CotacoesTab.tsx:395 | sempre |  |
| botão ou clique | Botao: Enviar [onClick={enviarEmail}] | CotacoesTab.tsx:397 | sempre |  |
| botão ou clique | Botao: Cancelar [onClick={onClose}] | CotacoesTab.tsx:404 | sempre |  |
| botão ou clique | Botao: pdf Gerar PDF Gerar HTML [onClick={emitir}] | CotacoesTab.tsx:407 | sempre |  |
| mensagem | 'Erro: ' + error.message | CotacoesTab.tsx:456 | se precisaAprovacao E se error |  |
| mensagem | `Solicitação de aprovação enviada! Desconto de ${desconto}% aguardando aprovação.` | CotacoesTab.tsx:457 | se precisaAprovacao |  |
| mensagem | 'Erro: ' + error.message | CotacoesTab.tsx:473 | se error |  |
| mensagem | erroStatus ? 'Proposta salva, mas o status da cotação NÃO foi atualizado para "Proposta Gerada" (' + erroStat… | CotacoesTab.tsx:477 | sempre |  |
| botão ou clique | div: Gerar Proposta · Valor de Venda Impostos Desconto (%) % 0% % % 25% 50% Desconto - Valor Final Desconto a… | CotacoesTab.tsx:485 | sempre |  |
| botão ou clique | Botao: "Fechar" [onClick={onClose}] | CotacoesTab.tsx:492 | sempre |  |
| campo | input {desconto} | CotacoesTab.tsx:513 | sempre |  |
| aviso ou selo | Desconto acima do limite. Esta proposta precisará de aprovação do gestor . | CotacoesTab.tsx:538 | precisaAprovacao |  |
| campo | input "Ex: 15 dias úteis" | CotacoesTab.tsx:548 | sempre |  |
| campo | textarea {precisaAprovacao ? 'Explique o motivo do desconto extra...' : 'Observações para o cliente...'} | CotacoesTab.tsx:556 | sempre |  |
| botão ou clique | Botao: Cancelar [onClick={onClose}] | CotacoesTab.tsx:562 | sempre |  |
| botão ou clique | Botao: Salvando... Enviar para Aprovação Gerar Proposta [onClick={salvar}] | CotacoesTab.tsx:565 | disabled={salvando \|\| (precisaAprovacao && !obs.trim())} |  |
| mensagem | 'Não foi possível vincular a OP: ' + error.message | CotacoesTab.tsx:627 | se error |  |
| mensagem | 'Não foi possível desvincular a OP: ' + error.message | CotacoesTab.tsx:639 | se error |  |
| pergunta | 'Motivo da rejeição:' | CotacoesTab.tsx:651 | se status === 'rejeitado' |  |
| mensagem | 'Não foi possível registrar a resposta: ' + erroAprov.message | CotacoesTab.tsx:659 | se erroAprov |  |
| mensagem | 'Não foi possível aprovar a cotação (' + erroCot.message + ').' + (erroVolta ? '\n\nATENÇÃO: a solicitação fi… | CotacoesTab.tsx:665 | se status === 'aprovado' E se erroCot |  |
| botão ou clique | div: COTAÇÃO · — · OP: Ver no CRM PREÇO DE VENDA CUSTO TOTAL MARGEM ( ) Item Qt Fornecedor Marca Custo Markup… | CotacoesTab.tsx:693 | sempre |  |
| botão ou clique | Botao: Ver no CRM [onClick={() => onOpenCrm && onOpenCrm(cotacao.crm_oportunidade_id!)}] | CotacoesTab.tsx:707 | cotacao.crm_oportunidade_id |  |
| botão ou clique | Botao: "Fechar" [onClick={onClose}] | CotacoesTab.tsx:715 | sempre |  |
| coluna | Item | CotacoesTab.tsx:746 | sempre |  |
| coluna | Qt | CotacoesTab.tsx:747 | sempre |  |
| coluna | Fornecedor | CotacoesTab.tsx:748 | verFornec |  |
| coluna | Marca | CotacoesTab.tsx:749 | verFornec |  |
| coluna | Custo | CotacoesTab.tsx:750 | verCustos |  |
| coluna | Markup | CotacoesTab.tsx:751 | verMarkup |  |
| coluna | Preço Unit. | CotacoesTab.tsx:752 | sempre |  |
| coluna | Total | CotacoesTab.tsx:753 | sempre |  |
| botão ou clique | Botao: Desvincular [onClick={desvincularOp}] | CotacoesTab.tsx:792 | cotacao.opl_numero E isAdmin |  |
| campo | input "Buscar OP pelo número..." | CotacoesTab.tsx:799 | NÃO (cotacao.opl_numero) |  |
| botão ou clique | div: [onClick={() => vincularOp(op)}] | CotacoesTab.tsx:805 | NÃO (cotacao.opl_numero) E opOpts.length > 0 |  |
| aviso ou selo | Não foi possível ler as propostas e as solicitações de aprovação desta cotação ( ). Isso não quer dizer que n… | CotacoesTab.tsx:817 | erroLeitura |  |
| botão ou clique | Botao: Aprovar [onClick={() => responderSolicitacao(a, 'aprovado')}] | CotacoesTab.tsx:837 | aprovacoes.length > 0 E podeAprovar && a.status === 'pendente' |  |
| botão ou clique | Botao: Rejeitar [onClick={() => responderSolicitacao(a, 'rejeitado')}] | CotacoesTab.tsx:840 | aprovacoes.length > 0 E podeAprovar && a.status === 'pendente' |  |
| botão ou clique | Botao: Emitir [onClick={() => setEmitindoProposta(p)}] | CotacoesTab.tsx:865 | propostas.length > 0 |  |
| janela ou peça | ModalEmitirProposta: [onClose={() => setEmitindoProposta(null)}] | CotacoesTab.tsx:880 | emitindoProposta |  |
| botão ou clique | Botao: Gerar Proposta / Desconto [onClick={() => onAbrirDesconto && onAbrirDesconto()}] | CotacoesTab.tsx:890 | sempre |  |
| botão ou clique | Botao: Fechar [onClick={onClose}] | CotacoesTab.tsx:893 | sempre |  |
| pergunta | 'Motivo da rejeição:' | CotacoesTab.tsx:928 | se decisao === 'rejeitado' |  |
| mensagem | 'Não foi possível registrar a resposta: ' + erroAprov.message | CotacoesTab.tsx:937 | se erroAprov |  |
| mensagem | 'Não foi possível aprovar a cotação (' + erroCot.message + ').' + (erroVolta ? '\n\nATENÇÃO: a solicitação fi… | CotacoesTab.tsx:942 | se decisao === 'aprovado' E se erroCot |  |
| botão ou clique | div: Aprovações Pendentes Não foi possível ler as aprovações pendentes ( ). Isso não quer dizer que não haja … | CotacoesTab.tsx:955 | sempre |  |
| botão ou clique | Botao: "Fechar" [onClick={onClose}] | CotacoesTab.tsx:959 | sempre |  |
| aviso ou selo | Não foi possível ler as aprovações pendentes ( ). Isso não quer dizer que não haja nenhuma ; a lista abaixo é… | CotacoesTab.tsx:963 | erroLeitura |  |
| botão ou clique | Botao: Tentar de novo [onClick={carregar}] | CotacoesTab.tsx:963 | erroLeitura |  |
| botão ou clique | Botao: Aprovar [onClick={() => responder(a, 'aprovado')}] | CotacoesTab.tsx:983 | sempre |  |
| botão ou clique | Botao: Rejeitar [onClick={() => responder(a, 'rejeitado')}] | CotacoesTab.tsx:986 | sempre |  |
| mensagem | 'Informe o nome da proposta.' | CotacoesTab.tsx:1016 | se !nome.trim() |  |
| mensagem | 'Erro ao salvar: ' + error.message | CotacoesTab.tsx:1032 | se error |  |
| mensagem | 'Proposta combinada salva!' | CotacoesTab.tsx:1033 | sempre |  |
| janela | "modal-overlay acn-cot-overlay acn-cot-ov-comb" | CotacoesTab.tsx:1039 | sempre |  |
| botão ou clique | Botao: "Fechar" [onClick={onClose}] | CotacoesTab.tsx:1046 | sempre |  |
| campo | input {nome} | CotacoesTab.tsx:1069 | sempre |  |
| campo | input {desconto} | CotacoesTab.tsx:1077 | sempre |  |
| botão ou clique | Botao: Cancelar [onClick={onClose}] | CotacoesTab.tsx:1098 | sempre |  |
| botão ou clique | Botao: Salvando... Salvar Proposta Combinada [onClick={salvar}] | CotacoesTab.tsx:1101 | disabled={salvando} |  |
| pergunta | 'este produto da cotação' | CotacoesTab.tsx:1142 | sempre |  |
| mensagem | 'Não foi possível ler a composição de: ' + falhasBom.join('; ') + '.\n\nA cotação NÃO foi criada, para não sa… | CotacoesTab.tsx:1192 | se falhasBom.length |  |
| mensagem | 'Erro ao salvar: ' + error.message | CotacoesTab.tsx:1214 | se error |  |
| botão ou clique | div: Nova Cotação — Catálogo de Produtos Selecione produtos do catálogo configurado CLIENTE / ÓRGÃO * OP/OS (… | CotacoesTab.tsx:1222 | sempre |  |
| botão ou clique | Botao: "Fechar" [onClick={onClose}] | CotacoesTab.tsx:1230 | sempre |  |
| campo | input "Nome do cliente..." | CotacoesTab.tsx:1238 | sempre |  |
| campo | input "Ex: 1212.2608" | CotacoesTab.tsx:1243 | sempre |  |
| campo | input "Digite o nome do produto..." | CotacoesTab.tsx:1251 | sempre |  |
| aviso ou selo | Não foi possível buscar no catálogo ( ). Isso não quer dizer que o produto não exista. | CotacoesTab.tsx:1255 | erroBusca |  |
| botão ou clique | div: `${p.codigo} · ` · Garantia: m `R$ ${Number(p.preco_venda).toLocaleString('pt-BR',{minimumFractionDigits… | CotacoesTab.tsx:1261 | resultados.length > 0 |  |
| campo | input {qt} | CotacoesTab.tsx:1295 | selecionados.length > 0 |  |
| botão ou clique | Botao: "Remover produto" [onClick={() => removeItem(produto.id)}] | CotacoesTab.tsx:1303 | selecionados.length > 0 |  |
| botão ou clique | Botao: Cancelar [onClick={onClose}] | CotacoesTab.tsx:1321 | sempre |  |
| botão ou clique | Botao: Criando... Criar Cotação [onClick={salvar}] | CotacoesTab.tsx:1324 | disabled={salvando \|\| !nomeCliente.trim() \|\| selecionados.length === 0} |  |
| link e endereço | useAbaNoEndereco({ tela: 'cotacoes' }) | CotacoesTab.tsx:1340 | sempre |  |
| mensagem | 'Não foi possível alterar o setor: ' + (error?.message \|\| 'nenhuma formação foi alterada. Atualize a tela e… | CotacoesTab.tsx:1408 | se error \|\| !mudou?.length |  |
| botão ou clique | Botao: Aprovações Pendentes [onClick={() => setModalAprovs(true)}] | CotacoesTab.tsx:1447 | podeAprovar && pendCount > 0 |  |
| botão ou clique | Botao: Combinar em Proposta ( ) [onClick={() => setModalCombinar(true)}] | CotacoesTab.tsx:1453 | selecionadas.length >= 2 |  |
| botão ou clique | Botao: Completo Simplificado [onClick={() => setSimplificada(v => !v)}] | CotacoesTab.tsx:1457 | sempre |  |
| botão ou clique | Botao: Nova Cotação [onClick={() => setModalNovaCotacao(true)}] | CotacoesTab.tsx:1460 | sempre |  |
| botão ou clique | Botao: Atualizar [onClick={() => { carregarCotacoes(); carregarPendentes(); }}] | CotacoesTab.tsx:1463 | sempre |  |
| aba ou filtro | Abas {[ { id:'todas', rotulo:'Todas', icone: mdiFormatListBulleted, contagem: cotacoes.length }, { id:'avulsa… | CotacoesTab.tsx:1468 | sempre |  |
| campo | input "Buscar por nome, número, OP..." | CotacoesTab.tsx:1478 | sempre |  |
| campo | select {filtroStatus} | CotacoesTab.tsx:1480 | sempre |  |
| aviso ou selo | Não foi possível ler as cotações ( ). Isso não quer dizer que não haja cotação ; a lista abaixo é a da última… | CotacoesTab.tsx:1489 | erroLista |  |
| botão ou clique | Botao: Tentar de novo [onClick={() => carregarCotacoes()}] | CotacoesTab.tsx:1489 | erroLista |  |
| aviso ou selo | Não foi possível ler as aprovações pendentes ( ). O número de aprovações esperando pode estar desatualizado. | CotacoesTab.tsx:1492 | erroPendentes |  |
| aviso ou selo | Não foi possível ler a configuração de visibilidade ( ). Custos, fornecedores e markup ficam ocultos até a le… | CotacoesTab.tsx:1495 | erroConfig |  |
| aviso ou selo | Alguns campos desta cotação estão ocultos por configuração do administrador. | CotacoesTab.tsx:1500 | isVendedor && (!cfg.verCustos \|\| !cfg.verFornec \|\| !cfg.verMarkup) |  |
| coluna | (sem texto) | CotacoesTab.tsx:1517 | NÃO (carregando) E NÃO (cotacoesFiltradas.length === 0) |  |
| campo | input | CotacoesTab.tsx:1518 | NÃO (carregando) E NÃO (cotacoesFiltradas.length === 0) |  |
| coluna | Número | CotacoesTab.tsx:1522 | NÃO (carregando) E NÃO (cotacoesFiltradas.length === 0) |  |
| coluna | Nome | CotacoesTab.tsx:1523 | NÃO (carregando) E NÃO (cotacoesFiltradas.length === 0) |  |
| coluna | Status | CotacoesTab.tsx:1524 | NÃO (carregando) E NÃO (cotacoesFiltradas.length === 0) |  |
| coluna | Setor | CotacoesTab.tsx:1525 | NÃO (carregando) E NÃO (cotacoesFiltradas.length === 0) E podeMarcarSetor |  |
| coluna | Tipo | CotacoesTab.tsx:1526 | NÃO (carregando) E NÃO (cotacoesFiltradas.length === 0) E !simplificada |  |
| coluna | Empresa | CotacoesTab.tsx:1527 | NÃO (carregando) E NÃO (cotacoesFiltradas.length === 0) E !simplificada |  |
| coluna | OP | CotacoesTab.tsx:1528 | NÃO (carregando) E NÃO (cotacoesFiltradas.length === 0) E !simplificada |  |
| coluna | Valor Total | CotacoesTab.tsx:1529 | NÃO (carregando) E NÃO (cotacoesFiltradas.length === 0) |  |
| coluna | % Impostos | CotacoesTab.tsx:1530 | NÃO (carregando) E NÃO (cotacoesFiltradas.length === 0) |  |
| coluna | Criado em | CotacoesTab.tsx:1531 | NÃO (carregando) E NÃO (cotacoesFiltradas.length === 0) E !simplificada |  |
| coluna | Ação | CotacoesTab.tsx:1532 | NÃO (carregando) E NÃO (cotacoesFiltradas.length === 0) |  |
| campo | input | CotacoesTab.tsx:1547 | NÃO (carregando) E NÃO (cotacoesFiltradas.length === 0) |  |
| botão ou clique | Botao: — [onClick={() => onAbrirCrmCard(c.crm_oportunidade_id!)}] | CotacoesTab.tsx:1552 | NÃO (carregando) E NÃO (cotacoesFiltradas.length === 0) E c.crm_oportunidade_id && onAbrirCrmCard |  |
| botão ou clique | td: — setor de quem criou — 🔒 Reservada (Admin, gerentes e quem criou) [onClick={e => e.stopPropagation()}] | CotacoesTab.tsx:1565 | NÃO (carregando) E NÃO (cotacoesFiltradas.length === 0) E podeMarcarSetor |  |
| campo | select {setorMarcado(c)} | CotacoesTab.tsx:1566 | NÃO (carregando) E NÃO (cotacoesFiltradas.length === 0) E podeMarcarSetor |  |
| botão ou clique | Botao: Ver [onClick={() => setModalDetalhe(c)}] | CotacoesTab.tsx:1592 | NÃO (carregando) E NÃO (cotacoesFiltradas.length === 0) |  |
| janela ou peça | ModalDetalhe: [onClose={() => { marcarCotacaoLida(); if (modalDetalhe?.id) marcarC…] | CotacoesTab.tsx:1604 | modalDetalhe |  |
| janela ou peça | ModalDesconto: [onClose={() => setModalDesc(null)}] | CotacoesTab.tsx:1621 | modalDesc |  |
| janela ou peça | PainelAprovacoes: [onClose={() => { setModalAprovs(false); carregarPendentes(); carreg…] | CotacoesTab.tsx:1632 | modalAprovs |  |
| janela ou peça | ModalCombinarPropostas: [onClose={() => setModalCombinar(false)}] | CotacoesTab.tsx:1639 | modalCombinar && selecionadas.length >= 2 |  |
| janela ou peça | ModalNovaCotacao: [onClose={() => setModalNovaCotacao(false)}] | CotacoesTab.tsx:1648 | modalNovaCotacao |  |
| aviso ou selo | Não foi possível ler as cotações deste card ( ). Isso não quer dizer que não haja cotação vinculada. | CotacoesTab.tsx:1691 | se cotacoes.length === 0 E erroLeitura |  |
| botão ou clique | Botao: Tentar de novo [onClick={carregar}] | CotacoesTab.tsx:1691 | se cotacoes.length === 0 E erroLeitura |  |
| aviso ou selo | Não foi possível reler as cotações deste card ( ); a lista abaixo é a da última leitura que deu certo. | CotacoesTab.tsx:1700 | erroLeitura |  |
| botão ou clique | Botao: Tentar de novo [onClick={carregar}] | CotacoesTab.tsx:1700 | erroLeitura |  |
| coluna | Item | CotacoesTab.tsx:1738 | itens.length > 0 |  |
| coluna | Qt | CotacoesTab.tsx:1739 | itens.length > 0 |  |
| coluna | Fornecedor | CotacoesTab.tsx:1740 | itens.length > 0 E verFornec |  |
| coluna | Markup | CotacoesTab.tsx:1741 | itens.length > 0 E verMarkup |  |
| coluna | Custo | CotacoesTab.tsx:1742 | itens.length > 0 E verCustos |  |
| coluna | Total | CotacoesTab.tsx:1743 | itens.length > 0 |  |
| botão ou clique | Botao: Gerar Proposta [onClick={() => setModalDesc(c)}] | CotacoesTab.tsx:1770 | sempre |  |
| janela ou peça | ModalDesconto: [onClose={() => setModalDesc(null)}] | CotacoesTab.tsx:1778 | modalDesc |  |

## src/ClientesTab.tsx (51)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| campo | CampoTelefone "Telefone / WhatsApp" | ClientesTab.tsx:48 | disabled={readonly} |  |
| campo | select {t.tipo} | ClientesTab.tsx:51 | disabled={readonly} |  |
| botão ou clique | Botao: × [onClick={async () => { if (!await confirmarRemocao('este telefone',…] | ClientesTab.tsx:56 | !readonly && list.length > 1 |  |
| pergunta | 'este telefone' | ClientesTab.tsx:57 | !readonly && list.length > 1 |  |
| botão ou clique | Botao: + Telefone [onClick={() => setList((l) => [...l, { numero:'', tipo:'Celular' }]…] | ClientesTab.tsx:62 | !readonly |  |
| campo | input "email@exemplo.com" | ClientesTab.tsx:77 | disabled={readonly} |  |
| campo | select {e.tipo} | ClientesTab.tsx:80 | disabled={readonly} |  |
| botão ou clique | Botao: × [onClick={async () => { if (!await confirmarRemocao('este e-mail', !…] | ClientesTab.tsx:85 | !readonly && list.length > 1 |  |
| pergunta | 'este e-mail' | ClientesTab.tsx:86 | !readonly && list.length > 1 |  |
| botão ou clique | Botao: + Email [onClick={() => setList((l) => [...l, { email:'', tipo:'Contato' }])}] | ClientesTab.tsx:91 | !readonly |  |
| mensagem | 'Nome obrigatório!' | ClientesTab.tsx:130 | se !f.nome.trim() |  |
| mensagem | recusaCep | ClientesTab.tsx:133 | se recusaCep |  |
| mensagem | recusaTel | ClientesTab.tsx:136 | se recusaTel |  |
| mensagem | 'Não foi possível salvar o cliente: ' + error.message | ClientesTab.tsx:168 | se error |  |
| campo | input {placeholder\|\|''} | ClientesTab.tsx:174 | disabled={readonly} |  |
| botão ou clique | Botao: PF Pessoa Física Pessoa Jurídica [onClick={() => !readonly && set('tipo', t)}] | ClientesTab.tsx:191 | disabled={readonly} |  |
| botão ou clique | Botao: Ver empresa → [onClick={() => onEditarVinculado(f.empresa_id)}] | ClientesTab.tsx:247 | f.tipo === 'PF' E readonly E f.empresa_id E onEditarVinculado |  |
| campo | ClienteAutocomplete "Buscar empresa cadastrada (PJ)..." | ClientesTab.tsx:257 | f.tipo === 'PF' E NÃO (readonly) |  |
| botão ou clique | Botao: ✕ Remover vínculo [onClick={() => { set('empresa_id', null); set('_empresa_nome', '');…] | ClientesTab.tsx:268 | f.tipo === 'PF' E NÃO (readonly) E f.empresa_id |  |
| campo | select {f.estado\|\|''} | ClientesTab.tsx:309 | disabled={readonly} |  |
| campo | CampoCep | ClientesTab.tsx:316 | sempre |  |
| campo | RichTextInput "Informações adicionais... (selecione um trecho pra formatar)" | ClientesTab.tsx:327 | disabled={readonly} |  |
| botão ou clique | Botao: Ver → [onClick={() => onEditarVinculado(pf.id)}] | ClientesTab.tsx:364 | f.tipo === 'PJ' && initial?.id E NÃO (loadingContatos) E NÃO (erroContatos) E NÃO (contatosVinculados.length === 0) E onEditarVinculado |  |
| botão ou clique | Botao: Salvando... ✓ Salvar Alterações ✓ Cadastrar Cliente [onClick={salvar}] | ClientesTab.tsx:379 | !readonly E disabled={salvando} |  |
| botão ou clique | Botao: Cancelar [onClick={onCancel}] | ClientesTab.tsx:382 | !readonly |  |
| botão ou clique | Botao: Fechar [onClick={onCancel}] | ClientesTab.tsx:387 | readonly |  |
| pergunta | `Excluir cliente "${c.nome}"? Esta ação não pode ser desfeita.` | ClientesTab.tsx:430 | sempre |  |
| mensagem | error.code === '23503' ? `O cliente "${c.nome}" não pode ser excluído: está ligado a oportunidades ou vendas … | ClientesTab.tsx:435 | se error |  |
| mensagem | 'Não foi possível abrir o cadastro: ' + (error?.message \|\| 'cadastro não encontrado') | ClientesTab.tsx:446 | se error \|\| !data |  |
| botão ou clique | Botao: + Novo Cliente [onClick={() => { setModalForm({}); setModoForm('novo'); }}] | ClientesTab.tsx:463 | podeEditar |  |
| botão ou clique | Botao: ↻ [onClick={load}] | ClientesTab.tsx:468 | sempre |  |
| campo | input "Buscar por nome, CNPJ/CPF, empresa, cidade..." | ClientesTab.tsx:475 | sempre |  |
| aba ou filtro | Chips {[ { id: '', rotulo: 'Todos' }, { id: 'PF', rotulo: 'PF', icone: mdiAccountOutline }, { id: 'PJ', rotul… | ClientesTab.tsx:479 | sempre |  |
| aviso ou selo | Não foi possível ler os clientes ( ). | ClientesTab.tsx:486 | erroLista |  |
| aviso ou selo | Mostrando só os primeiros clientes. Use a busca ou o filtro para achar os outros. | ClientesTab.tsx:488 | clientes.length >= LIMITE_LISTA |  |
| coluna | Tipo | ClientesTab.tsx:501 | NÃO (loading) E NÃO (clientes.length === 0) |  |
| coluna | Nome | ClientesTab.tsx:502 | NÃO (loading) E NÃO (clientes.length === 0) |  |
| coluna | Empresa / CNPJ | ClientesTab.tsx:503 | NÃO (loading) E NÃO (clientes.length === 0) |  |
| coluna | Vínculo PF↔PJ | ClientesTab.tsx:504 | NÃO (loading) E NÃO (clientes.length === 0) |  |
| coluna | Telefone(s) | ClientesTab.tsx:505 | NÃO (loading) E NÃO (clientes.length === 0) |  |
| coluna | Email(s) | ClientesTab.tsx:506 | NÃO (loading) E NÃO (clientes.length === 0) |  |
| coluna | Cidade / UF | ClientesTab.tsx:507 | NÃO (loading) E NÃO (clientes.length === 0) |  |
| coluna | Ações | ClientesTab.tsx:508 | NÃO (loading) E NÃO (clientes.length === 0) |  |
| aviso ou selo | PJ PJ PF | ClientesTab.tsx:515 | NÃO (loading) E NÃO (clientes.length === 0) |  |
| botão ou clique | Botao: — [onClick={() => abrirPorId(c.empresa_id!)}] | ClientesTab.tsx:529 | NÃO (loading) E NÃO (clientes.length === 0) E c.tipo === 'PF' && c.empresa_id |  |
| botão ou clique | Botao: Ver [onClick={() => abrirModal(c, 'ver')}] | ClientesTab.tsx:554 | NÃO (loading) E NÃO (clientes.length === 0) |  |
| botão ou clique | Botao: ✏️ [onClick={() => abrirModal(c, 'editar')}] | ClientesTab.tsx:560 | NÃO (loading) E NÃO (clientes.length === 0) E podeEditar |  |
| botão ou clique | Botao: 🗑 [onClick={() => excluir(c)}] | ClientesTab.tsx:565 | NÃO (loading) E NÃO (clientes.length === 0) E podeEditar E podeExcluir |  |
| botão ou clique | div: novo + Novo Cliente editar ✏️ Editar Cliente Dados do Cliente [onClick={e => { if (e.target===e.currentT… | ClientesTab.tsx:585 | modalForm !== null |  |
| aviso ou selo | Acesso somente de visualização. Contate um administrador para editar. | ClientesTab.tsx:601 | modalForm !== null E modoForm==='ver' && !podeEditar |  |
| botão ou clique | Botao: ✏️ Editar este cadastro [onClick={() => setModoForm('editar')}] | ClientesTab.tsx:606 | modalForm !== null E modoForm==='ver' && podeEditar |  |

## src/MarketingTab.tsx (41)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| aviso ou selo | ✓ ▶ ○ | MarketingTab.tsx:60 | sempre |  |
| botão ou clique | tr: — — — Foto 📷 Video 🎬 📷🎬 — — — Pendente REALIZADO Pendente CANCELAR Pendente REABRIR [onClick={marcarV… | MarketingTab.tsx:79 | sempre |  |
| aviso ou selo | Foto 📷 Video 🎬 📷🎬 | MarketingTab.tsx:85 | sempre |  |
| aviso ou selo | <Selo familia={FAMILIA_PEDIDO[p.status] \|\| 'neutro'}> | MarketingTab.tsx:93 | sempre |  |
| botão ou clique | Botao: REALIZADO [onClick={()=>atualizarStatusPedido(p,'Realizado')}] | MarketingTab.tsx:98 | p.status === 'Pendente' |  |
| botão ou clique | Botao: CANCELAR [onClick={()=>atualizarStatusPedido(p,'Cancelado')}] | MarketingTab.tsx:101 | p.status === 'Pendente' |  |
| botão ou clique | Botao: REABRIR [onClick={()=>atualizarStatusPedido(p,'Pendente')}] | MarketingTab.tsx:104 | p.status !== 'Pendente' |  |
| mensagem | 'Informe a observacao!' | MarketingTab.tsx:131 | se !novaObs.trim() |  |
| mensagem | 'Erro: ' + error.message | MarketingTab.tsx:140 | se error |  |
| botão ou clique | div: — ENVIO DIRETO registro s [onClick={toggleExpand}] | MarketingTab.tsx:162 | sempre |  |
| aviso ou selo | <Selo familia={familiaDaOp(opl.status_geral)} ponto={false}> | MarketingTab.tsx:167 | sempre |  |
| aviso ou selo | ENVIO DIRETO | MarketingTab.tsx:168 | opl.item_envio |  |
| campo | textarea "Descreva a intervencao / material criado / observacao..." | MarketingTab.tsx:207 | expanded |  |
| botão ou clique | Botao: + Registrar [onClick={salvarIntervencao}] | MarketingTab.tsx:210 | expanded E disabled={salvando} |  |
| link e endereço | useAbaNoEndereco({ tela: 'marketing' }) | MarketingTab.tsx:226 | sempre |  |
| atualização periódica | intervaloVisivel(()=>fetchAll(true), 60000) | MarketingTab.tsx:234 | sempre |  |
| mensagem | 'Preencha local e categoria!' | MarketingTab.tsx:254 | se !pedidoForm.local_registro \|\| !pedidoForm.categoria |  |
| mensagem | 'Erro: ' + error.message | MarketingTab.tsx:261 | se error |  |
| mensagem | 'Não foi possível mudar o status do pedido: ' + error.message | MarketingTab.tsx:273 | se error |  |
| aba ou filtro | Abas {[ { id: 'opls', icone: mdiCameraOutline, rotulo: `OPs Liberadas para Divulgação (${opls.length})` }, { … | MarketingTab.tsx:293 | sempre |  |
| aviso ou selo | Não foi possível ler ; . A lista abaixo pode estar desatualizada. | MarketingTab.tsx:298 | itensFalha.length > 0 |  |
| aba ou filtro | Chips {['Todos','Em Andamento','Em Producao','Concluidas'].map(f => ({ id: f, rotulo: f }))} | MarketingTab.tsx:306 | aba === 'opls' |  |
| botão ou clique | Botao: + Novo Pedido [onClick={()=>{setPedidoForm(PEDIDO_VAZIO);setShowFormPedido(!showFo…] | MarketingTab.tsx:343 | aba === 'pedidos' |  |
| campo | input "Ex: Linha de producao, Patio, Sala de montagem..." | MarketingTab.tsx:356 | aba === 'pedidos' E showFormPedido |  |
| campo | select {pedidoForm.hora_turno} | MarketingTab.tsx:361 | aba === 'pedidos' E showFormPedido |  |
| campo | select {pedidoForm.tipo} | MarketingTab.tsx:367 | aba === 'pedidos' E showFormPedido |  |
| campo | select {pedidoForm.categoria} | MarketingTab.tsx:375 | aba === 'pedidos' E showFormPedido |  |
| campo | input "Numero da OPL ou OPD..." | MarketingTab.tsx:381 | aba === 'pedidos' E showFormPedido |  |
| campo | input "Detalhe o que deve ser registrado..." | MarketingTab.tsx:386 | aba === 'pedidos' E showFormPedido |  |
| botão ou clique | Botao: Salvando... CRIAR PEDIDO [onClick={salvarPedido}] | MarketingTab.tsx:391 | aba === 'pedidos' E showFormPedido E disabled={salvandoPedido} |  |
| botão ou clique | Botao: Cancelar [onClick={()=>setShowFormPedido(false)}] | MarketingTab.tsx:394 | aba === 'pedidos' E showFormPedido |  |
| coluna | Data | MarketingTab.tsx:407 | aba === 'pedidos' E NÃO (pedidos.length === 0) |  |
| coluna | OP | MarketingTab.tsx:407 | aba === 'pedidos' E NÃO (pedidos.length === 0) |  |
| coluna | Local | MarketingTab.tsx:407 | aba === 'pedidos' E NÃO (pedidos.length === 0) |  |
| coluna | Horario/Turno | MarketingTab.tsx:407 | aba === 'pedidos' E NÃO (pedidos.length === 0) |  |
| coluna | Tipo | MarketingTab.tsx:408 | aba === 'pedidos' E NÃO (pedidos.length === 0) |  |
| coluna | Categoria | MarketingTab.tsx:408 | aba === 'pedidos' E NÃO (pedidos.length === 0) |  |
| coluna | Observacoes | MarketingTab.tsx:408 | aba === 'pedidos' E NÃO (pedidos.length === 0) |  |
| coluna | Solicitante | MarketingTab.tsx:408 | aba === 'pedidos' E NÃO (pedidos.length === 0) |  |
| coluna | Status | MarketingTab.tsx:408 | aba === 'pedidos' E NÃO (pedidos.length === 0) |  |
| coluna | Acao | MarketingTab.tsx:408 | aba === 'pedidos' E NÃO (pedidos.length === 0) |  |

