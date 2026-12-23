// ─────────────────────────────────────────────────────────────────────
// "Carga do PCP" (PCP 6.4, D15 do Matheus: só contar): quantas OPs chegam ao PCP e quantas saem dele por semana, por tipo de projeto. Não diz o que cabe numa semana (isso só sairia de BOX e
// equipes informados pela Produção). As regras da conta estão em CargaDoPcp.ts. Só leitura; leitura recusada nunca vira "nenhuma OP chegou".
// ─────────────────────────────────────────────────────────────────────
import React, { useEffect, useMemo, useState } from 'react';
import { Botao, Chips, Faixa, Selo, hojeISO } from './Interface';
import {
  ultimasSemanas, contarPorSemana, tiposEncontrados, mediaDasSemanasFechadas, saldoDaSemana, textoDoNumero, primeiroDiaDaCarga, type OpDaCarga, type Contagem, SEM_TIPO,
} from './CargaDoPcp';
import { lerCargaDoPcp } from './CargaDoPcpDados';

const SEMANAS_MOSTRADAS = 12;
type Estado = { ops: OpDaCarga[] | null; erro: string; carregando: boolean };

function useCargaDoPcp(primeiroDia: string): [Estado, () => void] {
  const [estado, setEstado] = useState<Estado>({ ops: null, erro: '', carregando: true });
  const [tentativa, setTentativa] = useState(0);
  useEffect(() => {
    let vivo = true;   // a resposta de uma leitura antiga não toma o lugar da nova
    setEstado((e) => ({ ...e, carregando: true }));
    lerCargaDoPcp(primeiroDia)
      .then((ops) => { if (vivo) setEstado({ ops, erro: '', carregando: false }); })
      .catch((e: unknown) => { if (vivo) setEstado({ ops: null, erro: String((e as { message?: string })?.message || e), carregando: false }); });
    return () => { vivo = false; };
  }, [primeiroDia, tentativa]);
  return [estado, () => setTentativa((n) => n + 1)];
}

function Celula({ c, mostrarTipos }: { c: Contagem; mostrarTipos: boolean }) {
  if (!c.ops) return <span className="acn-fraco">0</span>;
  return (
    <div>
      <strong>{c.ops}</strong> <span className="acn-fraco">{c.ops === 1 ? 'OP' : 'OPs'} · {c.unidades} {c.unidades === 1 ? 'unidade' : 'unidades'}</span>
      {mostrarTipos && (
        <div className="acn-selos">
          {Object.entries(c.porTipo).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'pt-BR')).map(([tipo, n]) => <Selo key={tipo} familia="neutro" ponto={false}>{tipo}: {n}</Selo>)}
        </div>
      )}
    </div>
  );
}

