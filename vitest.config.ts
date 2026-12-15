import { defineConfig } from 'vitest/config'

// Testes de regra de negócio (PLANO_ARQUITETURA_MEMORIA_E_GUARDRAILS.md, Etapa 2, 15/12/2026).
// Arquivo à parte do vite.config.ts de propósito: o `vite build` não carrega nada de teste, e o teste não carrega os plugins do site
// (etiqueta de build, React, legacy). Só olha src/__tests__; os testes de ferramentas/ seguem em Node puro (teste_enderecos, teste_fiscal).
export default defineConfig({
  test: {
    include: ['src/__tests__/**/*.test.ts'],
    environment: 'node',
  },
})
