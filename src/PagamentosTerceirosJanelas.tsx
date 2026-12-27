// Pagamentos de terceiros no Financeiro (02/12/2026): a ficha do pedido (tudo o que o Financeiro precisa para pagar, num lugar só), a janela dela e a janela do passo que pede um dado
// (P4, 11/12/2026: a empresa que paga, ao aceitar; o motivo de devolver ou de reabrir). Programar e pagar saíram daqui: é nas Contas a pagar, no título que nasce ao aceitar.
// Quem grava é a tela de fora (`PagamentosTerceirosTab.tsx`), que conhece o quadro: aqui só se pede e se confere.
// Visual novo (etapa 20, 26/12/2026): a mesma ficha aparece na janela (Quadro) e ao lado da Lista.
import React, { useEffect, useRef, useState } from 'react';
import { mdiContentCopy, mdiFileDocumentOutline, mdiOpenInNew, mdiPaperclip } from '@mdi/js';
import Icone from './Icone';
import { Botao, Faixa, Selo } from './Interface';
import { CartaoVn, DadosVn, SeloVn } from './VisualNovo';
import { JanelaVn } from './VisualNovoJanela';
import type { TomVn } from './VisualNovoRegras';
import { LinkDeArquivo, GrupoDeArquivos } from './ArquivoPrivadoTela';
import { copiarTexto } from './CopiarTexto';
import { mostrarAviso } from './Feedback';
import { reaisDoServico } from './TerceirosFluxo';
import { TIPOS_DE_CUSTO, FORMAS_DE_PAGAMENTO } from './PagamentoDeTerceiro';
import { anexarAoPagamento, lerAnexosDoPagamento, erroDosArquivos, LIMITE_DE_ARQUIVOS, LIMITE_DO_ARQUIVO_MB } from './PagamentosTerceirosDados';
import type { TipoDeAnexo } from './PagamentosTerceirosDados';
import {
  FRASE_DA_SITUACAO, dataBR, destinosDe, erroDoPasso, dadosParaOBanco, passoAte, ligacoesDoPedido, resumoDosServicos, selosDoCartao, situacaoDe, situacaoDoVencimento, temArquivoDaNota,
  temTitulo, vencimentoDoTitulo, FRASE_ANDA_NAS_CONTAS, ROTULO_DO_ANEXO,
} from './PagamentosTerceiros';
import { abrirTituloNasContas } from './ContasAPagarEndereco';
import { podeVerContasAPagar } from './utils/permissoes';
import type { AnexoDePagamento, DadosDoPasso, Pagamento, PedidoDoPasso, SituacaoDoCartao } from './PagamentosTerceiros';
import type { UsuarioLogado } from './UsuarioLogado';
import { codigoDaEmpresa, rotuloDaEmpresa } from './Empresas';
import { EscolhaDeEmpresa } from './EscolhaDeEmpresa';
import { passoPedeEmpresa } from './PagamentosTerceiros';

const ROTULO_DO_TIPO = Object.fromEntries(TIPOS_DE_CUSTO.map(t => [t.id, t.rotulo]));
const ROTULO_DA_FORMA = Object.fromEntries(FORMAS_DE_PAGAMENTO.map(t => [t.id, t.rotulo]));

const TOM_DA_SITUACAO: Record<SituacaoDoCartao, TomVn> = { solicitado: 'neutro', em_analise: 'info', aceito: 'info', programado: 'info', pago: 'bom', devolvido: 'neutro', cancelado: 'neutro' };

// ═══ O PASSO QUE PEDE UM DADO ═══
const TITULO_DO_PASSO: Record<Exclude<PedidoDoPasso, 'nada'>, string> = { aceitar: 'Aceitar: vira título nas Contas a pagar', devolver: 'Devolver a quem pediu', reabrir: 'Reabrir o pagamento' };

