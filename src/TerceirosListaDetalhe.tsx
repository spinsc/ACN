// Serviços de terceiros: a LISTA com o serviço ao lado (visual novo, etapa 11, 25/12/2026). Os itens são os mesmos cartões do Quadro (os carros da mesma venda juntos), por etapa; ao lado abre o
// mesmo conteúdo da janela do serviço ou do grupo de carros (TerceirosServicoModal.tsx, `modo="detalhe"`). A Tabela, com todas as colunas, está em TerceirosLista.tsx.
import React, { useMemo, useState } from 'react';
import { ItemVn, ListaDetalhe } from './VisualNovoLista';
import { SeloVn } from './VisualNovo';
import { detalheTemAlteracao } from './JanelaFecharFora';
import { resumoDosVeiculos, selosDoServico, tituloDoServico, veiculoParaMostrar } from './TerceirosFluxo';
import { juntarSelos, textoDoDia } from './TerceirosPecas';
import { CaixaDeMarcar, podeMarcarParaPagamento } from './TerceirosPagamentoLote';
import { ModalDoGrupo, ModalDoServico } from './TerceirosServicoModal';
import { escolhaAgora, grupoDoItem, gruposDaLista, itensDaLista, servicosDoItem, tomDoSelo } from './TerceirosVisoes';
import type { EscolhaDaLista } from './TerceirosVisoes';
import type { CartaoDoQuadro, ServicoDeTerceiro } from './TerceirosFluxo';

type DoServico = Omit<React.ComponentProps<typeof ModalDoServico>, 'servico' | 'onClose' | 'modo' | 'editarAoAbrir' | 'aoEditar' | 'aoAbrirJanela'>;
type Props = {
  /** os que passam nos filtros (a lista) e todos os lidos (o detalhe mostra sempre a última leitura, mesmo do que o filtro esconde) */
  servicos: ServicoDeTerceiro[]; todos: ServicoDeTerceiro[]; ver?: string; buscando?: boolean; erro?: string | null;
  marcados: Set<string>; aoMarcar: (servicos: ServicoDeTerceiro[], marcar: boolean) => void;
  escolha: EscolhaDaLista | null; aoEscolher: (e: EscolhaDaLista | null) => void;
  aoAbrirServico: (s: ServicoDeTerceiro) => void; aoEditarServico: (s: ServicoDeTerceiro) => void; aoAbrirGrupo: (c: { servicos: ServicoDeTerceiro[]; base: ServicoDeTerceiro }) => void;
  /** o que as janelas do serviço e do grupo recebem da tela */
  ligacoes: DoServico;
};

const ORDEM_DO_TOM = ['ruim', 'atencao', 'info', 'bom', 'neutro', 'prazo'];

export function ListaDosServicos({ servicos, todos, ver, buscando, erro, marcados, aoMarcar, escolha, aoEscolher, aoAbrirServico, aoEditarServico, aoAbrirGrupo, ligacoes }: Props) {
  const { mapaTipos, mapaPrestadores, choques, hoje, verValor } = ligacoes;
  const itens = useMemo(() => itensDaLista(servicos), [servicos]);
  const grupos = useMemo(() => gruposDaLista(ver, buscando), [ver, buscando]);
  // com algo digitado no detalhe a releitura não o troca, mesmo que o cartão tenha mudado de chave (R15)
  const [fixo, setFixo] = useState<string | null>(null);
  const agora = escolhaAgora(escolha, itens, fixo);
  const escolhido = agora !== null && fixo !== null && fixo !== agora && detalheTemAlteracao() ? fixo : agora;
  if (escolhido !== fixo) setFixo(escolhido);

  const linha = (c: CartaoDoQuadro) => {
    const ss = servicosDoItem(c), s = ss[0], tipo = mapaTipos.get(s.tipo_id);
    const selos = juntarSelos(ss.map(x => selosDoServico(x, hoje, mapaTipos.get(x.tipo_id), choques, verValor)));
    const principal = [...selos].sort((a, b) => ORDEM_DO_TOM.indexOf(tomDoSelo(a)) - ORDEM_DO_TOM.indexOf(tomDoSelo(b)))[0];
    const daOrdem = !!s.ordem_id && s.ordem_status !== 'cancelada';
    return (
      <ItemVn codigo={c.tipo === 'grupo' ? `${ss.length} carros · ${daOrdem ? `ordem ${s.ordem_numero || 'de serviço'}` : `venda ${s.venda_base}`}` : tituloDoServico(s)}
        selo={principal && <SeloVn tom={tomDoSelo(principal)} title={principal.title}>{principal.rotulo}</SeloVn>}
        titulo={`${tipo?.nome || 'Tipo removido'}: ${s.descricao}`}
        sub={[s.prestador_id ? mapaPrestadores.get(s.prestador_id)?.nome : 'Sem prestador', textoDoDia(s), c.tipo === 'grupo' ? resumoDosVeiculos(ss) : veiculoParaMostrar(s)].filter(Boolean).join(' · ')} />
    );
  };

  const detalhe = (c: CartaoDoQuadro) => {
    if (c.tipo === 'grupo') {
      return <ModalDoGrupo {...ligacoes} modo="detalhe" ids={c.servicos.map(s => s.id)} statusInicial={c.base.status} servicos={todos} onClose={() => aoEscolher(null)} aoAbrir={aoAbrirServico}
        aoAbrirJanela={() => aoAbrirGrupo({ servicos: c.servicos, base: c.base })} />;
    }
    const s = todos.find(x => x.id === c.servico.id) ?? c.servico;
    return <ModalDoServico {...ligacoes} modo="detalhe" servico={s} onClose={() => aoEscolher(null)} aoEditar={() => aoEditarServico(s)} aoAbrirJanela={() => aoAbrirServico(s)} />;
  };

  return (
    <ListaDetalhe<CartaoDoQuadro> itens={itens} chave={c => c.chave} escolhido={escolhido} rotulo="lista de serviços" grupos={grupos} grupoDe={grupoDoItem} linha={linha} detalhe={detalhe}
      onEscolher={chave => { const c = itens.find(x => x.chave === chave); aoEscolher(c ? { chave: c.chave, ids: servicosDoItem(c).map(s => s.id) } : null); }}
      ladoDaLinha={c => {
        const pagaveis = servicosDoItem(c).filter(podeMarcarParaPagamento);
        return pagaveis.length > 0 && (
          <label className="acn-tcv-marcar"><CaixaDeMarcar marcado={pagaveis.every(s => marcados.has(s.id))} parcial={pagaveis.some(s => marcados.has(s.id))}
            rotulo={c.tipo === 'grupo' ? `Marcar os ${pagaveis.length} carros a pagar deste cartão` : `Marcar o serviço ${c.servico.numero} para o pagamento`} aoMudar={m => aoMarcar(pagaveis, m)} /></label>
        );
      }}
      avisoFora={erro ? null : undefined}
      aviso={itens.length ? undefined : <div className="acn-empty">{erro ? 'Não foi possível ler: veja o aviso no alto.' : 'Nenhum serviço com esses filtros.'}</div>}
      semEscolha="Escolha um serviço da lista para ver os dados, os anexos e o próximo passo." />
  );
}
