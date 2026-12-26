# Inventário: etapa 12, Logística — Fretes e retiradas (primeira fatia)

**Só desta tela:** `LogisticaTab.tsx` (nesta fatia, só a moldura e as abas), `FretesPanel.tsx`, `FretesQuadroTela.tsx`, `FretesNovo.tsx`, `RetiradasTela.tsx`, `SeriaisDaCarga.tsx`, `fretes.css`, `retiradas.css`.
**Compartilhados que ela usa:** `SaidaConjuntaTela.tsx` (o painel "Saídas conjuntas abertas" só aparece aqui; a janela é da etapa 2), `FotosDoEnvio.tsx`, `terceiros.css`.
**Telas em que aparece:** Logística › Fretes; `CamposDaRetiradaDoFob` também na embalagem (Almoxarifado e Telecom, já migrada).

Feito sobre `origin/main` 0aa9c245, em 25/12/2026.

**Mudou de forma (mesma condição, nada saiu):**

| antes | agora |
|---|---|
| visões Quadro, Lista e Retiradas | Quadro, Lista, Tabela e Retiradas. A Lista de antes (todas as colunas) chama-se Tabela (`?visao=tabela`); a Lista nova mostra o frete ao lado, só para ler, e o botão abre a janela do passo |
| Retiradas em tabela | Lista com a carga ao lado, ou Tabela; a escolha é lembrada neste navegador |
| aproveitamento de frete sempre aberto | uma linha com quantas oportunidades há; o clique abre os envios, o prazo e o Juntar |
| cinco números do alto em cartões grandes | os mesmos, numa linha baixa; os que filtram continuam filtrando |
| botão Atualizar com o nome | só o desenho, com o nome na dica |
| borda do cartão dizia entrada ou saída | o selo diz (Entrada, Saída); a borda vermelha é só de quem pede ação |
| selo Novo e faixa de cancelado em vermelho | azuis: não são alerta |
| no celular, colunas que rolam para o lado | uma etapa por vez, com as contagens |
| janela do frete numa coluna só | data, dados do transporte, CPF/CNPJ, embalagem e retirada ao lado; o passo no meio; botão principal primeiro no pé |
| cotações, aprovação, rastreio e canhoto | iguais, na janela |
| texto fixo "Demandas Recebidas — Logistica" embaixo de todas as abas | continua nas outras três; em Fretes não aparece (não aciona nada) |

**Consultas e gravações:** as mesmas; nenhuma mudou. A trava conta `ehDeSaida` uma vez a mais: a linha da Lista nova diz Saída ou Entrada (não é permissão).

# Inventário

Feito sobre `origin/main` 0aa9c245. Rascunho de `inventario.cjs`: conferir linha por linha, dizer a função em português e preencher o destino.

