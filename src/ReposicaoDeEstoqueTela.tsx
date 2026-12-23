// A janela "Solicitar reposição de estoque" (plano do Almoxarifado, 6.7, nona parte, 23/12/2026): item + quantidade + motivo + vínculo opcional. Antes era uma função no fim de
// AlmoxarifadoTab.tsx; o desenho e o que a pessoa vê são os mesmos. A busca e a gravação moram em ReposicaoDeEstoqueDados.ts.
import { useRef, useState } from 'react';
import { mdiClose, mdiPackageVariantClosed, mdiSendOutline } from '@mdi/js';
import { buscarItensParaReposicao, solicitarReposicao, type ItemDaReposicao } from './ReposicaoDeEstoqueDados';
import { Botao } from './Interface';
import Icone from './Icone';
import { VinculoPicker } from './VinculoPicker';
import type { VinculoValue } from './VinculoPicker';
import type { UsuarioLogado } from './UsuarioLogado';

export function JanelaDeReposicao({ currentUser, onClose, onSaved }: { currentUser: UsuarioLogado; onClose: () => void; onSaved: () => void }) {
  const [q, setQ] = useState('');
  const [sugestoes, setSugestoes] = useState<ItemDaReposicao[]>([]);
  const [item, setItem] = useState<ItemDaReposicao | null>(null);
  const [buscando, setBuscando] = useState(false);
  const [erroBusca, setErroBusca] = useState('');
  const [quantidade, setQuantidade] = useState('');
  const [motivo, setMotivo] = useState('');
  const [vinculo, setVinculo] = useState<VinculoValue | null>(null);
  const [salvando, setSalvando] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const buscarItem = async (texto: string) => {
    if (!texto || texto.length < 2) { setSugestoes([]); return; }
    setBuscando(true);
    const r = await buscarItensParaReposicao(texto);
    // 7.50: busca que falha não pode dizer "Nada encontrado."
    setErroBusca(r.erro);
    setSugestoes(r.itens);
    setBuscando(false);
  };

  const handleChangeQ = (v: string) => {
    setQ(v); setItem(null);
    clearTimeout(timerRef.current!);
    timerRef.current = setTimeout(() => buscarItem(v), 300);
  };

  const salvar = async () => {
    if (!item) { alert('Selecione um item do cadastro!'); return; }
    if (!quantidade || Number(quantidade) <= 0) { alert('Informe a quantidade!'); return; }
    setSalvando(true);
    const erro = await solicitarReposicao({ item, quantidade, motivo, vinculo, usuario: currentUser });
    setSalvando(false);
    if (erro) { alert('Erro ao salvar: ' + erro); return; }
    onSaved();
  };

  return (
    <div className="modal-overlay">
      <div className="modal-box acn-modal-cadastro acn-alm-jan" role="dialog" aria-label="Solicitar reposição de estoque">
        <div className="acn-modal-cab">
          <span className="modal-title"><Icone path={mdiPackageVariantClosed} size={16} /> Solicitar Reposição de Estoque</span>
        </div>
        <div className="acn-modal-corpo acn-form-cheio">
          <div className="form-group">
            <label className="acn-label" htmlFor="alm-rep-item">Item *</label>
            {item ? (
              <div className="acn-quadro tom-ok acn-alm-item-escolhido">
                <span className="acn-kb-cresce"><strong>{item.codigo}</strong> — {item.nome}</span>
                <Botao variante="discreto" pequeno icone={mdiClose} title="Trocar o item" aria-label="Trocar o item" onClick={() => setItem(null)} />
              </div>
            ) : (
              <div className="acn-sugestao">
                <input id="alm-rep-item" className="acn-input" value={q} onChange={e=>handleChangeQ(e.target.value)}
                  placeholder="Buscar por código ou nome..." autoFocus />
                {q.length >= 2 && (
                  <div className="acn-sugestao-lista">
                    {sugestoes.map((it) => (
                      <div key={it.id} className="acn-sugestao-item" onMouseDown={() => { setItem(it); setQ(''); setSugestoes([]); }}>
                        <strong>{it.codigo}</strong> — {it.nome}
                        {it.origem_producao === 'interna' && (
                          <span className="acn-sub-info"> · fabricação interna ({it.setor_fabricante})</span>
                        )}
                      </div>
                    ))}
                    {buscando && <div className="acn-sugestao-vazio">Buscando...</div>}
                    {!buscando && erroBusca && <div className="acn-sugestao-vazio acn-txt-erro">Não foi possível buscar ({erroBusca}).</div>}
                    {!buscando && !erroBusca && sugestoes.length===0 && <div className="acn-sugestao-vazio">Nada encontrado.</div>}
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="form-group">
            <label className="acn-label" htmlFor="alm-rep-qtd">Quantidade *</label>
            <input id="alm-rep-qtd" className="acn-input" type="number" min="0"
              value={quantidade} onChange={e=>setQuantidade(e.target.value)} />
          </div>

          <div className="form-group">
            <label className="acn-label" htmlFor="alm-rep-motivo">Motivo</label>
            <textarea id="alm-rep-motivo" className="acn-input" rows={2}
              placeholder="ex: estoque mínimo atingido" value={motivo} onChange={e=>setMotivo(e.target.value)} />
          </div>

          <div className="form-group">
            <label className="acn-label">Vincular a um processo (opcional)</label>
            <VinculoPicker value={vinculo} onSelect={setVinculo} onClear={() => setVinculo(null)} />
          </div>
        </div>
        <div className="acn-modal-rodape acn-sac-rodape">
          <Botao variante="primario" icone={mdiSendOutline} onClick={salvar} disabled={salvando}>
            {salvando ? 'Enviando...' : 'Solicitar'}
          </Botao>
          <Botao onClick={onClose} disabled={salvando}>Cancelar</Botao>
        </div>
      </div>
    </div>
  );
}
