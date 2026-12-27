// Regras puras do bucket PRIVADO (Etapa 17, onda 5b, 26/11/2026): quais arquivos moram nele e como o endereço guardado no banco vira um caminho.
// Por que existe: o bucket `acn-media` é público (quem tem o endereço lê sem entrar). Os anexos do chat e as assinaturas de clientes e funcionários passaram para o
// `acn-privado`, que só entrega o arquivo por um endereço assinado de 1 hora a quem entrou no sistema (e, no chat, só aos membros da sala).
// Sem imports de propósito: dá para testar com `node` puro (ferramentas/migrar_bucket/teste_regras.cjs).

export const BUCKET_PRIVADO = 'acn-privado';
/** O que se grava no banco para um arquivo do bucket privado: "privado:" + o caminho. Os registros antigos guardam o endereço público inteiro e continuam valendo. */
export const MARCA_PRIVADA = 'privado:';
const TRECHO_PUBLICO = '/storage/v1/object/public/acn-media/';

/** Pastas inteiras que já moram no bucket privado. Cresce a cada fatia do PLANO_BUCKET_PRIVADO.md, no mesmo commit em que a tela da fatia passa a ler pelo ajudante.
 *  5b (26/11/2026): chat e assinaturas. B1 (26/11/2026): Compras, Logística, Financeiro, Viagens, Serviços de terceiros e contratos-padrão.
 *  B2 (26/11/2026): OP (anexos e fotos do veículo), demandas, Desenvolvimento, tarefas da Engenharia, Análises, Vistoria de pátio e SAC (fotos, arquivos e assinaturas).
 *  `produtos` (fotos e catálogo do Cadastro de Produtos) FICA PÚBLICO de propósito: vai na proposta ao cliente e o link precisa continuar abrindo (decisão do usuário, 26/11/2026). */
const PASTAS_PRIVADAS = [
  'chat', 'assinaturas',
  'compras-anexos', 'pcp-cotacoes', 'pcp-nf-fornecedor', 'pcp-fretes-cotacoes', 'pcp-fretes-canhotos', 'logistica',
  'centro-custo-despesas', 'financeiro-tarefas', 'viagens', 'terceiros', 'contratos-padrao',
  'opl-anexos', 'ops-em-criacao', 'demandas-avulsas', 'demandas-cotacoes', 'desenvolvimento', 'engenharia-tarefas', 'analise', 'vistorias', 'sac',
  'crm-anexos',   // B3 (26/11/2026): documentos e imagens anexados ao card do CRM
  'licitacoes', 'crm-docs',   // B4 (26/11/2026): arquivos das licitações (`crm-docs` é o que se anexa à licitação aberta pelo CRM)
  'agenda',   // 07/12/2026: fotos e vídeos dos compromissos do Calendário (pasta que já nasceu privada: não há nada antigo a copiar)
  'contas-a-pagar',   // 10/12/2026 (P2 das contas a pagar): comprovantes de pagamento; nasceu privada e o armazenamento só a abre ao Financeiro com "Ver valores"
  'contas-a-receber', // 24/12/2026 (R2 das contas a receber): comprovantes de recebimento; nasceu privada, com a mesma regra das contas a pagar
  'notas-emitidas',   // 07/12/2026: PDF das NF-e e NFS-e emitidas (nasceu privada; o banco só a abre a quem vê valores)
  'roteiros',   // 27/12/2026: fotos do roteiro de montagem (só a Engenharia envia; quem entrou vê)
  'notas-entrada',    // 08/12/2026: PDF das notas e dos fretes que chegam (nasceu privada; idem)
  'notas-servico',    // 08/12/2026: PDF das notas de serviço (nasceu privada; só Fiscal e Financeiro que veem valores)
  // B4b (26/11/2026): a imagem colada em texto formatado (`/area-livre/` e `/nota/`) também é privada; quem desenha o texto usa ImagensDeTexto.tsx
];

/**
 * Pastas que moram no bucket privado (a `sac` inteira: assinaturas, fotos e arquivos das OS).
 * Desde a B4b (26/11/2026) não há mais exceção: a imagem colada dentro de um texto formatado (`…/area-livre/…` e `…/nota/…`) também é privada. O endereço dela está dentro
 * do HTML do texto, onde um <img> não pode usar o ajudante; quem desenha o texto usa ImagensDeTexto.tsx (marca `data-arquivo` no lugar do endereço).
 */
export function caminhoEhPrivado(caminho: string | null | undefined): boolean {
  if (!caminho) return false;
  if (/^produtos\/[^/]+\/projeto\//.test(caminho)) return true;   // arquivos de projeto do produto; foto e catálogo seguem públicos (vão na proposta ao cliente)
  const pasta = caminho.split('/')[0];
  return caminho.includes('/') && PASTAS_PRIVADAS.includes(pasta);
}

export function valorParaGravar(caminho: string): string {
  return MARCA_PRIVADA + caminho;
}

/**
 * O caminho do arquivo no bucket privado para o valor guardado, ou null se o valor não é de arquivo privado (então vale como está).
 * `antigo` = veio do endereço público de antes: o arquivo pode ainda não ter sido copiado, e quem chama cai de volta no endereço velho se o privado não existir.
 */
export function caminhoDoValor(valor: string | null | undefined): { caminho: string; antigo: boolean } | null {
  if (typeof valor !== 'string') return null;
  const v = valor.trim();
  if (!v) return null;
  if (v.startsWith(MARCA_PRIVADA)) {
    const caminho = v.slice(MARCA_PRIVADA.length);
    return caminho ? { caminho, antigo: false } : null;
  }
  const i = v.indexOf(TRECHO_PUBLICO);
  if (i < 0) return null;
  let caminho = v.slice(i + TRECHO_PUBLICO.length).split('?')[0].split('#')[0];
  try { caminho = decodeURIComponent(caminho); } catch { /* endereço torto: fica como veio */ }
  return caminhoEhPrivado(caminho) ? { caminho, antigo: true } : null;
}

/**
 * A marca que a imagem de um texto formatado guarda no lugar do endereço (`<img data-arquivo="privado:<caminho>">`, B4b, 26/11/2026).
 * Só vale para o caminho de uma imagem de texto (`…/area-livre/<nome>.<ext>` ou `…/nota/<nome>.<ext>`), com letras, números, hífen e sublinhado: o texto vem de quem edita,
 * então a marca nunca pode apontar para outro arquivo privado (anexo de chat, contrato…) nem sair da pasta (`..`).
 */
const MARCA_DE_IMAGEM = /^privado:[A-Za-z0-9_-]+(?:\/[A-Za-z0-9_-]+)*\/(?:area-livre|nota)\/[A-Za-z0-9_-]+\.[A-Za-z0-9]{1,8}$/;
export function marcaDeImagemValida(v: string | null | undefined): boolean {
  return typeof v === 'string' && MARCA_DE_IMAGEM.test(v.trim());
}
