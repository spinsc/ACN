// ─────────────────────────────────────────────────────────────────────────────
// PEÇAS DE TELA DO GUIA VISUAL — usadas pelas telas redesenhadas (Fase 4).
// Visual em design.css (classes .acn-tela-cab, .acn-abas, .acn-chips, .acn-b,
// .acn-menu, .acn-faixa, .acn-selo, .acn-tag). Só aparência: cada tela continua
// passando os mesmos cliques e regras de antes.
// ─────────────────────────────────────────────────────────────────────────────
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Icone from './Icone';
import { combinaBusca } from './SearchUtils';
import { mdiDotsHorizontal, mdiAlertCircleOutline, mdiInformationOutline, mdiCheckCircleOutline, mdiAlertOutline, mdiCheck, mdiMenuDown } from '@mdi/js';

// ── Cabeçalho da tela: título, resumo em uma linha, ações à direita e abas ────
export function CabecalhoTela({ titulo, subtitulo, acoes, abas }: {
  titulo: React.ReactNode; subtitulo?: React.ReactNode; acoes?: React.ReactNode; abas?: React.ReactNode;
}) {
  return (
    <div className="acn-tela-cab">
      <div className="acn-tela-cab-linha">
        <div className="acn-tela-cab-texto">
          <h1>{titulo}</h1>
          {subtitulo && <p>{subtitulo}</p>}
        </div>
        {acoes && <div className="acn-tela-cab-acoes">{acoes}</div>}
      </div>
      {abas}
    </div>
  );
}

type ItemAba = { id: string; rotulo: React.ReactNode; icone?: string; contagem?: number | string | null; titulo?: string; classe?: string };

// ── Abas sublinhadas ──────────────────────────────────────────────────────────
export function Abas({ itens, ativa, onChange, className }: { itens: ItemAba[]; ativa: string; onChange: (id: string) => void; className?: string }) {
  // L5 do plano de layout (19/11/2026): no celular a barra de abas rola para o lado e a aba da direita ficava escondida sem nenhuma pista.
  // Agora a borda que tem mais abas além da vista esmaece (data-rola-esq/dir, design.css) e a aba ativa é trazida para a vista.
  const ref = useRef<HTMLDivElement>(null);
  const [rola, setRola] = useState({ esq: false, dir: false });
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const medir = () => {
      const esq = el.scrollLeft > 4, dir = el.scrollLeft + el.clientWidth < el.scrollWidth - 4;
      setRola(a => (a.esq === esq && a.dir === dir ? a : { esq, dir }));
    };
    medir();
    el.addEventListener('scroll', medir, { passive: true });
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(medir) : null;
    ro?.observe(el);
    return () => { el.removeEventListener('scroll', medir); ro?.disconnect(); };
  }, [itens.length]);
  useEffect(() => {
    const el = ref.current; const aba = el?.querySelector<HTMLElement>('[aria-selected=true]');
    if (!el || !aba) return;
    // só mexe na rolagem da própria barra (scrollIntoView arrastaria a página também)
    const a = aba.offsetLeft, b = a + aba.offsetWidth;
    if (a < el.scrollLeft + 24) el.scrollTo({ left: Math.max(0, a - 24), behavior: 'smooth' });
    else if (b > el.scrollLeft + el.clientWidth - 24) el.scrollTo({ left: b - el.clientWidth + 24, behavior: 'smooth' });
  }, [ativa]);
  return (
    <div ref={ref} className={'acn-abas' + (className ? ' ' + className : '')} role="tablist" data-rola-esq={rola.esq || undefined} data-rola-dir={rola.dir || undefined}>
      {itens.map(it => (
        <button key={it.id} type="button" role="tab" aria-selected={ativa === it.id} title={it.titulo}
          className={'acn-aba' + (ativa === it.id ? ' ativa' : '') + (it.classe ? ' ' + it.classe : '')} onClick={() => onChange(it.id)}>
          {it.icone && <Icone path={it.icone} size={16} />}
          <span>{it.rotulo}</span>
          {it.contagem != null && <em>{it.contagem}</em>}
        </button>
      ))}
    </div>
  );
}

