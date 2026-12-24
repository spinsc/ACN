// ─────────────────────────────────────────────────────────────────────────────
// O COMERCIAL RESPONDE AS PERGUNTAS SOBRE O CARRO NA OP, ANTES DE ELA IR AO PCP (pedido do usuário em 03/12/2026)
//
// A OP que o sistema criava sozinho (até 24/12/2026) nascia sem veículo e sem respostas, e a devolvida pode estar assim. Antes, a pergunta só era respondida pelo PCP na conferência da BOM,
// e o Comercial, que é quem está com o cliente e sabe a resposta, não tinha onde responder. Esta peça fica na janela "Editar OP" do Comercial e diz em que pé está:
//   • sem veículo do catálogo: não há o que perguntar ainda (o material depende do carro): manda escolher o veículo acima e salvar;
//   • com veículo: mostra quantas perguntas faltam e abre a MESMA tela de respostas que o PCP e o dossiê usam (RespostasEmLote), que grava em `op_configuracao_respostas`.
// Só aparece enquanto a OP ainda não saiu do PCP (depois, trocar resposta é com devolução da OP ao PCP: ver RespostasDaOp.tsx). A OP só é reenviada ao PCP com tudo respondido
// (`camposQueFaltam`, OpObrigatorios.ts). Não grava nada por conta própria: quem grava é a tela de respostas.
// ─────────────────────────────────────────────────────────────────────────────
import React, { useEffect, useState } from 'react';
import { lerBaseDaEstrutura, respostasSalvasDaOp, calcularDaEstrutura, STATUS_ANTES_DO_ALMOX } from './CalculoDaEstrutura';
import { perguntasPendentes } from './ConfigEstrutura';
import { RespostasEmLote } from './RespostasEmLote';
import { Botao, Faixa } from './Interface';
import { TIPO_VENDA_ENVIO } from './FluxoEntrega';
import { ehTipoRadio } from './RadioSemVeiculo';
import type { Opl } from './OpTipo';
import type { UsuarioLogado } from './UsuarioLogado';

/** Onde o veículo do catálogo é exigido (tudo menos Rádio e Venda para Envio) as perguntas já se respondem na hora, sem veículo. */
export const podeResponderSemVeiculo = (tipoProjeto: unknown) => tipoProjeto !== TIPO_VENDA_ENVIO && !ehTipoRadio(tipoProjeto);

/** Disparado quando as respostas são gravadas por outra janela (a de perguntas aberta por cima da "Editar OP"): a faixa daqui relê a contagem. */
export const EVENTO_RESPOSTAS_SALVAS = 'acn:respostas-da-op-salvas';

type Estado = { opId: string; aplicavel: boolean; semVeiculo?: boolean; temConjunto?: boolean; total?: number; faltam?: number };

