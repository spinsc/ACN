// A página de uma ata ou de um contrato (L2, 30/11/2026, PLANO_LICITACOES_CONTRATOS.md): endereço próprio (`#/licitacoes/contrato/<código>`), os dados do instrumento,
// as ações e as abas de dentro (Empenhos e entregas · Itens e saldo · Notas fiscais · Documentos · Histórico). Na L2 só o Histórico tem conteúdo: as outras quatro dizem
// quando chegam (empenhos e itens na L3; notas e documentos na L4) em vez de fingir que estão vazias de dado.
import React, { useState } from 'react';
import { mdiArrowLeft, mdiFileDocumentEditOutline, mdiFilePlusOutline, mdiLink, mdiOpenInNew } from '@mdi/js';
import { Abas, Botao, Faixa, Selo, hojeISO } from './Interface';
import { copiarLinkDoRegistroComAviso } from './RegistroNoEndereco';
import {
  dataBR, diasAteOFim, familiaDaSituacao, familiaDaVigencia, fmtReais, nomeDoInstrumento, numeroLimpo, rotuloDaSituacao, rotuloDoTipo, textoDoPrazoDeEntrega, textoDosDias,
  type EntradaDoHistorico, type Instrumento,
} from './ContratosAtas';
import { FLUXOS } from './FluxoEntrega';
import './contratos.css';
import type { Licitacao } from './DominioTipos';

const ABAS_DE_DENTRO = [
  { id: 'empenhos', rotulo: 'Empenhos e entregas' },
  { id: 'itens', rotulo: 'Itens e saldo' },
  { id: 'notas', rotulo: 'Notas fiscais' },
  { id: 'documentos', rotulo: 'Documentos' },
  { id: 'historico', rotulo: 'Histórico' },
];
/** Quando cada aba de dentro chega (a página não finge que há dado onde ainda não há onde guardar). */
const QUANDO_CHEGA: Record<string, string> = {
  empenhos: 'Os empenhos e as entregas, com o saldo de cada item e o alerta de prazo, chegam na próxima etapa do projeto.',
  itens: 'Os itens da ata ou do contrato e o saldo deles chegam na próxima etapa do projeto.',
  notas: 'As notas fiscais, ligadas ao empenho e ao Fiscal, chegam numa etapa seguinte do projeto.',
  documentos: 'Os documentos da ata ou do contrato (PDF assinado, aditivos, anexos) chegam numa etapa seguinte do projeto. Por enquanto, os arquivos continuam na janela da licitação.',
};

function Dado({ rotulo, children }: { rotulo: string; children: React.ReactNode }) {
  return <div className="acn-ct-dado"><dt>{rotulo}</dt><dd>{children}</dd></div>;
}

