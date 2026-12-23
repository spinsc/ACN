// ─────────────────────────────────────────────────────────────────────────────
// DevolverOp — devolução de OP com escolha do destino
//
//   • Almoxarifado — refazer o kiting (kit errado, serial trocado, item faltando):
//     a OP volta para "Aguardando Almox" com o kit zerado.
//   • Engenharia — reanalisar (BOM/projeto com problema): "Devolvida para Engenharia". (Desde a Etapa 18e, de 13/10/2026, não é mais oferecida: a OP
//     não passa pela Engenharia. Fica aqui só porque OPs antigas ainda podem ter esse status no histórico.)
//   • Comercial — faltam dados (só o PCP, OP ainda em "Em Espera PCP"): "Devolvida Comercial", motivo em obs_devolucao.
//   • PCP — rever a BOM (Almoxarifado, Telecom e, desde 16/12/2026, a Produção): volta para "Em Espera PCP" sem a BOM, e a reserva de material é solta.
//     Exceção: a Produção que devolve porque o carro não chegou volta a "Kit OK - Aguardando PCP", sem mexer na lista, no kit nem na reserva.
//
// Usado pelo PCP, pelo Almoxarifado, pelo Telecom e pela Produção. O motivo é obrigatório e fica no histórico da OP (logs_movimentacao_opl) e em obs_devolucao_pcp.
// Onda 2 do Almoxarifado (15/12/2026, decisão D5 do Matheus): a devolução ao PCP (e a do Telecom ao Comercial) leva CATEGORIA, vira linha de op_devolucoes (o PCP vê o motivo e o
// "Devolvida N×"), avisa quem recebe, NÃO recomeça a data de chegada ao PCP e, na OP mista, avisa antes o que será descartado. Regras em Devolucao.ts.
// ─────────────────────────────────────────────────────────────────────────────
import { barradaPorPausa } from './PausaDaOp';
import React, { useState } from 'react';
import { bancoOp as supabase } from './banco';
import { logChange } from './AuditSystem';
import { liberarReservaDaOp } from './Estoque';
import { Botao, Faixa } from './Interface';
import { categoriasDaDevolucao, pedeCategoria, registraDevolucao, erroDaDevolucao, textoDaDevolucao, partesQueSeraoDescartadas, voltaComKitPronto, ETAPAS_DA_PRODUCAO, ETAPA_SEM_INICIO } from './Devolucao';
import { esperaCarroNaFabrica } from './ConferenciaDaProducao';
import { ETAPA_KIT_PRONTO } from './PcpSeguro';
import { avisarDaDevolucao } from './DevolucaoAviso';
import { pedeItens, itensParaGravar, motivoComItens, type ItemDaDevolucao } from './DevolucaoItens';   // PCP 3.5 (23/12/2026): os itens apontados (opcional)
import { ItensDaDevolucao } from './DevolucaoItensTela';
import { partesDaAdaptacao } from './SeparacaoEnvio';
import { FRASE_OP_MUDOU } from './AlmoxarifadoSeguro';
import { mostrarAviso } from './Feedback';
import type { UsuarioLogado } from './UsuarioLogado';
import type { Database } from './banco/tipos.op';
import type { Opl } from './OpTipo';

export const DESTINOS_DEVOLUCAO: Record<string, { rotulo: string; ajuda: string; status: string }> = {
  almox: {
    rotulo: 'Almoxarifado — refazer o kiting',
    ajuda: 'Kit errado, serial trocado ou item faltando. A OP volta para o Almoxarifado com o kit zerado.',
    status: 'Aguardando Almox',
  },
  engenharia: {
    rotulo: 'Engenharia — reanalisar',
    ajuda: 'Problema no BOM ou no projeto. A OP volta para a Engenharia revisar.',
    status: 'Devolvida para Engenharia',
  },
  comercial: {
    rotulo: 'Comercial — faltam dados',
    ajuda: 'A OP não tem o que o PCP precisa para configurar (itens vendidos, veículo, respostas do carro...). Volta para o Comercial corrigir e reenviar.',
    status: 'Devolvida Comercial',
  },
  pcp: {
    rotulo: 'PCP — rever a BOM',
    ajuda: 'Problema na BOM ou na estrutura. A OP volta para a triagem do PCP, sem a BOM, para ser configurada de novo; a reserva de material é solta. O PCP é avisado e vê o motivo; a data em que a OP chegou ao PCP não recomeça.',
    status: 'Em Espera PCP',
  },
};

