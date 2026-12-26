// LICITAÇÕES no visual novo (etapa 16 do PLANO_VISUAL_NOVO.md, 26/12/2026): a linha da Lista, a licitação ao lado dela e a Tabela.
// Só mostra: quem lê, filtra e grava é a LicitacoesTab.tsx; editar continua na janela da licitação (LicitacaoJanela.tsx).
import React from 'react';
import { mdiLink, mdiOpenInNew, mdiUpdate } from '@mdi/js';
import { Botao } from './Interface';
import { AcoesVn, DadosVn, FaixaVn, LinhaVn, ParteVn, SeloVn, TituloVn } from './VisualNovo';
import { ItemVn } from './VisualNovoLista';
import { MarkupBadge, type MarkupProcesso } from './MarkupTermometro';
import { copiarLinkDoRegistroComAviso } from './RegistroNoEndereco';
import { fmtDT, fmtMoedaBR, infoTemp } from './LicitacoesComum';
import { nomeDoInstrumento, rotuloDaSituacao, type Instrumento } from './ContratosAtas';
import { disputaPassou, marcadoresDe, portalEhLink, seloDaDisputa, tomDoMarcador, tomDoStatus } from './LicitacoesLista';
import type { Licitacao } from './DominioTipos';

const NOVIDADE = 'Alterada desde a última vez que você abriu';
const SETOR_DA_ANALISE: Record<string, string> = { Orcamento: 'Orçamentária' };
/** uma passagem de fase, como a janela a grava em `licitacoes.historico` */
type Passagem = { status?: string; usuario?: string; data?: string; obs?: string };

export const SeloDoStatus = ({ status }: { status: string }) => <SeloVn tom={tomDoStatus(status)}>{status}</SeloVn>;

function SeloDaDisputa({ l }: { l: Licitacao }) {
  const s = seloDaDisputa(l);
  return s && <SeloVn tom={s.tom} title={`Disputa: ${fmtDT(l.data_disputa!)}`}>{s.texto}</SeloVn>;
}

/** Marcadores ligados, EPP, classificação e temperatura. */
function Etiquetas({ l }: { l: Licitacao }) {
  const temp = infoTemp(l.temperatura ?? '');
  return (
    <>
      {marcadoresDe(l).map(m => <SeloVn key={m} tom={tomDoMarcador(m)}>{m}</SeloVn>)}
      {l.epp && <SeloVn>EPP</SeloVn>}
      {l.classificacao && <SeloVn>{l.classificacao}</SeloVn>}
      {temp && <SeloVn title={`Temperatura: ${temp.label}`}>{temp.emoji} {temp.label}</SeloVn>}
    </>
  );
}

function Portal({ orgao }: { orgao: string }) {
  return portalEhLink(orgao) ? <a href={orgao} target="_blank" rel="noreferrer" className="acn-licv-portal">{orgao}</a> : <>{orgao || '—'}</>;
}

// Atenção aos nomes de coluna, que são antigos e enganam: `numero` é o que a tela chama de "Nome do Projeto", `nome_projeto` é o "Nome completo do Órgão" e `orgao` é o portal.
export function LinhaDaLicitacao({ l, naoLida, markup, comStatus }: { l: Licitacao; naoLida: boolean; markup?: MarkupProcesso; /** a lista mistura situações: a linha diz a dela */ comStatus: boolean }) {
  return (
    <ItemVn codigo={l.numero || '—'} selo={<SeloDaDisputa l={l} />} titulo={l.nome_projeto || undefined}
      sub={[l.data_disputa ? `Disputa ${fmtDT(l.data_disputa)}` : 'Sem data de disputa', l.classificacao].filter(Boolean).join(' · ')}
      extra={<span className="acn-pcp-avisos">
        {comStatus && <em data-tom={tomDoStatus(l.status)}>{l.status}</em>}
        {marcadoresDe(l).map(m => <em key={m} data-tom={tomDoMarcador(m)}>{m}</em>)}
        {l.epp && <em>EPP</em>}
        {infoTemp(l.temperatura ?? '') && <em>{infoTemp(l.temperatura!)!.emoji} {infoTemp(l.temperatura!)!.label}</em>}
        <MarkupBadge pct={markup?.pct} min={markup?.min} max={markup?.max} outroSetor={markup?.outroSetor} />
        {naoLida && <em data-tom="atencao">{NOVIDADE}</em>}
      </span>} />
  );
}

