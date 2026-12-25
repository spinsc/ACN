// VITRINE do visual novo: as peças de src/VisualNovo*.tsx com dados inventados, sem banco e sem entrar no sistema. Não vai para o ar (o build só leva o index.html da raiz).
// Abrir: http://localhost:5230/ACN/ferramentas/visual_novo/vitrine/index.html#lista  (ou #quadro, #janela, #pagina; ?escuro liga o modo escuro)
// Quem usa: teste_pecas.cjs (mesma pasta de cima).
import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/ibm-plex-sans/latin-400.css';
import '@fontsource/ibm-plex-sans/latin-500.css';
import '@fontsource/ibm-plex-sans/latin-600.css';
import '@fontsource/ibm-plex-sans/latin-700.css';
import '../../../src/index.css';
import '../../../src/design.css';
import '../../../src/visual-novo.css';
import '../../../src/responsivo.css';
import casca from '../../../src/DashboardTab.tsx?raw';
import { FeedbackRaiz, mostrarAviso } from '../../../src/Feedback';
import { iniciarContrasteEscuro } from '../../../src/ContrasteEscuro';
import { iniciarJanelaFecharFora } from '../../../src/JanelaFecharFora';
import { iniciarTabelasResponsivas } from '../../../src/TabelaCartoes';
import { Botao, Chips, MenuAcoes } from '../../../src/Interface';
import { AbasVn, AcoesVn, BarraVn, BuscaVn, CartaoVn, DadosVn, FaixaVn, LinhaVn, ParteVn, PassosVn, SeloVn, TelaVn, TituloVn, VisaoVn } from '../../../src/VisualNovo';
import { ItemVn, ListaDetalhe } from '../../../src/VisualNovoLista';
import { CartaoDoQuadroVn, ColunaVn, QuadroVn } from '../../../src/VisualNovoQuadro';
import { JanelaVn } from '../../../src/VisualNovoJanela';
import { textoDoPrazo, tomDoPrazo } from '../../../src/VisualNovoRegras';

