// As janelas dos ITENS da ata ou do contrato (L3a, 30/11/2026, PLANO_LICITACOES_CONTRATOS.md): um item (cadastrar, corrigir, retirar da lista) e uma lista inteira colada da planilha do edital.
// Gravar: só pela função do banco (`gravarItens`: tudo ou nada, confere a quantidade já empenhada, a trava de quem mexeu antes e o "Ver valores"). A janela só se fecha quando o banco confirmou.
import React, { useMemo, useRef, useState } from 'react';
import { mdiArrowDown, mdiClose, mdiContentSaveOutline, mdiPlaylistPlus } from '@mdi/js';
import { Botao, Faixa } from './Interface';
import Icone from './Icone';
import { CampoRotulado } from './CampoRotulado';
import { CampoMoeda } from './CampoMoeda';
import { useJanelaDialogo } from './JanelaDialogo';
import { confirmar, mostrarAviso } from './Feedback';
import { gravarItens } from './ContratosItensDados';
import { nomeDoInstrumento, type Instrumento } from './ContratosAtas';
import {
  FORM_ITEM_VAZIO, LIMITE_DE_ITENS_POR_ENVIO, UNIDADES_COMUNS, erroDoItem, formDoItem, formDoItemMudou, lerLinhasColadas, payloadDaColagem, payloadDoItem, qtdBR,
  type FormItem, type ItemDoInstrumento,
} from './ContratosItens';
import './contratos.css';

