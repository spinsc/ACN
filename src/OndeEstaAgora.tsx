// ─────────────────────────────────────────────────────────────────────────────
// ONDE ESTÁ AGORA — a resposta de relance sobre uma OP.
//
// Etapa 6 do PLANO_UX_FLUXO_TRABALHO.md (29/09/2026). O Dossiê da OP conta TUDO o que
// aconteceu, numa página longa; esta faixa responde só o que se pergunta primeiro:
// com quem a OP está, o que ela espera, desde quando, o que a trava, e — se houver —
// o frete e a NF. Decidido com o usuário: mostra os dias, sem cor de alerta.
//
// Aparece no topo do detalhe da OP e do Dossiê. A lógica (etapa, setor, "desde
// quando") é de EtapasOp.ts, a mesma que a lista e o card do CRM vão usar.
// ─────────────────────────────────────────────────────────────────────────────
import { SeloPausa } from './PausaDaOpTela';
import React, { useState, useEffect } from 'react';
import { bancoGeral as supabase } from './banco';
import { vinculosDaOp, linhaDoTempo, pendenciasEmAberto, type ItemVinculo } from './OpVinculos';
import { etapaDaOp, desdeQuandoNaEtapa, diasDesde, textoDias, textoData } from './EtapasOp';
import { Selo } from './Interface';
import { NumeroComPdf, usePdfsDasNotas } from './FiscalNotaPdfTela';
import { numerosDaNota, pdfDaNota } from './FiscalNotaPdf';
import Icone from './Icone';
import { mdiMapMarkerOutline, mdiTimerOutline, mdiAlertOutline, mdiTruckOutline, mdiReceiptTextOutline, mdiPackageVariantClosed } from '@mdi/js';
import type { Livre } from './LivreTipos';
import type { Opl } from './OpTipo';

