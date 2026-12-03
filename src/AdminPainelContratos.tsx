// ─────────────────────────────────────────────────────────────────────────────
// Painel "Contratos Padrão" do Admin — os modelos de contrato para terceiros (prestação de serviço, comodato, confidencialidade…), cada um com o arquivo do modelo
// (12e95, 30/11/2026). Saiu do AdminTab.tsx já no padrão do design system (`Botao`, `Faixa`, `Selo`, `Chips`, `confirmar`, `mostrarAviso`, a janela do guia, classes
// `acn-ctr-*` do design.css, sem `style` solto).
//
// A regra é a de antes: tabela `contratos_padrao` (tipo livre, nome, descrição, arquivo e ativo); o arquivo vai para o bucket PRIVADO (`contratos-padrao/…`, o banco guarda
// "privado:<caminho>"). Em 27/11/2026 havia 2 contratos, de 1 tipo, com o endereço público antigo (o ajudante abre os dois jeitos). Nenhuma outra tela lê esta tabela hoje.
//
// Achados da 7.x que esta versão corrige (todos passavam em silêncio):
//  • leitura recusada virava "Nenhum contrato padrão cadastrado": agora faixa vermelha com "Tentar de novo", e nada se grava enquanto a lista não é lida;
//  • salvar e ativar/desativar não olhavam o resultado (nem o erro): o banco responde "ok, 0 linhas" a uma gravação negada e a tela fechava o formulário como se tivesse dado
//    certo; os avisos saíam em `alert()`. Agora só se dá por feito o que o banco confirmou (a linha devolvida), a janela fica aberta com o que foi digitado se o salvar falha,
//    e o aviso diz o motivo em português;
//  • o arquivo sobe ANTES de a linha ser gravada: se a gravação falhava, o arquivo ficava solto no armazenamento. Agora, falhando a gravação, o arquivo que acabou de subir é retirado;
//  • o clique duplo em "Salvar" subia o arquivo duas vezes e criava dois contratos iguais (a tabela só tem a chave do id): trava desde o primeiro clique, também em ativar e desativar;
//  • tipo e nome repetidos eram aceitos: agora recusa o mesmo nome no mesmo tipo, sem diferenciar maiúscula nem acento, e o tipo digitado com outra grafia de um que já existe
//    ("prestacao de servico" × "Prestação de Serviço") adota a grafia que já está na lista, em vez de criar uma categoria nova no filtro (suposição a confirmar);
//  • o tipo de arquivo só era sugerido (`accept` do seletor, que deixa trocar para "todos os arquivos"): agora só entra PDF, DOC, DOCX ou ODT (suposição a confirmar: é a lista que o
//    seletor já anunciava), e o limite de 10 MB é conferido na escolha do arquivo, não só no salvar;
//  • o filtro por tipo ficava preso num tipo que deixou de existir (lista vazia e sem explicação): volta para "Todos";
//  • a edição virou janela (antes o formulário ficava em cima da tabela e "Novo" ou ✏️ de outra linha trocava o que estava digitado sem avisar);
//  • duas leituras seguidas podiam terminar na ordem errada: só vale a última pedida.
// ─────────────────────────────────────────────────────────────────────────────
import { useCallback, useEffect, useRef, useState } from 'react';
import { mdiClose, mdiDownload, mdiPaperclip, mdiPencilOutline, mdiPlus } from '@mdi/js';
import { bancoAdmin as supabase } from './banco';
import { explicarErroDoBanco } from './ErroDoBanco';
import { explicarErroDeEnvio } from './ErroDeArquivo';
import { nomeSeguroDeArquivo } from './FormatosArquivo';
import { enviarArquivoPrivado, BUCKET_PRIVADO } from './ArquivoPrivado';
import { LinkDeArquivo } from './ArquivoPrivadoTela';
import { normalizarBusca } from './SearchUtils';
import { mostrarAviso } from './Feedback';
import { Botao, Faixa, Selo, Chips } from './Interface';
import Icone from './Icone';
import type { Livre } from './LivreTipos';

