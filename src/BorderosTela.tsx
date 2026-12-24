// O borderô de antecipação (R3, 24/12/2026; decisões do Matheus Spinelli no mesmo dia), dentro da aba Contas a receber do Financeiro.
// Montar (as contas ficam reservadas) → tirar a relação para o banco → confirmar o crédito com o que caiu (o custo é dividido entre as contas). Desfazer pede o motivo.
// Só o Financeiro com "Ver valores" e o Admin (o banco confere tudo de novo). Regras em Borderos.ts, leitura e gravação em BorderosDados.ts.
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { mdiBankTransfer, mdiPlus, mdiDownload, mdiCashCheck, mdiCancel, mdiUndo, mdiArrowLeft } from '@mdi/js';
import { Botao, Chips, Faixa, Selo, type Tom } from './Interface';
import { CampoMoeda } from './CampoMoeda';
import { confirmar, pedirTexto } from './Feedback';
import { baixarPlanilha } from './ExportarPlanilha';
import { OPCOES_DE_EMPRESA, rotuloDaEmpresa } from './Empresas';
import { Janela, CampoContaDoBanco, type ContasDoReceber } from './JanelaDoReceber';
import { centavos, dataBR, erroDoMotivo, formatarDoc, formatarReais, saldoEmCentavos, textoDaNota, type ContaReceber } from './ContasAReceber';
import {
  ROTULO_DA_SITUACAO, avisosDaConta, contasElegiveis, custoDoCredito, deForaDoBordero, erroDaMontagem, erroDoCredito, familiaDaSituacao, notaDoItem, percentualEmTexto, planilhaDoBordero,
  somaDosSaldos, valorDoBordero, type Bordero, type BorderosLidos,
} from './Borderos';
import { gravarBordero, lerBorderosDoBanco, type PedidoDoBordero } from './BorderosDados';
import type { UsuarioLogado } from './UsuarioLogado';

/** Que janela do borderô está aberta. */
export type PassoDoBordero = { modo: 'lista' } | { modo: 'ver'; id: string } | { modo: 'novo'; incluirEm?: Bordero };

type Props = {
  passo: PassoDoBordero; titulos: ContaReceber[]; contas: ContasDoReceber; apelidos: Record<string, string>; hoje: string; currentUser: UsuarioLogado;
  onPasso: (p: PassoDoBordero | null) => void; onMudou: (texto: string, tom?: Tom) => void;
};

const reais = (v: number) => formatarReais(centavos(v));

export default function BorderosTela(p: Props) {
  if (p.passo.modo === 'novo') return <JanelaDeMontar key={p.passo.incluirEm?.id || 'novo'} {...p} incluirEm={p.passo.incluirEm} />;
  if (p.passo.modo === 'ver') return <JanelaDoBordero key={p.passo.id} {...p} id={p.passo.id} />;
  return <JanelaDosBorderos {...p} />;
}

/** Lê os borderôs (ou um, com as contas). Falha vira faixa com "Tentar de novo", nunca lista vazia. */
function useBorderos(id?: string) {
  const [lida, setLida] = useState<{ lido: BorderosLidos | null; erro: string } | null>(null);
  const ler = useCallback(async () => { setLida(await lerBorderosDoBanco(id)); }, [id]);
  useEffect(() => { void ler(); }, [ler]);
  return { lida, ler };
}

