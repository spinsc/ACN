// ─────────────────────────────────────────────────────────────────────────────
// ATENDIMENTO EM GARANTIA — a tela do relatório semanal (G6 do PLANO_GARANTIA.md, 20/10/2026)
// Dentro da aba Garantia do SAC, para a gerência e o Admin (decisão do usuário). Mostra e baixa em PDF o mesmo modelo de GarantiaRelatorio.ts.
// ─────────────────────────────────────────────────────────────────────────────
import React, { useState, useMemo } from 'react';
import Icone from './Icone';
import { mostrarAviso } from './Feedback';
import { Botao, hojeISO } from './Interface';
import { DadosVn, ParteVn } from './VisualNovo';
import { JanelaVn } from './VisualNovoJanela';
import './visual-novo-garantia.css';
import { montarRelatorio, semanaDe, somarDias } from './GarantiaRelatorio';
import { emitirRelatorioGarantia } from './GarantiaRelatorioPdf';
import { mdiChevronLeft, mdiChevronRight, mdiFilePdfBox } from '@mdi/js';
import type { Livre } from './LivreTipos';

export default function GarantiaRelatorioTela({ fichas, currentUser, onFechar }: Livre) {
  const hoje = hojeISO();
  const [dia, setDia] = useState(hoje);
  const [gerando, setGerando] = useState(false);
  const { inicio } = semanaDe(dia);
  const modelo = useMemo(() => montarRelatorio(fichas || [], dia, hoje, { emitidoPor: currentUser?.nome }), [fichas, dia, hoje, currentUser?.nome]);

  const baixar = async () => {
    if (gerando) return;
    setGerando(true);
    try { await emitirRelatorioGarantia(modelo); }
    // any-ok: erro capturado no catch, sem forma fixa (lido por .message)
    catch (e: any) { mostrarAviso(`Não foi possível gerar o PDF (${e?.message || e}).`, 'erro'); }
    finally { setGerando(false); }
  };

  return (
    <JanelaVn className="acn-garv-janela acn-garv-rel" titulo="Relatório semanal de garantia" onFechar={onFechar}
      rodape={<>
        <Botao variante="primario" icone={mdiFilePdfBox} disabled={gerando} onClick={baixar}>{gerando ? 'Gerando…' : 'Baixar PDF'}</Botao>
        <Botao onClick={onFechar}>Fechar</Botao>
      </>}>
          <div className="acn-garv-semana" data-acn-nao-suja="">
            <Botao pequeno icone={mdiChevronLeft} aria-label="Semana anterior" onClick={() => setDia(somarDias(inicio, -7))}>Semana anterior</Botao>
            <strong data-rel-periodo>{modelo.periodo}</strong>
            <Botao pequeno aria-label="Semana seguinte" onClick={() => setDia(somarDias(inicio, 7))}>Semana seguinte <Icone path={mdiChevronRight} size={16} /></Botao>
            <Botao pequeno disabled={semanaDe(hoje).inicio === inicio} onClick={() => setDia(hoje)}>Esta semana</Botao>
            <input type="date" className="acn-input acn-gar-rel-dia" aria-label="Escolher um dia da semana" value={dia} onChange={e => { if (e.target.value) setDia(e.target.value); }} />
          </div>
          {modelo.criterio.map((c: string, i: number) => <div key={i} className="acn-ajuda">{c}</div>)}

          <div data-rel-resumo><DadosVn dados={modelo.resumo.map(r => ({ rotulo: r.rotulo, valor: r.valor, tom: r.tom === 'atencao' ? 'atencao' : undefined }))} /></div>

          {modelo.secoes.map((s) => (
            <div key={s.id} data-rel-secao={s.id}><ParteVn titulo={s.titulo}>
              {s.info && <div className="acn-ajuda">{s.info}</div>}
              {s.body.length === 0 ? <div className="acn-ajuda">{s.vazio}</div> : (
                <div className="acn-rolagem">
                  <table className="acn-tabela acn-densa">
                    <thead><tr>{s.head.map((h: string, i: number) => <th key={i} className={(s.colunasDir || []).includes(i) ? 'acn-dir' : ''}>{h}</th>)}</tr></thead>
                    <tbody>
                      {s.body.map((linha: string[], i: number) => (
                        <tr key={i}>{linha.map((c, j) => <td key={j} className={(s.colunasDir || []).includes(j) ? 'acn-dir' : ''}>{c}</td>)}</tr>
                      ))}
                      {s.rodape && <tr className="acn-gar-rel-total">{s.rodape.map((c, j: number) => <td key={j} className={(s.colunasDir || []).includes(j) ? 'acn-dir' : ''}><strong>{c}</strong></td>)}</tr>}
                    </tbody>
                  </table>
                </div>
              )}
            </ParteVn></div>
          ))}
    </JanelaVn>
  );
}
