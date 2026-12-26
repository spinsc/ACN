// ─────────────────────────────────────────────────────────────────────────────
// VIAGENS — as peças de entrada que a janela da viagem e o Simulador usam juntas (busca de endereço, colar vários endereços, lista de pedágios e outros custos, impressão do orçamento).
// Estavam dentro do ViagensTab.tsx; saíram para cá em 09/12/2026, quando o Simulador passou a precisar delas, para as duas telas não dependerem uma da outra. Nada mudou no comportamento.
// ─────────────────────────────────────────────────────────────────────────────
import React, { useState, useEffect } from 'react';
import { Botao, ItemDeLista, Faixa } from './Interface';
import Icone from './Icone';
import { buscarEndereco, buscarVariosEnderecos, linhasDeEnderecos, nomeCurto, type PernaDaRota, type Ponto } from './ViagemRota';
import { fmtKm, fmtHoras, textoDoOrcamento, textoDoRoteiro } from './ViagemCalculo';
import { CampoNumero } from './ViagemCampos';
import { montarRoteiro } from './ViagemRoteiro';
import type { Livre } from './LivreTipos';
import type { LinhaDeCusto, ResultadoViagem } from './ViagemCalculo';
import type { Parada } from './ViagemTipos';
import { mdiPlus, mdiClose, mdiMagnify, mdiMapMarker } from '@mdi/js';

const novoId = () => Math.random().toString(36).slice(2, 8);

