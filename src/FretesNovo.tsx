// Novo frete (janela) — Logística > Fretes (pedido do usuário em 02/12/2026).
// Antes era um formulário comprido que abria DENTRO do cartão, empurrando a tabela para baixo. Agora é uma janela só dele, com a direção (entrada ou saída) escolhida em primeiro lugar,
// o vínculo com a OP, a licitação ou o pedido de compra e, no fim, uma conferência do que ainda falta para a transportadora conseguir cotar. Nada é obrigatório além da descrição ("sem
// engessar o processo"): o frete que nasce incompleto aparece no quadro com o selo âmbar "Falta peso ou medidas" e se completa depois, pelo botão "Editar embalagem" da janela do frete.
// As gravações são as de sempre (`pcp_fretes`); a única diferença é que agora a linha devolvida é conferida (ficou "ok, 0 linhas" no passado quando o banco negava).
import React, { useEffect, useRef, useState } from 'react';
import { mdiCheck, mdiContentSaveOutline, mdiLinkVariant, mdiTrayArrowDown, mdiTrayArrowUp } from '@mdi/js';
import { bancoLogistica as supabase } from './banco';
import type { Livre } from './LogisticaTipos';
import type { Opl } from './OpTipo';
import type { UsuarioLogado } from './UsuarioLogado';
import { Botao, BotaoFechar, Chips, Faixa } from './Interface';
import Icone from './Icone';
import { CampoCep } from './CampoCep';
import { CampoMoeda } from './CampoMoeda';
import { conferirCepAntesDeSalvar, cepParaGravar } from './Cep';
import { explicarErroDoBanco } from './ErroDoBanco';
import { mostrarAviso } from './Feedback';

export const VAZIO_FRETE = {
  direcao: 'outbound', descricao: '', origem: '', destino: '', data_prevista: '', pedido_compra_id: '',
  // Dados fiscais/logísticos do transporte
  cnpj_cpf_pagador: '', cep_origem: '', cep_destino: '',
  cnpj_cpf_remetente: '', cnpj_cpf_destinatario: '',
  valor_nota: '', quantidade_volumes: '', peso_total: '',
  medida_altura: '', medida_largura: '', medida_comprimento: '',
  // Vínculo a processo (OP/OS ou Licitação) — null = motivo só em texto livre (descricao)
  vinculo_tipo: null as string | null, vinculo_id: null as string | null, vinculo_desc: '',
};
export type FormDoFrete = typeof VAZIO_FRETE;

const numeroOuNulo = (v: unknown): number | null => { if (v === '' || v == null) return null; const n = parseFloat(String(v).replace(',', '.')); return Number.isFinite(n) ? n : null; };

/** O que ainda falta, no formulário, para uma transportadora conseguir cotar. Só avisa: o frete é criado mesmo assim. */
export function faltaParaCotar(f: FormDoFrete): string[] {
  const falta: string[] = [];
  const positivo = (v: unknown) => { const n = numeroOuNulo(v); return n != null && n > 0; };
  if (!String(f.destino).trim() && String(f.cep_destino).replace(/\D/g, '').length < 8) falta.push('o destino (cidade ou CEP)');
  if (!positivo(f.quantidade_volumes)) falta.push('os volumes');
  if (!positivo(f.peso_total)) falta.push('o peso');
  if (!positivo(f.medida_altura) || !positivo(f.medida_largura) || !positivo(f.medida_comprimento)) falta.push('as três medidas');
  if (!f.data_prevista) falta.push('a data prevista de entrega');
  return falta;
}

