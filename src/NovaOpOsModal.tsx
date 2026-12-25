// ─────────────────────────────────────────────────────────────────────────────
// NovaOpOsModal — criação centralizada de OP (Ordem de Produção) ou OS
// Pode ser chamado de qualquer aba: Comercial/CRM, card CRM, SAC, etc.
// ─────────────────────────────────────────────────────────────────────────────
import React, { useState, useEffect, useRef } from 'react';
import { bancoOp as supabase, bancoCrm } from './banco';
import { enviarArquivoPrivado } from './ArquivoPrivado';   // 26/11/2026 (plano do bucket privado, B2)
import { LinkDeArquivo, GrupoDeArquivos } from './ArquivoPrivadoTela';   // 26/11/2026 (plano do bucket privado, B2)
import { explicarErroDoBanco } from './ErroDoBanco';
import { explicarErroDeEnvio } from './ErroDeArquivo';
import { EXT_PLANILHAS, contentTypeUpload } from './FormatosArquivo';
import { ClienteAutocomplete } from './ClienteUtils';
import { FLUXOS, UFS, soEnvio, TIPO_VENDA_ENVIO, fluxoEfetivo, terminaEmEnvio, FLUXO_SO_TERCEIROS_DEF, soTerceiros } from './FluxoEntrega';
import { abrirServicosDaOp, erroDoServicoDaOp } from './TerceirosDaOp';
import { ehEnvioDeMaterial, ehFluxoDeAdaptacao, setorPadraoDaVenda } from './SeparacaoEnvio';
import { ehTipoRadio, formTemVeiculo, modoDoVeiculoDoTipo, statusInicialDaOpNova, naoPassaPeloPcp, rotaDoRadioSemVeiculo, eventoDaOpDireta } from './RadioSemVeiculo';   // 01/12/2026
import { ColaboradorSelect } from './ColaboradorSelect';
import { DEPTOS } from './RhDepartamentos';
import { dividirValorEmUnidades } from './AcnTabShared';
import { ORIGENS, origemDeOportunidade } from './OrigemVenda';
import { GruposLoteMisto, grupoInicial, validarGrupos, unidadesDosGrupos, LETRA, type GrupoLote } from './LoteMisto';
import { ItensVendidosEditor, itensQueParecemTotalDoLote, itensDaFormacao } from './OpItens';
import { itensDaVendaPorCarro, redividir, semDividir, semMarcaDaFormacao, avisoDosItensDaFormacao, temPvValido, type FormacaoUsada } from './VendaGanha';
import { resolverAvisoSemOp } from './VendaGanhaDados';
import { itensPreenchidos, type ItemDemanda } from './DemandaItens';
import { conferirCodigosDosItens, fraseItensSemCodigo } from './ItensComCodigo';
import { hojeISO, Botao, Faixa } from './Interface';
import { CampoTelefone } from './CampoTelefone';
import { lerValorDigitado } from './LerValor';
import { PerguntaSomarFrete } from './FreteCobradoTela';
import { usePercentualDoFrete } from './FreteCobradoDados';
import { somenteDigitos, erroDosDias, diasParaGravar, somarDias, dataBr } from './ChegadaDoVeiculo';
import { quemExecutaValido, statusInicialDaOsDoCrm, numeroPvParaOS, demandaDeExecucaoDaOsDoCrm, ROTULOS_QUEM_EXECUTA } from './SacFluxo';
import { mostrarAviso, confirmar } from './Feedback';
import { SelectVeiculo } from './VeiculoCadastro';
import { carregarVeiculos } from './Veiculos';
import { modoDoVeiculoOuErro } from './ConfigEstrutura';
import FotosVeiculo from './FotosVeiculo';
import { PerguntasDaVenda, respostasDaUnidade, gravarConfiguracaoDaOp } from './PerguntasDaVenda';
import { recusaPorPerguntasDoCarro, listaEmTexto } from './OpObrigatorios';
import { exigeEnderecoCompleto, enderecoQueFalta } from './EnderecoEntrega';
import { CampoCep } from './CampoCep';
import { conferirCepAntesDeSalvar, cepParaGravar } from './Cep';
import { FLUXO_MISTO, ROTULO_FLUXO_MISTO, validarFluxosDosGrupos, ajustarOpPeloFluxoDoGrupo, dividirSoEntreElegiveis, grupoEhDeEnvio, grupoPrecisaFrete, resumoDosFluxos } from './FluxoMisto';
import { CampoMoeda } from './CampoMoeda';
import { fluxoPedeDocumentoDoCliente, formatarDocumento, documentoParaGravar, erroDoDocumentoDoCliente } from './ClienteDocumentoOp';   // 27/11/2026
import type { UsuarioLogado } from './UsuarioLogado';
import { TelaSobDemanda, telaSobDemanda } from './CarregarTela';
import type { Opl } from './OpTipo';
import type { Livre } from './LivreTipos';
import { TIPOS_SERVICO_TERCEIRO } from './TiposDeServicoDaVenda';

const QuadroRemessaDaOp = telaSobDemanda(() => import('./FiscalVeiculosOp'));

// ─── Upload inline de anexos (pós-criação da OP) ─────────────────────────────
function UploadAnexosInline({ oplId, oplNumero, currentUser }: { oplId: string; oplNumero: string; currentUser: UsuarioLogado }) {
  const [arquivos, setArquivos] = useState<{nome:string;url:string}[]>([]);
  const [uploading, setUploading] = useState(false);
  // 7.x (14/10/2026): arquivo que não subiu (ou que subiu e não foi registrado na OP) aparecia como se nada tivesse acontecido, ou pior, como "✅" na lista
  const [falhas, setFalhas] = useState<string[]>([]);
  const ref = useRef<HTMLInputElement>(null);

  const upload = async (files: FileList) => {
    setUploading(true);
    setFalhas([]);
    const novasFalhas: string[] = [];
    for (let i = 0; i < files.length; i++) {
      const f = files[i];
      const safe = oplNumero.replace(/[^a-zA-Z0-9-]/g, '_');
      const safeName = f.name.replace(/[^a-zA-Z0-9_\-\.]/g, '_').slice(0, 100);
      const path = `opl-anexos/${safe}/${Date.now()}_${safeName}`;
      const ct = contentTypeUpload(f);
      // bucket privado (plano do bucket privado, B2, 26/11/2026): o banco guarda "privado:<caminho>"
      const { valor: valorPriv, erro: error } = await enviarArquivoPrivado(path, f, ct);
      if (error || !valorPriv) { novasFalhas.push(`${f.name}: não foi enviado — ${explicarErroDeEnvio(error, f)}`); continue; }
      const { error: errReg } = await supabase.from('opl_anexos').insert({
        opl_id: oplId, opl_numero: oplNumero, setor: 'Comercial',
        tipo: f.type.startsWith('image/') ? 'foto' : 'documento',
        nome: f.name, url: valorPriv, criado_por: currentUser?.nome,
      });
      if (errReg) { novasFalhas.push(`${f.name}: foi enviado, mas não ficou registrado na OP (${errReg.message}) — os outros setores não vão ver.`); continue; }
      setArquivos(prev => [...prev, { nome: f.name, url: valorPriv }]);
    }
    setFalhas(novasFalhas);
    if (ref.current) ref.current.value = '';
    setUploading(false);
  };

  return (
    <div>
      <label className={'acn-nop-up' + (uploading ? ' enviando' : '')}>
        {uploading ? 'Enviando...' : '📎 Selecionar Arquivos'}
        <input ref={ref} type="file" multiple disabled={uploading}
          accept={`.pdf,.doc,.docx,${EXT_PLANILHAS},.png,.jpg,.jpeg,.txt`}
          onChange={e => { if (e.target.files?.length) upload(e.target.files); }}
          className="acn-nop-oculto" />
      </label>
      {falhas.length > 0 && (
        <div className="acn-nop-falhas">
          {falhas.map((m, i) => <div key={i}>⚠️ {m}</div>)}
        </div>
      )}
      {arquivos.length > 0 && (
        <GrupoDeArquivos zip="Documentos da OP">
        <div className="acn-nop-arqs">
          {arquivos.map((a,i) => (
            <div key={i} className="acn-nop-arq">
              <span>✅</span>
              <LinkDeArquivo nome={a.nome} valor={a.url} className="acn-nop-arq-lnk">{a.nome}</LinkDeArquivo>
            </div>
          ))}
        </div>
        </GrupoDeArquivos>
      )}
    </div>
  );
}

// Fluxo de entrega (rota da venda) — decide em qual fila a OP cai depois.
// Tipo de Projeto diz O QUE e o produto. Como e entregue passou a ser o
// Fluxo de Entrega (FluxoEntrega.ts), entao 'Execucao por Terceiro',
// 'Envio de Material para Terceiro' e 'Envio de Produto Vendido' sairam
// daqui: eram rota, nao produto, e manter os dois criterios faria eles
// divergirem (tipo dizendo envio e fluxo dizendo adaptacao, por exemplo).
// OPs antigas com esses valores continuam validas - ver TIPO_LEGADO abaixo.
const TIPOS_PROJETO = [
  { emoji:'🚔', label:'Transformacao Veicular Ostensiva' },
  { emoji:'🥷', label:'Transformacao Veicular Discreta' },
  { emoji:'📻', label:'Radio' },
  { emoji:'📦', label:'Modulo Expansivel' },
  { emoji:'🧰', label:'Venda para Envio' },
  { emoji:'⚓', label:'Flutuante' },
  { emoji:'🔧', label:'Manutencao' },
  { emoji:'⚠️', label:'Garantia' },
  { emoji:'📋', label:'Orcamento' },
  { emoji:'🔀', label:'Demanda Direta para Engenharia' },
  { emoji:'🚚', label:'Reboque' },
];

const TIPOS_OS = [
  'Manutenção Corretiva',
  'Manutenção Preventiva',
  'Instalação',
  'Visita Técnica',
  'Treinamento',
  // 'Garantia' saiu em 27/10/2026 (PLANO_SAC_FLUXO.md, S1): a OS de garantia nasce da ficha da aba Garantia (Gerar OS) ou da Nova OS do SAC com a ficha escolhida; pelo card do CRM ela abriria sem ficha
  'Suporte Remoto',
  'Outro',
];

const VAZIO = {
  tipo:          'OP',   // 'OP' | 'OS'
  empresa:       '',     // 'ACN' | 'Detech'; 0.3 (PLANO_COMERCIAL, 24/12/2026): sem resposta não vale ACN, a pessoa escolhe

  // ── Campos OP ────────────────────────────────────────────────────────────
  pedido_venda:           '',   // 4 dígitos — gera o número da OP automaticamente
  opl:                    '',   // derivado: PPPP.YYMMM  (ou PPPP.YYMMM/01, /02...)
  tipo_projeto:           'Transformacao Veicular Ostensiva',
  origem_venda:           '',   // 'licitacao' | 'venda_direta' — obrigatório (Kanban e Painel TV)
  fluxo_entrega:          '',   // obrigatório: decide se cai na Adaptação, na Fabricação ou vai direto pra envio
  destino_cidade:         '',
  destino_uf:             '',
  destino_cep:            '',
  // endereço completo: obrigatório em Venda para Envio com frete CIF (EnderecoEntrega.ts)
  destino_logradouro:     '',
  destino_numero:         '',
  destino_bairro:         '',
  destino_complemento:    '',
  destino_destinatario:   '',
  destino_telefone:       '',
  chassi:                 '',
  placa:                  '',   // sempre ativo
  modelo:                 '',
  veiculo_id:             '',
  quantidade:             1,
  veiculos:               [] as {chassi:string, placa:string, modelo:string, veiculo_id?:string}[], // para desmembramento
  valor_total:            '',
  frete_responsavel:      '',   // 'CIF' (empresa paga) | 'FOB' (cliente paga) — só Venda para Envio
  // 09/12/2026 (pedido do Matheus): o frete cotado pela Logística soma ao valor cobrado do cliente? null = ainda não respondeu (obrigatório em toda OP com frete, CIF ou FOB)
  somar_frete:            null as boolean | null,
  valor_mao_de_obra:      '',
  valor_mao_de_obra_serralheria: '',
  prazo_entrega:          '',
  // 24/11/2026: na OP que passa pela adaptação o Comercial não digita a data de entrega, e sim QUANTOS DIAS a fábrica leva da chegada do veículo até a conclusão (número inteiro livre); a data sai da chegada + esses dias (gatilho do banco, ver ChegadaDoVeiculo.ts)
  prazo_dias_apos_chegada: '',
  prazo_garantia:         '',   // texto livre: "12 meses a partir da entrega", etc.
  data_chegada_veiculo:   '',
  observacoes:            '',

  // ── Serviço de Terceiro ───────────────────────────────────────────────────
  servico_terceiro:        false,
  tipos_servico_terceiro:  [] as string[], // múltiplos tipos
  obs_servico_terceiro:    '',

  // ── Resumo dos Serviços ───────────────────────────────────────────────────
  resumo_servicos:        '',
  // O que foi vendido (obrigatório na OP): informa o PCP (a Engenharia só recebe pedidos de desenvolvimento, desde a Etapa 18). No lote, por unidade.
  itens_vendidos:         [] as ItemDemanda[],
  fotos_veiculo:          [] as Livre[],   // como o carro chegou
  licitacao_id:           null as string | null,   // vem do prefill da Licitação (formação ligada a ela)

  // ── Campos OS ────────────────────────────────────────────────────────────
  tipo_servico:           'Manutenção Corretiva',
  descricao_problema:     '',
  equipamento:            '',
  numero_serie:           '',
  quem_executa:           'laboratorio',   // S3 (29/10/2026): 'laboratorio' (demanda de execução) ou 'sac' (o SAC conclui); ver SacFluxo.ts

  // ── Comum ─────────────────────────────────────────────────────────────────
  cliente_nome:           '',
  _cliente_id:            null as string | null,
  // 27/11/2026 (pedido do Financeiro): CPF/CNPJ do cliente, obrigatório no fluxo de envio de material (o frete é cotado com ele); `_doc_auto` marca o que veio do cadastro, para sumir se a pessoa trocar o cliente
  cliente_documento:      '',
  _doc_auto:              false,
  responsavel:            '',
  data_entrada:           hojeISO(),
};

interface Props {
  isOpen:            boolean;
  onClose:           () => void;
  onSaved?:          (record: Opl, tipo: 'op' | 'os') => void;
  currentUser:       UsuarioLogado;
  crmCard?:          Livre | null; // card CRM para pré-preenchimento e vínculo
  // 03/11/2026 (aba Vendas do Telecom): o que a OP já vem escolhida (ex.: tipo Rádio e fluxo de envio de material). Vale por cima dos dados do card e abaixo do prefill de licitação; sem isto o modal abre como sempre.
  padroes?:          unknown;
}

// A leitura do valor digitado (7.x, 14/10/2026) mora em LerValor.ts desde 15/10/2026, para a tela de demandas usar a mesma regra; continua exportada daqui.
export { lerValorDigitado };

