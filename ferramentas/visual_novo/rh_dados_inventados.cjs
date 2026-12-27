// Dados INVENTADOS do RH, das Comissões e do Ponto (etapa 22 do visual novo): um banco de mentira que guarda o que a tela grava. Nada é real.
const dia = n => { const d = new Date(); d.setDate(d.getDate() + n); return d.toLocaleDateString('sv-SE'); }, HOJE = dia(0), MES = HOJE.slice(0, 8) + '01', agora = () => new Date().toISOString();
const MES_PASSADO = (() => { const d = new Date(+HOJE.slice(0, 4), +HOJE.slice(5, 7) - 2, 1); return d.toLocaleDateString('sv-SE'); })();
const certo = body => ({ status: 200, body }), id = n => '0000000d-0000-4000-8000-' + String(n).padStart(12, '0');
const p2 = n => String(n).padStart(2, '0'), noMes = (m, d) => m.slice(0, 8) + p2(d);
const pessoa = (n, nome, o = {}) => ({ id: id(n), nome, nome_completo: nome + ' da Silva', email: `p${n}@exemplo.test`, cpf: `111.222.33${n % 10}-0${n % 10}`, cnpj: null, cargo: 'MONTADOR', departamento: null, empresa: 'DETECH', empresa_prestador: null, sexo: n % 2 ? 'Feminino' : 'Masculino',
  data_nascimento: `1990-${HOJE.slice(5, 7)}-${p2(n)}`, data_admissao: '2020-02-03', tipo_colaborador: 'Funcionário', status_presenca: 'Ativo', ativo: true, salario: 1234.5, valor_servicos: null, cargo_confianca: false, adicional_cargo_confianca: null, insalubridade_percentual: null, insalubridade_valor: null,
  ajuda_custo: null, alimentacao: 100, nao_bate_ponto: false, jornada_entrada: null, jornada_saida: null, recebe_comissao: false, percentual_comissao: null, incide_em: null, percentuais_por_tipo: null, usuario_id: null, tamanho_camiseta: 'M', tamanho_calca: '40', tamanho_sapato: '41',
  cep: '88130-000', endereco_logradouro: 'Rua Inventada', endereco_numero: String(n), endereco_complemento: null, endereco_bairro: 'Centro', endereco_cidade: 'Palhoça', endereco_uf: 'SC', emergencia_nome: 'Contato Inventado', emergencia_parentesco: 'Mãe', emergencia_telefone: '(48) 99999-0000',
  atividades_exercidas: 'Monta coisas inventadas', atividades_paralelas: null, data_desligamento: null, motivo_desligamento: null, ...o });
const PESSOAS = () => [
  pessoa(1, 'Ana Inventada', { recebe_comissao: true, percentual_comissao: 2, incide_em: 'Mão de Obra', percentuais_por_tipo: { Licitação: 1.5 } }),
  pessoa(2, 'Bento Inventado', { status_presenca: 'Férias', recebe_comissao: true, percentual_comissao: 1, incide_em: 'Faturamento' }),
  pessoa(3, 'Carla Inventada', { cpf: '', email: '', data_nascimento: null, jornada_entrada: '13:00:00', jornada_saida: '17:00:00' }),
  pessoa(4, 'Davi Terceiro', { tipo_colaborador: 'Terceiro', empresa: 'ACN', salario: null, valor_servicos: 5000, cnpj: '00.000.000/0001-00', empresa_prestador: 'Prestadora Inventada', sexo: null, tamanho_camiseta: null, tamanho_calca: null, tamanho_sapato: null }),
  pessoa(5, 'Elisa Inventada', { usuario_id: 'u5' }),
  pessoa(8, 'Zeca Desligado', { ativo: false, status_presenca: 'Desligado', data_desligamento: dia(-40), motivo_desligamento: 'Pedido de demissão' })];
const DEPTOS = () => [{ id: 'd1', nome: 'PRODUÇÃO INVENTADA', nome_norm: 'producao inventada', ordem: 1 }, { id: 'd2', nome: 'ESCRITÓRIO INVENTADO', nome_norm: 'escritorio inventado', ordem: 2 }];
const CARGOS = () => [{ id: 'c1', nome: 'MONTADOR', nome_norm: 'montador', ordem: 1 }, { id: 'c2', nome: 'SOLDADOR', nome_norm: 'soldador', ordem: 2 }];
const [ANO, M] = [+HOJE.slice(0, 4), +HOJE.slice(5, 7)];
const lanc = (n, func, tipo, minutos, o = {}) => ({ id: id(100 + n), funcionario_id: id(func), data: noMes(MES, 2), mes: M, ano: ANO, tipo, minutos, obs: 'lançamento inventado ' + n, criado_por: 'sistema', criado_em: agora(), ...o });
const LANCS = () => [lanc(1, 1, 'Hora Extra', 90), lanc(2, 1, 'Atraso', 30), lanc(3, 2, 'Falta', 527), lanc(4, 8, 'Atestado', 527)];
const aut = (n, func, o = {}) => ({ id: id(200 + n), funcionario_id: id(func), tipo: 'Saída Antecipada', data: dia(-n), hora_saida: '15:00', hora_retorno: null, motivo: 'consulta inventada ' + n, aprovado_por: 'Gerente Inventado', criado_em: agora(), ...o });
const AUTS = () => [aut(1, 1), aut(2, 4, { tipo: 'Comunicação de Entrada Antecipada', hora_saida: '07:00', hora_retorno: '16:00' }), ...Array.from({ length: 51 }, (_, i) => aut(3 + i, 5, { motivo: 'antiga ' + (3 + i) }))];

