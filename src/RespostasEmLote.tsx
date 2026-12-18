// ─────────────────────────────────────────────────────────────────────────────
// RESPONDER AS PERGUNTAS SOBRE O CARRO — EM LOTE, PARA OPs QUE JÁ EXISTEM
//
// As perguntas dos itens ("tem hack de teto?") são respondidas pelo vendedor na
// abertura da OP. Só que OP aberta ANTES de a pergunta existir (como o lote das
// 39 Renegade 4x4, pedido do usuário em 29/09/2026) ficava para sempre com a
// pergunta "sem resposta": a conferência da Engenharia só avisava, e não havia
// onde responder.
//
// Esta tela responde por várias OPs de uma vez, com a mesma ideia da abertura da
// OP em lote: um PADRÃO vale para todas, e cada carro que responde diferente vira
// uma EXCEÇÃO. Grava em `op_configuracao_respostas`, o mesmo lugar da abertura, e a
// conferência da BOM passa a calcular o material com essas respostas.
//
// Regras que a tela segue:
//  - só entram OPs com veículo do catálogo e com o Conjunto Elétrico na venda (é o
//    interruptor: sem ele não há material a montar, então não há o que perguntar);
//  - resposta "filha" cuja resposta-pai foi trocada é apagada, senão o material dela
//    continuaria entrando na BOM;
//  - o que o sistema já responde pela combinação de itens vendidos (botão "regra"
//    da Estrutura) fica marcado "o sistema já sabia" e não se muda aqui;
//  - troca de resposta que já estava gravada pede confirmação, e a BOM que a OP já
//    tenha montada NÃO muda sozinha (a tela avisa quantas são).
// ─────────────────────────────────────────────────────────────────────────────
import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { bancoOp as supabase } from './banco';
import { confirmar } from './Feedback';
import { Botao, Chips } from './Interface';
import Icone from './Icone';
import { mdiCarOutline, mdiAlertOutline } from '@mdi/js';
import type { UsuarioLogado } from './UsuarioLogado';
import {
  perguntasDaVenda, tipoDoVeiculo, donaDaPergunta, ehPerguntaDaOp, respostasAutomaticas, itensConjunto, vendaTemConjunto, completarItensPeloNome,
  podarRespostas, respostasDasOps,
  perguntaCabeNaVenda, ehQuantidade, valorDeQuantidade, respostaDeQuantidade, camposDaResposta,
} from './ConfigEstrutura';
import {
  lerBaseDaEstrutura, calcularDaEstrutura, diferencaDeMaterial, textoDaDiferenca, aplicarDiferencaNaBom,
  avisoDoQueNaoFoiTirado, situacaoParaTrocarResposta,
} from './CalculoDaEstrutura';
import { lerFoto } from './BomDefasada';   // PCP 3.4
import type { Opl } from './OpTipo';
import type { Livre } from './LivreTipos';
import type { PerguntaE, OpcaoE } from './EstruturaDominio';

const idsVendidos = (o: Livre | null | undefined) => (o?.itens_vendidos || []).filter((v: Livre) => !v?.sem_estrutura).map((v: Livre) => v.item_id).filter(Boolean).map(String);   // "Sem estrutura" (ventosa) não entra
// 15/10/2026: a pergunta da OP (sem item) vale para todas as OPs; as demais, só para as que venderam o item dono
// Etapa 2 (15/10/2026): e só as que a condição "só quando estes itens foram vendidos juntos" deixa valer para a venda desta OP
const perguntasDaOp = (perguntas: PerguntaE[], o: Livre) => {
  const ids = new Set<string>(idsVendidos(o));
  // 04/12/2026: `veiculo_tipo_da_op` (posto na leitura, abaixo) tira a pergunta "só para moto" da OP de carro; OP sem tipo conhecido mantém a pergunta
  return perguntas.filter((p: PerguntaE) => (ehPerguntaDaOp(p) || ids.has(String(p.item_id))) && perguntaCabeNaVenda(p, ids, o?.veiculo_tipo_da_op || null));
};
const restringir = (ps: PerguntaE[], mapa: Livre | null | undefined) => { const ok = new Set(ps.map((p: PerguntaE) => p.id)); const r: Livre = {}; Object.entries(mapa || {}).forEach(([k, v]) => { if (ok.has(k)) r[k] = v; }); return r; };
const rotuloDe = (perguntas: PerguntaE[], opcaoId: string) => { const q = valorDeQuantidade(opcaoId); if (q !== null) return String(q); for (const p of perguntas) { const o = (p.opcoes || []).find((x: OpcaoE) => x.id === opcaoId); if (o) return o.rotulo; } return '—'; };

