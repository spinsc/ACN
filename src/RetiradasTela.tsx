// Coleta combinada e carga retirada (Onda 4 do Almoxarifado, item 4.6, 15/12/2026): as peças de tela. As regras estão em Retiradas.ts e a leitura e a gravação, em RetiradasDados.ts.
//  • `RetiradasDaLogistica`: a visão "Retiradas" da aba Fretes (Aguardando retirada, em trânsito sem registro, retiradas, retirada sem NF);
//  • `RetiradaDoFrete`: o quadro "Retirada da carga" dentro da janela do frete (combinar a coleta e registrar a carga retirada);
//  • `CamposDaRetiradaDoFob`: os dois campos opcionais da janela de embalar (o FOB: "retirada combinada para" e "quem retira");
//  • `JanelaDaCombinacao` e `JanelaDoRegistro`: as duas janelas que gravam.
// D9: a OP continua andando quando o frete sai; nada aqui trava a embalagem, o frete nem a OP.
import React, { useMemo, useState } from 'react';
import { mdiCalendarClock, mdiCancel, mdiOpenInNew, mdiTruckCheckOutline } from '@mdi/js';
import Icone from './Icone';
import { Botao, Chips, Faixa, MenuAcoes, Selo } from './Interface';
import { AcoesVn, DadosVn, ParteVn, SeloVn, TituloVn, VisaoVn } from './VisualNovo';   // visual novo (etapa 12, 25/12/2026)
import { JanelaVn } from './VisualNovoJanela';
import { ItemVn, ListaDetalhe } from './VisualNovoLista';
import type { TomVn } from './VisualNovoRegras';
import { SeriaisDaCarga } from './SeriaisDaCarga';
import type { ItemMenu } from './Interface';
import { mostrarAviso, pedirTexto } from './Feedback';
import { CampoFotosDoEnvio, enviarFotosDoEnvio } from './FotosDoEnvio';
import { useFiltroNoEndereco } from './FiltroNoEndereco';
import type { UsuarioLogado } from './UsuarioLogado';
import type { FreteLog } from './LogisticaTipos';
import {
  agoraComoCampo, combinaComABusca, contarPorFiltro, dataHoraBR, DIAS_PARA_FRENTE_DA_COMBINACAO, DIAS_PARA_TRAS_DA_COMBINACAO, erroDaCombinacao, erroDoRegistro, FILTROS_DAS_RETIRADAS,
  FILTROS_DAS_RETIRADAS_VALIDOS, frasesDosAvisos, instanteParaCampo, montarLinhas, ordenarLinhas, passaNoFiltro, payloadDeCombinar, payloadDeRegistrar, resumoDasRetiradas, selosDaRetirada, volumesSugeridos,
} from './Retiradas';
import type { AlvoDaRetirada, FiltroDasRetiradas, FormDaCombinacao, FormDoRegistro, FreteDaRetirada, LinhaDaRetirada, OpDaRetirada, RetiradaLida } from './Retiradas';
import { cancelarRetirada, combinarRetirada, registrarRetirada } from './RetiradasDados';
import type { RetiradasLidas } from './RetiradasDados';
import './retiradas.css';

/** O frete do quadro, no formato que as regras das retiradas usam. */
export const paraFreteDaRetirada = (f: FreteLog): FreteDaRetirada => ({
  id: String(f.id), descricao: f.descricao ?? null, status: f.status ?? null, direcao: f.direcao ?? null, vinculo_id: f.vinculo_id ? String(f.vinculo_id) : null, vinculo_desc: f.vinculo_desc ?? null,
  transportadora: f.transportadora ?? null, quantidade_volumes: f.quantidade_volumes != null ? Number(f.quantidade_volumes) : null, data_coleta: f.data_coleta ?? null,
});

