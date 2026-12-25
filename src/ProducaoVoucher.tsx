// Voucher de serviços da Adaptação (saiu da ProducaoTab.tsx em 25/12/2026, com o visual novo; o que lê, grava e imprime é o mesmo).
import { bancoProducao as supabase } from './banco';
import { escDados } from './EscaparHtml';
import React, { useState, useEffect, useRef } from 'react';
import { confirmar } from './Feedback';
import Icone from './Icone';
import { Botao, Faixa } from './Interface';
import { CampoMoeda } from './CampoMoeda';
import type { UsuarioLogado } from './UsuarioLogado';
import { mdiTicketPercentOutline, mdiClose, mdiRefresh, mdiContentSaveOutline, mdiTrashCanOutline, mdiPlus, mdiPrinterOutline, mdiFolderOutline } from '@mdi/js';
import type { ItemVoucher, VoucherServico, TipoServicoVoucher } from './ProducaoTipos';

// VOUCHER DE SERVIÇOS
// SQL necessário (rodar uma vez no Supabase):
// CREATE TABLE IF NOT EXISTS vouchers_servico (
//   id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
//   tipo_servico text, numero_pvop text, data_servico date,
//   prestador text, autorizado_por text, criado_por text,
//   itens_voucher jsonb, valor_total numeric,
//   criado_em timestamptz DEFAULT now()
// );
// ALTER TABLE vouchers_servico ADD COLUMN IF NOT EXISTS itens_voucher jsonb;
// ALTER TABLE vouchers_servico ADD COLUMN IF NOT EXISTS valor_total numeric;
//
// CREATE TABLE IF NOT EXISTS tipos_servico_voucher (
//   id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
//   nome text NOT NULL UNIQUE,
//   criado_em timestamptz DEFAULT now()
// );
// ─────────────────────────────────────────────────────────────────────────────
const ITEM_VOUCHER_VAZIO: ItemVoucher = { placa_chassi: '', modelo: '', valor: '' };
const VOUCHER_VAZIO = { tipo_servico:'', numero_pvop:'', data_servico:'', prestador:'', autorizado_por:'', itens:[{ ...ITEM_VOUCHER_VAZIO }] };
// o item de voucher como vem gravado: os vouchers antigos não têm a lista e trazem só chassi/placa, modelo e valor soltos
type ItemDeVoucherGravado = { placa_chassi?: string | null; modelo?: string | null; valor?: number | string | null };