export function ModalDoPasso({ pagamento, pede, para, hoje, onClose, aoConfirmar }: {
  pagamento: Pagamento; pede: Exclude<PedidoDoPasso, 'nada'>; para: SituacaoDoCartao; hoje: string; onClose: () => void;
  aoConfirmar: (dados: Record<string, string>) => Promise<string | null>;   // devolve a frase do erro, ou null quando gravou (a tela de fora fecha a janela)
}) {
  const [d, setD] = useState<DadosDoPasso>({ motivo: '', empresa: codigoDaEmpresa(pagamento.empresa) });
  const venc = vencimentoDoTitulo(pagamento, hoje);
  const [erro, setErro] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const titulo = `${TITULO_DO_PASSO[pede]} · ${pagamento.numero}`;

  const confirmar = async () => {
    if (ocupado) return;
    const e = erroDoPasso(pede, d);
    if (e) { setErro(e); return; }
    setErro(''); setOcupado(true);
    const falha = await aoConfirmar(dadosParaOBanco(pede, d));
    setOcupado(false);
    if (falha) setErro(falha);
  };

  return (
    <JanelaVn tamanho="pequena" className="acn-pgt-jan-passo" nome={titulo} titulo={titulo} onFechar={() => { if (!ocupado) onClose(); }}
      sub={<>{pagamento.favorecido} · de "{FRASE_DA_SITUACAO[situacaoDe(pagamento)]}" para "{FRASE_DA_SITUACAO[para]}"</>}
      rodape={<>
        <Botao variante={pede === 'devolver' ? 'perigo' : 'primario'} disabled={ocupado} onClick={confirmar}>{ocupado ? 'Gravando…' : pede === 'aceitar' ? 'Aceitar e criar o título' : pede === 'devolver' ? 'Devolver' : 'Reabrir'}</Botao>
        <Botao variante="secundario" onClick={onClose} disabled={ocupado}>Cancelar</Botao>
      </>}>
      <div className="acn-fin-corpo">
        {pede === 'aceitar' && (
          <p className="acn-pgv-texto" data-aceitar="1">Ao aceitar, nasce o título nas <strong>Contas a pagar</strong> com o valor do pedido e vencimento <strong>{dataBR(venc.dia)}</strong>{venc.aConfirmar ? ' ("a confirmar": o pedido não traz um vencimento que valha)' : ''}. Programar, aprovar pela alçada e pagar (com o comprovante) é lá; este cartão acompanha sozinho.</p>
        )}
        {passoPedeEmpresa(pede) && (
          <EscolhaDeEmpresa rotulo="Empresa que paga *" valor={d.empresa ?? null} onChange={v => setD(a => ({ ...a, empresa: v }))} desabilitado={ocupado}
            ajuda="O CNPJ de quem sai o dinheiro: é para ele que o prestador emite a nota. O título nasce nesta empresa." />
        )}
        {(pede === 'devolver' || pede === 'reabrir') && (
          <div className="form-group"><label className="acn-label" htmlFor="pgt-motivo">{pede === 'devolver' ? 'Motivo da devolução *' : 'Motivo de reabrir *'}</label>
            <textarea id="pgt-motivo" className="acn-input" rows={3} value={d.motivo || ''} onChange={e => setD(a => ({ ...a, motivo: e.target.value }))} autoFocus
              placeholder={pede === 'devolver' ? 'Ex.: falta a nota fiscal; o CNPJ da nota não é o do prestador…' : 'Ex.: pagamento feito em duplicidade…'} />
            <p className="acn-ajuda">{pede === 'devolver' ? `Quem pediu lê este motivo no histórico do serviço, corrige e pede de novo (nasce outro cartão).${temTitulo(pagamento) ? ` O título ${pagamento.titulo_numero || ''} das Contas a pagar é cancelado junto.` : ''}` : 'O pagamento volta para "Em análise" e o serviço deixa de aparecer como pago.'}</p>
          </div>
        )}
        {erro && <Faixa tom="erro">{erro}</Faixa>}
      </div>
    </JanelaVn>
  );
}

// ═══ A FICHA DO PEDIDO ═══
/** O botão que abre a escolha de arquivos: é botão de verdade, para o Tab e o leitor de tela o alcançarem. */
export function BotaoDeAnexar({ rotulo, ocupado, textoOcupado, aoEscolher }: { rotulo: string; ocupado: boolean; textoOcupado: string; aoEscolher: (arquivos: File[]) => void }) {
  const campo = useRef<HTMLInputElement>(null);
  return (<span>
    <input ref={campo} type="file" multiple hidden disabled={ocupado} aria-label={rotulo} onChange={e => { const novos = Array.from(e.target.files || []); e.target.value = ''; aoEscolher(novos); }} />
    <Botao pequeno variante="secundario" icone={mdiPaperclip} disabled={ocupado} onClick={() => campo.current?.click()}>{ocupado ? textoOcupado : rotulo}</Botao>
  </span>);
}

function Linha({ rotulo, children }: { rotulo: string; children: React.ReactNode }) {
  return <div className="acn-pgt-linha"><dt>{rotulo}</dt><dd>{children}</dd></div>;
}

