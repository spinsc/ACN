// Janela "Centros por fornecedor" (aba Contas a pagar) e o quadro do mesmo assunto na janela de uma conta de nota.
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Botao, Faixa, Selo } from './Interface';
import { formatarReais } from './ContasAPagar';
import { JanelaFis as Janela } from './FiscalPecasVn';   // visual novo (etapa 20, 26/12/2026)
import { marcarBlocoGravado } from './JanelaFecharFora';
import { formatarCnpj } from './Empresas';
import { logChange } from './AuditSystem';
import { gravarMarcaDoFornecedor, lerFornecedoresDasNotas, type LidosDosFornecedores } from './CentroDoFornecedorDados';
import {
  contarPorSituacao, filtrarFornecedores, fraseDaGravacao, marcaDoFornecedor, marcaMudou, situacaoDoFornecedor, FILTROS_DOS_FORNECEDORES,
  type CentroDeCusto, type FiltroDosFornecedores, type FornecedorDasNotas, type MarcaDigitada,
} from './CentroDoFornecedor';
import type { UsuarioLogado } from './UsuarioLogado';
import './centrodofornecedor.css';

const documento = (d: string) => (d.length === 14 ? formatarCnpj(d) : d);

function LinhaDoFornecedor({ f, centros, currentUser, onGravou, onReler }: {
  f: FornecedorDasNotas; centros: CentroDeCusto[]; currentUser: UsuarioLogado; onGravou: (frase: string) => void; onReler: () => void;
}) {
  const [m, setM] = useState<MarcaDigitada>(() => marcaDoFornecedor(f));
  const [erro, setErro] = useState('');
  const [reler, setReler] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const situacao = situacaoDoFornecedor(f);
  const bloco = useRef<HTMLDivElement>(null);
  const gravar = async () => {
    if (ocupado) return;
    setOcupado(true); setErro(''); setReler(false);
    const r = await gravarMarcaDoFornecedor(f, m);
    setOcupado(false);
    if (!r.ok) { setErro(r.erro); setReler(r.reler); return; }
    void logChange({ module: 'financeiro', entityType: 'financeiro_fornecedor_centros', entityId: f.documento, changeType: 'UPDATE', oldRow: marcaDoFornecedor(f), newRow: m, user: currentUser });
    marcarBlocoGravado(bloco.current);   // a marca foi gravada: a janela e a ficha ao lado da lista não perguntam mais por ela
    onGravou(fraseDaGravacao(f.nome, r));
  };
  return (
    <div ref={bloco} className="acn-cdf-linha" data-fornecedor={f.documento}>
      <div className="acn-cdf-quem">
        <strong>{f.nome}</strong>
        <div className="acn-fraco">{documento(f.documento)} · {f.contas} conta(s) · {formatarReais(Math.round(f.total * 100))}{f.com_pedido ? ` · ${f.com_pedido} já ligada(s) a pedido (não somam de novo)` : ''}</div>
      </div>
      <label className="acn-cdf-passa">
        <input type="checkbox" checked={m.passa} onChange={e => setM(x => ({ ...x, passa: e.target.checked }))} /> Passa pelo Compras
      </label>
      <select className="acn-input acn-cdf-centro" aria-label={`Centro de custo de ${f.nome}`} value={m.passa ? '' : m.centro_custo_id} disabled={m.passa}
        onChange={e => setM(x => ({ ...x, centro_custo_id: e.target.value }))}>
        <option value="">{m.passa ? 'Entra pelos pedidos' : 'Sem centro'}</option>
        {centros.map(c => <option key={c.id} value={c.id}>{c.codigo} {c.nome}</option>)}
      </select>
      <div className="acn-cdf-acao">
        <Selo familia={situacao === 'sem_marca' ? 'atencao' : 'ok'} ponto={false}>{situacao === 'sem_marca' ? 'Sem marca' : situacao === 'compras' ? 'Pelo Compras' : 'No centro'}</Selo>
        <Botao pequeno variante="primario" disabled={ocupado || !marcaMudou(f, m)} onClick={gravar}>{ocupado ? 'Gravando…' : 'Gravar'}</Botao>
      </div>
      {erro && <Faixa tom="erro" acao={reler ? <Botao pequeno onClick={onReler}>Ler de novo</Botao> : undefined}>{erro}</Faixa>}
    </div>
  );
}

