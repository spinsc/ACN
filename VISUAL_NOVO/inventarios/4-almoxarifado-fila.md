# Inventário: etapa 4, Almoxarifado (e Telecom › Separação e envio), fatia 1: a fila e as abas

**Fatias:** (1) a fila, A conferir, Demandas, Histórico e as janelas pequenas da fila; (2) as janelas do kit e da embalagem; (3) o Estoque.
**Só desta tela (fatia 1):** `AlmoxarifadoTab.tsx` (a parte da fila), `MarcarOpsTela.tsx`, `ReabrirKitTela.tsx`, `FreteSemPedidoTela.tsx`, `JanelasDoLoteTela.tsx`, `FaltaDeMaterialTela.tsx`, `SobraDeOpTela.tsx`, `AvisoPendenciaSanada.tsx`, `RecadoDoPcpTela.tsx`, `almoxfila.css`, e o painel "Fabricação pronta" de `Estoque.tsx`.
**Compartilhados que ela edita:** `TelecomTab.tsx` (só a moldura da aba Separação e envio).
**Telas em que aparece:** Almoxarifado e Telecom › Separação e envio (`setor="Telecom"`: sem abas, sem estoque, sem impressão da fila; quem diz é `CapacidadesDoSetor.ts`).


Feito sobre `origin/main` 499397d4. Rascunho de `inventario.cjs`: conferir linha por linha, dizer a função em português e preencher o destino.