// ═══ A JANELA DE COMBINAR A COLETA ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════
export function JanelaDaCombinacao({ titulo, alvo, inicial, onClose, aoGravar }: { titulo: string; alvo: AlvoDaRetirada; inicial?: Partial<FormDaCombinacao>; onClose: () => void; aoGravar: () => void }) {
  const [form, setForm] = useState<FormDaCombinacao>({ combinada_para: inicial?.combinada_para ?? '', quem_retira: inicial?.quem_retira ?? '', volumes_embalados: inicial?.volumes_embalados ?? '' });
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState('');
  const set = (k: keyof FormDaCombinacao, v: string) => { setForm(f => ({ ...f, [k]: v })); setErro(''); };
  const limites = limitesDoCampo();

  const gravar = async () => {
    if (salvando) return;
    const e = erroDaCombinacao(form, Date.now());
    if (e) { setErro(e); return; }
    setSalvando(true);
    const r = await combinarRetirada(payloadDeCombinar(alvo, form, 'tudo'));
    setSalvando(false);
    if (!r.ok) { setErro(r.erro); if (r.reler) aoGravar(); return; }
    mostrarAviso('Coleta combinada registrada.', 'ok');
    aoGravar();
    onClose();
  };

  return (
    <JanelaVn className="acn-ret-jan" tamanho="pequena" nome={titulo} titulo={titulo} teste="janela-combinar-retirada" onFechar={() => { if (!salvando) onClose(); }}
      rodape={<>
        <Botao variante="primario" icone={mdiCalendarClock} onClick={() => { void gravar(); }} disabled={salvando}>{salvando ? 'Registrando…' : 'Combinar a coleta'}</Botao>
        <Botao variante="secundario" onClick={onClose} disabled={salvando}>Cancelar</Botao>
      </>}>
        <div className="acn-pcp-campos">
          <div className="acn-terc-campo">
            <label className="acn-label" htmlFor="ret-comb-quando">Coleta combinada para</label>
            <input id="ret-comb-quando" className="acn-input" type="datetime-local" min={limites.min} max={limites.max} value={form.combinada_para} onChange={e => set('combinada_para', e.target.value)} />
            <p className="acn-terc-dica">Dia e hora que o cliente, a transportadora ou o motorista vem buscar. Deixe vazio se ainda não foi combinado.</p>
          </div>
          <div className="acn-terc-campo">
            <label className="acn-label" htmlFor="ret-comb-quem">Quem retira</label>
            <input id="ret-comb-quem" className="acn-input" value={form.quem_retira} maxLength={120} placeholder="Cliente, transportadora, motorista…" onChange={e => set('quem_retira', e.target.value)} />
          </div>
          <div className="acn-terc-campo">
            <label className="acn-label" htmlFor="ret-comb-vol">Volumes embalados</label>
            <input id="ret-comb-vol" className="acn-input" inputMode="numeric" value={form.volumes_embalados} placeholder="Opcional" onChange={e => set('volumes_embalados', e.target.value.replace(/\D/g, ''))} />
          </div>
          {erro && <Faixa tom="erro">{erro}</Faixa>}
        </div>
    </JanelaVn>
  );
}

/** Os limites do campo de dia e hora, no mesmo formato do campo: o navegador já recusa o que o banco recusaria (a conta é a de `erroDaCombinacao`). */
function limitesDoCampo(): { min: string; max: string } {
  const agora = Date.now();
  return { min: instanteParaCampo(new Date(agora - DIAS_PARA_TRAS_DA_COMBINACAO * 86400000).toISOString()), max: instanteParaCampo(new Date(agora + DIAS_PARA_FRENTE_DA_COMBINACAO * 86400000).toISOString()) };
}

