# Inventário: etapa 27, Admin

**Só desta tela:** `AdminTab`, `AdminConfig`, `AdminPaineisConfig`, os treze `AdminPainel*`, `FeriadosAdmin`, `FluxoConfigTela`, `HistoricoDePermissoes`, `MatrizDePermissoes`, `PermissoesDoUsuario`, `PermissoesCatalogo` (este sem mudança).
**Compartilhados que ela mexe:** `Veiculos` (só `PainelFipeSync`) e `VeiculoCadastro` (só `PainelFichasVeiculos`): os dois painéis só aparecem aqui.
**Já no formato novo, sem mexer:** Centros de Custo (`CentroCustoFicha`, etapa 20), Estruturas (`ConfigEstruturaTela`, etapa 9), a janela de cadastrar veículo e `ListaConfiguravel`.
**Tela:** `#/admin/<aba>`, 22 abas; Usuários é a de partida. Os ids do endereço não mudam.

Feito sobre `origin/main` e0c2e601. Rascunho de `inventario.cjs`: conferir linha por linha, dizer a função em português e preencher o destino.

## src/AdminTab.tsx (2)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| link e endereço | useAbaNoEndereco({ tela: 'admin' }) | AdminTab.tsx:110 | sempre |  |
| aba ou filtro | Abas {ABAS_ADMIN} | AdminTab.tsx:117 | sempre |  |

## src/AdminConfig.tsx (2)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| aviso ou selo | Não foi possível ler ( ). O botão Salvar fica desligado: gravar agora trocaria o que está guardado pelos valo… | AdminConfig.tsx:33 | sempre |  |
| botão ou clique | Botao: Tentar de novo [onClick={onTentar}] | AdminConfig.tsx:33 | sempre |  |

## src/AdminPaineisConfig.tsx (43)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| mensagem | erroForm | AdminPaineisConfig.tsx:73 | se erroForm |  |
| mensagem | 'Não foi possível salvar a configuração do e-mail: ' + await motivoDaFuncao(error, data) | AdminPaineisConfig.tsx:82 | se error \|\| data?.error |  |
| mensagem | 'Configuração do e-mail salva.' | AdminPaineisConfig.tsx:88 | sempre |  |
| mensagem | 'Informe um e-mail válido para o teste.' | AdminPaineisConfig.tsx:93 | se !EMAIL_VALIDO.test(testeEmail.trim()) |  |
| mensagem | 'Falha no envio do teste: ' + await motivoDaFuncao(error, data) | AdminPaineisConfig.tsx:99 | se error \|\| data?.error |  |
| mensagem | `E-mail de teste enviado para ${testeEmail.trim()}.` | AdminPaineisConfig.tsx:100 | sempre |  |
| aviso ou selo | <FaixaDeLeituraRecusada oQue="a configuração do e-mail" erro={leitura.erro} onTentar={leitura.reler} /> | AdminPaineisConfig.tsx:109 | leitura.erro |  |
| campo | input "Ex: smtp.office365.com" | AdminPaineisConfig.tsx:117 | disabled={desligado} |  |
| campo | input "587 (TLS) ou 465 (SSL)" | AdminPaineisConfig.tsx:119 | disabled={desligado} |  |
| campo | input "usuario@acn.com.br" | AdminPaineisConfig.tsx:123 | disabled={desligado} |  |
| campo | input {smtpConfigurado ? '••••••••' : 'Senha'} | AdminPaineisConfig.tsx:125 | disabled={desligado} |  |
| campo | input "ACN Sinal Verde" | AdminPaineisConfig.tsx:129 | disabled={desligado} |  |
| campo | input "sistema@acn.com.br" | AdminPaineisConfig.tsx:131 | disabled={desligado} |  |
| campo | input "fiscal@acn.com.br" | AdminPaineisConfig.tsx:135 | disabled={desligado} |  |
| botão ou clique | Botao: Salvando… 💾 Salvar [onClick={salvar}] | AdminPaineisConfig.tsx:139 | disabled={salvando \|\| desligado} |  |
| campo | input "seuemail@teste.com" | AdminPaineisConfig.tsx:144 | smtpConfigurado |  |
| botão ou clique | Botao: Enviando… ✉️ Enviar Teste [onClick={enviarTeste}] | AdminPaineisConfig.tsx:145 | smtpConfigurado E disabled={testando} |  |
| mensagem | 'O desconto máximo global precisa ser um número de 0 a 100.' | AdminPaineisConfig.tsx:179 | se String(maxDesc).trim() === '' \|\| !Number.isFinite(desconto) \|\| desconto < 0 \|\| desconto > 100 |  |
| mensagem | 'Não foi possível salvar as configurações das cotações: ' + explicarErroDoBanco(error) | AdminPaineisConfig.tsx:197 | se error |  |
| mensagem | 'Configurações das cotações salvas.' | AdminPaineisConfig.tsx:198 | sempre |  |
| aviso ou selo | <FaixaDeLeituraRecusada oQue="a configuração das cotações" erro={leitura.erro} onTentar={leitura.reler} /> | AdminPaineisConfig.tsx:207 | leitura.erro |  |
| campo | input {k.label} | AdminPaineisConfig.tsx:222 | disabled={desligado} |  |
| campo | input "Desconto máximo global em porcentagem" | AdminPaineisConfig.tsx:237 | disabled={desligado} |  |
| botão ou clique | Botao: Salvando… 💾 Salvar Configurações [onClick={salvar}] | AdminPaineisConfig.tsx:244 | disabled={salvando \|\| desligado} |  |
| mensagem | erroTipo | AdminPaineisConfig.tsx:301 | se erroTipo |  |
| mensagem | 'Não foi possível salvar as faixas de markup: ' + explicarErroDoBanco(error) | AdminPaineisConfig.tsx:316 | se error |  |
| mensagem | 'Faixas de markup salvas.' | AdminPaineisConfig.tsx:317 | sempre |  |
| aviso ou selo | <FaixaDeLeituraRecusada oQue="as faixas de markup" erro={leitura.erro} onTentar={leitura.reler} /> | AdminPaineisConfig.tsx:326 | leitura.erro |  |
| campo | input | AdminPaineisConfig.tsx:341 | disabled={desligado} |  |
| campo | input {c.min ?? BANDA_MARKUP_PADRAO.min} | AdminPaineisConfig.tsx:347 | c.ativa !== false E disabled={desligado} |  |
| campo | input {c.bom ?? BANDA_MARKUP_PADRAO.bom} | AdminPaineisConfig.tsx:352 | c.ativa !== false E disabled={desligado} |  |
| botão ou clique | Botao: Salvando… 💾 Salvar Faixas de Markup [onClick={salvar}] | AdminPaineisConfig.tsx:361 | disabled={salvando \|\| desligado} |  |
| mensagem | 'Não foi possível salvar as configurações do NFC: ' + explicarErroDoBanco(error) | AdminPaineisConfig.tsx:404 | se error |  |
| mensagem | 'Configurações do NFC salvas.' | AdminPaineisConfig.tsx:405 | sempre |  |
| aviso ou selo | <FaixaDeLeituraRecusada oQue="as configurações do NFC" erro={leitura.erro} onTentar={leitura.reler} /> | AdminPaineisConfig.tsx:414 | leitura.erro |  |
| campo | input {k.desc} | AdminPaineisConfig.tsx:421 | disabled={desligado} |  |
| botão ou clique | Botao: Salvando… 💾 Salvar Configurações NFC [onClick={salvar}] | AdminPaineisConfig.tsx:427 | disabled={salvando \|\| desligado} |  |
| mensagem | erro | AdminPaineisConfig.tsx:450 | se erro |  |
| mensagem | 'Não foi possível salvar o percentual do frete: ' + explicarErroDoBanco(error) | AdminPaineisConfig.tsx:460 | se error |  |
| mensagem | `Percentual do frete salvo: ${textoDoPercentual(lerPercentualDoFrete(novo))}.` | AdminPaineisConfig.tsx:463 | sempre |  |
| aviso ou selo | <FaixaDeLeituraRecusada oQue="o percentual do frete" erro={leitura.erro} onTentar={leitura.reler} /> | AdminPaineisConfig.tsx:472 | leitura.erro |  |
| campo | input "Percentual somado sobre o frete cotado" | AdminPaineisConfig.tsx:478 | disabled={desligado} |  |
| botão ou clique | Botao: Salvando… 💾 Salvar percentual do frete [onClick={salvar}] | AdminPaineisConfig.tsx:483 | disabled={salvando \|\| desligado} |  |

