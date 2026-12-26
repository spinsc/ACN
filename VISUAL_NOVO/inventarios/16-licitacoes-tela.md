# Inventário: etapa 16, Licitações: a tela

**Só desta tela:** `LicitacoesTab.tsx`, `LicitacoesComum.tsx`, `useLicitacoes.ts`, `licitacoes.css`, `CampoRotulado.tsx`. **Compartilhados que ela edita:** nenhum na fatia 1.
**Telas em que aparece:** só Licitações. **Fatias:** (1) a tela: Processos, Relatório, Últimas visualizadas e Nova licitação (este arquivo); (2) a janela da licitação; (3) Contratos e Atas.

Feito sobre `origin/main` 79a4d297.

## src/LicitacoesTab.tsx (93)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| campo | input "0,00" | LicitacoesTab.tsx:47 | se type === 'money' |  |
| campo | CampoTelefone {id} | LicitacoesTab.tsx:56 | se type === 'tel' |  |
| campo | input {id} | LicitacoesTab.tsx:63 | sempre |  |
| mensagem | 'Número da licitação obrigatório!' | LicitacoesTab.tsx:78 | se !form.numero.trim() |  |
| mensagem | 'Nome do projeto obrigatório!' | LicitacoesTab.tsx:79 | se !form.nome_projeto.trim() |  |
| mensagem | 'Órgão obrigatório!' | LicitacoesTab.tsx:80 | se !form.orgao.trim() |  |
| mensagem | mensagemContatoDaLicitacao(conferenciaContato) | LicitacoesTab.tsx:83 | se !conferenciaContato.ok |  |
| mensagem | 'Erro ao salvar: ' + error.message | LicitacoesTab.tsx:105 | se error |  |
| mensagem | `A licitação foi criada, mas o contato do cliente não foi gravado (${erroContato.message}). Abra a licitação … | LicitacoesTab.tsx:112 | se erroContato |  |
| pergunta | 'Esta licitação ainda não foi criada e o que foi digitado se perde.\nFechar mesmo assim?' | LicitacoesTab.tsx:122 | digitouAlgo() |  |
| janela | "modal-overlay acn-lic-overlay acn-lic-ov-nova" | LicitacoesTab.tsx:127 | sempre |  |
| botão ou clique | Botao: "Fechar" [onClick={onClose}] | LicitacoesTab.tsx:131 | sempre |  |
| botão ou clique | Botao: [onClick={() => set('faturamento_empresa', opt)}] | LicitacoesTab.tsx:141 | sempre |  |
| campo | ModalNovaInput {form.numero} | LicitacoesTab.tsx:150 | sempre |  |
| campo | CampoRotulado | LicitacoesTab.tsx:151 | sempre |  |
| campo | select {id} | LicitacoesTab.tsx:152 | sempre |  |
| campo | ModalNovaInput {form.nome_projeto} | LicitacoesTab.tsx:160 | sempre |  |
| campo | ModalNovaInput {form.orgao} | LicitacoesTab.tsx:161 | sempre |  |
| botão ou clique | Botao: [onClick={() => set('tipo_objeto', opt)}] | LicitacoesTab.tsx:167 | sempre |  |
| campo | ModalNovaInput {form.valor_estimado} | LicitacoesTab.tsx:176 | sempre |  |
| campo | SelectMultiplo "—" | LicitacoesTab.tsx:179 | sempre |  |
| botão ou clique | Botao: [onClick={() => set('forma_disputa', opt)}] | LicitacoesTab.tsx:188 | sempre |  |
| campo | ModalNovaInput {contato.nome} | LicitacoesTab.tsx:199 | sempre |  |
| campo | ModalNovaInput {contato.telefone} | LicitacoesTab.tsx:201 | sempre |  |
| campo | ModalNovaInput {contato.email} | LicitacoesTab.tsx:202 | sempre |  |
| campo | ModalNovaInput {form.data_limite_proposta} | LicitacoesTab.tsx:209 | sempre |  |
| campo | ModalNovaInput {form.data_disputa} | LicitacoesTab.tsx:210 | sempre |  |
| botão ou clique | Botao: Cancelar [onClick={onClose}] | LicitacoesTab.tsx:216 | sempre |  |
| botão ou clique | Botao: Salvando... Criar Licitação [onClick={salvar}] | LicitacoesTab.tsx:217 | disabled={salvando} |  |
| aviso ou selo | <Selo key={m} familia={FAMILIA_MARCADOR[m] \|\| 'erro'} ponto={false}> | LicitacoesTab.tsx:247 | sempre |  |
| aviso ou selo | EPP | LicitacoesTab.tsx:249 | l.epp |  |
| aviso ou selo | <Selo familia="neutro" ponto={false}> | LicitacoesTab.tsx:250 | l.classificacao |  |
| botão ou clique | button: — [onClick={onClick}] | LicitacoesTab.tsx:254 | sempre |  |
| aviso ou selo | <Selo familia={familia}> | LicitacoesTab.tsx:258 | sempre |  |
| link | {l.orgao} | LicitacoesTab.tsx:267 | l.orgao E orgaoEhLink |  |
| botão ou clique | Botao: Atualizar [onClick={onClick}] | LicitacoesTab.tsx:276 | sempre |  |
| campo | select {anoFiltro} | LicitacoesTab.tsx:324 | sempre |  |
| coluna | Nº | LicitacoesTab.tsx:370 | sempre |  |
| coluna | Projeto / Órgão | LicitacoesTab.tsx:371 | sempre |  |
| coluna | Tipo | LicitacoesTab.tsx:372 | sempre |  |
| coluna | Valor | LicitacoesTab.tsx:373 | verValores |  |
| coluna | Disputa | LicitacoesTab.tsx:374 | sempre |  |
| coluna | Status | LicitacoesTab.tsx:375 | sempre |  |
| coluna | Abrir | LicitacoesTab.tsx:376 | sempre |  |
| botão ou clique | tr: — — — Ver [onClick={() => onOpenLicit(l)}] | LicitacoesTab.tsx:381 | sempre |  |
| aviso ou selo | <Selo familia={FAMILIA_STATUS_LICIT[l.status] \|\| 'neutro'}> | LicitacoesTab.tsx:392 | sempre |  |
| botão ou clique | Botao: Ver [onClick={e => { e.stopPropagation(); onOpenLicit(l); }}] | LicitacoesTab.tsx:394 | sempre |  |
| botão ou clique | Botao: Ver em Contratos e Atas [onClick={aoVerGanhas}] | LicitacoesTab.tsx:472 | c.rot === 'Ganhas' && aoVerGanhas |  |
| campo | input "licit-mes-pipeline" | LicitacoesTab.tsx:478 | sempre |  |
| botão ou clique | Botao: Limpar [onClick={() => setMesFiltro('')}] | LicitacoesTab.tsx:479 | mesFiltro |  |
| link e endereço | useFiltroNoEndereco({ tela: 'licitacoes', chave: 'status', padrao: 'Aberta', validar: v => v === 'todas' \|\|… | LicitacoesTab.tsx:497 | sempre |  |
| link e endereço | useFiltroNoEndereco({ tela: 'licitacoes', chave: 'tipo', padrao: 'Direta', validar: v => ['todos', 'Direta', … | LicitacoesTab.tsx:498 | sempre |  |
| link e endereço | useFiltroNoEndereco({ tela: 'licitacoes', chave: 'de', padrao: '', validar: v => /^\d{4}-\d{2}-\d{2}$/.test(v… | LicitacoesTab.tsx:502 | sempre |  |
| link e endereço | useFiltroNoEndereco({ tela: 'licitacoes', chave: 'ate', padrao: '', validar: v => /^\d{4}-\d{2}-\d{2}$/.test(… | LicitacoesTab.tsx:503 | sempre |  |
| link e endereço | useAbaNoEndereco({ tela: 'licitacoes' }) | LicitacoesTab.tsx:509 | sempre |  |
| link e endereço | useRegistroNoEndereco({ tela: 'licitacoes', tipo: 'contrato', rotulo: 'a ata ou o contrato', aberto: contrato… | LicitacoesTab.tsx:535 | sempre |  |
| chega de fora | pend = (window as any).__acnDeepLink | LicitacoesTab.tsx:578 | sempre |  |
| chega de fora | (window as any).__acnDeepLink = null | LicitacoesTab.tsx:580 | sempre |  |
| chega de fora | 'acn:abrir-registro' | LicitacoesTab.tsx:585 | sempre |  |
| link e endereço | useRegistroNoEndereco({ tela: 'licitacoes', tipo: 'licitacao', rotulo: 'a licitação', aberto: selected?.id ? … | LicitacoesTab.tsx:593 | sempre |  |
| mensagem | 'Só o Admin e o Gerente de Licitações podem excluir uma licitação.' | LicitacoesTab.tsx:628 | se !podeExcluirLicitacao(currentUser) |  |
| mensagem | `Não foi possível conferir o que está ligado a "${l.numero}" (${bloq.erro}). Por segurança, nada foi excluído… | LicitacoesTab.tsx:630 | se bloq.erro |  |
| mensagem | `"${l.numero}" não pode ser excluída porque tem:\n• ${bloq.motivos.join('\n• ')}\nDesfaça esses vínculos ante… | LicitacoesTab.tsx:631 | se bloq.motivos.length |  |
| pergunta | `Excluir "${l.numero} — ${l.nome_projeto}"?` | LicitacoesTab.tsx:632 | sempre |  |
| botão ou clique | Botao: Nova licitação [onClick={() => setModalNova(true)}] | LicitacoesTab.tsx:746 | isAnalista |  |
| aba ou filtro | Abas {[ { id: 'processos', rotulo: 'Processos' }, { id: 'contratos_atas', rotulo: 'Contratos e Atas', contage… | LicitacoesTab.tsx:747 | sempre |  |
| aba ou filtro | Chips {[{ id:'todas', rotulo:'Todas', contagem: licitacoes.length }, ...STATUS_LIST.map(st => ({ id: st, rotu… | LicitacoesTab.tsx:771 | aba === 'processos' && !contratoAberto |  |
| botão ou clique | div: {`${t.label}: ${n}`} [onClick={() => setFiltroTemp(ativo ? '' : t.v)} onKeyDown={e => { if (e.key === 'E… | LicitacoesTab.tsx:785 | aba === 'processos' && !contratoAberto |  |
| botão ou clique | Botao: ✕ [onClick={() => setFiltroTemp('')}] | LicitacoesTab.tsx:797 | aba === 'processos' && !contratoAberto E filtroTemp |  |
| campo | CampoRotulado | LicitacoesTab.tsx:805 | aba === 'processos' && !contratoAberto |  |
| campo | input "Projeto, órgão, portal…" | LicitacoesTab.tsx:806 | aba === 'processos' && !contratoAberto |  |
| campo | CampoRotulado | LicitacoesTab.tsx:809 | aba === 'processos' && !contratoAberto |  |
| campo | select {id} | LicitacoesTab.tsx:810 | aba === 'processos' && !contratoAberto |  |
| campo | CampoRotulado | LicitacoesTab.tsx:814 | aba === 'processos' && !contratoAberto |  |
| campo | select {id} | LicitacoesTab.tsx:815 | aba === 'processos' && !contratoAberto |  |
| campo | CampoRotulado | LicitacoesTab.tsx:820 | aba === 'processos' && !contratoAberto |  |
| campo | select {id} | LicitacoesTab.tsx:821 | aba === 'processos' && !contratoAberto |  |
| campo | CampoRotulado | LicitacoesTab.tsx:829 | aba === 'processos' && !contratoAberto |  |
| campo | select {id} | LicitacoesTab.tsx:830 | aba === 'processos' && !contratoAberto |  |
| campo | CampoRotulado | LicitacoesTab.tsx:838 | aba === 'processos' && !contratoAberto |  |
| campo | input {id} | LicitacoesTab.tsx:839 | aba === 'processos' && !contratoAberto |  |
| campo | CampoRotulado | LicitacoesTab.tsx:841 | aba === 'processos' && !contratoAberto |  |
| campo | input {id} | LicitacoesTab.tsx:842 | aba === 'processos' && !contratoAberto |  |
| campo | CampoRotulado | LicitacoesTab.tsx:844 | aba === 'processos' && !contratoAberto |  |
| campo | select {id} | LicitacoesTab.tsx:845 | aba === 'processos' && !contratoAberto |  |
| botão ou clique | Botao: Limpar filtros [onClick={() => { setFiltroTipo('Direta'); setFiltroAnaliseSetor('to…] | LicitacoesTab.tsx:855 | aba === 'processos' && !contratoAberto E (filtroTipo!=='Direta'\|\|filtroAnaliseSetor!=='todas'\|\|filtroMarkup\|\|filtroPeriodoDe\|\|filtroPeriodoAte\|\|agrupamentoPeriodo\|\|busca) |  |
| aviso ou selo | Não foi possível ler as licitações ( ). Isso não quer dizer que não haja licitação ; a lista abaixo é a da úl… | LicitacoesTab.tsx:865 | erroLista |  |
| botão ou clique | Botao: Tentar de novo [onClick={fetchLicit}] | LicitacoesTab.tsx:865 | erroLista |  |
| aviso ou selo | <FaixaDoMarkup erro={erroMarkup} temSelos={Object.keys(markupPorLicit).length > 0} onTentar={recarregarMarkup… | LicitacoesTab.tsx:867 | sempre |  |
| botão ou clique | LicitCard: [onClick={() => setSelected(l)}] | LicitacoesTab.tsx:914 | NÃO (contratoAberto \|\| aba === 'contratos_atas') E NÃO (vistaRelatorio) E NÃO (loading \|\| (modoRecentes && recentesLicitLoading)) E NÃO (!lista.length) E gruposPeriodo |  |
| botão ou clique | LicitCard: [onClick={() => setSelected(l)}] | LicitacoesTab.tsx:920 | NÃO (contratoAberto \|\| aba === 'contratos_atas') E NÃO (vistaRelatorio) E NÃO (loading \|\| (modoRecentes && recentesLicitLoading)) E NÃO (!lista.length) E NÃO (gruposPeriodo) |  |
| janela ou peça | ModalNova: [onClose={() => setModalNova(false)}] | LicitacoesTab.tsx:928 | modalNova |  |
| janela ou peça | LicitacaoModal: [onClose={() => setSelected(null)}] | LicitacoesTab.tsx:937 | selected |  |

## src/LicitacoesComum.tsx (8)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| mensagem | 'Não foi possível ler o registro antes de excluir (' + (erroLeitura?.message \|\| 'não encontrado') + '). Nad… | LicitacoesComum.tsx:80 | se erroLeitura \|\| !reg |  |
| mensagem | 'Não foi possível guardar a cópia de segurança (' + (erroLixeira?.message \|\| 'sem resposta') + '). Nada foi… | LicitacoesComum.tsx:84 | se erroLixeira \|\| !lix?.id |  |
| mensagem | 'Não foi possível excluir (' + (erroExclusao?.message \|\| 'o banco não apagou nada') + ').' | LicitacoesComum.tsx:88 | se erroExclusao \|\| !apagados?.length |  |
| chega de fora | 'acn:undo-disponivel' | LicitacoesComum.tsx:105 | sempre |  |
| mensagem | 'Não foi possível desfazer: ' + error.message | LicitacoesComum.tsx:114 | se error |  |
| chega de fora | 'keydown' | LicitacoesComum.tsx:130 | sempre |  |
| botão ou clique | Botao: Desfazer (Ctrl+Z) [onClick={desfazer}] | LicitacoesComum.tsx:138 | sempre |  |
| aviso ou selo | : ⚠️ ` (${dias}d)` | LicitacoesComum.tsx:333 | sempre |  |

