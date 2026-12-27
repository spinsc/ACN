// AJUSTES ANTIGOS — os pedidos de antes de as demandas virarem uma coisa só (demandas_setoriais com [AJUSTE] na descrição). Só recebem observação.
// Parte de Demandas gerais (AjustesProjetoTab.tsx), que os lê. Visual novo: etapa 26 do PLANO_VISUAL_NOVO.md (27/12/2026).
import React, { useEffect, useRef, useState } from 'react';
import { mdiContentSaveOutline } from '@mdi/js';
import { bancoDemandas as supabase } from './banco';
import type { Database } from './banco/tipos.demandas';
import { logChange, useMarkAsRead } from './AuditSystem';
import { Botao, Selo } from './Interface';
import { marcarDetalheGravado } from './JanelaFecharFora';
import type { UsuarioLogado } from './UsuarioLogado';
import { CartaoVn, DadosVn, ParteVn, TituloVn } from './VisualNovo';
import { JanelaVn } from './VisualNovoJanela';
import { ItemVn, ListaDetalhe } from './VisualNovoLista';
import { useVistoAoSair } from './VisualNovoUso';

export type Ajuste = Database['public']['Tables']['demandas_setoriais']['Row'];
type LogDoAjuste = { texto?: string; usuario?: string; hora?: string };

const logsDe = (a: Ajuste): LogDoAjuste[] => (Array.isArray(a.logs_demanda) ? a.logs_demanda : []);
const textoDe = (a: Ajuste) => a.descricao?.replace('[AJUSTE] ', '') || '—';
const fmtDt = (d: string | null | undefined) => d ? new Date(d).toLocaleString('pt-BR') : '—';
const fmtH = (h: unknown) => h != null ? Number(h).toFixed(1) + 'h' : '—';
const tempoDecorrido = (inicio: string) => {
  const diff = Math.floor((Date.now() - new Date(inicio).getTime()) / 1000);
  const dois = (n: number) => Math.floor(n).toString().padStart(2, '0');
  return `${dois(diff / 3600)}:${dois((diff % 3600) / 60)}:${dois(diff % 60)}`;
};
// prioridade alta vermelha, média âmbar, baixa verde, como sempre foi: ela está escrita na primeira linha do histórico
const prioridadeDe = (a: Ajuste) => {
  const texto = logsDe(a)[0]?.texto || '', p = texto.toLowerCase();
  const familia = p.includes('prioridade: alta') ? 'erro' : p.includes('prioridade: media') ? 'atencao' : p.includes('prioridade: baixa') ? 'ok' : 'neutro';
  return <Selo familia={familia} ponto={false}>{texto.match(/Prioridade:\s*(\w+)/)?.[1] ?? 'Normal'}</Selo>;
};
const situacaoDe = (a: Ajuste) => <Selo familia={a.status === 'Concluido' ? 'ok' : a.status === 'Em Andamento' ? 'info' : 'atencao'} ponto={false}>{a.status}</Selo>;
const setorDe = (a: Ajuste) => <>
  {a.setor_destino || '—'}
  {a.setor_destino === 'Compras' && a.tipo_solicitacao && <> <Selo familia={a.tipo_solicitacao === 'cotacao' ? 'marca' : 'info'} ponto={false}>{a.tipo_solicitacao === 'cotacao' ? 'Cotação' : 'Compra'}</Selo></>}
</>;

/** O tempo do ajuste em andamento corre na tela; o dos outros é o que ficou gravado. */
function Tempo({ a }: { a: Ajuste }) {
  const corre = a.status === 'Em Andamento' && !!a.data_inicio;
  const [, bater] = useState(0);
  useEffect(() => { if (!corre) return; const t = setInterval(() => bater(n => n + 1), 1000); return () => clearInterval(t); }, [corre]);
  return corre ? <span className="acn-num acn-forte">{tempoDecorrido(a.data_inicio!)}</span> : <>{fmtH(a.tempo_execucao_horas)}</>;
}

type DaFicha = { a: Ajuste; naoLida: boolean; marcarLidoLocal: (id: unknown) => void; aoGravar: () => void; currentUser: UsuarioLogado };