/** A faixa, com os dados já em mãos (o Dossiê carrega os seus e repassa). */
/** 12e80 (25/11/2026): `falhas` = nomes do que não se conseguiu ler (vêm de `carregarDossie().falhas`). A faixa nunca afirma "sem pendência", "sem frete" ou "sem registro" quando foi a leitura que falhou. */
export function OndeEstaAgora({ op, vinculos = [], logs = [], onAbrirDossie = null, onAbrirFrete = null, carregando = false, falhas = [] }: { op: Opl; vinculos?: ItemVinculo[]; logs?: Livre[]; onAbrirDossie?: (() => void) | null; onAbrirFrete?: ((id: string) => void) | null; carregando?: unknown; falhas?: Livre }) {
  // 07/12/2026 (pedido do Comercial): o número da nota abre o PDF. O banco só entrega o PDF a quem vê valores; para os demais fica o número, como antes.
  const pdfs = usePdfsDasNotas(op && (op.numero_nf || op.numero_nf_servico) ? [String(op.id)] : []);
  if (!op) return null;
  const naoLeu = (re: RegExp) => (falhas || []).some((f: string) => re.test(f));
  const semPendencias = naoLeu(/demandas|compras|ajustes/i);
  const semFrete = naoLeu(/fretes/i);
  const semHistorico = naoLeu(/hist[óo]rico/i);
  const naoLidos = [semPendencias && 'pendências', semFrete && 'frete', semHistorico && 'quando entrou na etapa', naoLeu(/^dados da OP$/i) && 'dados da OP'].filter(Boolean);
  const cancelada = op.status_geral === 'Cancelado';
  const et = etapaDaOp(op.status_geral, op);
  const desde = desdeQuandoNaEtapa(op, logs);
  const dias = desde ? diasDesde(desde.data) : null;
  const pend = pendenciasEmAberto(vinculos);
  const fretes = vinculos.filter(v => v.grupo === 'frete')
    .sort((a, b) => String(b.data || '').localeCompare(String(a.data || '')));
  const frete = fretes[0];
  const fretesVivos = fretes.filter(f => f.status !== 'Cancelado');
  const fretesDoAtalho = fretesVivos.length ? fretesVivos : fretes.slice(0, 1);   // 24/12/2026: com remessas a OP tem mais de um pedido de frete, e cada um tem o seu atalho; o cancelado só aparece se não houver outro
  const nf = op.numero_nf || op.nfe;

  // 12e52 (09/10/2026): só aparência — a cor da faixa (cinza, verde, âmbar, azul) mora no design.css por [data-oea]; o texto não mudou
  const tom = cancelada ? 'cancelada' : et.concluida ? 'concluida' : et.retrabalho ? 'retrabalho' : 'andamento';
  const onde = cancelada ? 'OP cancelada' : et.concluida ? 'Concluída' : (et.setor || 'Sem setor definido');
  const estado = cancelada ? '' : et.concluida ? et.estado : et.setor ? et.estado : `${et.label}`;

  return (
    <div id="onde-esta-agora" className="acn-oea" data-oea={tom}>
      <div className="acn-oea-tit">
        Onde está agora
      </div>
      <div className="acn-oea-linha">
        <span className="acn-oea-onde">
          <strong><Icone path={mdiMapMarkerOutline} size={14} /> {onde}</strong>{estado ? ` — ${estado}` : ''}
        </span>

        {!cancelada && (
          carregando ? (
            <span className="acn-oea-chip acn-oea-fraco"><Icone path={mdiTimerOutline} size={13} /> …</span>
          ) : semHistorico ? (
            <span className="acn-oea-chip acn-oea-fraco" title="Não foi possível ler o histórico da OP agora."><Icone path={mdiTimerOutline} size={13} /> desde quando: não lido</span>
          ) : desde ? (
            <span className="acn-oea-chip"
              title={desde.fonte === 'marco'
                ? `Data aproximada: é a do último marco registrado (${desde.marco}). Esta OP não tem o registro de quando entrou nesta etapa.`
                : 'Data em que a OP entrou nesta etapa.'}>
              <Icone path={mdiTimerOutline} size={13} /> desde {desde.fonte === 'marco' ? '≈ ' : ''}{textoData(desde.data)} ({textoDias(dias)})
            </span>
          ) : (
            <span className="acn-oea-chip acn-oea-fraco" title="Nenhuma data registrada para esta OP."><Icone path={mdiTimerOutline} size={13} /> sem registro</span>
          )
        )}

        {naoLidos.length > 0 && (
          <Selo familia="erro" ponto={false} title="O banco recusou a leitura: o que não foi lido não aparece aqui, e isso não quer dizer que não exista. Tente de novo.">
            <Icone path={mdiAlertOutline} size={13} /> Não foi possível ler: {naoLidos.join(', ')}
          </Selo>
        )}

        {pend.length > 0 && (
          onAbrirDossie ? (
            <Selo familia="atencao" ponto={false} onClick={onAbrirDossie} title={pend.map(p => `${p.setor || p.grupo}: ${p.titulo}`).join('\n')}>
              <Icone path={mdiAlertOutline} size={13} /> {pend.length} pendência{pend.length > 1 ? 's' : ''} aberta{pend.length > 1 ? 's' : ''}
            </Selo>
          ) : (
            <Selo familia="atencao" ponto={false} title={pend.map(p => `${p.setor || p.grupo}: ${p.titulo}`).join('\n')}>
              <Icone path={mdiAlertOutline} size={13} /> {pend.length} pendência{pend.length > 1 ? 's' : ''} aberta{pend.length > 1 ? 's' : ''}
            </Selo>
          )
        )}

        {/* frete por conta do cliente (FOB): pedido do usuário em 15/10/2026, para ficar claro em toda tela que a OP não passa por cotação */}
        {op.frete_responsavel === 'FOB' && (
          <Selo familia="atencao" ponto={false} title="O cliente paga o frete (FOB): esta OP não vai para cotação; depois de embalada segue para a liberação comercial e o faturamento.">
            <Icone path={mdiTruckOutline} size={13} /> Frete por conta do cliente (FOB)
          </Selo>
        )}
        {onAbrirFrete ? fretesDoAtalho.map(f => (
          <Selo key={f.id} familia="info" ponto={false} onClick={() => onAbrirFrete(String(f.id))} title={`Abrir na Logística: ${f.titulo || 'pedido de frete'}`}>
            <Icone path={mdiTruckOutline} size={13} /> Frete: {f.status || 'em andamento'}
          </Selo>
        )) : frete && <span className="acn-oea-chip"><Icone path={mdiTruckOutline} size={13} /> Frete: {frete.status || 'em andamento'}</span>}
        {nf && (op.numero_nf ? numerosDaNota(op.numero_nf, 'nfe') : [String(nf)]).map(numero => (
          <span key={'nfe' + numero} className="acn-oea-chip"><Icone path={mdiReceiptTextOutline} size={13} /> <NumeroComPdf texto={'NF ' + numero} pdf={pdfDaNota(op, { tipo: 'nfe', numero }, pdfs.linhas)} /></span>
        ))}
        {op.numero_nf_servico && (
          <span className="acn-oea-chip"><Icone path={mdiReceiptTextOutline} size={13} /> <NumeroComPdf texto={'NFS-e ' + op.numero_nf_servico} pdf={pdfDaNota(op, { tipo: 'nfse', numero: String(op.numero_nf_servico).trim() }, pdfs.linhas)} /></span>
        )}
        {et.concluida && op.data_entrega && <span className="acn-oea-chip"><Icone path={mdiPackageVariantClosed} size={13} /> Entregue em {textoData(op.data_entrega)}</span>}
      </div>
    </div>
  );
}

