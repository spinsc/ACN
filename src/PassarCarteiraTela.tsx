// A janela "Passar cards e OPs" (Onda 7.3 do PLANO_COMERCIAL.md; D38 a D40). Escolhe de quem e para quem, marca o que vai (tudo marcado de partida) e confirma.
import React, { useEffect, useState } from 'react';
import { Botao, Faixa } from './Interface';
import { JanelaVn } from './VisualNovoJanela';
import './visual-novo-op.css';
import './visual-novo-comercial.css';
import { confirmar, mostrarAviso } from './Feedback';
import { lerCarteira, passarCarteira, type Carteira } from './PassarCarteiraDados';
import { cardsDaPessoa, opsDaPessoa, pessoasComCarteira, motivoQueNaoPassa, perguntaDaPassagem, oQueVai, foraDoQuadro, chaveDaPessoa, SEM_RESPONSAVEL } from './PassarCarteira';
import type { UsuarioLogado } from './UsuarioLogado';

export default function PassarCarteiraTela({ currentUser, onFechar, onFeito }: { currentUser: UsuarioLogado; onFechar: () => void; onFeito: () => void }) {
  const [carteira, setCarteira] = useState<Carteira | null>(null);
  const [erro, setErro] = useState('');
  const [de, setDe] = useState('');
  const [para, setPara] = useState('');
  const [fora, setFora] = useState<Set<string>>(new Set());   // o que a pessoa desmarcou (o resto vai)
  const [passando, setPassando] = useState(false);

  // reler limpa a lista velha (com o botão ligado ela gravaria de novo) e tira a origem que já não tem nada
  const carregar = () => {
    setErro(''); setCarteira(null);
    lerCarteira().then(r => {
      if (!r.carteira) { setErro(r.erro); return; }
      const lida = r.carteira;
      setCarteira(lida);
      setDe(d => pessoasComCarteira(lida.cards, lida.ops).some(p => p.chave === d) ? d : '');
    });
  };
  useEffect(carregar, []);

  const pessoas = carteira ? pessoasComCarteira(carteira.cards, carteira.ops) : [];
  const meusCards = carteira && de ? cardsDaPessoa(carteira.cards, de) : [];
  const minhasOps = carteira && de ? opsDaPessoa(carteira.ops, de) : [];
  const cards = meusCards.filter(c => !fora.has(c.id));
  const ops = minhasOps.filter(o => !fora.has(o.id));
  const nomeDe = pessoas.find(p => p.chave === de)?.nome || '';
  const destino = carteira?.destinos.find(d => d.id === para);
  const motivo = motivoQueNaoPassa({ de, para: destino?.nome || '', nCards: cards.length, nOps: ops.length });

  const marcar = (ids: string[], vai: boolean) => setFora(f => { const s = new Set(f); ids.forEach(id => vai ? s.delete(id) : s.add(id)); return s; });

  const passar = async () => {
    if (motivo || !destino || passando) return;
    if (!await confirmar(perguntaDaPassagem(nomeDe, destino.nome, cards.length, ops.length))) return;
    setPassando(true);
    try {
      const r = await passarCarteira({ de, nomeDe, para: destino, cards, ops, etapas: carteira!.etapas, usuario: currentUser });
      const linhas: string[] = [];
      if (r.cards || r.ops) linhas.push(`${oQueVai(r.cards, r.ops)} ${r.cards + r.ops === 1 ? 'passou' : 'passaram'} para ${destino.nome}.`);
      if (r.naoPassaram.length) linhas.push(`${r.erro ? 'Não passaram' : 'Ficaram como estavam (mudaram enquanto a janela estava aberta ou sem permissão)'}: ${r.naoPassaram.slice(0, 8).join(', ')}${r.naoPassaram.length > 8 ? ` e mais ${r.naoPassaram.length - 8}` : ''}.`);
      if (r.erro) linhas.unshift(r.erro);
      linhas.push(...r.avisos);
      mostrarAviso(linhas.join('\n') || 'Nada mudou.', r.erro || r.naoPassaram.length ? 'erro' : r.avisos.length ? 'atencao' : 'ok');
      if (r.cards || r.ops) onFeito();
      if (!r.erro && !r.naoPassaram.length) onFechar();
      else carregar();
    } finally { setPassando(false); }
  };

  const lista = (titulo: string, itens: { id: string; texto: string; detalhe: string }[]) => itens.length > 0 && (
    <div className="acn-carteira-bloco">
      <div className="acn-carteira-cab">
        <strong>{titulo} ({itens.filter(i => !fora.has(i.id)).length} de {itens.length})</strong>
        <span>
          <Botao pequeno variante="discreto" onClick={() => marcar(itens.map(i => i.id), true)}>Marcar todos</Botao>
          <Botao pequeno variante="discreto" onClick={() => marcar(itens.map(i => i.id), false)}>Nenhum</Botao>
        </span>
      </div>
      <div className="acn-carteira-lista">
        {itens.map(i => (
          <label key={i.id} className="acn-carteira-item">
            <input type="checkbox" checked={!fora.has(i.id)} onChange={e => marcar([i.id], e.target.checked)} />
            <span><strong>{i.texto}</strong>{i.detalhe && <span className="acn-ajuda"> {i.detalhe}</span>}</span>
          </label>
        ))}
      </div>
    </div>
  );

  return (
    <JanelaVn titulo="Passar cards e OPs para outra pessoa" teste="janela-carteira" tamanho="media" className="acn-jop-form acn-crm-carteira" onFechar={() => { if (!passando) onFechar(); }}
      rodape={<>
          <Botao variante="primario" disabled={!!motivo || passando} title={motivo} onClick={() => { void passar(); }}>
            {passando ? 'Passando…' : motivo ? 'Passar' : `Passar ${oQueVai(cards.length, ops.length)}`}
          </Botao>
          <Botao disabled={passando} onClick={onFechar}>Cancelar</Botao>
      </>}>
        {erro && <Faixa tom="erro" acao={<Botao pequeno onClick={carregar}>Tentar de novo</Botao>}>{erro}</Faixa>}
        {!carteira && !erro && <div className="acn-ajuda">Lendo os cards e as OPs…</div>}
        {carteira && (<>
          <div className="acn-carteira-pessoas">
            <div className="form-group">
              <label className="acn-label" htmlFor="carteira-de">De quem</label>
              <select id="carteira-de" className="acn-input" value={de} onChange={e => { setDe(e.target.value); setFora(new Set()); }}>
                <option value="">Escolha…</option>
                {pessoas.map(p => <option key={p.chave} value={p.chave}>{p.nome} — {oQueVai(p.cards, p.ops)}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="acn-label" htmlFor="carteira-para">Para quem</label>
              <select id="carteira-para" className="acn-input" value={para} onChange={e => setPara(e.target.value)}>
                <option value="">Escolha…</option>
                {carteira.destinos.filter(d => chaveDaPessoa(d.nome) !== de).map(d => <option key={d.id} value={d.id}>{d.nome}</option>)}
              </select>
            </div>
          </div>
          <div className="acn-ajuda">Vão os cards em aberto e as OPs ainda não entregues. O que foi ganho, perdido ou concluído fica com quem fez.{de === SEM_RESPONSAVEL ? ' OP sem responsável não entra.' : ''}</div>
          {lista('Cards em aberto', meusCards.map(c => ({ id: c.id, texto: c.titulo || 'Sem título', detalhe: [c.numero_pv ? `PV ${c.numero_pv}` : '', foraDoQuadro(c, carteira.etapas) ? '(não aparece no quadro)' : ''].filter(Boolean).join(' ') })))}
          {lista('OPs não entregues', minhasOps.map(o => ({ id: o.id, texto: o.opl, detalhe: [o.cliente_nome || '', o.status_geral || ''].filter(Boolean).join(' · ') })))}
          {de && !meusCards.length && !minhasOps.length && <div className="acn-ajuda">Não há o que passar.</div>}
        </>)}
    </JanelaVn>
  );
}