export function JanelaDosCentrosPorFornecedor({ currentUser, onClose, onMudou }: { currentUser: UsuarioLogado; onClose: () => void; onMudou: () => void }) {
  const [lida, setLida] = useState<LidosDosFornecedores | null>(null);
  const [filtro, setFiltro] = useState<FiltroDosFornecedores>('sem_marca');
  const [busca, setBusca] = useState('');
  const [aviso, setAviso] = useState('');
  const ler = useCallback(async () => { setLida(await lerFornecedoresDasNotas()); }, []);
  useEffect(() => { void ler(); }, [ler]);
  const todos = useMemo(() => lida?.lidos?.fornecedores ?? [], [lida]);
  const contagem = useMemo(() => contarPorSituacao(todos), [todos]);
  const lista = useMemo(() => filtrarFornecedores(todos, filtro, busca), [todos, filtro, busca]);
  return (
    <Janela titulo="Centros de custo por fornecedor" onClose={onClose} rodape={<Botao onClick={onClose}>Fechar</Botao>}>
      <div className="acn-ajuda">
        Marque uma vez, por fornecedor, o centro de custo das notas dele. <strong>Se as compras dele passam pelo Compras, marque a caixa</strong>: elas já entram nos centros pelos pedidos e a nota
        não é somada de novo. Vale para as contas de nota dos meses abertos e para as que chegarem depois.
      </div>
      {lida?.erro && <Faixa tom="erro" acao={<Botao pequeno onClick={ler}>Tentar de novo</Botao>}>Não foi possível ler os fornecedores ({lida.erro}).</Faixa>}
      {aviso && <Faixa tom="ok">{aviso}</Faixa>}
      <div className="acn-fcad-barra">
        <input className="acn-input" type="search" value={busca} onChange={e => setBusca(e.target.value)} aria-label="Buscar fornecedor" placeholder="Nome ou CNPJ" />
        <select className="acn-input" aria-label="Mostrar fornecedores" value={filtro} onChange={e => setFiltro(e.target.value as FiltroDosFornecedores)}>
          {FILTROS_DOS_FORNECEDORES.map(o => <option key={o.id} value={o.id}>{o.rotulo}{o.id !== 'todos' && lida?.lidos ? ` (${contagem[o.id]})` : ''}</option>)}
        </select>
      </div>
      {!lida ? <div className="acn-empty">Lendo os fornecedores…</div>
        : !lida.lidos ? null
        : !lista.length ? <div className="acn-empty">{todos.length ? 'Nenhum fornecedor neste filtro.' : 'Nenhuma conta de nota ainda.'}</div>
        : lista.map(f => <LinhaDoFornecedor key={f.documento + (f.atualizado_em ?? '')} f={f} centros={lida.lidos!.centros} currentUser={currentUser}
            onGravou={frase => { setAviso(frase); void ler(); onMudou(); }} onReler={() => { setAviso(''); void ler(); }} />)}
    </Janela>
  );
}

/** Na janela da conta de nota: a marca do fornecedor dela (e marcar ali mesmo). */
export function QuadroDoCentroDoFornecedor({ documentoDoCredor, currentUser, onMudou }: { documentoDoCredor: string; currentUser: UsuarioLogado; onMudou: () => void }) {
  const [lida, setLida] = useState<LidosDosFornecedores | null>(null);
  const [aviso, setAviso] = useState('');
  const ler = useCallback(async () => { setLida(await lerFornecedoresDasNotas()); }, []);
  useEffect(() => { void ler(); }, [ler]);
  const f = lida?.lidos?.fornecedores.find(x => x.documento === documentoDoCredor) ?? null;
  return (
    <div className="acn-quadro" data-centro-do-fornecedor="1">
      <div className="acn-quadro-titulo">Centro de custo deste fornecedor</div>
      {lida?.erro && <Faixa tom="erro" acao={<Botao pequeno onClick={ler}>Tentar de novo</Botao>}>Não foi possível ler a marca deste fornecedor ({lida.erro}).</Faixa>}
      {aviso && <Faixa tom="ok">{aviso}</Faixa>}
      {!lida ? <div className="acn-fraco">Lendo…</div>
        : f ? <LinhaDoFornecedor key={f.documento + (f.atualizado_em ?? '')} f={f} centros={lida.lidos!.centros} currentUser={currentUser}
            onGravou={frase => { setAviso(frase); void ler(); onMudou(); }} onReler={() => { setAviso(''); void ler(); }} />
        : lida.lidos ? <div className="acn-fraco">Este fornecedor não tem conta de nota em vigor.</div> : null}
    </div>
  );
}
