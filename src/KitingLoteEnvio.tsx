// ─────────────────────────────────────────────────────────────────────────────
// KitingLoteEnvio — kiting 100% do lote inteiro de Venda para Envio
//
// Uma tela só com todas as unidades do lote e, em cada uma, uma linha por
// produto vendido (produto + serial ACN), no mesmo formato da embalagem
// (oples.seriais_itens). Dá para colar do Excel ("produto<TAB>serial", uma linha
// por produto): preenche a partir da linha clicada e segue para as próximas
// unidades. Confirmar dá Kit OK em todas de uma vez; a embalagem continua sendo
// por unidade e já abre com estes seriais.
// ─────────────────────────────────────────────────────────────────────────────
import React, { useState, useEffect, useRef } from 'react';
import { aoEnterNoCampo, focarPrimeiroSerial } from './LeitorDeSerial';   // Onda 1, 14/12/2026
import { seriaisRepetidos, estaRepetido } from './AlmoxFila';
import './almoxfila.css';
import { Botao } from './Interface';
import Icone from './Icone';
import { mdiPackageVariantClosed, mdiCheckCircleOutline } from '@mdi/js';
import { linhasDeSerial, type ModeloSerial } from './SerialDosItens';
import type { Livre } from './LivreTipos';

type Linha = { opId: string; opl: string; produto: string; serial: string; fixo?: boolean };

// Lista de seriais pronta (27/10/2026): a unidade sem serial gravado ganha uma linha por item vendido com a marca "Tem serial" do Cadastro de itens (o Conjunto Elétrico não),
// com o produto já escrito; só o serial é digitado. Sem item marcado, ou com serial já gravado, segue como sempre foi.
const linhasIniciais = (ops: Livre[], modelos: Record<string, ModeloSerial[]> = {}): Linha[] => ops.flatMap(o => {
  const ja = Array.isArray(o.seriais_itens) ? o.seriais_itens : [];
  const modelo = modelos[String(o.id)] || [];
  if (!ja.length && modelo.length) {
    const n = Math.max(1, Math.floor(Number(o.quantidade)) || 1);
    return linhasDeSerial(modelo, n, n, {}, []).map(l => ({ opId: String(o.id), opl: o.opl, produto: l.produto, serial: '', fixo: true }));
  }
  const qtd = Math.max(1, Number(o.quantidade) || 1, ja.length);
  return Array.from({ length: qtd }, (_, i) => ({ opId: String(o.id), opl: o.opl, produto: ja[i]?.produto || '', serial: ja[i]?.serial || '' }));
});

