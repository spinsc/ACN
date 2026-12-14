// Janela "Lista de contagem" do painel do estoque (Almoxarifado, 5.4, 14/12/2026): escolher os itens e imprimir (sem o saldo) ou baixar a planilha. Não grava nada.
import { useState } from 'react';
import { mdiDownload, mdiMagnify, mdiPrinterOutline } from '@mdi/js';
import { Botao, BotaoFechar, Chips, Faixa } from './Interface';
import { baixarPlanilha } from './ExportarPlanilha';
import { lerItensDaCarga } from './CargaDeSaldoDados';
import { COLUNAS_DA_CONTAGEM, codigosColados, escolherItens, imprimirListaDeContagem, itensDosCodigos, linhasDaPlanilhaDeContagem, type ItemDaContagem } from './ListaDeContagem';
import './cargadesaldo.css';

export function ModalListaDeContagem({ controlados, grupos, onClose }: {
  controlados: ItemDaContagem[]; grupos: { id: string; nome: string }[]; onClose: () => void;
}) {
  const [origem, setOrigem] = useState<'controle' | 'codigos'>(controlados.length ? 'controle' : 'codigos');
  const [grupo, setGrupo] = useState('');
  const [local, setLocal] = useState('');
  const [texto, setTexto] = useState('');
  const [colados, setColados] = useState<{ itens: ItemDaContagem[]; faltam: string[] } | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState('');

  const buscar = async () => {
    const codigos = codigosColados(texto);
    if (!codigos.length) { setErro('Não achei nenhum código no que foi colado.'); return; }
    setOcupado(true); setErro(''); setColados(null);
    const lidos = await lerItensDaCarga(codigos);
    setOcupado(false);
    if (lidos.erro) { setErro('Não foi possível ler o cadastro: ' + lidos.erro); return; }
    setColados(itensDosCodigos(codigos, lidos.itens));
  };

  const itens = origem === 'controle' ? escolherItens(controlados, { grupo, local }) : (colados?.itens || []);
  const descricao = origem === 'controle'
    ? ['Itens sob controle de estoque',
        grupo ? `grupo: ${grupo === 'sem' ? 'sem categoria' : grupos.find(g => g.id === grupo)?.nome || ''}` : '',
        local.trim() ? `endereço começando com ${local.trim().toUpperCase()}` : ''].filter(Boolean).join(' · ')
    : 'Lista por código';

  const imprimir = () => {
    setErro('');
    if (!imprimirListaDeContagem(itens, descricao)) setErro('O navegador bloqueou a janela de impressão. Libere as janelas deste site e clique de novo.');
  };
  const baixar = () => baixarPlanilha('Lista de contagem', [{ nome: 'Contagem', colunas: COLUNAS_DA_CONTAGEM, linhas: linhasDaPlanilhaDeContagem(itens) }]);

  return (
    <div className="modal-overlay acn-est-sobre">
      <div className="modal-box acn-modal-cadastro acn-carga-jan acn-contagem-jan" role="dialog" aria-label="Lista de contagem">
        <div className="acn-modal-cab">
          <span className="modal-title">Lista de contagem</span>
          <BotaoFechar onClick={onClose} />
        </div>
        <div className="acn-modal-corpo">
          {erro && <Faixa tom="erro">{erro}</Faixa>}
          <p className="acn-carga-texto">
            A folha <b>não mostra o saldo do sistema</b>, para a contagem sair da prateleira e não da tela. Ela vem na ordem dos endereços, com espaço para o que for
            achado fora da lista. Depois de contar, digite na planilha e use <b>Carregar planilha</b>.
          </p>
          <Chips rotulo="Quais itens" ativo={origem} onChange={v => { setOrigem(v as 'controle' | 'codigos'); setErro(''); }} itens={[
            { id: 'controle', rotulo: 'Sob controle de estoque', contagem: controlados.length },
            { id: 'codigos', rotulo: 'Códigos que eu colar' },
          ]} />

          {origem === 'controle' && (
            <div className="acn-contagem-filtros">
              <label className="acn-label">Grupo
                <select className="acn-input" value={grupo} onChange={e => setGrupo(e.target.value)}>
                  <option value="">Todos os grupos</option>
                  {grupos.map(g => <option key={g.id} value={g.id}>{g.nome}</option>)}
                  <option value="sem">Sem categoria</option>
                </select>
              </label>
              <label className="acn-label">Endereço começa com
                <input className="acn-input acn-contagem-local" value={local} onChange={e => setLocal(e.target.value)} placeholder="Ex.: A (vazio = todos)" />
              </label>
            </div>
          )}

          {origem === 'codigos' && (
            <>
              <label className="acn-label" htmlFor="contagem-codigos">Cole os códigos, um por linha (pode colar a coluna de uma planilha)</label>
              <textarea id="contagem-codigos" className="acn-input acn-carga-colar" rows={6} value={texto}
                onChange={e => { setTexto(e.target.value); setColados(null); }} />
              <div className="acn-carga-acoes">
                <Botao icone={mdiMagnify} disabled={ocupado || !texto.trim()} onClick={buscar}>{ocupado ? 'Lendo…' : 'Buscar os códigos'}</Botao>
              </div>
              {colados && colados.faltam.length > 0 && (
                <Faixa tom="erro">
                  {colados.faltam.length === 1 ? '1 código ficou de fora' : `${colados.faltam.length} códigos ficaram de fora`} (não existe, está desativado ou não é de prateleira):{' '}
                  {colados.faltam.slice(0, 40).join(', ')}{colados.faltam.length > 40 ? '…' : ''}
                </Faixa>
              )}
            </>
          )}

          <div className="acn-carga-resumo" aria-live="polite">
            <span><b>{itens.length}</b> {itens.length === 1 ? 'item vai' : 'itens vão'} para a lista</span>
          </div>
        </div>
        <div className="acn-modal-rodape acn-carga-rodape">
          <Botao icone={mdiDownload} disabled={!itens.length} onClick={baixar}>Baixar planilha</Botao>
          <Botao variante="primario" icone={mdiPrinterOutline} disabled={!itens.length} onClick={imprimir}>Imprimir</Botao>
          <Botao onClick={onClose}>Fechar</Botao>
        </div>
      </div>
    </div>
  );
}
