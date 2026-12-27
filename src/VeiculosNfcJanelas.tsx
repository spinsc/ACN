// VISUAL NOVO — Dossiê NFC (etapa 23, 26/12/2026): as janelas de cadastrar o veículo e de gravar a etiqueta.
import React, { useEffect, useRef, useState } from 'react';
import { mdiClose, mdiNfcVariant } from '@mdi/js';
import { bancoCadastros as supabase } from './banco';
import { confirmarRemocao } from './Feedback';
import { Botao, BotaoTirar, Faixa, ItemDeLista, diaISO } from './Interface';
import { podeDescartarJanela } from './JanelaFecharFora';
import { buscarPorPalavras } from './SearchUtils';
import { ParteVn, SeloVn } from './VisualNovo';
import { JanelaVn } from './VisualNovoJanela';
import { BotaoCopiar, fmtData, type ProdutoComGarantia, type VeiculoNfc } from './VeiculosNfcFicha';

// ─── Autocomplete de OP/OS ───────────────────────────────────────────────────
const TOM_DO_STATUS: Record<string, 'bom' | 'atencao' | 'info'> = { 'Faturado': 'bom', 'Aguarda Emissao NF': 'atencao', 'Em Producao': 'info', 'Finalizado': 'bom' };
type OpAchada = { id: string; opl: string; cliente_nome: string | null; status_geral: string | null; chassi: string | null; modelo: string | null; data_prevista_entrega: string | null };