// o visual da casca (menu, tabela, modo escuro) mora numa crase do DashboardTab: a peça precisa ser vista com ele por cima
const cssDaCasca = [...casca.matchAll(/`([^`]*\.acn-main \{ flex:1[^`]*)`/g)].map(m => m[1]).join('\n');
if (!cssDaCasca) throw new Error('não achei o CSS da casca no DashboardTab.tsx');
document.head.appendChild(Object.assign(document.createElement('style'), { textContent: cssDaCasca }));
if (location.search.includes('escuro')) document.body.classList.add('dark');
iniciarContrasteEscuro(); iniciarJanelaFecharFora(); iniciarTabelasResponsivas();
window.alert = m => mostrarAviso(m);

type Op = { op: string; dias: number; cliente: string; carro: string; obs: string };
const NOMES = ['Prefeitura de Vale Azul', 'Transportes Horizonte', 'Polícia Municipal de Serra Clara', 'Defesa Civil Regional', 'Rodovias do Sul', 'Ambulâncias Litoral', 'Shopping Boa Vista'];
const OPS: Op[] = Array.from({ length: 24 }, (_, i) => ({ op: `A${1841 + i}.2612`, dias: [-3, -1, 0, 4, 12, 19, 22][i % 7] + (i > 6 ? 1 : 0), cliente: NOMES[i % 7], carro: ['Hyundai Creta', 'Fiat Strada', 'Chevrolet Onix'][i % 3], obs: '' }));
const ETAPAS = ['Comercial', 'PCP', 'Almoxarifado', 'Adaptação', 'Fiscal', 'Entrega'];
const GRUPOS = [{ id: 'ruim', rotulo: 'Atrasadas', tom: 'ruim' as const }, { id: 'atencao', rotulo: 'Vence hoje', tom: 'atencao' as const }, { id: 'prazo', rotulo: 'Depois', fechado: true }];
const Prazo = ({ d }: { d: number }) => <SeloVn tom={tomDoPrazo(d)}>{textoDoPrazo(d)}</SeloVn>;

function Detalhe({ op, gravar }: { op: Op; gravar: (obs: string) => void }) {
  const [obs, setObs] = useState(op.obs);
  const [busca, setBusca] = useState('');
  const [janela, setJanela] = useState(false);
  return (
    <>
      <TituloVn selos={<Prazo d={op.dias} />} sub={`${op.cliente} · ${op.carro}`}>{op.op}</TituloVn>
      <FaixaVn tom="ruim" titulo="O Almoxarifado devolveu: falta o chicote da sirene.">Acrescente o item e mande de novo.</FaixaVn>
      <DadosVn dados={[{ rotulo: 'Entrega', valor: '21/12', tom: 'ruim' }, { rotulo: 'Quantidade', valor: '1 veículo' }, { rotulo: 'No PCP há', valor: '4 dias' }, { rotulo: 'Próximo passo', valor: 'Configurar' }]} />
      <ParteVn titulo="Onde a OP está"><PassosVn etapas={ETAPAS} atual={1} /></ParteVn>
      <ParteVn titulo="Lista de material">
        <table className="acn-tabela"><thead><tr><th>Item</th><th className="acn-dir">Quantidade</th></tr></thead><tbody>
          <tr><td><b>Barra sinalizadora G2</b><small>cód. 210</small></td><td className="acn-dir">1</td></tr>
          <tr data-tom="ruim"><td><b>Suporte de retrovisor</b><small>cód. 5124</small></td><td className="acn-dir">4</td></tr>
          <tr data-tom="bom"><td><b>Chicote da sirene</b><small>cód. 61</small></td><td className="acn-dir">1</td></tr>
        </tbody></table>
      </ParteVn>
      <ParteVn titulo="Recado ao Almoxarifado">
        <input className="acn-input" id="v-busca" placeholder="Buscar item" value={busca} onChange={e => setBusca(e.target.value)} />
        <textarea className="acn-input" id="v-obs" aria-label="Recado" value={obs} onChange={e => setObs(e.target.value)} style={{ width: '100%' }} />
      </ParteVn>
      <AcoesVn fim={<><Botao>Devolver ao Comercial</Botao><MenuAcoes pequeno={false} itens={[{ rotulo: 'Motivo da espera', onClick: () => {} }, { rotulo: 'Excluir', perigo: true, onClick: () => {} }]} /></>}>
        <Botao variante="primario" onClick={() => { if (obs === 'recusar') { mostrarAviso('Não foi possível salvar', 'erro'); return; } gravar(obs); if (obs === 'demora') setTimeout(() => mostrarAviso('Salvo', 'ok'), 200); else mostrarAviso('Salvo', 'ok'); }}>Salvar e mandar</Botao>
        <Botao id="v-abrir" onClick={() => setJanela(true)}>Abrir a OP inteira</Botao>
      </AcoesVn>
      {janela && <Janela op={op} fechar={() => setJanela(false)} />}
    </>
  );
}

function Janela({ op, fechar }: { op: Op; fechar: () => void }) {
  const [nota, setNota] = useState('');
  return (
    <JanelaVn titulo={op.op} selos={<Prazo d={op.dias} />} sub={`${op.cliente} · ${op.carro} · ACN`} onFechar={fechar} acoes={<><Botao variante="primario">Dossiê</Botao><Botao>Copiar link</Botao></>}
      rodape={<><Botao variante="primario" onClick={fechar}>Salvar</Botao><Botao onClick={fechar}>Cancelar</Botao></>}
      lado={<><CartaoVn titulo="Prazos"><LinhaVn nome="Chegada do veículo">18/12</LinhaVn><LinhaVn nome="Entrega prevista" tom="ruim">21/12</LinhaVn></CartaoVn><CartaoVn titulo="Fabricação"><LinhaVn nome="Chicotes">recebido</LinhaVn></CartaoVn></>}>
      <FaixaVn tom="atencao" titulo="Recado do PCP:">Separar os dois carros em caixas diferentes.</FaixaVn>
      <PassosVn etapas={ETAPAS} atual={2} />
      <CartaoVn titulo="Anotação"><textarea className="acn-input" id="v-nota" aria-label="Anotação" value={nota} onChange={e => setNota(e.target.value)} style={{ width: '100%' }} /></CartaoVn>
    </JanelaVn>
  );
}

const ABAS = [{ id: 'triagem', rotulo: 'Triagem', contagem: 24 }, { id: 'falta', rotulo: 'Falta e pendências', contagem: 4 }, { id: 'envio', rotulo: 'Envio direto', contagem: 1 }];
const FILTROS = [{ id: 'todas', rotulo: 'Todas', contagem: 24 }, { id: 'atrasadas', rotulo: 'Atrasadas', contagem: 7 }, { id: 'voltou', rotulo: 'O que voltou', contagem: 1 }];
type Controle = { reler: (f: (l: Op[]) => Op[]) => void };

function Duas({ nome }: { nome: string }) {
  const [qual, setQual] = useState<string | null>('1');
  const [gravado, setGravado] = useState<Record<string, string>>({});
  return <ListaDetalhe itens={['1', '2']} chave={x => x} escolhido={qual} onEscolher={setQual} linha={x => <ItemVn codigo={`${nome} ${x}`} sub={gravado[x]} />}
    detalhe={x => <Campo key={x} id={`v-${nome}`} gravar={v => { setGravado(g => ({ ...g, [x]: v })); mostrarAviso('Salvo', 'ok'); }} />} />;
}
function Campo({ id, gravar }: { id: string; gravar: (v: string) => void }) {
  const [v, setV] = useState('');
  return <><input id={id} className="acn-input" aria-label="Texto" value={v} onChange={e => setV(e.target.value)} /><AcoesVn><Botao onClick={() => { if (v !== 'mudo') gravar(v); }}>Salvar item</Botao></AcoesVn></>;
}
function JanelaDuas() {
  const [aberta, setAberta] = useState(true);
  return aberta && <JanelaVn titulo="Janela" onFechar={() => setAberta(false)} rodape={<Botao variante="primario" onClick={() => setAberta(false)}>Salvar</Botao>}><div style={{ height: 400 }}><Duas nome="dentro" /></div></JanelaVn>;
}

function Vitrine() {
  const [cena, setCena] = useState(location.hash.slice(1) || 'lista');
  const [ops, setOps] = useState(OPS);
  const [aba, setAba] = useState('triagem');
  const [filtro, setFiltro] = useState('todas');
  const [visao, setVisao] = useState('lista');
  const [busca, setBusca] = useState('');
  const [aberta, setAberta] = useState<string | null>(null);
  const [arrastado, setArrastado] = useState<string | null>(null);
  const [colunas, setColunas] = useState<Record<string, string>>({});
  useEffect(() => {
    const f = () => { setAberta(null); setCena(location.hash.slice(1) || 'lista'); };
    addEventListener('hashchange', f);
    (window as unknown as { __vitrine: Controle }).__vitrine = { reler: g => setOps(l => g(l)) };
    return () => removeEventListener('hashchange', f);
  }, []);
  const abas = <AbasVn itens={ABAS} ativa={aba} onChange={setAba} />;
  const visoes = <VisaoVn itens={[{ id: 'quadro', rotulo: 'Quadro' }, { id: 'lista', rotulo: 'Lista' }, { id: 'tabela', rotulo: 'Tabela' }]} ativo={visao} onChange={setVisao} />;
  const op = ops.find(o => o.op === aberta);
  if (cena === 'quadro') return (
    <TelaVn abas={abas} barra={<BarraVn direita={<>{visoes}<Botao variante="primario">Nova solicitação</Botao></>}><BuscaVn valor={busca} onChange={setBusca} dica="Buscar no quadro" /><Chips itens={FILTROS} ativo={filtro} onChange={setFiltro} /></BarraVn>}>
      <QuadroVn rotulo="Pedidos por situação">
        {['Pendente', 'Em andamento', 'Aguardando aprovação', 'Aprovado', 'Comprado', 'Recebido'].map((c, i) => {
          const l = ops.filter((o, j) => (colunas[o.op] ?? String(j % 6)) === String(i));
          return (
            <ColunaVn key={c} titulo={c} contagem={l.length} data-coluna={i} onDragOver={e => e.preventDefault()} onDrop={() => { if (arrastado) setColunas(x => ({ ...x, [arrastado]: String(i) })); setArrastado(null); }}>
              {l.map(o => <CartaoDoQuadroVn key={o.op} codigo={o.op} tom={tomDoPrazo(o.dias)} selo={<Prazo d={o.dias} />} titulo={o.cliente} sub={o.carro} onAbrir={() => setAberta(o.op)}
                canto={<><input type="checkbox" aria-label="Marcar" /><MenuAcoes itens={[{ rotulo: 'Mover para…', onClick: () => {} }]} /></>} draggable onDragStart={() => setArrastado(o.op)} />)}
            </ColunaVn>
          );
        })}
      </QuadroVn>
      {op && <Janela op={op} fechar={() => setAberta(null)} />}
    </TelaVn>
  );
  if (cena === 'pagina') return (
    <TelaVn abas={abas} rola>
      <TituloVn sub="Quinta, 24/12">Bom dia, Fulano</TituloVn>
      <DadosVn dados={[{ rotulo: 'OPs atrasadas na fábrica', valor: 6, tom: 'ruim' }, { rotulo: 'Entregas hoje', valor: 3 }, { rotulo: 'Menções para você', valor: 3 }, { rotulo: 'Compras para aprovar', valor: 1 }]} />
      <CartaoVn titulo="Situações">{(['ruim', 'atencao', 'bom', 'prazo', 'neutro', 'info'] as const).map(t => <LinhaVn key={t} nome={t}><SeloVn tom={t}>{t}</SeloVn></LinhaVn>)}</CartaoVn>
      {(['ruim', 'atencao', 'bom', 'info'] as const).map(t => <FaixaVn key={t} tom={t} titulo={`Faixa ${t}.`}>O que fazer agora.</FaixaVn>)}
      <AcoesVn><Botao variante="primario">Primário</Botao><Botao>Secundário</Botao><Botao variante="discreto">Discreto</Botao><Botao variante="perigo">Perigo</Botao><Botao variante="perigo-sec">Perigo leve</Botao><Botao disabled>Desligado</Botao></AcoesVn>
    </TelaVn>
  );
  // lista e detalhe na tela, e outra por cima, dentro de uma janela que tem o próprio Salvar
  if (cena === 'duas') return (
    <TelaVn abas={abas}>
      <Duas nome="fora" />
      <JanelaDuas />
    </TelaVn>
  );
  if (cena === 'janela') return <TelaVn abas={abas} rola><p>Tela de trás</p><Janela op={ops[0]} fechar={() => { location.hash = 'pagina'; }} /></TelaVn>;
  return (
    <TelaVn abas={abas}>
      <ListaDetalhe itens={ops.filter(o => o.cliente.toLowerCase().includes(busca.toLowerCase()))} chave={o => o.op} escolhido={aberta} onEscolher={setAberta} rotulo="fila"
        grupos={location.search.includes('grupos') ? GRUPOS : undefined} grupoDe={o => tomDoPrazo(o.dias)} compacta={location.search.includes('grupos')}
        ferramentas={<><BuscaVn valor={busca} onChange={setBusca} dica="Buscar na fila" /><Chips itens={FILTROS} ativo={filtro} onChange={setFiltro} />{visoes}</>}
        linha={o => <ItemVn codigo={o.op} selo={<Prazo d={o.dias} />} titulo={o.cliente} sub={o.carro + (o.obs ? ` · ${o.obs}` : '')} />}
        detalhe={o => <Detalhe op={o} gravar={obs => setOps(l => l.map(x => (x.op === o.op ? { ...x, obs } : x)))} />} />
    </TelaVn>
  );
}

createRoot(document.getElementById('root')!).render(
  <div className="acn-app"><div className="acn-coluna"><header style={{ height: 60, flex: 'none' }}>Cabeçalho da casca</header><main className="acn-main"><Vitrine /></main></div><FeedbackRaiz /></div>,
);
