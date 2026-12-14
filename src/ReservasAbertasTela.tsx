// Janela "Reservas" do painel do estoque (Almoxarifado 5.6, 14/12/2026): o que cada OP está segurando e, no alto, as reservas presas (com "Soltar", que pede o motivo).
import { useEffect, useState } from 'react';
import { bancoAlmoxarifado as supabase } from './banco';
import { Botao, BotaoFechar, Faixa, Selo } from './Interface';
import { pedirTexto } from './Feedback';
import { lerPaginado } from './LerPaginado';
import { montarReservas, mudancaAoSoltar, type ItemDaReserva, type LinhaDeReserva, type OpDaReserva, type ReservaLida } from './ReservasAbertas';
import type { UsuarioLogado } from './UsuarioLogado';
import './cargadesaldo.css';

const EM_BLOCOS = 100;
const numero = (n: number) => n.toLocaleString('pt-BR', { maximumFractionDigits: 3 });
const blocos = <T,>(lista: T[]) => Array.from({ length: Math.ceil(lista.length / EM_BLOCOS) }, (_, i) => lista.slice(i * EM_BLOCOS, (i + 1) * EM_BLOCOS));

async function lerReservas(): Promise<{ linhas: LinhaDeReserva[]; erro: string }> {
  let reservas: ReservaLida[];
  try {
    reservas = await lerPaginado(() => supabase.from('estoque_reservas').select('id,item_id,opl_id,numero_opl,quantidade,quantidade_consumida,criado_em').eq('situacao', 'reservada').order('id'));
  } catch (e: unknown) { return { linhas: [], erro: (e as { message?: string }).message || String(e) }; }
  const ops: OpDaReserva[] = [], itens: ItemDaReserva[] = [];
  for (const ids of blocos([...new Set(reservas.map(r => r.opl_id))])) {
    const { data: d, error: e } = await supabase.from('oples').select('id,opl,status_geral,status_almox').in('id', ids);
    if (e) return { linhas: [], erro: e.message };
    ops.push(...((d || []) as OpDaReserva[]));
  }
  for (const ids of blocos([...new Set(reservas.map(r => r.item_id))])) {
    const { data: d, error: e } = await supabase.from('cadastro_itens').select('id,codigo,nome,unidade,controla_estoque').in('id', ids);
    if (e) return { linhas: [], erro: e.message };
    itens.push(...((d || []) as ItemDaReserva[]));
  }
  return { linhas: montarReservas(reservas, ops, itens), erro: '' };
}

export function ModalReservas({ currentUser, pode, onClose, onMudou }: { currentUser?: UsuarioLogado | null; pode: boolean; onClose: () => void; onMudou: () => void }) {
  const [linhas, setLinhas] = useState<LinhaDeReserva[] | null>(null);
  const [erro, setErro] = useState('');
  const [ocupado, setOcupado] = useState(false);

  const ler = async () => {
    const r = await lerReservas();
    if (r.erro) setErro('Não foi possível ler as reservas: ' + r.erro);
    else { setErro(''); setLinhas(r.linhas); }
  };
  useEffect(() => { ler(); }, []);

  const soltar = async (l: LinhaDeReserva) => {
    const motivo = await pedirTexto(`Soltar a reserva de ${numero(l.aberta)} ${l.unidade} de ${l.codigo} (OP ${l.opl}).\n\nO saldo do estoque não muda; só deixa de ficar separado para essa OP. Por que está soltando?`);
    if (motivo === null) return;
    if (motivo.trim().length < 5) { setErro('Escreva o motivo com pelo menos 5 letras. Nada foi gravado.'); return; }
    setErro('');
    setOcupado(true);
    const { data, error } = await supabase.from('estoque_reservas').update(mudancaAoSoltar(l.consumida, currentUser?.nome, motivo, new Date()))
      .eq('id', l.id).eq('situacao', 'reservada').select('id');
    setOcupado(false);
    if (error) { setErro('Não foi possível soltar a reserva: ' + error.message); return; }
    if (!data?.length) { setErro('A reserva mudou enquanto a janela estava aberta; a lista foi atualizada.'); await ler(); return; }
    await ler();
    onMudou();
  };

  const presas = (linhas || []).filter(l => l.presa).length;

  return (
    <div className="modal-overlay acn-est-sobre">
      <div className="modal-box acn-modal-cadastro acn-carga-jan" role="dialog" aria-label="Reservas abertas">
        <div className="acn-modal-cab">
          <span className="modal-title">Reservas abertas</span>
          <BotaoFechar onClick={onClose} />
        </div>
        <div className="acn-modal-corpo">
          {erro && <Faixa tom="erro">{erro}</Faixa>}
          <p className="acn-carga-texto">
            A reserva separa o material para uma OP sem tirar do saldo. Ela fecha sozinha quando o kit é fechado, quando a OP é faturada ou cancelada e quando a lista de material muda.
          </p>
          {linhas === null && !erro && <p className="acn-carga-texto">Lendo…</p>}
          {linhas !== null && (
            <>
              <div className="acn-carga-resumo" aria-live="polite">
                <span><b>{linhas.length}</b> {linhas.length === 1 ? 'reserva aberta' : 'reservas abertas'}</span>
                <span className={presas ? 'acn-carga-ruim' : ''}><b>{presas}</b> {presas === 1 ? 'presa' : 'presas'}</span>
              </div>
              {linhas.length > 0 && (
                <div className="acn-rolagem">
                  <table className="acn-tabela">
                    <thead><tr><th>Item</th><th>Reservado</th><th>OP</th><th>Etapa da OP</th><th>Situação</th><th></th></tr></thead>
                    <tbody>
                      {linhas.map(l => (
                        <tr key={l.id}>
                          <td><b>{l.codigo}</b> {l.nome}{l.foraDoControle && <span className="acn-ajuda"> (fora do controle)</span>}</td>
                          <td>{numero(l.aberta)} {l.unidade}</td>
                          <td>{l.opl}</td>
                          <td>{l.etapa}</td>
                          <td>{l.presa ? <Selo familia="erro" ponto={false}>Presa: {l.presa}</Selo> : 'esperando o kit'}</td>
                          <td>{l.presa && pode && <Botao pequeno disabled={ocupado} onClick={() => soltar(l)}>Soltar</Botao>}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}
        </div>
        <div className="acn-modal-rodape acn-carga-rodape">
          <Botao onClick={onClose}>Fechar</Botao>
        </div>
      </div>
    </div>
  );
}