export function ContratoPagina({ instrumento: i, licitacao, verValores, erroValores, aoVoltar, aoEditar, aoCadastrarOutro, aoAbrirLicitacao }: {
  instrumento: Instrumento;
  /** A licitação de origem; `null` se a lista dela ainda não chegou (os botões que dependem dela ficam desligados). */
  licitacao: any | null;
  verValores: boolean;
  erroValores?: string;
  aoVoltar: () => void;
  aoEditar: () => void;
  aoCadastrarOutro: () => void;
  aoAbrirLicitacao: () => void;
}) {
  const [aba, setAba] = useState('historico');
  const hoje = hojeISO();
  const dias = diasAteOFim(i, hoje);
  const fluxo = i.fluxo_entrega ? FLUXOS.find(f => f.valor === i.fluxo_entrega)?.label || i.fluxo_entrega : '';
  const destino = [i.destino_cidade, i.destino_uf].filter(Boolean).join('/') + (i.destino_cep ? ` · CEP ${i.destino_cep}` : '');
  const historico: EntradaDoHistorico[] = (Array.isArray(i.historico) ? [...i.historico] : []).reverse();

  return (
    <section className="acn-ct-pagina" aria-label={nomeDoInstrumento(i)}>
      <div className="acn-ct-cab">
        <Botao pequeno variante="discreto" icone={mdiArrowLeft} onClick={aoVoltar}>Voltar para Contratos e Atas</Botao>
        <div className="acn-ct-cab-acoes">
          <Botao pequeno variante="discreto" icone={mdiLink} title="Copiar o link desta ata ou contrato" aria-label="Copiar o link desta ata ou contrato"
            onClick={() => copiarLinkDoRegistroComAviso('licitacoes', 'contrato', i.id, 'da ata ou do contrato')} />
          <Botao pequeno icone={mdiOpenInNew} onClick={aoAbrirLicitacao} disabled={!licitacao} title={licitacao ? 'Abrir a licitação de origem' : 'A licitação ainda está carregando'}>Abrir a licitação</Botao>
          <Botao pequeno icone={mdiFilePlusOutline} onClick={aoCadastrarOutro} disabled={!licitacao} title="Cadastrar outra ata ou contrato da mesma licitação">Outro instrumento desta licitação</Botao>
          <Botao pequeno variante="primario" icone={mdiFileDocumentEditOutline} onClick={aoEditar}>Editar</Botao>
        </div>
      </div>

      <header className="acn-ct-titulo">
        <h2>{nomeDoInstrumento(i)}</h2>
        <div className="acn-ct-selos">
          <Selo familia={familiaDaSituacao(i.situacao)}>{rotuloDaSituacao(i.situacao)}</Selo>
          {i.situacao === 'em_vigor' && <Selo familia={familiaDaVigencia(i, hoje)}>{textoDosDias(dias)}</Selo>}
          <Selo familia="neutro" ponto={false}>{i.empresa}</Selo>
          {i.tipo === 'ata_srp' && i.aceita_adesao && <Selo familia="info" ponto={false}>Aceita adesão</Selo>}
        </div>
        <p className="acn-ajuda">
          {rotuloDoTipo(i.tipo)}{i.orgao_gerenciador ? ` · ${i.orgao_gerenciador}` : ''}
          {licitacao ? ` · licitação ${licitacao.numero || ''}` : ''}
        </p>
      </header>

      {i.situacao === 'em_vigor' && dias !== null && dias < 0 && (
        <Faixa tom="erro">A vigência acabou em {dataBR(i.vigencia_fim)} e o instrumento continua "em vigor". Prorrogue (editando o fim da vigência) ou encerre.</Faixa>
      )}
      {verValores && erroValores && <Faixa tom="atencao">Não foi possível ler o valor global ({erroValores}). Ele não aparece aqui, mas isso não quer dizer que seja zero.</Faixa>}

      <dl className="acn-ct-dados">
        <Dado rotulo="Vigência">{i.vigencia_inicio ? `${dataBR(i.vigencia_inicio)} a ` : 'até '}{dataBR(i.vigencia_fim)}{i.prorrogavel ? ' · pode ser prorrogada' : ''}</Dado>
        <Dado rotulo="Assinatura">{dataBR(i.data_assinatura)}</Dado>
        <Dado rotulo="Prazo de entrega">{textoDoPrazoDeEntrega(i)}</Dado>
        <Dado rotulo="Fluxo de entrega">{fluxo || '—'}</Dado>
        <Dado rotulo="Destino">{destino.trim() || '—'}</Dado>
        <Dado rotulo="Esfera">{i.esfera ? i.esfera[0].toUpperCase() + i.esfera.slice(1) : '—'}</Dado>
        {i.tipo === 'ata_srp' && <Dado rotulo="Limites de adesão">{i.limite_adesao_pct !== null || i.limite_adesoes_total_x !== null
          ? `${i.limite_adesao_pct !== null ? `${numeroLimpo(i.limite_adesao_pct)}% por órgão` : '—'} · ${i.limite_adesoes_total_x !== null ? `${numeroLimpo(i.limite_adesoes_total_x)}× no total` : '—'}` : '—'}</Dado>}
        <Dado rotulo="Responsável">{i.responsavel_nome || 'Ninguém em especial (o aviso vai ao perfil Licitações)'}</Dado>
        {verValores && <Dado rotulo="Valor global">{i.valor_global === undefined ? '—' : fmtReais(i.valor_global)}</Dado>}
        {i.observacao && <Dado rotulo="Observação">{i.observacao}</Dado>}
      </dl>

      <Abas ativa={aba} onChange={setAba} itens={ABAS_DE_DENTRO} />
      <div className="acn-ct-painel" role="region" aria-label={ABAS_DE_DENTRO.find(a => a.id === aba)?.rotulo}>
        {aba !== 'historico' ? (
          <div className="acn-empty">{QUANDO_CHEGA[aba]}</div>
        ) : !historico.length ? (
          <div className="acn-empty">Nenhuma alteração registrada.</div>
        ) : (
          <ol className="acn-ct-historico">
            {historico.map((h, n) => (
              <li key={n}>
                <span className="acn-ct-hist-quando">{h.em ? new Date(h.em).toLocaleString('pt-BR') : '—'}</span>
                <span><strong>{h.por || '—'}</strong> {h.acao === 'criado' ? 'cadastrou o instrumento' : `alterou: ${(h.campos || []).join(', ') || 'dados'}`}
                  {h.situacao_de && h.situacao_para && h.situacao_de !== h.situacao_para ? ` (situação: ${rotuloDaSituacao(h.situacao_de)} → ${rotuloDaSituacao(h.situacao_para)})` : ''}</span>
              </li>
            ))}
          </ol>
        )}
      </div>
    </section>
  );
}
