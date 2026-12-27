// Estorno esperado e valor da linha de assinatura (23/12/2026, item 6 dos pedidos do Financeiro): a seção "Estornos esperados" da aba Cartões, as janelas de anotar,
// corrigir e ligar o estorno à linha de crédito da fatura, e a janela de corrigir o valor da linha que uma assinatura gerou.
// Regras em CartoesRegras.ts; o banco em supabase/sql/cartoes_estorno_assinatura.sql (só as funções cartao_estorno_gravar e cartao_linha_valor gravam).
// 26/12/2026 (visual novo, etapa 20): a conta, as ações e as janelas ficam em `useEstornos`; a seção é a da Tabela e a `FichaDoEstorno`, a da Lista.
import { useState } from 'react';
import { mdiPlus } from '@mdi/js';
import { Botao, Faixa, Selo, Chips, diaBR, hojeISO } from './Interface';
import { confirmar, mostrarAviso, pedirTexto } from './Feedback';
import { CampoMoeda } from './CampoMoeda';
import { useFiltroNoEndereco } from './FiltroNoEndereco';
import { passaNoFiltroDeEmpresa, type FiltroDeEmpresa } from './Empresas';
import {
  FILTROS_DOS_ESTORNOS, filtroDosEstornosValido, passaNoFiltroDoEstorno, situacaoDoEstorno, creditosParaLigar, erroDoEstorno, formDoEstornoGravado, payloadDoEstorno,
  FORM_DO_ESTORNO_VAZIO, nomeDoMes, nomeDoCartao,
  type Cartao, type EstornoEsperado, type FiltroDosEstornos, type FormDoEstorno, type LancamentoDoCartao, type SituacaoDoEstorno,
} from './CartoesRegras';
import { gravarEstorno, corrigirValorDaLinha, type ResultadoDoEstorno } from './CartoesDados';
import { JanelaDoCartao, dinheiroBR } from './CartoesPecas';
import { AcoesVn, CartaoVn, DadosVn, LinhaVn, TituloVn } from './VisualNovo';
import type { UsuarioLogado } from './UsuarioLogado';

const dinheiroDaLinha = (l: LancamentoDoCartao): number | null => (l.valor == null ? null : Math.abs(l.valor));

export type LinhaDeEstorno = { e: EstornoEsperado; s: SituacaoDoEstorno };
export type EstornosDaTela = ReturnType<typeof useEstornos>;

