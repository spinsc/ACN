// ─────────────────────────────────────────────────────────────────────────────
// PENDÊNCIAS DE FABRICAÇÃO E COMPRA — o que segura a OP e como ela se libera
//
// Regra definida pelo usuário em 21/09/2026:
//   • o Almoxarifado NÃO fecha "Kit 100%" com demanda de Chicotes ou Compras
//     em aberto — nesse caso ele usa "Liberar com pendência", que continua
//     funcionando como sempre. A SERRALHERIA saiu dessa trava em 17/11/2026
//     (pedido do usuário): ela só segura a conclusão da Produção;
//   • com kit liberado com pendência, o PCP libera a produção normalmente;
//   • a Produção NÃO conclui a sua etapa enquanto a pendência não fechar;
//   • e uma pendência só fecha em TRÊS etapas:
//        1. o setor responsável conclui a demanda;
//        2. o Almoxarifado confirma o recebimento do material;
//        3. o PCP libera aquela pendência para a produção.
//   • enquanto isso, um checklist discreto mostra o que falta, até 100%.
//
// O que está ligado à OP quem responde é OpVinculos.ts. Aqui só se decide o
// que segura, em que etapa está, e se desenha o checklist.
// ─────────────────────────────────────────────────────────────────────────────
//
// 23/12/2026 (PLANO_PCP 7.1 e 7.3): as REGRAS foram para OpPendenciasRegras.ts (puras, com teste) e a leitura e a gravação para OpPendenciasDados.ts; aqui ficou o desenho do checklist.
// Este arquivo reexporta tudo, então quem importava daqui (as telas do PCP, do Almoxarifado, da Produção, do dossiê…) não mudou.
// ─────────────────────────────────────────────────────────────────────────────
import React, { useState, useEffect, useRef } from 'react';
import { vinculosDaOp } from './OpVinculos';
import { confirmar, mostrarAviso } from './Feedback';
import { explicarErroDoBanco } from './ErroDoBanco';
import { Botao, Faixa, hojeISO } from './Interface';
import { esperandoQuem, previsaoDaPendencia, ROTULO_DO_RECEBI, ROTULO_DO_LIBERAR, type EtapasDaPendencia } from './PendenciaEspera';
import { seguraAOp, progressoPendencias, etapasDaPendencia, ehDesenvolvimentoDoPcp, frasePendenciasNaoLidas } from './OpPendenciasRegras';
import { marcarEtapa } from './OpPendenciasDados';
import Icone from './Icone';
import { mdiCheck, mdiCheckboxMarkedOutline, mdiCheckboxBlankOutline, mdiCheckCircleOutline } from '@mdi/js';
import type { UsuarioLogado } from './UsuarioLogado';
import type { Opl } from './OpTipo';
import type { Livre } from './LivreTipos';

export * from './OpPendenciasRegras';
export { carregarPendencias, indicePendencias, marcarEtapa, type PendenciaDoIndice, type ResultadoDaMarcacao } from './OpPendenciasDados';

/** O botão do próprio passo da pessoa está à mostra: o Almoxarifado vê "Confirmar: material recebido" quando o setor já concluiu e falta ele; o PCP vê "Liberar…" quando falta só ele. */
const temBotao = (modo: string, e: EtapasDaPendencia) =>
  (modo === 'almox' && e.setor && !e.recebido) || (modo === 'pcp' && e.setor && e.recebido && !e.liberado);

// ── Checklist discreto ───────────────────────────────────────────────────────
// 12e53 (09/10/2026): só aparência — a cor (âmbar enquanto falta, verde quando fecha) mora no design.css por [data-pnd]; a barra de andamento
// passou a ser um <progress> (antes era uma div com a largura escrita no código)
const Passo = ({ ok, texto, quem }: { ok: boolean; texto: React.ReactNode; quem?: Livre | null }) => (
  <span title={quem ? `${quem.por} · ${new Date(quem.em).toLocaleString('pt-BR')}` : undefined}
    className={'acn-pnd-passo' + (ok ? ' ok' : '')}>
    <Icone path={ok ? mdiCheckboxMarkedOutline : mdiCheckboxBlankOutline} size={13} /> {texto}
  </span>
);

/**
 * modo: 'almox'  → botão de confirmar recebimento
 *       'pcp'    → botão de liberar a pendência
 *       'ver'    → só leitura (Produção, dossiê, detalhe da OP)
 */
