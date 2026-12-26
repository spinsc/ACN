# Inventário: etapa 16, Contratos e Atas

Feito sobre `origin/main` 9e8065bf. Tirado do código com `inventario.cjs`; destinos preenchidos e conferidos.

**Só desta tela:** `ContratosAtasTab.tsx`, `ContratoPagina.tsx`, as cinco abas da página (`ContratosItensTab`, `ContratosEmpenhosTab`, `ContratosNotasTab`, `ContratosDocumentosTab`, `ContratosHistoricoTab`) e as dez janelas (`Contratos*Form.tsx`, `ContratosAvisosTela.tsx`). **Novo:** `ContratosVn.tsx` (a linha da Lista e o quadro ao lado). **Compartilhados que ela edita:** nenhum.
**Telas em que aparece:** Licitações; a página abre também por Avisos, Calendário e link colado, sempre pelo endereço.

Conferido em 26/12/2026 por comparação de 97 cenas entre a versão de antes e a nova (lista, fila, página da ata e do contrato, cada aba e cada janela, para quem vê e para quem não vê valores): os mesmos botões, campos, opções, rótulos e textos.

**Mudou de forma (mesma condição, nada saiu):**

| antes | agora |
|---|---|
| a aba abria direto na tabela | abre na **Lista**, com a ata ou o contrato ao lado; **Tabela** é a de antes, com todas as colunas, e a escolha fica lembrada |
| números e "Quando o sistema avisa" por cima e por baixo da tabela | ao lado da Lista enquanto nada está escolhido; na Tabela, como antes; no celular, em **Números e avisos** |
| filtros "Vence em" e "Entrega" em botões | na Lista são duas caixas de escolha com as mesmas contagens; Tipo, Empresa, Situação e Ordenar por ficam em **Mais filtros**, que diz quantos estão ligados |
| abrir a licitação de uma ata pedia abrir a página antes | o botão também está no quadro ao lado |
| Cancelar antes do botão que grava | o botão que grava vem primeiro; cancelar o registro (nota, empenho, entrega, documento, aditivo) fica no fim |