// ═══ A conta, as ações e as janelas ══════════════════════════════════════════════════════════
export function useEstornos({ cartoes, lancamentos, estornos, erro, empresa, currentUser, aoMudar }: {
  cartoes: Cartao[]; lancamentos: LancamentoDoCartao[]; estornos: EstornoEsperado[] | null; erro: string; empresa: string; currentUser: UsuarioLogado; aoMudar: () => Promise<void>;
}) {
  const hoje = hojeISO();
  const [filtro, setFiltro] = useFiltroNoEndereco({ tela: 'financeiro', aba: 'cartoes', chave: 'estorno', padrao: 'abertos', validar: filtroDosEstornosValido });
  const [janela, setJanela] = useState<{ estorno: EstornoEsperado | null; inicial: FormDoEstorno } | null>(null);
  const [ligando, setLigando] = useState<EstornoEsperado | null>(null);
  const [ocupado, setOcupado] = useState(false);

  const cartaoDe = (id: string) => cartoes.find(c => c.id === id);
  const ligados = new Set((estornos || []).filter(e => e.situacao === 'recebido').map(e => e.credito_id));
  const linhas: LinhaDeEstorno[] = (estornos || [])
    .filter(e => passaNoFiltroDeEmpresa(e.empresa, empresa as FiltroDeEmpresa))
    .map(e => ({ e, s: situacaoDoEstorno(e, cartaoDe(e.cartao_id)?.dia_fechamento ?? 31, hoje) }));
  const visiveis = linhas.filter(x => passaNoFiltroDoEstorno(filtro as FiltroDosEstornos, x.e, x.s));
  const contagem = (f: FiltroDosEstornos) => linhas.filter(x => passaNoFiltroDoEstorno(f, x.e, x.s)).length;
  const quantosNaoVieram = contagem('vermelhos');

  const depois = async (r: ResultadoDoEstorno, texto: string): Promise<boolean> => {
    if (!r.ok) { mostrarAviso(r.erro, 'erro'); if (r.reler) await aoMudar(); return false; }
    mostrarAviso(texto, 'ok');
    await aoMudar();
    return true;
  };
  const comMotivo = async (e: EstornoEsperado, acao: 'desligar' | 'cancelar') => {
    if (ocupado) return;
    const pergunta = acao === 'cancelar'
      ? `Cancelar o estorno esperado ${e.numero} (${e.descricao})?\n\nIsso diz que ele não vem mais. Escreva o motivo:`
      : `Desligar o estorno ${e.numero} da linha da fatura?\n\nEle volta a ser esperado e a linha de crédito fica livre. Escreva o motivo:`;
    const motivo = await pedirTexto(pergunta);
    if (motivo === null) return;
    if (motivo.trim().length < 5) { mostrarAviso('Escreva o motivo (5 letras ou mais).', 'erro'); return; }
    setOcupado(true);
    const r = await gravarEstorno({ acao, id: e.id, atualizado_em: e.atualizado_em, motivo: motivo.trim() }, currentUser);
    setOcupado(false);
    await depois(r, acao === 'cancelar' ? `Estorno ${e.numero} cancelado.` : `Estorno ${e.numero} desligado da linha: voltou a ser esperado.`);
  };

  const acoesDe = (e: EstornoEsperado, pequeno = true) => (<>
    {e.situacao === 'esperado' && <Botao pequeno={pequeno} variante="primario" onClick={() => setLigando(e)} disabled={ocupado}>Ligar à linha da fatura…</Botao>}
    {e.situacao === 'esperado' && <Botao pequeno={pequeno} onClick={() => setJanela({ estorno: e, inicial: formDoEstornoGravado(e) })} disabled={ocupado}>Corrigir</Botao>}
    {e.situacao === 'esperado' && <Botao pequeno={pequeno} variante={pequeno ? 'discreto' : 'secundario'} onClick={() => void comMotivo(e, 'cancelar')} disabled={ocupado}>Cancelar…</Botao>}
    {e.situacao === 'recebido' && <Botao pequeno={pequeno} variante={pequeno ? 'discreto' : 'secundario'} onClick={() => void comMotivo(e, 'desligar')} disabled={ocupado}>Desligar…</Botao>}
  </>);
  /** Abre a janela de anotar; `form` vem do botão "Esperar estorno" de uma linha da fatura, já preenchido. */
  const esperar = (form?: FormDoEstorno) => setJanela({ estorno: null, inicial: form || { ...FORM_DO_ESTORNO_VAZIO } });
  const itensDoFiltro = FILTROS_DOS_ESTORNOS.map(f => ({ id: f.id as string, rotulo: `${f.rotulo} (${contagem(f.id)})` }));
  const naoVieram = quantosNaoVieram > 0 && <Faixa tom="erro">{quantosNaoVieram === 1 ? '1 estorno não veio' : `${quantosNaoVieram} estornos não vieram`} depois de 2 faturas do banco. Cobre o fornecedor ou cancele o estorno com o motivo.</Faixa>;
  const naoLidos = erro && <Faixa tom="erro" acao={<Botao pequeno onClick={() => void aoMudar()}>Tentar de novo</Botao>}>Não foi possível ler os estornos esperados: {erro}</Faixa>;
  const nada = estornos && !visiveis.length && !erro ? (estornos.length ? 'Nenhum estorno neste filtro.' : 'Nenhum estorno esperado ainda.') : '';
  const janelas = (<>
    {janela && <JanelaDoEstorno estorno={janela.estorno} inicial={janela.inicial} cartoes={cartoes} lancamentos={lancamentos} currentUser={currentUser} onClose={() => setJanela(null)}
      aoSalvar={async () => { setJanela(null); await aoMudar(); }} />}
    {ligando && <JanelaDeLigarEstorno estorno={ligando} cartao={cartaoDe(ligando.cartao_id)} lancamentos={lancamentos} ligados={ligados} currentUser={currentUser} onClose={() => setLigando(null)}
      aoSalvar={async () => { setLigando(null); await aoMudar(); }} />}
  </>);
  const linhaDoCredito = (e: EstornoEsperado) => (e.credito_id ? lancamentos.find(l => l.id === e.credito_id) : undefined);
  return { filtro, setFiltro, itensDoFiltro, linhas, visiveis, nada, naoVieram, naoLidos, janelas, acoesDe, esperar, cartaoDe, linhaDoCredito, podeAnotar: cartoes.length > 0 };
}

