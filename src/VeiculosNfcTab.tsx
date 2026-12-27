// Dossiê NFC veicular. Visual novo desde a etapa 23 do PLANO_VISUAL_NOVO.md (26/12/2026): Lista com o dossiê ao lado, ou Tabela.
// A ficha está em VeiculosNfcFicha.tsx e as janelas em VeiculosNfcJanelas.tsx.
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { mdiDeleteOutline, mdiPencilOutline, mdiPlus, mdiRefresh } from '@mdi/js';
// 23/10/2026: usa o cliente compartilhado (que leva o crachá de quem entrou). Esta tela tinha um cliente PRÓPRIO só com a chave pública: desde a Etapa 17 (22/10) o banco
// recusa essa chave para gravar em veiculos_nfc e servicos_executados_nfc e para ler oples e cadastro_produtos — salvar, editar, apagar e a busca de OP ficavam sem funcionar.
import { bancoCadastros as supabase } from './banco';
import { confirmar } from './Feedback';
import { Botao, Chips, Faixa } from './Interface';
import { combinaBusca } from './SearchUtils';
import type { UsuarioLogado } from './UsuarioLogado';
import { perfilComPoderes } from './utils/permissoes';
import { AcoesVn, BarraVn, BuscaVn, TelaVn, TituloVn } from './VisualNovo';
import { JanelaVn } from './VisualNovoJanela';
import { ItemVn, ListaDetalhe } from './VisualNovoLista';
import { useListaOuTabela } from './VisualNovoUso';
import { calcGarantia, fmtData, FichaDoVeiculo, SeloDaGarantia, type EnderecosNfc, type VeiculoNfc } from './VeiculosNfcFicha';
import { JanelaDoVeiculo, JanelaGravarTag } from './VeiculosNfcJanelas';
import './visual-novo-pcp.css';
import './visual-novo-cadastros.css';
import './visual-novo-nfc.css';

const subDoVeiculo = (v: VeiculoNfc) => [`Chassi: ${v.chassi}`, v.placa && `Placa: ${v.placa}`, v.orgao_cliente].filter(Boolean).join(' · ');