/** O histórico e a nova observação. `aoFechar`: está numa janela, que fecha depois de gravar. */
function useObservacao({ a, aoGravar, marcarLidoLocal, currentUser }: Omit<DaFicha, 'naoLida'>, depois?: () => void) {
  const [novaObs, setNovaObs] = useState('');
  const [salvando, setSalvando] = useState(false);
  const raiz = useRef<HTMLDivElement>(null);
  const gravando = useRef(false);   // trava já no primeiro clique: dois cliques seguidos gravavam a observação duas vezes
  // a gravação leva o histórico inteiro: até a releitura chegar, vale o que esta ficha acabou de gravar (senão a segunda observação apagaria a primeira)
  const gravado = useRef<LogDoAjuste[]>([]);
  const marcarNoBanco = useMarkAsRead('demandas_setoriais', a.id, currentUser);
  const marcarLido = () => { marcarNoBanco(); marcarLidoLocal(a.id); };
  const salvar = async () => {
    if (!novaObs.trim() || gravando.current) return;
    // Etapa 7.34 (02/10/2026): o histórico novo é uma CÓPIA (antes o push mexia na lista da própria janela, e a observação aparecia mesmo sem gravar) e o erro do banco é avisado:
    // com a gravação recusada o texto continua na caixa, e nada vai para o histórico de alterações.
    const deAgora = logsDe(a).length >= gravado.current.length ? logsDe(a) : gravado.current;
    const logs = [...deAgora, { texto: novaObs, usuario: currentUser?.nome || currentUser?.email, hora: new Date().toISOString() }];
    gravando.current = true; setSalvando(true);
    const { error } = await supabase.from('demandas_setoriais').update({ logs_demanda: logs }).eq('id', a.id);
    gravando.current = false; setSalvando(false);
    if (error) { alert('Erro ao salvar a observação: ' + error.message); return; }
    logChange({ module: 'demandas_gerais', entityType: 'demandas_setoriais', entityId: a.id, changeType: 'UPDATE',
      oldRow: { observacao: null }, newRow: { observacao: novaObs.slice(0, 120) }, user: currentUser });
    gravado.current = logs as LogDoAjuste[];
    setNovaObs(''); marcarDetalheGravado(raiz.current?.closest('.acn-vn')); marcarLido(); aoGravar(); depois?.();
  };
  const podeEscrever = a.status !== 'Concluido' || !!novaObs.trim();   // concluído por outra pessoa enquanto se escrevia: o texto não some
  const botao = podeEscrever && <Botao variante="primario" icone={mdiContentSaveOutline} disabled={salvando} onClick={salvar}>{salvando ? 'Salvando…' : 'Salvar'}</Botao>;
  const corpo = (
    <div ref={raiz}>
      <ParteVn titulo="Histórico">
        <CartaoVn>
          {logsDe(a).length === 0 ? <p className="acn-pcp-vazio">Sem histórico.</p> : (
            <ul className="acn-sol-andamentos">
              {logsDe(a).map((l, i) => <li key={i}><small>{l.hora ? new Date(l.hora).toLocaleString('pt-BR') : ''} · {l.usuario || ''}</small><div>{l.texto}</div></li>)}
            </ul>
          )}
        </CartaoVn>
      </ParteVn>
      {podeEscrever && (
        <ParteVn titulo="Nova observação">
          <textarea className="acn-input acn-sol-obs" rows={3} aria-label="Nova observação" placeholder="Adicione uma observação..." value={novaObs} onChange={e => setNovaObs(e.target.value)} />
        </ParteVn>
      )}
    </div>
  );
  return { corpo, botao, marcarLido };
}

function Ficha({ naoLida, ...o }: DaFicha) {
  const { a } = o;
  const { corpo, botao, marcarLido } = useObservacao(o);
  useVistoAoSair(naoLida, marcarLido);
  return <>
    <TituloVn selos={<>{situacaoDe(a)}{prioridadeDe(a)}</>} sub={<>Para {setorDe(a)}</>}>{textoDe(a)}</TituloVn>
    <DadosVn dados={[
      { rotulo: 'Aberto em', valor: fmtDt(a.data_abertura) }, { rotulo: 'OP de referência', valor: a.numero_opl || '—' }, { rotulo: 'Requerente', valor: a.criado_por_nome || '—' },
      { rotulo: 'Responsável', valor: a.responsavel_nome || '—' }, { rotulo: 'Tempo', valor: <Tempo a={a} /> },
      ...(a.status === 'Concluido' ? [{ rotulo: 'Concluído em', valor: fmtDt(a.data_conclusao) }] : []),
    ]} />
    {corpo}
    {botao && <div className="acn-vn-acoes">{botao}</div>}
  </>;
}

function JanelaDoAjuste({ onFechar, ...o }: Omit<DaFicha, 'naoLida'> & { onFechar: () => void }) {
  const { corpo, botao, marcarLido } = useObservacao(o, onFechar);
  const fechar = () => { marcarLido(); onFechar(); };
  return <JanelaVn nome="Histórico do ajuste" titulo={textoDe(o.a)} selos={situacaoDe(o.a)} tamanho="media" onFechar={fechar} rodape={<>{botao}<Botao onClick={fechar}>Fechar</Botao></>}>{corpo}</JanelaVn>;
}

