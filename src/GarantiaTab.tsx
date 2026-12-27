// ─────────────────────────────────────────────────────────────────────────────
// ATENDIMENTO EM GARANTIA — aba "Garantia" do SAC (G1 do PLANO_GARANTIA.md, 19/10/2026): abertura da ficha, lista, detalhe com histórico, edição, cancelamento e reabertura.
// As regras (campos obrigatórios, quem abre/vê/mexe, o que cada operação grava) estão em GarantiaModelo.ts. O número GAR-0001/2026 quem dá é o banco (`garantia_abrir`).
// A lista só mostra o que a pessoa pode ver (quem abriu, o responsável, os copiados e o Admin). Hoje essa regra vale NA TELA: o banco ainda não filtra por pessoa (é a Etapa 17,
// que fecha as tabelas operacionais por perfil); a ficha também guarda o histórico dela mesma (`historico`), sem passar pelo audit_log.
// ─────────────────────────────────────────────────────────────────────────────
import React, { useState, useEffect, useRef } from 'react';
import { bancoGarantia as supabase } from './banco';
import { lerPaginado } from './LerPaginado';
import { combinaBusca } from './SearchUtils';
import { confirmar, pedirTexto, mostrarAviso } from './Feedback';
import { CampoTelefone } from './CampoTelefone';
import { Botao, Chips, Faixa, ItemDeLista, Selo, hojeISO, diaBR, type Familia } from './Interface';
import { registroFechado } from './GarantiaVn';
import { podeDescartarJanela, podeSairDoDetalhe } from './JanelaFecharFora';
import { AcoesVn, BarraVn, BuscaVn, DadosVn, FaixaVn, LinhaVn, ParteVn, TituloVn, VisaoVn } from './VisualNovo';
import { JanelaVn } from './VisualNovoJanela';
import { ItemVn, ListaDetalhe } from './VisualNovoLista';
import { comoBotao } from './VisualNovoPaineis';
import { enderecoAtual, irParaEndereco } from './EnderecoDoNavegador';
import { montarEnderecoDoRegistroDaTela, registroDaTelaNoEndereco } from './Rotas';
import './visual-novo-pcp.css';
import './visual-novo-cadastros.css';
import './visual-novo-garantia.css';
import { SelectVeiculo } from './VeiculoCadastro';
import { carregarVeiculos } from './Veiculos';
import { SecoesGarantia } from './GarantiaEtapas';
import { useMaterialDaFicha } from './GarantiaMaterialTela';
import { bloqueiosDoMaterial } from './GarantiaMaterial';
import { avisosDaGravacao, descricaoDoAviso } from './GarantiaAvisos';
import GarantiaRelatorioTela from './GarantiaRelatorioTela';
import { podeVerRelatorioGarantia } from './GarantiaRelatorio';
import { ParticipantesPicker, useUsuariosParticipar, type Participante } from './Participantes';
import {
  ORIGENS_GARANTIA, SITUACOES_GARANTIA, normalizarPlaca, normalizarChassi, podeAbrirGarantia, podeVerGarantia, podeMexerNaGarantia,
  validarGarantia, cargaDaGarantia, aplicarEdicao, preencherPelaOrigem, semOQueVeioDaOrigem, cancelarGarantia, reabrirGarantia, fraseDoEvento, etapaDaGarantia, ROTULOS_ETAPA_GARANTIA,
  podeConduzirGarantia, encerrarGarantia, bloqueiosParaEncerrar, estaParada, diasParada, ultimaMovimentacao, PRAZO_PARADO_DIAS, proximoPassoDaGarantia,
} from './GarantiaModelo';
import { mdiPlus, mdiRefresh, mdiPencilOutline, mdiCancel, mdiBackupRestore, mdiClose, mdiLockCheckOutline, mdiFileChartOutline, mdiLink } from '@mdi/js';
import { useRegistroNoEndereco, lerPorCodigo, copiarLinkDoRegistroComAviso } from './RegistroNoEndereco';
import type { Livre } from './LivreTipos';
import type { UsuarioLogado } from './UsuarioLogado';
import type { FichaG } from './GarantiaDominio';   // 26/11/2026 (Fase 6 do plano de endereços): a ficha aberta tem endereço próprio

const TABELA = 'garantia_atendimentos';
const fmtDtHr = (d: string) => (d ? new Date(d).toLocaleString('pt-BR') : '—');
const FAMILIA_SITUACAO: Record<string, Familia> = { aberto: 'info', encerrado: 'ok', cancelado: 'neutro' };

/** Manda os avisos de uma gravação para a caixa de Menções (o sino), levando direto à ficha (G5, 20/10/2026). Falha de aviso não desfaz a gravação: devolve a lista do que não foi possível avisar. */
async function avisarGarantia(antes: Livre | null | undefined, depois: Livre, autor: UsuarioLogado): Promise<string[]> {
  try {
    const { data, error } = await supabase.from('auth_usuarios').select('id, nome, email, perfil, ativo');
    if (error) return [`não foi possível ler os usuários (${error.message})`];
    const usuarios = (data || []).filter((u) => u.ativo !== false && u.email);
    const falhas: string[] = [];
    for (const a of avisosDaGravacao(antes, depois, autor, usuarios)) {
      const u = usuarios.find((x) => String(x.email).toLowerCase() === String(a.email).toLowerCase());
      if (!u) { falhas.push(`${a.nome} (usuário não encontrado)`); continue; }
      const { error: erroAviso } = await supabase.from('mencoes').insert({
        mencionado_id: String(u.id), mencionado_nome: u.nome,
        mencionante_id: String(autor?.id || ''), mencionante_nome: autor?.nome || autor?.email || 'Sistema',
        contexto: 'garantia', contexto_id: String(depois.id), contexto_descricao: descricaoDoAviso(depois), campo: 'atendimento',
        texto_trecho: String(a.texto || '').slice(0, 200), aba_destino: 'sac', lida: false, criado_em: new Date().toISOString(),
      });
      if (erroAviso) falhas.push(`${a.nome} (${erroAviso.message})`);
    }
    return falhas;
  // any-ok: erro capturado no catch, sem forma fixa (lido por .message)
  } catch (e: any) { return [`não foi possível mandar os avisos (${e?.message || e})`]; }
}
const dizerFalhasDeAviso = (falhas: string[]) => { if (falhas.length) mostrarAviso(`Gravado, mas não foi possível avisar: ${falhas.join('; ')}.`, 'atencao'); };