// o ponto: Ana completa e com extra, Bento falta, Carla sem leitura (sem CPF), Elisa com batida incompleta
const cheio = (o = {}) => ({ Carga: '08:48', 'Entrada 1': '08:00', 'Saída 1': '12:00', 'Entrada 2': '13:00', 'Saída 2': '17:48', Normais: '08:48', ...o });
// "ontem" sempre dentro do mês dos dados: no dia 1º, os dias que passaram são os do mês passado
const DO_MES = HOJE.slice(8) === '01' ? MES_PASSADO : MES;
const ultimoPassado = HOJE.slice(8) === '01' ? 20 : +HOJE.slice(8) - 1;
const DIAS = () => {
  const l = [], poe = (n, d, valores, m = DO_MES) => l.push({ rh_id: id(n), dia: noMes(m, d), valores, atualizado_em: agora() });
  const D = ultimoPassado;
  poe(1, D, cheio({ 'Saída 2': '19:18', 'Ex50%': '01:30' })); if (D > 1) poe(1, D - 1, cheio({ 'Entrada 1': '08:20', 'Atras.': '00:20' }));
  poe(5, D, { Carga: '08:48', 'Entrada 1': '08:00', 'Saída 1': null }); poe(2, D, { Carga: '08:48', 'Entrada 1': 'FALTA', Faltas: '08:48' });
  l.push({ rh_id: id(1), dia: HOJE, valores: { Carga: '08:48', 'Entrada 1': '08:01' }, atualizado_em: agora() }, { rh_id: id(5), dia: HOJE, valores: { Carga: '08:48', 'Entrada 1': '08:00', 'Saída 1': '12:00' }, atualizado_em: agora() });
  poe(1, 10, cheio(), HOJE.slice(8) === '01' ? noMes(MES_PASSADO, 1) : MES_PASSADO);
  return l;
};
const TOTAIS = () => [MES, MES_PASSADO].flatMap(mes => [
  { rh_id: id(1), mes, ate_dia: mes === MES ? HOJE : noMes(mes, 28), valores: { Normais: '80:00', 'Ex50%': '01:30', 'Atras.': '00:20', BSaldo: '02:00', 'BCred.': '02:00' }, atualizado_em: agora() },
  { rh_id: id(2), mes, ate_dia: noMes(mes, 1), valores: { Normais: '70:00', Faltas: '08:48', BSaldo: '-03:00', 'BDeb.': '03:00' }, atualizado_em: agora() },
  { rh_id: id(5), mes, ate_dia: noMes(mes, 1), valores: { Normais: '75:00', BSaldo: '00:00' }, atualizado_em: agora() }]);
const RODADAS = () => [{ id: 'r1', iniciada_em: agora(), terminada_em: agora(), origem: 'rotina', por: null, ok: true, pessoas: 3, consultas_calculo: 6, restante_na_hora: 90, erro: null,
  detalhes: { sem_par: [], pares: [{ rh_id: id(1), nome: 'ANA INVENTADA DA SILVA' }], so_na_secullum_lista: [{ nome: 'CARLA INVENTADA SOUZA', cpf: '***.444.555-**', admissao: '2021-05-06' }] } },
  { id: 'r2', iniciada_em: dia(-1) + 'T11:30:00Z', terminada_em: dia(-1) + 'T11:31:00Z', origem: 'botao', por: 'Pessoa Inventada', ok: true, pessoas: 3, consultas_calculo: 6, erro: null, detalhes: null }];
const USUARIOS = [{ id: 'u1', nome: 'Ana Inventada', email: 'p1@exemplo.test' }, { id: 'u2', nome: 'Bento I.', email: 'outro@exemplo.test' }, { id: 'u5', nome: 'Elisa Usuária', email: 'x@exemplo.test' }];
const op = (n, o = {}) => ({ id: id(300 + n), opl: 'A9' + p2(n) + '1.2612', cliente_nome: 'Cliente Inventado ' + n, status_geral: 'Em Produção', responsavel_comercial: 'Ana Inventada', data_entrada: dia(-n), data_emissao_nf: dia(-1) + 'T12:00:00Z', data_conclusao_producao: dia(-2) + 'T12:00:00Z',
  tecnico_producao_id: id(1), responsavel_producao: 'Ana Inventada', modo_execucao: 'individual', equipe_id: null, equipe_nome: null, tecnico_producao_2_id: null, tecnico_producao_2_nome: null, numero_nf: '900' + n, valor_total: 10000, valor_mao_de_obra: 1000, valor_mao_de_obra_serralheria: null, ...o });