export function DetalheDaLicitacao({ l, naoLida, markup, analises, instrumentos, erroInstrumentos, verValores, aoAbrir, aoAbrirInstrumento }: {
  l: Licitacao; naoLida: boolean; markup?: MarkupProcesso; analises: string[]; instrumentos: Instrumento[]; erroInstrumentos: string; verValores: boolean;
  aoAbrir: () => void; aoAbrirInstrumento: (i: Instrumento) => void;
}) {
  const disputa = seloDaDisputa(l);
  const passagens: Passagem[] = Array.isArray(l.historico) ? l.historico : [];
  const linhas = (dados: [string, React.ReactNode][]) => dados.map(([nome, valor]) => <LinhaVn key={nome} nome={nome}>{valor || '—'}</LinhaVn>);
  return (
    <div className="acn-licv-detalhe" data-teste="detalhe-da-licitacao" data-licitacao={l.id}>
      <TituloVn selos={<SeloDoStatus status={l.status} />} sub={l.nome_projeto}>{l.numero || '—'}</TituloVn>
      <div className="acn-selos"><Etiquetas l={l} /></div>
      {disputaPassou(l) && <FaixaVn tom="ruim" titulo="A disputa já passou.">A licitação continua “{l.status}”. Abra e atualize a situação.</FaixaVn>}
      {disputa?.tom === 'atencao' && <FaixaVn tom="atencao" titulo="A disputa é hoje.">{fmtDT(l.data_disputa!)}</FaixaVn>}
      {naoLida && <FaixaVn tom="info" titulo={`${NOVIDADE}.`}>Ao abrir a licitação, o que mudou vem realçado.</FaixaVn>}
      <AcoesVn fim={<Botao icone={mdiLink} onClick={() => copiarLinkDoRegistroComAviso('licitacoes', 'licitacao', l.id, 'da licitação')}>Copiar o link</Botao>}>
        <Botao variante="primario" icone={mdiOpenInNew} onClick={aoAbrir}>Abrir a licitação</Botao>
      </AcoesVn>
      <DadosVn dados={[
        { rotulo: 'Disputa', valor: l.data_disputa ? fmtDT(l.data_disputa) : '—', tom: disputa?.tom === 'ruim' ? 'ruim' : disputa?.tom === 'atencao' ? 'atencao' : undefined },
        { rotulo: 'Limite da proposta', valor: l.data_limite_proposta ? fmtDT(l.data_limite_proposta) : '—' },
        { rotulo: 'Empresa', valor: l.faturamento_empresa || '—' },
        ...(verValores ? [{ rotulo: 'Valor estimado', valor: l.valor_estimado != null ? `R$ ${fmtMoedaBR(l.valor_estimado)}` : '—' }] : []),
      ]} />
      <div className="acn-pcp-duas">
        <ParteVn titulo="O processo"><div className="acn-pcp-caixa">{linhas([
          ['Portal', <Portal orgao={l.orgao} />], ['Tipo', l.tipo_objeto], ['Julgamento', (l.julgamento ?? []).join(', ')], ['Forma de disputa', l.forma_disputa],
          ['Markup da cotação', markup?.pct != null || markup?.outroSetor ? <MarkupBadge pct={markup.pct} min={markup.min} max={markup.max} outroSetor={markup.outroSetor} /> : null],
        ])}</div></ParteVn>
        <ParteVn titulo="Pessoas e prazos"><div className="acn-pcp-caixa">{linhas([
          ['Analista', l.analista_nome], ['Coordenador', l.coordenador_nome], ['Limite de esclarecimentos', l.data_limite_esclarecimentos && fmtDT(l.data_limite_esclarecimentos)],
          ['Limite da análise técnica', l.data_limite_analise_tecnica && fmtDT(l.data_limite_analise_tecnica)],
          ['Análises esperando resposta', analises.map(s => SETOR_DA_ANALISE[s] ?? s).join(', ')],
        ])}</div></ParteVn>
      </div>
      {(instrumentos.length > 0 || erroInstrumentos) && (
        <ParteVn titulo="Atas e contratos">
          {erroInstrumentos ? <FaixaVn tom="ruim" titulo="Não foi possível ler as atas e os contratos.">Isso não quer dizer que não haja nenhum ({erroInstrumentos}).</FaixaVn>
            : <div className="acn-pcp-caixa">{instrumentos.map(i => (
              <LinhaVn key={i.id} nome={<Botao variante="discreto" pequeno title="Abrir a página da ata ou do contrato" onClick={() => aoAbrirInstrumento(i)}>{nomeDoInstrumento(i)}</Botao>}>{rotuloDaSituacao(i.situacao)}</LinhaVn>
            ))}</div>}
        </ParteVn>
      )}
      {passagens.length > 0 && (
        <ParteVn titulo="Por onde passou">
          <div className="acn-pcp-caixa">{[...passagens].reverse().map((p, i) => (
            <LinhaVn key={i} nome={<><b>{p.status || '—'}</b>{p.obs && <small className="acn-licv-obs">{p.obs}</small>}</>}>{[p.usuario, p.data && fmtDT(p.data)].filter(Boolean).join(' · ')}</LinhaVn>
          ))}</div>
        </ParteVn>
      )}
    </div>
  );
}

