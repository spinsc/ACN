// ─────────────────────────────────────────────────────────────────────────────
// Painéis "Alçadas de Aprovação" (Compras) e "Alçadas de Fretes" do Admin — as faixas de valor a partir das quais uma compra ou um frete precisa de aprovação antes de
// seguir (12e94, 27/11/2026). Os dois painéis eram o MESMO código copiado (só mudavam a tabela e dois textos); agora são um componente só, `PainelAlcadas`, com dois modelos
// (compras e fretes), já no padrão do design system (`Botao`, `Faixa`, `Selo`, `ChipsMultiplos`, `confirmar`, `mostrarAviso`, a janela do guia, classes `acn-alc-*` do
// design.css, sem `style` solto).
//
// A regra é a de antes: um nível tem número, nome, valor mínimo e os perfis aprovadores; a compra (ou o frete) com valor igual ou acima do valor mínimo passa pelo nível, do
// menor número para o maior; sem nenhum nível ativo o fluxo segue sem aprovação por valor. Em 27/11/2026: compras tem 1 nível ativo (Gerentes, a partir de R$ 50.000,
// perfil Admin) e fretes nenhum; nenhuma aprovação pendente.
//
// Achados da 7.x que esta versão corrige (todos passavam em silêncio):
//  • leitura recusada virava "Nenhum nível de alçada cadastrado" — e lista vazia aqui significa "tudo passa sem aprovação": agora faixa vermelha com "Tentar de novo", e nada se
//    grava enquanto a lista não é lida;
//  • salvar e ativar/desativar não olhavam o resultado: o banco responde "ok, 0 linhas" a uma gravação negada e a tela fechava o formulário como se tivesse dado certo; e em
//    Compras o nível repetido (a tabela tem UNIQUE no nível) dava erro que ninguém via, com o formulário fechado e o nível que a pessoa digitou perdido; os avisos saíam em
//    `alert()`. Agora só se dá por feito o que o banco confirmou, a janela fica aberta com o que foi digitado quando falha e o aviso diz o motivo em português;
//  • em Fretes a tabela NÃO tem a trava do nível único: o clique duplo em "Salvar", ou um nível digitado de novo, criava duas alçadas com o mesmo número, e a tela do frete só
//    enxerga a primeira (os perfis da segunda nunca valiam). Agora a trava vale desde o primeiro clique e o nível repetido é recusado nos dois painéis;
//  • o nível aceitava qualquer coisa que o `parseInt` entendesse ("1,5" virava 1, "0" e "-3" gravavam): agora só inteiro de 1 em diante; o valor mínimo negativo é recusado, e
//    valor mínimo ZERO (toda compra ou todo frete passa pelo nível) é aceito, mas pergunta antes;
//  • desativar a ÚNICA alçada ativa desliga a aprovação por valor de tudo, desativar um nível que tem aprovação pendente deixa o frete dela só para o Admin aprovar (a tela do
//    frete só lê as alçadas ativas), mudar o número de um nível com pendência as deixa sem nível, e subir o valor mínimo de um nível ativo libera a faixa entre os dois valores: nada
//    disso avisava. Agora a pergunta diz o que acontece (e, se não deu para conferir as pendências, diz que não deu: nunca vale como "nenhuma"). Só pergunta; não barra
//    (suposição a confirmar);
//  • o texto do painel de Compras dizia que quem aprova é "alguém com um dos perfis selecionados", mas desde 24/09/2026 aprovar compra é só de quem está marcado "Pode aprovar
//    compras" em Admin › Usuários (o perfil da alçada de Compras não decide nem avisa ninguém). O texto agora diz isso e a coluna se chama "Perfis (anotação)". Em Fretes o perfil
//    DECIDE (e o Admin sempre pode), e o texto diz isso;
//  • a lista de perfis aprovadores era só a fixa do código: perfil criado no Admin (hoje, "Assistente Administrativo Fiscal") não podia ser escolhido, e um perfil já gravado que
//    saísse da lista ficava escondido. Agora entram os perfis criados no Admin e os já gravados;
//  • níveis fora de ordem (o nível 2 começando em valor menor que o do nível 1) fazem uma compra entre os dois valores passar só pelo nível 2: agora uma faixa de atenção diz;
//  • a edição virou janela (antes o formulário ficava em cima da tabela e "Novo" ou ✏️ de outra linha trocava o que estava digitado sem avisar);
//  • duas leituras seguidas podiam terminar na ordem errada: só vale a última pedida.
// ─────────────────────────────────────────────────────────────────────────────
import { useCallback, useEffect, useRef, useState } from 'react';
import { mdiClose, mdiPencilOutline, mdiPlus } from '@mdi/js';
import { bancoAdmin as supabase } from './banco';
import { explicarErroDoBanco } from './ErroDoBanco';
import { confirmar, mostrarAviso } from './Feedback';
import { Botao, Faixa, Selo, ChipsMultiplos } from './Interface';
import { CampoMoeda } from './CampoMoeda';
import { lerValorDigitado } from './LerValor';
import type { Livre } from './LivreTipos';