/** Lê a ficha, aplica a operação do modelo e grava num UPDATE que só pega se ninguém mexeu desde a leitura (confere `atualizado_em`). Devolve o resultado, ou null (e já avisou o motivo). */
export async function gravarGarantia(id: string, operacao: (g: FichaG, agora: string) => Livre, autor: UsuarioLogado) {
  const agora = new Date().toISOString();
  const { data: g, error } = await supabase.from(TABELA).select('*').eq('id', id).maybeSingle();
  if (error || !g) { alert(`Não foi possível ler o atendimento antes de gravar (${error?.message || 'ele não existe mais'}). Nada foi alterado.`); return null; }
  const r = operacao(g, agora);
  if (r.erro) { mostrarAviso(r.erro, 'atencao'); return null; }
  let q = supabase.from(TABELA).update({ ...r.patch, atualizado_em: agora }).eq('id', id);
  if (g.atualizado_em) q = q.eq('atualizado_em', g.atualizado_em);
  const { data: gravadas, error: erroGrava } = await q.select('id');
  if (erroGrava) { alert(`Não foi possível gravar: ${erroGrava.message}`); return null; }
  if (!gravadas?.length) { alert('Não foi possível gravar: outra pessoa mexeu neste atendimento ao mesmo tempo. A tela foi atualizada; confira e tente de novo.'); return 'conflito'; }
  dizerFalhasDeAviso(await avisarGarantia(g, { ...g, ...r.patch, atualizado_em: agora }, autor));
  return r;
}

// ─── Janela de abertura e de edição ───────────────────────────────────────────────────────────────────────────
type FormDaFicha = {
  cliente_nome: string; cliente_contato: string; veiculo_id: string; veiculo_nome: string; placa: string; chassi: string; origem_tipo: string; origem_ref: string; opl_id: string; os_id: string;
  descricao_falha: string; data_ocorrencia: string; responsavel: Participante | null; copiados: Participante[]; _vindo?: Record<string, string>;
};
/** A venda achada na busca da origem: OP (com veículo, placa e chassi) ou OS do SAC (com contato e chassi). */
type VendaAchada = { id: string; opl?: string | null; numero_os?: string | null; cliente_nome?: string | null; veiculo_id?: string | null; placa?: string | null; chassi?: string | null; telefone?: string | null; email?: string | null };
const nomeDoVeiculo = (v: { nome_exibicao?: unknown; marca?: unknown; modelo?: unknown }) => String(v.nome_exibicao || [v.marca, v.modelo].filter(Boolean).join(' '));
type PropsDaJanela = { modo: string; inicial?: FichaG; currentUser: UsuarioLogado; onFechar: () => void; onGravou: (id: string) => void };