// ═══ A seção (Tabela) ════════════════════════════════════════════════════════════════════════
export function EstornosEsperados({ est }: { est: EstornosDaTela }) {
  const { visiveis, nada } = est;
  return (
    <div className="acn-cart-fatura" data-teste="estornos-esperados">
      <h3>Estornos esperados<span className="acn-cart-previa">anote o que o fornecedor vai devolver e ligue a linha de crédito quando ela vier na fatura</span></h3>
      {est.naoVieram}
      {est.naoLidos}
      <div className="acn-cart-barra">
        <Chips rotulo="Estornos" ativo={est.filtro} onChange={est.setFiltro} itens={est.itensDoFiltro} />
        <Botao pequeno icone={mdiPlus} onClick={() => est.esperar()} disabled={!est.podeAnotar}>Esperar um estorno</Botao>
      </div>
      {nada && <p className="acn-fcad-dica">{nada}</p>}
      {visiveis.length > 0 && (
        <div className="acn-rolagem">
          <table className="acn-tabela acn-densa">
            <thead><tr><th>Estorno</th><th>Compra</th><th>Cartão</th><th>Esperado</th><th>Situação</th><th>Ações</th></tr></thead>
            <tbody>
              {visiveis.map(({ e, s }) => {
                const c = est.cartaoDe(e.cartao_id);
                const linha = est.linhaDoCredito(e);
                return (
                  <tr key={e.id} data-estorno={e.numero}>
                    <td><strong>{e.numero}</strong></td>
                    <td>{e.descricao}<div className="acn-fraco">{e.fornecedor && `${e.fornecedor} · `}compra de {diaBR(e.dia_compra)} · fatura de {nomeDoMes(e.fatura_ref)}</div></td>
                    <td>{c ? c.apelido : '—'}<div className="acn-fraco">{e.empresa}</div></td>
                    <td className="acn-fcad-num">{dinheiroBR(e.valor)}<div className="acn-fraco">{e.data_esperada ? `até ${diaBR(e.data_esperada)}` : 'sem data'}</div></td>
                    <td>
                      <Selo familia={s.tom} ponto={false}>{s.rotulo}</Selo>
                      {e.situacao === 'recebido' && <div className="acn-fraco">veio {dinheiroBR(e.valor_recebido)}{linha ? ` · ${linha.descricao || linha.fornecedor || 'linha da fatura'}` : ''}</div>}
                      {e.situacao === 'cancelado' && <div className="acn-fraco">{e.cancelado_motivo}</div>}
                    </td>
                    <td>
                      <div className="acn-fcad-acoes">{est.acoesDe(e)}</div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// ═══ O estorno ao lado da Lista ══════════════════════════════════════════════════════════════
export function FichaDoEstorno({ x: { e, s }, est }: { x: LinhaDeEstorno; est: EstornosDaTela }) {
  const c = est.cartaoDe(e.cartao_id), linha = est.linhaDoCredito(e);
  return (
    <div className="acn-cap-ficha acn-fin-corpo" data-estorno={e.numero}>
      <TituloVn selos={<Selo familia={s.tom} ponto={false}>{s.rotulo}</Selo>} sub={e.descricao}>{e.numero}</TituloVn>
      <DadosVn dados={[{ rotulo: 'Esperado', valor: dinheiroBR(e.valor) }, { rotulo: 'Data esperada', valor: e.data_esperada ? `até ${diaBR(e.data_esperada)}` : 'sem data' },
        ...(e.situacao === 'recebido' ? [{ rotulo: 'Veio', valor: dinheiroBR(e.valor_recebido), tom: s.tom === 'atencao' ? 'atencao' as const : undefined }] : [])]} />
      <AcoesVn>{est.acoesDe(e, false)}</AcoesVn>
      <CartaoVn titulo="A compra">
        {e.fornecedor && <LinhaVn nome="Fornecedor">{e.fornecedor}</LinhaVn>}
        <LinhaVn nome="Dia da compra">{diaBR(e.dia_compra)}</LinhaVn>
        <LinhaVn nome="Fatura da compra">{nomeDoMes(e.fatura_ref)}</LinhaVn>
        <LinhaVn nome="Cartão">{c ? c.apelido : '—'} · {e.empresa}</LinhaVn>
        {e.situacao === 'recebido' && linha && <LinhaVn nome="Linha da fatura">{linha.descricao || linha.fornecedor || 'linha da fatura'}</LinhaVn>}
        {e.situacao === 'cancelado' && <LinhaVn nome="Por que foi cancelado">{e.cancelado_motivo}</LinhaVn>}
      </CartaoVn>
    </div>
  );
}

// ═══ Anotar ou corrigir o estorno esperado ═══════════════════════════════════════════════════
function JanelaDoEstorno({ estorno, inicial, cartoes, lancamentos, currentUser, onClose, aoSalvar }: {
  estorno: EstornoEsperado | null; inicial: FormDoEstorno; cartoes: Cartao[]; lancamentos: LancamentoDoCartao[]; currentUser: UsuarioLogado; onClose: () => void; aoSalvar: () => Promise<void>;
}) {
  const hoje = hojeISO();
  const [f, setF] = useState<FormDoEstorno>(inicial);
  const [erro, setErro] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const muda = (p: Partial<FormDoEstorno>) => setF(x => ({ ...x, ...p }));
  const compras = lancamentos.filter(l => !l.estorno && l.cartao_id === f.cartao_id).sort((a, b) => b.dia_compra.localeCompare(a.dia_compra)).slice(0, 60);
  const cartao = cartoes.find(c => c.id === f.cartao_id);
  const escolherCompra = (id: string) => {
    const l = lancamentos.find(x => x.id === id);
    if (!l) { muda({ pagamento_id: '' }); return; }
    muda({ pagamento_id: l.id, cartao_id: l.cartao_id, descricao: f.descricao.trim() ? f.descricao : (l.descricao || (l.numero_pedido ? `Pedido ${l.numero_pedido}` : l.fornecedor)), fornecedor: f.fornecedor || l.fornecedor, dia_compra: l.dia_compra, valor: f.valor || (l.valor != null && l.valor > 0 ? String(l.valor) : '') });
  };
  const salvar = async () => {
    if (ocupado) return;
    const recusa = erroDoEstorno(f, hoje);
    setErro(recusa);
    if (recusa) return;
    setOcupado(true);
    const corpo = estorno ? { acao: 'editar', id: estorno.id, atualizado_em: estorno.atualizado_em, ...payloadDoEstorno(f) } : { acao: 'esperar', ...payloadDoEstorno(f) };
    const r = await gravarEstorno(corpo, currentUser);
    setOcupado(false);
    if (!r.ok) { setErro(r.erro); if (r.reler) { mostrarAviso(r.erro, 'erro'); await aoSalvar(); } return; }
    mostrarAviso(estorno ? `Estorno ${r.numero} corrigido.` : `Estorno ${r.numero} anotado.`, 'ok');
    await aoSalvar();
  };
  return (
    <JanelaDoCartao titulo={estorno ? `Corrigir o estorno ${estorno.numero}` : 'Esperar um estorno'} onClose={onClose}
      rodape={<><Botao variante="primario" onClick={() => void salvar()} disabled={ocupado}>{ocupado ? 'Salvando…' : 'Salvar'}</Botao><Botao onClick={onClose}>Cancelar</Botao></>}>
      <p className="acn-fcad-dica">{estorno ? 'Muda o valor, a data esperada e o texto. O cartão e o dia da compra ficam como foram anotados.' : 'Para uma devolução que o fornecedor vai fazer no cartão. Quando o crédito aparecer na fatura, lance-o (Lançar gasto no cartão, tipo "Estorno ou crédito") e ligue aqui.'}</p>
      {erro && <Faixa tom="erro">{erro}</Faixa>}
      <div className="acn-cart-pag">
        <label>Cartão da compra *
          <select className="acn-input" value={f.cartao_id} onChange={e => muda({ cartao_id: e.target.value, pagamento_id: '' })} disabled={ocupado || !!estorno}>
            <option value="">Escolha…</option>
            {cartoes.filter(c => c.ativo || c.id === f.cartao_id).map(c => <option key={c.id} value={c.id}>{nomeDoCartao(c)}</option>)}
          </select>
        </label>
        <label>Dia da compra no cartão *
          <input className="acn-input" type="date" max={hoje} value={f.dia_compra} onChange={e => muda({ dia_compra: e.target.value })} disabled={ocupado || !!estorno} />
        </label>
      </div>
      {!estorno && f.cartao_id && compras.length > 0 && (
        <label className="acn-fcad-campo"><span>Compra que já está na fatura (opcional: preenche o resto)</span>
          <select className="acn-input" value={f.pagamento_id} onChange={e => escolherCompra(e.target.value)} disabled={ocupado}>
            <option value="">Nenhuma: é uma compra que não está no sistema</option>
            {compras.map(l => <option key={l.id} value={l.id}>{diaBR(l.dia_compra)} · {l.descricao || l.numero_pedido || l.fornecedor || 'compra'}{l.valor != null ? ` · ${dinheiroBR(l.valor)}` : ''}</option>)}
          </select>
        </label>
      )}
      <label className="acn-fcad-campo"><span>De que compra é o estorno *</span><input className="acn-input" value={f.descricao} onChange={e => muda({ descricao: e.target.value })} disabled={ocupado} /></label>
      <label className="acn-fcad-campo"><span>Fornecedor</span><input className="acn-input" value={f.fornecedor} onChange={e => muda({ fornecedor: e.target.value })} disabled={ocupado} /></label>
      <div className="acn-cart-pag">
        <label>Valor esperado *<CampoMoeda className="acn-input" value={f.valor} onChange={(v: string) => muda({ valor: v })} /></label>
        <label>Data esperada (opcional)<input className="acn-input" type="date" min={f.dia_compra || undefined} value={f.data_esperada} onChange={e => muda({ data_esperada: e.target.value })} disabled={ocupado} /></label>
      </div>
      {cartao && !estorno && <p className="acn-cart-previa">Empresa: {cartao.empresa} (a do cartão). Fica vermelho se não vier em 2 faturas do banco depois da fatura da compra.</p>}
    </JanelaDoCartao>
  );
}

// ═══ Ligar o estorno à linha de crédito da fatura ═══════════════════════════════════════════
function JanelaDeLigarEstorno({ estorno, cartao, lancamentos, ligados, currentUser, onClose, aoSalvar }: {
  estorno: EstornoEsperado; cartao: Cartao | undefined; lancamentos: LancamentoDoCartao[]; ligados: ReadonlySet<string>; currentUser: UsuarioLogado; onClose: () => void; aoSalvar: () => Promise<void>;
}) {
  const candidatas = creditosParaLigar(estorno, lancamentos, ligados);
  const [escolhida, setEscolhida] = useState(() => candidatas.find(c => c.igual)?.lancamento.id || '');
  const [erro, setErro] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const salvar = async () => {
    if (ocupado || !escolhida) return;
    setOcupado(true);
    const r = await gravarEstorno({ acao: 'ligar', id: estorno.id, atualizado_em: estorno.atualizado_em, credito_id: escolhida }, currentUser);
    setOcupado(false);
    if (!r.ok) { setErro(r.erro); if (r.reler) { mostrarAviso(r.erro, 'erro'); await aoSalvar(); } return; }
    if (r.avisos.includes('valor_diferente')) {
      const linha = lancamentos.find(l => l.id === escolhida);
      mostrarAviso(`Estorno ${r.numero} ligado, mas veio ${dinheiroBR(linha ? dinheiroDaLinha(linha) : null)} e o esperado era ${dinheiroBR(estorno.valor)}. Confira a diferença com o fornecedor.`, 'atencao');
    } else {
      mostrarAviso(`Estorno ${r.numero} ligado à linha da fatura.`, 'ok');
    }
    await aoSalvar();
  };
  return (
    <JanelaDoCartao titulo={`Ligar o estorno ${estorno.numero} à fatura`} onClose={onClose}
      rodape={<><Botao variante="primario" onClick={() => void salvar()} disabled={ocupado || !escolhida}>{ocupado ? 'Ligando…' : 'Ligar'}</Botao><Botao onClick={onClose}>Cancelar</Botao></>}>
      <p className="acn-fcad-dica">Esperado: <strong>{dinheiroBR(estorno.valor)}</strong> de {estorno.descricao}{cartao ? ` · cartão ${cartao.apelido}` : ''}. Escolha a linha de crédito que veio na fatura; a de valor igual vem primeiro.</p>
      {erro && <Faixa tom="erro">{erro}</Faixa>}
      {!candidatas.length && <Faixa tom="info">Não há linha de estorno deste cartão sobrando. Lance o crédito que veio na fatura (Lançar gasto no cartão, tipo "Estorno ou crédito") e volte aqui.</Faixa>}
      {candidatas.map(({ lancamento: l, igual }) => (
        <label className="acn-cart-linha" key={l.id}>
          <input type="radio" name="credito-do-estorno" checked={escolhida === l.id} onChange={() => setEscolhida(l.id)} disabled={ocupado} />
          <span>{diaBR(l.dia_compra)} · {l.descricao || l.fornecedor || 'estorno'} · fatura de {l.faturas[0] ? nomeDoMes(l.faturas[0].fatura_mes) : '—'} · <strong>{dinheiroBR(dinheiroDaLinha(l))}</strong></span>
          {igual ? <Selo familia="ok" ponto={false}>valor igual</Selo> : <Selo familia="atencao" ponto={false}>valor diferente</Selo>}
        </label>
      ))}
    </JanelaDoCartao>
  );
}

// ═══ Corrigir o valor da linha que uma assinatura gerou ═════════════════════════════════════
export function JanelaDoValorDaLinha({ lancamento, valorAtual, currentUser, onClose, aoSalvar }: {
  lancamento: LancamentoDoCartao; valorAtual: number | null; currentUser: UsuarioLogado; onClose: () => void; aoSalvar: () => Promise<void>;
}) {
  const [valor, setValor] = useState(valorAtual != null ? valorAtual.toFixed(2) : '');
  const [erro, setErro] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const salvar = async () => {
    if (ocupado) return;
    const v = Number(valor);
    if (!(v > 0) || Math.round(v * 100) / 100 !== v) { setErro('Diga o valor que o banco cobrou (maior que zero, com até dois centavos).'); return; }
    if (valorAtual != null && Math.round(v * 100) === Math.round(valorAtual * 100)) { onClose(); return; }
    if (valorAtual != null && Math.abs(v - valorAtual) > valorAtual * 0.5 && !(await confirmar(`O valor passa de ${dinheiroBR(valorAtual)} para ${dinheiroBR(v)}: mais de 50% de diferença. Confira com o PDF do banco. Corrigir mesmo assim?`))) return;
    setOcupado(true);
    const r = await corrigirValorDaLinha(lancamento.id, v, valorAtual, currentUser);
    setOcupado(false);
    if (!r.ok) { setErro(r.erro); if (r.reler) { mostrarAviso(r.erro, 'erro'); await aoSalvar(); } return; }
    mostrarAviso(`Valor da linha corrigido para ${dinheiroBR(v)}.`, 'ok');
    await aoSalvar();
  };
  return (
    <JanelaDoCartao titulo="Corrigir o valor da assinatura na fatura" onClose={onClose}
      rodape={<><Botao variante="primario" onClick={() => void salvar()} disabled={ocupado}>{ocupado ? 'Salvando…' : 'Corrigir o valor'}</Botao><Botao onClick={onClose}>Cancelar</Botao></>}>
      <p className="acn-fcad-dica">{lancamento.descricao}. A linha nasceu com o valor combinado na assinatura; ponha o que o PDF do banco cobrou. Só vale com a fatura aberta. Se a assinatura é de valor que muda, o mês seguinte já nasce com este.</p>
      {erro && <Faixa tom="erro">{erro}</Faixa>}
      <label className="acn-fcad-campo"><span>Valor cobrado *</span><CampoMoeda className="acn-input" value={valor} onChange={(v: string) => setValor(v)} /></label>
    </JanelaDoCartao>
  );
}
