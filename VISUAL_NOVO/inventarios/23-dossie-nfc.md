# Inventário: etapa 23, Dossiê NFC (primeira fatia)

**Só desta tela:** `VeiculosNfcTab.tsx`.
**Compartilhados que ela usa (não mudam):** `ArquivoPrivadoTela.tsx` (o Baixar do manual), `Feedback.tsx`, `Interface.tsx`, `SearchUtils.ts`, `utils/permissoes.ts`.
**Telas em que aparece:** só Dossiê NFC (`#/nfc`). Ninguém manda recado para ela e nenhum registro tem endereço próprio.

Feito sobre `origin/main` 1b5e4db3, em 26/12/2026. Testes de antes: não havia nenhum desta tela (os dos portais do cliente são outros arquivos e não mudam).

**O que o rascunho não pega:** a lista e o subtítulo contam veículos, garantias ativas e expiradas; Carregando; Buscando; escolher a OP preenche só os campos ainda vazios; mudar a data de entrega recalcula o vencimento de cada produto; a resposta de uma busca antiga não passa por cima da nova; Enter e F5 não fazem nada; a tela não se relê sozinha; o Editar de dentro do dossiê aparece para todos, o da linha da tabela só para quem é Admin, Gerente ou Gerente Comercial.

## src/VeiculosNfcTab.tsx (82)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| mensagem | 'Não foi possível copiar. Selecione o endereço e copie à mão.' | VeiculosNfcTab.tsx:27 | sempre |  |
| chega de fora | 'mousedown' | VeiculosNfcTab.tsx:69 | sempre |  |
| campo | input "Ex: OP-2024-0042 ou Polícia Civil..." | VeiculosNfcTab.tsx:116 | sempre |  |
| botão ou clique | Botao: ✕ [onClick={limpar}] | VeiculosNfcTab.tsx:123 | busca |  |
| botão ou clique | div: `Chassi: ${r.chassi}` · [onClick={() => selecionar(r)}] | VeiculosNfcTab.tsx:148 | aberto E NÃO (buscando) E NÃO (erroBusca) E NÃO (resultados.length === 0) |  |
| botão ou clique | div: MÓDULO NFC 🏷️ Gravar Tag NFC Chassi: ✕ URL A GRAVAR NA ETIQUETA ✅ Copiado! 📋 Copiar URL OPÇÃO 1 — GRAV… | VeiculosNfcTab.tsx:215 | sempre |  |
| botão ou clique | Botao: ✕ [onClick={onClose}] | VeiculosNfcTab.tsx:226 | sempre |  |
| botão ou clique | Botao: ✅ Copiado! 📋 Copiar URL [onClick={copiarUrl}] | VeiculosNfcTab.tsx:245 | sempre |  |
| botão ou clique | Botao: 📡 Aproxime a tag NFC agora... 🏷️ Gravar Tag Agora [onClick={gravarViaNfc}] | VeiculosNfcTab.tsx:257 | disabled={gravando} |  |
| botão ou clique | Botao: Fechar [onClick={onClose}] | VeiculosNfcTab.tsx:317 | sempre |  |
| mensagem | 'Chassi obrigatório.' | VeiculosNfcTab.tsx:412 | se !form.chassi.trim() |  |
| mensagem | error.code === '23505' ? 'Já existe um veículo com este chassi. Confira o chassi ou abra o veículo que já est… | VeiculosNfcTab.tsx:439 | se error |  |
| campo | input {form[key]} | VeiculosNfcTab.tsx:449 | sempre |  |
| botão ou clique | div: ✏️ Editar Veículo ➕ Novo Veículo NFC ✕ Chassi * chassi text Ex: 9BWZZZ377VT004251 Placa placa text Ex: A… | VeiculosNfcTab.tsx:456 | sempre |  |
| botão ou clique | Botao: ✕ [onClick={onClose}] | VeiculosNfcTab.tsx:463 | sempre |  |
| campo | OplAutocomplete | VeiculosNfcTab.tsx:473 | sempre |  |
| campo | input "Buscar produto para adicionar..." | VeiculosNfcTab.tsx:499 | sempre |  |
| botão ou clique | div: meses [onClick={() => addProduto(p)}] | VeiculosNfcTab.tsx:508 | prodResults.length > 0 |  |
| coluna | Produto | VeiculosNfcTab.tsx:531 | NÃO (prodGar.length === 0) |  |
| coluna | Garantia | VeiculosNfcTab.tsx:532 | NÃO (prodGar.length === 0) |  |
| coluna | Vence em | VeiculosNfcTab.tsx:533 | NÃO (prodGar.length === 0) |  |
| coluna | (sem texto) | VeiculosNfcTab.tsx:534 | NÃO (prodGar.length === 0) |  |
| campo | select {p.garantia_meses} | VeiculosNfcTab.tsx:542 | NÃO (prodGar.length === 0) |  |
| botão ou clique | Botao: ✕ [onClick={async () => { if (!await confirmarRemocao('este produto da…] | VeiculosNfcTab.tsx:555 | NÃO (prodGar.length === 0) |  |
| pergunta | 'este produto da garantia' | VeiculosNfcTab.tsx:555 | NÃO (prodGar.length === 0) |  |
| campo | input "Ex: 123456" | VeiculosNfcTab.tsx:575 | sempre |  |
| botão ou clique | Botao: Cancelar [onClick={onClose}] | VeiculosNfcTab.tsx:585 | sempre |  |
| botão ou clique | Botao: Salvando... ✏️ Atualizar ✅ Salvar Veículo [onClick={salvar}] | VeiculosNfcTab.tsx:589 | disabled={salvando} |  |
| pergunta | 'Regenerar o token invalida o link antigo. Confirma?' | VeiculosNfcTab.tsx:630 | sempre |  |
| mensagem | 'Novo link gerado! Copie e envie ao cliente.' | VeiculosNfcTab.tsx:637 | se !error && (trocados \|\| []).length |  |
| mensagem | 'Não foi possível gerar o novo link: ' + (error?.message \|\| 'o banco não atualizou o veículo') + '. O link … | VeiculosNfcTab.tsx:639 | sempre |  |
| mensagem | 'Não foi possível adicionar o serviço: ' + error.message | VeiculosNfcTab.tsx:675 | se error |  |
| pergunta | 'Remover este serviço?' | VeiculosNfcTab.tsx:682 | sempre |  |
| mensagem | 'Não foi possível remover o serviço: ' + (error?.message \|\| 'o banco não apagou nada') + '.' | VeiculosNfcTab.tsx:684 | se error \|\| !(apagados \|\| []).length |  |
| mensagem | 'URL copiada!' | VeiculosNfcTab.tsx:690 | se await copiarTexto(urlPublica) |  |
| botão ou clique | div: DOSSIÊ NFC Chassi: ` · Placa: ${veiculo.placa}` ` · ${veiculo.orgao_cliente}` ✏️ Editar 🗑️ Excluir ✕ Ga… | VeiculosNfcTab.tsx:697 | sempre |  |
| botão ou clique | Botao: ✏️ Editar [onClick={() => onEditar(veiculo)}] | VeiculosNfcTab.tsx:715 | sempre |  |
| botão ou clique | Botao: 🗑️ Excluir [onClick={() => onDeletar(veiculo)}] | VeiculosNfcTab.tsx:720 | isAdmin |  |
| botão ou clique | Botao: ✕ [onClick={onClose}] | VeiculosNfcTab.tsx:726 | sempre |  |
| coluna | Produto | VeiculosNfcTab.tsx:758 | (veiculo.produtos_instalados \|\| []).length > 0 |  |
| coluna | Meses | VeiculosNfcTab.tsx:759 | (veiculo.produtos_instalados \|\| []).length > 0 |  |
| coluna | Vence em | VeiculosNfcTab.tsx:760 | (veiculo.produtos_instalados \|\| []).length > 0 |  |
| coluna | Status | VeiculosNfcTab.tsx:761 | (veiculo.produtos_instalados \|\| []).length > 0 |  |
| aviso ou selo | `Não foi possível ler o endereço da página NFC (${enderecos.erro}). Sem ele o QR Code e o link não servem par… | VeiculosNfcTab.tsx:792 | !urlPublica |  |
| botão ou clique | Botao: 📋 Copiar URL [onClick={copiarUrl}] | VeiculosNfcTab.tsx:814 | NÃO (!urlPublica) |  |
| link | 🔍 Abrir Página | VeiculosNfcTab.tsx:818 | NÃO (!urlPublica) |  |
| botão ou clique | Botao: 🏷️ Gravar Tag NFC [onClick={() => setModalTag(true)}] | VeiculosNfcTab.tsx:822 | NÃO (!urlPublica) |  |
| link | 📄 Manual PDF | VeiculosNfcTab.tsx:827 | NÃO (!urlPublica) E veiculo.manual_pdf_url |  |
| botão ou clique | Botao: ✅ Copiado! 📋 Copiar Link [onClick={copiarPortal}] | VeiculosNfcTab.tsx:851 | urlPortal |  |
| link | 🔍 Abrir Portal | VeiculosNfcTab.tsx:855 | urlPortal |  |
| botão ou clique | Botao: Aguarde... 🔄 Novo Link [onClick={regenerarToken}] | VeiculosNfcTab.tsx:859 | urlPortal E disabled={regenerando} |  |
| botão ou clique | Botao: ✕ Cancelar + Adicionar [onClick={() => setAddingServ(v => !v)}] | VeiculosNfcTab.tsx:892 | sempre |  |
| campo | input "Item / Serviço *" | VeiculosNfcTab.tsx:901 | addingServ |  |
| campo | input "Categoria" | VeiculosNfcTab.tsx:904 | addingServ |  |
| campo | textarea "Descrição técnica (opcional)" | VeiculosNfcTab.tsx:908 | addingServ |  |
| botão ou clique | Botao: Salvando... ✅ Adicionar Serviço [onClick={adicionarServico}] | VeiculosNfcTab.tsx:912 | addingServ E disabled={salvServ} |  |
| aviso ou selo | Não foi possível ler os serviços instalados ( ). A lista abaixo é a última que foi lida. Isso não quer dizer … | VeiculosNfcTab.tsx:921 | erroServ |  |
| botão ou clique | Botao: Tentar de novo [onClick={() => carregarServicos()}] | VeiculosNfcTab.tsx:921 | erroServ |  |
| botão ou clique | Botao: 🗑 [onClick={() => deletarServico(s.id)}] | VeiculosNfcTab.tsx:952 | NÃO (servicos.length === 0 && !addingServ) |  |
| aviso ou selo | Não foi possível ler os chamados de suporte ( ). O número de chamados abertos acima não pôde ser conferido. | VeiculosNfcTab.tsx:965 | erroCham |  |
| botão ou clique | Botao: Tentar de novo [onClick={() => carregarChamados()}] | VeiculosNfcTab.tsx:965 | erroCham |  |
| janela ou peça | ModalGravarTag: [onClose={() => setModalTag(false)}] | VeiculosNfcTab.tsx:1007 | modalTag |  |
| pergunta | `Excluir o veículo "${v.chassi}"?\n\n` + `Isso também irá:\n` + `• Excluir todos os serviços cadastrados\n` +… | VeiculosNfcTab.tsx:1043 | sempre |  |
| pergunta | `Confirmar exclusão definitiva do chassi ${v.chassi}?` | VeiculosNfcTab.tsx:1052 | sempre |  |
| mensagem | 'Não foi possível excluir os chamados de suporte do veículo, então o veículo foi mantido: ' + erroChamados.me… | VeiculosNfcTab.tsx:1059 | se erroChamados |  |
| mensagem | 'Não foi possível excluir o veículo: ' + (error?.message \|\| 'o banco não apagou nada') + '.' | VeiculosNfcTab.tsx:1066 | se error \|\| !(apagados \|\| []).length |  |
| pergunta | 'Desativar este veículo? Ele deixará de aparecer na listagem.' | VeiculosNfcTab.tsx:1092 | sempre |  |
| botão ou clique | Botao: Novo veículo [onClick={() => setModalForm({})}] | VeiculosNfcTab.tsx:1114 | isAdmin |  |
| aviso ou selo | Não foi possível ler os veículos ( ). A lista abaixo é a última que foi lida. Isso não quer dizer que não haj… | VeiculosNfcTab.tsx:1119 | erroLista |  |
| botão ou clique | Botao: Tentar de novo [onClick={() => carregarVeiculos()}] | VeiculosNfcTab.tsx:1119 | erroLista |  |
| campo | input "Buscar por chassi, placa, modelo, órgão, OP..." | VeiculosNfcTab.tsx:1127 | sempre |  |
| campo | select {filtroGar} | VeiculosNfcTab.tsx:1130 | sempre |  |
| botão ou clique | Botao: 🔄 Atualizar [onClick={carregarVeiculos}] | VeiculosNfcTab.tsx:1136 | sempre |  |
| botão ou clique | Botao: ➕ Cadastrar Primeiro Veículo [onClick={() => setModalForm({})}] | VeiculosNfcTab.tsx:1151 | NÃO (carregando) E veiculosFiltrados.length === 0 E NÃO (!listaLida) E isAdmin |  |
| coluna | (sem texto) | VeiculosNfcTab.tsx:1166 | NÃO (carregando) E NÃO (veiculosFiltrados.length === 0) |  |
| botão ou clique | tr: — — — 📋 Dossiê ✏️ 🗑️ [onClick={() => setDetalhe(v)}] | VeiculosNfcTab.tsx:1172 | NÃO (carregando) E NÃO (veiculosFiltrados.length === 0) |  |
| botão ou clique | td: 📋 Dossiê ✏️ 🗑️ [onClick={e => e.stopPropagation()}] | VeiculosNfcTab.tsx:1192 | NÃO (carregando) E NÃO (veiculosFiltrados.length === 0) |  |
| botão ou clique | Botao: 📋 Dossiê [onClick={() => setDetalhe(v)}] | VeiculosNfcTab.tsx:1194 | NÃO (carregando) E NÃO (veiculosFiltrados.length === 0) |  |
| botão ou clique | Botao: ✏️ [onClick={() => setModalForm(v)}] | VeiculosNfcTab.tsx:1199 | NÃO (carregando) E NÃO (veiculosFiltrados.length === 0) E isAdmin |  |
| botão ou clique | Botao: 🗑️ [onClick={() => deletarVeiculo(v)}] | VeiculosNfcTab.tsx:1205 | NÃO (carregando) E NÃO (veiculosFiltrados.length === 0) E isAdmin |  |
| janela ou peça | PainelDetalhe: [onClose={() => setDetalhe(null)}] | VeiculosNfcTab.tsx:1223 | detalhe |  |
| janela ou peça | ModalVeiculo: [onClose={() => setModalForm(null)}] | VeiculosNfcTab.tsx:1236 | modalForm !== null |  |

