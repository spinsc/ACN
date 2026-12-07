// ─────────────────────────────────────────────────────────────────────────────
// RESPOSTAS SOBRE O CARRO, NA OP ABERTA (etapa 4, 15/10/2026)
//
// Pedido do usuário: a resposta tem de poder ser ajustada durante o processo, não só na abertura da OP. Aqui a OP mostra o que foi respondido e, enquanto
// ela ainda não saiu do PCP, deixa trocar — usando a mesma tela das OPs antigas (RespostasEmLote) com o ajuste da BOM ligado: a troca mostra "sai este
// chicote, entra aquele" e só mexe na BOM com a confirmação.
//
// Depois que a OP saiu do PCP, ou com material reservado, não troca por aqui: o Almoxarifado já trabalha com a lista dela. O caminho é devolver a OP ao PCP
// ("PCP — rever a BOM"), que volta sem BOM e solta a reserva.
// ─────────────────────────────────────────────────────────────────────────────
import React, { useState, useEffect } from 'react';
import { lerBaseDaEstrutura, calcularDaEstrutura, respostasSalvasDaOp, situacaoParaTrocarResposta } from './CalculoDaEstrutura';
import { valorDeQuantidade, donaDaPergunta, perguntasPendentes } from './ConfigEstrutura';
import { RespostasEmLote } from './RespostasEmLote';
import { podeResponderSemVeiculo, EVENTO_RESPOSTAS_SALVAS } from './PerguntasDaOpComercial';
import { Botao, Faixa } from './Interface';
import type { Opl } from './OpTipo';
import { temPoderDeGerente } from './utils/permissoes';
import type { Livre } from './LivreTipos';
import type { PerguntaE } from './EstruturaDominio';

const usuarioAtual = () => { try { return JSON.parse(localStorage.getItem('user') || '{}'); } catch { return {}; } };

