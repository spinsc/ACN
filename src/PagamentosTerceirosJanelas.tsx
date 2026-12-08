// Pagamentos de terceiros no Financeiro (02/12/2026): as janelas do quadro: o cartão aberto (tudo o que o Financeiro precisa para pagar, num lugar só) e a janela do passo que pede um dado
// (o dia programado, o dia do pagamento com o comprovante, o motivo de devolver ou de reabrir). Quem grava é a tela de fora (`PagamentosTerceirosTab.tsx`), que conhece o quadro: aqui só se pede e se confere.
import React, { useEffect, useState } from 'react';
import { mdiClose, mdiContentCopy } from '@mdi/js';
import { Botao, Faixa, Selo } from './Interface';
import { LinkDeArquivo, GrupoDeArquivos } from './ArquivoPrivadoTela';
import { copiarTexto } from './CopiarTexto';
import { mostrarAviso } from './Feedback';
import { reaisDoServico } from './TerceirosFluxo';
import { TIPOS_DE_CUSTO, FORMAS_DE_PAGAMENTO } from './PagamentoDeTerceiro';
import { anexarAoPagamento, lerAnexosDoPagamento, erroDosArquivos, LIMITE_DE_ARQUIVOS, LIMITE_DO_ARQUIVO_MB } from './PagamentosTerceirosDados';
import type { TipoDeAnexo } from './PagamentosTerceirosDados';
import {
  FRASE_DA_SITUACAO, dataBR, destinosDe, erroDoPasso, dadosParaOBanco, passoAte, ligacoesDoPedido, resumoDosServicos, selosDoCartao, situacaoDe, temArquivoDaNota,
} from './PagamentosTerceiros';
import type { AnexoDePagamento, DadosDoPasso, Pagamento, PedidoDoPasso, SituacaoDoCartao } from './PagamentosTerceiros';
import type { UsuarioLogado } from './UsuarioLogado';
import { codigoDaEmpresa, rotuloDaEmpresa } from './Empresas';
import { EscolhaDeEmpresa } from './EscolhaDeEmpresa';
import { passoPedeEmpresa } from './PagamentosTerceiros';

const ROTULO_DO_TIPO = Object.fromEntries(TIPOS_DE_CUSTO.map(t => [t.id, t.rotulo]));
const ROTULO_DA_FORMA = Object.fromEntries(FORMAS_DE_PAGAMENTO.map(t => [t.id, t.rotulo]));
const ROTULO_DO_ANEXO: Record<string, string> = { nota_fiscal: 'Nota fiscal', comprovante: 'Comprovante', outro: 'Arquivo' };

const SELO_DA_SITUACAO: Record<SituacaoDoCartao, 'neutro' | 'info' | 'atencao' | 'ok' | 'erro'> = { solicitado: 'neutro', em_analise: 'info', programado: 'atencao', pago: 'ok', devolvido: 'erro', cancelado: 'neutro' };

// ═══ O PASSO QUE PEDE UM DADO ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
const TITULO_DO_PASSO: Record<Exclude<PedidoDoPasso, 'nada'>, string> = { programar: 'Programar o pagamento', pagar: 'Marcar como pago', devolver: 'Devolver a quem pediu', reabrir: 'Reabrir o pagamento' };