export default function CargaDoPcpTela() {
  const hoje = hojeISO();
  const semanas = useMemo(() => ultimasSemanas(hoje, SEMANAS_MOSTRADAS), [hoje]);
  const [{ ops, erro, carregando }, lerDeNovo] = useCargaDoPcp(primeiroDiaDaCarga(semanas));
  const [tipo, setTipo] = useState('todos');

  const linhasDeTodos = useMemo(() => (ops ? contarPorSemana(ops, semanas) : []), [ops, semanas]);
  const tipos = useMemo(() => tiposEncontrados(linhasDeTodos), [linhasDeTodos]);
  const tipoValido = tipo === 'todos' || tipos.includes(tipo) ? tipo : 'todos';
  const linhas = useMemo(() => {
    if (!ops) return [];
    if (tipoValido === 'todos') return linhasDeTodos;
    return contarPorSemana(ops.filter((o) => (String(o.tipo_projeto || '').trim() || SEM_TIPO) === tipoValido), semanas);
  }, [ops, linhasDeTodos, tipoValido, semanas]);
  const media = useMemo(() => mediaDasSemanasFechadas(linhas), [linhas]);
  const atual = linhas.find((l) => l.semana.emCurso);

  return (
    <div className="sec-card" data-teste="rel-carga-pcp">
      <div className="sec-hdr"><span>Carga do PCP por semana</span></div>
      <div className="sec-body">
        <div className="acn-ajuda">
          Quantas OPs <strong>chegam</strong> ao PCP e quantas <strong>saem</strong> dele em cada semana (de segunda a domingo), por tipo de projeto. É só contagem: o sistema <strong>não diz o que cabe</strong> numa
          semana, porque isso depende de BOX e equipes que a Produção ainda não informou. &quot;Chegaram&quot; é a entrada na fila do PCP; &quot;liberadas ao kiting&quot; é quando o PCP libera a lista de material; &quot;foram à
          produção&quot; é quando ele libera a produção. A OP que nasce direto no Telecom (rádio sem veículo) não passa pelo PCP e não entra. A semana em curso aparece, mas fica fora da média.
          Unidades = a quantidade da OP (sem quantidade conta 1).
        </div>
        {tipos.length > 1 && (
          <div className="acn-filtros"><Chips rotulo="Tipo de projeto" ativo={tipoValido} onChange={setTipo} itens={[{ id: 'todos', rotulo: 'Todos' }, ...tipos.map((t) => ({ id: t, rotulo: t }))]} /></div>
        )}
        {erro && (
          <Faixa tom="erro" acao={<Botao pequeno onClick={lerDeNovo}>Tentar de novo</Botao>}>
            Não foi possível ler as OPs do PCP ({erro}). Isto NÃO quer dizer que não chegou nenhuma.
          </Faixa>
        )}
        {carregando ? <div className="acn-empty">Carregando…</div> : erro || !ops ? null : (
          <>
            <div className="acn-kpis" data-teste="carga-kpis">
              <div className="acn-kpi"><span className="rot">Chegam por semana</span><span className="val acn-num" data-teste="carga-media-chegam">{textoDoNumero(media.chegam)}</span><span className="sub">OPs, média de {media.semanas} semanas fechadas</span></div>
              <div className="acn-kpi"><span className="rot">Saem para o kiting</span><span className="val acn-num" data-teste="carga-media-kiting">{textoDoNumero(media.saemParaKiting)}</span><span className="sub">OPs por semana, na mesma média</span></div>
              <div className="acn-kpi"><span className="rot">Vão à produção</span><span className="val acn-num">{textoDoNumero(media.vaoParaProducao)}</span><span className="sub">OPs por semana, na mesma média</span></div>
              <div className="acn-kpi"><span className="rot">Semana em curso</span><span className="val acn-num" data-teste="carga-atual">{atual ? `${atual.chegaram.ops} / ${atual.liberadas.ops}` : '—'}</span><span className="sub">chegaram / liberadas ao kiting até agora</span></div>
            </div>
            <div className="acn-rolagem">
              <table className="acn-tabela acn-densa" data-teste="carga-semanas">
                <thead><tr><th>Semana</th><th>Chegaram ao PCP</th><th>Liberadas ao kiting</th><th>Foram à produção</th><th>Entrou − saiu</th></tr></thead>
                <tbody>
                  {[...linhas].reverse().map((l) => {
                    const saldo = saldoDaSemana(l);
                    return (
                      <tr key={l.semana.inicio} className={l.semana.emCurso ? 'acn-linha-marca' : undefined} data-teste="carga-linha">
                        <td><strong>{l.semana.rotulo}</strong>{l.semana.emCurso && <> <Selo familia="info" ponto={false}>em curso</Selo></>}</td>
                        <td><Celula c={l.chegaram} mostrarTipos={tipoValido === 'todos'} /></td>
                        <td><Celula c={l.liberadas} mostrarTipos={tipoValido === 'todos'} /></td>
                        <td><Celula c={l.naProducao} mostrarTipos={tipoValido === 'todos'} /></td>
                        <td className="acn-num" title="Chegaram menos liberadas ao kiting: positivo = entrou mais do que saiu">{saldo > 0 ? `+${saldo}` : saldo}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
