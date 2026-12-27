// SAC › Chamados NFC no visual novo (etapa 23 do PLANO_VISUAL_NOVO.md, 27/12/2026): os chamados que o cliente abre pela etiqueta do veículo, em lista com o chamado ao lado.
// A leitura e a gravação continuam no SacTab.tsx; as regras de prazo, em SacFluxo.ts.
import React, { useState } from 'react';
import { mdiCheck, mdiClipboardPlusOutline, mdiContentSaveOutline, mdiPhoneOutline, mdiPlay, mdiRefresh } from '@mdi/js';
import Icone from './Icone';
import { Botao, Chips, Faixa, Selo, type Familia } from './Interface';
import { AcoesVn, BarraVn, LinhaVn, ParteVn, TituloVn } from './VisualNovo';
import { ItemVn, ListaDetalhe } from './VisualNovoLista';
import { marcarDetalheGravado, podeSairDoDetalhe } from './JanelaFecharFora';
import { mostrarAviso } from './Feedback';
import { telefoneParaMostrar } from './Telefone';
import { PRAZO_CHAMADO_NFC_DIAS, chamadoEsquecido, diasDoChamado } from './SacFluxo';
import type { ChamadoNfc } from './SacTipos';

export type ContextoDosChamados = {
  chamados: ChamadoNfc[]; abertos: number; status: string; carregando: boolean; erro: string; jaLeu: boolean;
  mudarStatus: (s: string) => void; atualizar: () => void;
  atender: (c: ChamadoNfc) => void; concluir: (c: ChamadoNfc) => void; abrirOS: (c: ChamadoNfc) => void; salvarNotas: (c: ChamadoNfc, notas: string) => Promise<boolean>;
};

// Concluído verde, Em Atendimento âmbar, Cancelado cinza, o resto (Aberto) vermelho
const familiaDo = (c: ChamadoNfc): Familia => c.status === 'Concluído' ? 'ok' : c.status === 'Em Atendimento' ? 'atencao' : c.status === 'Cancelado' ? 'neutro' : 'erro';
const emAberto = (c: ChamadoNfc) => c.status === 'Aberto' || c.status === 'Em Atendimento';
const SituacaoDo = ({ c }: { c: ChamadoNfc }) => <Selo familia={familiaDo(c)}>{c.status}</Selo>;
function IdadeDo({ c }: { c: ChamadoNfc }) {
  if (!emAberto(c)) return null;
  const dias = diasDoChamado(c);
  return chamadoEsquecido(c)
    ? <Selo familia="erro" ponto={false} title={`Sem conclusão há ${PRAZO_CHAMADO_NFC_DIAS} dias ou mais`}>Aberto há {dias} dias</Selo>
    : <span className="acn-fraco">aberto há {dias === 0 ? 'menos de 1 dia' : dias + (dias === 1 ? ' dia' : ' dias')}</span>;
}

function Detalhe({ c, ctx }: { c: ChamadoNfc; ctx: ContextoDosChamados }) {
  const [notas, setNotas] = useState<string | null>(null);   // null = ninguém mexeu: vale a do banco (Concluir acrescenta a dele)
  const [salvando, setSalvando] = useState(false);
  const salvar = async () => {
    if (salvando) return;
    setSalvando(true);
    try { if (await ctx.salvarNotas(c, notas ?? (c.notas_atendimento || ''))) { setNotas(null); marcarDetalheGravado(); mostrarAviso('Notas salvas!', 'ok'); } } finally { setSalvando(false); }
  };
  // com nota digitada e não salva, os passos perguntam antes: a nota de fechamento entra no fim das notas gravadas, e a que ficou só na tela passaria por cima dela
  const passo = (fazer: (x: ChamadoNfc) => void) => async () => { if (notas !== null) { if (!await podeSairDoDetalhe()) return; setNotas(null); marcarDetalheGravado(); } fazer(c); };
  return <>
    <TituloVn selos={<><SituacaoDo c={c} /><IdadeDo c={c} /></>} sub={[c.chassi, c.placa, c.modelo].filter(Boolean).join(' · ')}>{c.nome_solicitante || 'Anônimo'}</TituloVn>
    {emAberto(c) && (
      <AcoesVn>
        {c.status === 'Aberto' && <Botao variante="primario" icone={mdiPlay} disabled={ctx.carregando} onClick={passo(ctx.atender)}>Atender</Botao>}
        {c.status === 'Em Atendimento' && <Botao variante="primario" icone={mdiCheck} disabled={ctx.carregando} onClick={passo(ctx.concluir)}>Concluir</Botao>}
        <Botao icone={mdiClipboardPlusOutline} title="Abre a Nova OS já preenchida com o cliente, o veículo e o defeito deste chamado" onClick={passo(ctx.abrirOS)}>Abrir OS</Botao>
      </AcoesVn>
    )}
    <ParteVn titulo="O que o cliente relatou"><div className="acn-pcp-caixa acn-sacv-relato">{c.descricao_defeito || '—'}</div></ParteVn>
    <ParteVn titulo="Quem abriu e o veículo"><div className="acn-pcp-caixa">
      {c.contato_telefone && <LinhaVn nome="Telefone"><a className="acn-ats-link" href={`tel:${c.contato_telefone}`}><Icone path={mdiPhoneOutline} size={14} /> {telefoneParaMostrar(c.contato_telefone)}</a></LinhaVn>}
      {c.orgao_cliente && <LinhaVn nome="Órgão">{c.orgao_cliente}</LinhaVn>}
      <LinhaVn nome="Chassi">{c.chassi}</LinhaVn>
      {c.placa && <LinhaVn nome="Placa">{c.placa}</LinhaVn>}
      {c.modelo && <LinhaVn nome="Modelo">{c.modelo}</LinhaVn>}
      <LinhaVn nome="Aberto em">{new Date(c.created_at!).toLocaleString('pt-BR')}</LinhaVn>
      {c.atendido_por && <LinhaVn nome="Atendente">{c.atendido_por}</LinhaVn>}
    </div></ParteVn>
    <ParteVn titulo={<label htmlFor="nfc-notas-input">Notas de Atendimento</label>}>
      <textarea id="nfc-notas-input" className="acn-input acn-sacv-notas" rows={5} placeholder="Registre aqui as ações tomadas..." value={notas ?? (c.notas_atendimento || '')} onChange={e => setNotas(e.target.value)} />
      <Botao variante="primario" icone={mdiContentSaveOutline} disabled={salvando} onClick={salvar}>{salvando ? 'Salvando…' : 'Salvar Notas'}</Botao>
    </ParteVn>
  </>;
}

