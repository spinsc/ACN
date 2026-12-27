# Inventário: etapa 23, Garantia (segunda fatia)

**Só desta tela:** `GarantiaTab.tsx`, `GarantiaEtapas.tsx`, `GarantiaCustos.tsx`, `GarantiaPecas.tsx`, `GarantiaMaterialTela.tsx`, `GarantiaRelatorioTela.tsx`.
**Também usados fora:** `GarantiaProjeto.tsx` (Engenharia › Desenvolvimento mostra os atendimentos do veículo), `GarantiaModelo.ts`, `GarantiaDominio.ts` (não mudam), `SacTab.tsx` (a moldura da aba).
**Telas em que aparece:** SAC › Garantia; e sozinha, para quem tem a Garantia mas não a tela SAC (`semAcessoAoSac`). Chegam a ela: Menções (contexto `garantia`), o selo Ficha da OS, o Desenvolvimento, o link `#/sac/ficha/<código>`.

Feito sobre `origin/main` d0a6b08d, em 27/12/2026.

## src/GarantiaTab.tsx (74)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| mensagem | `Gravado, mas não foi possível avisar: ${falhas.join('; ')}.` | GarantiaTab.tsx:61 | se falhas.length |  |
| mensagem | `Não foi possível ler o atendimento antes de gravar (${error?.message \|\| 'ele não existe mais'}). Nada foi … | GarantiaTab.tsx:67 | se error \|\| !g |  |
| mensagem | r.erro | GarantiaTab.tsx:69 | se r.erro |  |
| mensagem | `Não foi possível gravar: ${erroGrava.message}` | GarantiaTab.tsx:73 | se erroGrava |  |
| mensagem | 'Não foi possível gravar: outra pessoa mexeu neste atendimento ao mesmo tempo. A tela foi atualizada; confira… | GarantiaTab.tsx:74 | se !gravadas?.length |  |
| mensagem | `Falta ou está errado: ${erros.join('; ')}.` | GarantiaTab.tsx:140 | se erros.length |  |
| mensagem | `Não foi possível abrir o atendimento: ${error.message}` | GarantiaTab.tsx:150 | se error |  |
| mensagem | `Atendimento ${data?.numero \|\| ''} aberto.` | GarantiaTab.tsx:151 | sempre |  |
| janela | "modal-overlay" | GarantiaTab.tsx:163 | sempre |  |
| campo | select "Origem da venda" | GarantiaTab.tsx:175 | sempre |  |
| campo | input "Número da nota fiscal" | GarantiaTab.tsx:180 | c.origem_tipo === 'nf' |  |
| aviso ou selo | <Selo familia="ok" ponto={false}> | GarantiaTab.tsx:183 | NÃO (c.origem_tipo === 'nf') E c.origem_ref |  |
| botão ou clique | Botao: Trocar [onClick={() => tirarOrigem(c.origem_tipo)}] | GarantiaTab.tsx:184 | NÃO (c.origem_tipo === 'nf') E c.origem_ref |  |
| campo | input {c.origem_tipo === 'op' ? 'Digite o número da OP…' : 'Digite o número da OS…'} | GarantiaTab.tsx:186 | NÃO (c.origem_tipo === 'nf') E NÃO (c.origem_ref) |  |
| botão ou clique | ItemDeLista: op — — [onClick={() => escolherOrigem(o)}] | GarantiaTab.tsx:191 | NÃO (c.origem_tipo === 'nf') E NÃO (c.origem_ref) E resultados.length > 0 |  |
| campo | input "Cliente" | GarantiaTab.tsx:209 | sempre |  |
| campo | CampoTelefone "(51) 98644-0747 ou e-mail" | GarantiaTab.tsx:211 | sempre |  |
| campo | SelectVeiculo | GarantiaTab.tsx:218 | sempre |  |
| campo | input "ABC1D23" | GarantiaTab.tsx:223 | sempre |  |
| campo | input "17 caracteres" | GarantiaTab.tsx:225 | sempre |  |
| campo | input "Data da ocorrência" | GarantiaTab.tsx:233 | sempre |  |
| campo | textarea "O que o cliente relata: o que acontece, quando começou, o que já foi tentado" | GarantiaTab.tsx:235 | sempre |  |
| campo | select "Responsável pelo atendimento" | GarantiaTab.tsx:241 | sempre |  |
| campo | ParticipantesPicker {c.copiados} | GarantiaTab.tsx:247 | sempre |  |
| botão ou clique | Botao: Cancelar [onClick={onFechar}] | GarantiaTab.tsx:251 | disabled={salvando} |  |
| botão ou clique | Botao: Gravando… Salvar alterações Abrir atendimento [onClick={gravar}] | GarantiaTab.tsx:252 | disabled={salvando} |  |
| janela | "modal-overlay" | GarantiaTab.tsx:288 | sempre |  |
| aviso ou selo | <Selo familia="neutro" ponto={false}> | GarantiaTab.tsx:293 | g.situacao === 'aberto' |  |
| aviso ou selo | <Selo familia={FAMILIA_SITUACAO[g.situacao]}> | GarantiaTab.tsx:294 | sempre |  |
| botão ou clique | Botao: "Copiar o link desta ficha" [onClick={() => copiarLinkDoRegistroComAviso('sac', 'ficha', g.id, '…] | GarantiaTab.tsx:295 | sempre |  |
| link e endereço | copiarLinkDoRegistroComAviso('sac', 'ficha', g.id, 'da ficha') | GarantiaTab.tsx:295 | sempre |  |
| aviso ou selo | Atendimento encerrado por — em . | GarantiaTab.tsx:299 | g.situacao === 'encerrado' |  |
| aviso ou selo | Atendimento parado: sem nenhum movimento na ficha há dias (último: ). O relatório semanal cobra a partir de d… | GarantiaTab.tsx:300 | estaParada(g, hoje) |  |
| aviso ou selo | Próximo passo: . | GarantiaTab.tsx:302 | passo |  |
| botão ou clique | Botao: Ir para a seção [onClick={() => irParaSecao(passo.secao!)}] | GarantiaTab.tsx:302 | passo E passo.secao |  |
| link e endereço | irParaSecao(passo.secao!) | GarantiaTab.tsx:302 | passo E passo.secao |  |
| aviso ou selo | Atendimento cancelado. Motivo: — . Nada foi apagado; quem abriu, o responsável ou a gerência pode reabrir. | GarantiaTab.tsx:306 | g.situacao === 'cancelado' |  |
| botão ou clique | Botao: Editar [onClick={onEditar}] | GarantiaTab.tsx:332 | mexe && g.situacao === 'aberto' E disabled={ocupado} |  |
| botão ou clique | Botao: Cancelar atendimento [onClick={async () => { const m = await pedirTexto('Motivo do cancel…] | GarantiaTab.tsx:333 | mexe && g.situacao === 'aberto' E disabled={ocupado} |  |
| pergunta | 'Motivo do cancelamento (fica no histórico; nada é apagado):' | GarantiaTab.tsx:334 | mexe && g.situacao === 'aberto' |  |
| pergunta | `Cancelar o atendimento ${g.numero}?` | GarantiaTab.tsx:336 | mexe && g.situacao === 'aberto' |  |
| botão ou clique | Botao: Encerrar atendimento [onClick={async () => { const t = await pedirTexto('Texto de fechame…] | GarantiaTab.tsx:342 | conduz && g.situacao === 'aberto' E disabled={ocupado \|\| falta.length > 0} |  |
| pergunta | 'Texto de fechamento (o que foi feito e como o atendimento terminou):' | GarantiaTab.tsx:343 | conduz && g.situacao === 'aberto' |  |
| pergunta | `Encerrar o atendimento ${g.numero}? Depois de encerrado ele não recebe mais registros (dá para reabrir).` | GarantiaTab.tsx:345 | conduz && g.situacao === 'aberto' |  |
| botão ou clique | Botao: Reabrir [onClick={async () => { if (!await confirmar(`Reabrir o atendimento …] | GarantiaTab.tsx:349 | (g.situacao === 'cancelado' ? mexe : g.situacao === 'encerrado' && conduz) E disabled={ocupado} |  |
| pergunta | `Reabrir o atendimento ${g.numero}?` | GarantiaTab.tsx:350 | (g.situacao === 'cancelado' ? mexe : g.situacao === 'encerrado' && conduz) |  |
| botão ou clique | Botao: Fechar [onClick={onFechar}] | GarantiaTab.tsx:353 | sempre |  |
| chega de fora | pend = (window).__acnDeepLink | GarantiaTab.tsx:387 | sempre |  |
| chega de fora | (window).__acnDeepLink = null | GarantiaTab.tsx:389 | sempre |  |
| chega de fora | 'acn:abrir-registro' | GarantiaTab.tsx:393 | sempre |  |
| link e endereço | useRegistroNoEndereco({ tela: 'sac', tipo: 'ficha', rotulo: 'a ficha de garantia', aberto: detalhe ? String(d… | GarantiaTab.tsx:410 | sempre |  |
| botão ou clique | Botao: Relatório semanal [onClick={() => setRelatorio(true)}] | GarantiaTab.tsx:427 | podeVerRelatorioGarantia(currentUser) E disabled={!lista} |  |
| botão ou clique | Botao: Novo atendimento [onClick={() => setJanela({ modo: 'novo' })}] | GarantiaTab.tsx:428 | abre |  |
| aba ou filtro | Chips {[ { id: 'aberto', rotulo: 'Abertos', contagem: lista ? conta('aberto') : null }, { id: 'encerrado', ro… | GarantiaTab.tsx:432 | sempre |  |
| aba ou filtro | Chips {[{ id: 'parados', rotulo: 'Mais parados primeiro' }, { id: 'recentes', rotulo: 'Mais recentes' }]} | GarantiaTab.tsx:438 | sempre |  |
| campo | input "Buscar por número, cliente, placa, OP…" | GarantiaTab.tsx:441 | sempre |  |
| aviso ou selo | Não foi possível ler os atendimentos ( ). Isso não quer dizer que não existam atendimentos. | GarantiaTab.tsx:447 | erro |  |
| botão ou clique | Botao: Tentar de novo [onClick={carregar}] | GarantiaTab.tsx:447 | erro |  |
| coluna | Número | GarantiaTab.tsx:463 | NÃO (lista === null && !erro) E NÃO (lista === null) E NÃO (filtradas.length === 0) |  |
| coluna | Cliente | GarantiaTab.tsx:463 | NÃO (lista === null && !erro) E NÃO (lista === null) E NÃO (filtradas.length === 0) |  |
| coluna | Veículo | GarantiaTab.tsx:463 | NÃO (lista === null && !erro) E NÃO (lista === null) E NÃO (filtradas.length === 0) |  |
| coluna | Placa / chassi | GarantiaTab.tsx:463 | NÃO (lista === null && !erro) E NÃO (lista === null) E NÃO (filtradas.length === 0) |  |
| coluna | Origem | GarantiaTab.tsx:463 | NÃO (lista === null && !erro) E NÃO (lista === null) E NÃO (filtradas.length === 0) |  |
| coluna | Falha | GarantiaTab.tsx:463 | NÃO (lista === null && !erro) E NÃO (lista === null) E NÃO (filtradas.length === 0) |  |
| coluna | Ocorrência | GarantiaTab.tsx:463 | NÃO (lista === null && !erro) E NÃO (lista === null) E NÃO (filtradas.length === 0) |  |
| coluna | Responsável | GarantiaTab.tsx:463 | NÃO (lista === null && !erro) E NÃO (lista === null) E NÃO (filtradas.length === 0) |  |
| coluna | Etapa e próximo passo | GarantiaTab.tsx:463 | NÃO (lista === null && !erro) E NÃO (lista === null) E NÃO (filtradas.length === 0) |  |
| coluna | Situação | GarantiaTab.tsx:463 | NÃO (lista === null && !erro) E NÃO (lista === null) E NÃO (filtradas.length === 0) |  |
| botão ou clique | tr: : aberto Próximo: — Parado há d [onClick={() => setDetalheId(g.id)} onKeyDown={e => { if (e.key === 'Ente… | GarantiaTab.tsx:466 | NÃO (lista === null && !erro) E NÃO (lista === null) E NÃO (filtradas.length === 0) |  |
| aviso ou selo | Parado há d | GarantiaTab.tsx:476 | NÃO (lista === null && !erro) E NÃO (lista === null) E NÃO (filtradas.length === 0) E estaParada(g, hojeISO()) |  |
| aviso ou selo | <Selo familia={FAMILIA_SITUACAO[g.situacao]}> | GarantiaTab.tsx:477 | NÃO (lista === null && !erro) E NÃO (lista === null) E NÃO (filtradas.length === 0) |  |
| janela ou peça | DetalheGarantia: [onFechar={() => setDetalheId(null)}] | GarantiaTab.tsx:487 | detalhe && !janela |  |
| janela ou peça | GarantiaRelatorioTela: [onFechar={() => setRelatorio(false)}] | GarantiaTab.tsx:489 | relatorio |  |
| janela ou peça | JanelaGarantia: [onFechar={() => setJanela(null)}] | GarantiaTab.tsx:491 | janela |  |

## src/GarantiaEtapas.tsx (52)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| aviso ou selo | <Selo familia={a.cobertura === 'dentro' ? 'ok' : a.cobertura === 'fora' ? 'erro' : 'atencao'} ponto={false}> | GarantiaEtapas.tsx:94 | a |  |
| aviso ou selo | Falta avaliar | GarantiaEtapas.tsx:94 | NÃO (a) |  |
| campo | textarea "O que foi encontrado, a causa provável e o que precisa ser feito" | GarantiaEtapas.tsx:106 | editando |  |
| campo | select "Cobertura" | GarantiaEtapas.tsx:108 | editando |  |
| botão ou clique | Botao: Registrar avaliação [onClick={salvar}] | GarantiaEtapas.tsx:113 | editando E disabled={ocupado} |  |
| botão ou clique | Botao: Cancelar [onClick={() => setEditando(false)}] | GarantiaEtapas.tsx:114 | editando |  |
| botão ou clique | Botao: Refazer a avaliação Registrar avaliação [onClick={() => { setParecer(a?.parecer \\|\\| ''); setCobertu… | GarantiaEtapas.tsx:118 | conduz && !editando E disabled={ocupado} |  |
| aviso ou selo | Não registrado | GarantiaEtapas.tsx:137 | !f |  |
| aviso ou selo | Não se aplica | GarantiaEtapas.tsx:138 | NÃO (!f) E f.modo === 'dispensa' |  |
| aviso ou selo | <Selo familia={f.decisao === 'cobre' ? 'ok' : f.decisao === 'parcial' ? 'atencao' : 'erro'} ponto={false}> | GarantiaEtapas.tsx:139 | NÃO (!f) E NÃO (f.modo === 'dispensa') E fornecedorLiberado(g) |  |
| aviso ou selo | Resposta atrasada há dia s | GarantiaEtapas.tsx:140 | NÃO (!f) E NÃO (f.modo === 'dispensa') E NÃO (fornecedorLiberado(g)) E atraso > 0 |  |
| aviso ou selo | Aguardando resposta | GarantiaEtapas.tsx:140 | NÃO (!f) E NÃO (f.modo === 'dispensa') E NÃO (fornecedorLiberado(g)) E NÃO (atraso > 0) |  |
| campo | select "Modo da consulta" | GarantiaEtapas.tsx:156 | editando |  |
| campo | textarea "Por que não se aplica" | GarantiaEtapas.tsx:162 | editando E c.modo === 'dispensa' |  |
| campo | input "Fornecedor" | GarantiaEtapas.tsx:165 | editando E NÃO (c.modo === 'dispensa') |  |
| campo | input "Protocolo" | GarantiaEtapas.tsx:166 | editando E NÃO (c.modo === 'dispensa') |  |
| campo | input "Data da consulta" | GarantiaEtapas.tsx:167 | editando E NÃO (c.modo === 'dispensa') |  |
| campo | input "Prazo de resposta" | GarantiaEtapas.tsx:168 | editando E NÃO (c.modo === 'dispensa') |  |
| campo | textarea "Resposta do fornecedor" | GarantiaEtapas.tsx:171 | editando E NÃO (c.modo === 'dispensa') |  |
| campo | select "Decisão do fornecedor" | GarantiaEtapas.tsx:175 | editando E NÃO (c.modo === 'dispensa') E c.resposta.trim() |  |
| campo | input "Data da resposta" | GarantiaEtapas.tsx:179 | editando E NÃO (c.modo === 'dispensa') E c.resposta.trim() |  |
| botão ou clique | Botao: Registrar [onClick={salvar}] | GarantiaEtapas.tsx:184 | editando E disabled={ocupado} |  |
| botão ou clique | Botao: Cancelar [onClick={() => setEditando(false)}] | GarantiaEtapas.tsx:185 | editando |  |
| botão ou clique | Botao: Registrar consulta ao fornecedor consulta Registrar a resposta Alterar o registro [onClick={abrir}] | GarantiaEtapas.tsx:189 | conduz && g.avaliacao && !editando E disabled={ocupado} |  |
| mensagem | 'O custo do terceiro não parece um valor em reais. Escreva, por exemplo, 350,00.' | GarantiaEtapas.tsx:209 | se tipo === 'terceiro' && v.invalido |  |
| aviso ou selo | propria Equipe própria Terceiro | GarantiaEtapas.tsx:214 | e |  |
| aviso ou selo | Não definido | GarantiaEtapas.tsx:214 | NÃO (e) |  |
| campo | select "Quem executa" | GarantiaEtapas.tsx:222 | editando |  |
| botão ou clique | Botao: {`Tirar ${t.nome}`} [onClick={() => setTecnicos(l => l.filter((_, k) => k !== i))}] | GarantiaEtapas.tsx:230 | editando E tipo === 'propria' E tecnicos.length > 0 |  |
| campo | ColaboradorSelect "Escolha o técnico" | GarantiaEtapas.tsx:232 | editando E tipo === 'propria' |  |
| botão ou clique | Botao: Adicionar técnico [onClick={() => { if (novo && !tecnicos.some(t => t.nome === novo)) …] | GarantiaEtapas.tsx:233 | editando E tipo === 'propria' E disabled={!novo} |  |
| campo | input "Terceiro" | GarantiaEtapas.tsx:238 | editando E NÃO (tipo === 'propria') |  |
| campo | CampoMoeda "opcional por enquanto" | GarantiaEtapas.tsx:239 | editando E NÃO (tipo === 'propria') |  |
| botão ou clique | Botao: Registrar [onClick={salvar}] | GarantiaEtapas.tsx:243 | editando E disabled={ocupado} |  |
| botão ou clique | Botao: Cancelar [onClick={() => setEditando(false)}] | GarantiaEtapas.tsx:244 | editando |  |
| botão ou clique | Botao: Alterar Definir quem executa [onClick={abrir}] | GarantiaEtapas.tsx:248 | conduz && g.avaliacao && !editando E disabled={ocupado} |  |
| mensagem | `Não foi possível registrar o pedido na ficha, mas ele JÁ FOI aberto no Compras: ${r.numero_pedido}. Não abra… | GarantiaEtapas.tsx:266 | se !x |  |
| aviso ou selo | pedido s | GarantiaEtapas.tsx:269 | pedidos.length |  |
| botão ou clique | Botao: Pedir peça ao Compras [onClick={() => setAbrindo(true)}] | GarantiaEtapas.tsx:274 | conduz E disabled={!trava.ok \|\| ocupado} |  |
| janela ou peça | ModalSolicitarCompra: [onClose={() => setAbrindo(false)}] | GarantiaEtapas.tsx:279 | abrindo |  |
| aviso ou selo | … | GarantiaEtapas.tsx:311 | sempre |  |
| aviso ou selo | Não foi possível ler as OS desta garantia ( ). | GarantiaEtapas.tsx:312 | erro |  |
| botão ou clique | Botao: Gerar OS de execução [onClick={() => onGerarOS(g)}] | GarantiaEtapas.tsx:323 | g.situacao === 'aberto' && onGerarOS E pode.ok |  |
| aviso ou selo | … | GarantiaEtapas.tsx:338 | sempre |  |
| aviso ou selo | Não foi possível ler as OPs de garantia desta ficha ( ). | GarantiaEtapas.tsx:339 | material?.erro |  |
| botão ou clique | Botao: Tentar de novo [onClick={material.recarregar}] | GarantiaEtapas.tsx:339 | material?.erro |  |
| botão ou clique | Botao: Abrir a OP [onClick={() => abrirOpPeloEndereco(o.opl)}] | GarantiaEtapas.tsx:346 | ops.length > 0 |  |
| link e endereço | abrirOpPeloEndereco(o.opl) | GarantiaEtapas.tsx:346 | ops.length > 0 |  |
| botão ou clique | Botao: Enviar material ao cliente [onClick={() => setAbrindo(true)}] | GarantiaEtapas.tsx:353 | g.situacao === 'aberto' E pode.ok E disabled={ocupado} |  |
| janela ou peça | ModalEnviarMaterial: [onFechar={() => setAbrindo(false)}] | GarantiaEtapas.tsx:356 | abrindo |  |
| aviso ou selo | Atendimento fora da garantia: para definir quem executa e pedir peça falta e . | GarantiaEtapas.tsx:368 | g.situacao === 'aberto' && fora.bloqueado |  |
| aviso ou selo | A cobertura ainda está a confirmar. Se ficar fora da garantia, será preciso o alinhamento com o cliente e a a… | GarantiaEtapas.tsx:369 | g.situacao === 'aberto' && g.avaliacao?.cobertura === 'a_confirmar' |  |

## src/GarantiaCustos.tsx (52)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| mensagem | `Na linha ${n + 1} o valor não parece um número em reais. Escreva, por exemplo, 350,00.` | GarantiaCustos.tsx:47 | se p.invalido \|\| ng.invalido |  |
| aviso ou selo | Considerado | GarantiaCustos.tsx:56 | linhas.length |  |
| aviso ou selo | Sem custos | GarantiaCustos.tsx:56 | NÃO (linhas.length) |  |
| coluna | Tipo | GarantiaCustos.tsx:61 | linhas.length > 0 && !editando |  |
| coluna | Descrição | GarantiaCustos.tsx:61 | linhas.length > 0 && !editando |  |
| coluna | Previsto | GarantiaCustos.tsx:61 | linhas.length > 0 && !editando |  |
| coluna | Negociado | GarantiaCustos.tsx:61 | linhas.length > 0 && !editando |  |
| coluna | Quem paga | GarantiaCustos.tsx:61 | linhas.length > 0 && !editando |  |
| coluna | Aprovado | GarantiaCustos.tsx:61 | linhas.length > 0 && !editando |  |
| aviso ou selo | <Selo familia="ok" ponto={false}> | GarantiaCustos.tsx:68 | linhas.length > 0 && !editando E l.aprovado |  |
| aviso ou selo | Não | GarantiaCustos.tsx:68 | linhas.length > 0 && !editando E NÃO (l.aprovado) |  |
| campo | select {`Tipo do custo ${n + 1}`} | GarantiaCustos.tsx:86 | editando |  |
| campo | input "Descrição (opcional)" | GarantiaCustos.tsx:89 | editando |  |
| botão ou clique | BotaoTirar: {`Tirar custo ${n + 1}`} [onClick={() => setRascunho(r => r.filter((_, i) => i !== n))}] | GarantiaCustos.tsx:90 | editando |  |
| campo | CampoMoeda "Previsto R$ *" | GarantiaCustos.tsx:93 | editando |  |
| campo | CampoMoeda "Negociado R$" | GarantiaCustos.tsx:94 | editando |  |
| campo | input "Quem negociou" | GarantiaCustos.tsx:95 | editando |  |
| campo | select {`Quem paga ${n + 1}`} | GarantiaCustos.tsx:98 | editando |  |
| campo | input {`Custo ${n + 1} aprovado`} | GarantiaCustos.tsx:101 | editando |  |
| botão ou clique | Botao: Adicionar custo [onClick={() => setRascunho(r => [...r, { id: '', tipo: 'diagnostico…] | GarantiaCustos.tsx:105 | editando |  |
| botão ou clique | Botao: Salvar quadro de custos [onClick={salvar}] | GarantiaCustos.tsx:107 | editando E disabled={ocupado} |  |
| botão ou clique | Botao: Cancelar [onClick={() => setEditando(false)}] | GarantiaCustos.tsx:108 | editando |  |
| botão ou clique | Botao: Editar o quadro Lançar custos [onClick={abrir}] | GarantiaCustos.tsx:114 | conduz && !editando E disabled={ocupado} |  |
| botão ou clique | Botao: Lançar o custo do terceiro ( ) [onClick={() => executar((x: FichaG, agora: string) => lancarCustoDo…] | GarantiaCustos.tsx:115 | conduz && !editando E podeLancar E disabled={ocupado} |  |
| aviso ou selo | <Selo familia={atual.aceitou === 'sim' ? 'ok' : atual.aceitou === 'nao' ? 'erro' : 'atencao'} ponto={false}> | GarantiaCustos.tsx:133 | atual |  |
| aviso ou selo | Obrigatório (fora da garantia) Não registrado | GarantiaCustos.tsx:133 | NÃO (atual) |  |
| aviso ou selo | <Selo familia={a.aceitou === 'sim' ? 'ok' : a.aceitou === 'nao' ? 'erro' : 'atencao'} ponto={false}> | GarantiaCustos.tsx:137 | sempre |  |
| campo | input "Com quem falou" | GarantiaCustos.tsx:146 | editando |  |
| campo | input "Dia da conversa" | GarantiaCustos.tsx:147 | editando |  |
| campo | select "Canal da conversa" | GarantiaCustos.tsx:149 | editando |  |
| campo | select "Aceite do cliente" | GarantiaCustos.tsx:151 | editando |  |
| campo | textarea "O que ficou combinado" | GarantiaCustos.tsx:154 | editando |  |
| botão ou clique | Botao: Registrar alinhamento [onClick={salvar}] | GarantiaCustos.tsx:156 | editando E disabled={ocupado} |  |
| botão ou clique | Botao: Cancelar [onClick={() => setEditando(false)}] | GarantiaCustos.tsx:157 | editando |  |
| botão ou clique | Botao: Registrar alinhamento [onClick={abrir}] | GarantiaCustos.tsx:161 | conduz && !editando E disabled={ocupado} |  |
| mensagem | 'O valor não parece um número em reais. Escreva, por exemplo, 530,00.' | GarantiaCustos.tsx:179 | se v.invalido |  |
| aviso ou selo | Aprovada | GarantiaCustos.tsx:186 | aprovada |  |
| aviso ou selo | Esperando a direção | GarantiaCustos.tsx:186 | NÃO (aprovada) E pendente |  |
| aviso ou selo | Obrigatória (fora da garantia) Não pedida | GarantiaCustos.tsx:186 | NÃO (aprovada) E NÃO (pendente) |  |
| aviso ou selo | <Selo familia={FAM[a.status]} ponto={false}> | GarantiaCustos.tsx:190 | sempre |  |
| botão ou clique | Botao: Aprovar [onClick={async () => { if (!await confirmar(`Autorizar ${TIPOS_AUTO…] | GarantiaCustos.tsx:197 | a.status === 'pedida' && direcao E disabled={ocupado} |  |
| pergunta | `Autorizar ${TIPOS_AUTORIZACAO[a.tipo].toLowerCase()} de ${brl(a.valor)}?` | GarantiaCustos.tsx:198 | a.status === 'pedida' && direcao |  |
| botão ou clique | Botao: Negar [onClick={async () => { const t = await pedirTexto('Por que a autori…] | GarantiaCustos.tsx:201 | a.status === 'pedida' && direcao E disabled={ocupado} |  |
| pergunta | 'Por que a autorização foi negada? (fica registrado)' | GarantiaCustos.tsx:202 | a.status === 'pedida' && direcao |  |
| botão ou clique | Botao: Cancelar o pedido [onClick={async () => { const t = await pedirTexto('Motivo do cancel…] | GarantiaCustos.tsx:209 | a.status === 'pedida' && (podeConduzirGarantia(g, currentUser) \|\| a.pedida_por === currentUser?.nome) && g.situacao === 'aberto' E disabled={ocupado} |  |
| pergunta | 'Motivo do cancelamento deste pedido:' | GarantiaCustos.tsx:210 | a.status === 'pedida' && (podeConduzirGarantia(g, currentUser) \|\| a.pedida_por === currentUser?.nome) && g.situacao === 'aberto' |  |
| campo | select "Tipo de autorização" | GarantiaCustos.tsx:221 | editando |  |
| campo | CampoMoeda "Valor da autorização" | GarantiaCustos.tsx:223 | editando |  |
| campo | textarea "Motivo da autorização" | GarantiaCustos.tsx:227 | editando |  |
| botão ou clique | Botao: Pedir à direção [onClick={salvar}] | GarantiaCustos.tsx:229 | editando E disabled={ocupado} |  |
| botão ou clique | Botao: Cancelar [onClick={() => setEditando(false)}] | GarantiaCustos.tsx:230 | editando |  |
| botão ou clique | Botao: Pedir autorização à direção [onClick={abrir}] | GarantiaCustos.tsx:234 | conduz && !editando && !pendente E disabled={ocupado} |  |

## src/GarantiaPecas.tsx (35)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| aviso ou selo | Sem peças | GarantiaPecas.tsx:52 | pecas.length === 0 |  |
| aviso ou selo | ainda não voltou voltaram | GarantiaPecas.tsx:52 | NÃO (pecas.length === 0) E pendentes.length |  |
| aviso ou selo | Todas resolvidas | GarantiaPecas.tsx:52 | NÃO (pecas.length === 0) E NÃO (pendentes.length) |  |
| aviso ou selo | <Selo familia={FAMILIA_PECA[sit]} ponto={false}> | GarantiaPecas.tsx:59 | sempre |  |
| campo | select "Nova situação da peça" | GarantiaPecas.tsx:71 | movendo === p.id |  |
| campo | input "Data do movimento" | GarantiaPecas.tsx:75 | movendo === p.id |  |
| campo | input "código ou transportadora" | GarantiaPecas.tsx:77 | movendo === p.id |  |
| campo | input "Observação do movimento" | GarantiaPecas.tsx:79 | movendo === p.id |  |
| botão ou clique | Botao: Registrar movimento [onClick={() => salvarMov(p)}] | GarantiaPecas.tsx:82 | movendo === p.id E disabled={ocupado} |  |
| botão ou clique | Botao: Cancelar [onClick={() => setMovendo(null)}] | GarantiaPecas.tsx:83 | movendo === p.id |  |
| botão ou clique | Botao: Registrar movimento [onClick={() => abrirMov(p)}] | GarantiaPecas.tsx:89 | conduz && movendo !== p.id E seguintes.length > 0 E disabled={ocupado} |  |
| botão ou clique | Botao: Desfazer o último movimento [onClick={async () => { const m = await pedirTexto('Por que desfazer…] | GarantiaPecas.tsx:90 | conduz && movendo !== p.id E p.movimentos.length > 1 E disabled={ocupado} |  |
| pergunta | 'Por que desfazer o último movimento desta peça? (fica no histórico)' | GarantiaPecas.tsx:91 | conduz && movendo !== p.id E p.movimentos.length > 1 |  |
| botão ou clique | Botao: Tirar a peça [onClick={async () => { if (!await confirmar(`Tirar "${p.descricao}"…] | GarantiaPecas.tsx:95 | conduz && movendo !== p.id E p.movimentos.length === 1 E disabled={ocupado} |  |
| pergunta | `Tirar "${p.descricao}" da ficha? (só é possível porque ela ainda não teve movimento)` | GarantiaPecas.tsx:96 | conduz && movendo !== p.id E p.movimentos.length === 1 |  |
| campo | input "Ex: fonte 12V da barra" | GarantiaPecas.tsx:107 | adicionando |  |
| campo | input "Quantidade da peça" | GarantiaPecas.tsx:108 | adicionando |  |
| campo | input "Número de série da peça" | GarantiaPecas.tsx:109 | adicionando |  |
| botão ou clique | Botao: Cadastrar peça [onClick={salvarNova}] | GarantiaPecas.tsx:112 | adicionando E disabled={ocupado} |  |
| botão ou clique | Botao: Cancelar [onClick={() => setAdicionando(false)}] | GarantiaPecas.tsx:113 | adicionando |  |
| botão ou clique | Botao: Cadastrar peça em garantia [onClick={() => { setNova({ descricao: '', quantidade: '1', numero_s…] | GarantiaPecas.tsx:117 | conduz && !adicionando E disabled={ocupado} |  |
| mensagem | `No apontamento ${n + 1} as horas não parecem um número. Escreva, por exemplo, 2,5.` | GarantiaPecas.tsx:135 | se h.invalido |  |
| aviso ou selo | . , h | GarantiaPecas.tsx:142 | lista.length |  |
| aviso ou selo | Sem apontamentos | GarantiaPecas.tsx:142 | NÃO (lista.length) |  |
| campo | input {`Dia do apontamento ${n + 1}`} | GarantiaPecas.tsx:162 | editando |  |
| campo | ColaboradorSelect "Técnico" | GarantiaPecas.tsx:163 | editando |  |
| campo | input "Horas *" | GarantiaPecas.tsx:164 | editando |  |
| botão ou clique | BotaoTirar: {`Tirar apontamento ${n + 1}`} [onClick={() => setRascunho(r => r.filter((_, i) => i !== n))}] | GarantiaPecas.tsx:165 | editando |  |
| campo | textarea "Falha encontrada *" | GarantiaPecas.tsx:167 | editando |  |
| campo | textarea "Solução adotada (pode ficar para depois)" | GarantiaPecas.tsx:168 | editando |  |
| campo | input "Peças aplicadas (opcional)" | GarantiaPecas.tsx:169 | editando |  |
| botão ou clique | Botao: Adicionar apontamento [onClick={() => setRascunho(r => [...r, { id: '', data: hojeISO(), t…] | GarantiaPecas.tsx:172 | editando |  |
| botão ou clique | Botao: Salvar apontamentos [onClick={salvar}] | GarantiaPecas.tsx:174 | editando E disabled={ocupado} |  |
| botão ou clique | Botao: Cancelar [onClick={() => setEditando(false)}] | GarantiaPecas.tsx:175 | editando |  |
| botão ou clique | Botao: Editar os apontamentos Registrar apontamento [onClick={abrir}] | GarantiaPecas.tsx:179 | conduz && !editando E disabled={ocupado} |  |

## src/GarantiaMaterialTela.tsx (24)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| pergunta | `Gerar a OP de garantia ${numero}, com ${itens} ${itens === 1 ? 'item' : 'itens'}?\n\nEla vai direto para a f… | GarantiaMaterialTela.tsx:118 | sempre |  |
| mensagem | `A OP de garantia ${op.opl} foi criada e já está na fila do Almoxarifado, mas ${avisos.join('; e ')}.` | GarantiaMaterialTela.tsx:132 | se avisos.length |  |
| mensagem | `OP de garantia ${op.opl} criada: já está na fila do Almoxarifado, com o selo GARANTIA.` | GarantiaMaterialTela.tsx:133 | sempre |  |
| janela | "modal-overlay" | GarantiaMaterialTela.tsx:142 | sempre |  |
| aviso ou selo | Esta janela gera uma OP de garantia (valor zero, sem cobrança). Ela nasce na fila do Almoxarifado , sem passa… | GarantiaMaterialTela.tsx:148 | sempre |  |
| aviso ou selo | <Faixa tom="erro" acao={<Botao pequeno onClick={() => setTentativa(t => t + 1)}>Tentar de novo</Botao>}> | GarantiaMaterialTela.tsx:153 | erroLeitura |  |
| botão ou clique | Botao: Tentar de novo [onClick={() => setTentativa(t => t + 1)}] | GarantiaMaterialTela.tsx:153 | erroLeitura |  |
| campo | input "Ex.: A1562.2610-G0002" | GarantiaMaterialTela.tsx:158 | form |  |
| campo | BomEditor | GarantiaMaterialTela.tsx:166 | form |  |
| campo | input "gm-dest" | GarantiaMaterialTela.tsx:171 | form |  |
| campo | input "000.000.000-00" | GarantiaMaterialTela.tsx:173 | form |  |
| campo | CampoTelefone "Telefone de quem recebe" | GarantiaMaterialTela.tsx:175 | form |  |
| campo | CampoCep | GarantiaMaterialTela.tsx:177 | form |  |
| campo | input "gm-cidade" | GarantiaMaterialTela.tsx:182 | form |  |
| campo | select "gm-uf" | GarantiaMaterialTela.tsx:184 | form |  |
| campo | input "gm-rua" | GarantiaMaterialTela.tsx:189 | form |  |
| campo | input "gm-num" | GarantiaMaterialTela.tsx:191 | form |  |
| campo | input "gm-bairro" | GarantiaMaterialTela.tsx:193 | form |  |
| campo | input 'Se não houver, escreva "sem complemento"' | GarantiaMaterialTela.tsx:195 | form |  |
| campo | input "gm-prazo" | GarantiaMaterialTela.tsx:197 | form |  |
| campo | textarea "Ex.: as peças que a Flash mandou estão na prateleira da garantia" | GarantiaMaterialTela.tsx:200 | form |  |
| aviso ou selo | <Faixa tom="erro"> | GarantiaMaterialTela.tsx:202 | form E erro |  |
| botão ou clique | Botao: Cancelar [onClick={onFechar}] | GarantiaMaterialTela.tsx:206 | disabled={salvando} |  |
| botão ou clique | Botao: Gerando… Gerar OP de garantia [onClick={gerar}] | GarantiaMaterialTela.tsx:207 | disabled={!form \|\| salvando} |  |

## src/GarantiaRelatorioTela.tsx (9)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| mensagem | `Não foi possível gerar o PDF (${e?.message \|\| e}).` | GarantiaRelatorioTela.tsx:26 | sempre |  |
| janela | "modal-overlay" | GarantiaRelatorioTela.tsx:31 | sempre |  |
| botão ou clique | Botao: Semana anterior [onClick={() => setDia(somarDias(inicio, -7))}] | GarantiaRelatorioTela.tsx:36 | sempre |  |
| botão ou clique | Botao: Semana seguinte [onClick={() => setDia(somarDias(inicio, 7))}] | GarantiaRelatorioTela.tsx:38 | sempre |  |
| botão ou clique | Botao: Esta semana [onClick={() => setDia(hoje)}] | GarantiaRelatorioTela.tsx:39 | disabled={semanaDe(hoje).inicio === inicio} |  |
| campo | input "Escolher um dia da semana" | GarantiaRelatorioTela.tsx:40 | sempre |  |
| coluna | (sem texto) | GarantiaRelatorioTela.tsx:60 | NÃO (s.body.length === 0) |  |
| botão ou clique | Botao: Gerando… Baixar PDF [onClick={baixar}] | GarantiaRelatorioTela.tsx:74 | disabled={gerando} |  |
| botão ou clique | Botao: Fechar [onClick={onFechar}] | GarantiaRelatorioTela.tsx:75 | sempre |  |

## src/GarantiaProjeto.tsx (16)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| chega de fora | (window).__acnDeepLink = deepLink | GarantiaProjeto.tsx:28 | se deepLink |  |
| campo | textarea {ph} | GarantiaProjeto.tsx:47 | sempre |  |
| botão ou clique | Botao: Pedir a mudança à Engenharia [onClick={() => onEnviar(x)}] | GarantiaProjeto.tsx:56 | disabled={ocupado} |  |
| botão ou clique | Botao: Cancelar [onClick={onCancelar}] | GarantiaProjeto.tsx:57 | sempre |  |
| mensagem | `O pedido de mudança ${numero} FOI aberto no projeto "${projeto.titulo}", mas não foi possível registrá-lo no… | GarantiaProjeto.tsx:85 | se !x |  |
| aviso ou selo | Não foi possível ler os projetos do Desenvolvimento ( ). | GarantiaProjeto.tsx:91 | estado.erro |  |
| aviso ou selo | <Selo familia="info" ponto={false}> | GarantiaProjeto.tsx:102 | sempre |  |
| aviso ou selo | Rev | GarantiaProjeto.tsx:103 | p.rev |  |
| aviso ou selo | Liberado para a Produção Em desenvolvimento | GarantiaProjeto.tsx:104 | sempre |  |
| aviso ou selo | Pausado | GarantiaProjeto.tsx:105 | p.situacao === 'pausada' |  |
| aviso ou selo | Mudança em andamento | GarantiaProjeto.tsx:106 | p.mudancaEmAndamento |  |
| botão ou clique | Botao: Abrir o projeto [onClick={() => irPara('engenharia', undefined, { contexto: 'desenvo…] | GarantiaProjeto.tsx:117 | sempre |  |
| botão ou clique | Botao: Pedir mudança no projeto [onClick={() => setPedindoPara(p.id)}] | GarantiaProjeto.tsx:119 | pode && pedindoPara !== p.id E disabled={!pode.ok \|\| ocupado \|\| gravando} |  |
| aviso ou selo | Não foi possível ler os atendimentos de garantia ( ). | GarantiaProjeto.tsx:146 | estado.erro |  |
| aviso ou selo | <Selo familia={g.situacao === 'aberto' ? 'info' : 'ok'} ponto={false}> | GarantiaProjeto.tsx:151 | sempre |  |
| botão ou clique | Botao: Abrir o atendimento [onClick={() => irPara('sac', { nome: 'acn:abrir-registro', detalhe:…] | GarantiaProjeto.tsx:154 | sempre |  |

