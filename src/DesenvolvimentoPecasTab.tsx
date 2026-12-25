// ─────────────────────────────────────────────────────────────────────────────
// DesenvolvimentoPecasTab — sub-aba "Desenvolvimento" da Engenharia
// Controle de peças em desenvolvimento por etapas (Concepção → Entrega).
// Demandas podem ser lançadas automaticamente (ao iniciar uma tarefa de
// Engenharia marcando "Precisa de Desenvolvimento") ou manualmente aqui.
//
// D0 (19/10/2026, PLANO_DESENVOLVIMENTO_ENGENHARIA.md): a aba passou para o guia visual (Interface.tsx, Feedback.tsx, classes
// .acn-dev-*, sem `style` solto) e ganhou a etapa 7.x de achados — o comportamento das 8 etapas é o mesmo de antes; o que mudou é que
// nada falha em silêncio: toda gravação confere a resposta do banco, leitura recusada não parece "lista vazia" e duas pessoas na
// mesma demanda não passam mais uma por cima da outra (cada gravação relê a demanda antes de mexer).
// ─────────────────────────────────────────────────────────────────────────────
import React, { useState, useEffect, useRef, Suspense, lazy } from 'react';
import { bancoDesenvolvimento as supabase } from './banco';
import { enviarArquivoPrivado } from './ArquivoPrivado';   // 26/11/2026 (plano do bucket privado, B2)
import { LinkDeArquivo, GrupoDeArquivos } from './ArquivoPrivadoTela';   // 26/11/2026 (plano do bucket privado, B2)
import { explicarErroDeEnvio } from './ErroDeArquivo';
import { nomeSeguroDeArquivo, contentTypeUpload } from './FormatosArquivo';
import { lerPaginado } from './LerPaginado';
import { combinaBusca } from './SearchUtils';
import { ColaboradorSelect } from './ColaboradorSelect';
import { DEPTOS } from './RhDepartamentos';
import Linkify from './Linkify';
import MencaoTextarea, { salvarMencoes } from './MencaoTextarea';
import Icone from './Icone';
import { confirmar } from './Feedback';
import { marcarBlocoGravado, podeDescartarJanela, podeSairDoDetalhe } from './JanelaFecharFora';
import { Botao, Chips, Faixa, ItemDeLista } from './Interface';
import { BarraVn, BuscaVn, PassosVn, SeloVn, TituloVn, VisaoVn } from './VisualNovo';
import { ItemVn, ListaDetalhe } from './VisualNovoLista';
import { JanelaVn } from './VisualNovoJanela';
import './desenvolvimento.css';
import PedidoDoPcp from './PedidoDesenvolvimentoPcp';
import { modeloGuiado, TIPOS_DEV, rotuloDoTipoDev, mesmoNome, ehGerenteDev } from './DesenvolvimentoModelo';
import { ResumoDoProjeto } from './DesenvolvimentoFormularios';
import { PainelDeMudancas } from './DesenvolvimentoMudancas';
import { GarantiasDoProjeto } from './GarantiaProjeto';
import { CaixaDeEspera } from './DesenvolvimentoEspera';
import { PainelDaEngenharia, SelosDeAlerta, TabelaDeCustos, passaNoAlerta } from './DesenvolvimentoPainel';
import { alertasDaDemanda } from './DesenvolvimentoModelo';
import { hojeISO } from './Interface';
import { PainelGuiado, FaixaDeTipo, RessalvasAbertas, HistoricoDaDemanda, MenuDaDemanda } from './DesenvolvimentoPorta';
import { useRegistroNoEndereco, lerPorCodigo, copiarLinkDoRegistroComAviso } from './RegistroNoEndereco';   // 26/11/2026 (Fase 6 do plano de endereços): a demanda aberta em janela tem endereço próprio
import { mdiLink, mdiOpenInNew, mdiPlus, mdiPaperclip, mdiContentSaveOutline, mdiPlay, mdiCheck, mdiNoteEditOutline, mdiRefresh, mdiAccountWrenchOutline } from '@mdi/js';
import { useFiltroNoEndereco } from './FiltroNoEndereco';   // 03/12/2026: a visão (Quadro ou Lista) mora no endereço (#/engenharia?visao=lista)
import { QuadroDeDesenvolvimento } from './DesenvolvimentoQuadroTela';
import { avisoDeSolta, COLUNAS_DEV, colunaDaDemanda, estaCancelada, estaFinalizada, pedeAcao, selosDoCartao } from './DesenvolvimentoQuadro';
import type { ColunaDev } from './DesenvolvimentoQuadro';
import type { DemandaDev } from './DesenvolvimentoDominio';
import type { UsuarioLogado } from './UsuarioLogado';
import type { Livre } from './LivreTipos';
// Serviços de terceiros (T2, 23/11/2026): a janela de pedir o serviço, ligada ao projeto (corte e dobra com o desenho anexado, pintura, o que o projeto pedir); importação preguiçosa que não divide o pacote (ver o comentário do AcnTabShared)
const SolicitarServicoDeTerceiro = lazy(() => import('./TerceirosSolicitar').then(m => ({ default: m.SolicitarServicoDeTerceiro })));

export const ETAPAS_DEV = [
  'Concepção', 'Criação', 'Desenvolvimento', 'Prototipagem',
  'Validação', 'Produção', 'Acabamento', 'Entrega',
];

export function etapasIniciais() {
  return ETAPAS_DEV.map(nome => ({
    nome, status: 'pendente', // pendente | em_andamento | concluida
    responsavel: '', data_prevista: '',
    data_inicio: null as string | null, data_conclusao: null as string | null,
    observacoes: [] as { texto: string; usuario: string; hora: string }[],
  }));
}

// Chamado pelo EngenhariaTab quando "Precisa de Desenvolvimento" é marcado
// ao iniciar a análise de uma OP/OS. Devolve { error } do banco: quem chama precisa avisar se a demanda não nasceu.
export async function criarDemandaDesenvolvimento({ opl, descricao, currentUser }: Livre) {
  return supabase.from('engenharia_desenvolvimento').insert([{
    opl_id: opl?.id || null,
    numero_opl: opl?.opl || null,
    cliente_nome: opl?.cliente_nome || null,
    titulo: opl ? `Desenvolvimento — ${opl.opl}` : 'Nova demanda de desenvolvimento',
    descricao: descricao || null,
    etapas: etapasIniciais(),
    origem: 'automatico',
    criado_por: currentUser?.email,
    criado_por_nome: currentUser?.nome,
    // D1 (19/10/2026): a análise não sabe o tipo; a demanda nasce "a definir" e a Engenharia escolhe o tipo antes de iniciar a Concepção. Solicitante = quem iniciou a análise.
    tipo_desenvolvimento: 'a_definir',
    solicitante_nome: currentUser?.nome || null,
    solicitante_email: currentUser?.email || null,
    historico: [{ em: new Date().toISOString(), por: currentUser?.nome || '', tipo: 'criada', etapa: null, texto: 'Criada ao iniciar a análise da OP' }],
  }]);
}