// ── Seletor em pílulas (Tabela/Kanban, filas, períodos) ───────────────────────
// 12e51 (09/10/2026): `desativado` trava os botões (a configuração do veículo por tipo de venda trava para quem não é Admin/gerente e enquanto grava)
export function Chips({ itens, ativo, onChange, rotulo, className, desativado }: { itens: ItemAba[]; ativo: string; onChange: (id: string) => void; rotulo?: string; className?: string; desativado?: boolean }) {
  return (
    <div className={'acn-chips' + (className ? ' ' + className : '')} role="group" aria-label={rotulo}>
      {itens.map(it => (
        <button key={it.id} type="button" aria-pressed={ativo === it.id} title={it.titulo} disabled={desativado}
          className={ativo === it.id ? 'on' : ''} onClick={() => onChange(it.id)}>
          {it.icone && <Icone path={it.icone} size={15} />}
          {it.rotulo}
          {it.contagem != null && <em>{it.contagem}</em>}
        </button>
      ))}
    </div>
  );
}

// ── Seletor em pílulas que aceita VÁRIAS escolhas ───────────────────────────────
// 14/10/2026: os departamentos do RH (uma pessoa pode estar em mais de um, ex.: PCP e PROGRAMAÇÃO). Mesmo desenho do `Chips`; cada pílula liga e desliga sozinha.
export function ChipsMultiplos({ itens, ativos, onChange, rotulo, className, desativado }: { itens: ItemAba[]; ativos: string[]; onChange: (ids: string[]) => void; rotulo?: string; className?: string; desativado?: boolean }) {
  const alterna = (id: string) => onChange(ativos.includes(id) ? ativos.filter(x => x !== id) : [...ativos, id]);
  return (
    <div className={'acn-chips' + (className ? ' ' + className : '')} role="group" aria-label={rotulo}>
      {itens.map(it => {
        const ligado = ativos.includes(it.id);
        return (
          <button key={it.id} type="button" aria-pressed={ligado} title={it.titulo} disabled={desativado}
            className={ligado ? 'on' : ''} onClick={() => alterna(it.id)}>
            {it.icone && <Icone path={it.icone} size={15} />}
            {it.rotulo}
          </button>
        );
      })}
    </div>
  );
}

// ── Botão com a hierarquia do guia ────────────────────────────────────────────
type Variante = 'primario' | 'secundario' | 'discreto' | 'perigo' | 'perigo-sec';
export function Botao({ variante = 'secundario', pequeno, icone, children, className, type = 'button', ...resto }:
  React.ButtonHTMLAttributes<HTMLButtonElement> & { variante?: Variante; pequeno?: boolean; icone?: string }) {
  const soIcone = !children && !!icone;
  return (
    <button type={type} {...resto}
      className={`acn-b acn-b-${variante}${pequeno ? ' acn-b-p' : ''}${soIcone ? ' acn-b-icone' : ''}${className ? ' ' + className : ''}`}>
      {icone && <Icone path={icone} size={pequeno ? 15 : 16} />}
      {children}
    </button>
  );
}

// ── Menu ⋯ com as ações que não são o próximo passo ───────────────────────────
// `grupo` (SAC M2, 03/11/2026): itens seguidos com o mesmo grupo ficam sob um título pequeno e uma linha separa um grupo do outro; menu sem `grupo` fica exatamente como era.
export type ItemMenu = { rotulo: React.ReactNode; icone?: string; onClick: () => void; perigo?: boolean; titulo?: string; oculto?: boolean; desativado?: boolean; grupo?: string };

