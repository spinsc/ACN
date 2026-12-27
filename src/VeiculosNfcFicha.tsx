// VISUAL NOVO — Dossiê NFC (etapa 23 do PLANO_VISUAL_NOVO.md, 26/12/2026): a ficha do veículo, a mesma ao lado da Lista e na janela aberta pela Tabela.
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { mdiCheck, mdiContentCopy, mdiFilePdfBox, mdiNfcVariant, mdiOpenInNew, mdiPlus, mdiRefresh, mdiTrashCanOutline } from '@mdi/js';
import { BotaoBaixarArquivo } from './ArquivoPrivadoTela';
import Icone from './Icone';
import { bancoCadastros as supabase } from './banco';
import type { Database } from './banco/tipos.cadastros';
import { confirmar } from './Feedback';
import { Botao, Faixa } from './Interface';
import { marcarBlocoGravado } from './JanelaFecharFora';
import { DadosVn, ParteVn, SeloVn } from './VisualNovo';

type Linhas = Database['public']['Tables'];
export type VeiculoNfc = Linhas['veiculos_nfc']['Row'];
type Servico = Linhas['servicos_executados_nfc']['Row'];
type Chamado = Linhas['chamados_suporte']['Row'];
/** Um item de `produtos_instalados` (jsonb): o produto com a garantia dele. */
export type ProdutoComGarantia = { produto_id?: string; produto_nome: string; garantia_meses: number; data_fim_garantia: string };
export type EnderecosNfc = { base: boolean; portal: boolean; lido: boolean; erro: string };

/** O fim da garantia vale até o fim do dia. `null` = sem data. */
export function calcGarantia(dataFim: string | null | undefined) {
  if (!dataFim) return null;
  return new Date(dataFim + 'T23:59:59') >= new Date();
}

// 7.x do NFC (23/10/2026): copiar pode falhar (navegador sem permissão, página sem https). Antes a tela dizia "URL copiada!" mesmo assim, ou não dizia nada.
export async function copiarTexto(texto: string) {
  try { await navigator.clipboard.writeText(texto); return true; }
  catch { alert('Não foi possível copiar. Selecione o endereço e copie à mão.'); return false; }
}

export function fmtData(d: string | null | undefined) {
  if (!d) return '—';
  const [y, m, day] = d.split('-');
  return `${day}/${m}/${y}`;
}

export function SeloDaGarantia({ dataFim }: { dataFim?: string | null }) {
  const ativa = calcGarantia(dataFim);
  if (ativa === null) return <SeloVn>Sem data</SeloVn>;
  return ativa ? <SeloVn tom="bom">Ativa</SeloVn> : <SeloVn tom="atencao">Expirada</SeloVn>;
}

/** Copiar que confirma no próprio botão por dois segundos. */
export function BotaoCopiar({ texto, rotulo, primario }: { texto: string; rotulo: string; primario?: boolean }) {
  const [copiado, setCopiado] = useState(false);
  const copiar = async () => {
    if (!await copiarTexto(texto)) return;
    setCopiado(true);
    setTimeout(() => setCopiado(false), 2000);
  };
  return <Botao pequeno variante={primario ? 'primario' : 'secundario'} icone={copiado ? mdiCheck : mdiContentCopy} onClick={copiar}>{copiado ? 'Copiado!' : rotulo}</Botao>;
}

const LinkBotao = ({ href, icone, children }: { href: string; icone: string; children: React.ReactNode }) => (
  <a className="acn-b acn-b-secundario acn-b-p acn-nfcv-link" href={href} target="_blank" rel="noreferrer"><Icone path={icone} size={15} />{children}</a>
);

const TOM_DO_CHAMADO: Record<string, 'bom' | 'info'> = { 'Concluído': 'bom', 'Em Atendimento': 'info' };

