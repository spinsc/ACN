// ─────────────────────────────────────────────────────────────────────────────
// ATENDIMENTO EM GARANTIA — as regras da ficha (G1 do PLANO_GARANTIA.md, 19/10/2026)
//
// Só regra, sem tela e sem banco: a tela (GarantiaTab.tsx) lê, grava e mostra. Decisões do usuário em 19/10/2026:
//   • campos obrigatórios na abertura, como no plano: cliente (nome e contato), veículo do catálogo, placa OU chassi, OP/OS de origem OU nota fiscal, descrição da falha,
//     data da ocorrência, responsável pelo atendimento e quem é copiado (ao menos uma pessoa); quem abriu entra sozinho;
//   • ABRE quem tem SAC, Comercial ou gerente (Admin incluído); VÊ quem abriu, o responsável, os copiados e o Admin;
//   • número GAR-0001/2026 (sequencial por ano; quem dá o número é o banco, na função `garantia_abrir`, sem pular e sem repetir).
// Atendimento não se apaga: edita enquanto aberto, cancela com motivo e reabre. O encerramento é da G6.
// ─────────────────────────────────────────────────────────────────────────────
import { telefoneComFormatoValido } from './Telefone';
import type { FichaG, ItemG, RegistroG } from './GarantiaDominio';
import type { UsuarioParcial } from './UsuarioLogado';

export const ORIGENS_GARANTIA: Record<string, string> = { op: 'OP', os: 'OS do SAC', nf: 'Nota fiscal da venda' };
export const SITUACOES_GARANTIA: Record<string, string> = { aberto: 'Aberto', encerrado: 'Encerrado', cancelado: 'Cancelado' };

const semAcento = (t: unknown) => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
const mesmoEmail = (a: unknown, b: unknown) => !!String(a || '').trim() && String(a || '').trim().toLowerCase() === String(b || '').trim().toLowerCase();

