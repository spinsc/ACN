// A conta a receber aberta: o que é, quanto falta e o que se faz com ela. É a mesma ficha ao lado da lista e dentro da janela (Tabela).
// Saiu do ContasAReceberTela.tsx em 26/12/2026 (visual novo, etapa 20): as ações, as condições e as gravações são as mesmas; só a ordem mudou (números e próximo passo em cima).
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  mdiCashCheck, mdiCalendarCheck, mdiBankOutline, mdiCancel, mdiUndo, mdiClockOutline, mdiPencil, mdiClipboardCheckOutline, mdiStamper, mdiPaperclip,
} from '@mdi/js';
import { Botao, Faixa, Selo, type Tom } from './Interface';
import { fraseDoMesFechado, type NoFechamento } from './FechamentoDoFinanceiro';
import { pedirTexto } from './Feedback';
import { LinkDeArquivo } from './ArquivoPrivadoTela';
import { rotuloDaEmpresa } from './Empresas';
import {
  aberta, dataBR, erroDoMotivo, etapasNoOrgao, formatarDoc, formatarReais, reservadaNoBordero, saldoEmCentavos, seloDaConta, textoDaMedia, textoDaNota, textoDoOnde,
  type Baixa, type ContaReceber, type MediaDoCliente, type PrazoDoCliente,
} from './ContasAReceber';
import { lerReceberDoBanco, type PedidoDoReceber } from './ContasAReceberDados';
import { contaDoPreco, mesBR } from './Locacao';
import { conferirCobranca } from './LocacaoDados';
import { abrirComoLink } from './EnderecoDoNavegador';
import { podeAbrirLocacao } from './utils/permissoes';
import {
  JanelaDaEtapa, JanelaDoComprovante, JanelaDoOnde, JanelaDoPrazo, JanelaDoRecebimento, JanelaDoValor, JanelaDoVencimento, quando, reais, useGravacao, type PropsDaAcao,
} from './ContasAReceberJanelas';
import { Janela, type ContasDoReceber } from './JanelaDoReceber';
import { DadosVn, ParteVn, TituloVn } from './VisualNovo';
import type { UsuarioLogado } from './UsuarioLogado';

type Passo = 'receber' | 'vencimento' | 'valor' | 'onde' | 'prazo' | 'aceite' | 'liquidacao' | null;

