// ─────────────────────────────────────────────────────────────────────────────
// SOLICITAÇÃO DE COMPRA ÚNICA
//
// Pedido do usuário em 05/10/2026: "toda solicitação de compra, independente de
// onde ela é gerada, deve se comportar igual". A compra aberta pela OP (CRM) e a
// emitida pela licitação vencida não tinham a lista de material, e as pessoas
// passaram a listar o material na descrição; a "Nova demanda" do Compras tinha a
// lista, mas descartava os anexos e as @menções.
//
// Agora existe UM formulário (CamposSolicitacaoCompra), UMA gravação
// (enviarSolicitacaoCompra, que passa por criarRequisicaoCompra) e UMA janela
// (ModalSolicitarCompra). Quem pede compra — CRM, Licitações, a "Nova demanda" do
// Compras — usa as mesmas peças e ganha o mesmo comportamento: lista de itens
// (com busca no catálogo, e fornecedor sugerido e link por item), prioridade, prazo, centro de custo, vínculo,
// anexos e observações com @menção. A requisição que nasce sozinha
// (reposição de estoque, pintura) já passava por criarRequisicaoCompra.
// ─────────────────────────────────────────────────────────────────────────────
import React, { useState } from 'react';
import { criarRequisicaoCompra, enviarAnexosCompra, EscolherAnexos } from './ComprasFluxo';
import { ItensDemandaEditor, itemVazio, itensPreenchidos } from './DemandaItens';
import { CentroCustoSelect, fetchCentrosCusto } from './CentroCustoShared';
import { AvisoSaldoCentro, useCentroObrigatorio, lerCentroObrigatorio, MSG_CENTRO_OBRIGATORIO } from './CentroCustoUso';
import { VinculoPicker } from './VinculoPicker';
import MencaoTextarea, { salvarMencoes } from './MencaoTextarea';
import { ColaboradorSelect } from './ColaboradorSelect';
import { DEPTOS } from './RhDepartamentos';
import { Botao, Faixa } from './Interface';
import { mdiAutoFix } from '@mdi/js';
import type { Livre } from './LivreTipos';

export const solicitacaoCompraVazia = (inicial: Livre = {}): Livre => ({
  titulo: '', descricao: '', itens: [itemVazio()], prioridade: 'Média', prazo: '',
  centroCustoId: null as string | null, vinculo: null, fornecedor: '', linkUrl: '',
  comprador: '', anexos: [] as File[], observacoes: '',
  ...inicial,
});

/**
 * Devolve o que falta preencher (texto para a pessoa) ou null se está pronta para enviar.
 * `centroObrigatorio`: a regra "exigir o centro de custo" (Admin › Centros de Custo; Etapa 15c, 05/10/2026) — vem de useCentroObrigatorio().
 */
export function validarSolicitacaoCompra(v: Livre, centroObrigatorio = false): string | null {
  if (!String(v?.titulo || '').trim()) return 'Informe o título — o que está sendo comprado.';
  if (centroObrigatorio && !v?.centroCustoId) return MSG_CENTRO_OBRIGATORIO;
  // A lista é o que o Compras cota e confere no recebimento; sem ela a pessoa acabava escrevendo o material na descrição.
  if (!itensPreenchidos(v?.itens || []).length) return 'Informe pelo menos um item a comprar (se for um serviço, o nome do serviço serve de item).';
  return null;
}

const PRIORIDADES = ['Alta', 'Média', 'Baixa'];