/** Uma linha de OPs para o cabeçalho: "1673.2609/01 … 1673.2609/39 (39 OPs)". */
const resumoOps = (ops: Livre[]) => {
  // em ordem de número (a lista de origem não vem ordenada: apareceu "/31 … /30")
  const o = [...ops].sort((a, b) => String(a.opl).localeCompare(String(b.opl), 'pt-BR', { numeric: true }));
  return o.length <= 4 ? o.map(x => x.opl).join(', ') : `${o[0].opl} … ${o[o.length - 1].opl} (${o.length} OPs)`;
};

// escopo de módulo de propósito: declarado dentro do componente, remontaria os botões a cada clique
// 12e54 (09/10/2026): só aparência — as respostas viraram o seletor do guia (Chips); a pergunta cuja resposta o sistema já sabe trava o seletor
function ListaDePerguntas({ perguntas, efetivas, auto, onEscolher, resumo }: { perguntas: PerguntaE[]; efetivas: Livre; auto: Livre; onEscolher: (p: PerguntaE, o: OpcaoE | null | undefined) => unknown; resumo?: (p: PerguntaE) => React.ReactNode }) {
  const podadas = podarRespostas(perguntas, efetivas);
  const escolhidas = new Set(Object.values(podadas).filter(Boolean));
  const visiveis = perguntas.filter((p: PerguntaE) => !p.opcao_pai_id || escolhidas.has(p.opcao_pai_id));
  return (
    <>
      {visiveis.map((p: PerguntaE) => {
        const atual = podadas[p.id];
        const ehAuto = !!auto[p.id] && auto[p.id] === atual;
        const nota = resumo ? resumo(p) : '';
        return (
          <div key={p.id} className={'acn-rpl-pergunta' + (p.opcao_pai_id ? ' filha' : '')}>
            <div className="acn-rpl-texto">
              {p.texto}
              <span className="acn-rpl-item">({donaDaPergunta(p)})</span>
              {ehAuto && <span className="acn-rpl-auto">o sistema já sabia</span>}
            </div>
            {ehQuantidade(p) && (
              <input className="acn-input acn-rpl-qtd" type="text" inputMode="numeric" aria-label={p.texto} placeholder="quantidade"
                value={valorDeQuantidade(atual) ?? ''}
                onChange={(e) => {
                  const d = e.target.value.replace(/\D/g, '').slice(0, 4);
                  onEscolher(p, d === '' ? null : { id: respostaDeQuantidade(Number(d)) } as OpcaoE);
                }} />
            )}
            {!ehQuantidade(p) && (p.opcoes || []).length > 0 && (
              <Chips ativo={atual || ''} desativado={ehAuto} rotulo={p.texto}
                onChange={(id) => onEscolher(p, (p.opcoes || []).find((x: OpcaoE) => x.id === id))}
                itens={(p.opcoes || []).map((o: Livre) => ({ id: o.id, rotulo: o.rotulo }))} />
            )}
            {!ehQuantidade(p) && !(p.opcoes || []).length && <span className="acn-rpl-sem">pergunta sem respostas cadastradas</span>}
            {nota && <div className="acn-rpl-nota">{nota}</div>}
          </div>
        );
      })}
    </>
  );
}

