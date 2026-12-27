# Inventário: etapa 28, Tela de entrada

**Só desta tela:** `LoginTab.tsx`.
**Também usados fora:** `FaixaDeConexao.tsx` (casca), `Interface.tsx`, `LivreTipos.ts`, `SessaoBanco.ts`, `banco/index.ts`. Dentro das compartilhadas: `Icone.tsx`.
**Compartilhados que ela edita:** nenhum.
**Telas em que aparece:** a entrada (sem ninguém logado, depois do Sair e com a sessão vencida; `App.tsx`).

Feito sobre `origin/main` c315c173. Testes de antes: endereços C9 e C15, 11 de 13 (as duas que falham procuram um título antigo de Compras).

## src/LoginTab.tsx

| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |
|---|---|---|---|---|
| imagem | logo da ACN | LoginTab.tsx:71 | sempre |  |
| texto | "Entrar" e "Sistema Operacional Unificado" | LoginTab.tsx:75 | sempre |  |
| faixa | `<FaixaDeConexao onde="login" />`: sem internet, sistema sem responder (com Tentar agora), conexão voltou | LoginTab.tsx:82 | a peça decide (`estado === 'ok'` não mostra) |  |
| aviso | recado deixado pelo App ("Por segurança, entre de novo."), lido uma vez e apagado do navegador | LoginTab.tsx:14 e 87 | `aviso && !error` |  |
| erro | "Usuário inativo", "E-mail ou senha incorretos", "Não foi possível concluir a entrada com segurança…", "Erro: …" | LoginTab.tsx:91 | `error` |  |
| campo | E-mail (`type=email`, `name=email`, `autoComplete=username`, rótulo ligado) | LoginTab.tsx:103 | `disabled={loading}` |  |
| campo | Senha (`type=password`, `name=password`, `autoComplete=current-password`, rótulo ligado, "••••••") | LoginTab.tsx:108 | `disabled={loading}` |  |
| teclado | Enter em qualquer campo entra | LoginTab.tsx:97 | `onSubmit={handleLogin}` |  |
| botão | Entrar / Entrando... | LoginTab.tsx:111 | `disabled={loading}`; secundário enquanto entra |  |
| texto | "Esqueceu a senha? Peça ao administrador do sistema para redefini-la." | LoginTab.tsx:117 | sempre |  |
| texto | "Ambiente de Produção \| v24.0" e "© 2025 ACN Sistemas" | LoginTab.tsx:123 | sempre |  |
| chamada | função de servidor `entrar`, com o e-mail sem espaço nas pontas | LoginTab.tsx:32 | ao enviar |  |
| guarda | crachá (`guardarSessao`, ou `limparSessao` sem crachá novo) e `user` no navegador | LoginTab.tsx:53 | entrada aceita; com `EXIGIR_CRACHA`, só com crachá |  |
| endereço | recarrega no mesmo endereço (link → entrar → destino) | LoginTab.tsx:58 | entrada aceita |  |