function OplAutocomplete({ oplNumero, oplId, onChange }: { oplNumero: string; oplId: string; onChange: (op: OpAchada | null) => void }) {
  const [busca, setBusca] = useState(oplNumero || '');
  const [resultados, setResultados] = useState<OpAchada[]>([]);
  const [aberto, setAberto] = useState(false);
  const [buscando, setBuscando] = useState(false);
  const [erroBusca, setErroBusca] = useState('');
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const seqRef = useRef(0);   // 7.x (23/10/2026): resposta de uma busca antiga não pode sobrescrever a da busca mais nova

  // Fecha a lista ao clicar fora
  useEffect(() => {
    const handler = (e: MouseEvent) => { if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setAberto(false); };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const pesquisar = (texto: string) => {
    setBusca(texto);
    if (timerRef.current) clearTimeout(timerRef.current);
    seqRef.current++;
    // a vírgula e os parênteses quebram o filtro "ou" do banco ("Polícia Civil, SC" dava erro e a lista dizia "Nenhuma OP encontrada"): saem do termo
    const termo = String(texto || '').replace(/[%,()\\*]/g, ' ').replace(/\s+/g, ' ').trim();
    if (termo.length < 2) { setResultados([]); setErroBusca(''); setBuscando(false); setAberto(false); return; }
    timerRef.current = setTimeout(async () => {
      const minha = ++seqRef.current;
      setBuscando(true);
      const { data, error } = await supabase.from('oples')
        .select('id, opl, cliente_nome, status_geral, chassi, modelo, data_prevista_entrega')
        .not('status_geral', 'eq', 'Cancelado')
        .or(`opl.ilike.%${termo}%,cliente_nome.ilike.%${termo}%,chassi.ilike.%${termo}%`)
        .order('opl', { ascending: false })
        .limit(10);
      if (minha !== seqRef.current) return;   // outra busca começou depois desta
      setErroBusca(error ? (error.message || 'falha na consulta') : '');
      setResultados(error ? [] : (data || []));
      setAberto(true);
      setBuscando(false);
    }, 300);
  };

  const selecionar = (op: OpAchada) => { setBusca(op.opl); setAberto(false); onChange(op); };
  const limpar = () => { setBusca(''); setResultados([]); setAberto(false); onChange(null); };

  return (
    <div ref={wrapRef} className="acn-cad-largo acn-nfcv-busca">
      <label className="acn-label" htmlFor="nfc-op">Vincular OP / OS (busca por número ou cliente)</label>
      <div className="acn-nfcv-busca-linha">
        <input id="nfc-op" className="acn-input" autoComplete="off" value={busca} onChange={e => pesquisar(e.target.value)}
          onFocus={() => busca.length >= 2 && resultados.length > 0 && setAberto(true)} placeholder="Buscar OP: OP-2024-0042 ou Polícia Civil..." />
        {busca && <Botao variante="discreto" icone={mdiClose} title="Limpar a OP" aria-label="Limpar a OP" data-acn-altera="" onClick={limpar} />}
      </div>
      {oplId && oplNumero && <SeloVn tom="bom">Vinculado: {oplNumero} — campos preenchidos automaticamente</SeloVn>}
      {aberto && (
        <div className="acn-nfcv-achados">
          {buscando ? <p className="acn-ajuda">Buscando...</p>
            : erroBusca ? <Faixa tom="erro">Não foi possível buscar as OPs ({erroBusca}). Isso não quer dizer que a OP não exista.</Faixa>
              : resultados.length === 0 ? <p className="acn-ajuda">Nenhuma OP encontrada.</p>
                : resultados.map(r => (
                  <ItemDeLista key={r.id} data-acn-altera="" onClick={() => selecionar(r)}>
                    <span><b>{r.opl}</b><small>{[r.cliente_nome, r.chassi && `Chassi: ${r.chassi}`, r.modelo].filter(Boolean).join(' · ')}</small></span>
                    <SeloVn tom={TOM_DO_STATUS[r.status_geral || ''] ?? 'neutro'}>{r.status_geral}</SeloVn>
                  </ItemDeLista>
                ))}
        </div>
      )}
    </div>
  );
}

// ─── Gravar a etiqueta ────────────────────────────────────────────────────────
type LeitorNfc = { write: (m: { records: { recordType: string; data: string }[] }) => Promise<void> };
type JanelaComNfc = Window & { NDEFReader?: new () => LeitorNfc };   // a API de NFC do navegador não tem tipo

export function JanelaGravarTag({ url, chassi, onClose }: { url: string; chassi: string; onClose: () => void }) {
  const [gravando, setGravando] = useState(false);
  const [resultado, setResultado] = useState<null | 'ok' | 'erro' | 'unsupported'>(null);
  const [erroMsg, setErroMsg] = useState('');

  const gravarViaNfc = async () => {
    const Leitor = (window as JanelaComNfc).NDEFReader;
    if (!Leitor) { setResultado('unsupported'); return; }
    try {
      setGravando(true);
      setResultado(null);
      await new Leitor().write({ records: [{ recordType: 'url', data: url }] });
      setResultado('ok');
    } catch (err) {
      setErroMsg((err as Error)?.message || 'Erro desconhecido');
      setResultado('erro');
    } finally {
      setGravando(false);
    }
  };

  return (
    <JanelaVn tamanho="media" className="acn-nfcv-janela" titulo="Gravar Tag NFC" sub={`Chassi: ${chassi}`} onFechar={onClose} rodape={<Botao onClick={onClose}>Fechar</Botao>}>
      <div className="acn-pcp-caixa acn-nfcv-etiqueta">
        <img src={`https://api.qrserver.com/v1/create-qr-code/?size=100x100&data=${encodeURIComponent(url)}`} alt="QR Code" width={100} height={100} />
        <div>
          <span className="acn-label">URL a gravar na etiqueta</span>
          <code className="acn-nfcv-url">{url}</code>
          <div className="acn-nfcv-botoes"><BotaoCopiar texto={url} rotulo="Copiar URL" /></div>
        </div>
      </div>

      <ParteVn titulo="Opção 1: gravar diretamente (Chrome Android)">
        <div className="acn-pcp-caixa">
          <Botao variante="primario" icone={mdiNfcVariant} onClick={gravarViaNfc} disabled={gravando}>{gravando ? 'Aproxime a tag NFC agora...' : 'Gravar Tag Agora'}</Botao>
          <p className="acn-ajuda">Requer Chrome 89+ no Android · HTTPS · Permissão NFC ativada nas configurações</p>
          {resultado === 'ok' && <Faixa tom="ok">Tag gravada com sucesso! Teste a leitura com o celular.</Faixa>}
          {resultado === 'erro' && <Faixa tom="erro">{erroMsg || 'Erro ao gravar. Verifique se o NFC está ativado e tente novamente.'}</Faixa>}
          {resultado === 'unsupported' && <Faixa tom="atencao">Web NFC não disponível neste navegador. Use o método via NFC Tools abaixo.</Faixa>}
        </div>
      </ParteVn>

      <ParteVn titulo="Opção 2: pelo aplicativo NFC Tools (iOS ou Android)">
        <div className="acn-pcp-caixa">
          <p className="acn-ajuda">Download gratuito na App Store / Play Store</p>
          <ol className="acn-nfcv-passos">
            <li>Abra o app NFC Tools no celular</li>
            <li>Toque em "Escrever" (Write)</li>
            <li>Toque em "Adicionar um registro"</li>
            <li>Selecione "URL / URI"</li>
            <li>Cole a URL abaixo no campo:<code className="acn-nfcv-url">{url}</code></li>
            <li>Toque em "Escrever / Write"</li>
            <li>Aproxime a etiqueta NFC da parte traseira do celular</li>
          </ol>
          <p className="acn-ajuda">Dica: use etiquetas NFC tipo NTAG213 ou NTAG215, comuns e baratas. Capacidade mínima recomendada: 144 bytes (suficiente para a URL).</p>
        </div>
      </ParteVn>
    </JanelaVn>
  );
}

// ─── Cadastrar ou editar o veículo ────────────────────────────────────────────
const FORM_VAZIO = {
  chassi: '', placa: '', modelo: '', orgao_cliente: '',
  opl_numero: '', opl_id: '', data_entrega: '', data_fim_garantia: '',
  manual_pdf_url: '', pin_acesso: '123456',
};
type FormDoVeiculo = typeof FORM_VAZIO;
type ProdutoAchado = { id: string; nome: string; garantia_meses: number | null; codigo: string | null };

const calcFimGarantia = (dataEntrega: string, meses: number) => {
  if (!dataEntrega) return '';
  // R16 (05/10/2026): a entrega é coluna date ("AAAA-MM-DD"); `new Date(texto)` é a meia-noite de Londres, que no Brasil
  // ainda é o dia anterior — o fim da garantia saía gravado UM DIA ANTES do certo. Com a hora local o dia fica o mesmo.
  const d = new Date(dataEntrega + 'T00:00:00');
  d.setMonth(d.getMonth() + Number(meses));
  return diaISO(d);
};

export function JanelaDoVeiculo({ veiculo, onClose, onSalvo }: { veiculo: VeiculoNfc | null; onClose: () => void; onSalvo: (gravado: Partial<VeiculoNfc>) => void }) {
  const [form, setForm] = useState<FormDoVeiculo>(() => {
    const f = { ...FORM_VAZIO };
    if (veiculo) (Object.keys(f) as (keyof FormDoVeiculo)[]).forEach(k => { f[k] = veiculo[k] || FORM_VAZIO[k]; });
    return f;
  });
  const [salvando, setSalvando] = useState(false);
  const [prodGar, setProdGar] = useState<ProdutoComGarantia[]>(veiculo?.produtos_instalados || []);
  const [prodSearch, setProdSearch] = useState('');
  const [prodResults, setProdResults] = useState<ProdutoAchado[]>([]);
  const [erroProd, setErroProd] = useState('');
  const seqProd = useRef(0);        // 7.x: a resposta de uma busca antiga não sobrescreve a da mais nova
  const salvandoRef = useRef(false);   // 7.x: clique duplo gravava duas vezes
  const corpo = useRef<HTMLDivElement>(null);

  const buscarProdutos = async (q: string) => {
    const minha = ++seqProd.current;
    if (q.length < 2) { setProdResults([]); setErroProd(''); return; }
    const { data, error } = await buscarPorPalavras(supabase.from('cadastro_produtos')
      .select('id, nome, garantia_meses, codigo')
      .eq('ativo', true), ['nome_norm', 'codigo_norm'], q).limit(8);
    if (minha !== seqProd.current) return;
    setErroProd(error ? (error.message || 'falha na consulta') : '');
    setProdResults(error ? [] : (data || []));
  };

  const addProduto = (prod: ProdutoAchado) => {
    const meses = prod.garantia_meses || 12;
    setProdGar(g => [...g, { produto_id: prod.id, produto_nome: prod.nome, garantia_meses: meses, data_fim_garantia: calcFimGarantia(form.data_entrega, meses) }]);
    setProdSearch(''); setProdResults([]);
  };

  const updateProdGar = (idx: number, meses: number) => {
    setProdGar(g => g.map((p, i) => i !== idx ? p : { ...p, garantia_meses: meses, data_fim_garantia: calcFimGarantia(form.data_entrega, meses) }));
  };

  const set = (k: keyof FormDoVeiculo, v: string) => {
    setForm(f => ({ ...f, [k]: v }));
    // o vencimento de cada produto acompanha a data de entrega
    if (k === 'data_entrega') setProdGar(g => g.map(p => ({ ...p, data_fim_garantia: calcFimGarantia(v, p.garantia_meses) })));
  };

  const salvar = async () => {
    if (salvandoRef.current) return;
    if (!form.chassi.trim()) { alert('Chassi obrigatório.'); return; }
    salvandoRef.current = true;
    setSalvando(true);
    const payload = {
      chassi:            form.chassi.trim().toUpperCase(),
      placa:             form.placa.trim().toUpperCase() || null,
      modelo:            form.modelo.trim() || null,
      orgao_cliente:     form.orgao_cliente.trim() || null,
      opl_numero:        form.opl_numero.trim() || null,
      opl_id:            form.opl_id.trim() || null,
      data_entrega:       form.data_entrega || null,
      data_fim_garantia:  form.data_fim_garantia || null,
      produtos_instalados: prodGar,
      manual_pdf_url:     form.manual_pdf_url.trim() || null,
      pin_acesso:        form.pin_acesso.trim() || '123456',
      atualizado_em:     new Date().toISOString(),
    };
    let error;
    if (veiculo) {
      // .select('id'): atualização que o banco recusa sem erro (0 linhas) não pode valer como "atualizado"
      const r = await supabase.from('veiculos_nfc').update(payload).eq('id', veiculo.id).select('id');
      error = r.error || ((r.data || []).length ? null : { code: '', message: 'o banco não atualizou nenhum veículo (ele pode ter sido excluído por outra pessoa)' });
    } else {
      ({ error } = await supabase.from('veiculos_nfc').insert([payload]));
    }
    salvandoRef.current = false;
    setSalvando(false);
    if (error) { alert(error.code === '23505' ? 'Já existe um veículo com este chassi. Confira o chassi ou abra o veículo que já está cadastrado.' : 'Não foi possível salvar o veículo: ' + error.message); return; }
    onSalvo(payload);
    onClose();
  };

  const campo = (rotulo: string, k: keyof FormDoVeiculo, tipo = 'text', dica?: string, largo?: boolean) => (
    <div className={largo ? 'acn-cad-largo' : undefined}>
      <label className="acn-label" htmlFor={'nfc-' + k}>{rotulo}</label>
      <input id={'nfc-' + k} type={tipo} className="acn-input" value={form[k]} placeholder={dica} onChange={e => set(k, e.target.value)} />
    </div>
  );

  return (
    <JanelaVn tamanho="media" className="acn-nfcv-janela" titulo={veiculo ? 'Editar Veículo' : 'Novo Veículo NFC'} sub={veiculo ? `Chassi: ${veiculo.chassi}` : undefined}
      onFechar={async () => { if (await podeDescartarJanela(corpo.current)) onClose(); }}
      rodape={<>
        <Botao variante="primario" data-acn-salvar="" onClick={salvar} disabled={salvando}>{salvando ? 'Salvando...' : veiculo ? 'Atualizar' : 'Salvar Veículo'}</Botao>
        <Botao onClick={onClose}>Cancelar</Botao>
      </>}>
      <div ref={corpo} className="acn-cad-form">
        {campo('Chassi *', 'chassi', 'text', 'Ex: 9BWZZZ377VT004251')}
        {campo('Placa', 'placa', 'text', 'Ex: ABC-1234')}
        {campo('Modelo / Descrição', 'modelo', 'text', 'Ex: Viatura Policial — Ford Ranger 2024', true)}
        {campo('Órgão / Cliente', 'orgao_cliente', 'text', 'Ex: Polícia Civil SC', true)}
        <OplAutocomplete oplNumero={form.opl_numero} oplId={form.opl_id}
          onChange={op => setForm(f => op ? {
            ...f, opl_numero: op.opl, opl_id: op.id,
            // preenche só os campos ainda vazios
            chassi:        f.chassi        || op.chassi || '',
            modelo:        f.modelo        || op.modelo || '',
            orgao_cliente: f.orgao_cliente || op.cliente_nome || '',
            data_entrega:  f.data_entrega  || op.data_prevista_entrega || '',
          } : { ...f, opl_numero: '', opl_id: '' })} />
        {campo('Data de Entrega', 'data_entrega', 'date')}
        {campo('Fim da Garantia (geral)', 'data_fim_garantia', 'date')}
      </div>

      <ParteVn titulo="Produtos e garantias individuais">
        <div className="acn-nfcv-busca">
          <input className="acn-input" autoComplete="off" value={prodSearch} aria-label="Buscar produto para adicionar" placeholder="Buscar produto para adicionar..."
            onChange={e => { setProdSearch(e.target.value); buscarProdutos(e.target.value); }} />
          {prodResults.length > 0 && (
            <div className="acn-nfcv-achados">
              {prodResults.map(p => <ItemDeLista key={p.id} data-acn-altera="" onClick={() => addProduto(p)}><b>{p.nome}</b><small>{p.garantia_meses || 12} meses</small></ItemDeLista>)}
            </div>
          )}
        </div>
        {erroProd && <Faixa tom="erro">Não foi possível buscar os produtos ({erroProd}). Isso não quer dizer que o produto não exista.</Faixa>}
        {prodGar.length === 0 ? <p className="acn-ajuda">Nenhum produto adicionado ainda</p> : (
          <div className="acn-rolagem acn-nfcv-produtos">
            <table className="acn-tabela acn-densa">
              <thead><tr><th>Produto</th><th>Garantia</th><th>Vence em</th><th></th></tr></thead>
              <tbody>
                {prodGar.map((p, i) => (
                  <tr key={i}>
                    <td><b>{p.produto_nome}</b></td>
                    <td>
                      <select className="acn-input" aria-label={`Garantia de ${p.produto_nome}`} value={p.garantia_meses} onChange={e => updateProdGar(i, Number(e.target.value))}>
                        <option value={6}>6 meses</option>
                        <option value={12}>12 meses</option>
                        <option value={24}>24 meses</option>
                        <option value={60}>60 meses</option>
                      </select>
                    </td>
                    <td>{fmtData(p.data_fim_garantia)}</td>
                    <td><BotaoTirar rotulo={`Tirar ${p.produto_nome}`} onClick={async () => { if (!await confirmarRemocao('este produto da garantia')) return; setProdGar(g => g.filter((_, j) => j !== i)); }} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {!form.data_entrega && prodGar.length > 0 && <Faixa tom="atencao">Defina a Data de Entrega para calcular os vencimentos automaticamente</Faixa>}
      </ParteVn>

      <ParteVn titulo="Manual e acesso">
        <div className="acn-cad-form">
          {campo('URL do Manual PDF', 'manual_pdf_url', 'url', 'https://...', true)}
          <div>
            <label className="acn-label" htmlFor="nfc-pin">PIN de Acesso Restrito</label>
            <input id="nfc-pin" type="text" maxLength={10} className="acn-input" value={form.pin_acesso} placeholder="Ex: 123456" onChange={e => set('pin_acesso', e.target.value)} />
            <div className="acn-ajuda">Deixe "123456" para usar o PIN global</div>
          </div>
        </div>
      </ParteVn>
    </JanelaVn>
  );
}