export default function AjustesAntigos({ ajustes, lendo, erro, naTabela, naoLidos, ...o }: {
  ajustes: Ajuste[]; lendo: boolean; erro: string; naTabela: boolean; naoLidos: Set<unknown>;
} & Pick<DaFicha, 'marcarLidoLocal' | 'aoGravar' | 'currentUser'>) {
  const [escolhido, setEscolhido] = useState<string | null>(null);
  const [naJanela, setNaJanela] = useState<string | null>(null);
  const abertos = ajustes.filter(a => a.status !== 'Concluido');
  const concluidos = ajustes.filter(a => a.status === 'Concluido');
  const nova = (a: Ajuste) => naoLidos.has(String(a.id));
  const semAbertos = abertos.length > 0 || erro ? null : <div className="acn-empty">{lendo ? 'Carregando...' : 'Nenhum ajuste em aberto.'}</div>;

  if (!naTabela) return (
    <ListaDetalhe<Ajuste> itens={[...abertos, ...concluidos]} chave={a => a.id} escolhido={escolhido} onEscolher={setEscolhido} rotulo="lista de ajustes"
      grupos={[{ id: 'abertos', rotulo: 'Em aberto' }, { id: 'concluidos', rotulo: 'Concluídos', fechado: abertos.length > 0 }]} grupoDe={a => (a.status === 'Concluido' ? 'concluidos' : 'abertos')}
      aviso={semAbertos ?? undefined} avisoFora={lendo || erro ? null : undefined}
      semEscolha="Pedidos registrados antes de as demandas virarem uma coisa só. Escolha um da lista para ver o histórico e deixar uma observação."
      linha={a => <ItemVn codigo={a.numero_opl ? `OP ${a.numero_opl}` : a.setor_destino || '—'} selo={situacaoDe(a)} titulo={textoDe(a)}
        sub={[a.numero_opl && a.setor_destino, a.criado_por_nome, fmtDt(a.data_abertura)].filter(Boolean).join(' · ')}
        extra={nova(a) && <small className="acn-cad-novidade">Novidade que você não viu</small>} />}
      detalhe={a => <Ficha a={ajustes.find(x => x.id === a.id) ?? a} naoLida={nova(a)} {...o} />} />
  );

  const daJanela = naJanela && ajustes.find(a => a.id === naJanela);
  return <>
    <ParteVn titulo={`Em aberto (${abertos.length})`}>
      {semAbertos ?? (abertos.length > 0 && (
        <div className="acn-rolagem">
          <table className="acn-tabela acn-densa">
            <thead><tr>{['Data', 'OP', 'Requerente', 'Descrição', 'Setor', 'Prioridade', 'Status', 'Responsável', 'Tempo', 'Ações'].map(c => <th key={c}>{c}</th>)}</tr></thead>
            <tbody>
              {abertos.map(a => (
                <tr key={a.id} className={nova(a) ? 'acn-linha-nova' : ''}>
                  <td>{fmtDt(a.data_abertura)}</td>
                  <td>{a.numero_opl || '—'}</td>
                  <td>{a.criado_por_nome || '—'}</td>
                  <td className="acn-texto-longo acn-dg-texto">{textoDe(a)}</td>
                  <td>{setorDe(a)}</td>
                  <td>{prioridadeDe(a)}</td>
                  <td>{situacaoDe(a)}</td>
                  <td>{a.responsavel_nome || '—'}</td>
                  <td><Tempo a={a} /></td>
                  <td><Botao pequeno onClick={() => setNaJanela(a.id)}>Ver e observar</Botao></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ))}
    </ParteVn>
    {concluidos.length > 0 && (
      <ParteVn titulo={`Concluídos (${concluidos.length})`}>
        <div className="acn-rolagem">
          <table className="acn-tabela acn-densa">
            <thead><tr>{['Data', 'OP', 'Requerente', 'Descrição', 'Setor', 'Responsável', 'Conclusão', 'Tempo'].map(c => <th key={c}>{c}</th>)}</tr></thead>
            <tbody>
              {concluidos.map(a => (
                <tr key={a.id}>
                  <td>{fmtDt(a.data_abertura)}</td>
                  <td>{a.numero_opl || '—'}</td>
                  <td>{a.criado_por_nome || '—'}</td>
                  <td className="acn-texto-longo acn-dg-texto">{textoDe(a)}</td>
                  <td>{a.setor_destino || '—'}</td>
                  <td>{a.responsavel_nome || '—'}</td>
                  <td>{fmtDt(a.data_conclusao)}</td>
                  <td>{fmtH(a.tempo_execucao_horas)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </ParteVn>
    )}
    {daJanela && <JanelaDoAjuste key={daJanela.id} a={daJanela} onFechar={() => setNaJanela(null)} {...o} />}
  </>;
}
