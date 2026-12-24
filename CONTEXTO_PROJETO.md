# ACN Sinal Verde — visão geral da arquitetura

Sistema de gestão interno da ACN/DETECH (OPs de produção, licitações, CRM, compras, almoxarifado,
produção, fiscal, financeiro, logística, RH e formação de preços). Aplicação de página única,
publicada no GitHub Pages.

> Reescrito em 23/12/2026: a versão anterior ensinava práticas já proibidas (desligar a checagem de tipos,
> publicar por `publicar.bat`, entrar comparando a senha numa tabela).

## Onde está cada coisa

| Para saber | Leia |
|---|---|
| Como trabalhar aqui: regras, fluxo, banco, decisões de negócio | `CLAUDE.md` |
| Onde está cada assunto no código | `MAPA_SISTEMA.md` |
| Erros que já custaram tempo | `ARMADILHAS_E_SOLUCOES.md` |
| Onde a última sessão parou | `ESTADO_ATUAL_PROJETO.md` |
| O que está em andamento | os `PLANO_*.md` da raiz |

## Peças

- **React 19 + TypeScript (strict) + Vite.** Nenhum arquivo desliga a checagem de tipos.
- **Supabase** como banco, armazenamento de arquivos e funções de servidor. Não há servidor próprio.
  O endereço e a chave pública ficam em `src/supabaseClient.ts` (sem `.env`). A chave pública **não lê nada**:
  só quem entrou (crachá de sessão) lê e grava, com regras por linha.
- **Entrada:** tabela própria `auth_usuarios` mais uma sessão do banco (`SessaoBanco.ts`).
- **Banco tipado por fatias** em `src/banco/` (`npm run tipos-banco` depois de mudar o esquema).
- **Telas sob demanda** (`CarregarTela.tsx`) e endereço próprio por tela e registro (`Rotas.ts`).
- **Regras de negócio** em arquivos puros, com testes em `src/__tests__/` (Vitest).

## Comandos

```bash
npm run dev         # servidor local
npm run conferir    # tipos, travas e testes (antes de commitar)
npx vite build      # montagem (antes de commitar e publicar)
```

**Publicar:** `git push` para `main` (só com o OK do responsável); o GitHub Actions publica.
