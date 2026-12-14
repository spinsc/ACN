// ─────────────────────────────────────────────────────────────────────────────
// PEÇAS DE TELA DO GUIA VISUAL — usadas pelas telas redesenhadas (Fase 4).
// Visual em design.css (classes .acn-tela-cab, .acn-abas, .acn-chips, .acn-b,
// .acn-menu, .acn-faixa, .acn-selo, .acn-tag). Só aparência: cada tela continua
// passando os mesmos cliques e regras de antes.
// ─────────────────────────────────────────────────────────────────────────────
import React, { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Icone from './Icone';
import { combinaBusca } from './SearchUtils';
import { mdiDotsHorizontal, mdiAlertCircleOutline, mdiInformationOutline, mdiCheckCircleOutline, mdiAlertOutline, mdiCheck, mdiMenuDown, mdiClose } from '@mdi/js';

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

// `marca` (12e109, 03/12/2026): um sinal que vem ANTES do rótulo no `Chips` (o ponto na cor do setor do filtro do Calendário); só o `Chips` o desenha.
type ItemAba = { id: string; rotulo: React.ReactNode; icone?: string; marca?: React.ReactNode; contagem?: number | string | null; titulo?: string; classe?: string };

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
          {it.marca}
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

// ── O "x" que tira uma linha ou um anexo de uma lista (12e103, 01/12/2026) ────
// Era um botão cru (`acn-dev-anexo-x`) copiado em 16 pontos do Desenvolvimento e da Garantia; agora é o Botao do guia, miúdo e discreto, que fica vermelho ao passar o mouse.
// `rotulo` é o texto lido pelo leitor de tela ("Tirar requisito 2"); `titulo` é a dica ao passar o mouse.
export function BotaoTirar({ rotulo, onClick, titulo = 'Tirar', tamanho = 15 }: { rotulo: string; onClick: () => void; titulo?: string; tamanho?: number }) {
  return (
    <Botao variante="discreto" pequeno className="acn-dev-anexo-x" aria-label={rotulo} title={titulo} onClick={onClick}>
      <Icone path={mdiClose} size={tamanho} />
    </Botao>
  );
}

// ── Botão em forma de link (12e105, 01/12/2026) ───────────────────────────────
// Texto sublinhado, sem caixa, que é um BOTÃO de verdade (Enter e Espaço funcionam, o leitor de tela o lê como botão): o nome da pessoa na tabela do Ponto, o "abrir" de um vínculo, "todas / nenhuma".
// Era um botão cru com classe própria em cada tela (acn-ponto-link, acn-vg-vinc-abrir, acn-perm-link, acn-opl-link). `tom="texto"` fica na cor do texto, com o sublinhado discreto (nome numa tabela);
// o padrão ("link") é azul. `pequeno` é a letra de 11 px. O texto longo quebra dentro do espaço em vez de vazar.
export function BotaoLink({ tom = 'link', pequeno, className, type = 'button', children, ...resto }:
  React.ButtonHTMLAttributes<HTMLButtonElement> & { tom?: 'link' | 'texto'; pequeno?: boolean }) {
  return (
    <button type={type} {...resto} className={`acn-link-b${tom === 'texto' ? ' acn-link-b-texto' : ''}${pequeno ? ' acn-link-b-p' : ''}${className ? ' ' + className : ''}`}>
      {children}
    </button>
  );
}

// ── O "x" que fecha uma janela (12e108, 01/12/2026) ─────────────────────────────
// Era um botão cru (`acn-opl-x`) no cabeçalho da janela da OP e da janela do lote. É um botão de ícone de 32 px, discreto, que escurece ao passar o mouse; `rotulo` é o que o leitor de tela lê e a dica ao passar o mouse.
export function BotaoFechar({ onClick, rotulo = 'Fechar' }: { onClick: () => void; rotulo?: string }) {
  return (
    <button type="button" className="acn-fechar" onClick={onClick} aria-label={rotulo} title={rotulo}>
      <Icone path={mdiClose} size={20} />
    </button>
  );
}

// ── O "x" redondo e vermelho no canto de uma miniatura de foto (12e108, 01/12/2026) ─
// Era um botão cru (`acn-vis-x`) na foto de saída da Vistoria de pátio. Fica no canto de uma caixa `position: relative`. No celular a área de toque é maior que a bolinha (um aro invisível em volta).
export function BotaoTirarFoto({ onClick, titulo = 'Tirar esta foto' }: { onClick: () => void; titulo?: string }) {
  return <button type="button" className="acn-tirar-foto" onClick={onClick} aria-label={titulo} title={titulo}>x</button>;
}

// ── Linha de uma lista onde se ESCOLHE um item (12e108, 01/12/2026) ───────────
// Eram botões crus (`acn-dev-op-item`: a lista de OPs do Desenvolvimento e da Garantia; `acn-vg-cand`: os candidatos de endereço das Viagens). `tom="linha"` (o padrão) é a linha com divisória embaixo;
// `tom="opcao"` é a opção solta, sem divisória, com o ícone ao lado do texto. Aceita `role`, `title`, `disabled` e o resto do botão.
export function ItemDeLista({ tom = 'linha', className, type = 'button', children, ...resto }:
  React.ButtonHTMLAttributes<HTMLButtonElement> & { tom?: 'linha' | 'opcao' }) {
  return (
    <button type={type} {...resto} className={`acn-item-${tom}${className ? ' ' + className : ''}`}>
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
                {it.icone ? <Icone path={it.icone} size={16} /> : <span className="acn-menu-vazio" />}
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
export function diaBR(d: unknown): string {
  if (d == null || d === '') return '—';
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(d).trim());
  if (m) return `${m[3]}/${m[2]}/${m[1]}`;
  const dt = new Date(d as string);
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
//
// 12e100 (30/11/2026): no padrão do guia — classes `acn-selbusca-*` no design.css, sem estilo solto (sobra só a posição da lista, que vem da conta feita na hora);
// a prop `style` saiu (ninguém a passava) e entrou `className`, como no SelectMultiplo. Teclado: a lista rola junto com a seta, abre no item escolhido, o foco volta ao botão
// ao fechar e o Tab fecha a lista. Valor gravado que a lista não tem aparece como "fora da lista", não como vazio.
// ─────────────────────────────────────────────────────────────────────────────
export type OpcaoBusca = {
  valor: string;
  rotulo: string;
  /** o que a busca varre; sem isto, varre o rótulo */
  busca?: unknown;
  /** linha menor embaixo do rótulo (saldo, código, o que ajudar a escolher) */
  detalhe?: string;
};

export function SelectBusca({
  opcoes, valor, onChange, placeholder = 'Selecione...', vazio = '— nenhum —',
  limite = 60, className, autoFocus = false,
}: {
  opcoes: OpcaoBusca[]; valor: string | null; onChange: (v: string) => void;
  placeholder?: string; vazio?: string; limite?: number;
  className?: string; autoFocus?: boolean;
}) {
  const [aberto, setAberto] = useState(false);
  const [termo, setTermo] = useState('');
  const [marcado, setMarcado] = useState(0);
  const [pos, setPos] = useState<{ top: number; left: number; width: number } | null>(null);
  const caixaRef = useRef<HTMLDivElement>(null);
  const listaRef = useRef<HTMLDivElement>(null);
  const botaoRef = useRef<HTMLButtonElement>(null);
  const voltarFoco = useRef(false);        // fechou pelo teclado ou escolhendo: o foco volta ao botão, não se perde na página
  const rolarAteOMarcado = useRef(false);  // só a seta e a abertura rolam a lista; o mouse em cima de um item não a move
  const idBase = useId();
  const idLista = idBase + '-lista';
  const idOpcao = (i: number) => idBase + '-op-' + i;

  const escolhida = opcoes.find(o => o.valor === valor) || null;
  // 12e100 (30/11/2026): valor gravado que a lista não tem (item desativado, lista que mudou) não pode parecer "vazio": a pessoa salvaria sem saber
  const foraDaLista = !!valor && !escolhida && opcoes.length > 0;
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

  // a busca mudou: o primeiro resultado fica marcado e a lista volta ao topo (a rolagem da lista anterior não vale para a nova)
  useEffect(() => { setMarcado(0); if (listaRef.current) listaRef.current.scrollTop = 0; }, [termo]);

  // 12e100: a seta para baixo passava do pé da lista e o item marcado sumia da vista; a lista agora rola junto (conta feita na própria lista, não no `scrollIntoView`, que também rolaria a página)
  useEffect(() => {
    const l = listaRef.current;
    if (!aberto || !l || !rolarAteOMarcado.current) return;
    rolarAteOMarcado.current = false;
    const el = l.querySelector<HTMLElement>('[data-i="' + marcado + '"]');
    if (!el) return;
    if (el.offsetTop < l.scrollTop) l.scrollTop = el.offsetTop;
    else if (el.offsetTop + el.offsetHeight > l.scrollTop + l.clientHeight) l.scrollTop = el.offsetTop + el.offsetHeight - l.clientHeight;
  }, [aberto, marcado, termo, pos]);

  // fechou pelo teclado ou escolhendo: o campo de digitação some e o botão volta; sem isto o foco caía no <body> (quem usa o teclado perdia o lugar)
  useEffect(() => {
    if (aberto || !voltarFoco.current) return;
    voltarFoco.current = false;
    botaoRef.current?.focus();
  }, [aberto]);

  const abrir = () => {
    // a lista abre com o item que já está escolhido marcado (e à vista); sobrava o item marcado da vez anterior
    const i = opcoes.findIndex(o => o.valor === valor);
    setMarcado(i >= 0 && i < limite ? i : 0);
    rolarAteOMarcado.current = true;
    setAberto(true);
  };
  const fechar = (devolverFoco: boolean) => {
    if (devolverFoco) voltarFoco.current = true;
    setAberto(false); setTermo('');
  };

  const escolher = (o: OpcaoBusca | null) => {
    // a lista mora fora da janela: avisa a janela do campo que o valor mudou (clique fora pergunta antes, JanelaFecharFora.ts)
    caixaRef.current?.dispatchEvent(new CustomEvent('acn:alterado', { bubbles: true, detail: { antes: valor || '', agora: o ? o.valor : '' } }));
    onChange(o ? o.valor : '');
    fechar(true);
  };

  const tecla = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); rolarAteOMarcado.current = true; setMarcado(m => Math.min(m + 1, visiveis.length - 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); rolarAteOMarcado.current = true; setMarcado(m => Math.max(m - 1, 0)); }
    else if (e.key === 'Enter') { e.preventDefault(); if (visiveis[marcado]) escolher(visiveis[marcado]); }
    else if (e.key === 'Escape') { e.stopPropagation(); fechar(true); }   // L1 (30/11/2026): o Esc fecha só esta lista, não a janela que a contém
  };

  return (
    <div ref={caixaRef} className={'acn-selbusca' + (className ? ' ' + className : '')}>
      {aberto ? (
        // Tab: o foco sai do campo e a lista fecha junto (antes ela ficava solta na tela, de pé, até alguém clicar fora)
        <input autoFocus className="acn-input acn-selbusca-campo" value={termo} onChange={e => setTermo(e.target.value)} onKeyDown={tecla}
          onBlur={e => { if (!listaRef.current?.contains(e.relatedTarget as Node | null)) fechar(false); }}
          placeholder="Digite código ou nome, em qualquer ordem" role="combobox" aria-expanded="true" aria-controls={idLista}
          aria-autocomplete="list" aria-label={placeholder} aria-activedescendant={visiveis[marcado] ? idOpcao(marcado) : undefined} />
      ) : (
        <button ref={botaoRef} type="button" autoFocus={autoFocus} className={'acn-input acn-selbusca-btn' + (foraDaLista ? ' fora' : !escolhida ? ' vazio' : '')}
          aria-haspopup="listbox" aria-expanded="false" onClick={abrir}>
          <span className="acn-selbusca-txt">
            {escolhida ? escolhida.rotulo : foraDaLista ? 'Escolha atual fora da lista' : placeholder}
          </span>
          <Icone path={mdiMenuDown} size={18} />
        </button>
      )}

      {aberto && createPortal(
        // top, left e width vêm da conta de posição feita na hora (o valor é do dado, não do visual): são o único estilo que sobra aqui
        <div ref={listaRef} id={idLista} role="listbox" aria-label={placeholder} className="acn-selbusca-lista" onMouseDown={e => e.preventDefault()}
          style={{ top: pos?.top ?? -9999, left: pos?.left ?? -9999, width: pos?.width ?? 240 }}>
          <div role="option" aria-selected="false" className="acn-selbusca-nenhum"
            onMouseDown={e => { e.preventDefault(); escolher(null); }}>
            {vazio}
          </div>
          {!visiveis.length && (
            <div className="acn-selbusca-nada">
              Nada encontrado para “{termo}”.
            </div>
          )}
          {visiveis.map((o, i) => (
            <div key={o.valor} id={idOpcao(i)} data-i={i} role="option" aria-selected={i === marcado}
              className={'acn-selbusca-op' + (o.valor === valor ? ' atual' : '')}
              onMouseDown={e => { e.preventDefault(); escolher(o); }}
              onMouseEnter={() => setMarcado(i)}>
              <div className="acn-selbusca-rot">{o.rotulo}</div>
              {o.detalhe && <div className="acn-selbusca-det">{o.detalhe}</div>}
            </div>
          ))}
          {filtradas.length > visiveis.length && (
            <div className="acn-selbusca-rodape">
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
    const escolhidos = opcoes.filter(o => novo.has(o.valor)).map(o => o.valor);
    // a lista mora fora da janela: avisa a janela do campo (clique fora pergunta antes, JanelaFecharFora.ts)
    caixaRef.current?.dispatchEvent(new CustomEvent('acn:alterado', { bubbles: true, detail: { antes: opcoes.filter(o => marcados.has(o.valor)).map(o => o.valor).join(','), agora: escolhidos.join(',') } }));
    onChange(escolhidos);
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