export function FichaDaConta({ t, noFechado, hoje, contas, prazos, medias, apelidos, currentUser, emJanela, leitura, parada, onClose, onMudou, onRecusaDepoisDeSair, onAbrirBordero }: {
  t: ContaReceber; noFechado: NoFechamento | null; hoje: string; contas: ContasDoReceber; prazos: PrazoDoCliente[]; medias: MediaDoCliente[]; apelidos: Record<string, string>; currentUser: UsuarioLogado;
  /** dentro da janela (Tabela); sem isto, ao lado da lista */
  emJanela?: boolean;
  /** a leitura da lista: a cada nova, a ficha aberta também relê os recebimentos e o histórico */
  leitura: unknown;
  /** relendo, ou a última leitura falhou: o que está à vista pode ser o de antes, então não se grava por cima */
  parada?: boolean;
  /** o banco recusou e a pessoa já tinha trocado de conta: a tela diz, porque a ficha não está mais à vista */
  onRecusaDepoisDeSair: (texto: string) => void;
  onClose: () => void; onMudou: (texto: string, tom?: Tom) => void; onAbrirBordero: (id: string) => void;
}) {
  const [detalhe, setDetalhe] = useState<{ t: ContaReceber | null; erro: string } | null>(null);
  const [passo, setPasso] = useState<Passo>(null);
  const [anexarEm, setAnexarEm] = useState<Baixa | null>(null);
  const [erro, setErro] = useState('');
  const naTela = useRef(true);
  useEffect(() => { naTela.current = true; return () => { naTela.current = false; }; }, []);
  const g = useGravacao(currentUser, recusa => { if (!naTela.current) onRecusaDepoisDeSair(`${t.numero}: ${recusa}`); });
  const limparErro = g.setErro;
  const vez = useRef(0);
  const ler = useCallback(async () => {
    const minha = ++vez.current;
    setDetalhe(null);
    const r = await lerReceberDoBanco([t.id]);
    if (minha !== vez.current) return;   // só vale a última leitura pedida
    const achada = r.lido?.titulos[0] ?? null;
    setDetalhe({ t: achada, erro: r.erro || (r.lido && !achada ? 'a conta não foi encontrada' : '') });
  }, [t.id]);
  useEffect(() => { setErro(''); limparErro(''); void ler(); }, [ler, leitura]);   // eslint-disable-line react-hooks/exhaustive-deps
  const baixas = detalhe?.t?.baixas ?? [];
  const historico = detalhe?.t?.historico ?? [];
  const acao: PropsDaAcao = { t, hoje, currentUser, onClose: () => setPasso(null), onReler: () => { setPasso(null); onMudou('', 'info'); }, onGravou: texto => { setPasso(null); onMudou(texto); } };
  const comMotivo = async (pedido: PedidoDoReceber, pergunta: string, feito: string) => {
    const motivo = await pedirTexto(pergunta);
    if (motivo == null) return;
    const e = erroDoMotivo(String(motivo));
    if (e) { setErro(e); return; }
    setErro('');
    const r = await g.gravar({ ...pedido, id: t.id, atualizado_em: t.atualizado_em, motivo: String(motivo).trim() }, t);
    if (r) onMudou(feito);
  };
  const temDinheiro = t.recebido > 0 || t.retido > 0 || t.desconto > 0 || t.onde === 'antecipado';
  const reservada = reservadaNoBordero(t);
  const prazoDoCliente = prazos.find(p => p.documento === t.cliente_doc) ?? null;
  const media = medias.find(m => m.documento === t.cliente_doc) ?? null;
  const abrirPasso = (p: Passo) => { setErro(''); setPasso(p); };
  const [conferindo, setConferindo] = useState(false);
  const parado = g.ocupado || conferindo || !!parada;
  const cobranca = t.locacao ?? null;
  // o registro mudou depois da cobrança e a conta está certa assim
  const deixarAssim = async () => {
    if (!cobranca) return;
    setErro(''); setConferindo(true);
    const r = await conferirCobranca(cobranca.id, cobranca.valor_de_hoje);
    setConferindo(false);
    if (r.erro) { setErro(r.erro); return; }
    onMudou(`${t.numero}: conferida.`);
  };
  const selo = seloDaConta(t, hoje);
  const selos = <><Selo familia={selo.familia} ponto={false}>{selo.texto}</Selo>{t.orgao ? <Selo familia="info" ponto={false}>Órgão público</Selo> : null}{t.valor_a_confirmar ? <Selo familia="atencao" ponto={false}>Valor a confirmar</Selo> : null}</>;
  const sub = `${t.cliente_nome}${t.cliente_doc ? ` · ${formatarDoc(t.cliente_doc)}` : ''}`;
  const corpo = (
    <div className="acn-fin-corpo acn-cap-ficha">
      {t.nota_cancelada_com_recebimento && <Faixa tom="erro">A nota desta conta foi cancelada na Fazenda, mas há dinheiro recebido ou antecipado. Confira e resolva.</Faixa>}
      {noFechado && <Faixa tom={noFechado.chegouDepois && t.situacao !== 'cancelado' ? 'erro' : 'info'}>{fraseDoMesFechado(noFechado, 'receber')}</Faixa>}
      {t.xml_guardado && aberta(t) && <Faixa tom="atencao">O XML desta nota já está guardado e o sistema não criou outra conta. Se o valor ou as parcelas forem outros, cancele esta conta e use <strong>Conferir com as notas</strong>.</Faixa>}
      {reservada && <Faixa tom="atencao" acao={<Botao pequeno onClick={() => onAbrirBordero(t.bordero_id!)}>Abrir o {t.bordero}</Botao>}>Esta conta está no borderô <strong>{t.bordero}</strong>, ainda não creditado: para receber, cancelar, mudar o valor ou o lugar, tire-a do borderô antes.</Faixa>}
      {(erro || g.erro) && <Faixa tom="erro" acao={g.reler ? <Botao pequeno onClick={() => onMudou('', 'info')}>Ler de novo</Botao> : undefined}>{erro || g.erro}</Faixa>}
      {t.cancelado_motivo && <Faixa tom="info">Cancelada: {t.cancelado_motivo}</Faixa>}
      {cobranca?.conferir && <Faixa tom="erro" acao={<Botao pequeno disabled={parado} onClick={deixarAssim}>Está certa, deixar assim</Botao>}>O registro da locação mudou depois desta cobrança: hoje daria {reais(cobranca.valor_de_hoje || 0)} (a conta está em {reais(t.valor)}). Corrija o valor, cancele a conta ou marque que está certa.</Faixa>}
      <DadosVn dados={[
        { rotulo: 'Falta receber', valor: formatarReais(saldoEmCentavos(t)) },
        { rotulo: 'Vencimento', valor: t.vencimento ? dataBR(t.vencimento) : 'sem data', tom: aberta(t) && !t.antes_do_inicio && t.onde !== 'antecipado' && (!t.vencimento || t.vencimento <= hoje) ? 'ruim' : undefined },
        { rotulo: 'Empresa', valor: rotuloDaEmpresa(t.empresa) },
      ]} />

      {aberta(t) && <div className="acn-vn-acoes" data-acoes-da-conta="1">
        <Botao variante="primario" icone={mdiCashCheck} disabled={reservada || parado} onClick={() => abrirPasso('receber')}>Registrar recebimento</Botao>
        <Botao variante={t.vencimento_a_confirmar ? 'primario' : 'secundario'} icone={mdiCalendarCheck} disabled={parado} onClick={() => abrirPasso('vencimento')}>{t.vencimento_a_confirmar ? 'Confirmar o vencimento' : 'Mudar o vencimento'}</Botao>
        {(t.valor_a_confirmar || t.origem === 'manual' || t.origem === 'locacao') && <Botao variante={t.valor_a_confirmar ? 'primario' : 'secundario'} icone={mdiPencil} disabled={reservada || parado} onClick={() => abrirPasso('valor')}>{t.valor_a_confirmar ? 'Confirmar o valor' : 'Corrigir o valor'}</Botao>}
        <Botao icone={mdiBankOutline} disabled={reservada || parado} onClick={() => abrirPasso('onde')}>Onde está…</Botao>
        {t.cliente_doc && <Botao icone={mdiClockOutline} disabled={parado} onClick={() => abrirPasso('prazo')}>Prazo do cliente…</Botao>}
        <Botao icone={mdiCancel} disabled={parado || temDinheiro || reservada} title={temDinheiro ? 'Com dinheiro recebido ou antecipado não se cancela' : undefined}
          onClick={() => comMotivo({ acao: 'cancelar' }, 'Por que cancelar esta conta?', `${t.numero} cancelada.`)}>Cancelar a conta</Botao>
      </div>}
      {t.situacao === 'cancelado' && t.cancelado_origem === 'pessoa' && <div className="acn-vn-acoes"><Botao icone={mdiUndo} disabled={parado} onClick={() => comMotivo({ acao: 'reabrir' }, 'Por que reabrir esta conta?', `${t.numero} reaberta.`)}>Reabrir</Botao></div>}

      {(t.orgao || t.aceite_dia) && (
        <div className="acn-quadro" data-no-orgao="1">
          <div className="acn-quadro-titulo">No órgão</div>
          <ol className="acn-crc-etapas">
            {etapasNoOrgao(t, baixas).map(e => (
              <li key={e.rotulo} className={e.dia ? 'feita' : undefined} data-etapa={e.rotulo}><span>{e.rotulo}</span><strong>{e.dia ? dataBR(e.dia) : '—'}</strong>{e.dias != null && <span className="acn-fraco">{e.dias} dia(s) depois</span>}</li>
            ))}
          </ol>
          {media && <div className="acn-fraco">Este cliente, em média: {textoDaMedia(media)}.</div>}
          {t.situacao !== 'cancelado' && <div className="acn-vn-acoes">
            <Botao variante={t.aceite_dia ? 'secundario' : 'primario'} icone={mdiClipboardCheckOutline} disabled={parado} onClick={() => abrirPasso('aceite')}>{t.aceite_dia ? 'Mudar o aceite' : 'Anotar o aceite'}</Botao>
            {t.aceite_dia && <Botao icone={mdiStamper} disabled={parado} onClick={() => abrirPasso('liquidacao')}>{t.liquidacao_dia ? 'Mudar a liquidação' : 'Anotar a liquidação'}</Botao>}
            {t.liquidacao_dia
              ? <Botao icone={mdiUndo} disabled={parado} onClick={() => comMotivo({ acao: 'liquidacao', dia: '' }, 'Por que desfazer a liquidação?', `${t.numero}: liquidação desfeita.`)}>Desfazer a liquidação</Botao>
              : t.aceite_dia && <Botao icone={mdiUndo} disabled={parado} onClick={() => comMotivo({ acao: 'aceite', dia: '' }, 'Por que desfazer o aceite?', `${t.numero}: aceite desfeito.`)}>Desfazer o aceite</Botao>}
          </div>}
        </div>
      )}

      <ParteVn titulo="O que se recebe">
        <dl className="acn-fcad-dados acn-pcp-caixa">
          <div><dt>Cliente</dt><dd><strong>{t.cliente_nome}</strong>{t.cliente_doc ? ` · ${formatarDoc(t.cliente_doc)}` : ''}{t.entre_empresas ? ' · entre as empresas do grupo' : ''}</dd></div>
          <div><dt>{t.origem === 'locacao' ? 'Origem' : 'Nota'}</dt><dd>{textoDaNota(t)}{t.emissao_dia ? ` · ${t.origem === 'locacao' ? 'lançada' : 'emitida'} em ${dataBR(t.emissao_dia)}` : ''}</dd></div>
          <div><dt>Valor</dt><dd>{reais(t.valor)}</dd></div>
          <div><dt>Onde está</dt><dd>{textoDoOnde(t, apelidos)}{t.onde === 'antecipado' ? ` · ${dataBR(t.antecipado_em)}: caiu ${reais(t.antecipacao_liquido || 0)}, taxa ${reais(t.antecipacao_taxa || 0)}` : ''}</dd></div>
          {t.bordero && !reservada && t.onde === 'antecipado' && <div><dt>Borderô</dt><dd><button type="button" className="acn-cap-link" onClick={() => onAbrirBordero(t.bordero_id!)}>{t.bordero}</button></dd></div>}
          {t.descricao && t.origem !== 'locacao' && <div><dt>Descrição</dt><dd>{t.descricao}</dd></div>}
        </dl>
      </ParteVn>

      {t.origem === 'locacao' && <ParteVn titulo="Cobrança da locação">
        {!cobranca ? <div className="acn-ajuda">O detalhe da cobrança não foi lido. Atualize a tela.</div>
          : <dl className="acn-fcad-dados acn-pcp-caixa" data-teste="cobranca-da-locacao">
            <div><dt>Contrato</dt><dd><strong>{cobranca.contrato}</strong> · {mesBR(cobranca.competencia)}{podeAbrirLocacao(currentUser) && <> · <button type="button" className="acn-cap-link" onClick={() => abrirComoLink(`#/telecom/locacao?contrato=${cobranca.contrato_id}`)}>Abrir o contrato</button></>}</dd></div>
            <div><dt>Conta feita</dt><dd>{cobranca.detalhe.precos.map((p, i) => <div key={i}>{contaDoPreco(p, cobranca.detalhe.dias_no_mes)}{cobranca.detalhe.precos.length > 1 ? ` (${dataBR(p.de)} a ${dataBR(p.ate)})` : ''}</div>)}</dd></div>
            <div><dt>Rádios</dt><dd>{cobranca.detalhe.radios.length ? cobranca.detalhe.radios.map(r => <div key={r.serie}>{r.serie} · {r.modelo} · {r.dias} dia(s), {dataBR(r.de)} a {dataBR(r.ate)}</div>) : 'nenhum com o cliente no mês'}</dd></div>
          </dl>}
      </ParteVn>}

      <ParteVn titulo="Recebimentos">
        {!detalhe ? <div className="acn-ajuda">Lendo…</div>
          : detalhe.erro ? <Faixa tom="atencao" acao={<Botao pequeno onClick={ler}>Tentar de novo</Botao>}>Não foi possível ler os recebimentos ({detalhe.erro}).</Faixa>
            : !baixas.length ? <div className="acn-ajuda">Nenhum recebimento.</div>
              : <ul className="acn-cap-historico">{baixas.map(b => (
                <li key={b.id} data-baixa="1">
                  <span className={b.estornada_em ? 'acn-fraco' : undefined}><strong>{dataBR(b.dia)}</strong> · entrou {reais(b.recebido)}{b.retido ? ` · retido ${reais(b.retido)}` : ''}{b.desconto ? ` · desconto ${reais(b.desconto)}` : ''}{b.juros ? ` · juros ${reais(b.juros)}` : ''} · {apelidos[b.conta_id] || 'banco'} · {b.por || '—'}{b.observacao ? ` · ${b.observacao}` : ''}</span>
                  {b.comprovante ? <span><LinkDeArquivo valor={b.comprovante} nome={b.comprovante_nome || 'comprovante'}>{b.comprovante_nome || 'comprovante'}</LinkDeArquivo></span>
                    : !b.estornada_em && t.situacao !== 'cancelado' && <span><Botao pequeno icone={mdiPaperclip} disabled={parado} onClick={() => { setErro(''); setAnexarEm(b); }}>Anexar comprovante</Botao></span>}
                  {b.estornada_em ? <span className="acn-fraco">Estornado: {b.estorno_motivo}</span>
                    : t.situacao !== 'cancelado' && <span><Botao pequeno icone={mdiUndo} disabled={parado} onClick={() => comMotivo({ acao: 'estornar', baixa_id: b.id }, 'Por que estornar este recebimento?', `${t.numero}: recebimento estornado.`)}>Estornar</Botao></span>}
                </li>
              ))}</ul>}
      </ParteVn>

      <ParteVn titulo="Histórico">
        {!detalhe ? <div className="acn-ajuda">Lendo o histórico…</div>
          : detalhe.erro ? <div className="acn-ajuda">O histórico não foi lido.</div>
            : !historico.length ? <div className="acn-ajuda">Sem registros.</div>
              : <ul className="acn-cap-historico">{[...historico].reverse().map((h, i) => <li key={i}><span className="acn-fraco">{quando(h.em)} · {h.por}</span><span>{h.texto}</span></li>)}</ul>}
      </ParteVn>
    </div>
  );
  return (
    <>
      {emJanela
        ? <Janela titulo={`${t.numero} — ${t.cliente_nome}`} selos={selos} onClose={onClose} larga rodape={<Botao onClick={onClose}>Fechar</Botao>}>{corpo}</Janela>
        : <><TituloVn selos={selos} sub={sub}>{t.numero}</TituloVn>{corpo}</>}
      {passo === 'receber' && <JanelaDoRecebimento {...acao} contas={contas} />}
      {passo === 'vencimento' && <JanelaDoVencimento {...acao} />}
      {passo === 'valor' && <JanelaDoValor {...acao} />}
      {passo === 'onde' && <JanelaDoOnde {...acao} contas={contas} />}
      {passo === 'prazo' && <JanelaDoPrazo inicial={{ documento: t.cliente_doc || '', cliente_nome: t.cliente_nome, prazo: prazoDoCliente, orgao: t.orgao }} currentUser={currentUser}
        onClose={() => setPasso(null)} onGravou={texto => { setPasso(null); onMudou(texto); }} />}
      {(passo === 'aceite' || passo === 'liquidacao') && <JanelaDaEtapa {...acao} tipo={passo} prazo={prazoDoCliente} />}
      {anexarEm && <JanelaDoComprovante {...acao} baixa={anexarEm} onClose={() => setAnexarEm(null)} onReler={() => { setAnexarEm(null); onMudou('', 'info'); }} onGravou={texto => { setAnexarEm(null); onMudou(texto); }} />}
    </>
  );
}
