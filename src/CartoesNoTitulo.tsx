// Cartões dentro da janela do título das Contas a pagar (16/12/2026, fatia C2):
//  • o título de uma FATURA mostra as linhas dela;
//  • o título de uma NOTA ganha o botão "Está no cartão", para a compra paga no cartão que não tem pedido ligado (com pedido, o banco já tira o título sozinho).
import React, { useEffect, useState } from 'react';
import { mdiCreditCardOutline } from '@mdi/js';
import { Botao, Faixa, hojeISO, diaBR } from './Interface';
import { JanelaDoCartao, dinheiroBR } from './CartoesPecas';
import { GastoAvulso } from './CartoesTela';
import { lerCartoes, lerLancamentosDoCartao } from './CartoesDados';
import { faturasDoMes, nomeDoMes, type Cartao, type Fatura } from './CartoesRegras';
import { podeDizerQueEstaNoCartao, familiaDaOrigem, type Titulo } from './ContasAPagar';
import { gravarTitulo } from './ContasAPagarDados';
import { montarEnderecoDaAba } from './Rotas';
import { abrirComoLink } from './EnderecoDoNavegador';
import { podeCuidarDosCartoes } from './utils/permissoes';
import type { UsuarioLogado } from './UsuarioLogado';
import './cartoes.css';

export function QuadroDaFaturaNoTitulo({ chave }: { chave: string }) {
  const [, cartaoId = '', mes = ''] = chave.split(':');
  const [fatura, setFatura] = useState<Fatura | null>(null);
  const [erro, setErro] = useState('');
  const [lido, setLido] = useState(false);
  useEffect(() => {
    let vale = true;
    void lerLancamentosDoCartao().then(r => {
      if (!vale) return;
      setErro(r.erro);
      setFatura(faturasDoMes(r.lancamentos, mes).find(f => f.cartao_id === cartaoId) || null);
      setLido(true);
    });
    return () => { vale = false; };
  }, [cartaoId, mes]);
  return (
    <div className="acn-quadro" data-origem-do-titulo="cartao">
      <div className="acn-quadro-titulo">A fatura{mes && ` de ${nomeDoMes(mes)}`}</div>
      {erro && <Faixa tom="erro">Não foi possível ler as linhas desta fatura: {erro}</Faixa>}
      {!lido && <div className="acn-ajuda">Lendo…</div>}
      {fatura?.itens.map(i => (
        <div className="acn-cart-linha" key={i.lancamento.id + i.parcela.n}>
          <span>{diaBR(i.lancamento.dia_compra)} · {i.lancamento.numero_pedido || 'à mão'} · {i.lancamento.descricao || i.lancamento.fornecedor}{i.lancamento.parcelas > 1 && ` · parcela ${i.parcela.n} de ${i.lancamento.parcelas}`} · <strong>{dinheiroBR(i.valor)}</strong></span>
        </div>
      ))}
      <div className="acn-fcad-barra"><Botao pequeno variante="discreto" onClick={() => abrirComoLink(montarEnderecoDaAba('financeiro', ['cartoes']))}>Abrir os cartões</Botao></div>
      <div className="acn-fraco">Para mudar uma linha, cancele este título: a fatura volta a ficar aberta e se fecha de novo em Cartões.</div>
    </div>
  );
}

export function EstaNoCartao({ titulo, irmaos, currentUser, parada, onFeito }: { titulo: Titulo; irmaos: Titulo[]; currentUser: UsuarioLogado; /** gravando ou relendo */ parada?: boolean; onFeito: (texto: string) => void }) {
  const [passo, setPasso] = useState<'' | 'perguntar' | 'lancar'>('');
  const [cartoes, setCartoes] = useState<Cartao[]>([]);
  const [erro, setErro] = useState('');
  const [ocupado, setOcupado] = useState(false);
  if (familiaDaOrigem(titulo.origem) !== 'nota' || !podeCuidarDosCartoes(currentUser)) return null;
  const saem = irmaos.filter(podeDizerQueEstaNoCartao);
  if (!saem.length) return null;
  const ficam = irmaos.filter(t => t.situacao === 'aberto' && !!t.programado_para).length;
  const soma = saem.reduce((s, t) => s + Math.round(t.valor * 100), 0) / 100;

  const tirar = async () => {
    setOcupado(true); setErro('');
    const falhas: string[] = [];
    for (const t of saem) {
      const r = await gravarTitulo(t, { acao: 'cancelar', motivo: 'Está na fatura do cartão.' }, currentUser);
      if (!r.ok) falhas.push(`${t.numero}: ${r.erro}`);
    }
    setOcupado(false);
    if (falhas.length) { setErro('Não saíram: ' + falhas.join(' · ')); return; }
    setPasso('');
    onFeito(`${saem.length} título(s) da nota saíram das contas a pagar: estão no cartão.`);
  };

  const abrirLancamento = async () => {
    const r = await lerCartoes();
    if (r.erro) { setErro('Não foi possível ler os cartões: ' + r.erro); return; }
    setCartoes(r.cartoes); setPasso('lancar');
  };

  return (
    <div className="acn-fcad-barra" data-esta-no-cartao="1">
      <Botao pequeno icone={mdiCreditCardOutline} disabled={parada} onClick={() => { setErro(''); setPasso('perguntar'); }}>Está no cartão</Botao>
      {passo === 'perguntar' && (
        <JanelaDoCartao titulo="Esta nota foi paga no cartão" onClose={() => setPasso('')}
          rodape={<><Botao variante="primario" onClick={() => void abrirLancamento()} disabled={ocupado}>Lançar no cartão agora</Botao><Botao onClick={() => void tirar()} disabled={ocupado}>Já está na fatura</Botao><Botao onClick={() => setPasso('')}>Cancelar</Botao></>}>
          {erro && <Faixa tom="erro">{erro}</Faixa>}
          <p className="acn-fcad-dica">{saem.length} título(s) aberto(s) desta nota, {dinheiroBR(soma)}, saem das contas a pagar. Se a compra já aparece na fatura (pelo pedido ou lançada à mão), escolha <strong>Já está na fatura</strong>; senão, lance-a agora.</p>
          {ficam > 0 && <Faixa tom="erro">{ficam} título(s) desta nota estão programados e não saem: tire da programação antes.</Faixa>}
        </JanelaDoCartao>
      )}
      {passo === 'lancar' && (
        <GastoAvulso cartoes={cartoes} currentUser={currentUser} preset={{ cartao_id: '', fatura_mes: '' }}
          inicial={{ descricao: `NF ${titulo.nota_numero ?? ''} de ${titulo.credor_nome} (${hojeISO().slice(0, 4)})`, fornecedor: titulo.credor_nome, valor: String(soma) }}
          onClose={() => setPasso('perguntar')}
          // volta à pergunta ANTES de tirar os títulos: se algum não sair, o aviso aparece ali e o gasto não é lançado de novo
          aoSalvar={() => { setPasso('perguntar'); return tirar(); }} />
      )}
    </div>
  );
}