export function MenuAcoes({ itens, rotulo = 'Mais ações', pequeno = true }: { itens: ItemMenu[]; rotulo?: string; pequeno?: boolean }) {
  const [aberto, setAberto] = useState(false);
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);
  const refBotao = useRef<HTMLButtonElement>(null);
  const refMenu = useRef<HTMLDivElement>(null);
  const visiveis = itens.filter(i => !i.oculto);

  useLayoutEffect(() => {
    if (!aberto || !refBotao.current) return;
    const b = refBotao.current.getBoundingClientRect();
    const larg = refMenu.current?.offsetWidth || 200;
    const alt = refMenu.current?.offsetHeight || 0;
    let top = b.bottom + 4;
    if (top + alt > window.innerHeight - 8) top = Math.max(8, b.top - alt - 4);
    const left = Math.min(Math.max(8, b.right - larg), window.innerWidth - larg - 8);
    setPos({ top, left });
  }, [aberto]);

  useEffect(() => {
    if (!aberto) return;
    const fora = (e: MouseEvent) => {
      const t = e.target;
      if (t instanceof Node && (refMenu.current?.contains(t) || refBotao.current?.contains(t))) return;
      setAberto(false);
    };
    const tecla = (e: KeyboardEvent) => { if (e.key === 'Escape') { setAberto(false); refBotao.current?.focus(); } };
    const rolar = (e: Event) => { const t = e.target; if (!(t instanceof Node) || !refMenu.current?.contains(t)) setAberto(false); };
    document.addEventListener('mousedown', fora);
    document.addEventListener('keydown', tecla);
    window.addEventListener('scroll', rolar, true);
    window.addEventListener('resize', rolar);
    return () => {
      document.removeEventListener('mousedown', fora);
      document.removeEventListener('keydown', tecla);
      window.removeEventListener('scroll', rolar, true);
      window.removeEventListener('resize', rolar);
    };
  }, [aberto]);

  if (!visiveis.length) return null;
  return (
    <>
      <button ref={refBotao} type="button" aria-label={rotulo} title={rotulo} aria-haspopup="menu" aria-expanded={aberto}
        className={`acn-b acn-b-discreto acn-b-icone${pequeno ? ' acn-b-p' : ''}${aberto ? ' aberto' : ''}`}
        onClick={e => { e.stopPropagation(); setAberto(a => !a); }}>
        <Icone path={mdiDotsHorizontal} size={18} />
      </button>
      {aberto && createPortal(
        <div ref={refMenu} className="acn-menu" role="menu"
          style={{ top: pos?.top ?? -9999, left: pos?.left ?? -9999 }}
          onClick={e => e.stopPropagation()}>
          {visiveis.map((it, i) => (
            <React.Fragment key={i}>
              {it.grupo && it.grupo !== visiveis[i - 1]?.grupo && <div className={'acn-menu-grupo' + (i > 0 ? ' sep' : '')} role="presentation">{it.grupo}</div>}
              <button type="button" role="menuitem" title={it.titulo} disabled={it.desativado}
                className={'acn-menu-item' + (it.perigo ? ' perigo' : '')}
                onClick={() => { setAberto(false); it.onClick(); }}>
                {it.icone ? <Icone path={it.icone} size={16} /> : <span style={{ width: 16 }} />}
                <span>{it.rotulo}</span>
              </button>
            </React.Fragment>
          ))}
        </div>,
        document.body)}
    </>
  );
}

// ── Faixa de alerta em uma linha, com botão direto ────────────────────────────
export type Tom = 'erro' | 'atencao' | 'info' | 'ok' | 'marca';
const ICONE_TOM: Record<Tom, string> = { erro: mdiAlertCircleOutline, atencao: mdiAlertOutline, info: mdiInformationOutline, ok: mdiCheckCircleOutline, marca: mdiInformationOutline };
export function Faixa({ tom = 'info', icone, children, acao }: { tom?: Tom; icone?: string; children: React.ReactNode; acao?: React.ReactNode }) {
  return (
    <div className={`acn-faixa tom-${tom}`} role={tom === 'erro' ? 'alert' : 'status'}>
      <Icone path={icone || ICONE_TOM[tom]} size={18} />
      <div className="acn-faixa-texto">{children}</div>
      {acao}
    </div>
  );
}

// ── Status: uma cor por família, igual em todas as telas ──────────────────────
export type Familia = 'ok' | 'atencao' | 'erro' | 'info' | 'neutro' | 'marca';