/** O item do edital: cadastrar um novo ou corrigir um que já existe (a quantidade registrada não desce abaixo do que já foi empenhado; o item que algum empenho vivo usa não sai da lista). */
export function ModalDoItem({ instrumento, item, empenhada, dosAditivos, verValores, aoSalvar, aoReler, aoFechar }: {
  instrumento: Instrumento;
  /** Sem ele, cadastra um item novo; com ele, corrige. */
  item: ItemDoInstrumento | null;
  /** O que já foi empenhado do item (sem a adesão): a quantidade registrada não pode ficar abaixo disso. */
  empenhada: number;
  /** L4a: a frase "edital 10 · aditivos +5" quando algum aditivo de quantidade ativo mexeu no item (a quantidade registrada JÁ inclui o aditivo: quem corrige à mão precisa saber). */
  dosAditivos?: string;
  verValores: boolean;
  /** O banco confirmou: quem chama relê a página e fecha a janela. */
  aoSalvar: () => void;
  /** Outra pessoa mexeu: quem chama fecha a janela e relê a página. */
  aoReler: () => void;
  aoFechar: () => void;
}) {
  const editando = !!item;
  const inicial = useRef<FormItem>(item ? formDoItem(item) : FORM_ITEM_VAZIO);
  const [form, setForm] = useState<FormItem>(inicial.current);
  const [erro, setErro] = useState('');
  const [precisaReler, setPrecisaReler] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const emAcao = useRef(false);   // o clique duplo não grava duas vezes
  const caixaRef = useRef<HTMLDivElement>(null);
  const set = <K extends keyof FormItem>(k: K, v: FormItem[K]) => setForm(f => ({ ...f, [k]: v }));

  useJanelaDialogo(caixaRef, { aoPedirFechar: async () => {
    if (formDoItemMudou(form, inicial.current) && !await confirmar('O que foi digitado ainda não foi gravado e se perde.\nFechar mesmo assim?')) return;
    aoFechar();
  } });

  const salvar = async () => {
    const falta = erroDoItem(form, empenhada);
    if (falta) { setErro(falta); return; }
    if (emAcao.current) return;
    emAcao.current = true; setSalvando(true); setErro(''); setPrecisaReler(false);
    try {
      const r = await gravarItens(instrumento.id, [payloadDoItem(form, verValores, item ? { id: item.id, atualizado_em: item.atualizado_em } : undefined)]);
      if (!r.ok) { setErro(r.erro || 'O banco não confirmou a gravação.'); setPrecisaReler(!!r.reler); return; }
      mostrarAviso(r.semMudanca ? 'Nada mudou neste item.' : editando ? 'Item corrigido.' : 'Item adicionado à lista.', 'ok');
      aoSalvar();
    } finally { emAcao.current = false; setSalvando(false); }
  };

  const titulo = editando ? `Item ${item!.numero || item!.ordem}` : 'Adicionar item';
  return (
    <div className="modal-overlay acn-vn acn-lic-overlay acn-ct-ov">
      <div ref={caixaRef} className="modal-box acn-modal-cadastro acn-lic-jan acn-ct-form" role="dialog" aria-modal="true" aria-label={titulo} tabIndex={-1}>
        <div className="acn-modal-cab">
          <span className="modal-title"><Icone path={mdiPlaylistPlus} size={18} />{titulo}</span>
          <Botao variante="discreto" pequeno icone={mdiClose} title="Fechar" aria-label="Fechar" onClick={aoFechar} />
        </div>

        <div className="acn-modal-corpo acn-form-cheio">
          <p className="acn-ajuda acn-ct-origem">Da <strong>{nomeDoInstrumento(instrumento)}</strong>. O número é o do item no edital (pode ter letra, como 2-A).</p>
          {erro && <Faixa tom="erro" acao={precisaReler ? <Botao pequeno onClick={aoReler}>Fechar e ler de novo</Botao> : undefined}>{erro}</Faixa>}

          <div className="acn-grade-2 acn-ct-grade">
            <CampoRotulado rotulo="Nº do item">{id => <input id={id} className="acn-input acn-lic-cheio" value={form.numero} onChange={e => set('numero', e.target.value)} placeholder="Ex.: 1" autoComplete="off" />}</CampoRotulado>
            <CampoRotulado rotulo="Unidade">{id => (
              <>
                <input id={id} className="acn-input acn-lic-cheio" list="acn-ct-unidades" value={form.unidade} onChange={e => set('unidade', e.target.value)} autoComplete="off" />
                <datalist id="acn-ct-unidades">{UNIDADES_COMUNS.map(u => <option key={u} value={u} />)}</datalist>
              </>
            )}</CampoRotulado>
            <CampoRotulado rotulo="Quantidade registrada *" dica={<span className="acn-ajuda">Use a vírgula para as casas (2,5). Até 3 casas.{dosAditivos ? ` Esta quantidade já inclui os aditivos (${dosAditivos}): para acrescentar ou suprimir por aditivo, use a aba Histórico.` : ''}</span>}>{id => (
              <input id={id} inputMode="decimal" className="acn-input acn-lic-cheio" value={form.quantidade} onChange={e => set('quantidade', e.target.value.replace(/[^\d.,]/g, ''))} placeholder="Ex.: 1.250" autoComplete="off" />
            )}</CampoRotulado>
            {verValores && (
              <CampoRotulado rotulo="Valor unitário (R$)" dica={<span className="acn-ajuda">O empenho guarda uma cópia deste preço na hora em que é lançado.</span>}>{id => <CampoMoeda id={id} className="acn-input acn-lic-cheio" casas={4} value={form.valor_unitario} onChange={reais => set('valor_unitario', reais)} />}</CampoRotulado>
            )}
          </div>
          <CampoRotulado rotulo="Descrição *">{id => <textarea id={id} className="acn-input acn-lic-cheio" rows={3} value={form.descricao} onChange={e => set('descricao', e.target.value)} />}</CampoRotulado>
          <CampoRotulado rotulo="Observação">{id => <textarea id={id} className="acn-input acn-lic-cheio" rows={2} value={form.observacao} onChange={e => set('observacao', e.target.value)} />}</CampoRotulado>
          {editando && (
            <CampoRotulado rotulo="Situação" dica={<span className="acn-ajuda">Nada se apaga: o item retirado some da lista e das contas e não aceita empenho novo. Só sai o item que nenhum empenho ativo usa.</span>}>{id => (
              <select id={id} className="acn-input acn-lic-cheio" value={form.situacao} onChange={e => set('situacao', e.target.value === 'retirado' ? 'retirado' : 'ativo')}>
                <option value="ativo">Na lista</option>
                <option value="retirado">Retirado da lista</option>
              </select>
            )}</CampoRotulado>
          )}
        </div>

        <div className="acn-modal-rodape">
          <Botao data-acn-salvar variante="primario" icone={mdiContentSaveOutline} onClick={salvar} disabled={salvando}>{salvando ? 'Salvando...' : editando ? 'Salvar alterações' : 'Adicionar item'}</Botao>
          <Botao onClick={aoFechar}>Cancelar</Botao>
        </div>
      </div>
    </div>
  );
}

