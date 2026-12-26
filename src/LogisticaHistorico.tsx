// O Histórico da Logística no visual novo (etapa 12, 25/12/2026): os registros de recebimento, envio e transferência em Lista (com o registro ao lado) ou em Tabela, e as janelas Detalhes e Fotos.
// Só mostra: quem lê, grava e gera o PDF é a LogisticaTab.
import React, { useMemo, useState } from 'react';
import { mdiEyeOutline, mdiFilePdfBox } from '@mdi/js';
import { Botao, Chips, Faixa, Selo, type Familia } from './Interface';
import { AcoesVn, BarraVn, BuscaVn, DadosVn, LinhaVn, ParteVn, TituloVn, VisaoVn } from './VisualNovo';
import { ItemVn, ListaDetalhe } from './VisualNovoLista';
import { JanelaVn } from './VisualNovoJanela';
import { LinkDeArquivo, ImagemPrivada, GrupoDeArquivos } from './ArquivoPrivadoTela';
import { combinaBusca } from './SearchUtils';
import type { ManifestoLog } from './LogisticaTipos';

const FAMILIA_TIPO: Record<string, Familia> = { Recebimento: 'ok', Envio: 'info', Transferencia: 'atencao' };
export const SeloTipo = ({ tipo }: { tipo?: string | null }) => <Selo familia={FAMILIA_TIPO[tipo!] || 'neutro'} ponto={false}>{tipo}</Selo>;
export const diaDoRegistro = (d: unknown) => d ? String(d).slice(0, 10).split('-').reverse().join('/') : '—';   // o dia do texto AAAA-MM-DD: new Date() jogava para o dia anterior (fuso)

const fotosDe = (m: ManifestoLog): string[] => (Array.isArray(m.fotos) ? m.fotos as string[] : []);
function Fotos({ m, zip }: { m: ManifestoLog; zip: string }) {
  return (
    <GrupoDeArquivos zip={zip}>
      <div className="acn-fotos">
        {fotosDe(m).map((url, i) => <LinkDeArquivo key={i} valor={url} nome={`foto ${i + 1}`} foto><ImagemPrivada valor={url} alt={`foto ${i + 1}`} className="acn-foto-grande" /></LinkDeArquivo>)}
      </div>
    </GrupoDeArquivos>
  );
}
/** Tudo do registro, para a janela Detalhes e para o lado da Lista. */
function DadosDoRegistro({ m }: { m: ManifestoLog }) {
  const linhas: [string, React.ReactNode][] = [
    ['Data', diaDoRegistro(m.data)], ['Remetente', m.remetente], ['Destinatário', m.destinatario], ['Tipo de Mercadoria', m.tipo_mercadoria], ['Descrição', m.descricao], ['Quantidade', m.quantidade ? `${m.quantidade} un.` : null],
    ['Peso', m.peso ? `${m.peso} kg` : null], ['NF Referência', m.nf_referencia], ['Placa do Veículo', m.veiculo_placa], ['Observações', m.observacoes], ['Registrado por', m.criado_por_nome || m.criado_por],
    ...(m.pedido_compra_id ? [['Pedido de Compra', `#${m.pedido_compra_id.slice(0, 8).toUpperCase()}`] as [string, React.ReactNode]] : []),
  ];
  return (
    <>
      <div className="acn-pcp-caixa acn-log-registro">{linhas.map(([nome, valor]) => <LinhaVn key={nome} nome={nome}>{valor || '—'}</LinhaVn>)}</div>
      {fotosDe(m).length > 0 && <ParteVn titulo={`Fotos (${fotosDe(m).length})`}><Fotos m={m} zip="Fotos" /></ParteVn>}
    </>
  );
}
const codigoDo = (m: ManifestoLog) => `ID: ${String(m.id || '').slice(0, 8).toUpperCase()}`;