## src/FretesPanel.tsx (168)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| link e endereço | useFiltroNoEndereco({ tela: 'logistica', chave: 'visao', padrao: 'quadro', aba: 'fretes', validar: v => VISOE… | FretesPanel.tsx:91 | sempre | FretesPanel.tsx:100 |
| link e endereço | useFiltroNoEndereco({ tela: 'logistica', chave: 'direcao', padrao: 'todas', aba: 'fretes', validar: v => DIRE… | FretesPanel.tsx:92 | sempre | FretesPanel.tsx:100 |
| link e endereço | useFiltroNoEndereco({ tela: 'logistica', chave: 'filtro', padrao: 'todos', aba: 'fretes', validar: v => FILTR… | FretesPanel.tsx:93 | sempre | FretesPanel.tsx:100 |
| pergunta | `Juntar ${g.fretes.length} envios para ${g.regiao} numa carga só? ` + `Entregas entre ${g.dataMin.split('-').… | FretesPanel.tsx:145 | sempre | FretesPanel.tsx:156 |
| mensagem | 'Não foi possível agrupar os envios: ' + explicarErroDoBanco(error) | FretesPanel.tsx:163 | se error | FretesPanel.tsx:173 |
| mensagem | `Só ${(data \|\| []).length} de ${g.fretes.length} envios foram agrupados (alguém mexeu neles ou o banco recu… | FretesPanel.tsx:164 | se (data \|\| []).length !== g.fretes.length | FretesPanel.tsx:174 |
| mensagem | `${g.fretes.length} envios agrupados. Cote uma vez só para a carga inteira.` | FretesPanel.tsx:165 | sempre | FretesPanel.tsx:168 |
| pergunta | 'Desfazer este agrupamento? Os envios voltam a ser cotados separadamente.' | FretesPanel.tsx:170 | sempre | FretesPanel.tsx:169 |
| mensagem | 'Não foi possível desfazer o agrupamento: ' + explicarErroDoBanco(error) | FretesPanel.tsx:173 | se error | FretesPanel.tsx:183 |
| mensagem | 'Não foi possível ler os valores dos fretes (' + comValor.erro + '). Os valores podem aparecer vazios; atuali… | FretesPanel.tsx:190 | se comValor.erro | FretesPanel.tsx:200 |
| atualização periódica | intervaloVisivel(() => { void fetchAll(true); }, 60000) | FretesPanel.tsx:231 | sempre | FretesPanel.tsx:243 |
| chega de fora | pend = (window as Livre).__acnDeepLink | FretesPanel.tsx:239 | sempre | FretesPanel.tsx:244 |
| chega de fora | (window as Livre).__acnDeepLink = null | FretesPanel.tsx:241 | sempre | FretesPanel.tsx:252 |
| chega de fora | 'acn:abrir-registro' | FretesPanel.tsx:246 | sempre | FretesPanel.tsx:256 |
| mensagem | 'Informe a quantidade de volumes (pelo menos 1).' | FretesPanel.tsx:268 | se !(volumes >= 1) | FretesPanel.tsx:278 |
| mensagem | 'Informe o peso total (kg).' | FretesPanel.tsx:269 | se !(n(editEmb.peso) > 0) | FretesPanel.tsx:279 |
| mensagem | 'Informe as três medidas da embalagem (altura, largura e comprimento, em cm).' | FretesPanel.tsx:271 | se !(n(editEmb.altura) > 0 && n(editEmb.largura) > 0 && n(editEmb.comprimento) > 0) | FretesPanel.tsx:278 |
| mensagem | 'Não foi possível salvar a embalagem: ' + error.message | FretesPanel.tsx:279 | se error | FretesPanel.tsx:289 |
| mensagem | 'A embalagem do frete foi salva, mas a cópia na remessa da OP não: ' + erroRem.message | FretesPanel.tsx:291 | se erroRem | FretesPanel.tsx:301 |
| mensagem | 'Embalagem do frete atualizada.' | FretesPanel.tsx:292 | sempre | FretesPanel.tsx:302 |
| mensagem | r.erro \|\| 'Não foi possível gravar o CPF/CNPJ.' | FretesPanel.tsx:301 | se !r.ok | FretesPanel.tsx:311 |
| mensagem | r.semHistorico ? 'CPF/CNPJ gravado na OP, mas o histórico da OP não foi atualizado: ' + r.semHistorico : 'CPF… | FretesPanel.tsx:304 | sempre | FretesPanel.tsx:314 |
| mensagem | r.erro \|\| 'Não foi possível avisar o vendedor.' | FretesPanel.tsx:311 | se !r.ok | FretesPanel.tsx:321 |
| mensagem | `Pedido enviado na caixa de Menções de ${(r.avisados \|\| []).join(', ')}.` + (r.semHistorico ? ' (o andament… | FretesPanel.tsx:312 | sempre | FretesPanel.tsx:322 |
| mensagem | 'Não foi possível ler as cotações deste frete (' + explicarErroDoBanco(error) + '). Feche e abra o frete de n… | FretesPanel.tsx:320 | se error | FretesPanel.tsx:330 |
| mensagem | 'Não foi possível ler os valores das cotações (' + cotComValor.erro + ').' | FretesPanel.tsx:323 | se cotComValor.erro | FretesPanel.tsx:333 |
| mensagem | 'Não foi possível ler os níveis de aprovação (' + explicarErroDoBanco(erroAprov) + '). Feche e abra o frete d… | FretesPanel.tsx:328 | se f.status === 'Aguardando Aprovação' E se erroAprov | FretesPanel.tsx:338 |
| link e endereço | useRegistroNoEndereco({ tela: 'logistica', tipo: 'frete', rotulo: 'o pedido de frete', aberto: modalFrete?.id… | FretesPanel.tsx:370 | sempre | FretesPanel.tsx:379 |
| mensagem | 'Não foi possível ler o valor deste pedido de frete (' + v.erro + '). O resto está certo.' | FretesPanel.tsx:377 | se v.erro | FretesPanel.tsx:387 |
| mensagem | 'Informe ao menos o nome da transportadora e o valor.' | FretesPanel.tsx:387 | se !novaCotacao.transportadora_nome.trim() \|\| !novaCotacao.valor | FretesPanel.tsx:397 |
| mensagem | `Anexo muito grande (${(novoAnexoCotacao.size/1024/1024).toFixed(1)} MB). O limite é 10 MB.` | FretesPanel.tsx:390 | se novoAnexoCotacao && novoAnexoCotacao.size > 10 * 1024 * 1024 | FretesPanel.tsx:400 |
| mensagem | 'Não foi possível enviar o anexo da cotação: ' + res.error | FretesPanel.tsx:397 | se novoAnexoCotacao E se res.error | FretesPanel.tsx:407 |
| mensagem | 'Não foi possível salvar a cotação: ' + explicarErroDoBanco(error) | FretesPanel.tsx:412 | se error | FretesPanel.tsx:422 |
| pergunta | 'Remover esta cotação?' | FretesPanel.tsx:420 | sempre | FretesPanel.tsx:430 |
| mensagem | 'Não foi possível remover a cotação' + (error ? ': ' + explicarErroDoBanco(error) : ' (o banco não confirmou)… | FretesPanel.tsx:422 | se error \|\| !data \|\| data.length === 0 | FretesPanel.tsx:432 |
| mensagem | `O frete saiu, mas não foi possível liberar a OP ${r.opl \|\| ''} para o Comercial: ${r.erro}\nA OP continua … | FretesPanel.tsx:495 | se r.erro | FretesPanel.tsx:505 |
| mensagem | r.avancou ? `Frete em trânsito: a OP ${r.opl} seguiu para a liberação comercial.` : `Frete em trânsito. A OP … | FretesPanel.tsx:506 | sempre | FretesPanel.tsx:516 |
| mensagem | `Transportadora confirmada. A OP sai no mesmo dia que outras (saída conjunta ${numero \|\| ''}): o frete fica… | FretesPanel.tsx:512 | sempre | FretesPanel.tsx:522 |
| mensagem | 'Selecione a cotação vencedora.' | FretesPanel.tsx:518 | se !vencedoraId | FretesPanel.tsx:528 |
| mensagem | 'Informe a justificativa da cotação vencedora.' | FretesPanel.tsx:519 | se !justificativa.trim() | FretesPanel.tsx:529 |
| mensagem | 'Cotação vencedora inválida.' | FretesPanel.tsx:521 | se !vencedora | FretesPanel.tsx:531 |
| mensagem | AVISO_SEM_VALOR_DO_FRETE | FretesPanel.tsx:525 | se valorDaCotacaoOuNulo(vencedora) == null && !podeVerValores(currentUser) | FretesPanel.tsx:535 |
| mensagem | rastreio.erro | FretesPanel.tsx:529 | se rastreio.erro | FretesPanel.tsx:535 |
| mensagem | `Não foi possível conferir se a OP sai junto com outras (${grupo.erro}). Nada foi gravado: tente de novo.` | FretesPanel.tsx:541 | se niveis.length === 0 E se grupo.erro | FretesPanel.tsx:551 |
| mensagem | falha | FretesPanel.tsx:554 | se niveis.length === 0 E se falha | FretesPanel.tsx:565 |
| mensagem | falha | FretesPanel.tsx:575 | se falha | FretesPanel.tsx:586 |
| mensagem | 'Não foi possível criar os níveis de aprovação (' + explicarErroDoBanco(erroNiveis) + ').' + (voltou ? ' O fr… | FretesPanel.tsx:586 | se erroNiveis | FretesPanel.tsx:596 |
| mensagem | 'Transportadora escolhida: o valor passou da alçada, então o frete foi para "Aguardando aprovação" e os aprov… | FretesPanel.tsx:593 | sempre | FretesPanel.tsx:603 |
| mensagem | 'Você não tem autorização para aprovar este frete. Aguardando: ' + (quem \|\| '—') | FretesPanel.tsx:613 | se !souAprovadorParaFrete(nivelAtivo) | FretesPanel.tsx:623 |
| mensagem | erroResp ? 'Não foi possível registrar a aprovação: ' + explicarErroDoBanco(erroResp) : 'Este nível já foi re… | FretesPanel.tsx:624 | se erroResp \|\| !respondeu \|\| respondeu.length === 0 | FretesPanel.tsx:634 |
| mensagem | `Nível ${nivelAtivo.nivel} aprovado. O frete segue para o nível ${restantes[0].nivel}.` | FretesPanel.tsx:634 | se restantes && restantes.length > 0 | FretesPanel.tsx:646 |
| mensagem | `Todos os níveis aprovaram, mas não foi possível conferir se a OP sai junto com outras (${grupo.erro}). O fre… | FretesPanel.tsx:640 | se grupo.erro | FretesPanel.tsx:650 |
| mensagem | 'Todos os níveis aprovaram, mas o frete não passou para "' + (emGrupo ? 'Pronto para sair' : 'Em trânsito') +… | FretesPanel.tsx:649 | se falha | FretesPanel.tsx:659 |
| mensagem | 'Você não tem autorização para rejeitar este frete. Aguardando: ' + (quem \|\| '—') | FretesPanel.tsx:670 | se !souAprovadorParaFrete(nivelAtivo) | FretesPanel.tsx:680 |
| pergunta | 'Motivo da rejeição:' | FretesPanel.tsx:673 | sempre | FretesPanel.tsx:683 |
| mensagem | 'Informe o motivo da rejeição.' | FretesPanel.tsx:675 | se !motivo.trim() | FretesPanel.tsx:685 |
| mensagem | erroResp ? 'Não foi possível registrar a rejeição: ' + explicarErroDoBanco(erroResp) : 'Este nível já foi res… | FretesPanel.tsx:683 | se erroResp \|\| !respondeu \|\| respondeu.length === 0 | FretesPanel.tsx:693 |
| mensagem | 'A rejeição foi registrada, mas o frete não voltou para a cotação: ' + falha | FretesPanel.tsx:694 | se falha | FretesPanel.tsx:704 |
| mensagem | 'Aprovação rejeitada: o frete voltou para "Em cotação".' | FretesPanel.tsx:704 | sempre | FretesPanel.tsx:714 |
| mensagem | 'Não foi possível salvar o CT-e e o rastreio' + (error ? ': ' + explicarErroDoBanco(error) : ' (o banco não c… | FretesPanel.tsx:718 | se error \|\| !data \|\| data.length === 0 | FretesPanel.tsx:728 |
| mensagem | 'CT-e e rastreio salvos.' | FretesPanel.tsx:720 | sempre | FretesPanel.tsx:730 |
| mensagem | `Canhoto muito grande (${(canhotoFile.size/1024/1024).toFixed(1)} MB). O limite é 10 MB.` | FretesPanel.tsx:783 | se canhotoFile.size > 10 * 1024 * 1024 | FretesPanel.tsx:793 |
| mensagem | 'Não foi possível enviar o canhoto: ' + res.error | FretesPanel.tsx:788 | se res.error | FretesPanel.tsx:798 |
| mensagem | falha | FretesPanel.tsx:797 | se falha | FretesPanel.tsx:808 |
| mensagem | 'Frete entregue: o canhoto ficou guardado e o andamento do processo foi atualizado.' | FretesPanel.tsx:801 | sempre | FretesPanel.tsx:811 |
| mensagem | `Não foi possível conferir a saída conjunta da OP (${grupo.erro}). Nada foi gravado: tente de novo.` | FretesPanel.tsx:813 | se grupo.erro | FretesPanel.tsx:823 |
| mensagem | `Não foi possível ler a saída conjunta ${grupo.numero \|\| ''} (${lida.erro \|\| 'não encontrada'}). Nada foi… | FretesPanel.tsx:816 | se grupo.grupoId E se lida.erro \|\| !lida.saida | FretesPanel.tsx:826 |
| mensagem | `O frete sai junto com o grupo ${lida.saida.numero}, e o grupo ainda não está pronto: ${p.frase}.` | FretesPanel.tsx:818 | se grupo.grupoId E se !p.podeSair | FretesPanel.tsx:828 |
| pergunta | `Registrar a saída do frete "${modalFrete.descricao}"? Ele passa a "Em trânsito" agora.\n\nA OP não está mais… | FretesPanel.tsx:822 | sempre | FretesPanel.tsx:832 |
| mensagem | falha | FretesPanel.tsx:825 | se falha | FretesPanel.tsx:836 |
| mensagem | 'Este frete já está encerrado: não há o que cancelar.' | FretesPanel.tsx:835 | se !estaEmAberto(f) | FretesPanel.tsx:845 |
| pergunta | `Cancelar o frete "${f.descricao}"? Diga o motivo (pelo menos 5 letras).${esperaDaOp}` | FretesPanel.tsx:839 | sempre | FretesPanel.tsx:849 |
| mensagem | 'Diga o motivo do cancelamento (pelo menos 5 letras).' | FretesPanel.tsx:841 | se motivo.trim().length < 5 | FretesPanel.tsx:851 |
| mensagem | falha | FretesPanel.tsx:847 | se falha | FretesPanel.tsx:859 |
| mensagem | 'Frete cancelado.' | FretesPanel.tsx:852 | sempre | FretesPanel.tsx:862 |
| mensagem | 'A data prevista não é uma data válida.' | FretesPanel.tsx:861 | se nova && !(/^\d{4}-\d{2}-\d{2}$/.test(nova) && !Number.isNaN(Date.parse(nova + 'T12:00:00'))) | FretesPanel.tsx:871 |
| mensagem | 'Não foi possível mudar a data prevista' + (error ? ': ' + explicarErroDoBanco(error) : ' (o banco não confir… | FretesPanel.tsx:866 | se error \|\| !data \|\| data.length === 0 | FretesPanel.tsx:876 |
| mensagem | nova ? `Entrega reprogramada para ${dataBR(nova)}.` : 'Data prevista removida.' | FretesPanel.tsx:871 | sempre | FretesPanel.tsx:881 |
| mensagem | ok ? 'Pedido de cotação copiado: cole no e-mail ou no WhatsApp da transportadora.' : 'Não foi possível copiar… | FretesPanel.tsx:879 | sempre | FretesPanel.tsx:889 |
| mensagem | via.porque | FretesPanel.tsx:941 | se !via.pode | FretesPanel.tsx:951 |
| item de menu | s === 'cotacao' ? 'Abrir e cotar' : 'Abrir' | FretesPanel.tsx:949 | sempre | FretesPanel.tsx:960 |
| item de menu | 'Copiar pedido de cotação' | FretesPanel.tsx:950 | oculto=s !== 'cotacao' | FretesPanel.tsx:960 |
| item de menu | 'Abrir o rastreio' | FretesPanel.tsx:951 | oculto=!rastreio | FretesPanel.tsx:961 |
| item de menu | 'Desfazer o agrupamento da carga' | FretesPanel.tsx:952 | oculto=!f.grupo_envio_id \|\| !estaEmAberto(f) | FretesPanel.tsx:962 |
| item de menu | 'Cancelar frete' | FretesPanel.tsx:953 | oculto=!estaEmAberto(f) | FretesPanel.tsx:963 |
| campo | input "Buscar por frete, OP, destino, transportadora, CT-e, rastreio…" | FretesPanel.tsx:980 | sempre | FretesPanel.tsx:1212 |
| botão ou clique | Botao: Novo frete [onClick={() => setNovoAberto(direcao === 'inbound' ? 'inbound' : 'o…] | FretesPanel.tsx:981 | sempre | FretesPanel.tsx:1080 |
| botão ou clique | Botao: Atualizando… Atualizar [onClick={() => { void fetchAll(); }}] | FretesPanel.tsx:982 | disabled={loading} | FretesPanel.tsx:995 |
| aba ou filtro | Chips {DIRECOES.map(d => ({ id: d.id, rotulo: d.rotulo, titulo: d.dica, contagem: contagemDaDirecao[d.id], ic… | FretesPanel.tsx:988 | !emRetiradas | FretesPanel.tsx:1083 |
| aba ou filtro | Chips {[ { id: 'quadro', rotulo: 'Quadro', icone: mdiViewColumnOutline }, { id: 'lista', rotulo: 'Lista', ico… | FretesPanel.tsx:990 | sempre | FretesPanel.tsx:1072 |
| aba ou filtro | Chips {FILTROS_DO_QUADRO.map(x => ({ id: x.id, rotulo: x.rotulo, titulo: x.dica, contagem: x.id === 'todos' ?… | FretesPanel.tsx:998 | !emRetiradas | FretesPanel.tsx:1087 |
| campo | input | FretesPanel.tsx:1000 | !emRetiradas | FretesPanel.tsx:1089 |
| aviso ou selo | Não foi possível ler os fretes: . O quadro mostra o que foi lido da última vez. | FretesPanel.tsx:1005 | erroDeLeitura | FretesPanel.tsx:995 |
| botão ou clique | Botao: Tentar de novo [onClick={() => { void fetchAll(); }}] | FretesPanel.tsx:1005 | erroDeLeitura | FretesPanel.tsx:995 |
| aviso ou selo | frete s em trânsito sem entrega confirmada. O mais antigo é `, que saiu há ${maisAntigo.a!.dias} dia${maisAnt… | FretesPanel.tsx:1014 | lido && !emRetiradas && semEntregaLista.length > 0 && filtro !== 'sem-entrega' | FretesPanel.tsx:1004 |
| botão ou clique | Botao: Ver quais [onClick={() => setFiltro('sem-entrega')}] | FretesPanel.tsx:1014 | lido && !emRetiradas && semEntregaLista.length > 0 && filtro !== 'sem-entrega' | FretesPanel.tsx:1004 |
| campo | select {janelaDias} | FretesPanel.tsx:1037 | !emRetiradas && aproveitamentos.length > 0 | FretesPanel.tsx:1028 |
| botão ou clique | Botao: Agrupando... Juntar numa carga [onClick={() => { void juntarGrupo(g); }}] | FretesPanel.tsx:1056 | !emRetiradas && aproveitamentos.length > 0 E disabled={juntando === g.chave} | FretesPanel.tsx:1080 |
| botão ou clique | Botao: Registrar o primeiro frete [onClick={() => setNovoAberto('outbound')}] | FretesPanel.tsx:1079 | lido && !emRetiradas && fretes.length === 0 && !erroDeLeitura | FretesPanel.tsx:1108 |
| janela ou peça | NovoFreteModal: [onClose={() => setNovoAberto(false)}] | FretesPanel.tsx:1097 | novoAberto | FretesPanel.tsx:1132 |
| botão ou clique | div: Frete — — → — Vinculado a licitacao Licitação OP/OS : op_os opl FOB A OP está marcada como FOB — frete p… | FretesPanel.tsx:1105 | m && sitModal | FretesPanel.tsx:1108 |
| botão ou clique | Botao: "Copiar o link deste pedido de frete" [onClick={() => copiarLinkDoRegistroComAviso('logistica', 'frete… | FretesPanel.tsx:1110 | m && sitModal | FretesPanel.tsx:1146 |
| link e endereço | copiarLinkDoRegistroComAviso('logistica', 'frete', String(m.id), 'do pedido de frete') | FretesPanel.tsx:1110 | m && sitModal | FretesPanel.tsx:1146 |
| botão ou clique | BotaoFechar: [onClick={fecharModalFrete}] | FretesPanel.tsx:1111 | m && sitModal | FretesPanel.tsx:1139 |
| aviso ou selo | <Selo status={m.status} /> | FretesPanel.tsx:1117 | m && sitModal | FretesPanel.tsx:1143 |
| aviso ou selo | {x.dica} | FretesPanel.tsx:1118 | m && sitModal | FretesPanel.tsx:1144 |
| aviso ou selo | <Faixa tom="info" icone={mdiLightbulbOnOutline}> | FretesPanel.tsx:1127 | m && sitModal E dicaDoPasso && estaEmAberto(m) | FretesPanel.tsx:1146 |
| aviso ou selo | Vinculado a licitacao Licitação OP/OS : | FretesPanel.tsx:1130 | m && sitModal E m.vinculo_desc | FretesPanel.tsx:1146 |
| aviso ou selo | A OP está marcada como FOB — frete por conta do cliente . Em geral ela não passa por cotação: confirme com o … | FretesPanel.tsx:1140 | m && sitModal E opDoFrete?.frete_responsavel === 'FOB' | FretesPanel.tsx:1216 |
| aviso ou selo | Frete cancelado. | FretesPanel.tsx:1145 | m && sitModal E m.status === 'Cancelado' | FretesPanel.tsx:1271 |
| botão ou clique | Botao: Reprogramar [onClick={() => setNovaPrevista(diaDe(m.data_prevista) \\|\\| '')}] | FretesPanel.tsx:1152 | m && sitModal E estaEmAberto(m) E novaPrevista == null | FretesPanel.tsx:1153 |
| campo | input "Nova data prevista de entrega" | FretesPanel.tsx:1155 | m && sitModal E estaEmAberto(m) E NÃO (novaPrevista == null) | FretesPanel.tsx:1156 |
| botão ou clique | Botao: Salvando… Salvar data [onClick={() => { void reprogramarEntrega(); }}] | FretesPanel.tsx:1156 | m && sitModal E estaEmAberto(m) E NÃO (novaPrevista == null) E disabled={salvandoPrevista} | FretesPanel.tsx:1157 |
| botão ou clique | Botao: Cancelar [onClick={() => setNovaPrevista(null)}] | FretesPanel.tsx:1157 | m && sitModal E estaEmAberto(m) E NÃO (novaPrevista == null) E disabled={salvandoPrevista} | FretesPanel.tsx:1158 |
| aviso ou selo | O endereço da OP é diferente do deste frete: , CEP . Confira antes de despachar. | FretesPanel.tsx:1202 | m && sitModal E opDoFrete && m.direcao !== 'inbound' && m.status !== 'Entregue' && m.status !== 'Cancelado' && freteComOutroEndereco(m, opDoFrete) | FretesPanel.tsx:1227 |
| aviso ou selo | O CPF/CNPJ e o valor da NF-e podem estar incompletos aqui; feche e abra o frete de novo. | FretesPanel.tsx:1205 | m && sitModal E erroDadosDaOp | FretesPanel.tsx:1216 |
| aviso ou selo | A OP não tem o CPF/CNPJ do cliente (ele é pedido na abertura da OP de envio de material). Informe aqui ou peç… | FretesPanel.tsx:1210 | m && sitModal E opDoFrete && !m.cnpj_cpf_destinatario && (!docDaOp \|\| docDaOp.origem !== 'op') && !erroDadosDaOp E NÃO (docDaOp) | FretesPanel.tsx:1227 |
| botão ou clique | Botao: Gravar na OP [onClick={() => { void gravarDocumentoNaOp(docDaOp.documento); }}] | FretesPanel.tsx:1213 | m && sitModal E opDoFrete && !m.cnpj_cpf_destinatario && (!docDaOp \|\| docDaOp.origem !== 'op') && !erroDadosDaOp E docDaOp E disabled={!!ocupadoDoc} | FretesPanel.tsx:1209 |
| campo | input "CPF ou CNPJ do cliente" | FretesPanel.tsx:1216 | m && sitModal E opDoFrete && !m.cnpj_cpf_destinatario && (!docDaOp \|\| docDaOp.origem !== 'op') && !erroDadosDaOp E NÃO (docDaOp) | FretesPanel.tsx:1212 |
| botão ou clique | Botao: Salvar na OP [onClick={() => { const falha = erroDoDocumentoDoCliente(docDigitado…] | FretesPanel.tsx:1218 | m && sitModal E opDoFrete && !m.cnpj_cpf_destinatario && (!docDaOp \|\| docDaOp.origem !== 'op') && !erroDadosDaOp E NÃO (docDaOp) E disabled={!!ocupadoDoc \|\| !docDigitado} | FretesPanel.tsx:1241 |
| mensagem | falha | FretesPanel.tsx:1220 | m && sitModal E opDoFrete && !m.cnpj_cpf_destinatario && (!docDaOp \|\| docDaOp.origem !== 'op') && !erroDadosDaOp E NÃO (docDaOp) E se falha | FretesPanel.tsx:1216 |
| botão ou clique | Botao: Pedir ao vendedor [onClick={() => { void pedirDocumentoAoComercial(); }}] | FretesPanel.tsx:1225 | m && sitModal E opDoFrete && !m.cnpj_cpf_destinatario && (!docDaOp \|\| docDaOp.origem !== 'op') && !erroDadosDaOp E !docDaOp E disabled={!!ocupadoDoc} | FretesPanel.tsx:1221 |
| botão ou clique | Botao: Editar embalagem [onClick={abrirEdicaoEmbalagem}] | FretesPanel.tsx:1231 | m && sitModal E podeEditarEmbalagem(m) && !editEmb | FretesPanel.tsx:1227 |
| botão ou clique | Botao: Copiar pedido de cotação [onClick={() => { void copiarPedidoDeCotacao(m, { documentoDoCliente…] | FretesPanel.tsx:1233 | m && sitModal E sitModal === 'cotacao' | FretesPanel.tsx:1251 |
| aviso ou selo | Já há cotação(ões) neste frete: as transportadoras cotaram com as medidas antigas. Avise-as ou refaça a cotaç… | FretesPanel.tsx:1244 | m && sitModal E editEmb E cotacoes.length > 0 | FretesPanel.tsx:1278 |
| campo | input "emb-vol" | FretesPanel.tsx:1251 | m && sitModal E editEmb | FretesPanel.tsx:1305 |
| campo | input "Ex: 12,5" | FretesPanel.tsx:1256 | m && sitModal E editEmb | FretesPanel.tsx:1310 |
| campo | input "emb-alt" | FretesPanel.tsx:1261 | m && sitModal E editEmb | FretesPanel.tsx:1315 |
| campo | input "emb-larg" | FretesPanel.tsx:1266 | m && sitModal E editEmb | FretesPanel.tsx:1320 |
| campo | input "emb-comp" | FretesPanel.tsx:1271 | m && sitModal E editEmb | FretesPanel.tsx:1325 |
| botão ou clique | Botao: Salvando... Salvar embalagem [onClick={() => { void salvarEmbalagem(); }}] | FretesPanel.tsx:1276 | m && sitModal E editEmb E disabled={salvandoEmb} | FretesPanel.tsx:1331 |
| botão ou clique | Botao: Cancelar [onClick={() => setEditEmb(null)}] | FretesPanel.tsx:1279 | m && sitModal E editEmb E disabled={salvandoEmb} | FretesPanel.tsx:1334 |
| campo | input | FretesPanel.tsx:1297 | m && sitModal E sitModal === 'cotacao' E NÃO (loadingCotacoes) | FretesPanel.tsx:1352 |
| aviso ou selo | Menor valor | FretesPanel.tsx:1301 | m && sitModal E sitModal === 'cotacao' E NÃO (loadingCotacoes) E maisBarata === c.id | FretesPanel.tsx:1356 |
| aviso ou selo | Vencedora | FretesPanel.tsx:1302 | m && sitModal E sitModal === 'cotacao' E NÃO (loadingCotacoes) E vencedoraId === c.id | FretesPanel.tsx:1356 |
| link | (sem texto) | FretesPanel.tsx:1310 | m && sitModal E sitModal === 'cotacao' E NÃO (loadingCotacoes) E c.anexo_url | FretesPanel.tsx:1368 |
| botão ou clique | Botao: "Remover cotação" [onClick={(e) => { e.preventDefault(); void excluirCotacao(c.id); }}] | FretesPanel.tsx:1313 | m && sitModal E sitModal === 'cotacao' E NÃO (loadingCotacoes) | FretesPanel.tsx:1368 |
| campo | input {novaCotacao.transportadora_nome} | FretesPanel.tsx:1325 | m && sitModal E sitModal === 'cotacao' | FretesPanel.tsx:1326 |
| campo | CampoMoeda "Ex: 350,00" | FretesPanel.tsx:1330 | m && sitModal E sitModal === 'cotacao' | FretesPanel.tsx:1326 |
| campo | input {novaCotacao.condicao_pagamento} | FretesPanel.tsx:1336 | m && sitModal E sitModal === 'cotacao' | FretesPanel.tsx:1380 |
| campo | input "Ex: 3 dias úteis" | FretesPanel.tsx:1341 | m && sitModal E sitModal === 'cotacao' | FretesPanel.tsx:1380 |
| campo | input | FretesPanel.tsx:1348 | m && sitModal E sitModal === 'cotacao' | FretesPanel.tsx:1403 |
| botão ou clique | Botao: Enviando... Adicionar cotação [onClick={() => { void adicionarCotacao(); }}] | FretesPanel.tsx:1351 | m && sitModal E sitModal === 'cotacao' E disabled={enviandoCotacao} | FretesPanel.tsx:1406 |
| campo | textarea "Ex: Melhor prazo, apesar de não ser o menor valor..." | FretesPanel.tsx:1359 | m && sitModal E sitModal === 'cotacao' E cotacoes.length >= 1 | FretesPanel.tsx:1416 |
| aviso ou selo | Entrega prevista pela cotação: . `Passa do dia que a OP pediu (${dataBR(daOp)}). ` `A OP pediu até ${dataBR(d… | FretesPanel.tsx:1374 | m && sitModal E sitModal === 'cotacao' E cotacoes.length >= 1 && vencedoraId E prev E prev.ok | FretesPanel.tsx:1429 |
| aviso ou selo | A data prevista continua `a da OP (${dataBR(daOp)})` sem data ; use "Reprogramar" depois se precisar. | FretesPanel.tsx:1380 | m && sitModal E sitModal === 'cotacao' E cotacoes.length >= 1 && vencedoraId E prev E NÃO (prev.ok) | FretesPanel.tsx:1429 |
| campo | input "fre-rastreio-codigo" | FretesPanel.tsx:1389 | m && sitModal E sitModal === 'cotacao' E cotacoes.length >= 1 && vencedoraId | FretesPanel.tsx:1444 |
| campo | input "https://" | FretesPanel.tsx:1393 | m && sitModal E sitModal === 'cotacao' E cotacoes.length >= 1 && vencedoraId | FretesPanel.tsx:1448 |
| aviso ou selo | Aprovado | FretesPanel.tsx:1415 | m && sitModal E sitModal === 'aprovacao' E a.status === 'aprovado' | FretesPanel.tsx:1469 |
| aviso ou selo | Rejeitado | FretesPanel.tsx:1415 | m && sitModal E sitModal === 'aprovacao' E NÃO (a.status === 'aprovado') E a.status === 'rejeitado' | FretesPanel.tsx:1469 |
| aviso ou selo | Nível — : esperando a sua resposta. aguardando aprovação de , — . | FretesPanel.tsx:1421 | m && sitModal E sitModal === 'aprovacao' E nivelAtivo | FretesPanel.tsx:1435 |
| aviso ou selo | Não há nível de aprovação pendente para este frete. Atualize o quadro; se continuar assim, chame o suporte. | FretesPanel.tsx:1425 | m && sitModal E sitModal === 'aprovacao' E !nivelAtivo && !loadingCotacoes | FretesPanel.tsx:1435 |
| aviso ou selo | Saída conjunta : este frete sai no mesmo dia que os das outras OPs do grupo. . Registre a saída do grupo: tod… | FretesPanel.tsx:1442 | m && sitModal E sitModal === 'pronto' E sc && p | FretesPanel.tsx:1497 |
| aviso ou selo | A OP deste frete não está mais numa saída conjunta (foi tirada do grupo ou o grupo foi desfeito) , ou não foi… | FretesPanel.tsx:1443 | m && sitModal E sitModal === 'pronto' E NÃO (sc && p) | FretesPanel.tsx:1460 |
| campo | input "Ex: 35260812345678000199570010000012341234567890" | FretesPanel.tsx:1461 | m && sitModal E sitModal === 'transito' | FretesPanel.tsx:1448 |
| campo | input "Ex: BR123456789BR" | FretesPanel.tsx:1466 | m && sitModal E sitModal === 'transito' | FretesPanel.tsx:1516 |
| campo | input "https://..." | FretesPanel.tsx:1472 | m && sitModal E sitModal === 'transito' | FretesPanel.tsx:1516 |
| botão ou clique | Botao: Salvando... Salvar CT-e e rastreio [onClick={() => { void salvarRastreio(); }}] | FretesPanel.tsx:1475 | m && sitModal E sitModal === 'transito' E disabled={salvandoRastreio} | FretesPanel.tsx:1530 |
| campo | input | FretesPanel.tsx:1481 | m && sitModal E sitModal === 'transito' | FretesPanel.tsx:1536 |
| link | Ver rastreio | FretesPanel.tsx:1497 | m && sitModal E sitModal === 'entregue' E /^https?:\/\//i.test(String(m.url_rastreio ?? '').trim()) | FretesPanel.tsx:1552 |
| link | Ver canhoto ( ) | FretesPanel.tsx:1500 | m && sitModal E sitModal === 'entregue' E m.canhoto_url | FretesPanel.tsx:1555 |
| botão ou clique | Botao: Cancelar frete [onClick={() => { void cancelarEFechar(); }}] | FretesPanel.tsx:1508 | m && sitModal E estaEmAberto(m) | FretesPanel.tsx:1266 |
| botão ou clique | Botao: Fechar [onClick={fecharModalFrete}] | FretesPanel.tsx:1509 | m && sitModal | FretesPanel.tsx:1264 |
| botão ou clique | Botao: Confirmando... Confirmar transportadora [onClick={() => { void confirmarFreteComVencedora(); }}] | FretesPanel.tsx:1513 | m && sitModal E sitModal === 'cotacao' E disabled={confirmando \|\| cotacoes.length === 0 \|\| !vencedoraId \|\| !justificativa.trim()} | FretesPanel.tsx:1241 |
| botão ou clique | Botao: Rejeitar [onClick={() => { void rejeitarNivelFreteAtivo(); }}] | FretesPanel.tsx:1520 | m && sitModal E sitModal === 'aprovacao' && nivelAtivo E disabled={respondendoAprovacao \|\| !possoAprovar} | FretesPanel.tsx:1251 |
| botão ou clique | Botao: Processando... Aprovar [onClick={() => { void aprovarNivelFreteAtivo(); }}] | FretesPanel.tsx:1521 | m && sitModal E sitModal === 'aprovacao' && nivelAtivo E disabled={respondendoAprovacao \|\| !possoAprovar} | FretesPanel.tsx:1248 |
| botão ou clique | Botao: Registrando… Registrar a saída do grupo Registrar a saída [onClick={() => { void registrarSaidaDoFrete… | FretesPanel.tsx:1527 | m && sitModal E sitModal === 'pronto' E disabled={registrandoSaida} | FretesPanel.tsx:1255 |
| botão ou clique | Botao: Enviando... Marcar como entregue (anexe o canhoto) Marcar como entregue [onClick={() => { void marcarE… | FretesPanel.tsx:1532 | m && sitModal E sitModal === 'transito' E disabled={!canhotoFile \|\| enviandoCanhoto} | FretesPanel.tsx:1260 |

## src/FretesQuadroTela.tsx (19)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| aviso ou selo | Saída Entrada | FretesQuadroTela.tsx:23 | sempre | FretesQuadroTela.tsx:29 |
| botão ou clique | button: {ligado ? 'Mostrar todos de novo' : 'Mostrar só estes'} [onClick={() => aoFiltrar(ligado ? 'todos' : … | FretesQuadroTela.tsx:61 | c.filtro | FretesQuadroTela.tsx:68 |
| arrastar | div: Novo (sem descrição) — — `Prev. ${prevista}` Sem data prevista — transito · rastreável [onDragStart={e =… | FretesQuadroTela.tsx:118 | sempre | FretesQuadroTela.tsx:124 |
| aviso ou selo | Novo | FretesQuadroTela.tsx:126 | novo | FretesQuadroTela.tsx:134 |
| menu | "Mais ações do frete" | FretesQuadroTela.tsx:127 | sempre | FretesQuadroTela.tsx:131 |
| aviso ou selo | {x.dica} | FretesQuadroTela.tsx:148 | selos.length > 0 | FretesQuadroTela.tsx:149 |
| botão ou clique | Botao: [onClick={e => { e.stopPropagation(); aoAbrir(f); }}] | FretesQuadroTela.tsx:151 | sempre | FretesQuadroTela.tsx:205 |
| arrastar | section: ` · ${reais(soma)}` [onDragOver={e => { e.preventDefault(); if (soltarEm !== col.id) setSol… onDrop=… | FretesQuadroTela.tsx:175 | sempre | FretesQuadroTela.tsx:175 |
| coluna | Sentido | FretesQuadroTela.tsx:209 | sempre | FretesQuadroTela.tsx:300 |
| coluna | Frete | FretesQuadroTela.tsx:209 | sempre | FretesQuadroTela.tsx:300 |
| coluna | Transportadora | FretesQuadroTela.tsx:209 | sempre | FretesQuadroTela.tsx:300 |
| coluna | Valor | FretesQuadroTela.tsx:209 | verValor | FretesQuadroTela.tsx:300 |
| coluna | Situação | FretesQuadroTela.tsx:209 | sempre | FretesQuadroTela.tsx:300 |
| coluna | Datas | FretesQuadroTela.tsx:209 | sempre | FretesQuadroTela.tsx:300 |
| coluna | Ações | FretesQuadroTela.tsx:209 | sempre | FretesQuadroTela.tsx:300 |
| aviso ou selo | <Selo status={f.status} /> | FretesQuadroTela.tsx:228 | sempre | FretesQuadroTela.tsx:319 |
| aviso ou selo | {x.dica} | FretesQuadroTela.tsx:229 | selos.length > 0 | FretesQuadroTela.tsx:320 |
| botão ou clique | Botao: [onClick={() => aoAbrir(f)}] | FretesQuadroTela.tsx:238 | sempre | FretesQuadroTela.tsx:329 |
| menu | "Mais ações do frete" | FretesQuadroTela.tsx:239 | sempre | FretesQuadroTela.tsx:330 |

## src/FretesNovo.tsx (27)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| campo | input "Buscar OP/OS por número ou cliente..." | FretesNovo.tsx:83 | sempre | FretesNovo.tsx:84 |
| campo | input "Buscar licitação por número ou nome do projeto..." | FretesNovo.tsx:140 | sempre | FretesNovo.tsx:141 |
| mensagem | 'Frete registrado: ele já está na coluna "Em cotação".' | FretesNovo.tsx:209 | sempre | FretesNovo.tsx:210 |
| botão ou clique | div: Novo frete Sentido do frete Entrada: a carga chega na ACN (uma compra, uma devolução). Saída: a carga sa… | FretesNovo.tsx:215 | sempre | FretesNovo.tsx:218 |
| botão ou clique | BotaoFechar: [onClick={onClose}] | FretesNovo.tsx:219 | sempre | FretesNovo.tsx:218 |
| aba ou filtro | Chips {[ { id: 'outbound', rotulo: 'Saída (outbound)', icone: mdiTrayArrowUp, titulo: 'A carga sai da ACN: ve… | FretesNovo.tsx:224 | sempre | FretesNovo.tsx:224 |
| campo | input "O que está sendo transportado" | FretesNovo.tsx:233 | sempre | FretesNovo.tsx:233 |
| campo | input "Cidade / UF ou quem envia" | FretesNovo.tsx:238 | sempre | FretesNovo.tsx:238 |
| campo | input "Cidade / UF ou quem recebe" | FretesNovo.tsx:240 | sempre | FretesNovo.tsx:240 |
| campo | input "nf-prev" | FretesNovo.tsx:242 | sempre | FretesNovo.tsx:242 |
| aba ou filtro | Chips {[ { id: 'livre', rotulo: 'Só texto livre' }, { id: 'op_os', rotulo: 'Vincular a OP/OS', icone: mdiLink… | FretesNovo.tsx:248 | sempre | FretesNovo.tsx:248 |
| campo | select "nf-pc" | FretesNovo.tsx:270 | pedidosCompra.length > 0 | FretesNovo.tsx:270 |
| campo | CampoCep | FretesNovo.tsx:284 | sempre | FretesNovo.tsx:284 |
| campo | CampoCep | FretesNovo.tsx:285 | sempre | FretesNovo.tsx:285 |
| campo | CampoMoeda "Ex: 1500,00" | FretesNovo.tsx:287 | sempre | FretesNovo.tsx:287 |
| campo | input "nf-vol" | FretesNovo.tsx:291 | sempre | FretesNovo.tsx:291 |
| campo | input "Ex: 12,5" | FretesNovo.tsx:293 | sempre | FretesNovo.tsx:293 |
| campo | input "nf-alt" | FretesNovo.tsx:295 | sempre | FretesNovo.tsx:295 |
| campo | input "nf-larg" | FretesNovo.tsx:297 | sempre | FretesNovo.tsx:297 |
| campo | input "nf-comp" | FretesNovo.tsx:299 | sempre | FretesNovo.tsx:299 |
| campo | input "nf-pag" | FretesNovo.tsx:303 | sempre | FretesNovo.tsx:303 |
| campo | input "nf-rem" | FretesNovo.tsx:305 | sempre | FretesNovo.tsx:305 |
| campo | input "nf-dst" | FretesNovo.tsx:307 | sempre | FretesNovo.tsx:307 |
| aviso ou selo | Dá para registrar agora, mas ainda falta , . O frete vai para "Em cotação" com o selo "Falta peso ou medidas"… | FretesNovo.tsx:312 | falta.length > 0 | FretesNovo.tsx:312 |
| aviso ou selo | <Faixa tom="erro"> | FretesNovo.tsx:316 | erro | FretesNovo.tsx:219 |
| botão ou clique | Botao: Cancelar [onClick={onClose}] | FretesNovo.tsx:319 | disabled={salvando} | FretesNovo.tsx:219 |
| botão ou clique | Botao: Salvando… Registrar frete [onClick={criar}] | FretesNovo.tsx:320 | disabled={salvando} | FretesNovo.tsx:218 |

## src/RetiradasTela.tsx (62)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| mensagem | 'Coleta combinada registrada.' | RetiradasTela.tsx:49 | sempre | RetiradasTela.tsx:53 |
| botão ou clique | div: Coleta combinada para Dia e hora que o cliente, a transportadora ou o motorista vem buscar. Deixe vazio … | RetiradasTela.tsx:55 | sempre | RetiradasTela.tsx:62 |
| botão ou clique | BotaoFechar: [onClick={onClose}] | RetiradasTela.tsx:57 | sempre | RetiradasTela.tsx:66 |
| campo | input "ret-comb-quando" | RetiradasTela.tsx:61 | sempre | RetiradasTela.tsx:67 |
| campo | input "Cliente, transportadora, motorista…" | RetiradasTela.tsx:66 | sempre | RetiradasTela.tsx:72 |
| campo | input "Opcional" | RetiradasTela.tsx:70 | sempre | RetiradasTela.tsx:76 |
| aviso ou selo | <Faixa tom="erro"> | RetiradasTela.tsx:72 | erro | RetiradasTela.tsx:62 |
| botão ou clique | Botao: Cancelar [onClick={onClose}] | RetiradasTela.tsx:75 | disabled={salvando} | RetiradasTela.tsx:62 |
| botão ou clique | Botao: Registrando… Combinar a coleta [onClick={() => { void gravar(); }}] | RetiradasTela.tsx:76 | disabled={salvando} | RetiradasTela.tsx:61 |
| mensagem | `Carga retirada registrada. ${frases.join(' ')}` | RetiradasTela.tsx:113 | se frases.length | RetiradasTela.tsx:115 |
| mensagem | 'Carga retirada registrada.' | RetiradasTela.tsx:114 | sempre | RetiradasTela.tsx:115 |
| mensagem | falhaDaFoto | RetiradasTela.tsx:115 | se falhaDaFoto | RetiradasTela.tsx:116 |
| botão ou clique | div: Quando a carga saiu * Volumes conferidos na saída Quem retirou * Observação Cancelar Registrando… Regist… | RetiradasTela.tsx:121 | sempre | RetiradasTela.tsx:125 |
| botão ou clique | BotaoFechar: [onClick={onClose}] | RetiradasTela.tsx:123 | sempre | RetiradasTela.tsx:125 |
| campo | input "ret-reg-quando" | RetiradasTela.tsx:129 | sempre | RetiradasTela.tsx:132 |
| campo | input "Opcional" | RetiradasTela.tsx:133 | sempre | RetiradasTela.tsx:136 |
| campo | input "Nome de quem levou a carga" | RetiradasTela.tsx:138 | sempre | RetiradasTela.tsx:141 |
| campo | input "Opcional" | RetiradasTela.tsx:142 | sempre | RetiradasTela.tsx:145 |
| campo | CampoFotosDoEnvio | RetiradasTela.tsx:144 | desativado={salvando} | RetiradasTela.tsx:147 |
| aviso ou selo | <Faixa tom="erro"> | RetiradasTela.tsx:145 | erro | RetiradasTela.tsx:125 |
| botão ou clique | Botao: Cancelar [onClick={onClose}] | RetiradasTela.tsx:148 | disabled={salvando} | RetiradasTela.tsx:125 |
| botão ou clique | Botao: Registrando… Registrar a carga retirada [onClick={() => { void gravar(); }}] | RetiradasTela.tsx:149 | disabled={salvando} | RetiradasTela.tsx:124 |
| campo | input "ret-fob-quando" | RetiradasTela.tsx:167 | disabled={desativado} | RetiradasTela.tsx:165 |
| campo | input "Cliente, transportadora dele…" | RetiradasTela.tsx:171 | disabled={desativado} | RetiradasTela.tsx:169 |
| pergunta | 'Por que cancelar o registro desta retirada?\n\nO registro sai da vista (fica guardado no histórico) e dá par… | RetiradasTela.tsx:198 | sempre | RetiradasTela.tsx:196 |
| mensagem | r.erro | RetiradasTela.tsx:203 | se !r.ok | RetiradasTela.tsx:202 |
| mensagem | 'Registro da retirada cancelado.' | RetiradasTela.tsx:204 | sempre | RetiradasTela.tsx:202 |
| aviso ou selo | Não foi possível ler as retiradas: . Isso não quer dizer que ninguém tenha combinado ou registrado: atualize … | RetiradasTela.tsx:211 | lidas.erro | RetiradasTela.tsx:245 |
| aviso ou selo | {x.dica} | RetiradasTela.tsx:213 | selos.length > 0 | RetiradasTela.tsx:214 |
| botão ou clique | Botao: Carga retirada [onClick={() => setJanela('registrar')}] | RetiradasTela.tsx:225 | !retirou && podeAgir E disabled={!!lidas.erro} | RetiradasTela.tsx:223 |
| botão ou clique | Botao: Mudar a coleta combinada Combinar a coleta [onClick={() => setJanela('combinar')}] | RetiradasTela.tsx:226 | !retirou && podeAgir E disabled={!!lidas.erro} | RetiradasTela.tsx:224 |
| botão ou clique | Botao: Cancelar o registro [onClick={() => { void cancelar(); }}] | RetiradasTela.tsx:227 | retirada E disabled={cancelando} | RetiradasTela.tsx:225 |
| janela ou peça | JanelaDaCombinacao: [onClose={() => setJanela(null)}] | RetiradasTela.tsx:230 | janela === 'combinar' | RetiradasTela.tsx:229 |
| janela ou peça | JanelaDoRegistro: [onClose={() => setJanela(null)}] | RetiradasTela.tsx:234 | janela === 'registrar' | RetiradasTela.tsx:233 |
| link e endereço | useFiltroNoEndereco({ tela: 'logistica', chave: 'retirada', padrao: 'aguardando', aba: 'fretes', validar: v =… | RetiradasTela.tsx:247 | sempre | RetiradasTela.tsx:255 |
| pergunta | `Por que cancelar o registro da retirada da OP ${l.opl}?\n\nO registro sai da vista (fica guardado no históri… | RetiradasTela.tsx:262 | sempre | RetiradasTela.tsx:272 |
| mensagem | r.erro | RetiradasTela.tsx:265 | se !r.ok | RetiradasTela.tsx:276 |
| mensagem | 'Registro da retirada cancelado.' | RetiradasTela.tsx:266 | sempre | RetiradasTela.tsx:276 |
| item de menu | 'Registrar a carga retirada' | RetiradasTela.tsx:271 | oculto=l.situacao === 'retirada' E desativado=!podeAgirNaLinha(l) | RetiradasTela.tsx:282 |
| item de menu | l.retirada?.combinada_para ? 'Mudar a coleta combinada' : 'Combinar a coleta' | RetiradasTela.tsx:272 | oculto=l.situacao === 'retirada' E desativado=!podeAgirNaLinha(l) | RetiradasTela.tsx:283 |
| item de menu | 'Abrir o frete' | RetiradasTela.tsx:273 | oculto=!freteDe(l) | RetiradasTela.tsx:284 |
| item de menu | 'Cancelar o registro' | RetiradasTela.tsx:274 | oculto=!l.retirada | RetiradasTela.tsx:285 |
| aviso ou selo | Não foi possível ler as retiradas: . Isso não quer dizer que nenhuma carga esteja aguardando retirada. | RetiradasTela.tsx:280 | lidas.erro | RetiradasTela.tsx:339 |
| botão ou clique | Botao: Tentar de novo [onClick={aoRecarregar}] | RetiradasTela.tsx:280 | lidas.erro | RetiradasTela.tsx:339 |
| aviso ou selo | Não foi possível ler as OPs: . O cliente não aparece e o aviso "Retirada sem NF" não foi conferido. | RetiradasTela.tsx:285 | !lidas.erro && lidas.erroOps | RetiradasTela.tsx:339 |
| botão ou clique | Botao: Tentar de novo [onClick={aoRecarregar}] | RetiradasTela.tsx:285 | !lidas.erro && lidas.erroOps | RetiradasTela.tsx:339 |
| aviso ou selo | carga s com a coleta combinada já vencida. Ninguém registrou que saiu: confirme com quem ia retirar e use "Ca… | RetiradasTela.tsx:290 | !lidas.erro && resumo.atrasadas > 0 | RetiradasTela.tsx:349 |
| botão ou clique | Botao: Ver quais [onClick={() => setFiltro('aguardando')}] | RetiradasTela.tsx:290 | !lidas.erro && resumo.atrasadas > 0 E filtro !== 'aguardando' | RetiradasTela.tsx:349 |
| aba ou filtro | Chips {FILTROS_DAS_RETIRADAS.map(x => ({ id: x.id, rotulo: x.rotulo, titulo: x.dica, contagem: lidas.erro ? u… | RetiradasTela.tsx:295 | sempre | RetiradasTela.tsx:355 |
| coluna | Carga | RetiradasTela.tsx:309 | !carregando && visiveis.length > 0 | RetiradasTela.tsx:369 |
| coluna | Cliente | RetiradasTela.tsx:309 | !carregando && visiveis.length > 0 | RetiradasTela.tsx:369 |
| coluna | Coleta | RetiradasTela.tsx:309 | !carregando && visiveis.length > 0 | RetiradasTela.tsx:369 |
| coluna | Quem retira | RetiradasTela.tsx:309 | !carregando && visiveis.length > 0 | RetiradasTela.tsx:369 |
| coluna | Volumes | RetiradasTela.tsx:309 | !carregando && visiveis.length > 0 | RetiradasTela.tsx:369 |
| coluna | Situação | RetiradasTela.tsx:309 | !carregando && visiveis.length > 0 | RetiradasTela.tsx:369 |
| coluna | Ações | RetiradasTela.tsx:309 | !carregando && visiveis.length > 0 | RetiradasTela.tsx:369 |
| aviso ou selo | FOB FOB · o cliente retira CIF · transportadora | RetiradasTela.tsx:319 | !carregando && visiveis.length > 0 | RetiradasTela.tsx:298 |
| aviso ou selo | {s.dica} | RetiradasTela.tsx:334 | !carregando && visiveis.length > 0 E selos.length > 0 | RetiradasTela.tsx:388 |
| botão ou clique | Botao: Carga retirada [onClick={() => setJanela({ tipo: 'registrar', linha: l })}] | RetiradasTela.tsx:337 | !carregando && visiveis.length > 0 E l.situacao !== 'retirada' E disabled={!podeAgirNaLinha(l)} | RetiradasTela.tsx:296 |
| menu | "Mais ações da retirada" | RetiradasTela.tsx:338 | !carregando && visiveis.length > 0 | RetiradasTela.tsx:395 |
| janela ou peça | JanelaDaCombinacao: [onClose={() => setJanela(null)}] | RetiradasTela.tsx:349 | janela?.tipo === 'combinar' | RetiradasTela.tsx:406 |
| janela ou peça | JanelaDoRegistro: [onClose={() => setJanela(null)}] | RetiradasTela.tsx:356 | janela?.tipo === 'registrar' | RetiradasTela.tsx:413 |

## src/SaidaConjuntaTela.tsx (69)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| aviso ou selo | EMBALADA · SAI COM O GRUPO SAI JUNTO | SaidaConjuntaTela.tsx:32 | sempre | SaidaConjuntaTela.tsx:32 |
| pergunta | `Registrar a saída do grupo ${saida.numero}?\n\nSaem hoje, juntas: ${vivas.map(m => m.opl).join(', ')}.` + (c… | SaidaConjuntaTela.tsx:45 | sempre | SaidaConjuntaTela.tsx:45 |
| mensagem | `Não foi possível registrar a saída do grupo: ${r.erro}` | SaidaConjuntaTela.tsx:49 | se !r.ok | SaidaConjuntaTela.tsx:49 |
| mensagem | `Saída do grupo ${saida.numero} registrada: ${(r.dados?.liberadas \|\| []).join(', ')} seguiram juntas${r.dad… | SaidaConjuntaTela.tsx:50 | sempre | SaidaConjuntaTela.tsx:50 |
| campo | input "Buscar por OP, cliente ou destino…" | SaidaConjuntaTela.tsx:63 | sempre | SaidaConjuntaTela.tsx:63 |
| coluna | "Escolher" | SaidaConjuntaTela.tsx:69 | NÃO (lista.length === 0) | SaidaConjuntaTela.tsx:69 |
| coluna | OP | SaidaConjuntaTela.tsx:69 | NÃO (lista.length === 0) | SaidaConjuntaTela.tsx:69 |
| coluna | Cliente | SaidaConjuntaTela.tsx:69 | NÃO (lista.length === 0) | SaidaConjuntaTela.tsx:69 |
| coluna | Destino | SaidaConjuntaTela.tsx:69 | NÃO (lista.length === 0) | SaidaConjuntaTela.tsx:69 |
| coluna | Etapa | SaidaConjuntaTela.tsx:69 | NÃO (lista.length === 0) | SaidaConjuntaTela.tsx:69 |
| coluna | Frete | SaidaConjuntaTela.tsx:69 | NÃO (lista.length === 0) | SaidaConjuntaTela.tsx:69 |
| botão ou clique | tr: (esta) — — não respondido [onClick={() => trocar(c.id)}] | SaidaConjuntaTela.tsx:72 | NÃO (lista.length === 0) | SaidaConjuntaTela.tsx:72 |
| campo | input {`Escolher a OP ${c.opl}`} | SaidaConjuntaTela.tsx:73 | NÃO (lista.length === 0) E disabled={fixas.has(c.id)} | SaidaConjuntaTela.tsx:73 |
| aviso ou selo | <Selo status={c.status_geral} /> | SaidaConjuntaTela.tsx:77 | NÃO (lista.length === 0) | SaidaConjuntaTela.tsx:78 |
| mensagem | e | SaidaConjuntaTela.tsx:136 | se e | SaidaConjuntaTela.tsx:136 |
| mensagem | `Não foi possível pedir a saída conjunta: ${r.erro}` | SaidaConjuntaTela.tsx:138 | se !r.ok | SaidaConjuntaTela.tsx:138 |
| mensagem | `Saída conjunta ${r.dados?.numero \|\| ''} pedida: as ${marcadas.size} OPs saem no mesmo dia, cada uma com a … | SaidaConjuntaTela.tsx:139 | sempre | SaidaConjuntaTela.tsx:139 |
| mensagem | `Não foi possível incluir: ${r.erro}` | SaidaConjuntaTela.tsx:147 | se !r.ok | SaidaConjuntaTela.tsx:147 |
| mensagem | `${marcadas.size} OP(s) incluída(s) na saída conjunta ${saida.numero}.` | SaidaConjuntaTela.tsx:148 | sempre | SaidaConjuntaTela.tsx:148 |
| pergunta | `Tirar a OP ${opl} da saída conjunta ${saida.numero}? Diga o motivo (pelo menos 5 letras).` + (vivas <= 2 ? `… | SaidaConjuntaTela.tsx:156 | sempre | SaidaConjuntaTela.tsx:156 |
| mensagem | e | SaidaConjuntaTela.tsx:160 | se e | SaidaConjuntaTela.tsx:160 |
| mensagem | `Não foi possível tirar a OP: ${r.erro}` | SaidaConjuntaTela.tsx:162 | se !r.ok | SaidaConjuntaTela.tsx:162 |
| mensagem | `OP ${opl} tirada do grupo.` + (r.dados?.desfeito ? ' O grupo ficou com uma OP só e foi desfeito.' : '') + (l… | SaidaConjuntaTela.tsx:164 | sempre | SaidaConjuntaTela.tsx:164 |
| pergunta | `Desfazer a saída conjunta ${saida.numero}? As OPs passam a sair cada uma no seu tempo. Diga o motivo (pelo m… | SaidaConjuntaTela.tsx:170 | sempre | SaidaConjuntaTela.tsx:170 |
| mensagem | e | SaidaConjuntaTela.tsx:173 | se e | SaidaConjuntaTela.tsx:173 |
| mensagem | `Não foi possível desfazer: ${r.erro}` | SaidaConjuntaTela.tsx:175 | se !r.ok | SaidaConjuntaTela.tsx:175 |
| mensagem | `Saída conjunta ${saida.numero} desfeita.` + (lib.length ? ` Seguiram para a liberação: ${lib.join(', ')}.` :… | SaidaConjuntaTela.tsx:177 | sempre | SaidaConjuntaTela.tsx:177 |
| janela ou peça | JanelaVn: Lendo a saída conjunta… Não foi possível ler a saída conjunta: As OPs escolhidas saem no mesmo dia … | SaidaConjuntaTela.tsx:190 | sempre | SaidaConjuntaTela.tsx:190 |
| botão ou clique | Botao: Pedindo… `Sair no mesmo dia (${marcadas.size} OPs)` [onClick={() => { void pedir(); }}] | SaidaConjuntaTela.tsx:193 | pedindo && podePedir && estaEntre && candidatas E disabled={salvando \|\| !!erroDoPedido(marcadas.size)} | SaidaConjuntaTela.tsx:193 |
| botão ou clique | Botao: Registrar a saída do grupo [onClick={() => { void registrar(); }}] | SaidaConjuntaTela.tsx:199 | aberta && !pedindo && podeRegistrar && !incluindo && p E disabled={salvando \|\| !p.podeSair} | SaidaConjuntaTela.tsx:199 |
| botão ou clique | Botao: Incluir OPs [onClick={() => { setIncluindo(true); setMarcadas(new Set()); }}] | SaidaConjuntaTela.tsx:204 | aberta && !pedindo && podePedir && !incluindo E disabled={salvando} | SaidaConjuntaTela.tsx:204 |
| botão ou clique | Botao: Incluindo… `Incluir ${marcadas.size} OP(s)` [onClick={() => { void incluir(); }}] | SaidaConjuntaTela.tsx:207 | aberta && incluindo E disabled={salvando \|\| !marcadas.size} | SaidaConjuntaTela.tsx:207 |
| botão ou clique | Botao: Cancelar a inclusão [onClick={() => { setIncluindo(false); setMarcadas(new Set()); }}] | SaidaConjuntaTela.tsx:208 | aberta && incluindo E disabled={salvando} | SaidaConjuntaTela.tsx:208 |
| botão ou clique | Botao: Fechar [onClick={onClose}] | SaidaConjuntaTela.tsx:211 | disabled={salvando} | SaidaConjuntaTela.tsx:211 |
| botão ou clique | Botao: Desfazer o grupo [onClick={() => { void desfazer(); }}] | SaidaConjuntaTela.tsx:212 | aberta && !pedindo && podePedir && !incluindo E disabled={salvando} | SaidaConjuntaTela.tsx:212 |
| aviso ou selo | Não foi possível ler a saída conjunta: | SaidaConjuntaTela.tsx:215 | erro | SaidaConjuntaTela.tsx:215 |
| botão ou clique | Botao: Tentar de novo [onClick={() => { void ler(); }}] | SaidaConjuntaTela.tsx:215 | erro | SaidaConjuntaTela.tsx:215 |
| aviso ou selo | Só o Comercial, os gerentes e o Admin pedem a saída conjunta. | SaidaConjuntaTela.tsx:225 | pedindo E !podePedir | SaidaConjuntaTela.tsx:225 |
| aviso ou selo | Não foi possível ler as OPs que podem entrar: | SaidaConjuntaTela.tsx:226 | pedindo E erroCand | SaidaConjuntaTela.tsx:226 |
| botão ou clique | Botao: Tentar de novo [onClick={() => { void lerCandidatas(); }}] | SaidaConjuntaTela.tsx:226 | pedindo E erroCand | SaidaConjuntaTela.tsx:226 |
| aviso ou selo | Esta OP não pode entrar numa saída conjunta agora. Entram só OPs de envio de material que ainda não saíram, i… | SaidaConjuntaTela.tsx:229 | pedindo E candidatas && !estaEntre | SaidaConjuntaTela.tsx:229 |
| aviso ou selo | <FaixaVn tom="atencao"> | SaidaConjuntaTela.tsx:235 | pedindo E candidatas && estaEntre && podePedir E mistura | SaidaConjuntaTela.tsx:235 |
| campo | textarea "Ex.: o cliente vai receber tudo junto no mesmo dia" | SaidaConjuntaTela.tsx:238 | pedindo E candidatas && estaEntre && podePedir | SaidaConjuntaTela.tsx:238 |
| aviso ou selo | <Selo familia={saida.situacao === 'aberta' ? (p.podeSair ? 'ok' : 'info') : 'neutro'} ponto={false}> | SaidaConjuntaTela.tsx:249 | saida && !pedindo && p | SaidaConjuntaTela.tsx:249 |
| aviso ou selo | Todas as OPs estão prontas. Registre a saída do grupo: os fretes saem juntos. A Logística registra a saída do… | SaidaConjuntaTela.tsx:255 | saida && !pedindo && p E saida.situacao === 'aberta' | SaidaConjuntaTela.tsx:257 |
| aviso ou selo | Desfeita: | SaidaConjuntaTela.tsx:261 | saida && !pedindo && p E saida.situacao === 'desfeita' && saida.desfeita_motivo | SaidaConjuntaTela.tsx:261 |
| coluna | OP | SaidaConjuntaTela.tsx:265 | saida && !pedindo && p | SaidaConjuntaTela.tsx:265 |
| coluna | Cliente | SaidaConjuntaTela.tsx:265 | saida && !pedindo && p | SaidaConjuntaTela.tsx:265 |
| coluna | Destino | SaidaConjuntaTela.tsx:265 | saida && !pedindo && p | SaidaConjuntaTela.tsx:265 |
| coluna | Frete | SaidaConjuntaTela.tsx:265 | saida && !pedindo && p | SaidaConjuntaTela.tsx:265 |
| coluna | Situação no grupo | SaidaConjuntaTela.tsx:265 | saida && !pedindo && p | SaidaConjuntaTela.tsx:265 |
| coluna | Ações | SaidaConjuntaTela.tsx:265 | saida && !pedindo && p E aberta && podePedir | SaidaConjuntaTela.tsx:265 |
| aviso ou selo | {t.dica} | SaidaConjuntaTela.tsx:275 | saida && !pedindo && p E aberta | SaidaConjuntaTela.tsx:275 |
| botão ou clique | Botao: Tirar [onClick={() => { void tirar(m.id, m.opl); }}] | SaidaConjuntaTela.tsx:277 | saida && !pedindo && p E aberta && podePedir E disabled={salvando} | SaidaConjuntaTela.tsx:277 |
| aviso ou selo | Não foi possível ler as OPs que podem entrar: | SaidaConjuntaTela.tsx:289 | saida && !pedindo && p E aberta && incluindo E erroCand | SaidaConjuntaTela.tsx:289 |
| botão ou clique | Botao: Tentar de novo [onClick={() => { void lerCandidatas(); }}] | SaidaConjuntaTela.tsx:289 | saida && !pedindo && p E aberta && incluindo E erroCand | SaidaConjuntaTela.tsx:289 |
| aviso ou selo | <FaixaVn tom="atencao"> | SaidaConjuntaTela.tsx:292 | saida && !pedindo && p E aberta && incluindo E mistura | SaidaConjuntaTela.tsx:292 |
| botão ou clique | Botao: Pedir uma nova saída conjunta [onClick={() => { setNovoPedido(true); setMarcadas(new Set([String(o…] | SaidaConjuntaTela.tsx:303 | saida && !pedindo && p E !aberta && op?.id && podePedir | SaidaConjuntaTela.tsx:303 |
| aviso ou selo | Esta OP está numa saída conjunta, mas não foi possível ler o grupo: | SaidaConjuntaTela.tsx:328 | erro | SaidaConjuntaTela.tsx:328 |
| botão ou clique | Botao: Tentar de novo [onClick={() => { void ler(); }}] | SaidaConjuntaTela.tsx:328 | erro | SaidaConjuntaTela.tsx:328 |
| aviso ou selo | Saída conjunta ` ${saida.numero}` : esta OP sai no mesmo dia que , outras OPs outras OPs (cada uma com a sua … | SaidaConjuntaTela.tsx:331 | NÃO (erro) | SaidaConjuntaTela.tsx:331 |
| botão ou clique | Botao: Ver a saída conjunta [onClick={() => setAberta(true)}] | SaidaConjuntaTela.tsx:331 | NÃO (erro) | SaidaConjuntaTela.tsx:331 |
| janela ou peça | JanelaDaSaidaConjunta: [onClose={() => setAberta(false)}] | SaidaConjuntaTela.tsx:337 | aberta | SaidaConjuntaTela.tsx:337 |
| aviso ou selo | Não foi possível ler as saídas conjuntas ( ). Os fretes de OPs que saem juntas podem estar sem o selo: confir… | SaidaConjuntaTela.tsx:357 | erro | SaidaConjuntaTela.tsx:357 |
| botão ou clique | Botao: Tentar de novo [onClick={aoMudar}] | SaidaConjuntaTela.tsx:357 | erro | SaidaConjuntaTela.tsx:357 |
| botão ou clique | Botao: Ver [onClick={() => setVerGrupo(s.id)}] | SaidaConjuntaTela.tsx:366 | sempre | SaidaConjuntaTela.tsx:366 |
| botão ou clique | Botao: Registrando… Registrar a saída [onClick={() => { void registrar(s); }}] | SaidaConjuntaTela.tsx:368 | podeRegistrar E disabled={!p.podeSair \|\| ocupado === s.id} | SaidaConjuntaTela.tsx:368 |
| aviso ou selo | : | SaidaConjuntaTela.tsx:376 | sempre | SaidaConjuntaTela.tsx:376 |
| janela ou peça | JanelaDaSaidaConjunta: [onClose={() => setVerGrupo(null)}] | SaidaConjuntaTela.tsx:382 | verGrupo | SaidaConjuntaTela.tsx:382 |

