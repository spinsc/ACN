// Os arquivos do cartão do pagamento de terceiro dentro das contas a pagar (15/12/2026, pedido do Financeiro: o comprovante anexado no cartão não vinha na baixa do título e tinha de
// ser anexado de novo). Aqui: a leitura dos arquivos dos pedidos, a lista na janela do título, a escolha do comprovante e o envio (o do cartão é COPIADO para a pasta da baixa,
// que só o Financeiro abre). Regras em ContasAPagar.ts; leitura e gravação em ContasAPagarDados.ts.
import React, { useEffect, useState } from 'react';
import { Botao, Faixa, Selo } from './Interface';
import { GrupoDeArquivos, LinkDeArquivo } from './ArquivoPrivadoTela';
import { ROTULO_DO_ANEXO, type AnexoDePagamento } from './PagamentosTerceiros';
import { comprovantesDoCartao, idDoPagamentoDoTitulo, type ComprovanteDoCartao, type Titulo } from './ContasAPagar';
import { copiarComprovanteDoCartao, enviarComprovante, enviarComprovanteDoLote, lerArquivosDosPedidos, type ArquivoEnviado } from './ContasAPagarDados';

/** Lê, de uma vez, os arquivos dos pedidos de terceiro destes títulos. `lendo` até responder; `erro` nunca vira "sem arquivos". */
export function useArquivosDosPedidos(titulos: readonly Titulo[]) {
  const chave = [...new Set(titulos.map(idDoPagamentoDoTitulo).filter((x): x is string => !!x))].sort().join('|');
  const [lido, setLido] = useState<{ chave: string; porPagamento: Record<string, AnexoDePagamento[]>; erro: string } | null>(null);
  const [tentativa, setTentativa] = useState(0);
  useEffect(() => {
    if (!chave) return;
    let vivo = true;
    void lerArquivosDosPedidos(chave.split('|')).then(r => { if (vivo) setLido({ chave, ...r }); });
    return () => { vivo = false; };
  }, [chave, tentativa]);
  const pronto = !chave ? { porPagamento: {} as Record<string, AnexoDePagamento[]>, erro: '' } : lido && lido.chave === chave ? lido : null;
  const anexosDe = (t: Titulo): AnexoDePagamento[] => { const id = idDoPagamentoDoTitulo(t); return id && pronto ? pronto.porPagamento[id] ?? [] : []; };
  return {
    lendo: !pronto, erro: pronto?.erro || '', anexosDe,
    comprovantesDe: (t: Titulo): ComprovanteDoCartao[] => comprovantesDoCartao(anexosDe(t)),
    reler: () => { setLido(null); setTentativa(n => n + 1); },
  };
}
export type ArquivosLidos = ReturnType<typeof useArquivosDosPedidos>;

export const FaixaDosArquivosNaoLidos = ({ arquivos }: { arquivos: ArquivosLidos }) => (arquivos.erro
  ? <Faixa tom="erro" acao={<Botao pequeno onClick={arquivos.reler}>Tentar de novo</Botao>}>Não foi possível ler os arquivos do pagamento de terceiro ({arquivos.erro}). Sem eles, anexe o comprovante à mão.</Faixa>
  : null);

/** Na janela do título: tudo o que foi anexado no cartão (a nota do prestador, o comprovante e o resto). */
export function ArquivosDoPedido({ t, numero }: { t: Titulo; numero: string }) {
  const arquivos = useArquivosDosPedidos([t]);
  const lista = arquivos.anexosDe(t);
  return (
    <div className="acn-cap-arquivos" data-arquivos-do-pedido="1">
      <div className="acn-label">Arquivos do pagamento de terceiro{arquivos.lendo || arquivos.erro ? '' : ` (${lista.length})`}</div>
      <FaixaDosArquivosNaoLidos arquivos={arquivos} />
      {arquivos.lendo ? <div className="acn-ajuda">Lendo os arquivos…</div>
        : arquivos.erro ? null
          : !lista.length ? <div className="acn-ajuda">Nenhum arquivo anexado no pedido {numero}.</div>
            : (
              <GrupoDeArquivos zip="Pagamento de terceiro - arquivos">
                <ul className="acn-cap-anexos">
                  {lista.map(a => (
                    <li key={a.id}><Selo familia={a.tipo === 'nota_fiscal' ? 'info' : a.tipo === 'comprovante' ? 'ok' : 'neutro'} ponto={false}>{ROTULO_DO_ANEXO[a.tipo] || 'Arquivo'}</Selo>{' '}
                      <LinkDeArquivo nome={a.nome} valor={a.url} title={`Abrir ${a.nome}`}>{a.nome}</LinkDeArquivo></li>
                  ))}
                </ul>
              </GrupoDeArquivos>
            )}
    </div>
  );
}

/** Qual comprovante vai na baixa: um dos que já estão no cartão, ou outro arquivo (valor vazio). */
export function EscolhaDoComprovante({ id, opcoes, escolhido, onChange, rotuloDoOutro }: {
  id: string; opcoes: ComprovanteDoCartao[]; escolhido: ComprovanteDoCartao | null; onChange: (v: string) => void; rotuloDoOutro: string;
}) {
  return (
    <div className="acn-fcad-campo acn-cap-comp-cartao">
      <label className="acn-label" htmlFor={id}>Comprovante</label>
      <select id={id} className="acn-input" value={escolhido?.id ?? ''} onChange={e => onChange(e.target.value)}>
        {opcoes.map(o => <option key={o.id} value={o.id}>Do pagamento de terceiro: {o.nome}</option>)}
        <option value="">{rotuloDoOutro}</option>
      </select>
      {escolhido && <div className="acn-cap-anexo"><LinkDeArquivo nome={escolhido.nome} valor={escolhido.valor} title={`Abrir ${escolhido.nome}`}>Conferir o arquivo</LinkDeArquivo></div>}
    </div>
  );
}

/**
 * O comprovante que vai ao banco, já na pasta certa: o do cartão é copiado; o escolhido no computador é enviado. `t` nulo = pasta do "já pago".
 * O que já subiu fica em `cache`: se o banco recusar e a pessoa tentar de novo, o arquivo não sobe duas vezes. Sem nenhum dos dois, devolve nulo sem erro.
 */
export async function comprovanteParaGravar(cache: Map<string, string>, t: Titulo | null, doCartao: ComprovanteDoCartao | null, arquivo: File | null): Promise<{ enviado: ArquivoEnviado | null; erro: string }> {
  if (!doCartao && !arquivo) return { enviado: null, erro: '' };
  const nome = doCartao ? doCartao.nome : arquivo!.name;
  const chave = `${t?.id ?? 'lote'}|${doCartao ? `c:${doCartao.id}` : `a:${arquivo!.name}:${arquivo!.size}:${arquivo!.lastModified}`}`;
  const guardado = cache.get(chave);
  if (guardado) return { enviado: { valor: guardado, nome }, erro: '' };
  const up = doCartao ? await copiarComprovanteDoCartao(doCartao, t) : t ? await enviarComprovante(t, arquivo!) : await enviarComprovanteDoLote(arquivo!);
  if (!up.valor) return { enviado: null, erro: up.erro };
  cache.set(chave, up.valor);
  return { enviado: { valor: up.valor, nome }, erro: '' };
}