const formVazio = () => ({ nivel: '', nome: '', valor_minimo: '', perfis_aprovadores: [] as string[] });
const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;
const real = (v: unknown) => `R$ ${Number(v || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`;
const nivelInteiro = (v: unknown) => /^\d+$/.test(String(v ?? '').trim()) && Number(String(v).trim()) >= 1;

// O que muda entre o painel de Compras e o de Fretes: a tabela das alçadas, onde ficam as aprovações pendentes de cada nível e as frases
const MODELOS: Record<string, Livre> = {
  compras: {
    tabela: 'compras_alcadas_aprovacao',
    pendentes: (q: Livre) => q.from('pcp_aprovacoes').select('id').eq('tipo', 'alcada').eq('status', 'pendente'),
    titulo: '✅ Alçadas de Aprovação de Compras',
    coisa: 'compra', coisas: 'compras', coisaDe: 'da compra', esta: 'esta compra', placeholderValor: 'Ex: 5000,00',
    colunaPerfis: 'Perfis (anotação)',
    ajuda: 'Compras com valor igual ou acima do "valor mínimo" de um nível precisam de aprovação antes de virar "Comprado". Os níveis são decididos em ordem, do menor número para o maior. Sem nenhum nível ativo aqui, o fluxo de Compras segue sem aprovação por valor. Quem aprova é só quem está marcado "Pode aprovar compras" em Admin › Usuários: os perfis de cada nível ficam aqui como anotação e não decidem nem avisam ninguém.',
    semAlcada: 'toda compra segue sem aprovação por valor (vai direto para "Aprovado")',
    pendenteSemNivel: 'a decisão delas segue na Mesa de Cotações',
    mudarNivelPendente: 'ficam apontando para um nível que não existe mais',
  },
  fretes: {
    tabela: 'fretes_alcadas_aprovacao',
    pendentes: (q: Livre) => q.from('pcp_aprovacoes_fretes').select('id').eq('status', 'pendente'),
    titulo: '🚚 Alçadas de Aprovação de Fretes',
    coisa: 'frete', coisas: 'fretes', coisaDe: 'do frete', esta: 'este frete', placeholderValor: 'Ex: 1500,00',
    colunaPerfis: 'Aprovadores',
    ajuda: 'Fretes com a cotação vencedora igual ou acima do "valor mínimo" de um nível precisam da aprovação de alguém com um dos perfis selecionados (e do Admin, que sempre pode) antes de virar "Em Trânsito". Os níveis são decididos em ordem, do menor número para o maior. Sem nenhum nível ativo aqui, o fluxo de Fretes segue sem aprovação.',
    semAlcada: 'todo frete segue sem aprovação (vai direto para "Em Trânsito")',
    pendenteSemNivel: 'a tela do frete só lê os níveis ativos, então só o Admin consegue aprová-las',
    mudarNivelPendente: 'ficam sem nível correspondente e só o Admin consegue aprová-las',
  },
};

// quantas aprovações pendentes um nível tem; null = a leitura foi recusada (nunca vale como "nenhuma")
async function pendentesDoNivel(m: Livre, nivel: number) {
  try {
    const { data, error } = await m.pendentes(supabase).eq('nivel', nivel);
    return error ? null : (data || []).length;
  } catch { return null; }
}