// resumo = versão curta para o modal de resumo da OP (04/12/2026, pedido do usuário): uma linha por pergunta com a resposta, sem o dono.
// 07/12/2026 (pedido do usuário): o resumo ganhou o botão de responder ou corrigir, na mesma linha dos botões que a janela passa em `acoes` ("Editar itens vendidos"),
// com a mesma regra de quem pode e de até quando do Dossiê. `acoes` aparece sempre, com ou sem perguntas, e mesmo se a leitura das respostas falhar.
export function RespostasDaOp({ op, resumo = false, acoes }: { op: Opl; resumo?: boolean; acoes?: React.ReactNode }) {
  // { opId, aplicavel, perguntas, respostas, pendentes, sit } — o opId diz de QUAL OP é a leitura (30/11/2026, 12e99: ao trocar de OP o quadro mostrava as respostas da anterior até a leitura nova chegar)
  const [estado, setEstado] = useState<Livre | null>(null);   // any: o formato vem de CalculoDaEstrutura, que ainda não o tipa
  const [falha, setFalha] = useState('');
  const [editando, setEditando] = useState(false);
  const [tick, setTick] = useState(0);
  const usuario = usuarioAtual();
  // 03/12/2026 (pedido do usuário): o Comercial (e o Licitações, que vale como gerente do setor) também responde: é quem está com o cliente e sabe a resposta
  const podeMexer = temPoderDeGerente(usuario) || ['PCP', 'Engenharia'].includes(String(usuario?.perfil || '').trim());
  // no resumo, como na edição da OP pelo Comercial, as perguntas já se respondem antes de o veículo do catálogo ser escolhido (menos Rádio e Venda para Envio)
  const semVeiculoVale = resumo && podeResponderSemVeiculo(op?.tipo_projeto);

  // respostas gravadas por outra janela aberta por cima (Dossiê, "Editar OP"): relê, para o resumo não mostrar a resposta velha
  useEffect(() => {
    const reler = () => setTick(t => t + 1);
    window.addEventListener(EVENTO_RESPOSTAS_SALVAS, reler);
    return () => window.removeEventListener(EVENTO_RESPOSTAS_SALVAS, reler);
  }, []);

  useEffect(() => {
    let vivo = true;
    (async () => {
      try {
        const base = await lerBaseDaEstrutura(op, { aceitaSemVeiculo: semVeiculoVale });
        if (!base.aplicavel) { if (vivo) { setEstado({ opId: String(op.id), aplicavel: false }); setFalha(''); } return; }
        const [salvas, situacao] = await Promise.all([respostasSalvasDaOp(op.id), resumo && !podeMexer ? Promise.resolve(new Map<string, Livre>()) : situacaoParaTrocarResposta([op])]);
        const { respostas } = calcularDaEstrutura(base, salvas);
        if (vivo) { setEstado({ opId: String(op.id), aplicavel: true, perguntas: base.perguntas, respostas, pendentes: perguntasPendentes(base.perguntas!, respostas), sit: situacao.get(String(op.id)) }); setFalha(''); }
      // any-ok: erro capturado no catch, sem forma fixa (lido por .message)
      } catch (e: any) { if (vivo) setFalha(e?.message || 'falha ao ler as respostas'); }
    })();
    return () => { vivo = false; };
  }, [op?.id, op?.veiculo_id, op?.status_geral, tick, resumo]);

  // leitura recusada: faixa vermelha com a saída de tentar de novo (antes, um texto âmbar sem saída: a pessoa achava que o carro não tinha perguntas)
  const linhaDasAcoes = acoes ? <div className="acn-opl-botoes">{acoes}</div> : null;
  if (falha) return (
    <>
      <div className="acn-rsp-aviso">
        <Faixa tom="erro" acao={<Botao pequeno onClick={() => { setFalha(''); setTick(t => t + 1); }}>Tentar de novo</Botao>}>
          Não foi possível ler as respostas sobre o carro ({falha}).
        </Faixa>
      </div>
      {linhaDasAcoes}
    </>
  );
  const atual = estado && estado.opId === String(op?.id) ? estado : null;   // leitura de outra OP não vale
  if (!atual?.aplicavel || !atual.perguntas.length) return linhaDasAcoes;

  const { perguntas, respostas, pendentes, sit } = atual;
  const rotulo = (p: Livre) => {
    const v = respostas[p.id];
    if (!v) return null;
    const n = valorDeQuantidade(v);
    return n !== null ? String(n) : ((p.opcoes || []).find((o: Livre) => o.id === v)?.rotulo || '—');
  };
  const visiveis = perguntas.filter((p: Livre) => respostas[p.id] || pendentes.includes(p));
  const janela = editando && (
    <RespostasEmLote ops={[op]} currentUser={usuario} aplicarNaBom aceitaSemVeiculo={semVeiculoVale}
      onClose={() => setEditando(false)} onSalvo={() => window.dispatchEvent(new Event(EVENTO_RESPOSTAS_SALVAS))} />
  );

  if (resumo) {
    if (!visiveis.length) return linhaDasAcoes;
    const mostraBotao = podeMexer && op.status_geral !== 'Cancelado';
    return (
      <>
        <div className="acn-rsp acn-rsp-resumo">
          <div className="acn-rsp-tit">Perguntas e respostas sobre o carro</div>
          {visiveis.map((p: PerguntaE) => (
            <div key={p.id} className="acn-rsp-lin">
              {p.texto}: {rotulo(p) !== null ? <b>{rotulo(p)}</b> : <span className="acn-rsp-sem">sem resposta</span>}
            </div>
          ))}
        </div>
        {(acoes || mostraBotao) && (
          <div className="acn-opl-botoes">
            {acoes}
            {mostraBotao && (
              <Botao pequeno variante={pendentes.length ? 'primario' : 'secundario'} disabled={!sit?.pode} onClick={() => setEditando(true)}>
                {pendentes.length ? 'Responder perguntas' : 'Corrigir respostas'}
              </Botao>
            )}
          </div>
        )}
        {mostraBotao && sit && !sit.pode && (
          <div className="acn-rsp-nao">
            Respostas travadas: a OP {sit.motivo}. Para trocar, devolva a OP ao PCP ("PCP — rever a BOM").
          </div>
        )}
        {janela}
      </>
    );
  }

  return (
    <div className="acn-rsp">
      <div className="acn-rsp-tit">Respostas sobre o carro</div>
      {visiveis.map((p: PerguntaE) => (
        <div key={p.id} className="acn-rsp-lin">
          {p.texto} <span className="acn-rsp-dono">({donaDaPergunta(p)})</span>{' '}
          {rotulo(p) !== null ? <b>{rotulo(p)}</b> : <span className="acn-rsp-sem">sem resposta</span>}
        </div>
      ))}
      {podeMexer && (
        sit?.pode ? (
          <div className="acn-rsp-acao">
            <Botao pequeno variante="secundario" onClick={() => setEditando(true)}>Trocar respostas</Botao>
          </div>
        ) : (
          <div className="acn-rsp-acao acn-rsp-nao">
            Não dá para trocar as respostas: a OP {sit?.motivo || 'já saiu do PCP'}. Para trocar, devolva a OP ao PCP ("PCP — rever a BOM"): ela volta sem BOM e solta a reserva.
          </div>
        )
      )}
      {janela}
    </div>
  );
}
