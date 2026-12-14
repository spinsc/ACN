// ─────────────────────────────────────────────────────────────────────────────
// ChegadaDeItens — "Chegada de itens" da OC na Logística (pedido do usuário em 28/10/2026)
//
// Um desenvolvimento da Engenharia pode esperar UM item da OC (o rack de teto, que chega antes do resto). O recebimento da OC continua inteiro, como sempre (NF, conferência, pagamento, estoque);
// aqui a Logística só diz quantas unidades de cada item já chegaram. Na primeira unidade, o banco libera e avisa o desenvolvimento que espera aquele item (EsperaDeMaterial.ts, gatilho do banco).
// Quantidade 0 desfaz a marca. A OC virar "Recebido" vale como chegada de todos os itens, sem precisar marcar nada aqui.
// ─────────────────────────────────────────────────────────────────────────────
import React, { useEffect, useState } from 'react';
import Icone from './Icone';
import { bancoGeral as supabase } from './banco';
import { logChange } from './AuditSystem';
import { Botao, Faixa, Selo } from './Interface';
import { mostrarAviso } from './Feedback';
import { lerValorDigitado } from './LerValor';
import { itensDaOC, numeroDaOC, mesmoNome, marcarChegada, lerChegadasDe, lerDemandasQueEsperam, chegadaDoItem, entregaQueTrazOItem } from './EsperaDeMaterial';
import { dataCurta, entregasDoPedido } from './ComprasEntregas';
import { mdiPackageDown, mdiClose } from '@mdi/js';
import type { Livre } from './LivreTipos';
import type { ItemDaOC } from './EsperaDeMaterial';

const qtd = (n: unknown) => (n == null ? '' : Number(n).toLocaleString('pt-BR'));