export function JanelaDetalhes({ m, aoGerarPDF, onFechar }: { m: ManifestoLog; aoGerarPDF: () => void; onFechar: () => void }) {
  return (
    <JanelaVn tamanho="media" titulo="Detalhes do Manifesto" selos={<SeloTipo tipo={m.tipo} />} sub={codigoDo(m)} onFechar={onFechar}
      rodape={<><Botao variante="primario" icone={mdiFilePdfBox} onClick={aoGerarPDF}>Gerar PDF</Botao><Botao variante="secundario" onClick={onFechar}>Fechar</Botao></>}>
      <DadosDoRegistro m={m} />
    </JanelaVn>
  );
}
export function JanelaFotos({ m, onFechar }: { m: ManifestoLog; onFechar: () => void }) {
  return (
    <JanelaVn tamanho="media" titulo={`Fotos — ${m.tipo} ${diaDoRegistro(m.data)}`} onFechar={onFechar} rodape={<Botao variante="secundario" onClick={onFechar}>Fechar</Botao>}>
      <Fotos m={m} zip={`Fotos - ${m.tipo || ''}`} />
    </JanelaVn>
  );
}

const FILTROS = [{ id: '', rotulo: 'Todos' }, { id: 'Recebimento', rotulo: 'Recebimentos' }, { id: 'Envio', rotulo: 'Envios' }, { id: 'Transferencia', rotulo: 'Transferências' }];
export type FiltroDoHistorico = { busca: string; tipo: string };
const passa = (m: ManifestoLog, f: FiltroDoHistorico) => (!f.tipo || m.tipo === f.tipo) && (!f.busca.trim() || combinaBusca([m.remetente, m.destinatario, m.tipo_mercadoria, m.descricao, m.nf_referencia, m.veiculo_placa, m.observacoes, m.seriais, m.criado_por_nome, diaDoRegistro(m.data)], f.busca));

export function BarraDoHistorico({ filtro, mudar, registros, visao, aoTrocarVisao, novo, escondida }: {
  filtro: FiltroDoHistorico; mudar: (f: FiltroDoHistorico) => void; registros: ManifestoLog[]; visao: string; aoTrocarVisao: (v: string) => void; novo: React.ReactNode; escondida: boolean;
}) {
  return (
    <div className="acn-pcp-topo" data-aberta={escondida ? '' : undefined}>
      <BarraVn direita={<><VisaoVn ativo={visao} onChange={aoTrocarVisao} itens={[{ id: 'lista', rotulo: 'Lista' }, { id: 'tabela', rotulo: 'Tabela' }]} />{novo}</>}>
        <BuscaVn valor={filtro.busca} onChange={busca => mudar({ ...filtro, busca })} dica="Remetente, mercadoria, NF, placa, série…" aria-label="Buscar no histórico" />
        <Chips rotulo="Tipo de registro" ativo={filtro.tipo} onChange={tipo => mudar({ ...filtro, tipo })} itens={FILTROS.map(f => ({ ...f, contagem: registros.filter(m => !f.id || m.tipo === f.id).length }))} />
      </BarraVn>
    </div>
  );
}

