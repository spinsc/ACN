// Dados INVENTADOS do Início e do Calendário (etapa 25 do visual novo). Um banco de mentira na memória: responde às leituras e guarda o que a tela gravaria. Nada é real.
const p2 = n => String(n).padStart(2, '0');
const dia = n => { const d = new Date(); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`; }, HOJE = dia(0);
const id = n => '00000025-0000-4000-8000-' + String(n).padStart(12, '0');
const slide = (n, titulo, o = {}) => ({ id: id(n), titulo, legenda: null, area: 'RH', imagem_path: `slides/${n}/imagem.png`, imagem_nome: 'imagem.png', link_tipo: 'nenhum', link_destino: null, exibir_de: null, exibir_ate: null, ordem: n, rascunho: false, criado_em: '2026-11-0' + n + 'T12:00:00+00:00', atualizado_em: '2026-11-01T12:00:00+00:00', criado_por_nome: 'Rita Inventada', ...o });
const SLIDES = () => [
  slide(1, 'Aniversariantes inventados', { legenda: 'Parabéns a quem faz aniversário neste mês', exibir_ate: dia(9) }), slide(2, 'Aviso com tela', { link_tipo: 'aba', link_destino: 'manuais', area: 'SESMT' }),
  slide(3, 'Aviso com link', { link_tipo: 'url', link_destino: 'https://exemplo.invalid/' }), slide(4, 'Campanha futura', { exibir_de: dia(20) }), slide(5, 'Campanha velha', { exibir_ate: dia(-5) }), slide(6, 'Rascunho guardado', { rascunho: true })];
const DATAS = () => [{ id: id(21), titulo: 'Reunião inventada de resultados', data: dia(2), hora: '15:00', local: 'sala de treinamento', criado_por_nome: 'Rita Inventada' }, { id: id(22), titulo: 'Data que já passou', data: dia(-8), hora: null, local: null, criado_por_nome: 'Rita Inventada' }];
const ANIV = () => [['ANA INVENTADA DE SOUZA', 'PRODUÇÃO', -6], ['BRUNO MODELO', 'COMERCIAL', -1], ['CARLA EXEMPLO DA SILVA', null, 0], ['DAVI FICTÍCIO', 'ALMOXARIFADO', 1], ['ELISA IMAGINÁRIA', 'FISCAL', 3]].map(([nome, departamento, em_dias]) => ({ nome, departamento, em_dias, dia: +dia(em_dias).slice(8), mes: +dia(em_dias).slice(5, 7) }));
const CLIMA = { current: { temperature_2m: 24.4, weather_code: 2, wind_speed_10m: 11.2, relative_humidity_2m: 70 }, daily: { time: [0, 1, 2, 3, 4, 5].map(dia), weather_code: [2, 0, 61, 95, 45, 3], temperature_2m_max: [28, 30, 25, 24, 23, 27], temperature_2m_min: [19, 20, 18, 18, 17, 19], precipitation_probability_max: [40, 5, 90, 95, 30, 20] } };
// o Calendário
const ev = (fonte, ref_id, n, titulo, o = {}) => ({ fonte, ref_id, dia: dia(n), hora: null, titulo, detalhe: '', responsavel: null, concluido: false, alerta: false, aba_destino: '', emails: [], nomes: [], perfis: [], extra: null, ...o });
const comp = (n, d, hora, titulo, extra = {}, o = {}) => ev('compromisso', id(n), d, titulo, { hora, extra: { titulo, descricao: null, setor: 'geral', usuario_email: 'zzteste@teste.local', usuario_nome: 'ZZTESTE', participantes: [], anexos: null, ...extra }, ...o });
const EVENTOS = () => [
  comp(31, 0, '09:00:00', 'Visita inventada', { descricao: 'Levar a amostra', setor: 'comercial', participantes: [{ email: 'nina@exemplo.invalid', nome: 'Nina Inventada' }] }), comp(32, 0, '09:15:00', 'Outra no mesmo horário', { setor: 'sac', usuario_email: 'vera@exemplo.invalid', usuario_nome: 'Vera Vendedora' }),
  comp(33, 0, '22:30:00', 'Fora da grade', { setor: 'engenharia' }), comp(34, 0, '14:00:00', 'Já feito', {}, { concluido: true }),
  ev('licitacao', id(41) + '#disputa', 0, 'Disputa do pregão inventado', { hora: '10:00:00', detalhe: 'Prefeitura de Cidade Modelo', alerta: true }), ev('demanda_avulsa', id(42), -2, 'Demanda atrasada', { detalhe: 'Demanda · Engenharia · Pendente', responsavel: 'Enzo Engenheiro', alerta: true }),
  ev('demanda_avulsa', id(43), 1, 'Demanda de amanhã', { detalhe: 'Demanda · Laboratório · Pendente', alerta: true }), ev('compra_entrega', id(44), 2, 'PC-09001 inventado', { detalhe: 'Fornecedor Modelo', alerta: true }), ev('ponto_dia', dia(-1), -1, 'Ponto a ajustar: 2 pessoas'), ev('viagem_saida', id(45), 3, 'Saída para Cidade Modelo'),
  ev('sac_prazo', id(46), 1, 'Prazo da OS inventada', { alerta: true }), ev('certificado_vencimento', 'ACN', 4, 'Vence o certificado inventado'), ev('fonte_nova', id(47), 2, 'Data sem tela de origem')];
// uma imagem desenhada na hora: 1600 × 600 em cor cheia, com o título
const imagem = n => ({ tipo: 'image/svg+xml', bruto: `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="600"><rect width="1600" height="600" fill="${['#14532d', '#7c2d12', '#1e3a8a', '#4c1d95'][n % 4]}"/><circle cx="1300" cy="140" r="260" fill="#ffffff22"/><text x="120" y="330" font-family="sans-serif" font-size="90" font-weight="700" fill="#fff">Imagem inventada ${n}</text></svg>` });

function criar() {
  const b = { slides: SLIDES(), datas: DATAS(), aniv: ANIV(), cobertura: { ativos: 10, com_nascimento: 8 }, clima: CLIMA, eventos: EVENTOS(), falha: {}, gravou: [], pedidos: [], enviaFalha: false, recusa: false };
  const erro = { status: 400, body: { code: 'ZZ001', message: 'recusa inventada' } };
  b.ler = (url, r) => {
    const t = (url.match(/\/rest\/v1\/(?:rpc\/)?(\w+)/) || [])[1]; if (t) b.pedidos.push(t);
    if (/open-meteo/.test(url)) return b.clima ? { body: b.clima } : { status: 500, body: {} };
    if (/\/storage\/v1\/object\/sign\/acn-inicio/.test(url)) return imagem(+(url.match(/slides\/(\d+)/) || [0, 0])[1]);
    if (t && b.falha[t]) return erro;
    if (t === 'inicio_slides') return { body: b.slides }; if (t === 'inicio_datas') { const de = (url.match(/data=gte\.(\d{4}-\d\d-\d\d)/) || [])[1]; return { body: b.datas.filter(d => !de || d.data >= de) }; }
    if (t === 'inicio_aniversariantes_do_mes') return { body: b.aniv }; if (t === 'inicio_aniversariantes_cobertura') return { body: [b.cobertura] };
    if (t === 'calendario_eventos') { const q = JSON.parse(r.postData() || '{}'); b.periodo = q; return { body: b.eventos.filter(e => e.dia >= q.p_inicio && e.dia <= q.p_fim) }; }
    return null;
  };
  b.escrever = (url, metodo, corpo) => {
    if (/\/storage\/v1\/object\/sign\/acn-inicio(\?|$)/.test(url)) return { body: JSON.parse(corpo).paths.map(p => ({ path: p, signedURL: `/object/sign/acn-inicio/${p}?token=x`, error: null })) };
    const t = (url.match(/\/rest\/v1\/(\w+)/) || [])[1], alvo = (url.match(/[?&]id=eq\.([^&]+)/) || [])[1], q = (() => { try { return JSON.parse(corpo); } catch { return corpo; } })();
    if (/\/storage\/v1\/object/.test(url)) { b.gravou.push({ metodo, t: 'imagem', url }); return b.enviaFalha ? { status: 400, body: { message: 'recusa inventada' } } : { body: { Key: 'x', Id: '1', path: 'x' } }; }
    if (!t || t === 'rpc') return null; b.gravou.push({ metodo, t, alvo, corpo: q });
    if (b.recusa) return erro; const linha = Array.isArray(q) ? q[0] : q, lista = t === 'inicio_slides' ? b.slides : t === 'inicio_datas' ? b.datas : null;
    if (lista) { if (metodo === 'POST') lista.push({ id: id(900 + lista.length), criado_em: HOJE, ...linha }); const i = lista.findIndex(x => x.id === alvo); if (metodo === 'PATCH' && i >= 0) Object.assign(lista[i], linha); if (metodo === 'DELETE' && i >= 0) lista.splice(i, 1); return { status: metodo === 'POST' ? 201 : 200, body: [{ id: alvo || linha?.id || id(999) }] }; }
    if (t === 'agenda_compromissos') { const i = b.eventos.findIndex(x => x.ref_id === alvo); if (metodo === 'POST') b.eventos.push(comp(990, 0, '16:00:00', linha.titulo, linha)); if (metodo === 'PATCH' && i >= 0) { if (linha.concluido) b.eventos[i].concluido = true; else { b.eventos[i].titulo = linha.titulo; Object.assign(b.eventos[i].extra, linha); } } if (metodo === 'DELETE' && i >= 0) b.eventos.splice(i, 1); return { status: 200, body: { id: alvo || id(990) } }; }
    return { status: 201, body: [] };
  };
  return b;
}
module.exports = { criar, dia, HOJE, id, CLIMA };
