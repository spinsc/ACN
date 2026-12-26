// ─────────────────────────────────────────────────────────────────────────────
// Telecom › Locação (PLANO_LOCACAO_RADIOS.md, fatia L1, 26/12/2026): contratos de aluguel de rádios e o cadastro dos rádios pela série.
// Contratos em lista e detalhe (quem pede ação primeiro); Rádios em tabela ("onde está este rádio?"). Só grava pelas funções locacao_* (LocacaoDados.ts);
// quem pode gravar e quem vê o preço vêm do banco (`pode_gravar`, `ver_valores`). Leitura que falha é faixa vermelha, nunca "nenhum rádio".
// A cobrança (L3), a troca pelo SAC (L2) e o reajuste (L4) vêm depois.
// ─────────────────────────────────────────────────────────────────────────────
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Botao, Chips, Faixa, Selo, diaBR, type Familia } from './Interface';
import { AcoesVn, BarraVn, BuscaVn, DadosVn, LinhaVn, ParteVn, TituloVn, VisaoVn } from './VisualNovo';
import { ItemVn, ListaDetalhe } from './VisualNovoLista';
import { JanelaVn } from './VisualNovoJanela';
import { useFiltroNoEndereco } from './FiltroNoEndereco';
import { mostrarAviso, pedirTexto } from './Feedback';
import { ClienteAutocomplete } from './ClienteUtils';
import { BuscaCadastro } from './DemandaItens';
import { CampoMoeda } from './CampoMoeda';
import { EscolhaDeEmpresa } from './EscolhaDeEmpresa';
import { OPCOES_DO_FILTRO_DE_EMPRESA, codigoDaEmpresa, filtroDeEmpresaValido, passaNoFiltroDeEmpresa, type FiltroDeEmpresa } from './Empresas';
import {
  ROTULO_DO_CONTRATO, ROTULO_DO_PRECO, ROTULO_DO_RADIO, alertasDoContrato, dinheiroBR, erroDoContrato, erroDoDia, formDoContrato, formVazio, jaCadastradas, lerSeries,
  mesSugerido, normalizarSerie, payloadDoContrato, radiosQuePodemSair, saldoDeAcessorios, situacaoDoContrato, situacaoDoRadio,
  type ContratoLocacao, type FormContrato, type LeituraDaLocacao, type MovimentoLocacao, type RadioLocacao, type SituacaoDoContrato, type SituacaoDoRadio,
} from './Locacao';
import { gravarContrato, gravarMovimento, gravarRadio, lerLocacao, type ResultadoDaGravacao } from './LocacaoDados';
import './locacao.css';

const FAMILIA_DO_CONTRATO: Record<SituacaoDoContrato, Familia> = { vigente: 'ok', vencido: 'erro', encerrado: 'neutro', cancelado: 'neutro' };
const FAMILIA_DO_RADIO: Record<SituacaoDoRadio, Familia> = { disponivel: 'ok', com_cliente: 'info', fora: 'neutro' };

type Janela =
  | { tipo: 'cadastrar' } | { tipo: 'radio'; radio: RadioLocacao }
  | { tipo: 'contrato'; contrato: ContratoLocacao | null }
  | { tipo: 'preco' | 'saida' | 'volta' | 'acessorio' | 'encerrar'; contrato: ContratoLocacao }
  | null;

type Gravar = (fazer: () => Promise<ResultadoDaGravacao>, certo: string) => Promise<boolean>;