type PropsDaDemanda = { demanda: DemandaDev; onAtualizado: () => void; currentUser: UsuarioLogado };
const tituloDaDemanda = (d: DemandaDev) => (d.numero_opl ? 'OP ' + d.numero_opl + ' — ' : '') + d.titulo;

function fmtDt(d: string) { return d ? new Date(d + 'T00:00:00').toLocaleDateString('pt-BR') : '—'; }
function fmtDtHr(d: string) { return d ? new Date(d).toLocaleString('pt-BR') : '—'; }

const classeEtapa = (status: string) => status === 'concluida' ? 'ok' : status === 'em_andamento' ? 'andamento' : 'pendente';

// 03/12/2026: `estaFinalizada` (o pedido do PCP fecha pelos itens, não pelas 8 etapas) e `estaCancelada` (D1: a cancelada sai de "Em andamento" e de "Concluídas" e ganha o próprio filtro; a pausada
// continua em andamento, com o selo) agora vêm de DesenvolvimentoQuadro.ts: a Lista e o Quadro usam a MESMA conta.

// Relê UMA coluna da demanda logo antes de gravar. As etapas e os anexos moram dentro do registro; gravar a partir da cópia que está na tela
// apagaria o que outra pessoa acabou de lançar na mesma demanda.
async function lerColunaFresca(id: string, coluna: string) {
  const { data, error } = await supabase.from('engenharia_desenvolvimento').select(coluna).eq('id', id).maybeSingle();
  if (error) return { erro: error.message };
  if (!data) return { erro: 'a demanda não existe mais' };
  return { valor: (data as Livre)[coluna] };
}

// ─── Anexos inline (armazenados no próprio registro, coluna `anexos`) ────────
function AnexosDev({ demanda, onAtualizado }: Omit<PropsDaDemanda, 'currentUser'>) {
  const [uploading, setUploading] = useState(false);
  const ref = useRef<HTMLInputElement>(null);
  const trava = useRef(false);
  const anexos = demanda.anexos || [];

  const upload = async (files: FileList) => {
    if (trava.current) return;
    trava.current = true;
    setUploading(true);
    try {
      const enviados: Livre[] = [];
      const falhas: string[] = [];   // 16/10/2026: o envio que falhava era ignorado, o arquivo só não aparecia na lista
      for (let i = 0; i < files.length; i++) {
        const f = files[i];
        // 19/10/2026: nome seguro do armazenamento (acento e símbolo derrubavam o envio); o nome original vai à parte, para a lista
        const path = `desenvolvimento/${demanda.id}/${Date.now()}_${i}_${nomeSeguroDeArquivo(f.name)}`;
        // bucket privado (plano do bucket privado, B2, 26/11/2026): o banco guarda "privado:<caminho>"
        const { valor: valorPriv, erro: error } = await enviarArquivoPrivado(path, f, contentTypeUpload(f));
        if (error || !valorPriv) { falhas.push(`${f.name}: ${explicarErroDeEnvio(error, f)}`); continue; }
        enviados.push({ nome: f.name, url: valorPriv });
      }
      if (enviados.length) {
        const fresco = await lerColunaFresca(demanda.id, 'anexos');
        if (fresco.erro) {
          falhas.push(`os arquivos subiram, mas não foi possível gravar na demanda (${fresco.erro})`);
        } else {
          const { error: erroGrava } = await supabase.from('engenharia_desenvolvimento')
            .update({ anexos: [...(fresco.valor || []), ...enviados], atualizado_em: new Date().toISOString() }).eq('id', demanda.id);
          if (erroGrava) falhas.push(`os arquivos subiram, mas não foi possível gravar na demanda (${erroGrava.message})`);
        }
      }
      if (ref.current) ref.current.value = '';
      if (falhas.length) alert('Não foi possível anexar estes arquivos:\n\n' + falhas.join('\n'));
      onAtualizado();
    } finally {
      trava.current = false;
      setUploading(false);
    }
  };

  return (
    <div className="acn-dev-anexos">
      {anexos.length === 0 && <span className="acn-ajuda">Nenhum anexo ainda.</span>}
      {anexos.length > 0 && (
        <GrupoDeArquivos zip="Anexos do desenvolvimento">
        <div className="acn-dev-anexos-lista">
          {anexos.map((a: Livre, i: number) => (
            a.url
              ? <LinkDeArquivo nome={a.nome} key={i} valor={a.url} className="acn-dev-anexo"><Icone path={mdiPaperclip} size={13} /> {a.nome}</LinkDeArquivo>
              : <span key={i} className="acn-dev-anexo sem-link"><Icone path={mdiPaperclip} size={13} /> {a.nome}</span>
          ))}
        </div>
        </GrupoDeArquivos>
      )}
      <input ref={ref} type="file" multiple hidden
        onChange={e => { if (e.target.files?.length) upload(e.target.files); }} />
      <div>
        <Botao pequeno icone={mdiPaperclip} disabled={uploading} onClick={() => ref.current?.click()}>
          {uploading ? 'Enviando…' : 'Anexar arquivo'}
        </Botao>
      </div>
    </div>
  );
}

