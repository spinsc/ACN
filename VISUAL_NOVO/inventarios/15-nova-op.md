# Inventário: etapa 15, Nova OP / OS

**Só desta tela:** `NovaOpOsModal.tsx`, `LoteMisto.tsx`, `PerguntasDaVenda.tsx`.
**Compartilhados que ela edita:** a levantar na fatia 3.
**Telas em que aparece:** Comercial / CRM, Telecom › Vendas e Licitações.

Feito sobre `origin/main` ce5dc5e8. Rascunho de `inventario.cjs`: conferir linha por linha, dizer a função em português e preencher o destino.

## src/NovaOpOsModal.tsx (85)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| campo | input | NovaOpOsModal.tsx:96 | disabled={uploading} |  |
| link | (sem texto) | NovaOpOsModal.tsx:112 | arquivos.length > 0 |  |
| mensagem | 'Erro ao salvar modelo: ' + explicarErroDoBanco(error) | NovaOpOsModal.tsx:381 | se error && !/duplicate/i.test(error.message) |  |
| mensagem | `Não deu para achar o card da licitação (${explicarErroDoBanco(error)}): a OP sairia sem ligação com o Comerc… | NovaOpOsModal.tsx:480 | se error |  |
| pergunta | `Estes itens parecem ser o TOTAL do lote de ${form.quantidade} carros, mas aqui o item vale POR CARRO (cada u… | NovaOpOsModal.tsx:625 | se form.tipo === 'OP' && !loteEhMisto && Number(form.quantidade) > 1 && !soEnvio(fluxoEf) E se suspeitos.length |  |
| pergunta | `Estes itens ficaram com o TOTAL da venda, porque não dividem exato pelos ${carrosDaVenda} carros. Cada OP re… | NovaOpOsModal.tsx:634 | comOTotal.length |  |
| mensagem | `A OP foi criada, mas não entrou no histórico do card (${explicarErroDoBanco(error)}).` | NovaOpOsModal.tsx:763 | se form.tipo === 'OP' E se error |  |
| mensagem | `A OP foi criada, mas o aviso "venda sem OP" não foi encerrado (${erroDoAviso}).` | NovaOpOsModal.tsx:765 | se form.tipo === 'OP' E se erroDoAviso |  |
| mensagem | `${qty} OPs criadas: ${baseOpl}/01 até ${baseOpl}/${String(qty).padStart(2,'0')}${ehFluxoMisto ? `\n${resumoD… | NovaOpOsModal.tsx:841 | se form.tipo === 'OP' E se desmembrar |  |
| mensagem | `As OPs foram criadas, mas nem tudo foi gravado:\n${avisosConfig.join('\n')}\nAbra a OP e confira as resposta… | NovaOpOsModal.tsx:843 | se form.tipo === 'OP' E se desmembrar E se avisosConfig.length |  |
| mensagem | `As OPs foram criadas direto na fila do Telecom, mas o registro no histórico não foi gravado em: ${avisosHist… | NovaOpOsModal.tsx:844 | se form.tipo === 'OP' E se desmembrar E se avisosHistorico.length |  |
| mensagem | `A OP ${data.opl} foi criada, mas nem tudo foi gravado: ${falhaConfig}\nAbra a OP e confira as respostas sobr… | NovaOpOsModal.tsx:855 | se form.tipo === 'OP' E se falhaConfig |  |
| mensagem | `A OP ${data.opl} foi criada na fila do Telecom, mas o registro no histórico dela não foi gravado (${falhaHis… | NovaOpOsModal.tsx:860 | se form.tipo === 'OP' E se rotaDaOp E se falhaHistorico |  |
| mensagem | rotaDaOp === 'adaptacao' ? `OP ${data.opl} criada: Rádio sem veículo vai para o Telecom e, depois dele, para … | NovaOpOsModal.tsx:861 | se form.tipo === 'OP' E se rotaDaOp |  |
| mensagem | `A OP ${data.opl} foi criada, mas o serviço de terceiro NÃO foi aberto: ${feito.avisos.join(' ')}\nAbra a OP … | NovaOpOsModal.tsx:867 | se form.tipo === 'OP' E se soServicoDeTerceiro E se feito.avisos.length |  |
| mensagem | `OP ${data.opl} criada: o serviço de terceiro já está no quadro de Serviços de terceiros.` | NovaOpOsModal.tsx:868 | se form.tipo === 'OP' E se soServicoDeTerceiro |  |
| mensagem | `A OS ${data.numero_os} foi aberta, mas não foi possível criar a demanda de execução para o Laboratório (${ex… | NovaOpOsModal.tsx:920 | se quemExecutaValido(form.quem_executa) === 'laboratorio' E se errDem |  |
| janela | "acn-nop-ov" | NovaOpOsModal.tsx:938 | se savedOp |  |
| botão ou clique | Botao: Pular [onClick={onClose}] | NovaOpOsModal.tsx:956 | se savedOp |  |
| botão ou clique | Botao: ✅ Concluir [onClick={onClose}] | NovaOpOsModal.tsx:959 | se savedOp |  |
| janela | "acn-nop-ov" | NovaOpOsModal.tsx:974 | sempre |  |
| botão ou clique | Botao: ✕ [onClick={fecharPerguntando}] | NovaOpOsModal.tsx:986 | disabled={salvando} |  |
| campo | input {t} | NovaOpOsModal.tsx:999 | sempre |  |
| campo | input {e} | NovaOpOsModal.tsx:1011 | sempre |  |
| campo | ClienteAutocomplete "Nome do cliente..." | NovaOpOsModal.tsx:1023 | sempre |  |
| campo | input "CPF ou CNPJ" | NovaOpOsModal.tsx:1032 | isOP |  |
| aviso ou selo | <Faixa tom={avisoFormacao.erro ? 'erro' : 'info'}> | NovaOpOsModal.tsx:1052 | isOP E !loteEhMisto E avisoFormacao |  |
| campo | ItensVendidosEditor | NovaOpOsModal.tsx:1053 | isOP E !loteEhMisto |  |
| campo | input "Ex: 0000.2609 ou A1530.2608" | NovaOpOsModal.tsx:1085 | isOP E semPv |  |
| campo | input "Ex: 1212" | NovaOpOsModal.tsx:1091 | isOP E NÃO (semPv) |  |
| campo | input | NovaOpOsModal.tsx:1096 | isOP E disabled={!!crmCard?.numero_pv} |  |
| botão ou clique | Botao: Tentar de novo [onClick={() => setTentativaPv(n => n + 1)}] | NovaOpOsModal.tsx:1109 | isOP E !semPv && !crmCard && pvErro |  |
| campo | select "Oportunidade do PV" | NovaOpOsModal.tsx:1120 | isOP E !semPv && !crmCard && pvAchados E NÃO (pvAchados.length === 0) E NÃO (pvAchados.length === 1) |  |
| botão ou clique | Botao: [onClick={() => setF('origem_venda', o.valor)}] | NovaOpOsModal.tsx:1153 | isOP |  |
| campo | select {form.tipo_projeto} | NovaOpOsModal.tsx:1163 | isOP |  |
| campo | input {form.quantidade} | NovaOpOsModal.tsx:1179 | isOP |  |
| campo | select {form.fluxo_entrega} | NovaOpOsModal.tsx:1193 | isOP E NÃO (ehVendaEnvio) |  |
| botão ou clique | Botao: Tentar de novo [onClick={() => setTentativaModo(n => n + 1)}] | NovaOpOsModal.tsx:1236 | isOP E modoErroEf |  |
| botão ou clique | Botao: [onClick={() => setF('frete_responsavel', opt.v)}] | NovaOpOsModal.tsx:1252 | isOP E precisaFrete |  |
| campo | input {exigeEnderecoCompleto(form.tipo_projeto, fluxoEf, form.frete_responsavel) ? 'Obrigatório (frete por co… | NovaOpOsModal.tsx:1272 | isOP |  |
| campo | select {form.destino_uf} | NovaOpOsModal.tsx:1277 | isOP |  |
| campo | CampoCep | NovaOpOsModal.tsx:1285 | isOP |  |
| campo | input {form.destino_logradouro} | NovaOpOsModal.tsx:1298 | isOP E form.tipo === 'OP' && exigeEnderecoCompleto(form.tipo_projeto, fluxoEf, form.frete_responsavel) |  |
| campo | input {form.destino_numero} | NovaOpOsModal.tsx:1302 | isOP E form.tipo === 'OP' && exigeEnderecoCompleto(form.tipo_projeto, fluxoEf, form.frete_responsavel) |  |
| campo | input {form.destino_bairro} | NovaOpOsModal.tsx:1306 | isOP E form.tipo === 'OP' && exigeEnderecoCompleto(form.tipo_projeto, fluxoEf, form.frete_responsavel) |  |
| campo | input "Se não houver: sem complemento" | NovaOpOsModal.tsx:1312 | isOP E form.tipo === 'OP' && exigeEnderecoCompleto(form.tipo_projeto, fluxoEf, form.frete_responsavel) |  |
| campo | input {form.destino_destinatario} | NovaOpOsModal.tsx:1316 | isOP E form.tipo === 'OP' && exigeEnderecoCompleto(form.tipo_projeto, fluxoEf, form.frete_responsavel) |  |
| campo | CampoTelefone | NovaOpOsModal.tsx:1320 | isOP E form.tipo === 'OP' && exigeEnderecoCompleto(form.tipo_projeto, fluxoEf, form.frete_responsavel) |  |
| campo | input | NovaOpOsModal.tsx:1344 | isOP E Number(form.quantidade) > 1 && !soEnvio(fluxoEf) E !ehFluxoMisto |  |
| botão ou clique | Botao: {op.ajuda} [onClick={() => { setLoteMisto(op.misto); if (op.misto) setGrupos(gr…] | NovaOpOsModal.tsx:1360 | isOP E Number(form.quantidade) > 1 && !soEnvio(fluxoEf) E !ehFluxoMisto |  |
| aviso ou selo | <Faixa tom={avisoFormacao.erro ? 'erro' : 'info'}> | NovaOpOsModal.tsx:1372 | isOP E Number(form.quantidade) > 1 && !soEnvio(fluxoEf) E (loteMisto \|\| ehFluxoMisto) E avisoFormacao |  |
| campo | SelectVeiculo | NovaOpOsModal.tsx:1404 | isOP E Number(form.quantidade) > 1 && !soEnvio(fluxoEf) E mostraVeiculoDaUnidade(i) |  |
| campo | input {form.tipo_projeto === 'Reboque' ? 'Modelo' : 'Modelo (vem do veículo)'} | NovaOpOsModal.tsx:1418 | isOP E Number(form.quantidade) > 1 && !soEnvio(fluxoEf) E readOnly={form.tipo_projeto !== 'Reboque'} |  |
| campo | input "Chassi" | NovaOpOsModal.tsx:1428 | isOP E Number(form.quantidade) > 1 && !soEnvio(fluxoEf) E NÃO (unidadeSoEnvio(i)) |  |
| campo | input "Placa" | NovaOpOsModal.tsx:1434 | isOP E Number(form.quantidade) > 1 && !soEnvio(fluxoEf) E NÃO (unidadeSoEnvio(i)) |  |
| campo | CampoMoeda "Ex: 45000" | NovaOpOsModal.tsx:1453 | isOP E ehVendaEnvio |  |
| campo | input "Ex: ABC-1234" | NovaOpOsModal.tsx:1460 | isOP E NÃO (ehVendaEnvio) |  |
| campo | input "Opcional" | NovaOpOsModal.tsx:1465 | isOP E NÃO (ehVendaEnvio) |  |
| campo | input "Nome do novo modelo" | NovaOpOsModal.tsx:1473 | isOP E NÃO (ehVendaEnvio) E form.tipo_projeto === 'Reboque' E mostrandoNovoModelo |  |
| botão ou clique | Botao: ✓ [onClick={salvarNovoModeloReboque}] | NovaOpOsModal.tsx:1476 | isOP E NÃO (ehVendaEnvio) E form.tipo_projeto === 'Reboque' E mostrandoNovoModelo |  |
| botão ou clique | Botao: ✕ [onClick={() => { setMostrandoNovoModelo(false); setNovoModeloReboqu…] | NovaOpOsModal.tsx:1477 | isOP E NÃO (ehVendaEnvio) E form.tipo_projeto === 'Reboque' E mostrandoNovoModelo |  |
| campo | select {form.modelo} | NovaOpOsModal.tsx:1481 | isOP E NÃO (ehVendaEnvio) E form.tipo_projeto === 'Reboque' E NÃO (mostrandoNovoModelo) |  |
| campo | SelectVeiculo {veiculoObrigatorio ? 'Escolha o veículo (obrigatório nesta venda)' : ehRadio ? 'Opcional: esco… | NovaOpOsModal.tsx:1496 | isOP E NÃO (ehVendaEnvio) E NÃO (form.tipo_projeto === 'Reboque') E mostraVeiculo |  |
| campo | CampoMoeda "Ex: 45000" | NovaOpOsModal.tsx:1522 | isOP E NÃO (ehVendaEnvio) |  |
| campo | CampoMoeda "Ex: 12000" | NovaOpOsModal.tsx:1529 | isOP E NÃO (ehVendaEnvio) E !soServicoDeTerceiro |  |
| campo | CampoMoeda "Ex: 5000" | NovaOpOsModal.tsx:1537 | isOP E NÃO (ehVendaEnvio) E !soServicoDeTerceiro |  |
| campo | input {form.data_chegada_veiculo} | NovaOpOsModal.tsx:1543 | isOP E NÃO (ehVendaEnvio) E !soServicoDeTerceiro |  |
| campo | input | NovaOpOsModal.tsx:1551 | isOP E NÃO (ehVendaEnvio) E disabled={soServicoDeTerceiro} |  |
| campo | input | NovaOpOsModal.tsx:1573 | isOP E NÃO (ehVendaEnvio) E (form.servico_terceiro \|\| soServicoDeTerceiro) |  |
| campo | input "Descreva o(s) serviço(s) de terceiro..." | NovaOpOsModal.tsx:1584 | isOP E NÃO (ehVendaEnvio) E (form.servico_terceiro \|\| soServicoDeTerceiro) E form.tipos_servico_terceiro.includes('Outro') |  |
| campo | textarea "Descreva os serviços que serão executados nesta OP..." | NovaOpOsModal.tsx:1609 | isOP && !loteEhMisto |  |
| campo | select {form.tipo_servico} | NovaOpOsModal.tsx:1622 | !isOP |  |
| campo | input "Ex: Rádio Motorola APX" | NovaOpOsModal.tsx:1629 | !isOP |  |
| campo | textarea "Descreva o que precisa ser feito..." | NovaOpOsModal.tsx:1635 | !isOP |  |
| campo | CampoMoeda "Ex: 450" | NovaOpOsModal.tsx:1643 | !isOP |  |
| campo | select "Quem executa a OS" | NovaOpOsModal.tsx:1648 | !isOP |  |
| campo | textarea "Descreva os serviços que serão executados nesta OS..." | NovaOpOsModal.tsx:1662 | !isOP |  |
| campo | input {form.data_entrada} | NovaOpOsModal.tsx:1674 | sempre |  |
| campo | input {form.prazo_entrega} | NovaOpOsModal.tsx:1680 | temUnidadeDeEnvio |  |
| campo | input "Ex.: 30" | NovaOpOsModal.tsx:1688 | temUnidadeDeAdaptacao |  |
| campo | input "Ex: 12 meses a partir da entrega · 90 dias mão de obra, 1 ano equipamento" | NovaOpOsModal.tsx:1706 | form.tipo === 'OP' |  |
| campo | ColaboradorSelect "Selecione o responsável..." | NovaOpOsModal.tsx:1714 | sempre |  |
| campo | textarea "Observações adicionais..." | NovaOpOsModal.tsx:1723 | sempre |  |
| botão ou clique | Botao: Cancelar [onClick={fecharPerguntando}] | NovaOpOsModal.tsx:1749 | disabled={salvando} |  |
| botão ou clique | Botao: Salvando... `✅ Criar ${isOP ? 'OP' : 'OS'}` [onClick={salvar}] | NovaOpOsModal.tsx:1752 | disabled={salvando} |  |

## src/LoteMisto.tsx (7)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| campo | input {g.qtd} | LoteMisto.tsx:100 | sempre |  |
| campo | CampoMoeda "opcional" | LoteMisto.tsx:105 | sempre |  |
| botão ou clique | Botao: {`Remover grupo ${LETRA(i)}`} [onClick={async () => { if (!await confirmarRemocao('o grupo ' + LET…] | LoteMisto.tsx:109 | grupos.length > 1 |  |
| pergunta | 'o grupo ' + LETRA(i) + ' do lote' | LoteMisto.tsx:109 | grupos.length > 1 |  |
| campo | textarea {i === 0 ? 'Ex.: Barra giroflex, 4 SlimLED, rádio' : 'Ex.: Barra giroflex, 4 SlimLED, rádio + cela'} | LoteMisto.tsx:113 | sempre |  |
| campo | ItensVendidosEditor | LoteMisto.tsx:116 | sempre |  |
| botão ou clique | Botao: Grupo [onClick={() => onChange([...grupos, { qtd: Math.max(1, quantidade -…] | LoteMisto.tsx:122 | sempre |  |

## src/PerguntasDaVenda.tsx (4)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| campo | input "quantidade" | PerguntasDaVenda.tsx:129 | ehQuantidade(p) |  |
| aba ou filtro | Chips {(p.opcoes \|\| []).map((o: Livre) => ({ id: o.id, rotulo: o.rotulo }))} | PerguntasDaVenda.tsx:137 | !ehQuantidade(p) && (p.opcoes \|\| []).length > 0 |  |
| botão ou clique | Botao: trocar [onClick={() => { const base = { ...(respostas?.[un] \\|\\| {}) }; del…] | PerguntasDaVenda.tsx:152 | respondidas.length > 0 E !ehAuto |  |
| botão ou clique | Botao: responder diferente [onClick={() => setAbertas(a => ({ ...a, [un]: true }))}] | PerguntasDaVenda.tsx:189 | mostrarPorUnidade E NÃO (abertas[un]) |  |

