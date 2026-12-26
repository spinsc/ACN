// Peças de tela do endereço de prateleira (plano do Almoxarifado, 5.2; 14/12/2026).
import { useRef, useState } from 'react';
import { mdiMapMarkerOutline, mdiPencilOutline } from '@mdi/js';
import { Botao } from './Interface';
import Icone from './Icone';
import { mostrarAviso } from './Feedback';
import { TAMANHO_DO_LOCAL } from './LocalDeEstoque';
import { gravarLocal } from './LocalDeEstoqueDados';
import './localestoque.css';

/** Onde o item fica, ao lado do nome na conferência do kit. Sem endereço anotado não aparece nada. */
export function SeloDoLocal({ local }: { local?: string | null }) {
  if (!local) return null;
  return <span className="acn-local-selo" title="Endereço de prateleira"><Icone path={mdiMapMarkerOutline} size={12} />{local}</span>;
}

/**
 * O endereço na tabela do estoque: mostra o que está anotado e, para quem gere o estoque, abre um campo ali mesmo. Enter ou sair do campo grava; Esc desiste.
 */
export function CelulaDoLocal({ item, pode, onGravado }: { item: { id: string; nome: string; local_estoque?: string | null }; pode: boolean; onGravado: (local: string | null) => void }) {
  const [editando, setEditando] = useState(false);
  const [valor, setValor] = useState('');
  const [gravando, setGravando] = useState(false);
  const fechado = useRef(false);   // Enter grava e o campo perde o foco em seguida: a segunda chamada não faz nada

  const abrir = () => { fechado.current = false; setValor(item.local_estoque || ''); setEditando(true); };
  const desistir = () => { fechado.current = true; setEditando(false); };
  const salvar = async () => {
    if (fechado.current) return;
    fechado.current = true;
    if (valor.trim().toUpperCase() === (item.local_estoque || '')) { setEditando(false); return; }
    setGravando(true);
    const r = await gravarLocal(item.id, valor);
    setGravando(false);
    if (r.erro) {
      mostrarAviso(`Não foi possível gravar o endereço "${valor.trim().toUpperCase()}" de "${item.nome}": ${r.erro}`, 'erro');
      fechado.current = false;   // o que foi digitado fica no campo para tentar de novo
      return;
    }
    setEditando(false);
    onGravado(r.local);
  };

  if (editando) return (
    <input className="acn-input acn-local-inp" autoFocus value={valor} maxLength={TAMANHO_DO_LOCAL} disabled={gravando} aria-label={`Endereço de ${item.nome}`}
      placeholder="ex.: A-03-02" onChange={e => setValor(e.target.value.toUpperCase())}
      onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); void salvar(); } else if (e.key === 'Escape') { e.preventDefault(); desistir(); } }}
      onBlur={() => { void salvar(); }} />
  );
  if (!pode) return <>{item.local_estoque || '—'}</>;
  return (
    <Botao variante="discreto" pequeno icone={mdiPencilOutline} onClick={abrir} title={item.local_estoque ? 'Mudar o endereço de prateleira' : 'Anotar onde este item fica'}>
      {item.local_estoque || 'anotar'}
    </Botao>
  );
}
