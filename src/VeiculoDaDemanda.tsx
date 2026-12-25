// ─────────────────────────────────────────────────────────────────────────────
// DEMANDAS GERAIS — o quadro "Veículo" da demanda (04/11/2026). Pedido do usuário: quem abre uma demanda geral que prende o carro da frota (buscar material, levar material…) reserva o
// veículo dali mesmo, com o motivo; a reserva aparece na Agenda das Viagens como ocupação do carro (ViagemReservas.ts) e some sozinha se a demanda for cancelada. A janela é a mesma da
// Agenda (ReservaDeVeiculoModal.tsx).
// ─────────────────────────────────────────────────────────────────────────────
import React, { useState, useEffect, useCallback } from 'react';
import { Botao, hojeISO } from './Interface';
import { CartaoVn, FaixaVn, SeloVn } from './VisualNovo';
import { comoBotao } from './VisualNovoPaineis';
import type { Reserva } from './ViagemReservas';
import type { Demanda } from './DemandaTipos';
import type { UsuarioLogado } from './UsuarioLogado';
import ReservaDeVeiculoModal from './ReservaDeVeiculoModal';
import { lerFrota } from './ViagemProvisionamento';
import { lerReservasDaDemanda, rotuloDaReserva } from './ViagemReservas';
import { textoDoPeriodo } from './ViagemConflitos';
import { mdiCarClock } from '@mdi/js';

export default function VeiculoDaDemanda({ demanda, currentUser, podeMexer }: { demanda: Demanda; currentUser: UsuarioLogado; podeMexer: boolean }) {
  const [lista, setLista] = useState<Reserva[]>([]);
  const [frota, setFrota] = useState<{ id?: string; apelido?: string }[]>([]);
  const [erro, setErro] = useState('');
  const [carregando, setCarregando] = useState(true);
  const [aberta, setAberta] = useState<{ reserva?: Reserva } | null>(null);   // {} = nova, {reserva} = uma existente

  const carregar = useCallback(async () => {
    const [r, f] = await Promise.all([lerReservasDaDemanda(demanda.id), lerFrota()]);
    setLista(r.lista as Reserva[]); setFrota(f.lista); setErro(r.erro || f.erro); setCarregando(false);
  }, [demanda.id]);
  useEffect(() => { carregar(); }, [carregar]);

  const nome = (id: string) => frota.find(f => String(f.id) === String(id))?.apelido || 'Veículo';
  const ativas = lista.filter(r => r.status !== 'cancelada');
  // sem reserva nenhuma e sem poder reservar (demanda encerrada), o quadro nem aparece
  if (!carregando && !erro && !lista.length && !podeMexer) return null;

  return (
    <CartaoVn titulo={`Veículo da frota${ativas.length ? ` (${ativas.length})` : ''}`}
      extra={podeMexer && <Botao pequeno variante="discreto" icone={mdiCarClock} aria-label="Reservar veículo" onClick={() => setAberta({})}>Reservar</Botao>}>
      {erro && <FaixaVn tom="ruim" titulo="Não foi possível ler as reservas de veículo desta demanda" acao={<Botao pequeno onClick={carregar}>Tentar de novo</Botao>}>{erro}</FaixaVn>}
      {!carregando && !erro && !lista.length && <p className="acn-ajuda">A demanda vai prender o carro da frota (buscar ou levar material, visita…)? Reserve o veículo: ele aparece na Agenda das Viagens e a Adaptação vê o conflito.</p>}
      {lista.map(r => (
        <div key={r.id} className="acn-dem-parte acn-dem-reserva" {...comoBotao(() => setAberta({ reserva: r }))}>
          <span><b>{nome(r.frota_id)}</b> · {textoDoPeriodo({ de: String(r.data_inicio).slice(0, 10), ate: String(r.data_fim).slice(0, 10) })}<small>{rotuloDaReserva({ ...r, demanda_titulo: null })} · {r.responsavel_nome || '—'}</small></span>
          {r.status === 'cancelada' ? <SeloVn title={r.motivo_cancelamento || ''}>Cancelada</SeloVn>
            : String(r.data_fim).slice(0, 10) < hojeISO() ? <SeloVn>Já usada</SeloVn> : <SeloVn tom="atencao">Reservado</SeloVn>}
        </div>
      ))}
      {aberta && <ReservaDeVeiculoModal key={aberta.reserva?.id || 'nova'} reserva={aberta.reserva} demanda={{ id: demanda.id, titulo: demanda.titulo }} currentUser={currentUser} aoFechar={() => setAberta(null)} aoMudar={carregar} />}
    </CartaoVn>
  );
}
