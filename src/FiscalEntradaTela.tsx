// A aba "Notas de entrada" do Fiscal (03/12/2026, E1 de MODULO_FISCAL/PLANO_ENTRADA_DE_NOTAS.md): a pessoa solta os XMLs das notas que os fornecedores emitiram CONTRA a ACN e a DETECH
// e o sistema as guarda (cabeçalho, itens, parcelas e o XML). Os arquivos são lidos neste computador e NADA vai ao banco enquanto a pessoa não clicar em "Guardar". Esta fatia não cria
// fornecedor, não mexe em item nem em estoque e não gera título: é só o arquivo das notas recebidas, com a conferência (regras puras em FiscalEntrada.ts).
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { mdiMagnify, mdiRefresh, mdiDownload, mdiContentCopy, mdiFileUploadOutline, mdiDeleteOutline, mdiArchiveArrowDownOutline } from '@mdi/js';
import Icone from './Icone';
import { Botao, Faixa, Selo, Chips, hojeISO, type Familia, type Tom } from './Interface';
import { baixarPlanilha } from './ExportarPlanilha';
import { copiarTexto } from './CopiarTexto';
import { mostrarAviso } from './Feedback';
import { podeLancarEntradaDeNotas, podeVerValores } from './utils/permissoes';
import { formatarDocumento } from './ComprasFornecedores';
import { lerEmitentes } from './FiscalDados';
import { lerArquivoFiscal } from './FiscalXml';
import { canceladas as chavesCanceladas } from './FiscalArquivo';
import {
  conferirEntrada, empresaDoDestino, filtrarEntradas, resumoDasEntradas, situacaoDaEntrada, NOMES_DAS_REGRAS_DE_ENTRADA, ROTULO_DA_SITUACAO_DE_ENTRADA,
  FILTRO_VAZIO_DA_ENTRADA, type EmpresaNossa, type NotaDeEntrada, type SituacaoDaEntrada, type FiltroDaEntrada,
} from './FiscalEntrada';
import { guardarEntradas, lerEntradasGuardadas, lerDetalheDaEntrada, lerXmlDaEntrada } from './FiscalEntradaDados';
import { Janela } from './FiscalCadastrosTela';
import { lerCadastrosParaLigar } from './FiscalEntradaFornecedorDados';
import { FornecedoresDasNotas } from './FiscalEntradaFornecedorTela';
import { agruparEmitentes, type NotaDoEmitente } from './FiscalEntradaFornecedor';
import { ConferenciaComOSat } from './FiscalEntradaSatTela';
import type { NotaGuardada } from './FiscalEntradaSat';
import type { FornecedorCompras } from './ComprasFornecedores';
import type { UsuarioLogado } from './UsuarioLogado';
import type { Livre } from './LivreTipos';
import { conferirCte, empresaDoCte, ehChaveDeCte, type CteLido } from './FiscalCte';
import { guardarFretes, lerFretesGuardados, type FretesGuardados } from './FiscalCteDados';
import { FretesLidos, ListaDeFretes, type FreteLido } from './FiscalCteTela';
import { dinheiro, dataCurta, baixarTexto } from './FiscalEntradaComum';
import './fiscal.css';

const LIMITE_NA_TELA = 200;
const BLOCO = 25;           // arquivos lidos por vez, para a tela não congelar com um mês inteiro de XMLs

const quantidade = (v: number | null | undefined) => (v == null ? '—' : Number(v).toLocaleString('pt-BR', { maximumFractionDigits: 4 }));
const FAMILIA_DA_SITUACAO: Record<SituacaoDaEntrada, Familia> = { valida: 'ok', cancelada: 'neutro', sem_protocolo: 'atencao' };

type Lido = Livre & { tipo: string; xml: string };

