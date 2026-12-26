// As peças de tela do TIPO da nota de entrada (08/12/2026): o selo da lista, o quadro dentro da janela da nota, a confirmação das sugestões em lote e a janela que lê a planilha que a
// empresa já classificava à mão. O sistema só sugere: nada é gravado sem o clique da pessoa. Regras em FiscalTipo.ts; banco em FiscalTipoDados.ts.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { mdiCheck, mdiFileUploadOutline } from '@mdi/js';
import { Botao, Faixa, Selo } from './Interface';
import { JanelaFis } from './FiscalPecasVn';
import { ParteVn } from './VisualNovo';
import { marcarBlocoGravado } from './JanelaFecharFora';
import { dataCurta } from './FiscalEntradaComum';
import { lerLinhasDaPlanilha } from './FiscalEntradaSatTela';
import {
  TIPOS, DETALHES, rotuloDoTipo, rotuloDaClassificacao, cfopDeEntrada, cfopsDaClassificacao, lerPlanilhaDeTipos, planoDaImportacao, opsDosChassis, ROTULO_DA_IMPORTACAO,
  type Classificacao, type Sugestao, type ItemDiferente, type OpComChassi, type SituacaoNaImportacao,
} from './FiscalTipo';
import { classificarNotas, lerNomeDaPessoa, type LinhaParaClassificar } from './FiscalTipoDados';
import type { UsuarioLogado } from './UsuarioLogado';
import type { Livre } from './LivreTipos';

const LIMITE = 300;

function EscolhaDoTipo({ tipo, detalhe, onChange, rotulo, vazio }: { tipo: string; detalhe: string | null; onChange: (tipo: string, detalhe: string | null) => void; rotulo: string; vazio?: string }) {
  return (
    <span className="acn-fcad-tipo">
      <select className="acn-input acn-select-mini" aria-label={rotulo} value={tipo} onChange={e => onChange(e.target.value, null)}>
        <option value="">{vazio || 'Escolha o tipo…'}</option>
        {TIPOS.map(t => <option key={t.id} value={t.id}>{t.rotulo}</option>)}
      </select>
      {tipo === 'uso_consumo' && (
        <select className="acn-input acn-select-mini" aria-label={`Detalhe: ${rotulo}`} value={detalhe || ''} onChange={e => onChange(tipo, e.target.value || null)}>
          <option value="">sem detalhe</option>
          {DETALHES.map(d => <option key={d.id} value={d.id}>{d.rotulo}</option>)}
        </select>
      )}
    </span>
  );
}

/** A célula da lista. Sem ter lido as classificações não se diz "a classificar". */
export function SeloDoTipo({ nota, classificacao, sugestao, cancelada, naoLido, ufNossa }: { nota: Livre; classificacao: Classificacao | undefined; sugestao: Sugestao | null; cancelada: boolean; naoLido: boolean; ufNossa: string }) {
  if (naoLido) return <span className="acn-fraco">não lido</span>;
  if (classificacao) {
    const cfops = cfopsDaClassificacao(classificacao, Number(nota.qtd_itens) || 0, nota.emitente_uf, ufNossa);
    return <><Selo familia="ok" ponto={false}>{rotuloDaClassificacao(classificacao, Number(nota.qtd_itens) || 0)}</Selo>{cfops.length > 0 && <div className="acn-fraco">CFOP {cfops.join(', ')}</div>}</>;
  }
  if (cancelada) return <span className="acn-fraco">—</span>;
  if (sugestao) return <Selo familia="atencao" ponto={false} title={sugestao.motivo}>Sugestão: {rotuloDoTipo(sugestao.tipo, sugestao.detalhe)}</Selo>;
  return <Selo familia="neutro" ponto={false}>A classificar</Selo>;
}