/** Procura um endereço ou cidade e deixa escolher entre os candidatos. */
export function BuscaDeEndereco({ rotulo, placeholder, onEscolher, semente }: { rotulo: string; placeholder?: string; onEscolher: (p: Parada) => unknown; semente?: { texto: string; n: number } | null }) {
  const [q, setQ] = useState('');
  const [lista, setLista] = useState<Ponto[] | null>(null);
  const [erro, setErro] = useState('');
  const [buscando, setBuscando] = useState(false);
  const buscar = async (texto?: unknown) => {
    if (buscando) return;
    const consulta = typeof texto === 'string' ? texto : q;
    setBuscando(true); setErro(''); setLista(null);
    try {
      const r = await buscarEndereco(consulta);
      if (!r.length) setErro('Nada encontrado. Tente a cidade e o estado, por exemplo "Sorocaba, SP".');
      setLista(r);
    } catch (e: any) { // any-ok: erro qualquer, só se lê a mensagem
      setErro('Não foi possível buscar: ' + (e?.message || e)); }
    finally { setBuscando(false); }
  };
  // o destino que a OP indica: o botão da faixa manda o texto para cá e a busca já roda (04/11/2026)
  useEffect(() => { if (semente?.texto) { setQ(semente.texto); buscar(semente.texto); } }, [semente?.n]);
  return (
    <div className="acn-vg-busca">
      <div className="acn-vg-busca-linha">
        <input className="acn-input" aria-label={rotulo} placeholder={placeholder} value={q} onChange={e => setQ(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') buscar(); }} />
        <Botao pequeno variante="secundario" icone={mdiMagnify} disabled={buscando || q.trim().length < 3} onClick={() => buscar()}>{buscando ? 'Buscando…' : 'Buscar'}</Botao>
      </div>
      {erro && <div className="acn-vg-erro">{erro}</div>}
      {lista && lista.length > 0 && (
        <div className="acn-vg-cands" role="listbox" aria-label="Resultados da busca">
          {lista.map((c, i) => (
            <ItemDeLista key={i} tom="opcao" role="option" onClick={() => { onEscolher({ id: novoId(), texto: c.texto, lat: c.lat, lng: c.lng }); setQ(''); setLista(null); }}>
              <Icone path={mdiMapMarker} size={14} /> {c.texto}
            </ItemDeLista>
          ))}
        </div>
      )}
    </div>
  );
}

/**
 * Cola vários endereços de uma vez (um por linha): cada linha é procurada, a pessoa confere o resultado escolhido (pode trocar entre os candidatos) e acrescenta todos às paradas.
 * As linhas que não foram achadas voltam para a caixa, para corrigir e buscar de novo sem perder as que já deram certo.
 */
export function ColarEnderecos({ onAdicionar }: { onAdicionar: (lista: Parada[]) => unknown }) {
  const [aberto, setAberto] = useState(false);
  const [texto, setTexto] = useState('');
  const [achados, setAchados] = useState<{ linha: string; candidatos: Ponto[]; idx: number }[]>([]);
  const [falhas, setFalhas] = useState<string[]>([]);
  const [progresso, setProgresso] = useState<{ feitos: number; total: number } | null>(null);
  const cancelar = React.useRef(false);
  const linhas = linhasDeEnderecos(texto);
  const buscando = !!progresso;

  const buscar = async () => {
    if (buscando || !linhas.length) return;
    cancelar.current = false; setFalhas([]); setProgresso({ feitos: 0, total: linhas.length });
    const rs = await buscarVariosEnderecos(linhas, { aoAndar: (feitos, total) => setProgresso({ feitos, total }), cancelado: () => cancelar.current });
    const ok = rs.filter(r => !r.erro).map(r => ({ linha: r.linha, candidatos: r.candidatos, idx: 0 }));
    const ruins = rs.filter(r => r.erro);
    const naoFeitas = linhas.slice(rs.length);   // se a pessoa cancelou no meio, o que não foi procurado continua na caixa
    setAchados(a => [...a, ...ok]);
    setFalhas(ruins.map(r => `${r.linha} — ${r.erro}`));
    setTexto([...ruins.map(r => r.linha), ...naoFeitas].join('\n'));
    setProgresso(null);
  };
  const adicionar = () => {
    onAdicionar(achados.map(a => { const c = a.candidatos[a.idx]; return { id: novoId(), texto: c.texto, lat: c.lat, lng: c.lng, dias: 0 }; }));
    setAchados([]); setFalhas([]); setTexto(''); setAberto(false);
  };
  if (!aberto) return <div><Botao pequeno icone={mdiPlus} onClick={() => setAberto(true)}>Colar vários endereços</Botao></div>;
  return (
    <div className="acn-vg-colar">
      <label className="acn-label" htmlFor="vg-colar-texto">Vários endereços ou cidades, um por linha</label>
      <textarea id="vg-colar-texto" className="acn-input" rows={5} disabled={buscando} placeholder={'Campinas, SP\nRua das Flores 100, Sorocaba, SP\nRibeirão Preto, SP'} value={texto} onChange={e => setTexto(e.target.value)} />
      <div className="acn-vg-acoes">
        <Botao pequeno variante="secundario" icone={mdiMagnify} disabled={buscando || !linhas.length} onClick={buscar}>{buscando ? `Buscando ${progresso!.feitos} de ${progresso!.total}…` : `Buscar ${linhas.length || ''} endereço(s)`}</Botao>
        {buscando && <Botao pequeno onClick={() => { cancelar.current = true; }}>Parar</Botao>}
        <Botao pequeno variante="discreto" disabled={buscando} onClick={() => { setAberto(false); setTexto(''); setAchados([]); setFalhas([]); }}>Fechar</Botao>
      </div>
      {falhas.length > 0 && <Faixa tom="atencao">Não achei estas linhas (elas voltaram para a caixa acima; escreva a cidade e o estado, por exemplo "Sorocaba, SP", e busque de novo):<ul className="acn-vg-colar-falhas">{falhas.map((f, i) => <li key={i}>{f}</li>)}</ul></Faixa>}
      {achados.length > 0 && (
        <div className="acn-vg-colar-achados">
          <div className="acn-quadro-titulo">ACHADOS ({achados.length}) — confira o local escolhido</div>
          {achados.map((a, i) => (
            <div key={i} className="acn-vg-colar-it">
              <span className="acn-vg-colar-linha" title={a.linha}>{a.linha}</span>
              <select className="acn-input" aria-label={`Local escolhido para "${a.linha}"`} value={a.idx} onChange={e => setAchados(l => l.map((x, j) => (j === i ? { ...x, idx: Number(e.target.value) } : x)))}>
                {a.candidatos.map((c, k) => <option key={k} value={k}>{c.texto}</option>)}
              </select>
              <Botao variante="discreto" pequeno icone={mdiClose} aria-label={`Tirar "${a.linha}"`} title="Tirar" onClick={() => setAchados(l => l.filter((_, j) => j !== i))} />
            </div>
          ))}
          <div className="acn-ajuda">O mapa devolve o primeiro resultado como o mais provável, mas pode ser de outra cidade com o mesmo nome: confira o texto do local escolhido.</div>
          <div className="acn-vg-acoes"><Botao pequeno variante="primario" icone={mdiPlus} disabled={buscando} onClick={adicionar}>Adicionar {achados.length} parada(s)</Botao></div>
        </div>
      )}
    </div>
  );
}

/** Lista de linhas "descrição + valor" (pedágios, outros custos). */
export function ListaDeLinhas({ titulo, linhas, onChange, placeholder, ajuda }: { titulo: string; linhas: LinhaDeCusto[]; onChange: (l: LinhaDeCusto[]) => unknown; placeholder?: string; ajuda?: React.ReactNode }) {
  const mudar = (id: string, campo: string, v: unknown) => onChange(linhas.map(l => (l.id === id ? { ...l, [campo]: v } : l)));
  return (
    <div className="acn-vg-linhas">
      <div className="acn-quadro-titulo">{titulo}</div>
      {ajuda && <div className="acn-ajuda">{ajuda}</div>}
      {linhas.map(l => (
        <div key={l.id} className="acn-vg-linha">
          <input className="acn-input" aria-label={`${titulo}: descrição`} placeholder={placeholder} value={l.descricao} onChange={e => mudar(l.id, 'descricao', e.target.value)} />
          <CampoNumero rotulo="" valor={l.valor} sufixo="R$" onChange={(n: number) => mudar(l.id, 'valor', n)} />
          <Botao variante="discreto" pequeno icone={mdiClose} aria-label="Tirar esta linha" title="Tirar" onClick={() => onChange(linhas.filter(x => x.id !== l.id))} />
        </div>
      ))}
      <div><Botao pequeno icone={mdiPlus} onClick={() => onChange([...linhas, { id: novoId(), descricao: '', valor: 0 }])}>Adicionar linha</Botao></div>
    </div>
  );
}

// ── impressão ────────────────────────────────────────────────────────────────
export function abrirImpressao(v: Livre, r: ResultadoViagem, opcoes: { titulo?: string; texto?: string } = {}) {
  const esc = (t: unknown) => String(t ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' } as Record<string, string>)[c]);
  const titulo = opcoes.titulo || 'Orçamento de viagem';
  const texto = esc(opcoes.texto ?? textoDoOrcamento(v, r)).replace(/\n/g, '<br>');
  const roteiroTexto = esc(textoDoRoteiro(v, montarRoteiro(v))).replace(/\n/g, '<br>').replace(/ {2}/g, '&nbsp;&nbsp;');
  const pernas = (v.rota?.pernas || []).map((p: PernaDaRota) => `<tr><td>${esc(nomeCurto(p.de))}</td><td>${esc(nomeCurto(p.para))}</td><td style="text-align:right">${fmtKm(p.km)}</td><td style="text-align:right">${fmtHoras(p.horas)}</td></tr>`).join('');
  const html = `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>${esc(titulo)}</title>
    <style>body{font-family:Arial,sans-serif;font-size:13px;color:#111;margin:24px}h2{margin:0 0 12px}table{border-collapse:collapse;width:100%;margin:12px 0}td,th{border:1px solid #ccc;padding:5px 8px;text-align:left}th{background:#f1f5f9}</style></head>
    <body><h2>${esc(titulo)}</h2><div>${texto}</div>${roteiroTexto ? `<h3>Roteiro dia a dia</h3><div>${roteiroTexto}</div>` : ''}${pernas ? `<h3>Trechos</h3><table><thead><tr><th>De</th><th>Para</th><th>Distância</th><th>Tempo</th></tr></thead><tbody>${pernas}</tbody></table>` : ''}
    <script>window.onload=function(){window.print()}<\/script></body></html>`;
  const w = window.open('', '_blank', 'width=820,height=700');
  if (!w) { alert('O navegador bloqueou a janela de impressão. Libere pop-ups para este site e tente de novo.'); return; }
  w.document.write(html); w.document.close();
}

