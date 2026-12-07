// A página de uma ata ou de um contrato (L2, 30/11/2026, PLANO_LICITACOES_CONTRATOS.md): endereço próprio (`#/licitacoes/contrato/<código>`), os dados do instrumento,
// as ações e as abas de dentro (Empenhos e entregas · Itens e saldo · Notas fiscais · Documentos · Histórico).
// L3a (30/11/2026): "Empenhos e entregas" (só os empenhos por enquanto) e "Itens e saldo" ganharam conteúdo; os itens e os empenhos são lidos UMA vez aqui (uma função do banco) e valem
// para as duas abas e para o resumo do saldo no alto. As outras abas dizem quando chegam (notas e documentos na L4) em vez de fingir que estão vazias de dado.
// L3b (30/11/2026): "Empenhos e entregas" ganhou as entregas de cada empenho (o resumo delas também aparece no alto), e a aba de dentro tem endereço: `#/licitacoes/contrato/<código>?aba=itens`
// (o F5, o Voltar, o Avançar e o link colado levam à mesma aba; "Empenhos e entregas" é a de partida e não aparece na barra; trocar de aba não cria passo no histórico).
// L4a (30/11/2026): a aba "Histórico" ganhou os ADITIVOS (a prorrogação e o acréscimo ou a supressão de itens, com o botão "Registrar aditivo"); a janela do aditivo mora aqui, na página, porque a faixa
// de "a vigência acabou" também a abre, e o aviso do banco depois de gravar (ata "não prorrogável", acréscimo em ata de registro de preços) aparece em qualquer aba.
// L4b (01/12/2026): a aba "Notas fiscais" ganhou conteúdo (as notas lançadas à mão contra cada empenho, com o pagamento e o PDF e o XML de cada uma). As notas vêm na MESMA leitura dos itens e dos
// empenhos e valem para a aba e para o resumo do alto (uma linha, e o selo vermelho se algum pagamento passou do previsto); o botão "Notas" de um empenho leva à aba já filtrada por ele.
// L4c (01/12/2026): a aba "Documentos" ganhou conteúdo (PDF assinado, nota de empenho, termo aditivo, garantia, ofício e comprovante de entrega, cada um ligável a UM registro da ata). Os documentos vêm
// na MESMA leitura e valem para a aba e para o resumo do alto; quem não tem a caixa "Ver valores" não recebe os que mostram valores (a página sabe só QUANTOS são) nem o PDF e o XML das notas.
// Todas as abas de dentro têm conteúdo agora: não sobrou aba que "chega numa etapa seguinte".
import React, { useEffect, useMemo, useState } from 'react';
import { mdiArrowLeft, mdiFileDocumentEditOutline, mdiFilePlusOutline, mdiLink, mdiOpenInNew } from '@mdi/js';
import { Abas, Botao, Faixa, Selo, hojeISO } from './Interface';
import { consumirDicaDeAbertura, copiarLinkDoRegistroComAviso } from './RegistroNoEndereco';
import { useFiltroNoEndereco } from './FiltroNoEndereco';
import { resumoDasEntregas } from './ContratosEntregas';
import {
  dataBR, diasAteOFim, familiaDaSituacao, familiaDaVigencia, fmtReais, nomeDoInstrumento, numeroLimpo, rotuloDaSituacao, rotuloDoTipo, textoDoPrazoDeEntrega, textoDosDias,
  type Instrumento,
} from './ContratosAtas';
import { resumoDosAditivos, textoDoResumoDeAditivos, type Aditivo, type AvisoDoAditivo, type TipoDeAditivo } from './ContratosAditivos';
import { resumoDasNotas, textoDoResumoDeNotas, type Nota } from './ContratosNotas';
import { resumoDosDocumentos, type DocumentoDaAta, type RegistrosDaAta } from './ContratosDocumentos';
import { contasDosItens, resumoDoSaldo, textoDoResumoDeSaldo, type Empenho, type ItemDoInstrumento } from './ContratosItens';
import { useDetalheDoInstrumento } from './ContratosItensDados';
import { ContratosItensTab } from './ContratosItensTab';
import { ContratosEmpenhosTab } from './ContratosEmpenhosTab';
import { ContratosHistoricoTab } from './ContratosHistoricoTab';
import { ContratosNotasTab } from './ContratosNotasTab';
import { ContratosDocumentosTab } from './ContratosDocumentosTab';
import { ModalDoAditivo } from './ContratosAditivosForm';
import { FLUXOS } from './FluxoEntrega';
import './contratos.css';
import type { Licitacao } from './DominioTipos';
import type { Livre } from './LivreTipos';