function JanelaGarantia({ modo, inicial, currentUser, onFechar, onGravou }: PropsDaJanela) {
  const editando = modo === 'editar';
  const { usuarios } = useUsuariosParticipar();
  const [c, setC] = useState<FormDaFicha>(() => inicial ? {
    cliente_nome: inicial.cliente_nome, cliente_contato: inicial.cliente_contato, veiculo_id: inicial.veiculo_id || '', veiculo_nome: inicial.veiculo_nome,
    placa: inicial.placa || '', chassi: inicial.chassi || '', origem_tipo: inicial.origem_tipo, origem_ref: inicial.origem_ref, opl_id: inicial.opl_id || '', os_id: inicial.os_id || '',
    descricao_falha: inicial.descricao_falha, data_ocorrencia: inicial.data_ocorrencia, responsavel: inicial.responsavel, copiados: inicial.copiados || [],
  } : {
    cliente_nome: '', cliente_contato: '', veiculo_id: '', veiculo_nome: '', placa: '', chassi: '', origem_tipo: 'op', origem_ref: '', opl_id: '', os_id: '',
    descricao_falha: '', data_ocorrencia: hojeISO(), responsavel: currentUser?.email ? { email: currentUser.email, nome: currentUser.nome } : null, copiados: [],
  });
  const [salvando, setSalvando] = useState(false);
  const trava = useRef(false);
  const corpo = useRef<HTMLDivElement>(null);
  const [busca, setBusca] = useState('');
  const [resultados, setResultados] = useState<VendaAchada[]>([]);
  const [erroBusca, setErroBusca] = useState('');
  const ultima = useRef(0);   // a resposta de uma busca antiga não sobrescreve a da letra seguinte
  const [semVeiculo, setSemVeiculo] = useState(false);   // a OP escolhida tem veículo que não foi achado no catálogo
  const mudar = (campo: keyof FormDaFicha, v: unknown) => setC((x) => ({ ...x, [campo]: v }));

  const buscarOrigem = async (q: string) => {
    setBusca(q);
    const minha = ++ultima.current;
    if (!q.trim()) { setResultados([]); setErroBusca(''); return; }
    const consulta = c.origem_tipo === 'op'
      ? supabase.from('oples').select('id,opl,cliente_nome,veiculo_id,placa,chassi').ilike('opl', `%${q.trim()}%`).order('opl', { ascending: false }).limit(8)
      : supabase.from('sac_ordens_servico').select('id,numero_os,cliente_nome,telefone,email,chassi,veiculo_modelo').ilike('numero_os', `%${q.trim()}%`).order('numero_os', { ascending: false }).limit(8);
    const { data, error } = await consulta;
    if (minha !== ultima.current) return;
    if (error) { setResultados([]); setErroBusca(error.message); return; }
    setErroBusca(''); setResultados(data || []);
  };
  const escolherOrigem = async (o: VendaAchada) => {
    ultima.current++;
    setResultados([]); setBusca(''); setSemVeiculo(false);
    const ehOp = c.origem_tipo === 'op';
    // preenche só o que está em branco: da OP vêm cliente, veículo, placa e chassi; da OS, cliente, contato e chassi
    setC((x) => preencherPelaOrigem(
      { ...semOQueVeioDaOrigem(x), origem_ref: String((ehOp ? o.opl : o.numero_os) || ''), opl_id: ehOp ? o.id : '', os_id: ehOp ? '' : o.id },
      ehOp ? { cliente_nome: o.cliente_nome, placa: o.placa, chassi: o.chassi } : { cliente_nome: o.cliente_nome, cliente_contato: o.telefone || o.email, chassi: o.chassi }));
    if (!ehOp || !o.veiculo_id) return;
    // o nome do veículo vem do catálogo (o mesmo da lista "Veículo"); se a pessoa já trocou de OP, a resposta atrasada é ignorada
    const v = (await carregarVeiculos()).find((x) => x.id === o.veiculo_id);
    if (!v) { setSemVeiculo(true); return; }
    setC((x) => x.opl_id === o.id ? preencherPelaOrigem(x, { veiculo_id: v.id, veiculo_nome: nomeDoVeiculo(v) }) : x);
  };
  const tirarOrigem = (tipo: string) => { ultima.current++; setResultados([]); setBusca(''); setSemVeiculo(false); setC((x) => ({ ...semOQueVeioDaOrigem(x), origem_tipo: tipo, origem_ref: '', opl_id: '', os_id: '' })); };

  const gravar = async () => {
    if (trava.current) return;
    const erros = validarGarantia(c, hojeISO());
    if (erros.length) { mostrarAviso(`Falta ou está errado: ${erros.join('; ')}.`, 'atencao'); return; }
    trava.current = true; setSalvando(true);
    try {
      if (editando) {
        const r = await gravarGarantia(inicial!.id, (g, agora) => aplicarEdicao(g, c, currentUser, hojeISO(), agora), currentUser);
        if (r) { onGravou(inicial!.id); onFechar(); }
        return;
      }
      const carga = { ...cargaDaGarantia(c), aberto_por_nome: currentUser?.nome || '', aberto_por_email: currentUser?.email || '' };
      const { data, error } = await supabase.rpc('garantia_abrir', { p: carga });
      if (error) { alert(`Não foi possível abrir o atendimento: ${error.message}`); return; }
      mostrarAviso(`Atendimento ${data?.numero || ''} aberto.`, 'ok');
      // os avisos saem da ficha como o banco a gravou (com o número e o histórico de abertura)
      const { data: ficha, error: erroFicha } = await supabase.from(TABELA).select('*').eq('id', data?.id).maybeSingle();
      dizerFalhasDeAviso(ficha ? await avisarGarantia(null, ficha, currentUser) : [`não foi possível reler o atendimento aberto (${erroFicha?.message || 'não encontrado'})`]);
      onGravou(data?.id); onFechar();
    } finally { trava.current = false; setSalvando(false); }
  };

  // sem fechar ao clicar fora: um clique solto perdia a ficha inteira já digitada
  // Ordem dos blocos (14/12/2026, pedido do Matheus: "a ordem não faz sentido"): a venda de origem vem primeiro porque escolhê-la preenche o cliente (a OS também o contato e o chassi);
  // depois o cliente, o veículo, o que aconteceu e quem acompanha. A lista "Falta ou está errado" (GarantiaModelo) segue a mesma ordem.
  return (
    <JanelaVn tamanho="media" className="acn-garv-janela" titulo={editando ? `Editar ${inicial!.numero}` : 'Novo atendimento em garantia'} nome={editando ? 'Editar atendimento em garantia' : 'Novo atendimento em garantia'}
      onFechar={async () => { if (!salvando && await podeDescartarJanela(corpo.current)) onFechar(); }}
      rodape={<>
        <Botao data-acn-salvar variante="primario" onClick={gravar} disabled={salvando}>{salvando ? 'Gravando…' : editando ? 'Salvar alterações' : 'Abrir atendimento'}</Botao>
        <Botao onClick={onFechar} disabled={salvando}>Cancelar</Botao>
      </>}>
        <div ref={corpo} className="acn-gar-form acn-garv-pilha">
          <div className="acn-ajuda">Tudo com * é obrigatório.{editando ? '' : ' O número (GAR-0001/2026) é dado ao gravar e quem abre entra sozinho como autor.'}</div>

          <div className="acn-garv-secao">
            <div className="acn-garv-cab"><h3>1. Venda de origem</h3></div>
            <div className="acn-gar-origem">
              <div className="acn-gar-f"><label className="acn-label">Origem da venda *</label>
                <select className="acn-input" aria-label="Origem da venda" value={c.origem_tipo} onChange={e => tirarOrigem(e.target.value)}>
                  {Object.entries(ORIGENS_GARANTIA).map(([v, r]) => <option key={v} value={v}>{r}</option>)}
                </select></div>
              {c.origem_tipo === 'nf'
                ? <div className="acn-gar-f"><label className="acn-label">Número da nota fiscal *</label>
                  <input className="acn-input" aria-label="Número da nota fiscal" value={c.origem_ref} onChange={e => mudar('origem_ref', e.target.value)} /></div>
                : <div className="acn-gar-f"><label className="acn-label">{c.origem_tipo === 'op' ? 'OP de origem' : 'OS de origem'} *</label>
                  {c.origem_ref
                    ? <div className="acn-gar-escolhida"><Selo familia="ok" ponto={false}>{c.origem_ref}</Selo>
                      <Botao variante="discreto" pequeno icone={mdiClose} aria-label="Trocar a origem" data-acn-altera="" onClick={() => tirarOrigem(c.origem_tipo)}>Trocar</Botao></div>
                    : <>
                      <input className="acn-input" aria-label="Buscar a origem" placeholder={c.origem_tipo === 'op' ? 'Digite o número da OP…' : 'Digite o número da OS…'} value={busca} onChange={e => buscarOrigem(e.target.value)} />
                      {erroBusca && <div className="acn-ajuda atencao">Não foi possível buscar ({erroBusca}).</div>}
                      {resultados.length > 0 && (
                        <div className="acn-dev-op-lista">
                          {resultados.map(o => (
                            <ItemDeLista key={o.id} data-acn-altera="" onClick={() => escolherOrigem(o)}>
                              <strong>{c.origem_tipo === 'op' ? o.opl : o.numero_os}</strong> — {o.cliente_nome || '—'}
                            </ItemDeLista>
                          ))}
                        </div>
                      )}
                    </>}
                </div>}
            </div>
            {c.origem_tipo !== 'nf' && <div className="acn-ajuda">{c.origem_tipo === 'op'
              ? 'Escolher a OP preenche o cliente, o veículo, a placa e o chassi que estiverem em branco.'
              : 'Escolher a OS preenche o cliente, o contato e o chassi que estiverem em branco.'}</div>}
          </div>

          <div className="acn-garv-secao">
            <div className="acn-garv-cab"><h3>2. Cliente</h3></div>
            <div className="acn-gar-dupla">
              <div className="acn-gar-f"><label className="acn-label">Cliente *</label>
                <input className="acn-input" aria-label="Cliente" value={c.cliente_nome} onChange={e => mudar('cliente_nome', e.target.value)} /></div>
              <div className="acn-gar-f"><label className="acn-label">Telefone ou e-mail *</label>
                <CampoTelefone aceitaEmail aria-label="Contato do cliente" placeholder="(51) 98644-0747 ou e-mail" valor={c.cliente_contato} onChange={v => mudar('cliente_contato', v)} /></div>
            </div>
          </div>

          <div className="acn-garv-secao">
            <div className="acn-garv-cab"><h3>3. Veículo</h3></div>
            <div className="acn-gar-f"><label className="acn-label">Veículo (catálogo) *</label>
              <SelectVeiculo valor={c.veiculo_id} currentUser={currentUser}
                onChange={(id, v) => { setSemVeiculo(false); setC((x) => ({ ...x, veiculo_id: id || '', veiculo_nome: v ? nomeDoVeiculo(v) : '' })); }} />
              {semVeiculo && !c.veiculo_id && <div className="acn-ajuda atencao">O veículo da OP não está na lista do catálogo: escolha aqui.</div>}</div>
            <div className="acn-gar-dupla">
              <div className="acn-gar-f"><label className="acn-label">Placa</label>
                <input className="acn-input" aria-label="Placa" placeholder="ABC1D23" value={c.placa} onChange={e => mudar('placa', normalizarPlaca(e.target.value).slice(0, 7))} /></div>
              <div className="acn-gar-f"><label className="acn-label">Chassi</label>
                <input className="acn-input" aria-label="Chassi" placeholder="17 caracteres" value={c.chassi} onChange={e => mudar('chassi', normalizarChassi(e.target.value).slice(0, 17))} /></div>
            </div>
            <div className="acn-ajuda">Informe ao menos um dos dois: placa ou chassi.</div>
          </div>

          <div className="acn-garv-secao">
            <div className="acn-garv-cab"><h3>4. O que aconteceu</h3></div>
            <div className="acn-gar-f acn-gar-data"><label className="acn-label">Data da ocorrência *</label>
              <input type="date" className="acn-input" aria-label="Data da ocorrência" max={hojeISO()} value={c.data_ocorrencia} onChange={e => mudar('data_ocorrencia', e.target.value)} /></div>
            <div className="acn-gar-f"><label className="acn-label">Descrição da falha *</label>
              <textarea className="acn-input" rows={4} aria-label="Descrição da falha" placeholder="O que o cliente relata: o que acontece, quando começou, o que já foi tentado" value={c.descricao_falha} onChange={e => mudar('descricao_falha', e.target.value)} /></div>
          </div>

          <div className="acn-garv-secao">
            <div className="acn-garv-cab"><h3>5. Quem acompanha</h3></div>
            <div className="acn-gar-f"><label className="acn-label">Responsável pelo atendimento *</label>
                <select className="acn-input" aria-label="Responsável pelo atendimento" value={c.responsavel?.email || ''}
                  onChange={e => { const u = usuarios.find((x) => x.email === e.target.value); mudar('responsavel', u ? { email: u.email, nome: u.nome } : null); }}>
                  <option value="">Escolha…</option>
                  {c.responsavel?.email && !usuarios.some((u) => u.email === c.responsavel!.email) && <option value={c.responsavel.email}>{c.responsavel.nome}</option>}
                  {usuarios.map((u) => <option key={u.id} value={u.email}>{u.nome}</option>)}
                </select></div>
            <ParticipantesPicker value={c.copiados} onChange={(v) => mudar('copiados', v)} donoEmail={c.responsavel?.email} rotulo="Quem é copiado (recebe os avisos) *" />
          </div>
        </div>
    </JanelaVn>
  );
}