/** A situação e os alertas do pedido, ao lado do nome. */
export function SelosDoPagamento({ pagamento, anexos, hoje, anexosLidos }: { pagamento: Pagamento; anexos: AnexoDePagamento[]; hoje: string; anexosLidos: boolean }) {
  const situacao = situacaoDe(pagamento);
  return (<>
    <SeloVn tom={TOM_DA_SITUACAO[situacao]}>{FRASE_DA_SITUACAO[situacao]}</SeloVn>
    {selosDoCartao(pagamento, anexos, hoje, anexosLidos).map((s, i) => <Selo key={i} familia={s.familia} title={s.dica}>{s.texto}</Selo>)}
  </>);
}

/** Os passos do pedido: o que o Financeiro mais faz vem primeiro, e o que devolve ou cancela por último. */
export function PassosDoPagamento({ pagamento, aoMover, aoCancelar, fechar, gravando }: { pagamento: Pagamento; aoMover: (para: SituacaoDoCartao) => void; aoCancelar: () => void; fechar?: React.ReactNode; gravando?: boolean }) {
  const situacao = situacaoDe(pagamento);
  const comTitulo = temTitulo(pagamento);
  const destinos = destinosDe(situacao, comTitulo).filter(d => passoAte(situacao, d, comTitulo).pode);
  const rotulo = (d: SituacaoDoCartao): string => situacao === 'pago' ? 'Reabrir o pagamento' : d === 'em_analise' ? 'Levar para Em análise' : d === 'solicitado' ? 'Voltar para Solicitado' : d === 'aceito' ? 'Aceitar (vira título)' : 'Devolver';
  const peso = (d: SituacaoDoCartao) => (d === 'aceito' ? 0 : d === 'devolvido' ? 2 : 1);
  return (<>
    {[...destinos].sort((a, b) => peso(a) - peso(b)).map(d => (
      <Botao key={d} variante={d === 'devolvido' ? 'perigo-sec' : d === 'aceito' ? 'primario' : 'secundario'} disabled={gravando} onClick={() => aoMover(d)}>{rotulo(d)}</Botao>
    ))}
    {situacao === 'solicitado' && <Botao variante="discreto" disabled={gravando} onClick={aoCancelar}>Cancelar o pedido</Botao>}
    {fechar}
  </>);
}

