// Triagem do PCP, filtro "Acompanhando" (item 1.8, 16/12/2026): o que NÃO pede ação do PCP — as OPs liberadas e ainda não iniciadas (uma linha por venda) e as que foram
// direto ao Telecom ou ao Almoxarifado sem passar pelo PCP. Só tela; a leitura está em `PcpAcompanhandoDados.ts`.
import { LinkOpl, VeiculoOuEnvio } from './AcnTabShared';
import { LinkLote } from './OpLote';
import { statusComQuemSepara } from './SeparacaoEnvio';
import { situacaoDoPrazo } from './AlmoxFila';
import { agruparAcompanhadas } from './PcpAbas';
import { Faixa, Selo, diaBR } from './Interface';
import type { Opl } from './OpTipo';
import type { UsuarioLogado } from './UsuarioLogado';

const Prazo = ({ dia, hoje }: { dia: string | null | undefined; hoje: string }) => {
  const s = situacaoDoPrazo(dia, hoje);
  if (!s.dia) return <span className="acn-fraco">sem prazo</span>;
  return <>{diaBR(dia)}{s.tom !== 'neutro' && <div><Selo familia={s.tom === 'erro' ? 'erro' : 'atencao'} ponto={false}>{s.aviso}</Selo></div>}</>;
};

/** O que se diz antes das linhas: que nada pede ação, a leitura que falhou, carregando ou nada. O mesmo na Lista e na Tabela. */
export function AvisoDoAcompanhando({ erro, lendo, vazio, semLiberadas }: { erro: string; lendo: boolean; vazio: boolean; semLiberadas: boolean }) {
  return (
    <div className="acn-pcp-aviso">
      Nada aqui pede ação sua: é só para acompanhar o que já saiu do PCP e ainda não começou.
      {erro && <Faixa tom="erro">Não foi possível ler as OPs liberadas ({erro}). Isso não quer dizer que não haja nenhuma esperando.</Faixa>}
      {!erro && lendo && semLiberadas && <div className="acn-empty">Carregando...</div>}
      {!erro && !lendo && vazio && <div className="acn-empty">Nenhuma OP liberada esperando começar.</div>}
    </div>
  );
}

export function TabelaAcompanhando({ liberadas, erro, lendo, diretas, hoje, currentUser }: {
  liberadas: Opl[]; erro: string; lendo: boolean; diretas: Opl[]; hoje: string; currentUser: UsuarioLogado;
}) {
  const grupos = agruparAcompanhadas(liberadas, hoje);
  return (
    <div data-teste="acompanhando">
      <AvisoDoAcompanhando erro={erro} lendo={lendo} vazio={!grupos.length && !diretas.length} semLiberadas={!liberadas.length} />
      {grupos.length > 0 && (
        <table className="acn-tabela acn-densa" data-teste="acompanhando-liberadas">
          <thead><tr><th>OP / Cliente</th><th>Falta começar</th><th>Carro</th><th>Liberada há</th><th>Prazo</th></tr></thead>
          <tbody>
            {grupos.map((g) => (
              <tr key={g.base}>
                <td>
                  {g.unidades.length > 1
                    ? <><LinkLote base={g.base} currentUser={currentUser} /> <Selo familia="marca" ponto={false}>{g.unidades.length} unidades</Selo></>
                    : <LinkOpl opl={g.unidades[0]} currentUser={currentUser} />}
                  <div className="acn-pcp-cliente">{g.clientes}</div>
                </td>
                <td className="acn-texto-medio">{g.situacao}</td>
                <td className="acn-texto-medio">{g.carro}</td>
                <td>{g.liberadaHaDias === null ? '—' : g.liberadaHaDias === 0 ? 'hoje' : g.liberadaHaDias === 1 ? '1 dia' : `${g.liberadaHaDias} dias`}</td>
                <td className="acn-pcp-prazo"><Prazo dia={g.prazo} hoje={hoje} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {diretas.length > 0 && (
        <table className="acn-tabela acn-densa" data-teste="acompanhando-diretas">
          <thead><tr><th>OP / Cliente</th><th>Veículo</th><th>Onde está</th><th>Prazo</th></tr></thead>
          <tbody>
            {diretas.map((o) => (
              <tr key={o.id}>
                <td><LinkOpl opl={o} currentUser={currentUser} /><div className="acn-pcp-cliente">{o.cliente_nome || '—'}</div></td>
                <td className="acn-eng-veic"><VeiculoOuEnvio o={o} semAlertaDeIdentificacao /></td>
                <td><Selo familia="info" ponto={false}>{statusComQuemSepara(o.status_geral, o)}</Selo><div className="acn-fraco">sem passar pelo PCP</div></td>
                <td className="acn-pcp-prazo"><Prazo dia={o.data_prevista_entrega} hoje={hoje} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