/** Os campos da solicitação, iguais em qualquer lugar. Controlado: `valor` e `onChange` vêm de quem usa. */
export function CamposSolicitacaoCompra({ valor, onChange, acaoItens = null }: { valor: Livre; onChange: (v: Livre) => void; acaoItens?: React.ReactNode }) {
  const set = (k: string, v: unknown) => onChange({ ...valor, [k]: v });
  const centroObrigatorio = useCentroObrigatorio();
  return (
    <>
      <div className="form-group">
        <label className="acn-label">Título — o que está sendo comprado *</label>
        <input className="acn-input" autoFocus value={valor.titulo} onChange={e => set('titulo', e.target.value)}
          placeholder="Ex.: Material para a OP A1662.2609" />
      </div>
      <div className="form-group">
        <label className="acn-label">Motivo da compra</label>
        <MencaoTextarea value={valor.descricao} onChange={v => set('descricao', v)} rows={2}
          placeholder="Para que serve, urgência, referências... @Nome para mencionar" />
      </div>
      {/* 20/10/2026: fornecedor sugerido e link são POR ITEM, numa linha abaixo da descrição; saiu o fornecedor e o link gerais da lista toda */}
      {acaoItens}
      <ItensDemandaEditor itens={valor.itens} onChange={v => set('itens', v)} titulo="Itens a comprar" comValor comFornecedor
        dica="Valor, fornecedor sugerido e link são opcionais: se não souber, o comprador completa." />
      <div className="form-group">
        <label className="acn-label">Prioridade</label>
        <div className="acn-sco-prio">
          {PRIORIDADES.map(p => (
            <Botao key={p} pequeno variante={valor.prioridade === p ? 'primario' : 'secundario'} aria-pressed={valor.prioridade === p}
              onClick={() => set('prioridade', p)}>{p}</Botao>
          ))}
        </div>
      </div>
      <div className="form-group">
        <label className="acn-label">Prazo desejado (opcional)</label>
        <input className="acn-input" type="date" value={valor.prazo} onChange={e => set('prazo', e.target.value)} />
      </div>
      <div className="form-group">
        <label className="acn-label">{centroObrigatorio ? 'Centro de custo *' : 'Centro de custo (opcional)'}</label>
        <CentroCustoSelect value={valor.centroCustoId} onChange={v => set('centroCustoId', v)} className="acn-input" semEstilo />
        <div className="acn-ajuda">{centroObrigatorio ? 'Obrigatório: onde a compra será apontada.' : 'Onde a compra será apontada. Dá para deixar em branco e informar depois.'}</div>
        {/* Etapa 15c: aviso (só aviso) quando o centro já usou 80% do orçamento do mês ou do ano */}
        <AvisoSaldoCentro centroId={valor.centroCustoId} />
      </div>
      <div className="form-group">
        <label className="acn-label">Vincular a um processo (opcional)</label>
        <VinculoPicker value={valor.vinculo} onSelect={v => set('vinculo', v)} onClear={() => set('vinculo', null)} />
        <div className="acn-ajuda">OP, OS, PV, outra compra… A compra com OP vinculada aparece como "Demanda de OP".</div>
      </div>
      <div className="form-group">
        <label className="acn-label">Comprador responsável (opcional)</label>
        <ColaboradorSelect departamentos={DEPTOS.compras} value={valor.comprador} onChange={v => set('comprador', v)} incluirUsuariosDaAba="compras"
          placeholder="Deixe em branco para o Compras definir" />
      </div>
      <div className="form-group">
        <label className="acn-label">Anexos (opcional)</label>
        <EscolherAnexos arquivos={valor.anexos} onChange={a => set('anexos', a)} />
      </div>
      <div className="form-group">
        <label className="acn-label">Observações</label>
        <MencaoTextarea value={valor.observacoes} onChange={v => set('observacoes', v)} rows={2}
          placeholder="Especificações técnicas, referências… @Nome para mencionar" />
      </div>
    </>
  );
}

/**
 * Grava a solicitação — o mesmo caminho para todo mundo. Devolve { id, numero_pedido, errosAnexos } ou { erro }.
 * `contexto` entra no começo das observações (ex.: de qual oportunidade ou licitação veio); `opl` é o número da OP em texto quando não há vínculo.
 */
/**
 * Pedido do usuário em 24/11/2026: o pedido de compra pedido por um LOTE (ex.: 10 Corollas) pode valer para o lote inteiro. A pessoa digita o que
 * cada VEÍCULO leva (1 conjunto de calhas, 2 faróis de manejo) e, marcada a caixa, o pedido sai com a conta feita (10 conjuntos, 20 faróis).
 * A multiplicação é feita uma vez, aqui, na gravação: o pedido guarda a quantidade final (é ela que o Compras cota e o Almoxarifado confere) e a
 * descrição do item diz de onde ela veio ("1 por veículo × 10").
 */
export function itensParaOLote(itens: Livre[], unidades: number) {
  const n = Math.round(Number(unidades) || 0);
  if (n < 2) return itens;
  return itens.map((i) => {
    const porVeiculo = Number(i.quantidade) || 1;
    const nota = `${porVeiculo} por veículo × ${n} veículos`;
    return { ...i, quantidade: porVeiculo * n, descricao: [String(i.descricao || '').trim(), nota].filter(Boolean).join(' · ') };
  });
}

