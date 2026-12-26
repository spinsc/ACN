# Inventário: etapa 19, Cadastro de itens e Produtos

**Só desta etapa:** `CadastroItensTab.tsx`, `CadastroProdutosTab.tsx`, `LerPlanilha.ts` (não muda).
**Compartilhados que elas usam:** `FiscalItemCampos.tsx` e `FiscalCustoTela.tsx` (também em Fiscal › Cadastros, etapa 21), `Estoque.tsx` (campos de estoque e do chicote na ficha), `ProdutoArquivos.tsx` (também em `DemandaItens.tsx`), `KitEstrutura.ts`, `CampoMoeda.tsx`.
**Telas em que aparecem:** cada uma na sua (`#/cadastro-itens`, `#/cadastro-produtos`).

Feito sobre `origin/main` d30e0708. Rascunho de `inventario.cjs`: conferir linha por linha, dizer a função em português e preencher o destino.

## src/CadastroItensTab.tsx (76)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| pergunta | 'Fechar sem salvar? As alterações deste item serão perdidas.' | CadastroItensTab.tsx:230 | alterado |  |
| mensagem | `"${fora.r}" está fora do limite (de 0 a ${fora.max === Infinity ? 'sem teto' : fora.max}). Corrija antes de … | CadastroItensTab.tsx:244 | se fora |  |
| janela | "acn-cit-fundo" | CadastroItensTab.tsx:314 | sempre |  |
| botão ou clique | Botao: ✕ [onClick={fechar}] | CadastroItensTab.tsx:335 | sempre |  |
| campo | input "Ex: ELT-001" | CadastroItensTab.tsx:348 | isEdit |  |
| campo | input "Gerado ao salvar" | CadastroItensTab.tsx:349 | NÃO (isEdit) E disabled=true |  |
| campo | input "Descrição do item" | CadastroItensTab.tsx:352 | sempre |  |
| campo | textarea "Especificações, referências, observações..." | CadastroItensTab.tsx:358 | sempre |  |
| campo | select {form.categoria} | CadastroItensTab.tsx:365 | sempre |  |
| campo | select {form.unidade} | CadastroItensTab.tsx:371 | sempre |  |
| campo | input "0000.00.00" | CadastroItensTab.tsx:376 | sempre |  |
| campo | input | CadastroItensTab.tsx:380 | sempre |  |
| campo | input "Ex: Schneider" | CadastroItensTab.tsx:389 | sempre |  |
| campo | input "Ex: Distribuidora ABC" | CadastroItensTab.tsx:392 | sempre |  |
| campo | select {form.moeda} | CadastroItensTab.tsx:399 | sempre |  |
| campo | CampoMoeda "0,00" | CadastroItensTab.tsx:404 | disabled={emEmbalagem} |  |
| campo | input | CadastroItensTab.tsx:418 | sempre |  |
| campo | input {form.compra_multiplo ?? 2} | CadastroItensTab.tsx:436 | emEmbalagem |  |
| campo | CampoMoeda "como vem na nota" | CadastroItensTab.tsx:440 | emEmbalagem |  |
| campo | input "ex.: A-03-02" | CadastroItensTab.tsx:456 | sempre |  |
| campo | select {form.origem_producao \|\| 'externa'} | CadastroItensTab.tsx:468 | sempre |  |
| campo | select {form.setor_fabricante \|\| ''} | CadastroItensTab.tsx:476 | form.origem_producao === 'interna' |  |
| campo | select {form.setor_separacao \|\| ''} | CadastroItensTab.tsx:504 | sempre |  |
| campo | input "Tem número de série" | CadastroItensTab.tsx:522 | disabled={!!form.eh_conjunto_instalacao} |  |
| campo | input {form.ipi_pct} | CadastroItensTab.tsx:546 | sempre |  |
| campo | input {form.st_pct} | CadastroItensTab.tsx:550 | sempre |  |
| campo | input {form.difal_pct} | CadastroItensTab.tsx:554 | sempre |  |
| campo | input {form.imposto_pct} | CadastroItensTab.tsx:558 | sempre |  |
| campo | input {form.markup_pct} | CadastroItensTab.tsx:564 | sempre |  |
| campo | input {form.custo_fixo_pct} | CadastroItensTab.tsx:568 | sempre |  |
| botão ou clique | Botao: Cancelar [onClick={fechar}] | CadastroItensTab.tsx:587 | sempre |  |
| botão ou clique | Botao: Salvando... 💾 Salvar Alterações ✅ Cadastrar Item [onClick={handleSave}] | CadastroItensTab.tsx:588 | disabled={salvando \|\| !form.nome?.trim()} |  |
| mensagem | 'Por enquanto só o Admin cadastra e altera itens. Peça o cadastro ao Admin.' | CadastroItensTab.tsx:672 | se !podeCadastrar |  |
| mensagem | 'Não foi possível salvar o item: ' + error.message | CadastroItensTab.tsx:692 | se error |  |
| mensagem | `Item cadastrado com o código ${codigoNovo}.` | CadastroItensTab.tsx:693 | se codigoNovo |  |
| mensagem | 'Não foi possível alterar o item: ' + error.message | CadastroItensTab.tsx:701 | se error |  |
| pergunta | 'Excluir este item permanentemente?' | CadastroItensTab.tsx:707 | sempre |  |
| mensagem | 'Não foi possível excluir o item: ' + error.message | CadastroItensTab.tsx:711 | se error |  |
| campo | input | CadastroItensTab.tsx:849 | sempre |  |
| botão ou clique | Botao: ⏳ Importando... 📥 Importar [onClick={() => fileInputRef.current?.click()}] | CadastroItensTab.tsx:857 | podeCadastrar E disabled={importando} |  |
| botão ou clique | Botao: 📤 Exportar ( ) [onClick={handleExportar}] | CadastroItensTab.tsx:865 | sempre |  |
| botão ou clique | Botao: ➕ Novo Item [onClick={() => setModal({})}] | CadastroItensTab.tsx:872 | podeCadastrar |  |
| aviso ou selo | Por enquanto só o Admin cadastra e altera itens (até deixarmos o Focco). Você pode consultar. Faltou um item?… | CadastroItensTab.tsx:884 | !podeCadastrar |  |
| aviso ou selo | Não foi possível ler o Cadastro de itens ( ). Isso não quer dizer que não haja item cadastrado ; a lista abai… | CadastroItensTab.tsx:893 | erroLeitura |  |
| botão ou clique | Botao: Tentar de novo [onClick={() => carregar()}] | CadastroItensTab.tsx:893 | erroLeitura |  |
| botão ou clique | Botao: ✕ [onClick={() => setResultadoImport(null)}] | CadastroItensTab.tsx:909 | resultadoImport |  |
| campo | input "🔍 Buscar por nome, código, marca, fornecedor, NCM..." | CadastroItensTab.tsx:915 | sempre |  |
| campo | select {filtCat} | CadastroItensTab.tsx:921 | sempre |  |
| botão ou clique | Botao: todos Todos ativo ✅ Ativos ⛔ Inativos [onClick={() => { setFiltAtivo(v); setPagina(0); }}] | CadastroItensTab.tsx:930 | sempre |  |
| botão ou clique | Botao: ✕ Limpar [onClick={() => { setBusca(''); setFiltCat(''); setFiltAtivo('ativo'…] | CadastroItensTab.tsx:939 | (busca \|\| filtCat \|\| filtAtivo !== 'ativo') |  |
| botão ou clique | Botao: 📄 Baixar modelo [onClick={handleBaixarModelo}] | CadastroItensTab.tsx:945 | sempre |  |
| botão ou clique | th: Código codigo [onClick={() => sortBy('codigo')}] | CadastroItensTab.tsx:977 | NÃO (loading) E NÃO (visiveis.length === 0 && erroLeitura && itens.length === 0) E NÃO (visiveis.length === 0) |  |
| botão ou clique | th: Nome / Produto nome [onClick={() => sortBy('nome')}] | CadastroItensTab.tsx:978 | NÃO (loading) E NÃO (visiveis.length === 0 && erroLeitura && itens.length === 0) E NÃO (visiveis.length === 0) |  |
| botão ou clique | th: Categoria categoria [onClick={() => sortBy('categoria')}] | CadastroItensTab.tsx:979 | NÃO (loading) E NÃO (visiveis.length === 0 && erroLeitura && itens.length === 0) E NÃO (visiveis.length === 0) |  |
| botão ou clique | th: Marca marca [onClick={() => sortBy('marca')}] | CadastroItensTab.tsx:980 | NÃO (loading) E NÃO (visiveis.length === 0 && erroLeitura && itens.length === 0) E NÃO (visiveis.length === 0) |  |
| botão ou clique | th: Fornecedor fornecedor [onClick={() => sortBy('fornecedor')}] | CadastroItensTab.tsx:981 | NÃO (loading) E NÃO (visiveis.length === 0 && erroLeitura && itens.length === 0) E NÃO (visiveis.length === 0) |  |
| coluna | Un. | CadastroItensTab.tsx:982 | NÃO (loading) E NÃO (visiveis.length === 0 && erroLeitura && itens.length === 0) E NÃO (visiveis.length === 0) |  |
| coluna | Moeda | CadastroItensTab.tsx:983 | NÃO (loading) E NÃO (visiveis.length === 0 && erroLeitura && itens.length === 0) E NÃO (visiveis.length === 0) |  |
| botão ou clique | th: Custo Unit. custo_unit [onClick={() => sortBy('custo_unit')}] | CadastroItensTab.tsx:984 | NÃO (loading) E NÃO (visiveis.length === 0 && erroLeitura && itens.length === 0) E NÃO (visiveis.length === 0) |  |
| coluna | IPI% | CadastroItensTab.tsx:985 | NÃO (loading) E NÃO (visiveis.length === 0 && erroLeitura && itens.length === 0) E NÃO (visiveis.length === 0) |  |
| coluna | ST% | CadastroItensTab.tsx:986 | NÃO (loading) E NÃO (visiveis.length === 0 && erroLeitura && itens.length === 0) E NÃO (visiveis.length === 0) |  |
| coluna | Markup% | CadastroItensTab.tsx:987 | NÃO (loading) E NÃO (visiveis.length === 0 && erroLeitura && itens.length === 0) E NÃO (visiveis.length === 0) |  |
| coluna | NCM | CadastroItensTab.tsx:988 | NÃO (loading) E NÃO (visiveis.length === 0 && erroLeitura && itens.length === 0) E NÃO (visiveis.length === 0) |  |
| coluna | Ativo | CadastroItensTab.tsx:989 | NÃO (loading) E NÃO (visiveis.length === 0 && erroLeitura && itens.length === 0) E NÃO (visiveis.length === 0) |  |
| coluna | Ações | CadastroItensTab.tsx:990 | NÃO (loading) E NÃO (visiveis.length === 0 && erroLeitura && itens.length === 0) E NÃO (visiveis.length === 0) |  |
| aviso ou selo | Tem serial | CadastroItensTab.tsx:1012 | NÃO (loading) E NÃO (visiveis.length === 0 && erroLeitura && itens.length === 0) E NÃO (visiveis.length === 0) E it.tem_serial && !it.eh_conjunto_instalacao |  |
| aviso ou selo | Telecom separa | CadastroItensTab.tsx:1015 | NÃO (loading) E NÃO (visiveis.length === 0 && erroLeitura && itens.length === 0) E NÃO (visiveis.length === 0) E it.setor_separacao === 'Telecom' |  |
| botão ou clique | Botao: ✅ Ativo ⛔ Inativo [onClick={() => toggleAtivo(it as ItemCadastro)}] | CadastroItensTab.tsx:1037 | NÃO (loading) E NÃO (visiveis.length === 0 && erroLeitura && itens.length === 0) E NÃO (visiveis.length === 0) E podeCadastrar |  |
| botão ou clique | Botao: ✏️ [onClick={() => setModal(it)}] | CadastroItensTab.tsx:1048 | NÃO (loading) E NÃO (visiveis.length === 0 && erroLeitura && itens.length === 0) E NÃO (visiveis.length === 0) E podeCadastrar |  |
| botão ou clique | Botao: 🗑️ [onClick={() => excluirItem(it.id)}] | CadastroItensTab.tsx:1052 | NÃO (loading) E NÃO (visiveis.length === 0 && erroLeitura && itens.length === 0) E NÃO (visiveis.length === 0) E podeCadastrar E disabled={deletando === it.id} |  |
| botão ou clique | Botao: « [onClick={() => setPagina(0)}] | CadastroItensTab.tsx:1073 | paginas > 1 E disabled={pagina === 0} |  |
| botão ou clique | Botao: ‹ [onClick={() => setPagina(p => p - 1)}] | CadastroItensTab.tsx:1076 | paginas > 1 E disabled={pagina === 0} |  |
| botão ou clique | Botao: [onClick={() => setPagina(p)}] | CadastroItensTab.tsx:1082 | paginas > 1 |  |
| botão ou clique | Botao: › [onClick={() => setPagina(p => p + 1)}] | CadastroItensTab.tsx:1089 | paginas > 1 E disabled={pagina >= paginas - 1} |  |
| botão ou clique | Botao: » [onClick={() => setPagina(paginas - 1)}] | CadastroItensTab.tsx:1092 | paginas > 1 E disabled={pagina >= paginas - 1} |  |
| janela ou peça | ItemModal: [onClose={() => setModal(null)}] | CadastroItensTab.tsx:1101 | modal !== null |  |

## src/CadastroProdutosTab.tsx (98)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| chega de fora | 'mousedown' | CadastroProdutosTab.tsx:90 | sempre |  |
| campo | input "🔍 Buscar item do catálogo para adicionar..." | CadastroProdutosTab.tsx:96 | sempre |  |
| botão ou clique | div: · · R$ pt-BR [onClick={() => { onSelect(it); setQ(''); setOpen(false); }}] | CadastroProdutosTab.tsx:107 | open && (itens.length > 0 \|\| erro) |  |
| mensagem | 'Marque pelo menos um item.' | CadastroProdutosTab.tsx:227 | se !itens.length |  |
| mensagem | 'Cole a lista de códigos (um por linha).' | CadastroProdutosTab.tsx:234 | se !linhas.length |  |
| mensagem | e.message + ' Nada foi adicionado.' | CadastroProdutosTab.tsx:239 | sempre |  |
| mensagem | 'A planilha está vazia.' | CadastroProdutosTab.tsx:257 | se !linhas.length |  |
| mensagem | 'A planilha precisa de uma coluna "Código" (aceita também Cod, Item ou CODITEM).' | CadastroProdutosTab.tsx:264 | se !colCod |  |
| mensagem | e.daConsulta ? e.message + ' Nada foi adicionado.' : 'Não foi possível ler a planilha: ' + e.message | CadastroProdutosTab.tsx:284 | sempre |  |
| mensagem | 'Escolha o kit que vai dentro deste.' | CadastroProdutosTab.tsx:290 | se !kitSel |  |
| mensagem | 'Escolha o kit de onde vêm os itens.' | CadastroProdutosTab.tsx:299 | se !kitSel |  |
| mensagem | 'Não foi possível ler os itens desse kit (' + (error.message \|\| 'falha na consulta') + '). Nada foi copiado… | CadastroProdutosTab.tsx:305 | se error |  |
| mensagem | 'Não foi possível ler os custos desse kit (' + comV.erro + '). Nada foi copiado.' | CadastroProdutosTab.tsx:307 | se comV.erro |  |
| mensagem | 'Esse kit não tem itens na estrutura.' | CadastroProdutosTab.tsx:310 | se !itens.length |  |
| botão ou clique | div: ➕ Adicionar vários itens Item repetido soma na quantidade que já está no kit ✕ `Kit "${relatorio.kit}" v… | CadastroProdutosTab.tsx:316 | sempre |  |
| botão ou clique | Botao: ✕ [onClick={onClose}] | CadastroProdutosTab.tsx:324 | sempre |  |
| botão ou clique | Botao: [onClick={() => { setModo(m.id); setRelatorio(null); }}] | CadastroProdutosTab.tsx:329 | sempre |  |
| campo | input "🔍 Buscar por código ou nome (ex.: 1832, cabo, sirene)" | CadastroProdutosTab.tsx:355 | modo === 'buscar' |  |
| botão ou clique | div: · [onClick={() => marcar(it)}] | CadastroProdutosTab.tsx:365 | modo === 'buscar' |  |
| campo | input | CadastroProdutosTab.tsx:367 | modo === 'buscar' |  |
| campo | input {marcados[it.id]} | CadastroProdutosTab.tsx:373 | modo === 'buscar' E marcado |  |
| campo | textarea {'1832\n1827 2\n1828;10'} | CadastroProdutosTab.tsx:396 | modo === 'colar' |  |
| campo | input | CadastroProdutosTab.tsx:407 | modo === 'planilha' |  |
| campo | select {kitSel} | CadastroProdutosTab.tsx:422 | modo === 'kit' |  |
| botão ou clique | Botao: Fechar [onClick={onClose}] | CadastroProdutosTab.tsx:431 | sempre |  |
| botão ou clique | Botao: ➕ Adicionar item(ns) [onClick={adicionarMarcados}] | CadastroProdutosTab.tsx:435 | modo === 'buscar' E disabled={!Object.keys(marcados).length} |  |
| botão ou clique | Botao: Adicionando… ➕ Adicionar lista [onClick={adicionarDaLista}] | CadastroProdutosTab.tsx:441 | modo === 'colar' E disabled={processando \|\| !texto.trim()} |  |
| botão ou clique | Botao: … 📄 Copiar itens [onClick={trazerDoKit}] | CadastroProdutosTab.tsx:448 | modo === 'kit' E disabled={processando \|\| !kitSel} |  |
| botão ou clique | Botao: Vinculando… 🧩 Vincular kit [onClick={vincularKit}] | CadastroProdutosTab.tsx:452 | modo === 'kit' E disabled={processando \|\| !kitSel} |  |
| mensagem | 'Não foi possível enviar a foto: ' + explicarErroDeEnvio(error, file) | CadastroProdutosTab.tsx:505 | sempre |  |
| pergunta | 'esta foto' | CadastroProdutosTab.tsx:510 | sempre |  |
| mensagem | 'Não foi possível enviar o catálogo: ' + explicarErroDeEnvio(error, file) | CadastroProdutosTab.tsx:521 | sempre |  |
| mensagem | 'Um kit não pode conter ele mesmo.' | CadastroProdutosTab.tsx:595 | se produto?.id && kit.id === produto.id |  |
| mensagem | 'Não foi possível ler a composição do kit "' + (kit.nome \|\| '') + '" (' + erroCusto + '). O kit não foi vin… | CadastroProdutosTab.tsx:597 | se erroCusto |  |
| pergunta | 'este item do produto' | CadastroProdutosTab.tsx:623 | sempre |  |
| mensagem | `O campo "${rot}" precisa estar entre 0 e 200.` | CadastroProdutosTab.tsx:637 | se n < 0 \|\| n > 200 |  |
| mensagem | erroBom ? `Não foi possível ler a estrutura deste kit (${erroBom}).\n\nFeche e abra de novo o produto antes d… | CadastroProdutosTab.tsx:641 | se !bomCarregado |  |
| mensagem | 'Não foi possível ler a estrutura que o produto já tem (' + erroAntigas.message + '). Nada foi gravado.' | CadastroProdutosTab.tsx:656 | se isEdit E se erroAntigas |  |
| pergunta | `Este kit tem ${idsAntigos.length} item(ns) na estrutura e a lista está vazia.\n\nSalvar assim APAGA a estrut… | CadastroProdutosTab.tsx:659 | se isEdit E linhas.length === 0 && idsAntigos.length > 0 |  |
| mensagem | 'Não foi possível salvar o produto: ' + (erroUpd?.message \|\| 'o banco não atualizou nenhum produto (ele pod… | CadastroProdutosTab.tsx:686 | se isEdit E se erroUpd \|\| !(atualizados \|\| []).length |  |
| mensagem | 'Não foi possível cadastrar o produto: ' + erroIns.message | CadastroProdutosTab.tsx:691 | se erroIns |  |
| mensagem | 'Os dados do produto foram salvos, mas a estrutura NÃO foi gravada (a anterior continua como estava): ' + err… | CadastroProdutosTab.tsx:713 | se produtoId E se linhas.length > 0 E se erroInsert |  |
| mensagem | 'Os dados do produto foram salvos, mas a estrutura NÃO foi trocada (a anterior continua como estava): ' + err… | CadastroProdutosTab.tsx:723 | se produtoId E se idsAntigos.length E se erroApagar |  |
| botão ou clique | div: ✏️ Editar Produto ➕ Novo Produto Produto composto de itens do catálogo (BOM) ✕ 📦 Identificação CODPRODU… | CadastroProdutosTab.tsx:735 | sempre |  |
| botão ou clique | Botao: ✕ [onClick={onClose}] | CadastroProdutosTab.tsx:747 | sempre |  |
| campo | input {f.ph} | CadastroProdutosTab.tsx:764 | sempre |  |
| campo | textarea "Especificações, observações..." | CadastroProdutosTab.tsx:771 | sempre |  |
| campo | select {form.categoria} | CadastroProdutosTab.tsx:779 | sempre |  |
| campo | select {form.unidade} | CadastroProdutosTab.tsx:787 | sempre |  |
| campo | input "0000.00.00" | CadastroProdutosTab.tsx:795 | sempre |  |
| campo | input {form[f.k]} | CadastroProdutosTab.tsx:811 | sempre |  |
| campo | select {form.garantia_meses} | CadastroProdutosTab.tsx:820 | sempre |  |
| campo | input | CadastroProdutosTab.tsx:850 | sempre |  |
| campo | CampoMoeda {form.preco_venda} | CadastroProdutosTab.tsx:857 | form.preco_manual |  |
| campo | input | CadastroProdutosTab.tsx:864 | sempre |  |
| campo | textarea "Notas adicionais..." | CadastroProdutosTab.tsx:872 | sempre |  |
| campo | input | CadastroProdutosTab.tsx:886 | disabled={uploadingFoto} |  |
| botão ou clique | Botao: ✕ [onClick={() => removeFoto(i)}] | CadastroProdutosTab.tsx:901 | fotos.length > 0 |  |
| campo | input | CadastroProdutosTab.tsx:913 | disabled={uploadingCatalogo} |  |
| link | 📄 Ver catálogo | CadastroProdutosTab.tsx:924 | catalogoUrl |  |
| botão ou clique | Botao: ✕ [onClick={() => setCatalogoUrl('')}] | CadastroProdutosTab.tsx:929 | catalogoUrl |  |
| botão ou clique | Botao: ➕ Vários itens [onClick={() => setAdicionarVarios(true)}] | CadastroProdutosTab.tsx:951 | sempre |  |
| coluna | (sem texto) | CadastroProdutosTab.tsx:971 | NÃO (loadingBom) E NÃO (linhas.length === 0) |  |
| campo | input {l.quantidade} | CadastroProdutosTab.tsx:997 | NÃO (loadingBom) E NÃO (linhas.length === 0) |  |
| campo | input "obs." | CadastroProdutosTab.tsx:1008 | NÃO (loadingBom) E NÃO (linhas.length === 0) |  |
| botão ou clique | Botao: ✕ [onClick={() => removeItem(idx)}] | CadastroProdutosTab.tsx:1016 | NÃO (loadingBom) E NÃO (linhas.length === 0) |  |
| janela ou peça | ModalAdicionarItens: [onClose={() => setAdicionarVarios(false)}] | CadastroProdutosTab.tsx:1042 | adicionarVarios |  |
| botão ou clique | Botao: Cancelar [onClick={onClose}] | CadastroProdutosTab.tsx:1052 | sempre |  |
| botão ou clique | Botao: Salvando... Carregando estrutura... 💾 Salvar Produto ✅ Cadastrar Produto [onClick={handleSave}] | CadastroProdutosTab.tsx:1055 | disabled={salvando \|\| loadingBom \|\| !form.nome?.trim()} |  |
| botão ou clique | div: 🔩 Estrutura: · ✕ Não foi possível ler a estrutura ( ). O custo total abaixo está incompleto. Isso não q… | CadastroProdutosTab.tsx:1103 | sempre |  |
| botão ou clique | Botao: ✕ [onClick={onClose}] | CadastroProdutosTab.tsx:1110 | sempre |  |
| aviso ou selo | Não foi possível ler a estrutura ( ). O custo total abaixo está incompleto. Isso não quer dizer que o produto… | CadastroProdutosTab.tsx:1116 | erro |  |
| coluna | (sem texto) | CadastroProdutosTab.tsx:1128 | NÃO (loading) E NÃO (linhas.length === 0) |  |
| mensagem | 'Não foi possível conferir se o produto está em uso (' + erroUso + '). Por segurança ele não foi excluído.' | CadastroProdutosTab.tsx:1223 | se erroUso |  |
| mensagem | `Este produto não pode ser excluído porque está em uso — ${partes.join(' e ')}. Tire o vínculo lá ou deixe o … | CadastroProdutosTab.tsx:1232 | se bloqueado |  |
| pergunta | 'Excluir este produto? A estrutura BOM também será removida.' | CadastroProdutosTab.tsx:1235 | sempre |  |
| mensagem | 'Não foi possível excluir: ' + (error?.message \|\| 'o banco não apagou nada') + '.' | CadastroProdutosTab.tsx:1238 | se error \|\| !(apagados \|\| []).length |  |
| botão ou clique | Botao: ➕ Novo Produto [onClick={() => { setDuplicarDe(null); setModal({}); }}] | CadastroProdutosTab.tsx:1268 | sempre |  |
| aviso ou selo | Não foi possível ler os produtos ( ). A lista abaixo é a última que foi lida. Isso não quer dizer que não haj… | CadastroProdutosTab.tsx:1279 | erroLista |  |
| botão ou clique | Botao: Tentar de novo [onClick={() => carregar()}] | CadastroProdutosTab.tsx:1279 | erroLista |  |
| campo | input "🔍 Buscar por nome, código, categoria..." | CadastroProdutosTab.tsx:1287 | sempre |  |
| campo | select {filtCat} | CadastroProdutosTab.tsx:1292 | sempre |  |
| botão ou clique | Botao: todos Todos ativo ✅ Ativos ⛔ Inativos [onClick={() => setFiltAtivo(v)}] | CadastroProdutosTab.tsx:1298 | sempre |  |
| botão ou clique | th: Código codigo [onClick={() => sortBy('codigo')}] | CadastroProdutosTab.tsx:1323 | NÃO (loading) E NÃO (filtrados.length === 0) |  |
| botão ou clique | th: Nome do Produto nome [onClick={() => sortBy('nome')}] | CadastroProdutosTab.tsx:1324 | NÃO (loading) E NÃO (filtrados.length === 0) |  |
| botão ou clique | th: Categoria categoria [onClick={() => sortBy('categoria')}] | CadastroProdutosTab.tsx:1325 | NÃO (loading) E NÃO (filtrados.length === 0) |  |
| coluna | Un. | CadastroProdutosTab.tsx:1326 | NÃO (loading) E NÃO (filtrados.length === 0) |  |
| coluna | Custo BOM | CadastroProdutosTab.tsx:1327 | NÃO (loading) E NÃO (filtrados.length === 0) |  |
| coluna | Markup% | CadastroProdutosTab.tsx:1328 | NÃO (loading) E NÃO (filtrados.length === 0) |  |
| botão ou clique | th: Preço Venda preco_venda [onClick={() => sortBy('preco_venda')}] | CadastroProdutosTab.tsx:1329 | NÃO (loading) E NÃO (filtrados.length === 0) |  |
| coluna | Ativo | CadastroProdutosTab.tsx:1330 | NÃO (loading) E NÃO (filtrados.length === 0) |  |
| coluna | Ações | CadastroProdutosTab.tsx:1331 | NÃO (loading) E NÃO (filtrados.length === 0) |  |
| botão ou clique | Botao: 🔩 [onClick={() => setBomView(p)}] | CadastroProdutosTab.tsx:1363 | NÃO (loading) E NÃO (filtrados.length === 0) |  |
| botão ou clique | Botao: ⧉ [onClick={() => { setDuplicarDe(p.id); setModal({ ...p, id: undefine…] | CadastroProdutosTab.tsx:1367 | NÃO (loading) E NÃO (filtrados.length === 0) |  |
| botão ou clique | Botao: ✏️ [onClick={() => { setDuplicarDe(null); setModal(p); }}] | CadastroProdutosTab.tsx:1371 | NÃO (loading) E NÃO (filtrados.length === 0) |  |
| botão ou clique | Botao: 🗑️ [onClick={() => excluir(p.id)}] | CadastroProdutosTab.tsx:1375 | NÃO (loading) E NÃO (filtrados.length === 0) E disabled={deletando === p.id} |  |
| janela ou peça | ProdutoModal: [onClose={() => { setModal(null); setDuplicarDe(null); }}] | CadastroProdutosTab.tsx:1391 | modal !== null |  |
| janela ou peça | BomViewer: [onClose={() => setBomView(null)}] | CadastroProdutosTab.tsx:1399 | bomView |  |

## src/ProdutoArquivos.tsx (5)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| mensagem | 'Não foi possível enviar:\n\n' + falhas.join('\n') | ProdutoArquivos.tsx:48 | se falhas.length |  |
| pergunta | `Remover o arquivo "${a.nome}" do produto?` | ProdutoArquivos.tsx:52 | sempre |  |
| campo | input | ProdutoArquivos.tsx:68 | !somenteLeitura E disabled={enviando} |  |
| link | {a.url} | ProdutoArquivos.tsx:77 | sempre |  |
| botão ou clique | Botao: {`Remover ${a.nome}`} [onClick={() => remover(a)}] | ProdutoArquivos.tsx:83 | !somenteLeitura |  |

## src/FiscalItemCampos.tsx (11)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| aviso ou selo | Faltam | FiscalItemCampos.tsx:54 | itemId && !carregando && !erroLeitura E faltas.length |  |
| aviso ou selo | Completo | FiscalItemCampos.tsx:54 | itemId && !carregando && !erroLeitura E NÃO (faltas.length) |  |
| aviso ou selo | Não foi possível ler os dados fiscais deste item ( ). Não grave nada por aqui até a leitura voltar. | FiscalItemCampos.tsx:62 | NÃO (!itemId) E NÃO (carregando) E erroLeitura |  |
| aviso ou selo | <Selo key={c} familia="atencao" ponto={false}> | FiscalItemCampos.tsx:65 | NÃO (!itemId) E NÃO (carregando) E faltas.length > 0 && !erroLeitura |  |
| campo | select "fit-orig" | FiscalItemCampos.tsx:69 | NÃO (!itemId) E NÃO (carregando) E disabled={travado} |  |
| campo | select "fit-mono" | FiscalItemCampos.tsx:75 | NÃO (!itemId) E NÃO (carregando) E disabled={travado} |  |
| campo | input "7 dígitos" | FiscalItemCampos.tsx:79 | NÃO (!itemId) E NÃO (carregando) E disabled={travado \|\| form.cest_nao_se_aplica} |  |
| campo | input | FiscalItemCampos.tsx:81 | NÃO (!itemId) E NÃO (carregando) E disabled={travado} |  |
| campo | input "3 dígitos, ex.: 999" | FiscalItemCampos.tsx:83 | NÃO (!itemId) E NÃO (carregando) E disabled={travado} |  |
| aviso ou selo | <Faixa tom={aviso.tom === 'erro' ? 'erro' : 'ok'}> | FiscalItemCampos.tsx:86 | NÃO (!itemId) E NÃO (carregando) E aviso |  |
| botão ou clique | Botao: Salvando… Salvar dados fiscais [onClick={salvar}] | FiscalItemCampos.tsx:89 | NÃO (!itemId) E NÃO (carregando) E podeEditar E disabled={ocupado \|\| travado \|\| !alterado} |  |

## src/FiscalCustoTela.tsx (23)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| aviso ou selo | Não foi possível ler o histórico de custo deste item ( ). Isso não quer dizer que não haja compras dele. | FiscalCustoTela.tsx:82 | se lido.erro |  |
| botão ou clique | Botao: Tentar de novo [onClick={ler}] | FiscalCustoTela.tsx:82 | se lido.erro |  |
| aviso ou selo | entrada entradas | FiscalCustoTela.tsx:96 | resumo |  |
| aviso ou selo | <Faixa tom="ok"> | FiscalCustoTela.tsx:99 | aplicadoAgora |  |
| aviso ou selo | sobre a entrada anterior | FiscalCustoTela.tsx:117 | ultimas.length > 0 E entrada.variacaoPct != null |  |
| aviso ou selo | Cadastro sem custo | FiscalCustoTela.tsx:118 | ultimas.length > 0 E comp?.situacao === 'sem_custo' |  |
| aviso ou selo | Cadastro em outra moeda: não compara | FiscalCustoTela.tsx:119 | ultimas.length > 0 E comp?.situacao === 'moeda_diferente' |  |
| aviso ou selo | Igual ao cadastro | FiscalCustoTela.tsx:120 | ultimas.length > 0 E comp?.situacao === 'igual' |  |
| aviso ou selo | trava `Mais de ${LIMITE_DA_DIFERENCA_PCT}% de diferença do cadastro` Difere do cadastro : (cadastro ) | FiscalCustoTela.tsx:122 | ultimas.length > 0 E comp && (comp.situacao === 'diferente' \|\| comp.situacao === 'trava') && comp.diferencaPct != null && comp.cadastroTotal != null |  |
| botão ou clique | Botao: Aplicar ao cadastro… [onClick={() => { setAplicadoAgora(''); setAplicando(entrada); }}] | FiscalCustoTela.tsx:129 | ultimas.length > 0 E podeAplicar E disabled={!!bloqueio} |  |
| aviso ou selo | Não foi possível ler os dados fiscais deste item ( ); por isso a conferência de NCM, CEST e origem não foi fe… | FiscalCustoTela.tsx:138 | erroFiscal |  |
| aviso ou selo | <Selo key={a.campo} familia="atencao" ponto={false}> | FiscalCustoTela.tsx:141 | avisos.length > 0 |  |
| coluna | Dia e nota | FiscalCustoTela.tsx:150 | custos.entradas.length > 0 |  |
| coluna | Fornecedor e empresa | FiscalCustoTela.tsx:150 | custos.entradas.length > 0 |  |
| coluna | Qtd. | FiscalCustoTela.tsx:150 | custos.entradas.length > 0 |  |
| coluna | Preço | FiscalCustoTela.tsx:150 | custos.entradas.length > 0 |  |
| coluna | IPI e ST | FiscalCustoTela.tsx:150 | custos.entradas.length > 0 |  |
| coluna | Custo total | FiscalCustoTela.tsx:150 | custos.entradas.length > 0 |  |
| coluna | Var. | FiscalCustoTela.tsx:150 | custos.entradas.length > 0 |  |
| botão ou clique | Botao: Mostrar só as mais novas `Mostrar as ${custos.entradas.length} entradas` [onClick={() => setTodas(v =>… | FiscalCustoTela.tsx:168 | custos.entradas.length > 0 E custos.entradas.length > LINHAS_A_VISTA |  |
| aviso ou selo | Não foi possível ler o que já foi aplicado ao cadastro deste item ( ). | FiscalCustoTela.tsx:183 | aplicadas?.erro |  |
| botão ou clique | Botao: Tentar de novo [onClick={ler}] | FiscalCustoTela.tsx:183 | aplicadas?.erro |  |
| janela ou peça | ModalAplicarAoCadastro: [onClose={() => setAplicando(null)}] | FiscalCustoTela.tsx:200 | aplicando && currentUser |  |

