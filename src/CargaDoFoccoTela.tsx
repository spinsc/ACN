// A janela "Carregar do Focco" das contas a pagar e a receber (24/12/2026): escolher a empresa e o arquivo, dizer em que coluna está cada coisa, CONFERIR
// (o banco diz o que já existe, sem gravar nada) e só então carregar. Cargas anteriores podem ser desfeitas. Regras em CargaDoFocco.ts.
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { mdiClose, mdiCheck, mdiMagnify, mdiUndo } from '@mdi/js';
import { Botao, Faixa, Selo, hojeISO, type Tom } from './Interface';
import { confirmar, pedirTexto } from './Feedback';
import { EscolhaDeEmpresa } from './EscolhaDeEmpresa';
import { rotuloDaEmpresa, type CodigoDeEmpresa } from './Empresas';
import { celulasDoTexto } from './CargaDeSaldo';
import {
  CAMPOS, INICIO_DA_CARGA, acharCabecalho, emOrdemDeAtencao, erroDaCarga, lerDia, letraDaColuna, montarLinhas, resumoDaCarga, semMapa, situacaoNaTela, sugerirMapa,
  type Campo, type Conferido, type LinhaDaCarga, type Mapa, type TipoDaCarga,
} from './CargaDoFocco';
import { carregarContas, conferirCarga, desfazerCarga, lerCargas, type Carga } from './CargaDoFoccoDados';
import type { UsuarioLogado } from './UsuarioLogado';
import './cargafocco.css';