export async function enviarSolicitacaoCompra({ valor, currentUser, origemSetor = 'Demanda geral', oportunidadeId = null, opl = null, contexto = '', paraOLote = 0 }: Livre) {
  // a regra vale para TODA solicitação, venha de onde vier (a janela confere antes; esta é a garantia final)
  if (!valor.centroCustoId && await lerCentroObrigatorio()) return { erro: MSG_CENTRO_OBRIGATORIO };
  const itens = itensParaOLote(itensPreenchidos(valor.itens || []), paraOLote);
  let centro: string | null = null;
  if (valor.centroCustoId) {
    const centros = await fetchCentrosCusto(true);
    const c = centros.find((x) => x.id === valor.centroCustoId);
    centro = c ? `${c.codigo} — ${c.nome}` : null;
  }
  const r: Livre = await criarRequisicaoCompra({
    titulo: valor.titulo, descricao: valor.descricao, itens, prioridade: valor.prioridade, prazo: valor.prazo || null,
    observacoes: [contexto, paraOLote > 1 ? `Pedido para o lote inteiro: as quantidades foram multiplicadas por ${paraOLote} veículos.` : '', valor.observacoes].filter(Boolean).join('\n'),
    centro_custo: centro, centro_custo_id: valor.centroCustoId || null,
    vinculo: valor.vinculo || null, opl,
    responsavel_nome: valor.comprador || null,
    fornecedor: valor.fornecedor, linkUrl: valor.linkUrl, oportunidadeId,
    origemSetor, currentUser,
  });
  if (r.erro) return r;
  const errosAnexos = valor.anexos?.length ? await enviarAnexosCompra(r.id, valor.anexos, currentUser) : [];
  // @menções do motivo e das observações, no mesmo contexto das observações da compra (ComprasTab)
  for (const [texto, campo] of [[valor.descricao, 'descricao'], [valor.observacoes, 'observacoes_compra']]) {
    if (!String(texto || '').trim()) continue;
    await salvarMencoes({
      texto, mencionanteId: String(currentUser?.id || currentUser?.email || ''), mencionanteNome: currentUser?.nome || 'Sistema',
      contexto: 'compra', contextoId: String(r.id), contextoDescricao: `Pedido ${r.numero_pedido}`, campo, abaDestino: 'compras',
    });
  }
  return { ...r, errosAnexos };
}