const OPS = () => [op(1), op(2, { responsavel_comercial: null }), op(3, { responsavel_comercial: 'Pessoa de Fora' })];
const OSS = [{ id: id(351), numero_os: 'OS-9001/2026', cliente_nome: 'Cliente da OS', status: 'Em Execucao', tecnico_responsavel: 'Bento Inventado', data_inicio_manutencao: dia(-3), data_conclusao_manutencao: null, tipo_avaliacao: 'Remota', veiculo_modelo: 'Carro Inventado', tecnico_producao_id: id(2), valor_total: 500, valor_mao_de_obra: 200, data_faturamento: dia(-1) }];
const RESP = [{ id: 'rp1', referencia_id: id(301), tecnico_id: id(1), tecnico_nome: 'Ana Inventada', papel: 'responsavel', criado_em: agora() }, { id: 'rp2', referencia_id: id(301), tecnico_id: id(2), tecnico_nome: 'Bento Inventado', papel: 'apoio', criado_em: agora() }, { id: 'rp3', referencia_id: id(351), tecnico_id: id(2), tecnico_nome: 'Bento Inventado', papel: 'responsavel', criado_em: agora() }];

function criar({ verTodos = true, ehRh = true, meu = false } = {}) {
  const b = { pessoas: PESSOAS(), deptos: DEPTOS(), cargos: CARGOS(), depVinc: [{ funcionario_id: id(1), departamento_id: 'd1' }, { funcionario_id: id(2), departamento_id: 'd1' }, { funcionario_id: id(5), departamento_id: 'd2' }], carVinc: [{ funcionario_id: id(1), cargo_id: 'c1' }], lancs: LANCS(), auts: AUTS(), dias: DIAS(), totais: TOTAIS(), rodadas: RODADAS(),
    ops: OPS(), fechamentos: [], falha: {}, gravacoes: [], leituras: [] };
  const eq = (url, c) => { const m = decodeURIComponent(url).match(new RegExp('[?&]' + c + '=eq\\.([^&]+)')); return m && m[1]; };
  b.ler = url => {
    if (/rpc\/ponto_meu_rh_id/.test(url)) return certo(meu);
    const t = (url.match(/\/rest\/v1\/(\w+)\?/) || [])[1]; if (!t) return null; b.leituras.push(t);
    if (b.falha[t]) return { status: 500, body: { code: 'XX000', message: 'falhou de propósito' } };
    const u = decodeURIComponent(url);
    if (t === 'rh_funcionarios') return certo(/or=\(/.test(u) ? b.pessoas : eq(url, 'status_presenca') ? b.pessoas.filter(p => p.status_presenca === 'Desligado') : b.pessoas.filter(p => p.ativo));
    if (t === 'rh_funcionarios_basico') return certo(b.pessoas.map(p => ({ id: p.id, nome: p.nome, departamento: 'PRODUÇÃO INVENTADA', cargo: p.cargo, ativo: p.ativo, jornada_entrada: p.jornada_entrada, jornada_saida: p.jornada_saida })));
    if (t === 'rh_departamentos') return certo(b.deptos); if (t === 'rh_cargos') return certo(b.cargos);
    const doFunc = eq(url, 'funcionario_id'), so = l => certo(doFunc ? l.filter(x => x.funcionario_id === doFunc) : l);
    if (t === 'rh_funcionario_departamentos') return so(b.depVinc); if (t === 'rh_funcionario_cargos') return so(b.carVinc);
    const mil = l => { const de = +((u.match(/[?&]offset=(\d+)/) || [])[1] || 0); return certo(l.slice(de, de + 1000)); };   // o banco corta em 1.000 linhas por pedido
    if (t === 'rh_lancamentos') return mil(b.lancs); if (t === 'rh_autorizacoes') return mil(b.auts); if (t === 'rh_comissoes_fechamento') {
      const m = eq(url, 'mes'), a = eq(url, 'ano'), ids = /detalhes\.cs/.test(u) && [...u.matchAll(/\\"id\\":\\"([\w-]+)\\"/g)].map(x => x[1]);
      return certo(b.fechamentos.filter(f => (!m || f.mes === +m) && (!a || f.ano === +a) && (!ids || (f.detalhes || []).some(i => ids.includes(i.id)))));
    }
    if (t === 'ponto_totais') { const m = eq(url, 'mes'), q = eq(url, 'rh_id'); return certo(b.totais.filter(x => (!m || x.mes === m) && (!q || x.rh_id === q))); }
    if (t === 'ponto_dias') { const q = eq(url, 'rh_id'), d = eq(url, 'dia'), de = (u.match(/dia=gte\.([\d-]+)/) || [])[1], ate = (u.match(/dia=lte\.([\d-]+)/) || [])[1]; return certo(b.dias.filter(x => (!q || x.rh_id === q) && (!d || x.dia === d) && (!de || x.dia >= de) && (!ate || x.dia <= ate)).sort((x, y) => x.dia.localeCompare(y.dia))); }
    if (t === 'ponto_rodadas') return certo(b.rodadas); if (t === 'auth_usuarios' && /ativo=eq\.true/.test(u) && !/(email|auth_id|[?&]id)=eq/.test(u)) return certo(USUARIOS);
    if (t === 'oples_valores') return certo(b.ops.map(o => ({ op_id: o.id, valor_total: o.valor_total, valor_mao_de_obra: o.valor_mao_de_obra, valor_mao_de_obra_serralheria: null })));
    if (t === 'oples') return certo(b.ops); if (t === 'sac_ordens_servico') return certo(b.semOs ? [] : OSS); if (t === 'responsaveis_producao') return certo(RESP);
    return null;
  };
  b.gravar = (url, metodo, corpo) => {
    if (/rpc\/ponto_pode_ver_todos/.test(url)) return certo(verTodos); if (/rpc\/pode_ver_rh/.test(url)) return certo(ehRh);
    const nome = (url.match(/\/rpc\/(\w+)/) || url.match(/\/functions\/v1\/([\w-]+)/) || url.match(/\/v1\/(\w+)/) || [])[1] || '', p = corpo && /^[[{]/.test(corpo) ? JSON.parse(corpo) : {};
    if (/audit_log|entity_views|logs_|ver_como|token|auth/.test(nome)) return { status: 200, body: [] };
    b.gravacoes.push({ nome, metodo, p, url: decodeURIComponent(url) });
    if (b.falha.gravar) return { status: 400, body: { message: b.falha.gravar, code: 'P0001' } };
    const alvo = eq(url, 'id'), um = Array.isArray(p) ? p[0] : p, unico = o => ({ status: metodo === 'POST' ? 201 : 200, body: /select=/.test(url) && metodo === 'POST' ? o : [o] });
    if (nome === 'ponto-secullum') return certo({ ok: true, pessoas: 3 });
    if (nome === 'rh_funcionarios') { if (metodo === 'POST') { const n = pessoa(9, um.nome, { ...um, id: id(9) }); b.pessoas.push(n); return unico({ id: n.id }); } const x = b.pessoas.find(y => y.id === alvo); if (x) Object.assign(x, um); return certo(x ? [{ id: x.id }] : []); }
    if (nome === 'rh_departamentos' || nome === 'rh_cargos') { const l = nome === 'rh_cargos' ? 'cargos' : 'deptos'; if (metodo === 'POST') { const n = { id: 'n' + b.gravacoes.length, nome: um.nome, nome_norm: um.nome_norm, ordem: um.ordem }; b[l].push(n); return unico(n); } b[l] = b[l].filter(x => x.id !== alvo); return certo([]); }
    if (/^rh_funcionario_/.test(nome)) { const l = nome === 'rh_funcionario_cargos' ? 'carVinc' : 'depVinc'; if (metodo === 'POST') b[l].push(...(Array.isArray(p) ? p : [p])); else { const f = eq(url, 'funcionario_id'); b[l] = b[l].filter(x => x.funcionario_id !== f || !decodeURIComponent(url).includes(x.cargo_id || x.departamento_id)); } return { status: 201, body: [] }; }
    if (nome === 'rh_lancamentos') { b.lancs.unshift({ ...um, id: id(190), criado_em: agora() }); return { status: 201, body: [] }; }
    if (nome === 'rh_autorizacoes') { const n = aut(0, 1, { ...um, id: id(290) }); b.auts.unshift(n); return { status: 201, body: n }; }
    if (nome === 'rh_comissoes_fechamento') { if (b.fechamentos.some(f => f.mes === um.mes && f.ano === um.ano && f.tecnico_id === um.tecnico_id)) return { status: 201, body: [] }; const n = { ...um, id: 'f' + b.gravacoes.length }; b.fechamentos.push(n); return { status: 201, body: [{ id: n.id }] }; }
    return { status: metodo === 'POST' ? 201 : 200, body: [] };
  };
  return b;
}
// para a auditoria de layout (DADOS=…)
const daAuditoria = criar();
module.exports = { simular: daAuditoria.ler, criar, id, dia, MES, MES_PASSADO, DO_MES, HOJE };