type MudancaDaOp = Database['public']['Tables']['oples']['Update'];

/** O que a tela mostra: `erro` (nada foi devolvido) ou `avisos` (devolveu, mas algo à parte não gravou: o registro da categoria, o histórico ou o aviso a quem recebe). */
export type ResultadoDaDevolucao = { erro: string | null; avisos: string[] };

export async function devolverOp({ opl, destino, motivo, categoria = null, setorOrigem, currentUser, semAviso = false, itens = [] }: { opl: Opl; destino: string; motivo?: string; categoria?: string | null; setorOrigem: string; currentUser: UsuarioLogado; semAviso?: boolean; itens?: ItemDaDevolucao[] }): Promise<ResultadoDaDevolucao> {
  const d = DESTINOS_DEVOLUCAO[destino];
  const agora = new Date().toISOString();
  const erroDaTela = erroDaDevolucao({ setorOrigem, destino, categoria, motivo });
  if (erroDaTela) return { erro: erroDaTela, avisos: [] };
  // 3.5: os itens que a pessoa apontou (só nas categorias que falam de item, e só quando a OP volta ao PCP) vão na coluna própria e, ao lado do motivo, ao histórico, ao motivo da OP e ao aviso
  const itensApontados = pedeItens(destino, categoria) ? itensParaGravar(itens) : null;
  const motivoDito = motivoComItens(motivo, itensApontados);
  const texto = textoDaDevolucao(categoria, motivoDito);
  const avisos: string[] = [];
  // 4.2: "o carro não chegou" não refaz nada; vale só para a OP que ainda não começou
  const kitPronto = voltaComKitPronto(destino, categoria);
  if (kitPronto && opl.status_geral !== ETAPA_SEM_INICIO) return { erro: '"O carro não chegou" vale só para a OP que ainda não começou.', avisos };
  const statusNovo = kitPronto ? ETAPA_KIT_PRONTO : d.status;
  const naProducao = (setorOrigem === 'Produção' || setorOrigem === 'Telecom') && ETAPAS_DA_PRODUCAO.includes(String(opl.status_geral));
  const setorDoHistorico = setorOrigem === 'Produção' ? 'Producao' : setorOrigem;   // o histórico e o andamento gravam o setor como a Produção sempre gravou
  // a devolução da Produção guarda o motivo na coluna dela (os Relatórios a leem), as demais na do PCP
  const upd: MudancaDaOp = { status_geral: statusNovo, ...(naProducao ? { obs_devolucao_producao: texto } : { obs_devolucao_pcp: `${setorOrigem}: ${texto}` }) };
  // OP mista (adaptação + rádio, 03/12/2026): a OP devolvida refaz a separação e a instalação, então as partes já concluídas não valem mais
  if (opl.partes_adaptacao && !kitPronto) upd.partes_adaptacao = null;
  if (destino === 'almox') Object.assign(upd, { status_almox: null, obs_almox: `Devolvida para refazer o kit — ${texto}` });
  if (destino === 'comercial') { delete upd.obs_devolucao_pcp; upd.obs_devolucao = texto; }   // a tela do CRM lê obs_devolucao, como na devolução que a Engenharia fazia
  // D5: a data de chegada ao PCP NÃO recomeça (a OP devolvida não parece nova); a OP que nunca teve essa data (anterior à regra) a ganha agora
  // 0.5 (Onda 0 do PCP, 15/12/2026): a devolução ao PCP também limpa a marca do kit antigo (`status_almox` e o texto do Almoxarifado): sem isso a OP voltava à triagem ainda marcada
  // "Liberado com Pendencia" ou "Falta de Material" (e entrava nos blocos de falta do PCP); o motivo da devolução está em obs_devolucao_pcp e em op_devolucoes. A conferência salva do kit
  // (kit_conferencia, com a marca de baixa pendente) NÃO se apaga. A BOM fica "a rever": `status_bom` nulo, com a lista antiga como ponto de partida.
  if (destino === 'pcp' && !kitPronto) Object.assign(upd, { status_bom: null, status_almox: null, obs_almox: null, ...(opl.data_chegada_pcp ? {} : { data_chegada_pcp: agora }) });
  // 0.2 (Onda 0): só vale se a OP ainda está na etapa que a janela mostrava
  let consulta = supabase.from('oples').update(upd).eq('id', opl.id);
  if (opl.status_geral) consulta = consulta.eq('status_geral', String(opl.status_geral));
  const { data: gravadas, error } = await consulta.select('id');
  if (error) return { erro: error.message, avisos };
  if (!gravadas?.length) return { erro: FRASE_OP_MUDOU(String(opl.opl)), avisos };
  logChange({ module: setorOrigem === 'PCP' ? 'pcp' : setorOrigem === 'Telecom' ? 'telecom' : setorOrigem === 'Produção' ? 'producao' : 'almoxarifado', entityType: 'oples', entityId: opl.id, changeType: 'UPDATE',
    oldRow: { status_geral: opl.status_geral, status_almox: opl.status_almox }, newRow: upd, user: currentUser });
  const { error: erroLog } = await supabase.from('logs_movimentacao_opl').insert([{
    opl_id: opl.id, numero_opl: opl.opl, setor: setorDoHistorico,
    evento: kitPronto ? `Devolvida ao PCP porque o carro não chegou; o kit continua pronto. Motivo: ${texto}`
      : destino === 'almox'
      ? `Devolvida ao Almoxarifado para refazer o kiting. Motivo: ${texto}`
      : destino === 'comercial' ? `OP devolvida para Comercial. Motivo: ${texto}`
      : destino === 'pcp' ? `Devolvida ao PCP para rever a BOM. Motivo: ${texto}`
      : `Devolvida para Engenharia. Motivo: ${texto}`,
    status_anterior: opl.status_geral, status_novo: statusNovo,
    usuario_nome: currentUser?.nome, data_hora: agora,
  }]);
  if (erroLog) avisos.push(`O histórico da OP não recebeu a linha da devolução (${erroLog.message}).`);
  if (registraDevolucao(setorOrigem, destino) && (destino === 'pcp' || destino === 'comercial')) {
    const { error: erroReg } = await supabase.from('op_devolucoes').insert([{
      opl_id: opl.id, opl: String(opl.opl), origem: setorOrigem, destino, categoria: categoria || null, motivo: String(motivo || '').trim(), itens: itensApontados,
      veiculo_id: opl.veiculo_id || null, veiculo: String(opl.modelo || opl.veiculo || '').trim() || null, criado_por_nome: currentUser?.nome || null,
    }]);
    if (erroReg) avisos.push(`A categoria não foi registrada (${erroReg.message}): o PCP pode não ver o "Devolvida N×" desta vez.`);
    // 2.6: a devolução em lote avisa UMA vez no fim (`avisarDevolucaoDoLote`), não uma menção por unidade
    if (!semAviso) {
      const aviso = await avisarDaDevolucao({ op: opl, destino, setorOrigem, categoria, motivo: motivoDito, usuario: currentUser });
      if (aviso.erro) avisos.push(`A OP foi devolvida, mas o aviso a quem recebe não saiu: ${aviso.erro}`);
      else if (aviso.semHistorico) avisos.push(`O aviso saiu, mas o andamento da OP não foi gravado (${aviso.semHistorico}).`);
    }
  }
  if (destino === 'engenharia' || (destino === 'pcp' && !kitPronto)) {
    // A BOM vai ser revista: a lista de material daquela OP deixou de valer, e
    // segurar estoque com base nela travaria peça para as outras OPs sem razão.
    // Devolução ao Almoxarifado NÃO solta: ali a OP continua de pé, só o kit é
    // que vai ser refeito (regra definida com o usuário em 25/09/2026).
    const liberou = await liberarReservaDaOp({ oplId: opl.id, motivo: `BOM devolvida para ${destino === 'pcp' ? 'o PCP' : 'a Engenharia'}: ${texto}`, currentUser });
    // 7.x do Estoque (15/10/2026): o erro era ignorado — a OP voltava e o material continuava reservado para ela, segurando peça das outras OPs sem ninguém saber
    if (liberou?.erro) avisos.push('A OP foi devolvida, mas o material que ela tinha reservado NÃO foi liberado: ' + liberou.erro + '. Peça ao Almoxarifado para conferir as reservas.');
  }
  return { erro: null, avisos };
}