// ═══ A JANELA DE REGISTRAR A CARGA RETIRADA ══════════════════════════════════════════════════════════════════════════════════════════════════════
export function JanelaDoRegistro({ titulo, alvo, opl, inicial, usuario, onClose, aoGravar }: {
  titulo: string; alvo: { id?: string | null } & Partial<AlvoDaRetirada>; opl: { id: string; opl: string }; inicial?: Partial<FormDoRegistro>; usuario: UsuarioLogado | null; onClose: () => void; aoGravar: () => void;
}) {
  const [form, setForm] = useState<FormDoRegistro>({
    retirada_em: inicial?.retirada_em ?? agoraComoCampo(Date.now()), retirou_nome: inicial?.retirou_nome ?? '', volumes_conferidos: inicial?.volumes_conferidos ?? '', observacao: inicial?.observacao ?? '',
  });
  const [fotos, setFotos] = useState<File[]>([]);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState('');
  const set = (k: keyof FormDoRegistro, v: string) => { setForm(f => ({ ...f, [k]: v })); setErro(''); };

  const gravar = async () => {
    if (salvando) return;
    const e = erroDoRegistro(form, Date.now());
    if (e) { setErro(e); return; }
    setSalvando(true);
    const r = await registrarRetirada(payloadDeRegistrar(alvo, form));
    if (!r.ok) { setSalvando(false); setErro(r.erro); if (r.reler) aoGravar(); return; }
    // a retirada já está gravada: foto que falha só avisa (nunca desfaz nem trava o registro)
    let falhaDaFoto = '';
    if (fotos.length) falhaDaFoto = await enviarFotosDoEnvio(opl, fotos, { setor: 'Logística', usuario, rotulo: 'Retirada' });
    setSalvando(false);
    const frases = frasesDosAvisos(r.avisos);
    if (frases.length) mostrarAviso(`Carga retirada registrada. ${frases.join(' ')}`, r.avisos.includes('sem_nf') ? 'erro' : 'atencao');
    else mostrarAviso('Carga retirada registrada.', 'ok');
    if (falhaDaFoto) mostrarAviso(falhaDaFoto, 'atencao');
    aoGravar();
    onClose();
  };

  return (
    <JanelaVn className="acn-ret-jan" tamanho="pequena" nome={titulo} titulo={titulo} teste="janela-registrar-retirada" onFechar={() => { if (!salvando) onClose(); }}
      rodape={<>
        <Botao variante="primario" icone={mdiTruckCheckOutline} onClick={() => { void gravar(); }} disabled={salvando}>{salvando ? 'Registrando…' : 'Registrar a carga retirada'}</Botao>
        <Botao variante="secundario" onClick={onClose} disabled={salvando}>Cancelar</Botao>
      </>}>
        <div className="acn-pcp-campos">
          <SeriaisDaCarga opl_id={opl.id} frete_id={alvo.frete_id} remessa_id={alvo.remessa_id} conferir />
          <div className="acn-terc-grade">
            <div className="acn-terc-campo">
              <label className="acn-label" htmlFor="ret-reg-quando">Quando a carga saiu *</label>
              <input id="ret-reg-quando" className="acn-input" type="datetime-local" max={agoraComoCampo(Date.now() + 600000)} value={form.retirada_em} onChange={e => set('retirada_em', e.target.value)} />
            </div>
            <div className="acn-terc-campo">
              <label className="acn-label" htmlFor="ret-reg-vol">Volumes conferidos na saída</label>
              <input id="ret-reg-vol" className="acn-input" inputMode="numeric" value={form.volumes_conferidos} placeholder="Opcional" onChange={e => set('volumes_conferidos', e.target.value.replace(/\D/g, ''))} />
            </div>
          </div>
          <div className="acn-terc-campo">
            <label className="acn-label" htmlFor="ret-reg-quem">Quem retirou *</label>
            <input id="ret-reg-quem" className="acn-input" value={form.retirou_nome} maxLength={120} placeholder="Nome de quem levou a carga" onChange={e => set('retirou_nome', e.target.value)} />
          </div>
          <div className="acn-terc-campo">
            <label className="acn-label" htmlFor="ret-reg-obs">Observação</label>
            <input id="ret-reg-obs" className="acn-input" value={form.observacao} maxLength={500} placeholder="Opcional" onChange={e => set('observacao', e.target.value)} />
          </div>
          <CampoFotosDoEnvio fotos={fotos} onChange={setFotos} desativado={salvando} />
          {erro && <Faixa tom="erro">{erro}</Faixa>}
        </div>
    </JanelaVn>
  );
}

// ═══ OS DOIS CAMPOS DA EMBALAGEM DO FOB ══════════════════════════════════════════════════════════════════════════════════════════════════════════
/** Opcionais: nunca travam a embalagem. A OP segue para a liberação comercial como sempre; a Logística acompanha a retirada na visão "Retiradas" dos Fretes. */
export function CamposDaRetiradaDoFob({ valor, onChange, desativado }: { valor: { combinada_para: string; quem_retira: string }; onChange: (v: { combinada_para: string; quem_retira: string }) => void; desativado?: boolean }) {
  const limites = limitesDoCampo();
  const erro = erroDaCombinacao({ combinada_para: valor.combinada_para, quem_retira: valor.quem_retira }, Date.now());
  return (
    <div className="acn-quadro acn-ret-fob" data-teste="retirada-do-fob">
      <div className="acn-quadro-titulo"><Icone path={mdiCalendarClock} size={14} /> Retirada pelo cliente (opcional)</div>
      <div className="acn-terc-grade">
        <div className="acn-terc-campo">
          <label className="acn-label" htmlFor="ret-fob-quando">Retirada combinada para</label>
          <input id="ret-fob-quando" className="acn-input" type="datetime-local" min={limites.min} max={limites.max} disabled={desativado} value={valor.combinada_para} onChange={e => onChange({ ...valor, combinada_para: e.target.value })} />
        </div>
        <div className="acn-terc-campo">
          <label className="acn-label" htmlFor="ret-fob-quem">Quem retira</label>
          <input id="ret-fob-quem" className="acn-input" maxLength={120} disabled={desativado} value={valor.quem_retira} placeholder="Cliente, transportadora dele…" onChange={e => onChange({ ...valor, quem_retira: e.target.value })} />
        </div>
      </div>
      <div className="acn-ajuda">Se já combinou o dia ou sabe quem vem buscar, anote aqui: a Logística acompanha em Fretes › Retiradas. Deixe em branco se ainda não sabe; dá para combinar depois.</div>
      {erro && <div className="acn-txt-erro" role="alert" data-teste="retirada-do-fob-erro">{erro}</div>}
    </div>
  );
}