// ═══ Dentro da janela da nota ═════════════════════════════════════════════════════════════════
export function TipoDaNota({ nota, itens, classificacao, sugestao, chassis, ops, ufNossa, erro, podeClassificar, currentUser, onGravou }: {
  nota: Livre; itens: Livre[]; classificacao: Classificacao | undefined; sugestao: Sugestao | null; chassis: string[]; ops: OpComChassi[]; ufNossa: string;
  /** a leitura das classificações falhou: não se mostra nem se grava */
  erro: string; podeClassificar: boolean; currentUser: UsuarioLogado; onGravou: () => Promise<void>;
}) {
  const inicial = () => ({ tipo: classificacao?.tipo || sugestao?.tipo || '', detalhe: classificacao ? classificacao.detalhe : sugestao?.detalhe || null, itens: { ...(classificacao?.itens || {}) } as Record<string, ItemDiferente> });
  const [f, setF] = useState(inicial);
  const [porItem, setPorItem] = useState(() => Object.keys(classificacao?.itens || {}).length > 0);
  const [ocupado, setOcupado] = useState(false);
  const [aviso, setAviso] = useState<{ tom: 'ok' | 'erro'; texto: string } | null>(null);
  const [quem, setQuem] = useState('');
  const bloco = useRef<HTMLDivElement>(null);
  // o que está no banco mudou (esta gravação ou a de outra pessoa): a janela volta a mostrar o de agora
  const montou = useRef(false);
  useEffect(() => { if (!montou.current) { montou.current = true; return; } marcarBlocoGravado(bloco.current); setF(inicial()); setPorItem(Object.keys(classificacao?.itens || {}).length > 0); }, [classificacao?.confirmado_em, sugestao?.tipo]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    let vivo = true; setQuem('');
    if (classificacao?.confirmado_por_id) lerNomeDaPessoa(classificacao.confirmado_por_id).then(n => { if (vivo) setQuem(n); });
    return () => { vivo = false; };
  }, [classificacao?.confirmado_por_id]);

  const achados = useMemo(() => opsDosChassis(chassis, ops), [chassis, ops]);
  const cfops = f.tipo ? cfopsDaClassificacao({ tipo: f.tipo, detalhe: f.detalhe, itens: porItem ? f.itens : {} }, itens.length, nota.emitente_uf, ufNossa) : [];
  const igualAoGuardado = !!classificacao && classificacao.tipo === f.tipo && (classificacao.detalhe || null) === (f.detalhe || null) && JSON.stringify(classificacao.itens || {}) === JSON.stringify(porItem ? f.itens : {});

  const salvar = async () => {
    if (ocupado || !f.tipo) return;
    setOcupado(true); setAviso(null);
    const r = await classificarNotas([{ chave: nota.chave, tipo: f.tipo, detalhe: f.detalhe, itens: porItem ? f.itens : {}, origem: 'pessoa', antes: classificacao?.confirmado_em || null }], currentUser);
    await onGravou();
    setOcupado(false);
    if (r.ok) marcarBlocoGravado(bloco.current);
    setAviso(r.ok ? { tom: 'ok', texto: 'Tipo guardado.' } : { tom: 'erro', texto: r.erro });
  };
  const mudarItem = (n: number, tipo: string, detalhe: string | null) => setF(a => {
    const novos = { ...a.itens };
    if (tipo) novos[String(n)] = { tipo, detalhe }; else delete novos[String(n)];
    return { ...a, itens: novos };
  });

  return (
    <ParteVn titulo="Tipo da nota"><div ref={bloco} className="acn-fcad-resultado acn-pcp-caixa">
      {erro ? <Faixa tom="erro">Não foi possível ler o tipo das notas ({erro}).</Faixa> : (
        <>
          {classificacao
            ? <p className="acn-fcad-dica"><strong>{rotuloDaClassificacao(classificacao, itens.length)}</strong> — {classificacao.origem === 'planilha' ? 'veio da planilha' : 'confirmado na tela'} em {dataCurta(classificacao.confirmado_em)}{quem ? ` por ${quem}` : ''}.
              {classificacao.cfop_planilha && !cfopsDaClassificacao(classificacao, itens.length, nota.emitente_uf, ufNossa).includes(classificacao.cfop_planilha) && ` Na planilha o CFOP era ${classificacao.cfop_planilha}.`}</p>
            : sugestao ? <p className="acn-fcad-dica"><strong>Sugestão: {rotuloDoTipo(sugestao.tipo, sugestao.detalhe)}.</strong> {sugestao.motivo} Ainda não foi confirmada.</p>
              : <p className="acn-fcad-dica">Sem classificação, e o sistema não tem pista suficiente para sugerir.</p>}
          {podeClassificar && (
            <>
              <div className="acn-fcad-tipo">
                <EscolhaDoTipo rotulo="Tipo da nota" tipo={f.tipo} detalhe={f.detalhe} onChange={(tipo, detalhe) => setF(a => ({ ...a, tipo, detalhe }))} />
                <Botao pequeno variante="primario" icone={mdiCheck} disabled={ocupado || !f.tipo || igualAoGuardado} onClick={salvar}>{classificacao ? 'Salvar o tipo' : 'Confirmar o tipo'}</Botao>
              </div>
              {itens.length > 1 && <label className="acn-fcad-dica"><input type="checkbox" checked={porItem} onChange={e => setPorItem(e.target.checked)} /> Algum item é de outro tipo</label>}
              {porItem && itens.length > 1 && itens.map((i: Livre) => (
                <div key={i.n} className="acn-fcad-achado">
                  <EscolhaDoTipo rotulo={`Tipo do item ${i.n}`} vazio="o mesmo da nota" tipo={f.itens[String(i.n)]?.tipo || ''} detalhe={f.itens[String(i.n)]?.detalhe || null} onChange={(t, d) => mudarItem(i.n, t, d)} />
                  <span>{i.n}. {i.descricao || '—'}</span>
                </div>
              ))}
            </>
          )}
          {cfops.length > 0 && <p className="acn-fcad-dica">CFOP de entrada: <strong>{cfops.join(', ')}</strong> (calculado pelo tipo e pelo estado; a confirmar com a contabilidade).</p>}
          {aviso && <Faixa tom={aviso.tom}>{aviso.texto}</Faixa>}
        </>
      )}
      {achados.map(a => (
        <div key={a.chassi} className="acn-fcad-achado">
          <Selo familia={a.ops.length ? 'ok' : 'atencao'} ponto={false}>{a.ops.length ? a.ops.map(o => `OP ${o.opl}`).join(', ') : 'Sem OP'}</Selo>
          <span>chassi {a.chassi}{a.ops.length ? '' : ': nenhuma OP tem esse chassi'}</span>
        </div>
      ))}
    </div></ParteVn>
  );
}