// ─── Área livre (texto/links/anotações, com botão salvar) ────────────────────
// 12/11/2026 (pedido do usuário): dá para marcar pessoas com @Nome na área livre; ao salvar, quem foi marcado recebe o aviso na caixa de
// Menções e o clique leva à demanda (contexto 'desenvolvimento'; a aba lê o `__acnDeepLink` e rola até o cartão).
function AreaLivreDev({ demanda, onAtualizado, currentUser }: PropsDaDemanda) {
  const [texto, setTexto] = useState(demanda.area_livre || '');
  const [salvando, setSalvando] = useState(false);
  const alterado = texto !== (demanda.area_livre || '');
  const bloco = useRef<HTMLDivElement>(null);
  // a mesma demanda pode estar ao lado da Lista e na janela: o texto salvo numa aparece na outra, se ali ninguém mexeu nele
  const salvo = useRef(demanda.area_livre || '');
  useEffect(() => {
    const novo = demanda.area_livre || '', antes = salvo.current;
    salvo.current = novo;
    setTexto((t: string) => (t === antes ? novo : t));
  }, [demanda.area_livre]);

  const salvar = async () => {
    if (salvando) return;
    setSalvando(true);
    const { error } = await supabase.from('engenharia_desenvolvimento').update({ area_livre: texto, atualizado_em: new Date().toISOString() }).eq('id', demanda.id);
    setSalvando(false);
    // o texto continua na caixa quando a gravação falha: não pode parecer que salvou
    if (error) { alert(`Não foi possível salvar a área livre: ${error.message}`); return; }
    // a área livre já está salva; o aviso de quem foi marcado vem depois (a falha dele só vai ao console, como nas outras telas)
    await salvarMencoes({ texto, mencionanteId: String(currentUser?.id || ''), mencionanteNome: currentUser?.nome || currentUser?.email || 'Usuário',
      contexto: 'desenvolvimento', contextoId: String(demanda.id), contextoDescricao: 'Desenvolvimento: ' + (demanda.titulo || demanda.numero_opl || 'demanda'),
      campo: 'area_livre', abaDestino: 'engenharia' });
    marcarBlocoGravado(bloco.current);
    onAtualizado();
  };

  return (
    <div className="acn-dev-livre" ref={bloco}>
      <MencaoTextarea rows={3} ariaLabel="Área livre"
        placeholder="Área livre — anotações, links, referências... use @Nome para marcar alguém"
        value={texto} onChange={setTexto} />
      {alterado && (
        <div>
          <Botao variante="primario" pequeno icone={mdiContentSaveOutline} disabled={salvando} onClick={salvar}>
            {salvando ? 'Salvando…' : 'Salvar área livre'}
          </Botao>
        </div>
      )}
    </div>
  );
}