// ═══ A lista ═══════════════════════════════════════════════════════════════════════════════
function JanelaDosBorderos({ apelidos, onPasso }: Props) {
  const { lida, ler } = useBorderos();
  const lista = lida?.lido?.borderos ?? [];
  return (
    <Janela titulo="Borderôs de antecipação" onClose={() => onPasso(null)} larga
      rodape={<><Botao onClick={() => onPasso(null)}>Fechar</Botao><Botao variante="primario" icone={mdiPlus} onClick={() => onPasso({ modo: 'novo' })}>Novo borderô</Botao></>}>
      <div className="acn-ajuda">Monte o borderô com as contas que vão ao banco, leve a relação e, quando o dinheiro cair, <strong>confirme o crédito</strong> com o valor que entrou.</div>
      {lida?.erro && <Faixa tom="erro" acao={<Botao pequeno onClick={ler}>Tentar de novo</Botao>}>Não foi possível ler os borderôs ({lida.erro}).</Faixa>}
      {!lida ? <div className="acn-ajuda">Lendo…</div> : !lida.erro && !lista.length ? <div className="acn-ajuda">Nenhum borderô ainda.</div> : !lida.erro && (
        <div className="acn-rolagem"><table className="acn-tabela acn-densa">
          <thead><tr><th>Borderô</th><th>Empresa</th><th>Banco</th><th>Situação</th><th className="acn-dir">Contas</th><th className="acn-dir">Valor</th><th>Ações</th></tr></thead>
          <tbody>{lista.map(b => {
            const valor = valorDoBordero(b);
            return (
              <tr key={b.id} data-bordero={b.numero} className={b.situacao === 'cancelado' ? 'acn-cap-cancelado' : undefined}>
                <td className="acn-nowrap"><strong>{b.numero}</strong></td><td>{rotuloDaEmpresa(b.empresa)}</td><td>{apelidos[b.conta_id] || 'banco'}</td>
                <td><Selo familia={familiaDaSituacao(b.situacao)} ponto={false}>{ROTULO_DA_SITUACAO[b.situacao]}</Selo>{b.creditado_dia ? <div className="acn-fraco">em {dataBR(b.creditado_dia)}</div> : null}</td>
                <td className="acn-dir acn-num">{b.qtd}</td>
                <td className="acn-dir acn-num acn-nowrap">{valor == null ? '—' : formatarReais(valor)}<div className="acn-fraco">{b.situacao === 'montado' ? 'a creditar' : b.situacao === 'creditado' ? 'caiu' : ''}</div></td>
                <td><Botao pequeno onClick={() => onPasso({ modo: 'ver', id: b.id })}>Abrir…</Botao></td>
              </tr>
            );
          })}</tbody>
        </table></div>
      )}
    </Janela>
  );
}

