# Inventário: etapa 15, Comercial: a tela e o card

**Só desta tela:** `CrmTab.tsx`, `IndicadoresDoComercialTela.tsx`, `OpsExcluidas.tsx`, `KanbanColuna.tsx`.
**Compartilhados que ela edita:** nenhum na fatia 1 (a Agenda, as Demandas e as janelas da OP já migraram nas etapas 2 e 2b).
**Telas em que aparece:** só o Comercial / CRM. **Fatias:** (1) a tela, de renderCard até o fim das OPs em aberto; (2) o card aberto e as janelas (de "MODAL CRIAR/EDITAR OP" em diante), com `15-comercial-janelas.md`; (3) a Nova OP, em `15-nova-op.md`.

Feito sobre `origin/main` ce5dc5e8. Conferido em 26/12/2026 por uma segunda leitura (só leitura): nenhuma ação, consulta, gravação ou permissão perdida. As janelas e o card aberto (daqui para baixo de "MODAL CRIAR/EDITAR OP") vieram na fatia 2, com outra segunda leitura (umas 150 funções, nenhuma perdida).

**Mudou de forma (mesma condição, nada saiu):**

| antes | agora |
|---|---|
| OPs em aberto só em tabela | Lista (a OP ou o lote ao lado) e Tabela, com os mesmos botões; a tela abre na visão que a pessoa usou por último |
| quadro das OPs excluídas embaixo da tabela | visão Excluídas, com a contagem |
| marcar várias OPs para agir em lote | na Tabela |
| sub-etapa em três pílulas no cartão | uma lista com os mesmos três valores |
| vínculo com o CRM em botões | uma lista com as mesmas três opções |
| um "Limpar" por filtro | um só, "Limpar filtros", que limpa os da aba aberta |
| filtros do quadro à vista também na Agenda, nos Contatos, nos Faturamentos e nas Últimas visualizadas | só onde filtram: Kanban, Relatório e OPs em aberto |
| iniciais do responsável no cartão | o nome |
| emojis de temperatura, frete e aviso | ícone e texto |
| faixa colorida da etapa no alto da coluna | um ponto da mesma cor ao lado do nome |
| botões em maiúsculas (LIBERAR FISCAL, CONFIRMAR ENTREGA) | os mesmos textos em letra normal |

**Travas (contagem que mudou, sem mudar regra):** `ehVisaoDasOps(` 0 → 3: não é permissão, só confere se o que está guardado no navegador ou no endereço é uma das visões (Lista ou Tabela). Nenhuma consulta, gravação ou permissão mudou.

