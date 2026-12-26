# Inventário: etapa 14, Viagens

**Só desta tela:** `ViagensTab.tsx` (a tela e a janela da viagem), `ViagemAgendaTela.tsx`, `ViagemEntradas.tsx`, `ViagemRelatorioTela.tsx`, `ViagemSimuladorTela.tsx`, `ViagemFechamento.tsx`, `ViagemOs.tsx`, `ViagemDoEndereco.tsx` e as regras `ViagemAgenda.ts`, `ViagemCopia.ts`, `ViagemCorrecao.ts`, `ViagemFicha.ts`, `ViagemRelatorio.ts`, `ViagemSimulador.ts`.
**Aparecem também fora dela:** `ReservaDeVeiculoModal.tsx` (demanda geral), `ViagemProvisionamento.tsx` (a leitura da frota), `ViagemVinculos.tsx` (a faixa "Viagem ligada" no CRM, na licitação e na OS do SAC), `ViagemCampos.tsx`, `ViagemTituloDaVerba.tsx`.
**Telas em que a janela da viagem aparece:** Viagens, Financeiro › Pendências (só a parte do Financeiro), Adaptação e Telecom › Campo (botão da viagem) e qualquer tela, pelo endereço `#/viagem/<código>`.

Feito sobre `origin/main` f3306a9b, em 25/12/2026.

# Inventário

Feito sobre `origin/main` f3306a9b. Rascunho de `inventario.cjs`: conferir linha por linha, dizer a função em português e preencher o destino.

