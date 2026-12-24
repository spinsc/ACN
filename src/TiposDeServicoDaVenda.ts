// Os tipos de serviço de terceiro que a venda marca na OP, usados pela Nova OP (NovaOpOsModal.tsx) e pela edição da OP (OplEdicao.tsx):
// duas listas separadas sairiam do lugar na primeira vez que alguém incluísse um serviço novo numa e esquecesse da outra (24/09/2026).
// Fica num arquivo sem importações de propósito (24/12/2026): a edição da OP usa a lista já ao carregar e, dentro do ciclo de importação
// das telas, o servidor de desenvolvimento abria o Comercial com "antes de inicializar".
export const TIPOS_SERVICO_TERCEIRO = ['Película', 'Blindagem', 'Plotagem', 'Pintura', 'Outro'];