export function FichaDoPagamento({ pagamento, anexosDaTela, hoje, verValor, currentUser, aoAnexou, passos }: {
  pagamento: Pagamento; anexosDaTela: AnexoDePagamento[]; hoje: string; verValor: boolean; currentUser: UsuarioLogado; aoAnexou: () => void;
  /** os botões dos passos, quando a ficha está ao lado da Lista (na janela eles moram no rodapé) */
  passos?: React.ReactNode;
}) {
  const [anexos, setAnexos] = useState<AnexoDePagamento[]>(anexosDaTela);
  const [erroAnexos, setErroAnexos] = useState<string | null>(null);
  const [subindo, setSubindo] = useState(false);
  const p = pagamento;
  const situacao = situacaoDe(p);

  // lê os arquivos na hora de abrir (a lista da tela pode ter minutos de idade); se não conseguir, fica com a da tela e diz
  const reler = async () => {
    const r = await lerAnexosDoPagamento(p.id);
    if (r.erro) setErroAnexos(r.erro); else { setErroAnexos(null); setAnexos(r.anexos); }
  };
  useEffect(() => { void reler(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [p.id]);
  // ao lado da Lista a ficha fica aberta por muito tempo: arquivo que outra pessoa anexou entra com a releitura da tela
  const daTela = anexosDaTela.map(a => a.id).join(',');
  const primeira = useRef(true);
  useEffect(() => { if (primeira.current) { primeira.current = false; return; } setAnexos(anexosDaTela); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [daTela]);

  const anexar = async (tipo: TipoDeAnexo, lista: File[]) => {
    if (!lista.length || subindo) return;
    const e = erroDosArquivos(lista, anexos.length);
    if (e) { mostrarAviso(e, 'atencao'); return; }
    setSubindo(true);
    const r = await anexarAoPagamento(p.id, lista.map(arquivo => ({ arquivo, tipo })), currentUser?.nome);
    setSubindo(false);
    if (r.falhas.length) mostrarAviso(`Não foi possível anexar estes arquivos:\n\n${r.falhas.join('\n')}`, 'erro');
    else mostrarAviso(`${r.enviados.length === 1 ? 'Arquivo anexado' : 'Arquivos anexados'} ao pedido ${p.numero}.`, 'ok');
    await reler();
    aoAnexou();
  };

  const copiar = async (texto: string, oQue: string) => {
    const ok = await copiarTexto(texto);
    mostrarAviso(ok ? `${oQue} copiado.` : `Não foi possível copiar: selecione o texto e copie à mão.`, ok ? 'info' : 'atencao');
  };
  const servicos = resumoDosServicos(p);
  const ligacoes = ligacoesDoPedido(p);
  const comTitulo = temTitulo(p);
  const venc = situacaoDoVencimento(p, hoje);
  const veContas = podeVerContasAPagar(currentUser);
  const historico = Array.isArray(p.historico) ? (p.historico as { em?: string; por?: string; detalhe?: string }[]) : [];

  return (
    <div className="acn-fin-corpo acn-pgv-ficha" data-ficha-pagamento={p.id}>
      <div className="acn-pgv-selos"><SelosDoPagamento pagamento={p} anexos={anexos} hoje={hoje} anexosLidos={!erroAnexos || anexosDaTela.length > 0} /></div>
      {comTitulo && situacao !== 'devolvido' && (
        <Faixa tom="info" acao={veContas && p.titulo_numero ? <Botao pequeno icone={mdiOpenInNew} onClick={() => abrirTituloNasContas(p.titulo_numero!)}>Abrir o título {p.titulo_numero}</Botao> : undefined}>
          {FRASE_ANDA_NAS_CONTAS}{p.titulo_numero ? ` Título ${p.titulo_numero}.` : ''}
        </Faixa>
      )}
      {situacao === 'devolvido' && p.motivo_retorno && <Faixa tom="erro">Devolvido. Motivo: {p.motivo_retorno}. Quem pediu corrige e pede de novo; nasce outro cartão.</Faixa>}
      {situacao === 'cancelado' && p.motivo_retorno && <Faixa tom="atencao">Cancelado por quem pediu. Motivo: {p.motivo_retorno}.</Faixa>}
      {passos}

      <DadosVn dados={[
        ...(verValor ? [{ rotulo: 'Valor', valor: <>{reaisDoServico(p.valor)} <Botao pequeno variante="discreto" icone={mdiContentCopy} aria-label="Copiar o valor" onClick={() => void copiar(Number(p.valor).toFixed(2).replace('.', ','), 'Valor')} /></> }] : []),
        { rotulo: 'Vencimento', valor: dataBR(p.vencimento), tom: venc ? (venc.familia === 'erro' ? 'ruim' : 'atencao') : undefined },
        ...(p.programado_para ? [{ rotulo: 'Programado para', valor: dataBR(p.programado_para) }] : []),
        ...(p.pago_em ? [{ rotulo: 'Pago em', valor: <>{dataBR(p.pago_em)}{p.pago_por ? <small>{p.pago_por}</small> : null}</> }] : []),
      ]} />
      <CartaoVn titulo="Para pagar">
        <dl className="acn-pgt-dados">
          <Linha rotulo="Favorecido">{p.favorecido}</Linha>
          <Linha rotulo="CNPJ ou CPF">{p.documento ? <>{p.documento} <Botao pequeno variante="discreto" icone={mdiContentCopy} aria-label="Copiar o documento" onClick={() => void copiar(p.documento || '', 'Documento')} /></> : <span className="acn-fraco">Não informado</span>}</Linha>
          <Linha rotulo="Quem paga">{codigoDaEmpresa(p.empresa) ? rotuloDaEmpresa(p.empresa) : <span className="acn-fraco">Ainda não informado (pedido ao aceitar)</span>}</Linha>
          <Linha rotulo="Forma">{ROTULO_DA_FORMA[p.forma] || p.forma}</Linha>
          <Linha rotulo="Tipo de custo">{ROTULO_DO_TIPO[p.tipo] || p.tipo}</Linha>
          <Linha rotulo="Dados para pagar">{p.dados_pagamento ? <>{p.dados_pagamento} <Botao pequeno variante="discreto" icone={mdiContentCopy} aria-label="Copiar os dados para pagar" onClick={() => void copiar(p.dados_pagamento || '', 'Dado para pagar')} /></> : <span className="acn-fraco">Não informados</span>}</Linha>
          <Linha rotulo="Nota fiscal">{p.nota_fiscal ? `Nº ${p.nota_fiscal}` : <span className="acn-fraco">Número não informado</span>}</Linha>
          <Linha rotulo="Quem pediu">{p.solicitante_nome || '—'} · {dataBR(p.criado_em)}</Linha>
          {p.observacao && <Linha rotulo="Observações">{p.observacao}</Linha>}
        </dl>
      </CartaoVn>

      <CartaoVn titulo={<>Serviços ({servicos.length}){ligacoes.length ? ` · ${ligacoes.join(', ')}` : ''}</>}>
        <ul className="acn-pgv-lista">
          {servicos.map(s => (
            <li key={s.id}><span><strong>{s.ligacao_rotulo ? `${String(s.ligacao_tipo || '').toUpperCase()} ${s.ligacao_rotulo}` : s.numero}</strong> · {s.tipo} · {s.numero}</span>{verValor ? <span className="acn-num">{reaisDoServico(s.valor)}</span> : null}</li>
          ))}
        </ul>
      </CartaoVn>

      <CartaoVn titulo={`Arquivos (${anexos.length})`}>
        <div className="acn-fin-corpo" data-acn-nao-suja="">
          {erroAnexos && <Faixa tom="erro" acao={<Botao pequeno onClick={() => void reler()}>Tentar de novo</Botao>}>Não foi possível ler os arquivos agora: {erroAnexos}</Faixa>}
          {!erroAnexos && !temArquivoDaNota(anexos) && situacao !== 'devolvido' && situacao !== 'cancelado' && <Faixa tom="erro">Este pedido não tem o arquivo da nota fiscal. Anexe abaixo ou devolva a quem pediu.</Faixa>}
          {anexos.length > 0 && (
            <GrupoDeArquivos zip={`Pagamento de terceiro - arquivos`}>
            <ul className="acn-pgv-lista">
              {anexos.map(a => (
                <li key={a.id}><span><Selo familia={a.tipo === 'nota_fiscal' ? 'info' : a.tipo === 'comprovante' ? 'ok' : 'neutro'} ponto={false}>{ROTULO_DO_ANEXO[a.tipo] || 'Arquivo'}</Selo>{' '}
                  <LinkDeArquivo nome={a.nome} valor={a.url} title={`Abrir ${a.nome}`}><Icone path={mdiFileDocumentOutline} size={16} /> {a.nome}</LinkDeArquivo></span></li>
              ))}
            </ul>
            </GrupoDeArquivos>
          )}
          <div className="acn-pgv-anexar">
            {(['nota_fiscal', 'comprovante', 'outro'] as TipoDeAnexo[]).map(tipo => (
              <BotaoDeAnexar key={tipo} rotulo={`Anexar ${ROTULO_DO_ANEXO[tipo].toLowerCase()}`} ocupado={subindo} textoOcupado="Enviando…" aoEscolher={novos => void anexar(tipo, novos)} />
            ))}
          </div>
          <span className="acn-ajuda">Até {LIMITE_DE_ARQUIVOS} arquivos de {LIMITE_DO_ARQUIVO_MB} MB. O comprovante anexado aqui já vem preenchido na baixa do título, nas Contas a pagar.</span>
        </div>
      </CartaoVn>

      <CartaoVn titulo="Histórico">
        <ul className="acn-pgv-lista">
          {[...historico].reverse().map((h, i) => (
            <li key={i}><span><span className="acn-fraco">{dataBR(h.em)}</span> · <strong>{h.por || '—'}</strong>: {h.detalhe}</span></li>
          ))}
          {historico.length === 0 && <li className="acn-fraco">Nada registrado ainda.</li>}
        </ul>
      </CartaoVn>
    </div>
  );
}

// ═══ O CARTÃO ABERTO (no Quadro) ═══
export function ModalDoPagamento({ pagamento, anexosDaTela, hoje, verValor, currentUser, aoMover, aoCancelar, aoAnexou, onClose }: {
  pagamento: Pagamento; anexosDaTela: AnexoDePagamento[]; hoje: string; verValor: boolean; currentUser: UsuarioLogado;
  aoMover: (para: SituacaoDoCartao) => void; aoCancelar: () => void; aoAnexou: () => void; onClose: () => void;
}) {
  return (
    <JanelaVn tamanho="media" className="acn-pgt-jan" nome={`Pagamento ${pagamento.numero}`} titulo={`${pagamento.numero} · ${pagamento.favorecido}`} onFechar={onClose}
      rodape={<PassosDoPagamento pagamento={pagamento} aoMover={aoMover} aoCancelar={aoCancelar} fechar={<Botao variante="secundario" onClick={onClose}>Fechar</Botao>} />}>
      <FichaDoPagamento pagamento={pagamento} anexosDaTela={anexosDaTela} hoje={hoje} verValor={verValor} currentUser={currentUser} aoAnexou={aoAnexou} />
    </JanelaVn>
  );
}
