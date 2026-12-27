# Inventário: etapa 23, Garantia (segunda fatia)

**Só desta tela:** `GarantiaTab.tsx`, `GarantiaEtapas.tsx`, `GarantiaCustos.tsx`, `GarantiaPecas.tsx`, `GarantiaMaterialTela.tsx`, `GarantiaRelatorioTela.tsx`.
**Também usados fora:** `GarantiaProjeto.tsx` (Engenharia › Desenvolvimento mostra os atendimentos do veículo), `GarantiaModelo.ts`, `GarantiaDominio.ts` (não mudam), `SacTab.tsx` (a moldura da aba).
**Telas em que aparece:** SAC › Garantia; e sozinha, para quem tem a Garantia mas não a tela SAC (`semAcessoAoSac`). Chegam a ela: Menções (contexto `garantia`), o selo Ficha da OS, o Desenvolvimento, o link `#/sac/ficha/<código>`.

Feito sobre `origin/main` d0a6b08d, em 27/12/2026.

**Testes de antes:** endereços C83 a C87, 54; material da garantia, 33.

**Mudou de forma (mesma condição, nada saiu):**

| antes | agora |
|---|---|
| tabela com a ficha numa janela | Lista com a ficha ao lado, ou Tabela com as mesmas dez colunas e a ficha na janela |
| botões da ficha no pé da janela | no alto da ficha (Lista) ou no pé (Tabela); Encerrar vem primeiro |
| título com a contagem | a contagem está nos filtros |
| três cópias da seção | uma, em `GarantiaVn.tsx`, com as mesmas três etapas recolhidas |
| Agenda do SAC em cima de todas as abas | na Garantia, ao lado enquanto nada foi escolhido, em cima da Tabela e, em tela estreita, em cima da lista |
| X, Fechar, Editar e Gerar OS perdiam calado o que estava digitado | perguntam antes |
| Gerar OS deixava na barra o endereço da ficha | a barra vai para o SAC |

**Consultas, gravações e permissões:** as mesmas; mudou só quem pergunta antes de sair (`podeDescartarJanela`, `podeSairDoDetalhe`).