export function HistoricoDaLogistica({ registros, filtro, lendo, erro, visao, escolhido, aoEscolher, aoVer, aoVerFotos, aoGerarPDF, aoRecarregar }: {
  registros: ManifestoLog[]; filtro: FiltroDoHistorico; lendo: boolean; erro: string; visao: string; escolhido: string | null; aoEscolher: (id: string | null) => void;
  aoVer: (m: ManifestoLog) => void; aoVerFotos: (m: ManifestoLog) => void; aoGerarPDF: (m: ManifestoLog) => void; aoRecarregar: () => void;
}) {
  const visiveis = useMemo(() => registros.filter(m => passa(m, filtro)), [registros, filtro]);
  const vazio = lendo && !registros.length ? <div className="acn-empty">Carregando...</div>
    : erro ? <Faixa tom="erro" acao={<Botao pequeno onClick={aoRecarregar}>Tentar de novo</Botao>}>Não foi possível ler o histórico ({erro}). Isso não quer dizer que não haja registros.</Faixa>
      : !registros.length ? <div className="acn-empty">Nenhum manifesto registrado.</div>
        : !visiveis.length ? <div className="acn-empty">Nenhum registro com esses filtros.</div> : null;

  if (visao === 'lista') {
    return (
      <ListaDetalhe<ManifestoLog> itens={visiveis} chave={m => String(m.id)} escolhido={escolhido} onEscolher={aoEscolher} rotulo="lista de registros" compacta={false} aviso={vazio ?? undefined} avisoFora={erro ? null : undefined}
        semEscolha="Escolha um registro da lista para ver os dados, as fotos e gerar o comprovante."
        linha={m => <ItemVn codigo={m.remetente || '—'} selo={<SeloTipo tipo={m.tipo} />} titulo={`${m.tipo_mercadoria || ''}: ${m.descricao || ''}`} sub={[diaDoRegistro(m.data), m.nf_referencia && `NF ${m.nf_referencia}`, m.quantidade && `${m.quantidade} un.`, fotosDe(m).length > 0 && `${fotosDe(m).length} foto(s)`].filter(Boolean).join(' · ')} />}
        detalhe={m => (
          <div data-teste="detalhe-do-registro">
            <TituloVn selos={<SeloTipo tipo={m.tipo} />} sub={codigoDo(m)}>{m.remetente || '—'}</TituloVn>
            <DadosVn dados={[{ rotulo: 'Data', valor: diaDoRegistro(m.data) }, { rotulo: 'NF', valor: m.nf_referencia || '—' }, { rotulo: 'Quantidade', valor: m.quantidade || '—' }]} />
            <AcoesVn><Botao variante="primario" icone={mdiFilePdfBox} onClick={() => aoGerarPDF(m)}>Gerar PDF</Botao></AcoesVn>
            <ParteVn titulo="O registro"><DadosDoRegistro m={m} /></ParteVn>
          </div>
        )} />
    );
  }
  if (vazio && !(erro && visiveis.length)) return vazio;
  return (
    <>
    {vazio /* a releitura falhou: o aviso, com a lista de antes embaixo */}
    <div className="acn-rolagem">
      <table className="acn-tabela acn-densa">
        <thead><tr><th>Data</th><th>Tipo</th><th>Remetente</th><th>Destinatario</th><th>Mercadoria</th><th>Qtd</th><th>NF Ref.</th><th>Placa</th><th>Fotos</th><th>Obs.</th><th>Acao</th></tr></thead>
        <tbody>
          {visiveis.map(m => (
            <tr key={m.id}>
              <td className="acn-num">{diaDoRegistro(m.data)}</td>
              <td><SeloTipo tipo={m.tipo} /></td>
              <td>{m.remetente}</td>
              <td>{m.destinatario || '—'}</td>
              <td className="acn-texto-longo acn-texto-medio">{m.tipo_mercadoria}: {m.descricao}</td>
              <td className="acn-num">{m.quantidade || '—'}</td>
              <td>{m.nf_referencia || '—'}</td>
              <td>{m.veiculo_placa || '—'}</td>
              <td>{fotosDe(m).length > 0 ? <Botao pequeno variante="secundario" onClick={() => aoVerFotos(m)}>{fotosDe(m).length} foto(s)</Botao> : '—'}</td>
              <td className="acn-texto-longo acn-texto-curto acn-fraco">{m.observacoes || '—'}</td>
              <td>
                <div className="acn-acoes-linha quebra">
                  <Botao pequeno variante="secundario" icone={mdiEyeOutline} onClick={() => aoVer(m)}>Ver</Botao>
                  <Botao pequeno variante="secundario" icone={mdiFilePdfBox} onClick={() => aoGerarPDF(m)}>PDF</Botao>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
    </>
  );
}
