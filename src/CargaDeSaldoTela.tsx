// Janela "Carregar planilha" do painel do estoque (Almoxarifado, 5.3, 14/12/2026): escolher o arquivo ou colar, conferir linha a linha e só então gravar.
// Nada é gravado antes do botão "Gravar"; as regras estão em CargaDeSaldo.ts.
import { useState } from 'react';
import { mdiDownload, mdiMagnify, mdiCheck } from '@mdi/js';
import { Botao, BotaoFechar, Faixa } from './Interface';
import { confirmar } from './Feedback';
import { baixarPlanilha } from './ExportarPlanilha';
import { ordenarPorLocal } from './LocalDeEstoque';
import { celulasDoTexto, conferir, lerLinhas, resumoDaConferencia, textoDoResultado, type Conferencia, type LinhaGravada } from './CargaDeSaldo';
import { gravarCarga, lerItensDaCarga } from './CargaDeSaldoDados';
import type { UsuarioLogado } from './UsuarioLogado';
import './cargadesaldo.css';

const LINHAS_A_VISTA = 200;
const numero = (n: number) => n.toLocaleString('pt-BR', { maximumFractionDigits: 3 });
const comSinal = (n: number) => (n > 0 ? '+' : '') + numero(n);

export type ItemDoModelo = { codigo?: string | null; nome?: string | null; unidade?: string | null; local_estoque?: string | null };

async function celulasDoArquivo(arquivo: File): Promise<unknown[][]> {
  const nome = arquivo.name.toLowerCase();
  if (nome.endsWith('.csv') || nome.endsWith('.txt')) {
    // o Excel brasileiro salva o CSV no alfabeto antigo do Windows: sem isto os acentos dos títulos chegam estragados
    const bytes = await arquivo.arrayBuffer();
    let texto = new TextDecoder('utf-8').decode(bytes);
    if (texto.includes('�')) texto = new TextDecoder('windows-1252').decode(bytes);
    return celulasDoTexto(texto);
  }
  const XLSX = await import('xlsx');
  const livro = XLSX.read(await arquivo.arrayBuffer(), { type: 'array' });
  return XLSX.utils.sheet_to_json<unknown[]>(livro.Sheets[livro.SheetNames[0]], { header: 1, raw: true, defval: '', range: 0 });
}