/** A versão de uma linha de tabela (coluna "Onde está" da lista de OPs em aberto, Etapa 6.2):
 *  setor, há quantos dias e quantas pendências seguram a OP. Sem cor de alerta por tempo —
 *  decisão do usuário em 29/09/2026. `pendencias` são só as de fabricação/compra que ainda
 *  não fecharam as três etapas (índice de OpPendencias); o Dossiê conta mais tipos. */
/** 26/11/2026 (pendências não lidas): `pendenciasNaoLidas` = nomes do que o banco recusou ler. Sem número de pendências na célula não quer dizer "nenhuma": com a leitura recusada ela diz, em vermelho, que não leu. */
export function OndeEstaCelula({ op, desde = null, pendencias = [], pendenciasNaoLidas = [] }: { op?: Livre; desde?: Livre | null; pendencias?: Livre; pendenciasNaoLidas?: Livre }) {
  if (!op) return null;
  const et = etapaDaOp(op.status_geral, op);
  const dias = desde ? diasDesde(desde.data) : null;
  const aprox = desde?.fonte === 'marco';
  return (
    <div className="acn-oea-cel" data-oea-cel={et.retrabalho ? 'retrabalho' : 'andamento'}>
      <SeloPausa op={op} />
      <div className="acn-oea-cel-setor" title={et.estado}><Icone path={mdiMapMarkerOutline} size={13} /> {et.setor || et.label}</div>
      {desde ? (
        <div className="acn-oea-cel-quando"
          title={aprox
            ? `Data aproximada: é a do último marco registrado (${desde.marco}). Esta OP não tem o registro de quando entrou nesta etapa.`
            : 'Data em que a OP entrou nesta etapa.'}>
          <Icone path={mdiTimerOutline} size={12} /> {aprox ? '≈ ' : ''}{textoDias(dias)}
          <span className="acn-oea-fraco"> · {textoData(desde.data)}</span>
        </div>
      ) : (
        <div className="acn-oea-cel-quando acn-oea-fraco" title="Nenhuma data registrada para esta OP."><Icone path={mdiTimerOutline} size={12} /> sem registro</div>
      )}
      {pendenciasNaoLidas.length > 0 && (
        <div className="acn-oea-cel-pend" data-nao-lidas="1"
          title={`Não foi possível ler as pendências agora (não li: ${pendenciasNaoLidas.join(', ')}). Isso não quer dizer que não existam.`}>
          <Icone path={mdiAlertOutline} size={12} /> pend.: não lidas
        </div>
      )}
      {pendencias.length > 0 && (
        <div className="acn-oea-cel-pend"
          title={pendencias.map((p: Livre) => `${p.setor || 'Setor'}: ${p.titulo}`).join('\n')}>
          <Icone path={mdiAlertOutline} size={12} /> {pendencias.length} pend.
        </div>
      )}
    </div>
  );
}

/** Versão que busca os próprios dados: para o detalhe da OP, que pode receber uma linha
 *  parcial de uma lista (sem as datas dos marcos) — por isso relê a OP inteira. */
export function OndeEstaAgoraAuto({ op, onAbrirDossie = null, onAbrirFrete = null }: { op: Opl; onAbrirDossie?: (() => void) | null; onAbrirFrete?: ((id: string) => void) | null }) {
  const [dados, setDados] = useState<Livre | null>(null);
  useEffect(() => {
    if (!op?.id) return;
    let vivo = true;
    (async () => {
      // 12e80 (25/11/2026): o que o banco recusar ler vai na lista `falhas` e a faixa avisa, em vez de mostrar "sem pendência" e "sem registro"
      const falhas: string[] = [];
      try {
        const [completa, vinculos, logs] = await Promise.all([
          supabase.from('oples').select('*').eq('id', op.id).maybeSingle().then(r => { if (r.error) falhas.push('dados da OP'); return r.data; }),
          vinculosDaOp(op, falhas),
          linhaDoTempo(op, falhas),
        ]);
        if (vivo) setDados({ op: completa || op, vinculos, logs, falhas: [...new Set(falhas)] });
      } catch {
        if (vivo) setDados({ op, vinculos: [], logs: [], falhas: ['pendências', 'fretes', 'histórico'] });
      }
    })();
    return () => { vivo = false; };
  }, [op?.id, op?.status_geral]);
  // enquanto carrega, mostra o que já dá para saber só pelo status (sem "desde quando")
  if (!dados) return <OndeEstaAgora op={op} carregando />;
  return <OndeEstaAgora op={dados.op} vinculos={dados.vinculos} logs={dados.logs} falhas={dados.falhas} onAbrirDossie={onAbrirDossie} onAbrirFrete={onAbrirFrete} />;
}