/** Leva a pessoa à seção da ficha onde o próximo passo se faz (abre a seção, se estiver recolhida). */
function irParaSecao(id: string, ficha: Element | null) {
  const el = ficha?.querySelector(`[data-secao="${id}"]`);
  if (!el) return;
  const d = el.querySelector('details'); if (d) d.open = true;
  el.scrollIntoView({ behavior: 'smooth', block: 'center' });
}
const comInicialMaiuscula = (s: string) => s ? s.charAt(0).toUpperCase() + s.slice(1) : s;

// ─── Detalhe do atendimento ────────────────────────────────────────────────────────────────────────────────────
type PropsDoDetalhe = { g: FichaG; currentUser: UsuarioLogado; /** a janela aberta pela Tabela; sem ele, a ficha ao lado da Lista */ onFechar?: () => void; onMudou: () => void; onEditar: () => void; onGerarOS?: (g: FichaG) => void };
function DetalheGarantia({ g, currentUser, onFechar, onMudou, onEditar, onGerarOS }: PropsDoDetalhe) {
  const raiz = useRef<HTMLDivElement>(null);
  const mexe = podeMexerNaGarantia(g, currentUser);
  const conduz = podeConduzirGarantia(g, currentUser);
  const hoje = hojeISO();
  // 11/12/2026: as OPs de garantia (material ao cliente) e as OS desta ficha também seguram o encerramento: a ficha só fecha com o material entregue e o atendimento executado
  const material = useMaterialDaFicha(g);
  const falta = g.situacao === 'aberto' ? [...bloqueiosParaEncerrar(g, hoje), ...bloqueiosDoMaterial(material)] : [];
  const [ocupado, setOcupado] = useState(false);
  const executar = async (operacao: Parameters<typeof gravarGarantia>[1]) => {
    if (ocupado) return;
    setOcupado(true);
    try {
      const r = await gravarGarantia(g.id, operacao, currentUser);
      // o formulário da seção se fecha ao gravar: os campos dele deixam de contar como "por salvar"; o que está digitado noutra seção continua contando (R15)
      if (r && r !== 'conflito') registroFechado(raiz.current);
      if (r) onMudou();                       // gravou (ou houve conflito): relê a lista
      return r === 'conflito' ? null : r;     // quem chamou só fecha o formulário se gravou de verdade
    } finally { setOcupado(false); }
  };
  // sair da ficha com um registro digitado pergunta antes, ao lado da Lista e na janela da Tabela (R15)
  const sair = (depois: () => void) => async () => { if (onFechar ? await podeDescartarJanela(raiz.current) : await podeSairDoDetalhe()) depois(); };
  const selos = <>
    {g.situacao === 'aberto' && <Selo familia="neutro" ponto={false}>{ROTULOS_ETAPA_GARANTIA[etapaDaGarantia(g)]}</Selo>}
    <Selo familia={FAMILIA_SITUACAO[g.situacao]}>{SITUACOES_GARANTIA[g.situacao]}</Selo>
  </>;
  const copiar = <Botao variante="discreto" pequeno icone={mdiLink} aria-label="Copiar o link desta ficha" title="Copiar o link desta ficha para colar numa mensagem ou e-mail" onClick={() => copiarLinkDoRegistroComAviso('sac', 'ficha', g.id, 'da ficha')} />;

  const encerrar = conduz && g.situacao === 'aberto' && <Botao variante="primario" icone={mdiLockCheckOutline} disabled={ocupado || falta.length > 0} onClick={async () => {
    const t = await pedirTexto('Texto de fechamento (o que foi feito e como o atendimento terminou):');
    if (!t || !String(t).trim()) return;
    if (!await confirmar(`Encerrar o atendimento ${g.numero}? Depois de encerrado ele não recebe mais registros (dá para reabrir).`)) return;
    executar((x: FichaG, agora: string) => encerrarGarantia(x, currentUser, t, agora, hojeISO()));
  }}>Encerrar atendimento</Botao>;
  const editar = mexe && g.situacao === 'aberto' && <Botao icone={mdiPencilOutline} disabled={ocupado} onClick={onFechar ? sair(onEditar) : onEditar}>Editar</Botao>;
  const cancelar = mexe && g.situacao === 'aberto' && <Botao variante="perigo-sec" icone={mdiCancel} disabled={ocupado} onClick={async () => {
    const m = await pedirTexto('Motivo do cancelamento (fica no histórico; nada é apagado):');
    if (!m || !String(m).trim()) return;
    if (!await confirmar(`Cancelar o atendimento ${g.numero}?`)) return;
    executar((x: FichaG, agora: string) => cancelarGarantia(x, currentUser, m, agora));
  }}>Cancelar atendimento</Botao>;
  const reabrir = (g.situacao === 'cancelado' ? mexe : g.situacao === 'encerrado' && conduz) && <Botao icone={mdiBackupRestore} disabled={ocupado} onClick={async () => {
    if (!await confirmar(`Reabrir o atendimento ${g.numero}?`)) return;
    executar((x: FichaG, agora: string) => reabrirGarantia(x, currentUser, agora));
  }}>Reabrir</Botao>;
  const passo = proximoPassoDaGarantia(g, hoje);
  const historico = Array.isArray(g.historico) ? g.historico : [];

  const conteudo = (
    <div ref={raiz} className="acn-garv-ficha">
      {passo && (
        <FaixaVn tom="info" titulo="Próximo passo" acao={passo.secao ? <Botao pequeno onClick={() => irParaSecao(passo.secao!, raiz.current)}>Ir para a seção</Botao> : undefined}>{comInicialMaiuscula(passo.texto)}.</FaixaVn>
      )}
      {g.situacao === 'encerrado' && <FaixaVn tom="bom" titulo={`Atendimento encerrado por ${g.encerramento?.por || '—'} em ${diaBR(g.encerramento?.em)}`}>{g.encerramento?.texto}</FaixaVn>}
      {g.situacao === 'cancelado' && <FaixaVn tom="atencao" titulo={`Atendimento cancelado. Motivo: ${g.motivo_cancelamento || '—'}`}>Nada foi apagado; quem abriu, o responsável ou a gerência pode reabrir.</FaixaVn>}
      {estaParada(g, hoje) && <FaixaVn tom="atencao" titulo={`Atendimento parado: sem nenhum movimento na ficha há ${diasParada(g, hoje)} dias`}>Último: {fraseDoEvento(ultimaMovimentacao(g).evento || {})}. O relatório semanal cobra a partir de {PRAZO_PARADO_DIAS} dias.</FaixaVn>}
      {conduz && g.situacao === 'aberto' && falta.length > 0 && <p className="acn-ajuda acn-garv-falta" data-encerrar>Para encerrar falta: {falta.join('; ')}.</p>}
      <DadosVn dados={[
        { rotulo: 'Data da ocorrência', valor: diaBR(g.data_ocorrencia) },
        { rotulo: 'Placa', valor: g.placa || '—' },
        { rotulo: `Origem: ${ORIGENS_GARANTIA[g.origem_tipo]}`, valor: g.origem_ref || '—' },
        { rotulo: 'Responsável', valor: g.responsavel?.nome || '—' },
      ]} />
      <div className="acn-pcp-duas">
        <ParteVn titulo="Cliente e veículo"><div className="acn-pcp-caixa">
          <LinhaVn nome="Cliente">{g.cliente_nome || '—'}</LinhaVn>
          <LinhaVn nome="Contato">{g.cliente_contato || '—'}</LinhaVn>
          <LinhaVn nome="Veículo">{g.veiculo_nome || '—'}</LinhaVn>
          <LinhaVn nome="Chassi">{g.chassi || '—'}</LinhaVn>
          <LinhaVn nome="Aberto por">{g.aberto_por_nome} em {fmtDtHr(g.criado_em ?? '')}</LinhaVn>
          <LinhaVn nome="Copiados">{(Array.isArray(g.copiados) ? g.copiados as Participante[] : []).map(p => p.nome).join(', ') || '—'}</LinhaVn>
        </div></ParteVn>
        <ParteVn titulo="Descrição da falha"><div className="acn-pcp-caixa acn-gar-texto">{g.descricao_falha || '—'}</div></ParteVn>
      </div>
      <SecoesGarantia g={g} currentUser={currentUser} executar={executar} ocupado={ocupado} onGerarOS={onGerarOS ? sair(() => onGerarOS(g)) : undefined} material={material} />
      <details className="acn-garv-secao acn-garv-historico" open>
        <summary className="acn-garv-cab"><h3>Histórico do atendimento ({historico.length})</h3></summary>
        <ul>
          {[...historico].reverse().map((e, i: number) => (
            <li key={i}><span className="acn-ajuda">{fmtDtHr(e.em)} · {e.por}</span><div>{fraseDoEvento(e)}</div></li>
          ))}
        </ul>
      </details>
    </div>
  );

  const sub = [g.cliente_nome, g.veiculo_nome].filter(Boolean).join(' · ');
  if (onFechar) return (
    <JanelaVn className="acn-garv-janela" titulo={g.numero} nome={`Atendimento ${g.numero}`} selos={selos} sub={sub} acoes={copiar} onFechar={sair(onFechar)}
      rodape={<>{encerrar}{editar}{reabrir}{cancelar}<Botao onClick={sair(onFechar)}>Fechar</Botao></>}>{conteudo}</JanelaVn>
  );
  return <>
    <TituloVn selos={selos} sub={sub} acoes={copiar}>{g.numero}</TituloVn>
    {(encerrar || editar || reabrir || cancelar) && <AcoesVn fim={cancelar}>{encerrar}{editar}{reabrir}</AcoesVn>}
    {conteudo}
  </>;
}