// ─── Painel de uma etapa (expandido quando é a etapa ativa) ──────────────────
function PainelEtapa({ demanda, etapa, idx, onAtualizado, currentUser }: Livre) {
  const [responsavel, setResponsavel] = useState(etapa.responsavel || currentUser?.nome || '');
  const [dataPrevista, setDataPrevista] = useState(etapa.data_prevista || '');
  const [obsTexto, setObsTexto] = useState('');
  const [salvando, setSalvando] = useState(false);
  const trava = useRef(false);   // clique duplo em "Iniciar"/"Concluir" gravava duas vezes

  // `mutar` recebe a etapa como está AGORA no banco; se devolver um texto, não há o que gravar (outra pessoa já fez) e o texto vai ao usuário.
  // Devolve true quando gravou.
  const atualizarEtapas = async (mutar: (e: Livre) => string | void) => {
    if (trava.current) return false;
    trava.current = true;
    setSalvando(true);
    try {
      const fresco = await lerColunaFresca(demanda.id, 'etapas');
      if (fresco.erro) { alert(`Não foi possível ler a demanda antes de gravar (${fresco.erro}). Nada foi alterado.`); return false; }
      const lista = fresco.valor || [];
      if (!lista[idx] || lista[idx].nome !== etapa.nome) {
        alert('Não foi possível gravar: as etapas desta demanda mudaram. A tela foi atualizada.');
        onAtualizado();
        return false;
      }
      const copia = { ...lista[idx] };
      const motivo = mutar(copia);
      if (motivo) { alert(motivo); onAtualizado(); return false; }
      const etapas = lista.map((e: unknown, i: number) => (i === idx ? copia : e));
      const { error } = await supabase.from('engenharia_desenvolvimento').update({ etapas, atualizado_em: new Date().toISOString() }).eq('id', demanda.id);
      if (error) { alert(`Não foi possível gravar a etapa: ${error.message}`); return false; }
      onAtualizado();
      return true;
    } finally {
      trava.current = false;
      setSalvando(false);
    }
  };

  const iniciar = () => {
    if (!responsavel.trim()) { alert('Informe o responsável.'); return; }
    atualizarEtapas(e => {
      if (e.status !== 'pendente') return 'Esta etapa já foi iniciada por outra pessoa. A tela foi atualizada.';
      e.status = 'em_andamento';
      e.responsavel = responsavel.trim();
      e.data_prevista = dataPrevista || null;
      e.data_inicio = new Date().toISOString();
    });
  };

  const addObs = async () => {
    if (!obsTexto.trim()) return;
    const texto = obsTexto.trim();
    const gravou = await atualizarEtapas(e => {
      e.observacoes = [...(e.observacoes || []), { texto, usuario: currentUser?.nome || '', hora: new Date().toISOString() }];
    });
    if (gravou) setObsTexto('');   // a observação digitada não some se a gravação falhar
  };

  const concluir = async () => {
    if (!await confirmar(`Concluir etapa "${etapa.nome}"?`)) return;
    atualizarEtapas(e => {
      if (e.status === 'concluida') return 'Esta etapa já foi concluída por outra pessoa. A tela foi atualizada.';
      if (e.status !== 'em_andamento') return 'Não foi possível concluir: a etapa não está em andamento.';
      e.status = 'concluida';
      e.data_conclusao = new Date().toISOString();
    });
  };

  return (
    <div className="acn-dev-painel">
      <div className={'acn-dev-painel-tit ' + classeEtapa(etapa.status)}>
        Etapa: {etapa.nome}
      </div>

      {etapa.status === 'pendente' && (
        <div className="acn-dev-painel-corpo">
          <div className="acn-dev-campos">
            <div className="acn-dev-campo-resp">
              <label className="acn-label">Responsável *</label>
              <ColaboradorSelect departamentos={DEPTOS.engenharia} value={responsavel} onChange={setResponsavel} incluirUsuariosDaAba="engenharia" placeholder="Selecione o responsável" />
            </div>
            <div className="acn-dev-campo-data">
              <label className="acn-label">Data prevista</label>
              <input type="date" className="acn-input" value={dataPrevista} onChange={e => setDataPrevista(e.target.value)} />
            </div>
          </div>
          <div>
            <Botao variante="primario" icone={mdiPlay} disabled={salvando} onClick={iniciar}>Iniciar etapa</Botao>
          </div>
        </div>
      )}

      {etapa.status === 'em_andamento' && (
        <div className="acn-dev-painel-corpo">
          <div className="acn-ajuda">
            Responsável: <strong>{etapa.responsavel || '—'}</strong>
            {etapa.data_prevista && <> · Previsão: <strong>{fmtDt(etapa.data_prevista)}</strong></>}
            {etapa.data_inicio && <> · Iniciado em {fmtDtHr(etapa.data_inicio)}</>}
          </div>

          {(etapa.observacoes || []).length > 0 && (
            <div className="acn-dev-obs-lista">
              {etapa.observacoes.map((o: Livre, i: number) => (
                <div key={i} className="acn-dev-obs">
                  <span className="acn-ajuda">{fmtDtHr(o.hora)} · {o.usuario}</span>
                  <div>{o.texto}</div>
                </div>
              ))}
            </div>
          )}

          <textarea className="acn-input" rows={2} aria-label="Nova observação"
            placeholder="Nova observação / nota desta etapa..."
            value={obsTexto} onChange={e => setObsTexto(e.target.value)} />
          <div className="acn-dev-acoes">
            <Botao icone={mdiNoteEditOutline} disabled={salvando || !obsTexto.trim()} onClick={addObs}>Salvar observação</Botao>
            <Botao variante="primario" icone={mdiCheck} disabled={salvando} onClick={concluir}>Concluir etapa</Botao>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Serviço de terceiro ligado ao projeto ────────────────────────────────────
// Serviços de terceiros (T2, 23/11/2026): corte e dobra, pintura e o que mais o projeto pedir, feitos por quem é de fora. Qualquer pessoa pede (decidido em 22/11/2026); demanda cancelada
// não recebe serviço novo; o desenho vai como anexo do pedido. Vale para os dois formatos de cartão (o pedido do PCP e o de etapas), por isso é uma peça só, com a própria janela.
function ServicoDeTerceiroDoProjeto({ demanda, currentUser }: Omit<PropsDaDemanda, 'onAtualizado'>) {
  const [pedindo, setPedindo] = useState(false);
  if (estaCancelada(demanda)) return null;
  return (
    <div className="acn-pdp-bloco">
      <div className="acn-pdp-rotulo">Serviço de terceiro</div>
      <div className="acn-ajuda">Corte e dobra, pintura e outros serviços feitos por quem é de fora, ligados a este projeto. Anexe o desenho no próprio pedido.</div>
      <div><Botao variante="secundario" pequeno icone={mdiAccountWrenchOutline} onClick={() => setPedindo(true)}>Solicitar serviço de terceiro</Botao></div>
      {pedindo && (
        <Suspense fallback={null}>
          <SolicitarServicoDeTerceiro currentUser={currentUser} onClose={() => setPedindo(false)} aoPedido={() => setPedindo(false)}
            preset={{ ligacao: { tipo: 'projeto', id: String(demanda.id), descricao: `${demanda.numero_opl ? 'OP ' + demanda.numero_opl + ' — ' : ''}${demanda.titulo || 'Projeto'}` }, bloquearLigacao: true }} />
        </Suspense>
      )}
    </div>
  );
}

// ─── A demanda inteira: ao lado da Lista (com o nome em cima) ou dentro da janela (que já diz o nome) ───────
type PropsDoCorpo = PropsDaDemanda & { /** ao lado da lista: o botão que abre a janela com endereço próprio */ aoAbrirJanela?: () => void };
function CabecaDaDemanda({ demanda, selos, menu, aoAbrirJanela }: { demanda: DemandaDev; selos: React.ReactNode; menu?: React.ReactNode; aoAbrirJanela?: () => void }) {
  if (!aoAbrirJanela) return <div className="acn-dev-selos">{selos}{menu}</div>;
  return (
    <TituloVn selos={selos}
      acoes={<><Botao pequeno icone={mdiOpenInNew} title="Abrir a demanda numa janela, com endereço próprio para copiar o link" onClick={aoAbrirJanela}>Abrir em janela</Botao>{menu}</>}>{tituloDaDemanda(demanda)}</TituloVn>
  );
}

function DemandaDevCard({ demanda, onAtualizado: reler, currentUser, aoAbrirJanela }: PropsDoCorpo) {
  // cada parte da demanda grava sozinha: depois da releitura, o que gravou deixa de contar como "não salvo", e o que está digitado em outra parte continua contando
  const corpo = useRef<HTMLDivElement>(null), gravou = useRef(false);
  const onAtualizado = () => { gravou.current = true; reler(); };
  useEffect(() => { if (gravou.current) { gravou.current = false; marcarBlocoGravado(corpo.current, false); } }, [demanda]);
  // 18d (13/10/2026): o pedido que o PCP faz à Engenharia tem os itens como lista de verdade (PedidoDesenvolvimentoPcp.tsx, que fecha o pedido quando
  // todos estão entregues ou cancelados); as 8 etapas não aparecem para ele — dois andamentos para a mesma coisa só confundiriam
  if (demanda.origem === 'pcp') {
    return (
      <div className="acn-dev-corpo" data-teste="corpo-da-demanda" ref={corpo}>
        <CabecaDaDemanda demanda={demanda} aoAbrirJanela={aoAbrirJanela} selos={demanda.concluida ? <SeloVn tom="bom">Concluída</SeloVn> : <SeloVn tom="atencao">Aguardando a Engenharia</SeloVn>} />
        {demanda.cliente_nome && <div className="acn-ajuda"><strong>Cliente:</strong> {demanda.cliente_nome}</div>}
        <PedidoDoPcp demanda={demanda} onAtualizado={onAtualizado} currentUser={currentUser} />
        <div className="acn-pdp-bloco">
          <div className="acn-pdp-rotulo">Anexos</div>
          <AnexosDev demanda={demanda} onAtualizado={onAtualizado} />
        </div>
        <ServicoDeTerceiroDoProjeto demanda={demanda} currentUser={currentUser} />
        <div className="acn-pdp-bloco">
          <div className="acn-pdp-rotulo">Área Livre</div>
          <AreaLivreDev demanda={demanda} onAtualizado={onAtualizado} currentUser={currentUser} />
        </div>
      </div>
    );
  }
  return <DemandaComEtapas corpo={corpo} demanda={demanda} onAtualizado={onAtualizado} currentUser={currentUser} aoAbrirJanela={aoAbrirJanela} />;
}

// o motivo da última pausa/cancelamento, para a faixa da demanda
function ultimoMotivo(demanda: Livre, tipo: string) {
  const e = [...(demanda.historico || [])].reverse().find((x) => x.tipo === tipo);
  return e?.texto ? `Motivo: ${e.texto}.` : '';
}

// (separado do cartão para os ganchos do React ficarem sempre na mesma ordem: o pedido do PCP sai antes, em DemandaDevCard)
function DemandaComEtapas({ demanda, onAtualizado, currentUser, aoAbrirJanela, corpo }: PropsDoCorpo & { corpo: React.RefObject<HTMLDivElement | null> }) {
  const etapas = demanda.etapas || [];
  const concluidas = etapas.filter((e: Livre) => e.status === 'concluida').length;
  const pct = etapas.length ? Math.round((concluidas / etapas.length) * 100) : 0;
  const idxAtiva = etapas.findIndex((e: Livre) => e.status !== 'concluida');
  const finalizada = idxAtiva === -1;
  const guiada = modeloGuiado(demanda);
  const aDefinir = demanda.tipo_desenvolvimento === 'a_definir';
  const situacao = demanda.situacao || 'ativa';
  const [editandoTipo, setEditandoTipo] = useState(false);
  // trocar o tipo: livre até a Concepção ser aprovada; depois, só Admin ou gerente (a regra também está no modelo)
  const podeTrocarTipo = guiada && situacao !== 'cancelada' && (!etapas[0]?.porta?.concluida_em || ehGerenteDev(currentUser));

  return (
    <div className="acn-dev-corpo" data-teste="corpo-da-demanda" ref={corpo}>
        <CabecaDaDemanda demanda={demanda} aoAbrirJanela={aoAbrirJanela}
          selos={<>
            {situacao === 'pausada' && <SeloVn tom="atencao">Pausada</SeloVn>}
            {situacao === 'cancelada' && <SeloVn>Cancelada</SeloVn>}
            {finalizada ? <SeloVn tom="bom">Concluída</SeloVn> : <SeloVn tom="info">{concluidas}/{etapas.length} etapas · {pct}% concluído</SeloVn>}
            {guiada && <SeloVn title="Tipo de desenvolvimento: decide o que é obrigatório em cada etapa">{rotuloDoTipoDev(demanda.tipo_desenvolvimento!)}</SeloVn>}
            {demanda.origem === 'automatico' && <SeloVn title="Criada sozinha quando a Engenharia marcou “Precisa de Desenvolvimento”">Automática</SeloVn>}
          </>}
          menu={<MenuDaDemanda demanda={demanda} currentUser={currentUser} onAtualizado={onAtualizado} guiada={guiada} onAlterarTipo={() => setEditandoTipo(true)} />} />
        <SelosDeAlerta al={alertasDaDemanda(demanda, currentUser, hojeISO(), Date.now())} />
        {(demanda.cliente_nome || demanda.descricao) && (
          <div className="acn-dev-info">
            {demanda.cliente_nome && <div><strong>Cliente:</strong> {demanda.cliente_nome}</div>}
            {demanda.descricao && <div><Linkify text={demanda.descricao} /></div>}
          </div>
        )}

        {/* As etapas: a de agora em destaque; a que espera a decisão da porta diz isso no nome */}
        <PassosVn atual={finalizada ? etapas.length : idxAtiva} dicas={etapas.map((e: { nome: string; status: string }) => `${e.nome}: ${e.status === 'concluida' ? 'Concluída' : e.status === 'em_andamento' ? 'Em andamento' : 'Pendente'}`)} etapas={etapas.map((e: Livre) => e.nome + (e.porta?.pedida_em && e.status !== 'concluida' ? ' (aguarda decisão)' : ''))} />

        {situacao === 'pausada' && <Faixa tom="atencao">Demanda pausada: nada avança até um gerente retomar. {ultimoMotivo(demanda, 'pausou')}</Faixa>}
        {situacao === 'cancelada' && <Faixa tom="info">Demanda cancelada. {ultimoMotivo(demanda, 'cancelou')} Nada foi apagado; um gerente pode reabrir.</Faixa>}

        {(aDefinir || editandoTipo) && situacao !== 'cancelada' && (
          <FaixaDeTipo demanda={demanda} currentUser={currentUser} onAtualizado={onAtualizado} onFechar={editandoTipo ? () => setEditandoTipo(false) : null} />
        )}
        {!guiada && !aDefinir && !finalizada && situacao === 'ativa' && (
          <FaixaDeTipo antiga demanda={demanda} currentUser={currentUser} onAtualizado={onAtualizado} />
        )}
        {podeTrocarTipo && !editandoTipo && <div><Botao variante="discreto" pequeno onClick={() => setEditandoTipo(true)}>Alterar o tipo</Botao></div>}

        {guiada && <RessalvasAbertas demanda={demanda} currentUser={currentUser} onAtualizado={onAtualizado} />}
        {guiada && <ResumoDoProjeto demanda={demanda} />}
        {guiada && <PainelDeMudancas demanda={demanda} currentUser={currentUser} onAtualizado={onAtualizado} />}
        {guiada && <GarantiasDoProjeto demanda={demanda} currentUser={currentUser} />}
        {/* 28/10/2026: o desenvolvimento que só começa quando chega material de uma compra da OP (aviso e trava de início) */}
        {(guiada || aDefinir) && !finalizada && situacao !== 'cancelada' && <CaixaDeEspera demanda={demanda} currentUser={currentUser} onAtualizado={onAtualizado} />}

        {!finalizada && !aDefinir && (
          // key: ao concluir uma etapa o painel da próxima é outro — sem isso ele herdava o responsável, a data e a observação digitada da anterior
          guiada
            ? <PainelGuiado key={etapas[idxAtiva].nome} demanda={demanda} etapa={etapas[idxAtiva]} idx={idxAtiva} onAtualizado={onAtualizado} currentUser={currentUser} />
            : <PainelEtapa key={etapas[idxAtiva].nome} demanda={demanda} etapa={etapas[idxAtiva]} idx={idxAtiva} onAtualizado={onAtualizado} currentUser={currentUser} />
        )}

        <div className="acn-pdp-bloco">
          <div className="acn-pdp-rotulo">Anexos</div>
          <AnexosDev demanda={demanda} onAtualizado={onAtualizado} />
        </div>

        <ServicoDeTerceiroDoProjeto demanda={demanda} currentUser={currentUser} />

        <div className="acn-pdp-bloco">
          <div className="acn-pdp-rotulo">Área Livre</div>
          <AreaLivreDev demanda={demanda} onAtualizado={onAtualizado} currentUser={currentUser} />
        </div>

        <HistoricoDaDemanda demanda={demanda} />
    </div>
  );
}

// ─── Modal de criação manual ──────────────────────────────────────────────────
function ModalNovaDemanda({ onClose, onCriado, currentUser }: { onClose: () => void; onCriado: () => void; currentUser: UsuarioLogado }) {
  const [titulo, setTitulo] = useState('');
  const [descricao, setDescricao] = useState('');
  const [opBusca, setOpBusca] = useState('');
  const [opResultados, setOpResultados] = useState<Livre[]>([]);
  const [opSelecionada, setOpSelecionada] = useState<Livre | null>(null);
  const [erroBusca, setErroBusca] = useState('');
  const [tipo, setTipo] = useState('');
  const corpo = useRef<HTMLDivElement>(null);
  const [solicitante, setSolicitante] = useState(currentUser?.nome || '');   // quem pediu (aprova as portas); por padrão, quem está criando
  const [salvando, setSalvando] = useState(false);
  const trava = useRef(false);
  const ultimaBusca = useRef(0);   // a resposta de uma busca antiga não pode sobrescrever a da letra seguinte

  const buscarOps = async (q: string) => {
    setOpBusca(q); setOpSelecionada(null);
    const minha = ++ultimaBusca.current;
    if (!q.trim()) { setOpResultados([]); setErroBusca(''); return; }
    const { data, error } = await supabase.from('oples').select('id,opl,cliente_nome').ilike('opl', `%${q.trim()}%`).limit(8);
    if (minha !== ultimaBusca.current) return;
    if (error) { setOpResultados([]); setErroBusca(error.message); return; }
    setErroBusca('');
    setOpResultados(data || []);
  };

  const criar = async () => {
    if (trava.current) return;
    if (!titulo.trim()) { alert('Informe o título/peça em desenvolvimento.'); return; }
    if (!tipo) { alert('Escolha o tipo de desenvolvimento: ele decide o que é obrigatório em cada etapa.'); return; }
    if (!solicitante.trim()) { alert('Informe o solicitante (quem pediu e aprova as portas).'); return; }
    // digitou um número de OP mas não escolheu na lista: antes a demanda nascia sem vínculo e ninguém percebia
    if (opBusca.trim() && !opSelecionada) {
      if (!await confirmar(`Você digitou "${opBusca.trim()}" mas não escolheu nenhuma OP da lista.\n\nCriar a demanda sem vínculo com OP?`)) return;
    }
    trava.current = true;
    setSalvando(true);
    const { error } = await supabase.from('engenharia_desenvolvimento').insert([{
      opl_id: opSelecionada?.id || null,
      numero_opl: opSelecionada?.opl || null,
      cliente_nome: opSelecionada?.cliente_nome || null,
      titulo: titulo.trim(),
      descricao: descricao.trim() || null,
      etapas: etapasIniciais(),
      origem: 'manual',
      criado_por: currentUser?.email,
      criado_por_nome: currentUser?.nome,
      tipo_desenvolvimento: tipo,
      solicitante_nome: solicitante.trim(),
      solicitante_email: mesmoNome(solicitante, currentUser?.nome) ? (currentUser?.email || null) : null,   // o e-mail só se sabe quando o solicitante é quem está criando
      historico: [{ em: new Date().toISOString(), por: currentUser?.nome || '', tipo: 'criada', etapa: null, texto: `Tipo: ${rotuloDoTipoDev(tipo)}` }],
    }]);
    trava.current = false;
    setSalvando(false);
    if (error) { alert('Não foi possível criar a demanda: ' + error.message); return; }
    onCriado();
  };

  return (
    <JanelaVn tamanho="pequena" nome="Nova demanda de desenvolvimento" titulo="Nova demanda de desenvolvimento" onFechar={async () => { if (await podeDescartarJanela(corpo.current)) onClose(); }}
      rodape={<>
        <Botao variante="primario" disabled={salvando} onClick={criar}>{salvando ? 'Criando…' : 'Criar demanda'}</Botao>
        <Botao onClick={onClose}>Cancelar</Botao>
      </>}>
        <div className="acn-dev-nova" ref={corpo}>
          <div className="form-group">
            <label className="acn-label">Vincular a uma OP/OS (opcional)</label>
            <input className="acn-input" placeholder="Buscar por número da OP..." value={opBusca} onChange={e => buscarOps(e.target.value)} />
            {erroBusca && <div className="acn-ajuda atencao">Não foi possível buscar as OPs ({erroBusca}).</div>}
            {opResultados.length > 0 && (
              <div className="acn-dev-op-lista">
                {opResultados.map(o => (
                  <ItemDeLista key={o.id}
                    onClick={() => { ultimaBusca.current++; setOpSelecionada(o); setOpBusca(o.opl); setOpResultados([]); }}>
                    <strong>{o.opl}</strong> — {o.cliente_nome || '—'}
                  </ItemDeLista>
                ))}
              </div>
            )}
            {opSelecionada && <div className="acn-ajuda" data-acn-familia="ok">Vinculado a {opSelecionada.opl}</div>}
          </div>

          <div className="form-group">
            <label className="acn-label">Título / Peça em desenvolvimento *</label>
            <input className="acn-input" placeholder="Ex: Suporte de fixação da barra sinalizadora" value={titulo} onChange={e => setTitulo(e.target.value)} autoFocus />
          </div>

          <div className="form-group">
            <label className="acn-label">Tipo de desenvolvimento *</label>
            <select className="acn-input" value={tipo} onChange={e => setTipo(e.target.value)} aria-label="Tipo de desenvolvimento">
              <option value="">Escolha o tipo…</option>
              {TIPOS_DEV.map(t => <option key={t.id} value={t.id}>{t.rotulo}</option>)}
            </select>
            <div className="acn-ajuda">{TIPOS_DEV.find(t => t.id === tipo)?.ajuda || 'Decide o que é obrigatório em cada etapa.'}</div>
          </div>

          <div className="form-group">
            <label className="acn-label">Solicitante *</label>
            <ColaboradorSelect value={solicitante} onChange={setSolicitante} placeholder="Quem pediu este desenvolvimento" />
            <div className="acn-ajuda">Quem pediu aprova as portas das etapas, junto com o gerente.</div>
          </div>

          <div className="form-group">
            <label className="acn-label">Descrição</label>
            <textarea className="acn-input" rows={3} placeholder="Detalhes do que precisa ser desenvolvido..." value={descricao} onChange={e => setDescricao(e.target.value)} />
          </div>
        </div>
    </JanelaVn>
  );
}

// ─── Componente principal ─────────────────────────────────────────────────────
export default function DesenvolvimentoPecasTab({ currentUser }: { currentUser: UsuarioLogado }) {
  const [demandas, setDemandas] = useState<DemandaDev[] | null>(null);   // null = ainda não leu; depois da primeira leitura a lista fica na tela enquanto recarrega
  const [erroLista, setErroLista] = useState('');
  const [filtro, setFiltro] = useState<'todas' | 'andamento' | 'concluidas' | 'canceladas'>('todas');
  const [busca, setBusca] = useState('');
  const [alerta, setAlerta] = useState('todos');
  const [modalNova, setModalNova] = useState(false);
  // 03/12/2026 (pedido do usuário): a aba virou quadro (Kanban), uma coluna por etapa; a Lista de sempre continua na outra visão. A visão vai ao endereço (#/engenharia?visao=lista).
  const [visao, setVisao] = useFiltroNoEndereco({ tela: 'engenharia', chave: 'visao', padrao: 'quadro', aba: 'desenvolvimento', validar: v => v === 'quadro' || v === 'lista' });
  const [avisoSolta, setAvisoSolta] = useState('');

  const carregar = async () => {
    try {
      // lê em blocos de 1.000 (o banco corta a consulta nesse número) e com desempate por id
      const linhas = await lerPaginado(() => supabase.from('engenharia_desenvolvimento').select('*').order('criado_em', { ascending: false }).order('id'));
      setErroLista('');
      setDemandas(linhas);
    // any-ok: erro capturado no catch, sem forma fixa (lido por .message)
    } catch (e: any) {
      // leitura recusada não pode parecer "nenhuma demanda cadastrada"
      setErroLista(e?.message || 'falha na leitura');
    }
  };

  useEffect(() => { carregar(); }, []);

  // 26/11/2026 (plano de endereços e rotas, Fase 6): a demanda abre numa JANELA própria, `#/engenharia/projeto/<código>` (escolha do usuário: antes a Menção só rolava até o cartão da lista e a Garantia e a busca
  // geral só preenchiam a busca). O botão "Abrir em janela" do cartão, a Menção da área livre (12/11/2026), o "Abrir o projeto" da Garantia, a busca geral, a data de uma etapa no Calendário, o link colado, o F5, o Voltar
  // e o Avançar abrem a mesma janela. A janela mostra o cartão da lista (que continua igual) e, com a lista lida, acompanha as gravações; a leitura pelo código não espera a lista.
  const [abertaId, setAbertaId] = useState<string | null>(null);
  const [lida, setLida] = useState<DemandaDev | null>(null);
  const [escolhida, setEscolhida] = useState<string | null>(null);   // a demanda ao lado, na Lista
  useRegistroNoEndereco({
    tela: 'engenharia', tipo: 'projeto', rotulo: 'a demanda de desenvolvimento',
    aberto: abertaId,
    ler: (chave) => lerPorCodigo(supabase.from('engenharia_desenvolvimento').select('*').eq('id', chave).maybeSingle()),
    mostrar: (d) => { setLida(d); setAbertaId(String(d.id)); },
    fechar: () => setAbertaId(null),
  });
  useEffect(() => { if (!abertaId) setAvisoSolta(''); }, [abertaId]);   // o aviso do cartão solto vale só para a janela que ele abriu
  const [vezes, setVezes] = useState(0);
  const aberta = abertaId ? ((demandas || []).find((x) => String(x.id) === abertaId) || (lida && String(lida.id) === abertaId ? lida : null)) : null;

  // Soltar um cartão noutra coluna NÃO grava (a etapa tem porta de decisão e entregáveis, que se cumprem na janela da demanda): abre a janela e a faixa diz por que a etapa não muda arrastando.
  const soltarCartao = (d: DemandaDev, coluna: ColunaDev) => {
    const frase = avisoDeSolta(d, coluna);
    if (!frase) return;
    setAvisoSolta(frase);
    setAbertaId(String(d.id));
  };

  const lista = demandas || [];
  const casaBusca = (d: DemandaDev) => combinaBusca([d.titulo, d.descricao, d.numero_opl, d.cliente_nome, d.veiculo_nome], busca);
  const baseBusca = lista.filter(casaBusca);
  const nAndamento = baseBusca.filter(d => !estaCancelada(d) && !estaFinalizada(d)).length;
  const nConcluidas = baseBusca.filter(d => !estaCancelada(d) && estaFinalizada(d)).length;
  const nCanceladas = baseBusca.filter(estaCancelada).length;
  // D6: o alerta (cartões do painel) é um segundo filtro, somado ao da situação; a conta de cada alerta é a de alertasDaDemanda
  const agoraMs = Date.now(), hoje = hojeISO();
  const comAlertas = baseBusca.map(d => ({ d, al: alertasDaDemanda(d, currentUser, hoje, agoraMs) }));
  const filtradas = comAlertas.filter(({ d, al }) => {
    if (!passaNoAlerta(al, alerta)) return false;
    if (filtro === 'andamento') return !estaCancelada(d) && !estaFinalizada(d);
    if (filtro === 'concluidas') return !estaCancelada(d) && estaFinalizada(d);
    if (filtro === 'canceladas') return estaCancelada(d);
    return true;
  }).map(x => x.d);

  const semItens = alerta !== 'todos' ? <>Nenhuma demanda com esse alerta. <Botao pequeno variante="discreto" onClick={() => setAlerta('todos')}>Ver todas</Botao></>
    : busca.trim() ? 'Nenhuma demanda com essa busca.' : `Nenhuma demanda de desenvolvimento ${filtro !== 'todas' ? 'nesse filtro' : 'cadastrada ainda'}.`;
  // o que ficou digitado ao lado da Lista é perguntado antes de abrir a mesma demanda na janela; o detalhe recomeça limpo (`vezes`)
  const abrirDaLista = async (id: string) => { if (await podeSairDoDetalhe()) { setVezes(v => v + 1); setAbertaId(id); } };
  const fecharJanela = () => { setAvisoSolta(''); setAbertaId(null); };
  const alertasDe = (d: DemandaDev) => comAlertas.find(x => x.d === d)?.al ?? alertasDaDemanda(d, currentUser, hoje, agoraMs);

  return (
    <div className="acn-dsv">
      <div className="acn-dsv-topo" data-aberta={visao === 'lista' && escolhida !== null ? '' : undefined}>
        <BarraVn direita={<>
          <VisaoVn rotulo="Visão" ativo={visao} onChange={id => { setVisao(id || 'quadro'); setAvisoSolta(''); }} itens={[{ id: 'quadro', rotulo: 'Quadro' }, { id: 'lista', rotulo: 'Lista' }]} />
          <Botao variante="primario" icone={mdiPlus} onClick={() => setModalNova(true)}>Nova demanda</Botao>
        </>}>
          <BuscaVn className="acn-dev-busca" valor={busca} onChange={setBusca} dica="Buscar por título, OP ou cliente..." aria-label="Buscar demanda" />
          <div className="acn-filtros">
            <Chips rotulo="Situação" ativo={filtro} onChange={id => setFiltro(id as 'todas' | 'andamento' | 'concluidas' | 'canceladas')}
              itens={[
                { id: 'todas', rotulo: 'Todas', contagem: demandas ? baseBusca.length : null },
                { id: 'andamento', rotulo: 'Em andamento', contagem: demandas ? nAndamento : null },
                { id: 'concluidas', rotulo: 'Concluídas', contagem: demandas ? nConcluidas : null },
                { id: 'canceladas', rotulo: 'Canceladas', contagem: demandas ? nCanceladas : null },
              ]} />
            {demandas !== null && alerta !== 'todos' && <span className="acn-ajuda" data-teste="total-filtrado">{filtradas.length} demanda(s) com esse alerta</span>}
          </div>
        </BarraVn>
        {demandas !== null && <PainelDaEngenharia itens={comAlertas.filter(({ d }) => !estaCancelada(d) && !estaFinalizada(d))} alerta={alerta} onAlerta={setAlerta} />}
        {demandas !== null && <TabelaDeCustos itens={comAlertas.filter(({ d }) => !estaCancelada(d))} />}
      </div>

      {erroLista && (
        <div className="acn-dsv-faixas">
          <Faixa tom="erro" acao={<Botao pequeno icone={mdiRefresh} onClick={carregar}>Tentar de novo</Botao>}>
            Não foi possível ler as demandas ({erroLista}). Isso não quer dizer que não existam demandas{demandas ? '; a lista abaixo é a da última leitura que deu certo' : ''}.
          </Faixa>
        </div>
      )}

      {demandas === null ? (!erroLista && <div className="acn-empty">Carregando...</div>)
        : visao === 'quadro' ? (filtradas.length === 0 ? <div className="acn-empty">{semItens}</div> : (
          <QuadroDeDesenvolvimento itens={comAlertas.filter(x => filtradas.includes(x.d))} filtro={filtro} agoraMs={agoraMs}
            aoAbrir={d => { setAvisoSolta(''); setAbertaId(String(d.id)); }} aoSoltar={soltarCartao} />
        )) : (
          <ListaDetalhe itens={filtradas} chave={d => String(d.id)} escolhido={escolhida} onEscolher={setEscolhida} rotulo="lista"
            grupos={COLUNAS_DEV.map(c => ({ id: c.id, rotulo: c.rotulo, fechado: ['concluida', 'cancelada'].includes(c.id) && ['todas', 'andamento'].includes(filtro) && !busca.trim() }))} grupoDe={colunaDaDemanda}
            aviso={filtradas.length === 0 ? <div className="acn-vn-vazio">{semItens}</div> : undefined}
            semEscolha="Escolha uma demanda da lista para ver a etapa, os entregáveis e a decisão."
            linha={d => {
              const selos = selosDoCartao(d, alertasDe(d)), alertaDela = selos.find(s => s.familia === 'erro') ?? selos[0];
              return <ItemVn codigo={tituloDaDemanda(d)} sub={[d.cliente_nome, d.tipo_desenvolvimento && d.tipo_desenvolvimento !== 'a_definir' ? rotuloDoTipoDev(d.tipo_desenvolvimento) : ''].filter(Boolean).join(' · ') || undefined}
                selo={alertaDela && <SeloVn tom={pedeAcao([alertaDela]) ? 'ruim' : alertaDela.familia === 'atencao' ? 'atencao' : alertaDela.familia === 'ok' ? 'bom' : alertaDela.familia === 'info' ? 'info' : 'neutro'} title={selos.length > 1 ? selos.map(s => s.texto).join(' · ') : alertaDela.dica}>{alertaDela.texto}{selos.length > 1 && ` +${selos.length - 1}`}</SeloVn>} />;
            }}
            // a demanda gravada que saiu do filtro: o detalhe mostra a última leitura, nunca a cópia de antes
            detalhe={velha => { const d = lista.find(x => x.id === velha.id) || velha; return (
              <div id={'dev-demanda-' + d.id} key={d.id + '#' + vezes}><DemandaDevCard demanda={d} onAtualizado={carregar} currentUser={currentUser} aoAbrirJanela={() => abrirDaLista(String(d.id))} /></div>
            ); }} />
        )}

      {aberta && (
        <JanelaVn className="acn-dev-jan" nome="Demanda de desenvolvimento" titulo={tituloDaDemanda(aberta)} onFechar={fecharJanela}
          acoes={<Botao variante="discreto" pequeno icone={mdiLink} aria-label="Copiar o link desta demanda" title="Copiar o link desta demanda para colar numa mensagem ou e-mail" onClick={() => copiarLinkDoRegistroComAviso('engenharia', 'projeto', aberta.id, 'da demanda')} />}
          rodape={<Botao onClick={fecharJanela}>Fechar</Botao>}>
          {avisoSolta && <Faixa tom="info" acao={<Botao pequeno variante="discreto" onClick={() => setAvisoSolta('')}>Entendi</Botao>}>{avisoSolta}</Faixa>}
          <DemandaDevCard key={aberta.id} demanda={aberta} onAtualizado={carregar} currentUser={currentUser} />
        </JanelaVn>
      )}

      {modalNova && (
        <ModalNovaDemanda currentUser={currentUser} onClose={() => setModalNova(false)}
          onCriado={() => { setModalNova(false); carregar(); }} />
      )}
    </div>
  );
}