export default function VeiculosNfcTab({ currentUser }: { currentUser: UsuarioLogado }) {
  const [veiculos,    setVeiculos]    = useState<VeiculoNfc[]>([]);
  const [carregando,  setCarregando]  = useState(true);
  const [busca,       setBusca]       = useState('');
  const [filtroGar,   setFiltroGar]   = useState(''); // '' | 'ativa' | 'expirada'
  const [detalhe,     setDetalhe]     = useState<string | null>(null);   // o dossiê aberto em janela, pela Tabela
  const [escolhido,   setEscolhido]   = useState<string | null>(null);   // o aberto ao lado da Lista
  const [modalForm,   setModalForm]   = useState<VeiculoNfc | 'novo' | null>(null);
  const [tag,         setTag]         = useState<{ url: string; chassi: string } | null>(null);
  const [baseUrl,     setBaseUrl]     = useState('https://seudominio.com.br/veiculo.html');
  const [portalUrl,   setPortalUrl]   = useState('https://seudominio.com.br/portal.html');
  const [enderecos,   setEnderecos]   = useState<EnderecosNfc>({ base: false, portal: false, lido: false, erro: '' });   // 7.x: o endereço de exemplo nunca vale como configurado
  const [erroLista,   setErroLista]   = useState('');
  const [listaLida,   setListaLida]   = useState(false);   // 7.x: a leitura recusada não pode parecer "nenhum veículo"
  const [ver, trocaDeVisao] = useListaOuTabela('nfc');
  const isAdmin = ['Admin', 'Gerente', 'Gerente Comercial'].includes(perfilComPoderes(currentUser));

  const mudancas = useRef(0);   // quantas gravações já entraram na lista: a leitura que começou antes de uma delas traz o dado velho e é refeita
  const [leitura, setLeitura] = useState(0);   // Atualizar relê também os serviços e os chamados do dossiê aberto
  const carregarVeiculos = useCallback(async (): Promise<void> => {
    const antes = mudancas.current;
    setCarregando(true);
    const { data, error } = await supabase.from('veiculos_nfc')
      .select('*').eq('ativo', true).order('criado_em', { ascending: false });
    if (antes !== mudancas.current) return carregarVeiculos();
    if (error) setErroLista(error.message || 'falha na consulta');   // mantém a última lista lida
    else { setErroLista(''); setListaLida(true); setVeiculos(data || []); }
    setCarregando(false);
  }, []);

  const deletarVeiculo = async (v: VeiculoNfc) => {
    const confirm1 = await confirmar(
      `Excluir o veículo "${v.chassi}"?\n\n` +
      `Isso também irá:\n` +
      `• Excluir todos os serviços cadastrados\n` +
      `• Excluir todos os chamados de suporte\n` +
      `• Invalidar o link do Portal do Cliente\n\n` +
      `Esta ação não pode ser desfeita.`
    );
    if (!confirm1) return;
    const confirm2 = await confirmar(`Confirmar exclusão definitiva do chassi ${v.chassi}?`);
    if (!confirm2) return;

    // Excluir chamados (SET NULL não exclui — apagamos manualmente)
    // 7.x (23/10/2026): se os chamados não saíram, o veículo fica (a confirmação prometeu apagar os dois juntos)
    const { error: erroChamados } = await supabase.from('chamados_suporte').delete().eq('veiculo_id', v.id);
    if (erroChamados) {
      alert('Não foi possível excluir os chamados de suporte do veículo, então o veículo foi mantido: ' + erroChamados.message);
      return;
    }
    // Excluir veículo (cascata para servicos_executados_nfc)
    const { data: apagados, error } = await supabase.from('veiculos_nfc').delete().eq('id', v.id).select('id');
    if (error || !(apagados || []).length) {
      alert('Não foi possível excluir o veículo: ' + (error?.message || 'o banco não apagou nada') + '.');
      carregarVeiculos();
      return;
    }
    // Fechar o dossiê se estiver aberto para esse veículo
    setDetalhe(d => (d === v.id ? null : d));
    setEscolhido(e => (e === v.id ? null : e));
    carregarVeiculos();
  };

  const carregarConfig = useCallback(async () => {
    const { data, error } = await supabase.from('configuracoes_sistema')
      .select('chave,valor')
      .in('chave', ['nfc_base_url', 'nfc_portal_url']);
    if (error) { setEnderecos(e => ({ ...e, lido: true, erro: error.message || 'falha na consulta' })); return; }
    let base = false, portal = false;
    (data || []).forEach(r => {
      if (r.chave === 'nfc_base_url'   && r.valor) { setBaseUrl(r.valor); base = true; }
      if (r.chave === 'nfc_portal_url' && r.valor) { setPortalUrl(r.valor); portal = true; }
    });
    setEnderecos({ base, portal, lido: true, erro: '' });
  }, []);

  useEffect(() => { carregarVeiculos(); carregarConfig(); }, [carregarVeiculos, carregarConfig]);

  // o que acabou de ser gravado vale já, antes da releitura (e se ela falhar): a ficha e o Editar não podem ficar com os dados de antes
  const trocarNaLista = (id: string, gravado: Partial<VeiculoNfc>) => { mudancas.current++; setVeiculos(vs => vs.map(v => (v.id === id ? { ...v, ...gravado } : v))); };

  const naBusca = veiculos.filter(v => combinaBusca([v.chassi, v.placa, v.modelo, v.orgao_cliente, v.opl_numero], busca));
  const comGarantia = (ativa: boolean) => naBusca.filter(v => calcGarantia(v.data_fim_garantia) === ativa);
  const veiculosFiltrados = filtroGar ? comGarantia(filtroGar === 'ativa') : naBusca;

  const vazio = veiculosFiltrados.length > 0 ? null
    : carregando ? <div className="acn-empty">Carregando...</div>
      : !listaLida ? null : (
        <div className="acn-empty">
          Nenhum veículo encontrado.
          {isAdmin && <div className="acn-nfcv-primeiro"><Botao icone={mdiPlus} onClick={() => setModalForm('novo')}>Cadastrar Primeiro Veículo</Botao></div>}
        </div>
      );

  const acoes = (v: VeiculoNfc) => ({
    editar: <Botao variante="primario" icone={mdiPencilOutline} disabled={carregando} onClick={() => { setDetalhe(null); setModalForm(v); }}>Editar</Botao>,
    excluir: isAdmin && <Botao variante="perigo-sec" icone={mdiDeleteOutline} disabled={carregando} title="Excluir veículo e invalidar portal do cliente" onClick={() => deletarVeiculo(v)}>Excluir</Botao>,
  });
  const ficha = (v: VeiculoNfc) => (
    <FichaDoVeiculo key={v.id} veiculo={v} baseUrl={baseUrl} portalBaseUrl={portalUrl} enderecos={enderecos} leitura={leitura}
      onGravarTag={url => setTag({ url, chassi: v.chassi })} onNovoToken={portal_token => trocarNaLista(v.id, { portal_token })} />
  );
  const naJanela = detalhe ? veiculos.find(v => v.id === detalhe) : null;

  return (
    <>
      <TelaVn className="acn-cad acn-nfcv" rola={ver === 'tabela'} barra={<>
        <div className="acn-pcp-topo" data-aberta={ver === 'lista' && escolhido ? '' : undefined}>
          <BarraVn direita={<>
            {trocaDeVisao}
            <Botao variante="discreto" icone={mdiRefresh} title="Atualizar" aria-label="Atualizar" disabled={carregando} onClick={() => { setLeitura(n => n + 1); carregarVeiculos(); }} />
            {isAdmin && <Botao variante="primario" icone={mdiPlus} onClick={() => setModalForm('novo')}>Novo veículo</Botao>}
          </>}>
            <BuscaVn valor={busca} onChange={setBusca} dica="Buscar por chassi, placa, modelo, órgão, OP..." />
            <Chips rotulo="Garantia" ativo={filtroGar} onChange={setFiltroGar} itens={[
              { id: '', rotulo: 'Todas as garantias', contagem: naBusca.length },
              { id: 'ativa', rotulo: 'Ativa', contagem: comGarantia(true).length },
              { id: 'expirada', rotulo: 'Expirada', contagem: comGarantia(false).length },
            ]} />
          </BarraVn>
        </div>
        <div className="acn-pcp-faixas acn-cad-faixas">
          {erroLista && (
            <Faixa tom="erro" acao={<Botao pequeno onClick={carregarVeiculos}>Tentar de novo</Botao>}>
              Não foi possível ler os veículos ({erroLista}). {listaLida ? 'A lista abaixo é a última que foi lida.' : 'Isso não quer dizer que não haja veículos cadastrados.'}
            </Faixa>
          )}
        </div>
      </>}>
        {ver === 'lista' ? (
          <ListaDetalhe<VeiculoNfc> itens={veiculosFiltrados} chave={v => v.id} escolhido={escolhido} onEscolher={setEscolhido} rotulo="lista de veículos"
            aviso={vazio ?? undefined} avisoFora={carregando || erroLista ? null : undefined}
            semEscolha="Escolha um veículo da lista para ver a garantia, a etiqueta NFC, o portal do cliente e os serviços instalados."
            linha={v => <ItemVn codigo={v.modelo || v.chassi} selo={<SeloDaGarantia dataFim={v.data_fim_garantia} />} titulo={v.orgao_cliente || undefined}
              sub={[v.modelo && v.chassi, v.placa, v.opl_numero && `OP ${v.opl_numero}`, v.data_entrega && `entrega ${fmtData(v.data_entrega)}`].filter(Boolean).join(' · ') || undefined} />}
            detalhe={daLista => {
              const v = veiculos.find(x => x.id === daLista.id) ?? daLista;   // o filtro pode esconder o veículo aberto, mas a ficha mostra o de agora
              return <>
                <TituloVn sub={subDoVeiculo(v)}>{v.modelo || v.chassi}</TituloVn>
                <AcoesVn fim={acoes(v).excluir}>{acoes(v).editar}</AcoesVn>
                {ficha(v)}
              </>;
            }} />
        ) : vazio ?? (
          <div className="acn-rolagem">
            <table className="acn-tabela acn-densa acn-nfcv-tabela">
              <thead><tr>{['Chassi / Placa', 'Modelo', 'Órgão', 'OP', 'Entrega', 'Garantia', 'Ações'].map(h => <th key={h}>{h}</th>)}</tr></thead>
              <tbody>
                {veiculosFiltrados.map(v => (
                  <tr key={v.id} className="acn-nfcv-linha" onClick={() => setDetalhe(v.id)}>
                    <td><b>{v.chassi}</b>{v.placa && <small>{v.placa}</small>}</td>
                    <td>{v.modelo || '—'}</td>
                    <td>{v.orgao_cliente || '—'}</td>
                    <td>{v.opl_numero || '—'}</td>
                    <td>{fmtData(v.data_entrega)}</td>
                    <td><SeloDaGarantia dataFim={v.data_fim_garantia} /></td>
                    <td onClick={e => e.stopPropagation()}>
                      <div className="acn-acoes-linha">
                        <Botao pequeno onClick={() => setDetalhe(v.id)}>Dossiê</Botao>
                        {isAdmin && <Botao pequeno variante="discreto" icone={mdiPencilOutline} disabled={carregando} title="Editar" aria-label={`Editar ${v.chassi}`} onClick={() => setModalForm(v)} />}
                        {isAdmin && <Botao pequeno variante="discreto" icone={mdiDeleteOutline} disabled={carregando} title="Excluir veículo e invalidar portal" aria-label={`Excluir ${v.chassi}`} onClick={() => deletarVeiculo(v)} />}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </TelaVn>

      {naJanela && (
        <JanelaVn className="acn-nfcv-janela" nome="Dossiê NFC" titulo={naJanela.modelo || naJanela.chassi} sub={subDoVeiculo(naJanela)} onFechar={() => setDetalhe(null)}
          rodape={<>{acoes(naJanela).editar}{acoes(naJanela).excluir}<Botao onClick={() => setDetalhe(null)}>Fechar</Botao></>}>
          {ficha(naJanela)}
        </JanelaVn>
      )}
      {modalForm !== null && (
        <JanelaDoVeiculo veiculo={modalForm === 'novo' ? null : modalForm} onClose={() => setModalForm(null)}
          onSalvo={gravado => { if (modalForm !== 'novo') trocarNaLista(modalForm.id, gravado); carregarVeiculos(); }} />
      )}
      {tag && <JanelaGravarTag url={tag.url} chassi={tag.chassi} onClose={() => setTag(null)} />}
    </>
  );
}