const LINHAS_A_VISTA = 300;
const dia = (d: string | null): string => (d ? `${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(0, 4)}` : '—');
const reais = (centavos: number): string => (centavos / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

const CAPA_DO_EXCEL = 'Este arquivo é só a capa de uma página salva pelo Excel: os dados ficam na pasta que termina em "_files". Abra no Excel e salve como "Pasta de Trabalho do Excel (.xlsx)".';

/** As células do arquivo: Excel, CSV ou o ".xls" que na verdade é uma página HTML (é como o Focco costuma exportar). */
async function celulasDoArquivo(arquivo: File): Promise<{ celulas: unknown[][]; erro: string }> {
  const nome = arquivo.name.toLowerCase();
  const bytes = await arquivo.arrayBuffer();
  const comeco = new TextDecoder('windows-1252').decode(bytes.slice(0, 4000)).replace(/^\uFEFF|^ï»¿/, '').trimStart().toLowerCase();
  const ehPagina = comeco.startsWith('<') || comeco.includes('<html');
  const ehTexto = /\.(csv|txt)$/.test(nome);
  const XLSX = await import('xlsx');
  let livro;
  if (ehPagina || ehTexto) {
    let texto = new TextDecoder('utf-8').decode(bytes);
    if (texto.includes('�') || /charset=["']?(windows-1252|iso-8859-1)/i.test(comeco)) texto = new TextDecoder('windows-1252').decode(bytes);
    if (ehPagina && /<frameset/i.test(texto)) return { celulas: [], erro: CAPA_DO_EXCEL };
    if (ehTexto && /[\t;]/.test(texto)) return { celulas: celulasDoTexto(texto), erro: '' };
    livro = XLSX.read(texto, { type: 'string', raw: true });   // raw: data e valor ficam como estão escritos, sem o leitor trocar dia por mês
  } else {
    livro = XLSX.read(bytes, { type: 'array' });
  }
  for (const folha of livro.SheetNames) {
    const celulas = XLSX.utils.sheet_to_json<unknown[]>(livro.Sheets[folha], { header: 1, raw: true, defval: '', range: 0 });
    if (celulas.some(l => l.some(c => String(c ?? '').trim() !== ''))) return { celulas, erro: '' };
  }
  return { celulas: [], erro: ehPagina ? CAPA_DO_EXCEL : 'Não achei nenhuma linha neste arquivo.' };
}

const SELO: Record<string, { texto: string; familia: 'ok' | 'erro' | 'neutro' | 'atencao' | 'info' }> = {
  entra: { texto: 'Entra', familia: 'ok' }, repetida: { texto: 'Já está no sistema', familia: 'neutro' }, antes: { texto: 'Antes de 01/12', familia: 'atencao' },
  problema: { texto: 'Não entra', familia: 'erro' }, a_conferir: { texto: 'A conferir', familia: 'info' },
};

function Planilha({ linhas, conferido, tipo }: { linhas: LinhaDaCarga[]; conferido: Conferido | null; tipo: TipoDaCarga }) {
  const ordenadas = emOrdemDeAtencao(linhas, conferido);
  return (
    <>
      <div className="acn-rolagem">
        <table className="acn-tabela acn-cfoc-tabela">
          <thead><tr><th>Linha</th><th>{tipo === 'pagar' ? 'Fornecedor' : 'Cliente'}</th><th>Nota</th><th>Vencimento</th><th>Valor</th><th>Situação</th></tr></thead>
          <tbody>
            {ordenadas.slice(0, LINHAS_A_VISTA).map(l => {
              const s = situacaoNaTela(l, conferido);
              const ja = conferido?.porLinha[l.linha]?.numero;
              return (
                <tr key={l.linha} data-linha={l.linha} data-situacao={s}>
                  <td data-rotulo="Linha">{l.linha}</td>
                  <td data-rotulo={tipo === 'pagar' ? 'Fornecedor' : 'Cliente'}><strong>{l.nome || '—'}</strong>{l.doc && <div className="acn-ajuda">{l.doc}</div>}</td>
                  <td data-rotulo="Nota">{l.numero || '—'}{l.parcela ? <span className="acn-ajuda"> · parc. {l.parcelaTexto || l.parcela}</span> : null}</td>
                  <td data-rotulo="Vencimento">{dia(l.vencimento)}</td>
                  <td data-rotulo="Valor">{l.valor === null ? '—' : reais(Math.round(l.valor * 100))}</td>
                  <td data-rotulo="Situação">
                    <Selo familia={SELO[s].familia}>{SELO[s].texto}</Selo>
                    {l.problema && <div className="acn-cfoc-ruim">{l.problema}</div>}
                    {s === 'repetida' && ja && <div className="acn-ajuda">{ja}</div>}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {ordenadas.length > LINHAS_A_VISTA && <div className="acn-ajuda">Mostrando {LINHAS_A_VISTA} de {ordenadas.length} linhas (as que pedem atenção vêm primeiro). Os totais contam todas.</div>}
    </>
  );
}

function CargasAnteriores({ cargas, erro, desfazer, ocupado }: { cargas: Carga[] | null; erro: string; desfazer: (c: Carga) => void; ocupado: boolean }) {
  return (
    <div className="acn-cfoc-anteriores">
      <div className="acn-label">Cargas anteriores</div>
      {erro && <Faixa tom="erro">Não foi possível ler as cargas anteriores ({erro}).</Faixa>}
      {!erro && cargas === null && <div className="acn-ajuda">Lendo…</div>}
      {!erro && cargas && !cargas.length && <div className="acn-ajuda">Nenhuma carga ainda.</div>}
      {!!cargas?.length && (
        <ul>
          {cargas.map(c => (
            <li key={c.id} data-carga={c.numero}>
              <span><strong>{c.numero}</strong> · {dia(c.criado_em.slice(0, 10))} · {rotuloDaEmpresa(c.empresa)} · {c.criadas} conta(s){c.arquivo_nome ? ` · ${c.arquivo_nome}` : ''}{c.criado_por_nome ? ` · ${c.criado_por_nome}` : ''}
                {c.desfeita_em && <span className="acn-cfoc-desfeita"> · {c.desfeitas} desfeita(s) em {dia(c.desfeita_em.slice(0, 10))} ({c.desfeita_motivo})</span>}
              </span>
              {(c.desfeitas || 0) < c.criadas && <Botao pequeno variante="discreto" icone={mdiUndo} onClick={() => desfazer(c)} disabled={ocupado}>Desfazer</Botao>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function JanelaDaCargaDoFocco({ tipo, currentUser, onClose, onFeito }: { tipo: TipoDaCarga; currentUser: UsuarioLogado; onClose: () => void; onFeito: () => void }) {
  const [empresa, setEmpresa] = useState<CodigoDeEmpresa | null>(null);
  const [arquivo, setArquivo] = useState('');
  const [celulas, setCelulas] = useState<unknown[][] | null>(null);
  const [cabecalho, setCabecalho] = useState(-1);
  const [mapa, setMapa] = useState<Mapa>(semMapa());
  const [colado, setColado] = useState('');
  const [conferido, setConferido] = useState<Conferido | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [aviso, setAviso] = useState<{ tom: Tom; texto: string } | null>(null);
  const [cargas, setCargas] = useState<{ cargas: Carga[] | null; erro: string }>({ cargas: null, erro: '' });
  const hoje = hojeISO();
  const nomeDoTipo = tipo === 'pagar' ? 'contas a pagar' : 'contas a receber';

  const lerAnteriores = useCallback(async () => { const r = await lerCargas(tipo); setCargas(r); }, [tipo]);
  useEffect(() => { void lerAnteriores(); }, [lerAnteriores]);

  const usar = (novas: unknown[][], nome: string) => {
    const c = acharCabecalho(novas);
    setCelulas(novas); setArquivo(nome); setCabecalho(c); setMapa(c < 0 ? semMapa() : sugerirMapa(novas[c], tipo)); setConferido(null); setAviso(null);
  };
  const abrir = async (f: File | undefined) => {
    if (!f) return;
    setOcupado(true); setAviso(null);
    try {
      const r = await celulasDoArquivo(f);
      if (r.erro) { setCelulas(null); setConferido(null); setAviso({ tom: 'erro', texto: r.erro }); } else usar(r.celulas, f.name);
    } catch { setCelulas(null); setConferido(null); setAviso({ tom: 'erro', texto: 'Não consegui abrir este arquivo. Salve como .xlsx ou .csv e tente de novo.' }); }
    setOcupado(false);
  };

  const lidas = useMemo(() => (celulas ? montarLinhas(celulas, cabecalho, mapa, hoje) : null), [celulas, cabecalho, mapa, hoje]);
  const colunas = useMemo(() => {
    if (!celulas) return [];
    const n = celulas.reduce((m, l) => Math.max(m, l.length), 0);
    const primeira = celulas.slice(cabecalho + 1).find(l => l.filter(c => String(c ?? '').trim() !== '').length > 1) || [];
    return Array.from({ length: n }, (_, i) => {
      const titulo = String(cabecalho >= 0 ? celulas[cabecalho]?.[i] ?? '' : '').trim() || `Coluna ${letraDaColuna(i)}`;
      const bruto = primeira[i];
      const exemplo = typeof bruto === 'number' && /venc|vcto|emiss|data/i.test(titulo) && lerDia(bruto) ? dia(lerDia(bruto)) : String(bruto ?? '').trim();   // data do Excel não aparece como número
      return { i, rotulo: exemplo ? `${titulo} (ex.: ${exemplo.slice(0, 24)})` : titulo };
    });
  }, [celulas, cabecalho]);
  const resumo = useMemo(() => (lidas ? resumoDaCarga(lidas.linhas, conferido) : null), [lidas, conferido]);

  const trocarColuna = (campo: Campo, col: number) => { setMapa(m => ({ ...m, [campo]: col })); setConferido(null); setAviso(null); };
  const trocarCabecalho = (n: number) => {
    if (!celulas || !Number.isInteger(n) || n < 0 || n > celulas.length) return;
    setCabecalho(n - 1); setMapa(n === 0 ? semMapa() : sugerirMapa(celulas[n - 1] || [], tipo)); setConferido(null); setAviso(null);
  };

  const conferir = async () => {
    if (!lidas) return;
    const erro = erroDaCarga(empresa, mapa, lidas, tipo);
    if (erro) { setAviso({ tom: 'erro', texto: erro }); return; }
    setOcupado(true); setAviso(null);
    const r = await conferirCarga({ tipo, empresa: empresa as string, arquivo, linhas: lidas.linhas });
    setOcupado(false);
    if (r.erro) setAviso({ tom: 'erro', texto: `Não foi possível conferir: ${r.erro}` }); else setConferido(r.conferido);
  };

  const carregar = async () => {
    if (!lidas || !conferido || !empresa || !resumo) return;
    if (!await confirmar(`Carregar ${conferido.criadas} conta(s) como ${nomeDoTipo} da ${rotuloDaEmpresa(empresa)}, somando ${reais(resumo.entra.centavos)}?\n\nAs que já estão no sistema ficam de fora. Se depois chegar o XML da nota, vale a conta que nasce do XML, no lugar da que veio do Focco.`)) return;
    setOcupado(true); setAviso(null);
    const r = await carregarContas({ tipo, empresa, arquivo, linhas: lidas.linhas }, currentUser);
    setOcupado(false);
    if (!r.ok) { setAviso({ tom: 'erro', texto: `Não foi possível carregar: ${r.erro}` }); return; }
    setCelulas(null); setConferido(null); setArquivo(''); setColado('');
    setAviso({ tom: 'ok', texto: `Carga ${r.numero}: ${r.criadas} conta(s) entraram${r.repetidas ? ` e ${r.repetidas} já estavam no sistema` : ''}.` });
    void lerAnteriores(); onFeito();
  };

  const desfazer = async (c: Carga) => {
    const motivo = await pedirTexto(`Desfazer a carga ${c.numero}?\n\nAs contas dela que ninguém programou, pagou ou recebeu são canceladas (nada se apaga). Diga o motivo:`);
    if (motivo === null) return;
    setOcupado(true); setAviso(null);
    const r = await desfazerCarga(c, motivo.trim(), currentUser);
    setOcupado(false);
    if (!r.ok) { setAviso({ tom: 'erro', texto: `Não foi possível desfazer: ${r.erro}` }); return; }
    setAviso({ tom: 'ok', texto: `Carga ${c.numero}: ${r.desfeitas} conta(s) canceladas${r.ficaram ? `; ${r.ficaram} ficaram (já programadas, pagas, recebidas ou canceladas pela nota)` : ''}.` });
    setConferido(null); void lerAnteriores(); onFeito();
  };

  return (
    <div className="modal-overlay">
      <div className="modal-box acn-modal-cadastro acn-cfoc-jan" role="dialog" aria-label={`Carregar ${nomeDoTipo} do Focco`}>
        <div className="acn-modal-cab"><span className="modal-title">Carregar do Focco — {nomeDoTipo}</span><Botao pequeno variante="discreto" icone={mdiClose} aria-label="Fechar" onClick={onClose} /></div>
        <div className="acn-modal-corpo acn-form-cheio" data-carga-do-focco={tipo}>
          <p className="acn-ajuda">Exporte do Focco o relatório das <strong>{nomeDoTipo} em aberto</strong> (Excel ou CSV), uma empresa por vez. Só entra o que vence de {dia(INICIO_DA_CARGA)} em diante, e a conta que já está no sistema não se repete. Nada é gravado antes de "Carregar".</p>
          <EscolhaDeEmpresa rotulo="De que empresa é este relatório?" valor={empresa} onChange={v => { setEmpresa(v); setConferido(null); setAviso(null); }} desabilitado={ocupado} />
          <div className="acn-fcad-campo">
            <label className="acn-label" htmlFor="cfoc-arquivo">Arquivo do relatório</label>
            <input id="cfoc-arquivo" type="file" accept=".xlsx,.xls,.csv,.txt,.htm,.html" disabled={ocupado} onChange={e => { void abrir(e.target.files?.[0]); e.target.value = ''; }} />
            {arquivo && <span className="acn-ajuda">Lido: {arquivo}</span>}
          </div>
          <details className="acn-cfoc-colar">
            <summary>Ou colar as linhas copiadas do Excel</summary>
            <textarea className="acn-input" rows={5} value={colado} onChange={e => setColado(e.target.value)} aria-label="Linhas copiadas do Excel" />
            <Botao pequeno onClick={() => usar(celulasDoTexto(colado), 'colado')} disabled={ocupado || !colado.trim()}>Ler o que colei</Botao>
          </details>

          {aviso && <Faixa tom={aviso.tom}>{aviso.texto}</Faixa>}

          {celulas && lidas && resumo && (
            <>
              <div className="acn-cfoc-colunas" data-colunas="1">
                <label className="acn-cfoc-campo">
                  <span className="acn-label">Títulos das colunas na linha (0 = não há)</span>
                  <input className="acn-input" type="number" min={0} max={celulas.length} value={cabecalho + 1} onChange={e => trocarCabecalho(Number(e.target.value))} />
                </label>
                {CAMPOS.map(c => (
                  <label key={c.id} className="acn-cfoc-campo">
                    <span className="acn-label">{c.rotulo(tipo)}{c.obrigatorio ? ' *' : ''}</span>
                    <select className="acn-input" data-campo={c.id} value={mapa[c.id]} onChange={e => trocarColuna(c.id, Number(e.target.value))}>
                      <option value={-1}>{c.obrigatorio ? 'Escolha a coluna' : 'Não há'}</option>
                      {colunas.map(col => <option key={col.i} value={col.i}>{col.rotulo}</option>)}
                    </select>
                  </label>
                ))}
              </div>
              <div className="acn-cfoc-resumo" data-resumo="1">
                {conferido
                  ? <><span><b>{resumo.entra.n}</b> entram ({reais(resumo.entra.centavos)})</span><span><b>{resumo.repetida.n}</b> já estão no sistema ({reais(resumo.repetida.centavos)})</span></>
                  : <span><b>{resumo.a_conferir.n}</b> a conferir ({reais(resumo.a_conferir.centavos)})</span>}
                {!!resumo.antes.n && <span><b>{resumo.antes.n}</b> vencem antes de 01/12 (ficam de fora)</span>}
                {!!resumo.problema.n && <span className="acn-cfoc-ruim"><b>{resumo.problema.n}</b> com problema (ficam de fora)</span>}
                {!!lidas.ignoradas && <span className="acn-ajuda">{lidas.ignoradas} linha(s) de título ou total ignoradas</span>}
              </div>
              <Planilha linhas={lidas.linhas} conferido={conferido} tipo={tipo} />
            </>
          )}

          <CargasAnteriores cargas={cargas.cargas} erro={cargas.erro} desfazer={c => { void desfazer(c); }} ocupado={ocupado} />
        </div>
        <div className="acn-modal-rodape acn-cfoc-rodape">
          <Botao onClick={onClose}>Fechar</Botao>
          {celulas && !conferido && <Botao variante="primario" icone={mdiMagnify} onClick={() => { void conferir(); }} disabled={ocupado}>{ocupado ? 'Conferindo…' : 'Conferir'}</Botao>}
          {conferido && <Botao variante="primario" icone={mdiCheck} onClick={() => { void carregar(); }} disabled={ocupado || !conferido.criadas}>{ocupado ? 'Carregando…' : conferido.criadas ? `Carregar ${conferido.criadas} conta(s)` : 'Nada novo para carregar'}</Botao>}
        </div>
      </div>
    </div>
  );
}