// ═══ O QUADRO "RETIRADA DA CARGA" DA JANELA DO FRETE ═════════════════════════════════════════════════════════════════════════════════════════════
export function RetiradaDoFrete({ frete, retirada, op, lidas, usuario, aoMudar }: {
  frete: FreteLog; retirada: RetiradaLida | null; op: OpDaRetirada | null; lidas: RetiradasLidas; usuario: UsuarioLogado | null; aoMudar: () => void;
}) {
  const [janela, setJanela] = useState<'combinar' | 'registrar' | null>(null);
  const [cancelando, setCancelando] = useState(false);
  const agoraMs = useMemo(() => Date.now(), [retirada, frete.id]);   // eslint-disable-line react-hooks/exhaustive-deps
  const podeAgir = ['Em Trânsito', 'Pronto para Sair'].includes(String(frete.status));
  const selos = selosDaRetirada(retirada, op, agoraMs);
  // sem OP lida (o frete é de uma OS, ou a leitura falhou) não há a quem ligar a retirada: nada é oferecido
  if (!retirada && !podeAgir) return null;
  if (!retirada && !op && !lidas.erro) return null;
  const retirou = !!retirada?.retirada_em;
  const alvo: AlvoDaRetirada = { opl_id: String(retirada?.opl_id ?? op?.id ?? ''), frete_id: String(frete.id) };
  const fretePequeno = paraFreteDaRetirada(frete);

  const cancelar = async () => {
    if (!retirada || cancelando) return;
    const motivo = await pedirTexto('Por que cancelar o registro desta retirada?\n\nO registro sai da vista (fica guardado no histórico) e dá para registrar de novo.');
    if (motivo == null) return;
    setCancelando(true);
    const r = await cancelarRetirada(retirada.id, motivo);
    setCancelando(false);
    if (!r.ok) { mostrarAviso(r.erro, 'erro'); if (r.reler) aoMudar(); return; }
    mostrarAviso('Registro da retirada cancelado.', 'ok');
    aoMudar();
  };

  return (
    <div className="acn-ret-frete" data-teste="retirada-do-frete">
      <ParteVn titulo="Retirada da carga"><div className="acn-pcp-caixa">
      {lidas.erro && <Faixa tom="atencao">Não foi possível ler as retiradas: {lidas.erro}. Isso não quer dizer que ninguém tenha combinado ou registrado: atualize o quadro.</Faixa>}
      {!lidas.erro && !retirada && <p className="acn-ajuda">Ninguém combinou nem registrou a retirada desta carga. "Em trânsito" quer dizer que a transportadora foi escolhida; registre aqui quando a carga sair de fato.</p>}
      {selos.length > 0 && <div className="acn-selos">{selos.map(x => <Selo key={x.chave} familia={x.familia} ponto={false} title={x.dica}>{x.texto}</Selo>)}</div>}
      {retirada && (
        <dl className="acn-ret-dados">
          {retirada.combinada_para && <><dt>Combinada para</dt><dd>{dataHoraBR(retirada.combinada_para)}</dd></>}
          {retirada.quem_retira && <><dt>Quem retira</dt><dd>{retirada.quem_retira}</dd></>}
          {retirada.volumes_embalados != null && <><dt>Volumes embalados</dt><dd>{retirada.volumes_embalados}</dd></>}
          {retirou && <><dt>Retirada em</dt><dd>{dataHoraBR(retirada.retirada_em)}</dd><dt>Retirou</dt><dd>{retirada.retirou_nome}</dd></>}
          {retirou && retirada.volumes_conferidos != null && <><dt>Volumes conferidos</dt><dd>{retirada.volumes_conferidos}</dd></>}
          {retirou && retirada.observacao && <><dt>Observação</dt><dd>{retirada.observacao}</dd></>}
        </dl>
      )}
      <div className="acn-acoes-linha quebra">
        {!retirou && podeAgir && <Botao pequeno variante="primario" icone={mdiTruckCheckOutline} disabled={!!lidas.erro} onClick={() => setJanela('registrar')}>Carga retirada</Botao>}
        {!retirou && podeAgir && <Botao pequeno icone={mdiCalendarClock} disabled={!!lidas.erro} onClick={() => setJanela('combinar')}>{retirada?.combinada_para ? 'Mudar a coleta combinada' : 'Combinar a coleta'}</Botao>}
        {retirada && <Botao pequeno variante="perigo-sec" icone={mdiCancel} disabled={cancelando} onClick={() => { void cancelar(); }}>Cancelar o registro</Botao>}
      </div>
      </div></ParteVn>
      {janela === 'combinar' && (
        <JanelaDaCombinacao titulo={`Coleta do frete — ${frete.descricao}`} alvo={alvo} onClose={() => setJanela(null)} aoGravar={aoMudar}
          inicial={{ combinada_para: instanteParaCampo(retirada?.combinada_para), quem_retira: retirada?.quem_retira ?? String(frete.transportadora ?? ''), volumes_embalados: volumesSugeridos(retirada, fretePequeno) }} />
      )}
      {janela === 'registrar' && (
        <JanelaDoRegistro titulo={`Carga retirada — ${frete.descricao}`} alvo={{ id: retirada?.id ?? null, ...alvo }} opl={{ id: alvo.opl_id, opl: String(retirada?.opl ?? op?.opl ?? '') }} usuario={usuario} onClose={() => setJanela(null)} aoGravar={aoMudar}
          inicial={{ retirou_nome: retirada?.quem_retira ?? '', volumes_conferidos: volumesSugeridos(retirada, fretePequeno) }} />
      )}
    </div>
  );
}