## src/GarantiaTab.tsx (74)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| mensagem | `Gravado, mas não foi possível avisar: ${falhas.join('; ')}.` | GarantiaTab.tsx:61 | se falhas.length | GarantiaTab.tsx:71 |
| mensagem | `Não foi possível ler o atendimento antes de gravar (${error?.message \|\| 'ele não existe mais'}). Nada foi … | GarantiaTab.tsx:67 | se error \|\| !g | GarantiaTab.tsx:77 |
| mensagem | r.erro | GarantiaTab.tsx:69 | se r.erro | GarantiaTab.tsx:79 |
| mensagem | `Não foi possível gravar: ${erroGrava.message}` | GarantiaTab.tsx:73 | se erroGrava | GarantiaTab.tsx:83 |
| mensagem | 'Não foi possível gravar: outra pessoa mexeu neste atendimento ao mesmo tempo. A tela foi atualizada; confira… | GarantiaTab.tsx:74 | se !gravadas?.length | GarantiaTab.tsx:83 |
| mensagem | `Falta ou está errado: ${erros.join('; ')}.` | GarantiaTab.tsx:140 | se erros.length | GarantiaTab.tsx:151 |
| mensagem | `Não foi possível abrir o atendimento: ${error.message}` | GarantiaTab.tsx:150 | se error | GarantiaTab.tsx:161 |
| mensagem | `Atendimento ${data?.numero \|\| ''} aberto.` | GarantiaTab.tsx:151 | sempre | GarantiaTab.tsx:162 |
| janela | "modal-overlay" | GarantiaTab.tsx:163 | sempre | GarantiaTab.tsx:187 |
| campo | select "Origem da venda" | GarantiaTab.tsx:175 | sempre | GarantiaTab.tsx:187 |
| campo | input "Número da nota fiscal" | GarantiaTab.tsx:180 | c.origem_tipo === 'nf' | GarantiaTab.tsx:192 |
| aviso ou selo | <Selo familia="ok" ponto={false}> | GarantiaTab.tsx:183 | NÃO (c.origem_tipo === 'nf') E c.origem_ref | GarantiaTab.tsx:195 |
| botão ou clique | Botao: Trocar [onClick={() => tirarOrigem(c.origem_tipo)}] | GarantiaTab.tsx:184 | NÃO (c.origem_tipo === 'nf') E c.origem_ref | GarantiaTab.tsx:196 |
| campo | input {c.origem_tipo === 'op' ? 'Digite o número da OP…' : 'Digite o número da OS…'} | GarantiaTab.tsx:186 | NÃO (c.origem_tipo === 'nf') E NÃO (c.origem_ref) | GarantiaTab.tsx:198 |
| botão ou clique | ItemDeLista: op — — [onClick={() => escolherOrigem(o)}] | GarantiaTab.tsx:191 | NÃO (c.origem_tipo === 'nf') E NÃO (c.origem_ref) E resultados.length > 0 | GarantiaTab.tsx:203 |
| campo | input "Cliente" | GarantiaTab.tsx:209 | sempre | GarantiaTab.tsx:221 |
| campo | CampoTelefone "(51) 98644-0747 ou e-mail" | GarantiaTab.tsx:211 | sempre | GarantiaTab.tsx:223 |
| campo | SelectVeiculo | GarantiaTab.tsx:218 | sempre | GarantiaTab.tsx:231 |
| campo | input "ABC1D23" | GarantiaTab.tsx:223 | sempre | GarantiaTab.tsx:235 |
| campo | input "17 caracteres" | GarantiaTab.tsx:225 | sempre | GarantiaTab.tsx:237 |
| campo | input "Data da ocorrência" | GarantiaTab.tsx:233 | sempre | GarantiaTab.tsx:245 |
| campo | textarea "O que o cliente relata: o que acontece, quando começou, o que já foi tentado" | GarantiaTab.tsx:235 | sempre | GarantiaTab.tsx:247 |
| campo | select "Responsável pelo atendimento" | GarantiaTab.tsx:241 | sempre | GarantiaTab.tsx:253 |
| campo | ParticipantesPicker {c.copiados} | GarantiaTab.tsx:247 | sempre | GarantiaTab.tsx:259 |
| botão ou clique | Botao: Cancelar [onClick={onFechar}] | GarantiaTab.tsx:251 | disabled={salvando} | GarantiaTab.tsx:277 |
| botão ou clique | Botao: Gravando… Salvar alterações Abrir atendimento [onClick={gravar}] | GarantiaTab.tsx:252 | disabled={salvando} | GarantiaTab.tsx:305 |
| janela | "modal-overlay" | GarantiaTab.tsx:288 | sempre | GarantiaTab.tsx:303 |
| aviso ou selo | <Selo familia="neutro" ponto={false}> | GarantiaTab.tsx:293 | g.situacao === 'aberto' | GarantiaTab.tsx:333 |
| aviso ou selo | <Selo familia={FAMILIA_SITUACAO[g.situacao]}> | GarantiaTab.tsx:294 | sempre | GarantiaTab.tsx:303 |
| botão ou clique | Botao: "Copiar o link desta ficha" [onClick={() => copiarLinkDoRegistroComAviso('sac', 'ficha', g.id, '…] | GarantiaTab.tsx:295 | sempre | GarantiaTab.tsx:303 |
| link e endereço | copiarLinkDoRegistroComAviso('sac', 'ficha', g.id, 'da ficha') | GarantiaTab.tsx:295 | sempre | GarantiaTab.tsx:303 |
| aviso ou selo | Atendimento encerrado por — em . | GarantiaTab.tsx:299 | g.situacao === 'encerrado' | GarantiaTab.tsx:330 |
| aviso ou selo | Atendimento parado: sem nenhum movimento na ficha há dias (último: ). O relatório semanal cobra a partir de d… | GarantiaTab.tsx:300 | estaParada(g, hoje) | GarantiaTab.tsx:331 |
| aviso ou selo | Próximo passo: . | GarantiaTab.tsx:302 | passo | GarantiaTab.tsx:328 |
| botão ou clique | Botao: Ir para a seção [onClick={() => irParaSecao(passo.secao!)}] | GarantiaTab.tsx:302 | passo E passo.secao | GarantiaTab.tsx:328 |
| link e endereço | irParaSecao(passo.secao!) | GarantiaTab.tsx:302 | passo E passo.secao | GarantiaTab.tsx:328 |
| aviso ou selo | Atendimento cancelado. Motivo: — . Nada foi apagado; quem abriu, o responsável ou a gerência pode reabrir. | GarantiaTab.tsx:306 | g.situacao === 'cancelado' | GarantiaTab.tsx:331 |
| botão ou clique | Botao: Editar [onClick={onEditar}] | GarantiaTab.tsx:332 | mexe && g.situacao === 'aberto' E disabled={ocupado} | GarantiaTab.tsx:311 |
| botão ou clique | Botao: Cancelar atendimento [onClick={async () => { const m = await pedirTexto('Motivo do cancel…] | GarantiaTab.tsx:333 | mexe && g.situacao === 'aberto' E disabled={ocupado} | GarantiaTab.tsx:312 |
| pergunta | 'Motivo do cancelamento (fica no histórico; nada é apagado):' | GarantiaTab.tsx:334 | mexe && g.situacao === 'aberto' | GarantiaTab.tsx:313 |
| pergunta | `Cancelar o atendimento ${g.numero}?` | GarantiaTab.tsx:336 | mexe && g.situacao === 'aberto' | GarantiaTab.tsx:315 |
| botão ou clique | Botao: Encerrar atendimento [onClick={async () => { const t = await pedirTexto('Texto de fechame…] | GarantiaTab.tsx:342 | conduz && g.situacao === 'aberto' E disabled={ocupado \|\| falta.length > 0} | GarantiaTab.tsx:308 |
| pergunta | 'Texto de fechamento (o que foi feito e como o atendimento terminou):' | GarantiaTab.tsx:343 | conduz && g.situacao === 'aberto' | GarantiaTab.tsx:308 |
| pergunta | `Encerrar o atendimento ${g.numero}? Depois de encerrado ele não recebe mais registros (dá para reabrir).` | GarantiaTab.tsx:345 | conduz && g.situacao === 'aberto' | GarantiaTab.tsx:308 |
| botão ou clique | Botao: Reabrir [onClick={async () => { if (!await confirmar(`Reabrir o atendimento …] | GarantiaTab.tsx:349 | (g.situacao === 'cancelado' ? mexe : g.situacao === 'encerrado' && conduz) E disabled={ocupado} | GarantiaTab.tsx:331 |
| pergunta | `Reabrir o atendimento ${g.numero}?` | GarantiaTab.tsx:350 | (g.situacao === 'cancelado' ? mexe : g.situacao === 'encerrado' && conduz) | GarantiaTab.tsx:319 |
| botão ou clique | Botao: Fechar [onClick={onFechar}] | GarantiaTab.tsx:353 | sempre | GarantiaTab.tsx:366 |
| chega de fora | pend = (window).__acnDeepLink | GarantiaTab.tsx:387 | sempre | GarantiaTab.tsx:438 |
| chega de fora | (window).__acnDeepLink = null | GarantiaTab.tsx:389 | sempre | GarantiaTab.tsx:407 |
| chega de fora | 'acn:abrir-registro' | GarantiaTab.tsx:393 | sempre | GarantiaTab.tsx:412 |
| link e endereço | useRegistroNoEndereco({ tela: 'sac', tipo: 'ficha', rotulo: 'a ficha de garantia', aberto: detalhe ? String(d… | GarantiaTab.tsx:410 | sempre | GarantiaTab.tsx:438 |
| botão ou clique | Botao: Relatório semanal [onClick={() => setRelatorio(true)}] | GarantiaTab.tsx:427 | podeVerRelatorioGarantia(currentUser) E disabled={!lista} | GarantiaTab.tsx:478 |
| botão ou clique | Botao: Novo atendimento [onClick={() => setJanela({ modo: 'novo' })}] | GarantiaTab.tsx:428 | abre | GarantiaTab.tsx:479 |
| aba ou filtro | Chips {[ { id: 'aberto', rotulo: 'Abertos', contagem: lista ? conta('aberto') : null }, { id: 'encerrado', ro… | GarantiaTab.tsx:432 | sempre | GarantiaTab.tsx:483 |
| aba ou filtro | Chips {[{ id: 'parados', rotulo: 'Mais parados primeiro' }, { id: 'recentes', rotulo: 'Mais recentes' }]} | GarantiaTab.tsx:438 | sempre | GarantiaTab.tsx:489 |
| campo | input "Buscar por número, cliente, placa, OP…" | GarantiaTab.tsx:441 | sempre | GarantiaTab.tsx:481 |
| aviso ou selo | Não foi possível ler os atendimentos ( ). Isso não quer dizer que não existam atendimentos. | GarantiaTab.tsx:447 | erro | GarantiaTab.tsx:495 |
| botão ou clique | Botao: Tentar de novo [onClick={carregar}] | GarantiaTab.tsx:447 | erro | GarantiaTab.tsx:495 |
| coluna | Número | GarantiaTab.tsx:463 | NÃO (lista === null && !erro) E NÃO (lista === null) E NÃO (filtradas.length === 0) | GarantiaTab.tsx:516 |
| coluna | Cliente | GarantiaTab.tsx:463 | NÃO (lista === null && !erro) E NÃO (lista === null) E NÃO (filtradas.length === 0) | GarantiaTab.tsx:516 |
| coluna | Veículo | GarantiaTab.tsx:463 | NÃO (lista === null && !erro) E NÃO (lista === null) E NÃO (filtradas.length === 0) | GarantiaTab.tsx:516 |
| coluna | Placa / chassi | GarantiaTab.tsx:463 | NÃO (lista === null && !erro) E NÃO (lista === null) E NÃO (filtradas.length === 0) | GarantiaTab.tsx:516 |
| coluna | Origem | GarantiaTab.tsx:463 | NÃO (lista === null && !erro) E NÃO (lista === null) E NÃO (filtradas.length === 0) | GarantiaTab.tsx:516 |
| coluna | Falha | GarantiaTab.tsx:463 | NÃO (lista === null && !erro) E NÃO (lista === null) E NÃO (filtradas.length === 0) | GarantiaTab.tsx:516 |
| coluna | Ocorrência | GarantiaTab.tsx:463 | NÃO (lista === null && !erro) E NÃO (lista === null) E NÃO (filtradas.length === 0) | GarantiaTab.tsx:516 |
| coluna | Responsável | GarantiaTab.tsx:463 | NÃO (lista === null && !erro) E NÃO (lista === null) E NÃO (filtradas.length === 0) | GarantiaTab.tsx:516 |
| coluna | Etapa e próximo passo | GarantiaTab.tsx:463 | NÃO (lista === null && !erro) E NÃO (lista === null) E NÃO (filtradas.length === 0) | GarantiaTab.tsx:516 |
| coluna | Situação | GarantiaTab.tsx:463 | NÃO (lista === null && !erro) E NÃO (lista === null) E NÃO (filtradas.length === 0) | GarantiaTab.tsx:516 |
| botão ou clique | tr: : aberto Próximo: — Parado há d [onClick={() => setDetalheId(g.id)} onKeyDown={e => { if (e.key === 'Ente… | GarantiaTab.tsx:466 | NÃO (lista === null && !erro) E NÃO (lista === null) E NÃO (filtradas.length === 0) | GarantiaTab.tsx:519 |
| aviso ou selo | Parado há d | GarantiaTab.tsx:476 | NÃO (lista === null && !erro) E NÃO (lista === null) E NÃO (filtradas.length === 0) E estaParada(g, hojeISO()) | GarantiaTab.tsx:528 |
| aviso ou selo | <Selo familia={FAMILIA_SITUACAO[g.situacao]}> | GarantiaTab.tsx:477 | NÃO (lista === null && !erro) E NÃO (lista === null) E NÃO (filtradas.length === 0) | GarantiaTab.tsx:464 |
| janela ou peça | DetalheGarantia: [onFechar={() => setDetalheId(null)}] | GarantiaTab.tsx:487 | detalhe && !janela | GarantiaTab.tsx:542 |
| janela ou peça | GarantiaRelatorioTela: [onFechar={() => setRelatorio(false)}] | GarantiaTab.tsx:489 | relatorio | GarantiaTab.tsx:540 |
| janela ou peça | JanelaGarantia: [onFechar={() => setJanela(null)}] | GarantiaTab.tsx:491 | janela | GarantiaTab.tsx:542 |

## src/GarantiaEtapas.tsx (52)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| aviso ou selo | <Selo familia={a.cobertura === 'dentro' ? 'ok' : a.cobertura === 'fora' ? 'erro' : 'atencao'} ponto={false}> | GarantiaEtapas.tsx:94 | a | GarantiaEtapas.tsx:76 |
| aviso ou selo | Falta avaliar | GarantiaEtapas.tsx:94 | NÃO (a) | GarantiaEtapas.tsx:76 |
| campo | textarea "O que foi encontrado, a causa provável e o que precisa ser feito" | GarantiaEtapas.tsx:106 | editando | GarantiaEtapas.tsx:88 |
| campo | select "Cobertura" | GarantiaEtapas.tsx:108 | editando | GarantiaEtapas.tsx:90 |
| botão ou clique | Botao: Registrar avaliação [onClick={salvar}] | GarantiaEtapas.tsx:113 | editando E disabled={ocupado} | GarantiaEtapas.tsx:95 |
| botão ou clique | Botao: Cancelar [onClick={() => setEditando(false)}] | GarantiaEtapas.tsx:114 | editando | GarantiaEtapas.tsx:96 |
| botão ou clique | Botao: Refazer a avaliação Registrar avaliação [onClick={() => { setParecer(a?.parecer \\|\\| ''); setCobertu… | GarantiaEtapas.tsx:118 | conduz && !editando E disabled={ocupado} | GarantiaEtapas.tsx:100 |
| aviso ou selo | Não registrado | GarantiaEtapas.tsx:137 | !f | GarantiaEtapas.tsx:120 |
| aviso ou selo | Não se aplica | GarantiaEtapas.tsx:138 | NÃO (!f) E f.modo === 'dispensa' | GarantiaEtapas.tsx:128 |
| aviso ou selo | <Selo familia={f.decisao === 'cobre' ? 'ok' : f.decisao === 'parcial' ? 'atencao' : 'erro'} ponto={false}> | GarantiaEtapas.tsx:139 | NÃO (!f) E NÃO (f.modo === 'dispensa') E fornecedorLiberado(g) | GarantiaEtapas.tsx:121 |
| aviso ou selo | Resposta atrasada há dia s | GarantiaEtapas.tsx:140 | NÃO (!f) E NÃO (f.modo === 'dispensa') E NÃO (fornecedorLiberado(g)) E atraso > 0 | GarantiaEtapas.tsx:122 |
| aviso ou selo | Aguardando resposta | GarantiaEtapas.tsx:140 | NÃO (!f) E NÃO (f.modo === 'dispensa') E NÃO (fornecedorLiberado(g)) E NÃO (atraso > 0) | GarantiaEtapas.tsx:122 |
| campo | select "Modo da consulta" | GarantiaEtapas.tsx:156 | editando | GarantiaEtapas.tsx:138 |
| campo | textarea "Por que não se aplica" | GarantiaEtapas.tsx:162 | editando E c.modo === 'dispensa' | GarantiaEtapas.tsx:144 |
| campo | input "Fornecedor" | GarantiaEtapas.tsx:165 | editando E NÃO (c.modo === 'dispensa') | GarantiaEtapas.tsx:147 |
| campo | input "Protocolo" | GarantiaEtapas.tsx:166 | editando E NÃO (c.modo === 'dispensa') | GarantiaEtapas.tsx:148 |
| campo | input "Data da consulta" | GarantiaEtapas.tsx:167 | editando E NÃO (c.modo === 'dispensa') | GarantiaEtapas.tsx:149 |
| campo | input "Prazo de resposta" | GarantiaEtapas.tsx:168 | editando E NÃO (c.modo === 'dispensa') | GarantiaEtapas.tsx:150 |
| campo | textarea "Resposta do fornecedor" | GarantiaEtapas.tsx:171 | editando E NÃO (c.modo === 'dispensa') | GarantiaEtapas.tsx:153 |
| campo | select "Decisão do fornecedor" | GarantiaEtapas.tsx:175 | editando E NÃO (c.modo === 'dispensa') E c.resposta.trim() | GarantiaEtapas.tsx:157 |
| campo | input "Data da resposta" | GarantiaEtapas.tsx:179 | editando E NÃO (c.modo === 'dispensa') E c.resposta.trim() | GarantiaEtapas.tsx:161 |
| botão ou clique | Botao: Registrar [onClick={salvar}] | GarantiaEtapas.tsx:184 | editando E disabled={ocupado} | GarantiaEtapas.tsx:166 |
| botão ou clique | Botao: Cancelar [onClick={() => setEditando(false)}] | GarantiaEtapas.tsx:185 | editando | GarantiaEtapas.tsx:167 |
| botão ou clique | Botao: Registrar consulta ao fornecedor consulta Registrar a resposta Alterar o registro [onClick={abrir}] | GarantiaEtapas.tsx:189 | conduz && g.avaliacao && !editando E disabled={ocupado} | GarantiaEtapas.tsx:171 |
| mensagem | 'O custo do terceiro não parece um valor em reais. Escreva, por exemplo, 350,00.' | GarantiaEtapas.tsx:209 | se tipo === 'terceiro' && v.invalido | GarantiaEtapas.tsx:200 |
| aviso ou selo | propria Equipe própria Terceiro | GarantiaEtapas.tsx:214 | e | GarantiaEtapas.tsx:196 |
| aviso ou selo | Não definido | GarantiaEtapas.tsx:214 | NÃO (e) | GarantiaEtapas.tsx:196 |
| campo | select "Quem executa" | GarantiaEtapas.tsx:222 | editando | GarantiaEtapas.tsx:204 |
| botão ou clique | Botao: {`Tirar ${t.nome}`} [onClick={() => setTecnicos(l => l.filter((_, k) => k !== i))}] | GarantiaEtapas.tsx:230 | editando E tipo === 'propria' E tecnicos.length > 0 | GarantiaEtapas.tsx:212 |
| campo | ColaboradorSelect "Escolha o técnico" | GarantiaEtapas.tsx:232 | editando E tipo === 'propria' | GarantiaEtapas.tsx:214 |
| botão ou clique | Botao: Adicionar técnico [onClick={() => { if (novo && !tecnicos.some(t => t.nome === novo)) …] | GarantiaEtapas.tsx:233 | editando E tipo === 'propria' E disabled={!novo} | GarantiaEtapas.tsx:215 |
| campo | input "Terceiro" | GarantiaEtapas.tsx:238 | editando E NÃO (tipo === 'propria') | GarantiaEtapas.tsx:220 |
| campo | CampoMoeda "opcional por enquanto" | GarantiaEtapas.tsx:239 | editando E NÃO (tipo === 'propria') | GarantiaEtapas.tsx:221 |
| botão ou clique | Botao: Registrar [onClick={salvar}] | GarantiaEtapas.tsx:243 | editando E disabled={ocupado} | GarantiaEtapas.tsx:225 |
| botão ou clique | Botao: Cancelar [onClick={() => setEditando(false)}] | GarantiaEtapas.tsx:244 | editando | GarantiaEtapas.tsx:226 |
| botão ou clique | Botao: Alterar Definir quem executa [onClick={abrir}] | GarantiaEtapas.tsx:248 | conduz && g.avaliacao && !editando E disabled={ocupado} | GarantiaEtapas.tsx:230 |
| mensagem | `Não foi possível registrar o pedido na ficha, mas ele JÁ FOI aberto no Compras: ${r.numero_pedido}. Não abra… | GarantiaEtapas.tsx:266 | se !x | GarantiaEtapas.tsx:251 |
| aviso ou selo | pedido s | GarantiaEtapas.tsx:269 | pedidos.length | GarantiaEtapas.tsx:261 |
| botão ou clique | Botao: Pedir peça ao Compras [onClick={() => setAbrindo(true)}] | GarantiaEtapas.tsx:274 | conduz E disabled={!trava.ok \|\| ocupado} | GarantiaEtapas.tsx:256 |
| janela ou peça | ModalSolicitarCompra: [onClose={() => setAbrindo(false)}] | GarantiaEtapas.tsx:279 | abrindo | GarantiaEtapas.tsx:261 |
| aviso ou selo | … | GarantiaEtapas.tsx:311 | sempre | GarantiaEtapas.tsx:296 |
| aviso ou selo | Não foi possível ler as OS desta garantia ( ). | GarantiaEtapas.tsx:312 | erro | GarantiaEtapas.tsx:294 |
| botão ou clique | Botao: Gerar OS de execução [onClick={() => onGerarOS(g)}] | GarantiaEtapas.tsx:323 | g.situacao === 'aberto' && onGerarOS E pode.ok | GarantiaEtapas.tsx:305 |
| aviso ou selo | … | GarantiaEtapas.tsx:338 | sempre | GarantiaEtapas.tsx:322 |
| aviso ou selo | Não foi possível ler as OPs de garantia desta ficha ( ). | GarantiaEtapas.tsx:339 | material?.erro | GarantiaEtapas.tsx:321 |
| botão ou clique | Botao: Tentar de novo [onClick={material.recarregar}] | GarantiaEtapas.tsx:339 | material?.erro | GarantiaEtapas.tsx:321 |
| botão ou clique | Botao: Abrir a OP [onClick={() => abrirOpPeloEndereco(o.opl)}] | GarantiaEtapas.tsx:346 | ops.length > 0 | GarantiaEtapas.tsx:328 |
| link e endereço | abrirOpPeloEndereco(o.opl) | GarantiaEtapas.tsx:346 | ops.length > 0 | GarantiaEtapas.tsx:328 |
| botão ou clique | Botao: Enviar material ao cliente [onClick={() => setAbrindo(true)}] | GarantiaEtapas.tsx:353 | g.situacao === 'aberto' E pode.ok E disabled={ocupado} | GarantiaEtapas.tsx:335 |
| janela ou peça | ModalEnviarMaterial: [onFechar={() => setAbrindo(false)}] | GarantiaEtapas.tsx:356 | abrindo | GarantiaEtapas.tsx:338 |
| aviso ou selo | Atendimento fora da garantia: para definir quem executa e pedir peça falta e . | GarantiaEtapas.tsx:368 | g.situacao === 'aberto' && fora.bloqueado | GarantiaEtapas.tsx:351 |
| aviso ou selo | A cobertura ainda está a confirmar. Se ficar fora da garantia, será preciso o alinhamento com o cliente e a a… | GarantiaEtapas.tsx:369 | g.situacao === 'aberto' && g.avaliacao?.cobertura === 'a_confirmar' | GarantiaEtapas.tsx:351 |

## src/GarantiaCustos.tsx (52)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| mensagem | `Na linha ${n + 1} o valor não parece um número em reais. Escreva, por exemplo, 350,00.` | GarantiaCustos.tsx:47 | se p.invalido \|\| ng.invalido | GarantiaCustos.tsx:39 |
| aviso ou selo | Considerado | GarantiaCustos.tsx:56 | linhas.length | GarantiaCustos.tsx:48 |
| aviso ou selo | Sem custos | GarantiaCustos.tsx:56 | NÃO (linhas.length) | GarantiaCustos.tsx:48 |
| coluna | Tipo | GarantiaCustos.tsx:61 | linhas.length > 0 && !editando | GarantiaCustos.tsx:53 |
| coluna | Descrição | GarantiaCustos.tsx:61 | linhas.length > 0 && !editando | GarantiaCustos.tsx:53 |
| coluna | Previsto | GarantiaCustos.tsx:61 | linhas.length > 0 && !editando | GarantiaCustos.tsx:53 |
| coluna | Negociado | GarantiaCustos.tsx:61 | linhas.length > 0 && !editando | GarantiaCustos.tsx:53 |
| coluna | Quem paga | GarantiaCustos.tsx:61 | linhas.length > 0 && !editando | GarantiaCustos.tsx:53 |
| coluna | Aprovado | GarantiaCustos.tsx:61 | linhas.length > 0 && !editando | GarantiaCustos.tsx:53 |
| aviso ou selo | <Selo familia="ok" ponto={false}> | GarantiaCustos.tsx:68 | linhas.length > 0 && !editando E l.aprovado | GarantiaCustos.tsx:60 |
| aviso ou selo | Não | GarantiaCustos.tsx:68 | linhas.length > 0 && !editando E NÃO (l.aprovado) | GarantiaCustos.tsx:60 |
| campo | select {`Tipo do custo ${n + 1}`} | GarantiaCustos.tsx:86 | editando | GarantiaCustos.tsx:78 |
| campo | input "Descrição (opcional)" | GarantiaCustos.tsx:89 | editando | GarantiaCustos.tsx:81 |
| botão ou clique | BotaoTirar: {`Tirar custo ${n + 1}`} [onClick={() => setRascunho(r => r.filter((_, i) => i !== n))}] | GarantiaCustos.tsx:90 | editando | GarantiaCustos.tsx:82 |
| campo | CampoMoeda "Previsto R$ *" | GarantiaCustos.tsx:93 | editando | GarantiaCustos.tsx:85 |
| campo | CampoMoeda "Negociado R$" | GarantiaCustos.tsx:94 | editando | GarantiaCustos.tsx:86 |
| campo | input "Quem negociou" | GarantiaCustos.tsx:95 | editando | GarantiaCustos.tsx:87 |
| campo | select {`Quem paga ${n + 1}`} | GarantiaCustos.tsx:98 | editando | GarantiaCustos.tsx:90 |
| campo | input {`Custo ${n + 1} aprovado`} | GarantiaCustos.tsx:101 | editando | GarantiaCustos.tsx:93 |
| botão ou clique | Botao: Adicionar custo [onClick={() => setRascunho(r => [...r, { id: '', tipo: 'diagnostico…] | GarantiaCustos.tsx:105 | editando | GarantiaCustos.tsx:97 |
| botão ou clique | Botao: Salvar quadro de custos [onClick={salvar}] | GarantiaCustos.tsx:107 | editando E disabled={ocupado} | GarantiaCustos.tsx:99 |
| botão ou clique | Botao: Cancelar [onClick={() => setEditando(false)}] | GarantiaCustos.tsx:108 | editando | GarantiaCustos.tsx:100 |
| botão ou clique | Botao: Editar o quadro Lançar custos [onClick={abrir}] | GarantiaCustos.tsx:114 | conduz && !editando E disabled={ocupado} | GarantiaCustos.tsx:106 |
| botão ou clique | Botao: Lançar o custo do terceiro ( ) [onClick={() => executar((x: FichaG, agora: string) => lancarCustoDo…] | GarantiaCustos.tsx:115 | conduz && !editando E podeLancar E disabled={ocupado} | GarantiaCustos.tsx:107 |
| aviso ou selo | <Selo familia={atual.aceitou === 'sim' ? 'ok' : atual.aceitou === 'nao' ? 'erro' : 'atencao'} ponto={false}> | GarantiaCustos.tsx:133 | atual | GarantiaCustos.tsx:126 |
| aviso ou selo | Obrigatório (fora da garantia) Não registrado | GarantiaCustos.tsx:133 | NÃO (atual) | GarantiaCustos.tsx:126 |
| aviso ou selo | <Selo familia={a.aceitou === 'sim' ? 'ok' : a.aceitou === 'nao' ? 'erro' : 'atencao'} ponto={false}> | GarantiaCustos.tsx:137 | sempre | GarantiaCustos.tsx:129 |
| campo | input "Com quem falou" | GarantiaCustos.tsx:146 | editando | GarantiaCustos.tsx:138 |
| campo | input "Dia da conversa" | GarantiaCustos.tsx:147 | editando | GarantiaCustos.tsx:139 |
| campo | select "Canal da conversa" | GarantiaCustos.tsx:149 | editando | GarantiaCustos.tsx:141 |
| campo | select "Aceite do cliente" | GarantiaCustos.tsx:151 | editando | GarantiaCustos.tsx:143 |
| campo | textarea "O que ficou combinado" | GarantiaCustos.tsx:154 | editando | GarantiaCustos.tsx:146 |
| botão ou clique | Botao: Registrar alinhamento [onClick={salvar}] | GarantiaCustos.tsx:156 | editando E disabled={ocupado} | GarantiaCustos.tsx:148 |
| botão ou clique | Botao: Cancelar [onClick={() => setEditando(false)}] | GarantiaCustos.tsx:157 | editando | GarantiaCustos.tsx:149 |
| botão ou clique | Botao: Registrar alinhamento [onClick={abrir}] | GarantiaCustos.tsx:161 | conduz && !editando E disabled={ocupado} | GarantiaCustos.tsx:153 |
| mensagem | 'O valor não parece um número em reais. Escreva, por exemplo, 530,00.' | GarantiaCustos.tsx:179 | se v.invalido | GarantiaCustos.tsx:172 |
| aviso ou selo | Aprovada | GarantiaCustos.tsx:186 | aprovada | GarantiaCustos.tsx:178 |
| aviso ou selo | Esperando a direção | GarantiaCustos.tsx:186 | NÃO (aprovada) E pendente | GarantiaCustos.tsx:178 |
| aviso ou selo | Obrigatória (fora da garantia) Não pedida | GarantiaCustos.tsx:186 | NÃO (aprovada) E NÃO (pendente) | GarantiaCustos.tsx:178 |
| aviso ou selo | <Selo familia={FAM[a.status]} ponto={false}> | GarantiaCustos.tsx:190 | sempre | GarantiaCustos.tsx:184 |
| botão ou clique | Botao: Aprovar [onClick={async () => { if (!await confirmar(`Autorizar ${TIPOS_AUTO…] | GarantiaCustos.tsx:197 | a.status === 'pedida' && direcao E disabled={ocupado} | GarantiaCustos.tsx:189 |
| pergunta | `Autorizar ${TIPOS_AUTORIZACAO[a.tipo].toLowerCase()} de ${brl(a.valor)}?` | GarantiaCustos.tsx:198 | a.status === 'pedida' && direcao | GarantiaCustos.tsx:190 |
| botão ou clique | Botao: Negar [onClick={async () => { const t = await pedirTexto('Por que a autori…] | GarantiaCustos.tsx:201 | a.status === 'pedida' && direcao E disabled={ocupado} | GarantiaCustos.tsx:193 |
| pergunta | 'Por que a autorização foi negada? (fica registrado)' | GarantiaCustos.tsx:202 | a.status === 'pedida' && direcao | GarantiaCustos.tsx:194 |
| botão ou clique | Botao: Cancelar o pedido [onClick={async () => { const t = await pedirTexto('Motivo do cancel…] | GarantiaCustos.tsx:209 | a.status === 'pedida' && (podeConduzirGarantia(g, currentUser) \|\| a.pedida_por === currentUser?.nome) && g.situacao === 'aberto' E disabled={ocupado} | GarantiaCustos.tsx:201 |
| pergunta | 'Motivo do cancelamento deste pedido:' | GarantiaCustos.tsx:210 | a.status === 'pedida' && (podeConduzirGarantia(g, currentUser) \|\| a.pedida_por === currentUser?.nome) && g.situacao === 'aberto' | GarantiaCustos.tsx:202 |
| campo | select "Tipo de autorização" | GarantiaCustos.tsx:221 | editando | GarantiaCustos.tsx:213 |
| campo | CampoMoeda "Valor da autorização" | GarantiaCustos.tsx:223 | editando | GarantiaCustos.tsx:215 |
| campo | textarea "Motivo da autorização" | GarantiaCustos.tsx:227 | editando | GarantiaCustos.tsx:219 |
| botão ou clique | Botao: Pedir à direção [onClick={salvar}] | GarantiaCustos.tsx:229 | editando E disabled={ocupado} | GarantiaCustos.tsx:221 |
| botão ou clique | Botao: Cancelar [onClick={() => setEditando(false)}] | GarantiaCustos.tsx:230 | editando | GarantiaCustos.tsx:222 |
| botão ou clique | Botao: Pedir autorização à direção [onClick={abrir}] | GarantiaCustos.tsx:234 | conduz && !editando && !pendente E disabled={ocupado} | GarantiaCustos.tsx:226 |

## src/GarantiaPecas.tsx (35)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| aviso ou selo | Sem peças | GarantiaPecas.tsx:52 | pecas.length === 0 | GarantiaPecas.tsx:44 |
| aviso ou selo | ainda não voltou voltaram | GarantiaPecas.tsx:52 | NÃO (pecas.length === 0) E pendentes.length | GarantiaPecas.tsx:44 |
| aviso ou selo | Todas resolvidas | GarantiaPecas.tsx:52 | NÃO (pecas.length === 0) E NÃO (pendentes.length) | GarantiaPecas.tsx:44 |
| aviso ou selo | <Selo familia={FAMILIA_PECA[sit]} ponto={false}> | GarantiaPecas.tsx:59 | sempre | GarantiaPecas.tsx:51 |
| campo | select "Nova situação da peça" | GarantiaPecas.tsx:71 | movendo === p.id | GarantiaPecas.tsx:63 |
| campo | input "Data do movimento" | GarantiaPecas.tsx:75 | movendo === p.id | GarantiaPecas.tsx:67 |
| campo | input "código ou transportadora" | GarantiaPecas.tsx:77 | movendo === p.id | GarantiaPecas.tsx:69 |
| campo | input "Observação do movimento" | GarantiaPecas.tsx:79 | movendo === p.id | GarantiaPecas.tsx:71 |
| botão ou clique | Botao: Registrar movimento [onClick={() => salvarMov(p)}] | GarantiaPecas.tsx:82 | movendo === p.id E disabled={ocupado} | GarantiaPecas.tsx:74 |
| botão ou clique | Botao: Cancelar [onClick={() => setMovendo(null)}] | GarantiaPecas.tsx:83 | movendo === p.id | GarantiaPecas.tsx:75 |
| botão ou clique | Botao: Registrar movimento [onClick={() => abrirMov(p)}] | GarantiaPecas.tsx:89 | conduz && movendo !== p.id E seguintes.length > 0 E disabled={ocupado} | GarantiaPecas.tsx:81 |
| botão ou clique | Botao: Desfazer o último movimento [onClick={async () => { const m = await pedirTexto('Por que desfazer…] | GarantiaPecas.tsx:90 | conduz && movendo !== p.id E p.movimentos.length > 1 E disabled={ocupado} | GarantiaPecas.tsx:87 |
| pergunta | 'Por que desfazer o último movimento desta peça? (fica no histórico)' | GarantiaPecas.tsx:91 | conduz && movendo !== p.id E p.movimentos.length > 1 | GarantiaPecas.tsx:86 |
| botão ou clique | Botao: Tirar a peça [onClick={async () => { if (!await confirmar(`Tirar "${p.descricao}"…] | GarantiaPecas.tsx:95 | conduz && movendo !== p.id E p.movimentos.length === 1 E disabled={ocupado} | GarantiaPecas.tsx:87 |
| pergunta | `Tirar "${p.descricao}" da ficha? (só é possível porque ela ainda não teve movimento)` | GarantiaPecas.tsx:96 | conduz && movendo !== p.id E p.movimentos.length === 1 | GarantiaPecas.tsx:90 |
| campo | input "Ex: fonte 12V da barra" | GarantiaPecas.tsx:107 | adicionando | GarantiaPecas.tsx:99 |
| campo | input "Quantidade da peça" | GarantiaPecas.tsx:108 | adicionando | GarantiaPecas.tsx:100 |
| campo | input "Número de série da peça" | GarantiaPecas.tsx:109 | adicionando | GarantiaPecas.tsx:101 |
| botão ou clique | Botao: Cadastrar peça [onClick={salvarNova}] | GarantiaPecas.tsx:112 | adicionando E disabled={ocupado} | GarantiaPecas.tsx:104 |
| botão ou clique | Botao: Cancelar [onClick={() => setAdicionando(false)}] | GarantiaPecas.tsx:113 | adicionando | GarantiaPecas.tsx:105 |
| botão ou clique | Botao: Cadastrar peça em garantia [onClick={() => { setNova({ descricao: '', quantidade: '1', numero_s…] | GarantiaPecas.tsx:117 | conduz && !adicionando E disabled={ocupado} | GarantiaPecas.tsx:109 |
| mensagem | `No apontamento ${n + 1} as horas não parecem um número. Escreva, por exemplo, 2,5.` | GarantiaPecas.tsx:135 | se h.invalido | GarantiaPecas.tsx:127 |
| aviso ou selo | . , h | GarantiaPecas.tsx:142 | lista.length | GarantiaPecas.tsx:134 |
| aviso ou selo | Sem apontamentos | GarantiaPecas.tsx:142 | NÃO (lista.length) | GarantiaPecas.tsx:134 |
| campo | input {`Dia do apontamento ${n + 1}`} | GarantiaPecas.tsx:162 | editando | GarantiaPecas.tsx:154 |
| campo | ColaboradorSelect "Técnico" | GarantiaPecas.tsx:163 | editando | GarantiaPecas.tsx:155 |
| campo | input "Horas *" | GarantiaPecas.tsx:164 | editando | GarantiaPecas.tsx:156 |
| botão ou clique | BotaoTirar: {`Tirar apontamento ${n + 1}`} [onClick={() => setRascunho(r => r.filter((_, i) => i !== n))}] | GarantiaPecas.tsx:165 | editando | GarantiaPecas.tsx:157 |
| campo | textarea "Falha encontrada *" | GarantiaPecas.tsx:167 | editando | GarantiaPecas.tsx:159 |
| campo | textarea "Solução adotada (pode ficar para depois)" | GarantiaPecas.tsx:168 | editando | GarantiaPecas.tsx:160 |
| campo | input "Peças aplicadas (opcional)" | GarantiaPecas.tsx:169 | editando | GarantiaPecas.tsx:161 |
| botão ou clique | Botao: Adicionar apontamento [onClick={() => setRascunho(r => [...r, { id: '', data: hojeISO(), t…] | GarantiaPecas.tsx:172 | editando | GarantiaPecas.tsx:164 |
| botão ou clique | Botao: Salvar apontamentos [onClick={salvar}] | GarantiaPecas.tsx:174 | editando E disabled={ocupado} | GarantiaPecas.tsx:166 |
| botão ou clique | Botao: Cancelar [onClick={() => setEditando(false)}] | GarantiaPecas.tsx:175 | editando | GarantiaPecas.tsx:167 |
| botão ou clique | Botao: Editar os apontamentos Registrar apontamento [onClick={abrir}] | GarantiaPecas.tsx:179 | conduz && !editando E disabled={ocupado} | GarantiaPecas.tsx:171 |

## src/GarantiaMaterialTela.tsx (24)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| pergunta | `Gerar a OP de garantia ${numero}, com ${itens} ${itens === 1 ? 'item' : 'itens'}?\n\nEla vai direto para a f… | GarantiaMaterialTela.tsx:118 | sempre | GarantiaMaterialTela.tsx:124 |
| mensagem | `A OP de garantia ${op.opl} foi criada e já está na fila do Almoxarifado, mas ${avisos.join('; e ')}.` | GarantiaMaterialTela.tsx:132 | se avisos.length | GarantiaMaterialTela.tsx:138 |
| mensagem | `OP de garantia ${op.opl} criada: já está na fila do Almoxarifado, com o selo GARANTIA.` | GarantiaMaterialTela.tsx:133 | sempre | GarantiaMaterialTela.tsx:138 |
| janela | "modal-overlay" | GarantiaMaterialTela.tsx:142 | sempre | GarantiaMaterialTela.tsx:183 |
| aviso ou selo | Esta janela gera uma OP de garantia (valor zero, sem cobrança). Ela nasce na fila do Almoxarifado , sem passa… | GarantiaMaterialTela.tsx:148 | sempre | GarantiaMaterialTela.tsx:155 |
| aviso ou selo | <Faixa tom="erro" acao={<Botao pequeno onClick={() => setTentativa(t => t + 1)}>Tentar de novo</Botao>}> | GarantiaMaterialTela.tsx:153 | erroLeitura | GarantiaMaterialTela.tsx:160 |
| botão ou clique | Botao: Tentar de novo [onClick={() => setTentativa(t => t + 1)}] | GarantiaMaterialTela.tsx:153 | erroLeitura | GarantiaMaterialTela.tsx:160 |
| campo | input "Ex.: A1562.2610-G0002" | GarantiaMaterialTela.tsx:158 | form | GarantiaMaterialTela.tsx:165 |
| campo | BomEditor | GarantiaMaterialTela.tsx:166 | form | GarantiaMaterialTela.tsx:173 |
| campo | input "gm-dest" | GarantiaMaterialTela.tsx:171 | form | GarantiaMaterialTela.tsx:179 |
| campo | input "000.000.000-00" | GarantiaMaterialTela.tsx:173 | form | GarantiaMaterialTela.tsx:181 |
| campo | CampoTelefone "Telefone de quem recebe" | GarantiaMaterialTela.tsx:175 | form | GarantiaMaterialTela.tsx:183 |
| campo | CampoCep | GarantiaMaterialTela.tsx:177 | form | GarantiaMaterialTela.tsx:185 |
| campo | input "gm-cidade" | GarantiaMaterialTela.tsx:182 | form | GarantiaMaterialTela.tsx:190 |
| campo | select "gm-uf" | GarantiaMaterialTela.tsx:184 | form | GarantiaMaterialTela.tsx:192 |
| campo | input "gm-rua" | GarantiaMaterialTela.tsx:189 | form | GarantiaMaterialTela.tsx:197 |
| campo | input "gm-num" | GarantiaMaterialTela.tsx:191 | form | GarantiaMaterialTela.tsx:199 |
| campo | input "gm-bairro" | GarantiaMaterialTela.tsx:193 | form | GarantiaMaterialTela.tsx:201 |
| campo | input 'Se não houver, escreva "sem complemento"' | GarantiaMaterialTela.tsx:195 | form | GarantiaMaterialTela.tsx:203 |
| campo | input "gm-prazo" | GarantiaMaterialTela.tsx:197 | form | GarantiaMaterialTela.tsx:205 |
| campo | textarea "Ex.: as peças que a Flash mandou estão na prateleira da garantia" | GarantiaMaterialTela.tsx:200 | form | GarantiaMaterialTela.tsx:209 |
| aviso ou selo | <Faixa tom="erro"> | GarantiaMaterialTela.tsx:202 | form E erro | GarantiaMaterialTela.tsx:211 |
| botão ou clique | Botao: Cancelar [onClick={onFechar}] | GarantiaMaterialTela.tsx:206 | disabled={salvando} | GarantiaMaterialTela.tsx:152 |
| botão ou clique | Botao: Gerando… Gerar OP de garantia [onClick={gerar}] | GarantiaMaterialTela.tsx:207 | disabled={!form \|\| salvando} | GarantiaMaterialTela.tsx:151 |

## src/GarantiaRelatorioTela.tsx (9)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| mensagem | `Não foi possível gerar o PDF (${e?.message \|\| e}).` | GarantiaRelatorioTela.tsx:26 | sempre | GarantiaRelatorioTela.tsx:29 |
| janela | "modal-overlay" | GarantiaRelatorioTela.tsx:31 | sempre | GarantiaRelatorioTela.tsx:40 |
| botão ou clique | Botao: Semana anterior [onClick={() => setDia(somarDias(inicio, -7))}] | GarantiaRelatorioTela.tsx:36 | sempre | GarantiaRelatorioTela.tsx:40 |
| botão ou clique | Botao: Semana seguinte [onClick={() => setDia(somarDias(inicio, 7))}] | GarantiaRelatorioTela.tsx:38 | sempre | GarantiaRelatorioTela.tsx:42 |
| botão ou clique | Botao: Esta semana [onClick={() => setDia(hoje)}] | GarantiaRelatorioTela.tsx:39 | disabled={semanaDe(hoje).inicio === inicio} | GarantiaRelatorioTela.tsx:43 |
| campo | input "Escolher um dia da semana" | GarantiaRelatorioTela.tsx:40 | sempre | GarantiaRelatorioTela.tsx:44 |
| coluna | (sem texto) | GarantiaRelatorioTela.tsx:60 | NÃO (s.body.length === 0) | GarantiaRelatorioTela.tsx:55 |
| botão ou clique | Botao: Gerando… Baixar PDF [onClick={baixar}] | GarantiaRelatorioTela.tsx:74 | disabled={gerando} | GarantiaRelatorioTela.tsx:36 |
| botão ou clique | Botao: Fechar [onClick={onFechar}] | GarantiaRelatorioTela.tsx:75 | sempre | GarantiaRelatorioTela.tsx:37 |

## src/GarantiaProjeto.tsx (16)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| chega de fora | (window).__acnDeepLink = deepLink | GarantiaProjeto.tsx:28 | se deepLink | GarantiaProjeto.tsx:29 |
| campo | textarea {ph} | GarantiaProjeto.tsx:47 | sempre | GarantiaProjeto.tsx:47 |
| botão ou clique | Botao: Pedir a mudança à Engenharia [onClick={() => onEnviar(x)}] | GarantiaProjeto.tsx:56 | disabled={ocupado} | GarantiaProjeto.tsx:56 |
| botão ou clique | Botao: Cancelar [onClick={onCancelar}] | GarantiaProjeto.tsx:57 | sempre | GarantiaProjeto.tsx:57 |
| mensagem | `O pedido de mudança ${numero} FOI aberto no projeto "${projeto.titulo}", mas não foi possível registrá-lo no… | GarantiaProjeto.tsx:85 | se !x | GarantiaProjeto.tsx:85 |
| aviso ou selo | Não foi possível ler os projetos do Desenvolvimento ( ). | GarantiaProjeto.tsx:91 | estado.erro | GarantiaProjeto.tsx:91 |
| aviso ou selo | <Selo familia="info" ponto={false}> | GarantiaProjeto.tsx:102 | sempre | GarantiaProjeto.tsx:102 |
| aviso ou selo | Rev | GarantiaProjeto.tsx:103 | p.rev | GarantiaProjeto.tsx:103 |
| aviso ou selo | Liberado para a Produção Em desenvolvimento | GarantiaProjeto.tsx:104 | sempre | GarantiaProjeto.tsx:104 |
| aviso ou selo | Pausado | GarantiaProjeto.tsx:105 | p.situacao === 'pausada' | GarantiaProjeto.tsx:105 |
| aviso ou selo | Mudança em andamento | GarantiaProjeto.tsx:106 | p.mudancaEmAndamento | GarantiaProjeto.tsx:106 |
| botão ou clique | Botao: Abrir o projeto [onClick={() => irPara('engenharia', undefined, { contexto: 'desenvo…] | GarantiaProjeto.tsx:117 | sempre | GarantiaProjeto.tsx:117 |
| botão ou clique | Botao: Pedir mudança no projeto [onClick={() => setPedindoPara(p.id)}] | GarantiaProjeto.tsx:119 | pode && pedindoPara !== p.id E disabled={!pode.ok \|\| ocupado \|\| gravando} | GarantiaProjeto.tsx:119 |
| aviso ou selo | Não foi possível ler os atendimentos de garantia ( ). | GarantiaProjeto.tsx:146 | estado.erro | GarantiaProjeto.tsx:146 |
| aviso ou selo | <Selo familia={g.situacao === 'aberto' ? 'info' : 'ok'} ponto={false}> | GarantiaProjeto.tsx:151 | sempre | GarantiaProjeto.tsx:151 |
| botão ou clique | Botao: Abrir o atendimento [onClick={() => irPara('sac', { nome: 'acn:abrir-registro', detalhe:…] | GarantiaProjeto.tsx:154 | sempre | GarantiaProjeto.tsx:154 |

