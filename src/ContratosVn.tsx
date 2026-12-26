// CONTRATOS E ATAS no visual novo (etapa 16 do PLANO_VISUAL_NOVO.md, 26/12/2026): a linha da Lista e o quadro ao lado dela, nas duas partes da aba (Cadastrados e A cadastrar).
// Só mostra: quem lê e filtra é a ContratosAtasTab.tsx; itens, empenhos, notas, documentos e histórico ficam na página do instrumento (ContratoPagina.tsx).
import React from 'react';
import { mdiFileDocumentPlusOutline, mdiLink, mdiOpenInNew } from '@mdi/js';
import { Botao, type Familia } from './Interface';
import { AcoesVn, DadosVn, FaixaVn, LinhaVn, ParteVn, SeloVn, TituloVn } from './VisualNovo';
import { ItemVn } from './VisualNovoLista';
import type { TomVn } from './VisualNovoRegras';
import { copiarLinkDoRegistroComAviso } from './RegistroNoEndereco';
import {
  dataBR, diasAteOFim, familiaDaSituacao, familiaDaVigencia, fmtReais, nomeDoInstrumento, rotuloDaSituacao, rotuloDoTipo, textoDoPrazoDeEntrega, textoDosDias, type Instrumento,
} from './ContratosAtas';
import { textoDoResumoDeSaldo, type ResumoDeEntregas, type ResumoDeSaldo } from './ContratosItens';
import { textoDasEntregasNaLista } from './ContratosEntregas';
import type { Licitacao } from './DominioTipos';

const TOM: Partial<Record<Familia, TomVn>> = { ok: 'bom', atencao: 'atencao', erro: 'ruim', info: 'info' };
const tomDa = (f: Familia | null): TomVn => (f && TOM[f]) || 'neutro';

type DoInstrumento = {
  i: Instrumento; licitacao: Licitacao | undefined; hoje: string;
  saldo: ResumoDeSaldo | undefined; entregas: ResumoDeEntregas | undefined;
  /** os saldos e as entregas já foram lidos: sem isso nada se afirma sobre eles */
  lido: boolean;
};

export function LinhaDoInstrumento({ i, licitacao, hoje, saldo, entregas, lido }: DoInstrumento) {
  const e = textoDasEntregasNaLista(saldo, entregas, hoje);
  const s = textoDoResumoDeSaldo(saldo);
  return (
    <ItemVn codigo={nomeDoInstrumento(i)} selo={i.situacao === 'em_vigor' ? <SeloVn tom={tomDa(familiaDaVigencia(i, hoje))}>{textoDosDias(diasAteOFim(i, hoje))}</SeloVn> : <SeloVn tom={tomDa(familiaDaSituacao(i.situacao))}>{rotuloDaSituacao(i.situacao)}</SeloVn>}
      titulo={i.orgao_gerenciador || licitacao?.nome_projeto || undefined}
      sub={[`Até ${dataBR(i.vigencia_fim)}`, i.empresa, lido && !s.vazio && `Saldo ${s.principal}`].filter(Boolean).join(' · ')}
      extra={lido && (e.familia === 'erro' || e.familia === 'atencao' || s.esgotada) ? (
        <span className="acn-pcp-avisos">
          {(e.familia === 'erro' || e.familia === 'atencao') && <em data-tom={tomDa(e.familia)}>{e.familia === 'erro' ? `Entrega: ${e.principal}` : e.principal}</em>}
          {s.esgotada && <em data-tom="info">Saldo esgotado</em>}
        </span>
      ) : undefined} />
  );
}

