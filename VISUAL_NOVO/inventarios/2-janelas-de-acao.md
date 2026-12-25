# Inventário: etapa 2, fatia 3 (as janelas de ação da OP)

Feito sobre `origin/main` fa6c52e2. Linhas da versão no ar.

**Só desta fatia:** `OplEdicao.tsx` (edição completa, em lote e do Comercial), `CopiarOpModal.tsx`, `TrocarFluxoModal.tsx`, `LiberarFiscalModal.tsx`, `SaidaConjuntaTela.tsx` (a janela e a faixa da OP; o quadro da Logística fica para a etapa 12), `OplAcompModal.tsx`, `OplAnexosWidget.tsx` (a janela; os dois botões miúdos das listas ficam para a etapa 15), `OpPendencias.tsx` (só CSS).
**Mostradas dentro dela, com o código como está** (ganham o visual pelo CSS `.acn-vn`): `EscopoDaEdicao.tsx`, `FluxoMistoTela.tsx` (`FluxoDoGrupo`), `FreteCobradoTela.tsx` (a figurinha ganhou uma classe, para sumir só aqui), `EscolhaDeEmpresa.tsx`, `VeiculoCadastro.tsx` (`VeiculoDaOp`), `ClienteUtils.tsx`, `CampoCep.tsx`, `FiscalProntidaoTela.tsx`, `PerguntasDaOpComercial.tsx`, `MudancaDeVendaTela.tsx`, `SeriaisDaOp.tsx`.
**Onde aparecem:** menu e botões da janela da OP; CRM › OPs em aberto (editar, lote, notas, arquivos, liberar); Compras, SAC e Adaptação (andamento); PCP › Configurar OP e Adaptação (arquivos).
**Ficam para a próxima fatia:** histórico de movimentações e demandas do setor (`AcnTabShared.tsx`, ocupado por outra sessão).

## O que o rascunho automático não mostra ou mudou de forma

| função | arquivo:linha | condição | destino novo |
|---|---|---|---|
| A edição completa abre por cima da janela da OP (camada 2200) | OplEdicao.tsx:280 | `editando` (AcnTabShared); permissão `podeEditarOplCompleta` | OplEdicao.tsx:297 |
| A edição em lote abre por cima (2200) | OplEdicao.tsx:370 | `editandoLote`; no CRM, `editarLoteOpls` | OplEdicao.tsx:372 |
| A edição do Comercial (camada 2100) | OplEdicao.tsx:663 | CRM, menu ⋯ › Editar a OP | OplEdicao.tsx:662 |
| Alterar nº | OplEdicao.tsx:668 | `onAlterarNumero` | OplEdicao.tsx:665 |
| Salvar alterações (Comercial) | OplEdicao.tsx:728 | `disabled={salvando}` | OplEdicao.tsx:669 |
| Clicar no fundo fecha; não fecha enquanto grava (copiar, trocar, saída) | CopiarOpModal.tsx:91, TrocarFluxoModal.tsx:101, SaidaConjuntaTela.tsx:187 | `!salvando` | o X do cabeçalho (`onFechar={salvando ? undefined : onClose}`), por onde o clicar fora fecha |
| Liberar ao Fiscal: fechar pergunta se há correção não salva | LiberarFiscalModal.tsx:227 | `!salvando`; `algumaMudanca` | LiberarFiscalModal.tsx:229 (`fechar`) |
| Texto que explica a conferência | LiberarFiscalModal.tsx:233 | sempre | subtítulo da janela |
| Fechar no cabeçalho da saída conjunta | SaidaConjuntaTela.tsx:191 | sempre | SaidaConjuntaTela.tsx:190; agora some enquanto grava, como o Fechar do rodapé |
| Marcar OPs na saída conjunta não faz o clicar fora perguntar | SaidaConjuntaTela.tsx:188 | `data-acn-imediato` | SaidaConjuntaTela.tsx:190 (`caixa`) |
| Andamento: janela, quantos registros, OP e setor | OplAcompModal.tsx:176 | sempre | OplAcompModal.tsx:179 |
| Arquivos: fechar no fundo, no X e no rodapé (camada 2000) | OplAnexosWidget.tsx:140, 233 | sempre | OplAnexosWidget.tsx:146 |
| Arquivos: arrastar e soltar em qualquer ponto da janela; recusa o tipo errado; não mistura com envio andando | OplAnexosWidget.tsx:142 | `temArquivos(e)`; `uploading` | OplAnexosWidget.tsx:146 (`caixa`) |
| Quantos arquivos (rodapé) | OplAnexosWidget.tsx:232 | sempre | selo no cabeçalho; some se não leu |
| Checklist das pendências (OpPendencias.tsx) | OpPendencias.tsx:102 | em todas as telas que o usam | o mesmo código; só ganha o visual dentro de `.acn-vn` |
| Celular: a tabela da cópia e a da saída conjunta viram cartões; janela ocupa a tela | TabelaCartoes.ts | toque até 639 px | igual |

## Acréscimos

- Andamento e Arquivos: leitura recusada diz que não leu, com Tentar de novo; antes aparecia "nenhum". A consulta é a mesma; só o erro passou a ser lido.
- Arquivos aberto pela lista do CRM sai direto na página: dentro da coluna Ações, fixa, as outras linhas ficavam por cima da janela.
- As janelas de edição ganharam o X no cabeçalho.

## OplEdicao.tsx (50)

