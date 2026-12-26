// A parte "Frete da Logística" dos conhecimentos de frete: a célula da lista, o quadro da janela do CT-e e a janela de ligar.
import { useState } from 'react';
import { Botao, Faixa, Selo } from './Interface';
import { JanelaFis } from './FiscalPecasVn';
import { ParteVn } from './VisualNovo';
import { pedirTexto } from './Feedback';
import { dinheiro, dataCurta } from './FiscalEntradaComum';
import { gravarLigacaoDeFrete, type LidoDoFrete } from './FreteCteDados';
import { nomeDoFrete, sugerirFretes, comparacaoDoFrete, type Comparacao, type CteParaFrete, type FreteDaLogistica, type Ligacao } from './FreteCte';

export const SeloDaComparacao = ({ c, verValores }: { c: Comparacao; verValores: boolean }) => {
  if (c.situacao === 'nao_confere') return <Selo familia="neutro" ponto={false}>Sem valor para comparar</Selo>;
  const sinal = c.pct! > 0 ? '+' : '';
  return <Selo familia={c.situacao === 'dentro' ? 'ok' : 'erro'} ponto={false}>{c.situacao === 'dentro' ? 'Bate com o cotado' : `Diferente do cotado ${sinal}${String(c.pct).replace('.', ',')}%${verValores ? ` (${dinheiro(c.diferenca)})` : ''}`}</Selo>;
};

const freteDo = (l: LidoDoFrete | null, chave: string): { lig: Ligacao; frete: FreteDaLogistica | null } | null => {
  const lig = l?.lido?.ligacoes.find(x => x.chave === chave);
  return lig ? { lig, frete: l!.lido!.fretes.find(f => f.id === lig.frete_id) ?? null } : null;
};

/** Na lista: o frete ligado com o selo, ou o botão de ligar (só o que é pago por nós e não foi cancelado). */
export function CelulaDoFrete({ cte, todos, canceladas, leitura, pagoPorNos, verValores, onLigar }: {
  cte: CteParaFrete; todos: CteParaFrete[]; canceladas: Set<string>; leitura: LidoDoFrete | null; pagoPorNos: boolean; verValores: boolean; onLigar: () => void;
}) {
  if (!leitura) return <span className="acn-fraco">Lendo…</span>;
  if (!leitura.lido) return <Selo familia="neutro" ponto={false}>Não conferido</Selo>;
  const achado = freteDo(leitura, cte.chave);
  if (achado) {
    const comp = comparacaoDoFrete(achado.lig.frete_id, leitura.lido, todos, canceladas);
    return <><SeloDaComparacao c={comp} verValores={verValores} /><div className="acn-fraco">{achado.frete ? nomeDoFrete(achado.frete) : 'frete não encontrado'}</div></>;
  }
  if (!pagoPorNos || canceladas.has(cte.chave)) return <span className="acn-fraco">—</span>;
  return <Botao pequeno onClick={onLigar}>Ligar a um frete</Botao>;
}

/** Na Lista, só o selo: ligar é na ficha ao lado. */
export function SeloDoFreteNaLista({ cte, todos, canceladas, leitura, pagoPorNos, verValores }: { cte: CteParaFrete; todos: CteParaFrete[]; canceladas: Set<string>; leitura: LidoDoFrete | null; pagoPorNos: boolean; verValores: boolean }) {
  if (!leitura) return null;
  if (!leitura.lido) return <Selo familia="neutro" ponto={false}>Frete não conferido</Selo>;
  const achado = freteDo(leitura, cte.chave);
  if (achado) return <SeloDaComparacao c={comparacaoDoFrete(achado.lig.frete_id, leitura.lido, todos, canceladas)} verValores={verValores} />;
  return pagoPorNos && !canceladas.has(cte.chave) ? <Selo familia="atencao" ponto={false}>Sem frete ligado</Selo> : null;
}

