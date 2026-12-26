// A visão "Fornecedores" da aba Notas de entrada (03/12/2026, E2 de MODULO_FISCAL/PLANO_ENTRADA_DE_NOTAS.md): uma linha por fornecedor que aparece nas notas guardadas, com o cadastro do
// Compras a que ele está ligado. A pessoa liga cada fornecedor ao cadastro que já existe (e o CNPJ da nota é gravado no cadastro dela, se ele ainda não tinha) ou, só se nenhum serve, cria um
// cadastro novo com os dados da nota. O sistema SUGERE e a pessoa CONFIRMA, sempre: nada é ligado sozinho. Regras puras em FiscalEntradaFornecedor.ts; a gravação, em FiscalEntradaFornecedorDados.ts.
// Visual novo (etapa 21, 26/12/2026): Lista, com o fornecedor ao lado, ou Tabela.
import React, { useEffect, useMemo, useState } from 'react';
import { mdiLinkVariant, mdiLinkVariantOff, mdiPlusCircleOutline } from '@mdi/js';
import { Botao, Chips, Faixa, Selo, SelectBusca, type OpcaoBusca, type Tom } from './Interface';
import { confirmar } from './Feedback';
import { AcoesVn, BarraVn, BuscaVn, DadosVn, ParteVn, SeloVn, TituloVn } from './VisualNovo';
import { ItemVn, ListaDetalhe } from './VisualNovoLista';
import type { TomVn } from './VisualNovoRegras';
import { AbaFis, JanelaFis, SobreFis, type MolduraFis } from './FiscalPecasVn';
import { podeLigarFornecedorDaNota } from './utils/permissoes';
import type { FornecedorCompras } from './ComprasFornecedores';
import { desligarFornecedorDaNota, lerDadosDoEmitenteNoXml, ligarFornecedorDaNota } from './FiscalEntradaFornecedorDados';
import {
  agruparEmitentes, erroDoFornecedorNovo, filtrarEmitentes, formatarCnpjOuCpf, fornecedorNovoDaNota, impedimentoDeLigar, ligaveisPeloCnpj, linhasDaConfirmacao, resumoDosEmitentes, sugestoesParaEmitente,
  FILTRO_VAZIO_DE_EMITENTES, type Escolha, type EmitenteAgrupado, type FiltroDeEmitentes, type FornecedorNovo, type NotaDoEmitente, type ParPeloCnpj, type SituacaoDoEmitente,
} from './FiscalEntradaFornecedor';
import type { UsuarioLogado } from './UsuarioLogado';
import type { Livre } from './LivreTipos';

const dataCurta = (iso: string | null | undefined) => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || ''); return m ? `${m[3]}/${m[2]}/${m[1]}` : (iso || '—'); };
const SELO_DA_SITUACAO: Record<SituacaoDoEmitente, { familia: 'ok' | 'atencao' | 'erro'; tom: TomVn; rotulo: string }> = {
  ligado: { familia: 'ok', tom: 'bom', rotulo: 'Ligado' }, parcial: { familia: 'atencao', tom: 'atencao', rotulo: 'Ligado em parte' }, sem_ligacao: { familia: 'erro', tom: 'ruim', rotulo: 'Sem cadastro ligado' },
};

// ═══ A janela de ligar ════════════════════════════════════════════════════════════════════════
type Escolhido = { tipo: 'existente'; id: string } | { tipo: 'novo' } | null;