// ═══ Confirmar as sugestões de uma vez ═════════════════════════════════════════════════════════
export function ConfirmarSugestoes({ linhas, ufDaEmpresa, currentUser, onClose, onGravou }: {
  linhas: { nota: Livre; sugestao: Sugestao }[]; ufDaEmpresa: Record<string, string>; currentUser: UsuarioLogado; onClose: () => void; onGravou: (texto: string) => Promise<void>;
}) {
  // o que a pessoa vê aqui não muda enquanto a janela está aberta
  const [fixas] = useState(linhas);
  const [escolha, setEscolha] = useState<Record<string, { marcada: boolean; tipo: string; detalhe: string | null }>>(() =>
    Object.fromEntries(linhas.map(l => [l.nota.chave, { marcada: l.sugestao.forca !== 'provavel', tipo: l.sugestao.tipo, detalhe: l.sugestao.detalhe }])));
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState('');
  const mostradas = fixas.slice(0, LIMITE);
  const marcadas = mostradas.filter(l => escolha[l.nota.chave].marcada && escolha[l.nota.chave].tipo);
  const mudar = (chave: string, p: Partial<{ marcada: boolean; tipo: string; detalhe: string | null }>) => setEscolha(a => ({ ...a, [chave]: { ...a[chave], ...p } }));
  const gravar = async () => {
    if (ocupado || !marcadas.length) return;
    setOcupado(true); setErro('');
    const r = await classificarNotas(marcadas.map<LinhaParaClassificar>(l => ({ chave: l.nota.chave, tipo: escolha[l.nota.chave].tipo, detalhe: escolha[l.nota.chave].detalhe, origem: 'pessoa', antes: null })), currentUser);
    setOcupado(false);
    if (!r.ok) { setErro(r.erro + (r.gravadas ? ` ${r.gravadas} já tinham sido guardadas.` : '')); await onGravou(''); return; }
    await onGravou(`Tipo guardado em ${r.gravadas} nota(s).`);
    onClose();
  };
  return (
    <JanelaFis titulo="Confirmar sugestões de tipo" onClose={onClose}
      rodape={<><Botao onClick={onClose}>Fechar</Botao><Botao variante="primario" icone={mdiCheck} disabled={ocupado || !marcadas.length} onClick={gravar}>{ocupado ? 'Guardando…' : `Confirmar ${marcadas.length} nota(s)`}</Botao></>}>
      <p className="acn-fcad-dica">Confira e desmarque o que não concordar. Já vêm marcadas as que saem do próprio documento ou de duas ou mais notas do mesmo fornecedor sem divergência; as de uma nota só, ou só da maioria, ficam para você marcar.</p>
      {erro && <Faixa tom="erro">{erro}</Faixa>}
      {fixas.length > LIMITE && <Faixa tom="atencao">Mostrando {LIMITE} de {fixas.length}. Confirme estas e abra de novo para as outras.</Faixa>}
      <div className="acn-rolagem">
        <table className="acn-tabela acn-densa">
          <thead><tr><th>Confirmar</th><th>Nota</th><th>Fornecedor</th><th>Tipo</th><th>CFOP</th><th>Por quê</th></tr></thead>
          <tbody>
            {mostradas.map(({ nota, sugestao }) => {
              const e = escolha[nota.chave];
              return (
                <tr key={nota.chave}>
                  <td><input type="checkbox" aria-label={`Confirmar a nota ${nota.numero}`} checked={e.marcada} onChange={ev => mudar(nota.chave, { marcada: ev.target.checked })} /></td>
                  <td className="acn-fcad-num">{nota.numero}<div className="acn-fraco">{dataCurta(nota.emissao_dia)}</div></td>
                  <td>{nota.emitente_nome || '—'}</td>
                  <td><EscolhaDoTipo rotulo={`Tipo da nota ${nota.numero}`} tipo={e.tipo} detalhe={e.detalhe} onChange={(tipo, detalhe) => mudar(nota.chave, { tipo, detalhe })} /></td>
                  <td className="acn-fcad-num">{cfopDeEntrada(e.tipo, nota.emitente_uf, ufDaEmpresa[nota.empresa]) || '—'}</td>
                  <td className="acn-fraco">{sugestao.motivo}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </JanelaFis>
  );
}

// ═══ A planilha que a empresa classificava à mão ═══════════════════════════════════════════════
const ORDEM: SituacaoNaImportacao[] = ['conferir', 'pronta', 'ja_classificada', 'sem_tipo', 'cancelada', 'fora'];

export function ImportarPlanilhaDeTipos({ notas, canceladas, classificacoes, currentUser, onClose, onGravou }: {
  notas: Livre[]; canceladas: Set<string>; classificacoes: Map<string, Classificacao>; currentUser: UsuarioLogado; onClose: () => void; onGravou: (texto: string) => Promise<void>;
}) {
  const entrada = useRef<HTMLInputElement>(null);
  const [arquivo, setArquivo] = useState('');
  const [lidas, setLidas] = useState<ReturnType<typeof lerPlanilhaDeTipos> | null>(null);
  const [escolha, setEscolha] = useState<Record<string, { marcada: boolean; tipo: string; detalhe: string | null }>>({});
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState('');
  const porChave = useMemo(() => new Map(notas.map(n => [n.chave as string, n])), [notas]);
  const plano = useMemo(() => (lidas ? planoDaImportacao(lidas.linhas, new Set(porChave.keys()), canceladas, classificacoes) : []), [lidas, porChave, canceladas, classificacoes]);
  const conta = (s: SituacaoNaImportacao) => plano.filter(l => l.situacao === s).length;
  const escolhiveis = useMemo(() => plano.filter(l => l.situacao === 'conferir' || l.situacao === 'pronta').sort((a, b) => ORDEM.indexOf(a.situacao) - ORDEM.indexOf(b.situacao)), [plano]);
  const marcadas = escolhiveis.filter(l => escolha[l.chave]?.marcada && escolha[l.chave]?.tipo);

  const abrir = async (f: File | undefined) => {
    if (!f) return;
    setErro(''); setArquivo(f.name);
    try {
      const r = lerPlanilhaDeTipos(await lerLinhasDaPlanilha(f));
      setLidas(r.erro ? null : r); setErro(r.erro);
      setEscolha(Object.fromEntries(r.linhas.map(l => [l.chave, { marcada: !l.duvida && !!l.tipo, tipo: l.tipo || '', detalhe: l.detalhe }])));
    } catch { setLidas(null); setErro('Não foi possível ler este arquivo como planilha.'); }
  };
  const mudar = (chave: string, p: Partial<{ marcada: boolean; tipo: string; detalhe: string | null }>) => setEscolha(a => ({ ...a, [chave]: { ...a[chave], ...p } }));
  const gravar = async () => {
    if (ocupado || !marcadas.length) return;
    setOcupado(true); setErro('');
    const r = await classificarNotas(marcadas.map<LinhaParaClassificar>(l => ({ chave: l.chave, tipo: escolha[l.chave].tipo, detalhe: escolha[l.chave].detalhe, cfop_planilha: /^\d{4}$/.test(l.cfop) ? l.cfop : null, origem: 'planilha' })), currentUser);
    setOcupado(false);
    if (!r.ok) { setErro(r.erro + (r.gravadas ? ` ${r.gravadas} já tinham sido guardadas.` : '')); await onGravou(''); return; }
    await onGravou(`Tipo guardado em ${r.gravadas} nota(s) pela planilha${r.ignoradas ? `; ${r.ignoradas} já estavam classificadas e não foram mexidas` : ''}.`);
    onClose();
  };

  return (
    <JanelaFis titulo="Trazer o tipo da planilha" onClose={onClose}
      rodape={<><Botao onClick={onClose}>Fechar</Botao>{lidas && <Botao variante="primario" icone={mdiCheck} disabled={ocupado || !marcadas.length} onClick={gravar}>{ocupado ? 'Guardando…' : `Guardar o tipo de ${marcadas.length} nota(s)`}</Botao>}</>}>
      <p className="acn-fcad-dica">Solte a planilha com as colunas <strong>ChaveAcesso</strong>, <strong>CFOP</strong> e <strong>DESCRIÇÃO TIPO NF</strong>. Ela é lida neste computador; <strong>só o tipo é gravado, e só quando você confirmar.</strong> O que já está classificado no sistema não é mexido.</p>
      <div className="acn-fcad-tipo">
        <input ref={entrada} className="acn-fcad-arquivo" type="file" accept=".xlsx,.xls,.csv" aria-label="Escolher a planilha de tipos" onChange={e => { abrir(e.target.files?.[0]); e.target.value = ''; }} />
        <Botao icone={mdiFileUploadOutline} onClick={() => entrada.current?.click()}>Escolher a planilha</Botao>
        {arquivo && <span className="acn-fcad-dica">{arquivo}</span>}
      </div>
      {erro && <Faixa tom="erro">{erro}</Faixa>}
      {lidas && (
        <>
          <div className="acn-fcad-tipo">
            {ORDEM.filter(s => conta(s) > 0).map(s => <Selo key={s} familia={s === 'pronta' ? 'ok' : s === 'conferir' ? 'atencao' : 'neutro'} ponto={false}>{ROTULO_DA_IMPORTACAO[s]}: {conta(s)}</Selo>)}
          </div>
          {conta('fora') > 0 && <p className="acn-fcad-dica">"Nota não guardada": o XML dela ainda não está no sistema. Guarde o XML e solte a planilha de novo.</p>}
          {escolhiveis.length === 0 ? <Faixa tom="info">Nada novo para classificar com esta planilha.</Faixa> : (
            <div className="acn-rolagem">
              <table className="acn-tabela acn-densa">
                <thead><tr><th>Guardar</th><th>Nota</th><th>Fornecedor</th><th>Na planilha</th><th>Tipo</th></tr></thead>
                <tbody>
                  {escolhiveis.slice(0, LIMITE).map(l => {
                    const n = porChave.get(l.chave)!; const e = escolha[l.chave];
                    return (
                      <tr key={l.chave}>
                        <td><input type="checkbox" aria-label={`Guardar a nota ${n.numero}`} checked={e.marcada} onChange={ev => mudar(l.chave, { marcada: ev.target.checked })} /></td>
                        <td className="acn-fcad-num">{n.numero}</td>
                        <td>{n.emitente_nome || '—'}</td>
                        <td>{l.descricao}{l.cfop ? ` · CFOP ${l.cfop}` : ''}{l.duvida && <div className="acn-fcad-achado acn-fcad-achado-a"><Selo familia="atencao" ponto={false}>Conferir</Selo><span>{l.duvida}</span></div>}</td>
                        <td><EscolhaDoTipo rotulo={`Tipo da nota ${n.numero}`} tipo={e.tipo} detalhe={e.detalhe} onChange={(tipo, detalhe) => mudar(l.chave, { tipo, detalhe })} /></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
          {escolhiveis.length > LIMITE && <Faixa tom="atencao">Mostrando {LIMITE} de {escolhiveis.length}. Guarde estas e solte a planilha de novo para as outras.</Faixa>}
        </>
      )}
    </JanelaFis>
  );
}
