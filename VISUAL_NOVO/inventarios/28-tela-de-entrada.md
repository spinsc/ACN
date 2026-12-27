# Inventário: etapa 28, Tela de entrada

**Só desta tela:** `LoginTab.tsx`.
**Também usados fora:** `FaixaDeConexao.tsx` (casca), `Interface.tsx`, `LivreTipos.ts`, `SessaoBanco.ts`, `banco/index.ts`. Dentro das compartilhadas: `Icone.tsx`.
**Compartilhados que ela edita:** nenhum.
**Telas em que aparece:** a entrada (sem ninguém logado, depois do Sair e com a sessão vencida; `App.tsx`).

Feito sobre `origin/main` c315c173. Testes de antes: endereços C9 e C15, 11 de 13 (as duas que falham procuram um título antigo de Compras).

## src/LoginTab.tsx

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| imagem | logo da ACN | LoginTab.tsx:71 | sempre | LoginTab.tsx:82 |
| texto | "Entrar" e "Sistema Operacional Unificado" | LoginTab.tsx:75 | sempre | LoginTab.tsx:83 e 87 |
| faixa | `<FaixaDeConexao onde="login" />`: sem internet, sistema sem responder (com Tentar agora), conexão voltou | LoginTab.tsx:82 | a peça decide (`estado === 'ok'` não mostra) | LoginTab.tsx:90 |
| aviso | recado deixado pelo App ("Por segurança, entre de novo."), lido uma vez e apagado do navegador | LoginTab.tsx:14 e 87 | `aviso && !error` | LoginTab.tsx:92 |
| erro | "Usuário inativo", "E-mail ou senha incorretos", "Não foi possível concluir a entrada com segurança…", "Erro: …" | LoginTab.tsx:91 | `error` | LoginTab.tsx:93 |
| campo | E-mail (`type=email`, `name=email`, `autoComplete=username`, rótulo ligado) | LoginTab.tsx:103 | `disabled={loading}` | LoginTab.tsx:98 |
| campo | Senha (`type=password`, `name=password`, `autoComplete=current-password`, rótulo ligado, "••••••") | LoginTab.tsx:108 | `disabled={loading}` | LoginTab.tsx:102 |
| teclado | Enter em qualquer campo entra | LoginTab.tsx:97 | `onSubmit={handleLogin}` | LoginTab.tsx:95 |
| botão | Entrar / Entrando... | LoginTab.tsx:111 | `disabled={loading}`; secundário enquanto entra | LoginTab.tsx:107 |
| texto | "Esqueceu a senha? Peça ao administrador do sistema para redefini-la." | LoginTab.tsx:117 | sempre | LoginTab.tsx:112 |
| texto | "Ambiente de Produção \| v24.0" e "© 2025 ACN Sistemas" | LoginTab.tsx:123 | sempre | LoginTab.tsx:114 |
| chamada | função de servidor `entrar`, com o e-mail sem espaço nas pontas | LoginTab.tsx:32 | ao enviar | LoginTab.tsx:41 |
| guarda | crachá (`guardarSessao`, ou `limparSessao` sem crachá novo) e `user` no navegador | LoginTab.tsx:53 | entrada aceita; com `EXIGIR_CRACHA`, só com crachá | LoginTab.tsx:60 |
| endereço | recarrega no mesmo endereço (link → entrar → destino) | LoginTab.tsx:58 | entrada aceita | LoginTab.tsx:65 |

Todas as linhas ficam com a mesma condição de antes.

## O que mudou (nada saiu)

| Antes | Agora |
|---|---|
| Cartão branco sobre fundo escuro | a marca de um lado e o formulário do outro; no celular e no tablet em pé, um embaixo do outro |
| Sempre claro | abre no claro ou no escuro que a pessoa escolheu neste computador (só lê a escolha) |
| ❌, ⏳ e ✓ escritos | faixas e botão do visual novo |
| Senha sempre escondida | botão do olho mostra e esconde; ao enviar, esconde de novo |
| No toque, tela baixa cortava o fim do cartão | a entrada rola |

## Consultas, gravações e permissões

A mesma chamada à função `entrar`, com os mesmos dois campos, e as mesmas conferências da resposta. Nada muda no que se guarda no navegador.
