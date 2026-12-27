# Inventário: etapa 23, Dossiê NFC (primeira fatia)

**Só desta tela:** `VeiculosNfcTab.tsx`.
**Compartilhados que ela usa (não mudam):** `ArquivoPrivadoTela.tsx` (o Baixar do manual), `Feedback.tsx`, `Interface.tsx`, `SearchUtils.ts`, `utils/permissoes.ts`.
**Telas em que aparece:** só Dossiê NFC (`#/nfc`). Ninguém manda recado para ela e nenhum registro tem endereço próprio.

Feito sobre `origin/main` 1b5e4db3, em 26/12/2026. Testes de antes: não havia nenhum desta tela (os dos portais do cliente são outros arquivos e não mudam).

**O que o rascunho não pega:** a lista e o subtítulo contam veículos, garantias ativas e expiradas; Carregando; Buscando; escolher a OP preenche só os campos ainda vazios; mudar a data de entrega recalcula o vencimento de cada produto; a resposta de uma busca antiga não passa por cima da nova; Enter e F5 não fazem nada; a tela não se relê sozinha; o Editar de dentro do dossiê aparece para todos, o da linha da tabela só para quem é Admin, Gerente ou Gerente Comercial.

**Mudou de forma (mesma condição, nada saiu):**

| antes | agora |
|---|---|
| tabela com o dossiê numa janela | Lista com o dossiê ao lado, ou Tabela com as mesmas sete colunas e o dossiê na janela |
| subtítulo com o total, ativas e expiradas; filtro numa lista | três botões de filtro com a contagem (acompanha a busca) |
| lápis e lixeira de cada linha, só para Admin, Gerente e Gerente Comercial | os mesmos na Tabela; no dossiê, Editar para todos e Excluir para esses três, como era |
| Carregando no lugar da tabela a cada Atualizar | a lista fica à vista e Editar e Excluir esperam a releitura |
| Copiar URL avisava numa mensagem; Copiar Link, no botão | os dois confirmam no próprio botão; copiar que falha avisa |
| clicar fora fecha as três janelas | igual, com a pergunta de sempre quando há algo digitado; o X da edição também pergunta; Cancelar fecha direto |
| linhas clicáveis da busca de OP e de produto | botões (também pelo teclado) |

**Consultas e gravações:** as mesmas. Saiu `desativarVeiculo` (update de `ativo`), que nenhum botão chamava.

**Defeitos antigos corrigidos:** limpar a OP vinculada e salvar quebrava o Salvar (ficava parado); depois de Novo Link, reabrir o dossiê mostrava o link antigo, que já não vale; com a releitura recusada depois de salvar, a ficha ficava com os dados de antes.