export function ChecklistPendencias({ op, vinculos, modo = 'ver', currentUser, onMudou, compacto = false }: { op?: Opl; vinculos?: Livre[]; modo?: string; currentUser: UsuarioLogado; onMudou?: (novo: Livre) => void; compacto?: boolean }) {
  const [reg, setReg] = useState(op?.pendencias_kit || {});
  const [salvando, setSalvando] = useState(null);
  const ocupado = useRef(false);   // 12e80: dois cliques no mesmo instante gravavam duas vezes (o botão só desliga depois do desenho)
  useEffect(() => { setReg(op?.pendencias_kit || {}); }, [op?.id, op?.pendencias_kit]);

  const opAtual = { ...op, pendencias_kit: reg } as Opl;
  const todas = (vinculos || []).filter(seguraAOp);
  if (!todas.length) return null;
  const { pct } = progressoPendencias(todas, opAtual);

  const agir = async (v: Livre, etapa: string) => {
    const pergunta = etapa === 'recebido'
      ? `Confirmar que o Almoxarifado recebeu "${v.titulo}"?`
      : `Liberar a pendência "${v.titulo}" para a produção?`;
    if (ocupado.current) return;
    ocupado.current = true;
    try {
      if (!await confirmar(pergunta)) return;
      setSalvando(v.id);
      const r = await marcarEtapa(opAtual, v, etapa as 'recebido' | 'liberado', currentUser);
      if (!r.ok) { mostrarAviso('Não foi possível registrar: ' + r.erro, 'erro'); return; }
      // PCP 0.6: a marca de quem chegou primeiro continua valendo; a segunda pessoa só descobre que já estava registrada
      if (r.jaMarcada) mostrarAviso(`Esta etapa já tinha sido registrada por ${r.por}. Nada mudou.`, 'atencao');
      else if (r.semHistorico) mostrarAviso('A etapa foi registrada, mas o histórico da OP não recebeu a linha desta etapa.', 'atencao');
      setReg(r.pendenciasKit); onMudou?.(r.pendenciasKit);
    } catch (e) {
      mostrarAviso('Não foi possível registrar: ' + explicarErroDoBanco(e), 'erro');
    } finally {
      ocupado.current = false;
      setSalvando(null);
    }
  };

  return (
    <div className={'acn-pnd' + (compacto ? ' compacto' : '')} data-pnd={pct === 100 ? 'ok' : 'aberto'}>
      <div className="acn-pnd-cab">
        <span className="acn-pnd-tit">
          {pct === 100 ? <><Icone path={mdiCheckCircleOutline} size={13} /> Pendências resolvidas</> : `Pendências de fabricação/compra — ${pct}%`}
        </span>
        <progress className="acn-pnd-prog" value={pct} max={100} aria-label="Andamento das pendências" />
      </div>
      {todas.map((v: Livre) => {
        const e = etapasDaPendencia(v, opAtual);
        const fechada = e.setor && e.recebido && e.liberado;
        return (
          <div key={v.id} className={'acn-pnd-linha' + (fechada ? ' fechada' : '')}>
            <span className="acn-pnd-nome">
              <span className="acn-pnd-setor">{v.setor || '—'}</span> · {v.titulo}
            </span>
            <Passo ok={e.setor}    texto="setor concluiu" />
            {!ehDesenvolvimentoDoPcp(v) && <Passo ok={e.recebido} texto="almox recebeu"  quem={e.quemRecebeu} />}
            <Passo ok={e.liberado} texto="PCP liberou"    quem={e.quemLiberou} />
            {modo === 'almox' && e.setor && !e.recebido && (
              <Botao pequeno variante="primario" icone={salvando === v.id ? undefined : mdiCheck} onClick={() => agir(v, 'recebido')} disabled={salvando === v.id}>
                {salvando === v.id ? '...' : ROTULO_DO_RECEBI}
              </Botao>
            )}
            {modo === 'pcp' && e.setor && e.recebido && !e.liberado && (
              <Botao pequeno variante="primario" icone={salvando === v.id ? undefined : mdiCheck} onClick={() => agir(v, 'liberado')} disabled={salvando === v.id}>
                {salvando === v.id ? '...' : ROTULO_DO_LIBERAR}
              </Botao>
            )}
            {/* 4.5 (23/12/2026): em TODA tela do checklist, de quem é a vez e, para a compra que não chegou, quando deve chegar; some quando a pessoa tem o botão do próprio passo */}
            {(() => {
              const vez = !temBotao(modo, e) ? esperandoQuem(v, e) : null;
              const prev = previsaoDaPendencia(v, e, hojeISO());
              if (!vez && !prev) return null;
              return (
                <span className="acn-pnd-espera" data-teste="pnd-espera" data-quem={vez?.quem}>
                  {vez?.texto}
                  {prev && <>{vez ? ' · ' : ''}<span className="acn-pnd-prev" data-teste="pnd-previsao" data-atrasada={prev.atrasada ? 'sim' : undefined} title={prev.detalhe || undefined}>{prev.texto}</span></>}
                </span>
              );
            })()}
          </div>
        );
      })}
    </div>
  );
}

/** Carrega os vínculos e desenha o checklist — para telas que não têm a lista. */
export function ChecklistPendenciasAuto({ op, modo = 'ver', currentUser, onMudou, compacto = false }: { op?: Opl; modo?: string; currentUser: UsuarioLogado; onMudou?: (novo: Livre) => void; compacto?: boolean }) {
  const [vinculos, setVinculos] = useState<Livre[] | null>(null);
  const [falhas, setFalhas] = useState<string[]>([]);   // 12e80: o que o banco recusou ler; leitura recusada não vale como "nenhuma pendência"
  const [tentativa, setTentativa] = useState(0);
  useEffect(() => {
    if (!op?.id) return;
    let vivo = true;
    const lista: string[] = [];
    vinculosDaOp(op, lista)
      .then(v => { if (vivo) { setVinculos(v); setFalhas([...new Set(lista)]); } })
      .catch(() => { if (vivo) { setVinculos([]); setFalhas(['pendências da OP']); } });
    return () => { vivo = false; };
  }, [op?.id, tentativa]);
  if (!vinculos) return null;
  return (
    <>
      {falhas.length > 0 && (
        <Faixa tom="erro" acao={<Botao pequeno onClick={() => { setVinculos(null); setTentativa(n => n + 1); }}>Tentar de novo</Botao>}>
          {frasePendenciasNaoLidas(falhas)}
        </Faixa>
      )}
      <ChecklistPendencias op={op} vinculos={vinculos} modo={modo} currentUser={currentUser}
        onMudou={onMudou} compacto={compacto} />
    </>
  );
}