// 07/12/2026 (pedido do usuário): a ordem é itens, documentos, empenhos, notas e histórico, e a página abre na primeira (antes abria em "Empenhos e entregas")
const ABAS_DE_DENTRO = [
  { id: 'itens', rotulo: 'Itens e saldo' },
  { id: 'documentos', rotulo: 'Documentos' },
  { id: 'empenhos', rotulo: 'Empenhos e entregas' },
  { id: 'notas', rotulo: 'Notas fiscais' },
  { id: 'historico', rotulo: 'Histórico', titulo: 'Aditivos e prorrogação, e o histórico de tudo o que mudou' },
];
// listas vazias que não mudam de identidade: a página ainda não leu nada e não deve refazer as contas a cada desenho
const SEM_ITENS: ItemDoInstrumento[] = [];
const SEM_EMPENHOS: Empenho[] = [];
const SEM_ADITIVOS: Aditivo[] = [];
const SEM_NOTAS: Nota[] = [];
const SEM_DOCUMENTOS: DocumentoDaAta[] = [];

function Dado({ rotulo, children }: { rotulo: string; children: React.ReactNode }) {
  return <div className="acn-ct-dado"><dt>{rotulo}</dt><dd>{children}</dd></div>;
}

export function ContratoPagina({ instrumento: i, licitacao, verValores, erroValores, podeEditar, aoVoltar, aoEditar, aoCadastrarOutro, aoAbrirLicitacao, aoRelerInstrumento }: {
  instrumento: Instrumento;
  /** A licitação de origem; `null` se a lista dela ainda não chegou (os botões que dependem dela ficam desligados). */
  licitacao: Livre | null;
  verValores: boolean;
  erroValores?: string;
  /** Quem pode registrar itens e empenhos (o banco confere de novo ao gravar). */
  podeEditar: boolean;
  aoVoltar: () => void;
  aoEditar: () => void;
  aoCadastrarOutro: () => void;
  aoAbrirLicitacao: () => void;
  /** Os itens e os empenhos escrevem no histórico do instrumento: quem chama o relê, para a aba Histórico mostrar o fato novo. */
  aoRelerInstrumento: () => void;
}) {
  // a aba de dentro mora no endereço (`?aba=itens`); só vale enquanto o endereço é o da página de uma ata ou contrato (a janela de uma licitação aberta por cima não a mexe)
  const [aba, setAba] = useFiltroNoEndereco({ tela: 'licitacoes', registro: 'contrato', chave: 'aba', padrao: 'itens', validar: v => ABAS_DE_DENTRO.some(a => a.id === v) });
  // L5 (01/12/2026): o aviso de "pagamento atrasado" (painel Avisos) abre esta página já na aba "Notas fiscais" e, desde 07/12/2026 (a página deixou de abrir nela), o de prazo de entrega e o de ata sem empenho abrem em
  // "Empenhos e entregas". A troca de tela guardou a dica (de uso único, vale 15 s) e quem abre a página a consome ao montar;
  // com a página desta ata JÁ aberta ela não monta de novo, e o recado chega pelo evento que o botão "Abrir" do aviso dispara (o recado ainda está em `__acnDeepLink` enquanto o evento corre).
  useEffect(() => { const dica = consumirDicaDeAbertura('licitacoes', 'contrato', i.id); if (dica === 'notas' || dica === 'empenhos') setAba(dica); }, [i.id]);
  useEffect(() => {
    const aoAbrir = () => {
      const recado = window.__acnDeepLink as { contexto?: unknown; contextoId?: unknown } | null | undefined;
      if (!recado || String(recado.contextoId ?? '').toLowerCase() !== String(i.id).toLowerCase()) return;
      if (recado.contexto === 'contrato_pagamento') setAba('notas');
      else if (recado.contexto === 'contrato_entrega' || recado.contexto === 'contrato_sem_empenho') setAba('empenhos');
    };
    window.addEventListener('acn:abrir-registro', aoAbrir);
    return () => window.removeEventListener('acn:abrir-registro', aoAbrir);
  }, [i.id, setAba]);
  const hoje = hojeISO();
  const dias = diasAteOFim(i, hoje);
  const fluxo = i.fluxo_entrega ? FLUXOS.find(f => f.valor === i.fluxo_entrega)?.label || i.fluxo_entrega : '';
  const destino = [i.destino_cidade, i.destino_uf].filter(Boolean).join('/') + (i.destino_cep ? ` · CEP ${i.destino_cep}` : '');

  const { detalhe, carregando, erro, recarregar } = useDetalheDoInstrumento(i.id);
  const itens = detalhe ? detalhe.itens : SEM_ITENS;
  const empenhos = detalhe ? detalhe.empenhos : SEM_EMPENHOS;
  const aditivos = detalhe ? detalhe.aditivos : SEM_ADITIVOS;
  const notas = detalhe ? detalhe.notas : SEM_NOTAS;
  const documentos = detalhe ? detalhe.documentos : SEM_DOCUMENTOS;
  const documentosOcultos = detalhe ? detalhe.documentosOcultos : 0;
  // o que um documento pode apontar (a janela de documento e a coluna "Ligado a" leem daqui)
  const registros = useMemo<RegistrosDaAta>(() => ({ empenhos, aditivos, notas }), [empenhos, aditivos, notas]);
  // quem diz se esta pessoa vê o preço é o banco (ele só devolve o preço a quem pode); antes da leitura vale o que a tela já sabe
  const comPrecos = detalhe ? detalhe.veValores : verValores;
  const resumo = useMemo(() => resumoDoSaldo(contasDosItens(itens, empenhos), empenhos), [itens, empenhos]);
  const saldo = textoDoResumoDeSaldo(resumo);
  const entregas = useMemo(() => resumoDasEntregas(empenhos, hoje), [empenhos, hoje]);
  const resumoDeAditivos = useMemo(() => resumoDosAditivos(aditivos), [aditivos]);
  const resumoDeNotas = useMemo(() => resumoDasNotas(notas, hoje), [notas, hoje]);
  const resumoDeDocumentos = useMemo(() => resumoDosDocumentos(documentos, documentosOcultos), [documentos, documentosOcultos]);
  // o empenho escolhido no filtro da aba "Notas fiscais" (o botão "Notas" de cada empenho o põe e abre a aba)
  const [empenhoDasNotas, setEmpenhoDasNotas] = useState('');
  // a janela do aditivo: `aditivo` nulo = registrar um novo (com `tipo` se o botão já sabia: a faixa "Registrar prorrogação"); com ele, ver, corrigir os textos e cancelar
  const [aditivoAberto, setAditivoAberto] = useState<{ aditivo: Aditivo | null; tipo: '' | TipoDeAditivo } | null>(null);
  const [avisoDoAditivo, setAvisoDoAditivo] = useState<{ nome: string; avisos: AvisoDoAditivo[] } | null>(null);
  const depoisDeGravar = () => { recarregar(); aoRelerInstrumento(); };
  // o aditivo de prazo muda o fim da vigência e o carimbo da ata: por isso relê também a ata, e não só os itens e os aditivos
  const depoisDeGravarAditivo = (avisos: AvisoDoAditivo[], nome: string) => {
    setAditivoAberto(null);
    setAvisoDoAditivo(avisos.length ? { nome, avisos } : null);
    depoisDeGravar();
  };
  const abas = ABAS_DE_DENTRO.map(a => (detalhe && a.id === 'empenhos' ? { ...a, contagem: resumo.empenhos } : detalhe && a.id === 'itens' ? { ...a, contagem: resumo.itens }
    : detalhe && a.id === 'notas' ? { ...a, contagem: resumoDeNotas.ativas } : detalhe && a.id === 'documentos' ? { ...a, contagem: resumoDeDocumentos.ativos } : a));

  return (
    <section className="acn-ct-pagina" aria-label={nomeDoInstrumento(i)}>
      <div className="acn-ct-cab">
        <Botao pequeno variante="discreto" icone={mdiArrowLeft} onClick={aoVoltar}>Voltar para Contratos e Atas</Botao>
        <div className="acn-ct-cab-acoes">
          <Botao pequeno variante="discreto" icone={mdiLink} title="Copiar o link desta ata ou contrato" aria-label="Copiar o link desta ata ou contrato"
            onClick={() => copiarLinkDoRegistroComAviso('licitacoes', 'contrato', i.id, 'da ata ou do contrato', aba !== 'itens' ? { aba } : undefined)} />
          <Botao pequeno icone={mdiOpenInNew} onClick={aoAbrirLicitacao} disabled={!licitacao} title={licitacao ? 'Abrir a licitação de origem' : 'A licitação ainda está carregando'}>Abrir a licitação</Botao>
          <Botao pequeno icone={mdiFilePlusOutline} onClick={aoCadastrarOutro} disabled={!licitacao} title="Cadastrar outra ata ou contrato da mesma licitação">Outro instrumento desta licitação</Botao>
          <Botao pequeno variante="primario" icone={mdiFileDocumentEditOutline} onClick={aoEditar}>Editar</Botao>
        </div>
      </div>

      <header className="acn-ct-titulo">
        <h2>{nomeDoInstrumento(i)}</h2>
        <div className="acn-ct-selos">
          <Selo familia={familiaDaSituacao(i.situacao)}>{rotuloDaSituacao(i.situacao)}</Selo>
          {i.situacao === 'em_vigor' && <Selo familia={familiaDaVigencia(i, hoje)}>{textoDosDias(dias)}</Selo>}
          <Selo familia="neutro" ponto={false}>{i.empresa}</Selo>
          {i.tipo === 'ata_srp' && i.aceita_adesao && <Selo familia="info" ponto={false}>Aceita adesão</Selo>}
          {detalhe && resumo.itens > 0 && resumo.esgotados >= resumo.itens && <Selo familia="info" ponto={false}>Saldo esgotado</Selo>}
          {detalhe && entregas.atrasados > 0 && <Selo familia="erro">{entregas.atrasados === 1 ? 'Entrega atrasada' : `${entregas.atrasados} entregas atrasadas`}</Selo>}
          {detalhe && resumoDeNotas.atrasadas > 0 && <Selo familia="erro">{resumoDeNotas.atrasadas === 1 ? 'Pagamento atrasado' : `${resumoDeNotas.atrasadas} pagamentos atrasados`}</Selo>}
        </div>
        <p className="acn-ajuda">
          {rotuloDoTipo(i.tipo)}{i.orgao_gerenciador ? ` · ${i.orgao_gerenciador}` : ''}
          {licitacao ? ` · licitação ${licitacao.numero || ''}` : ''}
        </p>
      </header>

      {i.situacao === 'em_vigor' && dias !== null && dias < 0 && (
        <Faixa tom="erro" acao={podeEditar && detalhe ? <Botao pequeno onClick={() => setAditivoAberto({ aditivo: null, tipo: 'prazo' })}>Registrar prorrogação</Botao> : undefined}>
          A vigência acabou em {dataBR(i.vigencia_fim)} e o instrumento continua "em vigor". Registre a prorrogação (aditivo de prazo) ou encerre.
        </Faixa>
      )}
      {avisoDoAditivo && (
        <Faixa tom="erro" acao={<Botao pequeno onClick={() => setAvisoDoAditivo(null)}>Entendi</Botao>}>
          <strong>{avisoDoAditivo.nome}: gravado, mas atenção.</strong>
          <ul className="acn-ct-avisos">{avisoDoAditivo.avisos.map((a, n) => <li key={`${a.codigo}-${n}`}>{a.texto}</li>)}</ul>
        </Faixa>
      )}
      {verValores && erroValores && <Faixa tom="atencao">Não foi possível ler o valor global ({erroValores}). Ele não aparece aqui, mas isso não quer dizer que seja zero.</Faixa>}

      <dl className="acn-ct-dados">
        <Dado rotulo="Vigência">
          {i.vigencia_inicio ? `${dataBR(i.vigencia_inicio)} a ` : 'até '}{dataBR(i.vigencia_fim)}{i.prorrogavel ? ' · pode ser prorrogada' : ''}
          {resumoDeAditivos.vigenciaOriginal ? ` · prorrogada (ia até ${dataBR(resumoDeAditivos.vigenciaOriginal)})` : ''}
        </Dado>
        {detalhe && resumoDeAditivos.ativos > 0 && <Dado rotulo="Aditivos">{textoDoResumoDeAditivos(resumoDeAditivos)}</Dado>}
        {/* 07/12/2026 (pedido do usuário): o saldo subiu para o começo do quadro; a data de assinatura (segue em "Editar") e o resumo dos documentos (a aba "Documentos" já conta) saíram daqui */}
        {detalhe && <Dado rotulo="Saldo dos itens">{saldo.vazio ? 'Sem itens cadastrados' : `${saldo.principal} · ${saldo.detalhe}`}</Dado>}
        <Dado rotulo="Prazo de entrega">{textoDoPrazoDeEntrega(i)}</Dado>
        <Dado rotulo="Fluxo de entrega">{fluxo || '—'}</Dado>
        <Dado rotulo="Destino">{destino.trim() || '—'}</Dado>
        <Dado rotulo="Esfera">{i.esfera ? i.esfera[0].toUpperCase() + i.esfera.slice(1) : '—'}</Dado>
        {i.tipo === 'ata_srp' && <Dado rotulo="Limites de adesão">{i.limite_adesao_pct !== null || i.limite_adesoes_total_x !== null
          ? `${i.limite_adesao_pct !== null ? `${numeroLimpo(i.limite_adesao_pct)}% por órgão` : '—'} · ${i.limite_adesoes_total_x !== null ? `${numeroLimpo(i.limite_adesoes_total_x)}× no total` : '—'}` : '—'}</Dado>}
        <Dado rotulo="Responsável">{i.responsavel_nome || 'Ninguém em especial (o aviso vai ao perfil Licitações)'}</Dado>
        {verValores && <Dado rotulo="Valor global">{i.valor_global === undefined ? '—' : fmtReais(i.valor_global)}</Dado>}
        {detalhe && entregas.ativos > 0 && (
          <Dado rotulo="Entregas">
            {entregas.abertos === 0
              ? `Tudo o que foi empenhado já foi entregue (${entregas.entregas} ${entregas.entregas === 1 ? 'entrega' : 'entregas'})`
              : `${entregas.abertos} de ${entregas.ativos} ${entregas.ativos === 1 ? 'empenho' : 'empenhos'} com item por entregar${entregas.atrasados ? ` · ${entregas.atrasados} com o prazo vencido` : ''}`}
          </Dado>
        )}
        {detalhe && resumoDeNotas.ativas > 0 && (
          <Dado rotulo="Notas fiscais">
            {textoDoResumoDeNotas(resumoDeNotas)}{comPrecos && resumoDeNotas.faturado > 0 ? ` · faturado ${fmtReais(resumoDeNotas.faturado)}` : ''}
          </Dado>
        )}
        {i.observacao && <Dado rotulo="Observação">{i.observacao}</Dado>}
      </dl>

      <Abas ativa={aba} onChange={setAba} itens={abas} />
      <div className="acn-ct-painel" role="region" aria-label={ABAS_DE_DENTRO.find(a => a.id === aba)?.rotulo}>
        {aba === 'empenhos' ? (
          <ContratosEmpenhosTab instrumento={i} itens={itens} empenhos={empenhos} notas={notas} verValores={comPrecos} podeEditar={podeEditar}
            carregando={carregando} erro={erro} aoRecarregar={depoisDeGravar} aoIrParaItens={() => setAba('itens')}
            aoVerNotas={id => { setEmpenhoDasNotas(id); setAba('notas'); }} />
        ) : aba === 'itens' ? (
          <ContratosItensTab instrumento={i} itens={itens} empenhos={empenhos} aditivos={aditivos} verValores={comPrecos} podeEditar={podeEditar}
            carregando={carregando} erro={erro} aoRecarregar={depoisDeGravar} />
        ) : aba === 'notas' ? (
          <ContratosNotasTab instrumento={i} empenhos={empenhos} notas={notas} verValores={comPrecos} podeEditar={podeEditar} carregando={carregando} erro={erro} pronto={!!detalhe}
            empenhoFiltro={empenhoDasNotas} aoMudarEmpenhoFiltro={setEmpenhoDasNotas} aoRecarregar={depoisDeGravar} />
        ) : aba === 'documentos' ? (
          <ContratosDocumentosTab instrumento={i} registros={registros} documentos={documentos} ocultos={documentosOcultos} verValores={comPrecos} podeEditar={podeEditar}
            carregando={carregando} erro={erro} pronto={!!detalhe} aoRecarregar={depoisDeGravar} />
        ) : (
          <ContratosHistoricoTab instrumento={i} itens={itens} aditivos={aditivos} carregando={carregando} erro={erro} podeEditar={podeEditar} pronto={!!detalhe}
            aoRecarregar={depoisDeGravar} aoRegistrar={() => setAditivoAberto({ aditivo: null, tipo: '' })} aoAbrir={a => setAditivoAberto({ aditivo: a, tipo: '' })} />
        )}
      </div>

      {aditivoAberto && detalhe && (
        <ModalDoAditivo instrumento={i} itens={itens} empenhos={empenhos} aditivos={aditivos} aditivo={aditivoAberto.aditivo} tipoInicial={aditivoAberto.tipo} podeEditar={podeEditar}
          aoConcluir={depoisDeGravarAditivo} aoAtualizar={depoisDeGravar} aoReler={() => { setAditivoAberto(null); depoisDeGravar(); }} aoFechar={() => setAditivoAberto(null)} />
      )}
    </section>
  );
}