export function FichaDoVeiculo({ veiculo, baseUrl, portalBaseUrl, enderecos, leitura, onGravarTag, onNovoToken }: {
  veiculo: VeiculoNfc; baseUrl: string; portalBaseUrl: string; enderecos: EnderecosNfc;
  /** muda quando a pessoa clica em Atualizar: os serviços e os chamados são relidos */
  leitura: number;
  onGravarTag: (url: string) => void;
  /** o link do cliente mudou: a lista passa a ter o novo (sem isto, reabrir a ficha mostrava o link que já não vale) */
  onNovoToken: (token: string) => void;
}) {
  const [servicos, setServicos] = useState<Servico[]>([]);
  const [chamados, setChamados] = useState<Chamado[]>([]);
  const [servLido, setServLido] = useState(false);   // 7.x: a leitura recusada não pode parecer "nenhum serviço"
  const [erroServ, setErroServ] = useState('');
  const [erroCham, setErroCham] = useState('');
  const salvServRef = useRef(false);
  const formRef = useRef<HTMLDivElement>(null);
  const [novoServ, setNovoServ] = useState({ item_servico: '', descricao_tecnica: '', categoria: '' });
  const [addingServ, setAddingServ] = useState(false);
  const [salvServ, setSalvServ] = useState(false);
  const [regenerando, setRegenerando] = useState(false);

  const portalToken = veiculo.portal_token || '';
  // 7.x (23/10/2026): sem o endereço configurado (ou com a leitura recusada) o link saía com o endereço de exemplo ("seudominio.com.br") — o QR, a etiqueta gravada e o link do cliente ficavam errados sem aviso
  const urlPublica = enderecos.base ? `${baseUrl}?chassi=${encodeURIComponent(veiculo.chassi)}` : null;
  const urlPortal = portalToken && enderecos.portal ? `${portalBaseUrl}?token=${portalToken}` : null;

  const regenerarToken = async () => {
    if (!await confirmar('Regenerar o token invalida o link antigo. Confirma?')) return;
    setRegenerando(true);
    const novoToken = crypto.randomUUID();
    const { data: trocados, error } = await supabase.from('veiculos_nfc')
      .update({ portal_token: novoToken }).eq('id', veiculo.id).select('id');
    if (!error && (trocados || []).length) {
      onNovoToken(novoToken);
      alert('Novo link gerado! Copie e envie ao cliente.');
    } else {
      alert('Não foi possível gerar o novo link: ' + (error?.message || 'o banco não atualizou o veículo') + '. O link antigo continua valendo.');
    }
    setRegenerando(false);
  };

  const carregarServicos = useCallback(async () => {
    const { data, error } = await supabase.from('servicos_executados_nfc')
      .select('*').eq('veiculo_id', veiculo.id).order('ordem').order('criado_em');
    if (error) { setErroServ(error.message || 'falha na consulta'); return; }   // mantém a última lista lida
    setErroServ(''); setServLido(true);
    setServicos(data || []);
  }, [veiculo.id]);

  const carregarChamados = useCallback(async () => {
    const { data, error } = await supabase.from('chamados_suporte')
      .select('*').eq('veiculo_id', veiculo.id).order('created_at', { ascending: false }).limit(5);
    if (error) { setErroCham(error.message || 'falha na consulta'); return; }
    setErroCham('');
    setChamados(data || []);
  }, [veiculo.id]);

  useEffect(() => { carregarServicos(); carregarChamados(); }, [carregarServicos, carregarChamados, leitura]);

  const adicionarServico = async () => {
    if (!novoServ.item_servico.trim() || salvServRef.current) return;
    salvServRef.current = true;
    setSalvServ(true);
    const { error } = await supabase.from('servicos_executados_nfc').insert([{
      veiculo_id:        veiculo.id,
      item_servico:      novoServ.item_servico.trim(),
      descricao_tecnica: novoServ.descricao_tecnica.trim() || null,
      categoria:         novoServ.categoria.trim() || null,
    }]);
    salvServRef.current = false;
    setSalvServ(false);
    // 7.x: com a gravação recusada o formulário era esvaziado e fechado como se tivesse dado certo — o que a pessoa digitou se perdia
    if (error) { alert('Não foi possível adicionar o serviço: ' + error.message); return; }
    marcarBlocoGravado(formRef.current);
    setNovoServ({ item_servico: '', descricao_tecnica: '', categoria: '' });
    setAddingServ(false);
    carregarServicos();
  };

  const deletarServico = async (id: string) => {
    if (!await confirmar('Remover este serviço?')) return;
    const { data: apagados, error } = await supabase.from('servicos_executados_nfc').delete().eq('id', id).select('id');
    if (error || !(apagados || []).length) { alert('Não foi possível remover o serviço: ' + (error?.message || 'o banco não apagou nada') + '.'); carregarServicos(); return; }
    carregarServicos();
  };

  const produtos: ProdutoComGarantia[] = Array.isArray(veiculo.produtos_instalados) ? veiculo.produtos_instalados : [];
  const manual = veiculo.manual_pdf_url;

  return (
    <div className="acn-nfcv-ficha">
      <DadosVn dados={[
        { rotulo: 'Garantia', valor: <SeloDaGarantia dataFim={veiculo.data_fim_garantia} /> },
        { rotulo: 'Entrega', valor: fmtData(veiculo.data_entrega) },
        { rotulo: 'Fim da garantia', valor: fmtData(veiculo.data_fim_garantia) },
        { rotulo: 'OP', valor: veiculo.opl_numero || '—' },
        { rotulo: 'PIN Restrita', valor: veiculo.pin_acesso || '123456' },
        { rotulo: 'Chamados abertos', valor: erroCham ? '—' : chamados.filter(c => c.status === 'Aberto').length },
      ]} />

      {produtos.length > 0 && (
        <ParteVn titulo="Garantias por produto">
          <div className="acn-rolagem">
            <table className="acn-tabela acn-densa">
              <thead><tr><th>Produto</th><th>Meses</th><th>Vence em</th><th>Status</th></tr></thead>
              <tbody>
                {produtos.map((p, i) => (
                  <tr key={i}>
                    <td><b>{p.produto_nome}</b></td>
                    <td>{p.garantia_meses}</td>
                    <td>{fmtData(p.data_fim_garantia)}</td>
                    <td>{p.data_fim_garantia ? <SeloDaGarantia dataFim={p.data_fim_garantia} /> : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </ParteVn>
      )}

      <ParteVn titulo="Etiqueta e página NFC">
        {!urlPublica ? (
          <Faixa tom="atencao">
            {enderecos.erro
              ? `Não foi possível ler o endereço da página NFC (${enderecos.erro}). Sem ele o QR Code e o link não servem para gravar a etiqueta; tente de novo mais tarde.`
              : enderecos.lido
                ? 'O endereço da página NFC ainda não foi configurado (Administração › Configurações do Dossiê NFC). Sem ele o QR Code e o link não servem para gravar a etiqueta.'
                : 'Lendo o endereço da página NFC…'}
          </Faixa>
        ) : (
          <div className="acn-pcp-caixa acn-nfcv-etiqueta">
            <img src={`https://api.qrserver.com/v1/create-qr-code/?size=90x90&data=${encodeURIComponent(urlPublica)}`} alt="QR Code NFC" width={90} height={90} />
            <div>
              <code className="acn-nfcv-url">{urlPublica}</code>
              <div className="acn-nfcv-botoes">
                <Botao pequeno icone={mdiNfcVariant} onClick={() => onGravarTag(urlPublica)}>Gravar Tag NFC</Botao>
                <BotaoCopiar texto={urlPublica} rotulo="Copiar URL" />
                <LinkBotao href={urlPublica} icone={mdiOpenInNew}>Abrir Página</LinkBotao>
                {manual && <LinkBotao href={manual} icone={mdiFilePdfBox}>Manual PDF</LinkBotao>}
                {manual && <BotaoBaixarArquivo valor={manual} nome="Manual" />}
              </div>
            </div>
          </div>
        )}
      </ParteVn>

      <ParteVn titulo="Portal do cliente">
        {urlPortal ? (
          <div className="acn-pcp-caixa">
            <code className="acn-nfcv-url">{urlPortal}</code>
            <div className="acn-nfcv-botoes">
              <BotaoCopiar texto={urlPortal} rotulo="Copiar Link" />
              <LinkBotao href={urlPortal} icone={mdiOpenInNew}>Abrir Portal</LinkBotao>
              <Botao pequeno icone={mdiRefresh} onClick={regenerarToken} disabled={regenerando}>{regenerando ? 'Aguarde...' : 'Novo Link'}</Botao>
            </div>
            <p className="acn-ajuda">Envie este link ao cliente: ele dá acesso a chamados, manual e status do veículo sem precisar ler a tag NFC.</p>
          </div>
        ) : (
          <Faixa tom="atencao">
            {portalToken && !enderecos.portal
              ? enderecos.erro
                ? `Não foi possível ler o endereço do portal do cliente (${enderecos.erro}); sem ele o link não pode ser montado.`
                : enderecos.lido
                  ? 'O endereço do portal do cliente ainda não foi configurado (Administração › Configurações do Dossiê NFC); sem ele o link não pode ser montado.'
                  : 'Lendo o endereço do portal do cliente…'
              : <>Token de portal não encontrado. Execute o SQL <code>portal_cliente.sql</code> no Supabase para gerar automaticamente.</>}
          </Faixa>
        )}
      </ParteVn>

      <ParteVn titulo={`Serviços e componentes instalados · ${servicos.length}`}
        extra={<Botao pequeno icone={addingServ ? undefined : mdiPlus} onClick={() => { if (addingServ) marcarBlocoGravado(formRef.current); setAddingServ(v => !v); }}>{addingServ ? 'Cancelar o novo serviço' : 'Adicionar'}</Botao>}>
        {addingServ && (
          <div ref={formRef} className="acn-pcp-caixa acn-cad-form acn-nfcv-novo">
            <div><label className="acn-label" htmlFor="nfc-serv-item">Item / Serviço *</label>
              <input id="nfc-serv-item" className="acn-input" value={novoServ.item_servico} onChange={e => setNovoServ(s => ({ ...s, item_servico: e.target.value }))} /></div>
            <div><label className="acn-label" htmlFor="nfc-serv-cat">Categoria</label>
              <input id="nfc-serv-cat" className="acn-input" value={novoServ.categoria} onChange={e => setNovoServ(s => ({ ...s, categoria: e.target.value }))} /></div>
            <div className="acn-cad-largo"><label className="acn-label" htmlFor="nfc-serv-desc">Descrição técnica (opcional)</label>
              <textarea id="nfc-serv-desc" className="acn-input" rows={2} value={novoServ.descricao_tecnica} onChange={e => setNovoServ(s => ({ ...s, descricao_tecnica: e.target.value }))} /></div>
            <div className="acn-cad-largo"><Botao variante="primario" data-acn-parte="" onClick={adicionarServico} disabled={salvServ}>{salvServ ? 'Salvando...' : 'Adicionar Serviço'}</Botao></div>
          </div>
        )}
        {erroServ && (
          <Faixa tom="erro" acao={<Botao pequeno onClick={() => carregarServicos()}>Tentar de novo</Botao>}>
            Não foi possível ler os serviços instalados ({erroServ}). {servLido ? 'A lista abaixo é a última que foi lida.' : 'Isso não quer dizer que não haja serviços cadastrados.'}
          </Faixa>
        )}
        {servicos.length === 0 ? (servLido && !addingServ && <p className="acn-ajuda">Nenhum serviço cadastrado.</p>) : (
          <ul className="acn-pcp-caixa acn-nfcv-lista" data-acn-imediato="">
            {servicos.map(s => (
              <li key={s.id}>
                <div><b>{s.item_servico}</b>{s.categoria && <SeloVn>{s.categoria}</SeloVn>}{s.descricao_tecnica && <p>{s.descricao_tecnica}</p>}</div>
                <Botao pequeno variante="discreto" icone={mdiTrashCanOutline} title="Remover este serviço" aria-label={`Remover o serviço ${s.item_servico}`} onClick={() => deletarServico(s.id)} />
              </li>
            ))}
          </ul>
        )}
      </ParteVn>

      {erroCham && (
        <Faixa tom="erro" acao={<Botao pequeno onClick={() => carregarChamados()}>Tentar de novo</Botao>}>
          Não foi possível ler os chamados de suporte ({erroCham}). O número de chamados abertos acima não pôde ser conferido.
        </Faixa>
      )}
      {chamados.length > 0 && (
        <ParteVn titulo="Últimos chamados de suporte">
          <ul className="acn-pcp-caixa acn-nfcv-lista">
            {chamados.map(c => (
              <li key={c.id}>
                <div>
                  <b>{c.nome_solicitante || 'Anônimo'}</b>{c.contato_telefone && <span className="acn-ajuda">{c.contato_telefone}</span>}
                  {c.descricao_defeito && <p>{c.descricao_defeito.slice(0, 120)}{c.descricao_defeito.length > 120 ? '...' : ''}</p>}
                  <small className="acn-ajuda">{new Date(c.created_at ?? 0).toLocaleString('pt-BR')}</small>
                </div>
                <SeloVn tom={TOM_DO_CHAMADO[c.status || ''] ?? 'atencao'}>{c.status}</SeloVn>
              </li>
            ))}
          </ul>
        </ParteVn>
      )}
    </div>
  );
}