// ═══ A VISÃO "RETIRADAS" ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
/** Lista (com a carga ao lado) ou Tabela, lembrada neste navegador (25/12/2026). A tela dos fretes pergunta para saber se a página rola. */
const VISOES_DAS_RETIRADAS = [{ id: 'lista', rotulo: 'Lista' }, { id: 'tabela', rotulo: 'Tabela' }];
export function visaoDasRetiradas(): string { try { return localStorage.getItem('acn_retiradas_visao') === 'tabela' ? 'tabela' : 'lista'; } catch { return 'lista'; } }
const guardarVisaoDasRetiradas = (v: string): void => { try { localStorage.setItem('acn_retiradas_visao', v); } catch { /* sem armazenamento: abre na lista */ } };
const TOM_DO_SELO: Record<string, TomVn> = { erro: 'ruim', atencao: 'atencao', info: 'info', ok: 'bom' };

/** A chave da carga na Lista: a de `montarLinhas` muda quando o registro nasce ou é cancelado, e o detalhe aberto ficaria com o dado velho. O frete, quando há, não muda. */
const chaveDaCarga = (l: LinhaDaRetirada): string => { const frete = l.retirada?.frete_id ?? l.frete?.id; return frete ? `frete:${frete}` : l.chave; };

type JanelaAberta = { tipo: 'combinar' | 'registrar'; linha: LinhaDaRetirada };