/** Todas as colunas. O nome do projeto é o botão; clicar em qualquer ponto da linha também abre a licitação. */
export function TabelaDeLicitacoes({ licitacoes, naoLidas, markup, aoAbrir, rotulo }: { licitacoes: Licitacao[]; naoLidas: Set<unknown>; markup: Record<string, MarkupProcesso>; aoAbrir: (l: Licitacao) => void; rotulo: string }) {
  return (
    <div className="acn-rolagem">
      <table className="acn-tabela acn-licv-tabela" aria-label={rotulo}>
        <thead><tr><th>Projeto</th><th>Órgão e portal</th><th>Situação</th><th>Limite da proposta</th><th>Disputa</th><th>Markup</th><th>Ações</th></tr></thead>
        <tbody>
          {licitacoes.map(l => {
            const m = markup[l.id], nova = naoLidas.has(String(l.id));
            return (
              <tr key={l.id} className="acn-licv-linha" data-licitacao={l.id} data-nova={nova || undefined} data-tom={disputaPassou(l) ? 'ruim' : undefined} onClick={() => aoAbrir(l)}>
                <td className="acn-licv-projeto">
                  <button type="button" className="acn-licv-titulo" onClick={e => { e.stopPropagation(); aoAbrir(l); }}>{l.numero || '—'}</button>
                  <div className="acn-selos"><Etiquetas l={l} /></div>
                  {nova && <small className="acn-licv-nova">{NOVIDADE}</small>}
                </td>
                <td className="acn-licv-orgao">{l.nome_projeto || '—'}{l.orgao && <small onClick={e => { if (e.target instanceof HTMLAnchorElement) e.stopPropagation(); }}><Portal orgao={l.orgao} /></small>}</td>
                <td><SeloDoStatus status={l.status} /></td>
                <td className="acn-num">{l.data_limite_proposta ? fmtDT(l.data_limite_proposta) : '—'}</td>
                <td className="acn-num">{l.data_disputa ? fmtDT(l.data_disputa) : '—'} <SeloDaDisputa l={l} /></td>
                <td><MarkupBadge pct={m?.pct} min={m?.min} max={m?.max} outroSetor={m?.outroSetor} /></td>
                <td><Botao pequeno icone={mdiUpdate} onClick={e => { e.stopPropagation(); aoAbrir(l); }} aria-label={`Atualizar ${l.numero || 'licitação'}`}>Atualizar</Botao></td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