function LigarFornecedorModal({ emitente, cadastros, chaveDeUmaNota, usuario, onClose, onFeito }: {
  emitente: EmitenteAgrupado; cadastros: FornecedorCompras[]; chaveDeUmaNota: string; usuario: UsuarioLogado; onClose: () => void; onFeito: (texto: string, tom: Tom) => void;
}) {
  const sugestoes = useMemo(() => sugestoesParaEmitente({ cnpj: emitente.cnpj, nome: emitente.nome }, cadastros), [emitente, cadastros]);
  const [escolha, setEscolha] = useState<Escolhido>(null);
  const [outroId, setOutroId] = useState<string | null>(null);
  const [novo, setNovo] = useState<FornecedorNovo | null>(null);
  const [avisoDoNovo, setAvisoDoNovo] = useState('');
  const [erro, setErro] = useState('');
  const [gravando, setGravando] = useState(false);

  // o cadastro novo só lê o XML (para o endereço) quando a pessoa escolhe criá-lo
  useEffect(() => {
    if (escolha?.tipo !== 'novo' || novo) return;
    let vivo = true;
    lerDadosDoEmitenteNoXml(chaveDeUmaNota).then(r => {
      if (!vivo) return;
      if (r.dados) setNovo(r.dados);
      else { setNovo(fornecedorNovoDaNota({ emitCnpj: emitente.cnpj, emitNome: emitente.nome, emitUf: emitente.uf })); setAvisoDoNovo(`Não foi possível ler o endereço no XML (${r.erro}). O cadastro nasce só com o nome e a UF; o resto se completa na aba Fornecedores do Compras.`); }
    });
    return () => { vivo = false; };
  }, [escolha, novo, chaveDeUmaNota, emitente]);

  const idsDasSugestoes = new Set(sugestoes.map(s => s.fornecedor.id));
  const opcoesDeOutro: OpcaoBusca[] = cadastros
    .filter(c => !idsDasSugestoes.has(c.id) && !impedimentoDeLigar(emitente.cnpj, c))
    .map(c => ({ valor: c.id, rotulo: c.nome, detalhe: c.razao_social && c.razao_social !== c.nome ? c.razao_social : (c.cnpj_cpf ? formatarCnpjOuCpf(c.cnpj_cpf) : 'sem CNPJ'), busca: [c.nome, c.razao_social] }));

  const escolhaCompleta = (): Escolha | null => {
    if (escolha?.tipo === 'existente') { const f = cadastros.find(c => c.id === escolha.id); return f ? { tipo: 'existente', fornecedor: f } : null; }
    if (escolha?.tipo === 'novo' && novo) return { tipo: 'novo', dados: novo };
    return null;
  };
  const pronto = escolhaCompleta();

  const ligar = async () => {
    if (!pronto || gravando) return;
    setErro('');
    if (pronto.tipo === 'novo') { const e = erroDoFornecedorNovo(pronto.dados, cadastros, emitente.cnpj); if (e) { setErro(e); return; } }
    const ok = await confirmar(`${linhasDaConfirmacao(emitente, pronto).join('\n\n')}\n\nConfirma?`);
    if (!ok) return;
    setGravando(true);
    const r = await ligarFornecedorDaNota(emitente.cnpj, pronto, usuario, pronto.tipo === 'existente' ? { cnpjDoCadastro: pronto.fornecedor.cnpj_cpf } : undefined);
    setGravando(false);
    if (!r.ok || !r.resultado) { setErro(r.erro); return; }
    const x = r.resultado;
    onFeito([`${x.ligadas} nota(s) de ${emitente.nome || formatarCnpjOuCpf(emitente.cnpj)} ligada(s) ao cadastro "${x.fornecedor_nome}".`, x.criado ? 'O cadastro novo foi criado.' : x.cnpj_gravado ? 'O CNPJ foi gravado no cadastro.' : '',
      x.ja_ligadas_a_outro ? `${x.ja_ligadas_a_outro} nota(s) deste CNPJ já estavam ligadas a outro cadastro e não foram mexidas.` : ''].filter(Boolean).join(' '), x.ja_ligadas_a_outro ? 'atencao' : 'ok');
  };

  return (
    <JanelaFis titulo={`Ligar o fornecedor ${emitente.nome || formatarCnpjOuCpf(emitente.cnpj)}`} onClose={onClose}
      rodape={<><Botao variante="primario" icone={mdiLinkVariant} disabled={!pronto || gravando} onClick={ligar}>{gravando ? 'Ligando…' : 'Ligar'}</Botao><Botao onClick={onClose}>Cancelar</Botao></>}>
      <dl className="acn-fcad-dados">
        <div><dt>Fornecedor na nota</dt><dd>{emitente.nome || '—'}{emitente.uf ? ` · ${emitente.uf}` : ''}</dd></div>
        <div><dt>CNPJ</dt><dd>{formatarCnpjOuCpf(emitente.cnpj)}</dd></div>
        <div><dt>Notas guardadas</dt><dd>{emitente.notas} ({emitente.notas - emitente.ligadas} sem cadastro ligado)</dd></div>
      </dl>
      <p className="acn-fcad-dica">Escolha o cadastro de fornecedor do Compras que é esta empresa. Se o cadastro ainda não tem CNPJ, o da nota é gravado nele. O sistema só sugere: nada é ligado sem o seu clique e a sua confirmação.</p>
      {erro && <Faixa tom="erro">{erro}</Faixa>}

      <h3 className="acn-fcad-secao-tit">{sugestoes.length ? 'Cadastros que parecem ser esta empresa' : 'Nenhum cadastro parecido'}</h3>
      {!sugestoes.length && <p className="acn-fcad-dica">Nenhum cadastro tem este CNPJ nem um nome parecido com "{emitente.nome}". Procure abaixo pelo nome ou crie um cadastro novo.</p>}
      <ul className="acn-fent-sugs">
        {sugestoes.map(s => {
          const marcado = escolha?.tipo === 'existente' && escolha.id === s.fornecedor.id;
          return (
            <li key={s.fornecedor.id}>
              <button type="button" className="acn-fent-sug" aria-pressed={marcado} disabled={!!s.impedimento} onClick={() => { setEscolha({ tipo: 'existente', id: s.fornecedor.id }); setOutroId(null); }}>
                <span className="acn-fent-sug-nome">{s.fornecedor.nome}</span>
                {s.fornecedor.razao_social && s.fornecedor.razao_social !== s.fornecedor.nome && <span className="acn-fraco">{s.fornecedor.razao_social}</span>}
                <span className="acn-fent-sug-info">
                  {s.motivo === 'cnpj' ? <Selo familia="ok" ponto={false}>Já tem este CNPJ</Selo> : <Selo familia="info" ponto={false}>Nome parecido ({Math.round(s.pontos * 100)}%)</Selo>}
                  <span>{s.fornecedor.cnpj_cpf ? `CNPJ ${formatarCnpjOuCpf(s.fornecedor.cnpj_cpf)}` : 'sem CNPJ no cadastro'}</span>
                  {s.impedimento && <span className="acn-fcad-achado-b">Não dá para ligar: {s.impedimento}.</span>}
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      <h3 className="acn-fcad-secao-tit">Outro cadastro</h3>
      <SelectBusca opcoes={opcoesDeOutro} valor={escolha?.tipo === 'existente' && outroId === escolha.id ? outroId : null} placeholder="Procurar um cadastro pelo nome…" vazio="— escolher —"
        onChange={v => { if (v) { setOutroId(v); setEscolha({ tipo: 'existente', id: v }); } }} />
      <p className="acn-fcad-dica">A lista mostra só cadastros ativos que podem receber este CNPJ (sem CNPJ gravado, ou já com este).</p>

      <h3 className="acn-fcad-secao-tit">Nenhum serve</h3>
      <div>
        <Botao icone={mdiPlusCircleOutline} variante={escolha?.tipo === 'novo' ? 'primario' : 'secundario'} onClick={() => { setEscolha({ tipo: 'novo' }); setOutroId(null); }}>Criar um cadastro novo com os dados da nota</Botao>
      </div>
      {escolha?.tipo === 'novo' && (
        <div className="acn-fent-novo">
          {!novo ? <span className="acn-fcad-dica">Lendo os dados da nota…</span> : (
            <>
              {avisoDoNovo && <Faixa tom="atencao">{avisoDoNovo}</Faixa>}
              <label className="acn-fcad-campo"><span>Nome de trabalho do fornecedor</span>
                <input className="acn-input" value={novo.nome} onChange={e => setNovo({ ...novo, nome: e.target.value })} aria-label="Nome do fornecedor novo" maxLength={200} />
              </label>
              <dl className="acn-fcad-dados">
                <div><dt>Razão social</dt><dd>{novo.razao_social || '—'}</dd></div>
                <div><dt>CNPJ</dt><dd>{formatarCnpjOuCpf(emitente.cnpj)}</dd></div>
                <div><dt>Endereço</dt><dd>{[novo.logradouro, novo.numero, novo.complemento, novo.bairro].filter(Boolean).join(', ') || '—'}</dd></div>
                <div><dt>Cidade</dt><dd>{[novo.cidade, novo.uf].filter(Boolean).join(' / ') || '—'}{novo.cep ? ` · CEP ${novo.cep}` : ''}</dd></div>
                <div><dt>Telefone</dt><dd>{novo.telefone || '—'}</dd></div>
              </dl>
              <p className="acn-fcad-dica">Os outros dados (contato, e-mail, condição de pagamento, categorias) se completam depois, na aba Fornecedores do Compras.</p>
            </>
          )}
        </div>
      )}
      {pronto && <p className="acn-fent-confirma">{linhasDaConfirmacao(emitente, pronto).map((l, i) => <span key={i}>{l}</span>)}</p>}
    </JanelaFis>
  );
}

// ═══ Ligar de uma vez os de CNPJ igual ═══════════════════════════════════════════════════════
// A pessoa vê a lista (o nome na nota e o nome no cadastro, lado a lado), pode desmarcar o que estranhar e confirma uma vez só. A gravação é a mesma de um a um, um CNPJ de cada vez:
// o que falhar não desfaz o que já entrou, e três falhas seguidas param tudo (sem rede ou sem permissão não adianta insistir 80 vezes).
function LigarEmLoteModal({ pares, usuario, onClose, onFeito }: {
  pares: ParPeloCnpj[]; usuario: UsuarioLogado; onClose: () => void; onFeito: (texto: string, tom: Tom) => void;
}) {
  const [desmarcados, setDesmarcados] = useState<Set<string>>(new Set());
  const [andamento, setAndamento] = useState<{ feitos: number; total: number } | null>(null);
  const marcados = pares.filter(p => !desmarcados.has(p.emitente.cnpj));
  const alternar = (cnpj: string) => setDesmarcados(s => { const n = new Set(s); if (n.has(cnpj)) n.delete(cnpj); else n.add(cnpj); return n; });

  const ligar = async () => {
    if (!marcados.length || andamento) return;
    setAndamento({ feitos: 0, total: marcados.length });
    let ligados = 0, notas = 0, seguidas = 0, ultimoErro = '';
    const falharam: string[] = [];
    for (let i = 0; i < marcados.length && seguidas < 3; i++) {
      const p = marcados[i];
      const r = await ligarFornecedorDaNota(p.emitente.cnpj, { tipo: 'existente', fornecedor: p.fornecedor }, usuario, { cnpjDoCadastro: p.fornecedor.cnpj_cpf });
      if (r.ok && r.resultado) { ligados++; notas += r.resultado.ligadas; seguidas = 0; }
      else { seguidas++; ultimoErro = r.erro; falharam.push(p.emitente.nome || formatarCnpjOuCpf(p.emitente.cnpj)); }
      setAndamento({ feitos: i + 1, total: marcados.length });
    }
    const naoTentados = marcados.length - ligados - falharam.length;
    onFeito([`${ligados} fornecedor(es) ligado(s), com ${notas} nota(s).`,
      falharam.length ? `Falha em ${falharam.length}: ${falharam.slice(0, 5).join(', ')}${falharam.length > 5 ? '…' : ''} (${ultimoErro})` : '',
      naoTentados ? `${naoTentados} não foram tentados.` : ''].filter(Boolean).join(' '), falharam.length ? 'erro' : 'ok');
  };

  return (
    <JanelaFis titulo="Ligar os fornecedores de CNPJ igual" onClose={() => { if (!andamento) onClose(); }}
      rodape={<><Botao variante="primario" icone={mdiLinkVariant} disabled={!marcados.length || !!andamento} onClick={ligar}>{andamento ? `Ligando ${andamento.feitos} de ${andamento.total}…` : marcados.length === 1 ? 'Ligar 1 marcado' : `Ligar os ${marcados.length} marcados`}</Botao><Botao disabled={!!andamento} onClick={onClose}>Cancelar</Botao></>}>
      <p className="acn-fcad-dica">Cada fornecedor abaixo tem, no cadastro do Compras, <strong>o mesmo CNPJ das notas</strong>. Confira os nomes e desmarque o que estranhar. Nada muda nos cadastros: só as notas passam a apontar para eles.</p>
      <div className="acn-rolagem">
        <table className="acn-tabela acn-densa">
          <thead><tr><th>Ligar</th><th>Fornecedor na nota</th><th>Cadastro do Compras</th><th>Notas</th></tr></thead>
          <tbody>
            {pares.map(p => (
              <tr key={p.emitente.cnpj}>
                <td><input type="checkbox" checked={!desmarcados.has(p.emitente.cnpj)} disabled={!!andamento} onChange={() => alternar(p.emitente.cnpj)} aria-label={`Ligar ${p.emitente.nome}`} /></td>
                <td>{p.emitente.nome || '—'}<div className="acn-fraco acn-fcad-num">{formatarCnpjOuCpf(p.emitente.cnpj)}</div></td>
                <td>{p.fornecedor.nome}{p.fornecedor.razao_social && p.fornecedor.razao_social !== p.fornecedor.nome && <div className="acn-fraco">{p.fornecedor.razao_social}</div>}</td>
                <td className="acn-fcad-num">{p.emitente.notas - p.emitente.ligadas}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </JanelaFis>
  );
}

// ═══ A visão ═════════════════════════════════════════════════════════════════════════════════
export function FornecedoresDasNotas({ moldura, currentUser, notas, cadastros, erroCadastros, carregando, onMudou }: {
  moldura: MolduraFis; currentUser: UsuarioLogado; notas: Livre[]; cadastros: FornecedorCompras[]; erroCadastros: string | null; carregando: boolean; onMudou: () => void | Promise<void>;
}) {
  const podeLigar = podeLigarFornecedorDaNota(currentUser);
  const [filtro, setFiltro] = useState<FiltroDeEmitentes>(FILTRO_VAZIO_DE_EMITENTES);
  const [ligando, setLigando] = useState<EmitenteAgrupado | null>(null);
  const [resultado, setResultado] = useState<{ tom: Tom; texto: string } | null>(null);
  const [ocupado, setOcupado] = useState('');
  const [emLote, setEmLote] = useState<ParPeloCnpj[] | null>(null);
  const [escolhido, setEscolhido] = useState<string | null>(null);

  const nomeDe = useMemo(() => new Map(cadastros.map(c => [c.id, c.nome])), [cadastros]);
  const grupos = useMemo(() => agruparEmitentes(notas as unknown as NotaDoEmitente[]), [notas]);
  const filtrados = useMemo(() => filtrarEmitentes(grupos, filtro, id => nomeDe.get(id) || ''), [grupos, filtro, nomeDe]);
  const resumo = useMemo(() => resumoDosEmitentes(grupos, cadastros), [grupos, cadastros]);
  const peloCnpj = useMemo(() => ligaveisPeloCnpj(grupos, cadastros), [grupos, cadastros]);
  const sugestaoPorCnpj = useMemo(() => {
    const m = new Map<string, ReturnType<typeof sugestoesParaEmitente>>();
    for (const g of grupos) if (g.situacao !== 'ligado') m.set(g.cnpj, sugestoesParaEmitente({ cnpj: g.cnpj, nome: g.nome }, cadastros, { limite: 3 }));
    return m;
  }, [grupos, cadastros]);
  const chaveDeUmaNota = (cnpj: string) => String((notas.filter(n => n.emitente_cnpj === cnpj).sort((a, b) => String(b.emissao_dia || '').localeCompare(String(a.emissao_dia || '')))[0] || {}).chave || '');

  const desligar = async (e: EmitenteAgrupado) => {
    if (ocupado) return;
    const ok = await confirmar(`Desligar as ${e.ligadas} nota(s) de ${e.nome || formatarCnpjOuCpf(e.cnpj)} do cadastro de fornecedor?\n\nO CNPJ que já foi gravado no cadastro não é apagado: se ele estiver errado, corrija na aba Fornecedores do Compras.`);
    if (!ok) return;
    setOcupado(e.cnpj); setResultado(null);
    const r = await desligarFornecedorDaNota(e.cnpj, currentUser);
    setOcupado('');
    setResultado(r.ok ? { tom: 'ok', texto: `${r.desligadas} nota(s) de ${e.nome || formatarCnpjOuCpf(e.cnpj)} desligada(s) do cadastro.` } : { tom: 'erro', texto: `Não foi possível desligar: ${r.erro}` });
    if (r.ok) await onMudou();
  };

  const { ver, troca, visoes, embutida } = moldura;
  const naLista = ver === 'lista';
  const cadastroDe = (g: EmitenteAgrupado) => {
    const sug = sugestaoPorCnpj.get(g.cnpj) || [], comEsteCnpj = sug.find(s => s.motivo === 'cnpj');
    return (<>
      {g.fornecedorIds.length ? (
        <div className="acn-fent-cadastro">{g.fornecedorIds.map(id => <span key={id}>{nomeDe.get(id) || (erroCadastros ? '—' : 'cadastro que não existe mais')}</span>)}</div>
      ) : erroCadastros ? <span className="acn-fraco">—</span> : comEsteCnpj ? (
        <div className="acn-fent-cadastro"><Selo familia="ok" ponto={false}>Já tem este CNPJ</Selo><span>{comEsteCnpj.fornecedor.nome}</span></div>
      ) : sug.length ? <span className="acn-fraco">{sug.length} cadastro(s) de nome parecido</span> : <span className="acn-fraco">nenhum parecido</span>}
      {g.situacao === 'parcial' && <div className="acn-fraco">{g.ligadas} de {g.notas} notas ligadas</div>}
    </>);
  };
  const acoesDe = (g: EmitenteAgrupado, pequeno: boolean) => (<>
    {podeLigar && !erroCadastros && g.situacao !== 'ligado' && <Botao pequeno={pequeno} variante={pequeno ? 'secundario' : 'primario'} icone={mdiLinkVariant} onClick={() => { setResultado(null); setLigando(g); }}>Ligar…</Botao>}
    {podeLigar && g.ligadas > 0 && <Botao pequeno={pequeno} variante={pequeno ? 'discreto' : 'secundario'} icone={mdiLinkVariantOff} disabled={ocupado === g.cnpj} onClick={() => desligar(g)}>{ocupado === g.cnpj ? 'Desligando…' : 'Desligar'}</Botao>}
  </>);
  const vazia = carregando ? 'Carregando…' : grupos.length ? 'Nenhum fornecedor com esse filtro.' : 'Nenhuma nota guardada ainda: os fornecedores aparecem aqui depois de guardar os XMLs.';
  const ajuda = <p className="acn-ajuda">Cada fornecedor que aparece nas notas guardadas, com o <strong>cadastro de fornecedor do Compras</strong> a que ele está ligado. {podeLigar
    ? <>A ligação é <strong>sempre com a sua confirmação</strong>: o sistema sugere o cadastro, mas nunca liga sozinho. Os de CNPJ igual podem ser confirmados de uma vez; os outros, um a um. As notas novas de um fornecedor que você já ligou entram ligadas.</>
    : <>Você pode consultar. Ligar o fornecedor ao cadastro é de quem tem a aba Fiscal, Financeiro ou Compras.</>}</p>;
  const numeros = <DadosVn dados={[
    { rotulo: 'Fornecedores nas notas', valor: <>{carregando && !notas.length ? '…' : resumo.emitentes}<small>pelo CNPJ da nota</small></> },
    { rotulo: 'Sem cadastro ligado', tom: resumo.semLigacao + resumo.parciais ? 'ruim' : undefined, valor: <>{resumo.semLigacao + resumo.parciais}<small>{resumo.parciais ? `${resumo.parciais} ligado(s) só em parte` : 'ainda pedem a sua confirmação'}</small></> },
    { rotulo: 'Ligados', valor: <>{resumo.ligados}<small>notas novas deles entram ligadas</small></> },
    { rotulo: 'Cadastros sem CNPJ', valor: <>{erroCadastros ? '—' : resumo.cadastrosSemCnpj}<small>{erroCadastros ? 'cadastros não lidos' : `de ${resumo.totalDeCadastros} · a entrada já deu o CNPJ de ${resumo.cadastrosResolvidos}`}</small></> },
  ]} />;

  return (
    <AbaFis className="acn-fis-entrada" visoes={visoes} embutida={embutida} rola={!naLista} aberta={!!escolhido}
      barra={(
        <BarraVn direita={<>
          {podeLigar && !erroCadastros && peloCnpj.length > 0 && (
            <Botao pequeno variante="primario" icone={mdiLinkVariant} onClick={() => { setResultado(null); setEmLote(peloCnpj); }}>{peloCnpj.length === 1 ? 'Ligar o de CNPJ igual…' : `Ligar os ${peloCnpj.length} de CNPJ igual…`}</Botao>
          )}
          {!embutida && troca}
        </>}>
          <BuscaVn valor={filtro.busca} onChange={v => setFiltro(f => ({ ...f, busca: v }))} aria-label="Buscar fornecedor" dica="Nome, CNPJ ou cadastro…" />
          <Chips rotulo="Situação do fornecedor" ativo={filtro.situacao} onChange={v => setFiltro(f => ({ ...f, situacao: v as FiltroDeEmitentes['situacao'] }))} itens={[
            { id: 'todos', rotulo: 'Todos' }, { id: 'sem_ligacao', rotulo: 'Sem ligação' }, { id: 'parcial', rotulo: 'Em parte' }, { id: 'ligado', rotulo: 'Ligados' },
          ]} />
          {naLista && <p className="acn-fis-resumo">{resumo.emitentes} fornecedores · {resumo.semLigacao + resumo.parciais} sem cadastro ligado · {resumo.ligados} ligados</p>}
        </BarraVn>
      )}
      faixas={<>
        {moldura.avisos}
        {erroCadastros && <Faixa tom="erro">Não foi possível ler os cadastros de fornecedor ({erroCadastros}). Sem eles as ligações aparecem em branco e não é possível ligar agora.</Faixa>}
        {resultado && <Faixa tom={resultado.tom}>{resultado.texto}</Faixa>}
      </>}>
      {naLista ? (
        <ListaDetalhe<EmitenteAgrupado> itens={filtrados} avisoFora={moldura.avisos ? null : undefined} chave={g => g.cnpj} escolhido={escolhido} onEscolher={setEscolhido} rotulo="lista de fornecedores"
          linha={g => <ItemVn codigo={formatarCnpjOuCpf(g.cnpj)} selo={<SeloVn tom={SELO_DA_SITUACAO[g.situacao].tom}>{SELO_DA_SITUACAO[g.situacao].rotulo}</SeloVn>} titulo={g.nome || '—'}
            sub={[`${g.notas} nota(s)`, `última em ${dataCurta(g.ultimaEmissao)}`, g.fornecedorIds.map(id => nomeDe.get(id)).filter(Boolean).join(', ')].filter(Boolean).join(' · ')} />}
          detalhe={visto => { const g = grupos.find(x => x.cnpj === visto.cnpj) ?? visto; return (<>
            <TituloVn selos={<SeloVn tom={SELO_DA_SITUACAO[g.situacao].tom}>{SELO_DA_SITUACAO[g.situacao].rotulo}</SeloVn>} sub={`${formatarCnpjOuCpf(g.cnpj)}${g.uf ? ` · ${g.uf}` : ''}`}>{g.nome || '—'}</TituloVn>
            <DadosVn dados={[{ rotulo: 'Notas guardadas', valor: g.notas }, { rotulo: 'Sem cadastro ligado', valor: g.notas - g.ligadas }, { rotulo: 'Última emissão', valor: dataCurta(g.ultimaEmissao) }]} />
            <ParteVn titulo="Cadastro do Compras"><div className="acn-pcp-caixa">{cadastroDe(g)}</div></ParteVn>
            <AcoesVn>{acoesDe(g, false)}</AcoesVn>
          </>); }}
          aviso={!filtrados.length && <div className="acn-empty">{vazia}</div>}
          semEscolha={<div className="acn-pcp-inicio">{ajuda}{numeros}</div>}
          ferramentas={<SobreFis>{ajuda}{numeros}</SobreFis>} />
      ) : (<>
        {ajuda}{numeros}
        <div className="acn-rolagem">
          <table className="acn-tabela acn-densa">
            <thead><tr><th>Fornecedor na nota</th><th>Notas</th><th>Última emissão</th><th>Cadastro do Compras</th><th>Situação</th><th>Ações</th></tr></thead>
            <tbody>
              {filtrados.map(g => (
                <tr key={g.cnpj}>
                  <td>{g.nome || '—'}<div className="acn-fraco acn-fcad-num">{formatarCnpjOuCpf(g.cnpj)}{g.uf ? ` · ${g.uf}` : ''}</div></td>
                  <td className="acn-fcad-num">{g.notas}</td>
                  <td className="acn-fcad-num">{dataCurta(g.ultimaEmissao)}</td>
                  <td>{cadastroDe(g)}</td>
                  <td><Selo familia={SELO_DA_SITUACAO[g.situacao].familia} ponto={false}>{SELO_DA_SITUACAO[g.situacao].rotulo}</Selo></td>
                  <td>{acoesDe(g, true)}</td>
                </tr>
              ))}
              {!filtrados.length && !carregando && <tr><td colSpan={6} className="acn-centro acn-fraco">{vazia}</td></tr>}
            </tbody>
          </table>
        </div>
      </>)}

      {emLote && <LigarEmLoteModal pares={emLote} usuario={currentUser} onClose={() => setEmLote(null)}
        onFeito={(texto, tom) => { setEmLote(null); setResultado({ tom, texto }); void onMudou(); }} />}
      {ligando && <LigarFornecedorModal emitente={ligando} cadastros={cadastros} chaveDeUmaNota={chaveDeUmaNota(ligando.cnpj)} usuario={currentUser} onClose={() => setLigando(null)}
        onFeito={(texto, tom) => { setLigando(null); setResultado({ tom, texto }); void onMudou(); }} />}
    </AbaFis>
  );
}