export function ModalDoPasso({ pagamento, pede, para, hoje, onClose, aoConfirmar }: {
  pagamento: Pagamento; pede: Exclude<PedidoDoPasso, 'nada'>; para: SituacaoDoCartao; hoje: string; onClose: () => void;
  aoConfirmar: (dados: Record<string, string>, comprovantes: File[]) => Promise<string | null>;   // devolve a frase do erro, ou null quando gravou (a tela de fora fecha a janela)
}) {
  const [d, setD] = useState<DadosDoPasso>({ programado_para: pagamento.programado_para || pagamento.vencimento || '', pago_em: hoje, motivo: '', empresa: codigoDaEmpresa(pagamento.empresa) });
  const [comprovantes, setComprovantes] = useState<File[]>([]);
  const [erro, setErro] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const titulo = `${TITULO_DO_PASSO[pede]} · ${pagamento.numero}`;

  const confirmar = async () => {
    if (ocupado) return;
    const e = erroDoPasso(pede, d, hoje) || erroDosArquivos(comprovantes);
    if (e) { setErro(e); return; }
    setErro(''); setOcupado(true);
    const falha = await aoConfirmar(dadosParaOBanco(pede, d, hoje), comprovantes);
    setOcupado(false);
    if (falha) setErro(falha);
  };

  return (
    <div className="modal-overlay">
      <div className="modal-box acn-modal-cadastro acn-pgt-jan-passo" role="dialog" aria-label={titulo}>
        <div className="acn-modal-cab">
          <span className="modal-title">{titulo}</span>
          <Botao pequeno variante="discreto" icone={mdiClose} aria-label="Fechar" onClick={onClose} disabled={ocupado} />
        </div>
        <div className="acn-modal-corpo acn-form-cheio">
          <p className="acn-terc-dica">{pagamento.favorecido} · de "{FRASE_DA_SITUACAO[situacaoDe(pagamento)]}" para "{FRASE_DA_SITUACAO[para]}"</p>
          {pede === 'programar' && (
            <div className="acn-terc-campo"><label className="acn-label" htmlFor="pgt-prog">Dia programado para pagar *</label>
              <input id="pgt-prog" className="acn-input" type="date" value={d.programado_para || ''} onChange={e => setD(a => ({ ...a, programado_para: e.target.value }))} autoFocus />
              {pagamento.vencimento && <p className="acn-terc-dica">Vencimento do pedido: {dataBR(pagamento.vencimento)}.</p>}
            </div>
          )}
          {pede === 'pagar' && (
            <>
              <div className="acn-terc-campo"><label className="acn-label" htmlFor="pgt-pago">Dia em que foi pago *</label>
                <input id="pgt-pago" className="acn-input" type="date" max={hoje} value={d.pago_em || ''} onChange={e => setD(a => ({ ...a, pago_em: e.target.value }))} autoFocus />
                <p className="acn-terc-dica">Ao confirmar, o serviço passa sozinho para "Pago" em Serviços de terceiros.</p>
              </div>
              <div className="acn-terc-campo"><span className="acn-label">Comprovante (opcional)</span>
                <label className="acn-b acn-b-secundario acn-b-p acn-flx-anexar">
                  <input type="file" multiple className="acn-cmp-oculto" aria-label="Anexar o comprovante do pagamento"
                    onChange={e => { const novos = Array.from(e.target.files || []); if (novos.length) setComprovantes(a => [...a, ...novos]); e.target.value = ''; }} />
                  📎 Anexar o comprovante
                </label>
                {comprovantes.length > 0 && (
                  <div className="acn-flx-arquivos">
                    {comprovantes.map((a, i) => (
                      <div key={`${a.name}-${a.size}-${i}`} className="acn-flx-arquivo">
                        <span className="acn-flx-arquivo-nome" title={a.name}>📄 {a.name}</span>
                        <Botao pequeno variante="discreto" icone={mdiClose} aria-label={`Tirar ${a.name} da lista`} disabled={ocupado} onClick={() => setComprovantes(l => l.filter((_, j) => j !== i))} />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
          {passoPedeEmpresa(pede) && (
            <div className="acn-terc-campo">
              <EscolhaDeEmpresa rotulo="Empresa que paga *" valor={d.empresa ?? null} onChange={v => setD(a => ({ ...a, empresa: v }))} desabilitado={ocupado}
                ajuda="O CNPJ de quem sai o dinheiro: é para ele que o prestador emite a nota." />
            </div>
          )}
          {(pede === 'devolver' || pede === 'reabrir') && (
            <div className="acn-terc-campo"><label className="acn-label" htmlFor="pgt-motivo">{pede === 'devolver' ? 'Motivo da devolução *' : 'Motivo de reabrir *'}</label>
              <textarea id="pgt-motivo" className="acn-input acn-flx-texto" rows={3} value={d.motivo || ''} onChange={e => setD(a => ({ ...a, motivo: e.target.value }))} autoFocus
                placeholder={pede === 'devolver' ? 'Ex.: falta a nota fiscal; o CNPJ da nota não é o do prestador…' : 'Ex.: pagamento feito em duplicidade…'} />
              <p className="acn-terc-dica">{pede === 'devolver' ? 'Quem pediu lê este motivo no histórico do serviço, corrige e pede de novo (nasce outro cartão).' : 'O pagamento volta para "Programado" e o serviço deixa de aparecer como pago.'}</p>
            </div>
          )}
          {erro && <Faixa tom="erro">{erro}</Faixa>}
        </div>
        <div className="acn-modal-rodape">
          <Botao variante="secundario" onClick={onClose} disabled={ocupado}>Cancelar</Botao>
          <Botao variante={pede === 'devolver' ? 'perigo' : 'primario'} disabled={ocupado} onClick={confirmar}>{ocupado ? 'Gravando…' : pede === 'pagar' ? 'Confirmar o pagamento' : pede === 'programar' ? 'Programar' : pede === 'devolver' ? 'Devolver' : 'Reabrir'}</Botao>
        </div>
      </div>
    </div>
  );
}

// ═══ O CARTÃO ABERTO ══════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
function Linha({ rotulo, children }: { rotulo: string; children: React.ReactNode }) {
  return <div className="acn-pgt-linha"><dt>{rotulo}</dt><dd>{children}</dd></div>;
}

export function ModalDoPagamento({ pagamento, anexosDaTela, hoje, verValor, currentUser, aoMover, aoCancelar, aoAnexou, onClose }: {
  pagamento: Pagamento; anexosDaTela: AnexoDePagamento[]; hoje: string; verValor: boolean; currentUser: UsuarioLogado;
  aoMover: (para: SituacaoDoCartao) => void; aoCancelar: () => void; aoAnexou: () => void; onClose: () => void;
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
  const selos = selosDoCartao(p, anexos, hoje, !erroAnexos || anexosDaTela.length > 0);
  const destinos = destinosDe(situacao).filter(d => passoAte(situacao, d).pode);
  const rotuloDoBotao = (d: SituacaoDoCartao): string => situacao === 'pago' ? 'Reabrir o pagamento' : d === 'em_analise' ? 'Levar para Em análise' : d === 'solicitado' ? 'Voltar para Solicitado' : d === 'programado' ? 'Programar' : d === 'pago' ? 'Marcar como pago' : 'Devolver';
  const historico = Array.isArray(p.historico) ? (p.historico as { em?: string; por?: string; detalhe?: string }[]) : [];

  return (
    <div className="modal-overlay">
      <div className="modal-box acn-modal-cadastro acn-pgt-jan" role="dialog" aria-label={`Pagamento ${p.numero}`}>
        <div className="acn-modal-cab">
          <span className="modal-title">{p.numero} · {p.favorecido}</span>
          <Botao pequeno variante="discreto" icone={mdiClose} aria-label="Fechar" onClick={onClose} />
        </div>
        <div className="acn-modal-corpo acn-form-cheio">
          <div className="acn-pgt-topo">
            <Selo familia={SELO_DA_SITUACAO[situacao]}>{FRASE_DA_SITUACAO[situacao]}</Selo>
            {selos.map((s, i) => <Selo key={i} familia={s.familia} title={s.dica}>{s.texto}</Selo>)}
          </div>
          {situacao === 'devolvido' && p.motivo_retorno && <Faixa tom="erro">Devolvido. Motivo: {p.motivo_retorno}. Quem pediu corrige e pede de novo; nasce outro cartão.</Faixa>}
          {situacao === 'cancelado' && p.motivo_retorno && <Faixa tom="atencao">Cancelado por quem pediu. Motivo: {p.motivo_retorno}.</Faixa>}

          <dl className="acn-pgt-dados">
            <Linha rotulo="Favorecido">{p.favorecido}</Linha>
            <Linha rotulo="CNPJ ou CPF">{p.documento ? <>{p.documento} <Botao pequeno variante="discreto" icone={mdiContentCopy} aria-label="Copiar o documento" onClick={() => void copiar(p.documento || '', 'Documento')} /></> : <span className="acn-fraco">Não informado</span>}</Linha>
            {verValor && <Linha rotulo="Valor"><strong>{reaisDoServico(p.valor)}</strong> <Botao pequeno variante="discreto" icone={mdiContentCopy} aria-label="Copiar o valor" onClick={() => void copiar(Number(p.valor).toFixed(2).replace('.', ','), 'Valor')} /></Linha>}
            <Linha rotulo="Vencimento">{dataBR(p.vencimento)}</Linha>
            {p.programado_para && <Linha rotulo="Programado para">{dataBR(p.programado_para)}</Linha>}
            {p.pago_em && <Linha rotulo="Pago em">{dataBR(p.pago_em)}{p.pago_por ? ` · ${p.pago_por}` : ''}</Linha>}
            <Linha rotulo="Quem paga">{codigoDaEmpresa(p.empresa) ? rotuloDaEmpresa(p.empresa) : <span className="acn-fraco">Ainda não informado (pedido ao programar ou pagar)</span>}</Linha>
            <Linha rotulo="Forma">{ROTULO_DA_FORMA[p.forma] || p.forma}</Linha>
            <Linha rotulo="Tipo de custo">{ROTULO_DO_TIPO[p.tipo] || p.tipo}</Linha>
            <Linha rotulo="Dados para pagar">{p.dados_pagamento ? <>{p.dados_pagamento} <Botao pequeno variante="discreto" icone={mdiContentCopy} aria-label="Copiar os dados para pagar" onClick={() => void copiar(p.dados_pagamento || '', 'Dado para pagar')} /></> : <span className="acn-fraco">Não informados</span>}</Linha>
            <Linha rotulo="Nota fiscal">{p.nota_fiscal ? `Nº ${p.nota_fiscal}` : <span className="acn-fraco">Número não informado</span>}</Linha>
            <Linha rotulo="Quem pediu">{p.solicitante_nome || '—'} · {dataBR(p.criado_em)}</Linha>
            {p.observacao && <Linha rotulo="Observações">{p.observacao}</Linha>}
          </dl>

          <h4 className="acn-pgt-sub">Serviços ({servicos.length}){ligacoes.length ? ` · ${ligacoes.join(', ')}` : ''}</h4>
          <ul className="acn-terc-det-lista">
            {servicos.map(s => (
              <li key={s.id}><strong>{s.ligacao_rotulo ? `${String(s.ligacao_tipo || '').toUpperCase()} ${s.ligacao_rotulo}` : s.numero}</strong> · {s.tipo} · {s.numero}{verValor ? ` · ${reaisDoServico(s.valor)}` : ''}</li>
            ))}
          </ul>

          <h4 className="acn-pgt-sub">Arquivos ({anexos.length})</h4>
          {erroAnexos && <Faixa tom="erro">Não foi possível ler os arquivos agora: {erroAnexos}</Faixa>}
          {!erroAnexos && !temArquivoDaNota(anexos) && situacao !== 'devolvido' && situacao !== 'cancelado' && <Faixa tom="erro">Este pedido não tem o arquivo da nota fiscal. Anexe abaixo ou devolva a quem pediu.</Faixa>}
          {anexos.length > 0 && (
            <GrupoDeArquivos zip={`Pagamento de terceiro - arquivos`}>
            <ul className="acn-pgt-arquivos">
              {anexos.map(a => (
                <li key={a.id}><Selo familia={a.tipo === 'nota_fiscal' ? 'info' : a.tipo === 'comprovante' ? 'ok' : 'neutro'} ponto={false}>{ROTULO_DO_ANEXO[a.tipo] || 'Arquivo'}</Selo>{' '}
                  <LinkDeArquivo nome={a.nome} valor={a.url} title={`Abrir ${a.nome}`}>📄 {a.nome}</LinkDeArquivo></li>
              ))}
            </ul>
            </GrupoDeArquivos>
          )}
          <div className="acn-pgt-anexar">
            {(['nota_fiscal', 'comprovante', 'outro'] as TipoDeAnexo[]).map(tipo => (
              <label key={tipo} className="acn-b acn-b-secundario acn-b-p acn-flx-anexar" aria-disabled={subindo}>
                <input type="file" multiple className="acn-cmp-oculto" disabled={subindo} aria-label={`Anexar ${ROTULO_DO_ANEXO[tipo].toLowerCase()}`}
                  onChange={e => { const novos = Array.from(e.target.files || []); e.target.value = ''; void anexar(tipo, novos); }} />
                <span><span aria-hidden="true">{'📎 '}</span>{subindo ? 'Enviando…' : `Anexar ${ROTULO_DO_ANEXO[tipo].toLowerCase()}`}</span>
              </label>
            ))}
          </div>
          <span className="acn-ajuda">Até {LIMITE_DE_ARQUIVOS} arquivos de {LIMITE_DO_ARQUIVO_MB} MB.</span>

          <h4 className="acn-pgt-sub">Histórico</h4>
          <ul className="acn-pgt-historico">
            {[...historico].reverse().map((h, i) => (
              <li key={i}><span className="acn-fraco">{dataBR(h.em)}</span> · <strong>{h.por || '—'}</strong>: {h.detalhe}</li>
            ))}
          </ul>
        </div>
        <div className="acn-modal-rodape">
          {situacao === 'solicitado' && <Botao variante="discreto" onClick={aoCancelar}>Cancelar o pedido</Botao>}
          <Botao variante="secundario" onClick={onClose}>Fechar</Botao>
          {destinos.map(d => (
            <Botao key={d} variante={d === 'devolvido' ? 'perigo' : d === 'pago' ? 'primario' : 'secundario'} onClick={() => aoMover(d)}>{rotuloDoBotao(d)}</Botao>
          ))}
        </div>
      </div>
    </div>
  );
}