/**
 * `aplicarNaBom` (etapa 4, 15/10/2026): quando a tela é aberta com a OP já com BOM montada fora de um editor de BOM (a OP aberta, no dossiê), a troca de resposta mostra
 * "sai este, entra aquele" e, com a confirmação, ajusta a BOM gravada. Dentro de um editor de BOM (PCP/Engenharia) fica desligado: ali o painel de conferência mostra a
 * diferença e aplica na lista da própria janela — gravar a BOM por aqui seria desfeito quando a janela salvasse a lista que ela tem na tela.
 */
export function RespostasEmLote({ ops, currentUser, onClose, onSalvo, aplicarNaBom = false, aceitaSemVeiculo = false }: { ops: Opl[]; currentUser: UsuarioLogado; onClose: () => void; onSalvo?: (...a: unknown[]) => unknown; aplicarNaBom?: boolean; aceitaSemVeiculo?: boolean }) {
  const [carregando, setCarregando] = useState(true);
  const [falha, setFalha] = useState('');
  const [perguntas, setPerguntas] = useState<PerguntaE[]>([]);
  const [salvas, setSalvas] = useState<Livre>({});          // opl_id → { pergunta_id → { opcao_id, automatica } }
  const [aplicaveis, setAplicaveis] = useState<Opl[]>([]);
  const [ignoradas, setIgnoradas] = useState<Livre>({ semVeiculo: 0, semConjunto: 0, bloqueadas: [] });
  const [padrao, setPadrao] = useState<Livre>({});          // pergunta_id → opcao_id, vale para todas
  const [excecoes, setExcecoes] = useState<Livre>({});      // opl_id → { pergunta_id → opcao_id }
  const [abertas, setAbertas] = useState<Livre>({});        // opl_id → mostrando as perguntas do carro
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState('');

  const chave = (ops || []).map((o: Livre) => o.id).join(',');

  useEffect(() => {
    let vivo = true;
    (async () => {
      try {
        setCarregando(true); setFalha('');
        const conj = await itensConjunto();
        const idsConj = conj.map(c => c.id);
        // a venda sem o vínculo com o cadastro é procurada pelo nome (OP A1741.2610, 27/10/2026); as OPs seguem na tela já com os itens ligados
        // 03/12/2026: o Comercial responde logo que a OP nasce em Empenhado, antes de escolher o veículo (`aceitaSemVeiculo`); as respostas guardam OP + pergunta, sem depender do carro
        const comVeiculo = await Promise.all((ops || []).filter((o) => aceitaSemVeiculo || o.veiculo_id).map(async (o) => ({ ...o, itens_vendidos: await completarItensPeloNome(o.itens_vendidos || []) })));
        const comConjunto = comVeiculo.filter(o => vendaTemConjunto(o.itens_vendidos || [], idsConj));
        // etapa 4 (15/10/2026): OP que já saiu do PCP ou tem material reservado não troca resposta por aqui (o Almoxarifado já trabalha com a lista dela)
        const situacao = await situacaoParaTrocarResposta(comConjunto);
        const ok = await Promise.all(comConjunto.filter(o => situacao.get(String(o.id))?.pode)
          .map(async (o) => ({ ...o, veiculo_tipo_da_op: await tipoDoVeiculo((o as Livre).veiculo_id) })));   // leitura recusada cai no catch e a tela avisa
        const bloqueadas = comConjunto.filter(o => !situacao.get(String(o.id))?.pode).map(o => ({ opl: o.opl, motivo: situacao.get(String(o.id))?.motivo }));
        const idsItens = [...new Set(ok.flatMap(idsVendidos))].filter(id => !idsConj.includes(id));
        const [ps, gravadas] = await Promise.all([
          perguntasDaVenda(idsItens),
          respostasDasOps(ok.map(o => o.id)),
        ]);
        if (!vivo) return;
        setAplicaveis(ok); setPerguntas(ps); setSalvas(gravadas);
        setIgnoradas({ semVeiculo: (ops || []).length - comVeiculo.length, semConjunto: comVeiculo.length - comConjunto.length, bloqueadas });
        // já vem preenchido o que TODAS as OPs que têm a pergunta já respondem igual (e não foi o sistema que respondeu)
        const pre: Livre = {};
        for (const p of ps) {
          const donas = ok.filter(o => perguntasDaOp(ps, o).some((x: PerguntaE) => x.id === p.id));
          if (!donas.length) continue;
          const regs = donas.map(o => gravadas[o.id]?.[p.id]);
          if (regs.every(r => r && !r.automatica) && new Set(regs.map(r => r.opcao_id)).size === 1) pre[p.id] = regs[0].opcao_id;
        }
        setPadrao(pre); setExcecoes({}); setAbertas({});
      } catch (e: any) { // any-ok: erro qualquer, só se lê a mensagem
        if (vivo) setFalha(e?.message || 'Não foi possível ler as perguntas.');
      } finally { if (vivo) setCarregando(false); }
    })();
    return () => { vivo = false; };
  }, [chave]);

  // o que o sistema já responde pela combinação de itens: só vale como "já sabia" na tela do padrão se for igual em todas
  const autoDaOp = (o: Opl) => respostasAutomaticas(perguntasDaOp(perguntas, o), idsVendidos(o));
  const autoComum = (() => {
    const comum: Livre = {};
    for (const p of perguntas) {
      const valores = aplicaveis.filter(o => perguntasDaOp(perguntas, o).some((x: PerguntaE) => x.id === p.id)).map(o => autoDaOp(o)[p.id]);
      if (valores.length && valores.every(v => v && v === valores[0])) comum[p.id] = valores[0];
    }
    return comum;
  })();

  // `o` nulo = o campo de quantidade foi esvaziado: a escolha sai do padrão/da exceção
  const semChave = (mapa: Livre, id: string) => { const c = { ...mapa }; delete c[id]; return c; };
  const escolherPadrao = (p: PerguntaE, o?: OpcaoE | null) => setPadrao(r => o ? ({ ...r, [p.id]: o.id }) : semChave(r, p.id));
  const escolherExcecao = (op: Opl, p: PerguntaE, o?: OpcaoE | null) => setExcecoes(r => ({ ...r, [op.id]: o ? { ...(r[op.id] || {}), [p.id]: o.id } : semChave(r[op.id] || {}, p.id) }));
  const voltarAoPadrao = (op: Opl) => { setExcecoes(r => { const c = { ...r }; delete c[op.id]; return c; }); setAbertas(a => ({ ...a, [op.id]: false })); };

  // quantas OPs já respondem a pergunta e como — só informação, para não trocar às cegas
  const resumoSalvo = (p: PerguntaE) => {
    const donas = aplicaveis.filter(o => perguntasDaOp(perguntas, o).some((x: PerguntaE) => x.id === p.id));
    if (!donas.length) return '';
    const cont: Record<string, number> = {}; let sem = 0;
    donas.forEach(o => { const r = salvas[o.id]?.[p.id]; if (!r) sem++; else cont[r.opcao_id] = (cont[r.opcao_id] || 0) + 1; });
    const partes = Object.entries(cont).map(([id, n]) => `${n} com "${rotuloDe(perguntas, id)}"`);
    if (sem) partes.push(`${sem} sem resposta`);
    return `Hoje, em ${donas.length} OP(s): ${partes.join(', ')}.`;
  };

  /** Monta o que seria gravado, sem gravar. */
  const montarPlano = () => {
    const linhas = [], apagar = [], historico = [];
    const finaisPorOp: Livre = {}, jaSalvasPorOp: Livre = {};   // para calcular a diferença na BOM (etapa 4)
    const agora = new Date().toISOString();
    const por = currentUser?.nome || currentUser?.email || '—';
    let trocadas = 0; const opsComTroca = new Set(); const opsComBom = new Set();
    for (const o of aplicaveis) {
      const ps = perguntasDaOp(perguntas, o);
      const auto = autoDaOp(o);
      const explicitas = { ...restringir(ps, padrao), ...restringir(ps, excecoes[o.id] || {}) };
      const jaSalvas: Livre = {}; Object.entries((salvas[o.id] || {}) as Livre).forEach(([pid, v]) => { jaSalvas[pid] = v.opcao_id; });
      const finais = podarRespostas(ps, { ...jaSalvas, ...auto, ...explicitas });
      const desta = [];
      for (const p of ps) {
        const nova = finais[p.id]; const antes = salvas[o.id]?.[p.id];
        if (!nova || (antes && antes.opcao_id === nova)) continue;
        linhas.push({ opl_id: o.id, item_id: p.item_id, pergunta_id: p.id, ...camposDaResposta(nova),
          automatica: !(p.id in explicitas), respondido_por: por, respondido_em: agora });
        desta.push(`${p.texto} → ${rotuloDe(perguntas, nova)}`);
        if (antes) { trocadas++; opsComTroca.add(o.id); }
      }
      const podadas = Object.keys(jaSalvas).filter(pid => ps.some((p: PerguntaE) => p.id === pid) && !finais[pid]);
      if (podadas.length) { apagar.push({ opl_id: o.id, perguntas: podadas }); desta.push(`${podadas.length} resposta(s) que dependiam de uma resposta trocada foram removidas`); }
      if (desta.length) {
        historico.push({ o, texto: desta.join('; ') });
        finaisPorOp[o.id] = finais; jaSalvasPorOp[o.id] = jaSalvas;
        if ((o.bom_itens || []).length) opsComBom.add(o.id);
      }
    }
    return { linhas, apagar, historico, trocadas, opsComTroca, opsComBom, finaisPorOp, jaSalvasPorOp };
  };

  const salvar = async () => {
    setErro('');
    const plano = montarPlano();
    if (!plano.linhas.length && !plano.apagar.length) { setErro('Nada mudou: escolha uma resposta antes de salvar.'); return; }
    // etapa 4: com a BOM já montada, calcula o material antes e depois da troca e mostra a diferença; a leitura que falhar para tudo (não grava às cegas)
    const difs: Livre[] = [];
    if (aplicarNaBom) {
      try {
        for (const { o } of plano.historico) {
          if (!(o.bom_itens || []).length) continue;
          const base = await lerBaseDaEstrutura(o);
          if (!base.aplicavel) continue;
          const dif = diferencaDeMaterial(
            calcularDaEstrutura(base, plano.jaSalvasPorOp[o.id]).linhas,
            calcularDaEstrutura(base, plano.finaisPorOp[o.id]).linhas);
          if (dif.length) difs.push({ o, dif, conjNome: base.conj?.[0]?.nome });
        }
      } catch (e: any) { // any-ok: erro qualquer, só se lê a mensagem
        setErro('Não foi possível calcular a diferença na BOM: ' + (e?.message || e) + '. Nada foi gravado.'); return; }
    }
    let aviso = `Gravar as respostas em ${plano.historico.length} OP(s)?`;
    if (plano.trocadas) aviso += `\n\n${plano.trocadas} resposta(s) que ${plano.opsComTroca.size} OP(s) já tinham vão ser TROCADAS.`;
    if (difs.length) {
      aviso += `\n\nA BOM mudaria assim:\n` + difs.slice(0, 6).map(d => `• ${d.o.opl}: ${textoDaDiferenca(d.dif)}`).join('\n') + (difs.length > 6 ? `\n… e mais ${difs.length - 6} OP(s)` : '');
    } else if (plano.opsComBom.size && !aplicarNaBom) {
      aviso += `\n\n${plano.opsComBom.size} destas OPs já têm a BOM montada: a BOM delas não muda sozinha. A resposta vale para a próxima conferência.`;
    } else if (plano.opsComBom.size) {
      aviso += `\n\nO material calculado não muda: a BOM continua como está.`;
    }
    if (!await confirmar(aviso)) return;
    // a BOM só muda com uma segunda confirmação: dá para gravar as respostas e deixar a lista como está
    const aplicarBom = difs.length > 0 && await confirmar(`Atualizar também a BOM de ${difs.length} OP(s) agora?\n\nTira da lista só o que saiu (até o que ela tem) e põe o que entrou; o que foi ajustado à mão não muda. Se cancelar aqui, só as respostas são gravadas e a BOM continua como está.`);
    setSalvando(true);
    try {
      for (let i = 0; i < plano.linhas.length; i += 500) {
        const { error } = await supabase.from('op_configuracao_respostas')
          .upsert(plano.linhas.slice(i, i + 500), { onConflict: 'opl_id,pergunta_id' });
        if (error) throw new Error(error.message);
      }
      for (const a of plano.apagar) {
        const { error } = await supabase.from('op_configuracao_respostas').delete().eq('opl_id', a.opl_id).in('pergunta_id', a.perguntas);
        if (error) throw new Error(error.message);
      }
      // histórico de cada OP (mesmo padrão dos outros eventos sem mudança de etapa: status antes = status depois)
      const agora = new Date().toISOString();
      const { error: eh } = await supabase.from('logs_movimentacao_opl').insert(plano.historico.map(({ o, texto }) => ({
        opl_id: o.id, numero_opl: o.opl, setor: currentUser?.perfil || 'Engenharia',
        evento: `Respostas sobre o carro registradas: ${texto}`.slice(0, 900),
        status_anterior: o.status_geral, status_novo: o.status_geral,
        usuario_nome: (currentUser?.nome || null) as string, usuario_email: currentUser?.email || null, data_hora: agora,
      })));
      if (eh) console.warn('Histórico das respostas não gravado:', eh.message);
      // etapa 4: ajusta a BOM gravada; relê a lista na hora (pode ter sido mexida depois que a tela abriu) e cada falha é dita
      const falhasBom: string[] = [];
      if (aplicarBom) {
        for (const { o, dif, conjNome } of difs) {
          const { data: atual, error: er } = await supabase.from('oples').select('bom_itens,bom_estrutura').eq('id', o.id).maybeSingle();
          if (er || !atual) { falhasBom.push(`${o.opl}: não foi possível ler a BOM (${er?.message || 'sem resposta'})`); continue; }
          const r = aplicarDiferencaNaBom(atual.bom_itens || [], dif, conjNome);
          // 3.4: a foto anda junto com a lista, pela mesma diferença (o que mudou na estrutura e não foi aplicado continua sendo avisado)
          const foto = lerFoto(atual.bom_estrutura);
          const { error: eu } = await supabase.from('oples').update({ bom_itens: r.bom, ...(foto ? { bom_estrutura: { ...foto, linhas: aplicarDiferencaNaBom(foto.linhas, dif, conjNome).bom } } : {}) }).eq('id', o.id);
          if (eu) { falhasBom.push(`${o.opl}: a BOM não foi gravada (${eu.message})`); continue; }
          const { error: el } = await supabase.from('logs_movimentacao_opl').insert([{
            opl_id: o.id, numero_opl: o.opl, setor: currentUser?.perfil || 'Engenharia',
            evento: `BOM ajustada pela troca de respostas: ${textoDaDiferenca(dif)}`.slice(0, 900),
            status_anterior: o.status_geral, status_novo: o.status_geral,
            usuario_nome: (currentUser?.nome || null) as string, usuario_email: currentUser?.email || null, data_hora: agora,
          }]);
          if (el) console.warn('Histórico do ajuste da BOM não gravado:', el.message);
          const nao = avisoDoQueNaoFoiTirado(r.naoAchou);
          if (nao) falhasBom.push(`${o.opl}: ${nao}`);
        }
      }
      if (falhasBom.length) alert('As respostas foram gravadas, mas a BOM pede atenção:\n' + falhasBom.join('\n'));
      onSalvo?.();
      onClose?.();
    } catch (e: any) { // any-ok: erro qualquer, só se lê a mensagem
      // gravar é idempotente (upsert por OP + pergunta): repetir o clique completa o que faltou
      setErro('Não foi possível gravar tudo: ' + (e?.message || e) + '. Clique em salvar de novo — o que já entrou não duplica.');
    } finally { setSalvando(false); }
  };

  const efetivaPadrao = { ...autoComum, ...padrao };
  const total = aplicaveis.length;

  return createPortal(
    <div className="modal-overlay acn-rpl-ov">
      <div className="modal-box acn-modal-cadastro acn-rpl-jan" role="dialog" aria-label="Responder as perguntas sobre o carro">
        <div className="acn-modal-cab">
          <span className="modal-title"><Icone path={mdiCarOutline} size={18} />Responder as perguntas sobre o carro</span>
        </div>
        <div className="acn-modal-corpo acn-rpl-corpo">
          <div className="acn-ajuda">
            {resumoOps(ops || [])}. Estas respostas escolhem o material de instalação que a conferência da BOM calcula
            para o carro. {aceitaSemVeiculo
              ? 'Responda de acordo com os itens vendidos; antes de a OP seguir ao PCP, o veículo do catálogo também precisa estar escolhido em "Editar".'
              : 'Quem responde é, normalmente, o vendedor na abertura da OP; esta tela serve para as OPs abertas antes de a pergunta existir.'}
          </div>

          {carregando && <div className="acn-rpl-info">Lendo as perguntas dos itens vendidos…</div>}
          {falha && <div className="acn-rpl-erro">{falha}</div>}

          {!carregando && !falha && (
            <>
              {(ignoradas.semVeiculo > 0 || ignoradas.semConjunto > 0 || ignoradas.bloqueadas.length > 0) && (
                <div className="acn-rpl-aviso">
                  {ignoradas.semVeiculo > 0 && <div>{ignoradas.semVeiculo} OP(s) ficam de fora: sem veículo do catálogo.</div>}
                  {ignoradas.bloqueadas.length > 0 && (
                    <div>
                      {ignoradas.bloqueadas.length} OP(s) ficam de fora e não trocam resposta por aqui: {ignoradas.bloqueadas.slice(0, 4).map((b: Livre) => `${b.opl} (${b.motivo})`).join(', ')}
                      {ignoradas.bloqueadas.length > 4 ? ` … e mais ${ignoradas.bloqueadas.length - 4}` : ''}. Para trocar, devolva a OP ao PCP ("PCP — rever a BOM"): ela volta sem BOM e solta a reserva.
                    </div>
                  )}
                  {ignoradas.semConjunto > 0 && <div>{ignoradas.semConjunto} OP(s) ficam de fora: a venda não leva o Conjunto Elétrico (sem ele não há material a montar).</div>}
                </div>
              )}

              {!total && <div className="acn-rpl-info neutro">Nenhuma das OPs pode trocar resposta agora: precisa ter {aceitaSemVeiculo ? '' : 'veículo do catálogo, '}Conjunto Elétrico na venda e ainda não ter saído do PCP.</div>}

              {total > 0 && !perguntas.length && (
                <div className="acn-rpl-info neutro">
                  Nenhuma pergunta da OP nem de item vendido destas OPs está cadastrada. Cadastre em Administração → Estruturas (Passo 3 do manual).
                </div>
              )}

              {total > 0 && perguntas.length > 0 && (
                <>
                  <div className="acn-rpl-padrao">
                    <div className="acn-rpl-padrao-tit">
                      PARA TODAS AS {total} OPs
                    </div>
                    {/* só as perguntas que alguma destas OPs comporta: a condição "itens vendidos juntos" tira as demais (etapa 2) */}
                    <ListaDePerguntas perguntas={perguntas.filter(p => aplicaveis.some(o => perguntasDaOp(perguntas, o).some((x: PerguntaE) => x.id === p.id)))}
                      efetivas={efetivaPadrao} auto={autoComum}
                      onEscolher={escolherPadrao} resumo={resumoSalvo} />
                  </div>

                  <details className="acn-rpl-detalhes" open={Object.keys(excecoes).length > 0}>
                    <summary className="acn-rpl-resumo">
                      Algum carro responde diferente? {Object.keys(excecoes).length > 0 && `(${Object.keys(excecoes).length} exceção(ões))`}
                    </summary>
                    <div className="acn-rpl-lista">
                      {aplicaveis.map(o => {
                        const ps = perguntasDaOp(perguntas, o);
                        const ex = excecoes[o.id];
                        return (
                          <div key={o.id} className="acn-rpl-linha">
                            <div className="acn-rpl-linha-cab">
                              <span className="acn-rpl-linha-nome"><b>{o.opl}</b> <span className={ex ? 'acn-rpl-dif' : 'acn-rpl-igual'}>{ex ? 'responde diferente' : 'igual ao padrão'}</span></span>
                              {ex && <Botao variante="discreto" pequeno className="acn-rpl-link" onClick={() => voltarAoPadrao(o)}>voltar ao padrão</Botao>}
                              {!abertas[o.id] && <Botao variante="discreto" pequeno className="acn-rpl-link" onClick={() => setAbertas(a => ({ ...a, [o.id]: true }))}>responder diferente</Botao>}
                            </div>
                            {abertas[o.id] && (
                              <div className="acn-rpl-exc">
                                <ListaDePerguntas perguntas={ps}
                                  efetivas={{ ...autoDaOp(o), ...restringir(ps, padrao), ...restringir(ps, ex || {}) }}
                                  auto={autoDaOp(o)} onEscolher={(p: PerguntaE, op?: OpcaoE | null) => escolherExcecao(o, p, op)} />
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </details>
                </>
              )}
            </>
          )}

          {erro && <div className="acn-rpl-erro caixa">{erro}</div>}
        </div>

        <div className="acn-modal-rodape">
          <Botao variante="primario" className="acn-rpl-salvar"
            onClick={salvar} disabled={salvando || carregando || !total || !perguntas.length}>
            {salvando ? 'Gravando…' : `Salvar as respostas em ${total} OP(s)`}
          </Botao>
          <Botao onClick={onClose} disabled={salvando}>Fechar</Botao>
        </div>
      </div>
    </div>,
    document.body,
  );
}

/**
 * Aviso para a liberação de BOM em LOTE: a mesma BOM vai para todas as OPs marcadas, então
 * respostas diferentes entre elas fariam uma receber material que não é o dela.
 */
export function AvisoRespostasDiferentes({ ops, refOpl, versao = 0 }: { ops: Opl[]; refOpl?: string; versao?: number }) {
  const [grupos, setGrupos] = useState(0);
  const chave = (ops || []).map((o: Livre) => o.id).join(',') + '|' + versao;   // `versao` sobe quando as respostas mudam
  useEffect(() => {
    let vivo = true;
    (async () => {
      try {
        if ((ops || []).length < 2) { setGrupos(0); return; }
        const r = await respostasDasOps(ops.map((o: Livre) => o.id));
        const assinaturas = new Set(ops.map((o: Livre) => Object.entries(r[o.id] || {}).map(([p, v]) => `${p}:${v.opcao_id}`).sort().join('|')));
        if (vivo) setGrupos(assinaturas.size);
      } catch { if (vivo) setGrupos(0); }
    })();
    return () => { vivo = false; };
  }, [chave]);
  if (grupos < 2) return null;
  return (
    <div className="acn-rpl-aviso acn-rpl-aviso-lote">
      <Icone path={mdiAlertOutline} size={14} /> As OPs marcadas têm <b>respostas diferentes sobre o carro</b> ({grupos} combinações). O material calculado abaixo é o da <b>{refOpl}</b>,
      e a mesma BOM vai para todas — desmarque as que respondem diferente e libere-as à parte.
    </div>
  );
}
