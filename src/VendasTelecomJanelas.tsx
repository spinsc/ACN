// Janelas da aba Vendas do Telecom (separadas da tela em 25/12/2026, etapa 6 do visual novo): contato e andamento, enviar proposta, cotação, pedido fechado e perda ou desistência.
import { explicarErroDoBanco } from './ErroDoBanco';
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { bancoCrm as supabase } from './banco';
import { logChange } from './AuditSystem';
import { mostrarAviso, type Tom } from './Feedback';
import { CampoTelefone } from './CampoTelefone';
import FormacaoPrecosTab from './FormacaoPrecosTab';
import { Botao, Chips, Faixa, hojeISO } from './Interface';
import { ParteVn } from './VisualNovo';
import { JanelaVn } from './VisualNovoJanela';
import { buscarPorPalavras } from './SearchUtils';
import { podeAlterarNumeroOplPv } from './utils/permissoes';
import MencaoTextarea, { salvarMencoes } from './MencaoTextarea';
import { mdiPlus, mdiCheck, mdiTrashCanOutline } from '@mdi/js';
import {
  TEMPERATURAS, FORM_VAZIO, formDoCard, erroDoCard, camposDoCard, payloadDoCardNovo, pvDe, erroDoEnvioDaProposta, textoDoHistorico, EMPRESAS_DA_VENDA, erroDoPedidoFechado,
  itensDoTexto, textoDosItens, type ItemDoCliente,
} from './VendasTelecom';
import { CampoMoeda } from './CampoMoeda';
import type { UsuarioLogado } from './UsuarioLogado';
import type { Database } from './banco/tipos.crm';
import { useCancelamentoDoCard } from './CancelamentoVendaTela';
import type { CardCrm, EstagioCrm } from './CrmTipos';

/** a etapa do funil, só com o que a aba lê */
export type EstagioDaVenda = Pick<EstagioCrm, 'id' | 'nome' | 'tipo' | 'ordem'>;
type LinhaDoHistorico = Database['public']['Tables']['crm_historico']['Row'];
type ItemDoCadastro = { id: string; codigo: string | null; nome: string; unidade: string | null };

/** a função `umaVez` do cartão: uma ação por vez em cada botão que grava */
export type UmaVez = <A extends unknown[], R>(chave: string, fn: (...a: A) => Promise<R>) => (...args: A) => Promise<R | undefined>;

const agoraISO = () => new Date().toISOString();

/** O andamento do contato: a mesma tabela de histórico do CRM. `versao` relê (o detalhe acompanha o que a janela gravou). */
export function useHistoricoDoContato(card: CardCrm | null, versao?: unknown) {
  const [historico, setHistorico] = useState<LinhaDoHistorico[]>([]);
  const [erroHistorico, setErroHistorico] = useState('');
  const lerHistorico = useCallback(async () => {
    if (!card) return;
    const { data, error } = await supabase.from('crm_historico').select('*').eq('oportunidade_id', card.id).order('criado_em', { ascending: false }).limit(100);
    if (error) { setErroHistorico(explicarErroDoBanco(error)); return; }
    setErroHistorico(''); setHistorico(data || []);
  }, [card?.id]);
  useEffect(() => { lerHistorico(); }, [lerHistorico, versao]);
  return { historico, erroHistorico, lerHistorico };
}

export function AndamentoDoContato({ historico, erroHistorico }: { historico: LinhaDoHistorico[]; erroHistorico: string }) {
  return (
    <>
      {erroHistorico && <Faixa tom="erro">Não consegui ler o andamento ({erroHistorico}).</Faixa>}
      <div className="acn-vtel-historico">
        {historico.map(h => (
          <div key={h.id} className={'acn-vtel-hist-linha' + (h.tipo === 'status_change' ? ' etapa' : '')}>
            <div className="acn-vtel-hist-quem">{h.usuario_nome || '—'} · {h.criado_em ? new Date(h.criado_em).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : ''}</div>
            <div>{textoDoHistorico(h)}</div>
          </div>
        ))}
        {!historico.length && !erroHistorico && <div className="acn-vtel-col-vazia">Nenhuma anotação ainda.</div>}
      </div>
    </>
  );
}