export function PerguntasDaOpComercial({ opl, veiculoDoFormulario, currentUser }: { opl: Opl; veiculoDoFormulario?: string | null; currentUser: UsuarioLogado }) {
  const [estado, setEstado] = useState<Estado | null>(null);
  const [falha, setFalha] = useState('');
  const [abrindo, setAbrindo] = useState(false);
  const [tick, setTick] = useState(0);
  const antesDoAlmox = !opl?.status_geral || STATUS_ANTES_DO_ALMOX.includes(opl.status_geral);
  // 03/12/2026: onde o veículo é exigido, as perguntas já se respondem sem ele (dependem só dos itens vendidos); no Rádio e na Venda para Envio, onde ele é opcional ou não existe, vale a regra de antes
  const respondeSemVeiculo = podeResponderSemVeiculo(opl?.tipo_projeto);

  useEffect(() => {
    const reler = () => setTick((t) => t + 1);
    window.addEventListener(EVENTO_RESPOSTAS_SALVAS, reler);
    return () => window.removeEventListener(EVENTO_RESPOSTAS_SALVAS, reler);
  }, []);

  useEffect(() => {
    if (!antesDoAlmox) return;
    let vivo = true;
    (async () => {
      try {
        const base = await lerBaseDaEstrutura(opl, { aceitaSemVeiculo: respondeSemVeiculo });
        if (!base.aplicavel) { if (vivo) { setEstado({ opId: String(opl.id), aplicavel: false, semVeiculo: !!base.semVeiculo, temConjunto: !!base.temConjunto }); setFalha(''); } return; }
        const salvas = await respostasSalvasDaOp(opl.id);
        const { respostas } = calcularDaEstrutura(base, salvas);
        const faltam = perguntasPendentes(base.perguntas!, respostas).length;
        if (vivo) { setEstado({ opId: String(opl.id), aplicavel: true, total: base.perguntas!.length, faltam }); setFalha(''); }
      } catch (e: any) { // any-ok: erro qualquer, só se lê a mensagem
        if (vivo) setFalha(e?.message || 'falha ao ler as perguntas');
      }
    })();
    return () => { vivo = false; };
  }, [opl?.id, opl?.veiculo_id, tick]);

  if (!antesDoAlmox) return null;
  // leitura recusada nunca vale como "sem perguntas": o Comercial reenviaria a OP achando que está tudo certo
  if (falha) {
    return (
      <div className="acn-rsp-aviso">
        <Faixa tom="erro" acao={<Botao pequeno onClick={() => { setFalha(''); setTick((t) => t + 1); }}>Tentar de novo</Botao>}>
          Não foi possível ler as perguntas sobre o carro ({falha}).
        </Faixa>
      </div>
    );
  }
  const atual = estado && estado.opId === String(opl?.id) ? estado : null;
  if (!atual) return null;

  if (!atual.aplicavel) {
    // sem Conjunto Elétrico na venda não há pergunta; sem veículo, ainda não dá para saber o material
    if (!atual.temConjunto) return null;
    if (atual.semVeiculo) {
      return (
        <div className="acn-rsp-aviso">
          <Faixa tom="erro">
            Esta venda leva o Conjunto Elétrico, então há perguntas sobre o carro a responder, mas a OP ainda não tem veículo do catálogo. Escolha o veículo abaixo (em "Veículo (catálogo)"), salve, e as perguntas aparecem aqui.
          </Faixa>
        </div>
      );
    }
    return null;
  }
  if (!atual.total) return null;

  const veiculoMudou = !!veiculoDoFormulario && veiculoDoFormulario !== opl.veiculo_id;
  const semVeiculoAinda = !opl.veiculo_id && !veiculoDoFormulario;
  return (
    <div className="acn-rsp-aviso" data-teste="perguntas-comercial">
      <Faixa tom={atual.faltam ? 'erro' : 'ok'}
        acao={veiculoMudou ? undefined : <Botao pequeno variante={atual.faltam ? 'primario' : 'secundario'} onClick={() => setAbrindo(true)}>{atual.faltam ? 'RESPONDER PERGUNTAS' : 'Rever as respostas'}</Botao>}>
        {atual.faltam
          ? `Faltam ${atual.faltam} de ${atual.total} resposta(s) sobre o carro. A OP só segue ao PCP com tudo respondido.`
          : `As ${atual.total} pergunta(s) sobre o carro estão respondidas.`}
        {semVeiculoAinda && ' Escolha também o veículo do catálogo (campo "Veículo (catálogo)" abaixo) e salve: sem ele a OP não segue ao PCP.'}
        {veiculoMudou && ' Você trocou o veículo: salve a OP primeiro, depois responda.'}
      </Faixa>
      {abrindo && (
        <RespostasEmLote ops={[opl]} currentUser={currentUser} aceitaSemVeiculo={respondeSemVeiculo}
          onClose={() => setAbrindo(false)} onSalvo={() => setTick((t) => t + 1)} />
      )}
    </div>
  );
}
