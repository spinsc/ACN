# Inventário: etapa 9, fatia 4 (Estruturas)

**Só desta tela:** `ConfigEstruturaTela.tsx`, `ConfigEstruturaPecas.tsx`, `EstruturaHistoricoTela.tsx`, `estruturas.css` (novo; o estilo dela saiu do `design.css`); `EngenhariaTab.tsx` perdeu a marca de "aba antiga".
**Compartilhados que ela edita:** `design.css` (só as regras `acn-cet-*`, que nenhuma outra tela usa).
**Telas em que aparece:** Engenharia › Estruturas e Admin › Estruturas (o resto do Admin segue no visual antigo).

Feito sobre `origin/main` fe793668.

O que mudou de lugar: os quatro quadros empilhados viraram quatro partes, com botões em cima (**Item vendido**, **Perguntas da OP**, **Regras do veículo** e **Cobertura e simulador**). O veículo continua escolhido uma vez só, no alto, e vale para todas. As quatro partes ficam montadas: trocar de parte não perde o que está digitado. Nas Regras, a lista fica à esquerda e o formulário à direita. "Criar regra", "Abrir o item" e os atalhos levam sozinhos à parte certa. O × e o "tira" deixaram de ser vermelhos, porque não são alerta.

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
| campo | SelectBusca "Procure o item (nome ou código)" | ConfigEstruturaTela.tsx:253 | sempre | ConfigEstruturaTela.tsx:270 |
| aviso ou selo | Não foi possível conferir onde este item é usado ( ). | ConfigEstruturaTela.tsx:256 | itemId && usoDoItem E usoDoItem.falha | ConfigEstruturaTela.tsx:273 |
| aviso ou selo | Não foi possível ler as regras ou as perguntas ( ): sem elas a cobertura não é confiável. | ConfigEstruturaTela.tsx:303 | veiculoId E falhaCobertura | ConfigEstruturaTela.tsx:316 |
| mensagem | 'Marque o que copiar.' | ConfigEstruturaTela.tsx:343 | se !marcas.perguntas && !marcas.materiais && !marcas.regras | ConfigEstruturaTela.tsx:355 |
| mensagem | 'Escolha o veículo acima, ou copie para todos os veículos.' | ConfigEstruturaTela.tsx:344 | se escopo === 'veiculo' && !veiculoId | ConfigEstruturaTela.tsx:349 |
| pergunta | `Copiar para "${nome(itemId)}" o que há em "${nome(origem)}": ${partes}?\n\nA cópia se soma ao que este item … | ConfigEstruturaTela.tsx:350 | sempre | ConfigEstruturaTela.tsx:362 |
| mensagem | 'A cópia falhou e nada foi copiado (a cópia é tudo ou nada): ' + r.erro | ConfigEstruturaTela.tsx:355 | se r.erro | ConfigEstruturaTela.tsx:367 |
| mensagem | `Copiado: ${r.perguntas} pergunta(s) com ${r.respostas} resposta(s), ${r.materiais} linha(s) de material e ${… | ConfigEstruturaTela.tsx:365 | sempre | ConfigEstruturaTela.tsx:377 |
| campo | SelectBusca "Item de origem (nome ou código)" | ConfigEstruturaTela.tsx:372 | sempre | ConfigEstruturaTela.tsx:384 |
| campo | input | ConfigEstruturaTela.tsx:376 | origem && resumo | ConfigEstruturaTela.tsx:388 |
| campo | input | ConfigEstruturaTela.tsx:377 | origem && resumo | ConfigEstruturaTela.tsx:389 |
| campo | input | ConfigEstruturaTela.tsx:378 | origem && resumo | ConfigEstruturaTela.tsx:390 |
| campo | select "Veículos do material e das regras" | ConfigEstruturaTela.tsx:379 | origem && resumo | ConfigEstruturaTela.tsx:391 |
| botão ou clique | Botao: Copiando… Copiar para este item [onClick={copiar}] | ConfigEstruturaTela.tsx:383 | origem && resumo E disabled={ocupado} | ConfigEstruturaTela.tsx:395 |
| link e endereço | irParaForm() | ConfigEstruturaTela.tsx:419 | sempre | ConfigEstruturaTela.tsx:438 |
| link e endereço | irParaForm() | ConfigEstruturaTela.tsx:464 | sempre | ConfigEstruturaTela.tsx:480 |
| pergunta | 'Este veículo já tem uma regra com exatamente estas condições. Criar outra assim mesmo? O material das duas s… | ConfigEstruturaTela.tsx:475 | regras.some((r) => r.id !== editando?.id && assinatura(r.condicoes) === assinatura(condicoes)) | ConfigEstruturaTela.tsx:491 |
| mensagem | 'Não foi possível gravar a regra: ' + (error?.message \|\| 'sem resposta do banco') + '\n\nNada foi gravado' … | ConfigEstruturaTela.tsx:486 | se error \|\| !novaId | ConfigEstruturaTela.tsx:502 |
| pergunta | `Apagar a regra "${r.nome \|\| 'sem nome'}" deste veículo?\n\nAs OPs já criadas não mudam; as próximas deixam… | ConfigEstruturaTela.tsx:510 | sempre | ConfigEstruturaTela.tsx:526 |
| mensagem | 'Não foi possível apagar a regra: ' + error.message | ConfigEstruturaTela.tsx:512 | se error | ConfigEstruturaTela.tsx:528 |
| mensagem | 'Escolha um veículo diferente.' | ConfigEstruturaTela.tsx:524 | se origemId === veiculo.id | ConfigEstruturaTela.tsx:540 |
| mensagem | 'Não foi possível ler as regras de origem: ' + (e?.message \|\| e) | ConfigEstruturaTela.tsx:527 | sempre | ConfigEstruturaTela.tsx:543 |
| mensagem | 'Esse veículo não tem regras para copiar.' | ConfigEstruturaTela.tsx:528 | se !qtd | ConfigEstruturaTela.tsx:544 |
| pergunta | `Copiar ${qtd} regra(s) de "${origem?.nome \|\| 'outro veículo'}" para "${veiculo.nome \|\| 'este veículo'}"?… | ConfigEstruturaTela.tsx:529 | sempre | ConfigEstruturaTela.tsx:545 |
| mensagem | `Não foi possível copiar as regras: ${r.erro}\n\nNada foi copiado (a cópia é tudo ou nada); tente de novo.` | ConfigEstruturaTela.tsx:534 | se r.erro | ConfigEstruturaTela.tsx:550 |
| aviso ou selo | <Faixa tom="erro"> | ConfigEstruturaTela.tsx:556 | falha | ConfigEstruturaTela.tsx:569 |
| aviso ou selo | em edição | ConfigEstruturaTela.tsx:568 | veiculo.id E editando?.id === r.id | ConfigEstruturaTela.tsx:582 |
| botão ou clique | Botao: {`Editar a regra ${r.nome \|\| 'sem nome'}`} [onClick={() => carregarNoForm(r, true)}] | ConfigEstruturaTela.tsx:571 | veiculo.id E pode | ConfigEstruturaTela.tsx:585 |
| botão ou clique | Botao: {`Duplicar a regra ${r.nome \|\| 'sem nome'}`} [onClick={() => carregarNoForm(r, false)}] | ConfigEstruturaTela.tsx:572 | veiculo.id E pode | ConfigEstruturaTela.tsx:586 |
| botão ou clique | Botao: {`Apagar a regra ${r.nome \|\| 'sem nome'}`} [onClick={() => apagar(r)}] | ConfigEstruturaTela.tsx:573 | veiculo.id E pode | ConfigEstruturaTela.tsx:587 |
| aviso ou selo | Não foi possível ler o material por item deste veículo ( ). | ConfigEstruturaTela.tsx:586 | veiculo.id E matPorItem?.falha | ConfigEstruturaTela.tsx:600 |
| botão ou clique | Botao: Abrir o item [onClick={() => aoAbrirItem(m.item_id)}] | ConfigEstruturaTela.tsx:591 | veiculo.id | ConfigEstruturaTela.tsx:605 |
| campo | input "Nome (opcional). Ex.: Chicote principal — caracterizado, bateria frontal" | ConfigEstruturaTela.tsx:600 | veiculo.id E pode | ConfigEstruturaTela.tsx:615 |
| botão ou clique | Botao: "Tirar esta condição" [onClick={() => setCondicoes(l => l.filter((_, j) => j !== i))}] | ConfigEstruturaTela.tsx:606 | veiculo.id E pode | ConfigEstruturaTela.tsx:621 |
| campo | select "Tipo de condição" | ConfigEstruturaTela.tsx:610 | veiculo.id E pode | ConfigEstruturaTela.tsx:625 |
| campo | select "Resposta" | ConfigEstruturaTela.tsx:616 | veiculo.id E pode E cond.tipo === 'resposta' | ConfigEstruturaTela.tsx:631 |
| campo | SelectBusca "Item vendido" | ConfigEstruturaTela.tsx:622 | veiculo.id E pode E cond.tipo === 'item' | ConfigEstruturaTela.tsx:637 |
| campo | select "Pergunta de quantidade" | ConfigEstruturaTela.tsx:625 | veiculo.id E pode E cond.tipo === 'quantidade' | ConfigEstruturaTela.tsx:640 |
| campo | input "Nº" | ConfigEstruturaTela.tsx:631 | veiculo.id E pode E cond.tipo === 'quantidade' | ConfigEstruturaTela.tsx:646 |
| botão ou clique | Botao: Adicionar condição [onClick={adicionarCondicao}] | ConfigEstruturaTela.tsx:633 | veiculo.id E pode | ConfigEstruturaTela.tsx:648 |
| botão ou clique | Botao: "Tirar este material" [onClick={() => setSaidas(l => l.filter((_, j) => j !== i))}] | ConfigEstruturaTela.tsx:641 | veiculo.id E pode | ConfigEstruturaTela.tsx:656 |
| campo | SelectBusca "Material (chicote, suporte…)" | ConfigEstruturaTela.tsx:645 | veiculo.id E pode | ConfigEstruturaTela.tsx:660 |
| campo | input "Qtd" | ConfigEstruturaTela.tsx:646 | veiculo.id E pode | ConfigEstruturaTela.tsx:661 |
| campo | select "Ação" | ConfigEstruturaTela.tsx:647 | veiculo.id E pode | ConfigEstruturaTela.tsx:662 |
| botão ou clique | Botao: Adicionar material [onClick={adicionarSaida}] | ConfigEstruturaTela.tsx:652 | veiculo.id E pode | ConfigEstruturaTela.tsx:667 |
| aviso ou selo | <Faixa tom="erro"> | ConfigEstruturaTela.tsx:661 | veiculo.id E pode E erroForm | ConfigEstruturaTela.tsx:678 |
| botão ou clique | Botao: Gravando… Salvar alterações Salvar regra [onClick={salvar}] | ConfigEstruturaTela.tsx:663 | veiculo.id E pode E disabled={ocupado} | ConfigEstruturaTela.tsx:678 |
| botão ou clique | Botao: Cancelar edição Limpar [onClick={limpar}] | ConfigEstruturaTela.tsx:664 | veiculo.id E pode E (editando \|\| condicoes.length > 0 \|\| saidas.length > 0 \|\| nome) E disabled={ocupado} | ConfigEstruturaTela.tsx:679 |
| campo | SelectVeiculo "Veículo de origem" | ConfigEstruturaTela.tsx:670 | veiculo.id E pode | ConfigEstruturaTela.tsx:685 |
| pergunta | opcaoPaiId ? 'Pergunta que só aparece depois desta resposta:' : tipo === 'quantidade' ? 'Qual quantidade o ve… | ConfigEstruturaTela.tsx:723 | sempre | ConfigEstruturaTela.tsx:738 |
| mensagem | 'Não foi possível criar: ' + error.message | ConfigEstruturaTela.tsx:733 | se error | ConfigEstruturaTela.tsx:747 |
| pergunta | 'Resposta possível:\n\nEx.: "Tem, hack alto"' | ConfigEstruturaTela.tsx:744 | sempre | ConfigEstruturaTela.tsx:758 |
| mensagem | 'Não foi possível criar a resposta: ' + error.message | ConfigEstruturaTela.tsx:747 | se error | ConfigEstruturaTela.tsx:761 |
| mensagem | `Não foi possível conferir onde ${oque} é usada (${e?.message \|\| e}). Nada foi apagado.` | ConfigEstruturaTela.tsx:765 | sempre | ConfigEstruturaTela.tsx:779 |
| mensagem | `Não dá para apagar ${oque}: ela é usada por ${leva.regras} condição(ões) de regra de chicote/suporte de algu… | ConfigEstruturaTela.tsx:767 | se leva.regras > 0 | ConfigEstruturaTela.tsx:781 |
| pergunta | `Apagar ${oque}?` + (partes ? `\n\nIsto também apaga: ${partes}.` : '') | ConfigEstruturaTela.tsx:772 | sempre | ConfigEstruturaTela.tsx:786 |
| mensagem | error.code === '23503' ? 'Não dá para apagar: esta pergunta ou resposta é usada por uma regra de chicote/supo… | ConfigEstruturaTela.tsx:775 | se error | ConfigEstruturaTela.tsx:791 |
| botão ou clique | Botao: abrir todas [onClick={() => setAbertas(new Set(perguntas.map((p) => p.id)))}] | ConfigEstruturaTela.tsx:841 | perguntas.length > 3 | ConfigEstruturaTela.tsx:855 |
| botão ou clique | Botao: recolher todas [onClick={() => setAbertas(new Set())}] | ConfigEstruturaTela.tsx:842 | perguntas.length > 3 | ConfigEstruturaTela.tsx:856 |
| botão ou clique | Botao: {`${aberta ? 'Recolher' : 'Abrir'} a pergunta "${p.texto}"`} [onClick={() => alternar(p.id)}] | ConfigEstruturaTela.tsx:851 | sempre | ConfigEstruturaTela.tsx:865 |
| botão ou clique | span: quantidade resposta numérica só com: e com algum de itens (ex.: slimled) e com algum de itens (ex.: par… | ConfigEstruturaTela.tsx:853 | sempre | ConfigEstruturaTela.tsx:866 |
| aviso ou selo | resposta numérica | ConfigEstruturaTela.tsx:855 | p.tipo === 'quantidade' | ConfigEstruturaTela.tsx:869 |
| aviso ou selo | só com: | ConfigEstruturaTela.tsx:856 | (p.quando_itens \|\| []).length > 0 | ConfigEstruturaTela.tsx:870 |
| aviso ou selo | e com algum de itens (ex.: slimled) | ConfigEstruturaTela.tsx:857 | (p.quando_algum_item \|\| []).length > 0 | ConfigEstruturaTela.tsx:870 |
| aviso ou selo | e com algum de itens (ex.: parachoque de impulsão) | ConfigEstruturaTela.tsx:858 | (p.quando_tambem_algum_item \|\| []).length > 0 | ConfigEstruturaTela.tsx:870 |
| aviso ou selo | só em: | ConfigEstruturaTela.tsx:859 | (p.quando_veiculo_tipo \|\| []).length > 0 | ConfigEstruturaTela.tsx:870 |
| aviso ou selo | sem respostas — não faz nada ainda | ConfigEstruturaTela.tsx:860 | p.tipo !== 'quantidade' && !opcoes.length | ConfigEstruturaTela.tsx:869 |
| botão ou clique | Botao: aparece só com… [onClick={() => setEditor((e) => (e?.tipo === 'cond' && e.id === p.i…] | ConfigEstruturaTela.tsx:864 | pode | ConfigEstruturaTela.tsx:878 |
| botão ou clique | Botao: só para… [onClick={() => setEditor((e) => (e?.tipo === 'veic' && e.id === p.i…] | ConfigEstruturaTela.tsx:867 | pode E !daOp | ConfigEstruturaTela.tsx:878 |
| botão ou clique | Botao: resposta [onClick={() => addOpcao(p.id, opcoes.length)}] | ConfigEstruturaTela.tsx:871 | pode E p.tipo !== 'quantidade' | ConfigEstruturaTela.tsx:881 |
| botão ou clique | Botao: {`Apagar a pergunta "${p.texto}"`} [onClick={() => apagarPergunta(p)}] | ConfigEstruturaTela.tsx:874 | pode | ConfigEstruturaTela.tsx:888 |
| aviso ou selo | ` · ${textoUso(usosDaResposta(uso, o.id))}` | ConfigEstruturaTela.tsx:894 | !aberta && opcoes.length > 0 | ConfigEstruturaTela.tsx:908 |
| aviso ou selo | <Selo familia={uso.regrasPorPergunta.get(String(p.id)) ? 'info' : 'atencao'} ponto={false}> | ConfigEstruturaTela.tsx:903 | !aberta && p.tipo === 'quantidade' && uso | ConfigEstruturaTela.tsx:917 |
| aviso ou selo | automática com item(ns) | ConfigEstruturaTela.tsx:918 | aberta E (o.auto_quando_itens \|\| []).length > 0 | ConfigEstruturaTela.tsx:932 |
| aviso ou selo | <Selo familia={usosDaResposta(uso, o.id) ? 'info' : 'atencao'} ponto={false}> | ConfigEstruturaTela.tsx:922 | aberta E uso | ConfigEstruturaTela.tsx:932 |
| botão ou clique | Botao: automática se… [onClick={() => setEditor((e) => (e?.tipo === 'auto' && e.id === o.i…] | ConfigEstruturaTela.tsx:926 | aberta E pode | ConfigEstruturaTela.tsx:940 |
| botão ou clique | Botao: pergunta [onClick={() => addPergunta(o.id)}] | ConfigEstruturaTela.tsx:929 | aberta E pode E !temFilha(o.id) | ConfigEstruturaTela.tsx:940 |
| botão ou clique | Botao: {`Apagar a resposta "${o.rotulo}"`} [onClick={() => apagarOpcao(o)}] | ConfigEstruturaTela.tsx:932 | aberta E pode | ConfigEstruturaTela.tsx:946 |
| botão ou clique | Botao: pergunta [onClick={() => addPergunta(null)}] | ConfigEstruturaTela.tsx:949 | pode | ConfigEstruturaTela.tsx:963 |
| botão ou clique | Botao: pergunta de quantidade [onClick={() => addPergunta(null, 'quantidade')}] | ConfigEstruturaTela.tsx:952 | pode | ConfigEstruturaTela.tsx:966 |
| mensagem | 'Escolha o material.' | ConfigEstruturaTela.tsx:968 | se !novo.material_item_id | ConfigEstruturaTela.tsx:982 |
| mensagem | 'Não foi possível adicionar: ' + error.message | ConfigEstruturaTela.tsx:979 | se error | ConfigEstruturaTela.tsx:993 |
| pergunta | 'Apagar esta linha de material?' | ConfigEstruturaTela.tsx:991 | sempre | ConfigEstruturaTela.tsx:1005 |
| mensagem | 'Não foi possível apagar: ' + error.message | ConfigEstruturaTela.tsx:994 | se error | ConfigEstruturaTela.tsx:1008 |
| aviso ou selo | estoque | ConfigEstruturaTela.tsx:1024 | m.material?.controla_estoque | ConfigEstruturaTela.tsx:1038 |
| botão ou clique | Botao: "Apagar esta linha de material" [onClick={() => apagar(m.id)}] | ConfigEstruturaTela.tsx:1027 | pode | ConfigEstruturaTela.tsx:1041 |
| campo | SelectBusca "Material" | ConfigEstruturaTela.tsx:1058 | pode | ConfigEstruturaTela.tsx:1073 |
| campo | input "Qtd" | ConfigEstruturaTela.tsx:1060 | pode | ConfigEstruturaTela.tsx:1074 |
| campo | select {novo.acao} | ConfigEstruturaTela.tsx:1062 | pode | ConfigEstruturaTela.tsx:1076 |
| campo | select {novo.opcao_id} | ConfigEstruturaTela.tsx:1066 | pode | ConfigEstruturaTela.tsx:1080 |
| campo | select {novo.multiplicar_pergunta_id} | ConfigEstruturaTela.tsx:1073 | pode E perguntasDeQuantidade.length > 0 | ConfigEstruturaTela.tsx:1087 |
| botão ou clique | Botao: Adicionar [onClick={add}] | ConfigEstruturaTela.tsx:1078 | pode | ConfigEstruturaTela.tsx:1092 |

## src/ConfigEstruturaPecas.tsx (28)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| aviso ou selo | <Selo familia="info" ponto={false}> | ConfigEstruturaPecas.tsx:39 | (ids \|\| []).length > 0 | ConfigEstruturaPecas.tsx:38 |
| botão ou clique | Botao: {`Tirar ${rotuloDoItem(itens, id)}`} [onClick={() => aoMudar(ids!.filter((x) => x !== id))}] | ConfigEstruturaPecas.tsx:41 | (ids \|\| []).length > 0 E !somenteLeitura | ConfigEstruturaPecas.tsx:40 |
| campo | SelectBusca {placeholder} | ConfigEstruturaPecas.tsx:49 | !somenteLeitura | ConfigEstruturaPecas.tsx:49 |
| aviso ou selo | <Faixa tom="erro"> | ConfigEstruturaPecas.tsx:76 | erro | ConfigEstruturaPecas.tsx:77 |
| botão ou clique | Botao: Gravando… Salvar Salvar sem itens (apaga a condição) [onClick={salvar}] | ConfigEstruturaPecas.tsx:78 | disabled={ocupado} | ConfigEstruturaPecas.tsx:77 |
| botão ou clique | Botao: Cancelar [onClick={aoCancelar}] | ConfigEstruturaPecas.tsx:79 | disabled={ocupado} | ConfigEstruturaPecas.tsx:78 |
| botão ou clique | Botao: [onClick={() => alternar(t.chave)}] | ConfigEstruturaPecas.tsx:116 | sempre | ConfigEstruturaPecas.tsx:115 |
| aviso ou selo | <Faixa tom="erro"> | ConfigEstruturaPecas.tsx:120 | erro | ConfigEstruturaPecas.tsx:121 |
| botão ou clique | Botao: Gravando… Salvar Salvar sem tipo (vale em qualquer veículo) [onClick={salvar}] | ConfigEstruturaPecas.tsx:122 | disabled={ocupado} | ConfigEstruturaPecas.tsx:121 |
| botão ou clique | Botao: Cancelar [onClick={aoCancelar}] | ConfigEstruturaPecas.tsx:123 | disabled={ocupado} | ConfigEstruturaPecas.tsx:122 |
| aviso ou selo | <Selo familia="info" ponto={false}> | ConfigEstruturaPecas.tsx:138 | sempre | ConfigEstruturaPecas.tsx:137 |
| aviso ou selo | remover tira usa · | ConfigEstruturaPecas.tsx:144 | sempre | ConfigEstruturaPecas.tsx:144 |
| aviso ou selo | Uma pergunta da OP `${perguntasDaOp.length} perguntas da OP` que nenhuma regra deste veículo usa — a OP mostr… | ConfigEstruturaPecas.tsx:168 | perguntasDaOp.length > 0 | ConfigEstruturaPecas.tsx:167 |
| aviso ou selo | São combinações de respostas — muitas para listar. Use o simulador abaixo para conferir uma de cada vez. | ConfigEstruturaPecas.tsx:182 | truncado | ConfigEstruturaPecas.tsx:182 |
| aviso ou selo | Todas as combinações têm regra | ConfigEstruturaPecas.tsx:187 | eixos.length > 0 && !truncado E faltando === 0 | ConfigEstruturaPecas.tsx:186 |
| aviso ou selo | de combinações sem regra (a definir) | ConfigEstruturaPecas.tsx:188 | eixos.length > 0 && !truncado E NÃO (faltando === 0) | ConfigEstruturaPecas.tsx:187 |
| aviso ou selo | 1 regra `${l.aplicadas.length} regras (o material soma)` | ConfigEstruturaPecas.tsx:200 | eixos.length > 0 && !truncado E l.estado === 'ok' | ConfigEstruturaPecas.tsx:199 |
| aviso ou selo | a definir | ConfigEstruturaPecas.tsx:201 | eixos.length > 0 && !truncado E NÃO (l.estado === 'ok') | ConfigEstruturaPecas.tsx:200 |
| botão ou clique | Botao: Simular [onClick={() => aoSimular(l.respostas)}] | ConfigEstruturaPecas.tsx:204 | eixos.length > 0 && !truncado | ConfigEstruturaPecas.tsx:203 |
| botão ou clique | Botao: Criar regra [onClick={() => aoCriarRegra(l.respostas, eixos)}] | ConfigEstruturaPecas.tsx:206 | eixos.length > 0 && !truncado E pode && l.estado === 'definir' | ConfigEstruturaPecas.tsx:205 |
| aviso ou selo | O Conjunto Elétrico não foi encontrado no cadastro: sem ele a estrutura não se aplica a nenhuma venda. | ConfigEstruturaPecas.tsx:261 | se !conjunto && (itens \|\| []).length | ConfigEstruturaPecas.tsx:260 |
| aviso ou selo | Não foi possível montar a simulação ( ). | ConfigEstruturaPecas.tsx:270 | erro | ConfigEstruturaPecas.tsx:269 |
| aviso ou selo | A estrutura não se aplica a esta simulação (sem Conjunto Elétrico ou sem veículo). | ConfigEstruturaPecas.tsx:272 | base && !base.aplicavel && !erro | ConfigEstruturaPecas.tsx:274 |
| campo | input "Nº" | ConfigEstruturaPecas.tsx:283 | calc E ehQuantidade(p) | ConfigEstruturaPecas.tsx:282 |
| campo | select {p.texto} | ConfigEstruturaPecas.tsx:285 | calc E NÃO (ehQuantidade(p)) E disabled={ehAuto} | ConfigEstruturaPecas.tsx:284 |
| aviso ou selo | automática | ConfigEstruturaPecas.tsx:289 | calc E ehAuto | ConfigEstruturaPecas.tsx:288 |
| aviso ou selo | Chicote/suporte a definir: `${s.texto} → ${s.resposta}` ; . | ConfigEstruturaPecas.tsx:306 | calc E calc.doRegras.semRegra.length > 0 | ConfigEstruturaPecas.tsx:305 |
| aviso ou selo | Sem material cadastrado neste veículo: ; . | ConfigEstruturaPecas.tsx:311 | calc E (base!.semEstrutura \|\| []).length > 0 | ConfigEstruturaPecas.tsx:310 |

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

