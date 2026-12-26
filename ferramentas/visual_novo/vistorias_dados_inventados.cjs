// Dados INVENTADOS das Vistorias de pátio para os testes do visual novo (etapa 13). `criar()` devolve um banco de mentira que guarda o que a tela grava.
const diaMais = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const ID = (n) => `eeeeeeee-0000-4000-8000-0000000013${String(n).padStart(2, '0')}`;
const vistoria = (n, mais) => ({
  id: ID(n), status: 'Saiu', tipo_servico: 'Funilaria/Pintura', tipo_documento: 'OPL', numero_documento: 'A90' + n + '.2612', veiculo_placa: 'ZZT' + n + 'A23', veiculo_modelo: 'Caminhonete inventada', km_saida: '1200',
  destino: 'Oficina Inventada', solicitante: 'Solicitante Inventado', responsavel_envio: 'Pessoa Inventada', responsavel_recebimento: null, data_saida: diaMais(-10 + n) + 'T15:00:00Z', previsao_retorno: diaMais(5), data_retorno: null, km_retorno: null, obs_retorno: null,
  observacoes: null, fotos_saida: [], assinatura_envio_url: null, assinatura_recebimento_url: null, assinatura_retorno_url: null, criado_por: 'pessoa.zz@teste.invalid', criado_por_nome: 'Pessoa Inventada', ...mais,
});
function criar({ retornadas = 2 } = {}) {
  const V = {
    atrasada: vistoria(1, { previsao_retorno: diaMais(-3), observacoes: 'Porta direita amassada, pintar inteira', fotos_saida: ['privado:vistorias/foto-inventada-1.jpg', 'privado:vistorias/foto-inventada-2.jpg'], assinatura_envio_url: 'privado:assinaturas/inventada.png' }),
    hoje: vistoria(2, { tipo_servico: 'Lavagem', previsao_retorno: diaMais(0), destino: 'Lavação Inventada', tipo_documento: 'Sem Documento', numero_documento: '' }),
    campo: vistoria(3, { tipo_servico: 'Pecas para Pintura', destino: 'Eletrostática Inventada', veiculo_modelo: 'Suportes inventados' }),
    sem: vistoria(4, { tipo_servico: 'Mecanica', previsao_retorno: null, destino: null, solicitante: null, veiculo_modelo: null }),
  };
  const voltaram = Array.from({ length: retornadas }, (_, i) => vistoria(50 + i, { status: 'Retornou', data_saida: diaMais(-20 - i) + 'T12:00:00Z', veiculo_placa: 'RET' + String(i).padStart(4, '0'), data_retorno: diaMais(-1) + 'T18:00:00Z', km_retorno: '1260', responsavel_recebimento: 'Recebedora Inventada', obs_retorno: i ? null : 'Voltou limpo', assinatura_retorno_url: i ? null : 'privado:assinaturas/inventada-volta.png' }));
  const T = { vistorias: [...Object.values(V), ...voltaram] };
  const falha = {}, gravacoes = [], naoVistas = [], erro = { status: 500, body: { message: 'leitura recusada no teste', code: 'XX000' } };
  const cab = (r) => String((typeof r?.headers === 'function' ? r.headers() : r)?.accept || '');
  const idDe = (url) => (/[?&]id=eq\.([^&]+)/.exec(url) || [])[1];
  const ler = (url, r) => {
    if (/\/object\/sign\//.test(url)) return { tipo: 'image/svg+xml', bruto: '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300"><rect width="400" height="300" fill="#cfe6ed"/><path d="M40 220 L150 90 L240 190 L300 130 L370 220 Z" fill="#0f5f78"/></svg>' };
    if (/rpc\/entidades_com_alteracao_nao_vista/.test(url)) return { body: naoVistas };
    if (/\/audit_log\?/.test(url) && naoVistas.some((i) => url.includes(i))) return { body: [{ id: 'a0000000-0000-4000-8000-000000000001', entity_type: 'vistorias_patio', entity_id: naoVistas[0], change_type: 'UPDATE', field_name: 'destino', field: 'destino', user_id: 'b0000000-0000-4000-8000-000000000001', created_at: new Date().toISOString(), old_value: 'Outra', new_value: 'Oficina Inventada', metadata: {} }] };
    if (!/\/rest\/v1\/vistorias_patio/.test(url)) return null;
    if (falha.vistorias) return erro;
    const id = idDe(url), s = id ? T.vistorias.filter((v) => v.id === id) : [...T.vistorias].sort((a, b) => b.data_saida.localeCompare(a.data_saida));
    return { body: /pgrst\.object/.test(cab(r)) ? s[0] || null : s };
  };
  const gravar = (url, metodo, dados, cabecalhos) => {
    const tab = (/\/rest\/v1\/(?:rpc\/)?([a-z_]+)/.exec(url) || [])[1]; let corpo = {}; try { corpo = JSON.parse(dados || '{}'); } catch { /* arquivo */ }
    if (/\/object\/sign\//.test(url)) return { status: 200, body: { signedURL: '/object/sign/acn-privado/inventada?token=x' } };   // pedir o endereço da foto não é gravar
    gravacoes.push({ tab: tab || url, metodo, corpo });
    const uma = /pgrst\.object/.test(cab(cabecalhos));
    if (falha.gravar && tab === 'vistorias_patio') return { status: 500, body: { message: 'gravação recusada no teste', code: 'XX000' } };
    if (tab === 'vistorias_patio' && metodo === 'PATCH') { const s = T.vistorias.filter((v) => v.id === idDe(url) && v.status !== 'Retornou'); s.forEach((v) => Object.assign(v, corpo)); return { status: 200, body: s.map((v) => ({ id: v.id })) }; }
    if (tab === 'vistorias_patio' && metodo === 'POST') { const nova = { ...vistoria(20, {}), ...(Array.isArray(corpo) ? corpo[0] : corpo), id: ID(20) }; T.vistorias.unshift(nova); return { status: 201, body: uma ? { id: nova.id } : [{ id: nova.id }] }; }
    return { status: 201, body: uma ? {} : [{}] };
  };
  return { V, T, falha, gravacoes, naoVistas, ler, gravar };
}
const PATIO = { nome: 'Pessoa do Pátio Inventada', perfil: 'Produção', abas_permitidas: ['vistorias'], ver_valores: false };
module.exports = { criar, PATIO, diaMais };