// ═══ Montar (ou incluir contas num montado) ═════════════════════════════════════════════════
function JanelaDeMontar({ titulos, contas, hoje, currentUser, onPasso, onMudou, incluirEm }: Props & { incluirEm?: Bordero }) {
  const [empresa, setEmpresa] = useState(incluirEm?.empresa || '');
  const [contaId, setContaId] = useState(incluirEm?.conta_id || '');
  const [observacao, setObservacao] = useState('');
  const [marcadas, setMarcadas] = useState<Set<string>>(new Set());
  const [erro, setErro] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const elegiveis = useMemo(() => (empresa ? contasElegiveis(titulos, empresa, hoje) : []), [titulos, empresa, hoje]);
  const fora = useMemo(() => (empresa ? deForaDoBordero(titulos, empresa, hoje) : []), [titulos, empresa, hoje]);
  const escolhidas = elegiveis.filter(t => marcadas.has(t.id));
  const total = somaDosSaldos(escolhidas);
  const semAceite = escolhidas.filter(t => t.orgao && !t.aceite_dia).length;
  const marcar = (id: string) => { setErro(''); setMarcadas(m => { const n = new Set(m); if (n.has(id)) n.delete(id); else n.add(id); return n; }); };
  const todas = elegiveis.length > 0 && elegiveis.every(t => marcadas.has(t.id));
  const voltar = () => onPasso(incluirEm ? { modo: 'ver', id: incluirEm.id } : { modo: 'lista' });

  const gravar = async () => {
    const e = erroDaMontagem(empresa, contaId, contas.contas, escolhidas.length, !!incluirEm);
    if (e) { setErro(e); return; }
    if (ocupado) return;
    setErro(''); setOcupado(true);
    const pedido: PedidoDoBordero = incluirEm
      ? { acao: 'incluir', id: incluirEm.id, atualizado_em: incluirEm.atualizado_em, titulos: escolhidas.map(t => t.id) }
      : { acao: 'montar', empresa, conta_id: contaId, observacao: observacao.trim(), titulos: escolhidas.map(t => t.id) };
    const r = await gravarBordero(pedido, currentUser);
    setOcupado(false);
    if (!r.ok) { setErro(r.erro); return; }
    onMudou(incluirEm ? `${r.numero}: ${escolhidas.length} conta(s) incluída(s).` : `${r.numero} montado com ${escolhidas.length} conta(s).`);
    onPasso({ modo: 'ver', id: r.id });
  };

  return (
    <Janela titulo={incluirEm ? `Incluir contas — ${incluirEm.numero}` : 'Novo borderô de antecipação'} onClose={() => onPasso(null)} larga
      rodape={<><Botao icone={mdiArrowLeft} onClick={voltar}>Voltar</Botao><Botao variante="primario" icone={mdiBankTransfer} onClick={gravar} disabled={ocupado}>{ocupado ? 'Gravando…' : incluirEm ? 'Incluir as marcadas' : 'Montar o borderô'}</Botao></>}>
      {!incluirEm && <>
        <Chips rotulo="Empresa" ativo={empresa} onChange={v => { setEmpresa(v); setContaId(''); setMarcadas(new Set()); setErro(''); }} itens={OPCOES_DE_EMPRESA.map(o => ({ id: o.valor, rotulo: o.rotulo }))} />
        {empresa && <div className="acn-fcad-grade">
          <CampoContaDoBanco id="crb-conta" empresa={empresa} contas={contas} valor={contaId} onChange={v => { setErro(''); setContaId(v); }} />
          <div className="acn-fcad-campo"><label className="acn-label" htmlFor="crb-obs">Observação (opcional)</label><input id="crb-obs" className="acn-input" value={observacao} onChange={e => setObservacao(e.target.value)} /></div>
        </div>}
      </>}
      {erro && <Faixa tom="erro">{erro}</Faixa>}
      {!empresa ? <div className="acn-ajuda">Escolha a empresa que vai antecipar: cada borderô é de um CNPJ só.</div>
        : !elegiveis.length ? <div className="acn-ajuda">Nenhuma conta da {rotuloDaEmpresa(empresa)} pode entrar agora.</div> : (
          <div className="acn-rolagem"><table className="acn-tabela acn-densa">
            <thead><tr><th><input type="checkbox" aria-label="Marcar todas" checked={todas} onChange={() => { setErro(''); setMarcadas(todas ? new Set() : new Set(elegiveis.map(t => t.id))); }} /></th><th>Cliente</th><th>Nota</th><th>Vencimento</th><th className="acn-dir">A receber</th></tr></thead>
            <tbody>{elegiveis.map(t => (
              <tr key={t.id} data-elegivel={t.numero}>
                <td><input type="checkbox" aria-label={`Incluir ${t.numero}`} checked={marcadas.has(t.id)} onChange={() => marcar(t.id)} /></td>
                <td className="acn-fpro-desc">{t.cliente_nome}<div className="acn-fraco">{t.numero} · {formatarDoc(t.cliente_doc)}</div>
                  {avisosDaConta(t).map(a => <Selo key={a} familia="erro" ponto={false}>{a}</Selo>)}</td>
                <td className="acn-nowrap">{textoDaNota(t)}</td><td className="acn-nowrap">{dataBR(t.vencimento)}</td>
                <td className="acn-dir acn-num acn-nowrap">{formatarReais(saldoEmCentavos(t))}</td>
              </tr>
            ))}</tbody>
          </table></div>
        )}
      {empresa && <div className="acn-cap-valor-pago" data-total-do-bordero="1">{escolhidas.length} marcada(s): <strong>{formatarReais(total)}</strong></div>}
      {semAceite > 0 && <Faixa tom="erro">{semAceite} conta(s) marcada(s) de órgão público ainda sem aceite: o banco pode recusar.</Faixa>}
      {fora.length > 0 && <div className="acn-fraco">Ficam de fora: {fora.map(f => `${f.qtd} ${f.motivo.toLowerCase()}`).join(' · ')}.</div>}
    </Janela>
  );
}