/** Na janela do CT-e. */
export function QuadroDoFrete({ cte, todos, canceladas, leitura, pagoPorNos, verValores, onLigar, onMudou }: {
  cte: CteParaFrete; todos: CteParaFrete[]; canceladas: Set<string>; leitura: LidoDoFrete | null; pagoPorNos: boolean; verValores: boolean; onLigar: () => void; onMudou: () => void;
}) {
  const [erro, setErro] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const achado = freteDo(leitura, cte.chave);
  const desligar = async () => {
    const motivo = await pedirTexto('Por que desligar este conhecimento do frete? (5 letras ou mais; fica no histórico)');
    if (motivo == null) return;
    if (motivo.trim().length < 5) { setErro('Diga o motivo (5 letras ou mais). Nada foi gravado.'); return; }
    setOcupado(true); setErro('');
    const r = await gravarLigacaoDeFrete({ acao: 'desligar', chave: cte.chave, motivo: motivo.trim() });
    setOcupado(false);
    if (!r.ok) { setErro(r.erro); return; }
    onMudou();
  };
  return (
    <div data-frete-da-logistica="1"><ParteVn titulo="Frete da Logística"><div className="acn-fcad-resultado">
      {leitura?.erro && <Faixa tom="erro">Não foi possível ler os fretes ({leitura.erro}).</Faixa>}
      {erro && <Faixa tom="erro">{erro}</Faixa>}
      {!leitura ? <p className="acn-fcad-dica">Lendo…</p>
        : achado ? (() => {
          const comp = comparacaoDoFrete(achado.lig.frete_id, leitura.lido!, todos, canceladas);
          return (<>
            <div className="acn-fcad-achado"><SeloDaComparacao c={comp} verValores={verValores} /><span>{achado.frete ? nomeDoFrete(achado.frete) : 'frete não encontrado'} · ligado por {achado.lig.por || '—'} em {dataCurta(achado.lig.ligado_em.slice(0, 10))}</span></div>
            {verValores && comp.cotado != null && <p className="acn-fcad-dica">Cotado {dinheiro(comp.cotado)} · cobrado nos conhecimentos ligados {comp.cobrado == null ? '—' : dinheiro(comp.cobrado)} · tolerância {leitura.lido!.tolerancia ?? '—'}%</p>}
            <Botao pequeno variante="discreto" disabled={ocupado} onClick={desligar}>Desligar do frete</Botao>
          </>);
        })()
        : !leitura.lido ? null
        : !pagoPorNos ? <p className="acn-fcad-dica">Este frete não é pago por nós: não se compara.</p>
        : canceladas.has(cte.chave) ? <p className="acn-fcad-dica">Conhecimento cancelado.</p>
        : <Botao pequeno variante="primario" onClick={onLigar}>Ligar a um frete da Logística</Botao>}
    </div></ParteVn></div>
  );
}

export function JanelaDeLigarFrete({ cte, leitura, onClose, onLigou }: { cte: CteParaFrete; leitura: LidoDoFrete; onClose: () => void; onLigou: () => void }) {
  const [busca, setBusca] = useState('');
  const [erro, setErro] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const lido = leitura.lido!;
  const sugeridos = sugerirFretes(cte, lido.fretes, lido.tolerancia).slice(0, 5);
  const q = busca.trim().toLowerCase();
  const resto = q ? lido.fretes.filter(f => nomeDoFrete(f).toLowerCase().includes(q)).slice(0, 20) : [];
  const ligar = async (freteId: string) => {
    if (ocupado) return;
    setOcupado(true); setErro('');
    const r = await gravarLigacaoDeFrete({ acao: 'ligar', chave: cte.chave, frete_id: freteId });
    setOcupado(false);
    if (!r.ok) { setErro(r.erro); return; }
    onLigou();
  };
  const linha = (f: FreteDaLogistica, motivos?: string[]) => (
    <div key={f.id} className="acn-fcad-achado" data-frete={f.id}>
      <Botao pequeno variante="primario" disabled={ocupado} onClick={() => void ligar(f.id)}>Ligar</Botao>
      <span>{nomeDoFrete(f)} · {f.status} · pedido em {dataCurta(f.criado_em.slice(0, 10))}{f.valor != null ? ` · cotado ${dinheiro(f.valor)}` : ''}{motivos ? <em className="acn-fraco"> ({motivos.join(', ')})</em> : null}</span>
    </div>
  );
  return (
    <JanelaFis titulo={`Ligar o CT-e ${cte.numero} a um frete`} onClose={onClose} rodape={<Botao onClick={onClose}>Fechar</Botao>}>
      <p className="acn-fcad-dica">{cte.emitente_nome || '—'} · {dataCurta(cte.emissao_dia)}{cte.destino ? ` · destino ${cte.destino}` : ''}</p>
      {erro && <Faixa tom="erro">{erro}</Faixa>}
      <ParteVn titulo="Parecidos"><div className="acn-fcad-resultado">
        {sugeridos.length ? sugeridos.map(s => linha(s.frete, s.motivos)) : <p className="acn-fcad-dica">Nenhum frete parecido. Procure abaixo.</p>}
      </div></ParteVn>
      <input className="acn-input acn-fis-larga" type="search" value={busca} onChange={e => setBusca(e.target.value)} aria-label="Buscar frete" placeholder="Transportadora, destino, OP…" />
      {q ? <div className="acn-fcad-resultado">{resto.length ? resto.map(f => linha(f)) : <p className="acn-fcad-dica">Nenhum frete com “{busca}”.</p>}</div> : null}
    </JanelaFis>
  );
}