// placa e chassi sempre em maiúscula e sem espaço, traço ou ponto (como o banco guarda e como se confere)
export const normalizarPlaca = (v: unknown) => String(v || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
export const normalizarChassi = (v: unknown) => String(v || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
export const PLACA_VALIDA = /^[A-Z]{3}[0-9][A-Z0-9][0-9]{2}$/;      // modelo antigo (ABC1234) e Mercosul (ABC1D23)
export const CHASSI_VALIDO = /^[A-HJ-NPR-Z0-9]{17}$/;               // 17 caracteres, sem I, O e Q

// ── quem pode o quê ─────────────────────────────────────────────────────────────────────────────────────────
export const ehAdminG = (u: UsuarioParcial) => String(u?.perfil || '').trim() === 'Admin';
export const ehGerenteG = (u: UsuarioParcial) => ehAdminG(u) || /^gerente/i.test(String(u?.perfil || '').trim());
/** Abre: Admin, qualquer gerente, o Comercial, o SAC e quem tem a aba SAC liberada. */
export function podeAbrirGarantia(u: UsuarioParcial): boolean {
  if (!u) return false;
  if (ehGerenteG(u)) return true;
  const perfil = semAcento(u.perfil);
  if (perfil === 'comercial' || perfil === 'sac') return true;
  return Array.isArray(u.abas_permitidas) && u.abas_permitidas.includes('sac');
}
const ehAutor = (g: FichaG, u: UsuarioParcial) => mesmoEmail(g?.aberto_por_email, u?.email);
const ehResponsavel = (g: FichaG, u: UsuarioParcial) => mesmoEmail(g?.responsavel?.email, u?.email);
const ehCopiado = (g: FichaG, u: UsuarioParcial) => (Array.isArray(g?.copiados) ? g.copiados : []).some((p: ItemG) => mesmoEmail(p?.email, u?.email));
/** Vê: quem abriu, o responsável, os copiados e o Admin. */
export const podeVerGarantia = (g: FichaG, u: UsuarioParcial) => !!u && (ehAdminG(u) || ehAutor(g, u) || ehResponsavel(g, u) || ehCopiado(g, u));
/** Edita, cancela e reabre: quem abriu, o responsável e a gerência. */
export const podeMexerNaGarantia = (g: FichaG, u: UsuarioParcial) => !!u && (ehGerenteG(u) || ehAutor(g, u) || ehResponsavel(g, u));

// ── validação da abertura ───────────────────────────────────────────────────────────────────────────────────
const diaValido = (v: unknown) => /^\d{4}-\d{2}-\d{2}$/.test(String(v || '')) && !isNaN(Date.parse(String(v) + 'T00:00:00Z'));

/** Lista (em português, para a pessoa) tudo que impede de gravar; vazia = pode gravar. `hoje` é AAAA-MM-DD. */
export function validarGarantia(c: RegistroG, hoje: string): string[] {
  const erros: string[] = [];
  const vazio = (v: unknown) => !String(v ?? '').trim();
  // a lista sai na ordem dos blocos da janela (14/12/2026): venda de origem, cliente, veículo, o que aconteceu, quem acompanha
  if (!ORIGENS_GARANTIA[c.origem_tipo]) erros.push('a origem da venda (OP, OS do SAC ou nota fiscal)');
  else if (vazio(c.origem_ref)) erros.push(c.origem_tipo === 'nf' ? 'o número da nota fiscal' : `a ${ORIGENS_GARANTIA[c.origem_tipo]} de origem (escolha na lista)`);
  else if (c.origem_tipo === 'op' && vazio(c.opl_id)) erros.push('a OP de origem (escolha na lista)');
  else if (c.origem_tipo === 'os' && vazio(c.os_id)) erros.push('a OS de origem (escolha na lista)');
  if (vazio(c.cliente_nome)) erros.push('o nome do cliente');
  if (vazio(c.cliente_contato)) erros.push('o contato do cliente (telefone ou e-mail)');
  // 04/11/2026: contato só com números é telefone e precisa ser completo (DDD + número); com "@" ou letras vale como e-mail e não é conferido aqui
  else if (!/[@a-zA-Z]/.test(String(c.cliente_contato)) && !telefoneComFormatoValido(c.cliente_contato)) erros.push('o telefone do cliente completo, com DDD (por exemplo (51) 98644-0747), ou um e-mail');
  if (vazio(c.veiculo_nome) || vazio(c.veiculo_id)) erros.push('o veículo (escolha no catálogo)');
  const placa = normalizarPlaca(c.placa), chassi = normalizarChassi(c.chassi);
  if (!placa && !chassi) erros.push('a placa ou o chassi');
  if (placa && !PLACA_VALIDA.test(placa)) erros.push(`uma placa válida (a digitada, "${c.placa}", não tem o formato ABC1234 nem ABC1D23)`);
  if (chassi && !CHASSI_VALIDO.test(chassi)) erros.push('um chassi válido (17 letras e números, sem I, O e Q)');
  if (!diaValido(c.data_ocorrencia)) erros.push('a data da ocorrência');
  else if (String(c.data_ocorrencia) > hoje) erros.push('a data da ocorrência (não pode ser no futuro)');
  if (vazio(c.descricao_falha)) erros.push('a descrição da falha');
  if (!c.responsavel?.email || vazio(c.responsavel?.nome)) erros.push('o responsável pelo atendimento');
  const copiados = Array.isArray(c.copiados) ? c.copiados.filter((p: ItemG) => p?.email) : [];
  if (!copiados.length) erros.push('quem é copiado (ao menos uma pessoa)');
  return erros;
}

/** O que vai ao banco: texto aparado, placa e chassi normalizados, só os campos da ficha. */
export function cargaDaGarantia(c: RegistroG) {
  const t = (v: unknown) => String(v ?? '').trim();
  const pessoa = (p: ItemG) => ({ email: t(p?.email), nome: t(p?.nome) || t(p?.email) });
  const copiados: ItemG[] = [];
  (Array.isArray(c.copiados) ? c.copiados : []).filter((p: ItemG) => p?.email).forEach((p: ItemG) => { if (!copiados.some(x => mesmoEmail(x.email, p.email))) copiados.push(pessoa(p)); });
  return {
    cliente_nome: t(c.cliente_nome), cliente_contato: t(c.cliente_contato),
    veiculo_id: t(c.veiculo_id) || null, veiculo_nome: t(c.veiculo_nome),
    placa: normalizarPlaca(c.placa) || null, chassi: normalizarChassi(c.chassi) || null,
    origem_tipo: c.origem_tipo, origem_ref: t(c.origem_ref),
    opl_id: c.origem_tipo === 'op' ? (t(c.opl_id) || null) : null, os_id: c.origem_tipo === 'os' ? (t(c.os_id) || null) : null,
    descricao_falha: t(c.descricao_falha), data_ocorrencia: t(c.data_ocorrencia),
    responsavel: pessoa(c.responsavel), copiados,
  };
}

// ── o que a venda escolhida preenche na ficha (14/12/2026, pedido do Matheus) ──────────────────────────────
// Só preenche o que está em branco. O que veio da venda fica anotado em `_vindo` (não vai ao banco: a carga só leva os campos da ficha), para que
// trocar de OP ou de OS não deixe na ficha o veículo, a placa ou o chassi da venda anterior.
export type VindoDaOrigem = { cliente_nome?: unknown; cliente_contato?: unknown; veiculo_id?: unknown; veiculo_nome?: unknown; placa?: unknown; chassi?: unknown };

export function preencherPelaOrigem<T extends RegistroG>(c: T, o: VindoDaOrigem): T {
  const novo: RegistroG = { ...c };
  const vindo: Record<string, string> = { ...(c._vindo || {}) };
  const por = (campo: string, valor: unknown) => {
    const v = String(valor ?? '').trim();
    if (!v || String(novo[campo] ?? '').trim()) return;
    novo[campo] = v; vindo[campo] = v;
  };
  por('cliente_nome', o.cliente_nome);
  por('cliente_contato', o.cliente_contato);
  // placa e chassi só entram se estiverem num formato válido (a OP às vezes guarda "A DEFINIR")
  const placa = normalizarPlaca(o.placa), chassi = normalizarChassi(o.chassi);
  por('placa', PLACA_VALIDA.test(placa) ? placa : '');
  por('chassi', CHASSI_VALIDO.test(chassi) ? chassi : '');
  // o veículo vai em par: o código do catálogo e o nome
  const id = String(o.veiculo_id ?? '').trim(), nome = String(o.veiculo_nome ?? '').trim();
  if (id && nome && !String(novo.veiculo_id ?? '').trim()) { novo.veiculo_id = id; novo.veiculo_nome = nome; vindo.veiculo_id = id; vindo.veiculo_nome = nome; }
  novo._vindo = vindo;
  return novo as T;
}

/** Ao trocar de venda: tira o que a anterior preencheu e a pessoa não mexeu. */
export function semOQueVeioDaOrigem<T extends RegistroG>(c: T): T {
  const vindo: Record<string, string> = c._vindo || {};
  const novo: RegistroG = { ...c, _vindo: {} };
  for (const campo of ['cliente_nome', 'cliente_contato', 'placa', 'chassi']) if (vindo[campo] && novo[campo] === vindo[campo]) novo[campo] = '';
  if (vindo.veiculo_id && novo.veiculo_id === vindo.veiculo_id) { novo.veiculo_id = ''; novo.veiculo_nome = ''; }
  return novo as T;
}

// ── histórico e edição ──────────────────────────────────────────────────────────────────────────────────────
export const evento = (tipo: string, u: UsuarioParcial, texto: string | null, agora: string) => ({ em: agora, por: u?.nome || '', tipo, texto: texto || null });
export const FRASES_GARANTIA: Record<string, string> = { aberto: 'Atendimento aberto', os_gerada: 'Ordem de serviço gerada', editado: 'Dados alterados', cancelado: 'Atendimento cancelado', reaberto: 'Atendimento reaberto', encerrado: 'Atendimento encerrado',
  avaliacao: 'Avaliação técnica registrada', fornecedor: 'Fornecedor', execucao: 'Quem executa definido', peca_pedida: 'Peça pedida ao Compras',
  custos: 'Quadro de custos alterado', alinhamento: 'Alinhamento com o cliente', autorizacao_pedida: 'Autorização pedida à direção', autorizacao_aprovada: 'Direção aprovou',
  autorizacao_negada: 'Direção negou', autorizacao_cancelada: 'Pedido de autorização cancelado',
  peca_adicionada: 'Peça em garantia cadastrada', peca_movimento: 'Peça em garantia', peca_movimento_desfeito: 'Movimento de peça desfeito', peca_removida: 'Peça tirada da ficha', apontamentos: 'Apontamentos alterados', mudanca_projeto: 'Mudança pedida no projeto do Desenvolvimento',
  op_garantia: 'Material enviado ao cliente (OP de garantia)' };
export const fraseDoEvento = (e: ItemG) => (FRASES_GARANTIA[e.tipo] || e.tipo) + (e.texto && e.tipo !== 'aberto' ? `: ${e.texto}` : '');

const ROTULOS_CAMPO: Record<string, string> = {
  cliente_nome: 'nome do cliente', cliente_contato: 'contato do cliente', veiculo_nome: 'veículo', placa: 'placa', chassi: 'chassi', origem_tipo: 'origem', origem_ref: 'origem',
  descricao_falha: 'descrição da falha', data_ocorrencia: 'data da ocorrência', responsavel: 'responsável', copiados: 'copiados',
};
/** Os campos (em português, sem repetir) que mudaram entre a ficha gravada e a nova carga. */
export function camposAlterados(antes: RegistroG, depois: RegistroG): string[] {
  const nomes: string[] = [];
  for (const k of Object.keys(ROTULOS_CAMPO)) {
    const a = k === 'responsavel' ? antes?.responsavel?.email : k === 'copiados' ? (antes?.copiados || []).map((p: ItemG) => String(p.email).toLowerCase()).sort().join(',') : (antes?.[k] ?? '');
    const b = k === 'responsavel' ? depois?.responsavel?.email : k === 'copiados' ? (depois?.copiados || []).map((p: ItemG) => String(p.email).toLowerCase()).sort().join(',') : (depois?.[k] ?? '');
    if (String(a ?? '') !== String(b ?? '') && !nomes.includes(ROTULOS_CAMPO[k])) nomes.push(ROTULOS_CAMPO[k]);
  }
  return nomes;
}

const copiar = (v: unknown) => JSON.parse(JSON.stringify(v ?? null));

export function aplicarEdicao(g: FichaG, novos: RegistroG, u: UsuarioParcial, hoje: string, agora: string) {
  if (g.situacao !== 'aberto') return { erro: 'Só o atendimento aberto pode ser editado. Reabra antes, se for o caso.' };
  if (!podeMexerNaGarantia(g, u)) return { erro: 'Só quem abriu, o responsável ou a gerência edita o atendimento.' };
  const erros = validarGarantia(novos, hoje);
  if (erros.length) return { erro: `Falta ou está errado: ${erros.join('; ')}.` };
  const carga = cargaDaGarantia(novos);
  const mudou = camposAlterados(g, carga);
  if (!mudou.length) return { erro: 'Nada foi alterado.' };
  const historico = copiar(g.historico) || [];
  historico.push(evento('editado', u, mudou.join(', '), agora));
  return { patch: { ...carga, historico }, mudou };
}

export function cancelarGarantia(g: FichaG, u: UsuarioParcial, motivo: string, agora: string) {
  if (g.situacao !== 'aberto') return { erro: 'Só o atendimento aberto pode ser cancelado.' };
  if (!podeMexerNaGarantia(g, u)) return { erro: 'Só quem abriu, o responsável ou a gerência cancela o atendimento.' };
  const m = String(motivo || '').trim();
  if (!m) return { erro: 'Escreva o motivo do cancelamento.' };
  const historico = copiar(g.historico) || [];
  historico.push(evento('cancelado', u, m, agora));
  return { patch: { situacao: 'cancelado', motivo_cancelamento: m, historico } };
}

// ── G2 (19/10/2026): avaliação técnica, fornecedor, quem executa e o pedido de peça ──────────────────────────────────────
// Decisão do usuário em 19/10/2026: a avaliação, a consulta ao fornecedor e o pedido de peça são registrados pelo RESPONSÁVEL pelo atendimento e pela gerência.
// "Sem avaliação, não segue": fornecedor e quem executa só se registram depois da avaliação técnica. O pedido de peça ao Compras só abre com a avaliação registrada E a consulta ao
// fornecedor respondida (ou a justificativa de que não se aplica) — a trava vale no botão da ficha; compra aberta por outro caminho do Compras não sabe que é garantia.
export const COBERTURAS_GARANTIA: Record<string, string> = { dentro: 'Dentro da garantia', fora: 'Fora da garantia', a_confirmar: 'A confirmar' };
export const DECISOES_FORNECEDOR: Record<string, string> = { cobre: 'O fornecedor cobre', parcial: 'Cobre em parte', nao_cobre: 'O fornecedor não cobre' };
export const podeConduzirGarantia = (g: FichaG, u: UsuarioParcial) => !!u && (ehGerenteG(u) || ehResponsavel(g, u));

const diaOk = (v: unknown) => /^\d{4}-\d{2}-\d{2}$/.test(String(v || '')) && !isNaN(Date.parse(String(v) + 'T00:00:00Z'));
const txt = (v: unknown, max = 2000) => String(v ?? '').trim().slice(0, max);

/** "12 MESES", "24 meses", "12" → 12 (null se não der para ler). */
export function mesesDoPrazo(texto: unknown): number | null {
  const m = /(\d{1,3})/.exec(String(texto || ''));
  const n = m ? Number(m[1]) : NaN;
  return Number.isFinite(n) && n > 0 && n <= 240 ? n : null;
}
const somarMeses = (iso: string, meses: number) => {
  const [a, m, d] = iso.split('-').map(Number);
  const alvo = new Date(Date.UTC(a, m - 1 + meses, 1));
  const ultimo = new Date(Date.UTC(alvo.getUTCFullYear(), alvo.getUTCMonth() + 1, 0)).getUTCDate();
  alvo.setUTCDate(Math.min(d, ultimo));          // 31/08 + 6 meses = 28/02, não 03/03
  return alvo.toISOString().slice(0, 10);
};
/** O apoio para quem avalia: a garantia da OP (prazo em texto e dia da entrega) contra o dia da falha. Só informa; quem decide é o técnico. */
export function apoioDeCobertura({ prazoTexto, entregaISO }: { prazoTexto: unknown; entregaISO: unknown }, ocorrenciaISO: string) {
  const meses = mesesDoPrazo(prazoTexto);
  if (!meses || !diaOk(entregaISO) || !diaOk(ocorrenciaISO)) return { meses, entrega: diaOk(entregaISO) ? entregaISO : null, fim: null, situacao: 'sem_dados', dias: 0 };
  const fim = somarMeses(entregaISO as string, meses);
  const dias = Math.round((Date.parse(fim + 'T00:00:00Z') - Date.parse(ocorrenciaISO + 'T00:00:00Z')) / 86400000);
  return { meses, entrega: entregaISO, fim, situacao: dias >= 0 ? 'dentro' : 'fora', dias: Math.abs(dias) };
}

/** Em que ponto está o atendimento: avaliação → fornecedor → quem executa → em atendimento. */
export function etapaDaGarantia(g: FichaG): string {
  if (!g?.avaliacao) return 'avaliacao';
  if (!fornecedorLiberado(g)) return 'fornecedor';
  if (!g.execucao) return 'execucao';
  return 'andamento';
}
export const ROTULOS_ETAPA_GARANTIA: Record<string, string> = { abertura: 'Abertura', avaliacao: 'Avaliação técnica', fornecedor: 'Fornecedor', execucao: 'Quem executa', andamento: 'Em atendimento' };

/** A consulta ao fornecedor está resolvida: respondida (com a decisão) ou dispensada com justificativa. */
export function fornecedorLiberado(g: FichaG): boolean {
  const f = g?.fornecedor;
  if (!f) return false;
  if (f.modo === 'dispensa') return !!txt(f.dispensa);
  return f.modo === 'consulta' && !!txt(f.resposta) && !!DECISOES_FORNECEDOR[f.decisao] && diaOk(f.resposta_em);
}
/** O pedido de peça ao Compras: { ok, motivo } — motivo diz, em português, o que falta. */
export function podePedirPeca(g: FichaG): { ok: boolean; motivo: string } {
  if (g?.situacao !== 'aberto') return { ok: false, motivo: 'O atendimento não está aberto.' };
  if (!g?.avaliacao) return { ok: false, motivo: 'Registre antes a avaliação técnica.' };
  if (!fornecedorLiberado(g)) return { ok: false, motivo: g?.fornecedor?.modo === 'consulta' ? 'Falta a resposta do fornecedor (ou a justificativa de que não se aplica).' : 'Registre antes a consulta ao fornecedor (ou a justificativa de que não se aplica).' };
  const fora = bloqueioForaDaGarantia(g);
  if (fora.bloqueado) return { ok: false, motivo: `Atendimento fora da garantia: falta ${fora.faltas.join(' e ')}.` };
  return { ok: true, motivo: '' };
}

const preparar = (g: FichaG, u: UsuarioParcial, exigeAvaliacao: boolean) => {
  if (g?.situacao !== 'aberto') return 'Só o atendimento aberto pode receber registros.';
  if (!podeConduzirGarantia(g, u)) return 'Só o responsável pelo atendimento ou a gerência faz este registro.';
  if (exigeAvaliacao && !g?.avaliacao) return 'Sem a avaliação técnica o atendimento não segue: registre-a primeiro.';
  return '';
};
const comEtapa = (g: FichaG, mudado: RegistroG) => ({ ...mudado, etapa: etapaDaGarantia({ ...g, ...mudado }) });

export function registrarAvaliacao(g: FichaG, u: UsuarioParcial, { parecer, cobertura }: RegistroG, apoio: RegistroG, agora: string) {
  const erro = preparar(g, u, false); if (erro) return { erro };
  const p = txt(parecer);
  if (!p) return { erro: 'Escreva o parecer técnico.' };
  if (!COBERTURAS_GARANTIA[cobertura]) return { erro: 'Escolha a cobertura: dentro, fora ou a confirmar.' };
  const avaliacao = { parecer: p, cobertura, por: u?.nome || '', em: agora, apoio: apoio || null };
  const historico = copiar(g.historico) || [];
  historico.push(evento('avaliacao', u, `${COBERTURAS_GARANTIA[cobertura]}${g.avaliacao ? ' (avaliação refeita)' : ''}`, agora));
  return { patch: comEtapa(g, { avaliacao, historico }) };
}

export function registrarFornecedor(g: FichaG, u: UsuarioParcial, c: RegistroG, agora: string, hoje: string) {
  const erro = preparar(g, u, true); if (erro) return { erro };
  const historico = copiar(g.historico) || [];
  let fornecedor: ItemG;
  if (c.modo === 'dispensa') {
    const j = txt(c.dispensa);
    if (!j) return { erro: 'Escreva por que a consulta ao fornecedor não se aplica.' };
    fornecedor = { modo: 'dispensa', dispensa: j, por: u?.nome || '', em: agora };
    historico.push(evento('fornecedor', u, `Consulta ao fornecedor dispensada: ${j}`, agora));
  } else if (c.modo === 'consulta') {
    const nome = txt(c.nome, 200);
    if (!nome) return { erro: 'Informe o fornecedor consultado.' };
    if (!diaOk(c.consultado_em)) return { erro: 'Informe a data em que o fornecedor foi consultado.' };
    if (String(c.consultado_em) > hoje) return { erro: 'A data da consulta não pode ser no futuro.' };
    if (c.prazo_resposta && (!diaOk(c.prazo_resposta) || String(c.prazo_resposta) < String(c.consultado_em))) return { erro: 'O prazo de resposta precisa ser uma data igual ou depois da consulta.' };
    const resposta = txt(c.resposta);
    if (resposta) {
      if (!DECISOES_FORNECEDOR[c.decisao]) return { erro: 'Diga se o fornecedor cobre, cobre em parte ou não cobre.' };
      if (!diaOk(c.resposta_em)) return { erro: 'Informe a data da resposta do fornecedor.' };
      if (String(c.resposta_em) < String(c.consultado_em)) return { erro: 'A resposta não pode ser antes da consulta.' };
      if (String(c.resposta_em) > hoje) return { erro: 'A data da resposta não pode ser no futuro.' };
    }
    fornecedor = { modo: 'consulta', nome, protocolo: txt(c.protocolo, 100), consultado_em: c.consultado_em, prazo_resposta: c.prazo_resposta || null, resposta, decisao: resposta ? c.decisao : null, resposta_em: resposta ? c.resposta_em : null, por: u?.nome || '', em: agora };
    historico.push(evento('fornecedor', u, resposta ? `${nome} respondeu: ${DECISOES_FORNECEDOR[c.decisao]}` : `Consulta registrada a ${nome}${fornecedor.protocolo ? ` (protocolo ${fornecedor.protocolo})` : ''}`, agora));
  } else return { erro: 'Escolha: consultar o fornecedor ou dizer que não se aplica.' };
  return { patch: comEtapa(g, { fornecedor, historico }) };
}

export function registrarExecucao(g: FichaG, u: UsuarioParcial, { tipo, tecnicos, terceiro_nome, terceiro_custo }: RegistroG, agora: string) {
  const erro = preparar(g, u, true); if (erro) return { erro };
  const fora = bloqueioForaDaGarantia(g);
  if (fora.bloqueado) return { erro: `Atendimento fora da garantia não segue sem ${fora.faltas.join(' e sem ')}.` };
  const historico = copiar(g.historico) || [];
  let execucao: ItemG;
  if (tipo === 'propria') {
    const lista = (Array.isArray(tecnicos) ? tecnicos : []).map((t: ItemG) => txt(t?.nome, 200)).filter(Boolean);
    const unicos = lista.filter((n, i) => lista.findIndex(x => semAcento(x) === semAcento(n)) === i);
    if (!unicos.length) return { erro: 'Escolha ao menos um técnico da equipe própria.' };
    execucao = { tipo: 'propria', tecnicos: unicos.map(nome => ({ nome })), por: u?.nome || '', em: agora };
    historico.push(evento('execucao', u, `Equipe própria: ${unicos.join(', ')}`, agora));
  } else if (tipo === 'terceiro') {
    const nome = txt(terceiro_nome, 200);
    if (!nome) return { erro: 'Informe o terceiro que vai executar.' };
    const custo = terceiro_custo === null || terceiro_custo === undefined || terceiro_custo === '' ? null : Number(terceiro_custo);
    if (custo !== null && (!Number.isFinite(custo) || custo < 0)) return { erro: 'O custo do terceiro precisa ser um valor em reais, zero ou maior.' };
    execucao = { tipo: 'terceiro', terceiro: { nome, custo_previsto: custo === null ? null : Math.round(custo * 100) / 100 }, por: u?.nome || '', em: agora };
    historico.push(evento('execucao', u, `Terceiro: ${nome}${custo !== null ? ` (custo previsto R$ ${custo.toFixed(2).replace('.', ',')})` : ''}`, agora));
  } else return { erro: 'Escolha quem executa: equipe própria ou terceiro.' };
  return { patch: comEtapa(g, { execucao, historico }) };
}

// ── G3 (19/10/2026): custos, alinhamento com o cliente e autorização da direção ──────────────────────────────────────────
// Decisões do usuário em 19/10/2026: a DIREÇÃO é quem tem o perfil Admin; TUDO que é fora da garantia ou cortesia vai para a direção (sem faixa de valor); custos, alinhamento e pedido
// de autorização são registrados pelo responsável pelo atendimento e pela gerência. O atendimento FORA da garantia não segue (quem executa, pedido de peça) sem o alinhamento aceito
// pelo cliente e sem uma autorização aprovada pela direção. Cobertura "a confirmar" não trava, mas a tela avisa.
export const TIPOS_CUSTO: Record<string, string> = { diagnostico: 'Diagnóstico', deslocamento: 'Deslocamento', frete: 'Frete', mao_de_obra: 'Mão de obra', peca: 'Peça', terceiro: 'Terceiro', outro: 'Outro' };
export const PAGADORES_GARANTIA: Record<string, string> = { empresa: 'Nós (empresa)', cliente: 'Cliente', fornecedor: 'Fornecedor' };
export const CANAIS_CLIENTE: Record<string, string> = { telefone: 'Telefone', whatsapp: 'WhatsApp', email: 'E-mail', presencial: 'Presencial', outro: 'Outro' };
export const ACEITES_CLIENTE: Record<string, string> = { sim: 'O cliente aceitou', nao: 'O cliente não aceitou', aguardando: 'Aguardando o cliente' };
export const TIPOS_AUTORIZACAO: Record<string, string> = { fora_da_garantia: 'Despesa fora da garantia', cortesia: 'Cortesia' };
/** A direção: quem tem o perfil Admin. */
export const ehDirecaoGarantia = (u: UsuarioParcial) => ehAdminG(u);

const reais = (v: unknown) => (v === null || v === undefined || v === '' ? null : Number.isFinite(Number(v)) ? Math.round(Number(v) * 100) / 100 : NaN);
export const custoConsiderado = (l: ItemG) => (l?.negociado !== null && l?.negociado !== undefined ? Number(l.negociado) : Number(l?.previsto) || 0);
/** Totais do quadro: o previsto, o considerado (o negociado quando há, senão o previsto), o já aprovado e quem paga cada parte. */
export function totaisDeCustos(g: { custos?: unknown } | null | undefined) {
  const linhas = Array.isArray(g?.custos) ? g.custos : [];
  const soma = (f: (l: ItemG) => number) => Math.round(linhas.reduce((s: number, l: ItemG) => s + f(l), 0) * 100) / 100;
  return {
    previsto: soma(l => Number(l.previsto) || 0),
    considerado: soma(custoConsiderado),
    aprovado: soma(l => (l.aprovado ? custoConsiderado(l) : 0)),
    porPagador: { empresa: soma(l => ((l.pagador || 'empresa') === 'empresa' ? custoConsiderado(l) : 0)), cliente: soma(l => (l.pagador === 'cliente' ? custoConsiderado(l) : 0)), fornecedor: soma(l => (l.pagador === 'fornecedor' ? custoConsiderado(l) : 0)) },
  };
}

export function salvarCustos(g: FichaG, u: UsuarioParcial, linhas: ItemG[], agora: string) {
  const erro = preparar(g, u, false); if (erro) return { erro };
  const antes = Array.isArray(g.custos) ? g.custos : [];
  const novas: ItemG[] = [];
  for (const [n, l] of (Array.isArray(linhas) ? linhas : []).entries()) {
    if (!TIPOS_CUSTO[l?.tipo]) return { erro: `Linha ${n + 1}: escolha o tipo do custo.` };
    const previsto = reais(l.previsto);
    if (previsto === null || Number.isNaN(previsto) || previsto < 0) return { erro: `Linha ${n + 1}: informe o valor previsto em reais (zero ou maior).` };
    const negociado = reais(l.negociado);
    if (Number.isNaN(negociado as number) || (negociado !== null && negociado < 0)) return { erro: `Linha ${n + 1}: o valor negociado precisa ser em reais, zero ou maior.` };
    const negociadoPor = txt(l.negociado_por, 200);
    if (negociado !== null && !negociadoPor) return { erro: `Linha ${n + 1}: diga quem negociou o valor.` };
    const pagador = l.pagador || 'empresa';
    if (!PAGADORES_GARANTIA[pagador]) return { erro: `Linha ${n + 1}: escolha quem paga.` };
    const id = txt(l.id, 40) || `c${Date.parse(agora)}${n}`;
    const anterior = antes.find((x: ItemG) => x.id === id);
    const aprovado = !!l.aprovado;
    novas.push({
      id, tipo: l.tipo, descricao: txt(l.descricao, 300), previsto, negociado, negociado_por: negociado === null ? '' : negociadoPor, pagador, origem: anterior?.origem || txt(l.origem, 20) || null,
      aprovado, aprovado_por: aprovado ? (anterior?.aprovado ? anterior.aprovado_por : u?.nome || '') : null, aprovado_em: aprovado ? (anterior?.aprovado ? anterior.aprovado_em : agora) : null,
    });
  }
  if (novas.length > 40) return { erro: 'O quadro aceita até 40 linhas.' };
  // o banco guarda jsonb e devolve as chaves em outra ordem: a comparação não pode depender dela
  const canon = (v: unknown) => JSON.stringify(v, (_k, val) => (val && typeof val === 'object' && !Array.isArray(val) ? Object.keys(val).sort().reduce((o: ItemG, k) => { o[k] = val[k]; return o; }, {}) : val));
  if (canon(novas) === canon(antes)) return { erro: 'Nada foi alterado no quadro de custos.' };
  const total = totaisDeCustos({ custos: novas });
  const adicionadas = novas.filter(n => !antes.some((a: ItemG) => a.id === n.id)).length;
  const removidas = antes.filter((a: ItemG) => !novas.some(n => n.id === a.id));
  const historico = copiar(g.historico) || [];
  historico.push(evento('custos', u, `${novas.length} linha(s), considerado R$ ${total.considerado.toFixed(2).replace('.', ',')}${adicionadas ? `; ${adicionadas} nova(s)` : ''}${removidas.length ? `; tirou: ${removidas.map((r: ItemG) => `${TIPOS_CUSTO[r.tipo]}${r.descricao ? ' ' + r.descricao : ''}`).join(', ')}` : ''}`, agora));
  return { patch: { custos: novas, historico } };
}

/** O custo previsto do terceiro (G2) entra no quadro com um clique; só uma vez. */
export function lancarCustoDoTerceiro(g: FichaG, u: UsuarioParcial, agora: string) {
  const erro = preparar(g, u, false); if (erro) return { erro };
  const t = g?.execucao?.terceiro;
  if (g?.execucao?.tipo !== 'terceiro' || t?.custo_previsto === null || t?.custo_previsto === undefined) return { erro: 'Não há custo previsto de terceiro para lançar.' };
  if ((g.custos || []).some((l: ItemG) => l.origem === 'execucao')) return { erro: 'O custo do terceiro já está no quadro.' };
  return salvarCustos(g, u, [...(g.custos || []), { id: '', tipo: 'terceiro', descricao: t.nome, previsto: t.custo_previsto, negociado: null, pagador: 'empresa', aprovado: false, origem: 'execucao' }], agora);
}

export const alinhamentoAtual = (g: FichaG) => { const l = Array.isArray(g?.alinhamentos) ? g.alinhamentos : []; return l.length ? l[l.length - 1] : null; };
/** Só se acrescenta (o que o cliente disse em cada contato fica guardado); vale o último. */
export function registrarAlinhamento(g: FichaG, u: UsuarioParcial, c: RegistroG, agora: string, hoje: string) {
  const erro = preparar(g, u, false); if (erro) return { erro };
  const quem = txt(c?.quem_falou, 200), combinado = txt(c?.combinado);
  if (!quem) return { erro: 'Diga com quem do cliente se falou.' };
  if (!diaOk(c?.quando)) return { erro: 'Informe o dia da conversa.' };
  if (String(c.quando) > hoje) return { erro: 'O dia da conversa não pode ser no futuro.' };
  if (!CANAIS_CLIENTE[c?.canal]) return { erro: 'Escolha por onde foi a conversa.' };
  if (!combinado) return { erro: 'Escreva o que ficou combinado.' };
  if (!ACEITES_CLIENTE[c?.aceitou]) return { erro: 'Diga se o cliente aceitou, não aceitou ou se ainda aguarda.' };
  const lista = copiar(g.alinhamentos) || [];
  lista.push({ id: `a${Date.parse(agora)}${lista.length}`, quem_falou: quem, quando: c.quando, canal: c.canal, combinado, aceitou: c.aceitou, por: u?.nome || '', em: agora });
  const historico = copiar(g.historico) || [];
  historico.push(evento('alinhamento', u, `${ACEITES_CLIENTE[c.aceitou]} (${CANAIS_CLIENTE[c.canal]}, com ${quem})`, agora));
  return { patch: { alinhamentos: lista, historico } };
}

/** Atendimento fora da garantia: o que falta para seguir. */
export function bloqueioForaDaGarantia(g: FichaG): { bloqueado: boolean; faltas: string[] } {
  if (g?.avaliacao?.cobertura !== 'fora') return { bloqueado: false, faltas: [] };
  const faltas: string[] = [];
  if (alinhamentoAtual(g)?.aceitou !== 'sim') faltas.push('o alinhamento com o cliente, aceito por ele');
  if (!(Array.isArray(g.autorizacoes) ? g.autorizacoes : []).some((a: ItemG) => a.status === 'aprovada')) faltas.push('a autorização da direção');
  return { bloqueado: faltas.length > 0, faltas };
}

export function pedirAutorizacao(g: FichaG, u: UsuarioParcial, { tipo, valor, motivo }: RegistroG, agora: string) {
  const erro = preparar(g, u, false); if (erro) return { erro };
  if (!TIPOS_AUTORIZACAO[tipo]) return { erro: 'Escolha o que está sendo pedido: despesa fora da garantia ou cortesia.' };
  const v = reais(valor);
  if (v === null || Number.isNaN(v) || v < 0) return { erro: 'Informe o valor da despesa em reais (zero ou maior).' };
  const m = txt(motivo);
  if (!m) return { erro: 'Escreva o motivo do pedido.' };
  const lista = copiar(g.autorizacoes) || [];
  if (lista.some((a: ItemG) => a.status === 'pedida')) return { erro: 'Já há um pedido de autorização esperando a direção.' };
  lista.push({ id: `z${Date.parse(agora)}${lista.length}`, tipo, valor: v, motivo: m, status: 'pedida', pedida_por: u?.nome || '', pedida_em: agora, decisao: null });
  const historico = copiar(g.historico) || [];
  historico.push(evento('autorizacao_pedida', u, `${TIPOS_AUTORIZACAO[tipo]}, R$ ${v.toFixed(2).replace('.', ',')}`, agora));
  return { patch: { autorizacoes: lista, historico } };
}

/** Só a direção decide. decisao: 'aprovou' | 'negou' (texto obrigatório). */
export function decidirAutorizacao(g: FichaG, id: string, u: UsuarioParcial, { decisao, texto }: RegistroG, agora: string) {
  if (g?.situacao !== 'aberto') return { erro: 'Só o atendimento aberto recebe decisão.' };
  if (!ehDirecaoGarantia(u)) return { erro: 'Só a direção (perfil Admin) decide a autorização.' };
  const lista = copiar(g.autorizacoes) || [];
  const a = lista.find((x: ItemG) => x.id === id);
  if (!a) return { erro: 'Não foi possível achar o pedido: a ficha mudou. A tela foi atualizada.' };
  if (a.status !== 'pedida') return { erro: 'Este pedido já foi decidido ou cancelado. A tela foi atualizada.' };
  if (!['aprovou', 'negou'].includes(decisao)) return { erro: 'Escolha: aprovar ou negar.' };
  const t = txt(texto);
  if (decisao === 'negou' && !t) return { erro: 'Escreva por que foi negado.' };
  a.status = decisao === 'aprovou' ? 'aprovada' : 'negada';
  a.decisao = { por: u?.nome || '', em: agora, texto: t || null };
  const historico = copiar(g.historico) || [];
  historico.push(evento(decisao === 'aprovou' ? 'autorizacao_aprovada' : 'autorizacao_negada', u, `${TIPOS_AUTORIZACAO[a.tipo]}, R$ ${Number(a.valor).toFixed(2).replace('.', ',')}${t ? ` — ${t}` : ''}`, agora));
  return { patch: { autorizacoes: lista, historico } };
}

export function cancelarAutorizacao(g: FichaG, id: string, u: UsuarioParcial, motivo: string, agora: string) {
  if (g?.situacao !== 'aberto') return { erro: 'Só o atendimento aberto recebe registros.' };
  const lista = copiar(g.autorizacoes) || [];
  const a = lista.find((x: ItemG) => x.id === id);
  if (!a) return { erro: 'Não foi possível achar o pedido: a ficha mudou. A tela foi atualizada.' };
  if (a.status !== 'pedida') return { erro: 'Só o pedido que espera a direção pode ser cancelado.' };
  if (!(podeConduzirGarantia(g, u) || mesmoEmailG(a.pedida_por, u?.nome))) return { erro: 'Só o responsável, a gerência ou quem pediu cancela o pedido.' };
  const t = txt(motivo);
  if (!t) return { erro: 'Escreva o motivo do cancelamento.' };
  a.status = 'cancelada'; a.cancelada_motivo = t;
  const historico = copiar(g.historico) || [];
  historico.push(evento('autorizacao_cancelada', u, t, agora));
  return { patch: { autorizacoes: lista, historico } };
}
const mesmoEmailG = (a: unknown, b: unknown) => semAcento(a) !== '' && semAcento(a) === semAcento(b);

// ── G4 (20/10/2026): peças em garantia (envio e retorno) e apontamentos do atendimento ─────────────────────────────────────
// Decisão do usuário em 20/10/2026: quem registra é o responsável pelo atendimento e a gerência. Cada peça tem uma trilha de movimentos (a enviar → enviada ao fornecedor → em análise →
// retornou / reposta / descartada), com data e rastreio; a trilha só se acrescenta (dá para desfazer o último, com motivo). "Peças que ainda não voltaram" = as que não chegaram a um fim.
// Os apontamentos são o diário técnico: dia, técnico, horas, falha encontrada, solução e peças aplicadas.
export const SITUACOES_PECA: Record<string, string> = { a_enviar: 'A enviar', enviada: 'Enviada ao fornecedor', em_analise: 'Em análise', retornou: 'Retornou', reposta: 'Reposta', descartada: 'Descartada' };
const SEGUINTES_PECA: Record<string, string[]> = {
  a_enviar: ['enviada', 'descartada'],
  enviada: ['em_analise', 'retornou', 'reposta', 'descartada'],
  em_analise: ['retornou', 'reposta', 'descartada'],
  retornou: [], reposta: [], descartada: [],
};
export const seguintesDaPeca = (situacao: string) => SEGUINTES_PECA[situacao] || [];
export const FINS_PECA = ['retornou', 'reposta', 'descartada'];
export const situacaoDaPeca = (p: ItemG) => { const m = Array.isArray(p?.movimentos) ? p.movimentos : []; return m.length ? m[m.length - 1].situacao : 'a_enviar'; };
export const ultimoMovimento = (p: ItemG) => { const m = Array.isArray(p?.movimentos) ? p.movimentos : []; return m.length ? m[m.length - 1] : null; };
const diasEntre = (de: string, ate: string) => Math.floor((Date.parse(String(ate).slice(0, 10) + 'T00:00:00Z') - Date.parse(String(de).slice(0, 10) + 'T00:00:00Z')) / 86400000);
/** As peças que ainda não chegaram a um fim, com os dias desde o último movimento. */
export function pecasPendentes(g: FichaG, hoje: string) {
  return (Array.isArray(g?.pecas) ? g.pecas : []).filter((p: ItemG) => !FINS_PECA.includes(situacaoDaPeca(p))).map((p: ItemG) => ({ ...p, situacao: situacaoDaPeca(p), dias: Math.max(0, diasEntre(ultimoMovimento(p)?.data || hoje, hoje)) }));
}

export function adicionarPeca(g: FichaG, u: UsuarioParcial, c: RegistroG, agora: string, hoje: string) {
  const erro = preparar(g, u, false); if (erro) return { erro };
  const descricao = txt(c?.descricao, 300);
  if (!descricao) return { erro: 'Descreva a peça em garantia.' };
  const q = Number(c?.quantidade ?? 1);
  if (!Number.isFinite(q) || q < 1 || q > 9999 || Math.round(q) !== q) return { erro: 'A quantidade precisa ser um número inteiro, de 1 para cima.' };
  const lista = copiar(g.pecas) || [];
  if (lista.length >= 60) return { erro: 'A ficha aceita até 60 peças.' };
  const peca = { id: `p${Date.parse(agora)}${lista.length}`, descricao, quantidade: q, numero_serie: txt(c?.numero_serie, 100), movimentos: [{ situacao: 'a_enviar', data: hoje, rastreio: '', nota: '', por: u?.nome || '', em: agora }] };
  lista.push(peca);
  const historico = copiar(g.historico) || [];
  historico.push(evento('peca_adicionada', u, `${q}× ${descricao}`, agora));
  return { patch: { pecas: lista, historico } };
}

export function moverPeca(g: FichaG, id: string, u: UsuarioParcial, c: RegistroG, agora: string, hoje: string) {
  const erro = preparar(g, u, false); if (erro) return { erro };
  const lista = copiar(g.pecas) || [];
  const p = lista.find((x: ItemG) => x.id === id);
  if (!p) return { erro: 'Não foi possível achar a peça: a ficha mudou. A tela foi atualizada.' };
  const atual = situacaoDaPeca(p);
  if (!seguintesDaPeca(atual).includes(c?.situacao)) return { erro: seguintesDaPeca(atual).length ? `De "${SITUACOES_PECA[atual]}" a peça só pode ir para: ${seguintesDaPeca(atual).map(s => SITUACOES_PECA[s]).join(', ')}.` : `A peça já está "${SITUACOES_PECA[atual]}": é o fim do caminho. Se foi engano, desfaça o último movimento.` };
  if (!diaOk(c?.data)) return { erro: 'Informe a data do movimento.' };
  if (String(c.data) > hoje) return { erro: 'A data do movimento não pode ser no futuro.' };
  const ult = ultimoMovimento(p);
  if (ult && String(c.data) < String(ult.data)) return { erro: `A data não pode ser antes do movimento anterior (${ult.data.split('-').reverse().join('/')}).` };
  const nota = txt(c?.nota, 500);
  if (c.situacao === 'descartada' && !nota) return { erro: 'Diga por que a peça foi descartada.' };
  p.movimentos.push({ situacao: c.situacao, data: c.data, rastreio: txt(c?.rastreio, 120), nota, por: u?.nome || '', em: agora });
  const historico = copiar(g.historico) || [];
  historico.push(evento('peca_movimento', u, `${p.descricao}: ${SITUACOES_PECA[c.situacao]}${txt(c?.rastreio, 120) ? ` (rastreio ${txt(c.rastreio, 120)})` : ''}`, agora));
  return { patch: { pecas: lista, historico } };
}

/** Engano acontece: desfaz o último movimento (nunca o primeiro), com motivo, que fica no histórico. */
export function desfazerMovimentoDaPeca(g: FichaG, id: string, u: UsuarioParcial, motivo: string, agora: string) {
  const erro = preparar(g, u, false); if (erro) return { erro };
  const lista = copiar(g.pecas) || [];
  const p = lista.find((x: ItemG) => x.id === id);
  if (!p) return { erro: 'Não foi possível achar a peça: a ficha mudou. A tela foi atualizada.' };
  if ((p.movimentos || []).length < 2) return { erro: 'Não há movimento para desfazer: a peça está no começo. Se foi cadastrada por engano, tire a peça.' };
  const m = txt(motivo, 300);
  if (!m) return { erro: 'Escreva o motivo.' };
  const tirado = p.movimentos.pop();
  const historico = copiar(g.historico) || [];
  historico.push(evento('peca_movimento_desfeito', u, `${p.descricao}: voltou de "${SITUACOES_PECA[tirado.situacao]}" para "${SITUACOES_PECA[situacaoDaPeca(p)]}" — ${m}`, agora));
  return { patch: { pecas: lista, historico } };
}

/** Só se tira a peça que não saiu do começo (sem movimento além do cadastro). */
export function tirarPeca(g: FichaG, id: string, u: UsuarioParcial, agora: string) {
  const erro = preparar(g, u, false); if (erro) return { erro };
  const lista = copiar(g.pecas) || [];
  const p = lista.find((x: ItemG) => x.id === id);
  if (!p) return { erro: 'Não foi possível achar a peça: a ficha mudou. A tela foi atualizada.' };
  if ((p.movimentos || []).length > 1) return { erro: 'A peça já tem movimento (envio, análise…). Desfaça os movimentos antes, ou deixe a trilha como está.' };
  const historico = copiar(g.historico) || [];
  historico.push(evento('peca_removida', u, p.descricao, agora));
  return { patch: { pecas: lista.filter((x: ItemG) => x.id !== id), historico } };
}

/** O diário técnico: troca a lista inteira (como o quadro de custos); o histórico diz o que entrou e o que saiu. */
export function salvarApontamentos(g: FichaG, u: UsuarioParcial, linhas: ItemG[], agora: string, hoje: string) {
  const erro = preparar(g, u, false); if (erro) return { erro };
  const antes = Array.isArray(g.apontamentos) ? g.apontamentos : [];
  const novas: ItemG[] = [];
  for (const [n, l] of (Array.isArray(linhas) ? linhas : []).entries()) {
    const quem = `Apontamento ${n + 1}`;
    if (!diaOk(l?.data)) return { erro: `${quem}: informe o dia.` };
    if (String(l.data) > hoje) return { erro: `${quem}: o dia não pode ser no futuro.` };
    const tecnico = txt(l?.tecnico, 200);
    if (!tecnico) return { erro: `${quem}: diga qual técnico.` };
    const horas = reais(l?.horas);
    if (horas === null || Number.isNaN(horas) || horas <= 0 || horas > 24) return { erro: `${quem}: as horas precisam ser um número entre 0 e 24.` };
    const falha = txt(l?.falha);
    if (!falha) return { erro: `${quem}: escreva a falha encontrada.` };
    novas.push({ id: txt(l?.id, 40) || `t${Date.parse(agora)}${n}`, data: l.data, tecnico, horas, falha, solucao: txt(l?.solucao), pecas_aplicadas: txt(l?.pecas_aplicadas, 500) });
  }
  if (novas.length > 200) return { erro: 'A ficha aceita até 200 apontamentos.' };
  const canon = (v: unknown) => JSON.stringify(v, (_k, val) => (val && typeof val === 'object' && !Array.isArray(val) ? Object.keys(val).sort().reduce((o: ItemG, k) => { o[k] = val[k]; return o; }, {}) : val));
  if (canon(novas) === canon(antes)) return { erro: 'Nada foi alterado nos apontamentos.' };
  const total = Math.round(novas.reduce((s, a) => s + a.horas, 0) * 100) / 100;
  const entraram = novas.filter(n => !antes.some((a: ItemG) => a.id === n.id)).length;
  const sairam = antes.filter((a: ItemG) => !novas.some(n => n.id === a.id)).length;
  const historico = copiar(g.historico) || [];
  historico.push(evento('apontamentos', u, `${novas.length} apontamento(s), ${String(total).replace('.', ',')} h no total${entraram ? `; ${entraram} novo(s)` : ''}${sairam ? `; ${sairam} tirado(s)` : ''}`, agora));
  return { patch: { apontamentos: novas, historico } };
}
/** Horas no total e por técnico. */
export function totaisDeApontamentos(g: FichaG) {
  const lista = Array.isArray(g?.apontamentos) ? g.apontamentos : [];
  const porTecnico: Record<string, number> = {};
  lista.forEach((a: ItemG) => { porTecnico[a.tecnico] = Math.round(((porTecnico[a.tecnico] || 0) + Number(a.horas)) * 100) / 100; });
  return { total: Math.round(lista.reduce((s: number, a: ItemG) => s + Number(a.horas), 0) * 100) / 100, porTecnico };
}

/** Registra na ficha o pedido que acabou de nascer no Compras. A trava é conferida aqui também (a tela só desliga o botão). */
export function registrarPedidoDePeca(g: FichaG, u: UsuarioParcial, { pedido_id, numero_pedido, titulo }: RegistroG, agora: string) {
  const erro = preparar(g, u, true); if (erro) return { erro };
  const trava = podePedirPeca(g); if (!trava.ok) return { erro: trava.motivo };
  if (!pedido_id || !numero_pedido) return { erro: 'Faltou o número do pedido de compra.' };
  const pedidos = copiar(g.pedidos_compra) || [];
  if (pedidos.some((p: ItemG) => p.id === pedido_id)) return { erro: 'Este pedido já está registrado na ficha.' };
  pedidos.push({ id: pedido_id, numero: numero_pedido, titulo: txt(titulo, 300), em: agora, por: u?.nome || '' });
  const historico = copiar(g.historico) || [];
  historico.push(evento('peca_pedida', u, `Pedido ${numero_pedido} aberto no Compras`, agora));
  return { patch: { pedidos_compra: pedidos, historico } };
}

/** Reabre o atendimento cancelado (quem abriu, o responsável e a gerência) ou encerrado (o responsável e a gerência, a mesma regra de quem encerra — G6, 20/10/2026). */
export function reabrirGarantia(g: FichaG, u: UsuarioParcial, agora: string) {
  if (g.situacao !== 'cancelado' && g.situacao !== 'encerrado') return { erro: 'Só o atendimento cancelado ou encerrado pode ser reaberto.' };
  if (g.situacao === 'encerrado' ? !podeConduzirGarantia(g, u) : !podeMexerNaGarantia(g, u)) {
    return { erro: g.situacao === 'encerrado' ? 'Só o responsável pelo atendimento ou a gerência reabre um atendimento encerrado.' : 'Só quem abriu, o responsável ou a gerência reabre o atendimento.' };
  }
  const historico = copiar(g.historico) || [];
  historico.push(evento('reaberto', u, g.situacao === 'encerrado' ? 'estava encerrado' : null, agora));
  return { patch: { situacao: 'aberto', motivo_cancelamento: null as string | null, encerramento: null as ItemG | null, historico } };
}

// ── G6 (20/10/2026): encerramento e atendimento parado ─────────────────────────────────────────────────────────────────────
// Decisões do usuário em 20/10/2026: encerra o RESPONSÁVEL e a gerência, sempre com um texto de fechamento; o botão só libera sem pendência: avaliação técnica registrada, nenhuma peça em
// garantia que ainda não voltou, nenhum pedido de autorização esperando a direção e ao menos um apontamento com a solução adotada. "Parado" = aberto e sem nenhum movimento na ficha
// há 5 dias ou mais (o mesmo prazo vale para a peça que não voltou); o relatório semanal (GarantiaRelatorio.ts) usa essa conta.
export const PRAZO_PARADO_DIAS = 5;
/** O dia (AAAA-MM-DD, no fuso de quem usa) de um carimbo; coluna só de data sai do texto. */
export const diaLocalDoCarimbo = (v: unknown): string => {
  const t = String(v || '').trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(t)) return t;
  const d = new Date(t);
  if (Number.isNaN(d.getTime())) return '';
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
/** O último movimento da ficha: o último evento do histórico (ou a abertura, se o histórico estiver vazio). */
export function ultimaMovimentacao(g: FichaG): { em: string; dia: string; evento: ItemG | null } {
  const h = Array.isArray(g?.historico) ? g.historico : [];
  const e = h.length ? h[h.length - 1] : null;
  const em = e?.em || g?.criado_em || '';
  return { em, dia: diaLocalDoCarimbo(em), evento: e };
}
/** Dias sem movimento na ficha até `hoje` (AAAA-MM-DD). */
export const diasParada = (g: FichaG, hoje: string): number => { const d = ultimaMovimentacao(g).dia; return d ? Math.max(0, diasEntre(d, hoje)) : 0; };
export const estaParada = (g: FichaG, hoje: string) => g?.situacao === 'aberto' && diasParada(g, hoje) >= PRAZO_PARADO_DIAS;

/** Tudo que ainda impede de encerrar, em português para a pessoa; vazio = pode encerrar. */
export function bloqueiosParaEncerrar(g: FichaG, hoje: string): string[] {
  const falta: string[] = [];
  if (!g?.avaliacao) falta.push('registrar a avaliação técnica');
  const pend = pecasPendentes(g, hoje);
  if (pend.length) falta.push(`dar fim a ${pend.length} peça${pend.length === 1 ? '' : 's'} em garantia que ainda não voltou${pend.length === 1 ? '' : 'ram'} (retornou, reposta ou descartada)`);
  if ((Array.isArray(g?.autorizacoes) ? g.autorizacoes : []).some((a: ItemG) => a.status === 'pedida')) falta.push('esperar a decisão da direção (ou cancelar) o pedido de autorização');
  if (!(Array.isArray(g?.apontamentos) ? g.apontamentos : []).some((a: ItemG) => String(a?.solucao || '').trim())) falta.push('registrar ao menos um apontamento com a solução adotada');
  return falta;
}

export function encerrarGarantia(g: FichaG, u: UsuarioParcial, texto: string, agora: string, hoje: string) {
  const erro = preparar(g, u, false); if (erro) return { erro: erro.replace('receber registros', 'ser encerrado').replace('faz este registro', 'encerra o atendimento') };
  const t = txt(texto);
  if (!t) return { erro: 'Escreva o texto de fechamento: o que foi feito e como o atendimento terminou.' };
  const falta = bloqueiosParaEncerrar(g, hoje);
  if (falta.length) return { erro: `Ainda não dá para encerrar. Falta: ${falta.join('; ')}.` };
  const historico = copiar(g.historico) || [];
  historico.push(evento('encerrado', u, t, agora));
  return { patch: { situacao: 'encerrado', encerramento: { texto: t, por: u?.nome || '', em: agora }, historico } };
}


// ── S1 do PLANO_SAC_FLUXO.md (27/10/2026): a OS de execução gerada a partir da ficha ─────────────────────────────────────────────────────
// A ficha é a porta de entrada da OS de garantia (decisão do usuário em 27/10/2026): a OS guarda `garantia_id` e a ficha registra no histórico que a OS nasceu (e quem é avisado: os mesmos
// avisos de qualquer evento novo do histórico — o responsável e os copiados). `numeros`: os números das OS criadas de uma vez (campanha/lote); `cobranca`: como foram abertas.
export function registrarOsGerada(g: FichaG, u: UsuarioParcial, numeros: string[], cobranca: string, agora: string) {
  if (g?.situacao !== 'aberto') return { erro: 'Só o atendimento aberto recebe registros.' };
  const lista = (numeros || []).map(n => String(n || '').trim()).filter(Boolean);
  if (!lista.length) return { erro: 'Nenhuma OS para registrar.' };
  const historico = copiar(g.historico) || [];
  historico.push(evento('os_gerada', u, `${lista.join(', ')} (${cobranca === 'cobrada' ? 'cobrada do cliente' : 'sem cobrança'})`, agora));
  return { patch: { historico } };
}

/** O próximo passo da ficha aberta (SAC M6/M7, 03/11/2026): o sistema já sabe a etapa, então diz o que fazer agora, na mesma ordem em que as travas valem (sem avaliação nada segue; o fornecedor vem antes de quem executa; fora da garantia
 *  só segue com o alinhamento aceito e a autorização da direção). `secao` é a seção da ficha onde o passo se faz (null = não há uma só). Ficha que não está aberta não tem próximo passo. */
export function proximoPassoDaGarantia(g: FichaG, hoje: string): { texto: string; secao: string | null } | null {
  if (g?.situacao !== 'aberto') return null;
  if (!g.avaliacao) return { texto: 'registrar a avaliação técnica (sem ela nada mais segue)', secao: 'avaliacao' };
  if (!fornecedorLiberado(g)) return { texto: 'consultar o fornecedor da peça, ou dispensar a consulta com uma justificativa', secao: 'fornecedor' };
  const fora = bloqueioForaDaGarantia(g);
  if (fora.bloqueado) return { texto: `fora da garantia: falta ${fora.faltas.join(' e ')}`, secao: alinhamentoAtual(g)?.aceitou !== 'sim' ? 'cliente' : 'direcao' };
  if (!g.execucao) return { texto: 'definir quem executa o atendimento', secao: 'execucao' };
  const falta = bloqueiosParaEncerrar(g, hoje);
  if (falta.length) return { texto: `acompanhar o atendimento; para encerrar falta ${falta.join('; ')}`, secao: null };
  return { texto: 'tudo registrado: encerrar o atendimento', secao: null };
}
