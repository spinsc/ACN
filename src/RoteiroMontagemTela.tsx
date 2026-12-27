// Engenharia › Estruturas › Roteiro de montagem (PLANO_ROTEIRO_MONTAGEM.md, fatia R1, 27/12/2026). A Engenharia escreve, por carro e item, as etapas com foto, material e tempo.
// A Adaptação segue e marca na fatia R2. Gravar é só pela função roteiro_gravar; leitura que falha é faixa vermelha, nunca "sem roteiro".
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { mdiArrowDown, mdiArrowUp, mdiCamera, mdiClose, mdiContentCopy, mdiContentPaste, mdiPencilOutline, mdiPlus, mdiTrashCanOutline } from '@mdi/js';
import { bancoOp } from './banco';
import { Botao, Faixa, Selo, SelectBusca } from './Interface';
import { JanelaVn } from './VisualNovoJanela';
import { confirmar, mostrarAviso } from './Feedback';
import { ImagemPrivada } from './ArquivoPrivadoTela';
import { materiaisDoVeiculo, resumoDoMaterialPorItem } from './ConfigEstrutura';
import { podeEscreverRoteiro } from './utils/permissoes';
import {
  erroDaFoto, erroDoTextoDaEtapa, itensDoCarro, lerTempo, linhasColadas, ordenarEtapas, semTempo, tempoTexto, tempoTotal, LIMITE_DO_TEXTO,
  type EtapaDoRoteiro, type MaterialDaEtapa,
} from './RoteiroMontagem';
import { enviarFotoDaEtapa, gravarRoteiro, lerParesComRoteiro, lerRoteiroDoVeiculo, type ParComRoteiro, type ResultadoDaGravacao } from './RoteiroMontagemDados';
import type { ItemE } from './EstruturaDominio';
import type { UsuarioLogado } from './UsuarioLogado';
import './roteiro.css';

type Janela = { tipo: 'etapa'; etapa: EtapaDoRoteiro | null } | { tipo: 'colar' } | { tipo: 'copiar' } | null;
const rotulo = (i: { codigo?: string | null; nome: string }) => `${i.codigo ? i.codigo + ' — ' : ''}${i.nome}`;
const opcoes = (itens: ItemE[]) => itens.map(i => ({ valor: String(i.id), rotulo: rotulo({ codigo: i.codigo, nome: String(i.nome) }), busca: [i.codigo, i.nome] }));

