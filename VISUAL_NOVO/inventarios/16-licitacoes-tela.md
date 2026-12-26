# Inventário: etapa 16, Licitações: a tela

**Só desta tela:** `LicitacoesTab.tsx`, `LicitacoesComum.tsx`, `useLicitacoes.ts`, `licitacoes.css`, `CampoRotulado.tsx`. **Compartilhados que ela edita:** nenhum na fatia 1.
**Telas em que aparece:** só Licitações. **Fatias:** (1) a tela: Processos, Relatório, Últimas visualizadas e Nova licitação (este arquivo); (2) a janela da licitação; (3) Contratos e Atas.

Feito sobre `origin/main` 79a4d297.

**Mudou de forma (mesma condição, nada saiu):**

| antes | agora |
|---|---|
| lista de cartões | Lista, com a licitação ao lado (só para ler; o botão abre a janela), e Tabela; a escolha é lembrada neste navegador |
| agenda e pipeline sempre em cima da lista | ao lado da Lista enquanto nada foi escolhido, em cima da Tabela e na visão Agenda e números |
| markup, análise, datas, agrupar e temperatura sempre à vista | em "Mais filtros", que diz quantos estão ligados e já abre quando o link traz algum |
| temperatura em barrinhas, com um botão próprio para limpar | três botões com a contagem; clicar de novo desliga, e "Limpar filtros" também |
| Perdida, Em Recurso, Impugnado e outros marcadores em vermelho | cinza ou âmbar: vermelho ficou para a disputa que passou com a licitação ainda aberta |
| a lista sumia enquanto relia | fica na tela; "Carregando" só quando não há nada para mostrar |
| leitura recusada das últimas visualizadas aparecia como nenhuma | faixa vermelha com "Tentar de novo" |

**Travas (contagem que mudou, sem mudar regra):** a leitura de `visualizacoes_recentes` é a mesma; só passou a olhar o erro.