// Número da OS no padrão do SAC ("OS-0038/2026"). Mesma regra de SacTab.tsx (gerarNumeroOS): primeiro a função atômica do banco; se ela falhar, maior número do ano + 1.
async function gerarNumeroOS(): Promise<string> {
  const { data: rpcData, error: rpcErr } = await supabase.rpc('proximo_numero_os');
  if (!rpcErr && rpcData) return rpcData as string;
  const ano = new Date().getFullYear();
  const { data } = await supabase.from('sac_ordens_servico').select('numero_os').like('numero_os', `OS-%-${ano}`);
  let max = 0;
  for (const row of (data || [])) {
    const m = row.numero_os?.match(/^OS-(\d+)\//);
    if (m) { const n = parseInt(m[1], 10); if (n > max) max = n; }
  }
  return `OS-${String(max + 1).padStart(4, '0')}/${ano}`;
}

export default function NovaOpOsModal({ isOpen, onClose, onSaved, currentUser, crmCard, padroes }: Props) {
  const [form, setForm]       = useState({ ...VAZIO });
  // Venda para Envio já define a rota (envio de material): o campo Fluxo de
  // Entrega some e tudo que depende do fluxo usa este valor.
  const ehVendaEnvio = form.tipo_projeto === TIPO_VENDA_ENVIO;
  // FLUXO MISTO (26/10/2026, PLANO_FLUXO_MISTO.md): a venda tem unidades adaptadas aqui e unidades enviadas; cada grupo do lote escolhe o seu fluxo e cada unidade vira uma OP /NN com o fluxo do grupo.
  // "misto" é só uma opção da tela (nunca gravada): para o resto do formulário a venda não tem um fluxo único, então `fluxoEf` fica vazio e o que depende do fluxo (frete, endereço, veículo) passa a valer POR GRUPO.
  // RÁDIO SEM VEÍCULO (pedido do usuário em 01/12/2026, RadioSemVeiculo.ts): no tipo Rádio o veículo é opcional e o Fluxo de Entrega continua sendo escolhido. Sem veículo do catálogo,
  // a OP em envio de material nasce direto na fila do Telecom e a em adaptação (matriz ou externa) também, mas dali segue para a liberação do Comercial, sem frete; nas duas ela
  // não passa pelo PCP. Escolher um veículo (ou outro fluxo) devolve a OP ao caminho de sempre. `rotaDoRadio` só diz qual caminho vale agora, para a faixa e o aviso desta janela.
  const ehRadio = ehTipoRadio(form.tipo_projeto);
  const ehFluxoMisto = !ehVendaEnvio && form.fluxo_entrega === FLUXO_MISTO;
  const fluxoEf = ehFluxoMisto ? '' : fluxoEfetivo(form.tipo_projeto, form.fluxo_entrega);
  const rotaDoRadio = form.tipo === 'OP' && !ehVendaEnvio && !ehFluxoMisto
    ? rotaDoRadioSemVeiculo({ tipo_projeto: form.tipo_projeto, fluxo_entrega: fluxoEf, veiculo_id: formTemVeiculo(form) ? 'escolhido' : null })
    : null;

  // O formulário se adapta ao tipo de venda: adaptação precisa do veículo, envio
  // nem sempre. Quem decide é a Administração (Etapa 7.2, 28/09/2026).
  // 'oculto' = a venda não leva veículo (só aviso, 03/12/2026: o modelo digitado à mão saiu); nos outros, o select de
  // veículo do catálogo, de onde vem o modelo — os dois juntos eram a mesma informação pedida duas vezes.
  // Exceção (01/12/2026): no tipo Rádio o veículo é sempre opcional, qualquer que seja o fluxo (`modoDoVeiculoDoTipo`).
  const [modoVeiculoDoFluxo, setModoVeiculo] = useState('opcional');
  // 7.x (14/10/2026): se a leitura da regra do veículo falhasse, ela voltava "opcional" em silêncio e a OP saía sem o veículo que a Administração exige; agora a falha aparece e barra o salvar até dar certo
  const [modoErro, setModoErro] = useState<string | null>(null);
  const [modoPronto, setModoPronto] = useState(false);
  const [tentativaModo, setTentativaModo] = useState(0);
  useEffect(() => {
    let vivo = true;
    setModoPronto(false);
    modoDoVeiculoOuErro(fluxoEf).then(({ modo, erro }) => { if (!vivo) return; setModoVeiculo(modo); setModoErro(erro); setModoPronto(true); });
    return () => { vivo = false; };
  }, [fluxoEf, tentativaModo]);
  const modoVeiculo = modoDoVeiculoDoTipo(form.tipo_projeto, modoVeiculoDoFluxo);
  const mostraVeiculo = modoVeiculo !== 'oculto';
  const veiculoObrigatorio = modoVeiculo === 'obrigatorio';
  // Rádio não depende da regra da Administração (o veículo é sempre opcional): leitura dela que falha não barra a OP de Rádio
  const modoErroEf = ehRadio ? null : modoErro;
  // Quem paga o frete importa em TODA OP que sai daqui embalada, não só na
  // "Venda para Envio": envio para adaptação de terceiro e fabricação de
  // serralheria com envio também param na embalagem e também precisam saber
  // se abre cotação. Antes só a venda de envio era perguntada, e as outras
  // chegavam no Almoxarifado sem resposta (corrigido em 24/09/2026).
  const precisaFrete = terminaEmEnvio(fluxoEf);
  // 09/12/2026: a pergunta do frete cobrado vale em toda OP com frete; no fluxo misto, se algum grupo termina em envio (a resposta vale para as unidades com frete)
  const pctFrete = usePercentualDoFrete();

  const [salvando, setSalvando] = useState(false);
  const itensDaVendaRef = useRef<ItemDemanda[] | null>(null);   // 03/12/2026: os itens vendidos já ligados ao cadastro pela conferência de código, para a OP gravar o vínculo
  const salvandoRef = useRef(false);   // 7.x (14/10/2026): trava o clique duplo em "Criar" — a conferência do CEP e a do número demoram, e o botão só desabilita depois delas
  const [erro, setErro]       = useState('');
  // Pedido de venda: com PV, a OP se liga à oportunidade do CRM com aquele número
  // (e libera carregar os itens da formação oficial); sem PV, o número da OP é digitado.
  const [semPv, setSemPv]         = useState(false);
  const [pvAchados, setPvAchados] = useState<Livre[] | null>(null);   // null = ainda não buscou
  const [pvCard, setPvCard]       = useState<Livre | null>(null);
  // Onda 1 (PLANO_COMERCIAL, 24/12/2026): o card ligado à licitação (a OP sai ligada a ele, com o PV) e os itens da formação de preços, que a janela traz sozinha
  const [cardDaLicitacao, setCardDaLicitacao] = useState<{ id: string; titulo: string | null; numero_pv: string | null } | null>(null);
  const [formacaoUsada, setFormacaoUsada] = useState<FormacaoUsada | null>(null);
  const [erroFormacao, setErroFormacao] = useState('');
  const carrosRef = useRef(1);
  // 7.x (14/10/2026): leitura do CRM que falha parecia "PV não encontrado" e a OP saía sem vínculo; agora o erro aparece, com "Tentar de novo", e barra o salvar
  const [pvErro, setPvErro]       = useState<string | null>(null);
  const [tentativaPv, setTentativaPv] = useState(0);
  // Lote misto: adaptações e itens diferentes entre os veículos do mesmo lote
  const [loteMisto, setLoteMisto] = useState(false);
  const [grupos, setGrupos]       = useState<GrupoLote[]>(grupoInicial(1));
  const perguntaFrete = precisaFrete || (ehFluxoMisto && grupos.some(g => terminaEmEnvio(g.fluxo || '')));
  // Com lote misto ativo, serviços/itens/valor vêm do grupo de cada unidade —
  // os campos únicos (lá embaixo) somem pra não conviver com dois donos do
  // mesmo dado.
  // (o fluxo misto SEMPRE usa os grupos: cada grupo é quem escolhe o fluxo)
  const loteEhMisto = (loteMisto || ehFluxoMisto) && Number(form.quantidade) > 1 && !soEnvio(fluxoEf);
  // Prazo (24/11/2026): a OP com veículo (adaptação) pede os DIAS depois da chegada; o que sai embalado (envio, OS) segue pedindo a DATA. No fluxo misto vale cada um para as unidades do seu fluxo.
  // 25/11/2026 (pedido do usuário): a OP "Somente serviço de terceiro" não espera carro nenhum na matriz (o serviço é feito por quem é de fora), então o prazo dela é uma DATA, como no envio; não tem mão de obra nem previsão de chegada do veículo
  const soServicoDeTerceiro = form.tipo === 'OP' && !ehVendaEnvio && !ehFluxoMisto && soTerceiros(fluxoEf);
  const pedeDocumentoDoCliente = form.tipo === 'OP' && fluxoPedeDocumentoDoCliente(ehFluxoMisto ? grupos.map((g) => g.fluxo) : [fluxoEf]);
  // 27/11/2026: cliente já ligado (escolhido da lista ou vindo do card do CRM) e com documento no cadastro: o campo vem preenchido; falha de leitura só deixa o campo para digitar
  useEffect(() => {
    if (!form._cliente_id || form.cliente_documento) return;
    let vivo = true;
    supabase.from('clientes').select('documento').eq('id', form._cliente_id).maybeSingle().then(({ data }) => {
      const d = documentoParaGravar(data?.documento);
      if (vivo && d) setForm(f => (f._cliente_id === form._cliente_id && !f.cliente_documento ? { ...f, cliente_documento: formatarDocumento(d), _doc_auto: true } : f));
    });
    return () => { vivo = false; };
  }, [form._cliente_id]);
  // 01/12/2026: Rádio sem veículo em adaptação não espera carro nenhum (não passa pelo PCP nem pela Adaptação): o prazo é uma DATA, como no envio, e não "dias depois da chegada do veículo"
  const semCarroNaAdaptacao = rotaDoRadio === 'adaptacao';
  const temUnidadeDeAdaptacao = form.tipo === 'OP' && !ehVendaEnvio && !soServicoDeTerceiro && !semCarroNaAdaptacao && (ehFluxoMisto ? grupos.some((g) => !grupoEhDeEnvio(g)) : !soEnvio(fluxoEf));
  const temUnidadeDeEnvio = form.tipo !== 'OP' || ehVendaEnvio || soServicoDeTerceiro || semCarroNaAdaptacao || (ehFluxoMisto ? grupos.some((g) => grupoEhDeEnvio(g)) : soEnvio(fluxoEf));
  // Fluxo misto: a regra "veículo obrigatório" é da Administração POR FLUXO, então lê-se uma vez para cada fluxo que os grupos escolheram (uma leitura que falha barra o salvar, como na venda comum)
  const [modosPorFluxo, setModosPorFluxo] = useState<Record<string, { modo: string; erro: string | null }>>({});
  const fluxosDosGrupos = ehFluxoMisto ? [...new Set(grupos.map((g) => g.fluxo).filter(Boolean))].sort().join(',') : '';
  useEffect(() => {
    if (!fluxosDosGrupos) return;
    let vivo = true;
    Promise.all(fluxosDosGrupos.split(',').map(f => modoDoVeiculoOuErro(f).then(r => [f, r] as const)))
      .then(pares => { if (vivo) setModosPorFluxo(Object.fromEntries(pares)); });
    return () => { vivo = false; };
  }, [fluxosDosGrupos, tentativaModo]);
  // por unidade do lote: o grupo dela (só no fluxo misto), se é de envio (sem chassi nem placa) e se o seletor de veículo aparece (a configuração do fluxo daquele grupo)
  const grupoDaUnidade = (i: number) => (ehFluxoMisto ? grupos[unidadesDosGrupos(grupos)[i]?.grupo] : null);
  const unidadeSoEnvio = (i: number) => grupoEhDeEnvio(grupoDaUnidade(i));
  const mostraVeiculoDaUnidade = (i: number) => (ehFluxoMisto ? modoDoVeiculoDoTipo(form.tipo_projeto, modosPorFluxo[grupoDaUnidade(i)?.fluxo!]?.modo) !== 'oculto' : mostraVeiculo);
  const [savedOp, setSavedOp] = useState<Livre | null>(null); // passo 2: documentos

  // Catálogo de modelos de reboque — cadastrável direto por aqui, fica salvo
  // pra reaproveitar em OPs futuras (tipo_projeto === 'Reboque').
  // para preencher o texto livre de modelo quando um veículo é escolhido
  const [veiculosCarregados, setVeiculosCarregados] = useState<Livre[]>([]);
  // respostas sobre o carro, por unidade do lote — o índice 0 é o padrão
  const [respostasCarro, setRespostasCarro] = useState<Livre>({});
  // R8 (13/10/2026): quantas perguntas do carro ainda estão sem resposta (quem avisa é o próprio bloco "Sobre o carro")
  const [perguntasCarroPendentes, setPerguntasCarroPendentes] = useState(0);
  useEffect(() => { carregarVeiculos().then(setVeiculosCarregados); }, []);
  const [modelosReboque, setModelosReboque]   = useState<{id:string,nome:string}[]>([]);
  const [modelosErro, setModelosErro]         = useState<string | null>(null);   // 7.x: leitura que falha deixava a lista vazia sem avisar
  const [novoModeloReboque, setNovoModeloReboque] = useState('');
  const [mostrandoNovoModelo, setMostrandoNovoModelo] = useState(false);

  const fetchModelosReboque = async () => {
    const { data, error } = await supabase.from('oples_reboque_modelos').select('id,nome').eq('ativo', true).order('nome');
    setModelosErro(error ? error.message : null);
    if (!error) setModelosReboque(data || []);   // com erro, mantém o que já estava
  };

  const salvarNovoModeloReboque = async () => {
    const nome = novoModeloReboque.trim();
    if (!nome) return;
    const { error } = await supabase.from('oples_reboque_modelos').insert([{ nome }]);
    if (error && !/duplicate/i.test(error.message)) { alert('Erro ao salvar modelo: ' + error.message); return; }
    setF('modelo', nome);
    setNovoModeloReboque('');
    setMostrandoNovoModelo(false);
    fetchModelosReboque();
  };

  // Prefill lido UMA vez por abertura e guardado aqui: em desenvolvimento o
  // StrictMode roda este efeito duas vezes — a 1ª lia e apagava a chave, a 2ª
  // não achava mais nada e zerava o formulário. O ref sobrevive às duas.
  const prefillRef = useRef<Livre>(undefined);   // undefined = ainda não lido nesta abertura

  // Pré-preenche quando crmCard muda
  useEffect(() => {
    if (!isOpen) { prefillRef.current = undefined; return; }
    setSavedOp(null);
    setLoteMisto(false);
    setGrupos(grupoInicial(1));
    fetchModelosReboque();
    // Prefill vindo de uma Licitação (pedido de entrega → "Gerar OP"), gravado no
    // localStorage. Lido AQUI, na abertura, e aplicado por ÚLTIMO: antes era um
    // efeito separado que rodava primeiro, e este aqui zerava o formulário logo
    // depois — o prefill nunca chegava na tela (nem o do antigo "Preparar OP").
    if (prefillRef.current === undefined) {
      let lido = null;
      try {
        const bruto = localStorage.getItem('acn_nova_op_prefill');
        if (bruto) { localStorage.removeItem('acn_nova_op_prefill'); lido = JSON.parse(bruto); }
      } catch { /* prefill é conveniência: se falhar, abre em branco mesmo */ }
      prefillRef.current = lido;
    }
    const pre = prefillRef.current;
    if (crmCard) {
      setForm(f => ({
        ...f,
        cliente_nome: crmCard.orgao || crmCard.titulo || '',
        _cliente_id:  crmCard.cliente_id || null,
        responsavel:  crmCard.responsavel_nome || '',
        observacoes:  crmCard.titulo || '',
        origem_venda: origemDeOportunidade(crmCard),
        // dados do card (PV): empresa, valor, fluxo e destino
        // o "Faturamento" do card nasce "ACN" sozinho: só vale como resposta a empresa vencedora, ou o faturamento marcado como Detech
        ...(crmCard.empresa_vencedora ? { empresa: /detech/i.test(crmCard.empresa_vencedora) ? 'Detech' : 'ACN' }
          : /detech/i.test(crmCard.faturamento_empresa || '') ? { empresa: 'Detech' } : {}),
        ...(crmCard.valor_registrado != null ? { valor_total: String(crmCard.valor_registrado).replace('.', ',') } : {}),
        ...(crmCard.fluxo_entrega ? { fluxo_entrega: crmCard.fluxo_entrega } : {}),
        ...(crmCard.destino_cidade ? { destino_cidade: crmCard.destino_cidade } : {}),
        ...(crmCard.destino_uf ? { destino_uf: crmCard.destino_uf } : {}),
        ...(crmCard.destino_cep ? { destino_cep: crmCard.destino_cep } : {}),
        ...(crmCard.prazo_entrega_comercial ? { prazo_entrega: String(crmCard.prazo_entrega_comercial).slice(0, 10) } : {}),
        ...(crmCard.ctrl_prazo_garantia ? { prazo_garantia: crmCard.ctrl_prazo_garantia } : {}),
        data_entrada: hojeISO(),
        licitacao_id: crmCard.licitacao_processo_id || null,
        ...(padroes || {}),
        ...(pre || {}),
      }));
      // o nome do cadastro vale mais que o texto do card, se o card está ligado a um cliente (e a pessoa ainda não mexeu)
      if (crmCard.cliente_id) {
        const padrao = crmCard.orgao || crmCard.titulo || '';
        supabase.from('clientes').select('nome').eq('id', crmCard.cliente_id).maybeSingle().then(({ data }) => {
          if (data?.nome) setForm(f => (f._cliente_id === crmCard.cliente_id && f.cliente_nome === padrao ? { ...f, cliente_nome: data.nome as string } : f));
        });
      }
      if (Number(crmCard.quantidade) > 1) setF('quantidade', Number(crmCard.quantidade));
      // card com PV: já preenche o pedido de venda (e o número da OP)
      const pvDoCard = String(crmCard.numero_pv || '').replace(/\D/g, '').slice(0, 4);
      if (pvDoCard) setF('pedido_venda', pvDoCard);
    } else {
      setForm({ ...VAZIO, data_entrada: hojeISO(), ...(pre || {}) });
    }
    setSemPv(false); setPvAchados(null); setPvCard(null); setPvErro(null);
    setErro('');
  }, [isOpen, crmCard?.id]);

  useEffect(() => {
    const pv = String(form.pedido_venda || '');
    if (!isOpen || semPv || crmCard || pv.length !== 4) { setPvAchados(null); setPvCard(null); setPvErro(null); return; }
    let vivo = true;
    setPvErro(null); setPvAchados(null);
    supabase.from('crm_oportunidades_basico').select('id,titulo,numero_pv,responsavel_nome,orgao,cliente_id,funil')
      .eq('numero_pv', pv).limit(5)
      .then(({ data, error }) => {
        if (!vivo) return;
        if (error) { setPvErro(error.message); setPvAchados(null); setPvCard(null); return; }
        const lista = data || [];
        setPvAchados(lista);
        setPvCard(lista.length === 1 ? lista[0] : null);
      });
    return () => { vivo = false; };
  }, [form.pedido_venda, semPv, isOpen, crmCard?.id, tentativaPv]);
  const oportunidadeVinculada = crmCard || pvCard || cardDaLicitacao;

  // OP lançada pela licitação: liga-se ao card dela (um só; com dois não se adivinha) e leva o PV
  useEffect(() => {
    setCardDaLicitacao(null);
    if (!isOpen || crmCard || !form.licitacao_id) return;
    let vivo = true;
    supabase.from('crm_oportunidades_basico').select('id,titulo,numero_pv').eq('licitacao_processo_id', form.licitacao_id).limit(2).then(({ data, error }) => {
      if (!vivo) return;
      if (error) { mostrarAviso(`Não deu para achar o card da licitação (${error.message}): a OP sairia sem ligação com o Comercial.`, 'atencao'); return; }
      if (data?.length !== 1) return;
      const card = { id: String(data[0].id), titulo: data[0].titulo, numero_pv: data[0].numero_pv };
      setCardDaLicitacao(card);
      if (temPvValido(card.numero_pv) && !form.pedido_venda) setF('pedido_venda', card.numero_pv);
    });
    return () => { vivo = false; };
  }, [isOpen, crmCard?.id, form.licitacao_id]);

  // Ganhar a venda traz sozinho os itens da formação de preços (só pelo card: pela licitação, uma ata tem várias entregas e o total não é o desta OP). Só entra em lista vazia.
  // A formação tem o total da venda; a OP é por carro (envio é uma OP só, com o total).
  const carrosDaVenda = form.tipo === 'OP' && !soEnvio(fluxoEf) ? Math.max(1, parseInt(String(form.quantidade)) || 1) : 1;
  carrosRef.current = carrosDaVenda;
  useEffect(() => {
    setFormacaoUsada(null);
    setErroFormacao('');
    if (!isOpen || !crmCard?.id) return;
    let vivo = true;
    itensDaFormacao({ crmId: crmCard.id, licitacaoId: form.licitacao_id }).then(({ formacao, itens, erro, erroSetor }) => {
      if (!vivo) return;
      if (erro) { setErroFormacao(erro); return; }
      if (!formacao || !itens.length) return;
      setForm(x => (itensPreenchidos(x.itens_vendidos || []).length ? x : { ...x, itens_vendidos: itensDaVendaPorCarro(itens, carrosRef.current) }));
      setFormacaoUsada({ ...(formacao as FormacaoUsada), erroSetor });
    });
    return () => { vivo = false; };
  }, [isOpen, crmCard?.id, form.licitacao_id]);

  // Mudou o número de carros: as linhas da formação que a pessoa não mexeu na quantidade se refazem, na lista e nos grupos do lote
  useEffect(() => {
    setForm(x => { const itens = redividir(x.itens_vendidos || [], carrosDaVenda); return itens === x.itens_vendidos ? x : { ...x, itens_vendidos: itens }; });
    setGrupos(gs => {
      const novos = gs.map(g => { if (!g.itens) return g; const itens = redividir(g.itens, carrosDaVenda); return itens === g.itens ? g : { ...g, itens }; });
      return novos.some((g, i) => g !== gs[i]) ? novos : gs;
    });
  }, [carrosDaVenda]);

  const linhasVendidas: ItemDemanda[] = loteEhMisto ? grupos.flatMap(g => g.itens || []) : (form.itens_vendidos || []);
  const avisoFormacao = erroFormacao
    ? { texto: `Não foi possível ler a formação de preços (${erroFormacao}). Confira os itens vendidos antes de criar.`, erro: true }
    : formacaoUsada && linhasVendidas.some(i => i.da_formacao) ? avisoDosItensDaFormacao(formacaoUsada, carrosDaVenda, semDividir(linhasVendidas)) : null;

  const setF = (k: string, v: unknown) => setForm(f => {
    const next = { ...f, [k]: v };
    // Ao digitar pedido_venda, deriva o número da OP automaticamente
    // Número da OP: A (ACN) ou D (Detech) + PV + "." + ano + mês (ex.: A1651.2609).
    // Trocar a empresa troca a letra.
    if (k === 'pedido_venda' || (k === 'empresa' && f.pedido_venda)) {
      const pv = String(k === 'pedido_venda' ? v : f.pedido_venda).replace(/\D/g,'').slice(0,4);
      const now = new Date();
      const yy = String(now.getFullYear()).slice(-2);
      const mm = String(now.getMonth() + 1).padStart(2,'0');
      const letra = /detech/i.test(k === 'empresa' ? v as string : next.empresa) ? 'D' : 'A';
      next.opl = pv && (k === 'empresa' ? v : next.empresa) ? `${letra}${pv.padStart(4,'0')}.${yy}${mm}` : '';   // sem empresa não há número (A ou D depende dela)
    }
    // Ao mudar quantidade, ajusta o array veiculos
    if (k === 'quantidade') {
      const qty = Math.max(1, parseInt(v as string) || 1);
      const prev = f.veiculos || [];
      const veiculos = Array.from({ length: qty }, (_, i) => prev[i] || { chassi:'', placa:'', modelo:'', veiculo_id:'' });
      next.veiculos = veiculos;
    }
    return next;
  });

  // 7.x (14/10/2026): o clique duplo em "Criar" gravava duas vezes quando a conferência do CEP demorava (o banco barra o número repetido, mas a pessoa via um erro de "chave duplicada" com a OP já criada)
  const salvar = async () => {
    if (salvandoRef.current) return;
    salvandoRef.current = true;
    try { await executarSalvar(); } finally { salvandoRef.current = false; }
  };

  const executarSalvar = async () => {
    setErro('');
    if (!form.empresa) { setErro('Escolha a empresa (ACN ou Detech).'); return; }
    if (!form.cliente_nome.trim()) { setErro('Informe o cliente.'); return; }
    // 27/11/2026: envio de material pede o CPF/CNPJ do cliente já na abertura (o Financeiro cota o frete com ele); no fluxo misto vale se algum grupo é de envio de material
    { const faltaDoc = erroDoDocumentoDoCliente(form.cliente_documento, pedeDocumentoDoCliente); if (faltaDoc) { setErro(faltaDoc); return; } }
    if (form.tipo === 'OP' && !form.opl.trim()) {
      setErro(semPv ? 'Informe o número da OP.' : 'Informe o pedido de venda (4 dígitos) ou marque "OP sem pedido de venda".'); return;
    }
    if (form.tipo === 'OS' && !form.descricao_problema.trim()) { setErro('Descreva o problema/serviço.'); return; }
    // S3 (29/10/2026): o valor da OS vendida vai para a OS (é o que o Fiscal fatura); valor ilegível não vira vazio em silêncio
    if (form.tipo === 'OS' && lerValorDigitado(form.valor_total).invalido) { setErro(`Valor Total inválido: "${String(form.valor_total).trim()}". Use só números, por exemplo 450 ou 1.450,50.`); return; }
    if (temUnidadeDeAdaptacao) {
      const faltaDias = erroDosDias(form.prazo_dias_apos_chegada);
      if (faltaDias) { setErro(faltaDias); return; }
    }
    if (temUnidadeDeEnvio && !form.prazo_entrega) { setErro(ehFluxoMisto ? 'Informe o prazo de entrega (data) das unidades de envio.' : 'Informe o prazo de entrega.'); return; }
    if (soServicoDeTerceiro) {
      const faltaServico = erroDoServicoDaOp({ tipos: form.tipos_servico_terceiro || [], obs: form.obs_servico_terceiro });
      if (faltaServico) { setErro(faltaServico); return; }
    }
    if (!form.responsavel.trim()) { setErro('Informe o responsável.'); return; }
    // Sem fluxo de entrega a OP não tem como ser roteada e acabaria caindo na
    // Adaptação por omissão — que é justamente o problema que isto resolve.
    if (form.tipo === 'OP' && !fluxoEf && !ehFluxoMisto) { setErro('Selecione o Fluxo de Entrega.'); return; }
    // Fluxo misto (26/10/2026): 2 ou mais unidades, e cada grupo com o seu fluxo (e frete/endereço dos grupos de envio) — a regra está em FluxoMisto.ts
    if (form.tipo === 'OP' && ehFluxoMisto) {
      const errFluxos = validarFluxosDosGrupos(grupos, parseInt(String(form.quantidade)) || 1);
      if (errFluxos) { setErro(errFluxos); return; }
    }
    if (form.tipo === 'OP' && !form.origem_venda) { setErro('Informe a origem da venda: Licitação ou Venda direta.'); return; }
    // Veículo obrigatório é por tipo de venda, configurado na Administração:
    // adaptação precisa saber qual carro; envio de material nem sempre.
    // 01/12/2026: no tipo Rádio o veículo nunca é obrigatório, então nada disto se aplica (a regra da Administração nem é consultada)
    if (form.tipo === 'OP' && modoErroEf) { setErro(`Não foi possível conferir se este tipo de venda exige o veículo (${modoErroEf}). Toque em "Tentar de novo" antes de criar a OP.`); return; }
    if (form.tipo === 'OP' && !ehRadio && !modoPronto) { setErro('Aguarde um instante: conferindo se este tipo de venda exige o veículo.'); return; }
    // Fluxo misto: o veículo obrigatório é por fluxo, então cada unidade confere o do fluxo do seu grupo (a leitura que falha barra e tenta de novo)
    if (form.tipo === 'OP' && ehFluxoMisto && !ehRadio) {
      const fluxosLidos = fluxosDosGrupos.split(',').filter(Boolean);
      if (fluxosLidos.some(f => !modosPorFluxo[f])) { setErro('Aguarde um instante: conferindo se este tipo de venda exige o veículo.'); return; }
      const falhou = fluxosLidos.map(f => modosPorFluxo[f]).find(m => m.erro);
      if (falhou) { setTentativaModo(n => n + 1); setErro(`Não foi possível conferir se este tipo de venda exige o veículo (${falhou.erro}). Tente de novo em instantes.`); return; }
      const semVeiculoMisto = unidadesDosGrupos(grupos)
        .map((u, i) => ({ i, g: grupos[u.grupo] }))
        .filter(({ i, g }) => modosPorFluxo[g.fluxo!]?.modo === 'obrigatorio' && !((form.veiculos || [])[i]?.veiculo_id || form.veiculo_id));
      if (semVeiculoMisto.length) { setErro(`Este tipo de venda exige o veículo. Falta escolher o veículo da(s) unidade(s): ${semVeiculoMisto.map(x => String(x.i + 1).padStart(2, '0')).join(', ')}.`); return; }
    }
    // 7.x (14/10/2026): a lista de unidades (form.veiculos) só existe quando a quantidade passa de 1 — com UM veículo ela vinha vazia, "faltaEmAlguma" dava falso e o veículo obrigatório nunca barrava (desde 28/09/2026, 7 OPs de Adaptação na matriz saíram sem veículo).
    // Agora a conferência olha uma unidade por veículo do lote, e só o cabeçalho quando não há lote. Venda para Envio não tem veículo neste formulário e não é conferida.
    if (form.tipo === 'OP' && veiculoObrigatorio && !ehVendaEnvio) {
      const faltaNoCabecalho = !form.veiculo_id;
      const qtdVeic = Math.max(1, parseInt(String(form.quantidade)) || 1);
      const unidades: (Livre | undefined)[] = qtdVeic > 1 && !soEnvio(fluxoEf) ? Array.from({ length: qtdVeic }, (_, i) => (form.veiculos || [])[i]) : [undefined];
      const faltaEmAlguma = unidades.some(u => !(u?.veiculo_id || form.veiculo_id));
      if (faltaNoCabecalho && faltaEmAlguma) {
        setErro('Este tipo de venda exige o veículo. Escolha o veículo do catálogo (ou cadastre no "+ Novo").');
        return;
      }
      if (faltaEmAlguma) { setErro('Há unidade do lote sem veículo. Escolha o veículo de cada carro.'); return; }
    }
    // 7.x (14/10/2026): quantidade e valores precisam ser números de verdade (antes "0", vazio e "2,5" viravam 1 sem aviso e valor ilegível virava vazio)
    if (form.tipo === 'OP') {
      if (!/^\d+$/.test(String(form.quantidade).trim()) || parseInt(String(form.quantidade)) < 1) { setErro('Informe a quantidade: um número inteiro, de 1 em diante.'); return; }
      const camposValor: [string, unknown][] = [['Valor Total', form.valor_total]];
      if (!ehVendaEnvio) camposValor.push(['Valor M.O.', form.valor_mao_de_obra], ['Valor M.O. Serralheria', form.valor_mao_de_obra_serralheria]);
      for (const [rotulo, texto] of camposValor) {
        if (lerValorDigitado(texto).invalido) { setErro(`${rotulo} inválido: "${String(texto).trim()}". Use só números, por exemplo 45000 ou 45.000,50.`); return; }
      }
      // PV digitado: a conferência no CRM precisa ter terminado e dado certo (antes, leitura com erro ou ainda em andamento criava a OP sem vínculo, em silêncio)
      if (!semPv && !crmCard && String(form.pedido_venda || '').length === 4) {
        if (pvErro) { setErro(`Não foi possível conferir o pedido de venda no CRM (${pvErro}). Toque em "Tentar de novo" antes de criar a OP.`); return; }
        if (pvAchados === null) { setErro('Aguarde um instante: conferindo o pedido de venda no CRM.'); return; }
      }
    }
    if (precisaFrete && !form.frete_responsavel) { setErro('Informe quem paga o frete: CIF (empresa) ou FOB (cliente).'); return; }
    if (form.tipo === 'OP' && perguntaFrete && form.somar_frete == null) { setErro('Responda se o frete cotado soma ao valor cobrado do cliente (Sim ou Não).'); return; }
    // Pedido do usuário em 15/10/2026: Venda para Envio com frete por conta da empresa — o vendedor é o responsável por informar o endereço completo certo,
    // e é ele que a Logística vê na cotação do frete.
    if (form.tipo === 'OP' && exigeEnderecoCompleto(form.tipo_projeto, fluxoEf, form.frete_responsavel)) {
      const faltaEnd = enderecoQueFalta(form);
      if (faltaEnd.length) { setErro(`Frete por conta da empresa: informe o endereço de entrega, é com ele que a Logística cota o frete. Falta: ${listaEmTexto(faltaEnd)}.`); return; }
    }
    // Lote misto: cada grupo tem seus próprios itens (validado em validarGrupos,
    // mais abaixo) — a lista única daqui não vale nesse caso.
    if (form.tipo === 'OP' && !loteEhMisto && itensPreenchidos(form.itens_vendidos || []).length === 0) {
      setErro('Informe pelo menos 1 item vendido (o que o PCP vai receber para esta OP).'); return;
    }
    // 03/12/2026 (pedido do usuário): a formação de preços aceita item sem cadastro, a OP não — todo item vendido precisa de código (ItensComCodigo.ts). O nome é procurado no cadastro
    // antes de recusar (um único item ativo com aquele nome vale e já vai ligado na OP); o que sobra sem código o comercial aponta. No lote misto vale para os itens de cada grupo.
    itensDaVendaRef.current = null;
    if (form.tipo === 'OP') {
      try {
        const listas = loteEhMisto ? grupos.map((g) => g.itens || []) : [form.itens_vendidos || []];
        const conferidas = await Promise.all(listas.map((l) => conferirCodigosDosItens(l as ItemDemanda[])));
        const nomesSem = [...new Set(conferidas.flatMap((c) => c.semCodigo))];
        if (nomesSem.length) { setErro(fraseItensSemCodigo(nomesSem)); return; }
        if (!loteEhMisto) itensDaVendaRef.current = conferidas[0].itens;
      } catch (e: any) { // any-ok: erro qualquer, só se lê a mensagem
        setErro(`Não foi possível conferir se os itens vendidos têm código no cadastro (${e?.message || e}). Tente de novo.`); return;
      }
    }
    // Pedido do usuário em 16/10/2026: item que parece o TOTAL do lote (80 num lote de 20 carros) avisa e pede confirmação, porque aqui o item vale por carro
    // e o sistema copia a quantidade digitada em cada OP do lote (aconteceu no lote A1704: 80, 20 e 20 em cada carro). Lote misto tem a lista de cada grupo; não entra.
    if (form.tipo === 'OP' && !loteEhMisto && Number(form.quantidade) > 1 && !soEnvio(fluxoEf)) {
      const suspeitos = itensQueParecemTotalDoLote(form.itens_vendidos || [], Number(form.quantidade));
      if (suspeitos.length) {
        const ok = await confirmar(
          `Estes itens parecem ser o TOTAL do lote de ${form.quantidade} carros, mas aqui o item vale POR CARRO (cada uma das ${form.quantidade} OPs receberia a quantidade digitada):\n\n` +
          suspeitos.map(s => `• ${s.nome || 'item sem nome'}: ${s.quantidade} por carro (se for o total, seria ${s.porCarro} por carro)`).join('\n') +
          `\n\nCriar a OP assim mesmo?`);
        if (!ok) return;
      }
    }
    // Onda 1 (PLANO_COMERCIAL): linha da formação que não dividiu exato segue com o TOTAL da venda; cada OP a receberia inteira
    const comOTotal = form.tipo === 'OP' && carrosDaVenda > 1 ? semDividir(linhasVendidas) : [];
    if (comOTotal.length && !await confirmar(
      `Estes itens ficaram com o TOTAL da venda, porque não dividem exato pelos ${carrosDaVenda} carros. Cada OP receberia a quantidade abaixo:\n\n` +
      comOTotal.map(i => `• ${i.nome}: ${i.quantidade}`).join('\n') + `\n\nCriar assim mesmo?`)) return;
    // R8 (13/10/2026, decisão do usuário de 01/10/2026): quem abre a OP é quem sabe a resposta, e o PCP deve receber tudo respondido. Só vale quando o bloco "Sobre o carro"
    // aparece (a venda leva o Conjunto Elétrico e algum item tem pergunta) e há veículo escolhido — sem veículo as respostas nem são gravadas. Lote misto não mostra o bloco.
    const recusaCarro = recusaPorPerguntasDoCarro({
      tipo: form.tipo, loteMisto: loteEhMisto, pendentes: perguntasCarroPendentes,
      temVeiculo: !!form.veiculo_id || (form.veiculos || []).some((u) => !!u?.veiculo_id),
    });
    if (recusaCarro) { setErro(recusaCarro); return; }
    // R17 (13/10/2026): o CEP de entrega, quando informado, precisa ser válido (a mesma conferência da embalagem); continua opcional aqui
    if (form.tipo === 'OP') {
      const recusaCep = await conferirCepAntesDeSalvar(form.destino_cep, 'CEP de entrega');
      if (recusaCep) { setErro(recusaCep); return; }
    }
    // Fluxo misto: cada grupo que termina em envio tem o seu CEP, conferido do mesmo jeito
    if (form.tipo === 'OP' && ehFluxoMisto) {
      for (let i = 0; i < grupos.length; i++) {
        if (!grupoPrecisaFrete(grupos[i])) continue;
        const recusaCepGrupo = await conferirCepAntesDeSalvar(grupos[i].destino?.destino_cep, `CEP de entrega do grupo ${LETRA(i)}`);
        if (recusaCepGrupo) { setErro(recusaCepGrupo); return; }
      }
    }


    setSalvando(true);
    try {
      if (form.tipo === 'OP') {
        const baseOpl = form.opl.trim();
        const qty = Math.max(1, parseInt(String(form.quantidade)) || 1);
        // O lote (/01, /02...) existe para acompanhar CADA VEÍCULO pela
        // produção. Venda que vai direto para envio (kit, material) não entra
        // na produção: desmembrar só criaria N OPs, N embalagens e N pedidos
        // de frete para uma remessa só. Nesse caso sai UMA OP com a quantidade.
        const semLote = soEnvio(fluxoEf);
        const desmembrar = qty > 1 && !semLote;
        const misto = desmembrar && (loteMisto || ehFluxoMisto);
        if (misto) {
          const errGrupos = validarGrupos(grupos, qty);
          if (errGrupos) { setErro(errGrupos); setSalvando(false); return; }
        }

        // Número repetido: confere todos os números que serão criados (no lote, cada /NN),
        // antes de gravar — senão o lote parava no meio ao bater num número já existente
        const numeros = desmembrar ? Array.from({ length: qty }, (_, i) => `${baseOpl}/${String(i + 1).padStart(2, '0')}`) : [baseOpl];
        const { data: existentes, error: errExistentes } = await supabase.from('oples').select('opl').in('opl', numeros);
        // 7.x: leitura que falha pulava a conferência do número repetido em silêncio — num lote, a gravação parava no meio ao bater num número existente
        if (errExistentes) { setErro(`Não foi possível conferir se o número da OP já existe (${errExistentes.message}). Tente de novo.`); setSalvando(false); return; }
        if (existentes?.length) {
          setErro(`Já existe OP com este número: ${existentes.map((e) => e.opl).join(', ')}. Use um número diferente.`);
          setSalvando(false);
          return;
        }

        const parseMoedaOuNull = (v: unknown) => { const r = lerValorDigitado(v); return r.valor !== undefined ? r.valor : null; };

        // o que decide a etapa em que a OP nasce: o tipo, o fluxo e o veículo DESTA unidade (ou o do cabeçalho)
        // 01/12/2026: se ALGUMA unidade do lote tem veículo, o lote inteiro segue o caminho de sempre (pelo PCP): não se divide um lote em dois caminhos, e o prazo em dias da adaptação vale para todas
        const opParaOStatus = (veiculo?: { veiculo_id?: string }) => ({ tipo_projeto: form.tipo_projeto, fluxo_entrega: fluxoEf, veiculo_id: ehVendaEnvio ? null : (formTemVeiculo(form) ? ((veiculo?.veiculo_id || form.veiculo_id) || 'outra-unidade-do-lote') : null) });
        const makePayload = (oplNum: string, veiculo?: {chassi:string, placa:string, modelo?:string, veiculo_id?:string}, valores?: {total: number|null, mo: number|null, moSerr: number|null}) => ({
          opl:                    oplNum,
          tipo_op:                'OPL',
          faturamento_empresa:    form.empresa,
          tipo_projeto:           form.tipo_projeto,
          origem_venda:           form.origem_venda || null,
          fluxo_entrega:          fluxoEf || null,
          destino_cidade:         form.destino_cidade?.trim() || null,
          destino_uf:             form.destino_uf || null,
          destino_cep:            cepParaGravar(form.destino_cep),
          destino_logradouro:     form.destino_logradouro?.trim() || null,
          destino_numero:         form.destino_numero?.trim() || null,
          destino_bairro:         form.destino_bairro?.trim() || null,
          destino_complemento:    form.destino_complemento?.trim() || null,
          destino_destinatario:   form.destino_destinatario?.trim() || null,
          destino_telefone:       form.destino_telefone?.trim() || null,
          chassi:                 ehVendaEnvio ? null : ((veiculo?.chassi || form.chassi) || null),
          placa:                  ehVendaEnvio ? null : ((veiculo?.placa  || form.placa)  || null),
          modelo:                 ehVendaEnvio ? null : ((veiculo?.modelo || form.modelo) || null),
          veiculo_id:             ehVendaEnvio ? null : ((veiculo?.veiculo_id || form.veiculo_id) || null),
          quantidade:             semLote ? qty : 1,
          frete_responsavel:      precisaFrete ? (form.frete_responsavel || null) : null,
          somar_frete:            perguntaFrete ? form.somar_frete : null,
          valor_total:            valores ? valores.total : parseMoedaOuNull(form.valor_total),
          valor_mao_de_obra:      ehVendaEnvio || soServicoDeTerceiro ? null : (valores ? valores.mo    : parseMoedaOuNull(form.valor_mao_de_obra)),
          valor_mao_de_obra_serralheria: ehVendaEnvio || soServicoDeTerceiro ? null : (valores ? valores.moSerr : parseMoedaOuNull(form.valor_mao_de_obra_serralheria)),
          data_entrada:           form.data_entrada,
          // 24/11/2026: com dias, a data de entrega nasce da chegada do veículo + dias (o gatilho do banco calcula quando há previsão de chegada; sem ela fica em aberto até o carro chegar)
          data_prevista_entrega:  temUnidadeDeAdaptacao ? null : (form.prazo_entrega || null),
          prazo_dias_apos_chegada: temUnidadeDeAdaptacao ? diasParaGravar(form.prazo_dias_apos_chegada) : null,
          prazo_garantia:         form.prazo_garantia?.trim() || null,
          data_chegada_veiculo:   ehVendaEnvio || soServicoDeTerceiro ? null : (form.data_chegada_veiculo || null),
          cliente_nome:           form.cliente_nome.trim(),
          // 27/11/2026: o cadastro escolhido (ou o do card do CRM) fica gravado na OP; sem ele o Fiscal só achava o cliente pelo nome escrito. Digitar por cima do nome desfaz a escolha.
          cliente_id:             form._cliente_id || null,
          cliente_documento:      form.tipo === 'OP' ? documentoParaGravar(form.cliente_documento) : null,
          responsavel_comercial:  form.responsavel.trim(),
          observacoes_comercial:  form.observacoes || null,
          // Etapa 18e (13/10/2026): a OP nasce direto no PCP (decisão do usuário em 12/10/2026: a Engenharia só recebe pedidos de desenvolvimento)
          // 25/11/2026: a OP só de serviço de terceiro pula o PCP e nasce em "Aguardando Servico de Terceiro" (sem o relógio do PCP)
          // 01/12/2026: a OP de Rádio sem veículo também pula o PCP e nasce na fila do Telecom ("Aguardando Almox"); sem BOM e sem reserva de estoque (RadioSemVeiculo.ts)
          status_geral:           statusInicialDaOpNova(opParaOStatus(veiculo)),
          data_chegada_pcp:       naoPassaPeloPcp(opParaOStatus(veiculo)) ? null : new Date().toISOString(),   // ponto de partida do relógio do PCP
          criado_por:             currentUser?.email,
          criado_por_nome:        currentUser?.nome,
          crm_oportunidade_id:    oportunidadeVinculada?.id || null,
          // 09/10/2026 (pedido do usuário): a OP lançada a partir de uma licitação Vencida guarda de qual licitação veio — o prefill da Licitação (botão "Lançar OP" e "Gerar OP"
          // do pedido) já trazia o id, mas ele só servia para carregar os itens da formação de preços e nunca era gravado
          licitacao_id:           form.licitacao_id || null,
          servico_terceiro:       !ehVendaEnvio && (soServicoDeTerceiro || !!form.servico_terceiro),
          ...(!ehVendaEnvio && (form.servico_terceiro || soServicoDeTerceiro) && form.tipos_servico_terceiro.length > 0
            ? { tipos_servico_terceiro: form.tipos_servico_terceiro }
            : {}),
          tipo_servico_terceiro:  !ehVendaEnvio && (form.servico_terceiro || soServicoDeTerceiro) && form.tipos_servico_terceiro.length ? form.tipos_servico_terceiro[0] : null,
          obs_servico_terceiro:   (!ehVendaEnvio && (form.servico_terceiro || soServicoDeTerceiro) && form.tipos_servico_terceiro.includes('Outro')) ? (form.obs_servico_terceiro || null) : null,
          resumo_servicos:        form.resumo_servicos || null,
          itens_vendidos:         semMarcaDaFormacao(itensDaVendaRef.current ?? itensPreenchidos(form.itens_vendidos || [])),
          // as fotos valem para toda unidade do lote: é o mesmo lote de carros
          // que chegou, fotografado na entrada
          fotos_veiculo:          ehVendaEnvio ? [] : (form.fotos_veiculo || []),
        });

        // 01/12/2026: a OP de Rádio sem veículo nasce direto na fila do Telecom; o histórico dela diz por que não passou pelo PCP (e, na adaptação, para onde vai depois do Telecom).
        // A falha ao gravar o histórico não desfaz a OP, mas volta como texto para a pessoa saber. `op` é o que decide a rota: tipo, fluxo e veículo DESTA OP.
        // Onda 1 (1.2): a OP lançada deixa a linha no histórico do card (a falha não desfaz a OP, mas aparece)
        const registrarNoCard = async (opls: string[]) => {
          const cardId = oportunidadeVinculada?.id;
          if (!cardId || !opls.length) return;
          const texto = opls.length === 1 ? `OP ${opls[0]} lançada` : `${opls.length} OPs lançadas (${opls[0]} a ${opls[opls.length - 1]})`;
          const { error } = await bancoCrm.from('crm_historico').insert({ oportunidade_id: String(cardId), tipo: 'conversao_op', conteudo: `${texto} pela janela Nova OP`, usuario_nome: (currentUser?.nome || null) as string });
          if (error) mostrarAviso(`A OP foi criada, mas não entrou no histórico do card (${error.message}).`, 'atencao');
          const erroDoAviso = await resolverAvisoSemOp(String(cardId), currentUser?.nome);
          if (erroDoAviso) mostrarAviso(`A OP foi criada, mas o aviso "venda sem OP" não foi encerrado (${erroDoAviso}).`, 'atencao');
        };

        const registrarEventoDireto = async (data: { id: string; opl: string; status_geral?: string | null }, op: { tipo_projeto?: unknown; fluxo_entrega?: unknown; veiculo_id?: unknown }): Promise<string> => {
          const evento = eventoDaOpDireta(op);
          if (!evento) return '';
          const { error: errLog } = await supabase.from('logs_movimentacao_opl').insert([{
            opl_id: data.id, numero_opl: data.opl, setor: 'Comercial', evento,
            status_anterior: null as string | null, status_novo: data.status_geral, usuario_nome: (currentUser?.nome || null) as string, data_hora: new Date().toISOString(),
          }]);
          return errLog ? errLog.message : '';
        };
        const avisosHistorico: string[] = [];
        let firstData: unknown;
        const criadasComId: Opl[] = [];   // 25/11/2026: as OPs gravadas (id e número), para abrir os serviços de terceiro depois
        const criadas: string[] = [];   // 7.x: o lote é gravado uma OP por vez; se uma falha no meio, a pessoa precisa saber quais já existem
        const avisosConfig: string[] = [];
        if (desmembrar) {
          // Criar uma OP por veículo com sufixo /01, /02... — valor dividido
          // igualmente entre as unidades (resto de arredondamento na última).
          const veiculos = form.veiculos || [];
          const valoresTotal = dividirValorEmUnidades(parseMoedaOuNull(form.valor_total), qty);
          const unidades = misto ? unidadesDosGrupos(grupos) : null;
          // Fluxo misto: a mão de obra (de onde sai a comissão) só vale para as unidades que passam pela produção; as de envio ficam sem
          const produz = unidades ? unidades.map(u => !grupoEhDeEnvio(grupos[u.grupo])) : null;
          const valoresMO     = ehFluxoMisto && produz ? dividirSoEntreElegiveis(parseMoedaOuNull(form.valor_mao_de_obra), produz, dividirValorEmUnidades) : dividirValorEmUnidades(parseMoedaOuNull(form.valor_mao_de_obra), qty);
          const valoresMOSerr = ehFluxoMisto && produz ? dividirSoEntreElegiveis(parseMoedaOuNull(form.valor_mao_de_obra_serralheria), produz, dividirValorEmUnidades) : dividirValorEmUnidades(parseMoedaOuNull(form.valor_mao_de_obra_serralheria), qty);
          for (let i = 0; i < qty; i++) {
            const suf = String(i + 1).padStart(2, '0');
            let payload = makePayload(`${baseOpl}/${suf}`, veiculos[i], { total: valoresTotal[i], mo: valoresMO[i], moSerr: valoresMOSerr[i] });
            // fluxo misto: a OP nasce com o fluxo (e o destino/frete) do grupo da unidade
            if (ehFluxoMisto && unidades) {
              payload = ajustarOpPeloFluxoDoGrupo(payload, grupos[unidades[i].grupo], cepParaGravar) as typeof payload;
              // 24/11/2026: a unidade de envio não espera carro nenhum: leva a DATA de entrega; a de adaptação leva os DIAS depois da chegada
              if (grupoEhDeEnvio(grupos[unidades[i].grupo])) { payload.prazo_dias_apos_chegada = null; payload.data_prevista_entrega = form.prazo_entrega || null; }
            }
            if (unidades) {
              // lote misto: serviços, itens vendidos (e valor, se informado por grupo) da unidade vêm do grupo
              payload.resumo_servicos = unidades[i].servicos;
              payload.itens_vendidos = semMarcaDaFormacao(unidades[i].itens as ItemDemanda[]);
              if (unidades[i].valor != null) payload.valor_total = unidades[i].valor;
            }
            const { data, error } = await supabase.from('oples')
              .insert([payload])
              .select().single();
            if (error) {
              if (criadas.length) {
                await registrarNoCard(criadas);
                throw new Error(`A OP ${baseOpl}/${suf} não foi criada (${error.message}). Já foram criadas: ${criadas.join(', ')}. Não crie o lote de novo. Para criar as que faltam, marque "OP sem pedido de venda" e digite o número completo de cada uma (por exemplo ${baseOpl}/${suf}), com quantidade 1.`);
              }
              throw error;
            }
            criadas.push(`${baseOpl}/${suf}`);
            criadasComId.push({ id: data.id, opl: data.opl, data_prevista_entrega: data.data_prevista_entrega });
            // a OP só existe agora, então é aqui que as respostas e o material
            // são gravados — no formulário ainda não havia id
            const falhaConfig = await gravarConfiguracaoDaOp({
              opl: data, respostas: respostasDaUnidade(respostasCarro, i),
              currentUser,
            });
            if (falhaConfig) avisosConfig.push(`${data.opl}: ${falhaConfig}`);
            // a mesma OP que decidiu a etapa (o fluxo misto não tem fluxo no cabeçalho, então as unidades dele seguem pelo PCP, como sempre seguiram)
            const falhaHistorico = await registrarEventoDireto(data, opParaOStatus(veiculos[i]));
            if (falhaHistorico) avisosHistorico.push(`${data.opl} (${falhaHistorico})`);
            if (i === 0) firstData = data;
          }
          await registrarNoCard(criadas);
          onSaved?.(firstData as Opl, 'op');
          // 25/11/2026: OP só de serviço de terceiro: um serviço por tipo e por unidade, ligado a cada OP /NN
          let avisoDosServicos = '';
          if (soServicoDeTerceiro) {
            const feito = await abrirServicosDaOp({ ops: criadasComId, modelo: { ...criadasComId[0], tipos_servico_terceiro: form.tipos_servico_terceiro, obs_servico_terceiro: form.obs_servico_terceiro, cliente_nome: form.cliente_nome.trim(), data_prevista_entrega: form.prazo_entrega } });
            avisoDosServicos = feito.avisos.length
              ? `\nOs serviços de terceiro NÃO foram todos abertos: ${feito.avisos.join(' ')} Abra cada OP e use "Pedir serviço de terceiro".`
              : `\n${feito.abertos} serviço(s) de terceiro aberto(s) no quadro de Serviços de terceiros.`;
          }
          alert(`${qty} OPs criadas: ${baseOpl}/01 até ${baseOpl}/${String(qty).padStart(2,'0')}${ehFluxoMisto ? `\n${resumoDosFluxos(grupos)}` : ''}${avisoDosServicos}`);
          // 7.x: as respostas sobre o carro e a lista de material são gravadas depois da OP; se falharem, a OP existe e a pessoa precisa saber
          if (avisosConfig.length) mostrarAviso(`As OPs foram criadas, mas nem tudo foi gravado:\n${avisosConfig.join('\n')}\nAbra a OP e confira as respostas sobre o carro e a lista de material.`, 'atencao');
          if (avisosHistorico.length) mostrarAviso(`As OPs foram criadas direto na fila do Telecom, mas o registro no histórico não foi gravado em: ${avisosHistorico.join('; ')}.`, 'atencao');
          onClose();
          return;
        } else {
          const { data, error } = await supabase.from('oples').insert([makePayload(baseOpl)]).select().single();
          if (error) throw error;
          const falhaConfig = await gravarConfiguracaoDaOp({
            opl: data, respostas: respostasDaUnidade(respostasCarro, 0), currentUser,
          });
          // 7.x: a OP já existe; se as respostas sobre o carro ou a lista de material não foram gravadas, o aviso fica na tela (aviso solto, porque quem chamou pode fechar este modal em seguida)
          await registrarNoCard([data.opl]);
          if (falhaConfig) mostrarAviso(`A OP ${data.opl} foi criada, mas nem tudo foi gravado: ${falhaConfig}\nAbra a OP e confira as respostas sobre o carro e a lista de material.`, 'atencao');
          // 01/12/2026: Rádio sem veículo nasce na fila do Telecom; o histórico diz por que a OP não passou pelo PCP (falha ao gravar o histórico não desfaz a OP, mas aparece)
          const rotaDaOp = rotaDoRadioSemVeiculo(opParaOStatus());
          if (rotaDaOp) {
            const falhaHistorico = await registrarEventoDireto(data, opParaOStatus());
            if (falhaHistorico) mostrarAviso(`A OP ${data.opl} foi criada na fila do Telecom, mas o registro no histórico dela não foi gravado (${falhaHistorico}).`, 'atencao');
            else mostrarAviso(rotaDaOp === 'adaptacao'
              ? `OP ${data.opl} criada: Rádio sem veículo vai para o Telecom e, depois dele, para a liberação do Comercial, sem passar pelo PCP.`
              : `OP ${data.opl} criada: Rádio sem veículo vai direto para o Telecom, sem passar pelo PCP.`, 'ok');
          }
          if (soServicoDeTerceiro) {
            const feito = await abrirServicosDaOp({ ops: [{ id: data.id, opl: data.opl }], modelo: { ...data, tipos_servico_terceiro: form.tipos_servico_terceiro, obs_servico_terceiro: form.obs_servico_terceiro, cliente_nome: form.cliente_nome.trim(), data_prevista_entrega: form.prazo_entrega } });
            if (feito.avisos.length) mostrarAviso(`A OP ${data.opl} foi criada, mas o serviço de terceiro NÃO foi aberto: ${feito.avisos.join(' ')}\nAbra a OP e use "Pedir serviço de terceiro".`, 'atencao');
            else mostrarAviso(`OP ${data.opl} criada: o serviço de terceiro já está no quadro de Serviços de terceiros.`, 'ok');
          }
          onSaved?.(data, 'op');
          setSavedOp(data);
          return; // vai para o passo 2 (documentos) em vez de fechar
        }
      } else {
        // Correção de 07/10/2026 (erro "Could not find the 'criado_por' column of 'sac_ordens_servico'" mostrado à Letícia ao lançar a OS pelo card do CRM):
        // este caminho foi escrito em 23/07 com nomes de coluna que a tabela nunca teve (criado_por, descricao_problema, equipamento, data_prevista) e sem gerar o
        // número da OS; por isso nenhuma OS saiu daqui — as que existem vieram da tela do SAC. Agora grava nas colunas reais e gera o número como o SAC faz.
        const payloadBase = {
          tipo_servico:         form.tipo_servico,
          defeito_reclamado:    form.descricao_problema.trim(),
          equipamento_nome:     form.equipamento || null,
          numero_serie:         form.numero_serie || null,
          // Correção de 26/11/2026 (erro "sac_ordens_servico_empresa_check" mostrado à Letícia ao lançar a OS de um card da Detech): o formulário
          // da OP escreve a empresa como 'Detech', mas a tabela de OS do SAC só aceita 'ACN' ou 'DETECH' (como o resto da tela do SAC grava).
          empresa:              /detech/i.test(String(form.empresa || '')) ? 'DETECH' : 'ACN',
          cliente_nome:         form.cliente_nome.trim(),
          responsavel_nome:     form.responsavel.trim(),
          data_abertura:        form.data_entrada,
          data_prevista_entrega: form.prazo_entrega || null,
          observacoes:          form.observacoes || null,
          resumo_servicos:      form.resumo_servicos || null,
          // S3 (29/10/2026): a OS lançada aqui já vem vendida (valor e pedido de venda do card): não passa por cotação nem nasce "Aberta" sem dono; vai direto para a execução (SacFluxo.ts)
          status:               statusInicialDaOsDoCrm(form.quem_executa),
          cobranca:             'cobrada',
          aprovado:             true,
          quem_executa:         quemExecutaValido(form.quem_executa),
          numero_pv:            numeroPvParaOS(crmCard?.numero_pv),
          // (a leitura do valor vale a mesma da OP; o `parseMoedaOuNull` do ramo da OP não existe aqui, por isso a leitura direta)
          valor_total:          (() => { const v = lerValorDigitado(form.valor_total); return v.valor !== undefined ? v.valor : null; })(),
          criado_por_nome:      currentUser?.nome,
          criado_por_email:     currentUser?.email,
          atualizado_em:        new Date().toISOString(),
          crm_oportunidade_id:  crmCard?.id || null,
        };
        // Se o número sorteado já existir (23505), gera o próximo e tenta de novo, como no SAC.
        let data: Livre | null = null;
        for (let tentativa = 0; tentativa < 5; tentativa++) {
          const numero_os = await gerarNumeroOS();
          const r = await supabase.from('sac_ordens_servico').insert([{ ...payloadBase, numero_os }]).select().single();
          if (!r.error) { data = r.data; break; }
          if (r.error.code !== '23505') throw r.error;
        }
        if (!data) throw new Error('Não foi possível gerar um número de OS único. Tente de novo.');
        // S3 (29/10/2026): quem executa. Laboratório: a demanda de execução nasce junto (sem ela o Laboratório não enxerga a OS: foi o que deixou 3 OS sem dono); o SAC: a OS já está "Em Execução" e o
        // botão "Concluir OS" é dele. A OS já existe aqui; se a demanda falhar, o aviso é vermelho e fica na tela (a janela fecha logo em seguida).
        if (quemExecutaValido(form.quem_executa) === 'laboratorio') {
          const { error: errDem } = await supabase.from('demandas_setoriais').insert([demandaDeExecucaoDaOsDoCrm({
            numero: data.numero_os, equipamento: form.equipamento || form.tipo_servico, defeito: form.descricao_problema, usuario: currentUser, agora: new Date().toISOString(), osId: data.id,
          })]);
          if (errDem) mostrarAviso(`A OS ${data.numero_os} foi aberta, mas não foi possível criar a demanda de execução para o Laboratório (${errDem.message}). Avise o PCP ou a TI: a OS existe e precisa dessa demanda para seguir.`, 'erro');
        }
        if (crmCard?.id) await resolverAvisoSemOp(String(crmCard.id), currentUser?.nome);   // a venda ganha virou OS: o aviso "sem OP" deixa de valer
        onSaved?.(data as Opl, 'os');
      }
      onClose();
    } catch (e: unknown) {
      setErro(explicarErroDoBanco(e) || 'Erro ao salvar.');
    } finally {
      setSalvando(false);
    }
  };

  if (!isOpen) return null;

  // ── Passo 2: documentos após OP criada ──────────────────────────────────────
  if (savedOp) {
    return (
      <div className="acn-nop-ov">
        <div className="acn-nop-modal acn-nop-modal-2">
          <div className="acn-nop-cab acn-nop-cab-2">
            <div className="acn-nop-cab-ic">📎</div>
            <div className="acn-nop-cab-meio">
              <div className="acn-nop-cab-sup acn-nop-cab-sup-2">OP CRIADA COM SUCESSO</div>
              <div className="acn-nop-cab-tit">Anexar Documentos — {savedOp.opl}</div>
            </div>
          </div>
          <div className="acn-nop-p2-corpo">
            <div className="acn-nop-ok">
              ✅ OP <strong>{savedOp.opl}</strong> criada! Agora você pode anexar documentos (proposta, orçamento, fotos) que acompanharão esta OP em todos os setores.
            </div>
            <UploadAnexosInline oplId={savedOp.id} oplNumero={savedOp.opl} currentUser={currentUser} />
            {/* 16/12/2026: quando a nota de remessa da concessionária já chegou, o Comercial a anexa aqui */}
            <TelaSobDemanda chave={savedOp.id}><QuadroRemessaDaOp key={savedOp.id} opl={savedOp as Opl} currentUser={currentUser} /></TelaSobDemanda>
          </div>
          <div className="acn-nop-rodape">
            <Botao variante="secundario" className="acn-nop-b-rod" onClick={onClose}>
              Pular
            </Botao>
            <Botao variante="primario" className="acn-nop-b-rod acn-nop-b-rod-p" onClick={onClose}>
              ✅ Concluir
            </Botao>
          </div>
        </div>
      </div>
    );
  }

  const isOP = form.tipo === 'OP';

  return (
    <div className="acn-nop-ov">
      <div className="acn-nop-modal acn-nop-modal-1">

        {/* Header */}
        <div className="acn-nop-cab">
          <div className="acn-nop-cab-ic">{isOP ? '🔧' : '📋'}</div>
          <div className="acn-nop-cab-meio">
            <div className="acn-nop-cab-sup">
              {crmCard ? `VINCULADO: ${crmCard.titulo}` : 'GERAÇÃO CENTRALIZADA'}
            </div>
            <div className="acn-nop-cab-tit">Nova {isOP ? 'Ordem de Produção (OP)' : 'Ordem de Serviço (OS)'}</div>
          </div>
          <Botao className="acn-nop-b acn-nop-fechar" onClick={onClose} disabled={salvando}>✕</Botao>
        </div>

        {/* Body */}
        <div className="acn-nop-corpo">

          {/* Tipo + Empresa */}
          <div className="acn-nop-gr g2 m12">
            <div>
              <div className="acn-nop-rot r4">Tipo de Documento *</div>
              <div className="acn-nop-togs">
                {(['OP','OS'] as const).map(t => (
                  <label key={t} className={'acn-nop-tog' + (form.tipo===t ? ' sel' : '')}>
                    <input type="radio" name="tipo" value={t} checked={form.tipo===t}
                      onChange={() => setF('tipo', t)} className="acn-nop-oculto" />
                    {t === 'OP' ? '🔧' : '📋'} {t}
                  </label>
                ))}
              </div>
            </div>
            <div>
              <div className="acn-nop-rot r4">Empresa *</div>
              <div className="acn-nop-togs">
                {(['ACN','Detech'] as const).map(e => (
                  <label key={e} className={'acn-nop-tog' + (form.empresa===e ? ' sel' : '')}>
                    <input type="radio" name="empresa" value={e} checked={form.empresa===e}
                      onChange={() => setF('empresa', e)} className="acn-nop-oculto" />
                    {e}
                  </label>
                ))}
              </div>
            </div>
          </div>

          {/* Cliente */}
          <div className="acn-nop-bl">
            <div className="acn-nop-rot">Cliente *</div>
            <ClienteAutocomplete
              value={form.cliente_nome}
              onChange={v => setForm(f => ({ ...f, cliente_nome: v, _cliente_id: null, ...(f._doc_auto ? { cliente_documento: '', _doc_auto: false } : {}) }))}
              onSelect={c => setForm(f => ({ ...f, cliente_nome: c.nome, _cliente_id: c.id, ...(documentoParaGravar(c.documento) ? { cliente_documento: formatarDocumento(c.documento), _doc_auto: true } : (f._doc_auto ? { cliente_documento: '', _doc_auto: false } : {})) }))}
              placeholder="Nome do cliente..."
            />
            {isOP && (
              <div className="acn-nop-doc">
                <div className="acn-nop-rot">CPF/CNPJ do cliente{pedeDocumentoDoCliente ? ' *' : ''}</div>
                <input className="acn-input" inputMode="numeric" value={form.cliente_documento} placeholder="CPF ou CNPJ"
                  onChange={e => setForm(f => ({ ...f, cliente_documento: formatarDocumento(e.target.value), _doc_auto: false }))} />
                <div className="acn-ajuda">{pedeDocumentoDoCliente ? 'Obrigatório no envio de material: o Financeiro cota o frete com este número.' : 'Opcional neste fluxo.'}</div>
              </div>
            )}
          </div>

          {/* Campos OP */}
          {isOP && (
            <>
              {/* ITENS VENDIDOS VÊM PRIMEIRO — pedido do usuário em 26/09/2026.
                  Não é gosto de tela: são os itens que decidem quais perguntas
                  cada carro vai receber (a árvore de configuração). Preenchê-los
                  depois do veículo obrigaria a voltar e refazer. No lote misto a
                  lista de cada grupo continua sendo editada lá embaixo. */}
              {!loteEhMisto && (
                <div className="acn-nop-itens">
                  <div className="acn-nop-rot-box">
                    1 · O QUE FOI VENDIDO
                  </div>
                  {avisoFormacao && <Faixa tom={avisoFormacao.erro ? 'erro' : 'info'}>{avisoFormacao.texto}</Faixa>}
                  <ItensVendidosEditor carros={carrosDaVenda} itens={form.itens_vendidos || []} onChange={v => setF('itens_vendidos', v)}
                    crmId={oportunidadeVinculada?.id || null} licitacaoId={form.licitacao_id || null}
                    unidades={Number(form.quantidade) > 1 && !soEnvio(fluxoEf) ? Number(form.quantidade) : 1}
                    comSetor={ehEnvioDeMaterial(form) || ehFluxoDeAdaptacao(form)} setorPadrao={setorPadraoDaVenda(form)} />   {/* 03/12/2026: em adaptação a marca também divide a OP (OP mista: adaptação + rádio) */}
                </div>
              )}

              {/* As perguntas sobre o carro vêm dos itens vendidos e são
                  respondidas aqui, pelo vendedor — ele é quem está com o
                  cliente. Só aparecem quando a venda leva Conjunto de
                  Instalação (regra de 28/09/2026). */}
              {!loteEhMisto && (
                <PerguntasDaVenda itensVendidos={form.itens_vendidos || []}
                  veiculoId={form.veiculo_id}
                  unidades={Number(form.quantidade) || 1}
                  loteMisto={loteMisto && Number(form.quantidade) > 1 && !soEnvio(fluxoEf)}
                  respostas={respostasCarro} onChange={setRespostasCarro} onPendentes={setPerguntasCarroPendentes} />
              )}

              {/* Fotos de como o carro chegou. Só faz sentido quando há carro:
                  venda de envio não tem veículo aqui (28/09/2026). */}
              {!ehVendaEnvio && (
                <FotosVeiculo valor={form.fotos_veiculo} currentUser={currentUser}
                  onChange={(v: unknown) => setF('fotos_veiculo', v)} />
              )}

              {/* Número OP: Pedido de Venda → PPPP.YYMMM */}
              <div className="acn-nop-gr g2">
                <div>
                  {semPv ? (
                    <>
                      <div className="acn-nop-rot">Número da OP * (sem pedido de venda)</div>
                      <input className="acn-input acn-nop-w" placeholder="Ex: 0000.2609 ou A1530.2608" aria-label="Número da OP"
                        value={form.opl} onChange={e => setForm(f => ({ ...f, opl: e.target.value.trimStart() }))} />
                    </>
                  ) : (
                    <>
                      <div className="acn-nop-rot">N° Pedido de Venda * (4 dígitos)</div>
                      <input className="acn-input acn-nop-w" placeholder="Ex: 1212" maxLength={4} aria-label="Pedido de venda"
                        value={form.pedido_venda} onChange={e => setF('pedido_venda', e.target.value.replace(/\D/g,''))} />
                    </>
                  )}
                  <label className="acn-nop-chk">
                    <input type="checkbox" checked={semPv} disabled={!!crmCard?.numero_pv}
                      onChange={e => { const v = e.target.checked; setSemPv(v); setForm(f => ({ ...f, pedido_venda: '', opl: '' })); }} />
                    OP sem pedido de venda
                  </label>
                  {!semPv && crmCard && (
                    <div className="acn-nop-pv-nota ok">🔗 Vinculada ao card do CRM: {crmCard.titulo}</div>
                  )}
                  {!crmCard && !pvCard && cardDaLicitacao && (
                    <div className="acn-nop-pv-nota ok">🔗 Vinculada ao card da licitação: {cardDaLicitacao.titulo}</div>
                  )}
                  {!semPv && !crmCard && pvErro && (
                    <div className="acn-nop-pv-nota erro">
                      ⚠️ Não foi possível conferir o PV {form.pedido_venda} no CRM ({pvErro}).{' '}
                      <Botao className="acn-nop-b acn-nop-lnk" onClick={() => setTentativaPv(n => n + 1)}>Tentar de novo</Botao>
                    </div>
                  )}
                  {!semPv && !crmCard && pvAchados && (
                    pvAchados.length === 0 ? (
                      !cardDaLicitacao && <div className="acn-nop-pv-nota aviso">PV {form.pedido_venda} não encontrado no CRM — a OP será criada sem vínculo.</div>
                    ) : pvAchados.length === 1 ? (
                      <div className="acn-nop-pv-nota ok">🔗 Vinculada ao PV {pvCard?.numero_pv}: {pvCard?.titulo}</div>
                    ) : (
                      <div className="acn-nop-pv-varias">
                        <div className="acn-nop-pv-nota aviso sem-margem">Mais de uma oportunidade com o PV {form.pedido_venda}. Escolha:</div>
                        <select className="acn-input acn-nop-w acn-nop-sel-p" aria-label="Oportunidade do PV"
                          value={pvCard?.id || ''} onChange={e => setPvCard(pvAchados.find(x => x.id === e.target.value) || null)}>
                          <option value="">{cardDaLicitacao ? '— o card da licitação —' : '— nenhuma (sem vínculo) —'}</option>
                          {pvAchados.map(x => <option key={x.id} value={x.id}>{x.titulo}</option>)}
                        </select>
                      </div>
                    )
                  )}
                </div>
                <div>
                  <div className="acn-nop-rot">Número OP gerado</div>
                  <div className={'acn-nop-opl' + (form.opl ? ' ok' : '')}>
                    {form.opl || 'A0000.AAMM'}
                    {form.opl && Number(form.quantidade) > 1 && !soEnvio(fluxoEf) && (
                      <span className="acn-nop-opl-lote">
                        → /01…/{String(form.quantidade).padStart(2,'0')}
                      </span>
                    )}
                    {form.opl && Number(form.quantidade) > 1 && soEnvio(fluxoEf) && (
                      <span className="acn-nop-opl-un">
                        · 1 OP com {form.quantidade} un.
                      </span>
                    )}
                  </div>
                </div>
              </div>
              {/* Origem da venda — aparece no Kanban da Adaptação e no Painel TV */}
              <div className="acn-nop-bl">
                <div className="acn-nop-rot r4">
                  Origem da venda *{crmCard && <span className="acn-nop-rot-sub"> · definida pelo funil do CRM</span>}
                </div>
                <div className="acn-nop-togs">
                  {ORIGENS.map(o => (
                    <Botao key={o.valor} className={'acn-nop-b acn-nop-origem' + (form.origem_venda === o.valor ? ' sel' : '')} data-origem={o.valor}
                      onClick={() => setF('origem_venda', o.valor)}>
                      {o.emoji} {o.label}
                    </Botao>
                  ))}
                </div>
              </div>
              <div className="acn-nop-gr g21">
                <div>
                  <div className="acn-nop-rot">Tipo de Projeto *</div>
                  <select className="acn-input acn-nop-w" value={form.tipo_projeto}
                    onChange={e => setF('tipo_projeto', e.target.value)}>
                    {TIPOS_PROJETO.map(t => (
                      <option key={t.label} value={t.label}>{t.emoji} {t.label}</option>
                    ))}
                    {/* OP antiga com tipo que saiu da lista continua exibindo o
                        proprio valor, em vez de aparecer em branco. */}
                    {form.tipo_projeto && !TIPOS_PROJETO.some(t => t.label === form.tipo_projeto) && (
                      <option value={form.tipo_projeto}>{form.tipo_projeto} (descontinuado)</option>
                    )}
                  </select>
                </div>
                <div>
                  <div className="acn-nop-rot">
                    {soEnvio(fluxoEf) ? 'Quantidade' : 'Qtd. Veículos'}
                  </div>
                  <input className="acn-input acn-nop-w" type="number" min={1}
                    value={form.quantidade} onChange={e => setF('quantidade', e.target.value)} />
                </div>
              </div>

              {/* Fluxo de entrega — é o que impede que item de puro envio caia na
                  fila da Adaptação. Sem isso preenchido a OP não é criada. */}
              {ehVendaEnvio ? (
                <div className="acn-nop-fluxo-env">
                  🚦 Fluxo de entrega: <strong>Envio de material</strong> (automático em Venda para Envio)
                </div>
              ) : (
              <div className="acn-nop-fluxo">
                <div className="acn-nop-fluxo-tit">🚦 Fluxo de Entrega *</div>
                <select className="acn-input acn-nop-w" value={form.fluxo_entrega}
                  onChange={e => {
                    setF('fluxo_entrega', e.target.value);
                    // 25/11/2026: "Somente serviço de terceiro" já nasce com a marca de serviço de terceiro ligada (os tipos são obrigatórios)
                    if (soTerceiros(e.target.value)) setF('servico_terceiro', true);
                    // fluxo misto: os grupos do lote customizável passam a escolher o fluxo; parte dos grupos que já estavam preenchidos é aproveitada
                    if (e.target.value === FLUXO_MISTO) {
                      setLoteMisto(true);
                      setGrupos(grupos.length > 1 || grupos[0]?.servicos || (grupos[0]?.itens || []).length
                        ? grupos
                        : grupoInicial(Number(form.quantidade) || 1, form.resumo_servicos || '', form.itens_vendidos || []));
                    }
                  }}>
                  <option value="">— Selecione como esta venda será entregue —</option>
                  {FLUXOS.map(f => <option key={f.valor} value={f.valor}>{f.label}</option>)}
                  <option value={FLUXO_SO_TERCEIROS_DEF.valor}>{FLUXO_SO_TERCEIROS_DEF.label}</option>
                  <option value={FLUXO_MISTO}>{ROTULO_FLUXO_MISTO}</option>
                </select>
                <div className="acn-nop-fluxo-aj">
                  {ehFluxoMisto
                    ? 'Parte adaptada aqui e parte enviada, na mesma venda: cada grupo do lote (abaixo) escolhe o seu fluxo e, se for envio, o seu destino e frete. Cada unidade vira uma OP /01, /02…'
                    : form.fluxo_entrega
                      ? [...FLUXOS, FLUXO_SO_TERCEIROS_DEF].find(f => f.valor === form.fluxo_entrega)?.ajuda
                      : 'Define se a OP vai para a Adaptação, para a Fabricação, ou direto para separação e envio.'}
                </div>
                {ehFluxoMisto && !(Number(form.quantidade) > 1) && (
                  <div className="acn-nop-aviso-erro">⚠️ O fluxo misto precisa de 2 ou mais unidades: aumente a quantidade, ou escolha o fluxo da venda direto.</div>
                )}
                {/* 01/12/2026: Rádio sem veículo escolhido não passa pelo PCP; a faixa diz para onde a OP vai com o fluxo que está escolhido (RadioSemVeiculo.ts) */}
                {rotaDoRadio && (
                  <div className="acn-nop-fluxo-aj" data-teste="radio-sem-veiculo" data-rota={rotaDoRadio}>
                    {rotaDoRadio === 'adaptacao'
                      ? '📡 Rádio sem veículo: a OP não passa pelo PCP nem pela Adaptação. O Telecom separa e ela segue para a liberação do Comercial, sem frete.'
                      : '📡 Rádio sem veículo: a OP vai direto para o Telecom, sem passar pelo PCP. O Telecom separa, embala e abre o frete.'}
                    {' '}Se o rádio será instalado num carro, escolha o veículo mais abaixo e a OP segue o caminho de sempre, pelo PCP.
                  </div>
                )}
              </div>
              )}

              {modoErroEf && (
                <div className="acn-nop-aviso-erro">
                  ⚠️ Não foi possível conferir se este tipo de venda exige o veículo ({modoErroEf}).{' '}
                  <Botao className="acn-nop-b acn-nop-lnk" onClick={() => setTentativaModo(n => n + 1)}>Tentar de novo</Botao>
                </div>
              )}

              {/* Quem paga o frete: se for o cliente (FOB), a Logística não
                  precisa cotar — o Almoxarifado pula direto essa etapa ao
                  embalar (regra pedida pelo usuário em 24/09/2026). Aparece em
                  qualquer fluxo que termine com a mercadoria saindo daqui. */}
              {precisaFrete && (
                <div className="acn-nop-frete-box">
                  <div className="acn-nop-rot">🚚 Frete *</div>
                  <div className="acn-nop-togs">
                    {[
                      { v:'CIF', label:'CIF — a empresa paga o frete' },
                      { v:'FOB', label:'FOB — o cliente paga o frete' },
                    ].map(opt => (
                      <Botao key={opt.v} className={'acn-nop-b acn-nop-frete' + (form.frete_responsavel === opt.v ? ' sel' : '')}
                        onClick={() => setF('frete_responsavel', opt.v)}>
                        {opt.label}
                      </Botao>
                    ))}
                  </div>
                  <div className={'acn-nop-frete-aj' + (form.frete_responsavel === 'FOB' ? ' fob' : '')}>
                    {form.frete_responsavel === 'FOB'
                      ? 'Cliente paga o frete: esta OP não vai para cotação da Logística — segue direto para liberação comercial depois de embalada.'
                      : 'Depois de embalada, a OP abre pedido de frete para a Logística cotar.'}
                  </div>
                  {form.tipo === 'OP' && <PerguntaSomarFrete valor={form.somar_frete} onChange={(v) => setF('somar_frete', v)} pct={pctFrete} />}
                </div>
              )}

              {/* Destino — pode ficar em branco agora e ser completado depois na
                  própria OPL; é o dado que o aproveitamento de frete vai usar. */}
              <div className="acn-nop-gr g211">
                <div>
                  <div className="acn-nop-rot">Cidade de Entrega</div>
                  <input className="acn-input acn-nop-w" placeholder={exigeEnderecoCompleto(form.tipo_projeto, fluxoEf, form.frete_responsavel) ? 'Obrigatório (frete por conta da empresa)' : 'Opcional — pode preencher depois'}
                    value={form.destino_cidade} onChange={e => setF('destino_cidade', e.target.value)} />
                </div>
                <div>
                  <div className="acn-nop-rot">UF</div>
                  <select className="acn-input acn-nop-w" value={form.destino_uf}
                    onChange={e => setF('destino_uf', e.target.value)}>
                    <option value="">—</option>
                    {UFS.map(u => <option key={u} value={u}>{u}</option>)}
                  </select>
                </div>
                <div>
                  <div className="acn-nop-rot">CEP</div>
                  <CampoCep valor={form.destino_cep} onChange={v => setF('destino_cep', v)} estilo={{ width:'100%' }} rotulo="CEP de entrega"
                    onResultado={(r) => { if (r.status === 'ok') { setF('destino_cidade', r.cidade); setF('destino_uf', r.uf); } }} />
                </div>
              </div>

              {/* Endereço completo (pedido do usuário em 15/10/2026): Venda para Envio com frete por conta da empresa. É de responsabilidade de quem gera a OP
                  e é o que a Logística vê na cotação. Cidade, UF e CEP acima passam a ser obrigatórios junto. */}
              {form.tipo === 'OP' && exigeEnderecoCompleto(form.tipo_projeto, fluxoEf, form.frete_responsavel) && (
                <div className="acn-nop-frete-box">
                  <div className="acn-nop-rot">📍 Endereço de entrega * <span className="acn-nop-rot-leve">— a Logística cota o frete com estes dados; confira com o cliente</span></div>
                  <div className="acn-nop-gr g211">
                    <div>
                      <div className="acn-nop-rot">Rua *</div>
                      <input className="acn-input acn-nop-w" value={form.destino_logradouro} onChange={e => setF('destino_logradouro', e.target.value)} />
                    </div>
                    <div>
                      <div className="acn-nop-rot">Número *</div>
                      <input className="acn-input acn-nop-w" value={form.destino_numero} onChange={e => setF('destino_numero', e.target.value)} />
                    </div>
                    <div>
                      <div className="acn-nop-rot">Bairro *</div>
                      <input className="acn-input acn-nop-w" value={form.destino_bairro} onChange={e => setF('destino_bairro', e.target.value)} />
                    </div>
                  </div>
                  <div className="acn-nop-gr g3">
                    <div>
                      <div className="acn-nop-rot">Complemento *</div>
                      <input className="acn-input acn-nop-w" placeholder="Se não houver: sem complemento" value={form.destino_complemento} onChange={e => setF('destino_complemento', e.target.value)} />
                    </div>
                    <div>
                      <div className="acn-nop-rot">Quem recebe *</div>
                      <input className="acn-input acn-nop-w" value={form.destino_destinatario} onChange={e => setF('destino_destinatario', e.target.value)} />
                    </div>
                    <div>
                      <div className="acn-nop-rot">Telefone de quem recebe *</div>
                      <CampoTelefone className="acn-input acn-nop-w" valor={form.destino_telefone} onChange={v => setF('destino_telefone', v)} />
                    </div>
                  </div>
                </div>
              )}

              {/* Envio direto: quantidade é só um número na mesma OP — sem lote
                  e sem dados por veículo. Avisa, para não parecer que sumiu. */}
              {Number(form.quantidade) > 1 && soEnvio(fluxoEf) && (
                <div className="acn-nop-env-nota">
                  📦 <strong>Envio:</strong> será criada <strong>1 OP com quantidade {form.quantidade}</strong>, sem lote —
                  como não passa pela produção, não há veículo para acompanhar um a um.
                </div>
              )}

              {/* Veículos individuais quando qty > 1 e a OP vai gerar lote */}
              {Number(form.quantidade) > 1 && !soEnvio(fluxoEf) && (
                <div className="acn-nop-lote">
                  <div className="acn-nop-lote-tit">
                    🚗 Dados por Veículo (desmembramento)
                  </div>
                  {/* Lote misto: grupos de veículos com serviços diferentes */}
                  {!ehFluxoMisto && (
                  <label className="acn-nop-lote-chk">
                    <input type="checkbox" checked={loteMisto}
                      onChange={e => {
                        setLoteMisto(e.target.checked);
                        if (e.target.checked) setGrupos(grupoInicial(Number(form.quantidade) || 1, form.resumo_servicos || '', form.itens_vendidos || []));
                      }} />
                    Adaptações e/ou itens diferentes entre os veículos (lote misto)
                  </label>
                  )}
                  {/* O usuário pediu a escolha como dois botões, em 26/09/2026:
                      é a primeira decisão do lote e estava escondida num
                      checkbox de uma linha. A caixa acima continua e manda no
                      estado — os botões só a tornam visível. */}
                  {!ehFluxoMisto && (
                  <div className="acn-nop-lote-bts">
                    {[{ misto:false, rotulo:'Lote igual', ajuda:'Todos os carros iguais — informe só a quantidade' },
                      { misto:true,  rotulo:'Lote customizável', ajuda:'Carro a carro: veículo e itens podem variar' }].map(op => (
                      <Botao key={op.rotulo} title={op.ajuda} className={'acn-nop-b acn-nop-lote-bt' + (loteMisto === op.misto ? ' sel' : '')}
                        onClick={() => {
                          setLoteMisto(op.misto);
                          if (op.misto) setGrupos(grupoInicial(Number(form.quantidade) || 1, form.resumo_servicos || '', form.itens_vendidos || []));
                        }}>
                        {op.rotulo}
                      </Botao>
                    ))}
                  </div>
                  )}
                  {(loteMisto || ehFluxoMisto) && (
                    <div className="acn-nop-lote-grupos">
                      {avisoFormacao && <Faixa tom={avisoFormacao.erro ? 'erro' : 'info'}>{avisoFormacao.texto}</Faixa>}
                      <GruposLoteMisto quantidade={Number(form.quantidade) || 1} grupos={grupos} onChange={setGrupos} fluxoMisto={ehFluxoMisto}
                        crmId={oportunidadeVinculada?.id || null} licitacaoId={form.licitacao_id || null} />
                      <div className="acn-nop-lote-nota">
                        Um grupo com 1 veículo é o carro personalizado sozinho — crie um grupo por unidade pra deixar o lote todo diferente.
                      </div>
                      {/* 09/12/2026: no fluxo misto o frete é de cada grupo; a resposta "somar o frete" vale para todas as unidades que terminam em envio */}
                      {ehFluxoMisto && !precisaFrete && perguntaFrete && (
                        <div className="acn-nop-frete-box"><PerguntaSomarFrete valor={form.somar_frete} onChange={(v) => setF('somar_frete', v)} pct={pctFrete} /></div>
                      )}
                    </div>
                  )}
                  {/* Modelo também por unidade — carro pode variar mesmo sem lote misto
                      (ex.: mesmo serviço em modelos diferentes). Chassi/placa já eram por unidade. */}
                  {/* Na grade abaixo, o minmax dá piso à coluna do veículo e deixa
                      as outras encolherem: sem o piso ela sumia, sem o minmax(0,…)
                      nas outras o nome do veículo empurrava a Placa para fora. */}
                  {(form.veiculos || []).map((v, i) => (
                    <div key={i} className="acn-nop-un">
                      <span className={'acn-nop-un-n' + (loteMisto ? ' misto' : '')}>
                        {String(i+1).padStart(2,'0')}
                        {loteMisto && (() => { const u = unidadesDosGrupos(grupos)[i]; return u ? <span className="acn-nop-un-g">{LETRA(u.grupo)}</span> : null; })()}
                      </span>
                      {/* Veículo POR UNIDADE — sem isto, um lote com carros
                          diferentes gravaria o mesmo veículo em todas as OPs
                          irmãs, e a estrutura de material sairia errada em
                          todas menos uma (corrigido em 26/09/2026). */}
                      {/* minWidth:0 é o que impede a coluna de esticar: numa
                          grade o filho não encolhe abaixo do conteúdo por
                          padrão, e o nome do veículo empurrava a Placa para
                          fora da tela. */}
                      {mostraVeiculoDaUnidade(i) ? (
                        <SelectVeiculo compacto className="acn-nop-veic-un"
                          valor={v.veiculo_id || ''} currentUser={currentUser}
                          recarregarEm={form.veiculo_id}
                          onChange={(id: string, ficha: Livre | null) => {
                            const veiculos = [...(form.veiculos||[])];
                            // a ficha vem do próprio seletor (inclui a que acabou de ser cadastrada no
                            // "+ Novo"); a lista carregada só no início é a reserva (29/09/2026)
                            const vc = ficha || veiculosCarregados.find(x => x.id === id);
                            veiculos[i] = { ...veiculos[i], veiculo_id: id,
                                            modelo: vc ? vc.nome_exibicao : veiculos[i]?.modelo };
                            setF('veiculos', veiculos);
                          }} />
                      ) : <span />}
                      {/* 03/12/2026 (pedido do usuário): o carro vem do veículo do catálogo; o modelo só se ESCREVE no reboque (que tem catálogo próprio) — nos outros ele aparece sozinho ao escolher o veículo */}
                      <input className="acn-input" placeholder={form.tipo_projeto === 'Reboque' ? 'Modelo' : 'Modelo (vem do veículo)'} value={v.modelo || ''}
                        readOnly={form.tipo_projeto !== 'Reboque'}
                        onChange={e => {
                          const veiculos = [...(form.veiculos||[])];
                          veiculos[i] = { ...veiculos[i], modelo: e.target.value };
                          setF('veiculos', veiculos);
                        }} />
                      {unidadeSoEnvio(i) ? (
                        <span className="acn-ajuda acn-nop-un-envio" data-teste={'unidade-envio-' + (i + 1)}>Envio: sem chassi nem placa</span>
                      ) : (<>
                      <input className="acn-input" placeholder="Chassi" value={v.chassi}
                        onChange={e => {
                          const veiculos = [...(form.veiculos||[])];
                          veiculos[i] = { ...veiculos[i], chassi: e.target.value };
                          setF('veiculos', veiculos);
                        }} />
                      <input className="acn-input" placeholder="Placa" value={v.placa}
                        onChange={e => {
                          const veiculos = [...(form.veiculos||[])];
                          veiculos[i] = { ...veiculos[i], placa: e.target.value.toUpperCase() };
                          setF('veiculos', veiculos);
                        }} />
                      </>)}
                    </div>
                  ))}
                </div>
              )}

              {/* Venda para Envio: não há veículo. Placa, chassi, modelo, mão de obra,
                  recebimento do veículo e serviço de terceiro (película, blindagem...)
                  não se aplicam. O que foi vendido já está no PV — anexe-o no passo 2
                  (documentos); não se recadastra item aqui. */}
              {ehVendaEnvio ? (<>
                <div className="acn-nop-bl">
                  <div className="acn-nop-rot">Valor Total (R$)</div>
                  <CampoMoeda className="acn-input acn-nop-w" placeholder="Ex: 45000"
                    value={form.valor_total} onChange={reais => setF('valor_total', reais)} />
                </div>
              </>) : (<>
              <div className="acn-nop-gr g3">
                <div>
                  <div className="acn-nop-rot">Placa</div>
                  <input className="acn-input acn-nop-w" placeholder="Ex: ABC-1234"
                    value={form.placa} onChange={e => setF('placa', e.target.value.toUpperCase())} />
                </div>
                <div>
                  <div className="acn-nop-rot">Chassi</div>
                  <input className="acn-input acn-nop-w" placeholder="Opcional"
                    value={form.chassi} onChange={e => setF('chassi', e.target.value)} />
                </div>
                <div>
                  <div className="acn-nop-rot">Modelo</div>
                  {form.tipo_projeto === 'Reboque' ? (
                    mostrandoNovoModelo ? (
                      <div className="acn-nop-mod">
                        <input className="acn-input acn-nop-w" placeholder="Nome do novo modelo"
                          value={novoModeloReboque} onChange={e => setNovoModeloReboque(e.target.value)} autoFocus
                          onKeyDown={e => e.key === 'Enter' && salvarNovoModeloReboque()} />
                        <Botao variante="primario" className="acn-nop-b acn-nop-mod-ok" onClick={salvarNovoModeloReboque}>✓</Botao>
                        <Botao variante="secundario" className="acn-nop-b acn-nop-mod-x" onClick={() => { setMostrandoNovoModelo(false); setNovoModeloReboque(''); }}>✕</Botao>
                      </div>
                    ) : (
                      <>
                      <select className="acn-input acn-nop-w" value={form.modelo}
                        onChange={e => { if (e.target.value === '___NOVO___') setMostrandoNovoModelo(true); else setF('modelo', e.target.value); }}>
                        <option value="">— Selecione o modelo —</option>
                        {modelosReboque.map(m => <option key={m.id} value={m.nome}>{m.nome}</option>)}
                        <option value="___NOVO___">➕ Novo modelo...</option>
                      </select>
                      {modelosErro && <div className="acn-nop-modelos-erro">⚠️ Não foi possível carregar os modelos de reboque ({modelosErro}).</div>}
                      </>
                    )
                  ) : (
                    /* Um OU outro, nunca os dois: são a mesma informação, e dois
                       campos pedindo o mesmo confundem quem preenche (corrigido
                       com o usuário em 28/09/2026). Quem manda é a configuração
                       por tipo de venda, na Administração. */
                    mostraVeiculo ? (
                      <SelectVeiculo valor={form.veiculo_id} currentUser={currentUser}
                        placeholder={veiculoObrigatorio
                          ? 'Escolha o veículo (obrigatório nesta venda)'
                          : ehRadio
                            ? 'Opcional: escolha só se o rádio será instalado num veículo'
                            : 'Procure o veículo (marca, modelo ou ano)'}
                        onChange={(id: unknown, ficha: Livre | null) => {
                          setF('veiculo_id', id);
                          // o texto livre acompanha, para relatório antigo e
                          // busca continuarem enxergando o modelo. A ficha vem do próprio
                          // seletor: procurar só na lista carregada no início deixava o
                          // modelo em branco para veículo recém-cadastrado (lote 1673.2609,
                          // 29/09/2026).
                          const v = ficha || veiculosCarregados.find(x => x.id === id);
                          if (v) setF('modelo', v.nome_exibicao);
                        }} />
                    ) : (
                      /* 03/12/2026 (pedido do usuário): modelo digitado à mão saiu; o carro só entra pelo veículo do catálogo. Este tipo de venda está configurado, na Administração, para NÃO levar veículo */
                      <div className="acn-ajuda">Este tipo de venda não leva veículo.</div>
                    )
                  )}
                </div>
              </div>
              <div className="acn-nop-gr g2">
                <div>
                  <div className="acn-nop-rot">Valor Total (R$)</div>
                  <CampoMoeda className="acn-input acn-nop-w" placeholder="Ex: 45000"
                    value={form.valor_total} onChange={reais => setF('valor_total', reais)} />
                </div>
                {/* 25/11/2026: a OP só de serviço de terceiro não tem mão de obra nem previsão de chegada do veículo */}
                {!soServicoDeTerceiro && (
                <div>
                  <div className="acn-nop-rot">Valor M.O. (R$)</div>
                  <CampoMoeda className="acn-input acn-nop-w" placeholder="Ex: 12000"
                    value={form.valor_mao_de_obra} onChange={reais => setF('valor_mao_de_obra', reais)} />
                </div>
                )}
              </div>
              {!soServicoDeTerceiro && (<>
              <div className="acn-nop-bl">
                <div className="acn-nop-rot">Valor M.O. Serralheria (R$)</div>
                <CampoMoeda className="acn-input acn-nop-w" placeholder="Ex: 5000"
                  value={form.valor_mao_de_obra_serralheria} onChange={reais => setF('valor_mao_de_obra_serralheria', reais)} />
              </div>

              <div className="acn-nop-bl">
                <div className="acn-nop-rot">Previsão de chegada do veículo</div>
                <input type="date" className="acn-input acn-nop-w"
                  value={form.data_chegada_veiculo} onChange={e => setF('data_chegada_veiculo', e.target.value)} />
              </div>
              </>)}

              {/* ── Serviço de Terceiro ──────────────────────────────────────── */}
              <div className={'acn-nop-st' + (form.servico_terceiro ? ' ativo' : '')}>
                <label className="acn-nop-st-lbl">
                  <input type="checkbox" checked={form.servico_terceiro || soServicoDeTerceiro}
                    disabled={soServicoDeTerceiro}
                    onChange={e => setF('servico_terceiro', e.target.checked)}
                    className="acn-nop-st-chk" />
                  <span className={'acn-nop-st-tit' + (form.servico_terceiro ? ' ativo' : '')}>
                    {soServicoDeTerceiro ? '🛠️ Serviço de Terceiro desta OP (é a OP inteira)' : '⚠️ Necessita Serviço de Terceiro'}
                  </span>
                  {form.servico_terceiro && !soServicoDeTerceiro && (
                    <span className="acn-nop-st-chip">ATENÇÃO</span>
                  )}
                </label>

                {(form.servico_terceiro || soServicoDeTerceiro) && (
                  <div className="acn-nop-st-corpo">
                    <div className="acn-nop-st-rot">
                      Tipos de Serviço de Terceiro * <span className="acn-nop-st-sub">(marque todos que se aplicam)</span>
                    </div>
                    <div className="acn-nop-st-tipos">
                      {TIPOS_SERVICO_TERCEIRO.map(t => {
                        const sel = form.tipos_servico_terceiro.includes(t);
                        return (
                          <label key={t} className={'acn-nop-st-tipo' + (sel ? ' sel' : '')}>
                            <input type="checkbox" checked={sel}
                              onChange={() => setF('tipos_servico_terceiro',
                                sel ? form.tipos_servico_terceiro.filter(x => x !== t)
                                    : [...form.tipos_servico_terceiro, t])}
                              className="acn-nop-st-ck" />
                            {t}
                          </label>
                        );
                      })}
                    </div>
                    {form.tipos_servico_terceiro.includes('Outro') && (
                      <input className="acn-input acn-nop-w"
                        placeholder="Descreva o(s) serviço(s) de terceiro..."
                        value={form.obs_servico_terceiro}
                        onChange={e => setF('obs_servico_terceiro', e.target.value)} />
                    )}
                  </div>
                )}
              </div>
              </>)}
            </>
          )}

          {/* Os itens vendidos subiram para o topo do formulário em 26/09/2026
              — eles decidem as perguntas de configuração de cada carro. No lote
              misto continuam por grupo, editados em Dados por Veículo. */}

          {/* Resumo dos Serviços — OP (no lote misto, cada unidade usa o do seu grupo) */}
          {isOP && loteEhMisto && (
            <div className="acn-nop-lm-aviso">
              🧩 Lote misto: o resumo dos serviços e os itens vendidos de cada unidade vêm do seu grupo (acima, em Dados por Veículo).
            </div>
          )}
          {isOP && !loteEhMisto && (
            <div className="acn-nop-bl">
              <div className="acn-nop-rot">Resumo dos Serviços a serem executados</div>
              <textarea className="acn-input acn-nop-w acn-nop-ta acn-nop-ta-auto" rows={3}
                placeholder="Descreva os serviços que serão executados nesta OP..."
                value={form.resumo_servicos} onChange={e => setF('resumo_servicos', e.target.value)}
                onInput={e => { const t = e.currentTarget; t.style.height = 'auto'; t.style.height = t.scrollHeight + 'px'; }} />
            </div>
          )}

          {/* Campos OS */}
          {!isOP && (
            <>
              <div className="acn-nop-gr g2">
                <div>
                  <div className="acn-nop-rot">Tipo de Serviço *</div>
                  <select className="acn-input acn-nop-w" value={form.tipo_servico}
                    onChange={e => setF('tipo_servico', e.target.value)}>
                    {TIPOS_OS.map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div>
                  <div className="acn-nop-rot">Equipamento</div>
                  <input className="acn-input acn-nop-w" placeholder="Ex: Rádio Motorola APX"
                    value={form.equipamento} onChange={e => setF('equipamento', e.target.value)} />
                </div>
              </div>
              <div className="acn-nop-bl">
                <div className="acn-nop-rot">Descrição do problema / serviço *</div>
                <textarea className="acn-input acn-nop-w acn-nop-ta" rows={3}
                  placeholder="Descreva o que precisa ser feito..."
                  value={form.descricao_problema} onChange={e => setF('descricao_problema', e.target.value)} />
              </div>
              {/* S3 (29/10/2026): a OS lançada aqui já vem vendida: sem cotação, vai direto para a execução; o valor é o da venda e é o que o Fiscal fatura */}
              <div className="acn-nop-gr g2">
                <div>
                  <div className="acn-nop-rot">Valor Total (R$){crmCard && form.valor_total && <span className="acn-nop-rot-sub"> · vem da venda do card</span>}</div>
                  <CampoMoeda className="acn-input acn-nop-w" placeholder="Ex: 450" aria-label="Valor total da OS"
                    value={form.valor_total} onChange={reais => setF('valor_total', reais)} />
                </div>
                <div>
                  <div className="acn-nop-rot">Quem executa *</div>
                  <select className="acn-input acn-nop-w" value={form.quem_executa} aria-label="Quem executa a OS"
                    onChange={e => setF('quem_executa', e.target.value)}>
                    {Object.entries(ROTULOS_QUEM_EXECUTA).map(([v, r]) => <option key={v} value={v}>{r}</option>)}
                  </select>
                </div>
              </div>
              <div className="acn-nop-pv-nota ok">
                {form.quem_executa === 'sac'
                  ? 'A OS nasce Em Execução: quando o serviço terminar, o SAC usa "Concluir OS" e ela segue para o Fiscal.'
                  : 'A OS nasce Aprovada e o Laboratório recebe a demanda de execução; quando ele concluir, o SAC envia ao Fiscal.'}
                {crmCard?.numero_pv ? ` Pedido de venda ${numeroPvParaOS(crmCard.numero_pv)}.` : ''}
              </div>
              <div className="acn-nop-bl">
                <div className="acn-nop-rot">Resumo dos Serviços a serem executados</div>
                <textarea className="acn-input acn-nop-w acn-nop-ta acn-nop-ta-auto" rows={3}
                  placeholder="Descreva os serviços que serão executados nesta OS..."
                  value={form.resumo_servicos} onChange={e => setF('resumo_servicos', e.target.value)}
                  onInput={e => { const t = e.currentTarget; t.style.height = 'auto'; t.style.height = t.scrollHeight + 'px'; }} />
              </div>
            </>
          )}

          {/* Campos comuns */}
          <div className="acn-nop-gr g2">
            <div>
              <div className="acn-nop-rot">Data de Entrada *</div>
              <input type="date" className="acn-input acn-nop-w"
                value={form.data_entrada} onChange={e => setF('data_entrada', e.target.value)} />
            </div>
            {temUnidadeDeEnvio && (
              <div>
                <div className="acn-nop-rot">{ehFluxoMisto ? 'Prazo de Entrega das unidades de envio *' : 'Prazo de Entrega *'}</div>
                <input type="date" className="acn-input acn-nop-w"
                  value={form.prazo_entrega} onChange={e => setF('prazo_entrega', e.target.value)} />
                {form.tipo === 'OP' && <div className="acn-ajuda">É a data prometida ao cliente: depois só muda com motivo.</div>}
              </div>
            )}
            {temUnidadeDeAdaptacao && (
              <div>
                <div className="acn-nop-rot">{temUnidadeDeEnvio ? 'Prazo após a chegada do veículo (dias) — unidades da adaptação *' : 'Prazo após a chegada do veículo (dias) *'}</div>
                <input className="acn-input acn-nop-w" inputMode="numeric" autoComplete="off" maxLength={4} placeholder="Ex.: 30"
                  value={form.prazo_dias_apos_chegada} onChange={e => setF('prazo_dias_apos_chegada', somenteDigitos(e.target.value))} />
                <div className="acn-ajuda">
                  {(() => {
                    const dias = diasParaGravar(form.prazo_dias_apos_chegada);
                    const previsao = somarDias(form.data_chegada_veiculo, dias);
                    if (dias === null) return 'Quantos dias a fábrica leva da chegada do veículo até a conclusão; é também o que fica prometido ao cliente. Só números inteiros: 1, 2, 10, 30, 60…';
                    if (previsao) return `Entrega prevista: ${dataBr(previsao)} (previsão de chegada + ${dias} dia(s)). Recalcula quando o veículo chegar à matriz.`;
                    return `A data de entrega sai da chegada do veículo + ${dias} dia(s). Informe a previsão de chegada para já ter uma data, ou o SAC registra a chegada na OP.`;
                  })()}
                </div>
              </div>
            )}
          </div>

          {form.tipo === 'OP' && (
            <div className="acn-nop-bl">
              <div className="acn-nop-rot">Prazo de Garantia</div>
              <input className="acn-input acn-nop-w" maxLength={300}
                placeholder="Ex: 12 meses a partir da entrega · 90 dias mão de obra, 1 ano equipamento"
                value={form.prazo_garantia} onChange={e => setF('prazo_garantia', e.target.value)} />
            </div>
          )}

          <div className="acn-nop-bl">
            <div className="acn-nop-rot">Responsável *</div>
            <ColaboradorSelect departamentos={DEPTOS.comercial}
              value={form.responsavel}
              onChange={v => setF('responsavel', v)}
              placeholder="Selecione o responsável..."
            />
          </div>

          <div className="acn-nop-bl">
            <div className="acn-nop-rot">Observações</div>
            <textarea className="acn-input acn-nop-w acn-nop-ta" rows={2}
              placeholder="Observações adicionais..."
              value={form.observacoes} onChange={e => setF('observacoes', e.target.value)} />
          </div>

          {/* Vínculo CRM */}
          {crmCard && (
            <div className="acn-nop-vinc">
              🔗 Esta {isOP ? 'OP' : 'OS'} será vinculada ao card CRM: <strong>{crmCard.titulo}</strong>
            </div>
          )}

          {erro && (
            <div className="acn-nop-erro">
              ⚠️ {erro}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="acn-nop-rodape">
          <Botao variante="secundario" className="acn-nop-b-rod" onClick={onClose} disabled={salvando}>
            Cancelar
          </Botao>
          <Botao variante="primario" className="acn-nop-b-rod acn-nop-b-rod-p" onClick={salvar} disabled={salvando}>
            {salvando ? 'Salvando...' : `✅ Criar ${isOP ? 'OP' : 'OS'}`}
          </Botao>
        </div>
      </div>
    </div>
  );
}
