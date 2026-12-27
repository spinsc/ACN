# Inventário: etapa 27, Admin

**Só desta tela:** `AdminTab`, `AdminConfig`, `AdminPaineisConfig`, os treze `AdminPainel*`, `FeriadosAdmin`, `FluxoConfigTela`, `HistoricoDePermissoes`, `MatrizDePermissoes`, `PermissoesDoUsuario`, `PermissoesCatalogo` (este sem mudança).
**Compartilhados que ela mexe:** `Veiculos` (só `PainelFipeSync`) e `VeiculoCadastro` (só `PainelFichasVeiculos`): os dois painéis só aparecem aqui.
**Já no formato novo, sem mexer:** Centros de Custo (`CentroCustoFicha`, etapa 20), Estruturas (`ConfigEstruturaTela`, etapa 9), a janela de cadastrar veículo e `ListaConfiguravel`.
**Tela:** `#/admin/<aba>`, 22 abas; Usuários é a de partida. Os ids do endereço não mudam.
**Permissão:** a tela Admin continua só de quem já a abria (`DashboardTab`); aqui dentro, as mesmas de antes: publicar e mexer em aviso (`podePublicarAviso`, `podeMexerNoAviso`), Venda × Veículo e FIPE (`ehAdminOuGerente`), fichas de veículo (`temPoderDeGerente`).

Testes de antes: 157, todos certos (feriados 13 e as regras deles 15, frete cobrado 10, indicador do Almoxarifado 7, do PCP 8, estruturas 104); o cenário C48 dos endereços do Admin parava com erro desde 16/12/2026, porque o endereço `checklist` ficou sem painel.

**Mudou de forma (mesma condição, nada saiu):**

| antes | agora |
|---|---|
| 22 abas em várias linhas no alto | lista à esquerda, em cinco assuntos; em tela estreita, atrás de um botão com o nome do painel |
| Usuários e Perfis só em tabela | Lista com a ficha ao lado, ou Tabela (as mesmas colunas e ações), com busca nova |
| "Lista", "Matriz", "Histórico" em Usuários | "Pessoas", "Matriz: quem tem o quê", "Histórico de permissões"; Lista e Tabela à direita |
| lista de telas vazia mostrada como "0 abas" | "Todas as abas", que é o que ela vale no menu e no banco |
| texto de ajuda numa faixa azul | embaixo do título |
| Cancelar antes de Salvar nas janelas | Salvar primeiro, como nas outras telas novas |
| trocar de aba com uma configuração, um feriado, um departamento ou um aviso digitado perdia calado | pergunta antes (R15) |
| `#/admin/checklist` abria uma tela em branco | cai em Usuários |
| Feriados, Venda × Veículo, FIPE e fichas de veículo se recolhiam pelo título | cada um é um painel próprio, não se recolhe |
| figurinhas nos títulos e botões | sem figurinha, com o desenho do painel na lista |

**Condições que o rascunho mostra diferentes** (27): só a troca entre Lista e Tabela, e funções que passaram a ser chamadas de dentro do mesmo trecho condicionado. **Travas:** as mesmas consultas e gravações; em `AdminPainelLixeira` a restauração usa o cliente `bancoDinamico` (é o mesmo cliente; a tabela é escolhida na hora), só para o tipo fechar. A trava `podeSairDoDetalhe` (28 para 29) é a pergunta de não salvo ao trocar de painel (`AdminTab.tsx`).

Feito sobre `origin/main` e0c2e601. Rascunho de `inventario.cjs`: conferir linha por linha, dizer a função em português e preencher o destino.

## src/AdminTab.tsx (2)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| link e endereço | useAbaNoEndereco({ tela: 'admin' }) | AdminTab.tsx:110 | sempre | AdminTab.tsx:127 |
| aba ou filtro | Abas {ABAS_ADMIN} | AdminTab.tsx:117 | sempre | AdminTab.tsx:148 (lista por assunto) |

## src/AdminConfig.tsx (2)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| aviso ou selo | Não foi possível ler ( ). O botão Salvar fica desligado: gravar agora trocaria o que está guardado pelos valo… | AdminConfig.tsx:33 | sempre | AdminConfig.tsx:33 |
| botão ou clique | Botao: Tentar de novo [onClick={onTentar}] | AdminConfig.tsx:33 | sempre | AdminConfig.tsx:33 |

## src/AdminPaineisConfig.tsx (43)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| mensagem | erroForm | AdminPaineisConfig.tsx:73 | se erroForm | AdminPaineisConfig.tsx:74 |
| mensagem | 'Não foi possível salvar a configuração do e-mail: ' + await motivoDaFuncao(error, data) | AdminPaineisConfig.tsx:82 | se error \|\| data?.error | AdminPaineisConfig.tsx:83 |
| mensagem | 'Configuração do e-mail salva.' | AdminPaineisConfig.tsx:88 | sempre | AdminPaineisConfig.tsx:89 |
| mensagem | 'Informe um e-mail válido para o teste.' | AdminPaineisConfig.tsx:93 | se !EMAIL_VALIDO.test(testeEmail.trim()) | AdminPaineisConfig.tsx:94 |
| mensagem | 'Falha no envio do teste: ' + await motivoDaFuncao(error, data) | AdminPaineisConfig.tsx:99 | se error \|\| data?.error | AdminPaineisConfig.tsx:100 |
| mensagem | `E-mail de teste enviado para ${testeEmail.trim()}.` | AdminPaineisConfig.tsx:100 | sempre | AdminPaineisConfig.tsx:101 |
| aviso ou selo | <FaixaDeLeituraRecusada oQue="a configuração do e-mail" erro={leitura.erro} onTentar={leitura.reler} /> | AdminPaineisConfig.tsx:109 | leitura.erro | AdminPaineisConfig.tsx:112 |
| campo | input "Ex: smtp.office365.com" | AdminPaineisConfig.tsx:117 | disabled={desligado} | AdminPaineisConfig.tsx:116 |
| campo | input "587 (TLS) ou 465 (SSL)" | AdminPaineisConfig.tsx:119 | disabled={desligado} | AdminPaineisConfig.tsx:118 |
| campo | input "usuario@acn.com.br" | AdminPaineisConfig.tsx:123 | disabled={desligado} | AdminPaineisConfig.tsx:122 |
| campo | input {smtpConfigurado ? '••••••••' : 'Senha'} | AdminPaineisConfig.tsx:125 | disabled={desligado} | AdminPaineisConfig.tsx:124 |
| campo | input "ACN Sinal Verde" | AdminPaineisConfig.tsx:129 | disabled={desligado} | AdminPaineisConfig.tsx:128 |
| campo | input "sistema@acn.com.br" | AdminPaineisConfig.tsx:131 | disabled={desligado} | AdminPaineisConfig.tsx:130 |
| campo | input "fiscal@acn.com.br" | AdminPaineisConfig.tsx:135 | disabled={desligado} | AdminPaineisConfig.tsx:134 |
| botão ou clique | Botao: Salvando… 💾 Salvar [onClick={salvar}] | AdminPaineisConfig.tsx:139 | disabled={salvando \|\| desligado} | AdminPaineisConfig.tsx:138 |
| campo | input "seuemail@teste.com" | AdminPaineisConfig.tsx:144 | smtpConfigurado | AdminPaineisConfig.tsx:143 |
| botão ou clique | Botao: Enviando… ✉️ Enviar Teste [onClick={enviarTeste}] | AdminPaineisConfig.tsx:145 | smtpConfigurado E disabled={testando} | AdminPaineisConfig.tsx:144 |
| mensagem | 'O desconto máximo global precisa ser um número de 0 a 100.' | AdminPaineisConfig.tsx:179 | se String(maxDesc).trim() === '' \|\| !Number.isFinite(desconto) \|\| desconto < 0 \|\| desconto > 100 | AdminPaineisConfig.tsx:177 |
| mensagem | 'Não foi possível salvar as configurações das cotações: ' + explicarErroDoBanco(error) | AdminPaineisConfig.tsx:197 | se error | AdminPaineisConfig.tsx:195 |
| mensagem | 'Configurações das cotações salvas.' | AdminPaineisConfig.tsx:198 | sempre | AdminPaineisConfig.tsx:196 |
| aviso ou selo | <FaixaDeLeituraRecusada oQue="a configuração das cotações" erro={leitura.erro} onTentar={leitura.reler} /> | AdminPaineisConfig.tsx:207 | leitura.erro | AdminPaineisConfig.tsx:206 |
| campo | input {k.label} | AdminPaineisConfig.tsx:222 | disabled={desligado} | AdminPaineisConfig.tsx:218 |
| campo | input "Desconto máximo global em porcentagem" | AdminPaineisConfig.tsx:237 | disabled={desligado} | AdminPaineisConfig.tsx:233 |
| botão ou clique | Botao: Salvando… 💾 Salvar Configurações [onClick={salvar}] | AdminPaineisConfig.tsx:244 | disabled={salvando \|\| desligado} | AdminPaineisConfig.tsx:240 |
| mensagem | erroTipo | AdminPaineisConfig.tsx:301 | se erroTipo | AdminPaineisConfig.tsx:296 |
| mensagem | 'Não foi possível salvar as faixas de markup: ' + explicarErroDoBanco(error) | AdminPaineisConfig.tsx:316 | se error | AdminPaineisConfig.tsx:311 |
| mensagem | 'Faixas de markup salvas.' | AdminPaineisConfig.tsx:317 | sempre | AdminPaineisConfig.tsx:312 |
| aviso ou selo | <FaixaDeLeituraRecusada oQue="as faixas de markup" erro={leitura.erro} onTentar={leitura.reler} /> | AdminPaineisConfig.tsx:326 | leitura.erro | AdminPaineisConfig.tsx:326 |
| campo | input | AdminPaineisConfig.tsx:341 | disabled={desligado} | AdminPaineisConfig.tsx:334 |
| campo | input {c.min ?? BANDA_MARKUP_PADRAO.min} | AdminPaineisConfig.tsx:347 | c.ativa !== false E disabled={desligado} | AdminPaineisConfig.tsx:340 |
| campo | input {c.bom ?? BANDA_MARKUP_PADRAO.bom} | AdminPaineisConfig.tsx:352 | c.ativa !== false E disabled={desligado} | AdminPaineisConfig.tsx:345 |
| botão ou clique | Botao: Salvando… 💾 Salvar Faixas de Markup [onClick={salvar}] | AdminPaineisConfig.tsx:361 | disabled={salvando \|\| desligado} | AdminPaineisConfig.tsx:354 |
| mensagem | 'Não foi possível salvar as configurações do NFC: ' + explicarErroDoBanco(error) | AdminPaineisConfig.tsx:404 | se error | AdminPaineisConfig.tsx:396 |
| mensagem | 'Configurações do NFC salvas.' | AdminPaineisConfig.tsx:405 | sempre | AdminPaineisConfig.tsx:397 |
| aviso ou selo | <FaixaDeLeituraRecusada oQue="as configurações do NFC" erro={leitura.erro} onTentar={leitura.reler} /> | AdminPaineisConfig.tsx:414 | leitura.erro | AdminPaineisConfig.tsx:407 |
| campo | input {k.desc} | AdminPaineisConfig.tsx:421 | disabled={desligado} | AdminPaineisConfig.tsx:411 |
| botão ou clique | Botao: Salvando… 💾 Salvar Configurações NFC [onClick={salvar}] | AdminPaineisConfig.tsx:427 | disabled={salvando \|\| desligado} | AdminPaineisConfig.tsx:417 |
| mensagem | erro | AdminPaineisConfig.tsx:450 | se erro | AdminPaineisConfig.tsx:439 |
| mensagem | 'Não foi possível salvar o percentual do frete: ' + explicarErroDoBanco(error) | AdminPaineisConfig.tsx:460 | se error | AdminPaineisConfig.tsx:449 |
| mensagem | `Percentual do frete salvo: ${textoDoPercentual(lerPercentualDoFrete(novo))}.` | AdminPaineisConfig.tsx:463 | sempre | AdminPaineisConfig.tsx:452 |
| aviso ou selo | <FaixaDeLeituraRecusada oQue="o percentual do frete" erro={leitura.erro} onTentar={leitura.reler} /> | AdminPaineisConfig.tsx:472 | leitura.erro | AdminPaineisConfig.tsx:463 |
| campo | input "Percentual somado sobre o frete cotado" | AdminPaineisConfig.tsx:478 | disabled={desligado} | AdminPaineisConfig.tsx:465 |
| botão ou clique | Botao: Salvando… 💾 Salvar percentual do frete [onClick={salvar}] | AdminPaineisConfig.tsx:483 | disabled={salvando \|\| desligado} | AdminPaineisConfig.tsx:470 |