// ─── Autocomplete de OP/OS — vínculo do frete a um processo (mesmo padrão de
// OplAutocomplete em FormacaoPrecosTab.tsx) ──────────────────────────────────
function OplAutocompleteFrete({ value, onSelect }: { value?: string; onSelect: (o: Livre | null) => void }) {
  const [query, setQuery]       = useState(value || '');
  const [resultados, setRes]    = useState<Opl[]>([]);
  const [buscando, setBuscando] = useState(false);
  const [aberto, setAberto]     = useState(false);
  const timerRef                = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => { setQuery(value || ''); }, [value]);
  useEffect(() => () => { if (timerRef.current) clearTimeout(timerRef.current); }, []);

  const buscar = (texto: string) => {
    setQuery(texto);
    clearTimeout(timerRef.current!);
    if (!texto || texto.length < 2) { setRes([]); setAberto(false); return; }
    timerRef.current = setTimeout(async () => {
      setBuscando(true);
      const { data } = await supabase.from('oples')
        .select('id, opl, cliente_nome, status_geral')
        .or(`opl.ilike.%${texto}%,cliente_nome.ilike.%${texto}%`)
        .limit(8);
      setRes(data || []);
      setBuscando(false);
      setAberto(true);
    }, 300);
  };

  const selecionar = (op: Opl) => {
    setQuery(op.opl);
    setAberto(false);
    setRes([]);
    onSelect(op);
  };

  return (
    <div className="acn-sugestao">
      <input className="acn-input" aria-label="Buscar OP ou OS"
        placeholder="Buscar OP/OS por número ou cliente..."
        value={query}
        onChange={e => buscar(e.target.value)}
        onFocus={() => resultados.length > 0 && setAberto(true)}
        onBlur={() => setTimeout(() => setAberto(false), 180)} />
      {aberto && (
        <div className="acn-sugestao-lista">
          {buscando && <div className="acn-sugestao-vazio">Buscando...</div>}
          {!buscando && resultados.length === 0 && <div className="acn-sugestao-vazio">Nada encontrado.</div>}
          {resultados.map(o => (
            <div key={o.id} className="acn-sugestao-item" onMouseDown={() => selecionar(o)}>
              <strong>{o.opl}</strong> — {o.cliente_nome} <span className="acn-fraco">({o.status_geral})</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Autocomplete de Licitação — vínculo do frete a um processo ──────────────
function LicitacaoAutocompleteFrete({ value, onSelect }: { value?: string; onSelect: (l: Livre | null) => void }) {
  const [query, setQuery]       = useState(value || '');
  const [resultados, setRes]    = useState<Livre[]>([]);
  const [buscando, setBuscando] = useState(false);
  const [aberto, setAberto]     = useState(false);
  const timerRef                = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => { setQuery(value || ''); }, [value]);
  useEffect(() => () => { if (timerRef.current) clearTimeout(timerRef.current); }, []);

  const buscar = (texto: string) => {
    setQuery(texto);
    clearTimeout(timerRef.current!);
    if (!texto || texto.length < 2) { setRes([]); setAberto(false); return; }
    timerRef.current = setTimeout(async () => {
      setBuscando(true);
      const { data } = await supabase.from('licitacoes_basico')
        .select('id, numero, nome_projeto, orgao')
        .or(`numero.ilike.%${texto}%,nome_projeto.ilike.%${texto}%`)
        .limit(8);
      setRes(data || []);
      setBuscando(false);
      setAberto(true);
    }, 300);
  };

  const selecionar = (l: Livre) => {
    setQuery(`${l.numero} — ${l.nome_projeto}`);
    setAberto(false);
    setRes([]);
    onSelect(l);
  };

  return (
    <div className="acn-sugestao">
      <input className="acn-input" aria-label="Buscar licitação"
        placeholder="Buscar licitação por número ou nome do projeto..."
        value={query}
        onChange={e => buscar(e.target.value)}
        onFocus={() => resultados.length > 0 && setAberto(true)}
        onBlur={() => setTimeout(() => setAberto(false), 180)} />
      {aberto && (
        <div className="acn-sugestao-lista">
          {buscando && <div className="acn-sugestao-vazio">Buscando...</div>}
          {!buscando && resultados.length === 0 && <div className="acn-sugestao-vazio">Nada encontrado.</div>}
          {resultados.map(l => (
            <div key={l.id} className="acn-sugestao-item" onMouseDown={() => selecionar(l)}>
              <strong>{l.numero}</strong> — {l.nome_projeto} <span className="acn-fraco">({l.orgao})</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── A janela ────────────────────────────────────────────────────────────────
export function NovoFreteModal({ pedidosCompra, currentUser, direcaoInicial, onClose, aoCriar }: {
  pedidosCompra: Livre[]; currentUser: UsuarioLogado; direcaoInicial?: 'inbound' | 'outbound'; onClose: () => void; aoCriar: () => void | Promise<void>;
}) {
  const [form, setForm] = useState<FormDoFrete>({ ...VAZIO_FRETE, direcao: direcaoInicial || 'outbound' });
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState('');
  const set = <K extends keyof FormDoFrete>(campo: K, valor: FormDoFrete[K]) => setForm(f => ({ ...f, [campo]: valor }));
  const falta = faltaParaCotar(form);
  const entrada = form.direcao === 'inbound';

  const criar = async () => {
    if (salvando) return;
    if (!form.descricao.trim()) { setErro('Descreva o que está sendo transportado.'); return; }
    // R17 (13/10/2026): os CEPs, quando informados, precisam ser válidos (a conferência da embalagem); continuam opcionais neste formulário
    const recusaCep = (await conferirCepAntesDeSalvar(form.cep_origem, 'CEP de origem')) || (await conferirCepAntesDeSalvar(form.cep_destino, 'CEP de destino'));
    if (recusaCep) { setErro(recusaCep); return; }
    setErro(''); setSalvando(true);
    const volumes = form.quantidade_volumes === '' ? null : parseInt(form.quantidade_volumes, 10);
    const { data, error } = await supabase.from('pcp_fretes').insert([{
      direcao: form.direcao,
      descricao: form.descricao.trim(),
      origem: form.origem.trim() || null,
      destino: form.destino.trim() || null,
      data_prevista: form.data_prevista || null,
      pedido_compra_id: form.pedido_compra_id || null,
      // Dados fiscais/logísticos
      cnpj_cpf_pagador:      form.cnpj_cpf_pagador.trim()      || null,
      cep_origem:            cepParaGravar(form.cep_origem),
      cep_destino:           cepParaGravar(form.cep_destino),
      cnpj_cpf_remetente:    form.cnpj_cpf_remetente.trim()    || null,
      cnpj_cpf_destinatario: form.cnpj_cpf_destinatario.trim() || null,
      valor_nota:            numeroOuNulo(form.valor_nota),
      quantidade_volumes:    volumes != null && Number.isFinite(volumes) ? volumes : null,
      peso_total:            numeroOuNulo(form.peso_total),
      medida_altura:         numeroOuNulo(form.medida_altura),
      medida_largura:        numeroOuNulo(form.medida_largura),
      medida_comprimento:    numeroOuNulo(form.medida_comprimento),
      // Vínculo a processo
      vinculo_tipo: form.vinculo_tipo || null,
      vinculo_id:   form.vinculo_id   || null,
      vinculo_desc: form.vinculo_desc || null,
      criado_por: currentUser?.email,
      criado_por_nome: currentUser?.nome,
    }]).select('id');
    setSalvando(false);
    if (error) { setErro(explicarErroDoBanco(error)); return; }
    if (!data || data.length === 0) { setErro('O banco não confirmou o frete. Atualize o quadro e confira se ele apareceu antes de criar de novo.'); return; }
    mostrarAviso('Frete registrado: ele já está na coluna "Em cotação".', 'ok');
    await aoCriar();
    onClose();
  };

  return (
    <div className="modal-overlay" onClick={e => { if (e.target === e.currentTarget && !salvando) onClose(); }}>
      <div className="modal-box acn-modal-cadastro acn-fre-jan acn-fre-jan-novo" role="dialog" aria-label="Novo frete">
        <div className="acn-modal-cab">
          <span className="modal-title">Novo frete</span>
          <BotaoFechar onClick={onClose} />
        </div>
        <div className="acn-modal-corpo acn-form-cheio">
          <div className="acn-terc-campo">
            <span className="acn-label">Sentido do frete</span>
            <Chips rotulo="Sentido do frete" ativo={form.direcao} onChange={id => set('direcao', id)} itens={[
              { id: 'outbound', rotulo: 'Saída (outbound)', icone: mdiTrayArrowUp, titulo: 'A carga sai da ACN: venda, remessa, envio ao cliente.' },
              { id: 'inbound', rotulo: 'Entrada (inbound)', icone: mdiTrayArrowDown, titulo: 'A carga chega na ACN: compra, devolução, retirada.' },
            ]} />
            <p className="acn-terc-dica">{entrada ? 'Entrada: a carga chega na ACN (uma compra, uma devolução).' : 'Saída: a carga sai da ACN (uma venda, uma remessa ao cliente).'}</p>
          </div>

          <div className="acn-terc-campo">
            <label className="acn-label" htmlFor="nf-desc">Descrição *</label>
            <input id="nf-desc" className="acn-input" value={form.descricao} onChange={e => set('descricao', e.target.value)} placeholder="O que está sendo transportado" autoFocus />
          </div>

          <div className="acn-terc-grade">
            <div className="acn-terc-campo"><label className="acn-label" htmlFor="nf-orig">Origem</label>
              <input id="nf-orig" className="acn-input" value={form.origem} onChange={e => set('origem', e.target.value)} placeholder="Cidade / UF ou quem envia" /></div>
            <div className="acn-terc-campo"><label className="acn-label" htmlFor="nf-dest">Destino</label>
              <input id="nf-dest" className="acn-input" value={form.destino} onChange={e => set('destino', e.target.value)} placeholder="Cidade / UF ou quem recebe" /></div>
            <div className="acn-terc-campo"><label className="acn-label" htmlFor="nf-prev">Entrega prevista</label>
              <input id="nf-prev" type="date" className="acn-input" value={form.data_prevista} onChange={e => set('data_prevista', e.target.value)} /></div>
          </div>

          {/* ── MOTIVO DA COTAÇÃO — texto livre (Descrição acima) ou vínculo a um processo ── */}
          <div className="acn-quadro">
            <div className="acn-quadro-titulo">Para que é este frete? (opcional)</div>
            <Chips rotulo="Vínculo do frete" ativo={form.vinculo_tipo || 'livre'}
              onChange={id => setForm(f => ({ ...f, vinculo_tipo: id === 'livre' ? null : id, vinculo_id: null, vinculo_desc: '' }))}
              itens={[
                { id: 'livre',     rotulo: 'Só texto livre' },
                { id: 'op_os',     rotulo: 'Vincular a OP/OS',       icone: mdiLinkVariant },
                { id: 'licitacao', rotulo: 'Vincular a Licitação',   icone: mdiLinkVariant },
              ]} />
            {form.vinculo_tipo === 'op_os' && (
              <OplAutocompleteFrete value={form.vinculo_desc}
                onSelect={o => o
                  ? setForm(f => ({ ...f, vinculo_id: o.id, vinculo_desc: `${o.opl} — ${o.cliente_nome}` }))
                  : setForm(f => ({ ...f, vinculo_id: null, vinculo_desc: '' }))} />
            )}
            {form.vinculo_tipo === 'licitacao' && (
              <LicitacaoAutocompleteFrete value={form.vinculo_desc}
                onSelect={l => l
                  ? setForm(f => ({ ...f, vinculo_id: l.id, vinculo_desc: `${l.numero} — ${l.nome_projeto}` }))
                  : setForm(f => ({ ...f, vinculo_id: null, vinculo_desc: '' }))} />
            )}
            {form.vinculo_id && <div className="acn-vinculado"><Icone path={mdiCheck} size={14} /> Vinculado: {form.vinculo_desc}</div>}
            {pedidosCompra.length > 0 && (
              <div className="acn-terc-campo"><label className="acn-label" htmlFor="nf-pc">Pedido de compra {entrada ? '(é o mais comum nas entradas)' : '(opcional)'}</label>
                <select id="nf-pc" className="acn-input" value={form.pedido_compra_id} onChange={e => set('pedido_compra_id', e.target.value)}>
                  <option value="">— Não vincular —</option>
                  {pedidosCompra.map(p => (
                    <option key={p.id} value={p.id}>{p.numero_pedido ? `#${p.numero_pedido} — ` : ''}{p.descricao_material || '(sem descrição)'}</option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {/* ── DADOS DO TRANSPORTE: é o que a transportadora precisa para cotar ── */}
          <div className="acn-quadro">
            <div className="acn-quadro-titulo">Dados do transporte (é o que a transportadora precisa para cotar)</div>
            <div className="acn-terc-grade">
              <div className="acn-terc-campo"><label className="acn-label">CEP de origem</label><CampoCep valor={form.cep_origem} onChange={v => set('cep_origem', v)} rotulo="CEP Origem" /></div>
              <div className="acn-terc-campo"><label className="acn-label">CEP de destino</label><CampoCep valor={form.cep_destino} onChange={v => set('cep_destino', v)} rotulo="CEP Destino" /></div>
              <div className="acn-terc-campo"><label className="acn-label" htmlFor="nf-nota">Valor da nota (R$)</label>
                <CampoMoeda id="nf-nota" className="acn-input" value={form.valor_nota} onChange={reais => set('valor_nota', reais)} placeholder="Ex: 1500,00" /></div>
            </div>
            <div className="acn-terc-grade">
              <div className="acn-terc-campo"><label className="acn-label" htmlFor="nf-vol">Volumes</label>
                <input id="nf-vol" type="number" min={1} className="acn-input" value={form.quantidade_volumes} onChange={e => set('quantidade_volumes', e.target.value)} /></div>
              <div className="acn-terc-campo"><label className="acn-label" htmlFor="nf-peso">Peso total (kg)</label>
                <input id="nf-peso" className="acn-input" inputMode="decimal" value={form.peso_total} onChange={e => set('peso_total', e.target.value)} placeholder="Ex: 12,5" /></div>
              <div className="acn-terc-campo"><label className="acn-label" htmlFor="nf-alt">Altura (cm)</label>
                <input id="nf-alt" className="acn-input" inputMode="decimal" value={form.medida_altura} onChange={e => set('medida_altura', e.target.value)} /></div>
              <div className="acn-terc-campo"><label className="acn-label" htmlFor="nf-larg">Largura (cm)</label>
                <input id="nf-larg" className="acn-input" inputMode="decimal" value={form.medida_largura} onChange={e => set('medida_largura', e.target.value)} /></div>
              <div className="acn-terc-campo"><label className="acn-label" htmlFor="nf-comp">Comprimento (cm)</label>
                <input id="nf-comp" className="acn-input" inputMode="decimal" value={form.medida_comprimento} onChange={e => set('medida_comprimento', e.target.value)} /></div>
            </div>
            <div className="acn-terc-grade">
              <div className="acn-terc-campo"><label className="acn-label" htmlFor="nf-pag">CPF/CNPJ do pagador</label>
                <input id="nf-pag" className="acn-input" value={form.cnpj_cpf_pagador} onChange={e => set('cnpj_cpf_pagador', e.target.value)} /></div>
              <div className="acn-terc-campo"><label className="acn-label" htmlFor="nf-rem">CPF/CNPJ do remetente</label>
                <input id="nf-rem" className="acn-input" value={form.cnpj_cpf_remetente} onChange={e => set('cnpj_cpf_remetente', e.target.value)} /></div>
              <div className="acn-terc-campo"><label className="acn-label" htmlFor="nf-dst">CPF/CNPJ do destinatário</label>
                <input id="nf-dst" className="acn-input" value={form.cnpj_cpf_destinatario} onChange={e => set('cnpj_cpf_destinatario', e.target.value)} /></div>
            </div>
          </div>

          {falta.length > 0 && (
            <Faixa tom="atencao">
              Dá para registrar agora, mas ainda falta {falta.join(', ')}. O frete vai para "Em cotação" com o selo "Falta peso ou medidas" e você completa depois (botão "Editar embalagem" na janela do frete).
            </Faixa>
          )}
          {erro && <Faixa tom="erro">{erro}</Faixa>}
        </div>
        <div className="acn-modal-rodape">
          <Botao variante="secundario" onClick={onClose} disabled={salvando}>Cancelar</Botao>
          <Botao data-acn-salvar variante="primario" icone={mdiContentSaveOutline} onClick={criar} disabled={salvando}>{salvando ? 'Salvando…' : 'Registrar frete'}</Botao>
        </div>
      </div>
    </div>
  );
}