## src/VeiculosNfcTab.tsx (82)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| mensagem | 'Não foi possível copiar. Selecione o endereço e copie à mão.' | VeiculosNfcTab.tsx:27 | sempre | VeiculosNfcFicha.tsx:30 |
| chega de fora | 'mousedown' | VeiculosNfcTab.tsx:69 | sempre | VeiculosNfcJanelas.tsx:30 |
| campo | input "Ex: OP-2024-0042 ou Polícia Civil..." | VeiculosNfcTab.tsx:116 | sempre | VeiculosNfcJanelas.tsx:65 |
| botão ou clique | Botao: ✕ [onClick={limpar}] | VeiculosNfcTab.tsx:123 | busca | VeiculosNfcTab.tsx:115 |
| botão ou clique | div: `Chassi: ${r.chassi}` · [onClick={() => selecionar(r)}] | VeiculosNfcTab.tsx:148 | aberto E NÃO (buscando) E NÃO (erroBusca) E NÃO (resultados.length === 0) | VeiculosNfcJanelas.tsx:76 |
| botão ou clique | div: MÓDULO NFC 🏷️ Gravar Tag NFC Chassi: ✕ URL A GRAVAR NA ETIQUETA ✅ Copiado! 📋 Copiar URL OPÇÃO 1 — GRAV… | VeiculosNfcTab.tsx:215 | sempre | VeiculosNfcTab.tsx:115 |
| botão ou clique | Botao: ✕ [onClick={onClose}] | VeiculosNfcTab.tsx:226 | sempre | VeiculosNfcTab.tsx:115 |
| botão ou clique | Botao: ✅ Copiado! 📋 Copiar URL [onClick={copiarUrl}] | VeiculosNfcTab.tsx:245 | sempre | VeiculosNfcFicha.tsx:53 |
| botão ou clique | Botao: 📡 Aproxime a tag NFC agora... 🏷️ Gravar Tag Agora [onClick={gravarViaNfc}] | VeiculosNfcTab.tsx:257 | disabled={gravando} | VeiculosNfcJanelas.tsx:96 |
| botão ou clique | Botao: Fechar [onClick={onClose}] | VeiculosNfcTab.tsx:317 | sempre | VeiculosNfcTab.tsx:82 |
| mensagem | 'Chassi obrigatório.' | VeiculosNfcTab.tsx:412 | se !form.chassi.trim() | VeiculosNfcJanelas.tsx:214 |
| mensagem | error.code === '23505' ? 'Já existe um veículo com este chassi. Confira o chassi ou abra o veículo que já est… | VeiculosNfcTab.tsx:439 | se error | VeiculosNfcJanelas.tsx:241 |
| campo | input {form[key]} | VeiculosNfcTab.tsx:449 | sempre | VeiculosNfcJanelas.tsx:249 |
| botão ou clique | div: ✏️ Editar Veículo ➕ Novo Veículo NFC ✕ Chassi * chassi text Ex: 9BWZZZ377VT004251 Placa placa text Ex: A… | VeiculosNfcTab.tsx:456 | sempre | VeiculosNfcTab.tsx:115 |
| botão ou clique | Botao: ✕ [onClick={onClose}] | VeiculosNfcTab.tsx:463 | sempre | VeiculosNfcTab.tsx:115 |
| campo | OplAutocomplete | VeiculosNfcTab.tsx:473 | sempre | VeiculosNfcJanelas.tsx:17 |
| campo | input "Buscar produto para adicionar..." | VeiculosNfcTab.tsx:499 | sempre | VeiculosNfcJanelas.tsx:280 |
| botão ou clique | div: meses [onClick={() => addProduto(p)}] | VeiculosNfcTab.tsx:508 | prodResults.length > 0 | VeiculosNfcJanelas.tsx:284 |
| coluna | Produto | VeiculosNfcTab.tsx:531 | NÃO (prodGar.length === 0) | VeiculosNfcFicha.tsx:165 |
| coluna | Garantia | VeiculosNfcTab.tsx:532 | NÃO (prodGar.length === 0) | VeiculosNfcJanelas.tsx:292 |
| coluna | Vence em | VeiculosNfcTab.tsx:533 | NÃO (prodGar.length === 0) | VeiculosNfcFicha.tsx:165 |
| coluna | (sem texto) | VeiculosNfcTab.tsx:534 | NÃO (prodGar.length === 0) | VeiculosNfcJanelas.tsx:292 |
| campo | select {p.garantia_meses} | VeiculosNfcTab.tsx:542 | NÃO (prodGar.length === 0) | VeiculosNfcJanelas.tsx:299 |
| botão ou clique | Botao: ✕ [onClick={async () => { if (!await confirmarRemocao('este produto da…] | VeiculosNfcTab.tsx:555 | NÃO (prodGar.length === 0) | VeiculosNfcJanelas.tsx:306 |
| pergunta | 'este produto da garantia' | VeiculosNfcTab.tsx:555 | NÃO (prodGar.length === 0) | VeiculosNfcJanelas.tsx:306 |
| campo | input "Ex: 123456" | VeiculosNfcTab.tsx:575 | sempre | VeiculosNfcJanelas.tsx:321 |
| botão ou clique | Botao: Cancelar [onClick={onClose}] | VeiculosNfcTab.tsx:585 | sempre | VeiculosNfcFicha.tsx:232 |
| botão ou clique | Botao: Salvando... ✏️ Atualizar ✅ Salvar Veículo [onClick={salvar}] | VeiculosNfcTab.tsx:589 | disabled={salvando} | VeiculosNfcFicha.tsx:241 |
| pergunta | 'Regenerar o token invalida o link antigo. Confirma?' | VeiculosNfcTab.tsx:630 | sempre | VeiculosNfcFicha.tsx:88 |
| mensagem | 'Novo link gerado! Copie e envie ao cliente.' | VeiculosNfcTab.tsx:637 | se !error && (trocados \|\| []).length | VeiculosNfcFicha.tsx:95 |
| mensagem | 'Não foi possível gerar o novo link: ' + (error?.message \|\| 'o banco não atualizou o veículo') + '. O link … | VeiculosNfcTab.tsx:639 | sempre | VeiculosNfcFicha.tsx:97 |
| mensagem | 'Não foi possível adicionar o serviço: ' + error.message | VeiculosNfcTab.tsx:675 | se error | VeiculosNfcFicha.tsx:133 |
| pergunta | 'Remover este serviço?' | VeiculosNfcTab.tsx:682 | sempre | VeiculosNfcFicha.tsx:141 |
| mensagem | 'Não foi possível remover o serviço: ' + (error?.message \|\| 'o banco não apagou nada') + '.' | VeiculosNfcTab.tsx:684 | se error \|\| !(apagados \|\| []).length | VeiculosNfcFicha.tsx:143 |
| mensagem | 'URL copiada!' | VeiculosNfcTab.tsx:690 | se await copiarTexto(urlPublica) | VeiculosNfcFicha.tsx:27 |
| botão ou clique | div: DOSSIÊ NFC Chassi: ` · Placa: ${veiculo.placa}` ` · ${veiculo.orgao_cliente}` ✏️ Editar 🗑️ Excluir ✕ Ga… | VeiculosNfcTab.tsx:697 | sempre | VeiculosNfcTab.tsx:120 |
| botão ou clique | Botao: ✏️ Editar [onClick={() => onEditar(veiculo)}] | VeiculosNfcTab.tsx:715 | sempre | VeiculosNfcTab.tsx:120 |
| botão ou clique | Botao: 🗑️ Excluir [onClick={() => onDeletar(veiculo)}] | VeiculosNfcTab.tsx:720 | isAdmin | VeiculosNfcTab.tsx:121 |
| botão ou clique | Botao: ✕ [onClick={onClose}] | VeiculosNfcTab.tsx:726 | sempre | VeiculosNfcTab.tsx:121 |
| coluna | Produto | VeiculosNfcTab.tsx:758 | (veiculo.produtos_instalados \|\| []).length > 0 | VeiculosNfcFicha.tsx:165 |
| coluna | Meses | VeiculosNfcTab.tsx:759 | (veiculo.produtos_instalados \|\| []).length > 0 | VeiculosNfcFicha.tsx:165 |
| coluna | Vence em | VeiculosNfcTab.tsx:760 | (veiculo.produtos_instalados \|\| []).length > 0 | VeiculosNfcFicha.tsx:165 |
| coluna | Status | VeiculosNfcTab.tsx:761 | (veiculo.produtos_instalados \|\| []).length > 0 | VeiculosNfcFicha.tsx:165 |
| aviso ou selo | `Não foi possível ler o endereço da página NFC (${enderecos.erro}). Sem ele o QR Code e o link não servem par… | VeiculosNfcTab.tsx:792 | !urlPublica | VeiculosNfcFicha.tsx:183 |
| botão ou clique | Botao: 📋 Copiar URL [onClick={copiarUrl}] | VeiculosNfcTab.tsx:814 | NÃO (!urlPublica) | VeiculosNfcFicha.tsx:197 |
| link | 🔍 Abrir Página | VeiculosNfcTab.tsx:818 | NÃO (!urlPublica) | VeiculosNfcFicha.tsx:57 |
| botão ou clique | Botao: 🏷️ Gravar Tag NFC [onClick={() => setModalTag(true)}] | VeiculosNfcTab.tsx:822 | NÃO (!urlPublica) | VeiculosNfcFicha.tsx:196 |
| link | 📄 Manual PDF | VeiculosNfcTab.tsx:827 | NÃO (!urlPublica) E veiculo.manual_pdf_url | VeiculosNfcFicha.tsx:57 |
| botão ou clique | Botao: ✅ Copiado! 📋 Copiar Link [onClick={copiarPortal}] | VeiculosNfcTab.tsx:851 | urlPortal | VeiculosNfcFicha.tsx:53 |
| link | 🔍 Abrir Portal | VeiculosNfcTab.tsx:855 | urlPortal | VeiculosNfcFicha.tsx:57 |
| botão ou clique | Botao: Aguarde... 🔄 Novo Link [onClick={regenerarToken}] | VeiculosNfcTab.tsx:859 | urlPortal E disabled={regenerando} | VeiculosNfcFicha.tsx:214 |
| botão ou clique | Botao: ✕ Cancelar + Adicionar [onClick={() => setAddingServ(v => !v)}] | VeiculosNfcTab.tsx:892 | sempre | VeiculosNfcFicha.tsx:232 |
| campo | input "Item / Serviço *" | VeiculosNfcTab.tsx:901 | addingServ | VeiculosNfcFicha.tsx:235 |
| campo | input "Categoria" | VeiculosNfcTab.tsx:904 | addingServ | VeiculosNfcFicha.tsx:237 |
| campo | textarea "Descrição técnica (opcional)" | VeiculosNfcTab.tsx:908 | addingServ | VeiculosNfcFicha.tsx:239 |
| botão ou clique | Botao: Salvando... ✅ Adicionar Serviço [onClick={adicionarServico}] | VeiculosNfcTab.tsx:912 | addingServ E disabled={salvServ} | VeiculosNfcFicha.tsx:241 |
| aviso ou selo | Não foi possível ler os serviços instalados ( ). A lista abaixo é a última que foi lida. Isso não quer dizer … | VeiculosNfcTab.tsx:921 | erroServ | VeiculosNfcFicha.tsx:245 |
| botão ou clique | Botao: Tentar de novo [onClick={() => carregarServicos()}] | VeiculosNfcTab.tsx:921 | erroServ | VeiculosNfcFicha.tsx:245 |
| botão ou clique | Botao: 🗑 [onClick={() => deletarServico(s.id)}] | VeiculosNfcTab.tsx:952 | NÃO (servicos.length === 0 && !addingServ) | VeiculosNfcFicha.tsx:254 |
| aviso ou selo | Não foi possível ler os chamados de suporte ( ). O número de chamados abertos acima não pôde ser conferido. | VeiculosNfcTab.tsx:965 | erroCham | VeiculosNfcFicha.tsx:262 |
| botão ou clique | Botao: Tentar de novo [onClick={() => carregarChamados()}] | VeiculosNfcTab.tsx:965 | erroCham | VeiculosNfcFicha.tsx:262 |
| janela ou peça | ModalGravarTag: [onClose={() => setModalTag(false)}] | VeiculosNfcTab.tsx:1007 | modalTag | VeiculosNfcTab.tsx:203 |
| pergunta | `Excluir o veículo "${v.chassi}"?\n\n` + `Isso também irá:\n` + `• Excluir todos os serviços cadastrados\n` +… | VeiculosNfcTab.tsx:1043 | sempre | VeiculosNfcTab.tsx:57 |
| pergunta | `Confirmar exclusão definitiva do chassi ${v.chassi}?` | VeiculosNfcTab.tsx:1052 | sempre | VeiculosNfcTab.tsx:65 |
| mensagem | 'Não foi possível excluir os chamados de suporte do veículo, então o veículo foi mantido: ' + erroChamados.me… | VeiculosNfcTab.tsx:1059 | se erroChamados | VeiculosNfcTab.tsx:72 |
| mensagem | 'Não foi possível excluir o veículo: ' + (error?.message \|\| 'o banco não apagou nada') + '.' | VeiculosNfcTab.tsx:1066 | se error \|\| !(apagados \|\| []).length | VeiculosNfcTab.tsx:78 |
| pergunta | 'Desativar este veículo? Ele deixará de aparecer na listagem.' | VeiculosNfcTab.tsx:1092 | sempre | código morto: nenhum botão o chamava |
| botão ou clique | Botao: Novo veículo [onClick={() => setModalForm({})}] | VeiculosNfcTab.tsx:1114 | isAdmin | VeiculosNfcTab.tsx:136 |
| aviso ou selo | Não foi possível ler os veículos ( ). A lista abaixo é a última que foi lida. Isso não quer dizer que não haj… | VeiculosNfcTab.tsx:1119 | erroLista | VeiculosNfcTab.tsx:148 |
| botão ou clique | Botao: Tentar de novo [onClick={() => carregarVeiculos()}] | VeiculosNfcTab.tsx:1119 | erroLista | VeiculosNfcTab.tsx:148 |
| campo | input "Buscar por chassi, placa, modelo, órgão, OP..." | VeiculosNfcTab.tsx:1127 | sempre | VeiculosNfcTab.tsx:138 |
| campo | select {filtroGar} | VeiculosNfcTab.tsx:1130 | sempre | VeiculosNfcTab.tsx:140 |
| botão ou clique | Botao: 🔄 Atualizar [onClick={carregarVeiculos}] | VeiculosNfcTab.tsx:1136 | sempre | VeiculosNfcTab.tsx:204 |
| botão ou clique | Botao: ➕ Cadastrar Primeiro Veículo [onClick={() => setModalForm({})}] | VeiculosNfcTab.tsx:1151 | NÃO (carregando) E veiculosFiltrados.length === 0 E NÃO (!listaLida) E isAdmin | VeiculosNfcTab.tsx:203 |
| coluna | (sem texto) | VeiculosNfcTab.tsx:1166 | NÃO (carregando) E NÃO (veiculosFiltrados.length === 0) | VeiculosNfcTab.tsx:171 |
| botão ou clique | tr: — — — 📋 Dossiê ✏️ 🗑️ [onClick={() => setDetalhe(v)}] | VeiculosNfcTab.tsx:1172 | NÃO (carregando) E NÃO (veiculosFiltrados.length === 0) | VeiculosNfcTab.tsx:197 |
| botão ou clique | td: 📋 Dossiê ✏️ 🗑️ [onClick={e => e.stopPropagation()}] | VeiculosNfcTab.tsx:1192 | NÃO (carregando) E NÃO (veiculosFiltrados.length === 0) | VeiculosNfcTab.tsx:181 |
| botão ou clique | Botao: 📋 Dossiê [onClick={() => setDetalhe(v)}] | VeiculosNfcTab.tsx:1194 | NÃO (carregando) E NÃO (veiculosFiltrados.length === 0) | VeiculosNfcTab.tsx:197 |
| botão ou clique | Botao: ✏️ [onClick={() => setModalForm(v)}] | VeiculosNfcTab.tsx:1199 | NÃO (carregando) E NÃO (veiculosFiltrados.length === 0) E isAdmin | VeiculosNfcTab.tsx:184 |
| botão ou clique | Botao: 🗑️ [onClick={() => deletarVeiculo(v)}] | VeiculosNfcTab.tsx:1205 | NÃO (carregando) E NÃO (veiculosFiltrados.length === 0) E isAdmin | VeiculosNfcTab.tsx:185 |
| janela ou peça | PainelDetalhe: [onClose={() => setDetalhe(null)}] | VeiculosNfcTab.tsx:1223 | detalhe | VeiculosNfcTab.tsx:206 |
| janela ou peça | ModalVeiculo: [onClose={() => setModalForm(null)}] | VeiculosNfcTab.tsx:1236 | modalForm !== null | VeiculosNfcTab.tsx:206 |

