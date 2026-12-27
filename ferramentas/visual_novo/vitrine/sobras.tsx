// VITRINE das janelas que mudaram na etapa 31, com dados INVENTADOS: sobras.html#<janela> (?escuro liga o modo escuro). Quem usa: teste_sobras.cjs, que responde às leituras.
import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/ibm-plex-sans/latin-400.css';
import '@fontsource/ibm-plex-sans/latin-600.css';
import '@fontsource/ibm-plex-sans/latin-700.css';
import '../../../src/index.css';
import '../../../src/design.css';
import '../../../src/visual-novo.css';
import '../../../src/visual-novo-campos.css';
import '../../../src/responsivo.css';
import casca from '../../../src/DashboardTab.tsx?raw';
import { FeedbackRaiz, mostrarAviso, confirmar, pedirTexto, escolher, perguntarSaida } from '../../../src/Feedback';
import { iniciarContrasteEscuro } from '../../../src/ContrasteEscuro';
import { iniciarJanelaFecharFora } from '../../../src/JanelaFecharFora';
import { iniciarTabelasResponsivas } from '../../../src/TabelaCartoes';
import { Botao, MenuAcoes } from '../../../src/Interface';
import { CancelamentosEsperando } from '../../../src/CancelamentoVendaTela';
import { ChegadaDoLote } from '../../../src/ChegadaDoLoteTela';
import { BlocoPrometida } from '../../../src/DataPrometidaTela';
import { OpExcluidaModal } from '../../../src/OpsExcluidas';
import { ModalComprasDaOS } from '../../../src/ComprasLigadas';
import { ClienteCriarRapidoModal, ClienteBuscaModal } from '../../../src/ClienteUtils';
import { ModalSolicitarCompra } from '../../../src/SolicitacaoCompra';
import { ModalCadastrarVeiculo } from '../../../src/VeiculoCadastro';

const css = [...casca.matchAll(/`([^`]*\.acn-main \{ flex:1[^`]*)`/g)].map(m => m[1]).join('\n');
document.head.appendChild(Object.assign(document.createElement('style'), { textContent: css }));
if (location.search.includes('escuro')) document.body.classList.add('dark');
iniciarContrasteEscuro(); iniciarJanelaFecharFora(); iniciarTabelasResponsivas();
const w = window as unknown as Record<string, unknown>;
Object.assign(w, { mostrarAviso, confirmar, pedirTexto, escolher, perguntarSaida });
window.alert = (t?: unknown) => mostrarAviso(t);

type P<C extends (p: never) => unknown> = Parameters<C>[0];
const eu = { id: 'u1', nome: 'Pessoa Inventada', email: 'pessoa@teste.invalid', perfil: 'Admin', abas_permitidas: null, ver_valores: true, ativo: true } as unknown as P<typeof BlocoPrometida>['usuario'];
const op = { id: 'op1', opl: 'A9001.2612/01', cliente_nome: 'PREFEITURA INVENTADA', status_geral: 'Em Espera PCP', fluxo_entrega: 'adaptacao_matriz', tipo_projeto: 'Viatura', modelo: 'Carro Inventado', chassi: '9BTESTE0000000001', placa: 'TST1A23',
  data_prometida: '2027-01-20', prometida_dias: null, data_prevista_entrega: '2027-01-15', veiculo_chegou_em: null, responsavel_comercial: 'Pessoa Inventada', itens_vendidos: [{ quantidade: 2, nome: 'SIRENE INVENTADA' }],
  cancel_pedido_em: '2026-12-26T12:00:00Z', cancel_pedido_motivo: 'o cliente desistiu da compra', quemPediu: 'Outra Pessoa',
  excluida_por: 'Pessoa Inventada', excluida_em: '2026-12-20T13:00:00Z', excluida_motivo: 'aberta em dobro', excluida_status_anterior: 'Em Espera PCP', excluida_desligado: { desligados: ['1 reserva de estoque solta'], avisos: ['1 compra em andamento'] } } as unknown as P<typeof OpExcluidaModal>['op'];
const veiculo = { id: 'v1', tipo: 'carros', marca: 'Marca', modelo: 'Carro Inventado', nome_exibicao: 'Carro Inventado', ano_de: 2022, ano_ate: 2024, observacoes: '', criado_por_nome: 'Pessoa Inventada' };

function Cena() {
  const [aberta, setAberta] = useState(true), qual = location.hash.slice(1), fechar = () => { w.fechou = true; setAberta(false); };
  if (!aberta) return <p>fechada</p>;
  switch (qual) {
    case 'cancelamentos': return <CancelamentosEsperando currentUser={eu} onRespondido={() => { w.respondeu = true; }} pedidos={{ erro: '', lista: [op, { ...op, id: 'op2', opl: 'A9002.2612' }] } as unknown as P<typeof CancelamentosEsperando>['pedidos']} />;
    case 'chegada': return <ChegadaDoLote opl={op} usuario={eu} />;
    case 'prometida': return <BlocoPrometida opl={op} usuario={eu} />;
    case 'excluida': return <OpExcluidaModal op={op} onClose={fechar} />;
    case 'comprasos': return <ModalComprasDaOS os={{ id: 'os1', numero_os: 'OS-0931/2026', cliente_nome: 'PREFEITURA INVENTADA', status: 'Em Execução' }} currentUser={eu} onClose={fechar} />;
    case 'cliente': return <ClienteCriarRapidoModal nomeInicial="Cliente Novo" tipoInicial="PF" onSelect={c => { w.escolheu = c; }} onClose={fechar} />;
    case 'buscacliente': return <ClienteBuscaModal onSelect={c => { w.escolheu = c; }} onClose={fechar} onCriar={() => { w.criar = true; }} />;
    case 'compra': return <ModalSolicitarCompra currentUser={eu} titulo="Solicitar compra para a OP A9001.2612" subtitulo="O pedido vai para o Compras ligado a esta OP." origemSetor="Comercial" unidadesDoLote={10} itensVendidos={[{ nome: 'SIRENE INVENTADA', quantidade: 1 }]} onClose={fechar} />;
    case 'veiculo': return <ModalCadastrarVeiculo currentUser={eu} aoFechar={fechar} aoSalvar={v => { w.salvou = v; }} />;
    case 'veiculoeditar': return <ModalCadastrarVeiculo currentUser={eu} veiculo={veiculo} aoFechar={fechar} />;
    default: return <div><Botao>Um botão</Botao><MenuAcoes itens={[{ rotulo: 'Abrir', onClick: () => {} }, { rotulo: 'Excluir', perigo: true, onClick: () => {} }] as unknown as P<typeof MenuAcoes>['itens']} /></div>;
  }
}
createRoot(document.getElementById('root')!).render(
  <div className="acn-app"><div className="acn-coluna"><main className="acn-main"><div className="acn-vn" id="tela"><Cena /></div></main></div><FeedbackRaiz /></div>
);
