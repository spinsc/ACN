// O desenho comum de todo papel que o sistema imprime (visual novo, etapa 30, 27/12/2026): a letra, as cores e as regras que se repetiam em cada impresso, cada um com a sua cor.
// Impresso novo: começa o <style> por CSS_DO_PAPEL e só escreve o que é dele (largura de coluna, assinatura…); PDF montado com jsPDF usa CABECA_DO_PDF e COR_DO_PDF.
// Só aparência: nenhum texto, dado ou condição mora aqui. Depois de mexer: ferramentas/visual_novo/impressos (gerar e comparar).
// O fundo sai no papel mesmo com "gráficos de segundo plano" desligado (print-color-adjust); por garantia, o cabeçalho das tabelas é claro com letra escura e se lê até sem o fundo.

export const LETRA_DO_PAPEL = '"IBM Plex Sans","Segoe UI",Arial,sans-serif';
export const LETRA_DE_CODIGO = '"IBM Plex Mono",Consolas,monospace';

export const CSS_DO_PAPEL = `
  *{-webkit-print-color-adjust:exact;print-color-adjust:exact}
  body{font-family:${LETRA_DO_PAPEL};font-size:12px;line-height:1.2;color:#14222b;background:#fff}
  h1{font-size:19px;line-height:1.2;margin:0 0 4px}
  h2{font-size:18px;line-height:1.2;border-bottom:3px solid #0f5f78;padding-bottom:6px;margin:0 0 10px}
  h3{font-size:13px;line-height:1.2;color:#0b3f50;margin:16px 0 6px}
  h1,h2,h3{break-after:avoid;page-break-after:avoid}
  /* sem DOCTYPE a tabela não herda a letra do corpo (sairia com 16 px): por isso o inherit */
  table{width:100%;border-collapse:collapse;font-size:inherit;line-height:inherit;color:inherit}
  thead{display:table-header-group}
  tr{break-inside:avoid;page-break-inside:avoid}
  th{background:#e7f2f5;color:#0b3f50;font-weight:700;font-size:11px;text-align:left;padding:6px 8px;border-bottom:2px solid #0f5f78}
  td{padding:6px 8px;border-bottom:1px solid #c5ced5;vertical-align:top}
  .cod,.nf{font-family:${LETRA_DE_CODIGO}}
  .desc,.f{color:#52606b;font-size:10px;margin-top:2px}
  .rodape,.footer{font-size:10px;color:#52606b}
  .caixa{display:inline-block;width:16px;height:16px;border:1.5px solid #14222b;border-radius:2px}
  @media print{button{display:none}}
`;

type Cor = [number, number, number];
/** As mesmas cores, no formato do jsPDF. */
export const COR_DO_PDF: Record<'marca' | 'escura' | 'clara' | 'zebra' | 'total' | 'tinta' | 'texto' | 'apagado' | 'faixa' | 'linha' | 'ruim' | 'atencao' | 'bom', Cor> = {
  marca: [15, 95, 120], escura: [11, 63, 80], clara: [231, 242, 245], zebra: [247, 249, 250], total: [216, 224, 229], tinta: [20, 34, 43], texto: [47, 63, 73],
  apagado: [82, 96, 107], faixa: [16, 52, 44], linha: [197, 206, 213], ruim: [156, 27, 24], atencao: [107, 71, 0], bom: [19, 92, 50],
};
/** O cabeçalho das tabelas do PDF: claro, com letra escura, como no papel. */
export const CABECA_DO_PDF: { fillColor: Cor; textColor: Cor; fontStyle: 'bold' } = { fillColor: COR_DO_PDF.clara, textColor: COR_DO_PDF.escura, fontStyle: 'bold' };