const TABELA = 'contratos_padrao';
const LIMITE_MB = 10;
const EXTENSOES = ['.pdf', '.doc', '.docx', '.odt'];
const TODOS = '__todos__';
const formVazio = () => ({ tipo: '', nome: '', descricao: '' });
const tamanho = (b: number) => b >= 1024 * 1024 ? `${(b / 1024 / 1024).toFixed(1).replace('.', ',')} MB` : `${Math.max(1, Math.round(b / 1024))} KB`;
const extensaoDe = (nome: string) => { const p = nome.lastIndexOf('.'); return p >= 0 ? nome.slice(p).toLowerCase() : ''; };

// o motivo pelo qual o arquivo escolhido não serve; vazio = serve
export const motivoDoArquivo = (f: { name: string; size: number }): string => {
  if (!EXTENSOES.includes(extensaoDe(f.name))) return `O arquivo "${f.name}" não é um modelo aceito: envie PDF, DOC, DOCX ou ODT.`;
  if (f.size > LIMITE_MB * 1024 * 1024) return `O arquivo "${f.name}" tem ${tamanho(f.size)}: o limite é ${LIMITE_MB} MB.`;
  if (f.size === 0) return `O arquivo "${f.name}" está vazio.`;
  return '';
};

export function PainelContratosPadrao() {
  const [contratos, setContratos] = useState<Livre[]>([]);
  const [erro, setErro] = useState('');
  const [lido, setLido] = useState(false);
  const [filtroTipo, setFiltroTipo] = useState(TODOS);
  const [modal, setModal] = useState<Livre | null>(null);   // { mode: 'novo' | 'editar', c? }
  const [form, setForm] = useState<Livre>(formVazio());
  const [arquivo, setArquivo] = useState<File | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const trava = useRef(false);   // vale desde o primeiro clique (o estado só chega no desenho seguinte)
  const pedido = useRef(0);
  const refArquivo = useRef<HTMLInputElement>(null);

  const ler = useCallback(async () => {
    const meu = ++pedido.current;
    let r: Livre;
    try { r = await supabase.from(TABELA).select('*').order('tipo').order('nome'); } catch (e: unknown) { r = { error: e }; }
    if (meu !== pedido.current) return;   // chegou depois de uma leitura mais nova: não vale
    if (r.error) { setErro(explicarErroDoBanco(r.error)); setContratos([]); }
    else {
      const lista = r.data || [];
      setErro(''); setContratos(lista);
      setFiltroTipo(f => f === TODOS || lista.some((c: Livre) => c.tipo === f) ? f : TODOS);   // o tipo escolhido pode ter deixado de existir
    }
    setLido(true);
  }, []);
  useEffect(() => { ler(); }, [ler]);

  const travado = !!erro || !lido || ocupado;
  const tipos: string[] = [...new Set<string>(contratos.map((c) => c.tipo))].sort();
  const listados = contratos.filter((c: Livre) => filtroTipo === TODOS || c.tipo === filtroTipo);
  const set = (patch: Livre) => setForm((f: Livre) => ({ ...f, ...patch }));
  const abrirNovo = () => { setForm(formVazio()); setArquivo(null); setModal({ mode: 'novo' }); };
  const abrirEditar = (c: Livre) => { setForm({ tipo: c.tipo || '', nome: c.nome || '', descricao: c.descricao || '' }); setArquivo(null); setModal({ mode: 'editar', c }); };
  const fechar = () => { setModal(null); setForm(formVazio()); setArquivo(null); };

  // roda uma gravação com a trava ligada desde o primeiro clique e relê a lista no fim, aconteça o que acontecer
  const comTrava = async (fn: () => Promise<void>) => {
    if (trava.current || erro || !lido) return;
    trava.current = true; setOcupado(true);
    try { await fn(); }
    catch (e: unknown) { mostrarAviso('Não foi possível concluir: ' + explicarErroDoBanco(e), 'erro'); }
    finally { await ler(); trava.current = false; setOcupado(false); }
  };

  const escolherArquivo = (lista: FileList | null) => {
    const f = lista?.[0];
    if (refArquivo.current) refArquivo.current.value = '';   // deixa escolher o mesmo arquivo de novo
    if (!f) return;
    const m = motivoDoArquivo(f);
    if (m) { mostrarAviso(m, 'atencao'); return; }
    setArquivo(f);
  };

  const salvar = () => comTrava(async () => {
    if (!modal) return;
    const nome = (form.nome || '').trim();
    let tipo = (form.tipo || '').trim();
    if (!tipo || !nome) { mostrarAviso('Informe o tipo e o nome do contrato.', 'atencao'); return; }
    if (modal.mode === 'novo' && !arquivo) { mostrarAviso('Anexe o arquivo do contrato.', 'atencao'); return; }
    if (arquivo) { const m = motivoDoArquivo(arquivo); if (m) { mostrarAviso(m, 'atencao'); return; } }
    const mesmoTipo = contratos.find((x) => normalizarBusca(x.tipo) === normalizarBusca(tipo));
    if (mesmoTipo) tipo = mesmoTipo.tipo;   // a mesma categoria com outra grafia não vira um filtro novo
    const igual = contratos.find((x) => x.id !== modal.c?.id && normalizarBusca(x.tipo) === normalizarBusca(tipo) && normalizarBusca(x.nome) === normalizarBusca(nome));
    if (igual) { mostrarAviso(`Já existe o contrato "${igual.nome}" no tipo "${igual.tipo}"${igual.ativo === false ? ' (inativo: ative-o em vez de criar outro)' : ''}. Use outro nome.`, 'erro'); return; }

    let anexo: { valor: string; caminho: string; nome: string } | null = null;
    if (arquivo) {
      const caminho = `contratos-padrao/${Date.now()}_${nomeSeguroDeArquivo(arquivo.name)}`;
      const up = await enviarArquivoPrivado(caminho, arquivo, arquivo.type || undefined);
      if (up.erro || !up.valor) { mostrarAviso(`Não foi possível enviar o arquivo: ${explicarErroDeEnvio(up.erro, arquivo)}`, 'erro'); return; }   // a janela fica aberta, com o que foi digitado
      anexo = { valor: up.valor, caminho, nome: arquivo.name };
    }
    const descricao = (form.descricao || '').trim() || null;
    let r: Livre;
    try {
      if (modal.mode === 'editar') {
        r = await supabase.from(TABELA).update({ tipo, nome, descricao, ...(anexo ? { arquivo_url: anexo.valor, arquivo_nome: anexo.nome } : {}) }).eq('id', modal.c.id).select('id');
      } else {
        let eu: Livre = {}; try { eu = JSON.parse(localStorage.getItem('user') || '{}'); } catch { /* sem usuário legível: grava sem o e-mail */ }
        r = await supabase.from(TABELA).insert([{ tipo, nome, descricao, arquivo_url: anexo!.valor, arquivo_nome: anexo!.nome, ativo: true, criado_por: eu?.email || null }]).select('id');
      }
    } catch (e: unknown) { r = { error: e }; }
    if (r.error || (r.data || []).length === 0) {
      if (anexo) { try { await supabase.storage.from(BUCKET_PRIVADO).remove([anexo.caminho]); } catch { /* sem como retirar: fica no armazenamento, sem ligação */ } }   // o arquivo recém-enviado não fica solto
      mostrarAviso(`Não foi possível salvar o contrato: ${r.error ? explicarErroDoBanco(r.error) : 'o banco não aplicou a mudança (o contrato mudou ou você não tem permissão)'}.`, 'erro');
      return;   // a janela fica aberta, com o que foi digitado
    }
    mostrarAviso(modal.mode === 'novo' ? `Contrato "${nome}" criado.` : `Contrato "${nome}" atualizado.`, 'ok');
    fechar();
  });

  const alternarAtivo = (c: Livre) => comTrava(async () => {
    const desativando = c.ativo !== false;
    const { error, data } = await supabase.from(TABELA).update({ ativo: !desativando }).eq('id', c.id).select('id');
    if (error || (data || []).length === 0) { mostrarAviso(`Não foi possível ${desativando ? 'desativar' : 'ativar'} o contrato "${c.nome}": ${error ? explicarErroDoBanco(error) : 'o banco não aplicou a mudança (você não tem permissão ou ele já não existe)'}.`, 'erro'); return; }
    mostrarAviso(`Contrato "${c.nome}" ${desativando ? 'desativado' : 'ativado'}.`, 'ok');
  });

  return (
    <div className="sec-card acn-ctr">
      <div className="sec-hdr no-collapse"><span>📄 Contratos Padrão para Terceiros{lido && !erro ? ` (${contratos.length})` : ''}</span></div>
      <div className="sec-body">
        <Faixa tom="info">Modelos de contrato para usar conforme a demanda (prestação de serviço, comodato, confidencialidade, etc). O campo Tipo é livre: crie quantas categorias precisar. Só entram arquivos PDF, DOC, DOCX ou ODT, de até {LIMITE_MB} MB.</Faixa>
        {erro && (
          <Faixa tom="erro" acao={<Botao pequeno onClick={ler}>Tentar de novo</Botao>}>
            Não foi possível ler os contratos ({erro}). Isso não quer dizer que não haja nenhum cadastrado. Enquanto não forem lidos, não dá para criar, editar nem ativar ou desativar.
          </Faixa>
        )}
        <div className="acn-ctr-barra">
          <Botao variante="primario" pequeno icone={mdiPlus} disabled={travado} onClick={abrirNovo}>Novo Contrato Padrão</Botao>
          {tipos.length > 0 && (
            <div className="acn-ctr-filtro">
              <span className="acn-label">Filtrar por tipo</span>
              <Chips rotulo="Filtrar por tipo" ativo={filtroTipo} onChange={setFiltroTipo} itens={[{ id: TODOS, rotulo: 'Todos' }, ...tipos.map(t => ({ id: t, rotulo: t }))]} />
            </div>
          )}
        </div>

        {!lido ? <div className="acn-empty">Carregando…</div> : erro ? null : contratos.length === 0 ? (
          <div className="acn-empty">Nenhum contrato padrão cadastrado. Clique em <strong>Novo Contrato Padrão</strong> para começar.</div>
        ) : (
          <div className="acn-rolagem">
            <table className="acn-tabela">
              <thead><tr>
                <th>Tipo</th>
                <th>Nome</th>
                <th>Descrição</th>
                <th className="acn-ctr-c">Status</th>
                <th>Ações</th>
              </tr></thead>
              <tbody>
                {listados.map((c) => {
                  const ativo = c.ativo !== false;
                  return (
                    <tr key={c.id} className={ativo ? '' : 'acn-ctr-inativa'}>
                      <td className="acn-forte acn-ctr-tipo">{c.tipo}</td>
                      <td className="acn-forte">{c.nome}</td>
                      <td className="acn-ctr-desc" title={c.descricao || ''}>{c.descricao || '—'}</td>
                      <td className="acn-ctr-c"><Selo familia={ativo ? 'ok' : 'neutro'} ponto={false}>{ativo ? 'Ativo' : 'Inativo'}</Selo></td>
                      <td>
                        <div className="acn-ctr-acoes">
                          {c.arquivo_url && (
                            <LinkDeArquivo valor={c.arquivo_url} className="acn-b acn-b-secundario acn-b-p" title={c.arquivo_nome || 'Baixar o modelo'}><Icone path={mdiDownload} size={15} />Baixar</LinkDeArquivo>
                          )}
                          <Botao pequeno disabled={travado} onClick={() => alternarAtivo(c)}>{ativo ? 'Desativar' : 'Ativar'}</Botao>
                          <Botao pequeno variante="discreto" icone={mdiPencilOutline} disabled={travado} aria-label={`Editar o contrato ${c.nome}`} title="Editar" onClick={() => abrirEditar(c)} />
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {modal && (
        <div className="modal-overlay">
          <div className="modal-box acn-modal-cadastro acn-ctr-jan" role="dialog" aria-modal="true" aria-label={modal.mode === 'novo' ? 'Novo contrato padrão' : `Editar o contrato ${modal.c.nome}`}>
            <div className="acn-modal-cab">
              <span className="modal-title">{modal.mode === 'novo' ? 'Novo contrato padrão' : `Editar contrato — ${modal.c.nome}`}</span>
              <Botao pequeno variante="discreto" icone={mdiClose} aria-label="Fechar" disabled={ocupado} onClick={fechar} />
            </div>
            <div className="acn-modal-corpo">
              <div className="acn-form-cheio acn-ctr-campos">
                <div className="form-group">
                  <label className="acn-label" htmlFor="acn-ctr-tipo">Tipo *</label>
                  <input id="acn-ctr-tipo" className="acn-input" list="acn-ctr-tipos" placeholder="Ex: Prestação de Serviço" value={form.tipo} autoFocus onChange={e => set({ tipo: e.target.value })} />
                  <datalist id="acn-ctr-tipos">{tipos.map(t => <option key={t} value={t} />)}</datalist>
                </div>
                <div className="form-group">
                  <label className="acn-label" htmlFor="acn-ctr-nome">Nome *</label>
                  <input id="acn-ctr-nome" className="acn-input" placeholder="Nome/título do modelo" value={form.nome} onChange={e => set({ nome: e.target.value })} />
                </div>
              </div>
              <div className="acn-ctr-bloco">
                <label className="acn-label" htmlFor="acn-ctr-desc">Descrição</label>
                <textarea id="acn-ctr-desc" className="acn-input" rows={2} placeholder="Quando usar este modelo (opcional)" value={form.descricao} onChange={e => set({ descricao: e.target.value })} />
              </div>
              <div className="acn-ctr-bloco">
                <span className="acn-label">Arquivo {modal.mode === 'editar' ? '(deixe em branco para manter o atual)' : '*'}</span>
                <div className="acn-ctr-arquivo">
                  <input ref={refArquivo} type="file" hidden accept=".pdf,.doc,.docx,.odt" onChange={e => escolherArquivo(e.target.files)} />
                  <Botao pequeno icone={mdiPaperclip} disabled={ocupado} onClick={() => refArquivo.current?.click()}>{arquivo ? 'Trocar o arquivo' : 'Escolher o arquivo'}</Botao>
                  {arquivo
                    ? <span className="acn-ctr-nomearq" title={arquivo.name}>{arquivo.name} <span className="acn-fraco">({tamanho(arquivo.size)})</span></span>
                    : modal.mode === 'editar' && modal.c.arquivo_nome ? <span className="acn-ctr-nomearq acn-fraco" title={modal.c.arquivo_nome}>Atual: {modal.c.arquivo_nome}</span> : null}
                </div>
                <p className="acn-ctr-dica">PDF, DOC, DOCX ou ODT, até {LIMITE_MB} MB. Ao trocar o arquivo, o anterior deixa de aparecer aqui (continua guardado no armazenamento).</p>
              </div>
            </div>
            <div className="acn-modal-rodape">
              <Botao variante="secundario" disabled={ocupado} onClick={fechar}>Cancelar</Botao>
              <Botao variante="primario" disabled={ocupado} onClick={salvar}>{ocupado ? 'Salvando…' : 'Salvar contrato'}</Botao>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
