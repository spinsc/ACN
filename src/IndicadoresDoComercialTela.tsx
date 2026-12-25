// Os três indicadores no Relatório do CRM (Onda 7.4; contas em IndicadoresDoComercial.ts). Lê só quando o Relatório é aberto; leitura que falha é dita, nunca vira zero.
import React, { useEffect, useState } from 'react';
import { Botao, Faixa } from './Interface';
import { bancoCrm } from './banco';
import { lerTudo, lerPorIds } from './LerPaginado';
import { explicarErroDoBanco } from './ErroDoBanco';
import { ETAPAS_DA_LIBERACAO } from './VendasEsperando';
import { conversaoDasPropostas, diasPorEtapa, esperaDaLiberacao, type TrocaDeEtapa, type MovimentoDaOp, type OpDaEspera, type CardDoIndicador, type EtapaDoIndicador } from './IndicadoresDoComercial';

interface Lidos { trocas: TrocaDeEtapa[]; movimentos: MovimentoDaOp[]; ops: Map<string, OpDaEspera> }

async function lerDadosDosIndicadores(): Promise<{ dados: Lidos | null; erro: string }> {
  const COLUNAS = 'opl_id,status_anterior,status_novo,data_hora';
  const [trocas, entradas, saidas] = await Promise.all([
    lerTudo(() => bancoCrm.from('crm_historico').select('oportunidade_id,estagio_anterior,estagio_novo,criado_em').eq('tipo', 'status_change').order('criado_em').order('id')),
    lerTudo(() => bancoCrm.from('logs_movimentacao_opl').select(COLUNAS).in('status_novo', ETAPAS_DA_LIBERACAO).order('data_hora').order('id')),
    lerTudo(() => bancoCrm.from('logs_movimentacao_opl').select(COLUNAS).in('status_anterior', ETAPAS_DA_LIBERACAO).order('data_hora').order('id')),
  ]);
  const falhou = trocas.error || entradas.error || saidas.error;
  if (falhou) return { dados: null, erro: explicarErroDoBanco(falhou) };
  const movimentos = [...(entradas.data || []), ...(saidas.data || [])] as MovimentoDaOp[];
  const ids = [...new Set(movimentos.map(m => m.opl_id))].filter(id => /^[0-9a-f-]{36}$/i.test(String(id)));
  const ops = await lerPorIds(ids, bloco => bancoCrm.from('oples').select('id,status_geral,responsavel_comercial,vendedor').in('id', bloco).order('id'));
  if (ops.error) return { dados: null, erro: explicarErroDoBanco(ops.error) };
  return { erro: '', dados: { trocas: (trocas.data || []) as TrocaDeEtapa[], movimentos, ops: new Map((ops.data || []).map(o => [String(o.id), o as OpDaEspera])) } };
}

const dias = (n: number | null) => (n == null ? '—' : `${n.toLocaleString('pt-BR')} ${n === 1 ? 'dia' : 'dias'}`);

export default function IndicadoresDoComercialTela({ cards, etapas, periodo, responsavel }: {
  cards: readonly CardDoIndicador[]; etapas: readonly EtapaDoIndicador[]; periodo: number; responsavel: string;
}) {
  const [dados, setDados] = useState<Lidos | null>(null);
  const [erro, setErro] = useState('');
  const carregar = () => { setErro(''); lerDadosDosIndicadores().then(r => { if (r.dados) setDados(r.dados); else setErro(r.erro); }); };
  useEffect(carregar, []);

  if (erro) return <Faixa tom="erro" acao={<Botao pequeno onClick={carregar}>Tentar de novo</Botao>}>Não foi possível ler os indicadores ({erro}).</Faixa>;
  if (!dados) return <div className="acn-ajuda" data-teste="crm-indicadores">Lendo os indicadores…</div>;

  const agora = Date.now();
  const conv = conversaoDasPropostas(cards, etapas, dados.trocas, agora, periodo);
  const tempos = diasPorEtapa(cards, etapas, dados.trocas, agora, periodo);
  const espera = esperaDaLiberacao(dados.movimentos, dados.ops, agora, periodo, responsavel);
  const nomeDoEnvio = etapas.find(e => e.tipo === 'enviado')?.nome || 'Proposta enviada';   // o nome que a coluna tem no quadro
  const naHora = tempos.reduce((s, x) => s + x.naHora, 0);

  return (
    <div className="acn-crm-ind" data-teste="crm-indicadores">
      <div className="sec-card acn-crm-rel-bloco" data-teste="ind-conversao">
        <div className="acn-kcab acn-crm-rel-cab"><i data-acn-familia="ok" /><span>Propostas que viraram venda</span></div>
        <div className="acn-crm-perdas-corpo">
          <div className="acn-crm-ind-grande acn-num">{conv.taxa == null ? '—' : `${conv.taxa}%`}</div>
          <div>{conv.enviadas} {conv.enviadas === 1 ? 'proposta enviada' : 'propostas enviadas'}: <strong>{conv.vendas}</strong> {conv.vendas === 1 ? 'virou venda' : 'viraram venda'}, <strong>{conv.perdidas}</strong> {conv.perdidas === 1 ? 'se perdeu' : 'se perderam'}, <strong>{conv.abertas}</strong> {conv.abertas === 1 ? 'segue aberta' : 'seguem abertas'}.</div>
          <div className="acn-ajuda">Vendas sobre vendas mais perdas, dos cards que passaram por "{nomeDoEnvio}"; o período conta por essa passagem. A venda lançada direto como ganha não entra.</div>
        </div>
      </div>

      <div className="sec-card acn-crm-rel-bloco" data-teste="ind-etapas">
        <div className="acn-kcab acn-crm-rel-cab"><i data-acn-familia="info" /><span>Tempo em cada etapa</span></div>
        <div className="acn-crm-perdas-corpo">
          <div className="acn-rolagem">
            <table className="acn-crm-perdas">
              <thead><tr><th>Etapa</th><th>Saíram dela</th><th>Metade saiu em</th></tr></thead>
              <tbody>{tempos.map(t => <tr key={t.id}><td>{t.etapa}</td><td className="acn-num">{t.saidas}</td><td className="acn-num">{dias(t.dias)}</td></tr>)}</tbody>
            </table>
          </div>
          <div className="acn-ajuda">Conta só quem já saiu da etapa no período; o que está parado aparece no filtro do quadro.{naHora > 0 ? ` ${naHora} passagem(ns) de menos de 1 hora (lançado e movido na hora) ficam fora.` : ''}</div>
        </div>
      </div>

      <div className="sec-card acn-crm-rel-bloco" data-teste="ind-espera">
        <div className="acn-kcab acn-crm-rel-cab"><i data-acn-familia="atencao" /><span>Espera pela liberação ao Fiscal</span></div>
        <div className="acn-crm-perdas-corpo">
          <div className="acn-crm-ind-grande acn-num">{espera.esperando} {espera.esperando === 1 ? 'OP esperando agora' : 'OPs esperando agora'}</div>
          {espera.esperando > 0 && <div>A mais antiga há <strong>{dias(espera.maisAntiga)}</strong>.</div>}
          <div>Das já liberadas, metade levou até <strong>{dias(espera.mediana)}</strong> e 9 em cada 10 até <strong>{dias(espera.noventa)}</strong> ({espera.saidas} {espera.saidas === 1 ? 'liberação' : 'liberações'}).</div>
          <div className="acn-ajuda">Dias corridos; o período conta pela entrada na espera. Só o filtro de responsável vale aqui (responsável ou vendedor da OP).</div>
        </div>
      </div>
    </div>
  );
}