## src/AdminPainelAlcadas.tsx (37)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| mensagem | 'Não foi possível concluir: ' + explicarErroDoBanco(e) | AdminPainelAlcadas.tsx:125 | sempre | AdminPainelAlcadas.tsx:130 |
| mensagem | 'Informe o nível: um número inteiro de 1 em diante.' | AdminPainelAlcadas.tsx:152 | se !nivelInteiro(form.nivel) | AdminPainelAlcadas.tsx:157 |
| mensagem | 'Informe o nome do nível.' | AdminPainelAlcadas.tsx:153 | se !nome | AdminPainelAlcadas.tsx:158 |
| mensagem | 'Informe o valor mínimo.' | AdminPainelAlcadas.tsx:155 | se lv.vazio | AdminPainelAlcadas.tsx:160 |
| mensagem | 'O valor mínimo precisa ser um número de zero em diante.' | AdminPainelAlcadas.tsx:156 | se lv.invalido \|\| lv.valor < 0 | AdminPainelAlcadas.tsx:161 |
| mensagem | 'Selecione ao menos um perfil aprovador.' | AdminPainelAlcadas.tsx:157 | se (form.perfis_aprovadores \|\| []).length === 0 | AdminPainelAlcadas.tsx:162 |
| mensagem | `Já existe o nível ${nivel} ("${igual.nome}"${igual.ativo === false ? ', inativo' : ''}). Use outro número${i… | AdminPainelAlcadas.tsx:160 | se igual | AdminPainelAlcadas.tsx:165 |
| pergunta | `Valor mínimo zero?\n\nTodo ${M.coisa} passa a precisar da aprovação deste nível, de qualquer valor.` | AdminPainelAlcadas.tsx:162 | lv.valor === 0 | AdminPainelAlcadas.tsx:167 |
| pergunta | `Salvar as mudanças do nível ${modal.a.nivel} ("${modal.a.nome}")?\n\n${linhas.join('\n')}` | AdminPainelAlcadas.tsx:165 | se modal.mode === 'editar' E linhas.length | AdminPainelAlcadas.tsx:170 |
| mensagem | `Não foi possível salvar o nível: ${r.error ? explicarErroDoBanco(r.error) : 'o banco não aplicou a mudança (… | AdminPainelAlcadas.tsx:171 | se r.error \|\| (r.data \|\| []).length === 0 | AdminPainelAlcadas.tsx:176 |
| mensagem | modal.mode === 'nova' ? `Nível ${nivel} ("${nome}") criado.` : `Nível ${nivel} ("${nome}") atualizado.` | AdminPainelAlcadas.tsx:174 | sempre | AdminPainelAlcadas.tsx:179 |
| pergunta | `Desativar o nível ${a.nivel} ("${a.nome}")?\n\n${linhas.join('\n')}` | AdminPainelAlcadas.tsx:182 | se desativando E linhas.length | AdminPainelAlcadas.tsx:187 |
| mensagem | `Não foi possível ${desativando ? 'desativar' : 'ativar'} o nível ${a.nivel}: ${error ? explicarErroDoBanco(e… | AdminPainelAlcadas.tsx:185 | se error \|\| (data \|\| []).length === 0 | AdminPainelAlcadas.tsx:190 |
| mensagem | `Nível ${a.nivel} ("${a.nome}") ${desativando ? 'desativado' : 'ativado'}.` | AdminPainelAlcadas.tsx:186 | sempre | AdminPainelAlcadas.tsx:191 |
| aviso ou selo | <Faixa tom="info"> | AdminPainelAlcadas.tsx:204 | sempre | AdminPainelAlcadas.tsx:208 (texto embaixo do título) |
| aviso ou selo | Não foi possível ler as alçadas ( ). Isso não quer dizer que não haja nenhuma cadastrada. Enquanto não forem … | AdminPainelAlcadas.tsx:206 | erro | AdminPainelAlcadas.tsx:210 |
| botão ou clique | Botao: Tentar de novo [onClick={ler}] | AdminPainelAlcadas.tsx:206 | erro | AdminPainelAlcadas.tsx:210 (AdminPecas.tsx, FaixaNaoLido) |
| aviso ou selo | Não foi possível ler os perfis criados no Admin. A lista de perfis aprovadores traz só os perfis fixos e os q… | AdminPainelAlcadas.tsx:211 | lido && !erro && extras === null | AdminPainelAlcadas.tsx:215 |
| aviso ou selo | Níveis fora de ordem: ; . | AdminPainelAlcadas.tsx:214 | lido && !erro && foraDeOrdem.length > 0 | AdminPainelAlcadas.tsx:218 |
| botão ou clique | Botao: Novo Nível [onClick={abrirNova}] | AdminPainelAlcadas.tsx:217 | disabled={travado} | AdminPainelAlcadas.tsx:207 |
| coluna | Nível | AdminPainelAlcadas.tsx:226 | NÃO (!lido) E NÃO (erro) E NÃO (alcadas.length === 0) | AdminPainelAlcadas.tsx:227 |
| coluna | Nome | AdminPainelAlcadas.tsx:227 | NÃO (!lido) E NÃO (erro) E NÃO (alcadas.length === 0) | AdminPainelAlcadas.tsx:228 |
| coluna | Valor mínimo | AdminPainelAlcadas.tsx:228 | NÃO (!lido) E NÃO (erro) E NÃO (alcadas.length === 0) | AdminPainelAlcadas.tsx:229 |
| coluna | (sem texto) | AdminPainelAlcadas.tsx:229 | NÃO (!lido) E NÃO (erro) E NÃO (alcadas.length === 0) | AdminPainelAlcadas.tsx:230 |
| coluna | Status | AdminPainelAlcadas.tsx:230 | NÃO (!lido) E NÃO (erro) E NÃO (alcadas.length === 0) | AdminPainelAlcadas.tsx:231 |
| coluna | Ações | AdminPainelAlcadas.tsx:231 | NÃO (!lido) E NÃO (erro) E NÃO (alcadas.length === 0) | AdminPainelAlcadas.tsx:232 |
| aviso ou selo | Ativo Inativo | AdminPainelAlcadas.tsx:242 | NÃO (!lido) E NÃO (erro) E NÃO (alcadas.length === 0) | AdminPainelAlcadas.tsx:243 |
| botão ou clique | Botao: Desativar Ativar [onClick={() => alternarAtivo(a)}] | AdminPainelAlcadas.tsx:245 | NÃO (!lido) E NÃO (erro) E NÃO (alcadas.length === 0) E disabled={travado} | AdminPainelAlcadas.tsx:246 |
| botão ou clique | Botao: {`Editar o nível ${a.nivel}`} [onClick={() => abrirEditar(a)}] | AdminPainelAlcadas.tsx:246 | NÃO (!lido) E NÃO (erro) E NÃO (alcadas.length === 0) E disabled={travado} | AdminPainelAlcadas.tsx:247 |
| janela | "modal-overlay" | AdminPainelAlcadas.tsx:259 | modal | AdminPainelAlcadas.tsx:259 |
| botão ou clique | Botao: "Fechar" [onClick={fechar}] | AdminPainelAlcadas.tsx:263 | modal E disabled={ocupado} | AdminPainelAlcadas.tsx:259 (o X; gravando, não fecha) |
| campo | input "1, 2, 3..." | AdminPainelAlcadas.tsx:269 | modal | AdminPainelAlcadas.tsx:267 |
| campo | input "Ex: Gerência, Diretoria" | AdminPainelAlcadas.tsx:273 | modal | AdminPainelAlcadas.tsx:271 |
| campo | CampoMoeda {M.placeholderValor} | AdminPainelAlcadas.tsx:277 | modal | AdminPainelAlcadas.tsx:275 |
| aba ou filtro | ChipsMultiplos {opcoesDePerfil} | AdminPainelAlcadas.tsx:282 | modal | AdminPainelAlcadas.tsx:280 |
| botão ou clique | Botao: Cancelar [onClick={fechar}] | AdminPainelAlcadas.tsx:286 | modal E disabled={ocupado} | AdminPainelAlcadas.tsx:262 |
| botão ou clique | Botao: Salvando… Salvar nível [onClick={salvar}] | AdminPainelAlcadas.tsx:287 | modal E disabled={ocupado} | AdminPainelAlcadas.tsx:261 |

## src/AdminPainelAvisos.tsx (18)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| pergunta | perguntaDescartarAoAbrir(!!editId) | AdminPainelAvisos.tsx:79 | sujo | AdminPainelAvisos.tsx:84 |
| pergunta | PERGUNTA_DESCARTAR_ALTERACAO | AdminPainelAvisos.tsx:86 | sujo | AdminPainelAvisos.tsx:91 |
| campo | input "Ex: Reunião amanhã às 9h" | AdminPainelAvisos.tsx:106 | podeGerenciar | AdminPainelAvisos.tsx:112 |
| campo | textarea "Texto completo do aviso..." | AdminPainelAvisos.tsx:110 | podeGerenciar | AdminPainelAvisos.tsx:116 |
| campo | select "acn-avsa-tipo" | AdminPainelAvisos.tsx:115 | podeGerenciar | AdminPainelAvisos.tsx:121 |
| campo | select "acn-avsa-crit" | AdminPainelAvisos.tsx:122 | podeGerenciar | AdminPainelAvisos.tsx:128 |
| campo | input | AdminPainelAvisos.tsx:130 | podeGerenciar | AdminPainelAvisos.tsx:136 |
| campo | input "acn-avsa-ate" | AdminPainelAvisos.tsx:136 | podeGerenciar E !form.permanente | AdminPainelAvisos.tsx:142 |
| botão ou clique | Botao: Salvando… Atualizar Publicar [onClick={salvar}] | AdminPainelAvisos.tsx:140 | podeGerenciar E disabled={ocupado \|\| faltaTexto} | AdminPainelAvisos.tsx:146 |
| botão ou clique | Botao: Cancelar edição [onClick={cancelarEdicao}] | AdminPainelAvisos.tsx:143 | podeGerenciar E editId E disabled={ocupado} | AdminPainelAvisos.tsx:149 |
| aba ou filtro | Chips {[ { id: 'ativos', rotulo: 'Ativos', contagem: lido && !erro ? avisos.filter(ehAtivo).length : undefine… | AdminPainelAvisos.tsx:151 | sempre | AdminPainelAvisos.tsx:158 |
| aviso ou selo | Não foi possível ler os avisos ( ). Isso não quer dizer que não haja nenhum publicado. | AdminPainelAvisos.tsx:159 | erro | AdminPainelAvisos.tsx:166 |
| botão ou clique | Botao: Tentar de novo [onClick={carregar}] | AdminPainelAvisos.tsx:159 | erro | AdminPainelAvisos.tsx:166 (AdminPecas.tsx, FaixaNaoLido) |
| aviso ou selo | inativo | AdminPainelAvisos.tsx:180 | NÃO (!lido) E NÃO (erro) E NÃO (visiveis.length === 0) E !av.ativo | AdminPainelAvisos.tsx:187 |
| aviso ou selo | expirado | AdminPainelAvisos.tsx:181 | NÃO (!lido) E NÃO (erro) E NÃO (visiveis.length === 0) E venceu | AdminPainelAvisos.tsx:188 |
| botão ou clique | Botao: {`Editar o aviso ${av.titulo}`} [onClick={() => iniciarEdicao(av)}] | AdminPainelAvisos.tsx:191 | NÃO (!lido) E NÃO (erro) E NÃO (visiveis.length === 0) E meu E disabled={ocupado} | AdminPainelAvisos.tsx:198 |
| botão ou clique | Botao: {`${av.ativo ? 'Desativar' : 'Reativar'} o aviso ${av.titulo}`} [onClick={() => alternarAtivo(av)}] | AdminPainelAvisos.tsx:192 | NÃO (!lido) E NÃO (erro) E NÃO (visiveis.length === 0) E meu E disabled={ocupado} | AdminPainelAvisos.tsx:199 |
| botão ou clique | Botao: {`Excluir o aviso ${av.titulo}`} [onClick={() => excluir(av)}] | AdminPainelAvisos.tsx:193 | NÃO (!lido) E NÃO (erro) E NÃO (visiveis.length === 0) E meu E disabled={ocupado} | AdminPainelAvisos.tsx:200 |

## src/AdminPainelContratos.tsx (33)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| mensagem | 'Não foi possível concluir: ' + explicarErroDoBanco(e) | AdminPainelContratos.tsx:95 | sempre | AdminPainelContratos.tsx:100 |
| mensagem | m | AdminPainelContratos.tsx:104 | se m | AdminPainelContratos.tsx:109 |
| mensagem | 'Informe o tipo e o nome do contrato.' | AdminPainelContratos.tsx:112 | se !tipo \|\| !nome | AdminPainelContratos.tsx:117 |
| mensagem | 'Anexe o arquivo do contrato.' | AdminPainelContratos.tsx:113 | se modal.mode === 'novo' && !arquivo | AdminPainelContratos.tsx:118 |
| mensagem | m | AdminPainelContratos.tsx:114 | se arquivo E se m | AdminPainelContratos.tsx:119 |
| mensagem | `Já existe o contrato "${igual.nome}" no tipo "${igual.tipo}"${igual.ativo === false ? ' (inativo: ative-o em… | AdminPainelContratos.tsx:118 | se igual | AdminPainelContratos.tsx:123 |
| mensagem | `Não foi possível enviar o arquivo: ${explicarErroDeEnvio(up.erro, arquivo)}` | AdminPainelContratos.tsx:124 | se arquivo E se up.erro \|\| !up.valor | AdminPainelContratos.tsx:129 |
| mensagem | `Não foi possível salvar o contrato: ${r.error ? explicarErroDoBanco(r.error) : 'o banco não aplicou a mudanç… | AdminPainelContratos.tsx:139 | se r.error \|\| (r.data \|\| []).length === 0 | AdminPainelContratos.tsx:144 |
| mensagem | modal.mode === 'novo' ? `Contrato "${nome}" criado.` : `Contrato "${nome}" atualizado.` | AdminPainelContratos.tsx:142 | sempre | AdminPainelContratos.tsx:147 |
| mensagem | `Não foi possível ${desativando ? 'desativar' : 'ativar'} o contrato "${c.nome}": ${error ? explicarErroDoBan… | AdminPainelContratos.tsx:149 | se error \|\| (data \|\| []).length === 0 | AdminPainelContratos.tsx:154 |
| mensagem | `Contrato "${c.nome}" ${desativando ? 'desativado' : 'ativado'}.` | AdminPainelContratos.tsx:150 | sempre | AdminPainelContratos.tsx:155 |
| aviso ou selo | Modelos de contrato para usar conforme a demanda (prestação de serviço, comodato, confidencialidade, etc). O … | AdminPainelContratos.tsx:157 | sempre | AdminPainelContratos.tsx:161 (texto embaixo do título) |
| aviso ou selo | Não foi possível ler os contratos ( ). Isso não quer dizer que não haja nenhum cadastrado. Enquanto não forem… | AdminPainelContratos.tsx:159 | erro | AdminPainelContratos.tsx:163 |
| botão ou clique | Botao: Tentar de novo [onClick={ler}] | AdminPainelContratos.tsx:159 | erro | AdminPainelContratos.tsx:163 (AdminPecas.tsx, FaixaNaoLido) |
| botão ou clique | Botao: Novo Contrato Padrão [onClick={abrirNovo}] | AdminPainelContratos.tsx:164 | disabled={travado} | AdminPainelContratos.tsx:160 |
| aba ou filtro | Chips {[{ id: TODOS, rotulo: 'Todos' }, ...tipos.map(t => ({ id: t, rotulo: t }))]} | AdminPainelContratos.tsx:168 | tipos.length > 0 | AdminPainelContratos.tsx:171 |
| coluna | Tipo | AdminPainelContratos.tsx:179 | NÃO (!lido) E NÃO (erro) E NÃO (contratos.length === 0) | AdminPainelContratos.tsx:182 |
| coluna | Nome | AdminPainelContratos.tsx:180 | NÃO (!lido) E NÃO (erro) E NÃO (contratos.length === 0) | AdminPainelContratos.tsx:183 |
| coluna | Descrição | AdminPainelContratos.tsx:181 | NÃO (!lido) E NÃO (erro) E NÃO (contratos.length === 0) | AdminPainelContratos.tsx:184 |
| coluna | Status | AdminPainelContratos.tsx:182 | NÃO (!lido) E NÃO (erro) E NÃO (contratos.length === 0) | AdminPainelContratos.tsx:185 |
| coluna | Ações | AdminPainelContratos.tsx:183 | NÃO (!lido) E NÃO (erro) E NÃO (contratos.length === 0) | AdminPainelContratos.tsx:186 |
| aviso ou selo | Ativo Inativo | AdminPainelContratos.tsx:193 | NÃO (!lido) E NÃO (erro) E NÃO (contratos.length === 0) | AdminPainelContratos.tsx:196 |
| botão ou clique | Botao: Desativar Ativar [onClick={() => alternarAtivo(c)}] | AdminPainelContratos.tsx:199 | NÃO (!lido) E NÃO (erro) E NÃO (contratos.length === 0) E disabled={travado} | AdminPainelContratos.tsx:202 |
| botão ou clique | Botao: {`Editar o contrato ${c.nome}`} [onClick={() => abrirEditar(c)}] | AdminPainelContratos.tsx:200 | NÃO (!lido) E NÃO (erro) E NÃO (contratos.length === 0) E disabled={travado} | AdminPainelContratos.tsx:203 |
| janela | "modal-overlay" | AdminPainelContratos.tsx:213 | modal | AdminPainelContratos.tsx:215 |
| botão ou clique | Botao: "Fechar" [onClick={fechar}] | AdminPainelContratos.tsx:217 | modal E disabled={ocupado} | AdminPainelContratos.tsx:215 (o X; gravando, não fecha) |
| campo | input "Ex: Prestação de Serviço" | AdminPainelContratos.tsx:223 | modal | AdminPainelContratos.tsx:223 |
| campo | input "Nome/título do modelo" | AdminPainelContratos.tsx:228 | modal | AdminPainelContratos.tsx:228 |
| campo | textarea "Quando usar este modelo (opcional)" | AdminPainelContratos.tsx:233 | modal | AdminPainelContratos.tsx:233 |
| campo | input | AdminPainelContratos.tsx:238 | modal | AdminPainelContratos.tsx:238 |
| botão ou clique | Botao: Trocar o arquivo Escolher o arquivo [onClick={() => refArquivo.current?.click()}] | AdminPainelContratos.tsx:239 | modal E disabled={ocupado} | AdminPainelContratos.tsx:239 |
| botão ou clique | Botao: Cancelar [onClick={fechar}] | AdminPainelContratos.tsx:248 | modal E disabled={ocupado} | AdminPainelContratos.tsx:218 |
| botão ou clique | Botao: Salvando… Salvar contrato [onClick={salvar}] | AdminPainelContratos.tsx:249 | modal E disabled={ocupado} | AdminPainelContratos.tsx:217 |

## src/AdminPainelDados.tsx (32)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| pergunta | `Deletar ${ids.length} registro(s) selecionado(s)?\n\nVocê poderá restaurar por até 24h na aba Lixeira.` | AdminPainelDados.tsx:266 | sempre | AdminPainelDados.tsx:268 |
| mensagem | `Nada foi deletado: não foi possível guardar a cópia na Lixeira (${bk.erro}).` | AdminPainelDados.tsx:271 | se !bk.ok | AdminPainelDados.tsx:273 |
| mensagem | `Não foi possível deletar: ${error ? explicarErroDoBanco(error) : 'o banco não apagou nenhum registro (você n… | AdminPainelDados.tsx:276 | se error \|\| apagados.size === 0 | AdminPainelDados.tsx:278 |
| mensagem | `Só ${apagados.size} de ${ids.length} registro(s) foram deletados; os outros continuam na tabela.` | AdminPainelDados.tsx:282 | se apagados.size < ids.length | AdminPainelDados.tsx:284 |
| mensagem | `${apagados.size} registro(s) deletado(s). A cópia fica na Lixeira por 24 horas.` | AdminPainelDados.tsx:283 | sempre | AdminPainelDados.tsx:285 |
| mensagem | 'Não foi possível concluir: ' + explicarErroDoBanco(e) | AdminPainelDados.tsx:285 | sempre | AdminPainelDados.tsx:287 |
| pergunta | `Limpar a tabela inteira "${nome}"?\n\nIsso vai deletar ${quanto} da tabela ${nome}.${total == null ? ' Não f… | AdminPainelDados.tsx:298 | sempre | AdminPainelDados.tsx:300 |
| mensagem | `Nada foi deletado: não foi possível ler os registros para guardar a cópia na Lixeira (${explicarErroDoBanco(… | AdminPainelDados.tsx:302 | se erroLer | AdminPainelDados.tsx:304 |
| mensagem | `Nada foi deletado: não foi possível guardar a cópia na Lixeira (${bk.erro}).` | AdminPainelDados.tsx:304 | se !bk.ok | AdminPainelDados.tsx:306 |
| mensagem | `A tabela "${nome}" já estava vazia.` | AdminPainelDados.tsx:308 | se error \|\| !count E se !(todos \|\| []).length && !error | AdminPainelDados.tsx:310 |
| mensagem | `Não foi possível limpar: ${error ? explicarErroDoBanco(error) : 'o banco não apagou nenhum registro (você nã… | AdminPainelDados.tsx:310 | se error \|\| !count | AdminPainelDados.tsx:312 |
| mensagem | `Só ${num(count)} de ${num(total)} registro(s) de "${nome}" foram deletados; os outros continuam na tabela.` | AdminPainelDados.tsx:314 | se total != null && count < total | AdminPainelDados.tsx:316 |
| mensagem | `${num(count)} registro(s) de "${nome}" deletado(s). ${num(copiados)} foram para a Lixeira (24 horas)${count … | AdminPainelDados.tsx:315 | sempre | AdminPainelDados.tsx:317 |
| mensagem | 'Não foi possível concluir: ' + explicarErroDoBanco(e) | AdminPainelDados.tsx:317 | sempre | AdminPainelDados.tsx:319 |
| aviso ou selo | Não foi possível contar 1 tabela `${faltaContar} tabelas` (aparecem com —). Isso não quer dizer que estejam v… | AdminPainelDados.tsx:328 | faltaContar > 0 | AdminPainelDados.tsx:330 |
| botão ou clique | Botao: Tentar de novo [onClick={contar}] | AdminPainelDados.tsx:328 | faltaContar > 0 | AdminPainelDados.tsx:330 (AdminPecas.tsx, FaixaNaoLido) |
| aba ou filtro | Chips {TABELAS_CONFIG.map(t => ({ id: t.id, rotulo: t.label, titulo: t.desc, contagem: contagens[t.id] === un… | AdminPainelDados.tsx:332 | sempre | AdminPainelDados.tsx:334 |
| botão ou clique | Botao: Aguarde… `Deletar ${selecionados.size} selecionado(s)` [onClick={deletarSelecionados}] | AdminPainelDados.tsx:337 | algumSelecionado E disabled={travado} | AdminPainelDados.tsx:339 |
| botão ou clique | Botao: Atualizar [onClick={lerLista}] | AdminPainelDados.tsx:340 | disabled={ocupado} | AdminPainelDados.tsx:342 |
| botão ou clique | Botao: Limpar tabela toda [onClick={limparTabela}] | AdminPainelDados.tsx:341 | disabled={travado} | AdminPainelDados.tsx:343 |
| aviso ou selo | <Faixa tom="erro"> | AdminPainelDados.tsx:345 | avisoValores | AdminPainelDados.tsx:347 |
| aviso ou selo | Não foi possível ler os registros desta tabela ( ). Isso não quer dizer que ela esteja vazia. Enquanto não fo… | AdminPainelDados.tsx:347 | erroLista | AdminPainelDados.tsx:349 |
| botão ou clique | Botao: Tentar de novo [onClick={lerLista}] | AdminPainelDados.tsx:347 | erroLista | AdminPainelDados.tsx:330 (AdminPecas.tsx, FaixaNaoLido) |
| aviso ou selo | A lista mostra os mais recentes de . Os outros não aparecem aqui e não podem ser selecionados (só "Limpar tab… | AdminPainelDados.tsx:352 | !erroLista && !carregando && total != null && total > registros.length && registros.length >= LIMITE_LISTA | AdminPainelDados.tsx:354 |
| aviso ou selo | selecionado(s) | AdminPainelDados.tsx:358 | algumSelecionado | AdminPainelDados.tsx:357 |
| coluna | (sem texto) | AdminPainelDados.tsx:367 | NÃO (carregando) E NÃO (erroLista) E NÃO (registros.length === 0) | AdminPainelDados.tsx:365 |
| campo | input "Selecionar todos os registros" | AdminPainelDados.tsx:367 | NÃO (carregando) E NÃO (erroLista) E NÃO (registros.length === 0) | AdminPainelDados.tsx:365 |
| coluna | Data | AdminPainelDados.tsx:368 | NÃO (carregando) E NÃO (erroLista) E NÃO (registros.length === 0) | AdminPainelDados.tsx:366 |
| coluna | Resumo | AdminPainelDados.tsx:369 | NÃO (carregando) E NÃO (erroLista) E NÃO (registros.length === 0) | AdminPainelDados.tsx:367 |
| botão ou clique | tr: [onClick={() => alternar(r.id)}] | AdminPainelDados.tsx:376 | NÃO (carregando) E NÃO (erroLista) E NÃO (registros.length === 0) | AdminPainelDados.tsx:374 |
| botão ou clique | td: [onClick={e => e.stopPropagation()}] | AdminPainelDados.tsx:377 | NÃO (carregando) E NÃO (erroLista) E NÃO (registros.length === 0) | AdminPainelDados.tsx:375 |
| campo | input "Selecionar este registro" | AdminPainelDados.tsx:378 | NÃO (carregando) E NÃO (erroLista) E NÃO (registros.length === 0) | AdminPainelDados.tsx:376 |

## src/AdminPainelDepartamentos.tsx (24)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| mensagem | 'Informe o nome e o gestor responsável.' | AdminPainelDepartamentos.tsx:66 | se !nome \|\| !form.gestor_id | AdminPainelDepartamentos.tsx:69 |
| mensagem | `Já existe um departamento chamado "${igual.nome}"${igual.ativo ? '' : ' (desativado)'}. Use outro nome${igua… | AdminPainelDepartamentos.tsx:68 | se igual | AdminPainelDepartamentos.tsx:71 |
| mensagem | `Não foi possível salvar: ${r.error ? explicarErroDoBanco(r.error) : 'o banco não aplicou a mudança (o depart… | AdminPainelDepartamentos.tsx:76 | se r.error \|\| (r.data \|\| []).length === 0 | AdminPainelDepartamentos.tsx:79 |
| mensagem | editando ? `Departamento "${nome}" atualizado.` : `Departamento "${nome}" criado.` | AdminPainelDepartamentos.tsx:79 | sempre | AdminPainelDepartamentos.tsx:82 |
| mensagem | 'Não foi possível concluir: ' + explicarErroDoBanco(e) | AdminPainelDepartamentos.tsx:82 | sempre | AdminPainelDepartamentos.tsx:85 |
| pergunta | `Desativar "${d.nome}"?\nOs pedidos de compra ligados a este departamento que ainda não passaram pela aprovaç… | AdminPainelDepartamentos.tsx:92 | d.ativo | AdminPainelDepartamentos.tsx:95 |
| mensagem | `Não foi possível ${d.ativo ? 'desativar' : 'ativar'} "${d.nome}": ${error ? explicarErroDoBanco(error) : 'o … | AdminPainelDepartamentos.tsx:96 | se error \|\| (data \|\| []).length === 0 | AdminPainelDepartamentos.tsx:99 |
| mensagem | 'Não foi possível concluir: ' + explicarErroDoBanco(e) | AdminPainelDepartamentos.tsx:98 | sempre | AdminPainelDepartamentos.tsx:101 |
| aviso ou selo | Cada pedido de compra pode ser vinculado a um departamento. Assim que a 1ª cotação de fornecedor é lançada ne… | AdminPainelDepartamentos.tsx:112 | sempre | AdminPainelDepartamentos.tsx:114 (texto embaixo do título) |
| aviso ou selo | Não foi possível ler os departamentos ( ). Isso não quer dizer que não haja nenhum cadastrado. Enquanto não f… | AdminPainelDepartamentos.tsx:116 | erro | AdminPainelDepartamentos.tsx:116 |
| botão ou clique | Botao: Tentar de novo [onClick={ler}] | AdminPainelDepartamentos.tsx:116 | erro | AdminPainelDepartamentos.tsx:116 (AdminPecas.tsx, FaixaNaoLido) |
| botão ou clique | Botao: Novo Departamento [onClick={abrirNovo}] | AdminPainelDepartamentos.tsx:121 | disabled={travado} | AdminPainelDepartamentos.tsx:113 |
| botão ou clique | form: Editar departamento Novo departamento Nome * Gestor responsável * Selecione... (inativo) Salvando… Salv… | AdminPainelDepartamentos.tsx:125 | showForm | AdminPainelDepartamentos.tsx:122 |
| campo | input "Ex: Engenharia, Produção" | AdminPainelDepartamentos.tsx:129 | showForm | AdminPainelDepartamentos.tsx:126 |
| campo | select "acn-dep-gestor" | AdminPainelDepartamentos.tsx:133 | showForm | AdminPainelDepartamentos.tsx:130 |
| botão ou clique | Botao: Cancelar [onClick={fechar}] | AdminPainelDepartamentos.tsx:145 | showForm E disabled={ocupado} | AdminPainelDepartamentos.tsx:142 |
| coluna | Nome | AdminPainelDepartamentos.tsx:155 | NÃO (!lido) E NÃO (erro) E NÃO (departamentos.length === 0) | AdminPainelDepartamentos.tsx:152 |
| coluna | Gestor responsável | AdminPainelDepartamentos.tsx:155 | NÃO (!lido) E NÃO (erro) E NÃO (departamentos.length === 0) | AdminPainelDepartamentos.tsx:152 |
| coluna | Situação | AdminPainelDepartamentos.tsx:155 | NÃO (!lido) E NÃO (erro) E NÃO (departamentos.length === 0) | AdminPainelDepartamentos.tsx:152 |
| coluna | Ações | AdminPainelDepartamentos.tsx:155 | NÃO (!lido) E NÃO (erro) E NÃO (departamentos.length === 0) | AdminPainelDepartamentos.tsx:152 |
| aviso ou selo | gestor inativo | AdminPainelDepartamentos.tsx:162 | NÃO (!lido) E NÃO (erro) E NÃO (departamentos.length === 0) E !gestorAtivo(d.gestor_id) | AdminPainelDepartamentos.tsx:159 |
| aviso ou selo | Ativo Inativo | AdminPainelDepartamentos.tsx:164 | NÃO (!lido) E NÃO (erro) E NÃO (departamentos.length === 0) | AdminPainelDepartamentos.tsx:161 |
| botão ou clique | Botao: Desativar Ativar [onClick={() => mudarAtivo(d)}] | AdminPainelDepartamentos.tsx:167 | NÃO (!lido) E NÃO (erro) E NÃO (departamentos.length === 0) E disabled={travado} | AdminPainelDepartamentos.tsx:164 |
| botão ou clique | Botao: {`Editar ${d.nome}`} [onClick={() => abrirEdicao(d)}] | AdminPainelDepartamentos.tsx:168 | NÃO (!lido) E NÃO (erro) E NÃO (departamentos.length === 0) E disabled={travado} | AdminPainelDepartamentos.tsx:165 |

## src/AdminPainelKPI.tsx (13)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| botão ou clique | Botao: Recalcular [onClick={ler}] | AdminPainelKPI.tsx:101 | sempre | AdminPainelKPI.tsx:99 |
| aviso ou selo | As metas e as tolerâncias são fixas no sistema, as mesmas do Dashboard: não dá para mudá-las por esta tela (p… | AdminPainelKPI.tsx:104 | sempre | AdminPainelKPI.tsx:100 (texto embaixo do título) |
| aviso ou selo | Não foi possível ler . Os setores que dependem dessa leitura aparecem como "Não lido": isso não quer dizer qu… | AdminPainelKPI.tsx:108 | motivo | AdminPainelKPI.tsx:102 |
| botão ou clique | Botao: Tentar de novo [onClick={ler}] | AdminPainelKPI.tsx:108 | motivo | AdminPainelKPI.tsx:102 (AdminPecas.tsx, FaixaNaoLido) |
| coluna | Setor | AdminPainelKPI.tsx:117 | NÃO (!lido) | AdminPainelKPI.tsx:110 |
| coluna | Indicador | AdminPainelKPI.tsx:118 | NÃO (!lido) | AdminPainelKPI.tsx:111 |
| coluna | Meta | AdminPainelKPI.tsx:119 | NÃO (!lido) | AdminPainelKPI.tsx:112 |
| coluna | Tolerância | AdminPainelKPI.tsx:120 | NÃO (!lido) | AdminPainelKPI.tsx:113 |
| coluna | Realizado | AdminPainelKPI.tsx:121 | NÃO (!lido) | AdminPainelKPI.tsx:114 |
| coluna | Qtd | AdminPainelKPI.tsx:122 | NÃO (!lido) | AdminPainelKPI.tsx:115 |
| coluna | Status | AdminPainelKPI.tsx:123 | NÃO (!lido) | AdminPainelKPI.tsx:116 |
| aviso ou selo | Não lido | AdminPainelKPI.tsx:139 | NÃO (!lido) E sem | AdminPainelKPI.tsx:132 |
| aviso ou selo | <Selo familia={st.familia}> | AdminPainelKPI.tsx:139 | NÃO (!lido) E NÃO (sem) | AdminPainelKPI.tsx:132 |

## src/AdminPainelLixeira.tsx (23)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| atualização periódica | intervaloVisivel(() => setAgora(Date.now()), 60000) | AdminPainelLixeira.tsx:111 | sempre | AdminPainelLixeira.tsx:115 |
| pergunta | `Restaurar este registro para "${nome}"?` | AdminPainelLixeira.tsx:118 | sempre | AdminPainelLixeira.tsx:122 |
| mensagem | ins.error.code === '23505' \|\| /duplicate key/i.test(ins.error.message \|\| '') ? `Não foi possível restaura… | AdminPainelLixeira.tsx:123 | se ins.error | AdminPainelLixeira.tsx:127 |
| mensagem | `O registro foi restaurado em "${nome}", mas não deu para marcar a cópia da lixeira como restaurada (${marca.… | AdminPainelLixeira.tsx:130 | se marca.error \|\| (marca.data \|\| []).length === 0 | AdminPainelLixeira.tsx:134 |
| mensagem | `Registro restaurado em "${nome}".` | AdminPainelLixeira.tsx:133 | sempre | AdminPainelLixeira.tsx:137 |
| mensagem | 'Não foi possível concluir: ' + explicarErroDoBanco(e) | AdminPainelLixeira.tsx:135 | sempre | AdminPainelLixeira.tsx:139 |
| pergunta | 'Remover permanentemente da lixeira? Esta ação não pode ser desfeita.' | AdminPainelLixeira.tsx:146 | sempre | AdminPainelLixeira.tsx:150 |
| mensagem | `Não foi possível remover da lixeira: ${r.error ? explicarErroDoBanco(r.error) : 'o banco não aplicou a mudan… | AdminPainelLixeira.tsx:149 | se r.error \|\| (r.data \|\| []).length === 0 | AdminPainelLixeira.tsx:153 |
| mensagem | 'Não foi possível concluir: ' + explicarErroDoBanco(e) | AdminPainelLixeira.tsx:151 | sempre | AdminPainelLixeira.tsx:155 |
| botão ou clique | Botao: Atualizar [onClick={ler}] | AdminPainelLixeira.tsx:166 | sempre | AdminPainelLixeira.tsx:167 |
| aviso ou selo | Os registros deletados ficam disponíveis para restauração por horas . Depois disso deixam de aparecer aqui e … | AdminPainelLixeira.tsx:169 | sempre | AdminPainelLixeira.tsx:168 (texto embaixo do título) |
| aviso ou selo | Não foi possível ler a lixeira ( ). Isso não quer dizer que ela esteja vazia. | AdminPainelLixeira.tsx:173 | erro | AdminPainelLixeira.tsx:170 |
| botão ou clique | Botao: Tentar de novo [onClick={ler}] | AdminPainelLixeira.tsx:173 | erro | AdminPainelLixeira.tsx:170 (AdminPecas.tsx, FaixaNaoLido) |
| aba ou filtro | Chips {[{ id: 'todos', rotulo: 'Todos', contagem: itens.length }, ...tabelas.map(t => ({ id: t, rotulo: rotul… | AdminPainelLixeira.tsx:178 | !erro && tabelas.length > 1 | AdminPainelLixeira.tsx:175 |
| coluna | Tabela | AdminPainelLixeira.tsx:188 | NÃO (carregando && itens.length === 0) E NÃO (erro) E NÃO (visiveis.length === 0) | AdminPainelLixeira.tsx:184 |
| coluna | Deletado em | AdminPainelLixeira.tsx:188 | NÃO (carregando && itens.length === 0) E NÃO (erro) E NÃO (visiveis.length === 0) | AdminPainelLixeira.tsx:184 |
| coluna | Expira em | AdminPainelLixeira.tsx:188 | NÃO (carregando && itens.length === 0) E NÃO (erro) E NÃO (visiveis.length === 0) | AdminPainelLixeira.tsx:184 |
| coluna | Registro | AdminPainelLixeira.tsx:188 | NÃO (carregando && itens.length === 0) E NÃO (erro) E NÃO (visiveis.length === 0) | AdminPainelLixeira.tsx:184 |
| coluna | Ações | AdminPainelLixeira.tsx:188 | NÃO (carregando && itens.length === 0) E NÃO (erro) E NÃO (visiveis.length === 0) | AdminPainelLixeira.tsx:184 |
| aviso ou selo | <Tag> | AdminPainelLixeira.tsx:196 | NÃO (carregando && itens.length === 0) E NÃO (erro) E NÃO (visiveis.length === 0) | AdminPainelLixeira.tsx:192 |
| aviso ou selo | {tempo.menosDeUmaHora ? 'Falta menos de 1 hora para sair da lixeira' : undefined} | AdminPainelLixeira.tsx:198 | NÃO (carregando && itens.length === 0) E NÃO (erro) E NÃO (visiveis.length === 0) | AdminPainelLixeira.tsx:194 |
| botão ou clique | Botao: Aguarde… Restaurar [onClick={() => restaurar(item)}] | AdminPainelLixeira.tsx:202 | NÃO (carregando && itens.length === 0) E NÃO (erro) E NÃO (visiveis.length === 0) E !tempo.expirado E disabled={ocupado != null} | AdminPainelLixeira.tsx:198 |
| botão ou clique | Botao: Remover [onClick={() => removerDaLixeira(item)}] | AdminPainelLixeira.tsx:203 | NÃO (carregando && itens.length === 0) E NÃO (erro) E NÃO (visiveis.length === 0) E disabled={ocupado != null} | AdminPainelLixeira.tsx:199 |

## src/AdminPainelLogs.tsx (8)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| botão ou clique | Botao: Atualizar [onClick={() => buscar(setor, opl)}] | AdminPainelLogs.tsx:66 | sempre | AdminPainelLogs.tsx:63 |
| aviso ou selo | Não foi possível ler o log de movimentações ( ). Isso não quer dizer que não houve movimentação. | AdminPainelLogs.tsx:70 | erro | AdminPainelLogs.tsx:66 |
| botão ou clique | Botao: Tentar de novo [onClick={() => buscar(setor, opl)}] | AdminPainelLogs.tsx:70 | erro | AdminPainelLogs.tsx:66 (AdminPecas.tsx, FaixaNaoLido) |
| botão ou clique | form: Filtrar por setor Todos os setores Filtrar por OP Filtrar [onSubmit={e => { e.preventDefault(); buscar(… | AdminPainelLogs.tsx:75 | sempre | AdminPainelLogs.tsx:70 |
| campo | select "acn-log-setor" | AdminPainelLogs.tsx:78 | sempre | AdminPainelLogs.tsx:73 |
| campo | input "ex: 1324" | AdminPainelLogs.tsx:85 | sempre | AdminPainelLogs.tsx:80 |
| coluna | (sem texto) | AdminPainelLogs.tsx:94 | NÃO (carregando) E NÃO (erro) E NÃO (logs.length === 0) | AdminPainelLogs.tsx:89 |
| aviso ou selo | <Tag> | AdminPainelLogs.tsx:100 | NÃO (carregando) E NÃO (erro) E NÃO (logs.length === 0) | AdminPainelLogs.tsx:95 |

## src/AdminPainelNotificacoes.tsx (15)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| mensagem | 'Escolha o perfil e a pessoa.' | AdminPainelNotificacoes.tsx:55 | se !novo.perfil \|\| !novo.usuario_id | AdminPainelNotificacoes.tsx:59 |
| mensagem | error.code === '23505' \|\| /duplicate key/i.test(error.message \|\| '') ? `${nomeDe(novo.usuario_id)} já res… | AdminPainelNotificacoes.tsx:60 | se error | AdminPainelNotificacoes.tsx:64 |
| mensagem | `${nomeDe(novo.usuario_id)} agora responde por "${novo.perfil}".` | AdminPainelNotificacoes.tsx:65 | sempre | AdminPainelNotificacoes.tsx:69 |
| mensagem | 'Não foi possível concluir: ' + explicarErroDoBanco(e) | AdminPainelNotificacoes.tsx:68 | sempre | AdminPainelNotificacoes.tsx:72 |
| pergunta | `Tirar ${nome} da lista de quem responde por "${r.perfil}"?\nEla deixa de receber os avisos (Menções) desse p… | AdminPainelNotificacoes.tsx:78 | sempre | AdminPainelNotificacoes.tsx:82 |
| mensagem | `Não foi possível remover ${nome}: ${error ? explicarErroDoBanco(error) : 'o banco não aplicou a mudança (só … | AdminPainelNotificacoes.tsx:82 | se error \|\| (data \|\| []).length === 0 | AdminPainelNotificacoes.tsx:86 |
| mensagem | 'Não foi possível concluir: ' + explicarErroDoBanco(e) | AdminPainelNotificacoes.tsx:84 | sempre | AdminPainelNotificacoes.tsx:88 |
| aviso ou selo | Recebe os avisos (Menções) de um perfil sem ter esse perfil (ex.: PCP → quem cuida do PCP). As permissões da … | AdminPainelNotificacoes.tsx:99 | sempre | AdminPainelNotificacoes.tsx:101 (texto embaixo do título) |
| aviso ou selo | Não foi possível ler a lista de responsáveis ( ). Isso não quer dizer que ninguém esteja definido. Enquanto n… | AdminPainelNotificacoes.tsx:103 | erro | AdminPainelNotificacoes.tsx:103 |
| botão ou clique | Botao: Tentar de novo [onClick={ler}] | AdminPainelNotificacoes.tsx:103 | erro | AdminPainelNotificacoes.tsx:103 (AdminPecas.tsx, FaixaNaoLido) |
| aviso ou selo | inativo | AdminPainelNotificacoes.tsx:115 | NÃO (!lido) E NÃO (erro) E NÃO (responsaveis.length === 0) E r.usuario && r.usuario.ativo === false | AdminPainelNotificacoes.tsx:115 |
| botão ou clique | Botao: {`Remover ${r.usuario?.nome} de ${r.perfil}`} [onClick={() => remover(r)}] | AdminPainelNotificacoes.tsx:116 | NÃO (!lido) E NÃO (erro) E NÃO (responsaveis.length === 0) E disabled={travado} | AdminPainelNotificacoes.tsx:116 |
| botão ou clique | form: Perfil Perfil… Pessoa Pessoa… ( ) Adicionar [onSubmit={e => { e.preventDefault(); adicionar(); }}] | AdminPainelNotificacoes.tsx:121 | sempre | AdminPainelNotificacoes.tsx:121 |
| campo | select "Perfil" | AdminPainelNotificacoes.tsx:124 | disabled={!!erro \|\| !lido} | AdminPainelNotificacoes.tsx:124 |
| campo | select "Pessoa" | AdminPainelNotificacoes.tsx:131 | disabled={!!erro \|\| !lido} | AdminPainelNotificacoes.tsx:131 |

## src/AdminPainelPerfis.tsx (37)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| mensagem | 'Informe um nome para o perfil.' | AdminPainelPerfis.tsx:92 | se !nome | AdminPainelPerfis.tsx:103 |
| mensagem | `Já existe um perfil chamado "${igual.nome}". Use outro nome.` | AdminPainelPerfis.tsx:94 | se igual | AdminPainelPerfis.tsx:105 |
| pergunta | `Renomear o perfil "${modal.nome}" para "${nome}"?\n\n${frasePessoas(pessoas)} O perfil delas continua escrit… | AdminPainelPerfis.tsx:101 | se modal.mode === 'editar' && nome !== modal.nome E se pessoas === null \|\| pessoas.length > 0 | AdminPainelPerfis.tsx:112 |
| mensagem | `Não foi possível salvar: ${r.error ? explicarErroDoBanco(r.error) : 'o banco não aplicou a mudança (o perfil… | AdminPainelPerfis.tsx:113 | se r.error \|\| (r.data \|\| []).length === 0 | AdminPainelPerfis.tsx:124 |
| mensagem | modal.mode === 'novo' ? `Perfil "${nome}" criado.` : `Perfil "${nome}" atualizado.` | AdminPainelPerfis.tsx:116 | sempre | AdminPainelPerfis.tsx:127 |
| mensagem | 'Não foi possível concluir: ' + explicarErroDoBanco(e) | AdminPainelPerfis.tsx:119 | sempre | AdminPainelPerfis.tsx:130 |
| pergunta | `Excluir o perfil "${p.nome}"?\n\n${frasePessoas(pessoas)} As telas e permissões que elas já têm NÃO mudam (o… | AdminPainelPerfis.tsx:136 | sempre | AdminPainelPerfis.tsx:147 |
| mensagem | `Não foi possível excluir o perfil "${p.nome}": ${error ? explicarErroDoBanco(error) : 'o banco não aplicou a… | AdminPainelPerfis.tsx:138 | se error \|\| (data \|\| []).length === 0 | AdminPainelPerfis.tsx:149 |
| mensagem | `Perfil "${p.nome}" excluído.` | AdminPainelPerfis.tsx:139 | sempre | AdminPainelPerfis.tsx:150 |
| mensagem | 'Não foi possível concluir: ' + explicarErroDoBanco(e) | AdminPainelPerfis.tsx:141 | sempre | AdminPainelPerfis.tsx:152 |
| mensagem | 'Todos os perfis padrão já existem.' | AdminPainelPerfis.tsx:155 | se novos.length === 0 | AdminPainelPerfis.tsx:166 |
| pergunta | `Isso vai criar ${plural(novos.length, 'perfil padrão', 'perfis padrão')} que ainda não ${novos.length === 1 … | AdminPainelPerfis.tsx:158 | sempre | AdminPainelPerfis.tsx:169 |
| mensagem | `Não foi possível importar os perfis padrão: ${error ? explicarErroDoBanco(error) : 'o banco não confirmou to… | AdminPainelPerfis.tsx:160 | se error \|\| (data \|\| []).length !== novos.length | AdminPainelPerfis.tsx:171 |
| mensagem | `${plural(novos.length, 'perfil padrão criado', 'perfis padrão criados')}.` | AdminPainelPerfis.tsx:161 | sempre | AdminPainelPerfis.tsx:172 |
| mensagem | 'Não foi possível concluir: ' + explicarErroDoBanco(e) | AdminPainelPerfis.tsx:163 | sempre | AdminPainelPerfis.tsx:174 |
| aviso ou selo | Configure as permissões padrão de cada perfil. Ao clicar em ⚡ Aplicar permissões do perfil na tela de usuário… | AdminPainelPerfis.tsx:174 | sempre | AdminPainelPerfis.tsx:190 (texto embaixo do título) |
| aviso ou selo | Não foi possível ler os perfis ( ). Isso não quer dizer que não haja nenhum cadastrado. Enquanto não forem li… | AdminPainelPerfis.tsx:178 | erro | AdminPainelPerfis.tsx:223 |
| botão ou clique | Botao: Tentar de novo [onClick={ler}] | AdminPainelPerfis.tsx:178 | erro | AdminPainelPerfis.tsx:223 (AdminPecas.tsx, FaixaNaoLido) |
| botão ou clique | Botao: Importar Perfis Padrão [onClick={importarPadroes}] | AdminPainelPerfis.tsx:183 | disabled={travado} | AdminPainelPerfis.tsx:218 |
| botão ou clique | Botao: Novo Perfil [onClick={abrirNovo}] | AdminPainelPerfis.tsx:184 | disabled={travado} | AdminPainelPerfis.tsx:219 |
| coluna | Perfil | AdminPainelPerfis.tsx:195 | NÃO (!lido) E NÃO (erro) E NÃO (perfis.length === 0) | AdminPainelPerfis.tsx:238 |
| coluna | Descrição | AdminPainelPerfis.tsx:196 | NÃO (!lido) E NÃO (erro) E NÃO (perfis.length === 0) | AdminPainelPerfis.tsx:239 |
| coluna | Abas liberadas | AdminPainelPerfis.tsx:197 | NÃO (!lido) E NÃO (erro) E NÃO (perfis.length === 0) | AdminPainelPerfis.tsx:240 |
| coluna | Autoriza RH | AdminPainelPerfis.tsx:198 | NÃO (!lido) E NÃO (erro) E NÃO (perfis.length === 0) | AdminPainelPerfis.tsx:241 |
| coluna | Outras extras | AdminPainelPerfis.tsx:199 | NÃO (!lido) E NÃO (erro) E NÃO (perfis.length === 0) | AdminPainelPerfis.tsx:242 |
| coluna | Ações | AdminPainelPerfis.tsx:200 | NÃO (!lido) E NÃO (erro) E NÃO (perfis.length === 0) | AdminPainelPerfis.tsx:243 |
| aviso ou selo | Todas as abas | AdminPainelPerfis.tsx:212 | NÃO (!lido) E NÃO (erro) E NÃO (perfis.length === 0) E n >= IDS_DAS_ABAS.length | AdminPainelPerfis.tsx:183 |
| aviso ou selo | aba abas | AdminPainelPerfis.tsx:213 | NÃO (!lido) E NÃO (erro) E NÃO (perfis.length === 0) E NÃO (n >= IDS_DAS_ABAS.length) | AdminPainelPerfis.tsx:183 |
| aviso ou selo | Autoriza | AdminPainelPerfis.tsx:215 | NÃO (!lido) E NÃO (erro) E NÃO (perfis.length === 0) E p.pode_autorizar_rh | AdminPainelPerfis.tsx:251 |
| botão ou clique | Botao: {`Editar ${p.nome}`} [onClick={() => abrirEditar(p)}] | AdminPainelPerfis.tsx:219 | NÃO (!lido) E NÃO (erro) E NÃO (perfis.length === 0) E disabled={travado} | AdminPainelPerfis.tsx:255 |
| botão ou clique | Botao: {`Excluir ${p.nome}`} [onClick={() => excluir(p)}] | AdminPainelPerfis.tsx:220 | NÃO (!lido) E NÃO (erro) E NÃO (perfis.length === 0) E disabled={travado} | AdminPainelPerfis.tsx:256 |
| janela | "modal-overlay" | AdminPainelPerfis.tsx:233 | modal | AdminPainelPerfis.tsx:268 |
| botão ou clique | Botao: "Fechar" [onClick={fechar}] | AdminPainelPerfis.tsx:237 | modal E disabled={ocupado} | AdminPainelPerfis.tsx:269 (o X; gravando, não fecha) |
| campo | input "acn-perf-nome" | AdminPainelPerfis.tsx:243 | modal | AdminPainelPerfis.tsx:277 |
| campo | input "Ex: Acesso ao módulo de Engenharia e Demandas Avulsas" | AdminPainelPerfis.tsx:247 | modal | AdminPainelPerfis.tsx:281 |
| botão ou clique | Botao: Cancelar [onClick={fechar}] | AdminPainelPerfis.tsx:254 | modal E disabled={ocupado} | AdminPainelPerfis.tsx:272 |
| botão ou clique | Botao: Salvando… Salvar perfil [onClick={salvar}] | AdminPainelPerfis.tsx:255 | modal E disabled={ocupado} | AdminPainelPerfis.tsx:271 |

## src/AdminPainelPlataformas.tsx (36)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| mensagem | 'Não foi possível concluir: ' + explicarErroDoBanco(e) | AdminPainelPlataformas.tsx:96 | sempre | AdminPainelPlataformas.tsx:101 |
| mensagem | 'Informe o nome da plataforma.' | AdminPainelPlataformas.tsx:103 | se !nome | AdminPainelPlataformas.tsx:108 |
| mensagem | 'O desconto precisa ser um número de 0 a 100.' | AdminPainelPlataformas.tsx:104 | se !pctValido(form.desconto_pct) | AdminPainelPlataformas.tsx:109 |
| mensagem | 'A retenção precisa ser um número de 0 a 100.' | AdminPainelPlataformas.tsx:105 | se !pctValido(form.retencao_pct) | AdminPainelPlataformas.tsx:110 |
| mensagem | `Já existe uma plataforma chamada "${igual.nome}"${igual.ativo === false ? ' (inativa: reative-a em vez de cr… | AdminPainelPlataformas.tsx:107 | se igual | AdminPainelPlataformas.tsx:112 |
| pergunta | `Mudar a plataforma "${o.nome}"?\n\n${fraseUso(n, 'elas passam a mostrar o nome e a calcular com o desconto e… | AdminPainelPlataformas.tsx:115 | se modal.mode === 'editar' E se mudou E se n === null \|\| n > 0 | AdminPainelPlataformas.tsx:120 |
| mensagem | `Não foi possível salvar a plataforma: ${r.error ? explicarErroDoBanco(r.error) : 'o banco não aplicou a muda… | AdminPainelPlataformas.tsx:123 | se r.error \|\| (r.data \|\| []).length === 0 | AdminPainelPlataformas.tsx:128 |
| mensagem | modal.mode === 'nova' ? `Plataforma "${nome}" criada.` : `Plataforma "${nome}" atualizada.` | AdminPainelPlataformas.tsx:126 | sempre | AdminPainelPlataformas.tsx:131 |
| pergunta | `Excluir a plataforma "${p.nome}"?\n\n${fraseUso(n, 'elas passam a abrir SEM a plataforma (sem desconto nem r… | AdminPainelPlataformas.tsx:132 | sempre | AdminPainelPlataformas.tsx:137 |
| mensagem | `Não foi possível excluir a plataforma "${p.nome}": ${error ? explicarErroDoBanco(error) : 'o banco não aplic… | AdminPainelPlataformas.tsx:134 | se error \|\| (data \|\| []).length === 0 | AdminPainelPlataformas.tsx:139 |
| mensagem | `Plataforma "${p.nome}" excluída.` | AdminPainelPlataformas.tsx:135 | sempre | AdminPainelPlataformas.tsx:140 |
| pergunta | `Desativar a plataforma "${p.nome}"?\n\n${fraseUso(n, 'elas passam a abrir SEM a plataforma (a lista da Forma… | AdminPainelPlataformas.tsx:142 | se desativando E (n === null \|\| n > 0) | AdminPainelPlataformas.tsx:147 |
| mensagem | `Não foi possível ${desativando ? 'desativar' : 'ativar'} a plataforma "${p.nome}": ${error ? explicarErroDoB… | AdminPainelPlataformas.tsx:145 | se error \|\| (data \|\| []).length === 0 | AdminPainelPlataformas.tsx:150 |
| mensagem | `Plataforma "${p.nome}" ${desativando ? 'desativada' : 'ativada'}.` | AdminPainelPlataformas.tsx:146 | sempre | AdminPainelPlataformas.tsx:151 |
| aviso ou selo | Plataformas homologadas pelos órgãos públicos para gestão de contratação (NEO, QFrotas, Prime...). O desconto… | AdminPainelPlataformas.tsx:155 | sempre | AdminPainelPlataformas.tsx:159 (texto embaixo do título) |
| aviso ou selo | Não foi possível ler as plataformas ( ). Isso não quer dizer que não haja nenhuma cadastrada. Enquanto não fo… | AdminPainelPlataformas.tsx:159 | erro | AdminPainelPlataformas.tsx:161 |
| botão ou clique | Botao: Tentar de novo [onClick={ler}] | AdminPainelPlataformas.tsx:159 | erro | AdminPainelPlataformas.tsx:161 (AdminPecas.tsx, FaixaNaoLido) |
| aviso ou selo | Não foi possível contar em quantas formações de preço cada plataforma é usada. A coluna "Formações" fica em b… | AdminPainelPlataformas.tsx:164 | lido && !erro && uso === null | AdminPainelPlataformas.tsx:166 |
| botão ou clique | Botao: Nova Plataforma [onClick={abrirNova}] | AdminPainelPlataformas.tsx:167 | disabled={travado} | AdminPainelPlataformas.tsx:158 |
| coluna | Plataforma | AdminPainelPlataformas.tsx:176 | NÃO (!lido) E NÃO (erro) E NÃO (plataformas.length === 0) | AdminPainelPlataformas.tsx:175 |
| coluna | Desconto | AdminPainelPlataformas.tsx:177 | NÃO (!lido) E NÃO (erro) E NÃO (plataformas.length === 0) | AdminPainelPlataformas.tsx:176 |
| coluna | Retenção | AdminPainelPlataformas.tsx:178 | NÃO (!lido) E NÃO (erro) E NÃO (plataformas.length === 0) | AdminPainelPlataformas.tsx:177 |
| coluna | Formações | AdminPainelPlataformas.tsx:179 | NÃO (!lido) E NÃO (erro) E NÃO (plataformas.length === 0) | AdminPainelPlataformas.tsx:178 |
| coluna | Status | AdminPainelPlataformas.tsx:180 | NÃO (!lido) E NÃO (erro) E NÃO (plataformas.length === 0) | AdminPainelPlataformas.tsx:179 |
| coluna | Ações | AdminPainelPlataformas.tsx:181 | NÃO (!lido) E NÃO (erro) E NÃO (plataformas.length === 0) | AdminPainelPlataformas.tsx:180 |
| aviso ou selo | Ativa Inativa | AdminPainelPlataformas.tsx:192 | NÃO (!lido) E NÃO (erro) E NÃO (plataformas.length === 0) | AdminPainelPlataformas.tsx:191 |
| botão ou clique | Botao: Desativar Ativar [onClick={() => alternarAtivo(p)}] | AdminPainelPlataformas.tsx:195 | NÃO (!lido) E NÃO (erro) E NÃO (plataformas.length === 0) E disabled={travado} | AdminPainelPlataformas.tsx:194 |
| botão ou clique | Botao: {`Editar ${p.nome}`} [onClick={() => abrirEditar(p)}] | AdminPainelPlataformas.tsx:196 | NÃO (!lido) E NÃO (erro) E NÃO (plataformas.length === 0) E disabled={travado} | AdminPainelPlataformas.tsx:195 |
| botão ou clique | Botao: {`Excluir ${p.nome}`} [onClick={() => excluir(p)}] | AdminPainelPlataformas.tsx:197 | NÃO (!lido) E NÃO (erro) E NÃO (plataformas.length === 0) E disabled={travado} | AdminPainelPlataformas.tsx:196 |
| janela | "modal-overlay" | AdminPainelPlataformas.tsx:210 | modal | AdminPainelPlataformas.tsx:208 |
| botão ou clique | Botao: "Fechar" [onClick={fechar}] | AdminPainelPlataformas.tsx:214 | modal E disabled={ocupado} | AdminPainelPlataformas.tsx:208 (o X; gravando, não fecha) |
| campo | input "Ex: NEO, QFrotas, Prime" | AdminPainelPlataformas.tsx:220 | modal | AdminPainelPlataformas.tsx:216 |
| campo | input "acn-plat-desc" | AdminPainelPlataformas.tsx:224 | modal | AdminPainelPlataformas.tsx:220 |
| campo | input "acn-plat-ret" | AdminPainelPlataformas.tsx:228 | modal | AdminPainelPlataformas.tsx:224 |
| botão ou clique | Botao: Cancelar [onClick={fechar}] | AdminPainelPlataformas.tsx:233 | modal E disabled={ocupado} | AdminPainelPlataformas.tsx:211 |
| botão ou clique | Botao: Salvando… Salvar plataforma [onClick={salvar}] | AdminPainelPlataformas.tsx:234 | modal E disabled={ocupado} | AdminPainelPlataformas.tsx:210 |

## src/AdminPainelUsuarios.tsx (73)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| mensagem | 'Não foi possível concluir: ' + explicarErroDoBanco(e) | AdminPainelUsuarios.tsx:144 | sempre | AdminPainelUsuarios.tsx:155 |
| mensagem | 'Não foi possível ler os modelos de perfil, então não dá para aplicar um (aplicaria o padrão do código no lug… | AdminPainelUsuarios.tsx:153 | se erroModelos | AdminPainelUsuarios.tsx:164 |
| mensagem | `As telas foram trocadas pelas do perfil "${nomePerfil}" (${contarAbas(abas)} telas). Confira abaixo e clique… | AdminPainelUsuarios.tsx:160 | sempre | AdminPainelUsuarios.tsx:171 |
| mensagem | novo ? 'Preencha nome, e-mail e senha.' : 'Nome e e-mail são obrigatórios.' | AdminPainelUsuarios.tsx:211 | se !nome \|\| !email \|\| (novo && !senha) | AdminPainelUsuarios.tsx:222 |
| mensagem | 'Informe um e-mail válido (com @).' | AdminPainelUsuarios.tsx:212 | se !email.includes('@') | AdminPainelUsuarios.tsx:223 |
| mensagem | 'A senha precisa ter no mínimo 4 caracteres.' | AdminPainelUsuarios.tsx:214 | se senha.length > 0 && senha.length < 4 | AdminPainelUsuarios.tsx:225 |
| mensagem | recusaWhats | AdminPainelUsuarios.tsx:217 | se recusaWhats | AdminPainelUsuarios.tsx:228 |
| mensagem | novo ? 'Informe a sua senha (de Admin) para criar o usuário com senha.' : 'Informe a sua senha (de Admin) par… | AdminPainelUsuarios.tsx:218 | se senha.length > 0 && !senhaAdmin | AdminPainelUsuarios.tsx:229 |
| mensagem | repetido | AdminPainelUsuarios.tsx:220 | se repetido | AdminPainelUsuarios.tsx:231 |
| mensagem | 'Não foi possível conferir a sua senha de Admin: ' + explicarErroDoBanco(c.error) | AdminPainelUsuarios.tsx:226 | se novo E se c.error | AdminPainelUsuarios.tsx:237 |
| mensagem | 'Sua senha de Admin não confere.' | AdminPainelUsuarios.tsx:227 | se novo E se c.data !== true | AdminPainelUsuarios.tsx:238 |
| mensagem | `Não foi possível criar o usuário: ${r.error ? explicarErroDoBanco(r.error) : 'o banco não devolveu o cadastr… | AdminPainelUsuarios.tsx:232 | se novo E se r.error \|\| !r.data?.id | AdminPainelUsuarios.tsx:243 |
| mensagem | `O usuário "${nome}" foi criado, mas ficou SEM senha definida (${semSenha}). Abra "Editar" nele e defina a se… | AdminPainelUsuarios.tsx:234 | se novo E se semSenha | AdminPainelUsuarios.tsx:245 |
| mensagem | `Usuário "${nome}" criado.` | AdminPainelUsuarios.tsx:235 | se novo | AdminPainelUsuarios.tsx:246 |
| mensagem | m | AdminPainelUsuarios.tsx:244 | se u.perfil === 'Admin' && form.perfil !== 'Admin' E se m | AdminPainelUsuarios.tsx:255 |
| mensagem | 'Esse gestor tem esta pessoa como gestor (direta ou indiretamente): um seria gestor do outro. Escolha outra p… | AdminPainelUsuarios.tsx:247 | se (form.gestor_id \|\| null) !== (u.gestor_id \|\| null) && form.gestor_id && fechariaLacoDeGestor(u.id, form.gestor_id, usuarios) | AdminPainelUsuarios.tsx:258 |
| mensagem | `Não foi possível definir a senha: ${m}` | AdminPainelUsuarios.tsx:252 | se senha.length >= 4 E se m | AdminPainelUsuarios.tsx:263 |
| mensagem | `${senha.length >= 4 ? 'A nova senha JÁ foi definida, mas o resto do cadastro não foi gravado: ' : 'Não foi p… | AdminPainelUsuarios.tsx:259 | se r.error \|\| (r.data \|\| []).length === 0 | AdminPainelUsuarios.tsx:270 |
| mensagem | `Nome alterado para ${nome}. Os registros da pessoa acompanham o nome novo pelo ID (não foi possível ler quan… | AdminPainelUsuarios.tsx:267 | se renomeou E se g.error \|\| !g.data | AdminPainelUsuarios.tsx:278 |
| mensagem | `Nome alterado para ${nome}: ${Number(g.data.registros).toLocaleString('pt-BR')} registros (responsável, cria… | AdminPainelUsuarios.tsx:268 | se renomeou | AdminPainelUsuarios.tsx:279 |
| mensagem | `Usuário "${nome}" atualizado.` | AdminPainelUsuarios.tsx:269 | sempre | AdminPainelUsuarios.tsx:280 |
| mensagem | 'Este usuário está inativo — reative antes de testar com a sessão dele.' | AdminPainelUsuarios.tsx:277 | se !u.ativo | AdminPainelUsuarios.tsx:288 |
| pergunta | `Acessar o sistema como "${u.nome}" (${u.perfil})?\n\nVocê pode voltar a qualquer momento pelo botão "Voltar … | AdminPainelUsuarios.tsx:278 | sempre | AdminPainelUsuarios.tsx:289 |
| mensagem | `Não foi possível ligar o "Ver como" no banco: ${ligou.erro \|\| 'sem resposta'}. Nada foi trocado.` | AdminPainelUsuarios.tsx:282 | se !ligou.ok | AdminPainelUsuarios.tsx:293 |
| mensagem | 'Não foi possível trocar a sessão neste navegador: ' + (e?.message \|\| e) | AdminPainelUsuarios.tsx:306 | sempre | AdminPainelUsuarios.tsx:317 |
| pergunta | `Excluir permanentemente "${u.nome}"? Esta ação não pode ser desfeita.` | AdminPainelUsuarios.tsx:311 | sempre | AdminPainelUsuarios.tsx:322 |
| mensagem | `"${u.nome}" tem histórico no sistema (registros de auditoria, responsabilidades ou pessoas que ela gerencia)… | AdminPainelUsuarios.tsx:315 | se r.error?.code === '23503' \|\| /foreign key/i.test(String(r.error?.message \|\| '')) | AdminPainelUsuarios.tsx:326 |
| mensagem | `Não foi possível excluir "${u.nome}": ${r.error ? explicarErroDoBanco(r.error) : 'o banco não aplicou a excl… | AdminPainelUsuarios.tsx:317 | se r.error \|\| (r.data \|\| []).length === 0 | AdminPainelUsuarios.tsx:328 |
| mensagem | `Usuário "${u.nome}" excluído.` | AdminPainelUsuarios.tsx:318 | sempre | AdminPainelUsuarios.tsx:329 |
| mensagem | 'Você não pode desativar o seu próprio usuário: peça a outro Admin.' | AdminPainelUsuarios.tsx:324 | se desativando E se String(u.id) === String(eu()?.id) | AdminPainelUsuarios.tsx:335 |
| mensagem | m | AdminPainelUsuarios.tsx:326 | se desativando E se m | AdminPainelUsuarios.tsx:337 |
| pergunta | `Desativar "${u.nome}"? Ela deixa de entrar no sistema. O cadastro e o histórico ficam, e dá para reativar de… | AdminPainelUsuarios.tsx:327 | se desativando | AdminPainelUsuarios.tsx:338 |
| mensagem | `Não foi possível ${desativando ? 'desativar' : 'reativar'} "${u.nome}": ${r.error ? explicarErroDoBanco(r.er… | AdminPainelUsuarios.tsx:331 | se r.error \|\| (r.data \|\| []).length === 0 | AdminPainelUsuarios.tsx:342 |
| mensagem | `Usuário "${u.nome}" ${desativando ? 'desativado' : 'reativado'}.` | AdminPainelUsuarios.tsx:332 | sempre | AdminPainelUsuarios.tsx:343 |
| mensagem | m | AdminPainelUsuarios.tsx:339 | se perfil !== 'Admin' E se m | AdminPainelUsuarios.tsx:350 |
| pergunta | `Trocar o perfil de "${u.nome}" de "${u.perfil \|\| 'sem perfil'}" para "${perfil}"?${perfil === 'Admin' ? '\… | AdminPainelUsuarios.tsx:341 | sempre | AdminPainelUsuarios.tsx:352 |
| mensagem | `Não foi possível trocar o perfil de "${u.nome}": ${r.error ? explicarErroDoBanco(r.error) : 'o banco não apl… | AdminPainelUsuarios.tsx:344 | se r.error \|\| (r.data \|\| []).length === 0 | AdminPainelUsuarios.tsx:355 |
| mensagem | `Perfil de "${u.nome}" trocado para "${perfil}".` | AdminPainelUsuarios.tsx:345 | sempre | AdminPainelUsuarios.tsx:356 |
| aviso ou selo | Não foi possível ler os usuários ( ). Isso não quer dizer que não haja nenhum cadastrado. Enquanto não forem … | AdminPainelUsuarios.tsx:356 | erro | AdminPainelUsuarios.tsx:419 |
| botão ou clique | Botao: Tentar de novo [onClick={ler}] | AdminPainelUsuarios.tsx:356 | erro | AdminPainelUsuarios.tsx:424 |
| aviso ou selo | Não foi possível ler os perfis criados no Admin ( ). Por enquanto só aparecem os perfis fixos e "Aplicar perm… | AdminPainelUsuarios.tsx:361 | !erro && erroModelos | AdminPainelUsuarios.tsx:424 |
| botão ou clique | Botao: Tentar de novo [onClick={ler}] | AdminPainelUsuarios.tsx:361 | !erro && erroModelos | AdminPainelUsuarios.tsx:424 |
| aba ou filtro | Chips {[{ id: 'lista', rotulo: 'Lista' }, { id: 'matriz', rotulo: 'Matriz: quem tem o quê' }, { id: 'historic… | AdminPainelUsuarios.tsx:366 | sempre | AdminPainelUsuarios.tsx:415 |
| botão ou clique | Botao: Novo usuário [onClick={abrirNovo}] | AdminPainelUsuarios.tsx:367 | visao === 'lista' E disabled={travado} | AdminPainelUsuarios.tsx:413 |
| coluna | Nome | AdminPainelUsuarios.tsx:377 | NÃO (!lido) E NÃO (erro) E visao === 'lista' E NÃO (usuarios.length === 0) | AdminPainelUsuarios.tsx:443 |
| coluna | E-mail | AdminPainelUsuarios.tsx:377 | NÃO (!lido) E NÃO (erro) E visao === 'lista' E NÃO (usuarios.length === 0) | AdminPainelUsuarios.tsx:443 |
| coluna | Perfil | AdminPainelUsuarios.tsx:377 | NÃO (!lido) E NÃO (erro) E visao === 'lista' E NÃO (usuarios.length === 0) | AdminPainelUsuarios.tsx:443 |
| coluna | WhatsApp | AdminPainelUsuarios.tsx:377 | NÃO (!lido) E NÃO (erro) E visao === 'lista' E NÃO (usuarios.length === 0) | AdminPainelUsuarios.tsx:443 |
| coluna | Abas | AdminPainelUsuarios.tsx:377 | NÃO (!lido) E NÃO (erro) E visao === 'lista' E NÃO (usuarios.length === 0) | AdminPainelUsuarios.tsx:443 |
| coluna | Status | AdminPainelUsuarios.tsx:377 | NÃO (!lido) E NÃO (erro) E visao === 'lista' E NÃO (usuarios.length === 0) | AdminPainelUsuarios.tsx:443 |
| coluna | Ações | AdminPainelUsuarios.tsx:377 | NÃO (!lido) E NÃO (erro) E visao === 'lista' E NÃO (usuarios.length === 0) | AdminPainelUsuarios.tsx:443 |
| campo | select {`Perfil de ${u.nome}`} | AdminPainelUsuarios.tsx:387 | NÃO (!lido) E NÃO (erro) E visao === 'lista' E NÃO (usuarios.length === 0) E disabled={travado} | AdminPainelUsuarios.tsx:367 |
| aviso ou selo | <Tag key={t}> | AdminPainelUsuarios.tsx:396 | NÃO (!lido) E NÃO (erro) E visao === 'lista' E NÃO (usuarios.length === 0) | AdminPainelUsuarios.tsx:403 |
| aviso ou selo | Ativo Inativo | AdminPainelUsuarios.tsx:399 | NÃO (!lido) E NÃO (erro) E visao === 'lista' E NÃO (usuarios.length === 0) | AdminPainelUsuarios.tsx:381 |
| botão ou clique | Botao: Editar [onClick={() => abrirEditar(u)}] | AdminPainelUsuarios.tsx:402 | NÃO (!lido) E NÃO (erro) E visao === 'lista' E NÃO (usuarios.length === 0) E disabled={travado} | AdminPainelUsuarios.tsx:373 |
| botão ou clique | Botao: Ver como [onClick={() => verComoUsuario(u)}] | AdminPainelUsuarios.tsx:403 | NÃO (!lido) E NÃO (erro) E visao === 'lista' E NÃO (usuarios.length === 0) E disabled={travado} | AdminPainelUsuarios.tsx:374 |
| menu | {`Mais ações de ${u.nome}`} | AdminPainelUsuarios.tsx:404 | NÃO (!lido) E NÃO (erro) E visao === 'lista' E NÃO (usuarios.length === 0) | AdminPainelUsuarios.tsx:375 |
| item de menu | 'Histórico de permissões' | AdminPainelUsuarios.tsx:405 | NÃO (!lido) E NÃO (erro) E visao === 'lista' E NÃO (usuarios.length === 0) | AdminPainelUsuarios.tsx:376 |
| item de menu | ativo ? 'Desativar' : 'Reativar' | AdminPainelUsuarios.tsx:406 | NÃO (!lido) E NÃO (erro) E visao === 'lista' E NÃO (usuarios.length === 0) E desativado=travado | AdminPainelUsuarios.tsx:377 |
| item de menu | 'Excluir' | AdminPainelUsuarios.tsx:407 | NÃO (!lido) E NÃO (erro) E visao === 'lista' E NÃO (usuarios.length === 0) E oculto=ativo E desativado=travado | AdminPainelUsuarios.tsx:378 |
| janela | "modal-overlay" | AdminPainelUsuarios.tsx:423 | modal | AdminPainelUsuarios.tsx:469 |
| botão ou clique | Botao: "Fechar" [onClick={fechar}] | AdminPainelUsuarios.tsx:427 | modal E disabled={ocupado} | AdminPainelUsuarios.tsx:470 (o X; gravando, não fecha) |
| campo | input "acn-usr-nome" | AdminPainelUsuarios.tsx:433 | modal | AdminPainelUsuarios.tsx:478 |
| aviso ou selo | Ao salvar, passa a ser em todos os registros (responsável, criado por, menções, histórico…): a pessoa é a mes… | AdminPainelUsuarios.tsx:436 | modal E !novo | AdminPainelUsuarios.tsx:481 |
| campo | input "acn-usr-email" | AdminPainelUsuarios.tsx:445 | modal | AdminPainelUsuarios.tsx:490 |
| campo | CampoTelefone "(11) 98765-4321" | AdminPainelUsuarios.tsx:449 | modal | AdminPainelUsuarios.tsx:494 |
| campo | select "acn-usr-perfil" | AdminPainelUsuarios.tsx:453 | modal | AdminPainelUsuarios.tsx:498 |
| botão ou clique | Botao: Aplicar permissões do perfil [onClick={() => aplicarPerfil(form.perfil)}] | AdminPainelUsuarios.tsx:456 | modal E disabled={!!erroModelos \|\| ocupado} | AdminPainelUsuarios.tsx:501 |
| campo | select "acn-usr-gestor" | AdminPainelUsuarios.tsx:461 | modal E !novo | AdminPainelUsuarios.tsx:506 |
| campo | input "Mínimo 4 caracteres" | AdminPainelUsuarios.tsx:469 | modal | AdminPainelUsuarios.tsx:514 |
| campo | input "acn-usr-senhaadmin" | AdminPainelUsuarios.tsx:474 | modal E (novo \|\| String(form.senha \|\| '').length > 0) | AdminPainelUsuarios.tsx:519 |
| botão ou clique | Botao: Cancelar [onClick={fechar}] | AdminPainelUsuarios.tsx:482 | modal E disabled={ocupado} | AdminPainelUsuarios.tsx:473 |
| botão ou clique | Botao: Salvando… Criar usuário Salvar [onClick={salvar}] | AdminPainelUsuarios.tsx:483 | modal E disabled={ocupado} | AdminPainelUsuarios.tsx:472 |

## src/FeriadosAdmin.tsx (21)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| mensagem | 'Não foi possível carregar os feriados: ' + error.message | FeriadosAdmin.tsx:36 | se error | FeriadosAdmin.tsx:37 |
| mensagem | erro | FeriadosAdmin.tsx:54 | se erro | FeriadosAdmin.tsx:55 |
| mensagem | `Não foi possível ${editando ? 'salvar o feriado' : 'adicionar o feriado'}: ` + error.message | FeriadosAdmin.tsx:61 | se error | FeriadosAdmin.tsx:62 |
| mensagem | editando ? `Feriado atualizado: ${dados.nome}.` : `Feriado adicionado: ${dados.nome}.` | FeriadosAdmin.tsx:62 | sempre | FeriadosAdmin.tsx:63 |
| pergunta | `Remover "${f.nome}" (${textoDoPeriodo(f)})? ${diasDoFeriado(f) > 1 ? 'Nesses dias' : 'Nesse dia'} o tempo da… | FeriadosAdmin.tsx:74 | sempre | FeriadosAdmin.tsx:75 |
| mensagem | 'Não foi possível remover o feriado: ' + error.message | FeriadosAdmin.tsx:76 | se error | FeriadosAdmin.tsx:77 |
| mensagem | 'Feriado removido.' | FeriadosAdmin.tsx:78 | sempre | FeriadosAdmin.tsx:79 |
| campo | input {form.data} | FeriadosAdmin.tsx:94 | sempre | FeriadosAdmin.tsx:94 |
| campo | input {form.data_fim} | FeriadosAdmin.tsx:96 | sempre | FeriadosAdmin.tsx:96 |
| campo | input "Ex.: Férias coletivas de fim de ano" | FeriadosAdmin.tsx:98 | sempre | FeriadosAdmin.tsx:98 |
| campo | select {form.abrangencia} | FeriadosAdmin.tsx:101 | sempre | FeriadosAdmin.tsx:101 |
| botão ou clique | Botao: Salvando… Salvar alteração Adicionar período Adicionar feriado [onClick={salvar}] | FeriadosAdmin.tsx:104 | disabled={salvando} | FeriadosAdmin.tsx:104 |
| botão ou clique | Botao: Cancelar [onClick={limpar}] | FeriadosAdmin.tsx:107 | editando E disabled={salvando} | FeriadosAdmin.tsx:107 |
| aba ou filtro | Chips {anos.map(a => ({ id: a, rotulo: a, contagem: feriados.filter(f => tocaOAno(f, a)).length }))} | FeriadosAdmin.tsx:115 | sempre | FeriadosAdmin.tsx:115 |
| coluna | Data | FeriadosAdmin.tsx:123 | NÃO (carregando) E NÃO (doAno.length === 0) | FeriadosAdmin.tsx:123 |
| coluna | Feriado | FeriadosAdmin.tsx:123 | NÃO (carregando) E NÃO (doAno.length === 0) | FeriadosAdmin.tsx:123 |
| coluna | Tipo | FeriadosAdmin.tsx:123 | NÃO (carregando) E NÃO (doAno.length === 0) | FeriadosAdmin.tsx:123 |
| coluna | Ações | FeriadosAdmin.tsx:123 | NÃO (carregando) E NÃO (doAno.length === 0) | FeriadosAdmin.tsx:123 |
| aviso ou selo | <Tag> | FeriadosAdmin.tsx:132 | NÃO (carregando) E NÃO (doAno.length === 0) | FeriadosAdmin.tsx:132 |
| botão ou clique | Botao: Editar [onClick={() => editar(f)}] | FeriadosAdmin.tsx:134 | NÃO (carregando) E NÃO (doAno.length === 0) | FeriadosAdmin.tsx:134 |
| botão ou clique | Botao: Remover [onClick={() => remover(f)}] | FeriadosAdmin.tsx:135 | NÃO (carregando) E NÃO (doAno.length === 0) | FeriadosAdmin.tsx:135 |

## src/FluxoConfigTela.tsx (2)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| mensagem | 'Não foi possível salvar: ' + error.message | FluxoConfigTela.tsx:45 | se error | FluxoConfigTela.tsx:44 |
| aba ou filtro | Chips {MODOS.map(m => ({ id: m.valor, rotulo: m.rotulo, titulo: m.ajuda }))} | FluxoConfigTela.tsx:65 | sempre | FluxoConfigTela.tsx:60 |

## src/HistoricoDePermissoes.tsx (8)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| campo | select "Pessoa" | HistoricoDePermissoes.tsx:47 | sempre | HistoricoDePermissoes.tsx:47 |
| botão ou clique | Botao: Lendo… Atualizar [onClick={ler}] | HistoricoDePermissoes.tsx:51 | disabled={carregando} | HistoricoDePermissoes.tsx:51 |
| coluna | Quando | HistoricoDePermissoes.tsx:59 | linhas.length > 0 | HistoricoDePermissoes.tsx:59 |
| coluna | Quem mudou | HistoricoDePermissoes.tsx:59 | linhas.length > 0 | HistoricoDePermissoes.tsx:59 |
| coluna | De quem | HistoricoDePermissoes.tsx:59 | linhas.length > 0 | HistoricoDePermissoes.tsx:59 |
| coluna | O quê | HistoricoDePermissoes.tsx:59 | linhas.length > 0 | HistoricoDePermissoes.tsx:59 |
| coluna | Antes → depois | HistoricoDePermissoes.tsx:59 | linhas.length > 0 | HistoricoDePermissoes.tsx:59 |
| botão ou clique | Botao: Ver mais antigas [onClick={() => setLimite(l => l + 200)}] | HistoricoDePermissoes.tsx:76 | linhas.length >= limite | HistoricoDePermissoes.tsx:76 |

## src/MatrizDePermissoes.tsx (9)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| campo | input "Buscar pessoa…" | MatrizDePermissoes.tsx:97 | sempre | MatrizDePermissoes.tsx:97 |
| campo | select "Perfil" | MatrizDePermissoes.tsx:98 | sempre | MatrizDePermissoes.tsx:98 |
| campo | select "Quem tem" | MatrizDePermissoes.tsx:102 | sempre | MatrizDePermissoes.tsx:102 |
| aba ou filtro | Chips {[{ id: 'tudo', rotulo: 'Tudo' }, { id: 'telas', rotulo: 'Telas' }, { id: 'extras', rotulo: 'Extras' }]} | MatrizDePermissoes.tsx:107 | sempre | MatrizDePermissoes.tsx:107 |
| campo | input | MatrizDePermissoes.tsx:108 | sempre | MatrizDePermissoes.tsx:108 |
| botão ou clique | Botao: Imprimir [onClick={imprimir}] | MatrizDePermissoes.tsx:110 | disabled={!linhas.length} | MatrizDePermissoes.tsx:110 |
| botão ou clique | Botao: Planilha (CSV) [onClick={baixar}] | MatrizDePermissoes.tsx:111 | disabled={!linhas.length} | MatrizDePermissoes.tsx:111 |
| coluna | Pessoa | MatrizDePermissoes.tsx:119 | sempre | MatrizDePermissoes.tsx:119 |
| coluna | {`${c.grupo}: ${c.rotulo}`} | MatrizDePermissoes.tsx:120 | sempre | MatrizDePermissoes.tsx:120 |

## src/PermissoesDoUsuario.tsx (6)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| botão ou clique | Botao: Marcar todas [onClick={() => grava(IDS_DAS_ABAS)}] | PermissoesDoUsuario.tsx:26 | sempre | PermissoesDoUsuario.tsx:26 |
| botão ou clique | Botao: Só o básico [onClick={() => grava([])}] | PermissoesDoUsuario.tsx:27 | sempre | PermissoesDoUsuario.tsx:27 |
| campo | input | PermissoesDoUsuario.tsx:39 | disabled={a.id === 'dashboard'} | PermissoesDoUsuario.tsx:39 |
| botão ou clique | BotaoLink: todas [onClick={() => grupoTodos(ids, true)}] | PermissoesDoUsuario.tsx:45 | ids.length > 1 | PermissoesDoUsuario.tsx:45 |
| botão ou clique | BotaoLink: nenhuma [onClick={() => grupoTodos(ids, false)}] | PermissoesDoUsuario.tsx:46 | ids.length > 1 | PermissoesDoUsuario.tsx:46 |
| campo | input | PermissoesDoUsuario.tsx:70 | sempre | PermissoesDoUsuario.tsx:70 |

## src/Veiculos.tsx (3)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| pergunta | 'Atualizar o espelho da Tabela FIPE?\n\n' + 'São cerca de 330 consultas e leva alguns minutos. Pode deixar ro… | Veiculos.tsx:267 | sempre | Veiculos.tsx:268 |
| mensagem | r.falhas.length ? `Atualizado com ressalvas: ${r.marcas} marcas e ${r.modelos} modelos.\n\n${r.falhas.length}… | Veiculos.tsx:274 | sempre | Veiculos.tsx:275 |
| botão ou clique | Botao: Atualizando… Atualizar da FIPE [onClick={e => { e.stopPropagation(); rodar(); }}] | Veiculos.tsx:291 | pode E disabled={rodando} | Veiculos.tsx:288 |

## src/VeiculoCadastro.tsx (42)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| mensagem | 'Nada mudou no cadastro.' | VeiculoCadastro.tsx:190 | se !mudou && !afetadas.length | VeiculoCadastro.tsx:191 |
| mensagem | 'O nome passa de 100 letras e não cabe no campo "Modelo" da OP. Encurte o nome.' | VeiculoCadastro.tsx:194 | se afetadas.length E se nome.length > 100 | VeiculoCadastro.tsx:195 |
| pergunta | `Trocar o "Modelo" de ${afetadas.length} OP(s) para "${nome}"?\n\n${resumo}\n\n` + 'A ficha do veículo também… | VeiculoCadastro.tsx:198 | se afetadas.length | VeiculoCadastro.tsx:199 |
| mensagem | 'Não foi possível salvar: ' + error.message | VeiculoCadastro.tsx:206 | se error | VeiculoCadastro.tsx:207 |
| mensagem | `A ficha foi salva, mas não deu para atualizar o Modelo das OPs: ${falhouOps}` | VeiculoCadastro.tsx:228 | se falhouOps | VeiculoCadastro.tsx:229 |
| mensagem | `Ficha salva. O Modelo mudou em ${trocadas} de ${afetadas.length} OP(s) — confira as outras.` | VeiculoCadastro.tsx:229 | se afetadas.length && trocadas !== afetadas.length | VeiculoCadastro.tsx:230 |
| mensagem | afetadas.length ? `Ficha salva. O Modelo de ${trocadas} OP(s) foi atualizado.` : 'Ficha salva.' | VeiculoCadastro.tsx:230 | sempre | VeiculoCadastro.tsx:231 |
| mensagem | 'Informe a marca e o nome do veículo.' | VeiculoCadastro.tsx:237 | se !marca \|\| !nome | VeiculoCadastro.tsx:238 |
| mensagem | 'O ano final não pode ser menor que o inicial.' | VeiculoCadastro.tsx:240 | se de && ate && ate < de | VeiculoCadastro.tsx:241 |
| mensagem | 'Não foi possível salvar: ' + error.message | VeiculoCadastro.tsx:257 | se error | VeiculoCadastro.tsx:258 |
| botão ou clique | div: Editar veículo Cadastrar veículo · OP(s) ligada(s) ` · cadastrado por ${veiculo.criado_por_nome}` Para c… | VeiculoCadastro.tsx:264 | sempre | VeiculoCadastro.tsx:265 |
| botão ou clique | div: Editar veículo Cadastrar veículo · OP(s) ligada(s) ` · cadastrado por ${veiculo.criado_por_nome}` Para c… | VeiculoCadastro.tsx:265 | sempre | VeiculoCadastro.tsx:266 |
| aviso ou selo | · OP(s) ligada(s) ` · cadastrado por ${veiculo.criado_por_nome}` Para corrigir só o nome, os anos ou a observ… | VeiculoCadastro.tsx:272 | editando | VeiculoCadastro.tsx:273 |
| aba ou filtro | Chips {TIPOS_VEICULO.map(t => ({ id: t.chave, rotulo: t.rotulo }))} | VeiculoCadastro.tsx:283 | sempre | VeiculoCadastro.tsx:284 |
| campo | SelectBusca "Procure a marca" | VeiculoCadastro.tsx:290 | !manual | VeiculoCadastro.tsx:291 |
| campo | SelectBusca "Procure o modelo" | VeiculoCadastro.tsx:300 | !manual E marcaId | VeiculoCadastro.tsx:301 |
| campo | select {versaoFipeId} | VeiculoCadastro.tsx:315 | !manual E marcaId E modeloEscolhido?.versoes?.length > 1 | VeiculoCadastro.tsx:316 |
| botão ou clique | Botao: [onClick={() => setForm(f => ({ ...f, ano_de: String(a.ano \\|\\| ''),…] | VeiculoCadastro.tsx:340 | !manual E anosVisiveis.length > 0 | VeiculoCadastro.tsx:341 |
| botão ou clique | Botao: ver anos anteriores a [onClick={() => setVerAntigos(true)}] | VeiculoCadastro.tsx:348 | !manual E anosVisiveis.length > 0 E temAntigos && !verAntigos | VeiculoCadastro.tsx:349 |
| campo | input "Ex.: Yamaha" | VeiculoCadastro.tsx:358 | NÃO (!manual) | VeiculoCadastro.tsx:359 |
| campo | input "Ex.: Nivus" | VeiculoCadastro.tsx:365 | sempre | VeiculoCadastro.tsx:366 |
| campo | input "2022" | VeiculoCadastro.tsx:376 | sempre | VeiculoCadastro.tsx:377 |
| campo | input "2024" | VeiculoCadastro.tsx:381 | sempre | VeiculoCadastro.tsx:382 |
| campo | input "Opcional" | VeiculoCadastro.tsx:392 | sempre | VeiculoCadastro.tsx:393 |
| campo | input | VeiculoCadastro.tsx:406 | editando E NÃO (opsLigadas.length === 0) E NÃO (opsAfetadas.length === 0) | VeiculoCadastro.tsx:407 |
| botão ou clique | Botao: ... Salvar Cadastrar [onClick={salvar}] | VeiculoCadastro.tsx:423 | disabled={salvando} | VeiculoCadastro.tsx:424 |
| botão ou clique | Botao: Cancelar [onClick={aoFechar}] | VeiculoCadastro.tsx:426 | disabled={salvando} | VeiculoCadastro.tsx:427 |
| botão ou clique | Botao: ← voltar a procurar na FIPE não está na FIPE? soltar da FIPE e editar à mão não está na FIPE? cadastra… | VeiculoCadastro.tsx:427 | sempre | VeiculoCadastro.tsx:428 |
| campo | SelectBusca {placeholder \|\| (compacto ? 'Veículo' : 'Procure o veículo (marca, modelo ou ano)')} | VeiculoCadastro.tsx:470 | sempre | VeiculoCadastro.tsx:471 |
| botão ou clique | Botao: Novo [onClick={() => setCadastrando(true)}] | VeiculoCadastro.tsx:477 | !compacto | VeiculoCadastro.tsx:478 |
| botão ou clique | Botao: Editar [onClick={() => setEditandoFicha(true)}] | VeiculoCadastro.tsx:483 | podeEditarFicha | VeiculoCadastro.tsx:484 |
| campo | SelectVeiculo {placeholder} | VeiculoCadastro.tsx:515 | sempre | VeiculoCadastro.tsx:516 |
| aviso ou selo | … | VeiculoCadastro.tsx:565 | sempre | VeiculoCadastro.tsx:565 |
| campo | input "Marca, modelo, ano ou quem cadastrou" | VeiculoCadastro.tsx:569 | sempre | VeiculoCadastro.tsx:566 |
| coluna | Veículo | VeiculoCadastro.tsx:576 | NÃO (fichas === null) E NÃO (visiveis.length === 0) | VeiculoCadastro.tsx:571 |
| coluna | Tipo | VeiculoCadastro.tsx:576 | NÃO (fichas === null) E NÃO (visiveis.length === 0) | VeiculoCadastro.tsx:571 |
| coluna | Anos | VeiculoCadastro.tsx:576 | NÃO (fichas === null) E NÃO (visiveis.length === 0) | VeiculoCadastro.tsx:571 |
| coluna | OPs | VeiculoCadastro.tsx:577 | NÃO (fichas === null) E NÃO (visiveis.length === 0) | VeiculoCadastro.tsx:572 |
| coluna | Cadastrado por | VeiculoCadastro.tsx:578 | NÃO (fichas === null) E NÃO (visiveis.length === 0) | VeiculoCadastro.tsx:573 |
| coluna | Observações | VeiculoCadastro.tsx:578 | NÃO (fichas === null) E NÃO (visiveis.length === 0) | VeiculoCadastro.tsx:573 |
| coluna | (sem texto) | VeiculoCadastro.tsx:578 | NÃO (fichas === null) E NÃO (visiveis.length === 0) E pode | VeiculoCadastro.tsx:573 |
| botão ou clique | Botao: Editar [onClick={() => setEditando(v)}] | VeiculoCadastro.tsx:594 | NÃO (fichas === null) E NÃO (visiveis.length === 0) E pode | VeiculoCadastro.tsx:589 |

