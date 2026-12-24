// O número do lote de uma OP: tira o "/NN" da unidade (A1234.2610/03 → A1234.2610). A OP que não é de lote volta como veio.
// PLANO_PCP 7.2 (23/12/2026): havia mais de vinte cópias desta conta espalhadas pelas telas (algumas tiravam os espaços, outras não). Esta é a ÚNICA; o teste de varredura
// (src/__tests__/regras/base_do_lote.test.ts) falha se uma cópia nova aparecer. Sem nenhum import de propósito: qualquer arquivo pode usar sem risco de dependência em ciclo.
export const baseOplDe = (opl: unknown): string => String(opl || '').trim().replace(/\/\d+$/, '');