## src/ViagensTab.tsx (141)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| link e endereço | useEnderecoDaViagem(v, aoFechar) | ViagensTab.tsx:67 | sempre |  |
| mensagem | 'Dê um título à viagem.' | ViagensTab.tsx:136 | se pode.base && !String(v.titulo \|\| '').trim() |  |
| mensagem | 'Você não tem permissão para criar viagens.' | ViagensTab.tsx:137 | se !v.id && !pode.base |  |
| mensagem | `Não foi possível conferir as reservas do veículo (${rr.erro}); a viagem não saiu.` | ViagensTab.tsx:143 | se mov E se mov.para === 'andamento' E se rr.erro |  |
| mensagem | `Não foi possível mandar para "${rotuloDoStatus(mov.para)}": falta ${falta.join(', ')}.` | ViagensTab.tsx:147 | se mov E se falta.length |  |
| pergunta | `${mov.rotulo}: qual o motivo? (obrigatório)` | ViagensTab.tsx:151 | se mov?.pedeMotivo |  |
| mensagem | 'Não foi possível passar a viagem: o motivo é obrigatório.' | ViagensTab.tsx:153 | se mov?.pedeMotivo E se !t.trim() |  |
| pergunta | ['Conflito de datas:', '', ...frases, '', 'Iniciar a viagem mesmo assim?'].join(String.fromCharCode(10)) | ViagensTab.tsx:158 | se mov?.para === 'andamento' E frases.length |  |
| pergunta | 'O roteiro mudou depois do último cálculo: o km, o tempo e os custos gravados são os da rota ANTIGA.\n\nSalva… | ViagensTab.tsx:160 | !mov && pode.base && rotaVelha |  |
| pergunta | pedidoDeMotivo(corrigidos) | ViagensTab.tsx:165 | se corrigidos.length |  |
| mensagem | 'Não foi possível salvar a viagem: o motivo da correção é obrigatório.' | ViagensTab.tsx:167 | se corrigidos.length E se !t.trim() |  |
| mensagem | 'Não foi possível salvar a viagem: não deu para conferir as OS ligadas (' + au.erro + ').' | ViagensTab.tsx:177 | se pode.base && v.id E se au.erro |  |
| mensagem | 'Não foi possível salvar a viagem: ' + (error?.message \|\| (mov ? 'ela já mudou de coluna: feche e abra de n… | ViagensTab.tsx:225 | se error \|\| !data |  |
| pergunta | `Apagar a viagem "${v.titulo}"?\n\nIsso não pode ser desfeito.` | ViagensTab.tsx:231 | sempre |  |
| mensagem | 'Não foi possível apagar a viagem: ' + error.message | ViagensTab.tsx:233 | se error |  |
| mensagem | 'Orçamento copiado. É só colar na mensagem ou no e-mail.' | ViagensTab.tsx:239 | sempre |  |
| mensagem | 'Não foi possível copiar automaticamente. Use "Imprimir" ou selecione o texto na tela.' | ViagensTab.tsx:240 | sempre |  |
| mensagem | 'Roteiro copiado. É só colar na mensagem ou no e-mail.' | ViagensTab.tsx:244 | sempre |  |
| mensagem | 'Não foi possível copiar automaticamente. Use "Imprimir" ou selecione o texto na tela.' | ViagensTab.tsx:245 | sempre |  |
| mensagem | res.erro | ViagensTab.tsx:257 | se res.erro |  |
| mensagem | res.erro | ViagensTab.tsx:269 | se res.erro |  |
| mensagem | res.erro | ViagensTab.tsx:274 | se res.erro |  |
| mensagem | 'Salve as alterações da viagem antes de liberar a verba (a liberação vale o valor que está gravado).' | ViagensTab.tsx:280 | se JSON.stringify(v) !== fotoInicial.current |  |
| mensagem | 'Escolha a empresa que paga a verba (ACN ou DETECH) e salve a viagem antes de liberar.' | ViagensTab.tsx:281 | se !codigoDaEmpresa(inicial.verba_empresa) |  |
| pergunta | `Liberar a verba de ${fmtReais(Number(inicial.verba_total))}, paga pela ${rotuloDaEmpresa(inicial.verba_empre… | ViagensTab.tsx:282 | sempre |  |
| mensagem | res.erro | ViagensTab.tsx:286 | se res.erro |  |
| mensagem | 'Verba liberada.' | ViagensTab.tsx:287 | sempre |  |
| mensagem | res.erro | ViagensTab.tsx:293 | se res.erro |  |
| pergunta | 'Há alterações não salvas nesta viagem. Abrir o registro mesmo assim? O que não foi salvo se perde.' | ViagensTab.tsx:297 | JSON.stringify(v) !== fotoInicial.current |  |
| mensagem | 'Salve a viagem antes de gerar a OS.' | ViagensTab.tsx:304 | se !v.id |  |
| pergunta | 'Há alterações não salvas nesta viagem. Gerar a OS mesmo assim? O que não foi salvo se perde.' | ViagensTab.tsx:305 | JSON.stringify(v) !== fotoInicial.current |  |
| mensagem | 'Não foi possível gerar a OS: ' + r.erro + '.' | ViagensTab.tsx:307 | se r.erro |  |
| mensagem | 'Não foi possível gerar a OS: o navegador não deixou levar os dados ao SAC.' | ViagensTab.tsx:308 | se !abrirNovaOsNoSac(r.dados) |  |
| janela | "modal-overlay acn-vg-ov" | ViagensTab.tsx:313 | sempre |  |
| botão ou clique | Botao: "Copiar o link desta viagem" [onClick={() => copiarLinkDaViagemComAviso(v.id)}] | ViagensTab.tsx:318 | v.id |  |
| link e endereço | copiarLinkDaViagemComAviso(v.id) | ViagensTab.tsx:318 | v.id |  |
| botão ou clique | Botao: "Fechar" [onClick={aoFechar}] | ViagensTab.tsx:319 | sempre |  |
| aviso ou selo | Aberta pelo Financeiro: você altera só a parte do Financeiro (verba, pedágio, hotel e custo real). Se corrigi… | ViagensTab.tsx:325 | comoSetor === 'financeiro' |  |
| aviso ou selo | Você não tem a aba Viagens: pode preencher só a parte do seu setor, mais abaixo. O roteiro e os custos ficam … | ViagensTab.tsx:326 | NÃO (comoSetor === 'financeiro') E !pode.base |  |
| campo | input "Ex.: Entrega e treinamento — Prefeitura de Sorocaba" | ViagensTab.tsx:332 | sempre |  |
| campo | input "Data de saída" | ViagensTab.tsx:334 | sempre |  |
| campo | input "Horário de saída de cada dia" | ViagensTab.tsx:336 | sempre |  |
| campo | CampoNumero | ViagensTab.tsx:338 | sempre |  |
| campo | input | ViagensTab.tsx:342 | sempre |  |
| aviso ou selo | {coluna.ajuda} | ViagensTab.tsx:344 | sempre |  |
| aviso ou selo | A OP indica o destino: « ». Procurar no mapa | ViagensTab.tsx:361 | v.sugestao_destino && !v.paradas.length |  |
| botão ou clique | Botao: Procurar no mapa [onClick={() => setSemente({ texto: v.sugestao_destino, n: Date.now(…] | ViagensTab.tsx:361 | v.sugestao_destino && !v.paradas.length E pode.base |  |
| botão ou clique | Botao: trocar [onClick={() => set('origem', null)}] | ViagensTab.tsx:366 | v.origem |  |
| botão ou clique | BuscaDeEndereco: "Endereço ou cidade de saída, ex.: Itatiba, SP" [onEscolher={(p: Livre) => set('origem', p)}] | ViagensTab.tsx:367 | NÃO (v.origem) |  |
| campo | CampoNumero | ViagensTab.tsx:375 | sempre |  |
| botão ou clique | Botao: {`Subir a parada ${i + 1}`} [onClick={() => mover(i, -1)}] | ViagensTab.tsx:376 | disabled={i === 0} |  |
| botão ou clique | Botao: {`Descer a parada ${i + 1}`} [onClick={() => mover(i, 1)}] | ViagensTab.tsx:377 | disabled={i === v.paradas.length - 1} |  |
| botão ou clique | Botao: {`Tirar a parada ${i + 1}`} [onClick={() => set('paradas', v.paradas.filter((x: Livre) => x.id !…] | ViagensTab.tsx:378 | sempre |  |
| botão ou clique | BuscaDeEndereco: "Cidade ou endereço da parada, ex.: Campinas, SP" [onEscolher={(p: Livre) => set('paradas', … | ViagensTab.tsx:381 | sempre |  |
| campo | input | ViagensTab.tsx:387 | sempre |  |
| campo | input | ViagensTab.tsx:388 | sempre |  |
| botão ou clique | Botao: Calculando… Calcular rota [onClick={calcular}] | ViagensTab.tsx:391 | disabled={calculando \|\| !v.origem \|\| !v.paradas.length} |  |
| aviso ou selo | <Faixa tom="erro"> | ViagensTab.tsx:394 | erroRota |  |
| aviso ou selo | O roteiro mudou depois do último cálculo: recalcule a rota para o km, o tempo e os custos valerem. | ViagensTab.tsx:395 | rotaVelha && !erroRota |  |
| coluna | De | ViagensTab.tsx:398 | v.rota |  |
| coluna | Para | ViagensTab.tsx:398 | v.rota |  |
| coluna | Distância | ViagensTab.tsx:398 | v.rota |  |
| coluna | Tempo | ViagensTab.tsx:398 | v.rota |  |
| aviso ou selo | A rota guardada não corresponde às paradas da tela: recalcule a rota para o roteiro ficar certo. | ViagensTab.tsx:413 | roteiro E !roteiro.completo |  |
| aviso ou selo | O roteiro mudou depois do último cálculo: recalcule a rota para os dias valerem. | ViagensTab.tsx:414 | roteiro E rotaVelha && roteiro.completo |  |
| botão ou clique | Botao: Copiar roteiro [onClick={copiarRoteiro}] | ViagensTab.tsx:436 | roteiro |  |
| campo | CampoNumero | ViagensTab.tsx:444 | sempre |  |
| campo | CampoNumero | ViagensTab.tsx:445 | sempre |  |
| campo | CampoNumero | ViagensTab.tsx:446 | sempre |  |
| campo | CampoNumero | ViagensTab.tsx:447 | sempre |  |
| campo | CampoNumero | ViagensTab.tsx:448 | sempre |  |
| campo | CampoNumero | ViagensTab.tsx:449 | sempre |  |
| campo | CampoNumero {`automático (${r.noitesSugeridas})`} | ViagensTab.tsx:450 | sempre |  |
| campo | CampoNumero | ViagensTab.tsx:451 | sempre |  |
| campo | CampoNumero {`custo real (${fmtReais(r.custoPorKm)})`} | ViagensTab.tsx:452 | sempre |  |
| campo | CampoNumero | ViagensTab.tsx:453 | sempre |  |
| botão ou clique | Botao: Copiar texto [onClick={copiar}] | ViagensTab.tsx:479 | sempre |  |
| botão ou clique | Botao: Imprimir [onClick={() => abrirImpressao(v, r)}] | ViagensTab.tsx:480 | sempre |  |
| botão ou clique | Botao: Ficha da equipe [onClick={async () => { const aviso = await imprimirFichaDaViagem(v)…] | ViagensTab.tsx:481 | temProvisionamento(inicial \|\| v) |  |
| impressão ou planilha | imprimirFichaDaViagem | ViagensTab.tsx:481 | temProvisionamento(inicial \|\| v) |  |
| mensagem | aviso | ViagensTab.tsx:481 | temProvisionamento(inicial \|\| v) E se aviso |  |
| botão ou clique | Botao: Salvando… Salvar viagem [onClick={() => salvar()}] | ViagensTab.tsx:501 | disabled={salvando \|\| nadaParaSalvar} |  |
| botão ou clique | Botao: {'Grava a viagem e a passa para ' + rotuloDoStatus(m.para)} [onClick={() => salvar(m)}] | ViagensTab.tsx:503 | disabled={salvando} |  |
| botão ou clique | Botao: Fechar [onClick={aoFechar}] | ViagensTab.tsx:506 | disabled={salvando} |  |
| botão ou clique | Botao: Apagar [onClick={apagar}] | ViagensTab.tsx:507 | podeApagar E disabled={salvando} |  |
| mensagem | `Não foi possível conferir as reservas do veículo (${rr.erro}); "${v.titulo}" não saiu.` | ViagensTab.tsx:521 | se m.para === 'andamento' E se rr.erro |  |
| mensagem | `Não foi possível mandar "${v.titulo}" para "${rotuloDoStatus(m.para)}": falta ${falta.join(', ')}. Abra a vi… | ViagensTab.tsx:525 | se falta.length |  |
| pergunta | `${m.rotulo} — "${v.titulo}": qual o motivo? (obrigatório)` | ViagensTab.tsx:528 | se m.pedeMotivo |  |
| mensagem | 'Não foi possível passar a viagem: o motivo é obrigatório.' | ViagensTab.tsx:530 | se m.pedeMotivo E se !t.trim() |  |
| mensagem | 'Não foi possível passar a viagem: ' + (error?.message \|\| 'ela já mudou de coluna; atualize a tela') | ViagensTab.tsx:537 | se error \|\| !data?.length |  |
| mensagem | `"${v.titulo}" agora está em ${rotuloDoStatus(m.para)}.` | ViagensTab.tsx:539 | sempre |  |
| arrastar | div: Roteiro ainda não montado dia(s) Falta para sair: ( , há dias nesta etapa · na equipe Motivo: sem valor … | ViagensTab.tsx:565 | sempre |  |
| botão ou clique | span: [onClick={e => e.stopPropagation()}] | ViagensTab.tsx:570 | sempre |  |
| menu | menu ⋯ | ViagensTab.tsx:571 | sempre |  |
| item de menu | 'Abrir a viagem' | ViagensTab.tsx:572 | sempre |  |
| item de menu | 'Duplicar a viagem' | ViagensTab.tsx:573 | permissoesDaViagem(currentUser).base |  |
| item de menu | 'Ficha da equipe (imprimir)' | ViagensTab.tsx:574 | temProvisionamento(v) |  |
| impressão ou planilha | imprimirFichaDaViagem | ViagensTab.tsx:574 | temProvisionamento(v) |  |
| mensagem | aviso | ViagensTab.tsx:574 | temProvisionamento(v) E se aviso |  |
| item de menu | m.rotulo | ViagensTab.tsx:575 | sempre |  |
| aviso ou selo | Falta para sair: ( , | ViagensTab.tsx:586 | alertaSaida |  |
| aviso ou selo | <Selo familia={recado.atraso ? 'erro' : 'neutro'} ponto={false}> | ViagensTab.tsx:589 | (recado \|\| parado >= 3) E recado |  |
| botão ou clique | span: [onClick={e => e.stopPropagation()}] | ViagensTab.tsx:602 | proximo |  |
| botão ou clique | Botao: [onClick={() => aoMover(v, proximo)}] | ViagensTab.tsx:602 | proximo |  |
| link e endereço | useAbaNoEndereco({ tela: 'viagens', permitida: (a: string) => !soSimulador \|\| a === 'simulador' }) | ViagensTab.tsx:621 | sempre |  |
| link e endereço | useFiltroNoEndereco({ tela: 'viagens', chave: 'saida', padrao: 'todas', validar: v => FILTROS_DE_SAIDA.some(f… | ViagensTab.tsx:625 | sempre |  |
| chega de fora | 'acn:viagens-mudaram' | ViagensTab.tsx:643 | sempre |  |
| chega de fora | pend = window.__acnDeepLink | ViagensTab.tsx:650 | sempre |  |
| chega de fora | window.__acnDeepLink = null | ViagensTab.tsx:654 | se pend?.viagemNova |  |
| mensagem | ligacoes.length ? 'Nova viagem aberta com as OPs e OS do Telecom que você marcou: confira o roteiro e a data … | ViagensTab.tsx:658 | se pend?.viagemNova |  |
| chega de fora | window.__acnDeepLink = null | ViagensTab.tsx:662 | sempre |  |
| mensagem | 'Não foi possível abrir a viagem: ' + (error?.message \|\| 'ela não foi encontrada (pode ter sido apagada).') | ViagensTab.tsx:664 | sempre |  |
| chega de fora | 'acn:abrir-registro' | ViagensTab.tsx:667 | sempre |  |
| mensagem | 'Nova viagem aberta com a simulação: confira o título e a data de saída e salve para criar a viagem.' | ViagensTab.tsx:684 | sempre |  |
| mensagem | 'Cópia aberta: confira a data de saída e salve para criar a viagem.' | ViagensTab.tsx:685 | sempre |  |
| mensagem | porque | ViagensTab.tsx:697 | se porque |  |
| botão ou clique | Botao: Frota [onClick={() => setFrotaAberta(true)}] | ViagensTab.tsx:705 | permissoesDaViagem(currentUser).base && !soSimulador |  |
| botão ou clique | Botao: Nova viagem [onClick={() => setEditando(viagemVazia())}] | ViagensTab.tsx:706 | permissoesDaViagem(currentUser).base && !soSimulador |  |
| aviso ou selo | Não foi possível ler as viagens ( ). | ViagensTab.tsx:709 | erro |  |
| botão ou clique | Botao: Tentar de novo [onClick={carregar}] | ViagensTab.tsx:709 | erro |  |
| aba ou filtro | Chips {[{ id: 'quadro', rotulo: 'Quadro' }, { id: 'lista', rotulo: 'Lista' }, { id: 'agenda', rotulo: 'Agenda… | ViagensTab.tsx:711 | !soSimulador |  |
| aba ou filtro | Chips {FILTROS_DE_SAIDA.map(f => ({ id: f.id, rotulo: `${f.rotulo} (${contagemSaida(f.id)})` }))} | ViagensTab.tsx:712 | !VISOES_SEM_FILTRO.includes(visao) |  |
| campo | input "Buscar título, cidade, OP/PV ou quem criou" | ViagensTab.tsx:715 | !VISOES_SEM_FILTRO.includes(visao) |  |
| arrastar | section: Nenhuma [onDragOver={e => { e.preventDefault(); if (soltarEm !== col.id) setSol… onDrop={e => soltar… | ViagensTab.tsx:727 | NÃO (visao === 'simulador') E NÃO (visao === 'custos') E NÃO (visao === 'agenda') E visao === 'quadro' |  |
| coluna | Viagem | ViagensTab.tsx:741 | NÃO (visao === 'simulador') E NÃO (visao === 'custos') E NÃO (visao === 'agenda') E NÃO (visao === 'quadro') |  |
| coluna | Etapa | ViagensTab.tsx:741 | NÃO (visao === 'simulador') E NÃO (visao === 'custos') E NÃO (visao === 'agenda') E NÃO (visao === 'quadro') |  |
| coluna | Saída | ViagensTab.tsx:741 | NÃO (visao === 'simulador') E NÃO (visao === 'custos') E NÃO (visao === 'agenda') E NÃO (visao === 'quadro') |  |
| coluna | Roteiro | ViagensTab.tsx:741 | NÃO (visao === 'simulador') E NÃO (visao === 'custos') E NÃO (visao === 'agenda') E NÃO (visao === 'quadro') |  |
| coluna | Veículo | ViagensTab.tsx:741 | NÃO (visao === 'simulador') E NÃO (visao === 'custos') E NÃO (visao === 'agenda') E NÃO (visao === 'quadro') |  |
| coluna | Dias | ViagensTab.tsx:741 | NÃO (visao === 'simulador') E NÃO (visao === 'custos') E NÃO (visao === 'agenda') E NÃO (visao === 'quadro') |  |
| coluna | Distância | ViagensTab.tsx:741 | NÃO (visao === 'simulador') E NÃO (visao === 'custos') E NÃO (visao === 'agenda') E NÃO (visao === 'quadro') |  |
| coluna | Orçamento | ViagensTab.tsx:741 | NÃO (visao === 'simulador') E NÃO (visao === 'custos') E NÃO (visao === 'agenda') E NÃO (visao === 'quadro') |  |
| coluna | Ligada a | ViagensTab.tsx:741 | NÃO (visao === 'simulador') E NÃO (visao === 'custos') E NÃO (visao === 'agenda') E NÃO (visao === 'quadro') |  |
| coluna | (sem texto) | ViagensTab.tsx:741 | NÃO (visao === 'simulador') E NÃO (visao === 'custos') E NÃO (visao === 'agenda') E NÃO (visao === 'quadro') |  |
| botão ou clique | tr: — — — — — — [onClick={() => setEditando(v)}] | ViagensTab.tsx:748 | NÃO (visao === 'simulador') E NÃO (visao === 'custos') E NÃO (visao === 'agenda') E NÃO (visao === 'quadro') |  |
| aviso ou selo | <Selo familia={col.familia} ponto={false}> | ViagensTab.tsx:750 | NÃO (visao === 'simulador') E NÃO (visao === 'custos') E NÃO (visao === 'agenda') E NÃO (visao === 'quadro') |  |
| botão ou clique | td: [onClick={e => e.stopPropagation()}] | ViagensTab.tsx:758 | NÃO (visao === 'simulador') E NÃO (visao === 'custos') E NÃO (visao === 'agenda') E NÃO (visao === 'quadro') |  |
| menu | menu ⋯ | ViagensTab.tsx:759 | NÃO (visao === 'simulador') E NÃO (visao === 'custos') E NÃO (visao === 'agenda') E NÃO (visao === 'quadro') |  |
| item de menu | 'Abrir a viagem' | ViagensTab.tsx:760 | NÃO (visao === 'simulador') E NÃO (visao === 'custos') E NÃO (visao === 'agenda') E NÃO (visao === 'quadro') |  |
| item de menu | 'Duplicar a viagem' | ViagensTab.tsx:761 | NÃO (visao === 'simulador') E NÃO (visao === 'custos') E NÃO (visao === 'agenda') E NÃO (visao === 'quadro') E permissoesDaViagem(currentUser).base |  |
| item de menu | m.rotulo | ViagensTab.tsx:762 | NÃO (visao === 'simulador') E NÃO (visao === 'custos') E NÃO (visao === 'agenda') E NÃO (visao === 'quadro') |  |

## src/ViagemProvisionamento.tsx (71)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| campo | SelectMultiplo "Escolha quem vai na viagem" | ViagemProvisionamento.tsx:86 | sempre |  |
| campo | select "Veículo da frota" | ViagemProvisionamento.tsx:91 | sempre |  |
| campo | input "vem do veículo escolhido" | ViagemProvisionamento.tsx:99 | readOnly=true |  |
| campo | CampoNumero | ViagemProvisionamento.tsx:100 | sempre |  |
| aviso ou selo | Conflito de datas. Confira as datas antes de a equipe sair. O sistema só avisa: quem decide é a Adaptação. | ViagemProvisionamento.tsx:103 | frasesDeConflito.length > 0 |  |
| campo | textarea "O que a equipe vai fazer no local (instalação, treinamento, ajuste…)" | ViagemProvisionamento.tsx:114 | sempre |  |
| campo | textarea "Número do contrato, cláusulas que a equipe precisa saber, quem assina no local…" | ViagemProvisionamento.tsx:116 | sempre |  |
| link | (sem texto) | ViagemProvisionamento.tsx:123 | sempre |  |
| botão ou clique | Botao: {`Tirar ${a.nome}`} [onClick={() => aoTirarContrato(i)}] | ViagemProvisionamento.tsx:124 | pode.comercial |  |
| campo | input | ViagemProvisionamento.tsx:130 | pode.comercial E v.id E disabled={subindoContrato} |  |
| campo | CampoNumero | ViagemProvisionamento.tsx:137 | sempre |  |
| aba ou filtro | Chips {[{ id: 'reembolso', rotulo: 'Reembolso' }, { id: 'convenio', rotulo: 'Convênio' }]} | ViagemProvisionamento.tsx:139 | sempre |  |
| aviso ou selo | em | ViagemProvisionamento.tsx:147 | situacaoVerba === 'liberada' |  |
| aviso ou selo | <Selo familia="atencao" ponto={false}> | ViagemProvisionamento.tsx:148 | situacaoVerba === 'mudou' && !noProvisionamento |  |
| aviso ou selo | mudou A verba mudou depois de liberada Verba ainda não liberada | ViagemProvisionamento.tsx:151 | noProvisionamento && (situacaoVerba === 'a_liberar' \|\| situacaoVerba === 'mudou') |  |
| botão ou clique | Botao: Liberando… Liberar verba [onClick={aoLiberarVerba}] | ViagemProvisionamento.tsx:152 | noProvisionamento && (situacaoVerba === 'a_liberar' \|\| situacaoVerba === 'mudou') E v.id E disabled={liberandoVerba} |  |
| campo | input "Nome do hotel" | ViagemProvisionamento.tsx:162 | sempre |  |
| campo | input "Telefone do hotel" | ViagemProvisionamento.tsx:164 | sempre |  |
| campo | input "Endereço do hotel" | ViagemProvisionamento.tsx:166 | sempre |  |
| campo | input "Número da reserva, café incluso, datas…" | ViagemProvisionamento.tsx:168 | sempre |  |
| pergunta | `Tirar o arquivo "${alvo.nome}" do contrato desta viagem?\n\nO arquivo sai da lista (continua guardado no arm… | ViagemProvisionamento.tsx:227 | sempre |  |
| mensagem | 'Informe o nome do veículo (por exemplo, "Strada branca").' | ViagemProvisionamento.tsx:270 | se !apelido |  |
| mensagem | 'Informe a placa no formato ABC-1234 ou ABC-1D23.' | ViagemProvisionamento.tsx:272 | se !/^[A-Z]{3}[0-9][A-Z0-9][0-9]{2}$/.test(placa) |  |
| mensagem | repetida ? 'Não foi possível salvar: já existe um veículo com essa placa na frota.' : 'Não foi possível salva… | ViagemProvisionamento.tsx:283 | se error \|\| !data?.length |  |
| mensagem | form.id ? 'Veículo atualizado.' : 'Veículo cadastrado.' | ViagemProvisionamento.tsx:287 | sempre |  |
| janela | "modal-overlay acn-vg-ov" | ViagemProvisionamento.tsx:293 | sempre |  |
| botão ou clique | Botao: "Fechar" [onClick={aoFechar}] | ViagemProvisionamento.tsx:297 | sempre |  |
| campo | input "Ex.: Strada branca" | ViagemProvisionamento.tsx:304 | sempre |  |
| campo | input "Ex.: Fiat Strada 1.4" | ViagemProvisionamento.tsx:306 | sempre |  |
| campo | input "ABC-1D23" | ViagemProvisionamento.tsx:308 | sempre |  |
| campo | CampoNumero | ViagemProvisionamento.tsx:309 | sempre |  |
| campo | input | ViagemProvisionamento.tsx:311 | sempre |  |
| botão ou clique | Botao: Salvando… Salvar veículo Cadastrar veículo [onClick={salvar}] | ViagemProvisionamento.tsx:313 | disabled={salvando} |  |
| botão ou clique | Botao: Cancelar a edição [onClick={() => setForm({ ...FORM_FROTA })}] | ViagemProvisionamento.tsx:314 | form.id |  |
| aviso ou selo | Não foi possível ler a frota ( ). | ViagemProvisionamento.tsx:319 | erro |  |
| botão ou clique | Botao: Tentar de novo [onClick={carregar}] | ViagemProvisionamento.tsx:319 | erro |  |
| aviso ou selo | Não foi possível ler as manutenções e o histórico de km ( ). O aviso de revisão não vale agora. | ViagemProvisionamento.tsx:322 | erroHistorico |  |
| botão ou clique | Botao: Tentar de novo [onClick={carregar}] | ViagemProvisionamento.tsx:322 | erroHistorico |  |
| aviso ou selo | Em uso | ViagemProvisionamento.tsx:332 | f.ativo |  |
| aviso ou selo | Inativo | ViagemProvisionamento.tsx:332 | NÃO (f.ativo) |  |
| aviso ou selo | vencida Revisão vencida Revisão perto | ViagemProvisionamento.tsx:334 | rev && (rev.estado === 'vencida' \|\| rev.estado === 'perto') |  |
| botão ou clique | Botao: {`Histórico de ${f.apelido}`} [onClick={() => setDetalhe(detalhe === f.id ? null : f.id)}] | ViagemProvisionamento.tsx:337 | sempre |  |
| botão ou clique | Botao: {`Editar ${f.apelido}`} [onClick={() => setForm({ ...f })}] | ViagemProvisionamento.tsx:338 | sempre |  |
| botão ou clique | Botao: Fechar [onClick={aoFechar}] | ViagemProvisionamento.tsx:351 | sempre |  |
| mensagem | erro | ViagemProvisionamento.tsx:373 | se erro |  |
| mensagem | 'Não foi possível registrar a manutenção: ' + (error?.message \|\| 'o banco não confirmou a gravação') | ViagemProvisionamento.tsx:378 | se error \|\| !data?.length |  |
| mensagem | 'Manutenção registrada.' | ViagemProvisionamento.tsx:380 | sempre |  |
| pergunta | `Apagar o registro "${m.tipo}" de ${new Date(m.data + 'T12:00:00').toLocaleDateString('pt-BR')}?\n\nUse só pa… | ViagemProvisionamento.tsx:386 | sempre |  |
| mensagem | 'Não foi possível apagar o registro: ' + (error?.message \|\| 'o banco não confirmou') | ViagemProvisionamento.tsx:388 | se error \|\| !data?.length |  |
| botão ou clique | Botao: "Fechar o histórico" [onClick={aoFechar}] | ViagemProvisionamento.tsx:396 | sempre |  |
| aviso ou selo | . | ViagemProvisionamento.tsx:398 | (rev.estado === 'vencida' \|\| rev.estado === 'perto') |  |
| coluna | Viagem | ViagemProvisionamento.tsx:405 | h.viagens.length > 0 |  |
| coluna | Saída | ViagemProvisionamento.tsx:405 | h.viagens.length > 0 |  |
| coluna | Km saída | ViagemProvisionamento.tsx:405 | h.viagens.length > 0 |  |
| coluna | Km volta | ViagemProvisionamento.tsx:405 | h.viagens.length > 0 |  |
| coluna | Rodado | ViagemProvisionamento.tsx:405 | h.viagens.length > 0 |  |
| coluna | Data | ViagemProvisionamento.tsx:418 | manutencoes.length > 0 |  |
| coluna | Tipo | ViagemProvisionamento.tsx:418 | manutencoes.length > 0 |  |
| coluna | Km | ViagemProvisionamento.tsx:418 | manutencoes.length > 0 |  |
| coluna | Custo | ViagemProvisionamento.tsx:418 | manutencoes.length > 0 |  |
| coluna | Próxima | ViagemProvisionamento.tsx:418 | manutencoes.length > 0 |  |
| coluna | (sem texto) | ViagemProvisionamento.tsx:418 | manutencoes.length > 0 |  |
| botão ou clique | Botao: {`Apagar o registro ${m.tipo}`} [onClick={() => apagar(m)}] | ViagemProvisionamento.tsx:426 | manutencoes.length > 0 |  |
| campo | input "Data da manutenção" | ViagemProvisionamento.tsx:435 | sempre |  |
| campo | select "Tipo da manutenção" | ViagemProvisionamento.tsx:437 | sempre |  |
| campo | CampoNumero | ViagemProvisionamento.tsx:439 | sempre |  |
| campo | CampoNumero | ViagemProvisionamento.tsx:440 | sempre |  |
| campo | CampoNumero | ViagemProvisionamento.tsx:441 | sempre |  |
| campo | input "Data da próxima revisão" | ViagemProvisionamento.tsx:443 | sempre |  |
| campo | input "Ex.: óleo e filtros, pastilha dianteira" | ViagemProvisionamento.tsx:445 | sempre |  |
| botão ou clique | Botao: Salvando… Registrar manutenção [onClick={registrar}] | ViagemProvisionamento.tsx:447 | disabled={salvando} |  |

## src/ViagemAgendaTela.tsx (9)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| botão ou clique | button: Uso interno · [onClick={() => aoAbrirReserva(b.reserva)}] | ViagemAgendaTela.tsx:41 | b.reserva |  |
| botão ou clique | button: {`${b.viagem.titulo} · ${rotuloDoStatus(statusDaViagem(b.viagem))}${(b.viagem.equipe \|\| []).length … | ViagemAgendaTela.tsx:46 | NÃO (b.reserva) |  |
| botão ou clique | Botao: Semana anterior [onClick={() => setInicio(somarDias(inicio, -7))}] | ViagemAgendaTela.tsx:72 | sempre |  |
| botão ou clique | Botao: Esta semana [onClick={() => setInicio(segundaDaSemana(hoje))}] | ViagemAgendaTela.tsx:73 | sempre |  |
| botão ou clique | Botao: Próxima semana [onClick={() => setInicio(somarDias(inicio, 7))}] | ViagemAgendaTela.tsx:74 | sempre |  |
| botão ou clique | Botao: Reservar veículo [onClick={() => setReservando({})}] | ViagemAgendaTela.tsx:76 | sempre |  |
| aviso ou selo | Não foi possível ler as reservas de veículo ( ); só aparecem as viagens. | ViagemAgendaTela.tsx:79 | erroReservas |  |
| aviso ou selo | Não foi possível ler a frota ( ); só aparecem os veículos que estão em viagens. | ViagemAgendaTela.tsx:80 | erroFrota |  |
| aviso ou selo | Conflito neste período: , aparece aparecem em duas viagens (ou numa viagem e num uso interno) ao mesmo tempo. | ViagemAgendaTela.tsx:81 | conflitos.length > 0 |  |

## src/ViagemEntradas.tsx (17)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| campo | input {placeholder} | ViagemEntradas.tsx:41 | sempre |  |
| botão ou clique | Botao: Buscando… Buscar [onClick={() => buscar()}] | ViagemEntradas.tsx:42 | disabled={buscando \|\| q.trim().length < 3} |  |
| botão ou clique | ItemDeLista: [onClick={() => { onEscolher({ id: novoId(), texto: c.texto, lat: c.…] | ViagemEntradas.tsx:48 | lista && lista.length > 0 |  |
| botão ou clique | Botao: Colar vários endereços [onClick={() => setAberto(true)}] | ViagemEntradas.tsx:88 | se !aberto |  |
| campo | textarea {'Campinas, SP\nRua das Flores 100, Sorocaba, SP\nRibeirão Preto, SP'} | ViagemEntradas.tsx:92 | disabled={buscando} |  |
| botão ou clique | Botao: `Buscando ${progresso!.feitos} de ${progresso!.total}…` `Buscar ${linhas.length \|\| ''} endereço(s)` … | ViagemEntradas.tsx:94 | disabled={buscando \|\| !linhas.length} |  |
| botão ou clique | Botao: Parar [onClick={() => { cancelar.current = true; }}] | ViagemEntradas.tsx:95 | buscando |  |
| botão ou clique | Botao: Fechar [onClick={() => { setAberto(false); setTexto(''); setAchados([]); se…] | ViagemEntradas.tsx:96 | disabled={buscando} |  |
| aviso ou selo | Não achei estas linhas (elas voltaram para a caixa acima; escreva a cidade e o estado, por exemplo "Sorocaba,… | ViagemEntradas.tsx:98 | falhas.length > 0 |  |
| campo | select {`Local escolhido para "${a.linha}"`} | ViagemEntradas.tsx:105 | achados.length > 0 |  |
| botão ou clique | Botao: {`Tirar "${a.linha}"`} [onClick={() => setAchados(l => l.filter((_, j) => j !== i))}] | ViagemEntradas.tsx:108 | achados.length > 0 |  |
| botão ou clique | Botao: Adicionar parada(s) [onClick={adicionar}] | ViagemEntradas.tsx:112 | achados.length > 0 E disabled={buscando} |  |
| campo | input {placeholder} | ViagemEntradas.tsx:128 | sempre |  |
| campo | CampoNumero | ViagemEntradas.tsx:129 | sempre |  |
| botão ou clique | Botao: "Tirar esta linha" [onClick={() => onChange(linhas.filter((x: Livre) => x.id !== l.id))}] | ViagemEntradas.tsx:130 | sempre |  |
| botão ou clique | Botao: Adicionar linha [onClick={() => onChange([...linhas, { id: novoId(), descricao: '', …] | ViagemEntradas.tsx:133 | sempre |  |
| mensagem | 'O navegador bloqueou a janela de impressão. Libere pop-ups para este site e tente de novo.' | ViagemEntradas.tsx:150 | se !w |  |

## src/ViagemRelatorioTela.tsx (21)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| aba ou filtro | Chips {[{ id: 'ano', rotulo: 'Este ano' }, { id: '90', rotulo: 'Últimos 90 dias' }, { id: 'tudo', rotulo: 'Tu… | ViagemRelatorioTela.tsx:22 | sempre |  |
| aviso ou selo | viagem(ns) finalizada(s) sem custo real lançado. A prestação de contas ainda não chegou ao Financeiro: , ` e … | ViagemRelatorioTela.tsx:27 | r.semCusto.length > 0 |  |
| botão ou clique | BotaoLink: [onClick={() => aoAbrir(v)}] | ViagemRelatorioTela.tsx:29 | r.semCusto.length > 0 |  |
| coluna | Viagem | ViagemRelatorioTela.tsx:48 | NÃO (t.viagens === 0) E NÃO (!r.estouraram.length) |  |
| coluna | Saída | ViagemRelatorioTela.tsx:48 | NÃO (t.viagens === 0) E NÃO (!r.estouraram.length) |  |
| coluna | Orçado | ViagemRelatorioTela.tsx:48 | NÃO (t.viagens === 0) E NÃO (!r.estouraram.length) |  |
| coluna | Gasto | ViagemRelatorioTela.tsx:48 | NÃO (t.viagens === 0) E NÃO (!r.estouraram.length) |  |
| coluna | Diferença | ViagemRelatorioTela.tsx:48 | NÃO (t.viagens === 0) E NÃO (!r.estouraram.length) |  |
| coluna | % | ViagemRelatorioTela.tsx:48 | NÃO (t.viagens === 0) E NÃO (!r.estouraram.length) |  |
| botão ou clique | tr: [onClick={() => aoAbrir(viagens.find((v: Livre) => v.id === l.id))}] | ViagemRelatorioTela.tsx:50 | NÃO (t.viagens === 0) E NÃO (!r.estouraram.length) |  |
| aviso ou selo | <Selo familia="erro" ponto={false}> | ViagemRelatorioTela.tsx:53 | NÃO (t.viagens === 0) E NÃO (!r.estouraram.length) |  |
| coluna | Mês | ViagemRelatorioTela.tsx:64 | NÃO (t.viagens === 0) |  |
| coluna | Viagens | ViagemRelatorioTela.tsx:64 | NÃO (t.viagens === 0) |  |
| coluna | Orçado | ViagemRelatorioTela.tsx:64 | NÃO (t.viagens === 0) |  |
| coluna | Gasto | ViagemRelatorioTela.tsx:64 | NÃO (t.viagens === 0) |  |
| coluna | Diferença | ViagemRelatorioTela.tsx:64 | NÃO (t.viagens === 0) |  |
| coluna | Veículo | ViagemRelatorioTela.tsx:73 | NÃO (t.viagens === 0) |  |
| coluna | Viagens | ViagemRelatorioTela.tsx:73 | NÃO (t.viagens === 0) |  |
| coluna | Km rodado | ViagemRelatorioTela.tsx:73 | NÃO (t.viagens === 0) |  |
| coluna | Gasto | ViagemRelatorioTela.tsx:73 | NÃO (t.viagens === 0) |  |
| coluna | R$/km | ViagemRelatorioTela.tsx:73 | NÃO (t.viagens === 0) |  |

## src/ViagemSimuladorTela.tsx (40)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| mensagem | 'Simulação copiada. É só colar na mensagem ou no e-mail.' | ViagemSimuladorTela.tsx:67 | sempre |  |
| mensagem | 'Não foi possível copiar automaticamente. Use "Imprimir" ou selecione o texto na tela.' | ViagemSimuladorTela.tsx:68 | sempre |  |
| pergunta | 'Limpar a simulação? O ponto de saída, as paradas e os custos digitados nesta tela saem (os valores de partid… | ViagemSimuladorTela.tsx:72 | alterada |  |
| aviso ou selo | Simulador de orçamento: use para estimar o custo de uma viagem sem criar a viagem . Nada que você preenche aq… | ViagemSimuladorTela.tsx:83 | sempre |  |
| campo | input "Ex.: Entrega e treinamento — Prefeitura de Sorocaba" | ViagemSimuladorTela.tsx:90 | sempre |  |
| campo | input "Data de saída" | ViagemSimuladorTela.tsx:92 | sempre |  |
| campo | input "Horário de saída de cada dia" | ViagemSimuladorTela.tsx:94 | sempre |  |
| campo | CampoNumero | ViagemSimuladorTela.tsx:96 | sempre |  |
| campo | select "vg-sim-veiculo" | ViagemSimuladorTela.tsx:98 | disabled={!frota.length} |  |
| botão ou clique | Botao: trocar [onClick={() => set('origem', null)}] | ViagemSimuladorTela.tsx:112 | v.origem |  |
| botão ou clique | BuscaDeEndereco: "Endereço ou cidade de saída, ex.: Itatiba, SP" [onEscolher={(p: Livre) => set('origem', p)}] | ViagemSimuladorTela.tsx:113 | NÃO (v.origem) |  |
| campo | CampoNumero | ViagemSimuladorTela.tsx:120 | sempre |  |
| botão ou clique | Botao: {`Subir a parada ${i + 1}`} [onClick={() => mover(i, -1)}] | ViagemSimuladorTela.tsx:121 | disabled={i === 0} |  |
| botão ou clique | Botao: {`Descer a parada ${i + 1}`} [onClick={() => mover(i, 1)}] | ViagemSimuladorTela.tsx:122 | disabled={i === v.paradas.length - 1} |  |
| botão ou clique | Botao: {`Tirar a parada ${i + 1}`} [onClick={() => set('paradas', v.paradas.filter((x: Livre) => x.id !…] | ViagemSimuladorTela.tsx:123 | sempre |  |
| botão ou clique | BuscaDeEndereco: "Cidade ou endereço da parada, ex.: Campinas, SP" [onEscolher={(p: Livre) => set('paradas', … | ViagemSimuladorTela.tsx:126 | sempre |  |
| campo | input | ViagemSimuladorTela.tsx:131 | sempre |  |
| campo | input | ViagemSimuladorTela.tsx:132 | sempre |  |
| botão ou clique | Botao: Calculando… Calcular rota [onClick={calcular}] | ViagemSimuladorTela.tsx:135 | disabled={calculando \|\| !v.origem \|\| !v.paradas.length} |  |
| aviso ou selo | <Faixa tom="erro"> | ViagemSimuladorTela.tsx:138 | erroRota |  |
| aviso ou selo | O roteiro mudou depois do último cálculo: recalcule a rota para o km, o tempo e os custos valerem. | ViagemSimuladorTela.tsx:139 | velha && !erroRota |  |
| coluna | De | ViagemSimuladorTela.tsx:142 | v.rota |  |
| coluna | Para | ViagemSimuladorTela.tsx:142 | v.rota |  |
| coluna | Distância | ViagemSimuladorTela.tsx:142 | v.rota |  |
| coluna | Tempo | ViagemSimuladorTela.tsx:142 | v.rota |  |
| campo | CampoNumero | ViagemSimuladorTela.tsx:156 | sempre |  |
| campo | CampoNumero | ViagemSimuladorTela.tsx:157 | sempre |  |
| campo | CampoNumero | ViagemSimuladorTela.tsx:158 | sempre |  |
| campo | CampoNumero | ViagemSimuladorTela.tsx:159 | sempre |  |
| campo | CampoNumero | ViagemSimuladorTela.tsx:160 | sempre |  |
| campo | CampoNumero | ViagemSimuladorTela.tsx:161 | sempre |  |
| campo | CampoNumero {`automático (${r.noitesSugeridas})`} | ViagemSimuladorTela.tsx:162 | sempre |  |
| campo | CampoNumero | ViagemSimuladorTela.tsx:163 | sempre |  |
| campo | CampoNumero {`custo real (${fmtReais(r.custoPorKm)})`} | ViagemSimuladorTela.tsx:164 | sempre |  |
| campo | CampoNumero | ViagemSimuladorTela.tsx:165 | sempre |  |
| aviso ou selo | Para o orçamento ter km, tempo, combustível, noites e alimentação falta: , . Os custos lançados à mão já entr… | ViagemSimuladorTela.tsx:175 | falta.length > 0 && !velha |  |
| botão ou clique | Botao: Copiar texto [onClick={copiar}] | ViagemSimuladorTela.tsx:193 | sempre |  |
| botão ou clique | Botao: Imprimir [onClick={() => abrirImpressao(v, r, { titulo: TITULO_DA_IMPRESSAO, …] | ViagemSimuladorTela.tsx:194 | sempre |  |
| botão ou clique | Botao: Limpar simulação [onClick={limpar}] | ViagemSimuladorTela.tsx:195 | sempre |  |
| botão ou clique | Botao: Criar a viagem a partir desta simulação [onClick={criar}] | ViagemSimuladorTela.tsx:199 | podeCriar |  |

## src/ViagemFechamento.tsx (12)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| campo | CampoNumero | ViagemFechamento.tsx:54 | sempre |  |
| campo | CampoNumero | ViagemFechamento.tsx:64 | sempre |  |
| campo | input "Ex.: pedágio pago em dinheiro, nota do hotel em anexo" | ViagemFechamento.tsx:67 | sempre |  |
| coluna | Item | ViagemFechamento.tsx:71 | sempre |  |
| coluna | Orçado | ViagemFechamento.tsx:71 | sempre |  |
| coluna | Real | ViagemFechamento.tsx:71 | sempre |  |
| coluna | Diferença | ViagemFechamento.tsx:71 | sempre |  |
| coluna | Comprovantes | ViagemFechamento.tsx:71 | sempre |  |
| link | {cp.nome} | ViagemFechamento.tsx:80 | sempre |  |
| botão ou clique | Botao: {`Tirar o comprovante ${cp.nome}`} [onClick={() => aoTirarComprovante(indice)}] | ViagemFechamento.tsx:81 | pode.financeiro |  |
| campo | input {`Anexar comprovante de ${l.rotulo}`} | ViagemFechamento.tsx:85 | pode.financeiro && v.id E disabled={subindoComprovante} |  |
| aviso ou selo | Falta comprovante de: , . Anexe a nota ou o recibo na linha de cada item. | ViagemFechamento.tsx:92 | semComprovante.length > 0 |  |

## src/ViagemOs.tsx (7)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| aviso ou selo | Não foi possível ler as OS desta viagem ( ). | ViagemOs.tsx:115 | erroLeitura |  |
| aviso ou selo | Esta viagem ainda não tem OS. Sem ela o técnico não tem o que o cliente assine. Use "Gerar OS desta viagem". … | ViagemOs.tsx:117 | !erroLeitura && !carregando && osLida.length === 0 |  |
| botão ou clique | BotaoLink: — [onClick={() => aoAbrir({ tipo: 'os', id: String(o.id), descricao: o…] | ViagemOs.tsx:124 | osLida.length > 0 |  |
| aviso ou selo | <Selo familia={SELO_FAMILIA[o.status] \|\| 'info'} ponto={false}> | ViagemOs.tsx:125 | osLida.length > 0 |  |
| botão ou clique | Botao: Imprimir [onClick={() => imprimirOs(o)}] | ViagemOs.tsx:127 | osLida.length > 0 |  |
| impressão ou planilha | imprimirOs | ViagemOs.tsx:127 | osLida.length > 0 |  |
| botão ou clique | Botao: Gerar OS desta viagem [onClick={aoGerar}] | ViagemOs.tsx:134 | podeGerar E disabled={semAbaSac} |  |

## src/ViagemVinculos.tsx (6)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| mensagem | 'Essa ligação já está na viagem.' | ViagemVinculos.tsx:26 | se lista.some((y: Livre) => y.tipo === x.tipo && String(y.id) === String(x.id)) |  |
| botão ou clique | BotaoLink: "Abrir o registro" [onClick={() => aoAbrir(x)}] | ViagemVinculos.tsx:39 | lista.length > 0 |  |
| botão ou clique | Botao: {`Tirar a ligação ${x.descricao}`} [onClick={() => tirar(x)}] | ViagemVinculos.tsx:42 | lista.length > 0 E NÃO ((x.tipo === 'op' && dasOps.has(String(x.id))) \|\| (x.tipo === 'os' && x.auto)) E pode.base |  |
| campo | VinculoPicker {null} | ViagemVinculos.tsx:48 | pode.base |  |
| chega de fora | (window).__acnDeepLink = { contexto: 'viagem', contextoId: viagem.id } | ViagemVinculos.tsx:65 | sempre |  |
| botão ou clique | Botao: "Abrir a viagem (precisa da aba Viagens)" [onClick={() => abrir(x)}] | ViagemVinculos.tsx:72 | sempre |  |

## src/ViagemTituloDaVerba.tsx (2)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| aviso ou selo | Título : | ViagemTituloDaVerba.tsx:58 | sempre |  |
| botão ou clique | Botao: Abrir nas Contas a pagar [onClick={() => abrirTituloNasContas(atual.numero)}] | ViagemTituloDaVerba.tsx:59 | podeAbrir |  |

## src/ReservaDeVeiculoModal.tsx (23)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| aviso ou selo | Não foi possível ler . O aviso de conflito não vale agora. | ReservaDeVeiculoModal.tsx:62 | erroLeitura |  |
| campo | select "Veículo da reserva" | ReservaDeVeiculoModal.tsx:66 | sempre |  |
| campo | input "Primeiro dia de uso" | ReservaDeVeiculoModal.tsx:71 | sempre |  |
| campo | input "Último dia de uso" | ReservaDeVeiculoModal.tsx:73 | sempre |  |
| campo | select "Motivo do uso" | ReservaDeVeiculoModal.tsx:75 | sempre |  |
| campo | input "Nome de quem vai usar" | ReservaDeVeiculoModal.tsx:80 | sempre |  |
| campo | input "Ex.: buscar as chapas no fornecedor, em Campinas" | ReservaDeVeiculoModal.tsx:82 | sempre |  |
| aviso ou selo | Conflito de datas. A reserva pode ser gravada mesmo assim; a viagem fica travada na saída ("A equipe saiu") a… | ReservaDeVeiculoModal.tsx:86 | !desabilitado && frasesDoConflito.length > 0 |  |
| mensagem | erro | ReservaDeVeiculoModal.tsx:108 | se erro |  |
| pergunta | ['Conflito de datas:', '', ...frasesDoConflito, '', 'A reserva será gravada e a viagem ficará travada na saíd… | ReservaDeVeiculoModal.tsx:109 | temConflito |  |
| mensagem | r.erro | ReservaDeVeiculoModal.tsx:113 | se r.erro |  |
| mensagem | nova ? 'Veículo reservado.' : 'Reserva atualizada.' | ReservaDeVeiculoModal.tsx:114 | sempre |  |
| pergunta | 'Cancelar a reserva: qual o motivo? (obrigatório)' | ReservaDeVeiculoModal.tsx:120 | sempre |  |
| mensagem | 'Não foi possível cancelar a reserva: o motivo é obrigatório.' | ReservaDeVeiculoModal.tsx:122 | se !m.trim() |  |
| mensagem | r.erro | ReservaDeVeiculoModal.tsx:126 | se r.erro |  |
| mensagem | 'Reserva cancelada.' | ReservaDeVeiculoModal.tsx:127 | sempre |  |
| janela | "modal-overlay acn-vg-ov" | ReservaDeVeiculoModal.tsx:132 | sempre |  |
| botão ou clique | Botao: "Fechar" [onClick={aoFechar}] | ReservaDeVeiculoModal.tsx:136 | sempre |  |
| aviso ou selo | Cancelada por — em : | ReservaDeVeiculoModal.tsx:140 | cancelada |  |
| aviso ou selo | Só quem fez a reserva, quem tem a aba Viagens e a direção podem mudar ou cancelar. | ReservaDeVeiculoModal.tsx:141 | !nova && !pode && !cancelada |  |
| botão ou clique | Botao: Salvando… Reservar veículo Salvar reserva [onClick={salvar}] | ReservaDeVeiculoModal.tsx:145 | pode && !cancelada E disabled={salvando} |  |
| botão ou clique | Botao: Cancelar a reserva [onClick={cancelar}] | ReservaDeVeiculoModal.tsx:146 | pode && !nova && !cancelada E disabled={salvando} |  |
| botão ou clique | Botao: Fechar [onClick={aoFechar}] | ReservaDeVeiculoModal.tsx:147 | sempre |  |

## src/ViagemCampos.tsx (2)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| campo | CampoMoeda {placeholder} | ViagemCampos.tsx:30 | dinheiro |  |
| campo | input {placeholder} | ViagemCampos.tsx:32 | NÃO (dinheiro) |  |

## src/ViagemDoEndereco.tsx (6)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| chega de fora | pend = window.__acnDeepLink | ViagemDoEndereco.tsx:47 | sempre |  |
| chega de fora | window.__acnDeepLink = null | ViagemDoEndereco.tsx:49 | sempre |  |
| link e endereço | abrirViagemPeloEndereco(String(pend.contextoId)) | ViagemDoEndereco.tsx:50 | sempre |  |
| chega de fora | 'acn:abrir-registro' | ViagemDoEndereco.tsx:52 | sempre |  |
| mensagem | r.erro ? `Não foi possível abrir a viagem: a leitura falhou (${r.erro}). Tente de novo.` : 'Não foi possível … | ViagemDoEndereco.tsx:67 | sempre |  |
| mensagem | `Não foi possível abrir a viagem: a leitura falhou (${e?.message \|\| 'sem resposta'}). Tente de novo.` | ViagemDoEndereco.tsx:74 | sempre |  |

## src/VeiculoNaNovaDemanda.tsx (1)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| campo | input | VeiculoNaNovaDemanda.tsx:23 | sempre |  |