## src/AlmoxarifadoTab.tsx (278)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| link e endereço | useAbaNoEndereco({ tela: cap.telaNoEndereco, inicial: () => (window.__acnDeepLink?.contexto === 'demanda' \|\… | AlmoxarifadoTab.tsx:115 | sempre | AlmoxarifadoTab.tsx:127 |
| chega de fora | window.__acnDeepLink?.contexto | AlmoxarifadoTab.tsx:117 | sempre | AlmoxarifadoTab.tsx:128 |
| chega de fora | window.__acnDeepLink?.contexto | AlmoxarifadoTab.tsx:117 | sempre | AlmoxarifadoTab.tsx:128 |
| link e endereço | useFiltroNoEndereco({ tela: cap.telaNoEndereco, aba: 'estoque', chave: 'ver', padrao: 'saldos', validar: v =>… | AlmoxarifadoTab.tsx:128 | sempre | AlmoxarifadoTab.tsx:139 |
| link e endereço | useFiltroNoEndereco({ tela: cap.telaNoEndereco, aba: 'fila', chave: 'fila', padrao: 'todas', validar: ehFiltr… | AlmoxarifadoTab.tsx:161 | sempre | AlmoxarifadoTab.tsx:139 |
| link e endereço | useFiltroNoEndereco({ tela: cap.telaNoEndereco, aba: 'fila', chave: 'ordem', padrao: 'prazo', validar: ehOrde… | AlmoxarifadoTab.tsx:162 | sempre | AlmoxarifadoTab.tsx:139 |
| chega de fora | 'keydown' | AlmoxarifadoTab.tsx:245 | sempre | AlmoxarifadoTab.tsx:256 |
| mensagem | gravou.frase | AlmoxarifadoTab.tsx:277 | se !gravou.ok E se gravou.motivo === 'erro' | AlmoxarifadoTab.tsx:288 |
| mensagem | gravou.frase | AlmoxarifadoTab.tsx:277 | se !gravou.ok | AlmoxarifadoTab.tsx:288 |
| mensagem | `A OP ${opl.opl} foi atualizada, mas o histórico de movimentação não foi gravado: ${explicarErroDoBanco(erroL… | AlmoxarifadoTab.tsx:285 | se erroLog | AlmoxarifadoTab.tsx:296 |
| mensagem | falha.frase | AlmoxarifadoTab.tsx:293 | sempre | AlmoxarifadoTab.tsx:304 |
| mensagem | aviso | AlmoxarifadoTab.tsx:300 | se aviso | AlmoxarifadoTab.tsx:311 |
| mensagem | `O pedido de frete da OP ${op.opl} abriu, mas o histórico de movimentação não foi gravado: ${explicarErroDoBa… | AlmoxarifadoTab.tsx:305 | se error | AlmoxarifadoTab.tsx:316 |
| mensagem | r.erro | AlmoxarifadoTab.tsx:315 | se !r.aberto | AlmoxarifadoTab.tsx:326 |
| mensagem | `Pedido de frete da OP ${f.numeroOp} aberto: a Logística já pode cotar.` | AlmoxarifadoTab.tsx:319 | sempre | AlmoxarifadoTab.tsx:330 |
| mensagem | lida.frase | AlmoxarifadoTab.tsx:334 | se !lida.ok | AlmoxarifadoTab.tsx:345 |
| mensagem | `A OP ${o.opl} já não tem baixa de estoque pendente. A lista foi atualizada.` | AlmoxarifadoTab.tsx:335 | se !lida.pendente | AlmoxarifadoTab.tsx:346 |
| mensagem | naoGravou | AlmoxarifadoTab.tsx:339 | se naoGravou | AlmoxarifadoTab.tsx:349 |
| mensagem | `A baixa foi refeita, mas o histórico de movimentação da OP ${o.opl} não foi gravado: ${explicarErroDoBanco(e… | AlmoxarifadoTab.tsx:341 | se erroLog | AlmoxarifadoTab.tsx:352 |
| mensagem | avisoDaBaixa(baixa, o.opl) | AlmoxarifadoTab.tsx:342 | se baixaFalhou(baixa) | AlmoxarifadoTab.tsx:353 |
| mensagem | `Baixa do estoque da OP ${o.opl} refeita com sucesso. ${textoDaBaixa(baixa)}` | AlmoxarifadoTab.tsx:343 | sempre | AlmoxarifadoTab.tsx:354 |
| mensagem | falha | AlmoxarifadoTab.tsx:376 | se falha | AlmoxarifadoTab.tsx:387 |
| mensagem | `Não consegui ler as remessas desta OP (${r.erro}). Tente de novo.` | AlmoxarifadoTab.tsx:396 | se r.erro | AlmoxarifadoTab.tsx:407 |
| mensagem | `Não consegui conferir quais itens têm número de série (${m.erro}). Informe produto e serial à mão.` | AlmoxarifadoTab.tsx:471 | se ehVendaEnvioOp(opl) E se m.erro | AlmoxarifadoTab.tsx:482 |
| pergunta | 'Fechar sem gravar?\n\nO que foi digitado nesta janela (volumes, peso, medidas, seriais, observações, fotos) … | AlmoxarifadoTab.tsx:515 | retratoDaEmbalagem(conferencia, embForm, fotosEnvio.length) !== retratoEmb.current | AlmoxarifadoTab.tsx:526 |
| pergunta | 'Já há volumes digitados nesta janela.\n\nSubstituir pelos da embalagem da OP ' + ultimaEmb.opl + '?' | AlmoxarifadoTab.tsx:522 | embalagemJaMexida(caixasDoForm(embForm)) | AlmoxarifadoTab.tsx:533 |
| mensagem | `A embalagem da OP ${o.opl} foi gravada, mas não consegui abrir o registro de retirada pelo cliente. Motivo: … | AlmoxarifadoTab.tsx:532 | se falha | AlmoxarifadoTab.tsx:543 |
| mensagem | frase | AlmoxarifadoTab.tsx:547 | sempre | AlmoxarifadoTab.tsx:556 |
| mensagem | `Não foi possível gravar a parte do ${setor} da OP ${opl!.opl}: ${gravouParte.erro}\n\nNada foi enviado; tent… | AlmoxarifadoTab.tsx:569 | se !gravouParte.ok | AlmoxarifadoTab.tsx:580 |
| mensagem | `A parte do ${setor} foi gravada, mas os dados da OP ${opl!.opl} não foram atualizados: ${erroOp}\n\nA OP est… | AlmoxarifadoTab.tsx:589 | se !ultima E se erroOp | AlmoxarifadoTab.tsx:600 |
| mensagem | `A parte foi registrada, mas o histórico de movimentação da OP ${opl!.opl} não foi gravado: ${explicarErroDoB… | AlmoxarifadoTab.tsx:595 | se !ultima E se erroLog | AlmoxarifadoTab.tsx:606 |
| mensagem | avisoDaBaixa(baixaEmb, opl!.opl) | AlmoxarifadoTab.tsx:599 | se !ultima E se baixaFalhou(baixaEmb) | AlmoxarifadoTab.tsx:610 |
| mensagem | `Parte do ${setor} registrada. A OP ${opl!.opl} sai da sua fila e espera o ${outro}; o frete único abre quand… | AlmoxarifadoTab.tsx:600 | se !ultima | AlmoxarifadoTab.tsx:611 |
| mensagem | `As duas partes estão embaladas, mas a OP ${opl!.opl} não andou. Abra "EMBALAR" de novo no ${setor} para conc… | AlmoxarifadoTab.tsx:613 | se !gravouOp | AlmoxarifadoTab.tsx:624 |
| mensagem | avisoDaBaixa(baixaEmb, opl!.opl) | AlmoxarifadoTab.tsx:626 | se baixaFalhou(baixaEmb) | AlmoxarifadoTab.tsx:610 |
| mensagem | `As duas partes estão embaladas, mas houve erro ao abrir a solicitação de frete: ${frete.porAbrir.motivo}` | AlmoxarifadoTab.tsx:627 | se frete?.porAbrir | AlmoxarifadoTab.tsx:638 |
| mensagem | fraseDoGrupo | AlmoxarifadoTab.tsx:628 | se seguraNoGrupo | AlmoxarifadoTab.tsx:635 |
| mensagem | `Última parte registrada. Frete por conta do cliente — OP ${opl!.opl} liberada direto para o Comercial.` | AlmoxarifadoTab.tsx:629 | se freteComCliente | AlmoxarifadoTab.tsx:640 |
| mensagem | `Última parte registrada. Solicitação de frete único aberta para a Logística cotar (OP ${opl!.opl}): ${carga.… | AlmoxarifadoTab.tsx:630 | sempre | AlmoxarifadoTab.tsx:641 |
| pergunta | `Refazer a parte do ${setor} da OP ${o.opl}?\n\nA parte que foi embalada é descartada e a OP volta para a sua… | AlmoxarifadoTab.tsx:638 | sempre | AlmoxarifadoTab.tsx:649 |
| mensagem | `Não foi possível reabrir a parte do ${setor} da OP ${o.opl}: ${erro}` | AlmoxarifadoTab.tsx:641 | se erro | AlmoxarifadoTab.tsx:652 |
| mensagem | `A parte foi reaberta, mas o histórico de movimentação da OP ${o.opl} não foi gravado: ${explicarErroDoBanco(… | AlmoxarifadoTab.tsx:644 | se erroLog | AlmoxarifadoTab.tsx:655 |
| mensagem | primeira.mensagem | AlmoxarifadoTab.tsx:727 | se faltas.length E se primeira.via === 'alert' | AlmoxarifadoTab.tsx:738 |
| mensagem | primeira.mensagem | AlmoxarifadoTab.tsx:727 | se faltas.length | AlmoxarifadoTab.tsx:738 |
| link e endereço | irParaPasso(primeira.bloco, primeira.alvo) | AlmoxarifadoTab.tsx:728 | se faltas.length | AlmoxarifadoTab.tsx:739 |
| mensagem | eRet | AlmoxarifadoTab.tsx:734 | se f.frete_responsavel === 'FOB' && !jaSaiu E se eRet | AlmoxarifadoTab.tsx:744 |
| link e endereço | irParaPasso('destino', 'ret-fob-quando') | AlmoxarifadoTab.tsx:734 | se f.frete_responsavel === 'FOB' && !jaSaiu E se eRet | AlmoxarifadoTab.tsx:745 |
| mensagem | 'O CEP de entrega não existe. O endereço é preenchido pelo Comercial: use "Avisar o Comercial" na janela e em… | AlmoxarifadoTab.tsx:740 | se cepConferido.status === 'inexistente' | AlmoxarifadoTab.tsx:751 |
| link e endereço | irParaPasso('destino', 'alm-bloco-destino') | AlmoxarifadoTab.tsx:741 | se cepConferido.status === 'inexistente' | AlmoxarifadoTab.tsx:752 |
| mensagem | 'Não consegui conferir o CEP agora; segui com o CEP que o Comercial informou na OP.' | AlmoxarifadoTab.tsx:746 | se cepConferido.status === 'indisponivel' | AlmoxarifadoTab.tsx:757 |
| pergunta | `Esta remessa já saiu em ${diaBR(dataEnvio)}.\n\nVou registrá-la com essa data e SEM abrir pedido de frete pa… | AlmoxarifadoTab.tsx:752 | jaSaiu | AlmoxarifadoTab.tsx:763 |
| mensagem | `Não consegui conferir os fretes das remessas anteriores (${ab.erro}). Tente de novo.` | AlmoxarifadoTab.tsx:768 | se comRemessa && !segura E se ab.erro | AlmoxarifadoTab.tsx:779 |
| mensagem | gravouRemessa.frase | AlmoxarifadoTab.tsx:801 | se comRemessa E se !gravouRemessa.ok | AlmoxarifadoTab.tsx:812 |
| mensagem | `A remessa ${numeroRemessa} foi gravada, mas a OP ${opl!.opl} não foi atualizada: ${erroOp}\n\nAbra "EMBALAR"… | AlmoxarifadoTab.tsx:810 | se segura E se erroOp | AlmoxarifadoTab.tsx:821 |
| mensagem | `A remessa foi registrada, mas o histórico de movimentação da OP ${opl!.opl} não foi gravado: ${explicarErroD… | AlmoxarifadoTab.tsx:816 | se segura E se erroLog | AlmoxarifadoTab.tsx:827 |
| mensagem | `A remessa ${numeroRemessa} foi gravada, mas a OP ${opl!.opl} não andou. Abra "EMBALAR" de novo e use "Cancel… | AlmoxarifadoTab.tsx:822 | se !gravouOp E se remessaId | AlmoxarifadoTab.tsx:821 |
| mensagem | avisoDaBaixa(baixaEmb, opl!.opl) | AlmoxarifadoTab.tsx:848 | se baixaFalhou(baixaEmb) | AlmoxarifadoTab.tsx:610 |
| mensagem | `Remessa ${numeroRemessa} registrada (${unidadesRemessa} de ${unidadesDaOp(opl!)} unidades). ` + (frete?.porA… | AlmoxarifadoTab.tsx:850 | se segura | AlmoxarifadoTab.tsx:826 |
| mensagem | fraseDoGrupo | AlmoxarifadoTab.tsx:854 | se seguraNoGrupo | AlmoxarifadoTab.tsx:635 |
| mensagem | 'OP finalizada, mas houve erro ao abrir a solicitação de frete: ' + frete.porAbrir.motivo | AlmoxarifadoTab.tsx:855 | se frete?.porAbrir | AlmoxarifadoTab.tsx:866 |
| mensagem | `Embalagem registrada. Frete por conta do cliente — OP ${opl!.opl} liberada direto para o Comercial.` | AlmoxarifadoTab.tsx:856 | se irDireto | AlmoxarifadoTab.tsx:867 |
| mensagem | `Última remessa registrada, mas ainda há frete de remessa anterior em aberto — a OP ${opl!.opl} espera ele sa… | AlmoxarifadoTab.tsx:857 | se semPedidoDeFrete | AlmoxarifadoTab.tsx:868 |
| mensagem | `Embalagem registrada. Solicitação de frete aberta para a Logística cotar (OP ${opl!.opl}).` | AlmoxarifadoTab.tsx:858 | sempre | AlmoxarifadoTab.tsx:869 |
| mensagem | `O complemento foi registrado, mas não consegui conferir os fretes (${ab.erro}); a OP ${opl.opl} continua na … | AlmoxarifadoTab.tsx:867 | se ab.erro | AlmoxarifadoTab.tsx:878 |
| mensagem | fraseDoComplementoConcluido(opl.opl, ab.abertos) | AlmoxarifadoTab.tsx:872 | sempre | AlmoxarifadoTab.tsx:883 |
| mensagem | barra | AlmoxarifadoTab.tsx:881 | se barra | AlmoxarifadoTab.tsx:892 |
| pergunta | `Motivo do cancelamento da remessa ${r.numero} (${r.unidades} unidade(s)):` | AlmoxarifadoTab.tsx:882 | sempre | AlmoxarifadoTab.tsx:893 |
| mensagem | 'Escreva o motivo do cancelamento.' | AlmoxarifadoTab.tsx:884 | se !String(motivo).trim() | AlmoxarifadoTab.tsx:895 |
| mensagem | cancelou.frase | AlmoxarifadoTab.tsx:887 | se !cancelou.ok | AlmoxarifadoTab.tsx:898 |
| pergunta | 'Fechar sem gravar?\n\nO que foi marcado e digitado nesta janela (itens separados, seriais, observações) será… | AlmoxarifadoTab.tsx:922 | retratoDaConferencia(conferencia, seriaisKitForm) !== retratoKit.current | AlmoxarifadoTab.tsx:933 |
| mensagem | avisoDaParteNaoGravada(setor, opl.opl, gravouParte.erro) | AlmoxarifadoTab.tsx:934 | se !gravouParte.ok E se !emLote | AlmoxarifadoTab.tsx:945 |
| mensagem | avisoDosDadosDaParte(setor, opl.opl, erroOp) | AlmoxarifadoTab.tsx:942 | se !outroConcluiu E se erroOp E se !emLote | AlmoxarifadoTab.tsx:953 |
| mensagem | `A parte foi registrada, mas o histórico de movimentação da OP ${opl.opl} não foi gravado: ${explicarErroDoBa… | AlmoxarifadoTab.tsx:947 | se !outroConcluiu E se erroLog | AlmoxarifadoTab.tsx:606 |
| mensagem | avisoDaPrimeiraParte(setor, opl.opl, outro) | AlmoxarifadoTab.tsx:949 | se !outroConcluiu E se !emLote | AlmoxarifadoTab.tsx:960 |
| mensagem | `Não foi possível conferir quais itens exigem número de série (${exigidos.erro}). O kit não foi fechado; tent… | AlmoxarifadoTab.tsx:965 | se exigidos.erro | AlmoxarifadoTab.tsx:705 |
| mensagem | faltaSerial | AlmoxarifadoTab.tsx:967 | se faltaSerial | AlmoxarifadoTab.tsx:704 |
| mensagem | semSerialDoRadio | AlmoxarifadoTab.tsx:970 | se semSerialDoRadio | AlmoxarifadoTab.tsx:980 |
| mensagem | avisoDeMaterialQueNaoChegou(falta.length, textoFaltando(falta)) | AlmoxarifadoTab.tsx:976 | se falta.length | AlmoxarifadoTab.tsx:987 |
| mensagem | erroConf | AlmoxarifadoTab.tsx:980 | se erroConf | AlmoxarifadoTab.tsx:709 |
| mensagem | avisoDeItemSemSaldo(semSaldo.length, textoFaltaEstoque(semSaldo), podeContar) | AlmoxarifadoTab.tsx:989 | se semSaldo.length | AlmoxarifadoTab.tsx:1000 |
| pergunta | perguntaDaReservaDeOutraOp(textoReservaDeOutras(roubandoDeOutra)) | AlmoxarifadoTab.tsx:998 | se roubandoDeOutra.length | AlmoxarifadoTab.tsx:1009 |
| mensagem | avisoDaBaixa(baixa, modalSeriais!.opl) | AlmoxarifadoTab.tsx:1019 | se fim.statusAlmox === 'Liberado com Pendencia' E se baixaFalhou(baixa) | AlmoxarifadoTab.tsx:1030 |
| mensagem | avisoDeEstoqueNegativo('Kit liberado com pendência', baixa.negativos) | AlmoxarifadoTab.tsx:1020 | se fim.statusAlmox === 'Liberado com Pendencia' E se baixa?.negativos.length | AlmoxarifadoTab.tsx:1031 |
| mensagem | avisoDaBaixa(baixa, modalSeriais!.opl) | AlmoxarifadoTab.tsx:1025 | se fechaEmPartes(modalSeriais) E se baixaFalhou(baixa) | AlmoxarifadoTab.tsx:1030 |
| mensagem | avisoDaBaixa(baixa, modalSeriais!.opl) | AlmoxarifadoTab.tsx:1027 | se baixaFalhou(baixa) | AlmoxarifadoTab.tsx:1030 |
| mensagem | avisoDeEstoqueNegativo('Kit confirmado', baixa.negativos) | AlmoxarifadoTab.tsx:1028 | se baixa?.negativos.length | AlmoxarifadoTab.tsx:1031 |
| mensagem | 'Marque ao menos um item para salvar a separação.' | AlmoxarifadoTab.tsx:1047 | se !temItemSeparado(conferencia) | AlmoxarifadoTab.tsx:1058 |
| mensagem | avisoDaSeparacaoNaoEncontrada(cap.temEstoque, opl.opl) | AlmoxarifadoTab.tsx:1057 | se !gravada.ok && gravada.motivo === 'sumiu' | AlmoxarifadoTab.tsx:1068 |
| mensagem | avisoDaSeparacaoNaoGravada(cap.temEstoque, gravada.erro) | AlmoxarifadoTab.tsx:1059 | se !gravada.ok | AlmoxarifadoTab.tsx:1070 |
| mensagem | `Separação salva, mas o histórico de movimentação não foi gravado: ${explicarErroDoBanco(erroLogSep)}` | AlmoxarifadoTab.tsx:1061 | se erroLogSep | AlmoxarifadoTab.tsx:1072 |
| mensagem | avisoDaBaixa(baixa, opl.opl) | AlmoxarifadoTab.tsx:1062 | se baixaFalhou(baixa) | AlmoxarifadoTab.tsx:1073 |
| mensagem | baixa?.negativos.length ? avisoDeEstoqueNegativo('Separação salva', baixa.negativos) : avisoDaSeparacaoSalva(… | AlmoxarifadoTab.tsx:1063 | sempre | AlmoxarifadoTab.tsx:1074 |
| mensagem | `A OP ${op.opl} foi gravada, mas o aviso ao PCP e ao Compras NÃO saiu: ${aviso.erro}` | AlmoxarifadoTab.tsx:1077 | se aviso.erro | AlmoxarifadoTab.tsx:1088 |
| mensagem | `O aviso saiu, mas o andamento da OP ${op.opl} não foi gravado (${aviso.semHistorico}).` | AlmoxarifadoTab.tsx:1078 | se aviso.semHistorico | AlmoxarifadoTab.tsx:1089 |
| mensagem | avisoDeMaterialQueNaoChegouNoLote(comFalta.map((o: Opl) => o.opl)) | AlmoxarifadoTab.tsx:1094 | se comFalta.length | AlmoxarifadoTab.tsx:1105 |
| mensagem | 'Todas as unidades deste lote ja estao com kit 100%.' | AlmoxarifadoTab.tsx:1099 | se pendentes.length === 0 | AlmoxarifadoTab.tsx:1110 |
| mensagem | `Não foi possível conferir quais itens exigem número de série (${exigidos.erro}). O lote não foi aberto; tent… | AlmoxarifadoTab.tsx:1103 | se exigidos.erro | AlmoxarifadoTab.tsx:705 |
| mensagem | avisoDeEstoqueNegativoNoLote(avisos) | AlmoxarifadoTab.tsx:1147 | se avisos.length | AlmoxarifadoTab.tsx:1158 |
| mensagem | falhasDaBaixa.join('\n\n') | AlmoxarifadoTab.tsx:1149 | se falhasDaBaixa.length | AlmoxarifadoTab.tsx:1160 |
| mensagem | frasePararDoLote(parouEm, aplicadas, 'fecharam o kit') | AlmoxarifadoTab.tsx:1150 | se parouEm | AlmoxarifadoTab.tsx:1161 |
| mensagem | avisoDeEstoqueNegativoNoLote(avisos) | AlmoxarifadoTab.tsx:1187 | se avisos.length | AlmoxarifadoTab.tsx:1158 |
| mensagem | falhasDaBaixa.join('\n\n') | AlmoxarifadoTab.tsx:1188 | se falhasDaBaixa.length | AlmoxarifadoTab.tsx:1160 |
| mensagem | frasePararDoLote(parouEm, aplicadas, 'fecharam o kit') | AlmoxarifadoTab.tsx:1189 | se parouEm | AlmoxarifadoTab.tsx:1161 |
| mensagem | `Não consegui conferir quais itens têm número de série (${r.erro}). Informe produto e serial à mão.` | AlmoxarifadoTab.tsx:1202 | se r.erro | AlmoxarifadoTab.tsx:482 |
| mensagem | falhasDaBaixa.join('\n\n') | AlmoxarifadoTab.tsx:1230 | se falhasDaBaixa.length | AlmoxarifadoTab.tsx:1160 |
| mensagem | frasePararDoLote(parouEm, aplicadas, 'fecharam o kit') | AlmoxarifadoTab.tsx:1231 | se parouEm | AlmoxarifadoTab.tsx:1161 |
| mensagem | 'Descreva o material/pendencia.' | AlmoxarifadoTab.tsx:1246 | se !obsLoteAcao.trim() | AlmoxarifadoTab.tsx:1257 |
| mensagem | 'Nenhuma unidade deste lote se aplica.' | AlmoxarifadoTab.tsx:1249 | se alvo.length === 0 | AlmoxarifadoTab.tsx:1260 |
| mensagem | avisoDoLoteQueParou(parouEm, aplicadas) | AlmoxarifadoTab.tsx:1259 | se parouEm | AlmoxarifadoTab.tsx:1270 |
| mensagem | `As unidades foram gravadas, mas o aviso ao PCP e ao Compras NÃO saiu: ${aviso.erro}` | AlmoxarifadoTab.tsx:1263 | se aplicadas > 0 E se aviso.erro | AlmoxarifadoTab.tsx:1274 |
| mensagem | 'Não foi possível abrir a janela de impressão: o navegador bloqueou. Libere as janelas deste site e tente de … | AlmoxarifadoTab.tsx:1290 | se r.bloqueada | AlmoxarifadoTab.tsx:1301 |
| mensagem | 'O papel saiu, mas não foi possível ler os endereços de prateleira.' | AlmoxarifadoTab.tsx:1291 | se r.semEnderecos | AlmoxarifadoTab.tsx:1302 |
| aviso ou selo | <Selo familia={p.tom} ponto={false}> | AlmoxarifadoTab.tsx:1299 | p.aviso E NÃO (p.tom === 'neutro') | AlmoxarifadoTab.tsx:1310 |
| mensagem | erro | AlmoxarifadoTab.tsx:1311 | se codigo !== null E se erro | AlmoxarifadoTab.tsx:1322 |
| mensagem | f | AlmoxarifadoTab.tsx:1317 | sempre | AlmoxarifadoTab.tsx:1328 |
| mensagem | falha.frase | AlmoxarifadoTab.tsx:1322 | se falha?.motivo === 'erro' | AlmoxarifadoTab.tsx:304 |
| mensagem | falha.frase | AlmoxarifadoTab.tsx:1323 | se falha | AlmoxarifadoTab.tsx:304 |
| mensagem | `O motivo da OP ${o.opl} foi gravado, mas o histórico não: ${explicarErroDoBanco(erroLog)}` | AlmoxarifadoTab.tsx:1329 | se erroLog | AlmoxarifadoTab.tsx:1340 |
| janela ou peça | SolicitarServicoDeTerceiro: [onClose={() => setPedindoTerceiro(false)}] | AlmoxarifadoTab.tsx:1351 | pedindoTerceiro | AlmoxarifadoTab.tsx:1913 |
| aviso ou selo | Enquanto isso o Kit 100% e o envio ficam travados. | AlmoxarifadoTab.tsx:1355 | pendNaoLidas.length > 0 | AlmoxarifadoTab.tsx:1710 |
| botão ou clique | Botao: Tentar de novo [onClick={() => fetchAll()}] | AlmoxarifadoTab.tsx:1355 | pendNaoLidas.length > 0 | AlmoxarifadoTab.tsx:147 |
| aviso ou selo | Não foi possível ler as OPs ( ). Isso não quer dizer que não haja OP aguardando ; a lista abaixo é a da últim… | AlmoxarifadoTab.tsx:1360 | erroLeitura | AlmoxarifadoTab.tsx:1713 |
| botão ou clique | Botao: Tentar de novo [onClick={() => fetchAll()}] | AlmoxarifadoTab.tsx:1360 | erroLeitura | AlmoxarifadoTab.tsx:147 |
| aviso ou selo | <Faixa key={f.opId} tom="erro" acao={<Botao pequeno disabled={ocupado('frete-' + f.opId)} onClick={() => { vo… | AlmoxarifadoTab.tsx:1367 | sempre | AlmoxarifadoTab.tsx:1718 |
| botão ou clique | Botao: frete- Abrindo... Tentar de novo [onClick={() => { void abrirFreteDeNovo(f); }}] | AlmoxarifadoTab.tsx:1367 | disabled={ocupado('frete-' + f.opId)} | AlmoxarifadoTab.tsx:1718 |
| aviso ou selo | Não foi possível conferir se o PCP avisou pendência sanada em OPs que já saíram da fila ( ). Isso não quer di… | AlmoxarifadoTab.tsx:1372 | erroSanadas | AlmoxarifadoTab.tsx:1722 |
| botão ou clique | Botao: Tentar de novo [onClick={() => fetchAll()}] | AlmoxarifadoTab.tsx:1372 | erroSanadas | AlmoxarifadoTab.tsx:147 |
| aviso ou selo | Não foi possível conferir se há baixa de estoque a refazer ( ). Isso não quer dizer que não haja. | AlmoxarifadoTab.tsx:1377 | cap.temEstoque && erroBaixas | AlmoxarifadoTab.tsx:1722 |
| botão ou clique | Botao: Tentar de novo [onClick={() => fetchAll()}] | AlmoxarifadoTab.tsx:1377 | cap.temEstoque && erroBaixas | AlmoxarifadoTab.tsx:147 |
| aviso ou selo | Não foi possível conferir se já há pedido de compra para a falta das OPs ( ). Isto NÃO quer dizer que não haj… | AlmoxarifadoTab.tsx:1382 | cap.temEstoque && erroAguardando | AlmoxarifadoTab.tsx:1725 |
| botão ou clique | Botao: Tentar de novo [onClick={() => fetchAll()}] | AlmoxarifadoTab.tsx:1382 | cap.temEstoque && erroAguardando | AlmoxarifadoTab.tsx:147 |
| aviso ou selo | Não foi possível conferir se o estoque cobre as listas de material ( ). A falta que aparecer na separação con… | AlmoxarifadoTab.tsx:1387 | cap.temEstoque && erroSinalEstoque | AlmoxarifadoTab.tsx:1722 |
| botão ou clique | Botao: Tentar de novo [onClick={() => fetchAll()}] | AlmoxarifadoTab.tsx:1387 | cap.temEstoque && erroSinalEstoque | AlmoxarifadoTab.tsx:147 |
| aviso ou selo | — o kit fechou, mas o material NÃO baixou por completo do estoque (falha ` registrada por ${m.por}` ): | AlmoxarifadoTab.tsx:1394 | cap.temEstoque | AlmoxarifadoTab.tsx:1734 |
| botão ou clique | Botao: baixa- Refazendo... Refazer a baixa [onClick={() => { void refazerABaixa(o); }}] | AlmoxarifadoTab.tsx:1394 | cap.temEstoque E disabled={ocupado('baixa-' + o.id)} | AlmoxarifadoTab.tsx:1733 |
| aba ou filtro | Abas {[ { id: 'fila', rotulo: 'Fila', icone: mdiFormatListChecks, contagem: loading \|\| (erroLeitura && !opl… | AlmoxarifadoTab.tsx:1400 | cap.temPainelDoDia | AlmoxarifadoTab.tsx:1746 |
| botão ou clique | Botao: CONFERIR O KIT [onClick={() => sanarPendencia(o)}] | AlmoxarifadoTab.tsx:1428 | oplsSanadas.length > 0 | AlmoxarifadoTab.tsx:1764 |
| botão ou clique | Botao: Solicitar serviço de terceiro [onClick={() => setPedindoTerceiro(true)}] | AlmoxarifadoTab.tsx:1490 | cap.pedeServicoDeTerceiro | AlmoxarifadoTab.tsx:140 |
| campo | BuscaOplInput | AlmoxarifadoTab.tsx:1492 | sempre | AlmoxarifadoTab.tsx:1795 |
| aba ou filtro | Chips {FILTROS_DA_FILA.map(f => ({ id: f.id, rotulo: f.rotulo, contagem: loading ? null : filtrarOpls(opls, b… | AlmoxarifadoTab.tsx:1494 | sempre | AlmoxarifadoTab.tsx:1801 |
| aba ou filtro | Chips {ORDENS_DA_FILA.map(o => ({ id: o.id, rotulo: o.rotulo }))} | AlmoxarifadoTab.tsx:1496 | sempre | AlmoxarifadoTab.tsx:1802 |
| aviso ou selo | `Chegou 1 OP nova na fila (${opsNovas[0].opl}).` `Chegaram ${opsNovas.length} OPs novas na fila.` | AlmoxarifadoTab.tsx:1499 | opsNovas.length > 0 | AlmoxarifadoTab.tsx:1811 |
| botão ou clique | Botao: Atualizar a lista [onClick={mostrarOpsNovas}] | AlmoxarifadoTab.tsx:1499 | opsNovas.length > 0 | AlmoxarifadoTab.tsx:1810 |
| coluna | (sem texto) | AlmoxarifadoTab.tsx:1511 | NÃO (loading) E NÃO (opls.length === 0) E cap.imprimeDaFila | AlmoxarifadoTab.tsx:1655 |
| coluna | Prazo | AlmoxarifadoTab.tsx:1513 | NÃO (loading) E NÃO (opls.length === 0) | AlmoxarifadoTab.tsx:1656 |
| coluna | Na fila há | AlmoxarifadoTab.tsx:1513 | NÃO (loading) E NÃO (opls.length === 0) | AlmoxarifadoTab.tsx:1656 |
| coluna | OP e cliente | AlmoxarifadoTab.tsx:1513 | NÃO (loading) E NÃO (opls.length === 0) | AlmoxarifadoTab.tsx:1656 |
| coluna | Veículo | AlmoxarifadoTab.tsx:1513 | NÃO (loading) E NÃO (opls.length === 0) | AlmoxarifadoTab.tsx:6 |
| coluna | Qtd | AlmoxarifadoTab.tsx:1513 | NÃO (loading) E NÃO (opls.length === 0) | AlmoxarifadoTab.tsx:1656 |
| coluna | Tipo Projeto | AlmoxarifadoTab.tsx:1513 | NÃO (loading) E NÃO (opls.length === 0) | AlmoxarifadoTab.tsx:1656 |
| coluna | BOM | AlmoxarifadoTab.tsx:1513 | NÃO (loading) E NÃO (opls.length === 0) | AlmoxarifadoTab.tsx:1656 |
| coluna | Ações | AlmoxarifadoTab.tsx:1513 | NÃO (loading) E NÃO (opls.length === 0) | AlmoxarifadoTab.tsx:1656 |
| botão ou clique | Botao: Mostrar todas [onClick={() => setFiltroFila('todas')}] | AlmoxarifadoTab.tsx:1535 | NÃO (loading) E NÃO (opls.length === 0) E se !itens.length E filtroFila !== 'todas' | AlmoxarifadoTab.tsx:1662 |
| item de menu | 'Falta material' | AlmoxarifadoTab.tsx:1546 | NÃO (loading) E NÃO (opls.length === 0) E oculto=semKit | AlmoxarifadoTab.tsx:1350 |
| item de menu | 'Liberar com pendência' | AlmoxarifadoTab.tsx:1547 | NÃO (loading) E NÃO (opls.length === 0) E oculto=semKit | AlmoxarifadoTab.tsx:1451 |
| item de menu | 'Sanar pendência' | AlmoxarifadoTab.tsx:1548 | NÃO (loading) E NÃO (opls.length === 0) E oculto=semKit \|\| o.status_almox !== 'Liberado com Pendencia' | AlmoxarifadoTab.tsx:1478 |
| item de menu | 'Motivo da espera' | AlmoxarifadoTab.tsx:1549 | NÃO (loading) E NÃO (opls.length === 0) | AlmoxarifadoTab.tsx:1479 |
| item de menu | 'Devolver' | AlmoxarifadoTab.tsx:1550 | NÃO (loading) E NÃO (opls.length === 0) | AlmoxarifadoTab.tsx:23 |
| item de menu | 'Imprimir lista' | AlmoxarifadoTab.tsx:1551 | NÃO (loading) E NÃO (opls.length === 0) E oculto=!cap.imprimeDaFila \|\| !o.bom_itens?.length | AlmoxarifadoTab.tsx:1481 |
| impressão ou planilha | imprimirListaDaOp(o, setor).then | AlmoxarifadoTab.tsx:1551 | NÃO (loading) E NÃO (opls.length === 0) | AlmoxarifadoTab.tsx:1481 |
| impressão ou planilha | imprimirListaDaOp | AlmoxarifadoTab.tsx:1551 | NÃO (loading) E NÃO (opls.length === 0) | AlmoxarifadoTab.tsx:109 |
| item de menu | 'Imprimir etiqueta da caixa' | AlmoxarifadoTab.tsx:1552 | NÃO (loading) E NÃO (opls.length === 0) E oculto=!cap.imprimeDaFila | AlmoxarifadoTab.tsx:1482 |
| impressão ou planilha | imprimirEtiquetasDeCaixa([o]).then | AlmoxarifadoTab.tsx:1552 | NÃO (loading) E NÃO (opls.length === 0) | AlmoxarifadoTab.tsx:1482 |
| impressão ou planilha | imprimirEtiquetasDeCaixa | AlmoxarifadoTab.tsx:1552 | NÃO (loading) E NÃO (opls.length === 0) | AlmoxarifadoTab.tsx:109 |
| item de menu | 'Ver detalhes' | AlmoxarifadoTab.tsx:1553 | NÃO (loading) E NÃO (opls.length === 0) | AlmoxarifadoTab.tsx:1483 |
| aviso ou selo | <Selo familia={FAMILIA_STATUS_KIT[o.status_almox]} ponto={false}> | AlmoxarifadoTab.tsx:1564 | NÃO (loading) E NÃO (opls.length === 0) E o.status_almox && FAMILIA_STATUS_KIT[o.status_almox] | AlmoxarifadoTab.tsx:1393 |
| aviso ou selo | PCP: feche o kit | AlmoxarifadoTab.tsx:1565 | NÃO (loading) E NÃO (opls.length === 0) E (foiAvisado(o) \|\| o.obs_almox) E foiAvisado(o) | AlmoxarifadoTab.tsx:1394 |
| aviso ou selo | {r.title} | AlmoxarifadoTab.tsx:1568 | NÃO (loading) E NÃO (opls.length === 0) E sinaisEstoque.get(String(o.id)) | AlmoxarifadoTab.tsx:1432 |
| aviso ou selo | {ag.title} | AlmoxarifadoTab.tsx:1569 | NÃO (loading) E NÃO (opls.length === 0) E ag | AlmoxarifadoTab.tsx:1398 |
| aviso ou selo | Espera: | AlmoxarifadoTab.tsx:1570 | NÃO (loading) E NÃO (opls.length === 0) E textoDoMotivo(o.almox_motivo_espera, o.almox_motivo_obs) | AlmoxarifadoTab.tsx:1399 |
| aviso ou selo | EMBALAR — NÃO PASSA POR PRODUÇÃO EMBALAR — PRODUÇÃO CONCLUÍDA | AlmoxarifadoTab.tsx:1575 | NÃO (loading) E NÃO (opls.length === 0) E o.status_geral === STATUS_EMBALAGEM | AlmoxarifadoTab.tsx:1403 |
| aviso ou selo | VENDA COMPOSTA — você separa linha(s) `; o ${outroSetor(setor)} já embalou a dele` `; o ${outroSetor(setor)} … | AlmoxarifadoTab.tsx:1581 | NÃO (loading) E NÃO (opls.length === 0) E ehVendaComposta(o) | AlmoxarifadoTab.tsx:1410 |
| aviso ou selo | ENVIO PARCIAL — | AlmoxarifadoTab.tsx:1587 | NÃO (loading) E NÃO (opls.length === 0) E (remessasPorOp.get(String(o.id)) \|\| []).length > 0 | AlmoxarifadoTab.tsx:1415 |
| botão ou clique | Selo: Falta enviar: ` · há ${dias} dia(s)` — ATRASADO [onClick={() => abrirComplemento(o)}] | AlmoxarifadoTab.tsx:1596 | NÃO (loading) E NÃO (opls.length === 0) E pendenteDe(o).length > 0 | AlmoxarifadoTab.tsx:1421 |
| aviso ou selo | BOM OK | AlmoxarifadoTab.tsx:1609 | NÃO (loading) E NÃO (opls.length === 0) E o.status_bom === 'BOM Liberado' | AlmoxarifadoTab.tsx:1375 |
| aviso ou selo | Sem BOM | AlmoxarifadoTab.tsx:1612 | NÃO (loading) E NÃO (opls.length === 0) E NÃO (o.status_bom === 'BOM Liberado') E vaiDiretoAoTelecom(o) | AlmoxarifadoTab.tsx:1378 |
| aviso ou selo | Aguard. BOM | AlmoxarifadoTab.tsx:1613 | NÃO (loading) E NÃO (opls.length === 0) E NÃO (o.status_bom === 'BOM Liberado') E NÃO (vaiDiretoAoTelecom(o)) | AlmoxarifadoTab.tsx:1379 |
| botão ou clique | Botao: CONCLUIR NA SAÍDA CONJUNTA [onClick={() => { void concluirNaSaidaConjunta(o); }}] | AlmoxarifadoTab.tsx:1619 | NÃO (loading) E NÃO (opls.length === 0) E o.saida_conjunta_id && !o.saida_conjunta_pronta_em && o.status_almox === 'Kit OK' && o.frete_responsavel === 'FOB' && (o.status_geral === 'Aguardando Almox' \|\| o.status_geral === STATUS_EMBALAGEM) | AlmoxarifadoTab.tsx:547 |
| botão ou clique | Botao: ` (${faltandoPara(o).length} p/ chegar)` [onClick={()=>acaoEmbalar(o)}] | AlmoxarifadoTab.tsx:1631 | NÃO (loading) E NÃO (opls.length === 0) E NÃO (o.saida_conjunta_pronta_em) E o.status_geral === STATUS_EMBALAGEM E disabled={!!faltandoPara(o).length && !soComplemento(o)} | AlmoxarifadoTab.tsx:1103 |
| botão ou clique | Botao: ` (${faltandoPara(o).length} p/ chegar)` [onClick={()=>acaoEmbalar(o)}] | AlmoxarifadoTab.tsx:1640 | NÃO (loading) E NÃO (opls.length === 0) E NÃO (o.saida_conjunta_pronta_em) E NÃO (o.status_geral === STATUS_EMBALAGEM) E o.status_almox !== 'Kit OK' E ehEnvio(o) E disabled={!!faltandoPara(o).length && !soComplemento(o)} | AlmoxarifadoTab.tsx:1103 |
| botão ou clique | Botao: SEPARAR E LIBERAR KITING 100% ` (${falta.length} p/ chegar)` [onClick={()=>abrirModalSeriais(o)}] | AlmoxarifadoTab.tsx:1650 | NÃO (loading) E NÃO (opls.length === 0) E NÃO (o.saida_conjunta_pronta_em) E NÃO (o.status_geral === STATUS_EMBALAGEM) E o.status_almox !== 'Kit OK' E NÃO (ehEnvio(o)) E disabled={!!falta.length} | AlmoxarifadoTab.tsx:1454 |
| menu | {`Mais ações da OP ${o.opl}`} | AlmoxarifadoTab.tsx:1663 | NÃO (loading) E NÃO (opls.length === 0) | AlmoxarifadoTab.tsx:1486 |
| aviso ou selo | LOTE — unidades | AlmoxarifadoTab.tsx:1697 | NÃO (loading) E NÃO (opls.length === 0) | AlmoxarifadoTab.tsx:1579 |
| aviso ou selo | <SeloFluxosDoLote unidades={irmaos} /> | AlmoxarifadoTab.tsx:1700 | NÃO (loading) E NÃO (opls.length === 0) | AlmoxarifadoTab.tsx:1579 |
| aviso ou selo | de envio (uma a uma) | AlmoxarifadoTab.tsx:1709 | NÃO (loading) E NÃO (opls.length === 0) E mistoNoLote | AlmoxarifadoTab.tsx:1502 |
| aviso ou selo | pendente | AlmoxarifadoTab.tsx:1710 | NÃO (loading) E NÃO (opls.length === 0) E qtdPendente > 0 | AlmoxarifadoTab.tsx:48 |
| aviso ou selo | kit 100% | AlmoxarifadoTab.tsx:1711 | NÃO (loading) E NÃO (opls.length === 0) E qtdKitOk > 0 | AlmoxarifadoTab.tsx:232 |
| aviso ou selo | falta mat. | AlmoxarifadoTab.tsx:1712 | NÃO (loading) E NÃO (opls.length === 0) E qtdFalta > 0 | AlmoxarifadoTab.tsx:1505 |
| aviso ou selo | c/ pendência | AlmoxarifadoTab.tsx:1713 | NÃO (loading) E NÃO (opls.length === 0) E qtdComPendencia > 0 | AlmoxarifadoTab.tsx:984 |
| botão ou clique | Botao: KITING 100% EM LOTE ( ) [onClick={()=>{ const ops = irmaos.filter(o => o.status_geral === 'A…] | AlmoxarifadoTab.tsx:1719 | NÃO (loading) E NÃO (opls.length === 0) E (qtdPendente + qtdFalta + qtdComPendencia) > 0 E irmaos.every(ehVendaEnvioOp) E disabled={processandoLote \|\| irmaos.some(o => o.status_geral === 'Aguardando Almox' && o.status_almox !== 'Kit OK' && faltandoPara(o).length > 0)} | AlmoxarifadoTab.tsx:1524 |
| mensagem | 'Nenhuma unidade do lote está aguardando kit.' | AlmoxarifadoTab.tsx:1727 | NÃO (loading) E NÃO (opls.length === 0) E (qtdPendente + qtdFalta + qtdComPendencia) > 0 E irmaos.every(ehVendaEnvioOp) E se !ops.length | AlmoxarifadoTab.tsx:1520 |
| mensagem | `Não é possível fechar o Kit 100% em lote: ${comFalta.length} unidade(s) ainda esperam material de fabricação… | AlmoxarifadoTab.tsx:1729 | NÃO (loading) E NÃO (opls.length === 0) E (qtdPendente + qtdFalta + qtdComPendencia) > 0 E irmaos.every(ehVendaEnvioOp) E se comFalta.length | AlmoxarifadoTab.tsx:1518 |
| botão ou clique | Botao: IMPORTAR SERIAIS EM LOTE ( ) [onClick={()=>kitOkLote(itemAlvo)}] | AlmoxarifadoTab.tsx:1735 | NÃO (loading) E NÃO (opls.length === 0) E (qtdPendente + qtdFalta + qtdComPendencia) > 0 E NÃO (irmaos.every(ehVendaEnvioOp)) E disabled={processandoLote} | AlmoxarifadoTab.tsx:1527 |
| botão ou clique | Botao: Ocultar unidades `Ver ${irmaos.length} unidades` [onClick={()=>setLotesExpandidos(s=>({...s,[base]:!ex… | AlmoxarifadoTab.tsx:1739 | NÃO (loading) E NÃO (opls.length === 0) | AlmoxarifadoTab.tsx:1690 |
| menu | {`Mais ações do lote ${base}`} | AlmoxarifadoTab.tsx:1742 | NÃO (loading) E NÃO (opls.length === 0) | AlmoxarifadoTab.tsx:1533 |
| item de menu | 'Falta material em lote' | AlmoxarifadoTab.tsx:1743 | NÃO (loading) E NÃO (opls.length === 0) E desativado=processandoLote | AlmoxarifadoTab.tsx:1534 |
| item de menu | 'Com pendência em lote' | AlmoxarifadoTab.tsx:1744 | NÃO (loading) E NÃO (opls.length === 0) E desativado=processandoLote | AlmoxarifadoTab.tsx:1535 |
| item de menu | 'Motivo da espera do lote' | AlmoxarifadoTab.tsx:1745 | NÃO (loading) E NÃO (opls.length === 0) | AlmoxarifadoTab.tsx:1536 |
| impressão ou planilha | imprimirListaDaOnda(marcadasNaFila).then | AlmoxarifadoTab.tsx:1763 | cap.imprimeDaFila | AlmoxarifadoTab.tsx:1837 |
| impressão ou planilha | imprimirListaDaOnda | AlmoxarifadoTab.tsx:1763 | cap.imprimeDaFila | AlmoxarifadoTab.tsx:109 |
| impressão ou planilha | imprimirEtiquetasDeCaixa(marcadasNaFila).then | AlmoxarifadoTab.tsx:1764 | cap.imprimeDaFila | AlmoxarifadoTab.tsx:1838 |
| impressão ou planilha | imprimirEtiquetasDeCaixa | AlmoxarifadoTab.tsx:1764 | cap.imprimeDaFila | AlmoxarifadoTab.tsx:109 |
| coluna | OP | AlmoxarifadoTab.tsx:1773 | aguardandoOutro.length > 0 | AlmoxarifadoTab.tsx:1601 |
| coluna | Cliente | AlmoxarifadoTab.tsx:1773 | aguardandoOutro.length > 0 | AlmoxarifadoTab.tsx:53 |
| coluna | Parte concluída | AlmoxarifadoTab.tsx:1773 | aguardandoOutro.length > 0 | AlmoxarifadoTab.tsx:1601 |
| coluna | Aguardando | AlmoxarifadoTab.tsx:1773 | aguardandoOutro.length > 0 | AlmoxarifadoTab.tsx:44 |
| coluna | Acoes | AlmoxarifadoTab.tsx:1773 | aguardandoOutro.length > 0 | AlmoxarifadoTab.tsx:1601 |
| aviso ou selo | separa linha(s) | AlmoxarifadoTab.tsx:1783 | aguardandoOutro.length > 0 | AlmoxarifadoTab.tsx:1611 |
| botão ou clique | Botao: Refazer a parte [onClick={() => refazerMinhaParte(o)}] | AlmoxarifadoTab.tsx:1784 | aguardandoOutro.length > 0 | AlmoxarifadoTab.tsx:600 |
| aba ou filtro | Chips {[{ id: 'saldos', rotulo: 'Saldos e contagem' }, { id: 'comparado', rotulo: 'Comparado com o que vai ch… | AlmoxarifadoTab.tsx:1805 | cap.temAbas E viuEstoque | AlmoxarifadoTab.tsx:1851 |
| botão ou clique | Botao: + Nova Solicitação [onClick={() => setModalReposicao(true)}] | AlmoxarifadoTab.tsx:1817 | cap.temAbas E viuEstoque | AlmoxarifadoTab.tsx:1864 |
| aviso ou selo | Não foi possível ler as solicitações ( ). | AlmoxarifadoTab.tsx:1823 | cap.temAbas E viuEstoque E erroSolicitacoes | AlmoxarifadoTab.tsx:1870 |
| botão ou clique | Botao: Tentar de novo [onClick={fetchSolicitacoes}] | AlmoxarifadoTab.tsx:1823 | cap.temAbas E viuEstoque E erroSolicitacoes | AlmoxarifadoTab.tsx:147 |
| aviso ou selo | <Selo ponto={false} familia={s.status === 'Aguardando Liberação PCP' ? 'atencao' : s.status.startsWith('Rotea… | AlmoxarifadoTab.tsx:1836 | cap.temAbas E viuEstoque E NÃO (minhasSolicitacoes.length === 0 && !erroSolicitacoes) | AlmoxarifadoTab.tsx:1882 |
| janela ou peça | JanelaDeReposicao: [onClose={() => setModalReposicao(false)}] | AlmoxarifadoTab.tsx:1846 | cap.temAbas E viuEstoque E modalReposicao | AlmoxarifadoTab.tsx:1892 |
| janela ou peça | OplDetalheModal: [onClose={()=>setModalVer(null)}] | AlmoxarifadoTab.tsx:1864 | modalVer | AlmoxarifadoTab.tsx:1917 |
| janela | "modal-overlay" | AlmoxarifadoTab.tsx:1870 | modalMotivo | AlmoxarifadoTab.tsx:251 |
| campo | select "alm-motivo" | AlmoxarifadoTab.tsx:1876 | modalMotivo | AlmoxarifadoTab.tsx:1931 |
| campo | input "alm-motivo-obs" | AlmoxarifadoTab.tsx:1883 | modalMotivo | AlmoxarifadoTab.tsx:1938 |
| botão ou clique | Botao: motivo Gravando... Salvar motivo [onClick={() => { void salvarMotivo(motivoCod); }}] | AlmoxarifadoTab.tsx:1887 | modalMotivo E disabled={ocupado('motivo')} | AlmoxarifadoTab.tsx:1925 |
| botão ou clique | Botao: Tirar o motivo [onClick={() => { void salvarMotivo(null); }}] | AlmoxarifadoTab.tsx:1888 | modalMotivo E modalMotivo.ops.some(o => o.almox_motivo_espera) E disabled={ocupado('motivo')} | AlmoxarifadoTab.tsx:1926 |
| botão ou clique | Botao: Cancelar [onClick={() => setModalMotivo(null)}] | AlmoxarifadoTab.tsx:1889 | modalMotivo | AlmoxarifadoTab.tsx:47 |
| janela ou peça | JanelaDeFalta: [onClose={() => setModalFalta(null)}] | AlmoxarifadoTab.tsx:1897 | modalFalta | AlmoxarifadoTab.tsx:1947 |
| janela ou peça | JanelaDeFalta: [onClose={() => setModalPend(null)}] | AlmoxarifadoTab.tsx:1898 | modalPend | AlmoxarifadoTab.tsx:1948 |
| janela | "modal-overlay" | AlmoxarifadoTab.tsx:1904 | modalEmbalagem | AlmoxarifadoTab.tsx:251 |
| aviso ou selo | Saída conjunta: esta OP sai no mesmo dia que outras OPs (cada uma com a sua embalagem e o seu frete). Embale … | AlmoxarifadoTab.tsx:1918 | modalEmbalagem E modalEmbalagem.saida_conjunta_id | AlmoxarifadoTab.tsx:53 |
| aviso ou selo | Venda composta. Aqui o separa e embala: `${l.quantidade}× ${l.nome}` ; . `O ${outroSetor(setor)} já embalou a… | AlmoxarifadoTab.tsx:1927 | modalEmbalagem E ehVendaComposta(modalEmbalagem) | AlmoxarifadoTab.tsx:119 |
| link e endereço | irParaPasso(id) | AlmoxarifadoTab.tsx:1935 | modalEmbalagem | AlmoxarifadoTab.tsx:1985 |
| aviso ou selo | Não consegui ler as remessas desta OP ( ). Sem isso não dá para saber o que já foi enviado: feche a janela e … | AlmoxarifadoTab.tsx:1949 | modalEmbalagem E ehVendaEnvioOp(modalEmbalagem) && !ehVendaComposta(modalEmbalagem) && (unidadesDaOp(modalEmbalagem) > 1 \|\| remessasDaOp.length > 0) E erroRemessas | AlmoxarifadoTab.tsx:407 |
| botão ou clique | Botao: Cancelar remessa [onClick={() => cancelarRemessa(r)}] | AlmoxarifadoTab.tsx:1956 | modalEmbalagem E ehVendaEnvioOp(modalEmbalagem) && !ehVendaComposta(modalEmbalagem) && (unidadesDaOp(modalEmbalagem) > 1 \|\| remessasDaOp.length > 0) | AlmoxarifadoTab.tsx:821 |
| campo | input "alm-unidades" | AlmoxarifadoTab.tsx:1961 | modalEmbalagem E ehVendaEnvioOp(modalEmbalagem) && !ehVendaComposta(modalEmbalagem) && (unidadesDaOp(modalEmbalagem) > 1 \|\| remessasDaOp.length > 0) E disabled={!!erroRemessas} | AlmoxarifadoTab.tsx:2010 |
| campo | input "alm-data-envio" | AlmoxarifadoTab.tsx:1972 | modalEmbalagem E ehVendaEnvioOp(modalEmbalagem) && !ehVendaComposta(modalEmbalagem) && (unidadesDaOp(modalEmbalagem) > 1 \|\| remessasDaOp.length > 0) | AlmoxarifadoTab.tsx:2021 |
| campo | input "Código do correio ou da transportadora" | AlmoxarifadoTab.tsx:1976 | modalEmbalagem E ehVendaEnvioOp(modalEmbalagem) && !ehVendaComposta(modalEmbalagem) && (unidadesDaOp(modalEmbalagem) > 1 \|\| remessasDaOp.length > 0) | AlmoxarifadoTab.tsx:2026 |
| campo | input "Item que falta" | AlmoxarifadoTab.tsx:1989 | modalEmbalagem E ehVendaEnvioOp(modalEmbalagem) && !ehVendaComposta(modalEmbalagem) && (unidadesDaOp(modalEmbalagem) > 1 \|\| remessasDaOp.length > 0) E readOnly={!l.livre} | AlmoxarifadoTab.tsx:2039 |
| campo | input "Falta em cada kit" | AlmoxarifadoTab.tsx:1991 | modalEmbalagem E ehVendaEnvioOp(modalEmbalagem) && !ehVendaComposta(modalEmbalagem) && (unidadesDaOp(modalEmbalagem) > 1 \|\| remessasDaOp.length > 0) | AlmoxarifadoTab.tsx:2041 |
| botão ou clique | Botao: "Tirar este item" [onClick={() => setEmbForm((fm) => ({ ...fm, faltando: fm.faltando.f…] | AlmoxarifadoTab.tsx:1994 | modalEmbalagem E ehVendaEnvioOp(modalEmbalagem) && !ehVendaComposta(modalEmbalagem) && (unidadesDaOp(modalEmbalagem) > 1 \|\| remessasDaOp.length > 0) | AlmoxarifadoTab.tsx:2044 |
| campo | select "Adicionar item que está faltando" | AlmoxarifadoTab.tsx:2002 | modalEmbalagem E ehVendaEnvioOp(modalEmbalagem) && !ehVendaComposta(modalEmbalagem) && (unidadesDaOp(modalEmbalagem) > 1 \|\| remessasDaOp.length > 0) E disabled={!!erroRemessas} | AlmoxarifadoTab.tsx:2052 |
| aviso ou selo | Com item faltando, a OP continua no até o complemento ser registrado, mesmo saindo todas as unidades. | AlmoxarifadoTab.tsx:2015 | modalEmbalagem E ehVendaEnvioOp(modalEmbalagem) && !ehVendaComposta(modalEmbalagem) && (unidadesDaOp(modalEmbalagem) > 1 \|\| remessasDaOp.length > 0) E (embForm.faltando \|\| []).some((l: ItemE) => porKitDigitado(l.por_kit) > 0) | AlmoxarifadoTab.tsx:690 |
| campo | input "Produto" | AlmoxarifadoTab.tsx:2036 | modalEmbalagem E ehVendaEnvioOp(modalEmbalagem) E readOnly={!!embForm.auto} | AlmoxarifadoTab.tsx:35 |
| campo | input "Serial ACN" | AlmoxarifadoTab.tsx:2039 | modalEmbalagem E ehVendaEnvioOp(modalEmbalagem) | AlmoxarifadoTab.tsx:2089 |
| botão ou clique | Botao: "Remover linha" [onClick={async () => { if (!await confirmarRemocao('esta linha do v…] | AlmoxarifadoTab.tsx:2043 | modalEmbalagem E ehVendaEnvioOp(modalEmbalagem) E !embForm.auto | AlmoxarifadoTab.tsx:2093 |
| pergunta | 'esta linha do volume' | AlmoxarifadoTab.tsx:2044 | modalEmbalagem E ehVendaEnvioOp(modalEmbalagem) E !embForm.auto | AlmoxarifadoTab.tsx:2094 |
| campo | input {`Sem número de série na linha ${i + 1}`} | AlmoxarifadoTab.tsx:2048 | modalEmbalagem E ehVendaEnvioOp(modalEmbalagem) E (embForm.auto \|\| !!(embForm.modeloSerial \|\| []).length \|\| cap.telecom) && !String(x.serial \|\| '').trim() | AlmoxarifadoTab.tsx:2098 |
| campo | input "por que está sem número?" | AlmoxarifadoTab.tsx:2051 | modalEmbalagem E ehVendaEnvioOp(modalEmbalagem) E (embForm.auto \|\| !!(embForm.modeloSerial \|\| []).length \|\| cap.telecom) && !String(x.serial \|\| '').trim() E x.sem_serial !== undefined | AlmoxarifadoTab.tsx:2101 |
| botão ou clique | Botao: + Linha [onClick={() => setEmbForm((f) => ({ ...f, itens: [...(f.itens \\|\\| …] | AlmoxarifadoTab.tsx:2061 | modalEmbalagem E ehVendaEnvioOp(modalEmbalagem) E !embForm.auto | AlmoxarifadoTab.tsx:2112 |
| campo | textarea "Um por linha" | AlmoxarifadoTab.tsx:2076 | modalEmbalagem E NÃO (ehVendaEnvioOp(modalEmbalagem)) E !conferencia.length | AlmoxarifadoTab.tsx:2128 |
| aviso ou selo | Não foi possível conferir quais itens exigem número de série ( ). Ao finalizar, o sistema confere de novo. | AlmoxarifadoTab.tsx:2087 | modalEmbalagem E conferencia.length > 0 E serialExigido.erro | AlmoxarifadoTab.tsx:705 |
| campo | textarea "Um por linha" | AlmoxarifadoTab.tsx:2094 | modalEmbalagem E conferencia.length > 0 && !ehVendaEnvioOp(modalEmbalagem) | AlmoxarifadoTab.tsx:2128 |
| botão ou clique | Botao: [onClick={repetirEmbalagem}] | AlmoxarifadoTab.tsx:2107 | modalEmbalagem E ultimaEmb && serveParaARepeticao(ultimaEmb, modalEmbalagem.opl) E disabled={gravandoEmb} | AlmoxarifadoTab.tsx:2157 |
| campo | input "Ex: 12,5" | AlmoxarifadoTab.tsx:2118 | modalEmbalagem | AlmoxarifadoTab.tsx:2168 |
| campo | input {`alm-alt-${i}`} | AlmoxarifadoTab.tsx:2122 | modalEmbalagem | AlmoxarifadoTab.tsx:2171 |
| campo | input {`alm-larg-${i}`} | AlmoxarifadoTab.tsx:2126 | modalEmbalagem | AlmoxarifadoTab.tsx:2175 |
| campo | input {`alm-comp-${i}`} | AlmoxarifadoTab.tsx:2130 | modalEmbalagem | AlmoxarifadoTab.tsx:2179 |
| botão ou clique | Botao: {`Tirar o volume ${i + 1}`} [onClick={() => setEmbForm((f) => ({ ...f, caixas: caixasDoForm(f).f…] | AlmoxarifadoTab.tsx:2133 | modalEmbalagem E lista.length > 1 | AlmoxarifadoTab.tsx:2183 |
| botão ou clique | Botao: Adicionar volume [onClick={() => setEmbForm((f) => ({ ...f, caixas: [...caixasDoForm(…] | AlmoxarifadoTab.tsx:2140 | modalEmbalagem | AlmoxarifadoTab.tsx:2190 |
| campo | textarea "alm-obs" | AlmoxarifadoTab.tsx:2148 | modalEmbalagem | AlmoxarifadoTab.tsx:2126 |
| campo | CampoFotosDoEnvio | AlmoxarifadoTab.tsx:2156 | modalEmbalagem E desativado={salvandoEmb} | AlmoxarifadoTab.tsx:60 |
| aba ou filtro | Chips {[ { id: 'CIF', rotulo: 'CIF — a empresa paga' }, { id: 'FOB', rotulo: 'FOB — o cliente paga' }, ]} | AlmoxarifadoTab.tsx:2171 | modalEmbalagem | AlmoxarifadoTab.tsx:2223 |
| botão ou clique | Botao: Avisando… Comercial avisado Avisar o Comercial [onClick={() => avisarOComercial(faltas)}] | AlmoxarifadoTab.tsx:2248 | modalEmbalagem E faltas.length > 0 E disabled={avisoComercial.enviando \|\| !!avisoComercial.feito} | AlmoxarifadoTab.tsx:1324 |
| link e endereço | irParaPasso(f.bloco, f.alvo) | AlmoxarifadoTab.tsx:2266 | modalEmbalagem | AlmoxarifadoTab.tsx:2316 |
| botão ou clique | Botao: Cancelar [onClick={fecharEmbalagem}] | AlmoxarifadoTab.tsx:2267 | modalEmbalagem E disabled={gravandoEmb} | AlmoxarifadoTab.tsx:47 |
| botão ou clique | Botao: Salvando... `Registrar a minha parte (o frete único abre quando o ${outroSetor(setor)} terminar)` Salv… | AlmoxarifadoTab.tsx:2268 | modalEmbalagem E disabled={gravandoEmb} | AlmoxarifadoTab.tsx:2324 |
| janela ou peça | ComplementoDeRemessa: [onFechar={() => setModalComplemento(null)}] | AlmoxarifadoTab.tsx:2292 | modalComplemento | AlmoxarifadoTab.tsx:2342 |
| janela | "modal-overlay" | AlmoxarifadoTab.tsx:2298 | modalSeriais | AlmoxarifadoTab.tsx:251 |
| aviso ou selo | Não foi possível conferir quais itens exigem número de série ( ). Ao confirmar, o sistema confere de novo. | AlmoxarifadoTab.tsx:2322 | modalSeriais E serialExigido.erro | AlmoxarifadoTab.tsx:705 |
| campo | textarea "Um por linha ou separados por vírgula. Ex: SN-00123, SN-00124..." | AlmoxarifadoTab.tsx:2332 | modalSeriais | AlmoxarifadoTab.tsx:2383 |
| botão ou clique | Botao: kit Confirmando... CONFIRMAR KIT COM PENDÊNCIA CONFIRMAR E LIBERAR AO COMERCIAL CONFIRMAR KITING 100% … | AlmoxarifadoTab.tsx:2338 | modalSeriais E disabled={ocupado('kit')} | AlmoxarifadoTab.tsx:2389 |
| botão ou clique | Botao: separacao Salvando... SALVAR SEPARAÇÃO [onClick={salvarSeparacaoParcial}] | AlmoxarifadoTab.tsx:2343 | modalSeriais E conferencia.length > 0 E disabled={salvandoSeparacao \|\| ocupado('separacao')} | AlmoxarifadoTab.tsx:458 |
| botão ou clique | Botao: Cancelar [onClick={fecharKit}] | AlmoxarifadoTab.tsx:2349 | modalSeriais E disabled={ocupado('kit') \|\| ocupado('separacao')} | AlmoxarifadoTab.tsx:47 |
| janela ou peça | JanelaDePedirItem: [onFechar={() => setPedindoNoKit(null)}] | AlmoxarifadoTab.tsx:2356 | pedindoNoKit | AlmoxarifadoTab.tsx:2406 |
| mensagem | r.setor ? `Demanda ${r.referencia} aberta para o setor ${r.setor}; a OP ${opl.opl} passa a esperar o material… | AlmoxarifadoTab.tsx:2361 | pedindoNoKit | AlmoxarifadoTab.tsx:2411 |
| mensagem | `O pedido saiu, mas o PCP e o Compras NÃO foram avisados: ${r.avisoFalhou}` | AlmoxarifadoTab.tsx:2362 | pedindoNoKit E se r.avisoFalhou | AlmoxarifadoTab.tsx:2412 |
| mensagem | `O aviso saiu, mas o andamento da OP ${opl.opl} não foi gravado (${r.semAndamento}).` | AlmoxarifadoTab.tsx:2363 | pedindoNoKit E se r.semAndamento | AlmoxarifadoTab.tsx:1089 |
| janela ou peça | ModalContagem: [onClose={() => setContandoNoKit(null)}] | AlmoxarifadoTab.tsx:2370 | contandoNoKit | AlmoxarifadoTab.tsx:2420 |
| janela ou peça | ModalKitingLoteEnvio: [onClose={() => setModalKitEnvioLote(null)}] | AlmoxarifadoTab.tsx:2383 | modalKitEnvioLote | AlmoxarifadoTab.tsx:2433 |
| janela ou peça | ModalKitingLoteEnvio: [onClose={() => setModalKitSerialLote(null)}] | AlmoxarifadoTab.tsx:2387 | modalKitSerialLote | AlmoxarifadoTab.tsx:2437 |
| janela ou peça | ModalDevolverOp: [onClose={() => setModalDevolver(null)}] | AlmoxarifadoTab.tsx:2391 | modalDevolver | AlmoxarifadoTab.tsx:2441 |
| janela ou peça | JanelaDosSeriaisDoLote: [onFechar={() => setModalSeriaisLote(null)}] | AlmoxarifadoTab.tsx:2400 | modalSeriaisLote | AlmoxarifadoTab.tsx:2450 |

## src/AvisoPendenciaSanada.tsx (2)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| janela | "modal-overlay" | AvisoPendenciaSanada.tsx:30 | sempre | AlmoxarifadoTab.tsx:251 |
| botão ou clique | Botao: Gravando… Entendi [onClick={entendi}] | AvisoPendenciaSanada.tsx:47 | disabled={salvando} | AvisoPendenciaSanada.tsx:33 |

## src/JanelasDoLoteTela.tsx (11)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| janela | "modal-overlay" | JanelasDoLoteTela.tsx:24 | sempre | AlmoxarifadoTab.tsx:251 |
| campo | textarea {falta ? 'ex: Cabo de 70mm2 — 5m; Conector X — 2 unidades' : 'ex: Aguardando apenas parafuso M10, de… | JanelasDoLoteTela.tsx:39 | sempre | JanelasDoLoteTela.tsx:38 |
| botão ou clique | Botao: Aplicando... CONFIRMAR EM LOTE [onClick={onConfirmar}] | JanelasDoLoteTela.tsx:45 | disabled={processando} | JanelasDoLoteTela.tsx:26 |
| botão ou clique | Botao: Cancelar [onClick={onCancelar}] | JanelasDoLoteTela.tsx:48 | disabled={processando} | JanelasDoLoteTela.tsx:19 |
| botão ou clique | div: Importar Seriais em Lote — unidade(s) sem kit ainda. Cole do Excel (Ctrl+C na planilha, Ctrl+V aqui) — c… | JanelasDoLoteTela.tsx:62 | sempre | JanelasDoLoteTela.tsx:1 |
| coluna | # | JanelasDoLoteTela.tsx:78 | sempre | JanelasDoLoteTela.tsx:72 |
| coluna | OP | JanelasDoLoteTela.tsx:79 | sempre | JanelasDoLoteTela.tsx:73 |
| coluna | Serial(is) a aplicar | JanelasDoLoteTela.tsx:80 | sempre | JanelasDoLoteTela.tsx:74 |
| campo | textarea {'Ex:\nSN-00123\nSN-00124, SN-00125\nSN-00126'} | JanelasDoLoteTela.tsx:96 | sempre | JanelasDoLoteTela.tsx:91 |
| botão ou clique | Botao: Aplicando... `Confirmar Kiting 100% (${Math.min(linhas.length \|\| (cuidaDoMaterial ? lote.irmaos.leng… | JanelasDoLoteTela.tsx:101 | disabled={aplicando \|\| (!texto.trim() && telecom)} | JanelasDoLoteTela.tsx:57 |
| botão ou clique | Botao: Cancelar [onClick={onCancelar}] | JanelasDoLoteTela.tsx:105 | disabled={aplicando} | JanelasDoLoteTela.tsx:19 |

## src/MarcarOpsTela.tsx (4)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| campo | input {rotulo} | MarcarOpsTela.tsx:8 | sempre | MarcarOpsTela.tsx:6 |
| botão ou clique | Botao: Imprimir lista [onClick={aoImprimirLista}] | MarcarOpsTela.tsx:20 | sempre | MarcarOpsTela.tsx:20 |
| botão ou clique | Botao: Imprimir etiquetas [onClick={aoImprimirEtiquetas}] | MarcarOpsTela.tsx:21 | sempre | MarcarOpsTela.tsx:21 |
| botão ou clique | Botao: Limpar [onClick={aoLimpar}] | MarcarOpsTela.tsx:22 | sempre | MarcarOpsTela.tsx:14 |

## src/ReabrirKitTela.tsx (17)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| pergunta | `Por que o kit da OP ${o.opl} volta?\n\nA OP volta para a fila do ${setor} com a separação como estava (itens… | ReabrirKitTela.tsx:31 | sempre | ReabrirKitTela.tsx:32 |
| mensagem | erroMotivo | ReabrirKitTela.tsx:34 | se erroMotivo | ReabrirKitTela.tsx:34 |
| pergunta | `Reabrir o kit da OP ${o.opl}?\n\nMotivo: ${motivo.trim()}` | ReabrirKitTela.tsx:35 | sempre | ReabrirKitTela.tsx:36 |
| mensagem | r.erro | ReabrirKitTela.tsx:39 | se r.erro | ReabrirKitTela.tsx:26 |
| mensagem | `Kit da OP ${o.opl} reaberto: ela voltou para a fila.` | ReabrirKitTela.tsx:40 | sempre | ReabrirKitTela.tsx:41 |
| mensagem | r.avisos.join('\n') | ReabrirKitTela.tsx:41 | se r.avisos.length | ReabrirKitTela.tsx:42 |
| botão ou clique | Botao: Esconder os kits fechados Reabrir um kit que já fechei [onClick={() => setAberto(a => !a)}] | ReabrirKitTela.tsx:49 | sempre | ReabrirKitTela.tsx:51 |
| aviso ou selo | Não foi possível ler os kits fechados ( ). Isto NÃO quer dizer que não haja. | ReabrirKitTela.tsx:59 | aberto E estado.erro | ReabrirKitTela.tsx:61 |
| botão ou clique | Botao: Tentar de novo [onClick={() => setTentativa(n => n + 1)}] | ReabrirKitTela.tsx:59 | aberto E estado.erro | ReabrirKitTela.tsx:60 |
| coluna | OP e cliente | ReabrirKitTela.tsx:68 | aberto E NÃO (estado.carregando) E NÃO (estado.erro) E NÃO (estado.ops.length === 0) | ReabrirKitTela.tsx:69 |
| coluna | Onde está | ReabrirKitTela.tsx:68 | aberto E NÃO (estado.carregando) E NÃO (estado.erro) E NÃO (estado.ops.length === 0) | ReabrirKitTela.tsx:69 |
| coluna | Kit fechado | ReabrirKitTela.tsx:68 | aberto E NÃO (estado.carregando) E NÃO (estado.erro) E NÃO (estado.ops.length === 0) | ReabrirKitTela.tsx:65 |
| coluna | Observação | ReabrirKitTela.tsx:68 | aberto E NÃO (estado.carregando) E NÃO (estado.erro) E NÃO (estado.ops.length === 0) | ReabrirKitTela.tsx:69 |
| coluna | Ação | ReabrirKitTela.tsx:68 | aberto E NÃO (estado.carregando) E NÃO (estado.erro) E NÃO (estado.ops.length === 0) | ReabrirKitTela.tsx:69 |
| botão ou clique | Botao: Reabrindo… Reabrir meu kit [onClick={() => reabrir(o)}] | ReabrirKitTela.tsx:78 | aberto E NÃO (estado.carregando) E NÃO (estado.erro) E NÃO (estado.ops.length === 0) E disabled={reabrindo !== null} | ReabrirKitTela.tsx:79 |
| botão ou clique | Botao: `Só os últimos ${DIAS_DOS_KITS_FECHADOS} dias` Mostrar todos, mesmo os mais antigos [onClick={() => se… | ReabrirKitTela.tsx:87 | aberto | ReabrirKitTela.tsx:88 |
| botão ou clique | Botao: Atualizar [onClick={() => setTentativa(n => n + 1)}] | ReabrirKitTela.tsx:88 | aberto | ReabrirKitTela.tsx:89 |

## src/FreteSemPedidoTela.tsx (9)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| pergunta | perguntaDoPedido(s) | FreteSemPedidoTela.tsx:45 | sempre | FreteSemPedidoTela.tsx:45 |
| mensagem | `Não foi possível abrir o pedido de frete da OP ${s.op.opl}: ${r.erro}.` | FreteSemPedidoTela.tsx:48 | se r.situacao === 'erro' | FreteSemPedidoTela.tsx:48 |
| mensagem | `A OP ${s.op.opl} já tem pedido de frete aberto; nada foi criado.` | FreteSemPedidoTela.tsx:49 | se r.situacao === 'ja_tinha' | FreteSemPedidoTela.tsx:49 |
| mensagem | `A OP ${s.op.opl} mudou de etapa; nada foi criado.` | FreteSemPedidoTela.tsx:50 | se r.situacao === 'mudou' | FreteSemPedidoTela.tsx:50 |
| mensagem | `Pedido de frete da OP ${s.op.opl} aberto: a Logística já pode cotar.` | FreteSemPedidoTela.tsx:51 | sempre | FreteSemPedidoTela.tsx:51 |
| aviso ou selo | Não foi possível conferir se há OP esperando frete sem pedido aberto ( ). Isso não quer dizer que não haja. | FreteSemPedidoTela.tsx:62 | leitura.erro | FreteSemPedidoTela.tsx:63 |
| botão ou clique | Botao: Tentar de novo [onClick={() => { void ler(); }}] | FreteSemPedidoTela.tsx:62 | leitura.erro | FreteSemPedidoTela.tsx:17 |
| aviso ou selo | ` ${porque}` | FreteSemPedidoTela.tsx:71 | sempre | FreteSemPedidoTela.tsx:68 |
| botão ou clique | Botao: Abrindo... Abrir o pedido de frete [onClick={() => { void abrir(s); }}] | FreteSemPedidoTela.tsx:71 | NÃO (porque) E disabled={abrindo === id} | FreteSemPedidoTela.tsx:71 |

## src/RecadoDoPcpTela.tsx (2)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| aviso ou selo | <Selo familia="erro" ponto={false}> | RecadoDoPcpTela.tsx:15 | sempre | RecadoDoPcpTela.tsx:15 |
| aviso ou selo | ` (${numerosCurtos(g.opls)})` : | RecadoDoPcpTela.tsx:28 | sempre | RecadoDoPcpTela.tsx:31 |

## src/SobraDeOpTela.tsx (21)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| atualização periódica | intervaloVisivel(() => { void recarregar(); }, A_CADA) | SobraDeOpTela.tsx:36 | sempre | SobraDeOpTela.tsx:37 |
| aviso ou selo | Não foi possível ler o material de OPs canceladas ou devolvidas: | SobraDeOpTela.tsx:45 | erro | SobraDeOpTela.tsx:46 |
| botão ou clique | Botao: Tentar de novo [onClick={() => { void recarregar(); }}] | SobraDeOpTela.tsx:45 | erro | SobraDeOpTela.tsx:46 |
| botão ou clique | BotaoLink: [onClick={() => abrirOpPeloEndereco(o.opl)}] | SobraDeOpTela.tsx:58 | ops.length > 0 E NÃO (o.excluida) | SobraDeOpTela.tsx:53 |
| link e endereço | abrirOpPeloEndereco(o.opl) | SobraDeOpTela.tsx:58 | ops.length > 0 E NÃO (o.excluida) | SobraDeOpTela.tsx:53 |
| aviso ou selo | <Selo familia={podeFicarGuardado(o) ? 'atencao' : 'erro'} ponto={false}> | SobraDeOpTela.tsx:59 | ops.length > 0 | SobraDeOpTela.tsx:54 |
| botão ou clique | Botao: CONFERIR O QUE VOLTOU [onClick={() => setConferindo(o)}] | SobraDeOpTela.tsx:63 | ops.length > 0 | SobraDeOpTela.tsx:58 |
| janela ou peça | JanelaDaSobra: [onFechar={() => setConferindo(null)}] | SobraDeOpTela.tsx:70 | conferindo | SobraDeOpTela.tsx:64 |
| mensagem | motivo | SobraDeOpTela.tsx:72 | conferindo | SobraDeOpTela.tsx:66 |
| pergunta | pergunta | SobraDeOpTela.tsx:90 | sempre | SobraDeOpTela.tsx:12 |
| mensagem | linhas.length ? `Devolvido ao estoque (OP ${op.opl}).` : `Anotado: o estoque não mudou (OP ${op.opl}).` | SobraDeOpTela.tsx:98 | sempre | SobraDeOpTela.tsx:92 |
| janela | "modal-overlay acn-est-sobre" | SobraDeOpTela.tsx:111 | sempre | Estoque.tsx:1609 |
| botão ou clique | BotaoFechar: [onClick={onFechar}] | SobraDeOpTela.tsx:115 | sempre | SobraDeOpTela.tsx:105 |
| coluna | Item | SobraDeOpTela.tsx:123 | sempre | SobraDeOpTela.tsx:116 |
| coluna | Baixado | SobraDeOpTela.tsx:123 | sempre | SobraDeOpTela.tsx:1 |
| coluna | Voltou | SobraDeOpTela.tsx:123 | sempre | SobraDeOpTela.tsx:1 |
| campo | input {`Quanto voltou de ${i.nome}`} | SobraDeOpTela.tsx:129 | sempre | SobraDeOpTela.tsx:122 |
| aviso ou selo | <Faixa tom="erro"> | SobraDeOpTela.tsx:136 | erro | SobraDeOpTela.tsx:46 |
| botão ou clique | Botao: Cancelar [onClick={onFechar}] | SobraDeOpTela.tsx:139 | disabled={gravando} | SobraDeOpTela.tsx:19 |
| botão ou clique | Botao: Fica guardado com a OP Nada voltou [onClick={() => { setErro(''); void gravar([], perguntaSemDevolver(… | SobraDeOpTela.tsx:140 | disabled={gravando} | SobraDeOpTela.tsx:108 |
| botão ou clique | Botao: Gravando... Devolver ao estoque [onClick={devolver}] | SobraDeOpTela.tsx:141 | disabled={gravando} | SobraDeOpTela.tsx:107 |

## src/FaltaDeMaterialTela.tsx (12)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| mensagem | erro | FaltaDeMaterialTela.tsx:43 | se erro | FaltaDeMaterialTela.tsx:43 |
| janela | "modal-overlay" | FaltaDeMaterialTela.tsx:48 | sempre | AlmoxarifadoTab.tsx:251 |
| coluna | (sem texto) | FaltaDeMaterialTela.tsx:60 | itens.length > 0 | FaltaDeMaterialTela.tsx:61 |
| campo | input "Marcar todos os itens" | FaltaDeMaterialTela.tsx:60 | itens.length > 0 | FaltaDeMaterialTela.tsx:61 |
| coluna | Item | FaltaDeMaterialTela.tsx:61 | itens.length > 0 | FaltaDeMaterialTela.tsx:62 |
| coluna | Falta separar | FaltaDeMaterialTela.tsx:61 | itens.length > 0 | FaltaDeMaterialTela.tsx:62 |
| coluna | Quantidade que falta falta fica pendente | FaltaDeMaterialTela.tsx:61 | itens.length > 0 | FaltaDeMaterialTela.tsx:17 |
| campo | input {`Falta ${i.nome}`} | FaltaDeMaterialTela.tsx:66 | itens.length > 0 | FaltaDeMaterialTela.tsx:38 |
| campo | input {`Quantidade que falta de ${i.nome}`} | FaltaDeMaterialTela.tsx:70 | itens.length > 0 E disabled={!marcados[i.chave]} | FaltaDeMaterialTela.tsx:71 |
| campo | textarea {t.placeholder} | FaltaDeMaterialTela.tsx:86 | sempre | FaltaDeMaterialTela.tsx:87 |
| botão ou clique | Botao: [onClick={confirmar}] | FaltaDeMaterialTela.tsx:90 | disabled={ocupado} | FaltaDeMaterialTela.tsx:51 |
| botão ou clique | Botao: Cancelar [onClick={onClose}] | FaltaDeMaterialTela.tsx:91 | sempre | FaltaDeMaterialTela.tsx:52 |


## src/Estoque.tsx (só o painel "Fabricação pronta"; o resto é a fatia 3)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| bloco | Fabricação pronta para conferir (N), recolhe pelo título | Estoque.tsx:1884 | pode e (há peça ou a leitura falhou) | Estoque.tsx:1884 |
| botão | Tentar de novo (fila de fabricação não lida) | Estoque.tsx:1892 | erroFila | Estoque.tsx:1887 |
| botão | Conferir e dar entrada | Estoque.tsx:1917 | cada peça pronta | Estoque.tsx:1905 |
| janela | Dar entrada no estoque: clicar fora fecha, menos gravando | Estoque.tsx:1925 | conferindo | Estoque.tsx:1910 |
| campo | Quanto chegou de verdade (vem com o produzido) | Estoque.tsx:1934 | conferindo | Estoque.tsx:1918 |
| aviso | Não foi possível ler a estrutura do chicote | Estoque.tsx:1941 | erroEstrutura | Estoque.tsx:1925 |
| aviso | Também vai descontar da estrutura do chicote | Estoque.tsx:1946 | consumoPrevisto.length > 0 | Estoque.tsx:1930 |
| botão | Dar entrada | Estoque.tsx:1952 | desligado enquanto grava | Estoque.tsx:1912 |
| botão | Cancelar | Estoque.tsx:1955 | desligado enquanto grava | Estoque.tsx:1913 |

## O que mudou de lugar ou de nome (nada saiu)

| Antes | Agora |
|---|---|
| Tabela da fila | Lista com a OP ao lado (de partida) e a Tabela no botão; a escolha vai ao endereço (`?visao=tabela`) e fica lembrada neste navegador, à parte no Telecom |
| Kits fechados e "Minha parte já embalada", no fim da fila | visão Já fechei (com o número de partes que esperam o outro setor); na Tabela continuam embaixo |
| KITING 100%, EMBALAR E ENVIAR, EMBALAR PRÓXIMA REMESSA, REGISTRAR COMPLEMENTO, SEPARAR E LIBERAR, CONCLUIR NA SAÍDA CONJUNTA, KITING 100% EM LOTE, IMPORTAR SERIAIS EM LOTE, CONFERIR O KIT, CONFERIR O QUE VOLTOU | os mesmos nomes, sem maiúsculas |
| Painel do dia em cartões | faixa fina embaixo dos filtros, com os mesmos cinco números |
| Título da fila com a contagem | a contagem está no filtro Todas e nos outros filtros |
| Falta material e Imprimir lista só no menu ⋯ | continuam no menu e, no detalhe, ficam também à vista |
| Quadros que se recolhiam pelo cabeçalho | blocos que se recolhem pelo título |
| Janelas sem X (falta, pendência, motivo, lote) | com X, que faz o mesmo que Cancelar; enquanto o lote grava, sem X |
| O que já foi separado só se via abrindo o kit | o detalhe mostra pedido, separado e situação de cada item, só para ler |

## Consultas, gravações e permissões

Nenhuma mudou: `useFilaDoAlmoxarifado.ts` e os arquivos `*Dados.ts` não foram tocados, e toda função que grava ficou como estava em `AlmoxarifadoTab.tsx`.

A trava acusa `ehVendaComposta` (12 → 13): é o aviso "venda composta" da linha da Lista e a pergunta "esta lista de material é deste setor?" do detalhe (no Telecom o material da venda composta e da OP mista é do Almoxarifado e não aparece como "a separar"). Não é consulta, gravação nem permissão.