## src/LicitacoesTab.tsx (93)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| campo | input "0,00" | LicitacoesTab.tsx:47 | se type === 'money' | LicitacoesTab.tsx:53 |
| campo | CampoTelefone {id} | LicitacoesTab.tsx:56 | se type === 'tel' | LicitacoesTab.tsx:62 |
| campo | input {id} | LicitacoesTab.tsx:63 | sempre | LicitacoesTab.tsx:69 |
| mensagem | 'Número da licitação obrigatório!' | LicitacoesTab.tsx:78 | se !form.numero.trim() | LicitacoesTab.tsx:84 |
| mensagem | 'Nome do projeto obrigatório!' | LicitacoesTab.tsx:79 | se !form.nome_projeto.trim() | LicitacoesTab.tsx:85 |
| mensagem | 'Órgão obrigatório!' | LicitacoesTab.tsx:80 | se !form.orgao.trim() | LicitacoesTab.tsx:86 |
| mensagem | mensagemContatoDaLicitacao(conferenciaContato) | LicitacoesTab.tsx:83 | se !conferenciaContato.ok | LicitacoesTab.tsx:89 |
| mensagem | 'Erro ao salvar: ' + error.message | LicitacoesTab.tsx:105 | se error | LicitacoesTab.tsx:111 |
| mensagem | `A licitação foi criada, mas o contato do cliente não foi gravado (${erroContato.message}). Abra a licitação … | LicitacoesTab.tsx:112 | se erroContato | LicitacoesTab.tsx:118 |
| pergunta | 'Esta licitação ainda não foi criada e o que foi digitado se perde.\nFechar mesmo assim?' | LicitacoesTab.tsx:122 | digitouAlgo() | LicitacoesTab.tsx:128 |
| janela | "modal-overlay acn-lic-overlay acn-lic-ov-nova" | LicitacoesTab.tsx:127 | sempre | LicitacoesTab.tsx:133 |
| botão ou clique | Botao: "Fechar" [onClick={onClose}] | LicitacoesTab.tsx:131 | sempre | LicitacoesTab.tsx:133 |
| botão ou clique | Botao: [onClick={() => set('faturamento_empresa', opt)}] | LicitacoesTab.tsx:141 | sempre | LicitacoesTab.tsx:135 |
| campo | ModalNovaInput {form.numero} | LicitacoesTab.tsx:150 | sempre | LicitacoesTab.tsx:157 |
| campo | CampoRotulado | LicitacoesTab.tsx:151 | sempre | LicitacoesTab.tsx:158 |
| campo | select {id} | LicitacoesTab.tsx:152 | sempre | LicitacoesTab.tsx:159 |
| campo | ModalNovaInput {form.nome_projeto} | LicitacoesTab.tsx:160 | sempre | LicitacoesTab.tsx:167 |
| campo | ModalNovaInput {form.orgao} | LicitacoesTab.tsx:161 | sempre | LicitacoesTab.tsx:168 |
| botão ou clique | Botao: [onClick={() => set('tipo_objeto', opt)}] | LicitacoesTab.tsx:167 | sempre | LicitacoesTab.tsx:148 |
| campo | ModalNovaInput {form.valor_estimado} | LicitacoesTab.tsx:176 | sempre | LicitacoesTab.tsx:183 |
| campo | SelectMultiplo "—" | LicitacoesTab.tsx:179 | sempre | LicitacoesTab.tsx:185 |
| botão ou clique | Botao: [onClick={() => set('forma_disputa', opt)}] | LicitacoesTab.tsx:188 | sempre | LicitacoesTab.tsx:174 |
| campo | ModalNovaInput {contato.nome} | LicitacoesTab.tsx:199 | sempre | LicitacoesTab.tsx:206 |
| campo | ModalNovaInput {contato.telefone} | LicitacoesTab.tsx:201 | sempre | LicitacoesTab.tsx:208 |
| campo | ModalNovaInput {contato.email} | LicitacoesTab.tsx:202 | sempre | LicitacoesTab.tsx:209 |
| campo | ModalNovaInput {form.data_limite_proposta} | LicitacoesTab.tsx:209 | sempre | LicitacoesTab.tsx:216 |
| campo | ModalNovaInput {form.data_disputa} | LicitacoesTab.tsx:210 | sempre | LicitacoesTab.tsx:217 |
| botão ou clique | Botao: Cancelar [onClick={onClose}] | LicitacoesTab.tsx:216 | sempre | LicitacoesTab.tsx:138 |
| botão ou clique | Botao: Salvando... Criar Licitação [onClick={salvar}] | LicitacoesTab.tsx:217 | disabled={salvando} | LicitacoesTab.tsx:195 |
| aviso ou selo | <Selo key={m} familia={FAMILIA_MARCADOR[m] \|\| 'erro'} ponto={false}> | LicitacoesTab.tsx:247 | sempre | LicitacoesVn.tsx:33 |
| aviso ou selo | EPP | LicitacoesTab.tsx:249 | l.epp | LicitacoesVn.tsx:34 |
| aviso ou selo | <Selo familia="neutro" ponto={false}> | LicitacoesTab.tsx:250 | l.classificacao | LicitacoesVn.tsx:35 |
| botão ou clique | button: — [onClick={onClick}] | LicitacoesTab.tsx:254 | sempre | LicitacoesVn.tsx:125 |
| aviso ou selo | <Selo familia={familia}> | LicitacoesTab.tsx:258 | sempre | LicitacoesVn.tsx:130 |
| link | {l.orgao} | LicitacoesTab.tsx:267 | l.orgao E orgaoEhLink | LicitacoesVn.tsx:42 |
| botão ou clique | Botao: Atualizar [onClick={onClick}] | LicitacoesTab.tsx:276 | sempre | LicitacoesVn.tsx:134 |
| campo | select {anoFiltro} | LicitacoesTab.tsx:324 | sempre | LicitacoesTab.tsx:268 |
| coluna | Nº | LicitacoesTab.tsx:370 | sempre | LicitacoesTab.tsx:314 |
| coluna | Projeto / Órgão | LicitacoesTab.tsx:371 | sempre | LicitacoesTab.tsx:315 |
| coluna | Tipo | LicitacoesTab.tsx:372 | sempre | LicitacoesTab.tsx:316 |
| coluna | Valor | LicitacoesTab.tsx:373 | verValores | LicitacoesTab.tsx:317 |
| coluna | Disputa | LicitacoesTab.tsx:374 | sempre | LicitacoesTab.tsx:318 |
| coluna | Status | LicitacoesTab.tsx:375 | sempre | LicitacoesTab.tsx:319 |
| coluna | Abrir | LicitacoesTab.tsx:376 | sempre | LicitacoesTab.tsx:320 |
| botão ou clique | tr: — — — Ver [onClick={() => onOpenLicit(l)}] | LicitacoesTab.tsx:381 | sempre | LicitacoesTab.tsx:325 |
| aviso ou selo | <Selo familia={FAMILIA_STATUS_LICIT[l.status] \|\| 'neutro'}> | LicitacoesTab.tsx:392 | sempre | LicitacoesTab.tsx:336 |
| botão ou clique | Botao: Ver [onClick={e => { e.stopPropagation(); onOpenLicit(l); }}] | LicitacoesTab.tsx:394 | sempre | LicitacoesTab.tsx:338 |
| botão ou clique | Botao: Ver em Contratos e Atas [onClick={aoVerGanhas}] | LicitacoesTab.tsx:472 | c.rot === 'Ganhas' && aoVerGanhas | LicitacoesTab.tsx:415 |
| campo | input "licit-mes-pipeline" | LicitacoesTab.tsx:478 | sempre | LicitacoesTab.tsx:421 |
| botão ou clique | Botao: Limpar [onClick={() => setMesFiltro('')}] | LicitacoesTab.tsx:479 | mesFiltro | LicitacoesTab.tsx:422 |
| link e endereço | useFiltroNoEndereco({ tela: 'licitacoes', chave: 'status', padrao: 'Aberta', validar: v => v === 'todas' \|\|… | LicitacoesTab.tsx:497 | sempre | LicitacoesTab.tsx:477 |
| link e endereço | useFiltroNoEndereco({ tela: 'licitacoes', chave: 'tipo', padrao: 'Direta', validar: v => ['todos', 'Direta', … | LicitacoesTab.tsx:498 | sempre | LicitacoesTab.tsx:477 |
| link e endereço | useFiltroNoEndereco({ tela: 'licitacoes', chave: 'de', padrao: '', validar: v => /^\d{4}-\d{2}-\d{2}$/.test(v… | LicitacoesTab.tsx:502 | sempre | LicitacoesTab.tsx:477 |
| link e endereço | useFiltroNoEndereco({ tela: 'licitacoes', chave: 'ate', padrao: '', validar: v => /^\d{4}-\d{2}-\d{2}$/.test(… | LicitacoesTab.tsx:503 | sempre | LicitacoesTab.tsx:477 |
| link e endereço | useAbaNoEndereco({ tela: 'licitacoes' }) | LicitacoesTab.tsx:509 | sempre | LicitacoesTab.tsx:477 |
| link e endereço | useRegistroNoEndereco({ tela: 'licitacoes', tipo: 'contrato', rotulo: 'a ata ou o contrato', aberto: contrato… | LicitacoesTab.tsx:535 | sempre | LicitacoesTab.tsx:489 |
| chega de fora | pend = (window as any).__acnDeepLink | LicitacoesTab.tsx:578 | sempre | LicitacoesTab.tsx:542 |
| chega de fora | (window as any).__acnDeepLink = null | LicitacoesTab.tsx:580 | sempre | LicitacoesTab.tsx:542 |
| chega de fora | 'acn:abrir-registro' | LicitacoesTab.tsx:585 | sempre | LicitacoesTab.tsx:539 |
| link e endereço | useRegistroNoEndereco({ tela: 'licitacoes', tipo: 'licitacao', rotulo: 'a licitação', aberto: selected?.id ? … | LicitacoesTab.tsx:593 | sempre | LicitacoesTab.tsx:549 |
| mensagem | 'Só o Admin e o Gerente de Licitações podem excluir uma licitação.' | LicitacoesTab.tsx:628 | se !podeExcluirLicitacao(currentUser) | LicitacoesTab.tsx:585 |
| mensagem | `Não foi possível conferir o que está ligado a "${l.numero}" (${bloq.erro}). Por segurança, nada foi excluído… | LicitacoesTab.tsx:630 | se bloq.erro | LicitacoesTab.tsx:584 |
| mensagem | `"${l.numero}" não pode ser excluída porque tem:\n• ${bloq.motivos.join('\n• ')}\nDesfaça esses vínculos ante… | LicitacoesTab.tsx:631 | se bloq.motivos.length | LicitacoesTab.tsx:585 |
| pergunta | `Excluir "${l.numero} — ${l.nome_projeto}"?` | LicitacoesTab.tsx:632 | sempre | LicitacoesTab.tsx:586 |
| botão ou clique | Botao: Nova licitação [onClick={() => setModalNova(true)}] | LicitacoesTab.tsx:746 | isAnalista | LicitacoesTab.tsx:717 |
| aba ou filtro | Abas {[ { id: 'processos', rotulo: 'Processos' }, { id: 'contratos_atas', rotulo: 'Contratos e Atas', contage… | LicitacoesTab.tsx:747 | sempre | LicitacoesTab.tsx:809 |
| aba ou filtro | Chips {[{ id:'todas', rotulo:'Todas', contagem: licitacoes.length }, ...STATUS_LIST.map(st => ({ id: st, rotu… | LicitacoesTab.tsx:771 | aba === 'processos' && !contratoAberto | LicitacoesTab.tsx:737 |
| botão ou clique | div: {`${t.label}: ${n}`} [onClick={() => setFiltroTemp(ativo ? '' : t.v)} onKeyDown={e => { if (e.key === 'E… | LicitacoesTab.tsx:785 | aba === 'processos' && !contratoAberto | LicitacoesTab.tsx:742 |
| botão ou clique | Botao: ✕ [onClick={() => setFiltroTemp('')}] | LicitacoesTab.tsx:797 | aba === 'processos' && !contratoAberto E filtroTemp | LicitacoesTab.tsx:742 |
| campo | CampoRotulado | LicitacoesTab.tsx:805 | aba === 'processos' && !contratoAberto | LicitacoesTab.tsx:720 |
| campo | input "Projeto, órgão, portal…" | LicitacoesTab.tsx:806 | aba === 'processos' && !contratoAberto | LicitacoesTab.tsx:720 |
| campo | CampoRotulado | LicitacoesTab.tsx:809 | aba === 'processos' && !contratoAberto | LicitacoesTab.tsx:721 |
| campo | select {id} | LicitacoesTab.tsx:810 | aba === 'processos' && !contratoAberto | LicitacoesTab.tsx:721 |
| campo | CampoRotulado | LicitacoesTab.tsx:814 | aba === 'processos' && !contratoAberto | LicitacoesTab.tsx:724 |
| campo | select {id} | LicitacoesTab.tsx:815 | aba === 'processos' && !contratoAberto | LicitacoesTab.tsx:724 |
| campo | CampoRotulado | LicitacoesTab.tsx:820 | aba === 'processos' && !contratoAberto | LicitacoesTab.tsx:744 |
| campo | select {id} | LicitacoesTab.tsx:821 | aba === 'processos' && !contratoAberto | LicitacoesTab.tsx:745 |
| campo | CampoRotulado | LicitacoesTab.tsx:829 | aba === 'processos' && !contratoAberto | LicitacoesTab.tsx:753 |
| campo | select {id} | LicitacoesTab.tsx:830 | aba === 'processos' && !contratoAberto | LicitacoesTab.tsx:754 |
| campo | CampoRotulado | LicitacoesTab.tsx:838 | aba === 'processos' && !contratoAberto | LicitacoesTab.tsx:762 |
| campo | input {id} | LicitacoesTab.tsx:839 | aba === 'processos' && !contratoAberto | LicitacoesTab.tsx:763 |
| campo | CampoRotulado | LicitacoesTab.tsx:841 | aba === 'processos' && !contratoAberto | LicitacoesTab.tsx:765 |
| campo | input {id} | LicitacoesTab.tsx:842 | aba === 'processos' && !contratoAberto | LicitacoesTab.tsx:766 |
| campo | CampoRotulado | LicitacoesTab.tsx:844 | aba === 'processos' && !contratoAberto | LicitacoesTab.tsx:768 |
| campo | select {id} | LicitacoesTab.tsx:845 | aba === 'processos' && !contratoAberto | LicitacoesTab.tsx:769 |
| botão ou clique | Botao: Limpar filtros [onClick={() => { setFiltroTipo('Direta'); setFiltroAnaliseSetor('to…] | LicitacoesTab.tsx:855 | aba === 'processos' && !contratoAberto E (filtroTipo!=='Direta'\|\|filtroAnaliseSetor!=='todas'\|\|filtroMarkup\|\|filtroPeriodoDe\|\|filtroPeriodoAte\|\|agrupamentoPeriodo\|\|busca) | LicitacoesTab.tsx:730 |
| aviso ou selo | Não foi possível ler as licitações ( ). Isso não quer dizer que não haja licitação ; a lista abaixo é a da úl… | LicitacoesTab.tsx:865 | erroLista | LicitacoesTab.tsx:806 |
| botão ou clique | Botao: Tentar de novo [onClick={fetchLicit}] | LicitacoesTab.tsx:865 | erroLista | LicitacoesTab.tsx:806 |
| aviso ou selo | <FaixaDoMarkup erro={erroMarkup} temSelos={Object.keys(markupPorLicit).length > 0} onTentar={recarregarMarkup… | LicitacoesTab.tsx:867 | sempre | LicitacoesTab.tsx:811 |
| botão ou clique | LicitCard: [onClick={() => setSelected(l)}] | LicitacoesTab.tsx:914 | NÃO (contratoAberto \|\| aba === 'contratos_atas') E NÃO (vistaRelatorio) E NÃO (loading \|\| (modoRecentes && recentesLicitLoading)) E NÃO (!lista.length) E gruposPeriodo | LicitacoesTab.tsx:859 |
| botão ou clique | LicitCard: [onClick={() => setSelected(l)}] | LicitacoesTab.tsx:920 | NÃO (contratoAberto \|\| aba === 'contratos_atas') E NÃO (vistaRelatorio) E NÃO (loading \|\| (modoRecentes && recentesLicitLoading)) E NÃO (!lista.length) E NÃO (gruposPeriodo) | LicitacoesTab.tsx:861 |
| janela ou peça | ModalNova: [onClose={() => setModalNova(false)}] | LicitacoesTab.tsx:928 | modalNova | LicitacoesTab.tsx:43 |
| janela ou peça | LicitacaoModal: [onClose={() => setSelected(null)}] | LicitacoesTab.tsx:937 | selected | LicitacoesTab.tsx:887 |

## src/LicitacoesComum.tsx (8)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| mensagem | 'Não foi possível ler o registro antes de excluir (' + (erroLeitura?.message \|\| 'não encontrado') + '). Nad… | LicitacoesComum.tsx:80 | se erroLeitura \|\| !reg | LicitacoesComum.tsx:80 |
| mensagem | 'Não foi possível guardar a cópia de segurança (' + (erroLixeira?.message \|\| 'sem resposta') + '). Nada foi… | LicitacoesComum.tsx:84 | se erroLixeira \|\| !lix?.id | LicitacoesComum.tsx:84 |
| mensagem | 'Não foi possível excluir (' + (erroExclusao?.message \|\| 'o banco não apagou nada') + ').' | LicitacoesComum.tsx:88 | se erroExclusao \|\| !apagados?.length | LicitacoesComum.tsx:88 |
| chega de fora | 'acn:undo-disponivel' | LicitacoesComum.tsx:105 | sempre | LicitacoesComum.tsx:105 |
| mensagem | 'Não foi possível desfazer: ' + error.message | LicitacoesComum.tsx:114 | se error | LicitacoesComum.tsx:114 |
| chega de fora | 'keydown' | LicitacoesComum.tsx:130 | sempre | LicitacoesComum.tsx:130 |
| botão ou clique | Botao: Desfazer (Ctrl+Z) [onClick={desfazer}] | LicitacoesComum.tsx:138 | sempre | LicitacoesComum.tsx:138 |
| aviso ou selo | : ⚠️ ` (${dias}d)` | LicitacoesComum.tsx:333 | sempre | LicitacoesComum.tsx:333 |

