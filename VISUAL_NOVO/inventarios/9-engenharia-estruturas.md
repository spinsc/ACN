# Inventário

Feito sobre `origin/main` 197e14b6. Rascunho de `inventario.cjs`: conferir linha por linha, dizer a função em português e preencher o destino.

## src/ConfigEstruturaTela.tsx (103)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| mensagem | `Não foi possível carregar a lista de itens: ${e instanceof Error ? e.message : String(e)}. Abra a tela de no… | ConfigEstruturaTela.tsx:59 | sempre | ConfigEstruturaTela.tsx:61 |
| mensagem | e instanceof Error ? e.message : String(e) | ConfigEstruturaTela.tsx:101 | sempre | ConfigEstruturaTela.tsx:103 |
| mensagem | `Não foi possível ler o material: ${e instanceof Error ? e.message : String(e)}.` | ConfigEstruturaTela.tsx:111 | se meu === loteMateriais.current | ConfigEstruturaTela.tsx:113 |
| mensagem | `${falha} A mudança está gravada; o aviso à Engenharia não saiu.` | ConfigEstruturaTela.tsx:175 | se falha | ConfigEstruturaTela.tsx:177 |
| mensagem | `Não foi possível conferir se a mudança deixou alguma lista de material desatualizada: ${r.erro}` | ConfigEstruturaTela.tsx:183 | se r.erro | ConfigEstruturaTela.tsx:185 |
| mensagem | r.texto | ConfigEstruturaTela.tsx:184 | se r.texto | ConfigEstruturaTela.tsx:186 |
| chega de fora | EVENTO_ESTRUTURA_MUDOU | ConfigEstruturaTela.tsx:187 | sempre | ConfigEstruturaTela.tsx:189 |
| janela ou peça | EstruturaHistoricoTela: [onClose={() => setVerHistorico(false)}] | ConfigEstruturaTela.tsx:227 | verHistorico | ConfigEstruturaTela.tsx:235 |
| botão ou clique | Botao: Histórico [onClick={() => setVerHistorico(true)}] | ConfigEstruturaTela.tsx:231 | sempre | ConfigEstruturaTela.tsx:236 |
| campo | SelectVeiculo | ConfigEstruturaTela.tsx:241 | sempre | ConfigEstruturaTela.tsx:244 |
| aviso ou selo | Não foi possível ler onde cada resposta é usada ( ). Os contadores de uso ficam escondidos e apagar uma respo… | ConfigEstruturaTela.tsx:242 | falhaUso | ConfigEstruturaTela.tsx:245 |
| campo | SelectBusca "Procure o item (nome ou código)" | ConfigEstruturaTela.tsx:253 | sempre | ConfigEstruturaTela.tsx:267 |
| aviso ou selo | Não foi possível conferir onde este item é usado ( ). | ConfigEstruturaTela.tsx:256 | itemId && usoDoItem E usoDoItem.falha | ConfigEstruturaTela.tsx:270 |
| aviso ou selo | Não foi possível ler as regras ou as perguntas ( ): sem elas a cobertura não é confiável. | ConfigEstruturaTela.tsx:303 | veiculoId E falhaCobertura | ConfigEstruturaTela.tsx:313 |
| mensagem | 'Marque o que copiar.' | ConfigEstruturaTela.tsx:343 | se !marcas.perguntas && !marcas.materiais && !marcas.regras | ConfigEstruturaTela.tsx:352 |
| mensagem | 'Escolha o veículo acima, ou copie para todos os veículos.' | ConfigEstruturaTela.tsx:344 | se escopo === 'veiculo' && !veiculoId | ConfigEstruturaTela.tsx:346 |
| pergunta | `Copiar para "${nome(itemId)}" o que há em "${nome(origem)}": ${partes}?\n\nA cópia se soma ao que este item … | ConfigEstruturaTela.tsx:350 | sempre | ConfigEstruturaTela.tsx:359 |
| mensagem | 'A cópia falhou e nada foi copiado (a cópia é tudo ou nada): ' + r.erro | ConfigEstruturaTela.tsx:355 | se r.erro | ConfigEstruturaTela.tsx:364 |
| mensagem | `Copiado: ${r.perguntas} pergunta(s) com ${r.respostas} resposta(s), ${r.materiais} linha(s) de material e ${… | ConfigEstruturaTela.tsx:365 | sempre | ConfigEstruturaTela.tsx:374 |
| campo | SelectBusca "Item de origem (nome ou código)" | ConfigEstruturaTela.tsx:372 | sempre | ConfigEstruturaTela.tsx:381 |
| campo | input | ConfigEstruturaTela.tsx:376 | origem && resumo | ConfigEstruturaTela.tsx:385 |
| campo | input | ConfigEstruturaTela.tsx:377 | origem && resumo | ConfigEstruturaTela.tsx:386 |
| campo | input | ConfigEstruturaTela.tsx:378 | origem && resumo | ConfigEstruturaTela.tsx:387 |
| campo | select "Veículos do material e das regras" | ConfigEstruturaTela.tsx:379 | origem && resumo | ConfigEstruturaTela.tsx:388 |
| botão ou clique | Botao: Copiando… Copiar para este item [onClick={copiar}] | ConfigEstruturaTela.tsx:383 | origem && resumo E disabled={ocupado} | ConfigEstruturaTela.tsx:392 |
| link e endereço | irParaForm() | ConfigEstruturaTela.tsx:419 | sempre | ConfigEstruturaTela.tsx:431 |
| link e endereço | irParaForm() | ConfigEstruturaTela.tsx:464 | sempre | ConfigEstruturaTela.tsx:473 |
| pergunta | 'Este veículo já tem uma regra com exatamente estas condições. Criar outra assim mesmo? O material das duas s… | ConfigEstruturaTela.tsx:475 | regras.some((r) => r.id !== editando?.id && assinatura(r.condicoes) === assinatura(condicoes)) | ConfigEstruturaTela.tsx:484 |
| mensagem | 'Não foi possível gravar a regra: ' + (error?.message \|\| 'sem resposta do banco') + '\n\nNada foi gravado' … | ConfigEstruturaTela.tsx:486 | se error \|\| !novaId | ConfigEstruturaTela.tsx:495 |
| pergunta | `Apagar a regra "${r.nome \|\| 'sem nome'}" deste veículo?\n\nAs OPs já criadas não mudam; as próximas deixam… | ConfigEstruturaTela.tsx:510 | sempre | ConfigEstruturaTela.tsx:519 |
| mensagem | 'Não foi possível apagar a regra: ' + error.message | ConfigEstruturaTela.tsx:512 | se error | ConfigEstruturaTela.tsx:521 |
| mensagem | 'Escolha um veículo diferente.' | ConfigEstruturaTela.tsx:524 | se origemId === veiculo.id | ConfigEstruturaTela.tsx:533 |
| mensagem | 'Não foi possível ler as regras de origem: ' + (e?.message \|\| e) | ConfigEstruturaTela.tsx:527 | sempre | ConfigEstruturaTela.tsx:536 |
| mensagem | 'Esse veículo não tem regras para copiar.' | ConfigEstruturaTela.tsx:528 | se !qtd | ConfigEstruturaTela.tsx:537 |
| pergunta | `Copiar ${qtd} regra(s) de "${origem?.nome \|\| 'outro veículo'}" para "${veiculo.nome \|\| 'este veículo'}"?… | ConfigEstruturaTela.tsx:529 | sempre | ConfigEstruturaTela.tsx:538 |
| mensagem | `Não foi possível copiar as regras: ${r.erro}\n\nNada foi copiado (a cópia é tudo ou nada); tente de novo.` | ConfigEstruturaTela.tsx:534 | se r.erro | ConfigEstruturaTela.tsx:543 |
| aviso ou selo | <Faixa tom="erro"> | ConfigEstruturaTela.tsx:556 | falha | ConfigEstruturaTela.tsx:562 |
| aviso ou selo | em edição | ConfigEstruturaTela.tsx:568 | veiculo.id E editando?.id === r.id | ConfigEstruturaTela.tsx:575 |
| botão ou clique | Botao: {`Editar a regra ${r.nome \|\| 'sem nome'}`} [onClick={() => carregarNoForm(r, true)}] | ConfigEstruturaTela.tsx:571 | veiculo.id E pode | ConfigEstruturaTela.tsx:578 |
| botão ou clique | Botao: {`Duplicar a regra ${r.nome \|\| 'sem nome'}`} [onClick={() => carregarNoForm(r, false)}] | ConfigEstruturaTela.tsx:572 | veiculo.id E pode | ConfigEstruturaTela.tsx:579 |
| botão ou clique | Botao: {`Apagar a regra ${r.nome \|\| 'sem nome'}`} [onClick={() => apagar(r)}] | ConfigEstruturaTela.tsx:573 | veiculo.id E pode | ConfigEstruturaTela.tsx:580 |
| aviso ou selo | Não foi possível ler o material por item deste veículo ( ). | ConfigEstruturaTela.tsx:586 | veiculo.id E matPorItem?.falha | ConfigEstruturaTela.tsx:593 |
| botão ou clique | Botao: Abrir o item [onClick={() => aoAbrirItem(m.item_id)}] | ConfigEstruturaTela.tsx:591 | veiculo.id | ConfigEstruturaTela.tsx:598 |
| campo | input "Nome (opcional). Ex.: Chicote principal — caracterizado, bateria frontal" | ConfigEstruturaTela.tsx:600 | veiculo.id E pode | ConfigEstruturaTela.tsx:608 |
| botão ou clique | Botao: "Tirar esta condição" [onClick={() => setCondicoes(l => l.filter((_, j) => j !== i))}] | ConfigEstruturaTela.tsx:606 | veiculo.id E pode | ConfigEstruturaTela.tsx:614 |
| campo | select "Tipo de condição" | ConfigEstruturaTela.tsx:610 | veiculo.id E pode | ConfigEstruturaTela.tsx:618 |
| campo | select "Resposta" | ConfigEstruturaTela.tsx:616 | veiculo.id E pode E cond.tipo === 'resposta' | ConfigEstruturaTela.tsx:624 |
| campo | SelectBusca "Item vendido" | ConfigEstruturaTela.tsx:622 | veiculo.id E pode E cond.tipo === 'item' | ConfigEstruturaTela.tsx:630 |
| campo | select "Pergunta de quantidade" | ConfigEstruturaTela.tsx:625 | veiculo.id E pode E cond.tipo === 'quantidade' | ConfigEstruturaTela.tsx:633 |
| campo | input "Nº" | ConfigEstruturaTela.tsx:631 | veiculo.id E pode E cond.tipo === 'quantidade' | ConfigEstruturaTela.tsx:639 |
| botão ou clique | Botao: Adicionar condição [onClick={adicionarCondicao}] | ConfigEstruturaTela.tsx:633 | veiculo.id E pode | ConfigEstruturaTela.tsx:641 |
| botão ou clique | Botao: "Tirar este material" [onClick={() => setSaidas(l => l.filter((_, j) => j !== i))}] | ConfigEstruturaTela.tsx:641 | veiculo.id E pode | ConfigEstruturaTela.tsx:649 |
| campo | SelectBusca "Material (chicote, suporte…)" | ConfigEstruturaTela.tsx:645 | veiculo.id E pode | ConfigEstruturaTela.tsx:653 |
| campo | input "Qtd" | ConfigEstruturaTela.tsx:646 | veiculo.id E pode | ConfigEstruturaTela.tsx:654 |
| campo | select "Ação" | ConfigEstruturaTela.tsx:647 | veiculo.id E pode | ConfigEstruturaTela.tsx:655 |
| botão ou clique | Botao: Adicionar material [onClick={adicionarSaida}] | ConfigEstruturaTela.tsx:652 | veiculo.id E pode | ConfigEstruturaTela.tsx:660 |
| aviso ou selo | <Faixa tom="erro"> | ConfigEstruturaTela.tsx:661 | veiculo.id E pode E erroForm | ConfigEstruturaTela.tsx:671 |
| botão ou clique | Botao: Gravando… Salvar alterações Salvar regra [onClick={salvar}] | ConfigEstruturaTela.tsx:663 | veiculo.id E pode E disabled={ocupado} | ConfigEstruturaTela.tsx:671 |
| botão ou clique | Botao: Cancelar edição Limpar [onClick={limpar}] | ConfigEstruturaTela.tsx:664 | veiculo.id E pode E (editando \|\| condicoes.length > 0 \|\| saidas.length > 0 \|\| nome) E disabled={ocupado} | ConfigEstruturaTela.tsx:672 |
| campo | SelectVeiculo "Veículo de origem" | ConfigEstruturaTela.tsx:670 | veiculo.id E pode | ConfigEstruturaTela.tsx:678 |
| pergunta | opcaoPaiId ? 'Pergunta que só aparece depois desta resposta:' : tipo === 'quantidade' ? 'Qual quantidade o ve… | ConfigEstruturaTela.tsx:723 | sempre | ConfigEstruturaTela.tsx:731 |
| mensagem | 'Não foi possível criar: ' + error.message | ConfigEstruturaTela.tsx:733 | se error | ConfigEstruturaTela.tsx:740 |
| pergunta | 'Resposta possível:\n\nEx.: "Tem, hack alto"' | ConfigEstruturaTela.tsx:744 | sempre | ConfigEstruturaTela.tsx:751 |
| mensagem | 'Não foi possível criar a resposta: ' + error.message | ConfigEstruturaTela.tsx:747 | se error | ConfigEstruturaTela.tsx:754 |
| mensagem | `Não foi possível conferir onde ${oque} é usada (${e?.message \|\| e}). Nada foi apagado.` | ConfigEstruturaTela.tsx:765 | sempre | ConfigEstruturaTela.tsx:772 |
| mensagem | `Não dá para apagar ${oque}: ela é usada por ${leva.regras} condição(ões) de regra de chicote/suporte de algu… | ConfigEstruturaTela.tsx:767 | se leva.regras > 0 | ConfigEstruturaTela.tsx:774 |
| pergunta | `Apagar ${oque}?` + (partes ? `\n\nIsto também apaga: ${partes}.` : '') | ConfigEstruturaTela.tsx:772 | sempre | ConfigEstruturaTela.tsx:779 |
| mensagem | error.code === '23503' ? 'Não dá para apagar: esta pergunta ou resposta é usada por uma regra de chicote/supo… | ConfigEstruturaTela.tsx:775 | se error | ConfigEstruturaTela.tsx:784 |
| botão ou clique | Botao: abrir todas [onClick={() => setAbertas(new Set(perguntas.map((p) => p.id)))}] | ConfigEstruturaTela.tsx:841 | perguntas.length > 3 | ConfigEstruturaTela.tsx:848 |
| botão ou clique | Botao: recolher todas [onClick={() => setAbertas(new Set())}] | ConfigEstruturaTela.tsx:842 | perguntas.length > 3 | ConfigEstruturaTela.tsx:849 |
| botão ou clique | Botao: {`${aberta ? 'Recolher' : 'Abrir'} a pergunta "${p.texto}"`} [onClick={() => alternar(p.id)}] | ConfigEstruturaTela.tsx:851 | sempre | ConfigEstruturaTela.tsx:858 |
| botão ou clique | span: quantidade resposta numérica só com: e com algum de itens (ex.: slimled) e com algum de itens (ex.: par… | ConfigEstruturaTela.tsx:853 | sempre | ConfigEstruturaTela.tsx:859 |
| aviso ou selo | resposta numérica | ConfigEstruturaTela.tsx:855 | p.tipo === 'quantidade' | ConfigEstruturaTela.tsx:862 |
| aviso ou selo | só com: | ConfigEstruturaTela.tsx:856 | (p.quando_itens \|\| []).length > 0 | ConfigEstruturaTela.tsx:863 |
| aviso ou selo | e com algum de itens (ex.: slimled) | ConfigEstruturaTela.tsx:857 | (p.quando_algum_item \|\| []).length > 0 | ConfigEstruturaTela.tsx:863 |
| aviso ou selo | e com algum de itens (ex.: parachoque de impulsão) | ConfigEstruturaTela.tsx:858 | (p.quando_tambem_algum_item \|\| []).length > 0 | ConfigEstruturaTela.tsx:864 |
| aviso ou selo | só em: | ConfigEstruturaTela.tsx:859 | (p.quando_veiculo_tipo \|\| []).length > 0 | ConfigEstruturaTela.tsx:865 |
| aviso ou selo | sem respostas — não faz nada ainda | ConfigEstruturaTela.tsx:860 | p.tipo !== 'quantidade' && !opcoes.length | ConfigEstruturaTela.tsx:867 |
| botão ou clique | Botao: aparece só com… [onClick={() => setEditor((e) => (e?.tipo === 'cond' && e.id === p.i…] | ConfigEstruturaTela.tsx:864 | pode | ConfigEstruturaTela.tsx:871 |
| botão ou clique | Botao: só para… [onClick={() => setEditor((e) => (e?.tipo === 'veic' && e.id === p.i…] | ConfigEstruturaTela.tsx:867 | pode E !daOp | ConfigEstruturaTela.tsx:874 |
| botão ou clique | Botao: resposta [onClick={() => addOpcao(p.id, opcoes.length)}] | ConfigEstruturaTela.tsx:871 | pode E p.tipo !== 'quantidade' | ConfigEstruturaTela.tsx:878 |
| botão ou clique | Botao: {`Apagar a pergunta "${p.texto}"`} [onClick={() => apagarPergunta(p)}] | ConfigEstruturaTela.tsx:874 | pode | ConfigEstruturaTela.tsx:881 |
| aviso ou selo | ` · ${textoUso(usosDaResposta(uso, o.id))}` | ConfigEstruturaTela.tsx:894 | !aberta && opcoes.length > 0 | ConfigEstruturaTela.tsx:901 |
| aviso ou selo | <Selo familia={uso.regrasPorPergunta.get(String(p.id)) ? 'info' : 'atencao'} ponto={false}> | ConfigEstruturaTela.tsx:903 | !aberta && p.tipo === 'quantidade' && uso | ConfigEstruturaTela.tsx:910 |
| aviso ou selo | automática com item(ns) | ConfigEstruturaTela.tsx:918 | aberta E (o.auto_quando_itens \|\| []).length > 0 | ConfigEstruturaTela.tsx:925 |
| aviso ou selo | <Selo familia={usosDaResposta(uso, o.id) ? 'info' : 'atencao'} ponto={false}> | ConfigEstruturaTela.tsx:922 | aberta E uso | ConfigEstruturaTela.tsx:929 |
| botão ou clique | Botao: automática se… [onClick={() => setEditor((e) => (e?.tipo === 'auto' && e.id === o.i…] | ConfigEstruturaTela.tsx:926 | aberta E pode | ConfigEstruturaTela.tsx:933 |
| botão ou clique | Botao: pergunta [onClick={() => addPergunta(o.id)}] | ConfigEstruturaTela.tsx:929 | aberta E pode E !temFilha(o.id) | ConfigEstruturaTela.tsx:936 |
| botão ou clique | Botao: {`Apagar a resposta "${o.rotulo}"`} [onClick={() => apagarOpcao(o)}] | ConfigEstruturaTela.tsx:932 | aberta E pode | ConfigEstruturaTela.tsx:939 |
| botão ou clique | Botao: pergunta [onClick={() => addPergunta(null)}] | ConfigEstruturaTela.tsx:949 | pode | ConfigEstruturaTela.tsx:956 |
| botão ou clique | Botao: pergunta de quantidade [onClick={() => addPergunta(null, 'quantidade')}] | ConfigEstruturaTela.tsx:952 | pode | ConfigEstruturaTela.tsx:959 |
| mensagem | 'Escolha o material.' | ConfigEstruturaTela.tsx:968 | se !novo.material_item_id | ConfigEstruturaTela.tsx:975 |
| mensagem | 'Não foi possível adicionar: ' + error.message | ConfigEstruturaTela.tsx:979 | se error | ConfigEstruturaTela.tsx:986 |
| pergunta | 'Apagar esta linha de material?' | ConfigEstruturaTela.tsx:991 | sempre | ConfigEstruturaTela.tsx:998 |
| mensagem | 'Não foi possível apagar: ' + error.message | ConfigEstruturaTela.tsx:994 | se error | ConfigEstruturaTela.tsx:1001 |
| aviso ou selo | estoque | ConfigEstruturaTela.tsx:1024 | m.material?.controla_estoque | ConfigEstruturaTela.tsx:1031 |
| botão ou clique | Botao: "Apagar esta linha de material" [onClick={() => apagar(m.id)}] | ConfigEstruturaTela.tsx:1027 | pode | ConfigEstruturaTela.tsx:1034 |
| campo | SelectBusca "Material" | ConfigEstruturaTela.tsx:1058 | pode | ConfigEstruturaTela.tsx:1066 |
| campo | input "Qtd" | ConfigEstruturaTela.tsx:1060 | pode | ConfigEstruturaTela.tsx:1067 |
| campo | select {novo.acao} | ConfigEstruturaTela.tsx:1062 | pode | ConfigEstruturaTela.tsx:1069 |
| campo | select {novo.opcao_id} | ConfigEstruturaTela.tsx:1066 | pode | ConfigEstruturaTela.tsx:1073 |
| campo | select {novo.multiplicar_pergunta_id} | ConfigEstruturaTela.tsx:1073 | pode E perguntasDeQuantidade.length > 0 | ConfigEstruturaTela.tsx:1080 |
| botão ou clique | Botao: Adicionar [onClick={add}] | ConfigEstruturaTela.tsx:1078 | pode | ConfigEstruturaTela.tsx:1085 |

## src/ConfigEstruturaPecas.tsx (28)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| aviso ou selo | <Selo familia="info" ponto={false}> | ConfigEstruturaPecas.tsx:39 | (ids \|\| []).length > 0 | ConfigEstruturaPecas.tsx:39 |
| botão ou clique | Botao: {`Tirar ${rotuloDoItem(itens, id)}`} [onClick={() => aoMudar(ids!.filter((x) => x !== id))}] | ConfigEstruturaPecas.tsx:41 | (ids \|\| []).length > 0 E !somenteLeitura | ConfigEstruturaPecas.tsx:41 |
| campo | SelectBusca {placeholder} | ConfigEstruturaPecas.tsx:49 | !somenteLeitura | ConfigEstruturaPecas.tsx:50 |
| aviso ou selo | <Faixa tom="erro"> | ConfigEstruturaPecas.tsx:76 | erro | ConfigEstruturaPecas.tsx:78 |
| botão ou clique | Botao: Gravando… Salvar Salvar sem itens (apaga a condição) [onClick={salvar}] | ConfigEstruturaPecas.tsx:78 | disabled={ocupado} | ConfigEstruturaPecas.tsx:78 |
| botão ou clique | Botao: Cancelar [onClick={aoCancelar}] | ConfigEstruturaPecas.tsx:79 | disabled={ocupado} | ConfigEstruturaPecas.tsx:79 |
| botão ou clique | Botao: [onClick={() => alternar(t.chave)}] | ConfigEstruturaPecas.tsx:116 | sempre | ConfigEstruturaPecas.tsx:116 |
| aviso ou selo | <Faixa tom="erro"> | ConfigEstruturaPecas.tsx:120 | erro | ConfigEstruturaPecas.tsx:122 |
| botão ou clique | Botao: Gravando… Salvar Salvar sem tipo (vale em qualquer veículo) [onClick={salvar}] | ConfigEstruturaPecas.tsx:122 | disabled={ocupado} | ConfigEstruturaPecas.tsx:122 |
| botão ou clique | Botao: Cancelar [onClick={aoCancelar}] | ConfigEstruturaPecas.tsx:123 | disabled={ocupado} | ConfigEstruturaPecas.tsx:123 |
| aviso ou selo | <Selo familia="info" ponto={false}> | ConfigEstruturaPecas.tsx:138 | sempre | ConfigEstruturaPecas.tsx:138 |
| aviso ou selo | remover tira usa · | ConfigEstruturaPecas.tsx:144 | sempre | ConfigEstruturaPecas.tsx:144 |
| aviso ou selo | Uma pergunta da OP `${perguntasDaOp.length} perguntas da OP` que nenhuma regra deste veículo usa — a OP mostr… | ConfigEstruturaPecas.tsx:168 | perguntasDaOp.length > 0 | ConfigEstruturaPecas.tsx:168 |
| aviso ou selo | São combinações de respostas — muitas para listar. Use o simulador abaixo para conferir uma de cada vez. | ConfigEstruturaPecas.tsx:182 | truncado | ConfigEstruturaPecas.tsx:183 |
| aviso ou selo | Todas as combinações têm regra | ConfigEstruturaPecas.tsx:187 | eixos.length > 0 && !truncado E faltando === 0 | ConfigEstruturaPecas.tsx:187 |
| aviso ou selo | de combinações sem regra (a definir) | ConfigEstruturaPecas.tsx:188 | eixos.length > 0 && !truncado E NÃO (faltando === 0) | ConfigEstruturaPecas.tsx:188 |
| aviso ou selo | 1 regra `${l.aplicadas.length} regras (o material soma)` | ConfigEstruturaPecas.tsx:200 | eixos.length > 0 && !truncado E l.estado === 'ok' | ConfigEstruturaPecas.tsx:200 |
| aviso ou selo | a definir | ConfigEstruturaPecas.tsx:201 | eixos.length > 0 && !truncado E NÃO (l.estado === 'ok') | ConfigEstruturaPecas.tsx:201 |
| botão ou clique | Botao: Simular [onClick={() => aoSimular(l.respostas)}] | ConfigEstruturaPecas.tsx:204 | eixos.length > 0 && !truncado | ConfigEstruturaPecas.tsx:204 |
| botão ou clique | Botao: Criar regra [onClick={() => aoCriarRegra(l.respostas, eixos)}] | ConfigEstruturaPecas.tsx:206 | eixos.length > 0 && !truncado E pode && l.estado === 'definir' | ConfigEstruturaPecas.tsx:206 |
| aviso ou selo | O Conjunto Elétrico não foi encontrado no cadastro: sem ele a estrutura não se aplica a nenhuma venda. | ConfigEstruturaPecas.tsx:261 | se !conjunto && (itens \|\| []).length | ConfigEstruturaPecas.tsx:261 |
| aviso ou selo | Não foi possível montar a simulação ( ). | ConfigEstruturaPecas.tsx:270 | erro | ConfigEstruturaPecas.tsx:270 |
| aviso ou selo | A estrutura não se aplica a esta simulação (sem Conjunto Elétrico ou sem veículo). | ConfigEstruturaPecas.tsx:272 | base && !base.aplicavel && !erro | ConfigEstruturaPecas.tsx:275 |
| campo | input "Nº" | ConfigEstruturaPecas.tsx:283 | calc E ehQuantidade(p) | ConfigEstruturaPecas.tsx:283 |
| campo | select {p.texto} | ConfigEstruturaPecas.tsx:285 | calc E NÃO (ehQuantidade(p)) E disabled={ehAuto} | ConfigEstruturaPecas.tsx:285 |
| aviso ou selo | automática | ConfigEstruturaPecas.tsx:289 | calc E ehAuto | ConfigEstruturaPecas.tsx:289 |
| aviso ou selo | Chicote/suporte a definir: `${s.texto} → ${s.resposta}` ; . | ConfigEstruturaPecas.tsx:306 | calc E calc.doRegras.semRegra.length > 0 | ConfigEstruturaPecas.tsx:306 |
| aviso ou selo | Sem material cadastrado neste veículo: ; . | ConfigEstruturaPecas.tsx:311 | calc E (base!.semEstrutura \|\| []).length > 0 | ConfigEstruturaPecas.tsx:311 |

## src/EstruturaHistoricoTela.tsx (13)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| botão ou clique | div: Histórico da estrutura Quem mudou perguntas, respostas, regras e materiais da estrutura, e quando. O reg… | EstruturaHistoricoTela.tsx:44 | sempre | EstruturaHistoricoTela.tsx:47 |
| botão ou clique | BotaoFechar: [onClick={onClose}] | EstruturaHistoricoTela.tsx:48 | sempre | EstruturaHistoricoTela.tsx:47 |
| aba ou filtro | Chips {[{ id: 'veiculo', rotulo: veiculoNome \|\| 'Este veículo' }, { id: 'todos', rotulo: 'Todos os veículos… | EstruturaHistoricoTela.tsx:53 | veiculoId | EstruturaHistoricoTela.tsx:53 |
| campo | input "Procurar por pessoa, item, código, regra…" | EstruturaHistoricoTela.tsx:54 | sempre | EstruturaHistoricoTela.tsx:54 |
| aviso ou selo | Não foi possível ler o histórico ( ). Isto NÃO quer dizer que nada mudou. | EstruturaHistoricoTela.tsx:57 | erro | EstruturaHistoricoTela.tsx:57 |
| botão ou clique | Botao: Tentar de novo [onClick={() => setTentativa(t => t + 1)}] | EstruturaHistoricoTela.tsx:57 | erro | EstruturaHistoricoTela.tsx:57 |
| coluna | Quando | EstruturaHistoricoTela.tsx:65 | NÃO (!linhas) E mostradas.length > 0 | EstruturaHistoricoTela.tsx:65 |
| coluna | Quem | EstruturaHistoricoTela.tsx:65 | NÃO (!linhas) E mostradas.length > 0 | EstruturaHistoricoTela.tsx:65 |
| coluna | O quê | EstruturaHistoricoTela.tsx:65 | NÃO (!linhas) E mostradas.length > 0 | EstruturaHistoricoTela.tsx:65 |
| coluna | Mudança | EstruturaHistoricoTela.tsx:65 | NÃO (!linhas) E mostradas.length > 0 | EstruturaHistoricoTela.tsx:65 |
| aviso ou selo | <Selo familia={FAMILIA_DA_ACAO[m.acao]} ponto={false}> | EstruturaHistoricoTela.tsx:70 | NÃO (!linhas) E mostradas.length > 0 | EstruturaHistoricoTela.tsx:70 |
| botão ou clique | Botao: Ver mais antigas [onClick={() => setPagina(p => p + 1)}] | EstruturaHistoricoTela.tsx:85 | haMais | EstruturaHistoricoTela.tsx:47 |
| botão ou clique | Botao: Fechar [onClick={onClose}] | EstruturaHistoricoTela.tsx:86 | sempre | EstruturaHistoricoTela.tsx:48 |