const PRIMEIRAS_LINHAS_DA_PREVIA = 200;

/**
 * A janela pode abrir já com linhas (01/12/2026, "Puxar da formação de preço"): `frase` diz de onde elas vieram, `aviso` (opcional) é um cuidado em âmbar e `texto` são as linhas,
 * que a pessoa corrige à vontade antes de adicionar. A conferência é a mesma da colagem: item repetido, quantidade que não é número, tudo linha por linha.
 */
export type ColagemInicial = { titulo: string; frase: string; texto: string; aviso?: string };

/** A lista de itens colada da planilha do edital (ou puxada da formação de preço): confere linha por linha antes de gravar (as linhas com problema ficam de fora e dizem o porquê). */
export function ModalColarItens({ instrumento, existentes, verValores, inicial, aoSalvar, aoFechar }: {
  instrumento: Instrumento;
  existentes: ItemDoInstrumento[];
  verValores: boolean;
  inicial?: ColagemInicial;
  aoSalvar: () => void;
  aoFechar: () => void;
}) {
  const titulo = inicial?.titulo ?? 'Colar lista de itens';
  const [texto, setTexto] = useState(inicial?.texto ?? '');
  const [erro, setErro] = useState('');
  const [salvando, setSalvando] = useState(false);
  const emAcao = useRef(false);
  const caixaRef = useRef<HTMLDivElement>(null);
  const leitura = useMemo(() => lerLinhasColadas(texto, existentes), [texto, existentes]);
  const boas = leitura.linhas.filter(l => !l.erro).length;
  const ruins = leitura.linhas.length - boas;
  const demais = boas > LIMITE_DE_ITENS_POR_ENVIO;

  useJanelaDialogo(caixaRef, { aoPedirFechar: async () => {
    // a lista que veio da formação e não foi mexida não é trabalho da pessoa: fechar sem perguntar (é só ler de novo); a que ela digitou ou corrigiu pergunta
    if (texto.trim() && texto !== (inicial?.texto ?? '') && !await confirmar(`A lista ${inicial ? 'editada' : 'colada'} ainda não foi gravada e se perde.\nFechar mesmo assim?`)) return;
    aoFechar();
  } });

  const salvar = async () => {
    if (!boas) { setErro('Não há nenhuma linha boa para adicionar.'); return; }
    if (demais) { setErro(`Itens demais de uma vez: grave no máximo ${LIMITE_DE_ITENS_POR_ENVIO} por vez.`); return; }
    if (emAcao.current) return;
    emAcao.current = true; setSalvando(true); setErro('');
    try {
      const r = await gravarItens(instrumento.id, payloadDaColagem(leitura.linhas, verValores));
      if (!r.ok) { setErro(r.erro || 'O banco não confirmou a gravação.'); return; }
      mostrarAviso(`${r.novos ?? boas} ${(r.novos ?? boas) === 1 ? 'item adicionado' : 'itens adicionados'} à lista.`, 'ok');
      aoSalvar();
    } finally { emAcao.current = false; setSalvando(false); }
  };

  return (
    <div className="modal-overlay acn-vn acn-lic-overlay acn-ct-ov">
      <div ref={caixaRef} className="modal-box acn-modal-cadastro acn-lic-jan acn-ct-form acn-ct-form-larga" role="dialog" aria-modal="true" aria-label={titulo} tabIndex={-1}>
        <div className="acn-modal-cab">
          <span className="modal-title"><Icone path={inicial ? mdiArrowDown : mdiPlaylistPlus} size={18} />{titulo}</span>
          <Botao variante="discreto" pequeno icone={mdiClose} title="Fechar" aria-label="Fechar" onClick={aoFechar} />
        </div>

        <div className="acn-modal-corpo acn-form-cheio">
          {inicial ? (
            <p className="acn-ajuda acn-ct-origem" data-teste="origem-da-lista">
              {inicial.frase} Corrija o que for preciso no texto abaixo antes de adicionar. As colunas vão sempre nesta ordem:{' '}
              <strong>Nº do item · Descrição · Unidade · Quantidade{verValores ? ' · Valor unitário (opcional)' : ''}</strong>.
              Para a {nomeDoInstrumento(instrumento)}.
            </p>
          ) : (
            <p className="acn-ajuda acn-ct-origem">
              Copie as linhas da planilha do edital (uma linha por item) e cole abaixo. As colunas vão sempre nesta ordem:{' '}
              <strong>Nº do item · Descrição · Unidade · Quantidade{verValores ? ' · Valor unitário (opcional)' : ''}</strong>. Uma primeira linha de títulos é pulada sozinha.
              Para a {nomeDoInstrumento(instrumento)}.
            </p>
          )}
          {inicial?.aviso && <Faixa tom="atencao">{inicial.aviso}</Faixa>}
          {erro && <Faixa tom="erro">{erro}</Faixa>}
          <CampoRotulado rotulo={inicial ? 'Itens da formação' : 'Linhas coladas'}>{id => (
            <textarea id={id} className="acn-input acn-lic-cheio acn-ct-colar" rows={7} value={texto} onChange={e => { setTexto(e.target.value); setErro(''); }}
              placeholder={'1\tCarreta reboque para UTV\tun\t10\t12.500,00\n2\tKit de peças\tcj\t5\t800,00'} spellCheck={false} />
          )}</CampoRotulado>

          {leitura.linhas.length > 0 && (
            <>
              <p className="acn-ajuda" role="status">
                {boas} {boas === 1 ? 'linha pronta' : 'linhas prontas'}{ruins ? ` · ${ruins} com problema (ficam de fora)` : ''}{leitura.cabecalho ? ' · a linha de títulos foi pulada' : ''}
              </p>
              {demais && <Faixa tom="erro">São {boas} linhas boas e o máximo é {LIMITE_DE_ITENS_POR_ENVIO} por vez. Cole a lista em partes.</Faixa>}
              <div className="acn-rolagem">
                <table className="acn-tabela">
                  <thead><tr>
                    <th scope="col">Linha</th><th scope="col">Nº</th><th scope="col">Descrição</th><th scope="col">Un</th><th scope="col">Quantidade</th>{verValores && <th scope="col">Valor unit.</th>}<th scope="col">Conferência</th>
                  </tr></thead>
                  <tbody>
                    {leitura.linhas.slice(0, PRIMEIRAS_LINHAS_DA_PREVIA).map(l => (
                      <tr key={l.linha} className={l.erro ? 'acn-linha-alerta' : undefined}>
                        <td className="acn-num">{l.linha}</td><td>{l.numero || '—'}</td><td className="acn-ct-desc">{l.descricao || '—'}</td><td>{l.unidade}</td>
                        <td className="acn-num">{l.erro && !l.quantidade ? '—' : l.quantidade}</td>
                        {verValores && <td className="acn-num">{l.valor_unitario || '—'}</td>}
                        <td>{l.erro ? <span className="acn-txt-erro">{l.erro}</span> : 'Pronta'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {leitura.linhas.length > PRIMEIRAS_LINHAS_DA_PREVIA && <p className="acn-ajuda">Mostrando as primeiras {PRIMEIRAS_LINHAS_DA_PREVIA} de {leitura.linhas.length} linhas; todas são conferidas e gravadas.</p>}
            </>
          )}
        </div>

        <div className="acn-modal-rodape">
          <Botao data-acn-salvar variante="primario" icone={mdiContentSaveOutline} onClick={salvar} disabled={salvando || !boas || demais}>
            {salvando ? 'Salvando...' : boas ? `Adicionar ${qtdBR(boas)} ${boas === 1 ? 'item' : 'itens'}` : 'Adicionar itens'}
          </Botao>
          <Botao onClick={aoFechar}>Cancelar</Botao>
        </div>
      </div>
    </div>
  );
}