export function ModalKitingLoteEnvio({ base, ops, modelos, onClose, onConfirmar }: {
  base: string; ops: Livre[]; modelos?: Record<string, ModeloSerial[]>; onClose: () => void;
  onConfirmar: (porOp: Record<string, { produto: string; serial: string }[]>) => Promise<void>;
}) {
  const [linhas, setLinhas] = useState<Linha[]>(() => linhasIniciais(ops, modelos));
  const [produtoPadrao, setProdutoPadrao] = useState('');
  const [salvando, setSalvando] = useState(false);
  const set = (i: number, k: 'produto' | 'serial', v: string) => setLinhas(ls => ls.map((l, j) => j === i ? { ...l, [k]: v } : l));
  const colar = (i: number, e: React.ClipboardEvent<HTMLInputElement>) => {
    const txt = e.clipboardData?.getData('text') || '';
    if (!txt.includes('\n') && !txt.includes('\t')) return;
    e.preventDefault();
    const coladas = txt.split(/\r?\n/).map((l: string) => l.trim()).filter(Boolean).map((l: string) => {
      const c = l.split('\t');
      return c.length > 1 ? { produto: c[0].trim(), serial: c.slice(1).join(' ').trim() } : { produto: '', serial: c[0].trim() };
    });
    setLinhas(ls => ls.map((l, j) => {
      const c = coladas[j - i];
      return j >= i && c ? { ...l, produto: l.fixo ? l.produto : (c.produto || l.produto), serial: c.serial } : l;
    }));
  };
  const aplicarProdutoPadrao = () => {
    if (!produtoPadrao.trim()) return;
    setLinhas(ls => ls.map(l => l.fixo || l.produto.trim() ? l : { ...l, produto: produtoPadrao.trim() }));
  };
  const completas = linhas.filter(l => l.produto.trim() && l.serial.trim()).length;
  // Onda 1, item 1.8: leitor de código de barras (Enter passa ao próximo serial) e aviso de repetido na hora
  const repetidos = seriaisRepetidos(linhas.map(l => l.serial));
  const janela = useRef<HTMLDivElement>(null);
  useEffect(() => { focarPrimeiroSerial(janela.current); }, []);
  const confirmar = async () => {
    const faltando = linhas.filter(l => !l.produto.trim() || !l.serial.trim());
    if (faltando.length) { alert(`Faltam produto ou serial em ${faltando.length} linha(s). Preencha todas para dar o kit 100% do lote.`); return; }
    const seriais = linhas.map(l => l.serial.trim().toUpperCase());
    const repetido = seriais.find((s, i) => seriais.indexOf(s) !== i);
    if (repetido) { alert(`O serial ${repetido} aparece mais de uma vez.`); return; }
    const porOp: Record<string, { produto: string; serial: string }[]> = {};
    linhas.forEach(l => { (porOp[l.opId] ||= []).push({ produto: l.produto.trim(), serial: l.serial.trim() }); });
    setSalvando(true);
    await onConfirmar(porOp);
    setSalvando(false);
  };
  let ultimaOp = '';
  // 12e53 (09/10/2026): só aparência — a janela passou para o molde do guia (cabeçalho, corpo que rola e rodapé); o campo vazio ganha o contorno
  // vermelho por classe (antes a cor era escolhida dentro do JSX). Colar do Excel, a conta de preenchidas e as duas conferências não mudaram.
  return (
    <div className="modal-overlay">
      <div ref={janela} className="modal-box acn-modal-cadastro acn-klt-jan" role="dialog" aria-label={`Kiting 100% em lote ${base}`}>
        <div className="acn-modal-cab">
          <span className="modal-title"><Icone path={mdiPackageVariantClosed} size={18} />Kiting 100% em lote — {base}</span>
        </div>
        <div className="acn-modal-corpo acn-klt-corpo">
          <div className="acn-ajuda">
            {linhas.length > 0 && linhas.every(l => l.fixo)
              ? 'Venda para Envio: a lista vem pronta do que foi vendido (só os itens com número de série); digite o serial ACN de cada linha. Pode colar do Excel só a coluna do serial.'
              : 'Venda para Envio: informe o serial ACN de cada produto de cada unidade. Pode colar do Excel (produto e serial em colunas, uma linha por produto).'} Confirmar dá Kit OK nas {ops.length} unidades; a embalagem continua por unidade e já abre com estes seriais.
          </div>
          <div className="acn-klt-barra">
            {!linhas.every(l => l.fixo) && (<>
            <input className="acn-input acn-klt-padrao" placeholder="Produto padrão (preenche as linhas sem produto)"
              value={produtoPadrao} onChange={e => setProdutoPadrao(e.target.value)} aria-label="Produto padrão" />
            <Botao onClick={aplicarProdutoPadrao}>Aplicar</Botao>
            </>)}
            <span className={'acn-klt-cont ' + (completas === linhas.length ? 'ok' : 'falta')}>
              {completas}/{linhas.length} preenchidas
            </span>
          </div>
          <div className="acn-klt-tabela">
            <table className="acn-tabela acn-compacta">
              <thead>
                <tr>
                  <th>Unidade</th>
                  <th>Produto</th>
                  <th>Serial ACN</th>
                </tr>
              </thead>
              <tbody>
                {linhas.map((l, i) => {
                  const novaOp = l.opl !== ultimaOp;
                  ultimaOp = l.opl;
                  return (
                    <tr key={i} className={novaOp ? 'nova' : ''}>
                      <td className={'acn-klt-op' + (novaOp ? ' nova' : '')}>
                        {novaOp ? l.opl : '↳'}
                      </td>
                      <td>
                        <input className={'acn-input acn-klt-campo' + (l.produto.trim() ? '' : ' vazio') + (l.fixo ? ' acn-alm-produto-fixo' : '')} readOnly={!!l.fixo} tabIndex={l.fixo ? -1 : undefined} value={l.produto} onChange={e => set(i, 'produto', e.target.value)} onPaste={e => colar(i, e)}
                          aria-label={`Produto ${l.opl} linha ${i + 1}`} />
                      </td>
                      <td>
                        <input className={'acn-input acn-klt-campo acn-klt-serial' + (l.serial.trim() ? '' : ' vazio')} value={l.serial} onChange={e => set(i, 'serial', e.target.value)} onPaste={e => colar(i, e)}
                          data-enter="serial" onKeyDown={aoEnterNoCampo} aria-label={`Serial ${l.opl} linha ${i + 1}`} />
                        {estaRepetido(l.serial, repetidos) && <span className="acn-serial-repetido">serial repetido</span>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
        <div className="acn-modal-rodape">
          <Botao variante="primario" className="acn-klt-ok" icone={salvando ? undefined : mdiCheckCircleOutline} disabled={salvando} onClick={confirmar}>
            {salvando ? 'Aplicando...' : `Kit 100% nas ${ops.length} unidades`}
          </Botao>
          <Botao disabled={salvando} onClick={onClose}>Cancelar</Botao>
        </div>
      </div>
    </div>
  );
}