## src/CrmTab.tsx (457)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| link e endereço | useAbaNoEndereco({ tela: 'crm', permitida: (a) => a !== 'faturamentos' \|\| podeVerFaturamentos }) | CrmTab.tsx:346 | sempre | CrmTab.tsx:336 |
| link e endereço | useFiltroNoEndereco({ tela: 'crm', aba: 'opls', chave: 'vinculo', padrao: 'todos', validar: v => ['todos', 'c… | CrmTab.tsx:380 | sempre | CrmTab.tsx:377 |
| link e endereço | useFiltroNoEndereco({ tela: 'crm', aba: 'opls', chave: 'situacao', padrao: '' }) | CrmTab.tsx:381 | sempre | CrmTab.tsx:377 |
| link e endereço | useFiltroNoEndereco({ tela: 'crm', aba: 'opls', chave: 'fila', padrao: '', validar: v => v === '' \|\| v === … | CrmTab.tsx:382 | sempre | CrmTab.tsx:377 |
| link e endereço | useFiltroNoEndereco({ tela: 'crm', aba: 'opls', chave: 'de', padrao: 'auto', validar: ehEscolhaDeQuem }) | CrmTab.tsx:383 | sempre | CrmTab.tsx:377 |
| link e endereço | useFiltroNoEndereco({ tela: 'crm', aba: 'opls', chave: 'ordem', padrao: 'urgencia', validar: v => ['urgencia'… | CrmTab.tsx:395 | sempre | CrmTab.tsx:385 |
| mensagem | 'Não foi possível carregar as OPs: ' + explicarErroDoBanco(error) | CrmTab.tsx:421 | se error | CrmTab.tsx:424 |
| link e endereço | useFiltroNoEndereco({ tela: 'crm', aba: 'kanban', chave: 'foco', padrao: '', validar: v => v === '' \|\| FOCO… | CrmTab.tsx:508 | sempre | CrmTab.tsx:511 |
| link e endereço | useFiltroNoEndereco({ tela: 'crm', aba: 'relatorio', chave: 'periodo', padrao: '90', validar: v => ['90', '36… | CrmTab.tsx:510 | sempre | CrmTab.tsx:511 |
| link e endereço | useRegistroNoEndereco({ tela: 'crm', tipo: 'card', rotulo: 'o card', aberto: modalAbrir?.id ? String(modalAbr… | CrmTab.tsx:703 | sempre | CrmTab.tsx:708 |
| chega de fora | pend = window.__acnDeepLink | CrmTab.tsx:722 | sempre | CrmTab.tsx:728 |
| chega de fora | window.__acnDeepLink = null | CrmTab.tsx:725 | se pend?.contexto === 'crm_liberacao' | CrmTab.tsx:729 |
| chega de fora | window.__acnDeepLink = null | CrmTab.tsx:727 | se pend?.contexto === 'crm_editar_op' | CrmTab.tsx:731 |
| chega de fora | window.__acnDeepLink = null | CrmTab.tsx:729 | sempre | CrmTab.tsx:710 |
| chega de fora | 'acn:abrir-registro' | CrmTab.tsx:736 | sempre | CrmTab.tsx:740 |
| mensagem | `Não foi possível gravar a nova ordem dos cards\n${explicarErroDoBanco(falhaOrdem)}` | CrmTab.tsx:837 | se falhaOrdem | CrmTab.tsx:841 |
| mensagem | mensagemContatoDoCard(contato, true) + '\nO card foi aberto para você preencher.' | CrmTab.tsx:862 | se porta === 'contato' | CrmTab.tsx:866 |
| mensagem | `Não foi possível conferir as OPs deste card\n${explicarErroDoBanco(errVinc)}` | CrmTab.tsx:876 | se porta === 'faturado' E se errVinc | CrmTab.tsx:880 |
| mensagem | `Não foi possível mover o card\n${erro}` | CrmTab.tsx:919 | se erro | CrmTab.tsx:923 |
| mensagem | `O card foi movido, mas o registro no histórico não foi gravado\n${explicarErroDoBanco(errH)}` | CrmTab.tsx:926 | se errH | CrmTab.tsx:930 |
| mensagem | `Não foi possível salvar a edição\n${explicarErroDoBanco(error)}` | CrmTab.tsx:975 | se error | CrmTab.tsx:979 |
| mensagem | `A anotação foi registrada, mas o card não ficou marcado como mexido\n${explicarErroDoBanco(erro)}` | CrmTab.tsx:990 | se erro | CrmTab.tsx:994 |
| mensagem | 'Erro ao salvar: ' + explicarErroDoBanco(error) | CrmTab.tsx:1005 | se error | CrmTab.tsx:1009 |
| mensagem | `O pedido foi criado, mas a anotação no histórico do card não foi gravada\n${explicarErroDoBanco(errNota)}` | CrmTab.tsx:1042 | se modalCompras?.id E se errNota | CrmTab.tsx:994 |
| mensagem | `Pedido ${r.numero_pedido} criado! Acompanhe na aba Compras.` | CrmTab.tsx:1045 | sempre | CrmTab.tsx:1042 |
| mensagem | mensagemContatoDoCard(contato) | CrmTab.tsx:1064 | se !isPerdido(estDestinoNovo) && !isDesistencia(estDestinoNovo) E se !contato.ok | CrmTab.tsx:1071 |
| mensagem | 'Erro ao salvar: ' + (explicarErroDoBanco(saveError)) | CrmTab.tsx:1125 | se saveError | CrmTab.tsx:1129 |
| mensagem | `O card foi criado, mas não deu para abrir a etapa escolhida\n${erroNovo ? explicarErroDoBanco(erroNovo) : 'c… | CrmTab.tsx:1133 | se portaDepois && idSalvo E se erroNovo \|\| !novo | CrmTab.tsx:1137 |
| chega de fora | 'mousemove' | CrmTab.tsx:1214 | sempre | CrmTab.tsx:1218 |
| chega de fora | 'mouseup' | CrmTab.tsx:1215 | sempre | CrmTab.tsx:1219 |
| mensagem | `Não foi possível abrir a edição\n${error ? explicarErroDoBanco(error) : 'A OP não foi encontrada — pode ter … | CrmTab.tsx:1234 | se error \|\| !completa | CrmTab.tsx:1238 |
| mensagem | `Não foi possível abrir as perguntas\n${error ? explicarErroDoBanco(error) : 'A OP não foi encontrada: atuali… | CrmTab.tsx:1259 | se error \|\| !lida E se !soSeHouver | CrmTab.tsx:1263 |
| mensagem | `As mudanças foram salvas, mas não li as outras unidades do lote: ${outras.erro}. Nada foi reenviado.` | CrmTab.tsx:1279 | se noLote E se outras.erro | CrmTab.tsx:1284 |
| mensagem | `As mudanças foram salvas, mas não li quem devolveu: ${dev.erro}. Nada foi reenviado.` | CrmTab.tsx:1284 | se noLote E se !dev.porOp | CrmTab.tsx:1288 |
| mensagem | `As mudanças foram salvas, mas ${r.erro}` | CrmTab.tsx:1288 | se noLote E se r.erro | CrmTab.tsx:1283 |
| mensagem | 'As mudanças foram salvas. Nada foi reenviado.' | CrmTab.tsx:1289 | se noLote E se r.parou | CrmTab.tsx:1293 |
| mensagem | linhas.join('\n') | CrmTab.tsx:1292 | se noLote | CrmTab.tsx:1296 |
| mensagem | `As mudanças foram salvas, mas não li quem devolveu: ${dev.erro}. A OP não foi reenviada.` | CrmTab.tsx:1298 | se !dev.porOp | CrmTab.tsx:1288 |
| mensagem | `Salvo. A OP ${o.opl} continua devolvida: falta ${listaEmTexto(r.faltam)}.` | CrmTab.tsx:1301 | se r.tipo === 'faltando' | CrmTab.tsx:1305 |
| mensagem | `Salvo, mas a OP não foi reenviada: ${r.frase}` | CrmTab.tsx:1302 | se r.tipo === 'erro' | CrmTab.tsx:1263 |
| mensagem | 'Salvo. A OP já tinha mudado de situação e não foi reenviada.' | CrmTab.tsx:1303 | se r.tipo === 'mudou' | CrmTab.tsx:1263 |
| mensagem | `OP ${o.opl} salva e reenviada para ${r.para}.` | CrmTab.tsx:1305 | se r.tipo === 'feito' | CrmTab.tsx:1310 |
| mensagem | `A OP foi reenviada, mas ${r.avisos.join(' e ')}.` | CrmTab.tsx:1306 | se r.tipo === 'feito' E se r.avisos.length | CrmTab.tsx:1310 |
| mensagem | recusaCep | CrmTab.tsx:1323 | se recusaCep | CrmTab.tsx:1293 |
| mensagem | recusaDocumento | CrmTab.tsx:1326 | se recusaDocumento | CrmTab.tsx:1293 |
| mensagem | 'O fluxo "Somente serviço de terceiro" não se troca por esta tela: ele muda a etapa da OP. Peça ao Admin para… | CrmTab.tsx:1329 | se (oplFormEdit.fluxo_entrega \|\| '') !== (oplEditando.fluxo_entrega \|\| '') && (soTerceiros(oplFormEdit.fluxo_entrega) \|\| soTerceiros(oplEditando.fluxo_entrega)) | CrmTab.tsx:1333 |
| pergunta | motivo ? `${titulo}\n\n${motivo}` : `${titulo}\n\nDesmembrar cria uma OP por veículo: ${baseOpl} fica como a … | CrmTab.tsx:1353 | se qtdNova > qtdAnterior && qtdNova > 1 && !jaEhSufixo && !ehEnvio | CrmTab.tsx:1337 |
| mensagem | `Não foi possível ler o valor da OP para dividir entre as unidades: ${erroValor}. Nada foi gravado.` | CrmTab.tsx:1475 | se desmembrar E se erroValor | CrmTab.tsx:1479 |
| mensagem | trava | CrmTab.tsx:1491 | se trava | CrmTab.tsx:1496 |
| mensagem | recusa | CrmTab.tsx:1494 | se 'fluxo_entrega' in mudados E se recusa | CrmTab.tsx:1500 |
| pergunta | `Aplicar também nas outras ${outras.lista.length} unidades do lote?\n\n${camposLote.map(k => `• ${rotulo(k)}`… | CrmTab.tsx:1504 | se noLote && camposLote.length E !outras.erro | CrmTab.tsx:1509 |
| mensagem | `Não consegui ler as outras unidades do lote (${outras.erro}). Nada foi salvo.` | CrmTab.tsx:1507 | se noLote && camposLote.length E se outras.erro | CrmTab.tsx:1511 |
| mensagem | 'Erro ao salvar: ' + explicarErroDoBanco(error) | CrmTab.tsx:1514 | se error | CrmTab.tsx:1518 |
| mensagem | recados.join(' ') | CrmTab.tsx:1520 | se desmembrar E se recados.length | CrmTab.tsx:1447 |
| mensagem | 'A OP foi desmembrada. Reenvie as unidades pela lista, no botão "Reenviar as devolvidas".' | CrmTab.tsx:1522 | se desmembrar E se reenviar | CrmTab.tsx:1526 |
| mensagem | 'Salvo só nesta unidade: os campos alterados (chassi, placa, veículo, status ou NF) são de cada carro e não v… | CrmTab.tsx:1529 | se noLote E se !camposLote.length | CrmTab.tsx:1524 |
| mensagem | textoDoResultadoLote(r, totalOutras) | CrmTab.tsx:1535 | se noLote | CrmTab.tsx:1539 |
| mensagem | avisos.join(' ') | CrmTab.tsx:1541 | se avisos.length | CrmTab.tsx:1524 |
| mensagem | `As unidades não foram criadas\n${r.erro}` + (erroVolta \|\| !voltou?.length ? `\nE a OP ${base} ficou com qu… | CrmTab.tsx:1564 | se r.erro | CrmTab.tsx:1568 |
| mensagem | `Desmembrado: ${base} (unidade 1) + ${r.criadas.length} OP(s) novas, de ${numeros[0]} até ${numeros[numeros.l… | CrmTab.tsx:1568 | sempre | CrmTab.tsx:1572 |
| mensagem | `Não foi possível conferir as unidades (${explicarErroDoBanco(erroAtuais)}). Nada foi salvo.` | CrmTab.tsx:1696 | se trocas.length E se erroAtuais | CrmTab.tsx:1700 |
| mensagem | barradas.slice(0, 3).join('\n') | CrmTab.tsx:1700 | se trocas.length E se barradas.length | CrmTab.tsx:1705 |
| mensagem | avisos.join(' ') | CrmTab.tsx:1739 | se trocadas.length E se avisos.length | CrmTab.tsx:1743 |
| mensagem | `Algumas unidades não foram salvas\n${falhas.join('\n')}` | CrmTab.tsx:1743 | se falhas.length | CrmTab.tsx:1747 |
| chega de fora | 'acn:op-excluida' | CrmTab.tsx:1803 | sempre | CrmTab.tsx:1807 |
| mensagem | `Não foi possível registrar o andamento\n${explicarErroDoBanco(error)}` | CrmTab.tsx:1848 | se error | CrmTab.tsx:1852 |
| mensagem | `Falha ao enviar "${abrirUploadFile.name}": ${explicarErroDeEnvio(upErr, abrirUploadFile)}` | CrmTab.tsx:1885 | se abrirUploadFile E se upErr \|\| !valorPriv | CrmTab.tsx:1889 |
| mensagem | `Não foi possível registrar o documento\n${explicarErroDoBanco(errDoc)}` | CrmTab.tsx:1902 | se errDoc | CrmTab.tsx:1906 |
| pergunta | msg | CrmTab.tsx:1920 | sempre | CrmTab.tsx:1925 |
| mensagem | `Não foi possível excluir\n${error ? explicarErroDoBanco(error) : 'o registro não foi excluído (sem permissão… | CrmTab.tsx:1924 | se error \|\| !apagados?.length | CrmTab.tsx:1928 |
| mensagem | 'Não dá para salvar a nota\nA nota que já existe não foi lida (' + erroNota + '); salvar agora a substituiria… | CrmTab.tsx:1947 | se erroNota | CrmTab.tsx:1951 |
| mensagem | `Não foi possível salvar a nota\n${explicarErroDoBanco(errLer)}` | CrmTab.tsx:1954 | se errLer | CrmTab.tsx:1958 |
| mensagem | `A nota NÃO foi salva — a que existia continua como estava\n${explicarErroDoBanco(errNova)}` | CrmTab.tsx:1963 | se temTexto E se errNova | CrmTab.tsx:1967 |
| mensagem | temTexto ? `A nota foi salva, mas a versão anterior não foi removida\n${explicarErroDoBanco(errDel)}` : `Não … | CrmTab.tsx:1967 | se idsAntigos.length E se errDel | CrmTab.tsx:1971 |
| mensagem | 'Não foi possível inserir a imagem: ' + erro | CrmTab.tsx:1985 | se erro \|\| !html | CrmTab.tsx:1989 |
| pergunta | 'URL do link (ex: https://...)' | CrmTab.tsx:1991 | sempre | CrmTab.tsx:1995 |
| mensagem | mensagemContatoDoCard(contato) | CrmTab.tsx:2006 | se !isPerdido(estDestino) && !isDesistencia(estDestino) E se !contato.ok | CrmTab.tsx:2010 |
| mensagem | falta | CrmTab.tsx:2011 | se isPerdido(estDestino) && isPerdido(getEst(modalAbrir.estagio_id)) && arrumarMotivo(formOp.motivo_perda) !== arrumarMotivo(modalAbrir.motivo_perda) E se falta | CrmTab.tsx:2018 |
| mensagem | 'Selecione a empresa vencedora.' | CrmTab.tsx:2014 | se isGanho(getEst(formOp.estagio_id)) && !formOp.empresa_vencedora | CrmTab.tsx:2018 |
| mensagem | 'Nº do PV precisa ter 4 dígitos.' | CrmTab.tsx:2027 | se mexeuNoPv && String(formOp.numero_pv \|\| '').trim() E se !/^\d{4}$/.test(pv) | CrmTab.tsx:2031 |
| mensagem | `Não foi possível conferir se o PV já existe\n${explicarErroDoBanco(errDupPv)}` | CrmTab.tsx:2033 | se mexeuNoPv && String(formOp.numero_pv \|\| '').trim() E se errDupPv | CrmTab.tsx:2037 |
| mensagem | 'Já existe outra oportunidade com esse número de PV.' | CrmTab.tsx:2035 | se mexeuNoPv && String(formOp.numero_pv \|\| '').trim() E se dupPv | CrmTab.tsx:2039 |
| mensagem | `Não foi possível conferir o PV gravado\n${explicarErroDoBanco(errPvBanco)}` | CrmTab.tsx:2045 | se mexeuNoPv && !podeAlterarNumeroOplPv(currentUser) E se errPvBanco | CrmTab.tsx:2049 |
| mensagem | `O PV ${salvo} já foi atribuído a esta oportunidade.\n\nSó administradores e gerentes podem alterar o número … | CrmTab.tsx:2048 | se mexeuNoPv && !podeAlterarNumeroOplPv(currentUser) E se salvo && salvo !== (numeroPvFinal \|\| '') | CrmTab.tsx:2052 |
| mensagem | `Não foi possível salvar as alterações\n${explicarErroDoBanco(errSalvar)}` | CrmTab.tsx:2114 | se errSalvar | CrmTab.tsx:2118 |
| mensagem | 'Não foi possível salvar as alterações\nO card não foi alterado: ele pode ter sido excluído ou você não pode … | CrmTab.tsx:2115 | se !gravadas?.length | CrmTab.tsx:2122 |
| mensagem | `Não foi possível gravar o item do checklist\n${error ? explicarErroDoBanco(error) : 'o item não foi alterado… | CrmTab.tsx:2148 | se ex E se error \|\| !gravado?.length | CrmTab.tsx:2152 |
| mensagem | `Não foi possível gravar o item do checklist\n${explicarErroDoBanco(error)}` | CrmTab.tsx:2154 | se error | CrmTab.tsx:2152 |
| mensagem | `O item foi gravado, mas não deu para reler o checklist\n${explicarErroDoBanco(errLer)}` | CrmTab.tsx:2157 | se errLer | CrmTab.tsx:2161 |
| mensagem | 'Erro ao criar: ' + (explicarErroDoBanco(e)) | CrmTab.tsx:2209 | sempre | CrmTab.tsx:2213 |
| mensagem | faltaPv | CrmTab.tsx:2221 | se faltaPv | CrmTab.tsx:2227 |
| mensagem | 'Classifique a temperatura do lead (frio/morno/quente).' | CrmTab.tsx:2223 | se !temperaturaSel | CrmTab.tsx:2227 |
| mensagem | 'Informe a data do próximo contato.' | CrmTab.tsx:2224 | se !enviadoContatoData | CrmTab.tsx:2228 |
| mensagem | `Não foi possível conferir o PV gravado\n${explicarErroDoBanco(errPvBanco)}` | CrmTab.tsx:2232 | se !podeAlterarNumeroOplPv(currentUser) E se errPvBanco | CrmTab.tsx:2236 |
| mensagem | `O PV ${salvo} já foi atribuído a esta oportunidade.\n\nSó administradores e gerentes podem alterar o número … | CrmTab.tsx:2235 | se !podeAlterarNumeroOplPv(currentUser) E se salvo && salvo !== pv | CrmTab.tsx:2239 |
| mensagem | `Não foi possível conferir se o PV já existe\n${explicarErroDoBanco(errDup)}` | CrmTab.tsx:2242 | se errDup | CrmTab.tsx:2246 |
| mensagem | `PV ${pv} já está em uso em "${dup.titulo}". Informe outro número.` | CrmTab.tsx:2244 | se dup | CrmTab.tsx:2248 |
| mensagem | `Não foi possível enviar a proposta\n${errCard}` | CrmTab.tsx:2258 | se errCard | CrmTab.tsx:2262 |
| mensagem | `A proposta foi enviada, mas ${faltou.join(' e ')}` | CrmTab.tsx:2290 | se faltou.length | CrmTab.tsx:2294 |
| mensagem | `O card foi para "Empenhado", mas não deu para conferir se ele já tem OP (${erro}). Se faltar, use "Lançar OP… | CrmTab.tsx:2303 | se erro | CrmTab.tsx:2307 |
| mensagem | falta | CrmTab.tsx:2314 | se !temPvValido(op.numero_pv) E se falta | CrmTab.tsx:2245 |
| mensagem | `Não foi possível conferir o PV deste card\n${explicarErroDoBanco(errAgora)}` | CrmTab.tsx:2317 | se !temPvValido(op.numero_pv) E se errAgora | CrmTab.tsx:2321 |
| mensagem | `Este card já tem o PV ${agora!.numero_pv} (preenchido agora há pouco). Feche e mova o card de novo.` | CrmTab.tsx:2318 | se !temPvValido(op.numero_pv) E se temPvValido(agora?.numero_pv) && agora!.numero_pv !== pvNovo | CrmTab.tsx:2322 |
| mensagem | `Não foi possível conferir se o PV já existe\n${explicarErroDoBanco(errDup)}` | CrmTab.tsx:2320 | se !temPvValido(op.numero_pv) E se errDup | CrmTab.tsx:2246 |
| mensagem | `PV ${pvNovo} já está em uso em "${dup[0].titulo}". Informe outro número.` | CrmTab.tsx:2321 | se !temPvValido(op.numero_pv) E se dup?.length | CrmTab.tsx:2248 |
| mensagem | `Não deu para conferir se o card ficou sem OP (${erro}). Nenhum aviso foi enviado.` | CrmTab.tsx:2330 | se erro | CrmTab.tsx:2334 |
| mensagem | `O card ficou sem OP e o aviso não saiu\n${r.erro}` | CrmTab.tsx:2333 | se r.erro | CrmTab.tsx:2337 |
| mensagem | `O card "${card.titulo}" ficou em Empenhado sem OP.${r.avisados.length ? ` Avisei ${r.avisados.join(', ')}.` … | CrmTab.tsx:2334 | sempre | CrmTab.tsx:2307 |
| pergunta | `Não deu para conferir se este card já tem OP (${erro}).\n\nLançar mesmo assim?` | CrmTab.tsx:2340 | se erro | CrmTab.tsx:2344 |
| pergunta | `Este card já tem ${ja}.\n\nLançar mais uma OP para o mesmo card?` | CrmTab.tsx:2343 | se ops.length | CrmTab.tsx:2322 |
| pergunta | ata ? 'Converter em Adesão a ATA?' : 'Converter em Licitação (status: Aberta)?' | CrmTab.tsx:2352 | sempre | CrmTab.tsx:2356 |
| mensagem | 'Erro: ' + explicarErroDoBanco(error) | CrmTab.tsx:2375 | se error | CrmTab.tsx:2320 |
| mensagem | `A licitação foi criada, mas não foi ligada a este card\n${explicarErroDoBanco(errLig)}` | CrmTab.tsx:2378 | se novaLic E se errLig | CrmTab.tsx:2382 |
| mensagem | `A licitação foi criada, mas o contato do card não foi copiado para ela\n${explicarErroDoBanco(errContato)}\n… | CrmTab.tsx:2385 | se novaLic E se conferirContatoDeLicitacao(contatoDoCard).ok E se errContato | CrmTab.tsx:2383 |
| mensagem | ata ? 'Adesão a ATA criada! Acesse a aba Licitações para acompanhar.' : 'Licitação criada com status "Aberta"… | CrmTab.tsx:2390 | sempre | CrmTab.tsx:2394 |
| mensagem | `Não foi possível ${licitacaoId ? 'vincular' : 'desvincular'} o processo\n${explicarErroDoBanco(error)}` | CrmTab.tsx:2397 | se error | CrmTab.tsx:2324 |
| mensagem | `Não foi possível salvar a temperatura\n${explicarErroDoBanco(error)}` | CrmTab.tsx:2409 | se error | CrmTab.tsx:2413 |
| mensagem | 'Não foi possível salvar a temperatura\nO card não foi alterado: ele pode ter sido removido ou você não pode … | CrmTab.tsx:2411 | se !gravadas?.length | CrmTab.tsx:2280 |
| mensagem | `A temperatura foi salva, mas o registro no histórico não foi gravado\n${explicarErroDoBanco(errHist)}` | CrmTab.tsx:2420 | se errHist | CrmTab.tsx:2334 |
| mensagem | `Não foi possível salvar o tipo de negócio\n${explicarErroDoBanco(error)}` | CrmTab.tsx:2437 | se error | CrmTab.tsx:2441 |
| mensagem | `Não foi possível salvar os carros previstos\n${explicarErroDoBanco(error)}` | CrmTab.tsx:2458 | se error | CrmTab.tsx:2462 |
| mensagem | `Os carros previstos foram salvos, mas o registro no histórico não foi gravado\n${explicarErroDoBanco(errHist… | CrmTab.tsx:2465 | se errHist | CrmTab.tsx:2389 |
| mensagem | falta | CrmTab.tsx:2474 | se falta | CrmTab.tsx:2424 |
| mensagem | `Não foi possível registrar a perda\n${erro}` | CrmTab.tsx:2483 | se erro | CrmTab.tsx:2487 |
| mensagem | `A perda foi registrada, mas o histórico não foi gravado\n${explicarErroDoBanco(errHist)}` | CrmTab.tsx:2492 | se errHist | CrmTab.tsx:2496 |
| mensagem | falta | CrmTab.tsx:2498 | se falta | CrmTab.tsx:2424 |
| mensagem | `Não foi possível registrar a desistência\n${erro}` | CrmTab.tsx:2506 | se erro | CrmTab.tsx:2510 |
| mensagem | `A desistência foi registrada, mas o histórico não foi gravado\n${explicarErroDoBanco(errHist)}` | CrmTab.tsx:2515 | se errHist | CrmTab.tsx:2469 |
| mensagem | aviso | CrmTab.tsx:2525 | se aviso | CrmTab.tsx:2469 |
| mensagem | `Não foi possível reativar\n${erro}` | CrmTab.tsx:2534 | se erro | CrmTab.tsx:2538 |
| mensagem | `Não foi possível salvar a venda\n${errVenda ? explicarErroDoBanco(errVenda) : 'a venda não foi alterada: ela… | CrmTab.tsx:2569 | se errVenda \|\| !vendaGravada?.length | CrmTab.tsx:2573 |
| mensagem | 'O card foi salvo, mas não foi possível avisar: ' + falhas.join('; ') | CrmTab.tsx:2598 | se falhas.length | CrmTab.tsx:2602 |
| mensagem | 'Só o Admin e o Gerente Comercial podem excluir um card.' | CrmTab.tsx:2603 | se !podeExcluirCardComercial(currentUser) | CrmTab.tsx:2607 |
| mensagem | `Não foi possível conferir o que está ligado a "${op.titulo}" (${bloq.erro}). Por segurança, nada foi excluíd… | CrmTab.tsx:2605 | se bloq.erro | CrmTab.tsx:2609 |
| mensagem | `"${op.titulo}" não pode ser excluído porque tem:\n• ${bloq.motivos.join('\n• ')}\nDesfaça esses vínculos ant… | CrmTab.tsx:2606 | se bloq.motivos.length | CrmTab.tsx:2610 |
| pergunta | `Excluir "${op.titulo}"? Esta ação não pode ser desfeita.` | CrmTab.tsx:2607 | sempre | CrmTab.tsx:2607 |
| mensagem | `Não foi possível excluir\n${error ? explicarErroDoBanco(error) : 'o card não foi excluído (sem permissão, ou… | CrmTab.tsx:2610 | se error \|\| !excluidos?.length | CrmTab.tsx:2614 |
| mensagem | 'Não foi possível abrir a OP\nEla não foi encontrada — pode ter sido excluída. Atualize a tela.' | CrmTab.tsx:2653 | se !data | CrmTab.tsx:2602 |
| item de menu | 'Atualizar andamento' | CrmTab.tsx:2670 | sempre | CrmTab.tsx:2679 |
| item de menu | 'Temperatura' | CrmTab.tsx:2671 | oculto=funil !== 'venda_direta' \|\| perdido \|\| desistiu | CrmTab.tsx:2680 |
| item de menu | opsDoCard.length ? 'Lançar outra OP' : 'Lançar OP' | CrmTab.tsx:2672 | oculto=!ganho | CrmTab.tsx:2681 |
| item de menu | 'Lançar OS' | CrmTab.tsx:2673 | oculto=!(ganho && funil === 'venda_direta') | CrmTab.tsx:2682 |
| item de menu | 'Nova venda' | CrmTab.tsx:2674 | oculto=!ganho | CrmTab.tsx:2683 |
| item de menu | 'Compras' | CrmTab.tsx:2675 | oculto=!ganho | CrmTab.tsx:2684 |
| item de menu | op.licitacao_processo_id ? 'Processo vinculado' : 'Vincular a processo licitatório' | CrmTab.tsx:2676 | oculto=!ganho | CrmTab.tsx:2685 |
| item de menu | 'Reativar' | CrmTab.tsx:2678 | oculto=!desistiu | CrmTab.tsx:2687 |
| item de menu | 'Converter em licitação/ATA' | CrmTab.tsx:2679 | oculto=!(funil === 'venda_direta' && !desistiu && est?.tipo === 'estimativa') | CrmTab.tsx:2688 |
| item de menu | 'Copiar card' | CrmTab.tsx:2680 | sempre | CrmTab.tsx:2689 |
| item de menu | 'Excluir' | CrmTab.tsx:2681 | oculto=!podeExcluirCardComercial(currentUser) | CrmTab.tsx:2607 |
| arrastar | div: DETECH ACN licitacao Licitação ata Ata venda_direta quente 🔥 morno 🌤️ frio 🧊 venda_direta quente 🔥 m… | CrmTab.tsx:2685 | sempre | CrmTab.tsx:2706 |
| botão ou clique | h6: {op.titulo} [onKeyDown={podeAbrir ? (e => { if (e.key === 'Enter' \\|\\| e.key === '…] | CrmTab.tsx:2696 | sempre | CrmTab.tsx:2712 |
| menu | "Ações do cartão" | CrmTab.tsx:2698 | sempre | CrmTab.tsx:2713 |
| aviso ou selo | DETECH ACN | CrmTab.tsx:2703 | sempre | CrmTab.tsx:2783 |
| aviso ou selo | Licitação | CrmTab.tsx:2704 | op.funil === 'licitacao' | CrmTab.tsx:2783 |
| aviso ou selo | Ata | CrmTab.tsx:2705 | op.tipo_licitacao === 'ata' | CrmTab.tsx:2783 |
| aviso ou selo | <Tag> | CrmTab.tsx:2706 | op.tipo_negocio | CrmTab.tsx:2783 |
| botão ou clique | Botao: quente 🔥 morno 🌤️ frio 🧊 [onClick={e => { e.stopPropagation(); setModalEditarTemp(op); setTem…] | CrmTab.tsx:2708 | op.funil === 'venda_direta' && !perdido && !desistiu | CrmTab.tsx:2732 |
| aviso ou selo | `${Math.abs(dias)} d de atraso` Hoje `em ${dias} d` | CrmTab.tsx:2746 | dias !== null && !ganho && !perdido | CrmTab.tsx:2752 |
| aba ou filtro | Chips {(['andamento','suspenso','aguardando'] as const).map(s => ({ id: s, rotulo: SUB_STATUS_LABEL[s] }))} | CrmTab.tsx:2786 | col && !col.terminal | CrmTab.tsx:2802 |
| campo | input "qtd" | CrmTab.tsx:2795 | col?.tipo === 'aguardando_empenho' | CrmTab.tsx:2791 |
| aviso ou selo | <Tag> | CrmTab.tsx:2803 | NÃO (col?.tipo === 'aguardando_empenho') E op.carros_previstos !== null && op.carros_previstos !== undefined | CrmTab.tsx:2772 |
| aviso ou selo | <Tag> | CrmTab.tsx:2811 | col?.tipo === 'ganho' E op.empresa_vencedora | CrmTab.tsx:2775 |
| aviso ou selo | OP a cancelar | CrmTab.tsx:2817 | cancelamentos.lista.some(p => String(p.crm_oportunidade_id) === String(op.id)) | CrmTab.tsx:2718 |
| aviso ou selo | Prazo em risco | CrmTab.tsx:2820 | prazoEmRisco.has(String(op.id)) | CrmTab.tsx:2719 |
| botão ou clique | Selo: Sem OP [onClick={e => { e.stopPropagation(); lancarOp(); }}] | CrmTab.tsx:2824 | semOp | CrmTab.tsx:2717 |
| botão ou clique | Selo: `OP ${opsDoCard[0]}` `${opsDoCard.length} OPs` [onClick={resumoOps ? abrirOpDoCard : undefined}] | CrmTab.tsx:2831 | opsDoCard.length > 0 | CrmTab.tsx:2722 |
| botão ou clique | Selo: {resumoOps.titulo} [onClick={abrirOpDoCard}] | CrmTab.tsx:2836 | opsDoCard.length > 0 E resumoOps | CrmTab.tsx:2726 |
| aviso ou selo | 🚚 FOB | CrmTab.tsx:2841 | opsDoCard.length > 0 E cardsFob[String(op.id)] | CrmTab.tsx:2728 |
| botão ou clique | Botao: Entrega prev.: [onClick={e => { e.stopPropagation(); abrirVinculo({ tipo:'compra', …] | CrmTab.tsx:2874 | ganho E se comprado | CrmTab.tsx:2817 |
| botão ou clique | Botao: Compra em andamento [onClick={e => { e.stopPropagation(); abrirVinculo({ tipo:'compra', …] | CrmTab.tsx:2882 | ganho E se pendente | CrmTab.tsx:2817 |
| botão ou clique | Botao: Mostrar os números do funil [onClick={alternarNumeros}] | CrmTab.tsx:2946 | se recolhivel && !verNumeros | CrmTab.tsx:2888 |
| campo | input "crm-mes-pipeline" | CrmTab.tsx:2955 | sempre | CrmTab.tsx:2897 |
| botão ou clique | Botao: Limpar [onClick={() => setMesFiltroPipeline('')}] | CrmTab.tsx:2956 | mesFiltroPipeline | CrmTab.tsx:2898 |
| botão ou clique | Botao: Recolher [onClick={alternarNumeros}] | CrmTab.tsx:2958 | recolhivel | CrmTab.tsx:2888 |
| coluna | Motivo | CrmTab.tsx:3011 | NÃO (!r.porMotivo.length) | CrmTab.tsx:2953 |
| coluna | Perdidas | CrmTab.tsx:3011 | NÃO (!r.porMotivo.length) | CrmTab.tsx:2921 |
| coluna | Desistências | CrmTab.tsx:3011 | NÃO (!r.porMotivo.length) | CrmTab.tsx:2953 |
| coluna | Valor | CrmTab.tsx:3011 | NÃO (!r.porMotivo.length) E podeVer | CrmTab.tsx:2953 |
| aba ou filtro | Chips {[{ id: '90', rotulo: 'Últimos 90 dias' }, { id: '365', rotulo: 'Últimos 12 meses' }, { id: '0', rotulo… | CrmTab.tsx:3032 | sempre | CrmTab.tsx:2974 |
| botão ou clique | div: ata ATA Detech Parceiro ACN: [onClick={() => { setFormOp(formOpFromOp(op)); setModalAbrir(op); se…] | CrmTab.tsx:3068 | sempre | CrmTab.tsx:3010 |
| mensagem | `Não foi possível trocar a sub-etapa\n${explicarErroDoBanco(error)}` | CrmTab.tsx:3128 | se error | CrmTab.tsx:3067 |
| mensagem | 'Não foi possível trocar a sub-etapa\nO card não foi alterado: ele pode ter sido removido ou você não pode ma… | CrmTab.tsx:3129 | se !data?.length | CrmTab.tsx:3067 |
| botão ou clique | Botao: {`Adicionar em ${col.label}`} [onClick={adicionar}] | CrmTab.tsx:3188 | !col.terminal && estId | CrmTab.tsx:3121 |
| aviso ou selo | ACN ACN · DTC DETECH | CrmTab.tsx:3204 | col.tipo === 'ganho' | CrmTab.tsx:3129 |
| arrastar | div: Mover para… + Adicionar [onDragOver={e => { e.preventDefault(); setDragOver(col.id); }} onDrop={() => { … | CrmTab.tsx:3218 | sempre | CrmTab.tsx:3117 |
| arrastar | div: Mover para… [onDragOver={e => { e.preventDefault(); e.stopPropagation(); }} onDrop={e => { e.stopPropaga… | CrmTab.tsx:3226 | sempre | CrmTab.tsx:3141 |
| campo | select "" | CrmTab.tsx:3245 | toque | CrmTab.tsx:3159 |
| botão ou clique | Botao: + Adicionar [onClick={adicionar}] | CrmTab.tsx:3259 | !col.terminal && estId | CrmTab.tsx:3137 |
| aba ou filtro | Chips {[{ id:'todos', rotulo:'Todos' }, { id:'pendente', rotulo:'Pendentes', icone: mdiTimerSand }, { id:'fat… | CrmTab.tsx:3294 | sempre | CrmTab.tsx:3200 |
| aba ou filtro | Chips {[{ id:'todos', rotulo:'Todos' }, { id:'licitacao', rotulo:'Licitações', icone: mdiBankOutline }, { id:… | CrmTab.tsx:3297 | sempre | CrmTab.tsx:3203 |
| coluna | (sem texto) | CrmTab.tsx:3306 | sempre | CrmTab.tsx:3711 |
| aviso ou selo | licitacao Lic. VD | CrmTab.tsx:3318 | NÃO (vendasFiltradas.length === 0) | CrmTab.tsx:3225 |
| aviso ou selo | faturado Faturado cancelado Cancelado Pendente | CrmTab.tsx:3332 | NÃO (vendasFiltradas.length === 0) | CrmTab.tsx:3239 |
| botão ou clique | Botao: "Editar venda" [onClick={() => { setModalVenda({ op: opv, venda: v }); // os valore…] | CrmTab.tsx:3337 | NÃO (vendasFiltradas.length === 0) | CrmTab.tsx:3243 |
| aviso ou selo | Não foi possível ler esta aba ( ). Isso não quer dizer que não haja nada registrado. | CrmTab.tsx:3371 | erroAbrir | CrmTab.tsx:3277 |
| botão ou clique | Botao: Tentar de novo [onClick={() => fetchAbrirTabContent(modalAbrir!, abrirTabDir)}] | CrmTab.tsx:3371 | erroAbrir | CrmTab.tsx:3277 |
| aviso ou selo | Não foi possível ler a nota que já existe ( ). Para não apagá-la sem você ver, o botão "Salvar Nota" fica tra… | CrmTab.tsx:3375 | erroNota | CrmTab.tsx:3281 |
| botão ou clique | Botao: Tentar de novo [onClick={() => carregarNotaLivre(modalAbrir!, abrirTabDir)}] | CrmTab.tsx:3375 | erroNota | CrmTab.tsx:3281 |
| campo | input | CrmTab.tsx:3382 | sempre | CrmTab.tsx:3288 |
| botão ou clique | div: [onPaste={e => { const items = Array.from(e.clipboardData?.items \\|\…] | CrmTab.tsx:3385 | sempre | CrmTab.tsx:3296 |
| botão ou clique | Botao: Salvando... Salvar Nota [onClick={salvarNotaLivre}] | CrmTab.tsx:3404 | disabled={abrirNotaSalvando} | CrmTab.tsx:3310 |
| botão ou clique | Botao: Passar cards e OPs [onClick={() => setPassandoCarteira(true)}] | CrmTab.tsx:3429 | secaoCrm === 'funil' E podePassarCarteira(currentUser) | CrmTab.tsx:4021 |
| botão ou clique | Botao: Nova OP / OS [onClick={() => setModalNovaOpOs({})}] | CrmTab.tsx:3430 | secaoCrm === 'funil' | CrmTab.tsx:4022 |
| botão ou clique | Botao: Nova venda direta [onClick={() => { setFormOp({ ...VAZIO_OP, funil }); setModalOp({});…] | CrmTab.tsx:3431 | secaoCrm === 'funil' | CrmTab.tsx:4023 |
| aba ou filtro | Abas {[ { id:'kanban', rotulo:'Kanban', icone: mdiViewColumnOutline }, { id:'agenda', rotulo:'Agenda', icone:… | CrmTab.tsx:3434 | sempre | CrmTab.tsx:3321 |
| aviso ou selo | Não foi possível ler o quadro do CRM ( ). Isso não quer dizer que não haja oportunidade ; o que aparece é da … | CrmTab.tsx:3455 | erroCarga | CrmTab.tsx:4085 |
| botão ou clique | Botao: Tentar de novo [onClick={() => load()}] | CrmTab.tsx:3455 | erroCarga | CrmTab.tsx:4085 |
| aviso ou selo | <FaixaDoMarkup erro={erroMarkup} temSelos={Object.keys(markupPorOp).length > 0} onTentar={recarregarMarkup} /> | CrmTab.tsx:3457 | sempre | CrmTab.tsx:4087 |
| aviso ou selo | Não foi possível contar as vendas esperando a liberação ao Fiscal ( ). | CrmTab.tsx:3458 | vendasEsperando?.erro | CrmTab.tsx:4088 |
| botão ou clique | Botao: Tentar de novo [onClick={contarVendasEsperando}] | CrmTab.tsx:3458 | vendasEsperando?.erro | CrmTab.tsx:4088 |
| aviso ou selo | <Faixa tom="erro" acao={<Botao pequeno onClick={verLiberacoes}>Ver</Botao>}> | CrmTab.tsx:3460 | vendasEsperando && !!vendasEsperando.resumo.vendas | CrmTab.tsx:4090 |
| botão ou clique | Botao: Ver [onClick={verLiberacoes}] | CrmTab.tsx:3460 | vendasEsperando && !!vendasEsperando.resumo.vendas | CrmTab.tsx:4090 |
| aviso ou selo | Contatos agendados para hoje ( ) licitacao Licitação Venda direta ` · por ${o.responsavel_nome}` | CrmTab.tsx:3474 | secaoCrm === 'funil' E abaInterna === 'kanban' && contatosHoje.length > 0 | CrmTab.tsx:4097 |
| botão ou clique | Botao: Ocultar Ver [onClick={() => setVerContatosHoje(v => !v)}] | CrmTab.tsx:3475 | secaoCrm === 'funil' E abaInterna === 'kanban' && contatosHoje.length > 0 | CrmTab.tsx:4096 |
| janela ou peça | PassarCarteiraTela: [onFechar={() => setPassandoCarteira(false)}] | CrmTab.tsx:3492 | secaoCrm === 'funil' E passandoCarteira | CrmTab.tsx:4174 |
| campo | input {abaInterna === 'opls' ? 'OP, cliente, modelo, chassi ou placa' : 'Título, órgão, edital, PV ou OP'} | CrmTab.tsx:3496 | secaoCrm === 'funil' E abaInterna !== 'demandas' | CrmTab.tsx:4027 |
| botão ou clique | Botao: Filtros ` (${ligados})` [onClick={() => setVerFiltrosCel(v => !v)}] | CrmTab.tsx:3501 | secaoCrm === 'funil' E abaInterna !== 'demandas' E celular | CrmTab.tsx:4029 |
| campo | select "Responsável" | CrmTab.tsx:3507 | secaoCrm === 'funil' E abaInterna !== 'demandas' | CrmTab.tsx:4033 |
| botão ou clique | Botao: "Limpar responsável" [onClick={() => setFiltResp('')}] | CrmTab.tsx:3511 | secaoCrm === 'funil' E abaInterna !== 'demandas' E filtResp | CrmTab.tsx:4069 |
| campo | select "Tipo de negócio" | CrmTab.tsx:3514 | secaoCrm === 'funil' E abaInterna !== 'demandas' E abaInterna !== 'opls' | CrmTab.tsx:4038 |
| botão ou clique | Botao: "Limpar tipo" [onClick={() => setFiltTipoNegocio('')}] | CrmTab.tsx:3518 | secaoCrm === 'funil' E abaInterna !== 'demandas' E abaInterna !== 'opls' E filtTipoNegocio | CrmTab.tsx:4069 |
| campo | select "Faixa de markup" | CrmTab.tsx:3520 | secaoCrm === 'funil' E abaInterna !== 'demandas' E abaInterna !== 'opls' | CrmTab.tsx:4043 |
| botão ou clique | Botao: "Limpar faixa de markup" [onClick={() => setFiltMarkup('')}] | CrmTab.tsx:3527 | secaoCrm === 'funil' E abaInterna !== 'demandas' E abaInterna !== 'opls' E filtMarkup | CrmTab.tsx:4069 |
| aba ou filtro | Chips {[ { id: 'frio', rotulo: '🧊 Frio', contagem: contTemp.frio }, { id: 'morno', rotulo: '🌤️ Morno', cont… | CrmTab.tsx:3533 | secaoCrm === 'funil' E abaInterna !== 'demandas' E abaInterna !== 'opls' | CrmTab.tsx:4055 |
| botão ou clique | Botao: "Limpar temperatura" [onClick={() => setFiltTemp('')}] | CrmTab.tsx:3542 | secaoCrm === 'funil' E abaInterna !== 'demandas' E abaInterna !== 'opls' E filtTemp | CrmTab.tsx:4069 |
| aba ou filtro | Chips {FOCOS_DO_QUADRO.map(f => ({ id: f.id, rotulo: f.rotulo, contagem: qtdPorFoco(f.id) }))} | CrmTab.tsx:3544 | secaoCrm === 'funil' E abaInterna !== 'demandas' E abaInterna !== 'opls' E abaInterna === 'kanban' | CrmTab.tsx:4067 |
| botão ou clique | Botao: "Limpar acompanhamento" [onClick={() => setFiltFoco('')}] | CrmTab.tsx:3547 | secaoCrm === 'funil' E abaInterna !== 'demandas' E abaInterna !== 'opls' E abaInterna === 'kanban' E filtFoco | CrmTab.tsx:4069 |
| aviso ou selo | Não foi possível ler as últimas visualizadas ( ). Isso não quer dizer que você não tenha aberto nenhuma. | CrmTab.tsx:3565 | secaoCrm === 'funil' E abaInterna === 'recentes' E erroRecentes | CrmTab.tsx:4137 |
| botão ou clique | Botao: Tentar de novo [onClick={carregarRecentesCrm}] | CrmTab.tsx:3565 | secaoCrm === 'funil' E abaInterna === 'recentes' E erroRecentes | CrmTab.tsx:4137 |
| botão ou clique | div: — · — pt-BR 2-digit 2-digit 2-digit 2-digit [onClick={() => { setFormOp(formOpFromOp(op)); setModalAbrir… | CrmTab.tsx:3576 | secaoCrm === 'funil' E abaInterna === 'recentes' E NÃO (recentesCrmLoading) E NÃO (recentesCrm.length === 0) | CrmTab.tsx:4148 |
| mensagem | `A OP ${o.opl} ainda não pode seguir para ${r.para}\nFaltam: ${listaEmTexto(r.faltam)}. Complete em "Editar" … | CrmTab.tsx:3642 | secaoCrm === 'funil' E abaInterna === 'opls' E se r.tipo === 'faltando' | CrmTab.tsx:3385 |
| mensagem | r.frase | CrmTab.tsx:3644 | secaoCrm === 'funil' E abaInterna === 'opls' E se r.tipo === 'erro' | CrmTab.tsx:3388 |
| mensagem | 'Esta OP já mudou de situação. A lista foi atualizada.' | CrmTab.tsx:3645 | secaoCrm === 'funil' E abaInterna === 'opls' E se r.tipo === 'mudou' | CrmTab.tsx:3388 |
| mensagem | `OP ${o.opl} reenviada para ${r.para}.` | CrmTab.tsx:3646 | secaoCrm === 'funil' E abaInterna === 'opls' | CrmTab.tsx:3390 |
| mensagem | `A OP foi reenviada, mas ${r.avisos.join(' e ')}.` | CrmTab.tsx:3647 | secaoCrm === 'funil' E abaInterna === 'opls' E se r.avisos.length | CrmTab.tsx:3390 |
| mensagem | r.erro | CrmTab.tsx:3654 | secaoCrm === 'funil' E abaInterna === 'opls' E se r.erro | CrmTab.tsx:3397 |
| mensagem | `Nenhuma OP foi reenviada\n${r.deFora.join('\n')}\nComplete em "Editar" e tente de novo.` | CrmTab.tsx:3656 | secaoCrm === 'funil' E abaInterna === 'opls' E se !r.feitas && !r.aoFiscal.length && !r.falhas.length | CrmTab.tsx:3399 |
| mensagem | `${r.feitas} OP(s) reenviada(s).` | CrmTab.tsx:3657 | secaoCrm === 'funil' E abaInterna === 'opls' E se r.feitas | CrmTab.tsx:3401 |
| mensagem | `Ficaram de fora do reenvio\n${r.deFora.join('\n')}` | CrmTab.tsx:3658 | secaoCrm === 'funil' E abaInterna === 'opls' E se r.deFora.length | CrmTab.tsx:3401 |
| mensagem | `Atenção no reenvio\n${r.falhas.join('\n')}` | CrmTab.tsx:3659 | secaoCrm === 'funil' E abaInterna === 'opls' E se r.falhas.length | CrmTab.tsx:3402 |
| mensagem | 'Nenhuma destas OPs pode ser liberada antes: já passaram da etapa de liberação ou já foram liberadas.' | CrmTab.tsx:3672 | secaoCrm === 'funil' E abaInterna === 'opls' E se !elegiveis.length | CrmTab.tsx:3415 |
| pergunta | `Liberar ${quem} para o Fiscal faturar ANTES de terminar a adaptação.\n\nA OP continua na produção; só a nota… | CrmTab.tsx:3674 | secaoCrm === 'funil' E abaInterna === 'opls' | CrmTab.tsx:3417 |
| mensagem | 'Informe a justificativa.' | CrmTab.tsx:3676 | secaoCrm === 'funil' E abaInterna === 'opls' E se !motivo.trim() | CrmTab.tsx:3419 |
| mensagem | `Algumas OPs não foram liberadas\n${r.falhas.join('\n')}` | CrmTab.tsx:3679 | secaoCrm === 'funil' E abaInterna === 'opls' E se r.falhas.length | CrmTab.tsx:3422 |
| mensagem | `${r.ok.length} OP(s) liberada(s) ao Fiscal para faturar antes. A adaptação continua.` | CrmTab.tsx:3680 | secaoCrm === 'funil' E abaInterna === 'opls' E se r.ok.length | CrmTab.tsx:3423 |
| mensagem | idsDoLote ? 'Nenhuma unidade deste lote está pronta para liberação ao Fiscal.' : 'Nenhuma das OPs selecionada… | CrmTab.tsx:3695 | secaoCrm === 'funil' E abaInterna === 'opls' E se alvos.length === 0 | CrmTab.tsx:3438 |
| mensagem | 'Informe o nome de quem recebeu!' | CrmTab.tsx:3705 | secaoCrm === 'funil' E abaInterna === 'opls' E se !nomeRecebeuLote.trim() | CrmTab.tsx:3448 |
| mensagem | `Algumas entregas não foram confirmadas\n${falhasEntrega.join('\n')}` | CrmTab.tsx:3728 | secaoCrm === 'funil' E abaInterna === 'opls' E se falhasEntrega.length | CrmTab.tsx:3471 |
| mensagem | `As entregas foram confirmadas, mas o registro no histórico de algumas OPs não foi gravado\n${semHistoricoEnt… | CrmTab.tsx:3729 | secaoCrm === 'funil' E abaInterna === 'opls' E se semHistoricoEntrega.length | CrmTab.tsx:3472 |
| aba ou filtro | Chips {[{ id: '', rotulo: 'Tudo', contagem: baseDaFila.length }, ...FILA.map(x => ({ id: x.id, rotulo: x.rotu… | CrmTab.tsx:3771 | secaoCrm === 'funil' E abaInterna === 'opls' | CrmTab.tsx:3760 |
| aba ou filtro | Chips {[{ id: 'minhas', rotulo: 'Minhas vendas' }, { id: 'todas', rotulo: 'De todos' }]} | CrmTab.tsx:3773 | secaoCrm === 'funil' E abaInterna === 'opls' | CrmTab.tsx:3762 |
| aba ou filtro | Chips {[{ id:'todos', rotulo:'Todas' }, { id:'crm', rotulo:'Vinculadas ao CRM' }, { id:'sem_crm', rotulo:'Sem… | CrmTab.tsx:3777 | secaoCrm === 'funil' E abaInterna === 'opls' | CrmTab.tsx:3743 |
| campo | select {filtStatusOpl} | CrmTab.tsx:3779 | secaoCrm === 'funil' E abaInterna === 'opls' | CrmTab.tsx:3739 |
| botão ou clique | Botao: "Limpar filtro de status" [onClick={() => setFiltStatusOpl('')}] | CrmTab.tsx:3784 | secaoCrm === 'funil' E abaInterna === 'opls' E filtStatusOpl | CrmTab.tsx:4069 |
| campo | select {oplsOrdem} | CrmTab.tsx:3786 | secaoCrm === 'funil' E abaInterna === 'opls' | CrmTab.tsx:3748 |
| botão ou clique | Botao: "Atualizar a lista" [onClick={fetchOplsEmAberto}] | CrmTab.tsx:3795 | secaoCrm === 'funil' E abaInterna === 'opls' | CrmTab.tsx:3697 |
| aviso ou selo | OP s devolvida s ao Comercial — corrija o que foi apontado e reenvie. | CrmTab.tsx:3803 | secaoCrm === 'funil' E abaInterna === 'opls' | CrmTab.tsx:3678 |
| botão ou clique | Botao: Ver todas [onClick={() => setFilaOpls('')}] | CrmTab.tsx:3805 | secaoCrm === 'funil' E abaInterna === 'opls' E filaOpls === 'devolvidas' | CrmTab.tsx:3776 |
| botão ou clique | Botao: Ver só as devolvidas [onClick={() => setFilaOpls('devolvidas')}] | CrmTab.tsx:3806 | secaoCrm === 'funil' E abaInterna === 'opls' E NÃO (filaOpls === 'devolvidas') | CrmTab.tsx:3777 |
| aviso ou selo | Não foi possível ler as OPs em aberto ( ). Isso não quer dizer que não haja OP ; a lista abaixo é a da última… | CrmTab.tsx:3811 | secaoCrm === 'funil' E abaInterna === 'opls' E erroOpls | CrmTab.tsx:3697 |
| botão ou clique | Botao: Tentar de novo [onClick={fetchOplsEmAberto}] | CrmTab.tsx:3811 | secaoCrm === 'funil' E abaInterna === 'opls' E erroOpls | CrmTab.tsx:3697 |
| aviso ou selo | Não foi possível conferir a estrutura do carro ( ). Sem o aviso nas linhas isso não quer dizer que esteja tud… | CrmTab.tsx:3812 | secaoCrm === 'funil' E abaInterna === 'opls' E erroSinais | CrmTab.tsx:3784 |
| aviso ou selo | Enquanto isso a coluna "Onde está" não mostra as pendências das OPs. | CrmTab.tsx:3814 | secaoCrm === 'funil' E abaInterna === 'opls' E pendNaoLidasOpls.length > 0 && !erroOpls | CrmTab.tsx:3787 |
| botão ou clique | Botao: Tentar de novo [onClick={fetchOplsEmAberto}] | CrmTab.tsx:3814 | secaoCrm === 'funil' E abaInterna === 'opls' E pendNaoLidasOpls.length > 0 && !erroOpls | CrmTab.tsx:3787 |
| aviso ou selo | Não foi possível conferir quais vendas ganhas têm OP. Isso não quer dizer que todas tenham. | CrmTab.tsx:3823 | secaoCrm === 'funil' E abaInterna === 'opls' E NÃO (oplsLoading) E filaOpls === 'semop' E semOpDaFila === null E erroCardsComOp \|\| erroCarga | CrmTab.tsx:3705 |
| botão ou clique | Botao: Tentar de novo [onClick={() => { setErroCardsComOp(''); load(true); }}] | CrmTab.tsx:3823 | secaoCrm === 'funil' E abaInterna === 'opls' E NÃO (oplsLoading) E filaOpls === 'semop' E semOpDaFila === null E erroCardsComOp \|\| erroCarga | CrmTab.tsx:3705 |
| coluna | (sem texto) | CrmTab.tsx:3829 | secaoCrm === 'funil' E abaInterna === 'opls' E NÃO (oplsLoading) E filaOpls === 'semop' E NÃO (semOpDaFila === null) E NÃO (semOpDaFila.length === 0) | CrmTab.tsx:3711 |
| botão ou clique | Botao: Lançar OP [onClick={() => lancarOpDoCard(c)}] | CrmTab.tsx:3838 | secaoCrm === 'funil' E abaInterna === 'opls' E NÃO (oplsLoading) E filaOpls === 'semop' E NÃO (semOpDaFila === null) E NÃO (semOpDaFila.length === 0) | CrmTab.tsx:3720 |
| botão ou clique | Botao: Abrir o card [onClick={() => { setFormOp(formOpFromOp(c)); setModalAbrir(c); setA…] | CrmTab.tsx:3839 | secaoCrm === 'funil' E abaInterna === 'opls' E NÃO (oplsLoading) E filaOpls === 'semop' E NÃO (semOpDaFila === null) E NÃO (semOpDaFila.length === 0) | CrmTab.tsx:3721 |
| botão ou clique | Botao: Ver de todos [onClick={() => setDeQuemOpls('todas')}] | CrmTab.tsx:3851 | secaoCrm === 'funil' E abaInterna === 'opls' E NÃO (oplsLoading) E NÃO (filaOpls === 'semop') E oplsFiltradas.length === 0 E NÃO (erroOpls) E quemOpls === 'minhas' | CrmTab.tsx:3699 |
| coluna | (sem texto) | CrmTab.tsx:3858 | secaoCrm === 'funil' E abaInterna === 'opls' E NÃO (oplsLoading) E NÃO (filaOpls === 'semop') E NÃO (oplsFiltradas.length === 0) | CrmTab.tsx:3807 |
| coluna | (sem texto) | CrmTab.tsx:3860 | secaoCrm === 'funil' E abaInterna === 'opls' E NÃO (oplsLoading) E NÃO (filaOpls === 'semop') E NÃO (oplsFiltradas.length === 0) | CrmTab.tsx:3807 |
| campo | input | CrmTab.tsx:3896 | secaoCrm === 'funil' E abaInterna === 'opls' E NÃO (oplsLoading) E NÃO (filaOpls === 'semop') E NÃO (oplsFiltradas.length === 0) | CrmTab.tsx:3825 |
| aviso ou selo | ACN | CrmTab.tsx:3913 | secaoCrm === 'funil' E abaInterna === 'opls' E NÃO (oplsLoading) E NÃO (filaOpls === 'semop') E NÃO (oplsFiltradas.length === 0) | CrmDetalhe.tsx:32 |
| aviso ou selo | — | CrmTab.tsx:3918 | secaoCrm === 'funil' E abaInterna === 'opls' E NÃO (oplsLoading) E NÃO (filaOpls === 'semop') E NÃO (oplsFiltradas.length === 0) | CrmTab.tsx:3539 |
| aviso ou selo | <SeloDaEstrutura sinal={sinaisEstrutura.get(String(o.id))} /> | CrmTab.tsx:3936 | secaoCrm === 'funil' E abaInterna === 'opls' E NÃO (oplsLoading) E NÃO (filaOpls === 'semop') E NÃO (oplsFiltradas.length === 0) | CrmTab.tsx:3552 |
| aviso ou selo | Espera: | CrmTab.tsx:3938 | secaoCrm === 'funil' E abaInterna === 'opls' E NÃO (oplsLoading) E NÃO (filaOpls === 'semop') E NÃO (oplsFiltradas.length === 0) E o.almox_motivo_espera && ETAPAS_DO_ALMOX.includes(String(o.status_geral)) | CrmTab.tsx:3554 |
| aviso ou selo | <SeloPrometida op={o} /> | CrmTab.tsx:3947 | secaoCrm === 'funil' E abaInterna === 'opls' E NÃO (oplsLoading) E NÃO (filaOpls === 'semop') E NÃO (oplsFiltradas.length === 0) | CrmTab.tsx:3560 |
| botão ou clique | Botao: CRM [onClick={() => { setFormOp(formOpFromOp(crmCard)); setModalAbrir(cr…] | CrmTab.tsx:3955 | secaoCrm === 'funil' E abaInterna === 'opls' E NÃO (oplsLoading) E NÃO (filaOpls === 'semop') E NÃO (oplsFiltradas.length === 0) E crmCard | CrmTab.tsx:3564 |
| botão ou clique | Botao: LIBERAR FISCAL [onClick={() => liberarFiscalCrm(o)}] | CrmTab.tsx:3981 | secaoCrm === 'funil' E abaInterna === 'opls' E NÃO (oplsLoading) E NÃO (filaOpls === 'semop') E NÃO (oplsFiltradas.length === 0) E liberar | CrmTab.tsx:3568 |
| botão ou clique | Botao: REENVIAR P/ Fiscal FISCAL Telecom TELECOM PCP [onClick={() => reenviarDevolvida(o)}] | CrmTab.tsx:3988 | secaoCrm === 'funil' E abaInterna === 'opls' E NÃO (oplsLoading) E NÃO (filaOpls === 'semop') E NÃO (oplsFiltradas.length === 0) E devolvida | CrmTab.tsx:3572 |
| botão ou clique | Botao: CONFIRMAR ENTREGA [onClick={() => { setModalEntregaLote([o]); setNomeRecebeuLote(''); …] | CrmTab.tsx:3995 | secaoCrm === 'funil' E abaInterna === 'opls' E NÃO (oplsLoading) E NÃO (filaOpls === 'semop') E NÃO (oplsFiltradas.length === 0) E entregar | CrmTab.tsx:3577 |
| botão ou clique | Botao: RESPONDER PERGUNTAS [onClick={() => abrirPerguntasDaOpl(String(o.id))}] | CrmTab.tsx:4001 | secaoCrm === 'funil' E abaInterna === 'opls' E NÃO (oplsLoading) E NÃO (filaOpls === 'semop') E NÃO (oplsFiltradas.length === 0) E devolvida | CrmTab.tsx:3941 |
| botão ou clique | Botao: Notas [onClick={notas}] | CrmTab.tsx:4007 | secaoCrm === 'funil' E abaInterna === 'opls' E NÃO (oplsLoading) E NÃO (filaOpls === 'semop') E NÃO (oplsFiltradas.length === 0) E semPasso | CrmTab.tsx:3598 |
| aviso ou selo | FAT. ANTECIPADO · NF emitida · aguarda nota | CrmTab.tsx:4012 | secaoCrm === 'funil' E abaInterna === 'opls' E NÃO (oplsLoading) E NÃO (filaOpls === 'semop') E NÃO (oplsFiltradas.length === 0) E o.fat_antecipado_em && !liberar && o.status_geral !== 'Aguarda Emissao NF' && !entregar | CrmTab.tsx:3590 |
| menu | "Mais ações desta OP" | CrmTab.tsx:4017 | secaoCrm === 'funil' E abaInterna === 'opls' E NÃO (oplsLoading) E NÃO (filaOpls === 'semop') E NÃO (oplsFiltradas.length === 0) | CrmTab.tsx:3596 |
| item de menu | 'Editar a OP' | CrmTab.tsx:4018 | secaoCrm === 'funil' E abaInterna === 'opls' E NÃO (oplsLoading) E NÃO (filaOpls === 'semop') E NÃO (oplsFiltradas.length === 0) | CrmTab.tsx:3597 |
| item de menu | 'Notas' | CrmTab.tsx:4019 | secaoCrm === 'funil' E abaInterna === 'opls' E NÃO (oplsLoading) E NÃO (filaOpls === 'semop') E NÃO (oplsFiltradas.length === 0) E oculto=semPasso | CrmTab.tsx:3598 |
| item de menu | 'Solicitar compra' | CrmTab.tsx:4020 | secaoCrm === 'funil' E abaInterna === 'opls' E NÃO (oplsLoading) E NÃO (filaOpls === 'semop') E NÃO (oplsFiltradas.length === 0) | CrmTab.tsx:3599 |
| item de menu | 'Faturar antes' | CrmTab.tsx:4021 | secaoCrm === 'funil' E abaInterna === 'opls' E NÃO (oplsLoading) E NÃO (filaOpls === 'semop') E NÃO (oplsFiltradas.length === 0) E oculto=!podeFaturarAntes(o) | CrmTab.tsx:3600 |
| campo | input | CrmTab.tsx:4049 | secaoCrm === 'funil' E abaInterna === 'opls' E NÃO (oplsLoading) E NÃO (filaOpls === 'semop') E NÃO (oplsFiltradas.length === 0) | CrmTab.tsx:3885 |
| aviso ou selo | LOTE — unidades | CrmTab.tsx:4061 | secaoCrm === 'funil' E abaInterna === 'opls' E NÃO (oplsLoading) E NÃO (filaOpls === 'semop') E NÃO (oplsFiltradas.length === 0) | CrmTab.tsx:3616 |
| aviso ou selo | <SeloFluxosDoLote unidades={irmaos} /> | CrmTab.tsx:4062 | secaoCrm === 'funil' E abaInterna === 'opls' E NÃO (oplsLoading) E NÃO (filaOpls === 'semop') E NÃO (oplsFiltradas.length === 0) | CrmTab.tsx:3616 |
| aviso ou selo | ACN | CrmTab.tsx:4077 | secaoCrm === 'funil' E abaInterna === 'opls' E NÃO (oplsLoading) E NÃO (filaOpls === 'semop') E NÃO (oplsFiltradas.length === 0) | CrmTab.tsx:3906 |
| aviso ou selo | <SeloDaEstruturaDoLote sinais={irmaos.map((o) => sinaisEstrutura.get(String(o.id)))} /> | CrmTab.tsx:4083 | secaoCrm === 'funil' E abaInterna === 'opls' E NÃO (oplsLoading) E NÃO (filaOpls === 'semop') E NÃO (oplsFiltradas.length === 0) | CrmTab.tsx:3625 |
| aviso ou selo | com prazo em risco | CrmTab.tsx:4084 | secaoCrm === 'funil' E abaInterna === 'opls' E NÃO (oplsLoading) E NÃO (filaOpls === 'semop') E NÃO (oplsFiltradas.length === 0) E irmaos.some((o) => emRisco(o, hojeISO())) | CrmTab.tsx:3626 |
| aviso ou selo | : | CrmTab.tsx:4089 | secaoCrm === 'funil' E abaInterna === 'opls' E NÃO (oplsLoading) E NÃO (filaOpls === 'semop') E NÃO (oplsFiltradas.length === 0) | CrmTab.tsx:3628 |
| botão ou clique | Botao: Ocultar `Ver ${irmaos.length}` [onClick={()=>setLotesExpandidosOpls(s=>({...s,[base]:!expandido}))}] | CrmTab.tsx:4103 | secaoCrm === 'funil' E abaInterna === 'opls' E NÃO (oplsLoading) E NÃO (filaOpls === 'semop') E NÃO (oplsFiltradas.length === 0) | CrmTab.tsx:3917 |
| botão ou clique | Botao: Reenviar a devolvida `Reenviar as ${devolvidas.length} devolvidas` [onClick={() => reenviarDevolvidasD… | CrmTab.tsx:4109 | secaoCrm === 'funil' E abaInterna === 'opls' E NÃO (oplsLoading) E NÃO (filaOpls === 'semop') E NÃO (oplsFiltradas.length === 0) E irmaos.some((o) => o.status_geral === 'Devolvida Comercial') | CrmTab.tsx:3639 |
| botão ou clique | Botao: Fiscal [onClick={()=>liberarFiscalEmLote(new Set(irmaos.map((o) => o.id)))}] | CrmTab.tsx:4115 | secaoCrm === 'funil' E abaInterna === 'opls' E NÃO (oplsLoading) E NÃO (filaOpls === 'semop') E NÃO (oplsFiltradas.length === 0) E irmaos.some((o) => LIBERAVEIS_FISCAL.includes(o.status_geral)) E disabled={aplicandoLoteOpls} | CrmTab.tsx:3973 |
| menu | "Mais ações deste lote" | CrmTab.tsx:4120 | secaoCrm === 'funil' E abaInterna === 'opls' E NÃO (oplsLoading) E NÃO (filaOpls === 'semop') E NÃO (oplsFiltradas.length === 0) | CrmTab.tsx:3651 |
| item de menu | 'Chassi, placa e CNPJ do lote' | CrmTab.tsx:4121 | secaoCrm === 'funil' E abaInterna === 'opls' E NÃO (oplsLoading) E NÃO (filaOpls === 'semop') E NÃO (oplsFiltradas.length === 0) | CrmTab.tsx:3652 |
| item de menu | 'Resumo do lote' | CrmTab.tsx:4122 | secaoCrm === 'funil' E abaInterna === 'opls' E NÃO (oplsLoading) E NÃO (filaOpls === 'semop') E NÃO (oplsFiltradas.length === 0) | CrmTab.tsx:3653 |
| item de menu | 'Solicitar compra para o lote' | CrmTab.tsx:4123 | secaoCrm === 'funil' E abaInterna === 'opls' E NÃO (oplsLoading) E NÃO (filaOpls === 'semop') E NÃO (oplsFiltradas.length === 0) | CrmTab.tsx:3654 |
| item de menu | 'Faturar antes' | CrmTab.tsx:4124 | secaoCrm === 'funil' E abaInterna === 'opls' E NÃO (oplsLoading) E NÃO (filaOpls === 'semop') E NÃO (oplsFiltradas.length === 0) E oculto=!irmaos.some(podeFaturarAntes) | CrmTab.tsx:3655 |
| janela ou peça | ResumoLoteOpl: [onClose={() => setResumoLoteBase(null)}] | CrmTab.tsx:4150 | secaoCrm === 'funil' E abaInterna === 'opls' E resumoLoteBase | CrmTab.tsx:3970 |
| botão ou clique | Botao: Aplicando... Liberar Fiscal em Lote [onClick={() => liberarFiscalEmLote()}] | CrmTab.tsx:4161 | secaoCrm === 'funil' E abaInterna === 'opls' E oplsSelecionadas.size > 0 && !liberandoAoFiscal E disabled={aplicandoLoteOpls} | CrmTab.tsx:3941 |
| botão ou clique | Botao: Confirmar Entrega em Lote [onClick={() => { const alvos = oplsEmAberto.filter((o) => oplsSelec…] | CrmTab.tsx:4164 | secaoCrm === 'funil' E abaInterna === 'opls' E oplsSelecionadas.size > 0 && !liberandoAoFiscal | CrmTab.tsx:3950 |
| mensagem | 'Nenhuma das OPs selecionadas está "Faturado e Disponível para Entrega".' | CrmTab.tsx:4167 | secaoCrm === 'funil' E abaInterna === 'opls' E oplsSelecionadas.size > 0 && !liberandoAoFiscal E se alvos.length === 0 | CrmTab.tsx:3947 |
| botão ou clique | Botao: Editar selecionadas [onClick={abrirEditarLoteOpls}] | CrmTab.tsx:4173 | secaoCrm === 'funil' E abaInterna === 'opls' E oplsSelecionadas.size > 0 && !liberandoAoFiscal E podeEditarOplCompleta(currentUser) | CrmTab.tsx:3953 |
| botão ou clique | Botao: Limpar seleção [onClick={()=>setOplsSelecionadas(new Set())}] | CrmTab.tsx:4178 | secaoCrm === 'funil' E abaInterna === 'opls' E oplsSelecionadas.size > 0 && !liberandoAoFiscal | CrmTab.tsx:3958 |
| janela ou peça | ModalEditarOplLote: [onClose={()=>setEditarLoteOpls(null)}] | CrmTab.tsx:4184 | secaoCrm === 'funil' E abaInterna === 'opls' E editarLoteOpls | CrmTab.tsx:3978 |
| janela ou peça | LiberarFiscalModal: [onClose={() => setLiberandoAoFiscal(null)}] | CrmTab.tsx:4190 | secaoCrm === 'funil' E abaInterna === 'opls' E liberandoAoFiscal | CrmTab.tsx:3985 |
| botão ou clique | div: Confirmar Entrega ` — ${modalEntregaLote.length} unidades` ` — ${modalEntregaLote[0]?.opl}` O nome infor… | CrmTab.tsx:4195 | secaoCrm === 'funil' E abaInterna === 'opls' E modalEntregaLote | CrmTab.tsx:3989 |
| campo | input "Nome do receptor" | CrmTab.tsx:4208 | secaoCrm === 'funil' E abaInterna === 'opls' E modalEntregaLote | CrmTab.tsx:4005 |
| botão ou clique | Botao: Aplicando... CONFIRMAR [onClick={confirmarEntregaLote}] | CrmTab.tsx:4214 | secaoCrm === 'funil' E abaInterna === 'opls' E modalEntregaLote E disabled={aplicandoLoteOpls} | CrmTab.tsx:3992 |
| botão ou clique | Botao: Cancelar [onClick={()=>{setModalEntregaLote(null);setNomeRecebeuLote('');}}] | CrmTab.tsx:4217 | secaoCrm === 'funil' E abaInterna === 'opls' E modalEntregaLote E disabled={aplicandoLoteOpls} | CrmTab.tsx:3995 |
| janela | "modal-overlay acn-crm-overlay acn-crm-ov-op" | CrmTab.tsx:4230 | modalOp !== null | CrmTab.tsx:4179 |
| aviso ou selo | Cópia de . Nada é gravado até salvar. Número do PV, datas, arquivos, formação de preços, histórico, OPs e ven… | CrmTab.tsx:4238 | modalOp !== null E !modalOp?.id && formOp._copiaDe | CrmTab.tsx:4188 |
| campo | CampoMoeda {placeholder} | CrmTab.tsx:4248 | modalOp !== null E key === 'valor_registrado' | CrmTab.tsx:4198 |
| campo | input {placeholder} | CrmTab.tsx:4249 | modalOp !== null E NÃO (key === 'valor_registrado') | CrmTab.tsx:4199 |
| campo | ClienteAutocomplete "Vincular cliente do cadastro..." | CrmTab.tsx:4256 | modalOp !== null | CrmTab.tsx:4206 |
| campo | ColaboradorSelect "Selecione o operador" | CrmTab.tsx:4271 | modalOp !== null | CrmTab.tsx:4224 |
| campo | input "Nome do contato" | CrmTab.tsx:4284 | modalOp !== null | CrmTab.tsx:4234 |
| campo | CampoTelefone "(99) 99999-9999" | CrmTab.tsx:4290 | modalOp !== null | CrmTab.tsx:4240 |
| campo | input "email@exemplo.com" | CrmTab.tsx:4295 | modalOp !== null | CrmTab.tsx:4245 |
| campo | input {formOp.prox_contato\|\|''} | CrmTab.tsx:4302 | modalOp !== null | CrmTab.tsx:4253 |
| campo | input {formOp.hora_prox_contato\|\|''} | CrmTab.tsx:4307 | modalOp !== null | CrmTab.tsx:4258 |
| campo | ParticipantesPicker {participantesDe(formOp)} | CrmTab.tsx:4311 | modalOp !== null | CrmTab.tsx:4261 |
| campo | select {formOp.faturamento_empresa\|\|'ACN'} | CrmTab.tsx:4320 | modalOp !== null | CrmTab.tsx:4271 |
| campo | CampoMoeda "Valor que entra como receita" | CrmTab.tsx:4332 | modalOp !== null | CrmTab.tsx:4283 |
| botão ou clique | Botao: Cancelar [onClick={() => setModalOp(null)}] | CrmTab.tsx:4347 | modalOp !== null | CrmTab.tsx:4185 |
| botão ou clique | Botao: Salvando... Salvar [onClick={salvarOportunidade}] | CrmTab.tsx:4348 | modalOp !== null E disabled={salvando} | CrmTab.tsx:4182 |
| janela | "modal-overlay acn-crm-overlay acn-crm-ov-gate" | CrmTab.tsx:4358 | modalGate | CrmTab.tsx:4299 |
| aviso ou selo | Para avançar para " " , conclua os itens obrigatórios: | CrmTab.tsx:4364 | modalGate | CrmTab.tsx:4314 |
| botão ou clique | div: OBRIG. [onClick={() => toggleItem(modalGate.op.id, it.id, done)}] | CrmTab.tsx:4372 | modalGate | CrmTab.tsx:4321 |
| botão ou clique | Botao: Cancelar [onClick={() => setModalGate(null)}] | CrmTab.tsx:4386 | modalGate | CrmTab.tsx:4309 |
| botão ou clique | Botao: Avançar Estágio Itens pendentes [onClick={() => { if (ok) { const alvo = modalGate; setModalGate(nul…] | CrmTab.tsx:4387 | modalGate | CrmTab.tsx:4305 |
| janela | "modal-overlay acn-crm-overlay acn-crm-ov-emp" | CrmTab.tsx:4400 | modalEmpresaVenc | CrmTab.tsx:4334 |
| campo | input "Ex: 1838" | CrmTab.tsx:4412 | modalEmpresaVenc E !temPvValido(modalEmpresaVenc.op.numero_pv) | CrmTab.tsx:4346 |
| botão ou clique | Botao: [onClick={() => escolherEmpresaVencedora(emp)}] | CrmTab.tsx:4419 | modalEmpresaVenc | CrmTab.tsx:4353 |
| botão ou clique | Botao: Cancelar [onClick={() => setModalEmpresaVenc(null)}] | CrmTab.tsx:4426 | modalEmpresaVenc | CrmTab.tsx:4338 |
| janela | "modal-overlay acn-crm-overlay acn-crm-ov-enviado" | CrmTab.tsx:4434 | modalEnviado | CrmTab.tsx:4363 |
| campo | input "0000" | CrmTab.tsx:4448 | modalEnviado E disabled={pvTravado} | CrmTab.tsx:4379 |
| botão ou clique | Botao: [onClick={() => setTemperaturaSel(t.v)}] | CrmTab.tsx:4469 | modalEnviado | CrmTab.tsx:4400 |
| campo | input {enviadoContatoData} | CrmTab.tsx:4480 | modalEnviado | CrmTab.tsx:4412 |
| campo | input {enviadoContatoHora} | CrmTab.tsx:4482 | modalEnviado | CrmTab.tsx:4414 |
| botão ou clique | Botao: Cancelar [onClick={() => setModalEnviado(null)}] | CrmTab.tsx:4489 | modalEnviado E disabled={salvandoEnviado} | CrmTab.tsx:4369 |
| botão ou clique | Botao: Salvando... Confirmar Envio [onClick={confirmarEnviado}] | CrmTab.tsx:4490 | modalEnviado E disabled={salvandoEnviado} | CrmTab.tsx:4366 |
| botão ou clique | div: Temperatura do Lead frio 🧊 Frio morno 🌤️ Morno quente 🔥 Quente Cancelar Salvando... Salvar [onClick={… | CrmTab.tsx:4500 | modalEditarTemp | CrmTab.tsx:4422 |
| botão ou clique | Botao: [onClick={() => setTempEditSel(t.v)}] | CrmTab.tsx:4520 | modalEditarTemp | CrmTab.tsx:4443 |
| botão ou clique | Botao: Cancelar [onClick={() => setModalEditarTemp(null)}] | CrmTab.tsx:4529 | modalEditarTemp E disabled={salvandoTempEdit} | CrmTab.tsx:4428 |
| botão ou clique | Botao: Salvando... Salvar [onClick={confirmarEdicaoTemp}] | CrmTab.tsx:4530 | modalEditarTemp E disabled={salvandoTempEdit \|\| !tempEditSel} | CrmTab.tsx:4425 |
| botão ou clique | div: Ainda não pode ir para Faturado Nenhuma OP está vinculada a esta oportunidade ainda. Lance a OP (botão "… | CrmTab.tsx:4540 | avisoFaturadoBloq | CrmTab.tsx:4455 |
| botão ou clique | div: Ainda não pode ir para Faturado Nenhuma OP está vinculada a esta oportunidade ainda. Lance a OP (botão "… | CrmTab.tsx:4542 | avisoFaturadoBloq | CrmTab.tsx:4455 |
| botão ou clique | Botao: Entendido [onClick={() => setAvisoFaturadoBloq(null)}] | CrmTab.tsx:4566 | avisoFaturadoBloq | CrmTab.tsx:4458 |
| janela | "modal-overlay acn-crm-overlay acn-crm-ov-motivo" | CrmTab.tsx:4574 | modalMotivo | CrmTab.tsx:4481 |
| botão ou clique | Botao: Cancelar [onClick={() => setModalMotivo(null)}] | CrmTab.tsx:4587 | modalMotivo | CrmTab.tsx:4485 |
| botão ou clique | Botao: Confirmar Perda [onClick={confirmarPerda}] | CrmTab.tsx:4588 | modalMotivo | CrmTab.tsx:4484 |
| janela | "modal-overlay acn-crm-overlay acn-crm-ov-motivo" | CrmTab.tsx:4596 | modalDesist | CrmTab.tsx:4497 |
| botão ou clique | Botao: Cancelar [onClick={() => setModalDesist(null)}] | CrmTab.tsx:4609 | modalDesist | CrmTab.tsx:4501 |
| botão ou clique | Botao: Confirmar Desistência [onClick={confirmarDesistencia}] | CrmTab.tsx:4610 | modalDesist | CrmTab.tsx:4500 |
| janela ou peça | ModalSolicitarAnalise: [onClose={() => setModalSolicitarAnalise(null)}] | CrmTab.tsx:4618 | modalSolicitarAnalise | CrmTab.tsx:4515 |
| botão ou clique | div: Andamento da Negociação Nova atualização Salvando... Registrar Não foi possível ler o andamento ( ). Iss… | CrmTab.tsx:4631 | modalAndamento | CrmTab.tsx:4526 |
| botão ou clique | div: Andamento da Negociação Nova atualização Salvando... Registrar Não foi possível ler o andamento ( ). Iss… | CrmTab.tsx:4632 | modalAndamento | CrmTab.tsx:4526 |
| botão ou clique | Botao: "Fechar" [onClick={()=>setModalAndamento(null)}] | CrmTab.tsx:4639 | modalAndamento | CrmTab.tsx:4526 |
| campo | RichTextInput "Descreva o andamento da negociação... @Nome pra mencionar, selecione um trecho pra formatar" | CrmTab.tsx:4645 | modalAndamento | CrmTab.tsx:4531 |
| botão ou clique | Botao: Salvando... Registrar [onClick={salvarAndamentoCrm}] | CrmTab.tsx:4652 | modalAndamento E disabled={salvandoAndamento\|\|!novoAndamento.trim()} | CrmTab.tsx:4538 |
| aviso ou selo | Não foi possível ler o andamento ( ). Isso não quer dizer que não haja atualização. | CrmTab.tsx:4657 | modalAndamento E erroAndamentoModal | CrmTab.tsx:4543 |
| botão ou clique | Botao: Tentar de novo [onClick={() => lerAndamentoCrm(modalAndamento.id)}] | CrmTab.tsx:4657 | modalAndamento E erroAndamentoModal | CrmTab.tsx:4543 |
| botão ou clique | Botao: "Editar esta atualização" [onClick={() => { setEditandoAndId(h.id); setEditandoAndTexto(h.text…] | CrmTab.tsx:4676 | modalAndamento E NÃO (editandoAndId === h.id) E podeEditarAtualizacao(currentUser, h.usuario_nome) | CrmTab.tsx:4562 |
| botão ou clique | div: Converter para Licitação / Adesão a ATA Escolha o tipo de processo licitatório: Processo Licitatório Cri… | CrmTab.tsx:4691 | modalConverterLicit | CrmTab.tsx:4575 |
| botão ou clique | Botao: Processo Licitatório Cria nova licitação com status "Aberta" [onClick={() => converterParaLicitacao('l… | CrmTab.tsx:4706 | modalConverterLicit E disabled={salvando} | CrmTab.tsx:4589 |
| botão ou clique | Botao: Adesão a ATA Cria registro de Adesão a Ata de Registro de Preços [onClick={() => converterParaLicitaca… | CrmTab.tsx:4712 | modalConverterLicit E disabled={salvando} | CrmTab.tsx:4595 |
| botão ou clique | Botao: Cancelar [onClick={() => setModalConverterLicit(null)}] | CrmTab.tsx:4721 | modalConverterLicit | CrmTab.tsx:4579 |
| botão ou clique | div: Vincular a Processo Licitatório · PV Já vinculado a um processo Desvincular — · Não foi possível buscar … | CrmTab.tsx:4729 | modalVincularLicit | CrmTab.tsx:4607 |
| botão ou clique | Botao: Desvincular [onClick={() => ligarProcesso(null)}] | CrmTab.tsx:4743 | modalVincularLicit E modalVincularLicit.licitacao_processo_id | CrmTab.tsx:4619 |
| campo | input "🔍 Buscar por número, nome do projeto ou órgão..." | CrmTab.tsx:4749 | modalVincularLicit | CrmTab.tsx:4626 |
| botão ou clique | div: — · [onClick={() => ligarProcesso(lic.id)}] | CrmTab.tsx:4769 | modalVincularLicit | CrmTab.tsx:4645 |
| aviso ou selo | Não foi possível buscar os processos ( ). Isso não quer dizer que não exista nenhum. | CrmTab.tsx:4774 | modalVincularLicit E erroVincular | CrmTab.tsx:4650 |
| botão ou clique | Botao: Fechar [onClick={() => setModalVincularLicit(null)}] | CrmTab.tsx:4781 | modalVincularLicit | CrmTab.tsx:4610 |
| janela | "modal-overlay acn-crm-overlay acn-crm-ov-os" | CrmTab.tsx:4789 | modalConverter | CrmTab.tsx:4660 |
| botão ou clique | Botao: Cancelar [onClick={() => setModalConverter(null)}] | CrmTab.tsx:4808 | modalConverter | CrmTab.tsx:4666 |
| botão ou clique | Botao: Criando... Criar OS [onClick={converterGanho}] | CrmTab.tsx:4809 | modalConverter E disabled={salvando} | CrmTab.tsx:4663 |
| botão ou clique | div: Editar Venda Registrar Venda / Adesão ata Ata Nº da OP Vinculada (formato XXXX.XXXX) Formato XXXX.XXXX —… | CrmTab.tsx:4819 | modalVenda | CrmTab.tsx:4683 |
| aviso ou selo | Ata | CrmTab.tsx:4829 | modalVenda E modalVenda.op E modalVenda.op.tipo_licitacao === 'ata' | CrmTab.tsx:4694 |
| campo | input "Ex: 2024.0001" | CrmTab.tsx:4836 | modalVenda | CrmTab.tsx:4701 |
| campo | CampoMoeda {placeholder} | CrmTab.tsx:4853 | modalVenda E key.startsWith('valor_') | CrmTab.tsx:4718 |
| campo | input {placeholder} | CrmTab.tsx:4854 | modalVenda E NÃO (key.startsWith('valor_')) | CrmTab.tsx:4719 |
| campo | select {formVenda.status_faturamento} | CrmTab.tsx:4861 | modalVenda | CrmTab.tsx:4726 |
| campo | input "Ex: 004821" | CrmTab.tsx:4872 | modalVenda E formVenda.status_faturamento === 'faturado' | CrmTab.tsx:4737 |
| campo | input {formVenda.data_faturamento\|\|''} | CrmTab.tsx:4878 | modalVenda E formVenda.status_faturamento === 'faturado' | CrmTab.tsx:4743 |
| campo | ColaboradorSelect "Selecione o operador" | CrmTab.tsx:4887 | modalVenda | CrmTab.tsx:4755 |
| campo | MencaoTextarea "Notas adicionais sobre esta venda / adesão... @Nome para mencionar" | CrmTab.tsx:4896 | modalVenda | CrmTab.tsx:4763 |
| botão ou clique | Botao: Cancelar [onClick={() => setModalVenda(null)}] | CrmTab.tsx:4903 | modalVenda | CrmTab.tsx:4689 |
| botão ou clique | Botao: Salvando... Salvar Venda Filha [onClick={salvarVenda}] | CrmTab.tsx:4904 | modalVenda E disabled={salvando} | CrmTab.tsx:4686 |
| janela ou peça | ModalSolicitarCompra: [onClose={() => setModalCompras(null)}] | CrmTab.tsx:4914 | modalCompras | CrmTab.tsx:4771 |
| botão ou clique | Botao: Restaurar [onClick={() => setAbrirMinimized(false)}] | CrmTab.tsx:4940 | modalAbrir && abrirMinimized | CrmTab.tsx:4796 |
| botão ou clique | Botao: "Fechar" [onClick={fecharModalAbrir}] | CrmTab.tsx:4941 | modalAbrir && abrirMinimized | CrmTab.tsx:4797 |
| janela ou peça | OplDetalheModal: [onClose={() => { setOplDoCardAberta(null); load(true); }}] | CrmTab.tsx:4948 | oplDoCardAberta | CrmTab.tsx:4804 |
| janela | "acn-crm-ab-fundo" | CrmTab.tsx:4952 | modalAbrir && !abrirMinimized | CrmTab.tsx:4808 |
| botão ou clique | Botao: Ir para a OP `${base} (${oplsDoCard.length} unidades)` [onClick={() => setOplDoCardAberta(primeira)}] | CrmTab.tsx:4970 | modalAbrir && !abrirMinimized E oplsDoCard.length > 0 | CrmTab.tsx:4826 |
| botão ou clique | Botao: "Copiar o link deste card" [onClick={() => copiarLinkDoRegistroComAviso('crm', 'card', modalAbr…] | CrmTab.tsx:4979 | modalAbrir && !abrirMinimized | CrmTab.tsx:4835 |
| link e endereço | copiarLinkDoRegistroComAviso('crm', 'card', modalAbrir.id, 'do card') | CrmTab.tsx:4979 | modalAbrir && !abrirMinimized | CrmTab.tsx:4835 |
| botão ou clique | Botao: "Minimizar" [onClick={() => setAbrirMinimized(true)}] | CrmTab.tsx:4980 | modalAbrir && !abrirMinimized | CrmTab.tsx:4836 |
| botão ou clique | Botao: "Fechar" [onClick={fecharModalAbrir}] | CrmTab.tsx:4981 | modalAbrir && !abrirMinimized | CrmTab.tsx:4837 |
| campo | input | CrmTab.tsx:4997 | modalAbrir && !abrirMinimized E modalAbrir.funil === 'licitacao' | CrmTab.tsx:4853 |
| campo | CampoMoeda {placeholder} | CrmTab.tsx:5022 | modalAbrir && !abrirMinimized E key === 'valor_registrado' | CrmTab.tsx:4878 |
| campo | input {placeholder} | CrmTab.tsx:5023 | modalAbrir && !abrirMinimized E NÃO (key === 'valor_registrado') | CrmTab.tsx:4879 |
| campo | input "0000" | CrmTab.tsx:5041 | modalAbrir && !abrirMinimized E disabled={pvTravado} | CrmTab.tsx:4897 |
| campo | select {formOp.estagio_id\|\|''} | CrmTab.tsx:5051 | modalAbrir && !abrirMinimized | CrmTab.tsx:4907 |
| campo | select {opAtual.tipo_negocio \|\| ''} | CrmTab.tsx:5065 | modalAbrir && !abrirMinimized | CrmTab.tsx:4921 |
| botão ou clique | Botao: Mudar [onClick={() => { setModalEditarTemp(opAtual); setTempEditSel((opAtu…] | CrmTab.tsx:5073 | modalAbrir && !abrirMinimized E modalAbrir.funil === 'venda_direta' | CrmTab.tsx:4929 |
| campo | input "qtd" | CrmTab.tsx:5084 | modalAbrir && !abrirMinimized E (getEst(formOp.estagio_id)?.tipo === 'aguardando_empenho' \|\| (formOp.carros_previstos !== '' && formOp.carros_previstos != null)) | CrmTab.tsx:4940 |
| aba ou filtro | Chips {[{ id: 'ACN', rotulo: 'ACN' }, { id: 'DETECH', rotulo: 'DETECH' }]} | CrmTab.tsx:5093 | modalAbrir && !abrirMinimized E isGanho(getEst(formOp.estagio_id)) | CrmTab.tsx:4949 |
| campo | ClienteAutocomplete "Vincular cliente..." | CrmTab.tsx:5106 | modalAbrir && !abrirMinimized | CrmTab.tsx:4962 |
| campo | ColaboradorSelect "Selecione o operador" | CrmTab.tsx:5115 | modalAbrir && !abrirMinimized | CrmTab.tsx:4971 |
| campo | input "Nome do contato" | CrmTab.tsx:5123 | modalAbrir && !abrirMinimized | CrmTab.tsx:4979 |
| campo | CampoTelefone "(99) 99999-9999" | CrmTab.tsx:5129 | modalAbrir && !abrirMinimized | CrmTab.tsx:4985 |
| campo | input "email@exemplo.com" | CrmTab.tsx:5134 | modalAbrir && !abrirMinimized | CrmTab.tsx:4990 |
| campo | input {formOp.prox_contato\|\|''} | CrmTab.tsx:5141 | modalAbrir && !abrirMinimized | CrmTab.tsx:4998 |
| campo | input {formOp.hora_prox_contato\|\|''} | CrmTab.tsx:5146 | modalAbrir && !abrirMinimized | CrmTab.tsx:5002 |
| campo | ParticipantesPicker {participantesDe(formOp)} | CrmTab.tsx:5151 | modalAbrir && !abrirMinimized | CrmTab.tsx:5007 |
| botão ou clique | Botao: Salvando... Salvar Alterações [onClick={salvarAbrirForm}] | CrmTab.tsx:5158 | modalAbrir && !abrirMinimized E disabled={salvando} | CrmTab.tsx:5014 |
| botão ou clique | Botao: Fechar [onClick={fecharModalAbrir}] | CrmTab.tsx:5161 | modalAbrir && !abrirMinimized | CrmTab.tsx:5017 |
| botão ou clique | Botao: Nova OP / OS [onClick={() => lancarOpDoCard(modalAbrir)}] | CrmTab.tsx:5162 | modalAbrir && !abrirMinimized | CrmTab.tsx:5018 |
| aba ou filtro | Abas {TABS_CRM.map(t => ({ id: t.key, icone: t.icone, classe: t.naoLida ? 'destacada' : '', rotulo: <>{t.labe… | CrmTab.tsx:5185 | modalAbrir && !abrirMinimized | CrmTab.tsx:5041 |
| botão ou clique | Botao: "Copiar o link deste card" [onClick={() => copiarLinkDoRegistroComAviso('crm', 'card', modalAbr…] | CrmTab.tsx:5192 | modalAbrir && !abrirMinimized E abrirModoSplit === 'direita' | CrmTab.tsx:5048 |
| link e endereço | copiarLinkDoRegistroComAviso('crm', 'card', modalAbrir.id, 'do card') | CrmTab.tsx:5192 | modalAbrir && !abrirMinimized E abrirModoSplit === 'direita' | CrmTab.tsx:5048 |
| botão ou clique | Botao: "Minimizar" [onClick={() => setAbrirMinimized(true)}] | CrmTab.tsx:5193 | modalAbrir && !abrirMinimized E abrirModoSplit === 'direita' | CrmTab.tsx:5049 |
| botão ou clique | Botao: "Fechar" [onClick={fecharModalAbrir}] | CrmTab.tsx:5194 | modalAbrir && !abrirMinimized E abrirModoSplit === 'direita' | CrmTab.tsx:5050 |
| campo | textarea "Adicione observações da sua análise..." | CrmTab.tsx:5246 | modalAbrir && !abrirMinimized E abrirTabDir === 'analise' | CrmTab.tsx:5103 |
| campo | input | CrmTab.tsx:5254 | modalAbrir && !abrirMinimized E abrirTabDir === 'analise' | CrmTab.tsx:5110 |
| botão ou clique | Botao: Salvando... Salvar Análise [onClick={salvarAbrirDoc}] | CrmTab.tsx:5257 | modalAbrir && !abrirMinimized E abrirTabDir === 'analise' E disabled={abrirSalvandoDoc \|\| (!abrirUploadFile && !abrirUploadDesc.trim())} | CrmTab.tsx:5113 |
| link | Arquivo | CrmTab.tsx:5276 | modalAbrir && !abrirMinimized E abrirTabDir === 'analise' E abrirDocs.length > 0 E d.url | CrmTab.tsx:5132 |
| botão ou clique | Botao: "Excluir este registro" [onClick={() => excluirAbrirDoc(d.id,'licitacao_documentos', (d.cont…] | CrmTab.tsx:5286 | modalAbrir && !abrirMinimized E abrirTabDir === 'analise' E abrirDocs.length > 0 E currentUser?.perfil==='Admin' | CrmTab.tsx:5142 |
| campo | MencaoTextarea "Descreva o andamento... use @Nome para mencionar alguém" | CrmTab.tsx:5306 | modalAbrir && !abrirMinimized E abrirTabDir === 'andamento' | CrmTab.tsx:5162 |
| botão ou clique | Botao: Salvando... Registrar [onClick={salvarAbrirAndamento}] | CrmTab.tsx:5309 | modalAbrir && !abrirMinimized E abrirTabDir === 'andamento' E disabled={abrirSalvandoDoc \|\| !abrirNovoText.trim()} | CrmTab.tsx:5165 |
| botão ou clique | Botao: "Editar esta atualização" [onClick={() => { setEditandoAndId(h.id); setEditandoAndTexto(h.text…] | CrmTab.tsx:5336 | modalAbrir && !abrirMinimized E abrirTabDir === 'andamento' E NÃO (editandoAndId === h.id) E podeEditarAtualizacao(currentUser, h.usuario_nome) | CrmTab.tsx:5192 |
| botão ou clique | Botao: "Excluir esta atualização" [onClick={() => excluirAbrirDoc(h.id,'crm_historico')}] | CrmTab.tsx:5340 | modalAbrir && !abrirMinimized E abrirTabDir === 'andamento' E NÃO (editandoAndId === h.id) E currentUser?.perfil==='Admin' | CrmTab.tsx:5196 |
| campo | input | CrmTab.tsx:5360 | modalAbrir && !abrirMinimized E abrirTabDir !== 'andamento' && abrirTabDir !== 'analise' && abrirTabDir !== 'cotacoes' | CrmTab.tsx:5216 |
| campo | input "Legenda / descrição (opcional)" | CrmTab.tsx:5362 | modalAbrir && !abrirMinimized E abrirTabDir !== 'andamento' && abrirTabDir !== 'analise' && abrirTabDir !== 'cotacoes' | CrmTab.tsx:5218 |
| botão ou clique | Botao: Salvando... Salvar [onClick={salvarAbrirDoc}] | CrmTab.tsx:5364 | modalAbrir && !abrirMinimized E abrirTabDir !== 'andamento' && abrirTabDir !== 'analise' && abrirTabDir !== 'cotacoes' E disabled={abrirSalvandoDoc \|\| (!abrirUploadFile && !abrirUploadDesc.trim())} | CrmTab.tsx:5220 |
| link | Arquivo | CrmTab.tsx:5378 | modalAbrir && !abrirMinimized E abrirTabDir !== 'andamento' && abrirTabDir !== 'analise' && abrirTabDir !== 'cotacoes' E d.url | CrmTab.tsx:5234 |
| botão ou clique | Botao: "Excluir este registro" [onClick={() => excluirAbrirDoc(d.id,'licitacao_documentos')}] | CrmTab.tsx:5389 | modalAbrir && !abrirMinimized E abrirTabDir !== 'andamento' && abrirTabDir !== 'analise' && abrirTabDir !== 'cotacoes' E currentUser?.perfil==='Admin' | CrmTab.tsx:5245 |
| botão ou clique | div: Lançar Chassi/Placa/CNPJ — Lote unidades. Cada veículo pode ter seu próprio CNPJ de faturamento, diferen… | CrmTab.tsx:5412 | modalLote | CrmTab.tsx:5268 |
| campo | textarea {'Ex. só chassi:\n9BW...\n9BW...\n\nEx. placa + chassi:\nABC1D23\t9BW...\nDEF4G56\t9BW...'} | CrmTab.tsx:5441 | modalLote | CrmTab.tsx:5298 |
| botão ou clique | Botao: Aplicar às unidades abaixo [onClick={aplicarColaChassis}] | CrmTab.tsx:5443 | modalLote | CrmTab.tsx:5300 |
| campo | input {loteForm[o.id]?.chassi\|\|''} | CrmTab.tsx:5456 | modalLote | CrmTab.tsx:5313 |
| campo | input {loteForm[o.id]?.placa\|\|''} | CrmTab.tsx:5460 | modalLote | CrmTab.tsx:5317 |
| campo | input "Pode ser diferente do cliente" | CrmTab.tsx:5466 | modalLote | CrmTab.tsx:5323 |
| campo | input {loteForm[o.id]?.razao_social_faturamento\|\|''} | CrmTab.tsx:5471 | modalLote | CrmTab.tsx:5329 |
| botão ou clique | Botao: Cancelar [onClick={() => setModalLote(null)}] | CrmTab.tsx:5480 | modalLote | CrmTab.tsx:5274 |
| botão ou clique | Botao: Salvando... `Salvar ${modalLote.length} Unidades` [onClick={salvarLote}] | CrmTab.tsx:5481 | modalLote E disabled={loteSalvando} | CrmTab.tsx:5271 |
| janela ou peça | RespostasEmLote: [onClose={() => setOplPerguntas(null)}] | CrmTab.tsx:5513 | oplPerguntas | CrmTab.tsx:5363 |
| janela ou peça | OplAcompModal: [onClose={() => setOplAcomp(null)}] | CrmTab.tsx:5519 | oplAcomp | CrmTab.tsx:5369 |
| janela ou peça | NovaOpOsModal: [onClose={() => { const m = modalNovaOpOs; setModalNovaOpOs(null); i…] | CrmTab.tsx:5533 | modalNovaOpOs | CrmTab.tsx:5384 |

## src/IndicadoresDoComercialTela.tsx (5)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| aviso ou selo | Não foi possível ler os indicadores ( ). | IndicadoresDoComercialTela.tsx:38 | se erro | IndicadoresDoComercialTela.tsx:38 |
| botão ou clique | Botao: Tentar de novo [onClick={carregar}] | IndicadoresDoComercialTela.tsx:38 | se erro | IndicadoresDoComercialTela.tsx:38 |
| coluna | Etapa | IndicadoresDoComercialTela.tsx:64 | sempre | IndicadoresDoComercialTela.tsx:64 |
| coluna | Saíram dela | IndicadoresDoComercialTela.tsx:64 | sempre | IndicadoresDoComercialTela.tsx:64 |
| coluna | Metade saiu em | IndicadoresDoComercialTela.tsx:64 | sempre | IndicadoresDoComercialTela.tsx:64 |

## src/OpsExcluidas.tsx (12)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| botão ou clique | div: OP EXCLUÍDA Excluída por em . Motivo: Estava em: . Esta OP não aparece em nenhuma outra tela e o número … | OpsExcluidas.tsx:39 | sempre | OpsExcluidas.tsx:39 |
| aviso ou selo | EXCLUÍDA | OpsExcluidas.tsx:42 | sempre | OpsExcluidas.tsx:42 |
| aviso ou selo | Excluída por em . Motivo: Estava em: . Esta OP não aparece em nenhuma outra tela e o número dela não pode ser… | OpsExcluidas.tsx:45 | sempre | OpsExcluidas.tsx:46 |
| aviso ou selo | Não foi possível ler o histórico ( ). | OpsExcluidas.tsx:70 | erroLogs | OpsExcluidas.tsx:70 |
| botão ou clique | Botao: Fechar [onClick={onClose}] | OpsExcluidas.tsx:77 | sempre | OpsExcluidas.tsx:77 |
| aviso ou selo | Não foi possível ler as OPs excluídas ( ). | OpsExcluidas.tsx:90 | erro | OpsExcluidas.tsx:90 |
| botão ou clique | Botao: Tentar de novo [onClick={onTentarDeNovo}] | OpsExcluidas.tsx:90 | erro E onTentarDeNovo | OpsExcluidas.tsx:90 |
| botão ou clique | Botao: Esconder Mostrar OPs excluídas ( ) [onClick={() => setAberta(a => !a)}] | OpsExcluidas.tsx:93 | lista.length > 0 | OpsExcluidas.tsx:93 |
| coluna | (sem texto) | OpsExcluidas.tsx:99 | lista.length > 0 E aberta | OpsExcluidas.tsx:99 |
| aviso ou selo | EXCLUÍDA | OpsExcluidas.tsx:103 | lista.length > 0 E aberta | OpsExcluidas.tsx:103 |
| botão ou clique | Botao: Ver [onClick={() => setVer(o as Opl)}] | OpsExcluidas.tsx:110 | lista.length > 0 E aberta | OpsExcluidas.tsx:110 |
| janela ou peça | OpExcluidaModal: [onClose={() => setVer(null)}] | OpsExcluidas.tsx:119 | ver | OpsExcluidas.tsx:119 |

## O que o rascunho não pega (conferido na segunda leitura)

| função | arquivo:linha | condição | destino novo |
|---|---|---|---|
| escolher a etapa, no celular | CrmTab.tsx:3161 | celular | CrmTab.tsx:3094 |
| cor da etapa no nome da coluna | CrmTab.tsx:3142 | sempre | CrmTab.tsx:3111 |
| soma dos preços formados da coluna | CrmTab.tsx:3197 | total > 0 | CrmTab.tsx:3123 |
| contagem por sub-etapa | CrmTab.tsx:3209 | !col.terminal | CrmTab.tsx:3129 |
| etiqueta de card com alteração não vista | CrmTab.tsx:593 | naoLido | CrmTab.tsx:2744 |
| próximo contato no card | CrmTab.tsx:2754 | op.prox_contato | CrmTab.tsx:2755 |
| checklist da etapa no card | CrmTab.tsx:2770 | chk && !ganho && !perdido | CrmTab.tsx:2763 |
| análise pedida, no card | CrmTab.tsx:2720 | sempre | CrmTab.tsx:2735 |
| margem no card | CrmTab.tsx:2723 | markupPorOp[op.id] !== undefined | CrmTab.tsx:2737 |
| números da ata no card | CrmTab.tsx:2850 | ganho && tipo ata; Faturado só com podeVerTotais | CrmTab.tsx:2773 |
| pedidos de cancelamento esperando resposta | CrmTab.tsx:3462 | sempre | CrmTab.tsx:4096 |
| Agenda | CrmTab.tsx:3560 | aba Agenda | CrmTab.tsx:4136 |
| Demandas | CrmTab.tsx:3597 | aba Demandas | CrmTab.tsx:4172 |
| Contatos | CrmTab.tsx:3466 | aba Contatos (peça da fatia 2) | CrmTab.tsx:4126 |
| totais dos Faturamentos | CrmTab.tsx:3279 | podeVerFaturamentos | CrmTab.tsx:3183 |
| número da OP que abre a OP | CrmTab.tsx:3899 | sempre | CrmTab.tsx:3826 |
| número do lote que abre o lote | CrmTab.tsx:4059 | lote | CrmTab.tsx:3893 |
| onde está e desde quando | CrmTab.tsx:3935 | sempre | CrmTab.tsx:3549 |
| anexos da OP | CrmTab.tsx:4016 | sempre | CrmTab.tsx:3591 |
| sem modelo, chassi ou placa | CrmTab.tsx:4071 | lote com unidade sem o dado | CrmTab.tsx:3618 |
| a unidade mais parada | CrmTab.tsx:4096 | lote | CrmTab.tsx:3631 |
| OPs excluídas | CrmTab.tsx:4142 | sempre (a leitura é do banco) | CrmTab.tsx:3695 |
