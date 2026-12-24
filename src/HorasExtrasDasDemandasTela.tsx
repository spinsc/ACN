// "Hora extra nas demandas, por pessoa" (24/12/2026): quadro do relatório Dem. Avulsas. As contas estão em HorasExtrasDasDemandas.ts e a leitura em HorasExtrasDasDemandasDados.ts.
import React, { useEffect, useState } from 'react';
import { Botao, Faixa } from './Interface';
import { fmtTempo } from './HorarioDemanda';
import { horaExtraPorPessoa, type HoraExtraDaPessoa } from './HorasExtrasDasDemandas';
import { lerTrabalhosComRelogio } from './HorasExtrasDasDemandasDados';

const diaBR = (dia: string) => dia.split('-').reverse().join('/');

/** `periodo` muda a cada "Filtrar" do relatório: é ele que manda ler de novo. */
export default function HorasExtrasDasDemandas({ periodo }: { periodo: { ini: string; fim: string } }) {
  const [pessoas, setPessoas] = useState<HoraExtraDaPessoa[] | null>(null);
  const [erro, setErro] = useState('');
  const [tentativa, setTentativa] = useState(0);
  useEffect(() => {
    let vivo = true;   // a resposta de um período antigo não toma o lugar da do novo
    setPessoas(null); setErro('');
    lerTrabalhosComRelogio()
      .then(t => { if (vivo) setPessoas(horaExtraPorPessoa(t, periodo.ini, periodo.fim, new Date())); })
      .catch((e: unknown) => { if (vivo) setErro(String((e as { message?: string })?.message || e)); });
    return () => { vivo = false; };
  }, [periodo, tentativa]);

  return (
    <div className="sec-card acn-rel-hx" data-teste="rel-hora-extra-demandas">
      <div className="sec-hdr">Hora extra nas demandas, por pessoa</div>
      <div className="sec-body acn-rolagem">
        <div className="acn-ajuda">
          O tempo trabalhado em demandas gerais e em pedidos de desenvolvimento fora do expediente (segunda a sexta, 8:00 às 17:48), de quem iniciou ou retomou a tarefa nesses horários. É só a marcação do
          tempo: <strong>não é a hora extra aprovada pelo gestor nem o ponto</strong>, e não se soma a eles.
        </div>
        {erro ? (
          <Faixa tom="erro" acao={<Botao pequeno onClick={() => setTentativa(n => n + 1)}>Tentar de novo</Botao>}>Não foi possível ler as demandas ({erro}). Isto NÃO quer dizer que ninguém fez hora extra.</Faixa>
        ) : !pessoas ? <div className="acn-empty">Carregando...</div>
          : !pessoas.length ? <div className="acn-empty">Nenhuma hora extra marcada em demandas neste período.</div> : (
            <table className="acn-tabela"><thead><tr><th>Pessoa</th><th>Hora extra</th><th>Em quê</th></tr></thead>
              <tbody>{pessoas.map(p => (
                <tr key={p.nome}>
                  <td><strong className="acn-forte">{p.nome}</strong></td>
                  <td className="acn-num">{fmtTempo(p.ms)}</td>
                  <td className="acn-texto-longo">{p.partes.map(x => <div key={x.chave}>{x.titulo} <span className="acn-fraco">· {x.onde} · {fmtTempo(x.ms)} · {x.dias.map(diaBR).join(', ')}</span></div>)}</td>
                </tr>
              ))}</tbody></table>
          )}
      </div>
    </div>
  );
}