export function ModalDevolverOp({ opl, setorOrigem, destinos = ['almox'], currentUser, onClose, onFeito }: { opl: Opl; setorOrigem: string; destinos?: string[]; currentUser: UsuarioLogado; onClose: () => void; onFeito: () => void }) {
  const [destino, setDestino] = useState(destinos[0]);
  const [motivo, setMotivo] = useState('');
  const [categoria, setCategoria] = useState('');
  const [itens, setItens] = useState<ItemDaDevolucao[]>([]);
  const [salvando, setSalvando] = useState(false);
  const categorias = categoriasDaDevolucao(opl.status_geral, esperaCarroNaFabrica(opl), setorOrigem, destino);
  const kitPronto = voltaComKitPronto(destino, categoria);
  const descartadas = destino === 'almox' || kitPronto ? [] : partesQueSeraoDescartadas(partesDaAdaptacao(opl));   // OP mista: o que se perde
  const confirmar = async () => {
    const erroDaTela = erroDaDevolucao({ setorOrigem, destino, categoria, motivo });
    if (erroDaTela) { alert(erroDaTela); return; }
    if (await barradaPorPausa([opl])) return;
    setSalvando(true);
    const r = await devolverOp({ opl, destino, motivo: motivo.trim(), categoria: categoria || null, setorOrigem, currentUser, itens });
    setSalvando(false);
    if (r.erro) { alert(/^Não foi possível/.test(r.erro) ? r.erro : 'Não foi possível devolver: ' + r.erro); return; }
    if (r.avisos.length) mostrarAviso(r.avisos.join('\n'), 'erro');   // devolveu, mas algo à parte não gravou: fica na tela, vermelho
    onFeito();
  };
  // 12e51 (09/10/2026): só aparência — a janela passou para o molde do guia; destino, motivo obrigatório e o que é gravado não mudaram
  return (
    <div className="modal-overlay">
      <div className="modal-box acn-modal-cadastro acn-dvo-jan" role="dialog" aria-label={`Devolver OP ${opl.opl}`}>
        <div className="acn-modal-cab">
          <span className="modal-title">Devolver OP {opl.opl}</span>
        </div>
        <div className="acn-modal-corpo">
          <label className="acn-label">Para onde?</label>
          <div role="radiogroup" className="acn-dvo-opcoes">
            {destinos.map((k: string) => {
              const d = DESTINOS_DEVOLUCAO[k];
              const sel = destino === k;
              return (
                <label key={k} className={'acn-dvo-opcao' + (sel ? ' sel' : '')}>
                  <input type="radio" name="destino-devolucao" checked={sel} onChange={() => { setDestino(k); setCategoria(''); setItens([]); }} />
                  <span>
                    <strong>{k === 'pcp' && kitPronto ? 'PCP — esperar o carro' : d.rotulo}</strong>
                    <div className="acn-ajuda">{k === 'comercial' && setorOrigem === 'Telecom' ? 'OP de rádio que nasceu direto no Telecom e está com dado errado (itens vendidos, cliente, prazo). Volta ao Comercial corrigir; ao reenviar, volta direto para o Telecom, sem passar pelo PCP.' : k === 'pcp' && kitPronto ? 'A lista e o kit continuam como estão: a OP volta ao PCP com o kit pronto e ele libera a produção quando o carro chegar. O PCP é avisado.' : d.ajuda}</div>
                  </span>
                </label>
              );
            })}
          </div>
          {pedeCategoria(setorOrigem, destino) && (
            <>
              <label className="acn-label" htmlFor="dvo-categoria">Categoria *</label>
              <select id="dvo-categoria" className="acn-input" value={categoria} onChange={e => { setCategoria(e.target.value); setItens([]); }}>
                <option value="">Escolha…</option>
                {categorias.map(c => <option key={c.id} value={c.id}>{c.rotulo}</option>)}
              </select>
            </>
          )}
          {pedeItens(destino, categoria) && <ItensDaDevolucao bom={opl.bom_itens} itens={itens} onChange={setItens} />}
          <label className="acn-label">Motivo / problema identificado *</label>
          <textarea className="acn-input acn-dvo-motivo" rows={3} autoFocus value={motivo} onChange={e => setMotivo(e.target.value)} aria-label="Motivo da devolução"
            placeholder="Ex.: serial errado na unidade /02" />
          {descartadas.length > 0 && (
            <Faixa tom="erro">Esta OP é mista: ao devolver, o que já foi feito se perde e será refeito — {descartadas.join('; ')}.</Faixa>
          )}
        </div>
        <div className="acn-modal-rodape">
          <Botao variante="perigo" className="acn-dvo-confirma" disabled={salvando} onClick={confirmar}>
            {salvando ? 'Devolvendo...' : 'CONFIRMAR DEVOLUÇÃO'}
          </Botao>
          <Botao disabled={salvando} onClick={onClose}>Cancelar</Botao>
        </div>
      </div>
    </div>
  );
}
