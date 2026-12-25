// O bloco "Kits fechados: reabrir" da aba Fila do Almoxarifado e do Telecom (Onda 2, item 2.6, 15/12/2026): lista os kits que o setor fechou e que o PCP e a Produção ainda não pegaram, e deixa
// reabrir o kit com o motivo. Só lê quando a pessoa abre o bloco (sem consulta periódica). As regras são de ReabrirKit.ts; a leitura e a gravação, de ReabrirKitDados.ts.
import React, { useEffect, useState } from 'react';
import { Botao, Faixa } from './Interface';
import { confirmar, mostrarAviso, pedirTexto } from './Feedback';
import { LinkOpl } from './AcnTabShared';
import { lerKitsFechados, reabrirKit } from './ReabrirKitDados';
import { DIAS_DOS_KITS_FECHADOS, diasDesdeOFechamento, rotuloDaEtapa, erroDoMotivoDaReabertura } from './ReabrirKit';
import type { UsuarioLogado } from './UsuarioLogado';
import type { Opl } from './OpTipo';

type Estado = { ops: Opl[]; erro: string; carregando: boolean };

/** `abertoDeInicio`: na visão "Já fechei" a lista já vem aberta (é o que a pessoa foi ver). */
export function KitsFechados({ setor, currentUser, onMudou, abertoDeInicio = false }: { setor: string; currentUser: UsuarioLogado; onMudou: () => void; abertoDeInicio?: boolean }) {
  const [aberto, setAberto] = useState(abertoDeInicio);
  const [todos, setTodos] = useState(false);
  const [tentativa, setTentativa] = useState(0);
  const [reabrindo, setReabrindo] = useState<string | null>(null);
  const [estado, setEstado] = useState<Estado>({ ops: [], erro: '', carregando: false });

  useEffect(() => {
    if (!aberto) return;
    let vivo = true;
    setEstado(e => ({ ...e, carregando: true }));
    lerKitsFechados({ setor, dias: todos ? null : DIAS_DOS_KITS_FECHADOS }).then(r => { if (vivo) setEstado({ ops: r.erro ? [] : r.ops, erro: r.erro, carregando: false }); });
    return () => { vivo = false; };
  }, [aberto, todos, tentativa, setor]);

  const reabrir = async (o: Opl) => {
    if (reabrindo) return;
    const motivo = await pedirTexto(`Por que o kit da OP ${o.opl} volta?\n\nA OP volta para a fila do ${setor} com a separação como estava (itens, quantidades e seriais) e o PCP é avisado.`);
    if (motivo === null) return;
    const erroMotivo = erroDoMotivoDaReabertura(motivo);
    if (erroMotivo) { mostrarAviso(erroMotivo, 'atencao'); return; }
    if (!await confirmar(`Reabrir o kit da OP ${o.opl}?\n\nMotivo: ${motivo.trim()}`)) return;
    setReabrindo(String(o.id));
    try {
      const r = await reabrirKit({ op: o, motivo, usuario: currentUser, setor });
      if (r.erro) { mostrarAviso(r.erro, 'erro'); setTentativa(n => n + 1); return; }
      mostrarAviso(`Kit da OP ${o.opl} reaberto: ela voltou para a fila.`, 'ok');
      if (r.avisos.length) mostrarAviso(r.avisos.join('\n'), 'erro');
      setTentativa(n => n + 1);
      onMudou();
    } finally { setReabrindo(null); }
  };

  return (
    <div className="acn-alm-reabrir" data-teste="kits-fechados">
      <Botao variante="discreto" pequeno aria-expanded={aberto} onClick={() => setAberto(a => !a)}>
        {aberto ? 'Esconder os kits fechados' : 'Reabrir um kit que já fechei'}
      </Botao>
      {aberto && (
        <div className="acn-quadro">
          <div className="acn-ajuda">
            Kits que o {setor} fechou e que o PCP e a Produção ainda não pegaram. Reabrir devolve a OP para a fila, com a separação como estava, e avisa o PCP.
            {todos ? '' : ` Aparecem os fechados nos últimos ${DIAS_DOS_KITS_FECHADOS} dias.`}
          </div>
          {estado.erro && (
            <Faixa tom="erro" acao={<Botao pequeno onClick={() => setTentativa(n => n + 1)}>Tentar de novo</Botao>}>
              Não foi possível ler os kits fechados ({estado.erro}). Isto NÃO quer dizer que não haja.
            </Faixa>
          )}
          {estado.carregando ? <div className="acn-empty">Carregando…</div> : estado.erro ? null : estado.ops.length === 0 ? (
            <div className="acn-empty">Nenhum kit fechado {todos ? '' : `nos últimos ${DIAS_DOS_KITS_FECHADOS} dias `}que ainda dê para reabrir.</div>
          ) : (
            <div className="acn-rolagem">
              <table className="acn-tabela acn-densa">
                <thead><tr><th>OP e cliente</th><th>Onde está</th><th>Kit fechado</th><th>Observação</th><th>Ação</th></tr></thead>
                <tbody>
                  {estado.ops.map(o => {
                    const d = diasDesdeOFechamento(o);
                    return (
                      <tr key={String(o.id)}>
                        <td data-rot="OP"><LinkOpl opl={o} currentUser={currentUser} />{o.cliente_nome ? <div className="acn-alm-cliente">{String(o.cliente_nome)}</div> : null}</td>
                        <td data-rot="Onde está">{rotuloDaEtapa(o.status_geral)}</td>
                        <td data-rot="Kit fechado">{d === null ? '—' : d === 0 ? 'hoje' : `há ${d} dia(s)`}{o.status_almox === 'Liberado com Pendencia' ? ' · com pendência' : ''}</td>
                        <td data-rot="Observação" className="acn-texto-medio">{o.obs_almox ? String(o.obs_almox) : '—'}</td>
                        <td data-rot="Ação"><Botao pequeno disabled={reabrindo !== null} onClick={() => reabrir(o)}>{reabrindo === String(o.id) ? 'Reabrindo…' : 'Reabrir meu kit'}</Botao></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
          <div className="acn-acoes-linha">
            <Botao variante="discreto" pequeno onClick={() => setTodos(t => !t)}>{todos ? `Só os últimos ${DIAS_DOS_KITS_FECHADOS} dias` : 'Mostrar todos, mesmo os mais antigos'}</Botao>
            <Botao variante="discreto" pequeno onClick={() => setTentativa(n => n + 1)}>Atualizar</Botao>
          </div>
        </div>
      )}
    </div>
  );
}