export default function RoteiroMontagemTela({ veiculoId, veiculoNome, itens, itemInicial, currentUser }: {
  veiculoId: string; veiculoNome: string; itens: ItemE[]; itemInicial?: string; currentUser: UsuarioLogado;
}) {
  const pode = podeEscreverRoteiro(currentUser);
  const [etapas, setEtapas] = useState<EtapaDoRoteiro[]>([]);
  const [comEstrutura, setComEstrutura] = useState<string[]>([]);
  const [erro, setErro] = useState('');
  const [lendo, setLendo] = useState(true);
  const [aberto, setAberto] = useState(itemInicial || '');
  const [janela, setJanela] = useState<Janela>(null);
  const [ocupado, setOcupado] = useState(false);
  const pedido = useRef(0);

  const ler = useCallback(async () => {
    const meu = ++pedido.current;
    if (!veiculoId) return;
    setLendo(true);
    let estrutura: string[] = [], falha = '';
    try { estrutura = (await resumoDoMaterialPorItem(veiculoId)).map(r => r.item_id); }
    catch (e: unknown) { falha = e instanceof Error ? e.message : String(e); }
    const r = await lerRoteiroDoVeiculo(veiculoId);
    if (meu !== pedido.current) return;
    setLendo(false);
    if (falha || r.erro) { setErro(falha || r.erro); return; }
    setErro(''); setComEstrutura(estrutura); setEtapas(r.etapas);
  }, [veiculoId]);
  useEffect(() => { setEtapas([]); setComEstrutura([]); setErro(''); ler(); }, [ler]);
  useEffect(() => { if (itemInicial) setAberto(itemInicial); }, [itemInicial]);

  const nomes = useMemo(() => new Map(itens.map(i => [String(i.id), { codigo: (i.codigo as string | null) ?? null, nome: String(i.nome) }])), [itens]);
  const lista = useMemo(() => itensDoCarro(comEstrutura, etapas, nomes), [comEstrutura, etapas, nomes]);
  const itemId = aberto || lista[0]?.item_id || '';
  const doItem = useMemo(() => ordenarEtapas(etapas.filter(e => e.item_id === itemId)), [etapas, itemId]);
  const nomeDoItem = nomes.get(itemId);
  const comRoteiro = lista.filter(i => i.etapas > 0).length;

  const feito = useCallback(async (r: ResultadoDaGravacao, sucesso?: string, manterAberta?: boolean): Promise<boolean> => {
    // manterAberta: a janela de uma etapa não fecha no conflito, para o texto digitado não se perder (achado da revisão da R1)
    if (r.erro) { mostrarAviso(r.erro, 'erro'); if (r.reler) { if (!manterAberta) setJanela(null); await ler(); } return false; }
    if (sucesso) mostrarAviso(sucesso, 'ok');
    setJanela(null); await ler(); return true;
  }, [ler]);

  const mover = async (e: EtapaDoRoteiro, para: 'cima' | 'baixo') => {
    if (ocupado) return;
    setOcupado(true);
    await feito(await gravarRoteiro({ acao: 'mover', id: e.id, para }));
    setOcupado(false);
  };
  const tirar = async (e: EtapaDoRoteiro) => {
    if (ocupado || !await confirmar(`Tirar a etapa ${e.ordem} do roteiro?\n\n${e.texto}`)) return;
    setOcupado(true);
    await feito(await gravarRoteiro({ acao: 'remover', id: e.id, atualizado_em: e.atualizado_em }));
    setOcupado(false);
  };

  if (!veiculoId) return <div className="acn-ajuda acn-centro">Escolha o veículo aqui em cima para ver e escrever o roteiro de montagem.</div>;

  return (
    <div className="acn-rot">
      <div className="acn-ajuda">
        Como se monta cada item {veiculoNome ? <>no <b>{veiculoNome}</b></> : 'neste carro'}, etapa por etapa. Quando a OP chegar na Adaptação, o sistema junta o roteiro dos itens vendidos.
        {!pode && ' Quem escreve é a Engenharia; aqui você só consulta.'}
      </div>
      {erro && <Faixa tom="erro" acao={<Botao pequeno onClick={ler}>Tentar de novo</Botao>}>Não foi possível ler o roteiro deste carro ({erro}).</Faixa>}
      <div className="acn-rot-grade">
        <aside className="acn-rot-itens">
          <div className="acn-rot-resumo">{lendo && !etapas.length ? 'Lendo…' : `${comRoteiro} de ${lista.length} item(ns) com roteiro`}</div>
          <SelectBusca opcoes={opcoes(itens)} valor="" onChange={v => v && setAberto(v)} placeholder="Outro item: procure pelo nome ou código" vazio="—" />
          <ul>
            {lista.map(i => (
              <li key={i.item_id}>
                <button type="button" className="acn-rot-item" aria-current={i.item_id === itemId} onClick={() => setAberto(i.item_id)}>
                  <span className="acn-rot-item-nome">{rotulo(i)}</span>
                  {i.etapas ? <Selo familia="neutro" ponto={false}>{i.etapas} etapa(s) · {tempoTexto(i.minutos)}</Selo> : <Selo familia="erro" ponto={false}>Sem roteiro</Selo>}
                </button>
              </li>
            ))}
            {!lendo && !erro && !lista.length && <li className="acn-ajuda">Este carro ainda não tem material por item. Escolha um item na busca para escrever o roteiro dele.</li>}
          </ul>
        </aside>

        <section className="acn-rot-etapas" data-teste="roteiro-etapas">
          {!itemId ? <div className="acn-ajuda">Escolha um item.</div> : (<>
            <div className="acn-rot-titulo">
              <h4>{nomeDoItem ? rotulo(nomeDoItem) : 'Item'}</h4>
              <span className="acn-fraco">{doItem.length} etapa(s) · tempo previsto {tempoTexto(tempoTotal(doItem))}{doItem.length && semTempo(doItem) ? ` · ${semTempo(doItem)} sem tempo` : ''}</span>
            </div>
            {pode && (
              <div className="acn-rot-acoes">
                <Botao pequeno variante="primario" icone={mdiPlus} disabled={!!erro} onClick={() => setJanela({ tipo: 'etapa', etapa: null })}>Nova etapa</Botao>
                <Botao pequeno icone={mdiContentPaste} disabled={!!erro} onClick={() => setJanela({ tipo: 'colar' })}>Colar passos</Botao>
                <Botao pequeno icone={mdiContentCopy} disabled={!!erro} onClick={() => setJanela({ tipo: 'copiar' })}>Copiar de outro carro ou item</Botao>
              </div>
            )}
            {!doItem.length && !lendo && <div className="acn-ajuda">Nenhuma etapa ainda para este item neste carro.</div>}
            <ol className="acn-rot-lista">
              {doItem.map((e, n) => (
                <li key={e.id} data-teste="roteiro-etapa">
                  <span className="acn-rot-num">{n + 1}</span>
                  <div className="acn-rot-corpo">
                    <p>{e.texto}</p>
                    {e.foto && <ImagemPrivada valor={e.foto} alt={`Foto da etapa ${n + 1}`} className="acn-rot-foto" />}
                    <div className="acn-rot-meta">
                      {e.materiais.map(m => <Selo key={m.item_id} familia="neutro" ponto={false}>{rotulo(m)}</Selo>)}
                      <span className="acn-fraco">{e.tempo_min ? tempoTexto(e.tempo_min) : 'sem tempo'}</span>
                    </div>
                  </div>
                  {pode && (
                    <div className="acn-rot-botoes">
                      <Botao pequeno variante="discreto" icone={mdiArrowUp} title="Subir" aria-label={`Subir a etapa ${n + 1}`} disabled={ocupado || n === 0} onClick={() => mover(e, 'cima')} />
                      <Botao pequeno variante="discreto" icone={mdiArrowDown} title="Descer" aria-label={`Descer a etapa ${n + 1}`} disabled={ocupado || n === doItem.length - 1} onClick={() => mover(e, 'baixo')} />
                      <Botao pequeno icone={mdiPencilOutline} onClick={() => setJanela({ tipo: 'etapa', etapa: e })}>Editar</Botao>
                      <Botao pequeno variante="discreto" icone={mdiTrashCanOutline} disabled={ocupado} onClick={() => tirar(e)}>Tirar</Botao>
                    </div>
                  )}
                </li>
              ))}
            </ol>
          </>)}
        </section>
      </div>

      {janela?.tipo === 'etapa' && <JanelaDaEtapa etapa={janela.etapa} etapaDeAgora={etapas.find(x => x.id === janela.etapa?.id)} veiculoId={veiculoId} itemId={itemId} itemNome={nomeDoItem ? rotulo(nomeDoItem) : 'item'} itens={itens} fechar={() => setJanela(null)} feito={feito} />}
      {janela?.tipo === 'colar' && <JanelaDeColar veiculoId={veiculoId} itemId={itemId} fechar={() => setJanela(null)} feito={feito} />}
      {janela?.tipo === 'copiar' && <JanelaDeCopiar veiculoId={veiculoId} itemId={itemId} jaTem={doItem.length} nomes={nomes} fechar={() => setJanela(null)} feito={feito} />}
    </div>
  );
}

