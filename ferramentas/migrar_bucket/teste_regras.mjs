// Confere as regras puras do bucket privado (src/ArquivoPrivadoRegras.ts), sem navegador: node ferramentas/migrar_bucket/teste_regras.mjs
import { caminhoEhPrivado, caminhoDoValor, valorParaGravar, marcaDeImagemValida, MARCA_PRIVADA } from '../../src/ArquivoPrivadoRegras.ts';
let n = 0, f = 0;
const eq = (a, b, r) => { n++; if (JSON.stringify(a) !== JSON.stringify(b)) { f++; console.log('FALHA', r, JSON.stringify(a), '!=', JSON.stringify(b)); } };
const P = 'https://qgemelnuqdilnggxmrdw.supabase.co/storage/v1/object/public/acn-media/';
eq(caminhoEhPrivado('chat/abc/1_x.pdf'), true, 'chat');
eq(caminhoEhPrivado('notas-servico/123/abc_nota.pdf'), true, 'notas de serviço');
eq(caminhoEhPrivado('assinaturas/cq_A1.png'), true, 'assinaturas');
eq(caminhoEhPrivado('sac/os_1_saida/assinatura_123.png'), true, 'sac assinatura');
eq(caminhoEhPrivado('sac/os_1/123_foto.jpg'), true, 'B2: sac foto é privada');
eq(caminhoEhPrivado('sac/os_1/arquivos/123_a.pdf'), true, 'B2: sac aninhado é privado');
eq(caminhoEhPrivado('licitacoes/L1/edital_anexos/1_x.pdf'), true, 'B4: licitacoes é privado');
// B1 (26/11/2026)
for (const p of ['compras-anexos/PC1/a.pdf', 'pcp-cotacoes/c1/a.pdf', 'pcp-nf-fornecedor/f1/a.pdf', 'pcp-fretes-cotacoes/c1/a.pdf', 'pcp-fretes-canhotos/f1/a.jpg', 'logistica/1_ab.jpg',
  'centro-custo-despesas/d1/a.pdf', 'financeiro-tarefas/t1/a.pdf', 'viagens/v1/contrato/a.pdf', 'viagens/v1/comprovantes/hotel/a.pdf', 'terceiros/p1/a.pdf', 'contratos-padrao/a.pdf'])
  eq(caminhoEhPrivado(p), true, 'b1 ' + p);