// ═══ A janela de uma nota guardada ═══════════════════════════════════════════════════════════
function NotaDeEntradaModal({ nota, situacao, valor, verValores, fretes, onClose }: { nota: Livre; situacao: SituacaoDaEntrada; valor: number | null | undefined; verValores: boolean; fretes: Livre[]; onClose: () => void }) {
  const [d, setD] = useState<Awaited<ReturnType<typeof lerDetalheDaEntrada>> | null>(null);
  const [xml, setXml] = useState<{ texto: string; erro: string }>({ texto: '', erro: '' });
  useEffect(() => {
    let vivo = true;
    lerDetalheDaEntrada(nota.chave, verValores).then(r => { if (vivo) setD(r); });
    return () => { vivo = false; };
  }, [nota.chave, verValores]);
  const baixar = async () => {
    const r = xml.texto ? { xml: xml.texto, erro: '' } : await lerXmlDaEntrada(nota.chave);
    if (r.erro) { setXml({ texto: '', erro: r.erro }); return; }
    setXml({ texto: r.xml, erro: '' });
    baixarTexto(`NFe${nota.chave}.xml`, r.xml);
  };
  const copiar = async () => { const ok = await copiarTexto(nota.chave); mostrarAviso(ok ? 'Chave copiada.' : 'Não foi possível copiar: selecione a chave e copie à mão.', ok ? 'ok' : 'erro'); };
  const erros = d ? Object.values(d.erros) : [];
  return (
    <Janela titulo={`Nota ${nota.numero} · série ${nota.serie ?? '—'} · ${nota.empresa}`} onClose={onClose}
      rodape={<>{verValores && <Botao icone={mdiDownload} onClick={baixar}>Baixar o XML</Botao>}<Botao onClick={onClose}>Fechar</Botao></>}>
      <div className="acn-fcad-secao-tit"><Selo familia={FAMILIA_DA_SITUACAO[situacao]} ponto={false}>{ROTULO_DA_SITUACAO_DE_ENTRADA[situacao]}</Selo>
        {nota.bloqueios > 0 && <Selo familia="erro" ponto={false}>{nota.bloqueios} bloqueio(s) ao guardar</Selo>}
        {nota.alertas > 0 && <Selo familia="atencao" ponto={false}>{nota.alertas} alerta(s) ao guardar</Selo>}</div>
      {xml.erro && <Faixa tom="erro">{xml.erro}</Faixa>}
      <dl className="acn-fcad-dados">
        <div><dt>Emissão</dt><dd>{dataCurta(nota.emissao_dia)}</dd></div>
        <div><dt>Fornecedor</dt><dd>{nota.emitente_nome || '—'} ({formatarDocumento(nota.emitente_cnpj)}{nota.emitente_uf ? ` · ${nota.emitente_uf}` : ''})</dd></div>
        <div><dt>Empresa que recebeu</dt><dd>{nota.empresa}</dd></div>
        {verValores && <div><dt>Valor da nota</dt><dd>{dinheiro(valor)}</dd></div>}
        <div><dt>Natureza da operação</dt><dd>{nota.natureza || '—'}</dd></div>
        <div><dt>Veio do arquivo</dt><dd>{nota.arquivo || '—'}</dd></div>
      </dl>
      <div><span className="acn-fcad-dica">Chave de acesso</span> <Botao pequeno variante="discreto" icone={mdiContentCopy} aria-label="Copiar a chave" onClick={copiar} />
        <div className="acn-fcad-chave">{nota.chave}</div></div>
      {fretes.length > 0 && <div className="acn-fcad-resultado"><h3 className="acn-fcad-secao-tit">Frete desta nota</h3>
        {fretes.map(f => <div key={f.chave} className="acn-fcad-achado"><Selo familia={f.pago_por_nos ? 'ok' : 'neutro'} ponto={false}>CT-e {f.numero}</Selo><span>{f.emitente_nome || 'transportadora'} · {dataCurta(f.emissao_dia)} · {f.pago_por_nos ? 'pago por nós' : 'pago pelo outro lado'}</span></div>)}
      </div>}
      {nota.inf_adicional && <div className="acn-fcad-resultado"><h3 className="acn-fcad-secao-tit">Informações adicionais da nota</h3><p className="acn-fcad-dica">{nota.inf_adicional}</p></div>}
      {Array.isArray(nota.regras) && nota.regras.length > 0 && (
        <div className="acn-fcad-resultado"><h3 className="acn-fcad-secao-tit">O que a conferência achou ao guardar</h3>
          {nota.regras.map((r: string) => <div key={r} className="acn-fcad-achado acn-fcad-achado-a"><Selo familia="atencao" ponto={false}>{r}</Selo><span>{NOMES_DAS_REGRAS_DE_ENTRADA[r] || r}</span></div>)}
        </div>
      )}
      {!d ? <p className="acn-fcad-dica">Lendo os itens e as parcelas…</p> : (
        <>
          {erros.length > 0 && <Faixa tom="erro">Não foi possível ler parte desta nota ({erros.join('; ')}). O que aparece abaixo está incompleto.</Faixa>}
          <div className="acn-fcad-resultado"><h3 className="acn-fcad-secao-tit">Itens ({d.itens.length})</h3>
            <div className="acn-rolagem">
              <table className="acn-tabela acn-densa">
                <thead><tr><th>#</th><th>Código do fornecedor</th><th>Descrição</th><th>NCM</th><th>Un.</th><th>Qtd.</th>{verValores && <><th>Valor unit.</th><th>Total</th></>}</tr></thead>
                <tbody>
                  {d.itens.map((i: Livre) => {
                    const p = d.precos.get(i.n);
                    return (
                      <tr key={i.n}>
                        <td className="acn-fcad-num">{i.n}</td><td className="acn-fcad-num">{i.codigo || '—'}</td><td>{i.descricao || '—'}</td><td className="acn-fcad-num">{i.ncm || '—'}</td>
                        <td>{i.unidade || '—'}</td><td className="acn-fcad-num">{quantidade(i.quantidade)}</td>
                        {verValores && <><td className="acn-fcad-num">{p ? dinheiro(Number(p.valor_unitario)) : '—'}</td><td className="acn-fcad-num">{p ? dinheiro(p.valor_total == null ? null : Number(p.valor_total)) : '—'}</td></>}
                      </tr>
                    );
                  })}
                  {!d.itens.length && !d.erros.itens && <tr><td colSpan={verValores ? 8 : 6} className="acn-centro acn-fraco">A nota não tem itens.</td></tr>}
                </tbody>
              </table>
            </div>
          </div>
          {verValores && (
            <div className="acn-fcad-resultado"><h3 className="acn-fcad-secao-tit">Cobrança ({d.parcelas.length} parcela(s))</h3>
              {d.parcelas.length ? (
                <table className="acn-tabela acn-densa">
                  <thead><tr><th>Parcela</th><th>Vencimento</th><th>Valor</th></tr></thead>
                  <tbody>{d.parcelas.map((p: Livre) => <tr key={p.n}><td className="acn-fcad-num">{p.numero || p.n}</td><td className="acn-fcad-num">{dataCurta(p.vencimento)}</td><td className="acn-fcad-num">{dinheiro(p.valor == null ? null : Number(p.valor))}</td></tr>)}</tbody>
                </table>
              ) : (!d.erros.parcelas && <p className="acn-fcad-dica">A nota não traz duplicatas (pagamento à vista, por boleto à parte ou por outra forma).</p>)}
            </div>
          )}
          {d.eventos.length > 0 && (
            <div className="acn-fcad-resultado"><h3 className="acn-fcad-secao-tit">Eventos</h3>
              {d.eventos.map((e: Livre, i: number) => <div key={i} className="acn-fcad-achado"><Selo familia="neutro" ponto={false}>{e.tp_evento === '110111' ? 'Cancelamento' : e.tp_evento === '110110' ? 'Carta de correção' : e.tp_evento}</Selo><span>{dataCurta(e.data_dia)}{e.texto ? ` — ${e.texto}` : ''}</span></div>)}
            </div>
          )}
        </>
      )}
    </Janela>
  );
}