type Feito = (r: ResultadoDaGravacao, sucesso?: string, manterAberta?: boolean) => Promise<boolean>;

function JanelaDaEtapa({ etapa, etapaDeAgora, veiculoId, itemId, itemNome, itens, fechar, feito }: {
  etapa: EtapaDoRoteiro | null; etapaDeAgora?: EtapaDoRoteiro; veiculoId: string; itemId: string; itemNome: string; itens: ItemE[]; fechar: () => void; feito: Feito;
}) {
  const [texto, setTexto] = useState(etapa?.texto || '');
  const [tempo, setTempo] = useState(etapa?.tempo_min ? String(etapa.tempo_min).replace('.', ',') : '');
  const [materiais, setMateriais] = useState<MaterialDaEtapa[]>(etapa?.materiais || []);
  const [foto, setFoto] = useState(etapa?.foto || '');
  const [nova, setNova] = useState<{ arquivo: File; url: string } | null>(null);
  const [doCarro, setDoCarro] = useState<MaterialDaEtapa[] | null>(null);
  const [falhaMat, setFalhaMat] = useState('');
  const [gravando, setGravando] = useState(false);
  const [conflito, setConflito] = useState(false);   // outra pessoa mudou ou tirou a etapa enquanto se escrevia
  const campoDaFoto = useRef<HTMLInputElement>(null);
  const enviado = useRef<{ arquivo: File; valor: string } | null>(null);   // se o banco recusar, a foto já enviada é reaproveitada

  useEffect(() => {
    let vivo = true;
    materiaisDoVeiculo(veiculoId, [itemId]).then(linhas => {
      if (!vivo) return;
      const m = new Map<string, MaterialDaEtapa>();
      for (const l of linhas as ItemE[]) {
        const x = l.material as ItemE | null;
        if (x?.id) m.set(String(x.id), { item_id: String(x.id), codigo: x.codigo ?? null, nome: String(x.nome), unidade: x.unidade ?? null });
      }
      setDoCarro([...m.values()].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')));
    }).catch((e: unknown) => { if (vivo) setFalhaMat(e instanceof Error ? e.message : String(e)); });
    return () => { vivo = false; };
  }, [veiculoId, itemId]);
  useEffect(() => () => { if (nova) URL.revokeObjectURL(nova.url); }, [nova]);

  const marcado = (id: string) => materiais.some(m => m.item_id === id);
  const alternar = (m: MaterialDaEtapa) => setMateriais(a => (a.some(x => x.item_id === m.item_id) ? a.filter(x => x.item_id !== m.item_id) : [...a, m]));
  const escolherFoto = (f: File | undefined) => {
    if (!f) return;
    const e = erroDaFoto(f);
    if (e) { mostrarAviso(e, 'erro'); return; }
    setNova({ arquivo: f, url: URL.createObjectURL(f) });
  };

  const salvar = async () => {
    const eT = erroDoTextoDaEtapa(texto);
    if (eT) { mostrarAviso(eT, 'erro'); return; }
    const t = lerTempo(tempo);
    if ('erro' in t) { mostrarAviso(t.erro, 'erro'); return; }
    setGravando(true);
    let valorDaFoto = foto;
    if (nova) {
      if (enviado.current?.arquivo !== nova.arquivo) {
        const r = await enviarFotoDaEtapa(nova.arquivo, veiculoId, itemId);
        if (r.erro) { setGravando(false); mostrarAviso(r.erro, 'erro'); return; }
        enviado.current = { arquivo: nova.arquivo, valor: r.valor };
      }
      valorDaFoto = enviado.current.valor;
    }
    // depois do conflito grava por cima da versão que está lá agora; se ela foi tirada, entra como etapa nova
    const alvo = conflito ? etapaDeAgora : etapa;
    const r = await gravarRoteiro({
      acao: 'salvar', id: alvo?.id, atualizado_em: alvo?.atualizado_em, veiculo_id: veiculoId, item_id: itemId,
      texto: texto.trim(), tempo_min: t.valor, foto: valorDaFoto, materiais: materiais.map(m => m.item_id),
    });
    if (r.erro && r.reler) setConflito(true);
    const ok = await feito(r, alvo ? 'Etapa salva.' : 'Etapa incluída.', true);
    if (!ok) setGravando(false);
  };

  const escolhidosDeFora = materiais.filter(m => !(doCarro || []).some(x => x.item_id === m.item_id));
  return (
    <JanelaVn titulo={etapa ? `Etapa ${etapa.ordem}` : 'Nova etapa'} sub={itemNome} tamanho="media" onFechar={fechar} teste="roteiro-janela-etapa"
      rodape={<><Botao onClick={fechar}>Cancelar</Botao><Botao variante="primario" disabled={gravando} onClick={salvar}>{gravando ? 'Salvando…' : 'Salvar etapa'}</Botao></>}>
      <div className="acn-rot-form">
        {conflito && <Faixa tom="erro">{etapaDeAgora
          ? <>Outra pessoa mudou esta etapa enquanto você escrevia. O texto dela agora é: “{etapaDeAgora.texto}”. Se salvar, o seu substitui o dela.</>
          : <>Outra pessoa tirou esta etapa enquanto você escrevia. Se salvar, ela volta como etapa nova no fim.</>}</Faixa>}
        <label className="acn-label">O que fazer<textarea className="acn-input" rows={3} maxLength={LIMITE_DO_TEXTO} value={texto} onChange={e => setTexto(e.target.value)} placeholder="Ex.: passar o chicote pela coluna A até o teto" /></label>
        <label className="acn-label acn-rot-tempo">Tempo previsto (minutos)<input className="acn-input" inputMode="decimal" value={tempo} onChange={e => setTempo(e.target.value)} placeholder="opcional" /></label>
        <div className="acn-rot-campo">
          <span className="acn-label">Material desta etapa</span>
          {falhaMat && <Faixa tom="erro">Não foi possível ler o material deste item no carro ({falhaMat}).</Faixa>}
          {doCarro === null && !falhaMat && <span className="acn-ajuda">Lendo o material deste carro…</span>}
          {!!doCarro?.length && (
            <div className="acn-rot-marcar">
              {doCarro.map(m => <label key={m.item_id}><input type="checkbox" checked={marcado(m.item_id)} onChange={() => alternar(m)} /> {rotulo(m)}</label>)}
            </div>
          )}
          {doCarro && !doCarro.length && <span className="acn-ajuda">A estrutura não tem material deste item neste carro. Acrescente pela busca.</span>}
          {escolhidosDeFora.map(m => (
            <span key={m.item_id} className="acn-rot-extra">{rotulo(m)} <Botao pequeno variante="discreto" icone={mdiClose} aria-label={`Tirar ${m.nome}`} onClick={() => alternar(m)} /></span>
          ))}
          <SelectBusca opcoes={opcoes(itens)} valor="" placeholder="Outro material: procure pelo nome ou código" vazio="—"
            onChange={v => { const i = itens.find(x => String(x.id) === v); if (i && !marcado(v)) alternar({ item_id: v, codigo: (i.codigo as string | null) ?? null, nome: String(i.nome), unidade: (i.unidade as string | null) ?? null }); }} />
        </div>
        <div className="acn-rot-campo">
          <span className="acn-label">Foto (opcional)</span>
          {nova ? <img className="acn-rot-foto" src={nova.url} alt="Foto escolhida" /> : foto ? <ImagemPrivada valor={foto} alt="Foto da etapa" className="acn-rot-foto" /> : null}
          <div className="acn-rot-acoes">
            <Botao pequeno icone={mdiCamera} onClick={() => campoDaFoto.current?.click()}>{nova || foto ? 'Trocar a foto' : 'Escolher a foto'}</Botao>
            <input ref={campoDaFoto} type="file" accept="image/*" hidden onChange={e => { escolherFoto(e.target.files?.[0]); e.target.value = ''; }} />
            {(nova || foto) && <Botao pequeno variante="discreto" onClick={() => { setNova(null); setFoto(''); }}>Tirar a foto</Botao>}
          </div>
        </div>
      </div>
    </JanelaVn>
  );
}

function JanelaDeColar({ veiculoId, itemId, fechar, feito }: { veiculoId: string; itemId: string; fechar: () => void; feito: Feito }) {
  const [texto, setTexto] = useState('');
  const [gravando, setGravando] = useState(false);
  const linhas = linhasColadas(texto);
  const ruins = linhas.filter(l => erroDoTextoDaEtapa(l));
  const criar = async () => {
    setGravando(true);
    const ok = await feito(await gravarRoteiro({ acao: 'varias', veiculo_id: veiculoId, item_id: itemId, etapas: linhas.map(t => ({ texto: t })) }), `${linhas.length} etapa(s) incluída(s).`);
    if (!ok) setGravando(false);
  };
  return (
    <JanelaVn titulo="Colar passos" sub="Um passo por linha; o número do começo sai sozinho. Foto, material e tempo se colocam depois, em cada etapa." tamanho="media" onFechar={fechar}
      rodape={<><Botao onClick={fechar}>Cancelar</Botao><Botao variante="primario" disabled={gravando || !linhas.length || ruins.length > 0} onClick={criar}>{gravando ? 'Criando…' : `Criar ${linhas.length || ''} etapa(s)`}</Botao></>}>
      <div className="acn-rot-form">
        <textarea className="acn-input" rows={10} value={texto} onChange={e => setTexto(e.target.value)} placeholder={'1. Soltar o revestimento da coluna\n2. Passar o chicote\n3. Fixar a sirene'} aria-label="Passos, um por linha" />
        {ruins.length > 0 && <Faixa tom="erro">{ruins.length} linha(s) com menos de 2 ou mais de {LIMITE_DO_TEXTO} letras: {ruins[0].slice(0, 80)}</Faixa>}
      </div>
    </JanelaVn>
  );
}

function JanelaDeCopiar({ veiculoId, itemId, jaTem, nomes, fechar, feito }: {
  veiculoId: string; itemId: string; jaTem: number; nomes: ReadonlyMap<string, { codigo: string | null; nome: string }>; fechar: () => void; feito: Feito;
}) {
  const [pares, setPares] = useState<ParComRoteiro[] | null>(null);
  const [carros, setCarros] = useState<Map<string, string>>(new Map());
  const [falha, setFalha] = useState('');
  const [escolha, setEscolha] = useState('');
  const [gravando, setGravando] = useState(false);
  useEffect(() => {
    let vivo = true;
    (async () => {
      const r = await lerParesComRoteiro();
      if (!vivo) return;
      if (r.erro) { setFalha(r.erro); return; }
      const ids = [...new Set(r.pares.map(p => p.veiculo_id))];
      const v = ids.length ? await bancoOp.from('veiculos').select('id,nome_exibicao,marca,modelo').in('id', ids) : { data: [], error: null };
      if (!vivo) return;
      if (v.error) { setFalha(v.error.message); return; }
      setCarros(new Map((v.data || []).map(c => [c.id, c.nome_exibicao || [c.marca, c.modelo].filter(Boolean).join(' ')])));
      // o mesmo item em outro carro vem primeiro: é o caso mais comum de copiar
      setPares(r.pares.filter(p => !(p.veiculo_id === veiculoId && p.item_id === itemId))
        .sort((a, b) => Number(b.item_id === itemId) - Number(a.item_id === itemId)));
    })();
    return () => { vivo = false; };
  }, [veiculoId, itemId]);
  const nomeDoPar = (p: ParComRoteiro) => `${nomes.get(p.item_id) ? rotulo(nomes.get(p.item_id)!) : 'item'} — ${carros.get(p.veiculo_id) || 'veículo'} (${p.etapas} etapa(s))`;
  const copiar = async () => {
    const [de_veiculo_id, de_item_id] = escolha.split('|');
    setGravando(true);
    const ok = await feito(await gravarRoteiro({ acao: 'copiar', veiculo_id: veiculoId, item_id: itemId, de_veiculo_id, de_item_id }), 'Etapas copiadas.');
    if (!ok) setGravando(false);
  };
  return (
    <JanelaVn titulo="Copiar de outro carro ou item" tamanho="media" onFechar={fechar}
      rodape={<><Botao onClick={fechar}>Cancelar</Botao><Botao variante="primario" data-acn-salvar="" disabled={gravando || !escolha} onClick={copiar}>{gravando ? 'Copiando…' : 'Copiar as etapas'}</Botao></>}>
      <div className="acn-rot-form">
        {falha ? <Faixa tom="erro">Não foi possível ler os roteiros para copiar ({falha}).</Faixa>
          : !pares ? <span className="acn-ajuda">Lendo os roteiros…</span>
            : !pares.length ? <span className="acn-ajuda">Ainda não há outro roteiro escrito para copiar.</span>
              : <SelectBusca opcoes={pares.map(p => ({ valor: `${p.veiculo_id}|${p.item_id}`, rotulo: nomeDoPar(p), busca: [nomeDoPar(p)] }))} valor={escolha} onChange={setEscolha} placeholder="Procure o carro ou o item" />}
        {jaTem > 0 && <Faixa tom="atencao">Este item já tem {jaTem} etapa(s): as copiadas entram depois delas.</Faixa>}
      </div>
    </JanelaVn>
  );
}