export function ModalCargaDeSaldo({ currentUser, controlados, onClose, onFeito }: {
  currentUser?: UsuarioLogado | null; controlados: ItemDoModelo[]; onClose: () => void; onFeito: () => void;
}) {
  const [texto, setTexto] = useState('');
  const [conferencia, setConferencia] = useState<Conferencia | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState('');
  const [resultado, setResultado] = useState<{ texto: string; falhou: boolean; gravadas: LinhaGravada[] } | null>(null);

  const executar = async (ler: () => Promise<unknown[][]>) => {
    setOcupado(true); setErro('');
    try {
      const lida = lerLinhas(await ler());
      if (lida.erro) setErro(lida.erro);
      else {
        const cadastro = await lerItensDaCarga(lida.linhas.map(l => l.codigo));
        if (cadastro.erro) setErro('Não foi possível ler o cadastro: ' + cadastro.erro);
        else setConferencia(conferir(lida.linhas, cadastro.itens));
      }
    } catch { setErro('Não consegui abrir o arquivo. Use o modelo, salvo como .xlsx ou .csv.'); }
    setOcupado(false);
  };

  const baixarModelo = () => baixarPlanilha('Contagem do estoque', [{
    nome: 'Contagem',
    colunas: [{ rotulo: 'Código', largura: 12 }, { rotulo: 'Item', largura: 60 }, { rotulo: 'Unidade', largura: 10 }, { rotulo: 'Local', largura: 14 }, { rotulo: 'Quantidade contada', largura: 20 }],
    linhas: ordenarPorLocal(controlados, i => i.local_estoque).map(i => [i.codigo || '', i.nome || '', i.unidade || 'UN', i.local_estoque || '', '']),
  }]);

  /** A conferência (ou o que foi gravado) em planilha, para corrigir as linhas com problema e guardar o registro da contagem. */
  const baixarConferencia = () => {
    if (!conferencia) return;
    const gravadas = resultado ? new Map(resultado.gravadas.map(g => [g.item_id, g])) : null;
    baixarPlanilha(gravadas ? 'Saldo gravado' : 'Conferência da contagem', [
      {
        nome: gravadas ? 'Gravação' : 'Conferidas',
        colunas: [{ rotulo: 'Linha', formato: 'inteiro', largura: 8 }, { rotulo: 'Código', largura: 12 }, { rotulo: 'Item', largura: 60 }, { rotulo: 'Unidade', largura: 10 }, { rotulo: 'Saldo antes', largura: 14 }, { rotulo: 'Contado', largura: 12 }, { rotulo: 'Diferença', largura: 12 }, { rotulo: 'Local', largura: 14 }, { rotulo: 'Situação', largura: 40 }],
        linhas: conferencia.prontas.map(p => [p.linha, p.codigo, p.nome, p.unidade, p.saldoVisto, p.contado, p.diferenca, p.local || p.localAtual || '',
          gravadas ? (gravadas.has(p.itemId) ? (p.entra ? 'gravado; entrou no controle' : 'gravado') : 'NÃO gravado') : (p.entra ? 'vai entrar no controle' : 'já controlado')]),
      },
      {
        nome: 'Com problema',
        colunas: [{ rotulo: 'Linha', formato: 'inteiro', largura: 8 }, { rotulo: 'Código', largura: 12 }, { rotulo: 'Item', largura: 60 }, { rotulo: 'Problema', largura: 70 }],
        linhas: conferencia.problemas.map(p => [p.linha, p.codigo, p.nome, p.motivo]),
      },
    ]);
  };

  const gravar = async () => {
    if (!conferencia) return;
    const r = resumoDaConferencia(conferencia);
    if (!await confirmar(
      `Gravar o saldo contado de ${r.prontas === 1 ? '1 item' : r.prontas + ' itens'}?\n\n` +
      'A quantidade contada passa a valer no lugar do saldo de hoje. Item que não está na planilha não muda.' +
      (r.problemas ? `\n\n${r.problemas === 1 ? '1 linha com problema fica' : r.problemas + ' linhas com problema ficam'} de fora.` : ''))) return;
    setOcupado(true);
    const g = await gravarCarga(conferencia.prontas, currentUser);
    setOcupado(false);
    setResultado({ texto: textoDoResultado({ gravadas: g.gravadas, total: conferencia.prontas.length, erro: g.erro }), falhou: !!g.erro, gravadas: g.gravadas });
    if (g.gravadas.length) onFeito();
  };

  const resumo = conferencia ? resumoDaConferencia(conferencia) : null;

  return (
    <div className="modal-overlay acn-est-sobre">
      <div className="modal-box acn-modal-cadastro acn-carga-jan" role="dialog" aria-label="Carregar o saldo por planilha">
        <div className="acn-modal-cab">
          <span className="modal-title">Carregar o saldo por planilha</span>
          {!ocupado && <BotaoFechar onClick={onClose} />}
        </div>
        <div className="acn-modal-corpo">
          {erro && <Faixa tom="erro">{erro}</Faixa>}

          {!conferencia && (
            <>
              <p className="acn-carga-texto">
                Preencha a coluna <b>Quantidade contada</b> e grave logo depois de contar: a quantidade contada <b>substitui</b> o saldo.
                Linha com a quantidade em branco não muda nada. Item ainda fora do controle entra ao ser gravado.
              </p>
              <div className="acn-carga-acoes">
                <Botao icone={mdiDownload} onClick={baixarModelo}>Baixar o modelo{controlados.length ? ` (${controlados.length} já controlados)` : ''}</Botao>
              </div>
              <label className="acn-label" htmlFor="carga-arquivo">Planilha preenchida (.xlsx ou .csv; leio a primeira aba)</label>
              <input id="carga-arquivo" type="file" accept=".xlsx,.xls,.csv,.txt" disabled={ocupado}
                onChange={e => { const a = e.target.files?.[0]; e.target.value = ''; if (a) executar(() => celulasDoArquivo(a)); }} />
              <label className="acn-label" htmlFor="carga-texto">Ou cole aqui o que copiou do Excel (código, quantidade, local)</label>
              <textarea id="carga-texto" className="acn-input acn-carga-colar" rows={5} value={texto} onChange={e => setTexto(e.target.value)} />
              <div className="acn-carga-acoes">
                <Botao variante="primario" icone={mdiMagnify} disabled={ocupado || !texto.trim()} onClick={() => executar(async () => celulasDoTexto(texto))}>
                  {ocupado ? 'Lendo…' : 'Conferir o que colei'}
                </Botao>
              </div>
            </>
          )}

          {conferencia && resumo && (
            <>
              {resultado && <Faixa tom={resultado.falhou ? 'erro' : 'ok'}><span className="acn-carga-resultado">{resultado.texto}</span></Faixa>}
              <div className="acn-carga-resumo">
                <span><b>{resumo.prontas}</b> para gravar</span>
                <span><b>{resumo.entram}</b> {resumo.entram === 1 ? 'entra' : 'entram'} no controle</span>
                <span><b>{resumo.mudam}</b> com saldo diferente</span>
                <span><b>{resumo.enderecos}</b> {resumo.enderecos === 1 ? 'endereço novo' : 'endereços novos'}</span>
                <span className={resumo.problemas ? 'acn-carga-ruim' : ''}><b>{resumo.problemas}</b> com problema</span>
                {resumo.semQuantidade > 0 && <span><b>{resumo.semQuantidade}</b> sem quantidade ({resumo.semQuantidade === 1 ? 'fica' : 'ficam'} de fora)</span>}
              </div>

              {conferencia.problemas.length > 0 && (
                <>
                  <Faixa tom="erro">Estas linhas não serão gravadas. Corrija a planilha e envie de novo.</Faixa>
                  <div className="acn-rolagem">
                    <table className="acn-tabela">
                      <thead><tr><th>Linha</th><th>Código</th><th>Item</th><th>Problema</th></tr></thead>
                      <tbody>
                        {conferencia.problemas.slice(0, LINHAS_A_VISTA).map(p => (
                          <tr key={p.linha}><td>{p.linha}</td><td>{p.codigo || '—'}</td><td>{p.nome || '—'}</td><td className="acn-carga-ruim">{p.motivo}</td></tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}

              {conferencia.prontas.length > 0 && (
                <div className="acn-rolagem">
                  <table className="acn-tabela">
                    <thead><tr><th>Item</th><th>Saldo hoje</th><th>Contado</th><th>Diferença</th><th>Local</th><th>Observação</th></tr></thead>
                    <tbody>
                      {conferencia.prontas.slice(0, LINHAS_A_VISTA).map(p => (
                        <tr key={p.linha}>
                          <td><b>{p.codigo}</b> {p.nome}</td>
                          <td>{numero(p.saldoVisto)} {p.unidade}</td>
                          <td><b>{numero(p.contado)}</b></td>
                          <td>{p.diferenca === 0 ? '—' : comSinal(p.diferenca)}</td>
                          <td>{p.local || p.localAtual || '—'}</td>
                          <td>{[p.entra ? 'entra no controle' : '', ...p.avisos].filter(Boolean).join('; ') || '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              {(conferencia.prontas.length > LINHAS_A_VISTA || conferencia.problemas.length > LINHAS_A_VISTA) && (
                <p className="acn-carga-texto">Mostro as primeiras {LINHAS_A_VISTA} linhas de cada lista; a planilha da conferência traz todas.</p>
              )}
            </>
          )}
        </div>
        <div className="acn-modal-rodape acn-carga-rodape">
          {conferencia && <Botao icone={mdiDownload} disabled={ocupado} onClick={baixarConferencia}>{resultado ? 'Baixar o relatório' : 'Baixar a conferência'}</Botao>}
          {conferencia && !resultado && <Botao disabled={ocupado} onClick={() => { setConferencia(null); setErro(''); }}>Trocar a planilha</Botao>}
          {conferencia && !resultado && (
            <Botao variante="primario" icone={mdiCheck} disabled={ocupado || !conferencia.prontas.length} onClick={gravar}>
              {ocupado ? 'Gravando…' : `Gravar ${conferencia.prontas.length === 1 ? '1 item' : conferencia.prontas.length + ' itens'}`}
            </Botao>
          )}
          {(!conferencia || resultado) && <Botao disabled={ocupado} onClick={onClose}>Fechar</Botao>}
        </div>
      </div>
    </div>
  );
}