function VoucherItemTable({ itens, setItens }: { itens: ItemVoucher[]; setItens: React.Dispatch<React.SetStateAction<ItemVoucher[]>> }) {
  const total = itens.reduce((s,i) => s + (Number(i.valor) || 0), 0);
  const setField = (idx: number, k: keyof ItemVoucher, v: string) => setItens((p) => p.map((x,i) => i===idx ? {...x,[k]:v} : x));
  const add = () => setItens((p) => [...p, { ...ITEM_VOUCHER_VAZIO }]);
  const rem = (idx: number) => setItens((p) => p.filter((_,i) => i!==idx));
  return (
    <>
      <div className="acn-rolagem"><table className="acn-tabela acn-densa acn-prod-itens">
        <thead><tr>
          <th>Placa / Chassi</th>
          <th>Modelo</th>
          <th className="acn-dir acn-prod-it-valv">Valor do Serviço (R$)</th>
          <th className="acn-prod-it-rem"></th>
        </tr></thead>
        <tbody>
          {itens.map((item,idx) => (
            <tr key={idx}>
              <td>
                <input className="acn-input" value={item.placa_chassi}
                  onChange={e=>setField(idx,'placa_chassi',e.target.value)} placeholder="Ex: ABC-1234" />
              </td>
              <td>
                <input className="acn-input" value={item.modelo}
                  onChange={e=>setField(idx,'modelo',e.target.value)} placeholder="Ex: Fiat Strada 2023" />
              </td>
              <td>
                <CampoMoeda className="acn-input acn-prod-it-num acn-dir" value={item.valor}
                  onChange={reais =>setField(idx,'valor',reais)} placeholder="0,00" />
              </td>
              <td>
                <Botao pequeno variante="discreto" icone={mdiClose} aria-label="Remover linha" title="Remover linha" onClick={()=>rem(idx)} />
              </td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <td colSpan={2} className="acn-dir acn-forte">VALOR TOTAL:</td>
            <td className="acn-dir acn-num acn-forte">
              R$ {total.toLocaleString('pt-BR',{minimumFractionDigits:2})}
            </td>
            <td></td>
          </tr>
        </tfoot>
      </table></div>
      <div className="acn-prod-it-add"><Botao pequeno icone={mdiPlus} onClick={add}>Adicionar Veículo</Botao></div>
    </>
  );
}

export function VoucherServicos({ currentUser }: { currentUser: UsuarioLogado }) {
  const [vouchers, setVouchers]         = useState<VoucherServico[]>([]);
  const [loading, setLoading]           = useState(false);
  const [form, setForm]                 = useState({ ...VOUCHER_VAZIO, itens:[{ ...ITEM_VOUCHER_VAZIO }] });
  const [salvando, setSalvando]         = useState(false);
  const [tiposServico, setTiposServico] = useState<TipoServicoVoucher[]>([]);
  const [novoTipo, setNovoTipo]         = useState('');
  const [addingTipo, setAddingTipo]     = useState(false);
  const [salvandoTipo, setSalvandoTipo] = useState(false);
  const base = import.meta.env.BASE_URL;

  const setField = (k: Exclude<keyof typeof VOUCHER_VAZIO, 'itens'>, v: string) => setForm(f => ({ ...f, [k]: v }));
  const setItens: React.Dispatch<React.SetStateAction<ItemVoucher[]>> = (fn) => setForm(f => ({ ...f, itens: typeof fn === 'function' ? fn(f.itens) : fn }));

  // Etapa 7.56 (06/10/2026): leitura que falha não pode parecer "Nenhum voucher" nem lista de tipos vazia (a lista que já estava na tela
  // fica); excluir tipo/voucher ignorava o erro; e um clique duplo em salvar gravava dois vouchers — uma ação por tipo.
  const [erroLeitura, setErroLeitura] = useState('');
  const [erroTipos, setErroTipos]     = useState('');
  const emAcao = useRef(new Set<string>());
  const umaVez = <A extends unknown[], R>(chave: string, fn: (...a: A) => Promise<R>) => async (...args: A): Promise<R | undefined> => {
    if (emAcao.current.has(chave)) return;
    emAcao.current.add(chave);
    try { return await fn(...args); } finally { emAcao.current.delete(chave); }
  };

  const loadTipos = async () => {
    try {
      const { data, error } = await supabase.from('tipos_servico_voucher').select('*').order('nome');
      if (error) { setErroTipos(error.message); return; }
      setErroTipos('');
      setTiposServico(data || []);
    } catch (e) { setErroTipos(String((e as Error | undefined)?.message || e)); }
  };

  const salvarTipo = umaVez('tipo', async () => {
    if (!novoTipo.trim()) return;
    setSalvandoTipo(true);
    const { error } = await supabase.from('tipos_servico_voucher').insert([{ nome: novoTipo.trim() }]);
    if (error) { alert(error.code === '23505' ? 'Tipo já existe!' : error.message); setSalvandoTipo(false); return; }
    setForm(f => ({ ...f, tipo_servico: novoTipo.trim() }));
    setNovoTipo(''); setAddingTipo(false); setSalvandoTipo(false);
    loadTipos();
  });

  const excluirTipo = (id: string) => umaVez('tipo-del-' + id, async () => {
    if (!await confirmar('Remover este tipo de serviço?')) return;
    const { error } = await supabase.from('tipos_servico_voucher').delete().eq('id', id);
    if (error) { alert('Não foi possível remover o tipo de serviço: ' + error.message); return; }   // 7.56
    loadTipos();
  })();

  const load = async () => {
    setLoading(true);
    const { data, error } = await supabase.from('vouchers_servico').select('*').order('criado_em', { ascending: false }).limit(100);
    if (error) { setErroLeitura(error.message); setLoading(false); return; }
    setErroLeitura('');
    setVouchers(data || []);
    setLoading(false);
  };

  useEffect(() => { load(); loadTipos(); }, []);

  const salvar = umaVez('salvar', async () => {
    if (!form.tipo_servico || !form.numero_pvop) { alert('Informe ao menos o Tipo de Serviço e Nº PV/OP!'); return; }
    const itens = form.itens.filter(i => i.placa_chassi || i.modelo || Number(i.valor));
    const valor_total = itens.reduce((s,i) => s + (Number(i.valor)||0), 0);
    setSalvando(true);
    const { error } = await supabase.from('vouchers_servico').insert([{
      tipo_servico: form.tipo_servico,
      numero_pvop: form.numero_pvop,
      data_servico: form.data_servico || null,
      prestador: form.prestador || null,
      autorizado_por: form.autorizado_por || null,
      itens_voucher: itens,
      valor_total,
      criado_por: currentUser?.nome || 'Sistema',
    }]);
    if (error) { alert('Erro ao salvar: ' + error.message); setSalvando(false); return; }
    setForm({ ...VOUCHER_VAZIO, itens:[{ ...ITEM_VOUCHER_VAZIO }] });
    setSalvando(false);
    load();
  });

  const excluir = (id: string) => umaVez('del-' + id, async () => {
    if (!await confirmar('Excluir este voucher?')) return;
    const { error } = await supabase.from('vouchers_servico').delete().eq('id', id);
    if (error) { alert('Não foi possível excluir o voucher: ' + error.message); return; }   // 7.56: o voucher continuava na lista sem aviso nenhum
    load();
  })();

  const imprimirVoucher = (gravado: VoucherServico) => {
    const v = escDados(gravado);
    const w = window.open('', '_blank', 'width=800,height=950,scrollbars=yes');
    if (!w) return;
    const fmtVal = (val: unknown) => val != null && val !== '' ? `R$ ${Number(val).toLocaleString('pt-BR',{minimumFractionDigits:2})}` : '—';
    const fmtDt  = (d: string | null | undefined) => d ? new Date(d + 'T12:00').toLocaleDateString('pt-BR') : '—';
    // Suporte a registros antigos (chassi_placa/modelo_carro) e novos (itens_voucher)
    const itens: ItemDeVoucherGravado[] = Array.isArray(v.itens_voucher) && v.itens_voucher.length > 0
      ? v.itens_voucher
      : (v.chassi_placa || v.modelo_carro ? [{ placa_chassi: v.chassi_placa, modelo: v.modelo_carro, valor: v.valor_voucher }] : []);
    const total = v.valor_total != null ? v.valor_total
      : itens.reduce((s,i) => s + (Number(i.valor)||0), 0);
    const itensRows = itens.map((item, idx) => `<tr>
      <td style="padding:6px 10px;border-bottom:1px solid #f1f5f9;font-size:11px;text-align:center;width:36px;color:#64748b">${idx+1}</td>
      <td style="padding:6px 10px;border-bottom:1px solid #f1f5f9;font-size:11px;font-weight:600">${item.placa_chassi||'—'}</td>
      <td style="padding:6px 10px;border-bottom:1px solid #f1f5f9;font-size:11px">${item.modelo||'—'}</td>
      <td style="padding:6px 10px;border-bottom:1px solid #f1f5f9;font-size:11px;text-align:right;font-weight:700;color:#0f766e">${fmtVal(item.valor)}</td>
    </tr>`).join('');
    w.document.write(`<!DOCTYPE html><html><head><meta charset="utf-8"><title>Voucher ${v.numero_pvop}</title>
    <style>
      body { font-family: Arial, sans-serif; color: #1e293b; padding: 28px; font-size: 12px; }
      .header { display: flex; align-items: center; justify-content: space-between; border-bottom: 3px solid #0f766e; padding-bottom: 12px; margin-bottom: 18px; }
      .logo { height: 56px; object-fit: contain; }
      .title { text-align: center; flex: 1; padding: 0 16px; }
      .badge { background: #0f766e; color: white; padding: 4px 16px; border-radius: 20px; font-size: 13px; font-weight: 700; }
      .section { border: 1px solid #e2e8f0; border-radius: 6px; margin-bottom: 14px; overflow: hidden; }
      .sec-title { background: #f8fafc; padding: 7px 12px; font-weight: 700; font-size: 11px; color: #0f766e; border-bottom: 1px solid #e2e8f0; text-transform: uppercase; letter-spacing: .4px; }
      .info-table { width: 100%; border-collapse: collapse; }
      .info-table td { padding: 6px 10px; border-bottom: 1px solid #f1f5f9; font-size: 11px; }
      .info-table td:first-child { width: 150px; font-weight: 600; color: #64748b; }
      .itens-table { width: 100%; border-collapse: collapse; }
      .itens-table thead th { background: #1e293b; color: #cbd5e1; padding: 7px 10px; font-size: 10px; text-align: left; }
      .itens-table thead th:last-child { text-align: right; }
      .total-row td { background: #f0fdf4; padding: 8px 10px; font-weight: 800; font-size: 13px; color: #166534; }
      .footer { border-top: 2px solid #0f766e; padding-top: 10px; margin-top: 16px; display: flex; align-items: center; justify-content: space-between; }
      .footer-text { font-size: 9.5px; color: #64748b; line-height: 1.7; }
      .footer-logo { height: 50px; object-fit: contain; }
      @media print { body { padding: 16px; } }
    </style></head><body>
    <div class="header">
      <img src="${window.location.origin}${base}logo.svg" class="logo" alt="ACN" onerror="this.style.display='none'" />
      <div class="title">
        <div style="font-size:11px;color:#64748b;letter-spacing:1px;text-transform:uppercase">Voucher de Serviço</div>
        <div style="font-size:20px;font-weight:800;color:#1e293b">${v.numero_pvop}</div>
      </div>
      <span class="badge">VOUCHER</span>
    </div>

    <div class="section">
      <div class="sec-title">Dados do Serviço</div>
      <table class="info-table"><tbody>
        <tr><td>Tipo de Serviço</td><td>${v.tipo_servico || '—'}</td></tr>
        <tr><td>Nº PV / OP</td><td>${v.numero_pvop || '—'}</td></tr>
        <tr><td>Data do Serviço</td><td>${fmtDt(v.data_servico)}</td></tr>
        <tr><td>Prestador</td><td>${v.prestador || '—'}</td></tr>
        <tr><td>Autorizado por</td><td>${v.autorizado_por || '—'}</td></tr>
      </tbody></table>
    </div>

    <div class="section">
      <div class="sec-title">Veículos / Itens do Serviço</div>
      <table class="itens-table">
        <thead><tr>
          <th style="width:36px;text-align:center">#</th>
          <th>Placa / Chassi</th>
          <th>Modelo</th>
          <th style="text-align:right">Valor do Serviço</th>
        </tr></thead>
        <tbody>${itensRows || '<tr><td colspan="4" style="padding:12px;text-align:center;color:#9ca3af;font-size:11px">Nenhum item</td></tr>'}</tbody>
        <tfoot>
          <tr class="total-row">
            <td colspan="3" style="text-align:right">VALOR TOTAL:</td>
            <td style="text-align:right">${fmtVal(total)}</td>
          </tr>
        </tfoot>
      </table>
    </div>

    <div style="border:1px dashed #94a3b8;border-radius:6px;padding:12px;text-align:center;margin-bottom:14px;font-size:10px;color:#64748b">
      Este voucher é válido para o(s) serviço(s) especificado(s) acima e deve ser apresentado ao prestador no ato da realização.
    </div>

    <div class="footer">
      <div class="footer-text">
        <strong style="color:#0f766e">ACN Sinal Verde</strong><br/>
        Rua Osvaldo Souza, 104 — Aririu, Palhoça - SC — CEP 88135-028<br/>
        (48) 3240-0336 &nbsp;|&nbsp; acn@acn.com.br<br/>
        @ledflex_br &nbsp;|&nbsp; instagram.com/ledflex_br<br/>
        <span style="color:#94a3b8">Emitido em ${new Date().toLocaleString('pt-BR')} por ${v.criado_por || '—'}</span>
      </div>
      <img src="${window.location.origin}${base}motorola.png" class="footer-logo" alt="Motorola" onerror="this.style.display='none'" />
    </div>
    <script>window.onload=()=>window.print();</script>
    </body></html>`);
    w.document.close();
  };

  return (
    <div>
      {erroTipos && (
        <Faixa tom="erro" acao={<Botao pequeno onClick={loadTipos}>Tentar de novo</Botao>}>
          Não foi possível ler os tipos de serviço ({erroTipos}). A lista de tipos abaixo pode estar vazia ou incompleta por isso.
        </Faixa>
      )}
      {erroLeitura && (
        <Faixa tom="erro" acao={<Botao pequeno onClick={load}>Tentar de novo</Botao>}>
          Não foi possível ler os vouchers ({erroLeitura}). Isso não quer dizer que não haja voucher emitido{vouchers.length ? '; a lista abaixo é a da última leitura que deu certo' : ''}.
        </Faixa>
      )}
      {/* FORMULÁRIO */}
      <div className="sec-card acn-prod-v-form">
        <div className="sec-hdr">
          <span className="acn-prod-ic"><Icone path={mdiTicketPercentOutline} size={16} /> Novo Voucher de Serviço</span>
        </div>
        <div className="sec-body acn-form-cheio">
          {/* Campos gerais */}
          <div className="acn-prod-v-grade">
            <div>
              <label className="acn-label">Tipo de Serviço *</label>
              <div className="acn-prod-add">
                <select className="acn-input" value={form.tipo_servico}
                  onChange={e=>setField('tipo_servico',e.target.value)}>
                  <option value="">— Selecione —</option>
                  {tiposServico.map(t => (
                    <option key={t.id} value={t.nome}>{t.nome}</option>
                  ))}
                </select>
                <Botao pequeno variante="primario" icone={mdiPlus} title="Gerenciar tipos de serviço" aria-label="Gerenciar tipos de serviço"
                  onClick={()=>setAddingTipo(a=>!a)} />
              </div>
              {/* Mini-painel para cadastrar novo tipo */}
              {addingTipo && (
                <div className="acn-quadro">
                  <div className="acn-quadro-titulo">
                    Cadastro de Tipos de Serviço
                  </div>
                  {/* Lista dos existentes */}
                  {tiposServico.length > 0 && (
                    <div className="acn-prod-tipos">
                      {tiposServico.map(t => (
                        <span key={t.id} className="acn-prod-tipo">
                          {t.nome}
                          <Botao pequeno variante="discreto" icone={mdiClose} aria-label="Remover tipo" onClick={()=>excluirTipo(t.id)} />
                        </span>
                      ))}
                    </div>
                  )}
                  <div className="acn-prod-add">
                    <input className="acn-input" value={novoTipo}
                      onChange={e=>setNovoTipo(e.target.value)}
                      onKeyDown={e=>e.key==='Enter'&&salvarTipo()}
                      placeholder="Nome do novo tipo..." autoFocus />
                    <Botao pequeno variante="primario" onClick={salvarTipo} disabled={salvandoTipo||!novoTipo.trim()}>
                      {salvandoTipo?'...':'Salvar'}
                    </Botao>
                  </div>
                </div>
              )}
            </div>
            <div>
              <label className="acn-label">Nº PV / OP *</label>
              <input className="acn-input" value={form.numero_pvop}
                onChange={e=>setField('numero_pvop',e.target.value)} placeholder="Ex: PV-2024-001" />
            </div>
            <div>
              <label className="acn-label">Data do Serviço</label>
              <input type="date" className="acn-input" value={form.data_servico}
                onChange={e=>setField('data_servico',e.target.value)} />
            </div>
            <div>
              <label className="acn-label">Prestador do Serviço</label>
              <input className="acn-input" value={form.prestador}
                onChange={e=>setField('prestador',e.target.value)} placeholder="Nome do prestador..." />
            </div>
            <div>
              <label className="acn-label">Autorizado por</label>
              <input className="acn-input" value={form.autorizado_por}
                onChange={e=>setField('autorizado_por',e.target.value)} placeholder="Nome do autorizador..." />
            </div>
          </div>

          {/* Tabela de itens */}
          <div className="acn-quadro-titulo">
            Veículos / Itens do Serviço
          </div>
          <VoucherItemTable itens={form.itens} setItens={setItens} />

          <div className="acn-acoes-linha acn-prod-v-acoes">
            <Botao variante="primario" icone={mdiContentSaveOutline} onClick={salvar} disabled={salvando}>
              {salvando ? 'Salvando...' : 'Salvar Voucher'}
            </Botao>
            <Botao onClick={()=>setForm({ ...VOUCHER_VAZIO, itens:[{ ...ITEM_VOUCHER_VAZIO }] })}>
              Limpar
            </Botao>
          </div>
        </div>
      </div>

      {/* LISTA DE VOUCHERS */}
      <div className="sec-card">
        <div className="sec-hdr">
          <span className="acn-prod-ic"><Icone path={mdiFolderOutline} size={16} /> Vouchers Emitidos ({vouchers.length})</span>
          <Botao pequeno icone={mdiRefresh} aria-label="Atualizar" onClick={load} />
        </div>
        <div className="sec-body acn-rolagem acn-prod-tabela">
          {loading ? <div className="acn-empty">Carregando...</div> : vouchers.length === 0 ? (
            <div className="acn-empty">{erroLeitura ? 'Leitura falhou — veja o aviso acima.' : 'Nenhum voucher emitido ainda.'}</div>
          ) : (
            <table className="acn-tabela acn-densa">
              <thead><tr>
                <th>Nº PV/OP</th><th>Tipo</th><th>Veículos</th>
                <th>Valor Total</th><th>Data</th><th>Prestador</th><th>Autorizado por</th><th>Ações</th>
              </tr></thead>
              <tbody>
                {vouchers.map(v => {
                  const itens = Array.isArray(v.itens_voucher) ? v.itens_voucher : [];
                  const total = v.valor_total != null ? v.valor_total
                    : (v.valor_voucher != null ? v.valor_voucher
                    : itens.reduce((s,i) => s+(Number(i.valor)||0), 0));
                  return (
                    <tr key={v.id}>
                      <td><strong className="acn-forte acn-prod-os-num">{v.numero_pvop}</strong></td>
                      <td>{v.tipo_servico}</td>
                      <td className="acn-fraco">
                        {itens.length > 0
                          ? itens.map((i) => i.placa_chassi || i.modelo || '—').filter(Boolean).join(', ')
                          : (v.chassi_placa || v.modelo_carro || '—')}
                      </td>
                      <td className="acn-num acn-forte">
                        {total != null ? `R$ ${Number(total).toLocaleString('pt-BR',{minimumFractionDigits:2})}` : '—'}
                      </td>
                      <td className="acn-num">{v.data_servico ? new Date(v.data_servico+'T12:00').toLocaleDateString('pt-BR') : '—'}</td>
                      <td>{v.prestador || '—'}</td>
                      <td>{v.autorizado_por || '—'}</td>
                      <td>
                        <div className="acn-acoes-linha">
                          <Botao pequeno icone={mdiPrinterOutline} onClick={()=>imprimirVoucher(v)}>Imprimir</Botao>
                          <Botao pequeno variante="perigo-sec" icone={mdiTrashCanOutline} aria-label="Excluir" title="Excluir voucher" onClick={()=>excluir(v.id)} />
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