// ═══ Um borderô ═════════════════════════════════════════════════════════════════════════════
function JanelaDoBordero({ id, titulos, apelidos, hoje, currentUser, onPasso, onMudou }: Props & { id: string }) {
  const { lida, ler } = useBorderos(id);
  const [erro, setErro] = useState('');
  const [creditando, setCreditando] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const b = lida?.lido?.borderos[0] ?? null;
  const itens = lida?.lido?.itens ?? [];
  const total = b?.situacao === 'creditado' && b.bruto != null ? centavos(b.bruto) : centavos(b?.a_creditar ?? 0);

  const gravar = async (pedido: PedidoDoBordero, feito: string) => {
    if (ocupado) return false;
    setErro(''); setOcupado(true);
    const r = await gravarBordero(pedido, currentUser);
    setOcupado(false);
    if (!r.ok) { setErro(r.erro); if (r.reler) await ler(); return false; }
    onMudou(feito);
    await ler();
    return true;
  };
  const comMotivo = async (acao: 'cancelar' | 'desfazer', pergunta: string, feito: string) => {
    const motivo = await pedirTexto(pergunta);
    if (motivo == null || !b) return;
    const e = erroDoMotivo(String(motivo));
    if (e) { setErro(e); return; }
    await gravar({ acao, id: b.id, atualizado_em: b.atualizado_em, motivo: String(motivo).trim() }, feito);
  };
  const tirar = async (tituloId: string, numero: string) => {
    if (!b || !(await confirmar(`Tirar a conta ${numero} do borderô ${b.numero}?`))) return;
    await gravar({ acao: 'tirar', id: b.id, atualizado_em: b.atualizado_em, titulo_id: tituloId }, `${numero} tirada do ${b.numero}.`);
  };
  const semAceite = b?.situacao === 'montado' ? itens.filter(i => { const t = titulos.find(x => x.id === i.titulo_id); return !!t && t.orgao && !t.aceite_dia; }).length : 0;
  const custo = b?.situacao === 'creditado' && b.bruto != null && b.liquido != null ? centavos(b.bruto) - centavos(b.liquido) : null;

  return (
    <>
      <Janela titulo={b ? `${b.numero} — ${apelidos[b.conta_id] || 'banco'}` : 'Borderô'} onClose={() => onPasso(null)} larga
        rodape={<><Botao icone={mdiArrowLeft} onClick={() => onPasso({ modo: 'lista' })}>Todos os borderôs</Botao><Botao onClick={() => onPasso(null)}>Fechar</Botao></>}>
        {lida?.erro && <Faixa tom="erro" acao={<Botao pequeno onClick={ler}>Tentar de novo</Botao>}>Não foi possível ler o borderô ({lida.erro}).</Faixa>}
        {erro && <Faixa tom="erro">{erro}</Faixa>}
        {!lida ? <div className="acn-ajuda">Lendo…</div> : !lida.erro && !b ? <Faixa tom="erro">Este borderô não foi encontrado.</Faixa> : b && (
          <>
            <dl className="acn-fcad-dados">
              <div><dt>Empresa</dt><dd>{rotuloDaEmpresa(b.empresa)}</dd></div>
              <div><dt>Situação</dt><dd><Selo familia={familiaDaSituacao(b.situacao)} ponto={false}>{ROTULO_DA_SITUACAO[b.situacao]}</Selo></dd></div>
              <div><dt>Contas</dt><dd>{b.qtd}</dd></div>
              <div><dt>{b.situacao === 'creditado' ? 'Total das contas' : 'A creditar'}</dt><dd><strong>{b.situacao === 'cancelado' ? '—' : formatarReais(total)}</strong></dd></div>
              {b.situacao === 'creditado' && <>
                <div><dt>Caiu em {dataBR(b.creditado_dia)}</dt><dd><strong>{reais(b.liquido ?? 0)}</strong></dd></div>
                <div data-custo="1"><dt>Custo da antecipação</dt><dd>{custo == null ? '—' : `${formatarReais(custo)} (${percentualEmTexto(total ? (custo / total) * 100 : 0)})`}</dd></div>
              </>}
              {b.observacao && <div><dt>Observação</dt><dd>{b.observacao}</dd></div>}
              {b.cancelado_motivo && <div><dt>Cancelado</dt><dd>{b.cancelado_motivo}</dd></div>}
            </dl>
            {semAceite > 0 && <Faixa tom="erro">{semAceite} conta(s) de órgão público ainda sem aceite: o banco pode recusar.</Faixa>}
            <div className="acn-fcad-barra" data-acoes-do-bordero="1">
              <Botao pequeno icone={mdiDownload} disabled={!itens.length} onClick={() => baixarPlanilha(`Bordero_${b.numero}`, planilhaDoBordero(b, itens))}>Baixar planilha para o banco</Botao>
              {b.situacao === 'montado' && <>
                <Botao pequeno variante="primario" icone={mdiCashCheck} disabled={!itens.length || ocupado} onClick={() => { setErro(''); setCreditando(true); }}>Confirmar o crédito…</Botao>
                <Botao pequeno icone={mdiPlus} disabled={ocupado} onClick={() => onPasso({ modo: 'novo', incluirEm: b })}>Incluir contas…</Botao>
                <Botao pequeno icone={mdiCancel} disabled={ocupado} onClick={() => comMotivo('cancelar', `Por que cancelar o borderô ${b.numero}? As contas voltam a ficar livres.`, `${b.numero} cancelado.`)}>Cancelar o borderô</Botao>
              </>}
              {b.situacao === 'creditado' && <Botao pequeno variante="discreto" icone={mdiUndo} disabled={ocupado} onClick={() => comMotivo('desfazer', `Por que desfazer o crédito do borderô ${b.numero}?`, `${b.numero}: crédito desfeito.`)}>Desfazer o crédito</Botao>}
            </div>
            <div className="acn-rolagem"><table className="acn-tabela acn-densa">
              <thead><tr><th>Conta</th><th>Cliente</th><th>Nota</th><th>Vencimento</th><th className="acn-dir">{b.situacao === 'creditado' ? 'Valor' : 'A receber'}</th>{b.situacao === 'creditado' && <><th className="acn-dir">Caiu</th><th className="acn-dir">Custo</th></>}{b.situacao === 'montado' && <th>Ações</th>}</tr></thead>
              <tbody>{itens.map(i => {
                const valor = b.situacao === 'creditado' && i.bruto != null ? centavos(i.bruto) : centavos(i.saldo);
                const problema = b.situacao === 'montado' && (i.situacao !== 'aberto' || !i.neste || i.onde === 'antecipado');
                return (
                  <tr key={i.titulo_id} data-item={i.numero} className={problema ? 'acn-cap-vencido' : undefined}>
                    <td className="acn-nowrap"><strong>{i.numero}</strong>{problema ? <div><Selo familia="erro" ponto={false}>Tire do borderô</Selo></div> : null}
                      {b.situacao === 'creditado' && !i.neste ? <div><Selo familia="atencao" ponto={false}>Saiu da antecipação</Selo></div> : null}
                      {i.situacao === 'recebido' ? <div><Selo familia="ok" ponto={false}>Recebida</Selo></div> : null}</td>
                    <td className="acn-fpro-desc">{i.cliente_nome}<div className="acn-fraco">{formatarDoc(i.cliente_doc)}</div></td>
                    <td className="acn-nowrap">{notaDoItem(i)}</td><td className="acn-nowrap">{dataBR(i.vencimento)}</td>
                    <td className="acn-dir acn-num acn-nowrap">{formatarReais(valor)}</td>
                    {b.situacao === 'creditado' && <><td className="acn-dir acn-num acn-nowrap">{i.liquido == null ? '—' : reais(i.liquido)}</td><td className="acn-dir acn-num acn-nowrap">{i.liquido == null ? '—' : formatarReais(valor - centavos(i.liquido))}</td></>}
                    {b.situacao === 'montado' && <td><Botao pequeno variante="discreto" icone={mdiCancel} disabled={ocupado} onClick={() => tirar(i.titulo_id, i.numero)}>Tirar</Botao></td>}
                  </tr>
                );
              })}
              {!itens.length && <tr><td colSpan={8} className="acn-centro acn-fraco">Sem contas.</td></tr>}</tbody>
            </table></div>
            <div className="acn-quadro">
              <div className="acn-quadro-titulo">Histórico</div>
              {!b.historico?.length ? <div className="acn-ajuda">Sem registros.</div>
                : <ul className="acn-cap-historico">{[...b.historico].reverse().map((h, n) => <li key={n}><span className="acn-fraco">{new Date(h.em).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })} · {h.por}</span><span>{h.texto}</span></li>)}</ul>}
            </div>
          </>
        )}
      </Janela>
      {creditando && b && <JanelaDoCredito bordero={b} total={total} hoje={hoje} onClose={() => setCreditando(false)}
        onGravar={async (dia, liquido) => {
          const ok = await gravar({ acao: 'creditar', id: b.id, atualizado_em: b.atualizado_em, dia, liquido }, `${b.numero}: crédito de ${reais(Number(liquido))} confirmado.`);
          if (ok) setCreditando(false);
          return ok;
        }} erro={erro} ocupado={ocupado} />}
    </>
  );
}