## src/AdminPainelAlcadas.tsx (37)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| mensagem | 'Não foi possível concluir: ' + explicarErroDoBanco(e) | AdminPainelAlcadas.tsx:125 | sempre |  |
| mensagem | 'Informe o nível: um número inteiro de 1 em diante.' | AdminPainelAlcadas.tsx:152 | se !nivelInteiro(form.nivel) |  |
| mensagem | 'Informe o nome do nível.' | AdminPainelAlcadas.tsx:153 | se !nome |  |
| mensagem | 'Informe o valor mínimo.' | AdminPainelAlcadas.tsx:155 | se lv.vazio |  |
| mensagem | 'O valor mínimo precisa ser um número de zero em diante.' | AdminPainelAlcadas.tsx:156 | se lv.invalido \|\| lv.valor < 0 |  |
| mensagem | 'Selecione ao menos um perfil aprovador.' | AdminPainelAlcadas.tsx:157 | se (form.perfis_aprovadores \|\| []).length === 0 |  |
| mensagem | `Já existe o nível ${nivel} ("${igual.nome}"${igual.ativo === false ? ', inativo' : ''}). Use outro número${i… | AdminPainelAlcadas.tsx:160 | se igual |  |
| pergunta | `Valor mínimo zero?\n\nTodo ${M.coisa} passa a precisar da aprovação deste nível, de qualquer valor.` | AdminPainelAlcadas.tsx:162 | lv.valor === 0 |  |
| pergunta | `Salvar as mudanças do nível ${modal.a.nivel} ("${modal.a.nome}")?\n\n${linhas.join('\n')}` | AdminPainelAlcadas.tsx:165 | se modal.mode === 'editar' E linhas.length |  |
| mensagem | `Não foi possível salvar o nível: ${r.error ? explicarErroDoBanco(r.error) : 'o banco não aplicou a mudança (… | AdminPainelAlcadas.tsx:171 | se r.error \|\| (r.data \|\| []).length === 0 |  |
| mensagem | modal.mode === 'nova' ? `Nível ${nivel} ("${nome}") criado.` : `Nível ${nivel} ("${nome}") atualizado.` | AdminPainelAlcadas.tsx:174 | sempre |  |
| pergunta | `Desativar o nível ${a.nivel} ("${a.nome}")?\n\n${linhas.join('\n')}` | AdminPainelAlcadas.tsx:182 | se desativando E linhas.length |  |
| mensagem | `Não foi possível ${desativando ? 'desativar' : 'ativar'} o nível ${a.nivel}: ${error ? explicarErroDoBanco(e… | AdminPainelAlcadas.tsx:185 | se error \|\| (data \|\| []).length === 0 |  |
| mensagem | `Nível ${a.nivel} ("${a.nome}") ${desativando ? 'desativado' : 'ativado'}.` | AdminPainelAlcadas.tsx:186 | sempre |  |
| aviso ou selo | <Faixa tom="info"> | AdminPainelAlcadas.tsx:204 | sempre |  |
| aviso ou selo | Não foi possível ler as alçadas ( ). Isso não quer dizer que não haja nenhuma cadastrada. Enquanto não forem … | AdminPainelAlcadas.tsx:206 | erro |  |
| botão ou clique | Botao: Tentar de novo [onClick={ler}] | AdminPainelAlcadas.tsx:206 | erro |  |
| aviso ou selo | Não foi possível ler os perfis criados no Admin. A lista de perfis aprovadores traz só os perfis fixos e os q… | AdminPainelAlcadas.tsx:211 | lido && !erro && extras === null |  |
| aviso ou selo | Níveis fora de ordem: ; . | AdminPainelAlcadas.tsx:214 | lido && !erro && foraDeOrdem.length > 0 |  |
| botão ou clique | Botao: Novo Nível [onClick={abrirNova}] | AdminPainelAlcadas.tsx:217 | disabled={travado} |  |
| coluna | Nível | AdminPainelAlcadas.tsx:226 | NÃO (!lido) E NÃO (erro) E NÃO (alcadas.length === 0) |  |
| coluna | Nome | AdminPainelAlcadas.tsx:227 | NÃO (!lido) E NÃO (erro) E NÃO (alcadas.length === 0) |  |
| coluna | Valor mínimo | AdminPainelAlcadas.tsx:228 | NÃO (!lido) E NÃO (erro) E NÃO (alcadas.length === 0) |  |
| coluna | (sem texto) | AdminPainelAlcadas.tsx:229 | NÃO (!lido) E NÃO (erro) E NÃO (alcadas.length === 0) |  |
| coluna | Status | AdminPainelAlcadas.tsx:230 | NÃO (!lido) E NÃO (erro) E NÃO (alcadas.length === 0) |  |
| coluna | Ações | AdminPainelAlcadas.tsx:231 | NÃO (!lido) E NÃO (erro) E NÃO (alcadas.length === 0) |  |
| aviso ou selo | Ativo Inativo | AdminPainelAlcadas.tsx:242 | NÃO (!lido) E NÃO (erro) E NÃO (alcadas.length === 0) |  |
| botão ou clique | Botao: Desativar Ativar [onClick={() => alternarAtivo(a)}] | AdminPainelAlcadas.tsx:245 | NÃO (!lido) E NÃO (erro) E NÃO (alcadas.length === 0) E disabled={travado} |  |
| botão ou clique | Botao: {`Editar o nível ${a.nivel}`} [onClick={() => abrirEditar(a)}] | AdminPainelAlcadas.tsx:246 | NÃO (!lido) E NÃO (erro) E NÃO (alcadas.length === 0) E disabled={travado} |  |
| janela | "modal-overlay" | AdminPainelAlcadas.tsx:259 | modal |  |
| botão ou clique | Botao: "Fechar" [onClick={fechar}] | AdminPainelAlcadas.tsx:263 | modal E disabled={ocupado} |  |
| campo | input "1, 2, 3..." | AdminPainelAlcadas.tsx:269 | modal |  |
| campo | input "Ex: Gerência, Diretoria" | AdminPainelAlcadas.tsx:273 | modal |  |
| campo | CampoMoeda {M.placeholderValor} | AdminPainelAlcadas.tsx:277 | modal |  |
| aba ou filtro | ChipsMultiplos {opcoesDePerfil} | AdminPainelAlcadas.tsx:282 | modal |  |
| botão ou clique | Botao: Cancelar [onClick={fechar}] | AdminPainelAlcadas.tsx:286 | modal E disabled={ocupado} |  |
| botão ou clique | Botao: Salvando… Salvar nível [onClick={salvar}] | AdminPainelAlcadas.tsx:287 | modal E disabled={ocupado} |  |

## src/AdminPainelAvisos.tsx (18)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| pergunta | perguntaDescartarAoAbrir(!!editId) | AdminPainelAvisos.tsx:79 | sujo |  |
| pergunta | PERGUNTA_DESCARTAR_ALTERACAO | AdminPainelAvisos.tsx:86 | sujo |  |
| campo | input "Ex: Reunião amanhã às 9h" | AdminPainelAvisos.tsx:106 | podeGerenciar |  |
| campo | textarea "Texto completo do aviso..." | AdminPainelAvisos.tsx:110 | podeGerenciar |  |
| campo | select "acn-avsa-tipo" | AdminPainelAvisos.tsx:115 | podeGerenciar |  |
| campo | select "acn-avsa-crit" | AdminPainelAvisos.tsx:122 | podeGerenciar |  |
| campo | input | AdminPainelAvisos.tsx:130 | podeGerenciar |  |
| campo | input "acn-avsa-ate" | AdminPainelAvisos.tsx:136 | podeGerenciar E !form.permanente |  |
| botão ou clique | Botao: Salvando… Atualizar Publicar [onClick={salvar}] | AdminPainelAvisos.tsx:140 | podeGerenciar E disabled={ocupado \|\| faltaTexto} |  |
| botão ou clique | Botao: Cancelar edição [onClick={cancelarEdicao}] | AdminPainelAvisos.tsx:143 | podeGerenciar E editId E disabled={ocupado} |  |
| aba ou filtro | Chips {[ { id: 'ativos', rotulo: 'Ativos', contagem: lido && !erro ? avisos.filter(ehAtivo).length : undefine… | AdminPainelAvisos.tsx:151 | sempre |  |
| aviso ou selo | Não foi possível ler os avisos ( ). Isso não quer dizer que não haja nenhum publicado. | AdminPainelAvisos.tsx:159 | erro |  |
| botão ou clique | Botao: Tentar de novo [onClick={carregar}] | AdminPainelAvisos.tsx:159 | erro |  |
| aviso ou selo | inativo | AdminPainelAvisos.tsx:180 | NÃO (!lido) E NÃO (erro) E NÃO (visiveis.length === 0) E !av.ativo |  |
| aviso ou selo | expirado | AdminPainelAvisos.tsx:181 | NÃO (!lido) E NÃO (erro) E NÃO (visiveis.length === 0) E venceu |  |
| botão ou clique | Botao: {`Editar o aviso ${av.titulo}`} [onClick={() => iniciarEdicao(av)}] | AdminPainelAvisos.tsx:191 | NÃO (!lido) E NÃO (erro) E NÃO (visiveis.length === 0) E meu E disabled={ocupado} |  |
| botão ou clique | Botao: {`${av.ativo ? 'Desativar' : 'Reativar'} o aviso ${av.titulo}`} [onClick={() => alternarAtivo(av)}] | AdminPainelAvisos.tsx:192 | NÃO (!lido) E NÃO (erro) E NÃO (visiveis.length === 0) E meu E disabled={ocupado} |  |
| botão ou clique | Botao: {`Excluir o aviso ${av.titulo}`} [onClick={() => excluir(av)}] | AdminPainelAvisos.tsx:193 | NÃO (!lido) E NÃO (erro) E NÃO (visiveis.length === 0) E meu E disabled={ocupado} |  |

## src/AdminPainelContratos.tsx (33)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| mensagem | 'Não foi possível concluir: ' + explicarErroDoBanco(e) | AdminPainelContratos.tsx:95 | sempre |  |
| mensagem | m | AdminPainelContratos.tsx:104 | se m |  |
| mensagem | 'Informe o tipo e o nome do contrato.' | AdminPainelContratos.tsx:112 | se !tipo \|\| !nome |  |
| mensagem | 'Anexe o arquivo do contrato.' | AdminPainelContratos.tsx:113 | se modal.mode === 'novo' && !arquivo |  |
| mensagem | m | AdminPainelContratos.tsx:114 | se arquivo E se m |  |
| mensagem | `Já existe o contrato "${igual.nome}" no tipo "${igual.tipo}"${igual.ativo === false ? ' (inativo: ative-o em… | AdminPainelContratos.tsx:118 | se igual |  |
| mensagem | `Não foi possível enviar o arquivo: ${explicarErroDeEnvio(up.erro, arquivo)}` | AdminPainelContratos.tsx:124 | se arquivo E se up.erro \|\| !up.valor |  |
| mensagem | `Não foi possível salvar o contrato: ${r.error ? explicarErroDoBanco(r.error) : 'o banco não aplicou a mudanç… | AdminPainelContratos.tsx:139 | se r.error \|\| (r.data \|\| []).length === 0 |  |
| mensagem | modal.mode === 'novo' ? `Contrato "${nome}" criado.` : `Contrato "${nome}" atualizado.` | AdminPainelContratos.tsx:142 | sempre |  |
| mensagem | `Não foi possível ${desativando ? 'desativar' : 'ativar'} o contrato "${c.nome}": ${error ? explicarErroDoBan… | AdminPainelContratos.tsx:149 | se error \|\| (data \|\| []).length === 0 |  |
| mensagem | `Contrato "${c.nome}" ${desativando ? 'desativado' : 'ativado'}.` | AdminPainelContratos.tsx:150 | sempre |  |
| aviso ou selo | Modelos de contrato para usar conforme a demanda (prestação de serviço, comodato, confidencialidade, etc). O … | AdminPainelContratos.tsx:157 | sempre |  |
| aviso ou selo | Não foi possível ler os contratos ( ). Isso não quer dizer que não haja nenhum cadastrado. Enquanto não forem… | AdminPainelContratos.tsx:159 | erro |  |
| botão ou clique | Botao: Tentar de novo [onClick={ler}] | AdminPainelContratos.tsx:159 | erro |  |
| botão ou clique | Botao: Novo Contrato Padrão [onClick={abrirNovo}] | AdminPainelContratos.tsx:164 | disabled={travado} |  |
| aba ou filtro | Chips {[{ id: TODOS, rotulo: 'Todos' }, ...tipos.map(t => ({ id: t, rotulo: t }))]} | AdminPainelContratos.tsx:168 | tipos.length > 0 |  |
| coluna | Tipo | AdminPainelContratos.tsx:179 | NÃO (!lido) E NÃO (erro) E NÃO (contratos.length === 0) |  |
| coluna | Nome | AdminPainelContratos.tsx:180 | NÃO (!lido) E NÃO (erro) E NÃO (contratos.length === 0) |  |
| coluna | Descrição | AdminPainelContratos.tsx:181 | NÃO (!lido) E NÃO (erro) E NÃO (contratos.length === 0) |  |
| coluna | Status | AdminPainelContratos.tsx:182 | NÃO (!lido) E NÃO (erro) E NÃO (contratos.length === 0) |  |
| coluna | Ações | AdminPainelContratos.tsx:183 | NÃO (!lido) E NÃO (erro) E NÃO (contratos.length === 0) |  |
| aviso ou selo | Ativo Inativo | AdminPainelContratos.tsx:193 | NÃO (!lido) E NÃO (erro) E NÃO (contratos.length === 0) |  |
| botão ou clique | Botao: Desativar Ativar [onClick={() => alternarAtivo(c)}] | AdminPainelContratos.tsx:199 | NÃO (!lido) E NÃO (erro) E NÃO (contratos.length === 0) E disabled={travado} |  |
| botão ou clique | Botao: {`Editar o contrato ${c.nome}`} [onClick={() => abrirEditar(c)}] | AdminPainelContratos.tsx:200 | NÃO (!lido) E NÃO (erro) E NÃO (contratos.length === 0) E disabled={travado} |  |
| janela | "modal-overlay" | AdminPainelContratos.tsx:213 | modal |  |
| botão ou clique | Botao: "Fechar" [onClick={fechar}] | AdminPainelContratos.tsx:217 | modal E disabled={ocupado} |  |
| campo | input "Ex: Prestação de Serviço" | AdminPainelContratos.tsx:223 | modal |  |
| campo | input "Nome/título do modelo" | AdminPainelContratos.tsx:228 | modal |  |
| campo | textarea "Quando usar este modelo (opcional)" | AdminPainelContratos.tsx:233 | modal |  |
| campo | input | AdminPainelContratos.tsx:238 | modal |  |
| botão ou clique | Botao: Trocar o arquivo Escolher o arquivo [onClick={() => refArquivo.current?.click()}] | AdminPainelContratos.tsx:239 | modal E disabled={ocupado} |  |
| botão ou clique | Botao: Cancelar [onClick={fechar}] | AdminPainelContratos.tsx:248 | modal E disabled={ocupado} |  |
| botão ou clique | Botao: Salvando… Salvar contrato [onClick={salvar}] | AdminPainelContratos.tsx:249 | modal E disabled={ocupado} |  |

## src/AdminPainelDados.tsx (32)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| pergunta | `Deletar ${ids.length} registro(s) selecionado(s)?\n\nVocê poderá restaurar por até 24h na aba Lixeira.` | AdminPainelDados.tsx:266 | sempre |  |
| mensagem | `Nada foi deletado: não foi possível guardar a cópia na Lixeira (${bk.erro}).` | AdminPainelDados.tsx:271 | se !bk.ok |  |
| mensagem | `Não foi possível deletar: ${error ? explicarErroDoBanco(error) : 'o banco não apagou nenhum registro (você n… | AdminPainelDados.tsx:276 | se error \|\| apagados.size === 0 |  |
| mensagem | `Só ${apagados.size} de ${ids.length} registro(s) foram deletados; os outros continuam na tabela.` | AdminPainelDados.tsx:282 | se apagados.size < ids.length |  |
| mensagem | `${apagados.size} registro(s) deletado(s). A cópia fica na Lixeira por 24 horas.` | AdminPainelDados.tsx:283 | sempre |  |
| mensagem | 'Não foi possível concluir: ' + explicarErroDoBanco(e) | AdminPainelDados.tsx:285 | sempre |  |
| pergunta | `Limpar a tabela inteira "${nome}"?\n\nIsso vai deletar ${quanto} da tabela ${nome}.${total == null ? ' Não f… | AdminPainelDados.tsx:298 | sempre |  |
| mensagem | `Nada foi deletado: não foi possível ler os registros para guardar a cópia na Lixeira (${explicarErroDoBanco(… | AdminPainelDados.tsx:302 | se erroLer |  |
| mensagem | `Nada foi deletado: não foi possível guardar a cópia na Lixeira (${bk.erro}).` | AdminPainelDados.tsx:304 | se !bk.ok |  |
| mensagem | `A tabela "${nome}" já estava vazia.` | AdminPainelDados.tsx:308 | se error \|\| !count E se !(todos \|\| []).length && !error |  |
| mensagem | `Não foi possível limpar: ${error ? explicarErroDoBanco(error) : 'o banco não apagou nenhum registro (você nã… | AdminPainelDados.tsx:310 | se error \|\| !count |  |
| mensagem | `Só ${num(count)} de ${num(total)} registro(s) de "${nome}" foram deletados; os outros continuam na tabela.` | AdminPainelDados.tsx:314 | se total != null && count < total |  |
| mensagem | `${num(count)} registro(s) de "${nome}" deletado(s). ${num(copiados)} foram para a Lixeira (24 horas)${count … | AdminPainelDados.tsx:315 | sempre |  |
| mensagem | 'Não foi possível concluir: ' + explicarErroDoBanco(e) | AdminPainelDados.tsx:317 | sempre |  |
| aviso ou selo | Não foi possível contar 1 tabela `${faltaContar} tabelas` (aparecem com —). Isso não quer dizer que estejam v… | AdminPainelDados.tsx:328 | faltaContar > 0 |  |
| botão ou clique | Botao: Tentar de novo [onClick={contar}] | AdminPainelDados.tsx:328 | faltaContar > 0 |  |
| aba ou filtro | Chips {TABELAS_CONFIG.map(t => ({ id: t.id, rotulo: t.label, titulo: t.desc, contagem: contagens[t.id] === un… | AdminPainelDados.tsx:332 | sempre |  |
| botão ou clique | Botao: Aguarde… `Deletar ${selecionados.size} selecionado(s)` [onClick={deletarSelecionados}] | AdminPainelDados.tsx:337 | algumSelecionado E disabled={travado} |  |
| botão ou clique | Botao: Atualizar [onClick={lerLista}] | AdminPainelDados.tsx:340 | disabled={ocupado} |  |
| botão ou clique | Botao: Limpar tabela toda [onClick={limparTabela}] | AdminPainelDados.tsx:341 | disabled={travado} |  |
| aviso ou selo | <Faixa tom="erro"> | AdminPainelDados.tsx:345 | avisoValores |  |
| aviso ou selo | Não foi possível ler os registros desta tabela ( ). Isso não quer dizer que ela esteja vazia. Enquanto não fo… | AdminPainelDados.tsx:347 | erroLista |  |
| botão ou clique | Botao: Tentar de novo [onClick={lerLista}] | AdminPainelDados.tsx:347 | erroLista |  |
| aviso ou selo | A lista mostra os mais recentes de . Os outros não aparecem aqui e não podem ser selecionados (só "Limpar tab… | AdminPainelDados.tsx:352 | !erroLista && !carregando && total != null && total > registros.length && registros.length >= LIMITE_LISTA |  |
| aviso ou selo | selecionado(s) | AdminPainelDados.tsx:358 | algumSelecionado |  |
| coluna | (sem texto) | AdminPainelDados.tsx:367 | NÃO (carregando) E NÃO (erroLista) E NÃO (registros.length === 0) |  |
| campo | input "Selecionar todos os registros" | AdminPainelDados.tsx:367 | NÃO (carregando) E NÃO (erroLista) E NÃO (registros.length === 0) |  |
| coluna | Data | AdminPainelDados.tsx:368 | NÃO (carregando) E NÃO (erroLista) E NÃO (registros.length === 0) |  |
| coluna | Resumo | AdminPainelDados.tsx:369 | NÃO (carregando) E NÃO (erroLista) E NÃO (registros.length === 0) |  |
| botão ou clique | tr: [onClick={() => alternar(r.id)}] | AdminPainelDados.tsx:376 | NÃO (carregando) E NÃO (erroLista) E NÃO (registros.length === 0) |  |
| botão ou clique | td: [onClick={e => e.stopPropagation()}] | AdminPainelDados.tsx:377 | NÃO (carregando) E NÃO (erroLista) E NÃO (registros.length === 0) |  |
| campo | input "Selecionar este registro" | AdminPainelDados.tsx:378 | NÃO (carregando) E NÃO (erroLista) E NÃO (registros.length === 0) |  |

## src/AdminPainelDepartamentos.tsx (24)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| mensagem | 'Informe o nome e o gestor responsável.' | AdminPainelDepartamentos.tsx:66 | se !nome \|\| !form.gestor_id |  |
| mensagem | `Já existe um departamento chamado "${igual.nome}"${igual.ativo ? '' : ' (desativado)'}. Use outro nome${igua… | AdminPainelDepartamentos.tsx:68 | se igual |  |
| mensagem | `Não foi possível salvar: ${r.error ? explicarErroDoBanco(r.error) : 'o banco não aplicou a mudança (o depart… | AdminPainelDepartamentos.tsx:76 | se r.error \|\| (r.data \|\| []).length === 0 |  |
| mensagem | editando ? `Departamento "${nome}" atualizado.` : `Departamento "${nome}" criado.` | AdminPainelDepartamentos.tsx:79 | sempre |  |
| mensagem | 'Não foi possível concluir: ' + explicarErroDoBanco(e) | AdminPainelDepartamentos.tsx:82 | sempre |  |
| pergunta | `Desativar "${d.nome}"?\nOs pedidos de compra ligados a este departamento que ainda não passaram pela aprovaç… | AdminPainelDepartamentos.tsx:92 | d.ativo |  |
| mensagem | `Não foi possível ${d.ativo ? 'desativar' : 'ativar'} "${d.nome}": ${error ? explicarErroDoBanco(error) : 'o … | AdminPainelDepartamentos.tsx:96 | se error \|\| (data \|\| []).length === 0 |  |
| mensagem | 'Não foi possível concluir: ' + explicarErroDoBanco(e) | AdminPainelDepartamentos.tsx:98 | sempre |  |
| aviso ou selo | Cada pedido de compra pode ser vinculado a um departamento. Assim que a 1ª cotação de fornecedor é lançada ne… | AdminPainelDepartamentos.tsx:112 | sempre |  |
| aviso ou selo | Não foi possível ler os departamentos ( ). Isso não quer dizer que não haja nenhum cadastrado. Enquanto não f… | AdminPainelDepartamentos.tsx:116 | erro |  |
| botão ou clique | Botao: Tentar de novo [onClick={ler}] | AdminPainelDepartamentos.tsx:116 | erro |  |
| botão ou clique | Botao: Novo Departamento [onClick={abrirNovo}] | AdminPainelDepartamentos.tsx:121 | disabled={travado} |  |
| botão ou clique | form: Editar departamento Novo departamento Nome * Gestor responsável * Selecione... (inativo) Salvando… Salv… | AdminPainelDepartamentos.tsx:125 | showForm |  |
| campo | input "Ex: Engenharia, Produção" | AdminPainelDepartamentos.tsx:129 | showForm |  |
| campo | select "acn-dep-gestor" | AdminPainelDepartamentos.tsx:133 | showForm |  |
| botão ou clique | Botao: Cancelar [onClick={fechar}] | AdminPainelDepartamentos.tsx:145 | showForm E disabled={ocupado} |  |
| coluna | Nome | AdminPainelDepartamentos.tsx:155 | NÃO (!lido) E NÃO (erro) E NÃO (departamentos.length === 0) |  |
| coluna | Gestor responsável | AdminPainelDepartamentos.tsx:155 | NÃO (!lido) E NÃO (erro) E NÃO (departamentos.length === 0) |  |
| coluna | Situação | AdminPainelDepartamentos.tsx:155 | NÃO (!lido) E NÃO (erro) E NÃO (departamentos.length === 0) |  |
| coluna | Ações | AdminPainelDepartamentos.tsx:155 | NÃO (!lido) E NÃO (erro) E NÃO (departamentos.length === 0) |  |
| aviso ou selo | gestor inativo | AdminPainelDepartamentos.tsx:162 | NÃO (!lido) E NÃO (erro) E NÃO (departamentos.length === 0) E !gestorAtivo(d.gestor_id) |  |
| aviso ou selo | Ativo Inativo | AdminPainelDepartamentos.tsx:164 | NÃO (!lido) E NÃO (erro) E NÃO (departamentos.length === 0) |  |
| botão ou clique | Botao: Desativar Ativar [onClick={() => mudarAtivo(d)}] | AdminPainelDepartamentos.tsx:167 | NÃO (!lido) E NÃO (erro) E NÃO (departamentos.length === 0) E disabled={travado} |  |
| botão ou clique | Botao: {`Editar ${d.nome}`} [onClick={() => abrirEdicao(d)}] | AdminPainelDepartamentos.tsx:168 | NÃO (!lido) E NÃO (erro) E NÃO (departamentos.length === 0) E disabled={travado} |  |

## src/AdminPainelKPI.tsx (13)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| botão ou clique | Botao: Recalcular [onClick={ler}] | AdminPainelKPI.tsx:101 | sempre |  |
| aviso ou selo | As metas e as tolerâncias são fixas no sistema, as mesmas do Dashboard: não dá para mudá-las por esta tela (p… | AdminPainelKPI.tsx:104 | sempre |  |
| aviso ou selo | Não foi possível ler . Os setores que dependem dessa leitura aparecem como "Não lido": isso não quer dizer qu… | AdminPainelKPI.tsx:108 | motivo |  |
| botão ou clique | Botao: Tentar de novo [onClick={ler}] | AdminPainelKPI.tsx:108 | motivo |  |
| coluna | Setor | AdminPainelKPI.tsx:117 | NÃO (!lido) |  |
| coluna | Indicador | AdminPainelKPI.tsx:118 | NÃO (!lido) |  |
| coluna | Meta | AdminPainelKPI.tsx:119 | NÃO (!lido) |  |
| coluna | Tolerância | AdminPainelKPI.tsx:120 | NÃO (!lido) |  |
| coluna | Realizado | AdminPainelKPI.tsx:121 | NÃO (!lido) |  |
| coluna | Qtd | AdminPainelKPI.tsx:122 | NÃO (!lido) |  |
| coluna | Status | AdminPainelKPI.tsx:123 | NÃO (!lido) |  |
| aviso ou selo | Não lido | AdminPainelKPI.tsx:139 | NÃO (!lido) E sem |  |
| aviso ou selo | <Selo familia={st.familia}> | AdminPainelKPI.tsx:139 | NÃO (!lido) E NÃO (sem) |  |

## src/AdminPainelLixeira.tsx (23)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| atualização periódica | intervaloVisivel(() => setAgora(Date.now()), 60000) | AdminPainelLixeira.tsx:111 | sempre |  |
| pergunta | `Restaurar este registro para "${nome}"?` | AdminPainelLixeira.tsx:118 | sempre |  |
| mensagem | ins.error.code === '23505' \|\| /duplicate key/i.test(ins.error.message \|\| '') ? `Não foi possível restaura… | AdminPainelLixeira.tsx:123 | se ins.error |  |
| mensagem | `O registro foi restaurado em "${nome}", mas não deu para marcar a cópia da lixeira como restaurada (${marca.… | AdminPainelLixeira.tsx:130 | se marca.error \|\| (marca.data \|\| []).length === 0 |  |
| mensagem | `Registro restaurado em "${nome}".` | AdminPainelLixeira.tsx:133 | sempre |  |
| mensagem | 'Não foi possível concluir: ' + explicarErroDoBanco(e) | AdminPainelLixeira.tsx:135 | sempre |  |
| pergunta | 'Remover permanentemente da lixeira? Esta ação não pode ser desfeita.' | AdminPainelLixeira.tsx:146 | sempre |  |
| mensagem | `Não foi possível remover da lixeira: ${r.error ? explicarErroDoBanco(r.error) : 'o banco não aplicou a mudan… | AdminPainelLixeira.tsx:149 | se r.error \|\| (r.data \|\| []).length === 0 |  |
| mensagem | 'Não foi possível concluir: ' + explicarErroDoBanco(e) | AdminPainelLixeira.tsx:151 | sempre |  |
| botão ou clique | Botao: Atualizar [onClick={ler}] | AdminPainelLixeira.tsx:166 | sempre |  |
| aviso ou selo | Os registros deletados ficam disponíveis para restauração por horas . Depois disso deixam de aparecer aqui e … | AdminPainelLixeira.tsx:169 | sempre |  |
| aviso ou selo | Não foi possível ler a lixeira ( ). Isso não quer dizer que ela esteja vazia. | AdminPainelLixeira.tsx:173 | erro |  |
| botão ou clique | Botao: Tentar de novo [onClick={ler}] | AdminPainelLixeira.tsx:173 | erro |  |
| aba ou filtro | Chips {[{ id: 'todos', rotulo: 'Todos', contagem: itens.length }, ...tabelas.map(t => ({ id: t, rotulo: rotul… | AdminPainelLixeira.tsx:178 | !erro && tabelas.length > 1 |  |
| coluna | Tabela | AdminPainelLixeira.tsx:188 | NÃO (carregando && itens.length === 0) E NÃO (erro) E NÃO (visiveis.length === 0) |  |
| coluna | Deletado em | AdminPainelLixeira.tsx:188 | NÃO (carregando && itens.length === 0) E NÃO (erro) E NÃO (visiveis.length === 0) |  |
| coluna | Expira em | AdminPainelLixeira.tsx:188 | NÃO (carregando && itens.length === 0) E NÃO (erro) E NÃO (visiveis.length === 0) |  |
| coluna | Registro | AdminPainelLixeira.tsx:188 | NÃO (carregando && itens.length === 0) E NÃO (erro) E NÃO (visiveis.length === 0) |  |
| coluna | Ações | AdminPainelLixeira.tsx:188 | NÃO (carregando && itens.length === 0) E NÃO (erro) E NÃO (visiveis.length === 0) |  |
| aviso ou selo | <Tag> | AdminPainelLixeira.tsx:196 | NÃO (carregando && itens.length === 0) E NÃO (erro) E NÃO (visiveis.length === 0) |  |
| aviso ou selo | {tempo.menosDeUmaHora ? 'Falta menos de 1 hora para sair da lixeira' : undefined} | AdminPainelLixeira.tsx:198 | NÃO (carregando && itens.length === 0) E NÃO (erro) E NÃO (visiveis.length === 0) |  |
| botão ou clique | Botao: Aguarde… Restaurar [onClick={() => restaurar(item)}] | AdminPainelLixeira.tsx:202 | NÃO (carregando && itens.length === 0) E NÃO (erro) E NÃO (visiveis.length === 0) E !tempo.expirado E disabled={ocupado != null} |  |
| botão ou clique | Botao: Remover [onClick={() => removerDaLixeira(item)}] | AdminPainelLixeira.tsx:203 | NÃO (carregando && itens.length === 0) E NÃO (erro) E NÃO (visiveis.length === 0) E disabled={ocupado != null} |  |

## src/AdminPainelLogs.tsx (8)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| botão ou clique | Botao: Atualizar [onClick={() => buscar(setor, opl)}] | AdminPainelLogs.tsx:66 | sempre |  |
| aviso ou selo | Não foi possível ler o log de movimentações ( ). Isso não quer dizer que não houve movimentação. | AdminPainelLogs.tsx:70 | erro |  |
| botão ou clique | Botao: Tentar de novo [onClick={() => buscar(setor, opl)}] | AdminPainelLogs.tsx:70 | erro |  |
| botão ou clique | form: Filtrar por setor Todos os setores Filtrar por OP Filtrar [onSubmit={e => { e.preventDefault(); buscar(… | AdminPainelLogs.tsx:75 | sempre |  |
| campo | select "acn-log-setor" | AdminPainelLogs.tsx:78 | sempre |  |
| campo | input "ex: 1324" | AdminPainelLogs.tsx:85 | sempre |  |
| coluna | (sem texto) | AdminPainelLogs.tsx:94 | NÃO (carregando) E NÃO (erro) E NÃO (logs.length === 0) |  |
| aviso ou selo | <Tag> | AdminPainelLogs.tsx:100 | NÃO (carregando) E NÃO (erro) E NÃO (logs.length === 0) |  |

## src/AdminPainelNotificacoes.tsx (15)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| mensagem | 'Escolha o perfil e a pessoa.' | AdminPainelNotificacoes.tsx:55 | se !novo.perfil \|\| !novo.usuario_id |  |
| mensagem | error.code === '23505' \|\| /duplicate key/i.test(error.message \|\| '') ? `${nomeDe(novo.usuario_id)} já res… | AdminPainelNotificacoes.tsx:60 | se error |  |
| mensagem | `${nomeDe(novo.usuario_id)} agora responde por "${novo.perfil}".` | AdminPainelNotificacoes.tsx:65 | sempre |  |
| mensagem | 'Não foi possível concluir: ' + explicarErroDoBanco(e) | AdminPainelNotificacoes.tsx:68 | sempre |  |
| pergunta | `Tirar ${nome} da lista de quem responde por "${r.perfil}"?\nEla deixa de receber os avisos (Menções) desse p… | AdminPainelNotificacoes.tsx:78 | sempre |  |
| mensagem | `Não foi possível remover ${nome}: ${error ? explicarErroDoBanco(error) : 'o banco não aplicou a mudança (só … | AdminPainelNotificacoes.tsx:82 | se error \|\| (data \|\| []).length === 0 |  |
| mensagem | 'Não foi possível concluir: ' + explicarErroDoBanco(e) | AdminPainelNotificacoes.tsx:84 | sempre |  |
| aviso ou selo | Recebe os avisos (Menções) de um perfil sem ter esse perfil (ex.: PCP → quem cuida do PCP). As permissões da … | AdminPainelNotificacoes.tsx:99 | sempre |  |
| aviso ou selo | Não foi possível ler a lista de responsáveis ( ). Isso não quer dizer que ninguém esteja definido. Enquanto n… | AdminPainelNotificacoes.tsx:103 | erro |  |
| botão ou clique | Botao: Tentar de novo [onClick={ler}] | AdminPainelNotificacoes.tsx:103 | erro |  |
| aviso ou selo | inativo | AdminPainelNotificacoes.tsx:115 | NÃO (!lido) E NÃO (erro) E NÃO (responsaveis.length === 0) E r.usuario && r.usuario.ativo === false |  |
| botão ou clique | Botao: {`Remover ${r.usuario?.nome} de ${r.perfil}`} [onClick={() => remover(r)}] | AdminPainelNotificacoes.tsx:116 | NÃO (!lido) E NÃO (erro) E NÃO (responsaveis.length === 0) E disabled={travado} |  |
| botão ou clique | form: Perfil Perfil… Pessoa Pessoa… ( ) Adicionar [onSubmit={e => { e.preventDefault(); adicionar(); }}] | AdminPainelNotificacoes.tsx:121 | sempre |  |
| campo | select "Perfil" | AdminPainelNotificacoes.tsx:124 | disabled={!!erro \|\| !lido} |  |
| campo | select "Pessoa" | AdminPainelNotificacoes.tsx:131 | disabled={!!erro \|\| !lido} |  |

## src/AdminPainelPerfis.tsx (37)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| mensagem | 'Informe um nome para o perfil.' | AdminPainelPerfis.tsx:92 | se !nome |  |
| mensagem | `Já existe um perfil chamado "${igual.nome}". Use outro nome.` | AdminPainelPerfis.tsx:94 | se igual |  |
| pergunta | `Renomear o perfil "${modal.nome}" para "${nome}"?\n\n${frasePessoas(pessoas)} O perfil delas continua escrit… | AdminPainelPerfis.tsx:101 | se modal.mode === 'editar' && nome !== modal.nome E se pessoas === null \|\| pessoas.length > 0 |  |
| mensagem | `Não foi possível salvar: ${r.error ? explicarErroDoBanco(r.error) : 'o banco não aplicou a mudança (o perfil… | AdminPainelPerfis.tsx:113 | se r.error \|\| (r.data \|\| []).length === 0 |  |
| mensagem | modal.mode === 'novo' ? `Perfil "${nome}" criado.` : `Perfil "${nome}" atualizado.` | AdminPainelPerfis.tsx:116 | sempre |  |
| mensagem | 'Não foi possível concluir: ' + explicarErroDoBanco(e) | AdminPainelPerfis.tsx:119 | sempre |  |
| pergunta | `Excluir o perfil "${p.nome}"?\n\n${frasePessoas(pessoas)} As telas e permissões que elas já têm NÃO mudam (o… | AdminPainelPerfis.tsx:136 | sempre |  |
| mensagem | `Não foi possível excluir o perfil "${p.nome}": ${error ? explicarErroDoBanco(error) : 'o banco não aplicou a… | AdminPainelPerfis.tsx:138 | se error \|\| (data \|\| []).length === 0 |  |
| mensagem | `Perfil "${p.nome}" excluído.` | AdminPainelPerfis.tsx:139 | sempre |  |
| mensagem | 'Não foi possível concluir: ' + explicarErroDoBanco(e) | AdminPainelPerfis.tsx:141 | sempre |  |
| mensagem | 'Todos os perfis padrão já existem.' | AdminPainelPerfis.tsx:155 | se novos.length === 0 |  |
| pergunta | `Isso vai criar ${plural(novos.length, 'perfil padrão', 'perfis padrão')} que ainda não ${novos.length === 1 … | AdminPainelPerfis.tsx:158 | sempre |  |
| mensagem | `Não foi possível importar os perfis padrão: ${error ? explicarErroDoBanco(error) : 'o banco não confirmou to… | AdminPainelPerfis.tsx:160 | se error \|\| (data \|\| []).length !== novos.length |  |
| mensagem | `${plural(novos.length, 'perfil padrão criado', 'perfis padrão criados')}.` | AdminPainelPerfis.tsx:161 | sempre |  |
| mensagem | 'Não foi possível concluir: ' + explicarErroDoBanco(e) | AdminPainelPerfis.tsx:163 | sempre |  |
| aviso ou selo | Configure as permissões padrão de cada perfil. Ao clicar em ⚡ Aplicar permissões do perfil na tela de usuário… | AdminPainelPerfis.tsx:174 | sempre |  |
| aviso ou selo | Não foi possível ler os perfis ( ). Isso não quer dizer que não haja nenhum cadastrado. Enquanto não forem li… | AdminPainelPerfis.tsx:178 | erro |  |
| botão ou clique | Botao: Tentar de novo [onClick={ler}] | AdminPainelPerfis.tsx:178 | erro |  |
| botão ou clique | Botao: Importar Perfis Padrão [onClick={importarPadroes}] | AdminPainelPerfis.tsx:183 | disabled={travado} |  |
| botão ou clique | Botao: Novo Perfil [onClick={abrirNovo}] | AdminPainelPerfis.tsx:184 | disabled={travado} |  |
| coluna | Perfil | AdminPainelPerfis.tsx:195 | NÃO (!lido) E NÃO (erro) E NÃO (perfis.length === 0) |  |
| coluna | Descrição | AdminPainelPerfis.tsx:196 | NÃO (!lido) E NÃO (erro) E NÃO (perfis.length === 0) |  |
| coluna | Abas liberadas | AdminPainelPerfis.tsx:197 | NÃO (!lido) E NÃO (erro) E NÃO (perfis.length === 0) |  |
| coluna | Autoriza RH | AdminPainelPerfis.tsx:198 | NÃO (!lido) E NÃO (erro) E NÃO (perfis.length === 0) |  |
| coluna | Outras extras | AdminPainelPerfis.tsx:199 | NÃO (!lido) E NÃO (erro) E NÃO (perfis.length === 0) |  |
| coluna | Ações | AdminPainelPerfis.tsx:200 | NÃO (!lido) E NÃO (erro) E NÃO (perfis.length === 0) |  |
| aviso ou selo | Todas as abas | AdminPainelPerfis.tsx:212 | NÃO (!lido) E NÃO (erro) E NÃO (perfis.length === 0) E n >= IDS_DAS_ABAS.length |  |
| aviso ou selo | aba abas | AdminPainelPerfis.tsx:213 | NÃO (!lido) E NÃO (erro) E NÃO (perfis.length === 0) E NÃO (n >= IDS_DAS_ABAS.length) |  |
| aviso ou selo | Autoriza | AdminPainelPerfis.tsx:215 | NÃO (!lido) E NÃO (erro) E NÃO (perfis.length === 0) E p.pode_autorizar_rh |  |
| botão ou clique | Botao: {`Editar ${p.nome}`} [onClick={() => abrirEditar(p)}] | AdminPainelPerfis.tsx:219 | NÃO (!lido) E NÃO (erro) E NÃO (perfis.length === 0) E disabled={travado} |  |
| botão ou clique | Botao: {`Excluir ${p.nome}`} [onClick={() => excluir(p)}] | AdminPainelPerfis.tsx:220 | NÃO (!lido) E NÃO (erro) E NÃO (perfis.length === 0) E disabled={travado} |  |
| janela | "modal-overlay" | AdminPainelPerfis.tsx:233 | modal |  |
| botão ou clique | Botao: "Fechar" [onClick={fechar}] | AdminPainelPerfis.tsx:237 | modal E disabled={ocupado} |  |
| campo | input "acn-perf-nome" | AdminPainelPerfis.tsx:243 | modal |  |
| campo | input "Ex: Acesso ao módulo de Engenharia e Demandas Avulsas" | AdminPainelPerfis.tsx:247 | modal |  |
| botão ou clique | Botao: Cancelar [onClick={fechar}] | AdminPainelPerfis.tsx:254 | modal E disabled={ocupado} |  |
| botão ou clique | Botao: Salvando… Salvar perfil [onClick={salvar}] | AdminPainelPerfis.tsx:255 | modal E disabled={ocupado} |  |

## src/AdminPainelPlataformas.tsx (36)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| mensagem | 'Não foi possível concluir: ' + explicarErroDoBanco(e) | AdminPainelPlataformas.tsx:96 | sempre |  |
| mensagem | 'Informe o nome da plataforma.' | AdminPainelPlataformas.tsx:103 | se !nome |  |
| mensagem | 'O desconto precisa ser um número de 0 a 100.' | AdminPainelPlataformas.tsx:104 | se !pctValido(form.desconto_pct) |  |
| mensagem | 'A retenção precisa ser um número de 0 a 100.' | AdminPainelPlataformas.tsx:105 | se !pctValido(form.retencao_pct) |  |
| mensagem | `Já existe uma plataforma chamada "${igual.nome}"${igual.ativo === false ? ' (inativa: reative-a em vez de cr… | AdminPainelPlataformas.tsx:107 | se igual |  |
| pergunta | `Mudar a plataforma "${o.nome}"?\n\n${fraseUso(n, 'elas passam a mostrar o nome e a calcular com o desconto e… | AdminPainelPlataformas.tsx:115 | se modal.mode === 'editar' E se mudou E se n === null \|\| n > 0 |  |
| mensagem | `Não foi possível salvar a plataforma: ${r.error ? explicarErroDoBanco(r.error) : 'o banco não aplicou a muda… | AdminPainelPlataformas.tsx:123 | se r.error \|\| (r.data \|\| []).length === 0 |  |
| mensagem | modal.mode === 'nova' ? `Plataforma "${nome}" criada.` : `Plataforma "${nome}" atualizada.` | AdminPainelPlataformas.tsx:126 | sempre |  |
| pergunta | `Excluir a plataforma "${p.nome}"?\n\n${fraseUso(n, 'elas passam a abrir SEM a plataforma (sem desconto nem r… | AdminPainelPlataformas.tsx:132 | sempre |  |
| mensagem | `Não foi possível excluir a plataforma "${p.nome}": ${error ? explicarErroDoBanco(error) : 'o banco não aplic… | AdminPainelPlataformas.tsx:134 | se error \|\| (data \|\| []).length === 0 |  |
| mensagem | `Plataforma "${p.nome}" excluída.` | AdminPainelPlataformas.tsx:135 | sempre |  |
| pergunta | `Desativar a plataforma "${p.nome}"?\n\n${fraseUso(n, 'elas passam a abrir SEM a plataforma (a lista da Forma… | AdminPainelPlataformas.tsx:142 | se desativando E (n === null \|\| n > 0) |  |
| mensagem | `Não foi possível ${desativando ? 'desativar' : 'ativar'} a plataforma "${p.nome}": ${error ? explicarErroDoB… | AdminPainelPlataformas.tsx:145 | se error \|\| (data \|\| []).length === 0 |  |
| mensagem | `Plataforma "${p.nome}" ${desativando ? 'desativada' : 'ativada'}.` | AdminPainelPlataformas.tsx:146 | sempre |  |
| aviso ou selo | Plataformas homologadas pelos órgãos públicos para gestão de contratação (NEO, QFrotas, Prime...). O desconto… | AdminPainelPlataformas.tsx:155 | sempre |  |
| aviso ou selo | Não foi possível ler as plataformas ( ). Isso não quer dizer que não haja nenhuma cadastrada. Enquanto não fo… | AdminPainelPlataformas.tsx:159 | erro |  |
| botão ou clique | Botao: Tentar de novo [onClick={ler}] | AdminPainelPlataformas.tsx:159 | erro |  |
| aviso ou selo | Não foi possível contar em quantas formações de preço cada plataforma é usada. A coluna "Formações" fica em b… | AdminPainelPlataformas.tsx:164 | lido && !erro && uso === null |  |
| botão ou clique | Botao: Nova Plataforma [onClick={abrirNova}] | AdminPainelPlataformas.tsx:167 | disabled={travado} |  |
| coluna | Plataforma | AdminPainelPlataformas.tsx:176 | NÃO (!lido) E NÃO (erro) E NÃO (plataformas.length === 0) |  |
| coluna | Desconto | AdminPainelPlataformas.tsx:177 | NÃO (!lido) E NÃO (erro) E NÃO (plataformas.length === 0) |  |
| coluna | Retenção | AdminPainelPlataformas.tsx:178 | NÃO (!lido) E NÃO (erro) E NÃO (plataformas.length === 0) |  |
| coluna | Formações | AdminPainelPlataformas.tsx:179 | NÃO (!lido) E NÃO (erro) E NÃO (plataformas.length === 0) |  |
| coluna | Status | AdminPainelPlataformas.tsx:180 | NÃO (!lido) E NÃO (erro) E NÃO (plataformas.length === 0) |  |
| coluna | Ações | AdminPainelPlataformas.tsx:181 | NÃO (!lido) E NÃO (erro) E NÃO (plataformas.length === 0) |  |
| aviso ou selo | Ativa Inativa | AdminPainelPlataformas.tsx:192 | NÃO (!lido) E NÃO (erro) E NÃO (plataformas.length === 0) |  |
| botão ou clique | Botao: Desativar Ativar [onClick={() => alternarAtivo(p)}] | AdminPainelPlataformas.tsx:195 | NÃO (!lido) E NÃO (erro) E NÃO (plataformas.length === 0) E disabled={travado} |  |
| botão ou clique | Botao: {`Editar ${p.nome}`} [onClick={() => abrirEditar(p)}] | AdminPainelPlataformas.tsx:196 | NÃO (!lido) E NÃO (erro) E NÃO (plataformas.length === 0) E disabled={travado} |  |
| botão ou clique | Botao: {`Excluir ${p.nome}`} [onClick={() => excluir(p)}] | AdminPainelPlataformas.tsx:197 | NÃO (!lido) E NÃO (erro) E NÃO (plataformas.length === 0) E disabled={travado} |  |
| janela | "modal-overlay" | AdminPainelPlataformas.tsx:210 | modal |  |
| botão ou clique | Botao: "Fechar" [onClick={fechar}] | AdminPainelPlataformas.tsx:214 | modal E disabled={ocupado} |  |
| campo | input "Ex: NEO, QFrotas, Prime" | AdminPainelPlataformas.tsx:220 | modal |  |
| campo | input "acn-plat-desc" | AdminPainelPlataformas.tsx:224 | modal |  |
| campo | input "acn-plat-ret" | AdminPainelPlataformas.tsx:228 | modal |  |
| botão ou clique | Botao: Cancelar [onClick={fechar}] | AdminPainelPlataformas.tsx:233 | modal E disabled={ocupado} |  |
| botão ou clique | Botao: Salvando… Salvar plataforma [onClick={salvar}] | AdminPainelPlataformas.tsx:234 | modal E disabled={ocupado} |  |

## src/AdminPainelUsuarios.tsx (73)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| mensagem | 'Não foi possível concluir: ' + explicarErroDoBanco(e) | AdminPainelUsuarios.tsx:144 | sempre |  |
| mensagem | 'Não foi possível ler os modelos de perfil, então não dá para aplicar um (aplicaria o padrão do código no lug… | AdminPainelUsuarios.tsx:153 | se erroModelos |  |
| mensagem | `As telas foram trocadas pelas do perfil "${nomePerfil}" (${contarAbas(abas)} telas). Confira abaixo e clique… | AdminPainelUsuarios.tsx:160 | sempre |  |
| mensagem | novo ? 'Preencha nome, e-mail e senha.' : 'Nome e e-mail são obrigatórios.' | AdminPainelUsuarios.tsx:211 | se !nome \|\| !email \|\| (novo && !senha) |  |
| mensagem | 'Informe um e-mail válido (com @).' | AdminPainelUsuarios.tsx:212 | se !email.includes('@') |  |
| mensagem | 'A senha precisa ter no mínimo 4 caracteres.' | AdminPainelUsuarios.tsx:214 | se senha.length > 0 && senha.length < 4 |  |
| mensagem | recusaWhats | AdminPainelUsuarios.tsx:217 | se recusaWhats |  |
| mensagem | novo ? 'Informe a sua senha (de Admin) para criar o usuário com senha.' : 'Informe a sua senha (de Admin) par… | AdminPainelUsuarios.tsx:218 | se senha.length > 0 && !senhaAdmin |  |
| mensagem | repetido | AdminPainelUsuarios.tsx:220 | se repetido |  |
| mensagem | 'Não foi possível conferir a sua senha de Admin: ' + explicarErroDoBanco(c.error) | AdminPainelUsuarios.tsx:226 | se novo E se c.error |  |
| mensagem | 'Sua senha de Admin não confere.' | AdminPainelUsuarios.tsx:227 | se novo E se c.data !== true |  |
| mensagem | `Não foi possível criar o usuário: ${r.error ? explicarErroDoBanco(r.error) : 'o banco não devolveu o cadastr… | AdminPainelUsuarios.tsx:232 | se novo E se r.error \|\| !r.data?.id |  |
| mensagem | `O usuário "${nome}" foi criado, mas ficou SEM senha definida (${semSenha}). Abra "Editar" nele e defina a se… | AdminPainelUsuarios.tsx:234 | se novo E se semSenha |  |
| mensagem | `Usuário "${nome}" criado.` | AdminPainelUsuarios.tsx:235 | se novo |  |
| mensagem | m | AdminPainelUsuarios.tsx:244 | se u.perfil === 'Admin' && form.perfil !== 'Admin' E se m |  |
| mensagem | 'Esse gestor tem esta pessoa como gestor (direta ou indiretamente): um seria gestor do outro. Escolha outra p… | AdminPainelUsuarios.tsx:247 | se (form.gestor_id \|\| null) !== (u.gestor_id \|\| null) && form.gestor_id && fechariaLacoDeGestor(u.id, form.gestor_id, usuarios) |  |
| mensagem | `Não foi possível definir a senha: ${m}` | AdminPainelUsuarios.tsx:252 | se senha.length >= 4 E se m |  |
| mensagem | `${senha.length >= 4 ? 'A nova senha JÁ foi definida, mas o resto do cadastro não foi gravado: ' : 'Não foi p… | AdminPainelUsuarios.tsx:259 | se r.error \|\| (r.data \|\| []).length === 0 |  |
| mensagem | `Nome alterado para ${nome}. Os registros da pessoa acompanham o nome novo pelo ID (não foi possível ler quan… | AdminPainelUsuarios.tsx:267 | se renomeou E se g.error \|\| !g.data |  |
| mensagem | `Nome alterado para ${nome}: ${Number(g.data.registros).toLocaleString('pt-BR')} registros (responsável, cria… | AdminPainelUsuarios.tsx:268 | se renomeou |  |
| mensagem | `Usuário "${nome}" atualizado.` | AdminPainelUsuarios.tsx:269 | sempre |  |
| mensagem | 'Este usuário está inativo — reative antes de testar com a sessão dele.' | AdminPainelUsuarios.tsx:277 | se !u.ativo |  |
| pergunta | `Acessar o sistema como "${u.nome}" (${u.perfil})?\n\nVocê pode voltar a qualquer momento pelo botão "Voltar … | AdminPainelUsuarios.tsx:278 | sempre |  |
| mensagem | `Não foi possível ligar o "Ver como" no banco: ${ligou.erro \|\| 'sem resposta'}. Nada foi trocado.` | AdminPainelUsuarios.tsx:282 | se !ligou.ok |  |
| mensagem | 'Não foi possível trocar a sessão neste navegador: ' + (e?.message \|\| e) | AdminPainelUsuarios.tsx:306 | sempre |  |
| pergunta | `Excluir permanentemente "${u.nome}"? Esta ação não pode ser desfeita.` | AdminPainelUsuarios.tsx:311 | sempre |  |
| mensagem | `"${u.nome}" tem histórico no sistema (registros de auditoria, responsabilidades ou pessoas que ela gerencia)… | AdminPainelUsuarios.tsx:315 | se r.error?.code === '23503' \|\| /foreign key/i.test(String(r.error?.message \|\| '')) |  |
| mensagem | `Não foi possível excluir "${u.nome}": ${r.error ? explicarErroDoBanco(r.error) : 'o banco não aplicou a excl… | AdminPainelUsuarios.tsx:317 | se r.error \|\| (r.data \|\| []).length === 0 |  |
| mensagem | `Usuário "${u.nome}" excluído.` | AdminPainelUsuarios.tsx:318 | sempre |  |
| mensagem | 'Você não pode desativar o seu próprio usuário: peça a outro Admin.' | AdminPainelUsuarios.tsx:324 | se desativando E se String(u.id) === String(eu()?.id) |  |
| mensagem | m | AdminPainelUsuarios.tsx:326 | se desativando E se m |  |
| pergunta | `Desativar "${u.nome}"? Ela deixa de entrar no sistema. O cadastro e o histórico ficam, e dá para reativar de… | AdminPainelUsuarios.tsx:327 | se desativando |  |
| mensagem | `Não foi possível ${desativando ? 'desativar' : 'reativar'} "${u.nome}": ${r.error ? explicarErroDoBanco(r.er… | AdminPainelUsuarios.tsx:331 | se r.error \|\| (r.data \|\| []).length === 0 |  |
| mensagem | `Usuário "${u.nome}" ${desativando ? 'desativado' : 'reativado'}.` | AdminPainelUsuarios.tsx:332 | sempre |  |
| mensagem | m | AdminPainelUsuarios.tsx:339 | se perfil !== 'Admin' E se m |  |
| pergunta | `Trocar o perfil de "${u.nome}" de "${u.perfil \|\| 'sem perfil'}" para "${perfil}"?${perfil === 'Admin' ? '\… | AdminPainelUsuarios.tsx:341 | sempre |  |
| mensagem | `Não foi possível trocar o perfil de "${u.nome}": ${r.error ? explicarErroDoBanco(r.error) : 'o banco não apl… | AdminPainelUsuarios.tsx:344 | se r.error \|\| (r.data \|\| []).length === 0 |  |
| mensagem | `Perfil de "${u.nome}" trocado para "${perfil}".` | AdminPainelUsuarios.tsx:345 | sempre |  |
| aviso ou selo | Não foi possível ler os usuários ( ). Isso não quer dizer que não haja nenhum cadastrado. Enquanto não forem … | AdminPainelUsuarios.tsx:356 | erro |  |
| botão ou clique | Botao: Tentar de novo [onClick={ler}] | AdminPainelUsuarios.tsx:356 | erro |  |
| aviso ou selo | Não foi possível ler os perfis criados no Admin ( ). Por enquanto só aparecem os perfis fixos e "Aplicar perm… | AdminPainelUsuarios.tsx:361 | !erro && erroModelos |  |
| botão ou clique | Botao: Tentar de novo [onClick={ler}] | AdminPainelUsuarios.tsx:361 | !erro && erroModelos |  |
| aba ou filtro | Chips {[{ id: 'lista', rotulo: 'Lista' }, { id: 'matriz', rotulo: 'Matriz: quem tem o quê' }, { id: 'historic… | AdminPainelUsuarios.tsx:366 | sempre |  |
| botão ou clique | Botao: Novo usuário [onClick={abrirNovo}] | AdminPainelUsuarios.tsx:367 | visao === 'lista' E disabled={travado} |  |
| coluna | Nome | AdminPainelUsuarios.tsx:377 | NÃO (!lido) E NÃO (erro) E visao === 'lista' E NÃO (usuarios.length === 0) |  |
| coluna | E-mail | AdminPainelUsuarios.tsx:377 | NÃO (!lido) E NÃO (erro) E visao === 'lista' E NÃO (usuarios.length === 0) |  |
| coluna | Perfil | AdminPainelUsuarios.tsx:377 | NÃO (!lido) E NÃO (erro) E visao === 'lista' E NÃO (usuarios.length === 0) |  |
| coluna | WhatsApp | AdminPainelUsuarios.tsx:377 | NÃO (!lido) E NÃO (erro) E visao === 'lista' E NÃO (usuarios.length === 0) |  |
| coluna | Abas | AdminPainelUsuarios.tsx:377 | NÃO (!lido) E NÃO (erro) E visao === 'lista' E NÃO (usuarios.length === 0) |  |
| coluna | Status | AdminPainelUsuarios.tsx:377 | NÃO (!lido) E NÃO (erro) E visao === 'lista' E NÃO (usuarios.length === 0) |  |
| coluna | Ações | AdminPainelUsuarios.tsx:377 | NÃO (!lido) E NÃO (erro) E visao === 'lista' E NÃO (usuarios.length === 0) |  |
| campo | select {`Perfil de ${u.nome}`} | AdminPainelUsuarios.tsx:387 | NÃO (!lido) E NÃO (erro) E visao === 'lista' E NÃO (usuarios.length === 0) E disabled={travado} |  |
| aviso ou selo | <Tag key={t}> | AdminPainelUsuarios.tsx:396 | NÃO (!lido) E NÃO (erro) E visao === 'lista' E NÃO (usuarios.length === 0) |  |
| aviso ou selo | Ativo Inativo | AdminPainelUsuarios.tsx:399 | NÃO (!lido) E NÃO (erro) E visao === 'lista' E NÃO (usuarios.length === 0) |  |
| botão ou clique | Botao: Editar [onClick={() => abrirEditar(u)}] | AdminPainelUsuarios.tsx:402 | NÃO (!lido) E NÃO (erro) E visao === 'lista' E NÃO (usuarios.length === 0) E disabled={travado} |  |
| botão ou clique | Botao: Ver como [onClick={() => verComoUsuario(u)}] | AdminPainelUsuarios.tsx:403 | NÃO (!lido) E NÃO (erro) E visao === 'lista' E NÃO (usuarios.length === 0) E disabled={travado} |  |
| menu | {`Mais ações de ${u.nome}`} | AdminPainelUsuarios.tsx:404 | NÃO (!lido) E NÃO (erro) E visao === 'lista' E NÃO (usuarios.length === 0) |  |
| item de menu | 'Histórico de permissões' | AdminPainelUsuarios.tsx:405 | NÃO (!lido) E NÃO (erro) E visao === 'lista' E NÃO (usuarios.length === 0) |  |
| item de menu | ativo ? 'Desativar' : 'Reativar' | AdminPainelUsuarios.tsx:406 | NÃO (!lido) E NÃO (erro) E visao === 'lista' E NÃO (usuarios.length === 0) E desativado=travado |  |
| item de menu | 'Excluir' | AdminPainelUsuarios.tsx:407 | NÃO (!lido) E NÃO (erro) E visao === 'lista' E NÃO (usuarios.length === 0) E oculto=ativo E desativado=travado |  |
| janela | "modal-overlay" | AdminPainelUsuarios.tsx:423 | modal |  |
| botão ou clique | Botao: "Fechar" [onClick={fechar}] | AdminPainelUsuarios.tsx:427 | modal E disabled={ocupado} |  |
| campo | input "acn-usr-nome" | AdminPainelUsuarios.tsx:433 | modal |  |
| aviso ou selo | Ao salvar, passa a ser em todos os registros (responsável, criado por, menções, histórico…): a pessoa é a mes… | AdminPainelUsuarios.tsx:436 | modal E !novo |  |
| campo | input "acn-usr-email" | AdminPainelUsuarios.tsx:445 | modal |  |
| campo | CampoTelefone "(11) 98765-4321" | AdminPainelUsuarios.tsx:449 | modal |  |
| campo | select "acn-usr-perfil" | AdminPainelUsuarios.tsx:453 | modal |  |
| botão ou clique | Botao: Aplicar permissões do perfil [onClick={() => aplicarPerfil(form.perfil)}] | AdminPainelUsuarios.tsx:456 | modal E disabled={!!erroModelos \|\| ocupado} |  |
| campo | select "acn-usr-gestor" | AdminPainelUsuarios.tsx:461 | modal E !novo |  |
| campo | input "Mínimo 4 caracteres" | AdminPainelUsuarios.tsx:469 | modal |  |
| campo | input "acn-usr-senhaadmin" | AdminPainelUsuarios.tsx:474 | modal E (novo \|\| String(form.senha \|\| '').length > 0) |  |
| botão ou clique | Botao: Cancelar [onClick={fechar}] | AdminPainelUsuarios.tsx:482 | modal E disabled={ocupado} |  |
| botão ou clique | Botao: Salvando… Criar usuário Salvar [onClick={salvar}] | AdminPainelUsuarios.tsx:483 | modal E disabled={ocupado} |  |

## src/FeriadosAdmin.tsx (21)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| mensagem | 'Não foi possível carregar os feriados: ' + error.message | FeriadosAdmin.tsx:36 | se error |  |
| mensagem | erro | FeriadosAdmin.tsx:54 | se erro |  |
| mensagem | `Não foi possível ${editando ? 'salvar o feriado' : 'adicionar o feriado'}: ` + error.message | FeriadosAdmin.tsx:61 | se error |  |
| mensagem | editando ? `Feriado atualizado: ${dados.nome}.` : `Feriado adicionado: ${dados.nome}.` | FeriadosAdmin.tsx:62 | sempre |  |
| pergunta | `Remover "${f.nome}" (${textoDoPeriodo(f)})? ${diasDoFeriado(f) > 1 ? 'Nesses dias' : 'Nesse dia'} o tempo da… | FeriadosAdmin.tsx:74 | sempre |  |
| mensagem | 'Não foi possível remover o feriado: ' + error.message | FeriadosAdmin.tsx:76 | se error |  |
| mensagem | 'Feriado removido.' | FeriadosAdmin.tsx:78 | sempre |  |
| campo | input {form.data} | FeriadosAdmin.tsx:94 | sempre |  |
| campo | input {form.data_fim} | FeriadosAdmin.tsx:96 | sempre |  |
| campo | input "Ex.: Férias coletivas de fim de ano" | FeriadosAdmin.tsx:98 | sempre |  |
| campo | select {form.abrangencia} | FeriadosAdmin.tsx:101 | sempre |  |
| botão ou clique | Botao: Salvando… Salvar alteração Adicionar período Adicionar feriado [onClick={salvar}] | FeriadosAdmin.tsx:104 | disabled={salvando} |  |
| botão ou clique | Botao: Cancelar [onClick={limpar}] | FeriadosAdmin.tsx:107 | editando E disabled={salvando} |  |
| aba ou filtro | Chips {anos.map(a => ({ id: a, rotulo: a, contagem: feriados.filter(f => tocaOAno(f, a)).length }))} | FeriadosAdmin.tsx:115 | sempre |  |
| coluna | Data | FeriadosAdmin.tsx:123 | NÃO (carregando) E NÃO (doAno.length === 0) |  |
| coluna | Feriado | FeriadosAdmin.tsx:123 | NÃO (carregando) E NÃO (doAno.length === 0) |  |
| coluna | Tipo | FeriadosAdmin.tsx:123 | NÃO (carregando) E NÃO (doAno.length === 0) |  |
| coluna | Ações | FeriadosAdmin.tsx:123 | NÃO (carregando) E NÃO (doAno.length === 0) |  |
| aviso ou selo | <Tag> | FeriadosAdmin.tsx:132 | NÃO (carregando) E NÃO (doAno.length === 0) |  |
| botão ou clique | Botao: Editar [onClick={() => editar(f)}] | FeriadosAdmin.tsx:134 | NÃO (carregando) E NÃO (doAno.length === 0) |  |
| botão ou clique | Botao: Remover [onClick={() => remover(f)}] | FeriadosAdmin.tsx:135 | NÃO (carregando) E NÃO (doAno.length === 0) |  |

## src/FluxoConfigTela.tsx (2)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| mensagem | 'Não foi possível salvar: ' + error.message | FluxoConfigTela.tsx:45 | se error |  |
| aba ou filtro | Chips {MODOS.map(m => ({ id: m.valor, rotulo: m.rotulo, titulo: m.ajuda }))} | FluxoConfigTela.tsx:65 | sempre |  |

## src/HistoricoDePermissoes.tsx (8)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| campo | select "Pessoa" | HistoricoDePermissoes.tsx:47 | sempre |  |
| botão ou clique | Botao: Lendo… Atualizar [onClick={ler}] | HistoricoDePermissoes.tsx:51 | disabled={carregando} |  |
| coluna | Quando | HistoricoDePermissoes.tsx:59 | linhas.length > 0 |  |
| coluna | Quem mudou | HistoricoDePermissoes.tsx:59 | linhas.length > 0 |  |
| coluna | De quem | HistoricoDePermissoes.tsx:59 | linhas.length > 0 |  |
| coluna | O quê | HistoricoDePermissoes.tsx:59 | linhas.length > 0 |  |
| coluna | Antes → depois | HistoricoDePermissoes.tsx:59 | linhas.length > 0 |  |
| botão ou clique | Botao: Ver mais antigas [onClick={() => setLimite(l => l + 200)}] | HistoricoDePermissoes.tsx:76 | linhas.length >= limite |  |

## src/MatrizDePermissoes.tsx (9)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| campo | input "Buscar pessoa…" | MatrizDePermissoes.tsx:97 | sempre |  |
| campo | select "Perfil" | MatrizDePermissoes.tsx:98 | sempre |  |
| campo | select "Quem tem" | MatrizDePermissoes.tsx:102 | sempre |  |
| aba ou filtro | Chips {[{ id: 'tudo', rotulo: 'Tudo' }, { id: 'telas', rotulo: 'Telas' }, { id: 'extras', rotulo: 'Extras' }]} | MatrizDePermissoes.tsx:107 | sempre |  |
| campo | input | MatrizDePermissoes.tsx:108 | sempre |  |
| botão ou clique | Botao: Imprimir [onClick={imprimir}] | MatrizDePermissoes.tsx:110 | disabled={!linhas.length} |  |
| botão ou clique | Botao: Planilha (CSV) [onClick={baixar}] | MatrizDePermissoes.tsx:111 | disabled={!linhas.length} |  |
| coluna | Pessoa | MatrizDePermissoes.tsx:119 | sempre |  |
| coluna | {`${c.grupo}: ${c.rotulo}`} | MatrizDePermissoes.tsx:120 | sempre |  |

## src/PermissoesDoUsuario.tsx (6)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| botão ou clique | Botao: Marcar todas [onClick={() => grava(IDS_DAS_ABAS)}] | PermissoesDoUsuario.tsx:26 | sempre |  |
| botão ou clique | Botao: Só o básico [onClick={() => grava([])}] | PermissoesDoUsuario.tsx:27 | sempre |  |
| campo | input | PermissoesDoUsuario.tsx:39 | disabled={a.id === 'dashboard'} |  |
| botão ou clique | BotaoLink: todas [onClick={() => grupoTodos(ids, true)}] | PermissoesDoUsuario.tsx:45 | ids.length > 1 |  |
| botão ou clique | BotaoLink: nenhuma [onClick={() => grupoTodos(ids, false)}] | PermissoesDoUsuario.tsx:46 | ids.length > 1 |  |
| campo | input | PermissoesDoUsuario.tsx:70 | sempre |  |

## src/Veiculos.tsx (3)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| pergunta | 'Atualizar o espelho da Tabela FIPE?\n\n' + 'São cerca de 330 consultas e leva alguns minutos. Pode deixar ro… | Veiculos.tsx:267 | sempre |  |
| mensagem | r.falhas.length ? `Atualizado com ressalvas: ${r.marcas} marcas e ${r.modelos} modelos.\n\n${r.falhas.length}… | Veiculos.tsx:274 | sempre |  |
| botão ou clique | Botao: Atualizando… Atualizar da FIPE [onClick={e => { e.stopPropagation(); rodar(); }}] | Veiculos.tsx:291 | pode E disabled={rodando} |  |

## src/VeiculoCadastro.tsx (42)

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| mensagem | 'Nada mudou no cadastro.' | VeiculoCadastro.tsx:190 | se !mudou && !afetadas.length |  |
| mensagem | 'O nome passa de 100 letras e não cabe no campo "Modelo" da OP. Encurte o nome.' | VeiculoCadastro.tsx:194 | se afetadas.length E se nome.length > 100 |  |
| pergunta | `Trocar o "Modelo" de ${afetadas.length} OP(s) para "${nome}"?\n\n${resumo}\n\n` + 'A ficha do veículo também… | VeiculoCadastro.tsx:198 | se afetadas.length |  |
| mensagem | 'Não foi possível salvar: ' + error.message | VeiculoCadastro.tsx:206 | se error |  |
| mensagem | `A ficha foi salva, mas não deu para atualizar o Modelo das OPs: ${falhouOps}` | VeiculoCadastro.tsx:228 | se falhouOps |  |
| mensagem | `Ficha salva. O Modelo mudou em ${trocadas} de ${afetadas.length} OP(s) — confira as outras.` | VeiculoCadastro.tsx:229 | se afetadas.length && trocadas !== afetadas.length |  |
| mensagem | afetadas.length ? `Ficha salva. O Modelo de ${trocadas} OP(s) foi atualizado.` : 'Ficha salva.' | VeiculoCadastro.tsx:230 | sempre |  |
| mensagem | 'Informe a marca e o nome do veículo.' | VeiculoCadastro.tsx:237 | se !marca \|\| !nome |  |
| mensagem | 'O ano final não pode ser menor que o inicial.' | VeiculoCadastro.tsx:240 | se de && ate && ate < de |  |
| mensagem | 'Não foi possível salvar: ' + error.message | VeiculoCadastro.tsx:257 | se error |  |
| botão ou clique | div: Editar veículo Cadastrar veículo · OP(s) ligada(s) ` · cadastrado por ${veiculo.criado_por_nome}` Para c… | VeiculoCadastro.tsx:264 | sempre |  |
| botão ou clique | div: Editar veículo Cadastrar veículo · OP(s) ligada(s) ` · cadastrado por ${veiculo.criado_por_nome}` Para c… | VeiculoCadastro.tsx:265 | sempre |  |
| aviso ou selo | · OP(s) ligada(s) ` · cadastrado por ${veiculo.criado_por_nome}` Para corrigir só o nome, os anos ou a observ… | VeiculoCadastro.tsx:272 | editando |  |
| aba ou filtro | Chips {TIPOS_VEICULO.map(t => ({ id: t.chave, rotulo: t.rotulo }))} | VeiculoCadastro.tsx:283 | sempre |  |
| campo | SelectBusca "Procure a marca" | VeiculoCadastro.tsx:290 | !manual |  |
| campo | SelectBusca "Procure o modelo" | VeiculoCadastro.tsx:300 | !manual E marcaId |  |
| campo | select {versaoFipeId} | VeiculoCadastro.tsx:315 | !manual E marcaId E modeloEscolhido?.versoes?.length > 1 |  |
| botão ou clique | Botao: [onClick={() => setForm(f => ({ ...f, ano_de: String(a.ano \\|\\| ''),…] | VeiculoCadastro.tsx:340 | !manual E anosVisiveis.length > 0 |  |
| botão ou clique | Botao: ver anos anteriores a [onClick={() => setVerAntigos(true)}] | VeiculoCadastro.tsx:348 | !manual E anosVisiveis.length > 0 E temAntigos && !verAntigos |  |
| campo | input "Ex.: Yamaha" | VeiculoCadastro.tsx:358 | NÃO (!manual) |  |
| campo | input "Ex.: Nivus" | VeiculoCadastro.tsx:365 | sempre |  |
| campo | input "2022" | VeiculoCadastro.tsx:376 | sempre |  |
| campo | input "2024" | VeiculoCadastro.tsx:381 | sempre |  |
| campo | input "Opcional" | VeiculoCadastro.tsx:392 | sempre |  |
| campo | input | VeiculoCadastro.tsx:406 | editando E NÃO (opsLigadas.length === 0) E NÃO (opsAfetadas.length === 0) |  |
| botão ou clique | Botao: ... Salvar Cadastrar [onClick={salvar}] | VeiculoCadastro.tsx:423 | disabled={salvando} |  |
| botão ou clique | Botao: Cancelar [onClick={aoFechar}] | VeiculoCadastro.tsx:426 | disabled={salvando} |  |
| botão ou clique | Botao: ← voltar a procurar na FIPE não está na FIPE? soltar da FIPE e editar à mão não está na FIPE? cadastra… | VeiculoCadastro.tsx:427 | sempre |  |
| campo | SelectBusca {placeholder \|\| (compacto ? 'Veículo' : 'Procure o veículo (marca, modelo ou ano)')} | VeiculoCadastro.tsx:470 | sempre |  |
| botão ou clique | Botao: Novo [onClick={() => setCadastrando(true)}] | VeiculoCadastro.tsx:477 | !compacto |  |
| botão ou clique | Botao: Editar [onClick={() => setEditandoFicha(true)}] | VeiculoCadastro.tsx:483 | podeEditarFicha |  |
| campo | SelectVeiculo {placeholder} | VeiculoCadastro.tsx:515 | sempre |  |
| aviso ou selo | … | VeiculoCadastro.tsx:565 | sempre |  |
| campo | input "Marca, modelo, ano ou quem cadastrou" | VeiculoCadastro.tsx:569 | sempre |  |
| coluna | Veículo | VeiculoCadastro.tsx:576 | NÃO (fichas === null) E NÃO (visiveis.length === 0) |  |
| coluna | Tipo | VeiculoCadastro.tsx:576 | NÃO (fichas === null) E NÃO (visiveis.length === 0) |  |
| coluna | Anos | VeiculoCadastro.tsx:576 | NÃO (fichas === null) E NÃO (visiveis.length === 0) |  |
| coluna | OPs | VeiculoCadastro.tsx:577 | NÃO (fichas === null) E NÃO (visiveis.length === 0) |  |
| coluna | Cadastrado por | VeiculoCadastro.tsx:578 | NÃO (fichas === null) E NÃO (visiveis.length === 0) |  |
| coluna | Observações | VeiculoCadastro.tsx:578 | NÃO (fichas === null) E NÃO (visiveis.length === 0) |  |
| coluna | (sem texto) | VeiculoCadastro.tsx:578 | NÃO (fichas === null) E NÃO (visiveis.length === 0) E pode |  |
| botão ou clique | Botao: Editar [onClick={() => setEditando(v)}] | VeiculoCadastro.tsx:594 | NÃO (fichas === null) E NÃO (visiveis.length === 0) E pode |  |