export default function ModalChegadaDeItens({ pedido: pedidoRecebido, currentUser, onClose, onSalvo }: Livre) {
  const [estado, setEstado] = useState<Livre>({ carregando: true, pedido: pedidoRecebido, itens: [], chegadas: [], entregas: [], esperas: [], erro: '' });
  const [digitado, setDigitado] = useState<Record<string, string>>({});
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState('');

  useEffect(() => {
    let ativo = true;
    (async () => {
      const id = String(pedidoRecebido.id);
      // a lista da Logística traz só parte das colunas: a OC é lida inteira antes de marcar
      const { data: pedido, error } = await supabase.from('pcp_pedidos_compra').select('id,numero_pedido,numero_oc,descricao_material,fornecedor,status_compra,quantidade,quantidade_comprada,itens,vencedoras,vencedora_id,tem_divergencia,data_prevista_recebimento').eq('id', id).maybeSingle();
      const c = await lerChegadasDe([id]);
      const e = await lerDemandasQueEsperam([id]);
      const erroLeitura = error?.message || c.erro || e.erro || (pedido ? '' : 'a compra não foi encontrada');
      if (!ativo) return;
      const itens = pedido ? itensDaOC(pedido) : [];
      setEstado({ carregando: false, pedido: pedido || pedidoRecebido, itens, chegadas: c.chegadas, entregas: c.entregas, esperas: e.mapa.get(id) || [], erro: erroLeitura });
      setDigitado(Object.fromEntries(itens.map(it => { const ch = c.chegadas.find((x: Livre) => x.chave === it.chave && mesmoNome(x.nome, it.nome)); return [it.chave, ch ? String(ch.quantidade).replace('.', ',') : '']; })));
    })();
    return () => { ativo = false; };
  }, [pedidoRecebido?.id]);

  const guardado = (it: ItemDaOC) => { const ch = estado.chegadas.find((x: Livre) => x.chave === it.chave && mesmoNome(x.nome, it.nome)); return ch ? Number(ch.quantidade) : 0; };
  const lido = (it: ItemDaOC) => { const l = lerValorDigitado(digitado[it.chave] ?? ''); return l.vazio ? { valor: 0 } : l; };
  const invalido = estado.itens.some((it: ItemDaOC) => lido(it).invalido || (lido(it).valor ?? 0) < 0);
  const mudou = estado.itens.filter((it: ItemDaOC) => !lido(it).invalido && (lido(it).valor ?? 0) !== guardado(it));
  const recebida = estado.pedido?.status_compra === 'Recebido';
  // E4 (17/11/2026): o item que o fornecedor já entregou (entrega recebida) conta como chegado: não se digita de novo
  const pelaEntrega = (it: ItemDaOC) => chegadaDoItem(estado.pedido, [], it, estado.entregas).pelaEntrega;
  const entregaDe = (it: ItemDaOC) => entregaQueTrazOItem(estado.pedido, estado.entregas, it);
  const varias = entregasDoPedido(estado.pedido, estado.entregas).length > 1;

  const salvar = async () => {
    if (!mudou.length || invalido) return;
    setSalvando(true); setErro('');
    try {
      const falhas: string[] = [];
      for (const it of mudou) {
        const r = await marcarChegada({ pedido_id: estado.pedido.id, chave: it.chave, nome: it.nome, quantidade: lido(it).valor ?? 0, por: currentUser?.nome });
        if (r.erro) falhas.push(`${it.nome}: ${r.erro}`); else
          logChange({ module: 'logistica', entityType: 'compras_chegadas_itens', entityId: String(estado.pedido.id), changeType: 'UPDATE', oldRow: { item: it.nome, quantidade: guardado(it) }, newRow: { item: it.nome, quantidade: lido(it).valor ?? 0 }, user: currentUser });
      }
      if (falhas.length) { setErro(`Não foi possível gravar a chegada de: ${falhas.join('; ')}. O que não está nessa lista foi gravado.`); onSalvo?.(); return; }
      // o banco libera e avisa sozinho; aqui só se lê o resultado para dizer à pessoa o que a chegada destravou
      const depois = await lerDemandasQueEsperam([String(estado.pedido.id)]);
      const liberadas = (depois.mapa.get(String(estado.pedido.id)) || []).filter((x: Livre, i: number, a: Livre[]) => x.demanda.espera_material?.chegou_em && a.findIndex(y => y.demanda.id === x.demanda.id) === i);
      mostrarAviso(liberadas.length
        ? `Chegada registrada. A Engenharia foi avisada: ${liberadas.map((x: Livre) => x.demanda.titulo).join('; ')} já pode ser iniciado.`
        : 'Chegada registrada.', 'ok');
      onSalvo?.(); onClose();
    } finally { setSalvando(false); }
  };

  // quem espera cada item: tag na linha
  const esperaDe = (it: Livre) => estado.esperas.filter((x: Livre) => x.item.chave === it.chave && mesmoNome(x.item.nome, it.nome));

  return (
    <div className="modal-overlay" onClick={e => { if (e.target === e.currentTarget && !salvando) onClose(); }}>
      <div className={`modal-box acn-modal-cadastro${varias ? ' acn-chegada-jan' : ''}`} role="dialog" aria-label="Chegada de itens da compra" data-teste="chegada-itens">
        <div className="acn-modal-cab">
          <span className="modal-title"><Icone path={mdiPackageDown} size={16} /> Chegada de itens — {numeroDaOC(estado.pedido)}</span>
          <Botao variante="discreto" pequeno icone={mdiClose} aria-label="Fechar" onClick={onClose} disabled={salvando} />
        </div>
        <div className="acn-modal-corpo acn-form-cheio">
          <div className="acn-ajuda">{estado.pedido?.fornecedor || 'Fornecedor a definir'} · {estado.pedido?.descricao_material || ''}</div>
          <Faixa tom="info">
            Informe quantas unidades de cada item já chegaram, mesmo que o resto do pedido ainda não tenha vindo. Isso <strong>não</strong> recebe a OC (NF, conferência e estoque continuam no botão Receber);
            serve para liberar e avisar quem espera o item. Use 0 para desfazer.
          </Faixa>
          {recebida && <Faixa tom="info">Esta OC já está Recebida: todos os itens contam como chegados.</Faixa>}
          {estado.erro && <Faixa tom="erro">Não foi possível ler a compra ({estado.erro}). Nada foi alterado.</Faixa>}
          {estado.carregando ? <div className="acn-empty">Carregando…</div> : (
            <div className="acn-rolagem">
              <table className="acn-tabela acn-densa">
                <thead><tr><th>Item</th><th>Pedido</th>{varias && <th>Entrega do fornecedor</th>}<th>Chegou</th><th>Quem espera</th></tr></thead>
                <tbody>
                  {estado.itens.map((it: ItemDaOC) => {
                    const l = lido(it); const espera = esperaDe(it);
                    return (
                      <tr key={it.chave}>
                        <td>{it.nome}</td>
                        <td className="acn-num">{qtd(it.quantidade) || '—'}</td>
                        {varias && <td data-entrega-do-item>{(() => { const en = entregaDe(it); return en ? <>{en.fornecedor}<div className="acn-fraco">{en.situacao === 'recebida' ? `recebida ${dataCurta(en.data_recebimento_real || en.data_prevista)}` : `chega ${dataCurta(en.data_prevista)}`}</div></> : <span className="acn-fraco">—</span>; })()}</td>}
                        <td>
                          {pelaEntrega(it) && <div><Selo familia="ok" ponto={false}>Chegou (entrega de {pelaEntrega(it)})</Selo></div>}
                          <input className="acn-input acn-num acn-chegada-qtd" inputMode="decimal" aria-label={`Quantidade que chegou de ${it.nome}`} disabled={recebida || salvando || !!pelaEntrega(it)}
                            value={digitado[it.chave] ?? ''} placeholder="0" onChange={e => setDigitado(s => ({ ...s, [it.chave]: e.target.value }))} />
                          {l.invalido && <div className="acn-txt-erro">Número inválido</div>}
                          {!l.invalido && it.quantidade && (l.valor ?? 0) > it.quantidade && <div className="acn-ajuda">Mais do que o pedido ({qtd(it.quantidade)}).</div>}
                        </td>
                        <td>{espera.length ? espera.map((x: Livre) => <div key={x.demanda.id}><Selo familia="atencao" ponto={false}>Engenharia espera</Selo> <span className="acn-fraco">{x.demanda.titulo}{x.demanda.numero_opl ? ` · OP ${x.demanda.numero_opl}` : ''}</span></div>) : <span className="acn-fraco">—</span>}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
          {erro && <Faixa tom="erro">{erro}</Faixa>}
        </div>
        <div className="acn-modal-rodape">
          <Botao onClick={onClose} disabled={salvando}>Fechar</Botao>
          <Botao variante="primario" icone={mdiPackageDown} disabled={salvando || recebida || !mudou.length || invalido || !!estado.erro} onClick={salvar}>{salvando ? 'Gravando…' : 'Registrar chegada'}</Botao>
        </div>
      </div>
    </div>
  );
}