// ═══ Confirmar o crédito ═══════════════════════════════════════════════════════════════════
function JanelaDoCredito({ bordero, total, hoje, erro, ocupado, onClose, onGravar }: {
  bordero: Bordero; total: number; hoje: string; erro: string; ocupado: boolean; onClose: () => void; onGravar: (dia: string, liquido: string) => Promise<boolean>;
}) {
  const [dia, setDia] = useState(hoje);
  const [liquido, setLiquido] = useState('');
  const [aviso, setAviso] = useState('');
  const custo = custoDoCredito(total, liquido);
  const gravar = async () => {
    const e = erroDoCredito(dia, liquido, total, hoje);
    if (e) { setAviso(e); return; }
    setAviso('');
    await onGravar(dia, liquido);
  };
  return (
    <Janela titulo={`Confirmar o crédito — ${bordero.numero}`} onClose={onClose}
      rodape={<><Botao onClick={onClose}>Voltar</Botao><Botao variante="primario" icone={mdiCashCheck} onClick={gravar} disabled={ocupado}>{ocupado ? 'Gravando…' : 'Confirmar o crédito'}</Botao></>}>
      <div className="acn-ajuda">Total das contas: <strong>{formatarReais(total)}</strong>. Informe o que caiu na conta, já sem a taxa e os impostos do banco: o custo é dividido entre as contas pelo valor de cada uma.</div>
      {(aviso || erro) && <Faixa tom="erro">{aviso || erro}</Faixa>}
      <div className="acn-fcad-grade">
        <div className="acn-fcad-campo"><label className="acn-label" htmlFor="crb-dia">Caiu em</label><input id="crb-dia" className="acn-input" type="date" max={hoje} value={dia} onChange={e => { setDia(e.target.value); setAviso(''); }} /></div>
        <div className="acn-fcad-campo"><label className="acn-label" htmlFor="crb-liquido">Valor que caiu</label><CampoMoeda id="crb-liquido" className="acn-input acn-cap-valor" value={liquido} onChange={(v: string) => { setLiquido(v); setAviso(''); }} /></div>
      </div>
      <div className="acn-cap-valor-pago" data-custo-previsto="1">Custo da antecipação: <strong>{custo ? `${formatarReais(custo.custo)} (${percentualEmTexto(custo.percentual)})` : '—'}</strong></div>
    </Janela>
  );
}