function PainelAlcadas({ modelo, perfis }: { modelo: string; perfis: string[] }) {
  const M = MODELOS[modelo];
  const [alcadas, setAlcadas] = useState<Livre[]>([]);
  const [extras, setExtras] = useState<string[] | null>([]);   // perfis criados no Admin; null = a leitura foi recusada
  const [erro, setErro] = useState('');
  const [lido, setLido] = useState(false);
  const [modal, setModal] = useState<Livre | null>(null);   // { mode: 'nova' | 'editar', a? }
  const [form, setForm] = useState<Livre>(formVazio());
  const [ocupado, setOcupado] = useState(false);
  const trava = useRef(false);   // vale desde o primeiro clique (o estado só chega no desenho seguinte)
  const pedido = useRef(0);

  const ler = useCallback(async () => {
    const meu = ++pedido.current;
    let r: Livre, p: Livre;
    try { [r, p] = await Promise.all([supabase.from(M.tabela).select('*').order('nivel'), supabase.from('admin_perfis_sistema').select('nome')]); } catch (e: unknown) { r = { error: e }; p = { error: e }; }
    if (meu !== pedido.current) return;   // chegou depois de uma leitura mais nova: não vale
    if (r.error) { setErro(explicarErroDoBanco(r.error)); setAlcadas([]); }
    else { setErro(''); setAlcadas(r.data || []); }
    setExtras(p.error ? null : (p.data || []).map((x: Livre) => x.nome).filter(Boolean));
    setLido(true);
  }, [M.tabela]);
  useEffect(() => { ler(); }, [ler]);

  const travado = !!erro || !lido || ocupado;
  const abrirNova = () => { setForm(formVazio()); setModal({ mode: 'nova' }); };
  const abrirEditar = (a: Livre) => { setForm({ nivel: String(a.nivel), nome: a.nome || '', valor_minimo: a.valor_minimo == null ? '' : String(Number(a.valor_minimo)), perfis_aprovadores: a.perfis_aprovadores || [] }); setModal({ mode: 'editar', a }); };
  const fechar = () => { setModal(null); setForm(formVazio()); };
  const set = (patch: Livre) => setForm((f: Livre) => ({ ...f, ...patch }));

  // as opções de perfil: os fixos, os criados no Admin e os que já estão gravados no nível (para não esconder um perfil que saiu da lista)
  const opcoesDePerfil = (() => {
    const todos = [...perfis];
    for (const n of [...(extras || []), ...(form.perfis_aprovadores || [])]) if (!todos.includes(n)) todos.push(n);
    return todos.map(p => ({ id: p, rotulo: p }));
  })();

  // roda uma gravação com a trava ligada desde o primeiro clique e relê a lista no fim, aconteça o que acontecer
  const comTrava = async (fn: () => Promise<void>) => {
    if (trava.current || erro || !lido) return;
    trava.current = true; setOcupado(true);
    try { await fn(); }
    catch (e: unknown) { mostrarAviso('Não foi possível concluir: ' + explicarErroDoBanco(e), 'erro'); }
    finally { await ler(); trava.current = false; setOcupado(false); }
  };

  // o que a mudança provoca e a pessoa precisa saber antes de confirmar (lista vazia = nada a perguntar)
  const consequencias = async (antes: Livre, depois: Livre, desativando = false) => {
    const linhas: string[] = [];
    const n = await pendentesDoNivel(M, Number(antes.nivel));
    const pend = (acao: string) => n === null
      ? 'Não foi possível conferir se há aprovações pendentes neste nível.'
      : n > 0 ? `Há ${plural(n, 'aprovação pendente', 'aprovações pendentes')} neste nível: ${acao}.` : '';
    if (desativando) {
      const outrosAtivos = alcadas.filter((x) => x.id !== antes.id && x.ativo !== false).length;
      if (outrosAtivos === 0) linhas.push(`Este é o ÚNICO nível ativo: sem ele, ${M.semAlcada}.`);
      const p = pend(M.pendenteSemNivel); if (p) linhas.push(p);
    } else {
      if (Number(depois.nivel) !== Number(antes.nivel)) { const p = pend(M.mudarNivelPendente); if (p) linhas.push(p); }
      if (antes.ativo !== false && Number(depois.valor_minimo) > Number(antes.valor_minimo || 0)) {
        linhas.push(`O valor mínimo sobe de ${real(antes.valor_minimo)} para ${real(depois.valor_minimo)}: ${M.coisas} entre os dois valores deixam de passar por este nível.`);
      }
    }
    return linhas;
  };

  const salvar = () => comTrava(async () => {
    if (!modal) return;
    const nome = (form.nome || '').trim();
    if (!nivelInteiro(form.nivel)) { mostrarAviso('Informe o nível: um número inteiro de 1 em diante.', 'atencao'); return; }
    if (!nome) { mostrarAviso('Informe o nome do nível.', 'atencao'); return; }
    const lv = lerValorDigitado(form.valor_minimo);
    if (lv.vazio) { mostrarAviso('Informe o valor mínimo.', 'atencao'); return; }
    if (lv.invalido || lv.valor < 0) { mostrarAviso('O valor mínimo precisa ser um número de zero em diante.', 'atencao'); return; }
    if ((form.perfis_aprovadores || []).length === 0) { mostrarAviso('Selecione ao menos um perfil aprovador.', 'atencao'); return; }
    const nivel = Number(String(form.nivel).trim());
    const igual = alcadas.find((x) => x.id !== modal.a?.id && Number(x.nivel) === nivel);
    if (igual) { mostrarAviso(`Já existe o nível ${nivel} ("${igual.nome}"${igual.ativo === false ? ', inativo' : ''}). Use outro número${igual.ativo === false ? ' ou ative o que já existe' : ''}.`, 'erro'); return; }
    const payload = { nivel, nome, valor_minimo: lv.valor, perfis_aprovadores: form.perfis_aprovadores };
    if (lv.valor === 0 && !await confirmar(`Valor mínimo zero?\n\nTodo ${M.coisa} passa a precisar da aprovação deste nível, de qualquer valor.`)) return;   // a janela continua aberta
    if (modal.mode === 'editar') {
      const linhas = await consequencias(modal.a, payload);
      if (linhas.length && !await confirmar(`Salvar as mudanças do nível ${modal.a.nivel} ("${modal.a.nome}")?\n\n${linhas.join('\n')}`)) return;   // a janela continua aberta
    }
    const r = modal.mode === 'nova'
      ? await supabase.from(M.tabela).insert([{ ...payload, ativo: true }]).select('id')
      : await supabase.from(M.tabela).update(payload).eq('id', modal.a.id).select('id');
    if (r.error || (r.data || []).length === 0) {
      mostrarAviso(`Não foi possível salvar o nível: ${r.error ? explicarErroDoBanco(r.error) : 'o banco não aplicou a mudança (o nível mudou ou você não tem permissão)'}.`, 'erro');
      return;   // a janela fica aberta, com o que foi digitado
    }
    mostrarAviso(modal.mode === 'nova' ? `Nível ${nivel} ("${nome}") criado.` : `Nível ${nivel} ("${nome}") atualizado.`, 'ok');
    fechar();
  });

  const alternarAtivo = (a: Livre) => comTrava(async () => {
    const desativando = a.ativo !== false;
    if (desativando) {
      const linhas = await consequencias(a, a, true);
      if (linhas.length && !await confirmar(`Desativar o nível ${a.nivel} ("${a.nome}")?\n\n${linhas.join('\n')}`)) return;
    }
    const { error, data } = await supabase.from(M.tabela).update({ ativo: !desativando }).eq('id', a.id).select('id');
    if (error || (data || []).length === 0) { mostrarAviso(`Não foi possível ${desativando ? 'desativar' : 'ativar'} o nível ${a.nivel}: ${error ? explicarErroDoBanco(error) : 'o banco não aplicou a mudança (você não tem permissão ou ele já não existe)'}.`, 'erro'); return; }
    mostrarAviso(`Nível ${a.nivel} ("${a.nome}") ${desativando ? 'desativado' : 'ativado'}.`, 'ok');
  });

  // níveis ativos cujo valor mínimo é MENOR que o de um nível de número menor: a compra entre os dois valores pula o nível menor
  const foraDeOrdem = (() => {
    const ativos = alcadas.filter((x) => x.ativo !== false).sort((x, y) => x.nivel - y.nivel);
    const achados: string[] = [];
    for (let i = 1; i < ativos.length; i++) {
      const maior = ativos.slice(0, i).reduce((m, x) => Number(x.valor_minimo) > Number(m.valor_minimo) ? x : m, ativos[0]);
      if (Number(ativos[i].valor_minimo) < Number(maior.valor_minimo)) achados.push(`o nível ${ativos[i].nivel} ("${ativos[i].nome}") começa em ${real(ativos[i].valor_minimo)}, abaixo do nível ${maior.nivel} (${real(maior.valor_minimo)}): ${M.coisas} entre os dois valores são decididas só pelo nível ${ativos[i].nivel}, sem passar pelo nível ${maior.nivel}`);
    }
    return achados;
  })();

  return (
    <div className="sec-card acn-alc">
      <div className="sec-hdr no-collapse"><span>{M.titulo}{lido && !erro ? ` (${alcadas.length})` : ''}</span></div>
      <div className="sec-body">
        <Faixa tom="info">{M.ajuda}</Faixa>
        {erro && (
          <Faixa tom="erro" acao={<Botao pequeno onClick={ler}>Tentar de novo</Botao>}>
            Não foi possível ler as alçadas ({erro}). Isso não quer dizer que não haja nenhuma cadastrada. Enquanto não forem lidas, não dá para criar, editar nem ativar ou desativar.
          </Faixa>
        )}
        {lido && !erro && extras === null && (
          <Faixa tom="atencao">Não foi possível ler os perfis criados no Admin. A lista de perfis aprovadores traz só os perfis fixos e os que já estão gravados nos níveis.</Faixa>
        )}
        {lido && !erro && foraDeOrdem.length > 0 && (
          <Faixa tom="atencao">Níveis fora de ordem: {foraDeOrdem.join('; ')}.</Faixa>
        )}
        <div className="acn-alc-barra">
          <Botao variante="primario" pequeno icone={mdiPlus} disabled={travado} onClick={abrirNova}>Novo Nível</Botao>
        </div>

        {!lido ? <div className="acn-empty">Carregando…</div> : erro ? null : alcadas.length === 0 ? (
          <div className="acn-empty">Nenhum nível de alçada cadastrado: {M.semAlcada}. Clique em <strong>Novo Nível</strong> para começar.</div>
        ) : (
          <div className="acn-rolagem">
            <table className="acn-tabela">
              <thead><tr>
                <th>Nível</th>
                <th>Nome</th>
                <th>Valor mínimo</th>
                <th>{M.colunaPerfis}</th>
                <th className="acn-alc-c">Status</th>
                <th>Ações</th>
              </tr></thead>
              <tbody>
                {alcadas.map((a) => {
                  const ativa = a.ativo !== false;
                  return (
                    <tr key={a.id} className={ativa ? '' : 'acn-alc-inativa'}>
                      <td className="acn-forte acn-alc-nivel">{a.nivel}</td>
                      <td className="acn-forte">{a.nome}</td>
                      <td>{real(a.valor_minimo)}</td>
                      <td className="acn-alc-perfis">{(a.perfis_aprovadores || []).join(', ') || '—'}</td>
                      <td className="acn-alc-c"><Selo familia={ativa ? 'ok' : 'neutro'} ponto={false}>{ativa ? 'Ativo' : 'Inativo'}</Selo></td>
                      <td>
                        <div className="acn-alc-acoes">
                          <Botao pequeno disabled={travado} onClick={() => alternarAtivo(a)}>{ativa ? 'Desativar' : 'Ativar'}</Botao>
                          <Botao pequeno variante="discreto" icone={mdiPencilOutline} disabled={travado} aria-label={`Editar o nível ${a.nivel}`} title="Editar" onClick={() => abrirEditar(a)} />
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
          <div className="modal-box acn-modal-cadastro acn-alc-jan" role="dialog" aria-modal="true" aria-label={modal.mode === 'nova' ? 'Novo nível de aprovação' : `Editar o nível ${modal.a.nivel}`}>
            <div className="acn-modal-cab">
              <span className="modal-title">{modal.mode === 'nova' ? 'Novo nível de aprovação' : `Editar nível ${modal.a.nivel} — ${modal.a.nome}`}</span>
              <Botao pequeno variante="discreto" icone={mdiClose} aria-label="Fechar" disabled={ocupado} onClick={fechar} />
            </div>
            <div className="acn-modal-corpo">
              <div className="acn-form-cheio acn-alc-campos">
                <div className="form-group">
                  <label className="acn-label" htmlFor="acn-alc-nivel">Nível *</label>
                  <input id="acn-alc-nivel" className="acn-input" type="number" min={1} step={1} placeholder="1, 2, 3..." value={form.nivel} autoFocus onChange={e => set({ nivel: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="acn-label" htmlFor="acn-alc-nome">Nome *</label>
                  <input id="acn-alc-nome" className="acn-input" placeholder="Ex: Gerência, Diretoria" value={form.nome} onChange={e => set({ nome: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="acn-label" htmlFor="acn-alc-valor">Valor mínimo (R$) *</label>
                  <CampoMoeda id="acn-alc-valor" className="acn-input" placeholder={M.placeholderValor} value={form.valor_minimo} onChange={(reais: string) => set({ valor_minimo: reais })} />
                </div>
              </div>
              <div className="acn-alc-perfis-campo">
                <span className="acn-label">Perfis aprovadores *</span>
                <ChipsMultiplos rotulo="Perfis aprovadores" itens={opcoesDePerfil} ativos={form.perfis_aprovadores} onChange={(ids: string[]) => set({ perfis_aprovadores: ids })} />
              </div>
            </div>
            <div className="acn-modal-rodape">
              <Botao variante="secundario" disabled={ocupado} onClick={fechar}>Cancelar</Botao>
              <Botao variante="primario" disabled={ocupado} onClick={salvar}>{ocupado ? 'Salvando…' : 'Salvar nível'}</Botao>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export const PainelAlcadasAprovacao = ({ perfis }: { perfis: string[] }) => <PainelAlcadas modelo="compras" perfis={perfis} />;
export const PainelAlcadasAprovacaoFretes = ({ perfis }: { perfis: string[] }) => <PainelAlcadas modelo="fretes" perfis={perfis} />;