export function familiaStatus(status: string | null | undefined): Familia {
  const s = String(status || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  if (!s.trim()) return 'neutro';
  if (/retrabalho|devolvid|reprovad|critico|perdid|cancelad|atrasad|recusad|erro|desist/.test(s)) return 'erro';
  if (/concluid|aprovad|faturad|finalizad|entregue|bom ok|liberad|vencedor|vencid|pronta|ganh|\bok\b|100%/.test(s)) return 'ok';
  if (/aguardando cq|kit ok|aguarda emiss|pausad|atencao|revis|pendencia|falta|aguardando aprov|aguardando aceite/.test(s)) return 'atencao';
  if (/em produc|em andamento|em execuc|execuc|diagnost|em manutenc|em cotac|em provision|em fabric|em separac|em transito|negociac|enviad/.test(s)) return 'info';
  return 'neutro';
}

// Texto na tela com acento e em caixa de frase; o valor gravado não muda.
const ACENTOS: Record<string, string> = {
  producao: 'produção', inicio: 'início', liberacao: 'liberação', concluido: 'concluído', concluida: 'concluída',
  execucao: 'execução', manutencao: 'manutenção', reprovacao: 'reprovação', aprovacao: 'aprovação',
  cotacao: 'cotação', diagnostico: 'diagnóstico', separacao: 'separação', fabricacao: 'fabricação',
  emissao: 'emissão', orcamento: 'orçamento', orcamentaria: 'orçamentária', tecnica: 'técnica',
  transito: 'trânsito', negociacao: 'negociação', logistica: 'logística', responsavel: 'responsável',
  pendencia: 'pendência', analise: 'análise', envio: 'envio', acoes: 'ações', veiculo: 'veículo',
};
const SIGLAS = /^(CQ|PCP|BOM|NF|NFC|OP|OPL|OPLS|OS|SAC|MKT|ACN|DTC|PV|RH|TI|UF|CNPJ|CPF|PDF|KIT|PO|ATA)$/;
// Status longos que cabem melhor numa etiqueta (o texto completo vai na dica)
const CURTOS: Record<string, string> = {
  'aguardando inicio producao': 'Aguardando início',
};
export function rotuloStatus(status: string | null | undefined): string {
  const t = String(status || '').trim();
  if (!t) return '—';
  const curto = CURTOS[t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()];
  if (curto) return curto;
  return t.split(/(\s+)/).map((p, i) => {
    if (/^\s+$/.test(p)) return p;
    if (SIGLAS.test(p.toUpperCase()) && p === p.toUpperCase()) return p;
    const chave = p.toLowerCase();
    const base = chave.normalize('NFD').replace(/[̀-ͯ]/g, '');
    let w = ACENTOS[base] || chave;
    if (i === 0) w = w.charAt(0).toUpperCase() + w.slice(1);
    return w;
  }).join('');
}

// `onClick` transforma o selo num botão (teclado e leitor de tela funcionam) com a mesma
// aparência — usado pelo card do CRM para abrir a OP a partir do "onde está" (Etapa 6.3
// do PLANO_UX_FLUXO_TRABALHO.md, 29/09/2026). Sem `onClick` continua sendo o <span> de sempre.
export function Selo({ status, familia, children, ponto = true, title, onClick }: { status?: string | null; familia?: Familia; children?: React.ReactNode; ponto?: boolean; title?: string; onClick?: (e: React.MouseEvent) => void }) {
  const f = familia || familiaStatus(status);
  const classe = 'acn-selo' + (ponto ? '' : ' sem-ponto') + (onClick ? ' clicavel' : '');
  const dica = title ?? (status && !children ? String(status) : undefined);
  if (onClick) {
    return (
      <button type="button" className={classe} data-acn-familia={f} title={dica} onClick={onClick}>
        {children ?? rotuloStatus(status)}
      </button>
    );
  }
  return (
    <span className={classe} data-acn-familia={f} title={dica}>
      {children ?? rotuloStatus(status)}
    </span>
  );
}

export function Tag({ children, title }: { children: React.ReactNode; title?: string }) {
  return <span className="acn-tag" title={title}>{children}</span>;
}

// O dia de uma data em AAAA-MM-DD, no fuso de quem está usando o sistema.
//
// Corrigido com o usuário em 25/09/2026. O projeto inteiro montava o "hoje" a
// partir do toISOString, que devolve o dia de Londres, e não o daqui.
// Entre 21h e a meia-noite o Brasil ainda está no dia
// anterior ao de lá, então tudo que fosse lançado à noite — recebimento de
// compra, pagamento, entrada de OP — nascia com a data do dia seguinte.
export function diaISO(d: Date): string {
  const dois = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}`;
}

/** Hoje em AAAA-MM-DD, pelo relógio de quem está na tela. */
export function hojeISO(): string {
  return diaISO(new Date());
}

// O dia de uma data escrito como dd/mm/aaaa. Coluna do tipo *date* (texto AAAA-MM-DD, 10 caracteres) é LIDA DIRETO DO TEXTO.
//
// R16 do plano de UX (resposta do usuário em 01/10/2026; regra da Etapa 7.10): `new Date("2026-09-30")` é a
// meia-noite de Londres, que no Brasil ainda é 29/09 — a tela mostrava o dia anterior. Quem recebe uma coluna *date*
// (data de entrada, previsão de entrega, prazos, aceite...) usa esta função e nunca `new Date(texto)`.
// Data COM hora (coluna timestamptz, ex.: "2026-09-30T02:00:00+00:00") passa pelo `new Date`, que converte certo para o
// fuso de quem usa — por isso dá para usar a função também onde a mesma célula mistura as duas (ex.: vínculos da OP).
export function diaBR(d: any): string {
  if (d == null || d === '') return '—';
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(d).trim());
  if (m) return `${m[3]}/${m[2]}/${m[1]}`;
  const dt = new Date(d);
  return isNaN(dt.getTime()) ? '—' : dt.toLocaleDateString('pt-BR');
}

// Dias de atraso de uma data (AAAA-MM-DD) em relação a hoje; 0 quando no prazo
export function diasAtraso(data: string | null | undefined): number {
  if (!data) return 0;
  const d = new Date(String(data).slice(0, 10) + 'T00:00:00');
  const hoje = new Date(); hoje.setHours(0, 0, 0, 0);
  const n = Math.floor((hoje.getTime() - d.getTime()) / 86400000);
  return n > 0 ? n : 0;
}

// ─────────────────────────────────────────────────────────────────────────────
// SELECT COM BUSCA — para lista que não cabe num <select> comum
//
// Pedido do usuário em 24/09/2026, pensando no estoque: hoje são 10 itens sob
// controle, amanhã podem ser os 4.436 do cadastro. Rolar uma lista desse
// tamanho é inviável, então aqui se digita.
//
// A busca é a mesma do resto do sistema (SearchUtils.combinaBusca): sem acento
// e por PALAVRAS, todas precisam bater mas a ordem não importa. Assim "Porca M8"
// de código 118 aparece digitando "118 m8 porca", "porca 118" ou "m8 118".
// ─────────────────────────────────────────────────────────────────────────────
export type OpcaoBusca = {
  valor: string;
  rotulo: string;
  /** o que a busca varre; sem isto, varre o rótulo */
  busca?: any;
  /** linha menor embaixo do rótulo (saldo, código, o que ajudar a escolher) */
  detalhe?: string;
};

export function SelectBusca({
  opcoes, valor, onChange, placeholder = 'Selecione...', vazio = '— nenhum —',
  limite = 60, style, autoFocus = false,
}: {
  opcoes: OpcaoBusca[]; valor: string | null; onChange: (v: string) => void;
  placeholder?: string; vazio?: string; limite?: number;
  style?: React.CSSProperties; autoFocus?: boolean;
}) {
  const [aberto, setAberto] = useState(false);
  const [termo, setTermo] = useState('');
  const [marcado, setMarcado] = useState(0);
  const [pos, setPos] = useState<{ top: number; left: number; width: number } | null>(null);
  const caixaRef = useRef<HTMLDivElement>(null);
  const listaRef = useRef<HTMLDivElement>(null);

  const escolhida = opcoes.find(o => o.valor === valor) || null;
  const filtradas = termo.trim()
    ? opcoes.filter(o => combinaBusca(o.busca ?? [o.rotulo, o.detalhe], termo))
    : opcoes;
  const visiveis = filtradas.slice(0, limite);

  // A lista vai em portal, como o MenuAcoes acima: dentro de modal com rolagem
  // ela era cortada pela borda da área rolável e o resultado sumia da tela.
  useLayoutEffect(() => {
    if (!aberto || !caixaRef.current) return;
    const b = caixaRef.current.getBoundingClientRect();
    const alt = listaRef.current?.offsetHeight || 260;
    let top = b.bottom + 2;
    if (top + alt > window.innerHeight - 8) top = Math.max(8, b.top - alt - 2);
    // A lista acompanha a largura do campo, mas nunca fica estreita demais para
    // ser lida: num campo apertado (uma coluna de grade, por exemplo) o nome do
    // item ficava cortado em duas letras e a busca, inutilizável.
    // Corrigido em 26/09/2026, ao colocar o select de veículo por unidade do lote.
    const largura = Math.min(Math.max(b.width, 260), window.innerWidth - 16);
    const left = Math.max(8, Math.min(b.left, window.innerWidth - largura - 8));
    setPos({ top, left, width: largura });
  }, [aberto, termo]);

  useEffect(() => {
    if (!aberto) return;
    const fora = (e: MouseEvent) => {
      const t = e.target as Node;
      if (caixaRef.current?.contains(t) || listaRef.current?.contains(t)) return;
      setAberto(false);
    };
    const rolar = (e: Event) => {
      const t = e.target;
      if (!(t instanceof Node) || !listaRef.current?.contains(t)) setAberto(false);
    };
    document.addEventListener('mousedown', fora);
    window.addEventListener('scroll', rolar, true);
    window.addEventListener('resize', rolar);
    return () => {
      document.removeEventListener('mousedown', fora);
      window.removeEventListener('scroll', rolar, true);
      window.removeEventListener('resize', rolar);
    };
  }, [aberto]);

  useEffect(() => { setMarcado(0); }, [termo]);

  const escolher = (o: OpcaoBusca | null) => {
    onChange(o ? o.valor : '');
    setTermo(''); setAberto(false);
  };

  const tecla = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setMarcado(m => Math.min(m + 1, visiveis.length - 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setMarcado(m => Math.max(m - 1, 0)); }
    else if (e.key === 'Enter') { e.preventDefault(); if (visiveis[marcado]) escolher(visiveis[marcado]); }
    else if (e.key === 'Escape') { e.stopPropagation(); setAberto(false); setTermo(''); }   // L1 (30/11/2026): o Esc fecha só esta lista, não a janela que a contém
  };

  const campo: React.CSSProperties = {
    width: '100%', padding: '5px 8px', border: '1px solid #cbd5e1', borderRadius: 4,
    fontSize: 11, boxSizing: 'border-box', fontFamily: 'inherit', background: '#fff', ...style,
  };

  return (
    <div ref={caixaRef} style={{ position: 'relative' }}>
      {aberto ? (
        <input autoFocus value={termo} onChange={e => setTermo(e.target.value)} onKeyDown={tecla}
          placeholder="Digite código ou nome, em qualquer ordem" style={campo} />
      ) : (
        <button type="button" autoFocus={autoFocus} onClick={() => setAberto(true)}
          style={{ ...campo, textAlign: 'left', cursor: 'pointer', color: escolhida ? '#0f172a' : '#94a3b8',
            display: 'flex', alignItems: 'center', gap: 6 }}>
          <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {escolhida ? escolhida.rotulo : placeholder}
          </span>
          <span style={{ color: '#94a3b8', fontSize: 9 }}>▾</span>
        </button>
      )}

      {aberto && createPortal(
        <div ref={listaRef} style={{ position: 'fixed', zIndex: 4000,
          top: pos?.top ?? -9999, left: pos?.left ?? -9999, width: pos?.width ?? 240,
          background: '#fff', border: '1px solid #cbd5e1', borderRadius: 4, boxShadow: '0 6px 20px rgba(0,0,0,.18)',
          maxHeight: 260, overflowY: 'auto' }}>
          <div onMouseDown={e => { e.preventDefault(); escolher(null); }}
            style={{ padding: '5px 8px', fontSize: 10.5, color: '#94a3b8', cursor: 'pointer', borderBottom: '1px solid #f1f5f9' }}>
            {vazio}
          </div>
          {!visiveis.length && (
            <div style={{ padding: '8px', fontSize: 10.5, color: '#94a3b8' }}>
              Nada encontrado para “{termo}”.
            </div>
          )}
          {visiveis.map((o, i) => (
            <div key={o.valor} onMouseDown={e => { e.preventDefault(); escolher(o); }}
              onMouseEnter={() => setMarcado(i)}
              style={{ padding: '5px 8px', cursor: 'pointer', fontSize: 11,
                background: i === marcado ? '#e0f2fe' : '#fff', borderBottom: '1px solid #f8fafc' }}>
              <div style={{ fontWeight: o.valor === valor ? 800 : 500 }}>{o.rotulo}</div>
              {o.detalhe && <div style={{ fontSize: 9.5, color: '#64748b' }}>{o.detalhe}</div>}
            </div>
          ))}
          {filtradas.length > visiveis.length && (
            <div style={{ padding: '5px 8px', fontSize: 9.5, color: '#94a3b8', background: '#f8fafc' }}>
              Mostrando {visiveis.length} de {filtradas.length} — escreva mais para afinar a busca.
            </div>
          )}
        </div>,
        document.body)}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// SELEÇÃO MÚLTIPLA — uma caixa que abre uma lista com várias escolhas (22/10/2026, pedido do usuário: "tornar-se slimselect")
//
// Serve para o que antes eram vários botões ligados/desligados ocupando uma linha inteira (ex.: Julgamento da licitação: Item, Lote, Global, Grupo). A caixa
// mostra o que está escolhido como etiquetas pequenas; a lista fica aberta enquanto a pessoa marca (é múltipla) e fecha ao clicar fora ou com Esc.
// A lista vai em portal, como a do SelectBusca, para um modal com rolagem não cortá-la. As escolhas voltam na ORDEM DAS OPÇÕES, não na ordem do clique,
// para o texto gravado ser sempre o mesmo para a mesma combinação.
// Já nasce no padrão novo: classes no design.css, sem estilo solto.
// ─────────────────────────────────────────────────────────────────────────────
export type OpcaoMultipla = { valor: string; rotulo: string };

export function SelectMultiplo({ opcoes, valores, onChange, placeholder = 'Selecione…', rotulo, className }: {
  opcoes: OpcaoMultipla[]; valores: string[]; onChange: (v: string[]) => void; placeholder?: string; rotulo?: string; className?: string;
}) {
  const [aberto, setAberto] = useState(false);
  const [pos, setPos] = useState<{ top: number; left: number; width: number } | null>(null);
  const caixaRef = useRef<HTMLDivElement>(null);
  const listaRef = useRef<HTMLDivElement>(null);
  const marcados = new Set(valores || []);
  const escolhidas = opcoes.filter(o => marcados.has(o.valor));

  useLayoutEffect(() => {
    if (!aberto || !caixaRef.current) return;
    const b = caixaRef.current.getBoundingClientRect();
    const alt = listaRef.current?.offsetHeight || 160;
    let top = b.bottom + 2;
    if (top + alt > window.innerHeight - 8) top = Math.max(8, b.top - alt - 2);
    const largura = Math.min(Math.max(b.width, 180), window.innerWidth - 16);
    setPos({ top, left: Math.max(8, Math.min(b.left, window.innerWidth - largura - 8)), width: largura });
  }, [aberto, valores]);

  useEffect(() => {
    if (!aberto) return;
    const fora = (e: MouseEvent) => {
      const t = e.target as Node;
      if (caixaRef.current?.contains(t) || listaRef.current?.contains(t)) return;
      setAberto(false);
    };
    const rolar = (e: Event) => {
      const t = e.target;
      if (!(t instanceof Node) || !listaRef.current?.contains(t)) setAberto(false);
    };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setAberto(false); };
    document.addEventListener('mousedown', fora);
    document.addEventListener('keydown', esc);
    window.addEventListener('scroll', rolar, true);
    window.addEventListener('resize', rolar);
    return () => {
      document.removeEventListener('mousedown', fora);
      document.removeEventListener('keydown', esc);
      window.removeEventListener('scroll', rolar, true);
      window.removeEventListener('resize', rolar);
    };
  }, [aberto]);

  const alternar = (v: string) => {
    const novo = new Set(marcados);
    if (novo.has(v)) novo.delete(v); else novo.add(v);
    onChange(opcoes.filter(o => novo.has(o.valor)).map(o => o.valor));
  };

  return (
    <div ref={caixaRef} className={'acn-selmulti' + (className ? ' ' + className : '')}>
      <button type="button" className="acn-input acn-selmulti-btn" aria-haspopup="listbox" aria-expanded={aberto} aria-label={rotulo}
        onClick={() => setAberto(a => !a)}>
        <span className="acn-selmulti-tags">
          {escolhidas.length
            ? escolhidas.map(o => <span key={o.valor} className="acn-selmulti-tag">{o.rotulo}</span>)
            : <span className="acn-selmulti-vazio">{placeholder}</span>}
        </span>
        <Icone path={mdiMenuDown} size={18} />
      </button>
      {aberto && createPortal(
        <div ref={listaRef} className="acn-selmulti-lista" role="listbox" aria-multiselectable="true" aria-label={rotulo}
          style={{ top: pos?.top ?? -9999, left: pos?.left ?? -9999, width: pos?.width ?? 180 }}>
          {opcoes.map(o => {
            const on = marcados.has(o.valor);
            return (
              <button key={o.valor} type="button" role="option" aria-selected={on} className={'acn-selmulti-op' + (on ? ' on' : '')}
                onMouseDown={e => e.preventDefault()} onClick={() => alternar(o.valor)}>
                <span className="acn-selmulti-marca">{on && <Icone path={mdiCheck} size={14} />}</span>
                {o.rotulo}
              </button>
            );
          })}
        </div>,
        document.body)}
    </div>
  );
}
