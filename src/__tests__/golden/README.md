# Golden datasets — regras de negócio com resposta homologada

Cada pasta é um caso: `entrada.json` (o que a regra recebe) e `esperado.json` (o que ela deve devolver, conferido À MÃO por quem conhece o negócio, nunca copiado da saída do código).
`golden.test.ts` roda a função do sistema sobre cada `entrada.json` e exige resultado igual ao `esperado.json` (números arredondados em 4 casas).

**Regras do padrão**
- **Dados inventados, no formato real.** O repositório é público: nada de nome, CNPJ, custo ou preço de verdade. Dado real anonimizado só com o OK do Matheus e a revisão dele de cada arquivo.
- O `esperado.json` só muda por decisão de negócio (conta nova combinada com o usuário), nunca para fazer o teste passar. Mudou? Diga o porquê no commit.
- Caso novo: crie a pasta com os dois arquivos e acrescente em `golden.test.ts` o calculador com o MESMO nome da pasta. Pasta sem calculador faz o teste falhar de propósito.
- Um caso por regra e por situação de borda (zero, vazio, valor inválido, limite), cada item com uma linha de `_nota` explicando a conta.

Casos de hoje: `formacao_preco/` (a conta oficial do preço, `FormacaoCalculo.ts`).
Os testes de uma função isolada, com as contas na mão, ficam em `../regras/`.
Rodar: `npm run test:regras` (roda também dentro do `npm run conferir`, no pre-push e no CI).
Defeito plantado: estrague a fórmula de propósito, confira que o teste falha e restaure.