// ═══ A aba ═════════════════════════════════════════════════════════════════════════════════
export default function FiscalEntradaTela({ currentUser }: { currentUser: UsuarioLogado }) {
  const hoje = hojeISO();
  const verValores = podeVerValores(currentUser);
  const podeLancar = podeLancarEntradaDeNotas(currentUser);

  const [empresas, setEmpresas] = useState<EmpresaNossa[]>([]);
  const [erroEmpresas, setErroEmpresas] = useState('');
  const [guardadas, setGuardadas] = useState<Awaited<ReturnType<typeof lerEntradasGuardadas>> | null>(null);
  const [carregando, setCarregando] = useState(true);

  const [lidos, setLidos] = useState<Lido[]>([]);
  const [progresso, setProgresso] = useState<{ feitos: number; total: number } | null>(null);
  const [sobre, setSobre] = useState(false);
  const [guardando, setGuardando] = useState<{ feitas: number; total: number } | null>(null);
  const [resultado, setResultado] = useState<{ tom: Tom; texto: string } | null>(null);
  const entrada = useRef<HTMLInputElement>(null);
  const cancelar = useRef(false);

  const [filtro, setFiltro] = useState<FiltroDaEntrada>(FILTRO_VAZIO_DA_ENTRADA);
  const [aberta, setAberta] = useState<Livre | null>(null);
  // E2 (03/12/2026): a tela tem duas visões, as notas e os fornecedores delas (ligados ao cadastro do Compras)
  // 04/12/2026: a terceira visão cruza as notas guardadas com a planilha que o SAT gera (o que está na Fazenda e ainda não tem XML)
  // 08/12/2026: a quarta visão são os fretes (CT-e); os XMLs deles são soltos na mesma área das notas
  const [visao, setVisao] = useState<'notas' | 'ctes' | 'fornecedores' | 'sat'>('notas');
  const [fretes, setFretes] = useState<FretesGuardados | null>(null);
  const [cadastros, setCadastros] = useState<FornecedorCompras[]>([]);
  const [erroCadastros, setErroCadastros] = useState<string | null>(null);

  const carregar = async () => {
    setCarregando(true);
    const [n, f] = await Promise.all([lerEntradasGuardadas(verValores), lerFretesGuardados(verValores)]);
    setGuardadas(n); setFretes(f);
    setCarregando(false);
  };
  const carregarCadastros = async () => {
    const r = await lerCadastrosParaLigar();
    setCadastros(r.lista); setErroCadastros(r.erro);
  };
  useEffect(() => {
    lerEmitentes().then(r => {
      setEmpresas((r.lista || []).filter(e => e.ativo !== false && e.cnpj).map(e => ({ cnpj: e.cnpj as string, codigo: e.codigo as string })));
      setErroEmpresas(r.erro || '');
    });
    carregar();
    carregarCadastros();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const nomeDoCadastro = useMemo(() => new Map(cadastros.map(c => [c.id, c.nome])), [cadastros]);
  const fornecedoresSemLigacao = useMemo(() => agruparEmitentes((guardadas?.notas || []) as unknown as NotaDoEmitente[]).filter(g => g.situacao !== 'ligado').length, [guardadas]);

  // ── O que foi solto ──
  const ler = async (lista: File[]) => {
    const xmls = lista.filter(f => /\.xml$/i.test(f.name));
    if (!xmls.length) return;
    cancelar.current = false;
    setProgresso({ feitos: 0, total: xmls.length });
    const novos: Lido[] = [];
    for (let i = 0; i < xmls.length; i += BLOCO) {
      if (cancelar.current) break;
      const bloco = xmls.slice(i, i + BLOCO);
      const textos = await Promise.all(bloco.map(f => f.text().then(t => ({ f, t })).catch(() => ({ f, t: null as string | null }))));
      for (const { f, t } of textos) novos.push(t == null ? { tipo: 'outro', arquivo: f.name, motivo: 'não foi possível ler o arquivo', xml: '' } : ({ ...lerArquivoFiscal(f.name, t), xml: t } as Lido));
      setProgresso({ feitos: Math.min(i + BLOCO, xmls.length), total: xmls.length });
      await new Promise(r => setTimeout(r, 0));   // devolve a vez à tela entre um bloco e outro
    }
    setLidos(a => [...a, ...novos]);
    setProgresso(null);
    setResultado(null);
  };
  const soltar = (e: React.DragEvent) => { e.preventDefault(); setSobre(false); ler([...e.dataTransfer.files]); };
  const limpar = () => { cancelar.current = true; setLidos([]); setProgresso(null); setResultado(null); };

  const guardadasPorChave = useMemo(() => new Set((guardadas?.notas || []).map(n => n.chave as string)), [guardadas]);
  const lote = useMemo(() => {
    const vistas = new Set<string>();
    let repetidasNoLote = 0;
    const notas: (NotaDeEntrada & { xml: string })[] = [];
    for (const l of lidos) {
      if (l.tipo !== 'nota') continue;
      if (vistas.has(l.chave)) { repetidasNoLote++; continue; }
      vistas.add(l.chave);
      notas.push(l as unknown as NotaDeEntrada & { xml: string });
    }
    const ctes: (CteLido & { xml: string })[] = [];
    for (const l of lidos) {
      if (l.tipo !== 'cte') continue;
      if (vistas.has(l.chave)) { repetidasNoLote++; continue; }
      vistas.add(l.chave);
      ctes.push(l as unknown as CteLido & { xml: string });
    }
    return {
      notas, ctes, repetidasNoLote,
      eventos: lidos.filter(l => l.tipo === 'evento' && !ehChaveDeCte(l.chave)),
      eventosDeFrete: lidos.filter(l => l.tipo === 'evento' && ehChaveDeCte(l.chave)),
      outros: lidos.filter(l => l.tipo === 'outro' || l.tipo === 'inutilizacao'),
    };
  }, [lidos]);
  const fretesGuardadosPorChave = useMemo(() => new Set((fretes?.ctes || []).map(c => c.chave as string)), [fretes]);
  const fretesLidos = useMemo<FreteLido[]>(() => lote.ctes.map(c => {
    const achados = conferirCte(c, empresas, hoje);
    return { c, achados, barrado: achados.some(a => a.nivel === 'bloqueia'), jaGuardado: fretesGuardadosPorChave.has(c.chave), empresa: empresaDoCte(c, empresas)?.codigo || null };
  }), [lote, empresas, hoje, fretesGuardadosPorChave]);
  const fretesProntos = fretesLidos.filter(l => !l.barrado && !l.jaGuardado).length;
  const fretesBarrados = fretesLidos.filter(l => l.barrado).length;
  const fretesRepetidos = fretesLidos.filter(l => !l.barrado && l.jaGuardado).length;
  const temFreteNoLote = lote.ctes.length > 0 || lote.eventosDeFrete.length > 0;
  const temNotaNoLote = lote.notas.length > 0 || lote.eventos.length > 0 || !temFreteNoLote;
  const linhasLidas = useMemo(() => lote.notas.map(n => {
    const achados = conferirEntrada(n, empresas, hoje);
    return { n, achados, barrada: achados.some(a => a.nivel === 'bloqueia'), jaGuardada: guardadasPorChave.has(n.chave), empresa: empresaDoDestino(n.destDoc, empresas)?.codigo || null };
  }), [lote, empresas, hoje, guardadasPorChave]);
  const resumoLote = useMemo(() => ({
    notas: linhasLidas.length,
    aguardam: linhasLidas.filter(l => !l.barrada && !l.jaGuardada).length,
    jaGuardadas: linhasLidas.filter(l => !l.barrada && l.jaGuardada).length,
    barradas: linhasLidas.filter(l => l.barrada).length,
    comAlerta: linhasLidas.filter(l => !l.barrada && l.achados.length).length,
  }), [linhasLidas]);

  const guardar = async () => {
    if (guardando || !podeLancar) return;
    setResultado(null); setGuardando({ feitas: 0, total: 1 });
    const r = await guardarEntradas(lote, empresas, hoje, currentUser, (feitas, total) => setGuardando({ feitas, total }));
    // os fretes só vão depois que as notas foram: se as notas falharem, a pessoa repete tudo (o que já está guardado não é regravado)
    const rf = r.ok && temFreteNoLote ? await guardarFretes({ ctes: lote.ctes, eventos: lote.eventosDeFrete }, empresas, hoje, currentUser) : null;
    setGuardando(null);
    const t = r.totais;
    const tf = rf?.totais;
    const partes = [t.novas && `${t.novas} nota(s) nova(s)`, t.ligadas_auto && `${t.ligadas_auto} já entrou/entraram ligada(s) a um fornecedor que você tinha confirmado`, t.atualizadas && `${t.atualizadas} atualizada(s) com o protocolo`, t.repetidas && `${t.repetidas} já estava(m) guardada(s)`,
      t.eventos_novos && `${t.eventos_novos} evento(s)`, t.eventos_sem_nota && `${t.eventos_sem_nota} evento(s) de nota que não está guardada (ignorado[s])`,
      t.barradas && `${t.barradas} nota(s) barrada(s) pela conferência`, t.recusadas.length && `${t.recusadas.length} recusada(s) pelo banco`,
      t.semDado && `${t.semDado} arquivo(s) sem chave ou número que não puderam ser guardados`,
      tf?.novos && `${tf.novos} frete(s) novo(s)`, tf?.atualizados && `${tf.atualizados} frete(s) atualizado(s) com o protocolo`, tf?.repetidos && `${tf.repetidos} frete(s) já guardado(s)`,
      tf?.eventos_novos && `${tf.eventos_novos} evento(s) de frete`, tf?.eventos_sem_cte && `${tf.eventos_sem_cte} evento(s) de frete que não está guardado (ignorado[s])`,
      tf?.barrados && `${tf.barrados} frete(s) barrado(s) pela conferência`, tf?.recusados.length && `${tf.recusados.length} frete(s) recusado(s) pelo banco`,
      tf?.semDado && `${tf.semDado} frete(s) sem chave ou número que não puderam ser guardados`].filter(Boolean);
    if (!r.ok) {
      setResultado({ tom: 'erro', texto: `${r.parcial ? 'A gravação parou no meio: ' : 'Falha ao guardar: '}${r.erro}${r.parcial ? ' O que já foi guardado fica; é só repetir (o que já está guardado não é regravado).' : ''} ${partes.length ? 'Até aqui: ' + partes.join(', ') + '.' : ''}` });
    } else if (rf && !rf.ok) {
      setResultado({ tom: 'erro', texto: `As notas foram, mas os fretes falharam: ${rf.erro} É só clicar em "Guardar" de novo (o que já está guardado não é regravado). ${partes.length ? 'Até aqui: ' + partes.join(', ') + '.' : ''}` });
    } else {
      setResultado({ tom: t.recusadas.length || t.semDado || tf?.recusados.length || tf?.semDado ? 'atencao' : 'ok', texto: partes.length ? 'Guardado: ' + partes.join(', ') + '.' : 'Nada novo para guardar.' });
      setLidos([]);
    }
    carregar();
  };

  // ── A lista guardada ──
  const canceladas = useMemo(() => chavesCanceladas((guardadas?.eventos || []) as { chave: string; tp_evento: string; cstat?: string | null }[]), [guardadas]);
  const empresasDaLista = useMemo(() => [...new Set((guardadas?.notas || []).map(n => n.empresa as string).filter(Boolean))].sort(), [guardadas]);
  const todas = (guardadas?.notas || []) as Livre[];
  const filtradas = useMemo(() => filtrarEntradas(todas as never[], filtro, canceladas) as Livre[], [todas, filtro, canceladas]);
  const resumo = useMemo(() => resumoDasEntradas(filtradas as never[], canceladas, verValores && guardadas && !guardadas.erros.valores ? guardadas.valores : null), [filtradas, canceladas, verValores, guardadas]);
  const erros = guardadas ? Object.keys(guardadas.erros).map(k => ({ notas: 'as notas', eventos: 'os cancelamentos', valores: 'os valores' } as Record<string, string>)[k] || k) : [];
  const vazio = !carregando && guardadas && !guardadas.erros.notas && todas.length === 0;
  const set = (p: Partial<FiltroDaEntrada>) => setFiltro(f => ({ ...f, ...p }));

  const exportar = async () => {
    await baixarPlanilha('Notas_de_entrada', [{
      nome: 'Notas', colunas: [{ rotulo: 'Número' }, { rotulo: 'Série' }, { rotulo: 'Emissão', largura: 12 }, { rotulo: 'Empresa' }, { rotulo: 'Fornecedor', largura: 34 }, { rotulo: 'CNPJ do fornecedor', largura: 18 },
        ...(verValores ? [{ rotulo: 'Valor', formato: 'moeda' as const }] : []), { rotulo: 'Situação', largura: 14 }, { rotulo: 'Bloqueios', formato: 'inteiro' as const }, { rotulo: 'Alertas', formato: 'inteiro' as const }, { rotulo: 'Chave', largura: 46 }],
      linhas: filtradas.map(n => [n.numero, n.serie ?? '', dataCurta(n.emissao_dia), n.empresa, n.emitente_nome || '', formatarDocumento(n.emitente_cnpj),
        ...(verValores ? [guardadas?.valores.get(n.chave) ?? 0] : []), ROTULO_DA_SITUACAO_DE_ENTRADA[situacaoDaEntrada(n as { chave: string; autorizada: boolean | null }, canceladas)], n.bloqueios, n.alertas, n.chave]),
    }]);
  };

  return (
    <div>
      <div className="acn-ajuda">Notas que os fornecedores emitiram <strong>contra a ACN e a DETECH</strong> e os fretes (CT-e) das transportadoras. {podeLancar
        ? <>Solte aqui os XMLs (um mês inteiro de uma vez serve): <strong>os arquivos são lidos neste computador e nada é gravado enquanto você não clicar em "Guardar".</strong> Esta tela guarda e confere as notas e os fretes; ela não mexe em item nem em estoque e não gera conta a pagar. Na visão "Fornecedores" cada fornecedor é ligado ao cadastro do Compras, com a sua confirmação.</>
        : <>Você pode consultar as notas guardadas. Carregar XML é só de quem tem a aba Fiscal, Financeiro ou Compras e vê valores (o XML traz os valores).</>}</div>
      {erroEmpresas && <Faixa tom="erro">Não foi possível ler as empresas cadastradas ({erroEmpresas}). Sem elas a tela não sabe se a nota é nossa: não é possível guardar agora.</Faixa>}
      <div className="acn-fcad-barra">
        <Chips rotulo="O que ver" ativo={visao} onChange={v => setVisao(v as 'notas' | 'ctes' | 'fornecedores' | 'sat')} itens={[
          { id: 'notas', rotulo: 'Notas' },
          { id: 'ctes', rotulo: 'Fretes (CT-e)', titulo: 'Conhecimentos de frete das transportadoras guardados' },
          { id: 'fornecedores', rotulo: 'Fornecedores', contagem: guardadas && !guardadas.erros.notas && fornecedoresSemLigacao > 0 ? fornecedoresSemLigacao : null, titulo: 'Fornecedores das notas e o cadastro do Compras a que cada um está ligado' },
          { id: 'sat', rotulo: 'Conferir com o SAT', titulo: 'Cruza a planilha de notas que o SAT gera com os XMLs guardados: mostra o que está na Fazenda e ainda não tem XML' },
        ]} />
      </div>
      {visao === 'sat' ? (
        <ConferenciaComOSat notasGuardadas={(guardadas?.notas || []) as unknown as NotaGuardada[]} erroDasGuardadas={!!guardadas?.erros.notas || !!guardadas?.erros.eventos} carregando={carregando || !guardadas}
          canceladas={canceladas} valores={verValores && guardadas && !guardadas.erros.valores ? guardadas.valores : null} empresas={empresas} verValores={verValores} onTentarDeNovo={carregar} />
      ) : visao === 'fornecedores' ? (
        <FornecedoresDasNotas currentUser={currentUser} notas={guardadas?.notas || []} cadastros={cadastros} erroCadastros={erroCadastros} carregando={carregando}
          onMudou={async () => { await Promise.all([carregar(), carregarCadastros()]); }} />
      ) : (
      <>

      {podeLancar && (
        <div className="acn-fcad-soltar" data-sobre={sobre ? '1' : '0'}
          onDragOver={e => { e.preventDefault(); setSobre(true); }} onDragLeave={() => setSobre(false)} onDrop={soltar}>
          <Icone path={mdiFileUploadOutline} size={28} />
          <div><strong>Solte os arquivos .xml aqui</strong> ou escolha no computador (notas, fretes CT-e e cancelamentos)</div>
          <input ref={entrada} className="acn-fcad-arquivo" type="file" accept=".xml,text/xml,application/xml" multiple aria-label="Escolher arquivos XML"
            onChange={e => { ler([...(e.target.files || [])]); e.target.value = ''; }} />
          <div className="acn-fcad-acoes">
            <Botao variante="primario" disabled={!!progresso || !empresas.length} onClick={() => entrada.current?.click()}>Escolher arquivos</Botao>
            {(lidos.length > 0 || progresso) && <Botao icone={mdiDeleteOutline} onClick={limpar}>Limpar</Botao>}
          </div>
          {progresso && (
            <div role="status" className="acn-fcad-prog">
              <div className="acn-fcad-barra-prog"><i style={{ width: `${Math.round(progresso.feitos / progresso.total * 100)}%` }} /></div>
              <div className="acn-fcad-dica">Lendo {progresso.feitos} de {progresso.total}…</div>
            </div>
          )}
        </div>
      )}
      {resultado && <Faixa tom={resultado.tom}>{resultado.texto}</Faixa>}

      {podeLancar && lidos.length > 0 && (
        <>
          <div className="acn-kpis">
            <div className="acn-kpi"><span className="rot">Arquivos lidos</span><span className="val acn-num">{lidos.length}</span><span className="sub">{lote.eventos.length + lote.eventosDeFrete.length} evento(s){lote.ctes.length ? ` · ${lote.ctes.length} frete(s)` : ''} · {lote.outros.length} que não é nota{lote.ctes.length ? ' nem frete' : ''}</span></div>
            <div className="acn-kpi"><span className="rot">Prontas para guardar</span><span className="val acn-num">{resumoLote.aguardam + fretesProntos}</span><span className="sub">{lote.ctes.length ? `${resumoLote.aguardam} nota(s) · ${fretesProntos} frete(s) · ` : ''}{resumoLote.comAlerta + fretesLidos.filter(l => !l.barrado && l.achados.length).length} com alerta</span></div>
            <div className="acn-kpi"><span className="rot">Já guardadas</span><span className="val acn-num">{resumoLote.jaGuardadas + fretesRepetidos}</span><span className="sub">{guardadas?.erros.notas || (lote.ctes.length > 0 && fretes?.erros.ctes) ? 'não foi possível conferir' : lote.ctes.length ? `${resumoLote.jaGuardadas} nota(s) · ${fretesRepetidos} frete(s)` : 'não serão regravadas'}</span></div>
            <div className="acn-kpi"><span className="rot"><i data-acn-familia="erro" />Barradas</span><span className="val acn-num">{resumoLote.barradas + fretesBarrados}</span><span className="sub">{lote.ctes.length ? `${resumoLote.barradas} nota(s) · ${fretesBarrados} frete(s)` : 'não são guardadas'}</span></div>
          </div>
          <div className="acn-fcad-guardar">
            <div>
              <strong>{temFreteNoLote ? 'Guardar as notas e os fretes' : 'Guardar as notas'}</strong>
              <p className="acn-fcad-dica">Grava {resumoLote.aguardam} nota(s) nova(s){temFreteNoLote ? `, ${fretesProntos} frete(s) novo(s)` : ''} e {lote.eventos.length + lote.eventosDeFrete.length} evento(s). A nota barrada (chave errada, que não é para a ACN nem para a DETECH, ou que a SEFAZ não autorizou) não é guardada. O que já estava guardado não é regravado.</p>
            </div>
            <Botao variante="primario" icone={mdiArchiveArrowDownOutline} disabled={!!guardando || !!progresso || !empresas.length || (!resumoLote.aguardam && !lote.eventos.length && !fretesProntos && !lote.eventosDeFrete.length)} onClick={guardar}>
              {guardando ? `Guardando… ${guardando.feitas} de ${guardando.total}` : 'Guardar'}
            </Botao>
          </div>
          {lote.repetidasNoLote > 0 && <Faixa tom="info">{lote.repetidasNoLote} arquivo(s) repetido(s) neste lote (a mesma chave) foram contados uma vez só.</Faixa>}
          {lote.outros.length > 0 && <Faixa tom="atencao">{lote.outros.length} arquivo(s) não foram lidos como nota, frete ou evento: {lote.outros.slice(0, 5).map(o => `${o.arquivo} (${o.motivo || 'inutilização: não vale para notas recebidas'})`).join('; ')}{lote.outros.length > 5 ? '…' : ''}</Faixa>}
          {fretesLidos.length > 0 && <FretesLidos linhas={fretesLidos} verValores={verValores} />}
          {temNotaNoLote && temFreteNoLote && <h3 className="acn-fcad-secao-tit">Notas lidas ({linhasLidas.length})</h3>}
          {temNotaNoLote && <div className="acn-rolagem">
            <table className="acn-tabela acn-densa">
              <thead><tr><th>Nota</th><th>Emissão</th><th>Fornecedor</th><th>Empresa</th>{verValores && <th>Valor</th>}<th>Situação</th><th>Conferência</th></tr></thead>
              <tbody>
                {linhasLidas.slice(0, LIMITE_NA_TELA).map(l => (
                  <tr key={l.n.chave || l.n.arquivo}>
                    <td className="acn-fcad-num"><strong>{l.n.numero || '—'}</strong>{l.n.serie ? ` / série ${l.n.serie}` : ''}<div className="acn-fraco">{l.n.arquivo}</div></td>
                    <td className="acn-fcad-num">{dataCurta(l.n.emissao)}</td>
                    <td>{l.n.emitNome || '—'}<div className="acn-fraco acn-fcad-num">{formatarDocumento(l.n.emitCnpj)}</div></td>
                    <td>{l.empresa || '—'}</td>
                    {verValores && <td className="acn-fcad-num">{dinheiro(l.n.valorNF)}</td>}
                    <td>{l.barrada ? <Selo familia="erro" ponto={false}>Barrada</Selo> : l.jaGuardada ? <Selo familia="neutro" ponto={false}>Já guardada</Selo> : <Selo familia="ok" ponto={false}>Pronta</Selo>}</td>
                    <td>
                      {!l.achados.length ? <Selo familia="ok" ponto={false}>Nenhum achado</Selo> : (
                        <div className="acn-fcad-resultado">
                          {l.achados.map((a, i) => (
                            <div key={i} className={'acn-fcad-achado ' + (a.nivel === 'bloqueia' ? 'acn-fcad-achado-b' : 'acn-fcad-achado-a')}>
                              <Selo familia={a.nivel === 'bloqueia' ? 'erro' : 'atencao'} ponto={false}>{a.nivel === 'bloqueia' ? 'Bloqueia' : 'Alerta'}</Selo>
                              <span><strong>{NOMES_DAS_REGRAS_DE_ENTRADA[a.regra] || a.regra}.</strong> {a.texto}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
                {!linhasLidas.length && <tr><td colSpan={verValores ? 7 : 6} className="acn-centro acn-fraco">Nenhuma nota entre os arquivos lidos (só eventos ou arquivos que não são NF-e).</td></tr>}
              </tbody>
            </table>
          </div>}
          {linhasLidas.length > LIMITE_NA_TELA && <Faixa tom="atencao">Mostrando as primeiras {LIMITE_NA_TELA} de {linhasLidas.length} notas lidas; o botão Guardar leva todas.</Faixa>}
        </>
      )}

      {visao === 'ctes' ? (
        <ListaDeFretes dados={fretes} carregando={carregando} notasGuardadas={todas} verValores={verValores} podeLancar={podeLancar} onAtualizar={carregar} />
      ) : (
      <>
      <h3 className="acn-fcad-secao-tit">Notas guardadas</h3>
      {erros.length > 0 && <Faixa tom="erro" acao={<Botao pequeno onClick={carregar}>Tentar de novo</Botao>}>Não foi possível ler {erros.join('; ')}. {guardadas?.erros.notas ? 'A lista está incompleta e os números abaixo estão errados.' : 'Os números que dependem disso aparecem como "—".'}</Faixa>}
      {vazio ? (
        <div className="acn-fcad-guardar"><div><strong>Nenhuma nota de entrada guardada ainda.</strong><p className="acn-fcad-dica">{podeLancar ? 'Solte os XMLs acima e clique em "Guardar": as notas aparecem aqui.' : 'Quem tem a aba Fiscal, Financeiro ou Compras carrega os XMLs.'}</p></div></div>
      ) : (
        <>
          <div className="acn-kpis">
            <div className="acn-kpi"><span className="rot">Notas na lista</span><span className="val acn-num">{carregando && !guardadas ? '…' : resumo.notas}</span><span className="sub">{resumo.canceladas} cancelada(s)</span></div>
            <div className="acn-kpi"><span className="rot"><i data-acn-familia="atencao" />Sem protocolo</span><span className="val acn-num">{resumo.semProtocolo}</span><span className="sub">o XML não trouxe a resposta da SEFAZ</span></div>
            <div className="acn-kpi"><span className="rot"><i data-acn-familia="erro" />Com bloqueio</span><span className="val acn-num">{resumo.comBloqueio}</span><span className="sub">quando foram guardadas</span></div>
            {verValores && <div className="acn-kpi"><span className="rot">Valor da lista</span><span className="val acn-num">{resumo.total == null ? '—' : dinheiro(resumo.total)}</span><span className="sub">{resumo.total == null ? 'valores não lidos' : `sem as canceladas${resumo.semValor ? `; ${resumo.semValor} sem valor` : ''}`}</span></div>}
          </div>
          <div className="acn-fcad-barra">
            <div className="acn-cmp-busca-geral"><Icone path={mdiMagnify} size={14} /><input className="acn-input" type="search" value={filtro.busca} onChange={e => set({ busca: e.target.value })} aria-label="Buscar nota" placeholder="Número, fornecedor, CNPJ, chave…" /></div>
            <select className="acn-input acn-select-mini" value={filtro.empresa} onChange={e => set({ empresa: e.target.value })} aria-label="Empresa"><option value="todas">Todas as empresas</option>{empresasDaLista.map(x => <option key={x}>{x}</option>)}</select>
            <label className="acn-fcad-dica">De <input className="acn-input acn-select-mini" type="date" value={filtro.de} onChange={e => set({ de: e.target.value })} aria-label="Emitidas a partir de" /></label>
            <label className="acn-fcad-dica">até <input className="acn-input acn-select-mini" type="date" value={filtro.ate} onChange={e => set({ ate: e.target.value })} aria-label="Emitidas até" /></label>
            <Botao pequeno icone={mdiRefresh} onClick={carregar} disabled={carregando}>Atualizar</Botao>
            <Botao pequeno icone={mdiDownload} onClick={exportar} disabled={carregando || !filtradas.length}>Baixar planilha</Botao>
          </div>
          <div className="acn-fcad-barra"><Chips rotulo="Situação" ativo={filtro.situacao} onChange={v => set({ situacao: v })} itens={[
            { id: 'todas', rotulo: 'Todas' }, { id: 'valida', rotulo: 'Válidas' }, { id: 'cancelada', rotulo: 'Canceladas' }, { id: 'sem_protocolo', rotulo: 'Sem protocolo' },
          ]} /></div>
          {filtradas.length > LIMITE_NA_TELA && <Faixa tom="atencao">Mostrando as primeiras {LIMITE_NA_TELA} de {filtradas.length} notas. Use a busca ou os filtros; a planilha leva todas.</Faixa>}
          <div className="acn-rolagem">
            <table className="acn-tabela acn-densa">
              <thead><tr><th>Nota</th><th>Emissão</th><th>Fornecedor</th><th>Empresa</th>{verValores && <th>Valor</th>}<th>Situação</th><th>Conferência</th><th>Ações</th></tr></thead>
              <tbody>
                {filtradas.slice(0, LIMITE_NA_TELA).map(n => {
                  const sit = situacaoDaEntrada(n as never, canceladas);
                  return (
                    <tr key={n.chave}>
                      <td className="acn-fcad-num"><strong>{n.numero}</strong> / série {n.serie ?? '—'}<div className="acn-fraco">{n.natureza || ''}</div></td>
                      <td className="acn-fcad-num">{dataCurta(n.emissao_dia)}</td>
                      <td>{n.emitente_nome || '—'}<div className="acn-fraco acn-fcad-num">{formatarDocumento(n.emitente_cnpj)}</div>
                        {n.fornecedor_id ? <div className="acn-fraco">Cadastro: {nomeDoCadastro.get(n.fornecedor_id) || (erroCadastros ? '—' : 'não encontrado')}</div> : !erroCadastros && <div className="acn-fraco">Sem cadastro ligado</div>}</td>
                      <td>{n.empresa}</td>
                      {verValores && <td className="acn-fcad-num">{guardadas?.erros.valores ? '—' : dinheiro(guardadas?.valores.get(n.chave))}</td>}
                      <td><Selo familia={FAMILIA_DA_SITUACAO[sit]} ponto={false}>{ROTULO_DA_SITUACAO_DE_ENTRADA[sit]}</Selo></td>
                      <td>{n.bloqueios > 0 ? <Selo familia="erro" ponto={false}>{n.bloqueios} bloqueio(s)</Selo> : n.alertas > 0 ? <Selo familia="atencao" ponto={false}>{n.alertas} alerta(s)</Selo> : <Selo familia="ok" ponto={false}>Nenhum achado</Selo>}</td>
                      <td><Botao pequeno onClick={() => setAberta(n)}>Abrir</Botao></td>
                    </tr>
                  );
                })}
                {!filtradas.length && !carregando && <tr><td colSpan={verValores ? 8 : 7} className="acn-centro acn-fraco">Nenhuma nota com esse filtro.</td></tr>}
              </tbody>
            </table>
          </div>
        </>
      )}
      </>
      )}
      </>
      )}
      {aberta && <NotaDeEntradaModal nota={aberta} fretes={((fretes?.ctes || []) as Livre[]).filter(f => (f.nfe_chaves || []).includes(aberta.chave))} situacao={situacaoDaEntrada(aberta as never, canceladas)} valor={guardadas?.valores.get(aberta.chave)} verValores={verValores && !guardadas?.erros.valores} onClose={() => setAberta(null)} />}
    </div>
  );
}