eq(caminhoEhPrivado('pcp-cotacoes/c1/area-livre/123.png'), true, 'B4b: imagem de área livre é privada');
eq(caminhoEhPrivado('crm-docs/L1/nota/123.png'), true, 'B4b: imagem de nota é privada');
eq(caminhoEhPrivado('licitacoes/L1/area-livre/123.png'), true, 'B4b: área livre da licitação é privada');
eq(caminhoEhPrivado('produtos/p1/area-livre/1.png'), false, 'B4b: produtos continua público, até com nome de área livre');
eq(caminhoEhPrivado('compras-anexos'), false, 'só o nome da pasta');
eq(caminhoEhPrivado('compras-anexosx/a.pdf'), false, 'prefixo parecido de B1');
for (const p of ['opl-anexos', 'ops-em-criacao', 'demandas-avulsas', 'demandas-cotacoes', 'desenvolvimento', 'engenharia-tarefas', 'analise', 'vistorias']) eq(caminhoEhPrivado(p + '/a/x.pdf'), true, 'B2 privado: ' + p);
eq(caminhoEhPrivado('opl-anexos/a/area-livre/x.png'), true, 'B4b: imagem de texto de pasta privada é privada');
eq(caminhoEhPrivado('produtos/p/fotos/1.jpg'), false, 'produtos segue público');
eq(caminhoEhPrivado('crm-anexos/a/x.pdf'), true, 'B3: crm-anexos é privado');
eq(caminhoEhPrivado('crm-docs/L1/andamento/1.pdf'), true, 'B4: crm-docs é privado');
eq(caminhoEhPrivado('licitacoes/L1/andamento/1_a.pdf'), true, 'B4: andamento da licitação é privado');
// L4b (01/12/2026): o PDF e o XML das notas fiscais das atas e contratos moram na pasta `licitacoes` (já privada desde a B4), então não precisaram de pasta nova nem de cópia dos antigos
eq(caminhoEhPrivado('licitacoes/L1/instrumentos/I1/notas/1700000000000_pdf_danfe-1001.pdf'), true, 'L4b: PDF da nota é privado');
eq(caminhoEhPrivado('licitacoes/L1/instrumentos/I1/notas/1700000000000_xml_nfe-1001.xml'), true, 'L4b: XML da nota é privado');
eq(caminhoDoValor('privado:licitacoes/L1/instrumentos/I1/notas/1700000000000_pdf_a.pdf'), { caminho: 'licitacoes/L1/instrumentos/I1/notas/1700000000000_pdf_a.pdf', antigo: false }, 'L4b: o valor que a nota guarda vira o caminho privado');
eq(marcaDeImagemValida('privado:licitacoes/L1/instrumentos/I1/notas/1700000000000_pdf_a.pdf'), false, 'L4b: o arquivo da nota nunca vale como imagem de texto');
// L4c (01/12/2026): os documentos das atas e contratos (aba Documentos) também moram em `licitacoes` (já privada desde a B4): nenhuma pasta nova e nenhuma cópia de arquivo antigo
eq(caminhoEhPrivado('licitacoes/L1/instrumentos/I1/documentos/1700000000000_ata_assinada.pdf'), true, 'L4c: o documento da ata é privado');
eq(caminhoDoValor('privado:licitacoes/L1/instrumentos/I1/documentos/1700000000000_ata_assinada.pdf'), { caminho: 'licitacoes/L1/instrumentos/I1/documentos/1700000000000_ata_assinada.pdf', antigo: false }, 'L4c: o valor que o documento guarda vira o caminho privado');
eq(marcaDeImagemValida('privado:licitacoes/L1/instrumentos/I1/documentos/1700000000000_foto.png'), false, 'L4c: o arquivo do documento nunca vale como imagem de texto');
eq(marcaDeImagemValida('privado:licitacoes/L1/instrumentos/I1/documentos/1700000000000_nota.png'), false, 'L4c: nem o documento que se chama "nota"');
eq(caminhoDoValor(P + 'licitacoes/L1/edital_anexos/1_a.pdf'), { caminho: 'licitacoes/L1/edital_anexos/1_a.pdf', antigo: true }, 'B4: url antiga de licitação vira privada');
eq(caminhoDoValor(P + 'licitacoes/L1/area-livre/1.png'), { caminho: 'licitacoes/L1/area-livre/1.png', antigo: true }, 'B4b: url antiga de área livre vira privada');
eq(caminhoDoValor(P + 'crm-anexos/o1/1_a.docx'), { caminho: 'crm-anexos/o1/1_a.docx', antigo: true }, 'B3: url antiga de crm-anexos vira privada');
eq(caminhoDoValor(P + 'compras-anexos/PC1/a%20b.pdf'), { caminho: 'compras-anexos/PC1/a b.pdf', antigo: true }, 'url antiga de compras');
eq(caminhoDoValor(P + 'pcp-cotacoes/c1/area-livre/1.png'), { caminho: 'pcp-cotacoes/c1/area-livre/1.png', antigo: true }, 'url antiga de área livre do Compras vira privada');
// a marca que a imagem de texto guarda (B4b): só caminho de imagem de texto, nunca outro arquivo privado nem saída da pasta
eq(marcaDeImagemValida('privado:licitacoes/3f2a-1b/area-livre/1700000000000.png'), true, 'marca: área livre');
eq(marcaDeImagemValida('privado:crm-docs/3f2a-1b/nota/1700000000000.JPG'), true, 'marca: nota');
eq(marcaDeImagemValida('privado:chat/sala1/1_x.pdf'), false, 'marca: arquivo de chat não vale');
eq(marcaDeImagemValida('privado:contratos-padrao/a.pdf'), false, 'marca: contrato não vale');
eq(marcaDeImagemValida('privado:chat/sala/arquivo.pdf'), false, 'marca: pasta só de letras que não é de imagem de texto');
eq(marcaDeImagemValida('privado:contratos-padrao/modelos/a.pdf'), false, 'marca: contrato dentro de subpasta');
eq(marcaDeImagemValida('privado:licitacoes/../chat/area-livre/1.png'), false, 'marca: saída da pasta');
eq(marcaDeImagemValida('privado:licitacoes/x/area-livre/1.png" onerror="x'), false, 'marca: aspas e atributo solto');
eq(marcaDeImagemValida('https://x.com/area-livre/1.png'), false, 'marca: endereço de fora');
eq(marcaDeImagemValida(''), false, 'marca: vazia');
eq(marcaDeImagemValida(null), false, 'marca: nula');
eq(caminhoDoValor(P + 'terceiros/p1/a.pdf'), { caminho: 'terceiros/p1/a.pdf', antigo: true }, 'url antiga de terceiros');
eq(caminhoEhPrivado('chatter/x'), false, 'prefixo parecido');
eq(caminhoEhPrivado(''), false, 'vazio');
eq(caminhoEhPrivado(null), false, 'nulo');
eq(valorParaGravar('chat/a/b.png'), MARCA_PRIVADA + 'chat/a/b.png', 'gravar');
eq(caminhoDoValor('privado:chat/a/b.png'), { caminho: 'chat/a/b.png', antigo: false }, 'valor novo');
eq(caminhoDoValor('privado:'), null, 'marca sem caminho');
eq(caminhoDoValor(P + 'chat/a/1_x.pdf'), { caminho: 'chat/a/1_x.pdf', antigo: true }, 'url antiga chat');
eq(caminhoDoValor(P + 'assinaturas/cq_A1_2.png?t=1'), { caminho: 'assinaturas/cq_A1_2.png', antigo: true }, 'url antiga com consulta');
eq(caminhoDoValor(P + 'chat/a/1_%C3%A1.pdf'), { caminho: 'chat/a/1_á.pdf', antigo: true }, 'url antiga codificada');
eq(caminhoDoValor(P + 'sac/os_1/assinatura_9.png'), { caminho: 'sac/os_1/assinatura_9.png', antigo: true }, 'url antiga sac assinatura');
eq(caminhoDoValor(P + 'sac/os_1/9_foto.jpg'), { caminho: 'sac/os_1/9_foto.jpg', antigo: true }, 'B2: url antiga de foto do sac vira privada');
eq(caminhoDoValor(P + 'produtos/p1/fotos/1.jpg'), null, 'produtos segue público (decisão do usuário)');
eq(caminhoDoValor(P + 'produtos/p1/fotos/x.pdf'), null, 'url antiga de outra pasta passa direto');
eq(caminhoDoValor('https://outro.site/arquivo.png'), null, 'url de fora');
eq(caminhoDoValor(''), null, 'vazio');
eq(caminhoDoValor(undefined), null, 'indefinido');
eq(caminhoDoValor(42), null, 'não é texto');
console.log(n + ' conferências, ' + f + ' falhas');
process.exit(f ? 1 : 0);