export default function LocacaoTela() {
  const [dados, setDados] = useState<LeituraDaLocacao | null>(null);
  const [doContrato, setDoContrato] = useState<string | null>(null);   // de qual contrato é o `detalhe` que está em `dados`
  const [erro, setErro] = useState('');
  const [ver, setVer] = useFiltroNoEndereco({ tela: 'telecom', aba: 'locacao', chave: 'ver', padrao: 'contratos', validar: v => v === 'contratos' || v === 'radios' });
  // dinheiro tem dono: o filtro de empresa dos contratos (os rádios não têm empresa)
  const [empresa, setEmpresa] = useFiltroNoEndereco({ tela: 'telecom', aba: 'locacao', chave: 'empresa', padrao: 'todas', validar: filtroDeEmpresaValido });
  const [escolhido, setEscolhido] = useState<string | null>(null);
  const [busca, setBusca] = useState('');
  const [filtroRadio, setFiltroRadio] = useState('todos');
  const [janela, setJanela] = useState<Janela>(null);
  const [gravando, setGravando] = useState(false);
  const pedido = useRef(0);
  const ocupado = useRef(false);

  const ler = useCallback(async (contrato: string | null) => {
    const meu = ++pedido.current;
    const r = await lerLocacao(contrato);
    if (meu !== pedido.current) return;
    if (r.erro || !r.dados) { setErro(r.erro || 'sem resposta'); return; }
    setDados(r.dados); setDoContrato(contrato); setErro('');
  }, []);

  useEffect(() => { void ler(escolhido); }, [ler, escolhido]);

  /** uma gravação por vez; recusa do banco em português e, se o dado mudou, lê de novo */
  const gravar: Gravar = async (fazer, certo) => {
    if (ocupado.current) return false;
    ocupado.current = true; setGravando(true);
    try {
      const r = await fazer();
      if (r.ok === false) { mostrarAviso(r.erro, 'erro'); if (r.reler) await ler(escolhido); return false; }
      mostrarAviso(certo, 'ok');
      await ler(escolhido);
      return true;
    } finally { ocupado.current = false; setGravando(false); }
  };

  const radios = useMemo(() => dados?.radios || [], [dados]);
  const contratos = useMemo(() => dados?.contratos || [], [dados]);
  const hoje = dados?.hoje || '';
  const podeGravar = !!dados?.pode_gravar;
  const q = busca.trim().toLowerCase();

  const contratosFiltrados = useMemo(() => contratos.filter(c => passaNoFiltroDeEmpresa(c.empresa, empresa as FiltroDeEmpresa) && (!q || `${c.numero} ${c.cliente_nome} ${c.empresa}`.toLowerCase().includes(q))), [contratos, q, empresa]);
  // a série se procura como se digita: "zz 002", "zz-002" e "ZZ002" acham o mesmo rádio
  const radiosFiltrados = useMemo(() => radios.filter(r => (filtroRadio === 'todos' || situacaoDoRadio(r) === filtroRadio)
    && (!q || `${r.serie} ${r.modelo} ${r.cliente_nome || ''} ${r.contrato_numero || ''}`.toLowerCase().includes(q)
      || (normalizarSerie(q) !== '' && normalizarSerie(r.serie).includes(normalizarSerie(q))))), [radios, filtroRadio, q]);
  const contagemRadios = useMemo(() => radios.reduce((n, r) => { n[situacaoDoRadio(r)] += 1; return n; }, { disponivel: 0, com_cliente: 0, fora: 0 } as Record<SituacaoDoRadio, number>), [radios]);

  const grupoDe = (c: ContratoLocacao) => {
    const s = situacaoDoContrato(c, hoje);
    if (s === 'encerrado' || s === 'cancelado') return 'fim';
    return alertasDoContrato(c, hoje).length ? 'acao' : 'vigentes';
  };
  const selos = (c: ContratoLocacao) => {
    const s = situacaoDoContrato(c, hoje);
    return <>
      <Selo familia={FAMILIA_DO_CONTRATO[s]} ponto={false}>{ROTULO_DO_CONTRATO[s]}</Selo>
      {alertasDoContrato(c, hoje).filter(a => a !== 'Prazo vencido').map(a => <Selo key={a} familia="erro" ponto={false}>{a}</Selo>)}
    </>;
  };
  const precoTexto = (c: ContratoLocacao) => !c.tem_preco ? 'Sem preço' : c.valor == null ? 'Informado' : `${dinheiroBR(c.valor)}${c.preco_modo === 'por_radio' ? ' por rádio' : ''}/mês`;

  const detalhe = (c: ContratoLocacao) => {
    const s = situacaoDoContrato(c, hoje);
    const vivo = s === 'vigente' || s === 'vencido';
    const det = doContrato === c.id ? dados?.detalhe : null;
    const fora = (det?.movimentos || []).filter(m => !m.cancelado_em && !m.volta_dia);
    const voltaram = (det?.movimentos || []).filter(m => !m.cancelado_em && m.volta_dia);
    const cancelados = (det?.movimentos || []).filter(m => m.cancelado_em);
    const acessorios = det?.acessorios || [];
    const motivoE = async (pergunta: string, fazer: (motivo: string) => Promise<ResultadoDaGravacao>, certo: string) => {
      const motivo = await pedirTexto(pergunta);
      if (motivo === null) return;
      if (motivo.trim().length < 5) { mostrarAviso('Escreva o motivo com pelo menos 5 letras.', 'atencao'); return; }
      await gravar(() => fazer(motivo.trim()), certo);
    };
    const linhaDoRadio = (m: MovimentoLocacao, acao: React.ReactNode) => (
      <LinhaVn key={m.id} nome={<b>{m.serie}</b>}>
        <span className="acn-loc-linha">{m.modelo} · saiu {diaBR(m.saida_dia)}{m.volta_dia ? ` · voltou ${diaBR(m.volta_dia)}` : ''}{m.cancelado_em ? ` · cancelado: ${m.cancelado_motivo}` : ''}{acao}</span>
      </LinhaVn>
    );
    return (
      <div data-teste="locacao-detalhe">
        <TituloVn selos={selos(c)} sub={`${c.cliente_nome} · ${c.empresa}`}>{c.numero}</TituloVn>
        {s === 'vencido' && <Faixa tom="erro">O prazo venceu em {diaBR(c.fim_previsto)}. O contrato continua valendo enquanto os rádios estiverem com o cliente: renove o fim previsto ou encerre.</Faixa>}
        {vivo && !c.tem_preco && <Faixa tom="erro">Contrato sem preço: não será cobrado. {dados?.ver_valores ? 'Informe o preço.' : 'Peça a quem tem "Ver valores" para informar.'}</Faixa>}
        {s === 'cancelado' && <Faixa tom="atencao">Contrato cancelado: {c.cancelado_motivo}</Faixa>}
        <AcoesVn fim={vivo && podeGravar && !c.movimentos && !c.acessorios_fora
          ? <Botao variante="perigo-sec" disabled={gravando} onClick={() => motivoE(`Cancelar o contrato ${c.numero}? Escreva o motivo.`, m => gravarContrato({ acao: 'cancelar', id: c.id, motivo: m }), 'Contrato cancelado.')}>Cancelar o contrato</Botao>
          : undefined}>
          {vivo && podeGravar && <Botao variante="primario" onClick={() => setJanela({ tipo: 'saida', contrato: c })}>Registrar saída</Botao>}
          {vivo && podeGravar && c.radios_fora > 0 && <Botao onClick={() => setJanela({ tipo: 'volta', contrato: c })}>Registrar volta</Botao>}
          {vivo && podeGravar && <Botao onClick={() => setJanela({ tipo: 'acessorio', contrato: c })}>Acessórios</Botao>}
          {vivo && dados?.ver_valores && <Botao onClick={() => setJanela({ tipo: 'preco', contrato: c })}>{c.tem_preco ? 'Mudar o preço' : 'Informar o preço'}</Botao>}
          {vivo && podeGravar && <Botao onClick={() => setJanela({ tipo: 'contrato', contrato: c })}>Editar</Botao>}
          {vivo && podeGravar && <Botao onClick={() => setJanela({ tipo: 'encerrar', contrato: c })}>Encerrar</Botao>}
          {s === 'encerrado' && podeGravar && <Botao onClick={() => motivoE(`Reabrir o contrato ${c.numero}? Escreva o motivo.`, m => gravarContrato({ acao: 'reabrir', id: c.id, motivo: m }), 'Contrato reaberto.')}>Reabrir</Botao>}
        </AcoesVn>
        <DadosVn dados={[
          { rotulo: 'Rádios com o cliente', valor: c.radios_fora },
          { rotulo: 'Acessórios com o cliente', valor: c.acessorios_fora },
          { rotulo: 'Preço', valor: precoTexto(c), tom: c.tem_preco ? undefined : 'ruim' },
          { rotulo: 'Cobrança', valor: ROTULO_DO_PRECO[c.preco_modo] },
          { rotulo: 'Vencimento', valor: `dia ${c.dia_vencimento}` },
          { rotulo: 'Início', valor: diaBR(c.inicio) },
          { rotulo: 'Fim previsto', valor: c.fim_previsto ? diaBR(c.fim_previsto) : 'sem prazo', tom: s === 'vencido' ? 'ruim' : undefined },
          { rotulo: c.encerrado_em ? 'Encerrado em' : 'Cobrar a partir de', valor: c.encerrado_em ? diaBR(c.encerrado_em) : c.cobrar_desde.slice(5, 7) + '/' + c.cobrar_desde.slice(0, 4) },
        ]} />
        {c.observacao && <ParteVn titulo="Observação"><p className="acn-loc-obs">{c.observacao}</p></ParteVn>}
        {!det ? <p className="acn-loc-vazio">{erro ? 'Sem leitura do contrato.' : 'Carregando…'}</p> : <>
          <ParteVn titulo={`Rádios com o cliente (${fora.length})`}>
            {fora.length === 0 && <p className="acn-loc-vazio">Nenhum rádio com o cliente.</p>}
            {fora.map(m => linhaDoRadio(m, vivo && podeGravar && <Botao pequeno variante="discreto" disabled={gravando}
              onClick={() => motivoE(`Cancelar a saída do rádio ${m.serie} (registrada por engano)? Escreva o motivo.`, mt => gravarMovimento({ acao: 'cancelar', movimento_id: m.id, motivo: mt }), 'Saída cancelada.')}>Cancelar saída</Botao>))}
          </ParteVn>
          {voltaram.length > 0 && <ParteVn titulo={`Já voltaram (${voltaram.length})`}>
            {voltaram.map(m => linhaDoRadio(m, vivo && podeGravar && <Botao pequeno variante="discreto" disabled={gravando}
              onClick={() => motivoE(`Desfazer a volta do rádio ${m.serie}? Escreva o motivo.`, mt => gravarMovimento({ acao: 'desfazer_volta', movimento_id: m.id, motivo: mt }), 'Volta desfeita.')}>Desfazer a volta</Botao>))}
          </ParteVn>}
          {acessorios.length > 0 && <ParteVn titulo="Acessórios">
            {saldoDeAcessorios(acessorios).map(a => <LinhaVn key={a.descricao} nome={<b>{a.descricao}</b>}>{a.quantidade} com o cliente</LinhaVn>)}
            {acessorios.map(a => (
              <LinhaVn key={a.id} nome={diaBR(a.dia)}>
                <span className="acn-loc-linha">{a.tipo === 'saida' ? 'saiu' : 'voltou'} {a.quantidade} {a.descricao}{a.cancelado_em ? ` · cancelado: ${a.cancelado_motivo}` : ''}
                  {vivo && podeGravar && !a.cancelado_em && <Botao pequeno variante="discreto" disabled={gravando}
                    onClick={() => motivoE('Cancelar este lançamento de acessório? Escreva o motivo.', mt => gravarMovimento({ acao: 'cancelar_acessorio', acessorio_id: a.id, motivo: mt }), 'Lançamento cancelado.')}>Cancelar</Botao>}
                </span>
              </LinhaVn>
            ))}
          </ParteVn>}
          {cancelados.length > 0 && <ParteVn titulo="Saídas canceladas">{cancelados.map(m => linhaDoRadio(m, null))}</ParteVn>}
          {!!det.precos?.length && <ParteVn titulo="Preço">
            {det.precos.map(p => <LinhaVn key={p.id} nome={diaBR(p.em.slice(0, 10))}>{dinheiroBR(p.valor)} · {ROTULO_DO_PRECO[p.preco_modo]}{p.motivo ? ` · ${p.motivo}` : ''}{p.por ? ` · ${p.por}` : ''}</LinhaVn>)}
          </ParteVn>}
          <ParteVn titulo="Histórico">
            {det.historico.slice().reverse().map((h, i) => <LinhaVn key={i} nome={new Date(h.em).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}>{h.texto} · {h.por}</LinhaVn>)}
          </ParteVn>
        </>}
      </div>
    );
  };

  const semLeitura = !dados ? <div className="acn-loc-vazio">{erro ? 'Sem leitura da locação.' : 'Carregando…'}</div> : undefined;

  return (
    <div className="acn-loc" data-teste="locacao" data-aberta={ver === 'contratos' && escolhido ? '' : undefined}>
      <BarraVn direita={<VisaoVn ativo={ver} onChange={v => { setBusca(''); setVer(v); }} itens={[{ id: 'contratos', rotulo: 'Contratos' }, { id: 'radios', rotulo: 'Rádios' }]} />}>
        <BuscaVn valor={busca} onChange={setBusca} dica={ver === 'contratos' ? 'Cliente ou número do contrato' : 'Número de série, modelo ou cliente'} />
        {ver === 'contratos' && <Chips rotulo="Empresa do contrato" ativo={empresa} onChange={setEmpresa} itens={OPCOES_DO_FILTRO_DE_EMPRESA.map(o => ({ id: o.id, rotulo: o.rotulo }))} />}
        {ver === 'radios' && <Chips rotulo="Situação do rádio" ativo={filtroRadio} onChange={setFiltroRadio} itens={[
          { id: 'todos', rotulo: `Todos (${radios.length})` }, { id: 'disponivel', rotulo: `Disponíveis (${contagemRadios.disponivel})` },
          { id: 'com_cliente', rotulo: `Com cliente (${contagemRadios.com_cliente})` }, { id: 'fora', rotulo: `Fora de uso (${contagemRadios.fora})` },
        ]} />}
        {podeGravar && (ver === 'contratos'
          ? <Botao variante="primario" onClick={() => setJanela({ tipo: 'contrato', contrato: null })}>Novo contrato</Botao>
          : <Botao variante="primario" onClick={() => setJanela({ tipo: 'cadastrar' })}>Cadastrar rádios</Botao>)}
        <Botao variante="discreto" onClick={() => ler(escolhido)}>Atualizar</Botao>
      </BarraVn>
      {erro && (
        <div className="acn-loc-faixa"><Faixa tom="erro" acao={<Botao pequeno onClick={() => ler(escolhido)}>Tentar de novo</Botao>}>
          Não foi possível ler a locação de rádios ({erro}). Isso não quer dizer que não haja rádio nem contrato.
        </Faixa></div>
      )}
      {ver === 'contratos' ? (
        <ListaDetalhe<ContratoLocacao> itens={contratosFiltrados} chave={c => c.id} escolhido={escolhido} onEscolher={setEscolhido} rotulo="lista de contratos"
          linha={c => <ItemVn codigo={c.numero} selo={selos(c)} titulo={c.cliente_nome} sub={`${c.empresa} · ${c.radios_fora} rádio(s) com o cliente`} />}
          detalhe={detalhe}
          grupos={[{ id: 'acao', rotulo: 'Pede ação', tom: 'ruim' }, { id: 'vigentes', rotulo: 'Vigentes' }, { id: 'fim', rotulo: 'Encerrados e cancelados', fechado: true }]} grupoDe={grupoDe}
          aviso={semLeitura || (contratosFiltrados.length ? undefined : <div className="acn-loc-vazio">{q || empresa !== 'todas' ? 'Nenhum contrato com essa busca.' : 'Nenhum contrato ainda. Cadastre os rádios e crie o primeiro contrato.'}</div>)}
          semEscolha="Escolha um contrato para ver os rádios que estão com o cliente." />
      ) : (
        <div className="acn-loc-rola">
          {semLeitura || (radiosFiltrados.length === 0 ? <div className="acn-loc-vazio">{radios.length ? 'Nenhum rádio com esse filtro.' : 'Nenhum rádio cadastrado ainda.'}</div> : (
            <div className="acn-rolagem">
              <table className="acn-tabela">
                <thead><tr><th>Série</th><th>Modelo</th><th>Situação</th><th>Onde está</th><th>Desde</th><th>Ações</th></tr></thead>
                <tbody>
                  {radiosFiltrados.map(r => {
                    const s = situacaoDoRadio(r);
                    return (
                      <tr key={r.id} data-teste="locacao-radio">
                        <td><b>{r.serie}</b></td>
                        <td>{r.modelo}{r.observacao && <div className="acn-fraco">{r.observacao}</div>}</td>
                        <td><Selo familia={FAMILIA_DO_RADIO[s]} ponto={false}>{ROTULO_DO_RADIO[s]}</Selo>{s === 'fora' && <div className="acn-fraco">{r.fora_motivo}</div>}</td>
                        <td>{r.cliente_nome ? <>{r.cliente_nome}<div className="acn-fraco">{r.contrato_numero}</div></> : <span className="acn-fraco">na casa</span>}</td>
                        <td>{r.desde ? diaBR(r.desde) : r.ultima_volta ? <span className="acn-fraco">voltou {diaBR(r.ultima_volta)}</span> : '—'}</td>
                        <td className="acn-loc-acoes">
                          {podeGravar && <Botao pequeno onClick={() => setJanela({ tipo: 'radio', radio: r })}>Editar</Botao>}
                          {podeGravar && s === 'disponivel' && <Botao pequeno variante="discreto" disabled={gravando} onClick={async () => {
                            const motivo = await pedirTexto(`Tirar o rádio ${r.serie} de uso? Escreva o motivo.`);
                            if (motivo === null) return;
                            if (motivo.trim().length < 5) { mostrarAviso('Escreva o motivo com pelo menos 5 letras.', 'atencao'); return; }
                            await gravar(() => gravarRadio({ acao: 'tirar_de_uso', id: r.id, motivo: motivo.trim() }), 'Rádio fora de uso.');
                          }}>Tirar de uso</Botao>}
                          {podeGravar && s === 'fora' && <Botao pequeno variante="discreto" disabled={gravando} onClick={() => gravar(() => gravarRadio({ acao: 'voltar_ao_uso', id: r.id }), 'Rádio de volta ao uso.')}>Voltar ao uso</Botao>}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ))}
        </div>
      )}

      {janela?.tipo === 'cadastrar' && <JanelaDosRadios radios={radios} gravando={gravando} gravar={gravar} fechar={() => setJanela(null)} />}
      {janela?.tipo === 'radio' && <JanelaDoRadio radio={janela.radio} radios={radios} gravando={gravando} gravar={gravar} fechar={() => setJanela(null)} />}
      {janela?.tipo === 'contrato' && <JanelaDoContrato contrato={janela.contrato} hoje={hoje} verValores={!!dados?.ver_valores} gravando={gravando} gravar={gravar}
        aoCriar={id => { setVer('contratos'); setEscolhido(id); }} fechar={() => setJanela(null)} />}
      {janela?.tipo === 'preco' && <JanelaDoPreco contrato={janela.contrato} gravando={gravando} gravar={gravar} fechar={() => setJanela(null)} />}
      {janela?.tipo === 'saida' && <JanelaDaSaida contrato={janela.contrato} radios={radios} hoje={hoje} gravando={gravando} gravar={gravar} fechar={() => setJanela(null)} />}
      {janela?.tipo === 'volta' && <JanelaDaVolta contrato={janela.contrato} movimentos={(doContrato === janela.contrato.id && dados?.detalhe?.movimentos) || []} hoje={hoje} gravando={gravando} gravar={gravar} fechar={() => setJanela(null)} />}
      {janela?.tipo === 'acessorio' && <JanelaDoAcessorio contrato={janela.contrato} nomes={((doContrato === janela.contrato.id && dados?.detalhe?.acessorios) || []).map(a => a.descricao)} hoje={hoje} gravando={gravando} gravar={gravar} fechar={() => setJanela(null)} />}
      {janela?.tipo === 'encerrar' && <JanelaDoEncerramento contrato={janela.contrato} hoje={hoje} gravando={gravando} gravar={gravar} fechar={() => setJanela(null)} />}
    </div>
  );
}

// ── Janelas ──────────────────────────────────────────────────────────────────
type DaJanela = { gravando: boolean; gravar: Gravar; fechar: () => void };

function Campo({ rotulo, ajuda, children }: { rotulo: string; ajuda?: React.ReactNode; children: React.ReactNode }) {
  return <label className="acn-loc-campo"><span className="acn-label">{rotulo}</span>{children}{ajuda && <span className="acn-ajuda">{ajuda}</span>}</label>;
}

function Rodape({ fechar, gravando, desligado, onClick, children }: { fechar: () => void; gravando: boolean; desligado?: boolean; onClick: () => void; children: React.ReactNode }) {
  return <><Botao variante="secundario" onClick={fechar}>Cancelar</Botao><Botao variante="primario" disabled={gravando || desligado} onClick={onClick}>{children}</Botao></>;
}

function JanelaDosRadios({ radios, gravando, gravar, fechar }: { radios: RadioLocacao[] } & DaJanela) {
  const [modelo, setModelo] = useState('');
  const [itemId, setItemId] = useState('');
  const [texto, setTexto] = useState('');
  const [obs, setObs] = useState('');
  const { series, repetidas, invalidas } = lerSeries(texto);
  const existentes = jaCadastradas(series, radios);
  const pode = modelo.trim() !== '' && series.length > 0 && existentes.length === 0;
  const salvar = async () => {
    const certo = series.length === 1 ? '1 rádio cadastrado.' : `${series.length} rádios cadastrados.`;
    if (await gravar(() => gravarRadio({ acao: 'criar', series, modelo: modelo.trim(), item_id: itemId, observacao: obs.trim() }), certo)) fechar();
  };
  return (
    <JanelaVn titulo="Cadastrar rádios" sub="Um número de série por linha (ou cole a lista)." tamanho="media" onFechar={fechar}
      rodape={<Rodape fechar={fechar} gravando={gravando} desligado={!pode} onClick={salvar}>{series.length > 1 ? `Cadastrar ${series.length} rádios` : 'Cadastrar rádio'}</Rodape>}>
      <div className="acn-loc-form">
        <div className="acn-loc-campo"><span className="acn-label">Modelo do rádio</span>
          <BuscaCadastro valor={modelo} placeholder="Procure no cadastro de itens ou escreva" onTexto={t => { setModelo(t); setItemId(''); }} onEscolher={it => { setModelo(it.nome); setItemId(it.tipo === 'item' ? it.id : ''); }} />
        </div>
        <Campo rotulo="Números de série" ajuda={series.length ? `${series.length} na lista.` : 'Traço, espaço e maiúscula não fazem diferença.'}>
          <textarea className="acn-input" rows={6} value={texto} onChange={e => setTexto(e.target.value)} />
        </Campo>
        {existentes.length > 0 && <Faixa tom="erro">Já cadastrados: {existentes.join(', ')}. Tire da lista para continuar.</Faixa>}
        {repetidas.length > 0 && <Faixa tom="atencao">Repetidos na lista (entram uma vez só): {repetidas.join(', ')}.</Faixa>}
        {invalidas.length > 0 && <Faixa tom="atencao">Sem letra nem número (ficam de fora): {invalidas.join(', ')}.</Faixa>}
        <Campo rotulo="Observação (opcional)"><input className="acn-input" value={obs} onChange={e => setObs(e.target.value)} /></Campo>
      </div>
    </JanelaVn>
  );
}

function JanelaDoRadio({ radio, radios, gravando, gravar, fechar }: { radio: RadioLocacao; radios: RadioLocacao[] } & DaJanela) {
  const [serie, setSerie] = useState(radio.serie);
  const [modelo, setModelo] = useState(radio.modelo);
  const [obs, setObs] = useState(radio.observacao || '');
  const existe = jaCadastradas([serie], radios, radio.id);
  const salvar = async () => {
    if (await gravar(() => gravarRadio({ acao: 'editar', id: radio.id, atualizado_em: radio.atualizado_em, serie: serie.trim(), modelo: modelo.trim(), item_id: radio.item_id || '', observacao: obs.trim() }), 'Rádio atualizado.')) fechar();
  };
  return (
    <JanelaVn titulo={`Rádio ${radio.serie}`} tamanho="pequena" onFechar={fechar}
      rodape={<Rodape fechar={fechar} gravando={gravando} desligado={!normalizarSerie(serie) || !modelo.trim() || existe.length > 0} onClick={salvar}>Salvar</Rodape>}>
      <div className="acn-loc-form">
        <Campo rotulo="Número de série"><input className="acn-input" value={serie} onChange={e => setSerie(e.target.value)} /></Campo>
        {existe.length > 0 && <Faixa tom="erro">Já existe rádio com essa série: {existe[0]}.</Faixa>}
        <Campo rotulo="Modelo"><input className="acn-input" value={modelo} onChange={e => setModelo(e.target.value)} /></Campo>
        <Campo rotulo="Observação"><input className="acn-input" value={obs} onChange={e => setObs(e.target.value)} /></Campo>
      </div>
    </JanelaVn>
  );
}

function JanelaDoContrato({ contrato, hoje, verValores, gravando, gravar, aoCriar, fechar }: { contrato: ContratoLocacao | null; hoje: string; verValores: boolean; aoCriar: (id: string) => void } & DaJanela) {
  const [f, setF] = useState<FormContrato>(() => (contrato ? formDoContrato(contrato) : formVazio(hoje)));
  const [mesMexido, setMesMexido] = useState(!!contrato);
  const usado = !!contrato && contrato.movimentos > 0;   // depois que um rádio saiu, empresa e cliente não mudam
  const mudar = (p: Partial<FormContrato>) => setF(a => ({ ...a, ...p }));
  const salvar = async () => {
    const erro = erroDoContrato(f);
    if (erro) { mostrarAviso(erro, 'atencao'); return; }
    let novo: string | undefined;
    const ok = await gravar(async () => {
      const r = await gravarContrato(payloadDoContrato(f, contrato ? 'editar' : 'criar', contrato ? { id: contrato.id, atualizado_em: contrato.atualizado_em } : { comValor: verValores }));
      if (r.ok) novo = r.id;
      return r;
    }, contrato ? 'Contrato atualizado.' : 'Contrato criado.');
    if (!ok) return;
    fechar();
    if (novo) aoCriar(novo);
  };
  return (
    <JanelaVn titulo={contrato ? `Editar ${contrato.numero}` : 'Novo contrato de locação'} tamanho="media" onFechar={fechar}
      rodape={<Rodape fechar={fechar} gravando={gravando} onClick={salvar}>{contrato ? 'Salvar' : 'Criar contrato'}</Rodape>}>
      <div className="acn-loc-form">
        <EscolhaDeEmpresa rotulo="Empresa que aluga" valor={codigoDaEmpresa(f.empresa)} onChange={v => mudar({ empresa: v })} desabilitado={usado} />
        <div className="acn-loc-campo"><span className="acn-label">Cliente (do cadastro)</span>
          <ClienteAutocomplete value={f.cliente_nome} disabled={usado} onChange={t => mudar({ cliente_nome: t, cliente_id: '' })} onSelect={c => mudar({ cliente_id: String((c as { id?: string }).id || ''), cliente_nome: String((c as { nome?: string }).nome || '') })} />
          {usado && <span className="acn-ajuda">Empresa e cliente não mudam depois que um rádio saiu.</span>}
          {!usado && f.cliente_nome && !f.cliente_id && <span className="acn-ajuda">Escolha um cliente da lista.</span>}
        </div>
        <div className="acn-loc-campo"><span className="acn-label">Jeito do preço</span>
          <Chips rotulo="Jeito do preço" ativo={f.preco_modo} desativado={!!contrato?.tem_preco} onChange={v => mudar({ preco_modo: v as FormContrato['preco_modo'] })}
            itens={[{ id: 'por_radio', rotulo: ROTULO_DO_PRECO.por_radio }, { id: 'fixo', rotulo: ROTULO_DO_PRECO.fixo }]} />
          {!!contrato?.tem_preco && <span className="acn-ajuda">Para mudar, use "Mudar o preço": o jeito e o valor mudam juntos.</span>}
        </div>
        {!contrato && verValores && <Campo rotulo={f.preco_modo === 'por_radio' ? 'Valor por rádio ao mês (R$)' : 'Valor do mês (R$)'} ajuda="Pode deixar em branco: o contrato fica sem preço e não é cobrado.">
          <CampoMoeda value={f.valor} onChange={v => mudar({ valor: v })} />
        </Campo>}
        {!contrato && !verValores && <Faixa tom="atencao">O preço é informado por quem tem "Ver valores". Até lá o contrato aparece como "Sem preço".</Faixa>}
        <div className="acn-loc-dois">
          <Campo rotulo="Dia do vencimento"><input className="acn-input" type="number" min={1} max={31} inputMode="numeric" value={f.dia_vencimento} onChange={e => mudar({ dia_vencimento: e.target.value })} /></Campo>
          <Campo rotulo="Início"><input className="acn-input" type="date" value={f.inicio}
            onChange={e => mudar({ inicio: e.target.value, ...(mesMexido ? {} : { cobrar_desde: mesSugerido(e.target.value, hoje) }) })} /></Campo>
          <Campo rotulo="Fim previsto (opcional)"><input className="acn-input" type="date" value={f.fim_previsto} onChange={e => mudar({ fim_previsto: e.target.value })} /></Campo>
          <Campo rotulo="Cobrar a partir de" ajuda="Meses anteriores não são cobrados."><input className="acn-input" type="month" value={f.cobrar_desde} onChange={e => { setMesMexido(true); mudar({ cobrar_desde: e.target.value }); }} /></Campo>
        </div>
        <Campo rotulo="Observação"><textarea className="acn-input" rows={2} value={f.observacao} onChange={e => mudar({ observacao: e.target.value })} /></Campo>
      </div>
    </JanelaVn>
  );
}

function JanelaDoPreco({ contrato, gravando, gravar, fechar }: { contrato: ContratoLocacao } & DaJanela) {
  const [valor, setValor] = useState(contrato.valor == null ? '' : String(contrato.valor));
  const [motivo, setMotivo] = useState('');
  const [modo, setModo] = useState(contrato.preco_modo);
  const salvar = async () => {
    if (!(Number(valor) > 0)) { mostrarAviso('Informe o valor (maior que zero).', 'atencao'); return; }
    if (contrato.tem_preco && motivo.trim().length < 5) { mostrarAviso('Escreva o motivo da mudança (5 letras ou mais).', 'atencao'); return; }
    if (await gravar(() => gravarContrato({ acao: 'preco', id: contrato.id, valor, preco_modo: modo, motivo: motivo.trim() }), 'Preço salvo.')) fechar();
  };
  return (
    <JanelaVn titulo={`Preço do ${contrato.numero}`} sub={contrato.cliente_nome} tamanho="pequena" onFechar={fechar}
      rodape={<Rodape fechar={fechar} gravando={gravando} onClick={salvar}>Salvar</Rodape>}>
      <div className="acn-loc-form">
        <Chips rotulo="Jeito do preço" ativo={modo} onChange={v => setModo(v as typeof modo)} itens={[{ id: 'por_radio', rotulo: ROTULO_DO_PRECO.por_radio }, { id: 'fixo', rotulo: ROTULO_DO_PRECO.fixo }]} />
        <Campo rotulo={modo === 'por_radio' ? 'Valor por rádio ao mês (R$)' : 'Valor do mês (R$)'}><CampoMoeda value={valor} onChange={v => setValor(v)} /></Campo>
        {contrato.tem_preco && <Campo rotulo="Motivo da mudança"><input className="acn-input" value={motivo} onChange={e => setMotivo(e.target.value)} /></Campo>}
      </div>
    </JanelaVn>
  );
}

function Marcar<T>({ itens, chave, rotulo, marcados, setMarcados }: { itens: T[]; chave: (i: T) => string; rotulo: (i: T) => React.ReactNode; marcados: Set<string>; setMarcados: (s: Set<string>) => void }) {
  const todos = itens.length > 0 && itens.every(i => marcados.has(chave(i)));
  return (
    <div className="acn-loc-marcar">
      {itens.length > 1 && <label className="acn-loc-opcao acn-loc-todos"><input type="checkbox" checked={todos} onChange={() => setMarcados(new Set(todos ? [] : itens.map(chave)))} /><span>Marcar todos ({itens.length})</span></label>}
      {itens.map(i => (
        <label key={chave(i)} className="acn-loc-opcao">
          <input type="checkbox" checked={marcados.has(chave(i))} onChange={() => { const n = new Set(marcados); if (n.has(chave(i))) n.delete(chave(i)); else n.add(chave(i)); setMarcados(n); }} />
          <span>{rotulo(i)}</span>
        </label>
      ))}
    </div>
  );
}

function JanelaDaSaida({ contrato, radios, hoje, gravando, gravar, fechar }: { contrato: ContratoLocacao; radios: RadioLocacao[]; hoje: string } & DaJanela) {
  const [dia, setDia] = useState(hoje);
  const [busca, setBusca] = useState('');
  const [marcados, setMarcados] = useState<Set<string>>(new Set());
  const podem = radiosQuePodemSair(radios, dia);
  const q = normalizarSerie(busca);
  const lista = podem.filter(r => !q || normalizarSerie(r.serie).includes(q));
  const escolhidos = podem.filter(r => marcados.has(r.id));
  const erro = erroDoDia(dia, hoje, contrato.inicio);
  const salvar = async () => {
    if (await gravar(() => gravarMovimento({ acao: 'saida', contrato_id: contrato.id, radio_ids: escolhidos.map(r => r.id), dia }), `${escolhidos.length} rádio(s) registrado(s) na saída.`)) fechar();
  };
  return (
    <JanelaVn titulo={`Saída de rádios · ${contrato.numero}`} sub={contrato.cliente_nome} tamanho="media" onFechar={fechar}
      rodape={<Rodape fechar={fechar} gravando={gravando} desligado={!escolhidos.length || !!erro} onClick={salvar}>{escolhidos.length ? `Registrar saída de ${escolhidos.length}` : 'Registrar saída'}</Rodape>}>
      <div className="acn-loc-form">
        <Campo rotulo="Dia da saída"><input className="acn-input" type="date" value={dia} max={hoje} onChange={e => setDia(e.target.value)} /></Campo>
        {erro && <Faixa tom="erro">{erro}</Faixa>}
        <BuscaVn valor={busca} onChange={setBusca} dica="Procurar o número de série" data-acn-nao-suja="" />
        {podem.length === 0
          ? <p className="acn-loc-vazio">Nenhum rádio disponível nesse dia. Cadastre em Rádios ou registre a volta de quem está fora.</p>
          : lista.length === 0 ? <p className="acn-loc-vazio">Nenhum disponível com essa série.</p>
          : <Marcar<RadioLocacao> itens={lista} chave={r => r.id} rotulo={r => <><b>{r.serie}</b> · {r.modelo}</>} marcados={marcados} setMarcados={setMarcados} />}
      </div>
    </JanelaVn>
  );
}

function JanelaDaVolta({ contrato, movimentos, hoje, gravando, gravar, fechar }: { contrato: ContratoLocacao; movimentos: MovimentoLocacao[]; hoje: string } & DaJanela) {
  const [dia, setDia] = useState(hoje);
  const [marcados, setMarcados] = useState<Set<string>>(new Set());
  const fora = movimentos.filter(m => !m.cancelado_em && !m.volta_dia);
  const escolhidos = fora.filter(m => marcados.has(m.id));
  const erro = erroDoDia(dia, hoje, contrato.inicio) || (escolhidos.some(m => m.saida_dia > dia) ? 'A volta não pode ser antes da saída.' : '');
  const salvar = async () => {
    if (await gravar(() => gravarMovimento({ acao: 'volta', contrato_id: contrato.id, movimento_ids: escolhidos.map(m => m.id), dia }), `${escolhidos.length} rádio(s) de volta.`)) fechar();
  };
  return (
    <JanelaVn titulo={`Volta de rádios · ${contrato.numero}`} sub={contrato.cliente_nome} tamanho="media" onFechar={fechar}
      rodape={<Rodape fechar={fechar} gravando={gravando} desligado={!escolhidos.length || !!erro} onClick={salvar}>{escolhidos.length ? `Registrar volta de ${escolhidos.length}` : 'Registrar volta'}</Rodape>}>
      <div className="acn-loc-form">
        <Campo rotulo="Dia da volta" ajuda="O dia da volta não é cobrado."><input className="acn-input" type="date" value={dia} max={hoje} onChange={e => setDia(e.target.value)} /></Campo>
        {erro && <Faixa tom="erro">{erro}</Faixa>}
        {fora.length === 0 ? <p className="acn-loc-vazio">Carregando os rádios do contrato…</p>
          : <Marcar<MovimentoLocacao> itens={fora} chave={m => m.id} rotulo={m => <><b>{m.serie}</b> · {m.modelo} · saiu {diaBR(m.saida_dia)}</>} marcados={marcados} setMarcados={setMarcados} />}
      </div>
    </JanelaVn>
  );
}

function JanelaDoAcessorio({ contrato, nomes, hoje, gravando, gravar, fechar }: { contrato: ContratoLocacao; nomes: string[]; hoje: string } & DaJanela) {
  const [tipo, setTipo] = useState<'saida' | 'volta'>('saida');
  const [descricao, setDescricao] = useState('');
  const [quantidade, setQuantidade] = useState('');
  const [dia, setDia] = useState(hoje);
  const sugestoes = [...new Set([...nomes, 'Bateria', 'Carregador', 'Antena', 'Fone', 'Microfone de lapela'])];
  const erro = erroDoDia(dia, hoje, contrato.inicio);
  const salvar = async () => {
    if (await gravar(() => gravarMovimento({ acao: 'acessorio', contrato_id: contrato.id, tipo, descricao: descricao.trim(), quantidade: quantidade.trim(), dia }), 'Acessório registrado.')) fechar();
  };
  return (
    <JanelaVn titulo={`Acessórios · ${contrato.numero}`} sub={contrato.cliente_nome} tamanho="pequena" onFechar={fechar}
      rodape={<Rodape fechar={fechar} gravando={gravando} desligado={!descricao.trim() || !/^\d+$/.test(quantidade.trim()) || Number(quantidade) < 1 || !!erro} onClick={salvar}>Registrar</Rodape>}>
      <div className="acn-loc-form">
        <Chips rotulo="Saiu ou voltou" ativo={tipo} onChange={v => setTipo(v as 'saida' | 'volta')} itens={[{ id: 'saida', rotulo: 'Saiu' }, { id: 'volta', rotulo: 'Voltou' }]} />
        <Campo rotulo="Acessório"><input className="acn-input" list="acn-loc-acessorios" value={descricao} onChange={e => setDescricao(e.target.value)} /></Campo>
        <datalist id="acn-loc-acessorios">{sugestoes.map(s => <option key={s} value={s} />)}</datalist>
        <Campo rotulo="Quantidade"><input className="acn-input" type="number" min={1} inputMode="numeric" value={quantidade} onChange={e => setQuantidade(e.target.value)} /></Campo>
        <Campo rotulo="Dia"><input className="acn-input" type="date" value={dia} max={hoje} onChange={e => setDia(e.target.value)} /></Campo>
        {erro && <Faixa tom="erro">{erro}</Faixa>}
      </div>
    </JanelaVn>
  );
}

function JanelaDoEncerramento({ contrato, hoje, gravando, gravar, fechar }: { contrato: ContratoLocacao; hoje: string } & DaJanela) {
  const [dia, setDia] = useState(hoje);
  const pendente = contrato.radios_fora > 0 || contrato.acessorios_fora > 0;
  const erro = erroDoDia(dia, hoje, contrato.inicio);
  const salvar = async () => { if (await gravar(() => gravarContrato({ acao: 'encerrar', id: contrato.id, dia }), 'Contrato encerrado.')) fechar(); };
  return (
    <JanelaVn titulo={`Encerrar ${contrato.numero}`} sub={contrato.cliente_nome} tamanho="pequena" onFechar={fechar}
      rodape={<Rodape fechar={fechar} gravando={gravando} desligado={pendente || !!erro} onClick={salvar}>Encerrar contrato</Rodape>}>
      <div className="acn-loc-form">
        {pendente && <Faixa tom="erro">Ainda há {contrato.radios_fora} rádio(s) e {contrato.acessorios_fora} acessório(s) com o cliente. Registre a volta antes de encerrar.</Faixa>}
        <Campo rotulo="Encerrado em"><input className="acn-input" type="date" value={dia} max={hoje} onChange={e => setDia(e.target.value)} /></Campo>
        {erro && <Faixa tom="erro">{erro}</Faixa>}
      </div>
    </JanelaVn>
  );
}