## src/ContratosAtasTab.tsx (47)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| aviso ou selo | Esgotado | ContratosAtasTab.tsx:47 | t.esgotada | ContratosAtasTab.tsx:54 |
| aviso ou selo | <Selo familia={t.familia}> | ContratosAtasTab.tsx:59 | sempre | ContratosAtasTab.tsx:66 |
| link e endereço | useFiltroNoEndereco({ ...daAba, chave: 'visao', padrao: 'auto', validar: v => v === 'auto' \|\| v === 'cadast… | ContratosAtasTab.tsx:70 | sempre | ContratosAtasTab.tsx:77 |
| link e endereço | useFiltroNoEndereco({ ...daAba, chave: 'vence', padrao: 'todas', validar: v => v === 'todas' \|\| FAIXAS_DE_V… | ContratosAtasTab.tsx:71 | sempre | ContratosAtasTab.tsx:78 |
| link e endereço | useFiltroNoEndereco({ ...daAba, chave: 'instrumento', padrao: 'todos', validar: v => v === 'todos' \|\| TIPOS… | ContratosAtasTab.tsx:72 | sempre | ContratosAtasTab.tsx:79 |
| link e endereço | useFiltroNoEndereco({ ...daAba, chave: 'empresa', padrao: 'todas', validar: v => v === 'todas' \|\| v === 'AC… | ContratosAtasTab.tsx:73 | sempre | ContratosAtasTab.tsx:80 |
| link e endereço | useFiltroNoEndereco({ ...daAba, chave: 'situacao', padrao: 'ativos', validar: v => v === 'ativos' \|\| v === … | ContratosAtasTab.tsx:74 | sempre | ContratosAtasTab.tsx:81 |
| link e endereço | useFiltroNoEndereco({ ...daAba, chave: 'ordem', padrao: 'vencimento', validar: v => ORDENS_DOS_INSTRUMENTOS.s… | ContratosAtasTab.tsx:75 | sempre | ContratosAtasTab.tsx:82 |
| link e endereço | useFiltroNoEndereco({ ...daAba, chave: 'entrega', padrao: 'todas', validar: v => FILTROS_DE_ENTREGA.some(f =>… | ContratosAtasTab.tsx:76 | sempre | ContratosAtasTab.tsx:83 |
| aviso ou selo | Não foi possível ler as atas e os contratos ( ). Isso não quer dizer que não haja nenhum ; a lista abaixo é a… | ContratosAtasTab.tsx:103 | erro | ContratosAtasTab.tsx:112 |
| botão ou clique | Botao: Tentar de novo [onClick={recarregar}] | ContratosAtasTab.tsx:103 | erro | ContratosAtasTab.tsx:112 |
| aviso ou selo | Não foi possível ler as licitações ( ). A fila "A cadastrar" pode estar incompleta. | ContratosAtasTab.tsx:104 | erroLicitacoes | ContratosAtasTab.tsx:113 |
| aviso ou selo | Não foi possível ler o saldo e as entregas das atas e dos contratos ( ). As colunas Saldo e Entregas e o filt… | ContratosAtasTab.tsx:105 | erroSaldos | ContratosAtasTab.tsx:114 |
| aviso ou selo | Não foi possível ler os valores globais ( ). Eles não aparecem, mas isso não quer dizer que sejam zero. | ContratosAtasTab.tsx:106 | verValores && erroValores | ContratosAtasTab.tsx:115 |
| aba ou filtro | Chips {[{ id: 'cadastrados', rotulo: 'Cadastrados', contagem: instrumentos.length }, { id: 'a_cadastrar', rot… | ContratosAtasTab.tsx:116 | sempre | ContratosAtasTab.tsx:128 |
| coluna | Licitação | ContratosAtasTab.tsx:127 | visaoAtual === 'a_cadastrar' E NÃO (carregandoLicitacoes && !licitacoes.length) E NÃO (!fila.length) | ContratosAtasTab.tsx:233 |
| coluna | Órgão | ContratosAtasTab.tsx:127 | visaoAtual === 'a_cadastrar' E NÃO (carregandoLicitacoes && !licitacoes.length) E NÃO (!fila.length) | ContratosAtasTab.tsx:233 |
| coluna | Empresa | ContratosAtasTab.tsx:127 | visaoAtual === 'a_cadastrar' E NÃO (carregandoLicitacoes && !licitacoes.length) E NÃO (!fila.length) | ContratosAtasTab.tsx:233 |
| coluna | Mexida em | ContratosAtasTab.tsx:127 | visaoAtual === 'a_cadastrar' E NÃO (carregandoLicitacoes && !licitacoes.length) E NÃO (!fila.length) | ContratosAtasTab.tsx:233 |
| coluna | Ações | ContratosAtasTab.tsx:127 | visaoAtual === 'a_cadastrar' E NÃO (carregandoLicitacoes && !licitacoes.length) E NÃO (!fila.length) | ContratosAtasTab.tsx:233 |
| botão ou clique | Botao: Cadastrar ata ou contrato [onClick={() => p.aoCadastrar(l)}] | ContratosAtasTab.tsx:137 | visaoAtual === 'a_cadastrar' E NÃO (carregandoLicitacoes && !licitacoes.length) E NÃO (!fila.length) E podeCadastrar | ContratosAtasTab.tsx:243 |
| botão ou clique | Botao: Abrir a licitação [onClick={() => p.aoAbrirLicitacao(l)}] | ContratosAtasTab.tsx:138 | visaoAtual === 'a_cadastrar' E NÃO (carregandoLicitacoes && !licitacoes.length) E NÃO (!fila.length) | ContratosAtasTab.tsx:244 |
| aba ou filtro | Chips {[{ id: 'todas', rotulo: 'Todos' }, ...FAIXAS_DE_VENCIMENTO.map(f => ({ id: f.id, rotulo: f.rotulo, con… | ContratosAtasTab.tsx:150 | NÃO (visaoAtual === 'a_cadastrar') | ContratosAtasTab.tsx:256 |
| aba ou filtro | Chips {FILTROS_DE_ENTREGA.map(f => ({ id: f.id, rotulo: f.rotulo, titulo: f.ajuda, ...(saldosLidos ? { contag… | ContratosAtasTab.tsx:152 | NÃO (visaoAtual === 'a_cadastrar') | ContratosAtasTab.tsx:258 |
| campo | CampoRotulado | ContratosAtasTab.tsx:157 | NÃO (visaoAtual === 'a_cadastrar') | ContratosAtasTab.tsx:263 |
| campo | input "Número, órgão, responsável…" | ContratosAtasTab.tsx:157 | NÃO (visaoAtual === 'a_cadastrar') | ContratosAtasTab.tsx:263 |
| campo | CampoRotulado | ContratosAtasTab.tsx:158 | NÃO (visaoAtual === 'a_cadastrar') | ContratosAtasTab.tsx:133 |
| campo | select {id} | ContratosAtasTab.tsx:159 | NÃO (visaoAtual === 'a_cadastrar') | ContratosAtasTab.tsx:134 |
| campo | CampoRotulado | ContratosAtasTab.tsx:164 | NÃO (visaoAtual === 'a_cadastrar') | ContratosAtasTab.tsx:139 |
| campo | select {id} | ContratosAtasTab.tsx:165 | NÃO (visaoAtual === 'a_cadastrar') | ContratosAtasTab.tsx:140 |
| campo | CampoRotulado | ContratosAtasTab.tsx:169 | NÃO (visaoAtual === 'a_cadastrar') | ContratosAtasTab.tsx:144 |
| campo | select {id} | ContratosAtasTab.tsx:170 | NÃO (visaoAtual === 'a_cadastrar') | ContratosAtasTab.tsx:145 |
| campo | CampoRotulado | ContratosAtasTab.tsx:176 | NÃO (visaoAtual === 'a_cadastrar') | ContratosAtasTab.tsx:154 |
| campo | select {id} | ContratosAtasTab.tsx:177 | NÃO (visaoAtual === 'a_cadastrar') | ContratosAtasTab.tsx:155 |
| botão ou clique | Botao: Limpar filtros [onClick={limparFiltros}] | ContratosAtasTab.tsx:181 | NÃO (visaoAtual === 'a_cadastrar') E filtrando | ContratosAtasTab.tsx:205 |
| coluna | Instrumento | ContratosAtasTab.tsx:197 | NÃO (visaoAtual === 'a_cadastrar') E NÃO (carregando && !instrumentos.length) E NÃO (!lista.length) | ContratosAtasTab.tsx:276 |
| coluna | Órgão · licitação | ContratosAtasTab.tsx:197 | NÃO (visaoAtual === 'a_cadastrar') E NÃO (carregando && !instrumentos.length) E NÃO (!lista.length) | ContratosAtasTab.tsx:276 |
| coluna | Empresa | ContratosAtasTab.tsx:197 | NÃO (visaoAtual === 'a_cadastrar') E NÃO (carregando && !instrumentos.length) E NÃO (!lista.length) | ContratosAtasTab.tsx:276 |
| coluna | Vigência | ContratosAtasTab.tsx:197 | NÃO (visaoAtual === 'a_cadastrar') E NÃO (carregando && !instrumentos.length) E NÃO (!lista.length) | ContratosAtasTab.tsx:276 |
| coluna | Situação | ContratosAtasTab.tsx:197 | NÃO (visaoAtual === 'a_cadastrar') E NÃO (carregando && !instrumentos.length) E NÃO (!lista.length) | ContratosAtasTab.tsx:276 |
| coluna | Saldo | ContratosAtasTab.tsx:197 | NÃO (visaoAtual === 'a_cadastrar') E NÃO (carregando && !instrumentos.length) E NÃO (!lista.length) | ContratosAtasTab.tsx:276 |
| coluna | Entregas | ContratosAtasTab.tsx:197 | NÃO (visaoAtual === 'a_cadastrar') E NÃO (carregando && !instrumentos.length) E NÃO (!lista.length) | ContratosAtasTab.tsx:276 |
| coluna | Responsável | ContratosAtasTab.tsx:197 | NÃO (visaoAtual === 'a_cadastrar') E NÃO (carregando && !instrumentos.length) E NÃO (!lista.length) | ContratosAtasTab.tsx:276 |
| coluna | Valor global | ContratosAtasTab.tsx:198 | NÃO (visaoAtual === 'a_cadastrar') E NÃO (carregando && !instrumentos.length) E NÃO (!lista.length) E verValores | ContratosAtasTab.tsx:277 |
| botão ou clique | Botao: "Abrir a página desta ata ou contrato" [onClick={() => p.aoAbrirInstrumento(i)}] | ContratosAtasTab.tsx:206 | NÃO (visaoAtual === 'a_cadastrar') E NÃO (carregando && !instrumentos.length) E NÃO (!lista.length) | ContratosAtasTab.tsx:285 |
| aviso ou selo | <Selo familia={familiaDaVigencia(i, hoje)}> | ContratosAtasTab.tsx:214 | NÃO (visaoAtual === 'a_cadastrar') E NÃO (carregando && !instrumentos.length) E NÃO (!lista.length) E i.situacao === 'em_vigor' | ContratosAtasTab.tsx:293 |
| aviso ou selo | <Selo familia={familiaDaSituacao(i.situacao)}> | ContratosAtasTab.tsx:216 | NÃO (visaoAtual === 'a_cadastrar') E NÃO (carregando && !instrumentos.length) E NÃO (!lista.length) | ContratosAtasTab.tsx:295 |

## src/ContratoPagina.tsx (22)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| link e endereço | useFiltroNoEndereco({ tela: 'licitacoes', registro: 'contrato', chave: 'aba', padrao: 'itens', validar: v => … | ContratoPagina.tsx:75 | sempre | ContratoPagina.tsx:75 |
| chega de fora | window.__acnDeepLink as { contexto?: unknown; contextoId?: unknown } \| null \| undefined | ContratoPagina.tsx:82 | sempre | ContratoPagina.tsx:82 |
| chega de fora | 'acn:abrir-registro' | ContratoPagina.tsx:87 | sempre | ContratoPagina.tsx:87 |
| botão ou clique | Botao: Voltar para Contratos e Atas [onClick={aoVoltar}] | ContratoPagina.tsx:130 | sempre | ContratoPagina.tsx:130 |
| botão ou clique | Botao: "Copiar o link desta ata ou contrato" [onClick={() => copiarLinkDoRegistroComAviso('licitacoes', 'cont… | ContratoPagina.tsx:132 | sempre | ContratoPagina.tsx:132 |
| link e endereço | copiarLinkDoRegistroComAviso('licitacoes', 'contrato', i.id, 'da ata ou do contrato', aba !== 'itens' ? { aba… | ContratoPagina.tsx:133 | sempre | ContratoPagina.tsx:133 |
| botão ou clique | Botao: Abrir a licitação [onClick={aoAbrirLicitacao}] | ContratoPagina.tsx:134 | disabled={!licitacao} | ContratoPagina.tsx:134 |
| botão ou clique | Botao: Outro instrumento desta licitação [onClick={aoCadastrarOutro}] | ContratoPagina.tsx:135 | disabled={!licitacao} | ContratoPagina.tsx:135 |
| botão ou clique | Botao: Editar [onClick={aoEditar}] | ContratoPagina.tsx:136 | sempre | ContratoPagina.tsx:136 |
| aviso ou selo | <Selo familia={familiaDaSituacao(i.situacao)}> | ContratoPagina.tsx:143 | sempre | ContratoPagina.tsx:143 |
| aviso ou selo | <Selo familia={familiaDaVigencia(i, hoje)}> | ContratoPagina.tsx:144 | i.situacao === 'em_vigor' | ContratoPagina.tsx:144 |
| aviso ou selo | <Selo familia="neutro" ponto={false}> | ContratoPagina.tsx:145 | sempre | ContratoPagina.tsx:145 |
| aviso ou selo | Aceita adesão | ContratoPagina.tsx:146 | i.tipo === 'ata_srp' && i.aceita_adesao | ContratoPagina.tsx:146 |
| aviso ou selo | Saldo esgotado | ContratoPagina.tsx:147 | detalhe && resumo.itens > 0 && resumo.esgotados >= resumo.itens | ContratoPagina.tsx:147 |
| aviso ou selo | Entrega atrasada `${entregas.atrasados} entregas atrasadas` | ContratoPagina.tsx:148 | detalhe && entregas.atrasados > 0 | ContratoPagina.tsx:148 |
| aviso ou selo | Pagamento atrasado `${resumoDeNotas.atrasadas} pagamentos atrasados` | ContratoPagina.tsx:149 | detalhe && resumoDeNotas.atrasadas > 0 | ContratoPagina.tsx:149 |
| aviso ou selo | A vigência acabou em e o instrumento continua "em vigor". Registre a prorrogação (aditivo de prazo) ou encerr… | ContratoPagina.tsx:158 | i.situacao === 'em_vigor' && dias !== null && dias < 0 | ContratoPagina.tsx:158 |
| botão ou clique | Botao: Registrar prorrogação [onClick={() => setAditivoAberto({ aditivo: null, tipo: 'prazo' })}] | ContratoPagina.tsx:158 | i.situacao === 'em_vigor' && dias !== null && dias < 0 E podeEditar && detalhe | ContratoPagina.tsx:158 |
| aviso ou selo | : gravado, mas atenção. | ContratoPagina.tsx:163 | avisoDoAditivo | ContratoPagina.tsx:163 |
| botão ou clique | Botao: Entendi [onClick={() => setAvisoDoAditivo(null)}] | ContratoPagina.tsx:163 | avisoDoAditivo | ContratoPagina.tsx:163 |
| aviso ou selo | Não foi possível ler o valor global ( ). Ele não aparece aqui, mas isso não quer dizer que seja zero. | ContratoPagina.tsx:168 | verValores && erroValores | ContratoPagina.tsx:168 |
| aba ou filtro | Abas {abas} | ContratoPagina.tsx:201 | sempre | ContratoPagina.tsx:201 |

## src/ContratosItensTab.tsx (26)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| mensagem | r.erro | ContratosItensTab.tsx:70 | se !r.ok | ContratosItensTab.tsx:70 |
| aviso ou selo | Não foi possível ler os itens e os empenhos ( ). Isso não quer dizer que não haja nenhum ; o que aparece abai… | ContratosItensTab.tsx:82 | erro | ContratosItensTab.tsx:82 |
| botão ou clique | Botao: Tentar de novo [onClick={aoRecarregar}] | ContratosItensTab.tsx:82 | erro | ContratosItensTab.tsx:82 |
| campo | CampoRotulado | ContratosItensTab.tsx:95 | sempre | ContratosItensTab.tsx:95 |
| campo | input "Número ou descrição do item…" | ContratosItensTab.tsx:95 | sempre | ContratosItensTab.tsx:95 |
| aba ou filtro | Chips {[{ id: 'ativos', rotulo: 'Na lista', contagem: ativos }, { id: 'retirados', rotulo: 'Retirados', conta… | ContratosItensTab.tsx:96 | sempre | ContratosItensTab.tsx:96 |
| botão ou clique | Botao: Limpar filtros [onClick={() => { setBusca(''); setMostrar('ativos'); }}] | ContratosItensTab.tsx:98 | filtrando | ContratosItensTab.tsx:98 |
| botão ou clique | Botao: "Ler os itens de novo" [onClick={aoRecarregar}] | ContratosItensTab.tsx:100 | sempre | ContratosItensTab.tsx:100 |
| botão ou clique | Botao: Lendo a formação… Puxar da formação de preço [onClick={puxarDaFormacao}] | ContratosItensTab.tsx:101 | podeEditar E disabled={lendoFormacao \|\| carregando} | ContratosItensTab.tsx:101 |
| botão ou clique | Botao: Colar lista de itens [onClick={() => setColando(true)}] | ContratosItensTab.tsx:102 | podeEditar | ContratosItensTab.tsx:102 |
| botão ou clique | Botao: Adicionar item [onClick={() => setItemAberto('novo')}] | ContratosItensTab.tsx:103 | podeEditar | ContratosItensTab.tsx:103 |
| coluna | Nº | ContratosItensTab.tsx:121 | NÃO (carregando && !itens.length) E NÃO (!visiveis.length) | ContratosItensTab.tsx:121 |
| coluna | Descrição | ContratosItensTab.tsx:121 | NÃO (carregando && !itens.length) E NÃO (!visiveis.length) | ContratosItensTab.tsx:121 |
| coluna | Un | ContratosItensTab.tsx:121 | NÃO (carregando && !itens.length) E NÃO (!visiveis.length) | ContratosItensTab.tsx:121 |
| coluna | Registrada Contratada | ContratosItensTab.tsx:122 | NÃO (carregando && !itens.length) E NÃO (!visiveis.length) | ContratosItensTab.tsx:122 |
| coluna | Empenhada | ContratosItensTab.tsx:122 | NÃO (carregando && !itens.length) E NÃO (!visiveis.length) | ContratosItensTab.tsx:122 |
| coluna | Saldo | ContratosItensTab.tsx:122 | NÃO (carregando && !itens.length) E NÃO (!visiveis.length) | ContratosItensTab.tsx:122 |
| coluna | Adesão | ContratosItensTab.tsx:123 | NÃO (carregando && !itens.length) E NÃO (!visiveis.length) E ehAta && temAdesao | ContratosItensTab.tsx:123 |
| coluna | Entregue | ContratosItensTab.tsx:124 | NÃO (carregando && !itens.length) E NÃO (!visiveis.length) | ContratosItensTab.tsx:124 |
| coluna | Valor unit. | ContratosItensTab.tsx:125 | NÃO (carregando && !itens.length) E NÃO (!visiveis.length) E verValores | ContratosItensTab.tsx:125 |
| coluna | Situação | ContratosItensTab.tsx:126 | NÃO (carregando && !itens.length) E NÃO (!visiveis.length) | ContratosItensTab.tsx:126 |
| coluna | Ações | ContratosItensTab.tsx:127 | NÃO (carregando && !itens.length) E NÃO (!visiveis.length) E podeEditar | ContratosItensTab.tsx:127 |
| aviso ou selo | Esgotado | ContratosItensTab.tsx:145 | NÃO (carregando && !itens.length) E NÃO (!visiveis.length) E !retirado && c.saldo <= 0 && c.registrada > 0 | ContratosItensTab.tsx:145 |
| aviso ou selo | Retirado | ContratosItensTab.tsx:156 | NÃO (carregando && !itens.length) E NÃO (!visiveis.length) E retirado | ContratosItensTab.tsx:156 |
| aviso ou selo | Na lista | ContratosItensTab.tsx:156 | NÃO (carregando && !itens.length) E NÃO (!visiveis.length) E NÃO (retirado) | ContratosItensTab.tsx:156 |
| botão ou clique | Botao: Editar [onClick={() => setItemAberto(i)}] | ContratosItensTab.tsx:157 | NÃO (carregando && !itens.length) E NÃO (!visiveis.length) E podeEditar | ContratosItensTab.tsx:157 |

## src/ContratosEmpenhosTab.tsx (39)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| aviso ou selo | Não foi possível ler os itens e os empenhos ( ). Isso não quer dizer que não haja nenhum ; o que aparece abai… | ContratosEmpenhosTab.tsx:92 | erro | ContratosEmpenhosTab.tsx:92 |
| botão ou clique | Botao: Tentar de novo [onClick={aoRecarregar}] | ContratosEmpenhosTab.tsx:92 | erro | ContratosEmpenhosTab.tsx:92 |
| aviso ou selo | O empenho foi gravado, mas atenção: | ContratosEmpenhosTab.tsx:94 | aviso | ContratosEmpenhosTab.tsx:94 |
| botão ou clique | Botao: Entendi [onClick={() => setAviso(null)}] | ContratosEmpenhosTab.tsx:94 | aviso | ContratosEmpenhosTab.tsx:94 |
| aviso ou selo | Esta ata ainda não tem itens Este contrato ainda não tem itens : cadastre os itens do edital antes de registr… | ContratosEmpenhosTab.tsx:100 | !erro && !carregando && podeEditar && !itensNaLista | ContratosEmpenhosTab.tsx:100 |
| botão ou clique | Botao: Ir para Itens e saldo [onClick={aoIrParaItens}] | ContratosEmpenhosTab.tsx:100 | !erro && !carregando && podeEditar && !itensNaLista | ContratosEmpenhosTab.tsx:100 |
| aviso ou selo | Esta ata está marcada como NÃO aceita adesão, e mesmo assim há empenho de adesão registrado. Confira com quem… | ContratosEmpenhosTab.tsx:123 | linhasDeAdesao.length > 0 E !instrumento.aceita_adesao | ContratosEmpenhosTab.tsx:123 |
| coluna | Nº | ContratosEmpenhosTab.tsx:127 | linhasDeAdesao.length > 0 | ContratosEmpenhosTab.tsx:127 |
| coluna | Item | ContratosEmpenhosTab.tsx:127 | linhasDeAdesao.length > 0 | ContratosEmpenhosTab.tsx:127 |
| coluna | Un | ContratosEmpenhosTab.tsx:127 | linhasDeAdesao.length > 0 | ContratosEmpenhosTab.tsx:127 |
| coluna | Registrada | ContratosEmpenhosTab.tsx:127 | linhasDeAdesao.length > 0 | ContratosEmpenhosTab.tsx:127 |
| coluna | Adesões (total) | ContratosEmpenhosTab.tsx:127 | linhasDeAdesao.length > 0 | ContratosEmpenhosTab.tsx:127 |
| coluna | Limite total | ContratosEmpenhosTab.tsx:127 | linhasDeAdesao.length > 0 | ContratosEmpenhosTab.tsx:127 |
| coluna | Por órgão | ContratosEmpenhosTab.tsx:127 | linhasDeAdesao.length > 0 | ContratosEmpenhosTab.tsx:127 |
| aviso ou selo | acima do limite | ContratosEmpenhosTab.tsx:136 | linhasDeAdesao.length > 0 E l.acimaDoTotal | ContratosEmpenhosTab.tsx:136 |
| aviso ou selo | acima | ContratosEmpenhosTab.tsx:142 | linhasDeAdesao.length > 0 E o.acima | ContratosEmpenhosTab.tsx:142 |
| campo | CampoRotulado | ContratosEmpenhosTab.tsx:156 | sempre | ContratosEmpenhosTab.tsx:156 |
| campo | input "Número do empenho, órgão, item, local…" | ContratosEmpenhosTab.tsx:156 | sempre | ContratosEmpenhosTab.tsx:156 |
| aba ou filtro | Chips {[{ id: 'ativos', rotulo: 'Ativos', contagem: ativos.length }, { id: 'cancelados', rotulo: 'Cancelados'… | ContratosEmpenhosTab.tsx:157 | sempre | ContratosEmpenhosTab.tsx:157 |
| aba ou filtro | Chips {[{ id: 'todas', rotulo: 'Todas' }, ...FORMAS_DO_EMPENHO.map(f => ({ id: f.valor, rotulo: f.rotulo, con… | ContratosEmpenhosTab.tsx:160 | ehAta | ContratosEmpenhosTab.tsx:160 |
| aba ou filtro | Chips {[ { id: 'todas', rotulo: 'Todas' }, { id: 'abertas', rotulo: 'Em aberto', contagem: resumoEntregas.abe… | ContratosEmpenhosTab.tsx:163 | sempre | ContratosEmpenhosTab.tsx:163 |
| botão ou clique | Botao: Limpar filtros [onClick={() => { setBusca(''); setMostrar('ativos'); setForma('toda…] | ContratosEmpenhosTab.tsx:170 | filtrando | ContratosEmpenhosTab.tsx:170 |
| botão ou clique | Botao: "Ler os empenhos de novo" [onClick={aoRecarregar}] | ContratosEmpenhosTab.tsx:172 | sempre | ContratosEmpenhosTab.tsx:172 |
| botão ou clique | Botao: Registrar empenho [onClick={() => setAberto('novo')}] | ContratosEmpenhosTab.tsx:173 | podeEditar E disabled={!itensNaLista} | ContratosEmpenhosTab.tsx:173 |
| coluna | Empenho (NE) | ContratosEmpenhosTab.tsx:192 | NÃO (carregando && !empenhos.length) E NÃO (!visiveis.length) | ContratosEmpenhosTab.tsx:192 |
| coluna | Origem Órgão | ContratosEmpenhosTab.tsx:193 | NÃO (carregando && !empenhos.length) E NÃO (!visiveis.length) | ContratosEmpenhosTab.tsx:193 |
| coluna | Itens | ContratosEmpenhosTab.tsx:194 | NÃO (carregando && !empenhos.length) E NÃO (!visiveis.length) | ContratosEmpenhosTab.tsx:194 |
| coluna | Recebido em | ContratosEmpenhosTab.tsx:195 | NÃO (carregando && !empenhos.length) E NÃO (!visiveis.length) | ContratosEmpenhosTab.tsx:195 |
| coluna | Data limite | ContratosEmpenhosTab.tsx:196 | NÃO (carregando && !empenhos.length) E NÃO (!visiveis.length) | ContratosEmpenhosTab.tsx:196 |
| coluna | Entrega | ContratosEmpenhosTab.tsx:197 | NÃO (carregando && !empenhos.length) E NÃO (!visiveis.length) | ContratosEmpenhosTab.tsx:197 |
| coluna | Valor | ContratosEmpenhosTab.tsx:198 | NÃO (carregando && !empenhos.length) E NÃO (!visiveis.length) E verValores | ContratosEmpenhosTab.tsx:198 |
| coluna | Situação | ContratosEmpenhosTab.tsx:199 | NÃO (carregando && !empenhos.length) E NÃO (!visiveis.length) | ContratosEmpenhosTab.tsx:199 |
| coluna | Ações | ContratosEmpenhosTab.tsx:200 | NÃO (carregando && !empenhos.length) E NÃO (!visiveis.length) | ContratosEmpenhosTab.tsx:200 |
| aviso ou selo | <Selo familia={textoEntrega.familia}> | ContratosEmpenhosTab.tsx:217 | NÃO (carregando && !empenhos.length) E NÃO (!visiveis.length) E textoEntrega | ContratosEmpenhosTab.tsx:217 |
| aviso ou selo | Cancelado | ContratosEmpenhosTab.tsx:219 | NÃO (carregando && !empenhos.length) E NÃO (!visiveis.length) E cancelado | ContratosEmpenhosTab.tsx:219 |
| aviso ou selo | Ativo | ContratosEmpenhosTab.tsx:219 | NÃO (carregando && !empenhos.length) E NÃO (!visiveis.length) E NÃO (cancelado) | ContratosEmpenhosTab.tsx:219 |
| botão ou clique | Botao: Ver Abrir [onClick={() => setAberto(e)}] | ContratosEmpenhosTab.tsx:222 | NÃO (carregando && !empenhos.length) E NÃO (!visiveis.length) | ContratosEmpenhosTab.tsx:222 |
| botão ou clique | Botao: Entregas ` (${s.entregasAtivas})` [onClick={() => setEntregasDe(e.id)}] | ContratosEmpenhosTab.tsx:224 | NÃO (carregando && !empenhos.length) E NÃO (!visiveis.length) E !cancelado | ContratosEmpenhosTab.tsx:224 |
| botão ou clique | Botao: Notas ` (${notasPorEmpenho.get(e.id)})` [onClick={() => aoVerNotas(e.id)}] | ContratosEmpenhosTab.tsx:226 | NÃO (carregando && !empenhos.length) E NÃO (!visiveis.length) E !cancelado | ContratosEmpenhosTab.tsx:226 |

## src/ContratosNotasTab.tsx (26)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| aviso ou selo | Não foi possível ler as notas fiscais ( ). Isso não quer dizer que não haja nenhuma ; o que aparece abaixo é … | ContratosNotasTab.tsx:80 | erro | ContratosNotasTab.tsx:80 |
| botão ou clique | Botao: Tentar de novo [onClick={aoRecarregar}] | ContratosNotasTab.tsx:80 | erro | ContratosNotasTab.tsx:80 |
| aviso ou selo | foi gravada, mas atenção: | ContratosNotasTab.tsx:82 | aviso | ContratosNotasTab.tsx:82 |
| botão ou clique | Botao: Entendi [onClick={() => setAviso(null)}] | ContratosNotasTab.tsx:82 | aviso | ContratosNotasTab.tsx:82 |
| aviso ou selo | <Faixa tom="info"> | ContratosNotasTab.tsx:87 | !erro && !carregando && pronto && podeEditar && semEmpenho | ContratosNotasTab.tsx:87 |
| campo | CampoRotulado | ContratosNotasTab.tsx:108 | sempre | ContratosNotasTab.tsx:108 |
| campo | input {verValores ? 'Número, série, empenho, observação, arquivo…' : 'Número, série, empenho, observação…'} | ContratosNotasTab.tsx:108 | sempre | ContratosNotasTab.tsx:108 |
| campo | CampoRotulado | ContratosNotasTab.tsx:109 | sempre | ContratosNotasTab.tsx:109 |
| campo | select {id} | ContratosNotasTab.tsx:110 | sempre | ContratosNotasTab.tsx:110 |
| aba ou filtro | Chips {[{ id: 'ativas', rotulo: 'Ativas', contagem: contarMostrar('ativas') }, { id: 'canceladas', rotulo: 'C… | ContratosNotasTab.tsx:115 | sempre | ContratosNotasTab.tsx:115 |
| aba ou filtro | Chips {FILTROS_DE_PAGAMENTO.map(f => ({ id: f.id, rotulo: f.rotulo, titulo: f.ajuda, ...(f.id === 'todos' ? {… | ContratosNotasTab.tsx:117 | sempre | ContratosNotasTab.tsx:117 |
| botão ou clique | Botao: Limpar filtros [onClick={() => { setBusca(''); setMostrar('ativas'); setPagamento('…] | ContratosNotasTab.tsx:119 | filtrando | ContratosNotasTab.tsx:119 |
| botão ou clique | Botao: "Ler as notas de novo" [onClick={aoRecarregar}] | ContratosNotasTab.tsx:121 | sempre | ContratosNotasTab.tsx:121 |
| botão ou clique | Botao: Lançar nota [onClick={() => setAberto({ nota: null, foco: '', empenho: filtroDeE…] | ContratosNotasTab.tsx:122 | podeEditar E disabled={!pronto \|\| !!semEmpenho} | ContratosNotasTab.tsx:122 |
| coluna | Nota | ContratosNotasTab.tsx:142 | NÃO (carregando && !notas.length) E NÃO (!visiveis.length) | ContratosNotasTab.tsx:142 |
| coluna | Empenho | ContratosNotasTab.tsx:143 | NÃO (carregando && !notas.length) E NÃO (!visiveis.length) | ContratosNotasTab.tsx:143 |
| coluna | Emissão | ContratosNotasTab.tsx:144 | NÃO (carregando && !notas.length) E NÃO (!visiveis.length) | ContratosNotasTab.tsx:144 |
| coluna | Valor | ContratosNotasTab.tsx:145 | NÃO (carregando && !notas.length) E NÃO (!visiveis.length) E verValores | ContratosNotasTab.tsx:145 |
| coluna | Pagamento | ContratosNotasTab.tsx:146 | NÃO (carregando && !notas.length) E NÃO (!visiveis.length) | ContratosNotasTab.tsx:146 |
| coluna | Arquivos | ContratosNotasTab.tsx:147 | NÃO (carregando && !notas.length) E NÃO (!visiveis.length) E verValores | ContratosNotasTab.tsx:147 |
| coluna | Ações | ContratosNotasTab.tsx:148 | NÃO (carregando && !notas.length) E NÃO (!visiveis.length) | ContratosNotasTab.tsx:148 |
| aviso ou selo | {cancelada ? n.motivo_cancelamento \|\| undefined : undefined} | ContratosNotasTab.tsx:164 | NÃO (carregando && !notas.length) E NÃO (!visiveis.length) | ContratosNotasTab.tsx:164 |
| link | PDF | ContratosNotasTab.tsx:168 | NÃO (carregando && !notas.length) E NÃO (!visiveis.length) E verValores E n.pdf_arquivo | ContratosNotasTab.tsx:168 |
| link | XML | ContratosNotasTab.tsx:169 | NÃO (carregando && !notas.length) E NÃO (!visiveis.length) E verValores E n.xml_arquivo | ContratosNotasTab.tsx:169 |
| botão ou clique | Botao: Ver Abrir [onClick={() => setAberto({ nota: n, foco: '', empenho: '' })}] | ContratosNotasTab.tsx:176 | NÃO (carregando && !notas.length) E NÃO (!visiveis.length) | ContratosNotasTab.tsx:176 |
| botão ou clique | Botao: Pagamento [onClick={() => setAberto({ nota: n, foco: 'pagamento', empenho: '' …] | ContratosNotasTab.tsx:178 | NÃO (carregando && !notas.length) E NÃO (!visiveis.length) E podeEditar && !cancelada && !n.pago_em | ContratosNotasTab.tsx:178 |

## src/ContratosDocumentosTab.tsx (24)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| aviso ou selo | Não foi possível ler os documentos ( ). Isso não quer dizer que não haja nenhum ; o que aparece abaixo é da ú… | ContratosDocumentosTab.tsx:68 | erro | ContratosDocumentosTab.tsx:68 |
| botão ou clique | Botao: Tentar de novo [onClick={aoRecarregar}] | ContratosDocumentosTab.tsx:68 | erro | ContratosDocumentosTab.tsx:68 |
| aviso ou selo | « » foi gravado, mas atenção: | ContratosDocumentosTab.tsx:70 | aviso | ContratosDocumentosTab.tsx:70 |
| botão ou clique | Botao: Entendi [onClick={() => setAviso(null)}] | ContratosDocumentosTab.tsx:70 | aviso | ContratosDocumentosTab.tsx:70 |
| aviso ou selo | 1 documento oculto `${ocultos} documentos ocultos` : ele mostra eles mostram valores em reais e só aparece só… | ContratosDocumentosTab.tsx:76 | !erro && lido && ocultos > 0 | ContratosDocumentosTab.tsx:76 |
| campo | CampoRotulado | ContratosDocumentosTab.tsx:96 | sempre | ContratosDocumentosTab.tsx:96 |
| campo | input "Título, tipo, arquivo, observação, registro ligado…" | ContratosDocumentosTab.tsx:96 | sempre | ContratosDocumentosTab.tsx:96 |
| campo | CampoRotulado | ContratosDocumentosTab.tsx:97 | sempre | ContratosDocumentosTab.tsx:97 |
| campo | select {id} | ContratosDocumentosTab.tsx:98 | sempre | ContratosDocumentosTab.tsx:98 |
| aba ou filtro | Chips {[{ id: 'ativos', rotulo: 'Ativos', contagem: contarMostrar('ativos') }, { id: 'cancelados', rotulo: 'C… | ContratosDocumentosTab.tsx:103 | sempre | ContratosDocumentosTab.tsx:103 |
| botão ou clique | Botao: Limpar filtros [onClick={() => { setBusca(''); setMostrar('ativos'); setTipo('todos…] | ContratosDocumentosTab.tsx:105 | filtrando | ContratosDocumentosTab.tsx:105 |
| botão ou clique | Botao: "Ler os documentos de novo" [onClick={aoRecarregar}] | ContratosDocumentosTab.tsx:107 | sempre | ContratosDocumentosTab.tsx:107 |
| botão ou clique | Botao: Anexar documento [onClick={() => setAberto({ documento: null })}] | ContratosDocumentosTab.tsx:108 | podeEditar E disabled={!pronto} | ContratosDocumentosTab.tsx:108 |
| coluna | Documento | ContratosDocumentosTab.tsx:129 | NÃO (carregando && !documentos.length) E NÃO (!visiveis.length) | ContratosDocumentosTab.tsx:129 |
| coluna | Tipo | ContratosDocumentosTab.tsx:130 | NÃO (carregando && !documentos.length) E NÃO (!visiveis.length) | ContratosDocumentosTab.tsx:130 |
| coluna | Ligado a | ContratosDocumentosTab.tsx:131 | NÃO (carregando && !documentos.length) E NÃO (!visiveis.length) | ContratosDocumentosTab.tsx:131 |
| coluna | Anexado | ContratosDocumentosTab.tsx:132 | NÃO (carregando && !documentos.length) E NÃO (!visiveis.length) | ContratosDocumentosTab.tsx:132 |
| coluna | Situação | ContratosDocumentosTab.tsx:133 | NÃO (carregando && !documentos.length) E NÃO (!visiveis.length) | ContratosDocumentosTab.tsx:133 |
| coluna | Ações | ContratosDocumentosTab.tsx:134 | NÃO (carregando && !documentos.length) E NÃO (!visiveis.length) | ContratosDocumentosTab.tsx:134 |
| aviso ou selo | Restrito | ContratosDocumentosTab.tsx:144 | NÃO (carregando && !documentos.length) E NÃO (!visiveis.length) E d.mostra_valores | ContratosDocumentosTab.tsx:144 |
| link | Arquivo | ContratosDocumentosTab.tsx:146 | NÃO (carregando && !documentos.length) E NÃO (!visiveis.length) E d.arquivo | ContratosDocumentosTab.tsx:146 |
| aviso ou selo | Cancelado | ContratosDocumentosTab.tsx:152 | NÃO (carregando && !documentos.length) E NÃO (!visiveis.length) E cancelado | ContratosDocumentosTab.tsx:152 |
| aviso ou selo | Ativo | ContratosDocumentosTab.tsx:152 | NÃO (carregando && !documentos.length) E NÃO (!visiveis.length) E NÃO (cancelado) | ContratosDocumentosTab.tsx:152 |
| botão ou clique | Botao: Ver Abrir [onClick={() => setAberto({ documento: d })}] | ContratosDocumentosTab.tsx:155 | NÃO (carregando && !documentos.length) E NÃO (!visiveis.length) | ContratosDocumentosTab.tsx:155 |

## src/ContratosHistoricoTab.tsx (18)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| aviso ou selo | Não foi possível ler os aditivos ( ). Isso não quer dizer que não haja nenhum ; o que aparece abaixo é da últ… | ContratosHistoricoTab.tsx:50 | erro | ContratosHistoricoTab.tsx:50 |
| botão ou clique | Botao: Tentar de novo [onClick={aoRecarregar}] | ContratosHistoricoTab.tsx:50 | erro | ContratosHistoricoTab.tsx:50 |
| aba ou filtro | Chips {[{ id: 'ativos', rotulo: 'Ativos', contagem: resumo.ativos }, { id: 'cancelados', rotulo: 'Cancelados'… | ContratosHistoricoTab.tsx:63 | sempre | ContratosHistoricoTab.tsx:63 |
| aba ou filtro | Chips {[ { id: 'todos', rotulo: 'Todos' }, { id: 'prazo', rotulo: 'Prazo', contagem: contarTipo('prazo'), tit… | ContratosHistoricoTab.tsx:65 | sempre | ContratosHistoricoTab.tsx:65 |
| botão ou clique | Botao: Limpar filtros [onClick={() => { setMostrar('ativos'); setTipo('todos'); }}] | ContratosHistoricoTab.tsx:71 | filtrando | ContratosHistoricoTab.tsx:71 |
| botão ou clique | Botao: "Ler os aditivos de novo" [onClick={aoRecarregar}] | ContratosHistoricoTab.tsx:73 | sempre | ContratosHistoricoTab.tsx:73 |
| botão ou clique | Botao: Registrar aditivo [onClick={aoRegistrar}] | ContratosHistoricoTab.tsx:74 | podeEditar E disabled={!pronto} | ContratosHistoricoTab.tsx:74 |
| coluna | Aditivo | ContratosHistoricoTab.tsx:94 | NÃO (carregando && !aditivos.length) E NÃO (!visiveis.length) | ContratosHistoricoTab.tsx:94 |
| coluna | Tipo | ContratosHistoricoTab.tsx:94 | NÃO (carregando && !aditivos.length) E NÃO (!visiveis.length) | ContratosHistoricoTab.tsx:94 |
| coluna | Mudança | ContratosHistoricoTab.tsx:94 | NÃO (carregando && !aditivos.length) E NÃO (!visiveis.length) | ContratosHistoricoTab.tsx:94 |
| coluna | Assinado | ContratosHistoricoTab.tsx:94 | NÃO (carregando && !aditivos.length) E NÃO (!visiveis.length) | ContratosHistoricoTab.tsx:94 |
| coluna | Registrado | ContratosHistoricoTab.tsx:94 | NÃO (carregando && !aditivos.length) E NÃO (!visiveis.length) | ContratosHistoricoTab.tsx:94 |
| coluna | Situação | ContratosHistoricoTab.tsx:94 | NÃO (carregando && !aditivos.length) E NÃO (!visiveis.length) | ContratosHistoricoTab.tsx:94 |
| coluna | Ações | ContratosHistoricoTab.tsx:94 | NÃO (carregando && !aditivos.length) E NÃO (!visiveis.length) | ContratosHistoricoTab.tsx:94 |
| aviso ou selo | <Selo familia="neutro" ponto={false}> | ContratosHistoricoTab.tsx:102 | NÃO (carregando && !aditivos.length) E NÃO (!visiveis.length) | ContratosHistoricoTab.tsx:102 |
| aviso ou selo | Cancelado | ContratosHistoricoTab.tsx:106 | NÃO (carregando && !aditivos.length) E NÃO (!visiveis.length) E cancelado | ContratosHistoricoTab.tsx:106 |
| aviso ou selo | Ativo | ContratosHistoricoTab.tsx:106 | NÃO (carregando && !aditivos.length) E NÃO (!visiveis.length) E NÃO (cancelado) | ContratosHistoricoTab.tsx:106 |
| botão ou clique | Botao: Ver Abrir [onClick={() => aoAbrir(a)}] | ContratosHistoricoTab.tsx:109 | NÃO (carregando && !aditivos.length) E NÃO (!visiveis.length) | ContratosHistoricoTab.tsx:109 |

## src/ContratosAtasForm.tsx (52)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| pergunta | 'O que foi digitado ainda não foi gravado e se perde.\nFechar mesmo assim?' | ContratosAtasForm.tsx:57 | formMudou(form, inicial.current) | ContratosAtasForm.tsx:58 |
| pergunta | 'Ler a versão de agora e descartar o que você digitou aqui?' | ContratosAtasForm.tsx:81 | sempre | ContratosAtasForm.tsx:82 |
| janela | "modal-overlay acn-lic-overlay acn-ct-ov" | ContratosAtasForm.tsx:95 | sempre | ContratosAtasForm.tsx:96 |
| botão ou clique | Botao: "Fechar" [onClick={aoFechar}] | ContratosAtasForm.tsx:99 | sempre | ContratosAtasForm.tsx:100 |
| aviso ou selo | <Faixa tom="erro" acao={precisaReler ? <Botao pequeno onClick={lerDeNovo}>Ler de novo</Botao> : undefined}> | ContratosAtasForm.tsx:108 | erro | ContratosAtasForm.tsx:109 |
| botão ou clique | Botao: Ler de novo [onClick={lerDeNovo}] | ContratosAtasForm.tsx:108 | erro E precisaReler | ContratosAtasForm.tsx:109 |
| campo | CampoRotulado | ContratosAtasForm.tsx:111 | sempre | ContratosAtasForm.tsx:112 |
| campo | select {id} | ContratosAtasForm.tsx:112 | sempre | ContratosAtasForm.tsx:113 |
| campo | CampoRotulado | ContratosAtasForm.tsx:117 | sempre | ContratosAtasForm.tsx:118 |
| campo | input "Ex.: 012/2026" | ContratosAtasForm.tsx:118 | sempre | ContratosAtasForm.tsx:119 |
| campo | CampoRotulado | ContratosAtasForm.tsx:120 | sempre | ContratosAtasForm.tsx:121 |
| campo | select {id} | ContratosAtasForm.tsx:121 | sempre | ContratosAtasForm.tsx:122 |
| campo | CampoRotulado | ContratosAtasForm.tsx:126 | sempre | ContratosAtasForm.tsx:127 |
| campo | input {id} | ContratosAtasForm.tsx:127 | sempre | ContratosAtasForm.tsx:128 |
| campo | CampoRotulado | ContratosAtasForm.tsx:129 | sempre | ContratosAtasForm.tsx:130 |
| campo | select {id} | ContratosAtasForm.tsx:130 | sempre | ContratosAtasForm.tsx:131 |
| campo | CampoRotulado | ContratosAtasForm.tsx:135 | sempre | ContratosAtasForm.tsx:136 |
| campo | select {id} | ContratosAtasForm.tsx:136 | sempre | ContratosAtasForm.tsx:137 |
| campo | CampoRotulado | ContratosAtasForm.tsx:146 | sempre | ContratosAtasForm.tsx:147 |
| campo | input {id} | ContratosAtasForm.tsx:146 | sempre | ContratosAtasForm.tsx:147 |
| campo | CampoRotulado | ContratosAtasForm.tsx:147 | sempre | ContratosAtasForm.tsx:148 |
| campo | input {id} | ContratosAtasForm.tsx:147 | sempre | ContratosAtasForm.tsx:148 |
| campo | CampoRotulado | ContratosAtasForm.tsx:148 | sempre | ContratosAtasForm.tsx:149 |
| campo | input {id} | ContratosAtasForm.tsx:148 | disabled={trava.travada} | ContratosAtasForm.tsx:149 |
| campo | CampoRotulado | ContratosAtasForm.tsx:149 | sempre | ContratosAtasForm.tsx:150 |
| campo | select {id} | ContratosAtasForm.tsx:150 | sempre | ContratosAtasForm.tsx:151 |
| campo | input | ContratosAtasForm.tsx:155 | sempre | ContratosAtasForm.tsx:156 |
| campo | CampoRotulado | ContratosAtasForm.tsx:161 | sempre | ContratosAtasForm.tsx:162 |
| campo | input "Ex.: 30" | ContratosAtasForm.tsx:161 | sempre | ContratosAtasForm.tsx:162 |
| campo | CampoRotulado | ContratosAtasForm.tsx:162 | sempre | ContratosAtasForm.tsx:163 |
| campo | select {id} | ContratosAtasForm.tsx:163 | disabled={!form.prazo_entrega_dias.trim()} | ContratosAtasForm.tsx:164 |
| campo | CampoRotulado | ContratosAtasForm.tsx:169 | sempre | ContratosAtasForm.tsx:170 |
| campo | textarea {id} | ContratosAtasForm.tsx:170 | sempre | ContratosAtasForm.tsx:171 |
| campo | CampoRotulado | ContratosAtasForm.tsx:173 | sempre | ContratosAtasForm.tsx:174 |
| campo | select {id} | ContratosAtasForm.tsx:174 | sempre | ContratosAtasForm.tsx:175 |
| campo | CampoRotulado | ContratosAtasForm.tsx:179 | sempre | ContratosAtasForm.tsx:180 |
| campo | input {id} | ContratosAtasForm.tsx:179 | sempre | ContratosAtasForm.tsx:180 |
| campo | CampoRotulado | ContratosAtasForm.tsx:180 | sempre | ContratosAtasForm.tsx:181 |
| campo | input {id} | ContratosAtasForm.tsx:180 | sempre | ContratosAtasForm.tsx:181 |
| campo | CampoRotulado | ContratosAtasForm.tsx:181 | sempre | ContratosAtasForm.tsx:182 |
| campo | input {id} | ContratosAtasForm.tsx:181 | sempre | ContratosAtasForm.tsx:182 |
| campo | input | ContratosAtasForm.tsx:188 | ehAta | ContratosAtasForm.tsx:189 |
| campo | CampoRotulado | ContratosAtasForm.tsx:190 | ehAta | ContratosAtasForm.tsx:191 |
| campo | input "Ex.: 50" | ContratosAtasForm.tsx:190 | ehAta | ContratosAtasForm.tsx:191 |
| campo | CampoRotulado | ContratosAtasForm.tsx:191 | ehAta | ContratosAtasForm.tsx:192 |
| campo | input "Ex.: 2" | ContratosAtasForm.tsx:191 | ehAta | ContratosAtasForm.tsx:192 |
| campo | CampoRotulado | ContratosAtasForm.tsx:198 | verValores | ContratosAtasForm.tsx:199 |
| campo | CampoMoeda {id} | ContratosAtasForm.tsx:198 | verValores | ContratosAtasForm.tsx:199 |
| campo | CampoRotulado | ContratosAtasForm.tsx:201 | sempre | ContratosAtasForm.tsx:202 |
| campo | textarea {id} | ContratosAtasForm.tsx:201 | sempre | ContratosAtasForm.tsx:202 |
| botão ou clique | Botao: Cancelar [onClick={aoFechar}] | ContratosAtasForm.tsx:205 | sempre | ContratosAtasForm.tsx:207 |
| botão ou clique | Botao: Salvando... Salvar alterações Cadastrar [onClick={salvar}] | ContratosAtasForm.tsx:206 | disabled={salvando} | ContratosAtasForm.tsx:206 |

## src/ContratosItensForm.tsx (40)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| pergunta | 'O que foi digitado ainda não foi gravado e se perde.\nFechar mesmo assim?' | ContratosItensForm.tsx:46 | formDoItemMudou(form, inicial.current) | ContratosItensForm.tsx:46 |
| mensagem | r.semMudanca ? 'Nada mudou neste item.' : editando ? 'Item corrigido.' : 'Item adicionado à lista.' | ContratosItensForm.tsx:58 | sempre | ContratosItensForm.tsx:58 |
| janela | "modal-overlay acn-lic-overlay acn-ct-ov" | ContratosItensForm.tsx:65 | sempre | ContratosItensForm.tsx:65 |
| botão ou clique | Botao: "Fechar" [onClick={aoFechar}] | ContratosItensForm.tsx:69 | sempre | ContratosItensForm.tsx:69 |
| aviso ou selo | <Faixa tom="erro" acao={precisaReler ? <Botao pequeno onClick={aoReler}>Fechar e ler de novo</Botao> : undefi… | ContratosItensForm.tsx:74 | erro | ContratosItensForm.tsx:74 |
| botão ou clique | Botao: Fechar e ler de novo [onClick={aoReler}] | ContratosItensForm.tsx:74 | erro E precisaReler | ContratosItensForm.tsx:74 |
| campo | CampoRotulado | ContratosItensForm.tsx:77 | sempre | ContratosItensForm.tsx:77 |
| campo | input "Ex.: 1" | ContratosItensForm.tsx:77 | sempre | ContratosItensForm.tsx:77 |
| campo | CampoRotulado | ContratosItensForm.tsx:78 | sempre | ContratosItensForm.tsx:78 |
| campo | input {id} | ContratosItensForm.tsx:80 | sempre | ContratosItensForm.tsx:80 |
| campo | CampoRotulado | ContratosItensForm.tsx:84 | sempre | ContratosItensForm.tsx:84 |
| campo | input "Ex.: 1.250" | ContratosItensForm.tsx:85 | sempre | ContratosItensForm.tsx:85 |
| campo | CampoRotulado | ContratosItensForm.tsx:88 | verValores | ContratosItensForm.tsx:88 |
| campo | CampoMoeda {id} | ContratosItensForm.tsx:88 | verValores | ContratosItensForm.tsx:88 |
| campo | CampoRotulado | ContratosItensForm.tsx:91 | sempre | ContratosItensForm.tsx:91 |
| campo | textarea {id} | ContratosItensForm.tsx:91 | sempre | ContratosItensForm.tsx:91 |
| campo | CampoRotulado | ContratosItensForm.tsx:92 | sempre | ContratosItensForm.tsx:92 |
| campo | textarea {id} | ContratosItensForm.tsx:92 | sempre | ContratosItensForm.tsx:92 |
| campo | CampoRotulado | ContratosItensForm.tsx:94 | editando | ContratosItensForm.tsx:94 |
| campo | select {id} | ContratosItensForm.tsx:95 | editando | ContratosItensForm.tsx:95 |
| botão ou clique | Botao: Cancelar [onClick={aoFechar}] | ContratosItensForm.tsx:104 | sempre | ContratosItensForm.tsx:105 |
| botão ou clique | Botao: Salvando... Salvar alterações Adicionar item [onClick={salvar}] | ContratosItensForm.tsx:105 | disabled={salvando} | ContratosItensForm.tsx:104 |
| pergunta | `A lista ${inicial ? 'editada' : 'colada'} ainda não foi gravada e se perde.\nFechar mesmo assim?` | ContratosItensForm.tsx:142 | texto.trim() && texto !== (inicial?.texto ?? '') | ContratosItensForm.tsx:142 |
| mensagem | `${r.novos ?? boas} ${(r.novos ?? boas) === 1 ? 'item adicionado' : 'itens adicionados'} à lista.` | ContratosItensForm.tsx:154 | sempre | ContratosItensForm.tsx:154 |
| janela | "modal-overlay acn-lic-overlay acn-ct-ov" | ContratosItensForm.tsx:160 | sempre | ContratosItensForm.tsx:160 |
| botão ou clique | Botao: "Fechar" [onClick={aoFechar}] | ContratosItensForm.tsx:164 | sempre | ContratosItensForm.tsx:164 |
| aviso ou selo | <Faixa tom="atencao"> | ContratosItensForm.tsx:181 | inicial?.aviso | ContratosItensForm.tsx:181 |
| aviso ou selo | <Faixa tom="erro"> | ContratosItensForm.tsx:182 | erro | ContratosItensForm.tsx:182 |
| campo | CampoRotulado | ContratosItensForm.tsx:183 | sempre | ContratosItensForm.tsx:183 |
| campo | textarea {'1\tCarreta reboque para UTV\tun\t10\t12.500,00\n2\tKit de peças\tcj\t5\t800,00'} | ContratosItensForm.tsx:184 | sempre | ContratosItensForm.tsx:184 |
| aviso ou selo | São linhas boas e o máximo é por vez. Cole a lista em partes. | ContratosItensForm.tsx:193 | leitura.linhas.length > 0 E demais | ContratosItensForm.tsx:193 |
| coluna | Linha | ContratosItensForm.tsx:197 | leitura.linhas.length > 0 | ContratosItensForm.tsx:197 |
| coluna | Nº | ContratosItensForm.tsx:197 | leitura.linhas.length > 0 | ContratosItensForm.tsx:197 |
| coluna | Descrição | ContratosItensForm.tsx:197 | leitura.linhas.length > 0 | ContratosItensForm.tsx:197 |
| coluna | Un | ContratosItensForm.tsx:197 | leitura.linhas.length > 0 | ContratosItensForm.tsx:197 |
| coluna | Quantidade | ContratosItensForm.tsx:197 | leitura.linhas.length > 0 | ContratosItensForm.tsx:197 |
| coluna | Valor unit. | ContratosItensForm.tsx:197 | leitura.linhas.length > 0 E verValores | ContratosItensForm.tsx:197 |
| coluna | Conferência | ContratosItensForm.tsx:197 | leitura.linhas.length > 0 | ContratosItensForm.tsx:197 |
| botão ou clique | Botao: Cancelar [onClick={aoFechar}] | ContratosItensForm.tsx:217 | sempre | ContratosItensForm.tsx:220 |
| botão ou clique | Botao: Salvando... `Adicionar ${qtdBR(boas)} ${boas === 1 ? 'item' : 'itens'}` Adicionar itens [onClick={salv… | ContratosItensForm.tsx:218 | disabled={salvando \|\| !boas \|\| demais} | ContratosItensForm.tsx:217 |

## src/ContratosEmpenhoForm.tsx (55)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| pergunta | 'O que foi digitado ainda não foi gravado e se perde.\nFechar mesmo assim?' | ContratosEmpenhoForm.tsx:68 | !somenteLeitura && formDoEmpenhoMudou(form, inicial.current) | ContratosEmpenhoForm.tsx:68 |
| mensagem | r.semMudanca ? 'Nada mudou neste empenho.' : editando ? 'Empenho corrigido.' : 'Empenho registrado.' | ContratosEmpenhoForm.tsx:120 | sempre | ContratosEmpenhoForm.tsx:120 |
| pergunta | `Cancelar o empenho ${empenho.numero_ne}?\nO saldo dele volta para ${ehAta ? 'a ata' : 'o contrato'} e a linh… | ContratosEmpenhoForm.tsx:131 | sempre | ContratosEmpenhoForm.tsx:131 |
| mensagem | `Empenho ${empenho.numero_ne} cancelado: o saldo voltou para ${ehAta ? 'a ata' : 'o contrato'}.` | ContratosEmpenhoForm.tsx:139 | sempre | ContratosEmpenhoForm.tsx:139 |
| pergunta | 'O que foi digitado ainda não foi gravado e se perde.\nVer as entregas mesmo assim?' | ContratosEmpenhoForm.tsx:147 | !somenteLeitura && formDoEmpenhoMudou(form, inicial.current) | ContratosEmpenhoForm.tsx:147 |
| pergunta | 'O que foi digitado ainda não foi gravado e se perde.\nVer as notas mesmo assim?' | ContratosEmpenhoForm.tsx:153 | !somenteLeitura && formDoEmpenhoMudou(form, inicial.current) | ContratosEmpenhoForm.tsx:153 |
| janela | "modal-overlay acn-lic-overlay acn-ct-ov" | ContratosEmpenhoForm.tsx:162 | sempre | ContratosEmpenhoForm.tsx:162 |
| botão ou clique | Botao: "Fechar" [onClick={aoFechar}] | ContratosEmpenhoForm.tsx:166 | sempre | ContratosEmpenhoForm.tsx:166 |
| aviso ou selo | Empenho cancelado ` em ${new Date(empenho.cancelado_em).toLocaleString('pt-BR')}` ` por ${empenho.cancelado_p… | ContratosEmpenhoForm.tsx:173 | cancelado && empenho | ContratosEmpenhoForm.tsx:173 |
| aviso ou selo | <Faixa tom="erro" acao={precisaReler === 'saldos' ? <Botao pequeno onClick={aoAtualizarSaldos}>Atualizar os s… | ContratosEmpenhoForm.tsx:177 | erro | ContratosEmpenhoForm.tsx:177 |
| botão ou clique | Botao: Atualizar os saldos [onClick={aoAtualizarSaldos}] | ContratosEmpenhoForm.tsx:177 | erro E precisaReler === 'saldos' | ContratosEmpenhoForm.tsx:177 |
| botão ou clique | Botao: Fechar e ler de novo [onClick={aoReler}] | ContratosEmpenhoForm.tsx:177 | erro E NÃO (precisaReler === 'saldos') E precisaReler === 'fechar' | ContratosEmpenhoForm.tsx:177 |
| botão ou clique | Botao: Ver as entregas [onClick={verEntregas}] | ContratosEmpenhoForm.tsx:177 | erro E NÃO (precisaReler === 'saldos') E NÃO (precisaReler === 'fechar') E precisaReler === 'entregas' | ContratosEmpenhoForm.tsx:177 |
| botão ou clique | Botao: Ver as notas [onClick={verNotas}] | ContratosEmpenhoForm.tsx:177 | erro E NÃO (precisaReler === 'saldos') E NÃO (precisaReler === 'fechar') E NÃO (precisaReler === 'entregas') E precisaReler === 'notas' | ContratosEmpenhoForm.tsx:177 |
| aviso ou selo | Esta ata ainda não tem itens Este contrato ainda não tem itens : cadastre os itens na aba "Itens e saldo" ant… | ContratosEmpenhoForm.tsx:179 | !somenteLeitura && !itensDaJanela.length | ContratosEmpenhoForm.tsx:179 |
| campo | CampoRotulado | ContratosEmpenhoForm.tsx:184 | sempre | ContratosEmpenhoForm.tsx:184 |
| campo | input "Ex.: 2026NE000123" | ContratosEmpenhoForm.tsx:184 | sempre | ContratosEmpenhoForm.tsx:184 |
| campo | CampoRotulado | ContratosEmpenhoForm.tsx:186 | ehAta | ContratosEmpenhoForm.tsx:186 |
| campo | select {id} | ContratosEmpenhoForm.tsx:187 | ehAta | ContratosEmpenhoForm.tsx:187 |
| campo | CampoRotulado | ContratosEmpenhoForm.tsx:194 | ehAta && (form.forma === 'participante' \|\| form.forma === 'adesao') | ContratosEmpenhoForm.tsx:194 |
| campo | input {id} | ContratosEmpenhoForm.tsx:195 | ehAta && (form.forma === 'participante' \|\| form.forma === 'adesao') | ContratosEmpenhoForm.tsx:195 |
| campo | CampoRotulado | ContratosEmpenhoForm.tsx:198 | sempre | ContratosEmpenhoForm.tsx:198 |
| campo | input {id} | ContratosEmpenhoForm.tsx:198 | sempre | ContratosEmpenhoForm.tsx:198 |
| campo | CampoRotulado | ContratosEmpenhoForm.tsx:199 | sempre | ContratosEmpenhoForm.tsx:199 |
| campo | input {id} | ContratosEmpenhoForm.tsx:199 | sempre | ContratosEmpenhoForm.tsx:199 |
| campo | CampoRotulado | ContratosEmpenhoForm.tsx:200 | sempre | ContratosEmpenhoForm.tsx:200 |
| campo | input "Ex.: 30" | ContratosEmpenhoForm.tsx:200 | sempre | ContratosEmpenhoForm.tsx:200 |
| campo | CampoRotulado | ContratosEmpenhoForm.tsx:201 | sempre | ContratosEmpenhoForm.tsx:201 |
| campo | select {id} | ContratosEmpenhoForm.tsx:202 | disabled={somenteLeitura \|\| !form.prazo_dias.trim()} | ContratosEmpenhoForm.tsx:202 |
| campo | CampoRotulado | ContratosEmpenhoForm.tsx:207 | sempre | ContratosEmpenhoForm.tsx:207 |
| botão ou clique | Botao: Usar essa data [onClick={() => set('data_limite', sugestao)}] | ContratosEmpenhoForm.tsx:210 | !somenteLeitura && sugestao && sugestao !== form.data_limite | ContratosEmpenhoForm.tsx:210 |
| campo | input {id} | ContratosEmpenhoForm.tsx:212 | sempre | ContratosEmpenhoForm.tsx:212 |
| campo | CampoRotulado | ContratosEmpenhoForm.tsx:213 | sempre | ContratosEmpenhoForm.tsx:213 |
| campo | input {id} | ContratosEmpenhoForm.tsx:213 | sempre | ContratosEmpenhoForm.tsx:213 |
| campo | CampoRotulado | ContratosEmpenhoForm.tsx:215 | sempre | ContratosEmpenhoForm.tsx:215 |
| campo | textarea {id} | ContratosEmpenhoForm.tsx:215 | sempre | ContratosEmpenhoForm.tsx:215 |
| campo | CampoRotulado | ContratosEmpenhoForm.tsx:221 | sempre | ContratosEmpenhoForm.tsx:221 |
| campo | input "Número ou descrição…" | ContratosEmpenhoForm.tsx:221 | sempre | ContratosEmpenhoForm.tsx:221 |
| campo | input | ContratosEmpenhoForm.tsx:222 | sempre | ContratosEmpenhoForm.tsx:222 |
| aviso ou selo | Passou do saldo da ata do contrato . | ContratosEmpenhoForm.tsx:225 | estouros.length > 0 | ContratosEmpenhoForm.tsx:225 |
| aviso ou selo | Isto só avisa: o empenho de adesão grava mesmo assim. | ContratosEmpenhoForm.tsx:226 | avisosDaAdesao.length > 0 | ContratosEmpenhoForm.tsx:226 |
| coluna | Nº | ContratosEmpenhoForm.tsx:232 | NÃO (!itensDaJanela.length) E NÃO (!visiveis.length) | ContratosEmpenhoForm.tsx:232 |
| coluna | Descrição | ContratosEmpenhoForm.tsx:232 | NÃO (!itensDaJanela.length) E NÃO (!visiveis.length) | ContratosEmpenhoForm.tsx:232 |
| coluna | Un | ContratosEmpenhoForm.tsx:232 | NÃO (!itensDaJanela.length) E NÃO (!visiveis.length) | ContratosEmpenhoForm.tsx:232 |
| coluna | Registrada Contratada | ContratosEmpenhoForm.tsx:232 | NÃO (!itensDaJanela.length) E NÃO (!visiveis.length) | ContratosEmpenhoForm.tsx:232 |
| coluna | Disponível | ContratosEmpenhoForm.tsx:233 | NÃO (!itensDaJanela.length) E NÃO (!visiveis.length) | ContratosEmpenhoForm.tsx:233 |
| coluna | Quantidade | ContratosEmpenhoForm.tsx:233 | NÃO (!itensDaJanela.length) E NÃO (!visiveis.length) | ContratosEmpenhoForm.tsx:233 |
| coluna | adesao Saldo Sobra | ContratosEmpenhoForm.tsx:233 | NÃO (!itensDaJanela.length) E NÃO (!visiveis.length) | ContratosEmpenhoForm.tsx:233 |
| aviso ou selo | Retirado | ContratosEmpenhoForm.tsx:242 | NÃO (!itensDaJanela.length) E NÃO (!visiveis.length) E retirado | ContratosEmpenhoForm.tsx:242 |
| campo | input {`Quantidade do item ${rotuloDoItem(i)}`} | ContratosEmpenhoForm.tsx:247 | NÃO (!itensDaJanela.length) E NÃO (!visiveis.length) E disabled={somenteLeitura} | ContratosEmpenhoForm.tsx:247 |
| botão ou clique | Botao: Cancelar este empenho [onClick={cancelar}] | ContratosEmpenhoForm.tsx:287 | editando && !somenteLeitura E disabled={salvando} | ContratosEmpenhoForm.tsx:292 |
| botão ou clique | Botao: `Entregas (${nEntregas})` Entregas [onClick={verEntregas}] | ContratosEmpenhoForm.tsx:288 | editando && aoVerEntregas && !cancelado E disabled={salvando} | ContratosEmpenhoForm.tsx:289 |
| botão ou clique | Botao: `Notas (${nNotas})` Notas [onClick={verNotas}] | ContratosEmpenhoForm.tsx:289 | editando && aoVerNotas && !cancelado E disabled={salvando} | ContratosEmpenhoForm.tsx:290 |
| botão ou clique | Botao: Fechar Cancelar [onClick={aoFechar}] | ContratosEmpenhoForm.tsx:291 | sempre | ContratosEmpenhoForm.tsx:288 |
| botão ou clique | Botao: Salvando... Salvar alterações Registrar empenho [onClick={salvar}] | ContratosEmpenhoForm.tsx:292 | !somenteLeitura E disabled={salvando \|\| !itensDaJanela.length} | ContratosEmpenhoForm.tsx:287 |

## src/ContratosEntregasForm.tsx (60)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| pergunta | 'O que foi digitado ainda não foi gravado e se perde.\nFechar mesmo assim?' | ContratosEntregasForm.tsx:62 | !somenteLeitura && formDaEntregaMudou(form, inicial.current) | ContratosEntregasForm.tsx:62 |
| mensagem | r.semMudanca ? 'Nada mudou nesta entrega.' : editando ? 'Entrega corrigida.' : 'Entrega registrada.' | ContratosEntregasForm.tsx:86 | sempre | ContratosEntregasForm.tsx:86 |
| pergunta | `Cancelar a entrega ${entrega.numero} do empenho ${empenho.numero_ne}?\nO que ela tinha entregue volta a falt… | ContratosEntregasForm.tsx:96 | sempre | ContratosEntregasForm.tsx:96 |
| mensagem | `Entrega ${entrega.numero} cancelada: o que ela tinha entregue voltou a faltar.` | ContratosEntregasForm.tsx:103 | sempre | ContratosEntregasForm.tsx:103 |
| janela | "modal-overlay acn-lic-overlay acn-ct-ov acn-ct-ov-topo" | ContratosEntregasForm.tsx:114 | sempre | ContratosEntregasForm.tsx:114 |
| botão ou clique | Botao: "Fechar" [onClick={aoFechar}] | ContratosEntregasForm.tsx:118 | sempre | ContratosEntregasForm.tsx:118 |
| aviso ou selo | Entrega cancelada ` em ${new Date(entrega.cancelado_em).toLocaleString('pt-BR')}` ` por ${entrega.cancelado_p… | ContratosEntregasForm.tsx:125 | cancelada && entrega | ContratosEntregasForm.tsx:125 |
| aviso ou selo | <Faixa tom="erro" acao={precisaReler === 'saldos' ? <Botao pequeno onClick={aoAtualizarSaldos}>Atualizar os s… | ContratosEntregasForm.tsx:129 | erro | ContratosEntregasForm.tsx:129 |
| botão ou clique | Botao: Atualizar os saldos [onClick={aoAtualizarSaldos}] | ContratosEntregasForm.tsx:129 | erro E precisaReler === 'saldos' | ContratosEntregasForm.tsx:129 |
| botão ou clique | Botao: Fechar e ler de novo [onClick={aoReler}] | ContratosEntregasForm.tsx:129 | erro E NÃO (precisaReler === 'saldos') E precisaReler === 'fechar' | ContratosEntregasForm.tsx:129 |
| aviso ou selo | Tudo o que o empenho pediu já foi entregue: não há o que registrar. | ContratosEntregasForm.tsx:131 | nenhumItemComFalta | ContratosEntregasForm.tsx:131 |
| campo | CampoRotulado | ContratosEntregasForm.tsx:136 | sempre | ContratosEntregasForm.tsx:136 |
| campo | input {id} | ContratosEntregasForm.tsx:137 | sempre | ContratosEntregasForm.tsx:137 |
| campo | CampoRotulado | ContratosEntregasForm.tsx:139 | sempre | ContratosEntregasForm.tsx:139 |
| campo | input "Nome de quem assinou o recebimento" | ContratosEntregasForm.tsx:139 | sempre | ContratosEntregasForm.tsx:139 |
| campo | CampoRotulado | ContratosEntregasForm.tsx:141 | sempre | ContratosEntregasForm.tsx:141 |
| campo | textarea {id} | ContratosEntregasForm.tsx:141 | sempre | ContratosEntregasForm.tsx:141 |
| aviso ou selo | Isto só avisa: a entrega grava mesmo assim. | ContratosEntregasForm.tsx:142 | !somenteLeitura && avisosDoDia.length > 0 | ContratosEntregasForm.tsx:142 |
| botão ou clique | Botao: Entregou tudo o que faltava [onClick={() => setForm(f => ({ ...f, quantidades: quantidadesDeTudo…] | ContratosEntregasForm.tsx:149 | !somenteLeitura | ContratosEntregasForm.tsx:149 |
| botão ou clique | Botao: Limpar quantidades [onClick={() => setForm(f => ({ ...f, quantidades: {} }))}] | ContratosEntregasForm.tsx:150 | !somenteLeitura E disabled={!escolhidos} | ContratosEntregasForm.tsx:150 |
| aviso ou selo | Passou do que falta entregar do empenho . | ContratosEntregasForm.tsx:154 | estouros.length > 0 | ContratosEntregasForm.tsx:154 |
| coluna | Nº | ContratosEntregasForm.tsx:160 | NÃO (!previa.length) | ContratosEntregasForm.tsx:160 |
| coluna | Descrição | ContratosEntregasForm.tsx:160 | NÃO (!previa.length) | ContratosEntregasForm.tsx:160 |
| coluna | Un | ContratosEntregasForm.tsx:160 | NÃO (!previa.length) | ContratosEntregasForm.tsx:160 |
| coluna | Pedido | ContratosEntregasForm.tsx:160 | NÃO (!previa.length) | ContratosEntregasForm.tsx:160 |
| coluna | Entregue | ContratosEntregasForm.tsx:161 | NÃO (!previa.length) | ContratosEntregasForm.tsx:161 |
| coluna | Falta | ContratosEntregasForm.tsx:161 | NÃO (!previa.length) | ContratosEntregasForm.tsx:161 |
| coluna | Quantidade | ContratosEntregasForm.tsx:162 | NÃO (!previa.length) | ContratosEntregasForm.tsx:162 |
| coluna | Sobra | ContratosEntregasForm.tsx:162 | NÃO (!previa.length) | ContratosEntregasForm.tsx:162 |
| aviso ou selo | Retirado | ContratosEntregasForm.tsx:172 | NÃO (!previa.length) E retirado | ContratosEntregasForm.tsx:172 |
| aviso ou selo | Entregue | ContratosEntregasForm.tsx:172 | NÃO (!previa.length) E completo | ContratosEntregasForm.tsx:172 |
| campo | input {`Quantidade entregue do item ${rotuloDoItem(i)}`} | ContratosEntregasForm.tsx:178 | NÃO (!previa.length) E disabled={somenteLeitura \|\| completo} | ContratosEntregasForm.tsx:178 |
| botão ou clique | Botao: Cancelar esta entrega [onClick={cancelar}] | ContratosEntregasForm.tsx:214 | editando && !somenteLeitura E disabled={salvando} | ContratosEntregasForm.tsx:217 |
| botão ou clique | Botao: Fechar Cancelar [onClick={aoFechar}] | ContratosEntregasForm.tsx:216 | sempre | ContratosEntregasForm.tsx:215 |
| botão ou clique | Botao: Salvando... Salvar alterações Registrar entrega [onClick={salvar}] | ContratosEntregasForm.tsx:217 | !somenteLeitura E disabled={salvando \|\| nenhumItemComFalta} | ContratosEntregasForm.tsx:214 |
| janela | "modal-overlay acn-lic-overlay acn-ct-ov" | ContratosEntregasForm.tsx:262 | sempre | ContratosEntregasForm.tsx:262 |
| botão ou clique | Botao: "Fechar" [onClick={aoFechar}] | ContratosEntregasForm.tsx:266 | sempre | ContratosEntregasForm.tsx:266 |
| aviso ou selo | O empenho está cancelado e não recebe entrega. | ContratosEntregasForm.tsx:272 | cancelado | ContratosEntregasForm.tsx:272 |
| aviso ou selo | A entrega foi gravada , mas atenção . O empenho ficou todo entregue. | ContratosEntregasForm.tsx:274 | aviso | ContratosEntregasForm.tsx:274 |
| botão ou clique | Botao: Entendi [onClick={() => setAviso(null)}] | ContratosEntregasForm.tsx:274 | aviso | ContratosEntregasForm.tsx:274 |
| aviso ou selo | <Selo familia={texto.familia}> | ContratosEntregasForm.tsx:282 | texto | ContratosEntregasForm.tsx:282 |
| coluna | Nº | ContratosEntregasForm.tsx:294 | NÃO (!faltas.length) | ContratosEntregasForm.tsx:294 |
| coluna | Descrição | ContratosEntregasForm.tsx:294 | NÃO (!faltas.length) | ContratosEntregasForm.tsx:294 |
| coluna | Un | ContratosEntregasForm.tsx:294 | NÃO (!faltas.length) | ContratosEntregasForm.tsx:294 |
| coluna | Pedido | ContratosEntregasForm.tsx:294 | NÃO (!faltas.length) | ContratosEntregasForm.tsx:294 |
| coluna | Entregue | ContratosEntregasForm.tsx:294 | NÃO (!faltas.length) | ContratosEntregasForm.tsx:294 |
| coluna | Falta | ContratosEntregasForm.tsx:294 | NÃO (!faltas.length) | ContratosEntregasForm.tsx:294 |
| aviso ou selo | Retirado | ContratosEntregasForm.tsx:299 | NÃO (!faltas.length) E x.item.situacao === 'retirado' | ContratosEntregasForm.tsx:299 |
| aviso ou selo | Entregue | ContratosEntregasForm.tsx:303 | NÃO (!faltas.length) E NÃO (x.faltaSemEsta > 0) | ContratosEntregasForm.tsx:303 |
| coluna | Entrega | ContratosEntregasForm.tsx:317 | NÃO (!entregas.length) | ContratosEntregasForm.tsx:317 |
| coluna | Dia | ContratosEntregasForm.tsx:317 | NÃO (!entregas.length) | ContratosEntregasForm.tsx:317 |
| coluna | Quem recebeu | ContratosEntregasForm.tsx:317 | NÃO (!entregas.length) | ContratosEntregasForm.tsx:317 |
| coluna | Itens | ContratosEntregasForm.tsx:317 | NÃO (!entregas.length) | ContratosEntregasForm.tsx:317 |
| coluna | Situação | ContratosEntregasForm.tsx:317 | NÃO (!entregas.length) | ContratosEntregasForm.tsx:317 |
| coluna | Ações | ContratosEntregasForm.tsx:317 | NÃO (!entregas.length) | ContratosEntregasForm.tsx:317 |
| aviso ou selo | Cancelada | ContratosEntregasForm.tsx:330 | NÃO (!entregas.length) E cancelada | ContratosEntregasForm.tsx:330 |
| aviso ou selo | Ativa | ContratosEntregasForm.tsx:330 | NÃO (!entregas.length) E NÃO (cancelada) | ContratosEntregasForm.tsx:330 |
| botão ou clique | Botao: Ver Abrir [onClick={() => setAberta(g)}] | ContratosEntregasForm.tsx:332 | NÃO (!entregas.length) | ContratosEntregasForm.tsx:332 |
| botão ou clique | Botao: Fechar [onClick={aoFechar}] | ContratosEntregasForm.tsx:348 | sempre | ContratosEntregasForm.tsx:347 |
| botão ou clique | Botao: Registrar entrega [onClick={() => setAberta('nova')}] | ContratosEntregasForm.tsx:349 | podeEditar E disabled={!!porque} | ContratosEntregasForm.tsx:346 |

## src/ContratosNotasForm.tsx (44)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| link | `Arquivo ${rotulo}` | ContratosNotasForm.tsx:47 | atual && escolha.acao === 'manter' | ContratosNotasForm.tsx:47 |
| botão ou clique | Botao: Retirar [onClick={() => aoMudarEscolha({ acao: 'retirar' })}] | ContratosNotasForm.tsx:48 | atual && escolha.acao === 'manter' E !desligado | ContratosNotasForm.tsx:48 |
| botão ou clique | Botao: Desfazer [onClick={() => aoMudarEscolha({ acao: 'manter' })}] | ContratosNotasForm.tsx:54 | escolha.acao === 'retirar' | ContratosNotasForm.tsx:54 |
| botão ou clique | Botao: Desfazer [onClick={() => aoMudarEscolha({ acao: 'manter' })}] | ContratosNotasForm.tsx:60 | escolha.acao === 'trocar' | ContratosNotasForm.tsx:60 |
| campo | input {atual ? `Trocar o ${rotulo} da nota` : `Escolher o ${rotulo} da nota`} | ContratosNotasForm.tsx:64 | !desligado && escolha.acao !== 'retirar' | ContratosNotasForm.tsx:64 |
| pergunta | 'O que foi digitado ainda não foi gravado e se perde.\nFechar mesmo assim?' | ContratosNotasForm.tsx:123 | !somenteLeitura && mudou | ContratosNotasForm.tsx:123 |
| mensagem | r.semMudanca ? 'Nada mudou nesta nota.' : nota ? `${nome} corrigida.` : `${nome} lançada.` | ContratosNotasForm.tsx:183 | sempre | ContratosNotasForm.tsx:183 |
| pergunta | `Cancelar a ${nomeDaNota(nota).toLowerCase()}?\nA linha continua guardada, com o motivo, e o número dela fica… | ContratosNotasForm.tsx:192 | sempre | ContratosNotasForm.tsx:192 |
| mensagem | `${nomeDaNota(nota)} cancelada.` | ContratosNotasForm.tsx:200 | sempre | ContratosNotasForm.tsx:200 |
| janela | "modal-overlay acn-lic-overlay acn-ct-ov" | ContratosNotasForm.tsx:209 | sempre | ContratosNotasForm.tsx:209 |
| botão ou clique | Botao: "Fechar" [onClick={aoFechar}] | ContratosNotasForm.tsx:213 | sempre | ContratosNotasForm.tsx:213 |
| aviso ou selo | Nota cancelada ` em ${new Date(nota.cancelado_em).toLocaleString('pt-BR')}` ` por ${nota.cancelado_por_nome}`… | ContratosNotasForm.tsx:223 | cancelada && nota | ContratosNotasForm.tsx:223 |
| aviso ou selo | <Faixa tom="erro"> | ContratosNotasForm.tsx:226 | semEmpenho | ContratosNotasForm.tsx:226 |
| aviso ou selo | <Faixa tom="erro" acao={releitura === 'atualizar' ? <Botao pequeno onClick={aoAtualizar}>Ler os dados de novo… | ContratosNotasForm.tsx:228 | erro | ContratosNotasForm.tsx:228 |
| botão ou clique | Botao: Ler os dados de novo [onClick={aoAtualizar}] | ContratosNotasForm.tsx:228 | erro E releitura === 'atualizar' | ContratosNotasForm.tsx:228 |
| botão ou clique | Botao: Fechar e ler de novo [onClick={aoReler}] | ContratosNotasForm.tsx:228 | erro E NÃO (releitura === 'atualizar') E releitura === 'fechar' | ContratosNotasForm.tsx:228 |
| campo | CampoRotulado | ContratosNotasForm.tsx:234 | sempre | ContratosNotasForm.tsx:234 |
| campo | select {id} | ContratosNotasForm.tsx:235 | disabled={editando} | ContratosNotasForm.tsx:235 |
| campo | CampoRotulado | ContratosNotasForm.tsx:240 | sempre | ContratosNotasForm.tsx:240 |
| campo | select {id} | ContratosNotasForm.tsx:241 | disabled={!entregas.length} | ContratosNotasForm.tsx:241 |
| campo | CampoRotulado | ContratosNotasForm.tsx:248 | sempre | ContratosNotasForm.tsx:248 |
| campo | input {id} | ContratosNotasForm.tsx:248 | sempre | ContratosNotasForm.tsx:248 |
| campo | CampoRotulado | ContratosNotasForm.tsx:249 | sempre | ContratosNotasForm.tsx:249 |
| campo | input {id} | ContratosNotasForm.tsx:249 | sempre | ContratosNotasForm.tsx:249 |
| campo | CampoRotulado | ContratosNotasForm.tsx:252 | sempre | ContratosNotasForm.tsx:252 |
| campo | select {id} | ContratosNotasForm.tsx:253 | sempre | ContratosNotasForm.tsx:253 |
| campo | CampoRotulado | ContratosNotasForm.tsx:257 | sempre | ContratosNotasForm.tsx:257 |
| campo | input {id} | ContratosNotasForm.tsx:257 | sempre | ContratosNotasForm.tsx:257 |
| campo | CampoRotulado | ContratosNotasForm.tsx:260 | verValores | ContratosNotasForm.tsx:260 |
| campo | CampoMoeda {id} | ContratosNotasForm.tsx:260 | verValores | ContratosNotasForm.tsx:260 |
| campo | CampoRotulado | ContratosNotasForm.tsx:267 | sempre | ContratosNotasForm.tsx:267 |
| campo | input {id} | ContratosNotasForm.tsx:268 | sempre | ContratosNotasForm.tsx:268 |
| campo | CampoRotulado | ContratosNotasForm.tsx:270 | sempre | ContratosNotasForm.tsx:270 |
| campo | input {id} | ContratosNotasForm.tsx:271 | sempre | ContratosNotasForm.tsx:271 |
| campo | CampoRotulado | ContratosNotasForm.tsx:275 | verValores | ContratosNotasForm.tsx:275 |
| campo | CampoMoeda {id} | ContratosNotasForm.tsx:276 | verValores E disabled={!form.pago_em.trim()} | ContratosNotasForm.tsx:276 |
| aviso ou selo | <Selo familia={pagamento.familia}> | ContratosNotasForm.tsx:280 | pagamento | ContratosNotasForm.tsx:280 |
| campo | CampoDoArquivo | ContratosNotasForm.tsx:287 | verValores | ContratosNotasForm.tsx:287 |
| campo | CampoDoArquivo | ContratosNotasForm.tsx:289 | verValores | ContratosNotasForm.tsx:289 |
| campo | CampoRotulado | ContratosNotasForm.tsx:299 | sempre | ContratosNotasForm.tsx:299 |
| campo | textarea {id} | ContratosNotasForm.tsx:299 | sempre | ContratosNotasForm.tsx:299 |
| botão ou clique | Botao: Cancelar esta nota [onClick={cancelar}] | ContratosNotasForm.tsx:325 | editando && !somenteLeitura E disabled={salvando \|\| !!porqueNaoCancela} | ContratosNotasForm.tsx:332 |
| botão ou clique | Botao: Fechar Cancelar [onClick={aoFechar}] | ContratosNotasForm.tsx:327 | sempre | ContratosNotasForm.tsx:330 |
| botão ou clique | Botao: Salvando... Salvar alterações Lançar nota [onClick={salvar}] | ContratosNotasForm.tsx:329 | !somenteLeitura E disabled={salvando \|\| (!editando && !!semEmpenho)} | ContratosNotasForm.tsx:326 |

## src/ContratosDocumentosForm.tsx (26)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| pergunta | 'O que foi digitado ainda não foi gravado e se perde.\nFechar mesmo assim?' | ContratosDocumentosForm.tsx:70 | !somenteLeitura && mudou | ContratosDocumentosForm.tsx:70 |
| mensagem | r.semMudanca ? 'Nada mudou neste documento.' : documento ? 'Documento corrigido.' : 'Documento anexado.' | ContratosDocumentosForm.tsx:131 | sempre | ContratosDocumentosForm.tsx:131 |
| pergunta | `Cancelar o documento «${documento.titulo}»?\nA linha e o arquivo continuam guardados, com o motivo, mas o do… | ContratosDocumentosForm.tsx:140 | sempre | ContratosDocumentosForm.tsx:140 |
| mensagem | `Documento «${documento.titulo}» cancelado.` | ContratosDocumentosForm.tsx:148 | sempre | ContratosDocumentosForm.tsx:148 |
| janela | "modal-overlay acn-lic-overlay acn-ct-ov" | ContratosDocumentosForm.tsx:158 | sempre | ContratosDocumentosForm.tsx:158 |
| botão ou clique | Botao: "Fechar" [onClick={aoFechar}] | ContratosDocumentosForm.tsx:162 | sempre | ContratosDocumentosForm.tsx:162 |
| aviso ou selo | Documento cancelado ` em ${new Date(documento.cancelado_em).toLocaleString('pt-BR')}` ` por ${documento.cance… | ContratosDocumentosForm.tsx:172 | cancelado && documento | ContratosDocumentosForm.tsx:172 |
| aviso ou selo | Já existe outro documento ativo do tipo "Ata ou contrato assinado" nesta ata (« »). Se este é o substituto, a… | ContratosDocumentosForm.tsx:176 | outraAta && !somenteLeitura | ContratosDocumentosForm.tsx:176 |
| aviso ou selo | <Faixa tom="erro" acao={releitura === 'atualizar' ? <Botao pequeno onClick={aoAtualizar}>Ler os dados de novo… | ContratosDocumentosForm.tsx:180 | erro | ContratosDocumentosForm.tsx:180 |
| botão ou clique | Botao: Ler os dados de novo [onClick={aoAtualizar}] | ContratosDocumentosForm.tsx:180 | erro E releitura === 'atualizar' | ContratosDocumentosForm.tsx:180 |
| botão ou clique | Botao: Fechar e ler de novo [onClick={aoReler}] | ContratosDocumentosForm.tsx:180 | erro E NÃO (releitura === 'atualizar') E releitura === 'fechar' | ContratosDocumentosForm.tsx:180 |
| campo | CampoRotulado | ContratosDocumentosForm.tsx:186 | sempre | ContratosDocumentosForm.tsx:186 |
| campo | select {id} | ContratosDocumentosForm.tsx:187 | sempre | ContratosDocumentosForm.tsx:187 |
| campo | CampoRotulado | ContratosDocumentosForm.tsx:192 | sempre | ContratosDocumentosForm.tsx:192 |
| campo | input {id} | ContratosDocumentosForm.tsx:193 | sempre | ContratosDocumentosForm.tsx:193 |
| campo | CampoRotulado | ContratosDocumentosForm.tsx:196 | sempre | ContratosDocumentosForm.tsx:196 |
| campo | select {id} | ContratosDocumentosForm.tsx:197 | disabled={!opcoes.length && !form.ligacao} | ContratosDocumentosForm.tsx:197 |
| campo | CampoRotulado | ContratosDocumentosForm.tsx:206 | sempre | ContratosDocumentosForm.tsx:206 |
| campo | textarea {id} | ContratosDocumentosForm.tsx:206 | sempre | ContratosDocumentosForm.tsx:206 |
| campo | input | ContratosDocumentosForm.tsx:209 | verValores E disabled={tipoFixo \|\| somenteLeitura} | ContratosDocumentosForm.tsx:209 |
| link | Arquivo | ContratosDocumentosForm.tsx:223 | documento E documento.arquivo | ContratosDocumentosForm.tsx:223 |
| botão ou clique | Botao: Tirar [onClick={() => { setArquivo(null); setErroDoArquivo(''); }}] | ContratosDocumentosForm.tsx:234 | NÃO (documento) E arquivo | ContratosDocumentosForm.tsx:234 |
| campo | input "Escolher o arquivo do documento" | ContratosDocumentosForm.tsx:237 | NÃO (documento) E NÃO (arquivo) | ContratosDocumentosForm.tsx:237 |
| botão ou clique | Botao: Cancelar este documento [onClick={cancelar}] | ContratosDocumentosForm.tsx:270 | editando && !somenteLeitura E disabled={salvando \|\| !!porqueNaoCancela} | ContratosDocumentosForm.tsx:277 |
| botão ou clique | Botao: Fechar Cancelar [onClick={aoFechar}] | ContratosDocumentosForm.tsx:272 | sempre | ContratosDocumentosForm.tsx:275 |
| botão ou clique | Botao: Salvando... Salvar alterações Anexar documento [onClick={salvar}] | ContratosDocumentosForm.tsx:274 | !somenteLeitura E disabled={salvando} | ContratosDocumentosForm.tsx:271 |

## src/ContratosAditivosForm.tsx (50)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| pergunta | 'O que foi digitado ainda não foi gravado e se perde.\nFechar mesmo assim?' | ContratosAditivosForm.tsx:72 | !somenteLeitura && mudou | ContratosAditivosForm.tsx:72 |
| mensagem | `${nome} registrado.` | ContratosAditivosForm.tsx:104 | sempre | ContratosAditivosForm.tsx:104 |
| mensagem | r.semMudanca ? 'Nada mudou neste aditivo.' : `${nome} corrigido.` | ContratosAditivosForm.tsx:119 | sempre | ContratosAditivosForm.tsx:119 |
| pergunta | `Cancelar o ${nomeDoAditivo(aditivo)}?\n${efeito} e a linha continua guardada, com o motivo.\n\nDiga o motivo… | ContratosAditivosForm.tsx:129 | sempre | ContratosAditivosForm.tsx:129 |
| mensagem | `${nomeDoAditivo(aditivo)} cancelado: ${aditivo.tipo === 'prazo' ? 'a vigência voltou' : 'as quantidades volt… | ContratosAditivosForm.tsx:137 | sempre | ContratosAditivosForm.tsx:137 |
| janela | "modal-overlay acn-lic-overlay acn-ct-ov" | ContratosAditivosForm.tsx:147 | sempre | ContratosAditivosForm.tsx:147 |
| botão ou clique | Botao: "Fechar" [onClick={aoFechar}] | ContratosAditivosForm.tsx:151 | sempre | ContratosAditivosForm.tsx:151 |
| aviso ou selo | Aditivo cancelado ` em ${new Date(aditivo.cancelado_em).toLocaleString('pt-BR')}` ` por ${aditivo.cancelado_p… | ContratosAditivosForm.tsx:161 | cancelado && aditivo | ContratosAditivosForm.tsx:161 |
| aviso ou selo | <Faixa tom="erro"> | ContratosAditivosForm.tsx:164 | encerrado | ContratosAditivosForm.tsx:164 |
| aviso ou selo | <Faixa tom="erro" acao={releitura === 'atualizar' ? <Botao pequeno onClick={aoAtualizar}>Ler os dados de novo… | ContratosAditivosForm.tsx:166 | erro | ContratosAditivosForm.tsx:166 |
| botão ou clique | Botao: Ler os dados de novo [onClick={aoAtualizar}] | ContratosAditivosForm.tsx:166 | erro E releitura === 'atualizar' | ContratosAditivosForm.tsx:166 |
| botão ou clique | Botao: Fechar e ler de novo [onClick={aoReler}] | ContratosAditivosForm.tsx:166 | erro E NÃO (releitura === 'atualizar') E releitura === 'fechar' | ContratosAditivosForm.tsx:166 |
| aba ou filtro | Chips {TIPOS_DE_ADITIVO.map(t => ({ id: t.valor, rotulo: t.rotulo, titulo: t.ajuda }))} | ContratosAditivosForm.tsx:172 | !editando | ContratosAditivosForm.tsx:172 |
| aviso ou selo | <Selo familia="neutro" ponto={false}> | ContratosAditivosForm.tsx:181 | editando && aditivo | ContratosAditivosForm.tsx:181 |
| coluna | Nº | ContratosAditivosForm.tsx:188 | editando && aditivo E NÃO (aditivo.tipo === 'prazo') E NÃO (!aditivo.linhas.length) | ContratosAditivosForm.tsx:188 |
| coluna | Descrição | ContratosAditivosForm.tsx:188 | editando && aditivo E NÃO (aditivo.tipo === 'prazo') E NÃO (!aditivo.linhas.length) | ContratosAditivosForm.tsx:188 |
| coluna | Un | ContratosAditivosForm.tsx:188 | editando && aditivo E NÃO (aditivo.tipo === 'prazo') E NÃO (!aditivo.linhas.length) | ContratosAditivosForm.tsx:188 |
| coluna | Antes | ContratosAditivosForm.tsx:188 | editando && aditivo E NÃO (aditivo.tipo === 'prazo') E NÃO (!aditivo.linhas.length) | ContratosAditivosForm.tsx:188 |
| coluna | Variação | ContratosAditivosForm.tsx:188 | editando && aditivo E NÃO (aditivo.tipo === 'prazo') E NÃO (!aditivo.linhas.length) | ContratosAditivosForm.tsx:188 |
| coluna | Depois | ContratosAditivosForm.tsx:188 | editando && aditivo E NÃO (aditivo.tipo === 'prazo') E NÃO (!aditivo.linhas.length) | ContratosAditivosForm.tsx:188 |
| campo | CampoRotulado | ContratosAditivosForm.tsx:215 | !editando && form.tipo === 'prazo' | ContratosAditivosForm.tsx:215 |
| campo | input {id} | ContratosAditivosForm.tsx:215 | !editando && form.tipo === 'prazo' E readOnly=true | ContratosAditivosForm.tsx:215 |
| campo | CampoRotulado | ContratosAditivosForm.tsx:216 | !editando && form.tipo === 'prazo' | ContratosAditivosForm.tsx:216 |
| botão ou clique | Botao: Usar essa data [onClick={() => set('vigencia_fim_nova', sugestao)}] | ContratosAditivosForm.tsx:219 | !editando && form.tipo === 'prazo' E sugestao && sugestao !== form.vigencia_fim_nova | ContratosAditivosForm.tsx:219 |
| campo | input {id} | ContratosAditivosForm.tsx:221 | !editando && form.tipo === 'prazo' | ContratosAditivosForm.tsx:221 |
| aviso ou selo | Isto só avisa: o aditivo grava mesmo assim. | ContratosAditivosForm.tsx:223 | !editando && form.tipo === 'prazo' E avisosDoForm.length > 0 | ContratosAditivosForm.tsx:223 |
| campo | CampoRotulado | ContratosAditivosForm.tsx:232 | !editando && form.tipo === 'quantidade' | ContratosAditivosForm.tsx:232 |
| campo | input "Número ou descrição…" | ContratosAditivosForm.tsx:232 | !editando && form.tipo === 'quantidade' | ContratosAditivosForm.tsx:232 |
| campo | input | ContratosAditivosForm.tsx:233 | !editando && form.tipo === 'quantidade' | ContratosAditivosForm.tsx:233 |
| aviso ou selo | <Faixa tom="erro"> | ContratosAditivosForm.tsx:235 | !editando && form.tipo === 'quantidade' E problemas.length > 0 | ContratosAditivosForm.tsx:235 |
| aviso ou selo | Isto só avisa: o aditivo grava mesmo assim. | ContratosAditivosForm.tsx:236 | !editando && form.tipo === 'quantidade' E avisosDoForm.length > 0 | ContratosAditivosForm.tsx:236 |
| coluna | Nº | ContratosAditivosForm.tsx:243 | !editando && form.tipo === 'quantidade' E NÃO (!itensDoAditivo.length) E NÃO (!visiveis.length) | ContratosAditivosForm.tsx:243 |
| coluna | Descrição | ContratosAditivosForm.tsx:243 | !editando && form.tipo === 'quantidade' E NÃO (!itensDoAditivo.length) E NÃO (!visiveis.length) | ContratosAditivosForm.tsx:243 |
| coluna | Un | ContratosAditivosForm.tsx:243 | !editando && form.tipo === 'quantidade' E NÃO (!itensDoAditivo.length) E NÃO (!visiveis.length) | ContratosAditivosForm.tsx:243 |
| coluna | Registrada Contratada | ContratosAditivosForm.tsx:243 | !editando && form.tipo === 'quantidade' E NÃO (!itensDoAditivo.length) E NÃO (!visiveis.length) | ContratosAditivosForm.tsx:243 |
| coluna | Empenhada | ContratosAditivosForm.tsx:244 | !editando && form.tipo === 'quantidade' E NÃO (!itensDoAditivo.length) E NÃO (!visiveis.length) | ContratosAditivosForm.tsx:244 |
| coluna | Alteração | ContratosAditivosForm.tsx:245 | !editando && form.tipo === 'quantidade' E NÃO (!itensDoAditivo.length) E NÃO (!visiveis.length) | ContratosAditivosForm.tsx:245 |
| coluna | Quantidade | ContratosAditivosForm.tsx:245 | !editando && form.tipo === 'quantidade' E NÃO (!itensDoAditivo.length) E NÃO (!visiveis.length) | ContratosAditivosForm.tsx:245 |
| coluna | Depois | ContratosAditivosForm.tsx:246 | !editando && form.tipo === 'quantidade' E NÃO (!itensDoAditivo.length) E NÃO (!visiveis.length) | ContratosAditivosForm.tsx:246 |
| campo | select {`Acrescentar ou suprimir o item ${rotuloDoItem(i)}`} | ContratosAditivosForm.tsx:261 | !editando && form.tipo === 'quantidade' E NÃO (!itensDoAditivo.length) E NÃO (!visiveis.length) | ContratosAditivosForm.tsx:261 |
| campo | input {`Quantidade do item ${rotuloDoItem(i)}`} | ContratosAditivosForm.tsx:267 | !editando && form.tipo === 'quantidade' E NÃO (!itensDoAditivo.length) E NÃO (!visiveis.length) | ContratosAditivosForm.tsx:267 |
| campo | CampoRotulado | ContratosAditivosForm.tsx:290 | (editando \|\| form.tipo) | ContratosAditivosForm.tsx:290 |
| campo | input {id} | ContratosAditivosForm.tsx:291 | (editando \|\| form.tipo) | ContratosAditivosForm.tsx:291 |
| campo | CampoRotulado | ContratosAditivosForm.tsx:294 | (editando \|\| form.tipo) | ContratosAditivosForm.tsx:294 |
| campo | input {id} | ContratosAditivosForm.tsx:295 | (editando \|\| form.tipo) | ContratosAditivosForm.tsx:295 |
| campo | CampoRotulado | ContratosAditivosForm.tsx:299 | (editando \|\| form.tipo) | ContratosAditivosForm.tsx:299 |
| campo | textarea {id} | ContratosAditivosForm.tsx:300 | (editando \|\| form.tipo) | ContratosAditivosForm.tsx:300 |
| botão ou clique | Botao: Cancelar este aditivo [onClick={cancelar}] | ContratosAditivosForm.tsx:328 | editando && !somenteLeitura E disabled={salvando \|\| !!porqueNaoCancela} | ContratosAditivosForm.tsx:335 |
| botão ou clique | Botao: Fechar Cancelar [onClick={aoFechar}] | ContratosAditivosForm.tsx:330 | sempre | ContratosAditivosForm.tsx:333 |
| botão ou clique | Botao: Salvando... Salvar alterações Registrar aditivo [onClick={editando ? salvarEdicao : salvarNovo}] | ContratosAditivosForm.tsx:332 | !somenteLeitura E disabled={salvando \|\| (!editando && (!!encerrado \|\| !form.tipo))} | ContratosAditivosForm.tsx:329 |

## src/ContratosAvisosTela.tsx (25)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| campo | input | ContratosAvisosTela.tsx:24 | sempre | ContratosAvisosTela.tsx:24 |
| pergunta | 'O que foi mexido ainda não foi gravado e se perde.\nFechar mesmo assim?' | ContratosAvisosTela.tsx:68 | mudou | ContratosAvisosTela.tsx:68 |
| mensagem | 'Nada mudou nos avisos.' | ContratosAvisosTela.tsx:78 | se !Object.keys(payload).length | ContratosAvisosTela.tsx:78 |
| mensagem | r.semMudanca ? 'Nada mudou nos avisos.' : 'Avisos ajustados. Valem a partir da próxima rodada (de segunda a s… | ContratosAvisosTela.tsx:83 | sempre | ContratosAvisosTela.tsx:83 |
| janela | "modal-overlay acn-lic-overlay acn-ct-ov" | ContratosAvisosTela.tsx:91 | sempre | ContratosAvisosTela.tsx:91 |
| botão ou clique | Botao: "Fechar" [onClick={pedirFechar}] | ContratosAvisosTela.tsx:95 | sempre | ContratosAvisosTela.tsx:95 |
| aviso ou selo | <Faixa tom="erro" acao={releitura === 'atualizar' ? <Botao pequeno onClick={() => { setErro(''); setReleitura… | ContratosAvisosTela.tsx:105 | erro | ContratosAvisosTela.tsx:105 |
| botão ou clique | Botao: Ler os dados de novo [onClick={() => { setErro(''); setReleitura(''); aoAtualizar(); }}] | ContratosAvisosTela.tsx:105 | erro E releitura === 'atualizar' | ContratosAvisosTela.tsx:105 |
| campo | CampoRotulado | ContratosAvisosTela.tsx:109 | sempre | ContratosAvisosTela.tsx:109 |
| campo | input "60, 30 e 7" | ContratosAvisosTela.tsx:110 | sempre | ContratosAvisosTela.tsx:110 |
| campo | CampoRotulado | ContratosAvisosTela.tsx:115 | sempre | ContratosAvisosTela.tsx:115 |
| campo | input "15 e 5" | ContratosAvisosTela.tsx:116 | sempre | ContratosAvisosTela.tsx:116 |
| campo | CampoRotulado | ContratosAvisosTela.tsx:121 | sempre | ContratosAvisosTela.tsx:121 |
| campo | input {id} | ContratosAvisosTela.tsx:122 | sempre | ContratosAvisosTela.tsx:122 |
| campo | CampoRotulado | ContratosAvisosTela.tsx:127 | sempre | ContratosAvisosTela.tsx:127 |
| campo | input {id} | ContratosAvisosTela.tsx:128 | sempre | ContratosAvisosTela.tsx:128 |
| campo | CampoRotulado | ContratosAvisosTela.tsx:134 | sempre | ContratosAvisosTela.tsx:134 |
| campo | input {id} | ContratosAvisosTela.tsx:135 | sempre | ContratosAvisosTela.tsx:135 |
| botão ou clique | Botao: Voltar aos padrões [onClick={() => { setForm(formDosAvisos(PADRAO_DOS_AVISOS)); setErro…] | ContratosAvisosTela.tsx:141 | !nosPadroes E disabled={salvando} | ContratosAvisosTela.tsx:143 |
| botão ou clique | Botao: Cancelar [onClick={pedirFechar}] | ContratosAvisosTela.tsx:143 | sempre | ContratosAvisosTela.tsx:142 |
| botão ou clique | Botao: Salvando... Salvar os avisos [onClick={salvar}] | ContratosAvisosTela.tsx:144 | disabled={salvando} | ContratosAvisosTela.tsx:141 |
| botão ou clique | Botao: Ajustar os avisos [onClick={() => setAberto(true)}] | ContratosAvisosTela.tsx:160 | config && podeAjustar | ContratosAvisosTela.tsx:160 |
| aviso ou selo | Não foi possível ler quando o sistema avisa ( ). Isso não quer dizer que os avisos estejam desligados. | ContratosAvisosTela.tsx:164 | erro | ContratosAvisosTela.tsx:164 |
| botão ou clique | Botao: Tentar de novo [onClick={recarregar}] | ContratosAvisosTela.tsx:164 | erro | ContratosAvisosTela.tsx:164 |
| aviso ou selo | Desligado | ContratosAvisosTela.tsx:172 | NÃO (erro) E NÃO (!config) E !l.ativo | ContratosAvisosTela.tsx:172 |

