// PCP 4.3 (D8 do Matheus, 16/12/2026): as OPs que o PCP devolveu ao Comercial e ainda não voltaram — o chip "Aguardando o Comercial" da triagem. Elas saem da fila do PCP, então têm lista à parte, só de leitura.
import React from 'react';
import { bancoPcp as supabase } from './banco';
import { LinkOpl, VeiculoOuEnvio } from './AcnTabShared';
import { Faixa, Selo } from './Interface';
import type { Opl } from './OpTipo';
import type { UsuarioLogado } from './UsuarioLogado';

export type OpNoComercial = Opl & { devolvidaEm: string; devolvidaPor: string | null };

const COLUNAS = 'id,opl,cliente_nome,modelo,chassi,placa,tipo_projeto,fluxo_entrega,quantidade,obs_devolucao,data_prevista_entrega,veiculo_id,status_geral';

/** Só as que o PCP devolveu (quem devolveu vem do histórico da OP). Leitura recusada devolve `erro`, nunca "nenhuma". */
export async function lerAguardandoComercial(): Promise<{ linhas: OpNoComercial[]; erro: string }> {
  const ops = await supabase.from('oples').select(COLUNAS).eq('status_geral', 'Devolvida Comercial');
  if (ops.error) return { linhas: [], erro: ops.error.message };
  const lidas = (ops.data || []) as unknown as Opl[];
  if (!lidas.length) return { linhas: [], erro: '' };
  const logs = await supabase.from('logs_movimentacao_opl').select('opl_id,setor,usuario_nome,data_hora')
    .in('opl_id', lidas.map(o => String(o.id))).eq('status_novo', 'Devolvida Comercial').order('data_hora', { ascending: false });
  if (logs.error) return { linhas: [], erro: logs.error.message };
  const ultima = new Map<string, { setor: string | null; usuario_nome: string | null; data_hora: string | null }>();
  for (const l of logs.data || []) if (!ultima.has(String(l.opl_id))) ultima.set(String(l.opl_id), l);
  return {
    linhas: lidas.flatMap(o => {
      const u = ultima.get(String(o.id));
      return u?.setor === 'PCP' ? [{ ...o, devolvidaEm: String(u.data_hora || ''), devolvidaPor: u.usuario_nome } as OpNoComercial] : [];
    }).sort((a, b) => a.devolvidaEm.localeCompare(b.devolvidaEm)),   // a que espera há mais tempo primeiro
    erro: '',
  };
}

const quando = (iso: string) => (iso ? new Date(iso).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '—');

export function TabelaAguardandoComercial({ linhas, erro, currentUser }: { linhas: OpNoComercial[]; erro: string; currentUser: UsuarioLogado }) {
  if (erro) return <Faixa tom="erro">Não foi possível ler o que está com o Comercial ({erro}). Isso não quer dizer que nada esteja lá.</Faixa>;
  if (!linhas.length) return <div className="acn-empty">Nenhuma OP devolvida pelo PCP está com o Comercial.</div>;
  return (
    <table className="acn-tabela acn-densa" data-teste="aguardando-comercial">
      <thead><tr><th>OP / Cliente</th><th>Veículo</th><th>Tipo Projeto</th><th>Motivo da devolução</th><th>Devolvida</th></tr></thead>
      <tbody>
        {linhas.map(o => (
          <tr key={o.id}>
            <td><LinkOpl opl={o} currentUser={currentUser} /><div className="acn-pcp-cliente">{o.cliente_nome || '—'}</div></td>
            <td className="acn-eng-veic"><VeiculoOuEnvio o={o} /></td>
            <td className="acn-eng-tipo">{o.tipo_projeto}</td>
            <td className="acn-texto-medio">{o.obs_devolucao || '—'}</td>
            <td><Selo familia="atencao" ponto={false}>{quando(o.devolvidaEm)}</Selo>{o.devolvidaPor && <div className="acn-fraco">por {o.devolvidaPor}</div>}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