// ─── A aba ──────────────────────────────────────────────────────────────────────────────────────────────────────
// `onGerarOS` (S1 do PLANO_SAC_FLUXO.md, 27/10/2026): só vem quando a aba está dentro do SAC; é ele que abre a Nova OS preenchida com a ficha. Sem ele a ficha não mostra o botão.
const CHAVE_VISAO = 'acn_garantia_visao', TELA_ESTREITA = '(max-width: 859.98px)';
export default function GarantiaTab({ currentUser, onGerarOS, agenda }: { currentUser: UsuarioLogado; onGerarOS?: (g: FichaG) => void; /** a agenda do SAC: em cima da Tabela e, na Lista, ao lado enquanto nada foi escolhido */ agenda?: React.ReactNode }) {
  const [ver, setVer] = useState<'lista' | 'tabela'>(() => { try { return localStorage.getItem(CHAVE_VISAO) === 'tabela' ? 'tabela' : 'lista'; } catch { return 'lista'; } });
  const mudarVisao = (v: string) => { try { localStorage.setItem(CHAVE_VISAO, v); } catch { /* sem armazenamento: vale só agora */ } setVer(v === 'tabela' ? 'tabela' : 'lista'); setDetalheId(null); };
  const [lista, setLista] = useState<FichaG[] | null>(null);
  const [erro, setErro] = useState('');
  const [filtro, setFiltro] = useState('aberto');
  const [busca, setBusca] = useState('');
  // M7 (03/11/2026): por padrão os abertos vêm do mais parado para o menos parado; "Mais recentes" volta à ordem de abertura
  const [ordem, setOrdem] = useState('parados');
  const [janela, setJanela] = useState<null | { modo: string; g?: FichaG }>(null);
  const [detalheId, setDetalheId] = useState<string | null>(null);
  const [fichaLida, setFichaLida] = useState<FichaG | null>(null);
  const [relatorio, setRelatorio] = useState(false);
  const abre = podeAbrirGarantia(currentUser);

  const carregar = async () => {
    try {
      const linhas = await lerPaginado(() => supabase.from(TABELA).select('*').order('criado_em', { ascending: false }).order('id'));
      setErro(''); setLista(linhas);
    // any-ok: erro capturado no catch, sem forma fixa (lido por .message)
    } catch (e: any) { setErro(e?.message || 'falha na leitura'); }   // leitura recusada não pode parecer "nenhum atendimento"
  };
  useEffect(() => { carregar(); }, []);

  // Link de um aviso (sino de Menções): abre a ficha direto. Lê o global além do evento porque a aba pode montar depois do clique (mesmo padrão de Compras e Engenharia).
  useEffect(() => {
    const tentarAbrir = () => {
      const pend = (window).__acnDeepLink;
      if (!pend || pend.contexto !== 'garantia') return;
      (window).__acnDeepLink = null;
      setDetalheId(String(pend.contextoId));
    };
    tentarAbrir();
    window.addEventListener('acn:abrir-registro', tentarAbrir);
    return () => window.removeEventListener('acn:abrir-registro', tentarAbrir);
  }, []);

  const visiveis = (lista || []).filter(g => podeVerGarantia(g, currentUser));
  const base = visiveis.filter(g => combinaBusca([g.numero, g.cliente_nome, g.veiculo_nome, g.placa, g.chassi, g.origem_ref, g.descricao_falha, g.responsavel?.nome], busca));
  const conta = (s: string) => base.filter(g => g.situacao === s).length;
  const filtradas = base.filter(g => filtro === 'todos' || g.situacao === filtro).sort((a, b) => {
    if (ordem !== 'parados') return 0;   // a leitura já vem do mais recente para o mais antigo (e o sort é estável)
    const pa = a.situacao === 'aberto' ? diasParada(a, hojeISO()) : -1, pb = b.situacao === 'aberto' ? diasParada(b, hojeISO()) : -1;
    return pb - pa;
  });
  // a ficha que o endereço pediu pode não estar na lista lida (ficha nova, ou a lista ainda carregando): fica guardada à parte para a janela abrir sem esperar nem mostrar uma lista de uma linha só
  const detalhe = detalheId ? ((lista || []).find(g => g.id === detalheId && podeVerGarantia(g, currentUser)) || (fichaLida && fichaLida.id === detalheId && podeVerGarantia(fichaLida, currentUser) ? fichaLida : null)) : null;   // o link de um aviso só abre o que a pessoa pode ver

  // 26/11/2026 (plano de endereços e rotas, Fase 6): a ficha aberta tem endereço próprio, `#/sac/ficha/<código>` (F5, Voltar, Avançar e link colado abrem a mesma ficha). A regra de quem pode ver
  // a ficha vale na leitura: ficha de outra pessoa responde como se não existisse (uma só mensagem: "não a encontrei, ou você não tem acesso"). Com a janela de edição por cima, a ficha continua aberta.
  // olhar várias fichas seguidas na Lista conta como um passo só no Voltar; a lista já tem a ficha na mão, então o endereço novo a abre sem reler o banco (uso único)
  const trocaDaLista = useRef<FichaG | null>(null);
  const escolher = (id: string | null) => {
    const g = id ? (lista || []).find(x => x.id === id) : null;
    if (g && detalhe && registroDaTelaNoEndereco(enderecoAtual(), 'sac')?.tipo === 'ficha') {
      trocaDaLista.current = g;
      irParaEndereco(montarEnderecoDoRegistroDaTela('sac', 'ficha', g.id), { substituir: true });
    } else setDetalheId(id);
  };
  useRegistroNoEndereco({
    tela: 'sac', tipo: 'ficha', rotulo: 'a ficha de garantia',
    aberto: detalhe ? String(detalhe.id) : null,
    ler: async (chave) => {
      const daLista = trocaDaLista.current;
      trocaDaLista.current = null;
      if (daLista && String(daLista.id) === chave) return { registro: daLista, erro: '' };
      const r = await lerPorCodigo(supabase.from(TABELA).select('*').eq('id', chave).maybeSingle());
      return r.registro && !podeVerGarantia(r.registro, currentUser) ? { registro: null, erro: '' } : r;
    },
    mostrar: (g) => { setFichaLida(g); setDetalheId(String(g.id)); },
    fechar: () => { setDetalheId(null); setJanela(j => (j && j.modo === 'editar' ? null : j)); },
  });


  // onde a lista e a ficha não cabem lado a lado (a mesma medida da ListaDetalhe), a agenda vem em cima da lista
  const [estreita, setEstreita] = useState(() => window.matchMedia(TELA_ESTREITA).matches);
  useEffect(() => { const m = window.matchMedia(TELA_ESTREITA), mudou = () => setEstreita(m.matches); m.addEventListener('change', mudou); return () => m.removeEventListener('change', mudou); }, []);
  const hoje = hojeISO();
  const aviso = lista === null && !erro ? <div className="acn-empty">Carregando…</div>
    : lista === null || filtradas.length > 0 ? null : (
      <div className="acn-empty">
        {busca.trim() ? 'Nenhum atendimento com essa busca.' : filtro === 'aberto' ? 'Nenhum atendimento aberto para você.' : 'Nenhum atendimento nesse filtro.'}
        {!abre && <div className="acn-ajuda">Você vê os atendimentos que abriu, em que é o responsável ou em que é copiado.</div>}
      </div>
    );
  const seloParada = (g: FichaG) => estaParada(g, hoje) && <Selo familia="atencao" ponto={false} title="Sem nenhum movimento na ficha">Parado há {diasParada(g, hoje)} d</Selo>;
  const situacao = (g: FichaG) => <Selo familia={FAMILIA_SITUACAO[g.situacao]}>{SITUACOES_GARANTIA[g.situacao]}</Selo>;
  const proximo = (g: FichaG) => g.situacao === 'aberto' ? proximoPassoDaGarantia(g, hoje)?.texto : '';
  // a ficha aberta que o filtro não traz (um link, a que acabou de ser encerrada) continua à vista, num grupo no alto
  const foraDoFiltro = !!detalhe && !filtradas.some(g => g.id === detalhe.id);
  const ficha = (g: FichaG, naJanela: boolean) => (
    <DetalheGarantia key={g.id} g={g} currentUser={currentUser} onFechar={naJanela ? () => setDetalheId(null) : undefined} onMudou={carregar} onEditar={() => setJanela({ modo: 'editar', g })}
      onGerarOS={onGerarOS ? x => { setDetalheId(null); onGerarOS(x); } : undefined} />
  );

  return (
    <>
      <div className="acn-pcp-topo" data-aberta={ver === 'lista' && detalhe ? '' : undefined}>
        <BarraVn direita={<>
          <VisaoVn ativo={ver} onChange={mudarVisao} itens={[{ id: 'lista', rotulo: 'Lista' }, { id: 'tabela', rotulo: 'Tabela' }]} />
          {podeVerRelatorioGarantia(currentUser) && <Botao icone={mdiFileChartOutline} disabled={!lista} onClick={() => setRelatorio(true)}>Relatório semanal</Botao>}
          {abre && <Botao variante="primario" icone={mdiPlus} onClick={async () => { if (await podeSairDoDetalhe()) setJanela({ modo: 'novo' }); }}>Novo atendimento</Botao>}
        </>}>
          <BuscaVn valor={busca} onChange={setBusca} dica="Buscar por número, cliente, placa, OP…" aria-label="Buscar atendimento" />
          <div className="acn-filtros">
            <Chips rotulo="Situação" ativo={filtro} onChange={setFiltro} itens={[
              { id: 'aberto', rotulo: 'Abertos', contagem: lista ? conta('aberto') : null },
              { id: 'encerrado', rotulo: 'Encerrados', contagem: lista ? conta('encerrado') : null },
              { id: 'cancelado', rotulo: 'Cancelados', contagem: lista ? conta('cancelado') : null },
              { id: 'todos', rotulo: 'Todos', contagem: lista ? base.length : null },
            ]} />
            <Chips className="acn-pcp-ordem" rotulo="Ordem" ativo={ordem} onChange={setOrdem} itens={[{ id: 'parados', rotulo: 'Mais parados primeiro' }, { id: 'recentes', rotulo: 'Mais recentes' }]} />
          </div>
        </BarraVn>
      </div>
      <div className="acn-pcp-faixas acn-cad-faixas">
        {erro && (
          <Faixa tom="erro" acao={<Botao pequeno icone={mdiRefresh} onClick={carregar}>Tentar de novo</Botao>}>
            Não foi possível ler os atendimentos ({erro}). Isso não quer dizer que não existam atendimentos.
          </Faixa>
        )}
      </div>

      {ver === 'lista' ? (
        <ListaDetalhe<FichaG> itens={foraDoFiltro ? [detalhe!, ...filtradas] : filtradas} chave={g => g.id} escolhido={detalhe ? detalhe.id : null} onEscolher={escolher} rotulo="lista de atendimentos"
          grupos={foraDoFiltro ? [{ id: 'aberta', rotulo: 'Aberta agora' }, { id: 'lista', rotulo: 'Atendimentos' }] : undefined} grupoDe={g => (g.id === detalhe?.id ? 'aberta' : 'lista')}
          aviso={<>{estreita && <div className="acn-garv-agenda">{agenda}</div>}{aviso}</>} avisoFora={null}
          semEscolha={<div className="acn-garv-inicio">{!estreita && agenda}<p>Escolha um atendimento da lista para ver a ficha: avaliação, fornecedor, custos, autorizações, peças e histórico.</p></div>}
          linha={g => <ItemVn codigo={g.numero} selo={seloParada(g) || situacao(g)} titulo={g.cliente_nome}
            sub={[g.veiculo_nome, g.placa || g.chassi, g.responsavel?.nome].filter(Boolean).join(' · ')}
            extra={<small className="acn-garv-proximo">{proximo(g) ? <>Próximo: {proximo(g)}</> : g.descricao_falha}</small>} />}
          detalhe={daLista => ficha(detalhe && detalhe.id === daLista.id ? detalhe : daLista, false)} />
      ) : (
        <div className="acn-garv-pagina">
          {agenda}
          {aviso ?? (lista !== null && (
            <div className="acn-rolagem">
              <table className="acn-tabela acn-densa acn-garv-tabela">
                <thead><tr><th>Número</th><th>Cliente</th><th>Veículo</th><th>Placa / chassi</th><th>Origem</th><th>Falha</th><th>Ocorrência</th><th>Responsável</th><th>Etapa e próximo passo</th><th>Situação</th></tr></thead>
                <tbody>
                  {filtradas.map(g => (
                    <tr key={g.id} className="acn-gar-linha" {...comoBotao(() => setDetalheId(g.id))}>
                      <td><b>{g.numero}</b></td>
                      <td>{g.cliente_nome}</td>
                      <td>{g.veiculo_nome}</td>
                      <td>{g.placa || g.chassi}</td>
                      <td>{ORIGENS_GARANTIA[g.origem_tipo]}: {g.origem_ref}</td>
                      <td className="acn-gar-falha" title={g.descricao_falha}>{g.descricao_falha}</td>
                      <td>{diaBR(g.data_ocorrencia)}</td>
                      <td>{g.responsavel?.nome}</td>
                      <td>{g.situacao === 'aberto' ? <>{ROTULOS_ETAPA_GARANTIA[etapaDaGarantia(g)]}<small>Próximo: {proximo(g)}</small></> : '—'}{seloParada(g)}</td>
                      <td>{situacao(g)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))}
        </div>
      )}

      {ver === 'tabela' && detalhe && !janela && ficha(detalhe, true)}
      {relatorio && <GarantiaRelatorioTela fichas={lista || []} currentUser={currentUser} onFechar={() => setRelatorio(false)} />}
      {janela && (
        <JanelaGarantia modo={janela.modo} inicial={janela.g} currentUser={currentUser} onFechar={() => setJanela(null)}
          onGravou={async (id: string) => { await carregar(); if (id) setDetalheId(id); }} />
      )}
    </>
  );
}