export function RetiradasDaLogistica({ fretes, lidas, carregando, busca, usuario, aoRecarregar, aoAbrirFrete, aoTrocarVisao }: {
  aoTrocarVisao: () => void; fretes: FreteLog[]; lidas: RetiradasLidas; carregando: boolean; busca: string; usuario: UsuarioLogado | null; aoRecarregar: () => void; aoAbrirFrete: (f: FreteLog) => void;
}) {
  const [filtro, setFiltro] = useFiltroNoEndereco({ tela: 'logistica', chave: 'retirada', padrao: 'aguardando', aba: 'fretes', validar: v => FILTROS_DAS_RETIRADAS_VALIDOS.includes(v) });
  const [janela, setJanela] = useState<JanelaAberta | null>(null);
  const [escolhida, setEscolhida] = useState<string | null>(null);   // a carga aberta ao lado, na Lista
  const emLista = visaoDasRetiradas() === 'lista';
  const agoraMs = useMemo(() => Date.now(), [lidas, fretes]);   // eslint-disable-line react-hooks/exhaustive-deps
  const linhas = useMemo(() => montarLinhas({ retiradas: lidas.retiradas, ops: lidas.ops, fretes: fretes.map(paraFreteDaRetirada), agoraMs }), [lidas, fretes, agoraMs]);
  const buscadas = useMemo(() => linhas.filter(l => combinaComABusca(l, busca)), [linhas, busca]);
  const contagem = useMemo(() => contarPorFiltro(buscadas), [buscadas]);
  const visiveis = useMemo(() => ordenarLinhas(buscadas.filter(l => passaNoFiltro(l, filtro as FiltroDasRetiradas))), [buscadas, filtro]);
  const resumo = useMemo(() => resumoDasRetiradas(linhas), [linhas]);
  const freteDe = (l: LinhaDaRetirada): FreteLog | null => (l.frete ? fretes.find(f => String(f.id) === l.frete!.id) ?? null : null);

  const alvoDe = (l: LinhaDaRetirada): AlvoDaRetirada => ({ opl_id: String(l.retirada?.opl_id ?? l.op?.id ?? ''), frete_id: l.retirada?.frete_id ?? l.frete?.id ?? null, remessa_id: l.retirada?.remessa_id ?? null });
  const podeAgirNaLinha = (l: LinhaDaRetirada): boolean => !!alvoDe(l).opl_id;

  const cancelar = async (l: LinhaDaRetirada) => {
    if (!l.retirada) return;
    const motivo = await pedirTexto(`Por que cancelar o registro da retirada da OP ${l.opl}?\n\nO registro sai da vista (fica guardado no histórico) e dá para registrar de novo.`);
    if (motivo == null) return;
    const r = await cancelarRetirada(l.retirada.id, motivo);
    if (!r.ok) { mostrarAviso(r.erro, 'erro'); if (r.reler) aoRecarregar(); return; }
    mostrarAviso('Registro da retirada cancelado.', 'ok');
    if (!l.retirada.frete_id) setEscolhida(null);   // o FOB cancelado sai da leitura: não há mais o que mostrar ao lado
    aoRecarregar();
  };

  const menuDe = (l: LinhaDaRetirada): ItemMenu[] => [
    { rotulo: 'Registrar a carga retirada', icone: mdiTruckCheckOutline, oculto: l.situacao === 'retirada', desativado: !podeAgirNaLinha(l), onClick: () => setJanela({ tipo: 'registrar', linha: l }) },
    { rotulo: l.retirada?.combinada_para ? 'Mudar a coleta combinada' : 'Combinar a coleta', icone: mdiCalendarClock, oculto: l.situacao === 'retirada', desativado: !podeAgirNaLinha(l), onClick: () => setJanela({ tipo: 'combinar', linha: l }) },
    { rotulo: 'Abrir o frete', icone: mdiOpenInNew, oculto: !freteDe(l), onClick: () => { const f = freteDe(l); if (f) aoAbrirFrete(f); } },
    { rotulo: 'Cancelar o registro', icone: mdiCancel, perigo: true, oculto: !l.retirada, onClick: () => { void cancelar(l); } },
  ];

  const selosDe = (l: LinhaDaRetirada) => (l.origem === 'registro' ? selosDaRetirada(l.retirada, l.op, agoraMs)
    : [{ chave: 'sem-registro', texto: 'Em trânsito, retirada não registrada', familia: 'atencao' as const, dica: 'O frete foi fechado com a transportadora, mas ninguém registrou que a carga saiu.' }]);
  const volumesDe = (l: LinhaDaRetirada) => {
    const r = l.retirada;
    return r?.retirada_em && r.volumes_conferidos != null ? `${r.volumes_conferidos}${r.volumes_embalados != null && r.volumes_embalados !== r.volumes_conferidos ? ` de ${r.volumes_embalados}` : ''}`
      : r?.volumes_embalados ?? l.frete?.quantidade_volumes ?? '—';
  };
  const botaoDaRetirada = (l: LinhaDaRetirada, pequeno: boolean) => l.situacao !== 'retirada' && (
    <Botao pequeno={pequeno} variante="primario" icone={mdiTruckCheckOutline} disabled={!podeAgirNaLinha(l)} title={podeAgirNaLinha(l) ? undefined : 'Este frete não é de uma OP: a retirada só se registra para OPs.'} onClick={() => setJanela({ tipo: 'registrar', linha: l })}>Carga retirada</Botao>
  );
  const seloDoTipo = (l: LinhaDaRetirada) => <Selo familia={l.tipo === 'FOB' ? 'marca' : 'info'} ponto={false} title={l.tipo === 'FOB' ? 'O cliente retira a carga (frete por conta dele).' : 'A transportadora da empresa coleta a carga.'}>{l.tipo === 'FOB' ? 'FOB · o cliente retira' : 'CIF · transportadora'}</Selo>;
  const cidadeDe = (l: LinhaDaRetirada) => [l.op?.destino_cidade, l.op?.destino_uf].filter(Boolean).join('/');
  const vazio = (
    <div className="acn-empty" data-teste="retiradas-vazio">
      {linhas.length === 0
        ? 'Nenhuma retirada registrada ainda. A OP FOB aparece aqui assim que é embalada; o frete da transportadora, quando alguém combina a coleta ou registra a carga retirada.'
        : 'Nenhuma carga com este filtro.'}
    </div>
  );

  const linhaDaLista = (l: LinhaDaRetirada) => {
    const principal = [...selosDe(l)].sort((x, y) => Number(y.familia === 'erro') - Number(x.familia === 'erro'))[0];
    const quando = l.retirada?.retirada_em ? `retirada em ${dataHoraBR(l.retirada.retirada_em)}` : l.retirada?.combinada_para ? `coleta ${dataHoraBR(l.retirada.combinada_para)}` : 'coleta não combinada';
    return <ItemVn codigo={l.opl || l.frete?.descricao || '—'} selo={principal && <SeloVn tom={TOM_DO_SELO[principal.familia] ?? 'neutro'} title={principal.dica}>{principal.texto}</SeloVn>} titulo={l.cliente || undefined}
      sub={[l.tipo, quando, l.retirada?.retirou_nome || l.retirada?.quem_retira || l.frete?.transportadora].filter(Boolean).join(' · ')} />;
  };
  const detalhe = (daLista: LinhaDaRetirada) => {
    const l = linhas.find(x => chaveDaCarga(x) === chaveDaCarga(daLista)) ?? daLista;   // a última leitura, mesmo do que o filtro passou a esconder
    const r = l.retirada;
    return (
      <div data-teste="detalhe-da-retirada" data-retirada={l.chave} data-situacao={l.situacao}>
        <TituloVn selos={seloDoTipo(l)} sub={[l.cliente, cidadeDe(l)].filter(Boolean).join(' · ') || undefined}>{l.opl || l.frete?.descricao || '—'}</TituloVn>
        <DadosVn dados={[
          { rotulo: 'Coleta combinada para', valor: r?.combinada_para ? dataHoraBR(r.combinada_para) : '—' },
          { rotulo: r?.retirou_nome ? 'Retirou' : 'Quem retira', valor: r?.retirou_nome || r?.quem_retira || '—' },
          ...(r?.retirada_em ? [{ rotulo: 'Retirada em', valor: dataHoraBR(r.retirada_em) }] : []),
          { rotulo: 'Volumes', valor: volumesDe(l) },
          ...(l.frete?.transportadora ? [{ rotulo: 'Transportadora', valor: l.frete.transportadora }] : []),
        ]} />
        <AcoesVn fim={<MenuAcoes itens={menuDe(l)} rotulo="Mais ações da retirada" />}>{botaoDaRetirada(l, false)}</AcoesVn>
        {selosDe(l).length > 0 && <ParteVn titulo="Situação"><ul className="acn-fre-situacao">{selosDe(l).map(x => <li key={x.chave}><SeloVn tom={TOM_DO_SELO[x.familia] ?? 'neutro'}>{x.texto}</SeloVn>{x.dica && <span>{x.dica}</span>}</li>)}</ul></ParteVn>}
        {r?.observacao && <ParteVn titulo="Observação"><p className="acn-pcp-caixa">{r.observacao}</p></ParteVn>}
      </div>
    );
  };

  const temFaixas = !!lidas.erro || !!lidas.erroOps || resumo.atrasadas > 0;
  return (
    <div className="acn-ret" data-teste="retiradas" data-visao={emLista ? 'lista' : 'tabela'}>
      {temFaixas && <div className="acn-ret-faixas">
      {lidas.erro && (
        <Faixa tom="erro" acao={<Botao pequeno onClick={aoRecarregar}>Tentar de novo</Botao>}>
          Não foi possível ler as retiradas: {lidas.erro}. Isso não quer dizer que nenhuma carga esteja aguardando retirada.
        </Faixa>
      )}
      {!lidas.erro && lidas.erroOps && (
        <Faixa tom="atencao" acao={<Botao pequeno onClick={aoRecarregar}>Tentar de novo</Botao>}>
          Não foi possível ler as OPs: {lidas.erroOps}. O cliente não aparece e o aviso "Retirada sem NF" não foi conferido.
        </Faixa>
      )}
      {!lidas.erro && resumo.atrasadas > 0 && (
        <div data-teste="retiradas-atrasadas"><Faixa tom="erro" acao={filtro !== 'aguardando' ? <Botao pequeno onClick={() => setFiltro('aguardando')}>Ver quais</Botao> : undefined}>
          <strong>{resumo.atrasadas} carga{resumo.atrasadas === 1 ? '' : 's'} com a coleta combinada já vencida.</strong> Ninguém registrou que saiu: confirme com quem ia retirar e use "Carga retirada", ou combine outro dia.
        </Faixa></div>
      )}
      </div>}
      <div className="acn-fre-filtros acn-ret-barra" data-aberta={emLista && escolhida ? '' : undefined}>
        <Chips rotulo="Filtrar retiradas" ativo={filtro} onChange={id => setFiltro(id || 'aguardando')}
          itens={FILTROS_DAS_RETIRADAS.map(x => ({ id: x.id, rotulo: x.rotulo, titulo: x.dica, contagem: lidas.erro ? undefined : contagem[x.id] }))} />
        <VisaoVn rotulo="Como mostrar as retiradas" ativo={emLista ? 'lista' : 'tabela'} onChange={v => { guardarVisaoDasRetiradas(v); aoTrocarVisao(); }} itens={VISOES_DAS_RETIRADAS} />
      </div>
      {carregando && <div className="acn-empty">Lendo as retiradas…</div>}
      {!carregando && emLista && (
        <ListaDetalhe<LinhaDaRetirada> itens={visiveis} chave={chaveDaCarga} escolhido={escolhida} onEscolher={setEscolhida} rotulo="lista de retiradas" linha={linhaDaLista} detalhe={detalhe}
          avisoFora={lidas.erro ? null : undefined} aviso={visiveis.length ? undefined : lidas.erro ? <div className="acn-empty">Não foi possível ler: veja o aviso no alto.</div> : vazio}
          semEscolha="Escolha uma carga da lista para ver a coleta combinada e registrar a retirada." />
      )}
      {!carregando && !emLista && !lidas.erro && visiveis.length === 0 && vazio}
      {!carregando && !emLista && visiveis.length > 0 && (
        <div className="acn-rolagem">
          <table className="acn-tabela acn-densa acn-ret-lista">
            <thead><tr><th>Carga</th><th>Cliente</th><th>Coleta</th><th>Quem retira</th><th>Volumes</th><th>Situação</th><th>Ações</th></tr></thead>
            <tbody>
              {visiveis.map(l => {
                const selos = selosDe(l);
                const critico = selos.some(s => s.familia === 'erro');
                const r = l.retirada;
                return (
                  <tr key={l.chave} data-retirada={l.chave} data-situacao={l.situacao} className={critico ? 'acn-linha-alerta' : undefined}>
                    <td>
                      <strong>{l.opl || '—'}</strong>
                      <div className="acn-sub-info">{seloDoTipo(l)}</div>
                    </td>
                    <td className="acn-texto-longo">
                      {l.cliente || '—'}
                      {cidadeDe(l) && <div className="acn-sub-info">{cidadeDe(l)}</div>}
                      {l.frete?.transportadora && <div className="acn-sub-info">{l.frete.transportadora}</div>}
                    </td>
                    <td>{r?.combinada_para ? dataHoraBR(r.combinada_para) : <span className="acn-fraco">—</span>}</td>
                    <td className="acn-texto-longo">
                      {r?.retirou_nome ? <><strong>{r.retirou_nome}</strong><div className="acn-sub-info">retirou em {dataHoraBR(r.retirada_em)}</div></> : (r?.quem_retira || <span className="acn-fraco">—</span>)}
                    </td>
                    <td className="acn-num">{volumesDe(l)}</td>
                    <td>{selos.length > 0 && <div className="acn-selos">{selos.map(s => <Selo key={s.chave} familia={s.familia} ponto={false} title={s.dica}>{s.texto}</Selo>)}</div>}</td>
                    <td>
                      <div className="acn-acoes-linha quebra">
                        {botaoDaRetirada(l, true)}
                        <MenuAcoes itens={menuDe(l)} rotulo="Mais ações da retirada" />
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {janela?.tipo === 'combinar' && (
        <JanelaDaCombinacao titulo={`Coleta — OP ${janela.linha.opl}`} alvo={alvoDe(janela.linha)} onClose={() => setJanela(null)} aoGravar={aoRecarregar}
          inicial={{
            combinada_para: instanteParaCampo(janela.linha.retirada?.combinada_para), quem_retira: janela.linha.retirada?.quem_retira ?? String(janela.linha.frete?.transportadora ?? ''),
            volumes_embalados: volumesSugeridos(janela.linha.retirada, janela.linha.frete),
          }} />
      )}
      {janela?.tipo === 'registrar' && (
        <JanelaDoRegistro titulo={`Carga retirada — OP ${janela.linha.opl}`} alvo={{ id: janela.linha.retirada?.id ?? null, ...alvoDe(janela.linha) }} opl={{ id: alvoDe(janela.linha).opl_id, opl: janela.linha.opl }} usuario={usuario}
          onClose={() => setJanela(null)} aoGravar={aoRecarregar}
          inicial={{ retirou_nome: janela.linha.retirada?.quem_retira ?? '', volumes_conferidos: volumesSugeridos(janela.linha.retirada, janela.linha.frete) }} />
      )}
    </div>
  );
}