export function DetalheDoInstrumento({ i, licitacao, hoje, saldo, entregas, lido, falhou, verValores, aoAbrir, aoAbrirLicitacao }: DoInstrumento & {
  falhou: boolean; verValores: boolean; aoAbrir: () => void; aoAbrirLicitacao: () => void;
}) {
  const dias = diasAteOFim(i, hoje);
  const venceu = i.situacao === 'em_vigor' && dias !== null && dias < 0;
  const vigencia = i.situacao === 'em_vigor' ? familiaDaVigencia(i, hoje) : 'neutro';
  const e = textoDasEntregasNaLista(saldo, entregas, hoje);
  const s = textoDoResumoDeSaldo(saldo);
  const semLeitura = falhou ? '—' : '…';
  return (
    <div className="acn-licv-detalhe" data-teste="detalhe-do-instrumento" data-instrumento={i.id}>
      <TituloVn selos={<>
        <SeloVn tom={tomDa(familiaDaSituacao(i.situacao))}>{rotuloDaSituacao(i.situacao)}</SeloVn>
        {i.situacao === 'em_vigor' && <SeloVn tom={tomDa(vigencia)}>{textoDosDias(dias)}</SeloVn>}
        {lido && s.esgotada && <SeloVn tom="info">Saldo esgotado</SeloVn>}
      </>} sub={i.orgao_gerenciador || licitacao?.nome_projeto}>{nomeDoInstrumento(i)}</TituloVn>
      {venceu && <FaixaVn tom="ruim" titulo={`A vigência acabou em ${dataBR(i.vigencia_fim)}.`}>O instrumento continua “em vigor”. Abra a página e registre a prorrogação ou encerre.</FaixaVn>}
      <AcoesVn fim={<Botao icone={mdiLink} onClick={() => copiarLinkDoRegistroComAviso('licitacoes', 'contrato', i.id, 'da ata ou do contrato')}>Copiar o link</Botao>}>
        <Botao variante="primario" icone={mdiOpenInNew} onClick={aoAbrir}>Abrir a página</Botao>
        <Botao icone={mdiOpenInNew} onClick={aoAbrirLicitacao} disabled={!licitacao} title={licitacao ? 'Abrir a licitação de origem' : 'A licitação ainda está carregando'}>Abrir a licitação</Botao>
      </AcoesVn>
      <DadosVn dados={[
        { rotulo: 'Fim da vigência', valor: dataBR(i.vigencia_fim), tom: vigencia === 'erro' ? 'ruim' : vigencia === 'atencao' ? 'atencao' : undefined },
        { rotulo: 'Saldo', valor: lido ? s.principal : semLeitura, titulo: lido ? s.detalhe || undefined : undefined },
        { rotulo: 'Entregas', valor: lido ? e.principal : semLeitura, tom: lido && e.familia === 'erro' ? 'ruim' : undefined },
        ...(verValores ? [{ rotulo: 'Valor global', valor: i.valor_global === undefined ? '—' : fmtReais(i.valor_global) }] : []),
      ]} />
      <div className="acn-pcp-duas">
        <ParteVn titulo="O instrumento"><div className="acn-pcp-caixa">
          <LinhaVn nome="Tipo">{rotuloDoTipo(i.tipo)}</LinhaVn>
          <LinhaVn nome="Empresa">{i.empresa}</LinhaVn>
          <LinhaVn nome="Vigência">{i.vigencia_inicio ? `${dataBR(i.vigencia_inicio)} a ` : 'até '}{dataBR(i.vigencia_fim)}</LinhaVn>
          <LinhaVn nome="Responsável">{i.responsavel_nome || '—'}</LinhaVn>
          <LinhaVn nome="Licitação">{licitacao?.numero || '—'}</LinhaVn>
        </div></ParteVn>
        <ParteVn titulo="Saldo e entregas"><div className="acn-pcp-caixa">
          <LinhaVn nome="Saldo dos itens">{lido ? [s.principal, s.detalhe].filter(Boolean).join(' · ') : semLeitura}</LinhaVn>
          <LinhaVn nome="Entregas">{lido ? [e.principal, e.detalhe].filter(Boolean).join(' · ') : semLeitura}</LinhaVn>
          <LinhaVn nome="Prazo de entrega">{textoDoPrazoDeEntrega(i)}</LinhaVn>
        </div></ParteVn>
      </div>
      {i.observacao && <ParteVn titulo="Observação"><div className="acn-pcp-caixa"><p className="acn-ct-obs">{i.observacao}</p></div></ParteVn>}
    </div>
  );
}

const mexidaEm = (l: Licitacao) => (l.atualizado_em ? new Date(l.atualizado_em).toLocaleDateString('pt-BR') : '—');

/** Licitação vencida que ainda não tem ata nem contrato. */
export function LinhaACadastrar({ l }: { l: Licitacao }) {
  return <ItemVn codigo={l.numero || '—'} titulo={l.nome_projeto || l.orgao || undefined} sub={[l.classificacao, l.faturamento_empresa, `Mexida em ${mexidaEm(l)}`].filter(Boolean).join(' · ')} />;
}

export function DetalheACadastrar({ l, podeCadastrar, aoCadastrar, aoAbrirLicitacao }: { l: Licitacao; podeCadastrar: boolean; aoCadastrar: () => void; aoAbrirLicitacao: () => void }) {
  return (
    <div className="acn-licv-detalhe" data-teste="detalhe-a-cadastrar" data-licitacao={l.id}>
      <TituloVn selos={<SeloVn tom="atencao">Sem ata ou contrato</SeloVn>} sub={l.nome_projeto || l.orgao}>{l.numero || '—'}</TituloVn>
      <FaixaVn tom="info" titulo="Licitação vencida que ainda não tem ata nem contrato.">Cadastre para o sistema acompanhar a vigência e avisar o vencimento.</FaixaVn>
      <AcoesVn>
        {podeCadastrar && <Botao variante="primario" icone={mdiFileDocumentPlusOutline} onClick={aoCadastrar}>Cadastrar ata ou contrato</Botao>}
        <Botao icone={mdiOpenInNew} onClick={aoAbrirLicitacao}>Abrir a licitação</Botao>
      </AcoesVn>
      <DadosVn dados={[
        { rotulo: 'Empresa', valor: l.faturamento_empresa || '—' },
        { rotulo: 'Classificação', valor: l.classificacao || '—' },
        { rotulo: 'Mexida em', valor: mexidaEm(l) },
      ]} />
    </div>
  );
}