/** Campo de descrição do item com busca no Cadastro de itens (pedido do usuário em 04/11/2026): digitar livre continua valendo; ao digitar 2 letras ou mais aparecem os itens do cadastro (código ou nome, sem acento) e escolher um preenche a descrição com o nome dele. Só texto: o card guarda o mesmo texto de sempre. */
function BuscaItemDoCadastro({ valor, rotulo, onTexto, onEscolher, onEnter }: { valor: string; rotulo: string; onTexto: (v: string) => void; onEscolher: (item: ItemDoCadastro) => void; onEnter: () => void }) {
  const [sugestoes, setSugestoes] = useState<ItemDoCadastro[]>([]);
  const [aberto, setAberto] = useState(false);
  const [falhou, setFalhou] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const seq = useRef(0);
  const caixa = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const fora = (e: MouseEvent) => { if (caixa.current && !caixa.current.contains(e.target as Node)) setAberto(false); };
    document.addEventListener('mousedown', fora);
    return () => { document.removeEventListener('mousedown', fora); clearTimeout(timer.current!); };
  }, []);
  const buscar = async (q: string) => {
    const minha = ++seq.current;
    if (q.trim().length < 2) { setSugestoes([]); setAberto(false); setFalhou(false); return; }
    const { data, error } = await buscarPorPalavras(supabase.from('cadastro_itens').select('id,codigo,nome,unidade'), ['nome_norm', 'codigo_norm'], q).order('nome').limit(8);
    if (minha !== seq.current) return;   // chegou uma resposta de uma digitação mais antiga
    // leitura recusada não vira "nenhum item": a pessoa continua podendo digitar livre e é avisada
    setFalhou(!!error);
    setSugestoes(error ? [] : (data || []));
    setAberto(true);
  };
  const digitou = (v: string) => { onTexto(v); clearTimeout(timer.current!); timer.current = setTimeout(() => buscar(v), 300); };
  return (
    <div ref={caixa} className="acn-dmi-busca">
      <input className="acn-input" value={valor} placeholder="Digite ou busque no cadastro de itens" aria-label={rotulo} autoComplete="off"
        onChange={e => digitou(e.target.value)}
        onFocus={() => (sugestoes.length || falhou) && setAberto(true)}
        onKeyDown={e => { if (e.key === 'Escape') setAberto(false); if (e.key === 'Enter') { e.preventDefault(); setAberto(false); onEnter(); } }} />
      {aberto && (sugestoes.length > 0 || falhou) && (
        <div className="acn-dmi-sugestoes" data-teste="vtel-sugestoes">
          {falhou && <div className="acn-dmi-sug">Não foi possível buscar no cadastro agora; pode digitar o item à mão.</div>}
          {sugestoes.map(s => (
            <div key={s.id} className="acn-dmi-sug" onMouseDown={() => { clearTimeout(timer.current!); seq.current++; setAberto(false); setSugestoes([]); onEscolher(s); }}>
              <span className="acn-dmi-tipo item">ITEM</span>
              {s.codigo && <span className="acn-dmi-cod">{s.codigo}</span>}
              <span className="acn-dmi-nome">{s.nome}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/** "O que o cliente precisa": uma linha por item (quantidade e descrição), em vez de uma caixa de texto. Guarda o mesmo texto de antes (VendasTelecom.ts, itensDoTexto). */
function ItensDoCliente({ valor, onChange }: { valor: string; onChange: (texto: string) => void }) {
  const [linhas, setLinhas] = useState(() => { const l = itensDoTexto(valor); return l.length ? l : [{ qtd: '', descricao: '' }]; });
  const [foco, setFoco] = useState<number | null>(null);
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  useEffect(() => { if (foco != null) { refs.current[foco]?.focus(); setFoco(null); } }, [foco, linhas.length]);
  const mudar = (novas: ItemDoCliente[]) => { setLinhas(novas); onChange(textoDosItens(novas)); };
  const trocar = (i: number, campo: string, v: string) => mudar(linhas.map((l, j) => j === i ? { ...l, [campo]: campo === 'qtd' ? v.replace(/\D/g, '').slice(0, 5) : v } : l));
  const acrescentar = () => { mudar([...linhas, { qtd: '', descricao: '' }]); setFoco(linhas.length); };
  const tirar = (i: number) => mudar(linhas.length > 1 ? linhas.filter((_, j) => j !== i) : [{ qtd: '', descricao: '' }]);
  return (
    <div className="acn-vtel-itens" role="group" aria-labelledby="vt-obj-rot">
      <div className="acn-label" id="vt-obj-rot">O que o cliente precisa (itens de telecom)</div>
      {linhas.map((l, i) => (
        <div key={i} className="acn-vtel-item">
          <input ref={el => { refs.current[i] = el; }} className="acn-input" inputMode="numeric" value={l.qtd} placeholder="Qtd" aria-label={`Quantidade do item ${i + 1}`} onChange={e => trocar(i, 'qtd', e.target.value)} />
          <BuscaItemDoCadastro valor={l.descricao} rotulo={`Descrição do item ${i + 1}`} onTexto={v => trocar(i, 'descricao', v)} onEnter={() => { if (l.descricao.trim()) acrescentar(); }}
            onEscolher={it => mudar(linhas.map((x, j) => j === i ? { ...x, descricao: it.nome, qtd: x.qtd || '1' } : x))} />
          <Botao pequeno variante="discreto" icone={mdiTrashCanOutline} title="Tirar este item" aria-label={`Tirar o item ${i + 1}`} onClick={() => tirar(i)} />
        </div>
      ))}
      <div><Botao pequeno icone={mdiPlus} onClick={acrescentar}>Adicionar item</Botao></div>
    </div>
  );
}

// ── Contato novo ou aberto: dados do cliente, próximo contato e o andamento (a mesma tabela de histórico do CRM) ──
export function JanelaDoContato({ card, encerrado, currentUser, umaVez, estagioLeadId, onFechar, onGravado }: { card: CardCrm | null; encerrado: boolean; currentUser: UsuarioLogado; umaVez: UmaVez; estagioLeadId?: string; /** `anotou`: gravou anotação nesta abertura, então a lista precisa reler */ onFechar: (anotou: boolean) => void; onGravado: () => unknown }) {
  const [form, setForm] = useState(card ? formDoCard(card) : { ...FORM_VAZIO });
  const [salvando, setSalvando] = useState(false);
  const { historico, erroHistorico, lerHistorico } = useHistoricoDoContato(card);
  const [nota, setNota] = useState('');
  const [anotou, setAnotou] = useState(false);
  const set = (k: string, v: unknown) => setForm(f => ({ ...f, [k]: v }));

  const gravar = umaVez('gravar-contato', async () => {
    const msg = erroDoCard(form, { encerrado }); if (msg) { mostrarAviso(msg, 'atencao'); return; }
    if (!card && !estagioLeadId) { mostrarAviso('Não encontrei a etapa Lead do funil. Feche e abra a aba de novo.', 'erro'); return; }
    setSalvando(true);
    if (!card) {
      const p = payloadDoCardNovo(form, estagioLeadId!, currentUser);
      const { data, error } = await supabase.from('crm_oportunidades').insert(p as any).select('id').single(); // any-ok: payload montado em tempo de execução
      setSalvando(false);
      if (error || !data?.id) { mostrarAviso('Não foi possível gravar o contato: ' + (error ? explicarErroDoBanco(error) : 'sem resposta') + ' Nada foi lançado; tente de novo.', 'erro'); return; }
      logChange({ module: 'crm', entityType: 'crm_oportunidades', entityId: data.id, changeType: 'CREATE', newRow: p, user: currentUser });
      mostrarAviso('Contato lançado em Lead.', 'ok');
    } else {
      const campos = camposDoCard(form);
      const { data, error } = await supabase.from('crm_oportunidades').update({ ...campos, atualizado_em: agoraISO() } as any).eq('id', card.id).select('id'); // any-ok: campos montados em tempo de execução (só as colunas editadas)
      setSalvando(false);
      if (error || !data?.length) { mostrarAviso('Não foi possível gravar o contato: ' + (error ? explicarErroDoBanco(error) : 'o registro não foi encontrado.'), 'erro'); return; }
      logChange({ module: 'crm', entityType: 'crm_oportunidades', entityId: card.id, changeType: 'UPDATE', oldRow: card, newRow: campos, user: currentUser });
    }
    await onGravado();
  });

  const anotar = umaVez('anotar-contato', async () => {
    const texto = nota.trim(); if (!texto || !card) return;
    const { error } = await supabase.from('crm_historico').insert({
      oportunidade_id: card.id, tipo: 'observacao', texto, usuario_nome: currentUser?.nome || currentUser?.email || 'Usuário', criado_em: agoraISO(),
    });
    if (error) { mostrarAviso('Não foi possível gravar a anotação: ' + explicarErroDoBanco(error) + ' O texto continua na caixa.', 'erro'); return; }
    await salvarMencoes({
      texto, mencionanteId: String(currentUser?.id || ''), mencionanteNome: currentUser?.nome || 'Sistema', contexto: 'crm', contextoId: String(card.id),
      contextoDescricao: `Vendas do Telecom: ${card.orgao || card.titulo || '—'}`, campo: 'andamento_crm', abaDestino: 'crm',
    });
    // a anotação conta como movimento do contato: ele deixa de aparecer como parado
    await supabase.from('crm_oportunidades').update({ atualizado_em: agoraISO() }).eq('id', card.id);
    setNota(''); setAnotou(true); await lerHistorico();
  });

  return (
    <JanelaVn titulo={card ? card.orgao || 'Contato' : 'Novo contato'} sub={card?.titulo} nome={card ? 'Contato' : 'Novo contato'} teste="vtel-janela" tamanho={card ? 'grande' : 'media'} onFechar={() => { if (!salvando) onFechar(anotou); }}
      rodape={<>
        <Botao onClick={() => onFechar(anotou)} disabled={salvando}>Fechar</Botao>
        <Botao data-acn-salvar variante="primario" icone={mdiCheck} onClick={gravar} disabled={salvando}>{salvando ? 'Gravando…' : card ? 'Gravar' : 'Lançar contato'}</Botao>
      </>}
      lado={card ? (
        <div className="acn-vtel-andamento" data-teste="vtel-andamento">
          <ParteVn titulo="Andamento">
            <MencaoTextarea rows={3} value={nota} placeholder="Anote a conversa, o que o cliente pediu, o que ficou combinado… Use @ para chamar alguém." onChange={setNota} />
            <Botao pequeno icone={mdiCheck} disabled={!nota.trim()} onClick={anotar}>Salvar anotação</Botao>
            <AndamentoDoContato historico={historico} erroHistorico={erroHistorico} />
          </ParteVn>
        </div>
      ) : undefined}>
      <div className="acn-form-cheio">
        <div className="acn-vtel-linha2">
          <div className="form-group"><label className="acn-label" htmlFor="vt-orgao">Cliente *</label>
            <input id="vt-orgao" className="acn-input" value={form.orgao} placeholder="Shopping, condomínio, empresa…" onChange={e => set('orgao', e.target.value)} autoFocus={!card} /></div>
          <div className="form-group"><label className="acn-label" htmlFor="vt-titulo">Assunto *</label>
            <input id="vt-titulo" className="acn-input" value={form.titulo} placeholder="Ex.: rádios para a equipe de segurança" onChange={e => set('titulo', e.target.value)} /></div>
        </div>
        <ItensDoCliente key={card?.id || 'novo'} valor={form.objeto_principal} onChange={t => set('objeto_principal', t)} />
        <ParteVn titulo="Contato do cliente (nome e telefone ou e-mail)">
          <div className="acn-vtel-linha3">
            <div className="form-group"><label className="acn-label" htmlFor="vt-nome">Nome{encerrado ? '' : ' *'}</label>
              <input id="vt-nome" className="acn-input" value={form.nome_contato} onChange={e => set('nome_contato', e.target.value)} /></div>
            <div className="form-group"><label className="acn-label" htmlFor="vt-tel">Telefone</label>
              <CampoTelefone id="vt-tel" valor={form.contato} onChange={v => set('contato', v)} /></div>
            <div className="form-group"><label className="acn-label" htmlFor="vt-mail">E-mail</label>
              <input id="vt-mail" className="acn-input" type="email" value={form.contato_email} onChange={e => set('contato_email', e.target.value)} /></div>
          </div>
        </ParteVn>
        <ParteVn titulo="Venda e próximo contato">
          <div className="acn-vtel-linha3">
            <div className="form-group"><label className="acn-label" htmlFor="vt-valor">Valor estimado (R$)</label>
              <CampoMoeda id="vt-valor" className="acn-input" value={form.valor} placeholder="0,00" onChange={reais => set('valor', reais)} /></div>
            <div className="form-group"><label className="acn-label" htmlFor="vt-prox">Próximo contato</label>
              <input id="vt-prox" className="acn-input" type="date" value={form.prox_contato} onChange={e => set('prox_contato', e.target.value)} /></div>
            <div className="form-group"><label className="acn-label" htmlFor="vt-hora">Horário</label>
              <input id="vt-hora" className="acn-input" type="time" value={form.hora_prox_contato} onChange={e => set('hora_prox_contato', e.target.value)} /></div>
          </div>
          <div className="form-group"><span className="acn-label">Temperatura</span>
            <Chips ativo={form.temperatura} onChange={v => set('temperatura', form.temperatura === v ? '' : v)} rotulo="Temperatura do lead" itens={TEMPERATURAS.map(t => ({ id: t.id, rotulo: t.rotulo }))} /></div>
        </ParteVn>
      </div>
    </JanelaVn>
  );
}

// ── Enviar a proposta: o CRM exige PV de 4 dígitos, temperatura e o próximo contato; a agenda e o histórico acompanham ──
export function JanelaEnvioDaProposta({ card, currentUser, umaVez, estagioEnviadoId, nomeEtapa, onFechar, onGravado }: { card: CardCrm; currentUser: UsuarioLogado; umaVez: UmaVez; estagioEnviadoId?: string; nomeEtapa?: string; onFechar: () => void; onGravado: () => unknown }) {
  const [pv, setPv] = useState(card.numero_pv || '');
  const [temp, setTemp] = useState(card.temperatura || '');
  const [dia, setDia] = useState(card.prox_contato && card.prox_contato >= hojeISO() ? card.prox_contato : '');
  const [hora, setHora] = useState(card.hora_prox_contato ? String(card.hora_prox_contato).slice(0, 5) : '');
  const [salvando, setSalvando] = useState(false);
  // PV já atribuído: só quem tem poder de gerente troca (a mesma regra do CRM; o banco é conferido de novo ao gravar)
  const pvTravado = !!String(card.numero_pv || '').trim() && !podeAlterarNumeroOplPv(currentUser);

  const confirmar = umaVez('enviar-proposta', async () => {
    const msg = erroDoEnvioDaProposta({ pv, temperatura: temp, data: dia }); if (msg) { mostrarAviso(msg, 'atencao'); return; }
    if (!estagioEnviadoId) { mostrarAviso('Não encontrei a etapa Enviado do funil. Feche e abra a aba de novo.', 'erro'); return; }
    const numero = pvDe(pv);
    setSalvando(true);
    const parar = (m: string, tom: Tom = 'erro') => { setSalvando(false); mostrarAviso(m, tom); };
    if (!podeAlterarNumeroOplPv(currentUser)) {
      const { data: gravado, error } = await supabase.from('crm_oportunidades').select('numero_pv').eq('id', card.id).maybeSingle();
      if (error) return parar('Não foi possível conferir o PV gravado: ' + explicarErroDoBanco(error));
      const salvo = String(gravado?.numero_pv || '').trim();
      if (salvo && salvo !== numero) return parar(`O PV ${salvo} já foi atribuído a este contato. Só administradores e gerentes podem alterar o número do PV.`, 'atencao');
    }
    const { data: dup, error: errDup } = await supabase.from('crm_oportunidades').select('id,titulo').eq('numero_pv', numero).neq('id', card.id).maybeSingle();
    if (errDup) return parar('Não foi possível conferir se o PV já existe: ' + explicarErroDoBanco(errDup));
    if (dup) return parar(`O PV ${numero} já está em uso em "${dup.titulo}". Informe outro número.`, 'atencao');

    const campos = { estagio_id: estagioEnviadoId, numero_pv: numero, temperatura: temp, prox_contato: dia, hora_prox_contato: hora || null, atualizado_em: agoraISO() };
    // só grava se o contato ainda está na etapa em que a tela o mostrou (outra pessoa pode tê-lo movido)
    const { data: ok, error: errCard } = await supabase.from('crm_oportunidades').update(campos).eq('id', card.id).eq('estagio_id', card.estagio_id!).select('id');
    if (errCard || !ok?.length) return parar('Não foi possível enviar a proposta: ' + (errCard ? explicarErroDoBanco(errCard) : 'o contato mudou de etapa enquanto a janela estava aberta; atualize a tela.'));
    logChange({ module: 'crm', entityType: 'crm_oportunidades', entityId: card.id, changeType: 'UPDATE', oldRow: card, newRow: campos, user: currentUser });

    const faltou: string[] = [];
    const { error: errAgenda } = await supabase.from('agenda_compromissos').insert([{
      setor: 'comercial', usuario_email: currentUser?.email, usuario_nome: card.responsavel_nome || currentUser?.nome,
      titulo: `Contato — ${card.titulo}`, descricao: `PV ${numero} · Temperatura: ${temp}`,
      data_hora: new Date(`${dia}T${hora || '09:00'}:00`).toISOString(),
    }]);
    if (errAgenda) faltou.push(`o compromisso na agenda não foi criado (${explicarErroDoBanco(errAgenda)})`);
    const { error: errHist } = await supabase.from('crm_historico').insert({
      oportunidade_id: card.id, tipo: 'status_change', estagio_novo: nomeEtapa,
      conteudo: `PV ${numero} atribuído · Temperatura: ${temp} · Próximo contato: ${dia}${hora ? ' ' + hora : ''}`, usuario_nome: currentUser?.nome,
    });
    if (errHist) faltou.push(`o registro no histórico não foi gravado (${explicarErroDoBanco(errHist)})`);
    setSalvando(false);
    if (faltou.length) mostrarAviso(`A proposta foi enviada, mas ${faltou.join(' e ')}.`, 'atencao');
    await onGravado();
  });

  return (
    <JanelaVn titulo="Enviar proposta" nome="Enviar proposta" sub={`${card.orgao || '—'} · ${card.titulo || ''}`} tamanho="pequena" teste="vtel-enviar" onFechar={() => { if (!salvando) onFechar(); }}
      rodape={<>
        <Botao onClick={onFechar} disabled={salvando}>Cancelar</Botao>
        <Botao variante="primario" icone={mdiCheck} onClick={confirmar} disabled={salvando}>{salvando ? 'Gravando…' : 'Confirmar envio'}</Botao>
      </>}>
      <div className="acn-form-cheio">
        <div className="form-group"><label className="acn-label" htmlFor="vt-pv">Número do PV (4 dígitos) *</label>
          <input id="vt-pv" className="acn-input" value={pv} placeholder="0000" maxLength={4} disabled={pvTravado} autoFocus={!pvTravado}
            title={pvTravado ? 'PV já atribuído. Só administradores e gerentes podem alterar o número.' : undefined} onChange={e => setPv(e.target.value.replace(/\D/g, '').slice(0, 4))} /></div>
        <div className="form-group"><span className="acn-label">Temperatura do lead *</span>
          <Chips ativo={temp} onChange={setTemp} rotulo="Temperatura do lead" itens={TEMPERATURAS.map(t => ({ id: t.id, rotulo: t.rotulo }))} /></div>
        <div className="acn-vtel-linha2">
          <div className="form-group"><label className="acn-label" htmlFor="vt-env-dia">Próximo contato *</label>
            <input id="vt-env-dia" className="acn-input" type="date" min={hojeISO()} value={dia} onChange={e => setDia(e.target.value)} /></div>
          <div className="form-group"><label className="acn-label" htmlFor="vt-env-hora">Horário</label>
            <input id="vt-env-hora" className="acn-input" type="time" value={hora} onChange={e => setHora(e.target.value)} /></div>
        </div>
      </div>
    </JanelaVn>
  );
}

// ── Cotação: a mesma Formação de Preços do card do CRM, embutida e ligada ao card (a conta de preço é a oficial do sistema; markup, custo e DIFAL são da formação) ──
// O catálogo é o inteiro (não há marca de "item de telecom" nos itens). A Formação de Preços ainda tem o visual dela (etapa 18): aqui só a moldura é nova.
export function JanelaDaCotacao({ card, currentUser, onFechar }: { card: CardCrm; currentUser: UsuarioLogado; onFechar: () => void }) {
  return (
    <JanelaVn titulo={`Cotação — ${card.orgao || ''}`} sub={card.titulo} nome="Cotação" className="acn-vtel-janela-larga" teste="vtel-cotacao" onFechar={onFechar} rodape={<Botao onClick={onFechar}>Fechar</Botao>}>
      <FormacaoPrecosTab key={card.id} currentUser={currentUser} vinculo={{ tipo: 'crm', id: card.id }} rotulo={card.titulo || ''} embutido />
    </JanelaVn>
  );
}

// ── Pedido fechado: o card vai a "Empenhado" com a empresa que fatura (como a janela "Qual empresa venceu?" do CRM) e a OP é lançada em seguida ──
export function JanelaPedidoFechado({ card, estagioGanho, currentUser, umaVez, onFechar, onGravado }: { card: CardCrm; estagioGanho?: EstagioDaVenda; currentUser: UsuarioLogado; umaVez: UmaVez; onFechar: () => void; onGravado: (c: CardCrm) => unknown }) {
  const [empresa, setEmpresa] = useState(/detech/i.test(card.faturamento_empresa || '') ? 'DETECH' : 'ACN');
  const [salvando, setSalvando] = useState(false);
  const confirmar = umaVez('pedido-fechado', async () => {
    const msg = erroDoPedidoFechado({ numero_pv: card.numero_pv, empresa }); if (msg) { mostrarAviso(msg, 'atencao'); return; }
    if (!estagioGanho) { mostrarAviso('Não encontrei a etapa do pedido fechado no funil. Feche e abra a aba de novo.', 'erro'); return; }
    setSalvando(true);
    const campos = { estagio_id: estagioGanho.id, empresa_vencedora: empresa, atualizado_em: agoraISO() };
    // só grava se o contato ainda está na etapa em que a tela o mostrou
    const { data, error } = await supabase.from('crm_oportunidades').update(campos).eq('id', card.id).eq('estagio_id', card.estagio_id!).select('id');
    if (error || !data?.length) { setSalvando(false); mostrarAviso('Não foi possível fechar o pedido: ' + (error ? explicarErroDoBanco(error) : 'o contato mudou de etapa enquanto a janela estava aberta; atualize a tela.'), 'erro'); return; }
    logChange({ module: 'crm', entityType: 'crm_oportunidades', entityId: card.id, changeType: 'UPDATE', oldRow: card, newRow: campos, user: currentUser });
    const { error: errHist } = await supabase.from('crm_historico').insert({
      oportunidade_id: card.id, tipo: 'status_change', estagio_novo: estagioGanho.nome, conteudo: `Pedido fechado · Empresa que fatura: ${empresa === 'DETECH' ? 'Detech' : 'ACN'}`, usuario_nome: currentUser?.nome,
    });
    setSalvando(false);
    if (errHist) mostrarAviso(`O pedido foi fechado, mas o histórico não foi gravado (${explicarErroDoBanco(errHist)}).`, 'atencao');
    await onGravado({ ...card, ...campos });
  });
  return (
    <JanelaVn titulo="Pedido fechado" nome="Pedido fechado" sub={`${card.orgao || '—'} · ${card.titulo || ''}${card.numero_pv ? ` (PV ${card.numero_pv})` : ''}`} tamanho="pequena" teste="vtel-fechar" onFechar={() => { if (!salvando) onFechar(); }}
      rodape={<>
        <Botao onClick={onFechar} disabled={salvando}>Cancelar</Botao>
        <Botao variante="primario" icone={mdiCheck} onClick={confirmar} disabled={salvando}>{salvando ? 'Gravando…' : 'Fechar pedido e lançar a OP'}</Botao>
      </>}>
      <div className="acn-form-cheio">
        <div className="form-group"><span className="acn-label">Empresa que vai faturar *</span>
          <Chips ativo={empresa} onChange={setEmpresa} rotulo="Empresa que fatura" itens={EMPRESAS_DA_VENDA.map(e => ({ id: e.id, rotulo: e.rotulo }))} /></div>
        <div className="acn-ajuda">Ao confirmar, o contato vai para Pedido fechado e abre a janela da OP já preenchida: rádio em envio de material, com o PV e os itens da Formação de Preços. Se você fechar a janela da OP sem salvar, o contato fica com o selo "Sem OP" e o menu oferece "Lançar OP".</div>
      </div>
    </JanelaVn>
  );
}

// ── Perda ou desistência: o motivo é obrigatório e vai para o histórico do card ──
export function JanelaDeEncerramento({ card, tipo, estagio, currentUser, umaVez, onFechar, onGravado }: { card: CardCrm; tipo: 'perda' | 'desistencia'; estagio?: EstagioDaVenda; currentUser: UsuarioLogado; umaVez: UmaVez; onFechar: () => unknown; onGravado: () => unknown }) {
  const [motivo, setMotivo] = useState('');
  const [salvando, setSalvando] = useState(false);
  const perda = tipo === 'perda';
  const saida = useCancelamentoDoCard(currentUser);   // Onda 3 do Comercial: perder com OP andando vira pedido de cancelamento ao gerente
  useEffect(() => { saida.conferir(card); }, [card.id]);
  const confirmar = umaVez('encerrar-contato', async () => {
    const texto = motivo.trim();
    if (!texto) { mostrarAviso(perda ? 'Diga por que a venda foi perdida.' : 'Diga por que o cliente desistiu.', 'atencao'); return; }
    if (!estagio) { mostrarAviso('Não encontrei a etapa no funil. Feche e abra a aba de novo.', 'erro'); return; }
    if (!saida.podeSair(texto)) return;
    setSalvando(true);
    if (!await saida.pedir(card, texto)) { setSalvando(false); return; }
    const campos = { estagio_id: estagio.id, atualizado_em: agoraISO(), ...(perda ? { motivo_perda: texto } : { motivo_desistencia: texto }) };
    const { data, error } = await supabase.from('crm_oportunidades').update(campos).eq('id', card.id).eq('estagio_id', card.estagio_id!).select('id');
    if (error || !data?.length) { setSalvando(false); mostrarAviso(`Não foi possível registrar ${perda ? 'a perda' : 'a desistência'}: ` + (error ? explicarErroDoBanco(error) : 'o contato mudou de etapa enquanto a janela estava aberta; atualize a tela.'), 'erro'); return; }
    logChange({ module: 'crm', entityType: 'crm_oportunidades', entityId: card.id, changeType: 'UPDATE', oldRow: card, newRow: campos, user: currentUser });
    const { error: errHist } = await supabase.from('crm_historico').insert({
      oportunidade_id: card.id, tipo: 'status_change', estagio_novo: estagio.nome, conteudo: perda ? texto : `Desistência: ${texto}`, usuario_nome: currentUser?.nome,
    });
    setSalvando(false);
    if (errHist) mostrarAviso(`${perda ? 'A perda' : 'A desistência'} foi registrada, mas o histórico não foi gravado (${explicarErroDoBanco(errHist)}).`, 'atencao');
    await onGravado();
  });
  return (
    <JanelaVn titulo={perda ? 'Registrar perda' : 'O cliente desistiu'} nome={perda ? 'Registrar perda' : 'O cliente desistiu'} sub={`${card.orgao || '—'} · ${card.titulo || ''}`} tamanho="pequena" teste="vtel-encerrar" onFechar={() => { if (!salvando) onFechar(); }}
      rodape={<>
        <Botao onClick={onFechar} disabled={salvando}>Cancelar</Botao>
        <Botao variante="perigo" icone={mdiCheck} onClick={confirmar} disabled={salvando}>{salvando ? 'Gravando…' : 'Confirmar'}</Botao>
      </>}>
      <div className="acn-form-cheio">
        <Faixa tom="erro">{perda ? 'O contato vai para Perdido.' : 'O contato vai para Perdido como desistência; dá para reativá-lo depois.'}</Faixa>
        <div className="form-group"><label className="acn-label" htmlFor="vt-motivo">Motivo *</label>
          <textarea id="vt-motivo" className="acn-input" rows={3} value={motivo} autoFocus onChange={e => setMotivo(e.target.value)} /></div>
        {saida.aviso}
      </div>
    </JanelaVn>
  );
}