export function BarraDosChamados({ ctx, aberta }: { ctx: ContextoDosChamados; aberta: boolean }) {
  return <>
    <div className="acn-pcp-topo" data-aberta={aberta ? '' : undefined}>
      <BarraVn direita={<Botao icone={mdiRefresh} title="Ler os chamados de novo (a aba não se atualiza sozinha)" disabled={ctx.carregando} onClick={ctx.atualizar}>Atualizar</Botao>}>
        <Chips rotulo="Status do chamado" ativo={ctx.status || 'todos'} onChange={id => ctx.mudarStatus(id === 'todos' ? '' : id)}
          itens={[{ id: 'todos', rotulo: 'Todos' }, { id: 'Aberto', rotulo: 'Aberto', contagem: ctx.jaLeu ? ctx.abertos : null }, { id: 'Em Atendimento', rotulo: 'Em Atendimento' }, { id: 'Concluído', rotulo: 'Concluído' }, { id: 'Cancelado', rotulo: 'Cancelado' }]} />
        {ctx.jaLeu && <span className="acn-ajuda" role="status">{ctx.chamados.length} chamado(s) · {ctx.abertos} aberto(s)</span>}
      </BarraVn>
    </div>
    <div className="acn-pcp-faixas acn-cad-faixas">
      {ctx.erro && <Faixa tom="erro" acao={<Botao pequeno onClick={ctx.atualizar}>Tentar de novo</Botao>}>Não foi possível ler os chamados ({ctx.erro}). Isso não quer dizer que não haja chamados.</Faixa>}
    </div>
  </>;
}

export function ChamadosNfc({ ctx, aberto, onEscolher, agenda }: { ctx: ContextoDosChamados; /** o chamado aberto, com o que acabou de ser gravado */ aberto: ChamadoNfc | null; onEscolher: (id: string | null) => void; agenda: React.ReactNode }) {
  const vazio = ctx.chamados.length ? null : ctx.carregando || (!ctx.jaLeu && !ctx.erro) ? <div className="acn-empty">Carregando...</div> : ctx.erro ? null : <div className="acn-empty">Nenhum chamado encontrado. Clique em "Atualizar" para ler de novo.</div>;
  const fora = !!aberto && !ctx.chamados.some(c => c.id === aberto.id);   // o filtro o tirou da lista: continua à vista, num grupo no alto
  return (
    <ListaDetalhe<ChamadoNfc> itens={fora ? [aberto!, ...ctx.chamados] : ctx.chamados} chave={c => String(c.id)} escolhido={aberto ? String(aberto.id) : null} onEscolher={onEscolher} rotulo="lista de chamados" aviso={vazio} avisoFora={null}
      grupos={fora ? [{ id: 'aberto', rotulo: 'Aberto agora' }, { id: 'lista', rotulo: 'Chamados' }] : undefined} grupoDe={c => (c.id === aberto?.id ? 'aberto' : 'lista')}
      semEscolha={<div className="acn-sacv-inicio">{agenda}<p>Escolha um chamado da lista para ver o relato do cliente, atender e registrar as notas.</p></div>}
      linha={c => <ItemVn codigo={c.nome_solicitante || 'Anônimo'} selo={<SituacaoDo c={c} />} titulo={[c.chassi, c.placa].filter(Boolean).join(' · ')} sub={[c.modelo, c.orgao_cliente].filter(Boolean).join(' · ') || undefined}
        extra={<><small className="acn-garv-proximo">{c.descricao_defeito}</small><span className="acn-pcp-avisos"><IdadeDo c={c} />{c.atendido_por && <em>Atendente: {c.atendido_por}</em>}</span></>} />}
      detalhe={c => <Detalhe c={aberto && aberto.id === c.id ? aberto : c} ctx={ctx} />} />
  );
}