/** A janela da solicitação: o mesmo desenho em qualquer tela. `onCriada(resultado, valor)` roda depois de gravar. */
export function ModalSolicitarCompra({ currentUser, titulo = 'Solicitar compra', subtitulo = '', valorInicial = {}, origemSetor, oportunidadeId = null, opl = null, contexto = '', unidadesDoLote = 0, itensVendidos = [], opsDoVendido = [], onClose, onCriada }: Livre) {
  const [valor, setValor] = useState(() => solicitacaoCompraVazia(valorInicial));
  // 27/11/2026 (pedido do usuário): quando o pedido sai de uma OP, "Sugerir pelo que foi vendido" monta a lista de itens a comprar com a mesma conta da BOM do PCP
  // (`sugerirBom`: kit abre nos itens da estrutura, item do catálogo entra direto, serviço e item genérico ficam de fora, o que vem incluso entra junto).
  const [sugerindo, setSugerindo] = useState(false);
  const [avisoSugestao, setAvisoSugestao] = useState<{ tom: 'ok' | 'atencao' | 'erro'; texto: string } | null>(null);
  // 10/12/2026 (relato do Matheus: "ao solicitar um pedido de compra de um lote, não está dando opção de usar os itens vendidos"): a lista "OPs em aberto"
  // do CRM não traz os itens vendidos; quem abre a janela passa só os ids das OPs (opsDoVendido) e a venda é lida aqui, na hora do clique.
  // Cada unidade de um lote guarda a venda de UM veículo: com todas iguais, a lista vale por veículo; com listas diferentes (lote customizável), vale a soma das unidades.
  const lerVendido = async (): Promise<{ lista: Livre[]; porVeiculo: boolean }> => {
    if (Array.isArray(itensVendidos) && itensVendidos.length) return { lista: itensVendidos, porVeiculo: true };
    const { bancoOp } = await import('./banco');
    const { data, error } = await bancoOp.from('oples').select('id,itens_vendidos').in('id', opsDoVendido);
    if (error) throw new Error(error.message);   // leitura recusada vira erro, nunca "nada vendido"
    const listas = (data || []).map((o) => (Array.isArray(o.itens_vendidos) ? o.itens_vendidos as Livre[] : [])).filter((l) => l.length);
    if (!listas.length) return { lista: [], porVeiculo: true };
    const iguais = listas.every((l) => JSON.stringify(l) === JSON.stringify(listas[0]));
    return iguais ? { lista: listas[0], porVeiculo: true } : { lista: listas.flat(), porVeiculo: false };   // o sugerirBom soma as linhas iguais
  };
  const sugerirDoVendido = async () => {
    setSugerindo(true); setAvisoSugestao(null);
    try {
      const { lista, porVeiculo } = await lerVendido();
      if (!lista.length) { setAvisoSugestao({ tom: 'atencao', texto: 'Não há itens vendidos lançados para sugerir a lista.' }); return; }
      const { sugerirBom } = await import('./OpItens');   // só baixa quando a pessoa clica
      const { itensConjunto } = await import('./ConfigEstrutura');
      const bruta: Livre = await sugerirBom(lista);
      // o Conjunto Elétrico é o gatilho da estrutura de instalação, não uma peça que se compra (o PCP também o tira da BOM sugerida); leitura recusada vira erro, nunca "sem conjunto"
      const conj = await itensConjunto();
      const sug: Livre = bruta.filter((l: Livre) => !conj.some((c: Livre) => String(c.id) === String(l.item_id)));
      sug.semCadastro = bruta.semCadastro;
      const fora: string[] = sug.semCadastro || [];
      const foraTxt = fora.length ? ` Não estão no cadastro (nem com o mesmo nome) e ficaram de fora: ${fora.join(', ')}. Digite-os à mão.` : '';
      if (!sug.length) { setAvisoSugestao({ tom: 'atencao', texto: 'Os itens vendidos não têm estrutura nem código do cadastro para sugerir a lista.' + foraTxt }); return; }
      // só acrescenta o que ainda não está na lista (apertar duas vezes não duplica) e tira a linha em branco do começo
      const atuais = itensPreenchidos(valor.itens || []);
      const jaTem = new Set(atuais.map((i) => i.item_id || `txt:${i.nome}`));
      const novas = sug.filter((l: Livre) => !jaTem.has(l.item_id || `txt:${l.nome}`))
        .map((l: Livre) => ({ nome: l.nome, quantidade: l.quantidade, descricao: l.descricao || '', item_id: l.item_id || null, produto_codigo: l.codigo || null }));
      if (!novas.length) { setAvisoSugestao({ tom: 'atencao', texto: 'A lista já tem todos os itens que o vendido sugere.' + foraTxt }); return; }
      setValor((v: Livre) => ({ ...v, itens: [...atuais, ...novas] }));
      // no lote, a sugestão por veículo só fica certa com "vale para o lote inteiro" marcada: marca sozinha se a lista estava vazia (nada digitado seria multiplicado sem querer)
      let loteTxt = '';
      let loteAtencao = false;
      if (temLote && porVeiculo && !valeParaOLote) {
        if (!atuais.length) { setValeParaOLote(true); loteTxt = ` As quantidades são de UM veículo: marquei "vale para o lote inteiro" e, ao enviar, cada uma é multiplicada por ${unidadesDoLote}.`; }
        else { loteAtencao = true; loteTxt = ` As quantidades sugeridas são de UM veículo: marque "vale para o lote inteiro" para multiplicar por ${unidadesDoLote}, ou ajuste à mão.`; }
      } else if (temLote && !porVeiculo) {
        loteAtencao = valeParaOLote;
        loteTxt = ` As unidades do lote têm vendas diferentes: a lista já é a soma das ${unidadesDoLote} unidades${valeParaOLote ? ', então desmarque "vale para o lote inteiro" para não multiplicar de novo' : ''}.`;
      }
      setAvisoSugestao({ tom: fora.length || loteAtencao ? 'atencao' : 'ok', texto: `${novas.length === 1 ? '1 item acrescentado' : `${novas.length} itens acrescentados`} pelo que foi vendido.${loteTxt} Confira as quantidades e tire o que não precisa comprar.` + foraTxt });
    // any-ok: erro capturado no catch, sem forma fixa (lido por .message)
    } catch (e: any) {
      setAvisoSugestao({ tom: 'erro', texto: 'Não foi possível montar a lista pelo que foi vendido: ' + (e?.message || e) });
    } finally { setSugerindo(false); }
  };
  const botaoSugerir = ((Array.isArray(itensVendidos) && itensVendidos.length > 0) || (Array.isArray(opsDoVendido) && opsDoVendido.length > 0)) ? (
    <div className="acn-sco-sugerir">
      <Botao pequeno variante="secundario" icone={mdiAutoFix} onClick={sugerirDoVendido} disabled={sugerindo}
        title="Põe na lista os itens vendidos (kit abre nos itens), do mesmo jeito que o PCP monta a BOM">
        {sugerindo ? 'Montando...' : 'Sugerir pelo que foi vendido'}
      </Botao>
      {avisoSugestao && <Faixa tom={avisoSugestao.tom}>{avisoSugestao.texto}</Faixa>}
    </div>
  ) : null;
  // só existe quando o pedido sai de um lote de 2 ou mais veículos; começa DESMARCADA (marcar sem querer multiplicaria o pedido)
  const [valeParaOLote, setValeParaOLote] = useState(false);
  const temLote = Number(unidadesDoLote) > 1;
  const paraOLote = temLote && valeParaOLote ? Number(unidadesDoLote) : 0;
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState('');
  const centroObrigatorio = useCentroObrigatorio();

  const enviar = async () => {
    const falta = validarSolicitacaoCompra(valor, centroObrigatorio);
    if (falta) { setErro(falta); return; }
    setSalvando(true); setErro('');
    const r: Livre = await enviarSolicitacaoCompra({ valor, currentUser, origemSetor, oportunidadeId, opl, contexto, paraOLote });
    setSalvando(false);
    if (r.erro) { setErro('Não foi possível abrir a requisição de compra: ' + r.erro); return; }
    if (r.errosAnexos?.length) alert('A requisição foi criada, mas houve falha ao enviar alguns anexos:\n\n' + r.errosAnexos.join('\n'));
    await onCriada?.(r, valor);
    onClose?.();
  };

  // 12e57 (09/10/2026): só aparência — a camada da janela (acima das telas de Compras e do CRM) e a fila de prioridades saíram do style inline; o centro de custo passou a ser o campo do guia, como os demais da janela
  return (
    <div className="modal-overlay acn-sco-fundo">
      <div className="modal-box acn-modal-cadastro acn-sac-jan acn-compra-jan">
        <div className="acn-modal-cab">
          <span className="modal-title">{titulo}</span>
        </div>
        <div className="acn-modal-corpo acn-form-cheio">
          {subtitulo && <div className="acn-ajuda">{subtitulo}</div>}
          {temLote && (
            <div className="form-group acn-sco-lote">
              <label className="acn-check">
                <input type="checkbox" checked={valeParaOLote} onChange={e => setValeParaOLote(e.target.checked)} />
                Este pedido vale para o lote inteiro ({unidadesDoLote} veículos)
              </label>
              <div className="acn-ajuda">
                {valeParaOLote
                  ? 'Digite nos itens o que UM veículo leva: ao enviar, cada quantidade é multiplicada por ' + unidadesDoLote + '.'
                  : 'Desmarcado, as quantidades são as do pedido todo, do jeito que você digitar.'}
              </div>
              {valeParaOLote && itensPreenchidos(valor.itens || []).length > 0 && (
                <div className="acn-sco-lote-previa">
                  {itensPreenchidos(valor.itens || []).map((i, k: number) => (
                    <div key={k}>{i.nome}: {i.quantidade} por veículo → <strong>{i.quantidade * unidadesDoLote}</strong> no pedido</div>
                  ))}
                </div>
              )}
            </div>
          )}
          <CamposSolicitacaoCompra valor={valor} onChange={setValor} acaoItens={botaoSugerir} />
          {erro && <Faixa tom="erro">{erro}</Faixa>}
        </div>
        <div className="acn-modal-rodape acn-sac-rodape">
          <Botao variante="primario" onClick={enviar} disabled={salvando}>{salvando ? 'Enviando…' : 'Enviar para Compras'}</Botao>
          <Botao onClick={onClose} disabled={salvando}>Cancelar</Botao>
        </div>
      </div>
    </div>
  );
}