| tipo | função | linha | condição | destino novo |
|---|---|---|---|---|
| campo | CampoCep | 140 | se c.tipo === 'cep' | OplEdicao.tsx:157 |
| campo | CampoTelefone | 141 | se c.tipo === 'telefone' | OplEdicao.tsx:158 |
| campo | select {c.rotulo} | 148 | se c.tipo === 'select' | OplEdicao.tsx:165 |
| campo | textarea {c.rotulo} | 154 | se c.tipo === 'textarea' | OplEdicao.tsx:171 |
| campo | input "Ex.: 30" | 155 | se c.tipo === 'dias' | OplEdicao.tsx:172 |
| campo | CampoMoeda {c.rotulo} | 156 | se c.tipo === 'moeda' | OplEdicao.tsx:173 |
| campo | input {c.rotulo} | 158 | sempre | OplEdicao.tsx:175 |
| mensagem | 'Nenhum campo foi alterado.' | 221 | se !alterados.length | OplEdicao.tsx:238 |
| mensagem | 'Informe o motivo da alteração.' | 222 | se !motivo.trim() | OplEdicao.tsx:239 |
| pergunta | `Aplicar também nas outras ${tamanhoDoLote! - 1} unidades do lote?\n\n${camposLote.map(k => `• ${rotulo(k)}`)… | 231 | se noLote && camposLote.length | OplEdicao.tsx:248 |
| mensagem | recusa | 236 | se 'fluxo_entrega' in mudadosOp E se recusa | OplEdicao.tsx:253 |
| mensagem | a | 242 | sempre | OplEdicao.tsx:259 |
| mensagem | 'Não foi possível salvar:\n' + falhas.join('\n') | 243 | se falhas.length | OplEdicao.tsx:260 |
| mensagem | 'Salvo só nesta unidade: os campos alterados (chassi, placa, veículo, status ou NF) são de cada carro e não v… | 246 | se noLote E se !camposLote.length | OplEdicao.tsx:263 |
| mensagem | textoDoResultadoLote(r, r.erroLeitura ? 0 : (r.atualizadas.length + r.iguais + r.puladas.length + r.falhas.le… | 251 | se noLote | OplEdicao.tsx:268 |
| mensagem | 'O fluxo "Somente serviço de terceiro" foi trocado só nesta unidade: ele muda a etapa da OP e pede os serviço… | 253 | se noLote E se trocaDeTerceiros | OplEdicao.tsx:270 |
| mensagem | recados.join(' ') | 257 | se recados.length | OplEdicao.tsx:274 |
| mensagem | 'As alterações foram salvas, mas não foi possível reler a OP: a tela pode mostrar dados de antes. Atualize a … | 262 | se erroReleitura \|\| !dadosSalvos | OplEdicao.tsx:279 |
| mensagem | 'As alterações foram salvas, mas não foi possível reler os valores em R$ da OP: a tela mostra os valores de a… | 268 | se comValor.erro | OplEdicao.tsx:285 |
| mensagem | 'Não foi possível salvar: ' + explicarErroDoBanco(e) | 274 | sempre | OplEdicao.tsx:291 |
| campo | input "Ex.: correção do prazo combinado com o cliente" | 312 | sempre | OplEdicao.tsx:303 |
| botão ou clique | Botao: Salvando... Salvar alterações [onClick={salvar}] | 315 | disabled={salvando} | OplEdicao.tsx:306 |
| botão ou clique | Botao: Cancelar [onClick={onClose}] | 318 | disabled={salvando} | OplEdicao.tsx:307 |
| mensagem | 'Informe o motivo da alteração.' | 338 | se !motivo.trim() | OplEdicao.tsx:340 |
| pergunta | `Deixar "${c.rotulo}" em branco nas ${ops.length} OPs?` | 341 | novo == null | OplEdicao.tsx:343 |
| mensagem | `Nada foi alterado.\n${recusas.slice(0, 3).join('\n')}` | 349 | se c.campo === 'fluxo_entrega' E se recusas.length | OplEdicao.tsx:351 |
| mensagem | a | 352 | sempre | OplEdicao.tsx:354 |
| mensagem | recados.join(' ') | 356 | se mudaram.length E se recados.length | OplEdicao.tsx:358 |
| mensagem | 'Algumas OPs não foram alteradas:\n' + falhas.join('\n') | 358 | se falhas.length | OplEdicao.tsx:360 |
| mensagem | 'Não foi possível salvar: ' + explicarErroDoBanco(e) | 363 | sempre | OplEdicao.tsx:365 |
| campo | select "Campo a alterar" | 377 | sempre | OplEdicao.tsx:382 |
| campo | input "Ex.: cliente adiou a entrega de todo o lote" | 394 | sempre | OplEdicao.tsx:399 |
| botão ou clique | Botao: Aplicando... `Aplicar em ${ops.length - iguais} OP${ops.length - iguais === 1 ? '' : 's'}` [onClick={s… | 397 | disabled={salvando} | OplEdicao.tsx:374 |
| botão ou clique | Botao: Cancelar [onClick={onClose}] | 400 | disabled={salvando} | OplEdicao.tsx:377 |
| campo | CampoCep | 552 | se c.tipo === 'cep' | OplEdicao.tsx:551 |
| campo | CampoTelefone | 553 | se c.tipo === 'telefone' | OplEdicao.tsx:552 |
| campo | ColaboradorSelect "Selecione..." | 560 | se c.tipo === 'colaborador' | OplEdicao.tsx:559 |
| campo | input | 565 | se c.tipo === 'bool' | OplEdicao.tsx:564 |
| campo | input | 579 | se c.tipo === 'multi' | OplEdicao.tsx:578 |
| campo | select {c.rotulo} | 590 | se c.tipo === 'centro' | OplEdicao.tsx:589 |
| campo | select {c.rotulo} | 604 | se c.tipo === 'select' | OplEdicao.tsx:603 |
| campo | textarea {c.dica} | 612 | se c.tipo === 'textarea' | OplEdicao.tsx:611 |
| campo | input {c.rotulo} | 616 | se c.tipo === 'data' | OplEdicao.tsx:615 |
| campo | input "Ex.: 30" | 619 | se c.tipo === 'dias' | OplEdicao.tsx:618 |
| campo | input {c.rotulo} | 623 | se c.tipo === 'numero' | OplEdicao.tsx:622 |
| campo | CampoMoeda {c.rotulo} | 626 | se c.tipo === 'moeda' | OplEdicao.tsx:625 |
| campo | input "vem do veículo do catálogo" | 629 | se somenteLeitura E readOnly=true | OplEdicao.tsx:628 |
| campo | input {c.dica} | 630 | sempre | OplEdicao.tsx:629 |
| aviso ou selo | <FaixaDoKitFechado op={opl!} currentUser={currentUser} oQue="veículo, modelo, fluxo, quantidade, tipo de proj… | 687 | travado | OplEdicao.tsx:686 |
| botão ou clique | Botao: Cancelar [onClick={onCancelar}] | 727 | disabled={salvando} | OplEdicao.tsx:670 |

## CopiarOpModal.tsx (19)

| tipo | função | linha | condição | destino novo |
|---|---|---|---|---|
| mensagem | `${r.criadas.length === 1 ? 'OP criada' : `${r.criadas.length} OPs criadas`} a partir da OP ${origem.opl}: ${… | 82 | sempre | CopiarOpModal.tsx:84 |
| mensagem | `${r.criadas.length === 1 ? 'A OP foi criada' : 'As OPs foram criadas'} SEM os itens vendidos. Abra ${r.criad… | 83 | se semOsItens | CopiarOpModal.tsx:85 |
| mensagem | `As OPs foram criadas, mas nem tudo foi copiado: ${r.avisos.join('; ')}. Abra cada OP e confira.` | 84 | se r.avisos.length | CopiarOpModal.tsx:86 |
| campo | textarea {'1801\n1802\n1803'} | 103 | sempre | CopiarOpModal.tsx:104 |
| aba ou filtro | Chips {[ { id: 'sim', rotulo: `Copiar os ${itensVendidos} itens vendidos` }, { id: 'nao', rotulo: 'Não copiar… | 113 | perguntaDosItens | CopiarOpModal.tsx:114 |
| aviso ou selo | As cópias entram em "Em Espera PCP" sem itens vendidos, sem lista de material e sem as respostas sobre o carr… | 123 | perguntaDosItens E semOsItens | CopiarOpModal.tsx:124 |
| aba ou filtro | Chips {[ { id: 'mesmo', rotulo: 'Todas no mesmo card da OP de origem' }, { id: 'proprio', rotulo: 'Cada uma n… | 132 | sempre | CopiarOpModal.tsx:133 |
| coluna | Digitado | 147 | linhas.length > 0 | CopiarOpModal.tsx:148 |
| coluna | Número da cópia | 147 | linhas.length > 0 | CopiarOpModal.tsx:148 |
| coluna | Card do CRM | 147 | linhas.length > 0 | CopiarOpModal.tsx:148 |
| coluna | Situação | 147 | linhas.length > 0 | CopiarOpModal.tsx:148 |
| campo | select {`Card do CRM da cópia ${l.numero}`} | 158 | linhas.length > 0 E !l.erro | CopiarOpModal.tsx:159 |
| aviso ou selo | <Faixa tom="erro"> | 175 | erroLista | CopiarOpModal.tsx:176 |
| aviso ou selo | Não foi possível consultar o CRM ( ). Tente de novo, ou troque as cópias para "Mesmo card da OP de origem" ou… | 177 | crmIndisponivel | CopiarOpModal.tsx:178 |
| botão ou clique | Botao: Tentar de novo [onClick={() => setTentativaCards(n => n + 1)}] | 177 | crmIndisponivel | CopiarOpModal.tsx:178 |
| aviso ou selo | Esta cópia vai ficar sem card `Estas ${semCard.length} cópias vão ficar sem card` : , . Se não for isso, troq… | 182 | !crmIndisponivel && semCard.length > 0 | CopiarOpModal.tsx:183 |
| aviso ou selo | <Faixa tom="erro"> | 186 | erro | CopiarOpModal.tsx:187 |
| botão ou clique | Botao: Cancelar [onClick={onClose}] | 198 | disabled={salvando} | CopiarOpModal.tsx:99 |
| botão ou clique | Botao: Criando... `Criar ${linhas.length} cópias` Criar a cópia [onClick={criar}] | 199 | disabled={!pronto \|\| salvando} | CopiarOpModal.tsx:96 |

## TrocarFluxoModal.tsx (12)

| tipo | função | linha | condição | destino novo |
|---|---|---|---|---|
| mensagem | `Fluxo da unidade ${o!.opl} trocado: ${fluxoLabel(atual \|\| null)} → ${fluxoLabel(novoFluxo)}.${r.notificado… | 93 | sempre | TrocarFluxoModal.tsx:95 |
| mensagem | `O fluxo foi trocado, mas houve falha ao registrar no histórico da OP (${r.semHistorico}). Anote a troca no a… | 94 | se r.semHistorico | TrocarFluxoModal.tsx:96 |
| aviso ou selo | <Faixa tom="erro"> | 108 | carga.pronto && carga.erro | TrocarFluxoModal.tsx:109 |
| aviso ou selo | <Faixa tom="erro"> | 115 | o E !bloqueio.pode | TrocarFluxoModal.tsx:116 |
| campo | CampoMoeda "0,00" | 125 | o E bloqueio.pode E volta | TrocarFluxoModal.tsx:126 |
| aviso ou selo | <Faixa tom="erro"> | 132 | o E bloqueio.pode E erroVeiculo | TrocarFluxoModal.tsx:133 |
| aviso ou selo | Vai ficar em branco nesta unidade (o valor de antes fica no histórico da OP e na auditoria): • A mão de obra … | 136 | o E bloqueio.pode E plano && !plano.erro && plano.perde.length > 0 | TrocarFluxoModal.tsx:137 |
| aviso ou selo | • | 145 | o E bloqueio.pode E plano && !plano.erro && plano.avisos.length > 0 | TrocarFluxoModal.tsx:146 |
| campo | textarea "Por que esta unidade muda de fluxo?" | 150 | o E bloqueio.pode | TrocarFluxoModal.tsx:151 |
| aviso ou selo | <Faixa tom="erro"> | 153 | o E bloqueio.pode E erro | TrocarFluxoModal.tsx:154 |
| botão ou clique | Botao: Cancelar [onClick={onClose}] | 160 | disabled={salvando} | TrocarFluxoModal.tsx:106 |
| botão ou clique | Botao: Trocando... Trocar o fluxo [onClick={trocar}] | 161 | disabled={!pronto} | TrocarFluxoModal.tsx:105 |

## LiberarFiscalModal.tsx (43)

| tipo | função | linha | condição | destino novo |
|---|---|---|---|---|
| mensagem | `Não foi possível salvar todas as correções\n${erros.join('\n')}` | 180 | se erros.length | LiberarFiscalModal.tsx:182 |
| mensagem | 'Correções salvas. A OP continua aguardando a liberação.' | 181 | sempre | LiberarFiscalModal.tsx:183 |
| pergunta | pergunta + tambem | 193 | sempre | LiberarFiscalModal.tsx:195 |
| mensagem | reenvio ? `${liberadas} OP(s) reenviada(s) ao Fiscal.` : `${liberadas} OP(s) liberada(s) ao Fiscal.` | 207 | se liberadas | LiberarFiscalModal.tsx:209 |
| mensagem | `Algumas OPs não foram liberadas ou corrigidas\n${avisos.join('\n')}` | 211 | se avisos.length | LiberarFiscalModal.tsx:213 |
| pergunta | 'Há correções não salvas nesta janela. Fechar mesmo assim?' | 220 | algumaMudanca | LiberarFiscalModal.tsx:222 |
| aviso ou selo | O Fiscal apontou na OP : | 234 | reenvio | LiberarFiscalModal.tsx:240 |
| aviso ou selo | Não foi possível ler as OPs ( ). Nada pode ser liberado daqui até a leitura dar certo. | 235 | falhaLeitura | LiberarFiscalModal.tsx:241 |
| botão ou clique | Botao: Tentar de novo [onClick={() => setTentativa(t => t + 1)}] | 235 | falhaLeitura | LiberarFiscalModal.tsx:241 |
| aviso ou selo | Não foi possível ler e . O que depende disso aparece como "não lido", nunca como zero. | 238 | leitura && leitura.falhas.length > 0 | LiberarFiscalModal.tsx:244 |
| botão ou clique | Botao: Tentar de novo [onClick={() => setTentativa(t => t + 1)}] | 238 | leitura && leitura.falhas.length > 0 | LiberarFiscalModal.tsx:244 |
| aviso ou selo | OP(s) não foram encontradas (podem ter sido excluídas). | 240 | leitura && ops.length < ids.length | LiberarFiscalModal.tsx:246 |
| aviso ou selo | Os valores em reais só aparecem para quem tem a permissão "Ver valores". Você confere e libera o resto normal… | 241 | !verValores && leitura | LiberarFiscalModal.tsx:247 |
| aviso ou selo | sem etapa | 269 | !x.naLiberacao | LiberarFiscalModal.tsx:275 |
| aviso ou selo | Pronta para liberar | 270 | NÃO (!x.naLiberacao) E ok | LiberarFiscalModal.tsx:276 |
| aviso ou selo | Falta corrigir ( ) | 271 | NÃO (!x.naLiberacao) E NÃO (ok) | LiberarFiscalModal.tsx:277 |
| aviso ou selo | Correção não salva | 272 | x.mudou | LiberarFiscalModal.tsx:278 |
| botão ou clique | Botao: Recolher Conferir [onClick={() => alternar(o.id)}] | 274 | sempre | LiberarFiscalModal.tsx:280 |
| aviso ou selo | Para liberar falta: ; . | 281 | aberta E (x.faltas.length > 0 \|\| x.erroValor \|\| x.errosDoc.length > 0) | LiberarFiscalModal.tsx:287 |
| aviso ou selo | Esta OP não está mais devolvida ao Comercial Esta OP não está mais aguardando a liberação comercial ( ): ela … | 283 | aberta E !x.naLiberacao | LiberarFiscalModal.tsx:289 |
| campo | ClienteAutocomplete "Nome ou CPF/CNPJ no cadastro…" | 289 | aberta E disabled={!!origem} | LiberarFiscalModal.tsx:295 |
| campo | input {formatarDocumento(f.cliente_documento)} | 301 | aberta E disabled={!!origem} | LiberarFiscalModal.tsx:307 |
| campo | input "se a nota sai para outro nome" | 303 | aberta E disabled={!!origem && !!clienteDaVenda(forms[origem.id]).razao_social_faturamento} | LiberarFiscalModal.tsx:309 |
| campo | input "vazio = o do cliente" | 305 | aberta E disabled={!!origem && !!clienteDaVenda(forms[origem.id]).cnpj_faturamento} | LiberarFiscalModal.tsx:311 |
| campo | input | 309 | aberta E !origem && irmasDe(o).length > 0 E disabled={!usarNaVenda.has(o.id) && !podeUsarNaVenda(f)} | LiberarFiscalModal.tsx:315 |
| campo | select {codigoDaEmpresa(f.faturamento_empresa_servico) \|\| ''} | 321 | aberta | LiberarFiscalModal.tsx:327 |
| aviso ou selo | <Faixa tom="erro"> | 336 | aberta E comFrete E aviso | LiberarFiscalModal.tsx:342 |
| aviso ou selo | Você trocou a resposta: ao salvar, o frete cobrado é recalculado pela cotação da Logística. | 337 | aberta E comFrete E somarMudou | LiberarFiscalModal.tsx:343 |
| aviso ou selo | A nota desta OP já foi emitida: os valores não mudam mais. | 344 | aberta E verValores E x.congelado | LiberarFiscalModal.tsx:350 |
| campo | CampoMoeda {digitados[o.id]?.venda ?? ''} | 347 | aberta E verValores E disabled={x.congelado} | LiberarFiscalModal.tsx:353 |
| campo | CampoMoeda {digitados[o.id]?.frete ?? '0'} | 351 | aberta E verValores E disabled={x.congelado \|\| f.somar_frete !== 'true'} | LiberarFiscalModal.tsx:357 |
| campo | CampoCep | 364 | aberta E comFrete | LiberarFiscalModal.tsx:370 |
| campo | input {f.destino_cidade} | 367 | aberta E comFrete | LiberarFiscalModal.tsx:373 |
| campo | select {f.destino_uf} | 369 | aberta E comFrete | LiberarFiscalModal.tsx:375 |
| campo | input {f.destino_logradouro} | 373 | aberta E comFrete | LiberarFiscalModal.tsx:379 |
| campo | input {f.destino_numero} | 375 | aberta E comFrete | LiberarFiscalModal.tsx:381 |
| campo | input {f.destino_bairro} | 377 | aberta E comFrete | LiberarFiscalModal.tsx:383 |
| campo | input {f.destino_complemento} | 380 | aberta E comFrete | LiberarFiscalModal.tsx:386 |
| aviso ou selo | Não foi possível conferir os dados fiscais ( ). | 386 | aberta E prontidao.erro | LiberarFiscalModal.tsx:392 |
| campo | textarea "Algo que o Fiscal precisa saber para emitir esta nota (opcional)" | 400 | aberta | LiberarFiscalModal.tsx:406 |
| botão ou clique | Botao: Cancelar [onClick={() => void fechar()}] | 413 | disabled={salvando} | LiberarFiscalModal.tsx:237 |
| botão ou clique | Botao: Salvando… Salvar correções [onClick={salvarSo}] | 414 | disabled={salvando \|\| !algumaMudanca \|\| !leitura} | LiberarFiscalModal.tsx:236 |
| botão ou clique | Botao: Liberando… `${reenvio ? 'Reenviar' : 'Liberar'} ${prontas.length} ao Fiscal` [onClick={liberar}] | 415 | disabled={salvando \|\| !prontas.length \|\| !leitura} | LiberarFiscalModal.tsx:233 |

## SaidaConjuntaTela.tsx (68)

| tipo | função | linha | condição | destino novo |
|---|---|---|---|---|
| aviso ou selo | EMBALADA · SAI COM O GRUPO SAI JUNTO | 29 | sempre | SaidaConjuntaTela.tsx:32 |
| pergunta | `Registrar a saída do grupo ${saida.numero}?\n\nSaem hoje, juntas: ${vivas.map(m => m.opl).join(', ')}.` + (c… | 42 | sempre | SaidaConjuntaTela.tsx:45 |
| mensagem | `Não foi possível registrar a saída do grupo: ${r.erro}` | 46 | se !r.ok | SaidaConjuntaTela.tsx:49 |
| mensagem | `Saída do grupo ${saida.numero} registrada: ${(r.dados?.liberadas \|\| []).join(', ')} seguiram juntas${r.dad… | 47 | sempre | SaidaConjuntaTela.tsx:50 |
| campo | input "Buscar por OP, cliente ou destino…" | 60 | sempre | SaidaConjuntaTela.tsx:63 |
| coluna | "Escolher" | 66 | NÃO (lista.length === 0) | SaidaConjuntaTela.tsx:69 |
| coluna | OP | 66 | NÃO (lista.length === 0) | SaidaConjuntaTela.tsx:69 |
| coluna | Cliente | 66 | NÃO (lista.length === 0) | SaidaConjuntaTela.tsx:69 |
| coluna | Destino | 66 | NÃO (lista.length === 0) | SaidaConjuntaTela.tsx:69 |
| coluna | Etapa | 66 | NÃO (lista.length === 0) | SaidaConjuntaTela.tsx:69 |
| coluna | Frete | 66 | NÃO (lista.length === 0) | SaidaConjuntaTela.tsx:69 |
| botão ou clique | tr: (esta) — — não respondido [onClick={() => trocar(c.id)}] | 69 | NÃO (lista.length === 0) | SaidaConjuntaTela.tsx:72 |
| campo | input {`Escolher a OP ${c.opl}`} | 70 | NÃO (lista.length === 0) E disabled={fixas.has(c.id)} | SaidaConjuntaTela.tsx:73 |
| aviso ou selo | <Selo status={c.status_geral} /> | 74 | NÃO (lista.length === 0) | SaidaConjuntaTela.tsx:77 |
| mensagem | e | 133 | se e | SaidaConjuntaTela.tsx:136 |
| mensagem | `Não foi possível pedir a saída conjunta: ${r.erro}` | 135 | se !r.ok | SaidaConjuntaTela.tsx:138 |
| mensagem | `Saída conjunta ${r.dados?.numero \|\| ''} pedida: as ${marcadas.size} OPs saem no mesmo dia, cada uma com a … | 136 | sempre | SaidaConjuntaTela.tsx:139 |
| mensagem | `Não foi possível incluir: ${r.erro}` | 144 | se !r.ok | SaidaConjuntaTela.tsx:147 |
| mensagem | `${marcadas.size} OP(s) incluída(s) na saída conjunta ${saida.numero}.` | 145 | sempre | SaidaConjuntaTela.tsx:148 |
| pergunta | `Tirar a OP ${opl} da saída conjunta ${saida.numero}? Diga o motivo (pelo menos 5 letras).` + (vivas <= 2 ? `… | 153 | sempre | SaidaConjuntaTela.tsx:156 |
| mensagem | e | 157 | se e | SaidaConjuntaTela.tsx:160 |
| mensagem | `Não foi possível tirar a OP: ${r.erro}` | 159 | se !r.ok | SaidaConjuntaTela.tsx:162 |
| mensagem | `OP ${opl} tirada do grupo.` + (r.dados?.desfeito ? ' O grupo ficou com uma OP só e foi desfeito.' : '') + (l… | 161 | sempre | SaidaConjuntaTela.tsx:164 |
| pergunta | `Desfazer a saída conjunta ${saida.numero}? As OPs passam a sair cada uma no seu tempo. Diga o motivo (pelo m… | 167 | sempre | SaidaConjuntaTela.tsx:170 |
| mensagem | e | 170 | se e | SaidaConjuntaTela.tsx:173 |
| mensagem | `Não foi possível desfazer: ${r.erro}` | 172 | se !r.ok | SaidaConjuntaTela.tsx:175 |
| mensagem | `Saída conjunta ${saida.numero} desfeita.` + (lib.length ? ` Seguiram para a liberação: ${lib.join(', ')}.` :… | 174 | sempre | SaidaConjuntaTela.tsx:177 |
| aviso ou selo | Não foi possível ler a saída conjunta: | 195 | erro | SaidaConjuntaTela.tsx:215 |
| botão ou clique | Botao: Tentar de novo [onClick={() => { void ler(); }}] | 195 | erro | SaidaConjuntaTela.tsx:215 |
| aviso ou selo | Só o Comercial, os gerentes e o Admin pedem a saída conjunta. | 205 | pedindo E !podePedir | SaidaConjuntaTela.tsx:225 |
| aviso ou selo | Não foi possível ler as OPs que podem entrar: | 206 | pedindo E erroCand | SaidaConjuntaTela.tsx:226 |
| botão ou clique | Botao: Tentar de novo [onClick={() => { void lerCandidatas(); }}] | 206 | pedindo E erroCand | SaidaConjuntaTela.tsx:226 |
| aviso ou selo | Esta OP não pode entrar numa saída conjunta agora. Entram só OPs de envio de material que ainda não saíram, i… | 209 | pedindo E candidatas && !estaEntre | SaidaConjuntaTela.tsx:229 |
| aviso ou selo | <Faixa tom="atencao"> | 215 | pedindo E candidatas && estaEntre && podePedir E mistura | SaidaConjuntaTela.tsx:235 |
| campo | textarea "Ex.: o cliente vai receber tudo junto no mesmo dia" | 218 | pedindo E candidatas && estaEntre && podePedir | SaidaConjuntaTela.tsx:238 |
| aviso ou selo | <Selo familia={saida.situacao === 'aberta' ? (p.podeSair ? 'ok' : 'info') : 'neutro'} ponto={false}> | 229 | saida && !pedindo && p | SaidaConjuntaTela.tsx:249 |
| aviso ou selo | Todas as OPs estão prontas. Registre a saída do grupo: os fretes saem juntos. A Logística registra a saída do… | 235 | saida && !pedindo && p E saida.situacao === 'aberta' | SaidaConjuntaTela.tsx:255 |
| aviso ou selo | Desfeita: | 241 | saida && !pedindo && p E saida.situacao === 'desfeita' && saida.desfeita_motivo | SaidaConjuntaTela.tsx:261 |
| coluna | OP | 245 | saida && !pedindo && p | SaidaConjuntaTela.tsx:265 |
| coluna | Cliente | 245 | saida && !pedindo && p | SaidaConjuntaTela.tsx:265 |
| coluna | Destino | 245 | saida && !pedindo && p | SaidaConjuntaTela.tsx:265 |
| coluna | Frete | 245 | saida && !pedindo && p | SaidaConjuntaTela.tsx:265 |
| coluna | Situação no grupo | 245 | saida && !pedindo && p | SaidaConjuntaTela.tsx:265 |
| coluna | Ações | 245 | saida && !pedindo && p E aberta && podePedir | SaidaConjuntaTela.tsx:265 |
| aviso ou selo | {t.dica} | 255 | saida && !pedindo && p E aberta | SaidaConjuntaTela.tsx:275 |
| botão ou clique | Botao: Tirar [onClick={() => { void tirar(m.id, m.opl); }}] | 257 | saida && !pedindo && p E aberta && podePedir E disabled={salvando} | SaidaConjuntaTela.tsx:277 |
| aviso ou selo | Não foi possível ler as OPs que podem entrar: | 269 | saida && !pedindo && p E aberta && incluindo E erroCand | SaidaConjuntaTela.tsx:289 |
| botão ou clique | Botao: Tentar de novo [onClick={() => { void lerCandidatas(); }}] | 269 | saida && !pedindo && p E aberta && incluindo E erroCand | SaidaConjuntaTela.tsx:289 |
| aviso ou selo | <Faixa tom="atencao"> | 272 | saida && !pedindo && p E aberta && incluindo E mistura | SaidaConjuntaTela.tsx:292 |
| botão ou clique | Botao: Pedir uma nova saída conjunta [onClick={() => { setNovoPedido(true); setMarcadas(new Set([String(o…] | 283 | saida && !pedindo && p E !aberta && op?.id && podePedir | SaidaConjuntaTela.tsx:303 |
| botão ou clique | Botao: Desfazer o grupo [onClick={() => { void desfazer(); }}] | 290 | aberta && !pedindo && podePedir && !incluindo E disabled={salvando} | SaidaConjuntaTela.tsx:212 |
| botão ou clique | Botao: Fechar [onClick={onClose}] | 291 | disabled={salvando} | SaidaConjuntaTela.tsx:211 |
| botão ou clique | Botao: Pedindo… `Sair no mesmo dia (${marcadas.size} OPs)` [onClick={() => { void pedir(); }}] | 293 | pedindo && podePedir && estaEntre && candidatas E disabled={salvando \|\| !!erroDoPedido(marcadas.size)} | SaidaConjuntaTela.tsx:193 |
| botão ou clique | Botao: Incluir OPs [onClick={() => { setIncluindo(true); setMarcadas(new Set()); }}] | 298 | aberta && !pedindo && podePedir && !incluindo E disabled={salvando} | SaidaConjuntaTela.tsx:204 |
| botão ou clique | Botao: Cancelar a inclusão [onClick={() => { setIncluindo(false); setMarcadas(new Set()); }}] | 301 | aberta && incluindo E disabled={salvando} | SaidaConjuntaTela.tsx:208 |
| botão ou clique | Botao: Incluindo… `Incluir ${marcadas.size} OP(s)` [onClick={() => { void incluir(); }}] | 302 | aberta && incluindo E disabled={salvando \|\| !marcadas.size} | SaidaConjuntaTela.tsx:207 |
| botão ou clique | Botao: Registrar a saída do grupo [onClick={() => { void registrar(); }}] | 306 | aberta && !pedindo && podeRegistrar && !incluindo && p E disabled={salvando \|\| !p.podeSair} | SaidaConjuntaTela.tsx:199 |
| aviso ou selo | Esta OP está numa saída conjunta, mas não foi possível ler o grupo: | 334 | erro | SaidaConjuntaTela.tsx:328 |
| botão ou clique | Botao: Tentar de novo [onClick={() => { void ler(); }}] | 334 | erro | SaidaConjuntaTela.tsx:328 |
| aviso ou selo | Saída conjunta ` ${saida.numero}` : esta OP sai no mesmo dia que , outras OPs outras OPs (cada uma com a sua … | 337 | NÃO (erro) | SaidaConjuntaTela.tsx:331 |
| botão ou clique | Botao: Ver a saída conjunta [onClick={() => setAberta(true)}] | 337 | NÃO (erro) | SaidaConjuntaTela.tsx:331 |
| janela ou peça | JanelaDaSaidaConjunta: [onClose={() => setAberta(false)}] | 343 | aberta | SaidaConjuntaTela.tsx:337 |
| aviso ou selo | Não foi possível ler as saídas conjuntas ( ). Os fretes de OPs que saem juntas podem estar sem o selo: confir… | 363 | erro | SaidaConjuntaTela.tsx:357 |
| botão ou clique | Botao: Tentar de novo [onClick={aoMudar}] | 363 | erro | SaidaConjuntaTela.tsx:357 |
| botão ou clique | Botao: Ver [onClick={() => setVerGrupo(s.id)}] | 372 | sempre | SaidaConjuntaTela.tsx:366 |
| botão ou clique | Botao: Registrando… Registrar a saída [onClick={() => { void registrar(s); }}] | 374 | podeRegistrar E disabled={!p.podeSair \|\| ocupado === s.id} | SaidaConjuntaTela.tsx:368 |
| aviso ou selo | : | 382 | sempre | SaidaConjuntaTela.tsx:376 |
| janela ou peça | JanelaDaSaidaConjunta: [onClose={() => setVerGrupo(null)}] | 388 | verGrupo | SaidaConjuntaTela.tsx:382 |

## OplAcompModal.tsx (16)

| tipo | função | linha | condição | destino novo |
|---|---|---|---|---|
| mensagem | 'Erro ao registrar: ' + error.message | 105 | se error | OplAcompModal.tsx:108 |
| mensagem | 'Não foi possível salvar a edição da nota' + (error ? ': ' + error.message : ' (ela não existe mais).') + ' O… | 151 | se error \|\| !data?.length | OplAcompModal.tsx:154 |
| pergunta | 'Apagar esta nota? Não dá para desfazer.' | 157 | sempre | OplAcompModal.tsx:160 |
| mensagem | 'Não foi possível apagar a nota' + (error ? ': ' + error.message : ' (ela não existe mais).') | 161 | se error \|\| !data?.length | OplAcompModal.tsx:164 |
| campo | MencaoTextarea "Texto da nota" | 226 | NÃO (loading) E NÃO (lista.length === 0) E editandoId === item.id | OplAcompModal.tsx:238 |
| botão ou clique | Botao: Salvando… Salvar [onClick={() => salvarEdicao(item)}] | 228 | NÃO (loading) E NÃO (lista.length === 0) E editandoId === item.id E disabled={!textoEdit.trim() \|\| ocupado} | OplAcompModal.tsx:240 |
| botão ou clique | Botao: Cancelar [onClick={() => { setEditandoId(null); setTextoEdit(''); }}] | 229 | NÃO (loading) E NÃO (lista.length === 0) E editandoId === item.id E disabled={ocupado} | OplAcompModal.tsx:241 |
| botão ou clique | Botao: Editar [onClick={() => { setEditandoId(item.id); setTextoEdit(item.texto \\|…] | 239 | NÃO (loading) E NÃO (lista.length === 0) E NÃO (editandoId === item.id) E podeMexer(item) E disabled={ocupado} | OplAcompModal.tsx:249 |
| botão ou clique | Botao: Apagar [onClick={() => apagar(item)}] | 240 | NÃO (loading) E NÃO (lista.length === 0) E NÃO (editandoId === item.id) E podeMexer(item) E disabled={ocupado} | OplAcompModal.tsx:250 |
| botão ou clique | Botao: {sug} [onClick={() => salvar(sug)}] | 265 | sugestoes && sugestoes.length > 0 E disabled={salvando} | OplAcompModal.tsx:192 |
| campo | MencaoTextarea "Descreva o andamento, decisão ou pendência... use @Nome para mencionar" | 273 | sempre | OplAcompModal.tsx:196 |
| botão ou clique | Botao: Marcar todas [onClick={() => setMarcadas(new Set(outras.map(o => String(o.numero)…] | 286 | outras.length > 0 E disabled={salvando} | OplAcompModal.tsx:217 |
| botão ou clique | Botao: Limpar [onClick={() => setMarcadas(new Set())}] | 287 | outras.length > 0 E disabled={salvando} | OplAcompModal.tsx:218 |
| campo | input | 292 | outras.length > 0 E disabled={salvando} | OplAcompModal.tsx:211 |
| botão ou clique | Botao: Fechar [onClick={onClose}] | 303 | sempre | OplAcompModal.tsx:185 |
| botão ou clique | Botao: Salvando... Registrar [onClick={() => salvar()}] | 304 | disabled={!texto.trim() \|\| salvando} | OplAcompModal.tsx:182 |

## OplAnexosWidget.tsx (12)

| tipo | função | linha | condição | destino novo |
|---|---|---|---|---|
| mensagem | 'Estes arquivos NÃO foram anexados:\n\n' + recusados.join('\n') | 101 | se recusados.length | OplAnexosWidget.tsx:108 |
| mensagem | 'Estes arquivos NÃO foram anexados:\n\n' + falhas.join('\n') | 125 | se falhas.length | OplAnexosWidget.tsx:132 |
| pergunta | 'Remover este arquivo?' | 130 | sempre | OplAnexosWidget.tsx:137 |
| botão ou clique | Botao: "Fechar" [onClick={onClose}] | 155 | sempre | OplAnexosWidget.tsx:150 |
| campo | input | 167 | disabled={uploading} | OplAnexosWidget.tsx:155 |
| link | (sem texto) | 210 | NÃO (loading) E NÃO (anexos.length === 0) | OplAnexosWidget.tsx:189 |
| link | Abrir | 218 | NÃO (loading) E NÃO (anexos.length === 0) | OplAnexosWidget.tsx:193 |
| botão ou clique | Botao: "Remover arquivo" [onClick={() => excluir(a.id)}] | 222 | NÃO (loading) E NÃO (anexos.length === 0) | OplAnexosWidget.tsx:195 |
| mensagem | 'Estes arquivos NÃO foram anexados:\n\n' + falhas.join('\n') | 294 | se falhas.length | OplAnexosWidget.tsx:260 |
| campo | input | 315 | disabled={uploading} | OplAnexosWidget.tsx:281 |
| botão ou clique | Botao: … [onClick={() => setModal(true)}] | 322 | sempre | OplAnexosWidget.tsx:288 |
| janela ou peça | ModalAnexos: [onClose={() => { setModal(false); loadCount(); }}] | 329 | modal | OplAnexosWidget.tsx:296 |
