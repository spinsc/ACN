import React, { useState, useEffect, useCallback, useRef } from 'react';
import { escDados } from './EscaparHtml';
import { intervaloVisivel } from './IntervaloVisivel';
import { bancoRh as supabase } from './banco';
import { logChange, useFieldHighlight, useUnreadMap } from './AuditSystem';
import { combinaBusca } from './SearchUtils';
import { confirmar } from './Feedback';
import { CampoTelefone } from './CampoTelefone';
import { erroDeTelefone } from './Telefone';
import { baseOplDe, lerDivisorPorBaseDeLote } from './OpLotes';
import { montarModeloTecnicos, emitirDocumento, dataBR as dataDocBR } from './ComissaoDocumento';
import { calcularComissaoTecnicos, rotuloComissaoTecnicos } from './ComissaoCalculo';
import { tratarFalhaDeArquivoNovo } from './VersaoNova';
import { hojeISO, diaISO, Botao, Selo, Chips, ChipsMultiplos, SelectMultiplo, Faixa, Abas, type Familia } from './Interface';
import { lerDepartamentos, anexarDepartamentos, departamentosTexto, salvarVinculosDaPessoa, type DepartamentoRH } from './RhDepartamentos';
import { ModalDepartamentos } from './DepartamentosRH';
import { lerCargos, anexarCargos, salvarCargosDaPessoa, textoDosCargos, type CargoRH } from './RhCargos';
import type { Funcionario, LinhaFuncionario, Lancamento, Autorizacao, FechamentoComissao } from './RhTipos';
import { ModalCargos } from './CargosRH';
import RelatorioPersonalizadoRH from './RelatorioPersonalizadoRH';
import RelogioPonto from './RelogioPonto';
import { cpfValido, deveBaterPonto } from './PontoRh';
import { horarioDaPessoa, useMinutoAgora, erroDoHorario, horarioParaGravar, horaCurta, HORARIO_PADRAO } from './PontoHorario';
import { lerDiaDeTodos, situacaoDoDia } from './PontoSecullum';
import { resetColaboradoresCache } from './ColaboradorSelect';
import { TIPOS_NEGOCIO_CRM } from './MarkupTermometro';
import { CampoCep } from './CampoCep';
import { conferirCepAntesDeSalvar, cepParaGravar, soDigitosCep } from './Cep';
import Icone from './Icone';
import { useAbaNoEndereco } from './AbaNoEndereco';
import { mdiFilePdfBox, mdiPlus, mdiClipboardTextOutline, mdiPrinterOutline, mdiChevronDown, mdiChevronRight, mdiChevronUp, mdiPencilOutline, mdiTrashCanOutline, mdiAccountGroupOutline, mdiAccountOffOutline, mdiTimerOutline, mdiChartBoxOutline, mdiClose, mdiCheck, mdiInformationOutline, mdiTshirtCrewOutline, mdiFileDocumentOutline, mdiCalendarRange, mdiAccountOutline, mdiAccountWrenchOutline, mdiCashMultiple, mdiMagnify, mdiCheckCircleOutline, mdiClockOutline, mdiAccountMultipleOutline } from '@mdi/js';
import { CampoMoeda } from './CampoMoeda';
import type { UsuarioLogado } from './UsuarioLogado';

// ─────────────────────────────────────────────────────────────────────────────
// CONSTANTES
// ─────────────────────────────────────────────────────────────────────────────
const JORNADA_MIN = 527; // 8h47min por dia (8:00–17:47 com 1h almoço)

const TIPOS_LANCAMENTO = [
  { v:'Hora Extra',          grupo:'Crédito',  cor:'#16a34a' },
  { v:'Entrada Antecipada',  grupo:'Crédito',  cor:'#22c55e' },
  { v:'Atraso',              grupo:'Débito',   cor:'#dc2626' },
  { v:'Saída Antecipada',    grupo:'Débito',   cor:'#ef4444' },
  { v:'Falta',               grupo:'Débito',   cor:'#b91c1c' },
  { v:'Declaração',          grupo:'Débito',   cor:'#d97706' },
  { v:'Atestado',            grupo:'Neutro',   cor:'#6b7280' },
  { v:'Férias',              grupo:'Neutro',   cor:'#7c3aed' },
  { v:'Folga',               grupo:'Neutro',   cor:'#2563eb' },
  { v:'Viagem',              grupo:'Neutro',   cor:'#0891b2' },
];

// Uma linha dos relatórios de horas (saldo, faltas, atestados…) e os totais delas
type LinhaDeHoras = { nome: string; credito: number; debito: number; saldo: number; faltas: number; atestados: number; declaracoes: number; saidasAnt: number; entradasAnt: number };
type TotaisDeHoras = Omit<LinhaDeHoras, 'nome'>;
// O relatório por técnico (OS e OPs de cada um) e o resultado do cálculo da comissão
type EntradaTecnico = { tipo: 'os' | 'op'; id: string; numero: string | null; cliente: string | null; status: string | null; inicio: string | null | undefined; fim?: string | null; avaliacao?: string | null; veiculo?: string | null };
type Tecnico = { nome: string; semResp?: boolean; os: EntradaTecnico[]; op: EntradaTecnico[]; func: Funcionario | null | undefined; totalOS: number; totalOP: number };
type LinhaOs = { id: string; numero_os: string | null; cliente_nome: string | null; status: string | null; tecnico_responsavel?: string | null; data_inicio_manutencao?: string | null; data_conclusao_manutencao?: string | null; tipo_avaliacao?: string | null; veiculo_modelo?: string | null };
type LinhaOp = { id: string; opl: string; cliente_nome: string | null; status_geral: string | null; responsavel_comercial: string | null; data_entrada: string | null };
type ResultadoComissao = Awaited<ReturnType<typeof calcularComissaoTecnicos>>;

const TIPO_MAP = Object.fromEntries(TIPOS_LANCAMENTO.map(t => [t.v, t]));

const STATUS_COR: Record<string,string> = {
  'Ativo':      '#16a34a',
  'Em Viagem':  '#0891b2',
  'Folga':      '#2563eb',
  'Férias':     '#7c3aed',
  'Afastado':   '#dc2626',
  'Desligado':  '#6b7280',
};

// ─── Peças visuais do RH (Etapa 12c1, 01/10/2026) ────────────────────────────
// Só aparência: as contas, os filtros e o que cada quadro mostra são os de antes. A cor do status de presença e a do tipo de
// lançamento vêm do `Selo` / da família (uma cor por família, igual às outras telas). Os hex de STATUS_COR e de TIPOS_LANCAMENTO
// continuam valendo para as janelas e os relatórios que ainda não foram migrados (12c2 a 12c4).
const FAMILIA_PRESENCA: Record<string, Familia> = { 'Ativo': 'ok', 'Em Viagem': 'info', 'Folga': 'info', 'Férias': 'marca', 'Afastado': 'erro', 'Desligado': 'neutro' };
const FAMILIA_LANCAMENTO: Record<string, Familia> = {
  'Hora Extra': 'ok', 'Entrada Antecipada': 'ok', 'Atraso': 'atencao', 'Saída Antecipada': 'atencao', 'Falta': 'erro',
  'Declaração': 'atencao', 'Atestado': 'neutro', 'Férias': 'marca', 'Folga': 'info', 'Viagem': 'info',
};
function Indicadores({ itens, compacto = false }: { itens: { l: string; v: React.ReactNode; tom?: string }[]; compacto?: boolean }) {
  return (
    <div className={'acn-kpis' + (compacto ? ' acn-kpis-compactos' : '')}>
      {itens.map((k) => (
        <div key={k.l} className="acn-kpi">
          <span className="rot"><i data-acn-familia={k.tom || 'neutro'} />{k.l}</span>
          <span className="val acn-num">{k.v}</span>
        </div>
      ))}
    </div>
  );
}

// Quadros recolhíveis (Etapa 7.16, 01/10/2026): o sistema tem um clique GLOBAL no cabeçalho que alterna a classe `sec-collapsed` do cartão (DashboardTab),
// e estes quadros têm também o estado próprio (`collapsed`). Os dois começavam fora de sincronia (o KPI nasce recolhido, sem a classe): clicar no
// cabeçalho "abria" pelo estado e a classe escondia o corpo ao mesmo tempo. A classe agora segue o estado do quadro, nos dois caminhos (cabeçalho e seta).
// Efeito no banco de horas por tipo
function sinalDoTipo(tipo: string): number {
  const t = TIPO_MAP[tipo];
  if (!t) return 0;
  if (t.grupo === 'Crédito') return 1;
  if (t.grupo === 'Débito')  return -1;
  return 0; // Neutro
}

const fmtMin = (m: number) => {
  const abs = Math.abs(m);
  const h = Math.floor(abs / 60);
  const min = abs % 60;
  const sinal = m < 0 ? '-' : m > 0 ? '+' : '';
  return `${sinal}${h}h${String(min).padStart(2,'0')}`;
};

const fmtDate = (d: string) => d ? new Date(d + 'T00:00:00').toLocaleDateString('pt-BR') : '—';
const mesNome = (m: number) => ['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'][m-1];

// ─────────────────────────────────────────────────────────────────────────────
// GERADOR DE PDF DE AUTORIZAÇÃO (abre janela de impressão)
// ─────────────────────────────────────────────────────────────────────────────
function imprimirAutorizacao(autGravada: Pick<Autorizacao, 'tipo' | 'data' | 'hora_saida' | 'hora_retorno' | 'motivo' | 'aprovado_por'>, funcGravado: Funcionario | undefined) {   // aceita também o formulário, impresso quando a gravação da autorização falha
  const aut = escDados(autGravada);
  const func = escDados(funcGravado);
  // isTerceiro: verifica pelo cadastro do colaborador OU pelo tipo já gravado no banco
  const isTerceiro = func?.tipo_colaborador === 'Terceiro'
    || (aut.tipo||'').startsWith('Comunicação');
  const isSaida = (aut.tipo||'').includes('Saída');
  // Para reimpressão de registros antigos (tipo = 'Saída Antecipada'), normaliza o label
  const tipoBaseLabel = isTerceiro && !(aut.tipo||'').startsWith('Comunicação')
    ? (isSaida ? 'Comunicação de Saída Antecipada' : 'Comunicação de Entrada Antecipada')
    : (aut.tipo || '—');
  const tipoLabel = tipoBaseLabel;
  // Título do documento: Autorização (funcionário) ou Comunicação (terceiro)
  const tituloDoc = isTerceiro
    ? `COMUNICAÇÃO DE ${(isSaida ? 'SAÍDA ANTECIPADA' : 'ENTRADA ANTECIPADA')}`
    : `AUTORIZAÇÃO DE ${(isSaida ? 'SAÍDA ANTECIPADA' : 'ENTRADA ANTECIPADA')}`;
  const obsDoc = isTerceiro
    ? 'ℹ️ Este documento registra a comunicação de saída/entrada antecipada do prestador de serviços.'
    : '⚠️ Este documento deve ser assinado pelo Gerente Responsável antes da saída/entrada antecipada do funcionário.';
  const labelColaborador = isTerceiro ? 'Prestador / Terceiro' : 'Funcionário';
  const html = `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="UTF-8">
  <title>${tituloDoc}</title>
  <style>
    body { font-family: Arial, sans-serif; font-size: 12px; margin: 30px; color: #000; }
    h2 { text-align: center; font-size: 15px; margin-bottom: 4px; }
    .sub { text-align: center; font-size: 11px; margin-bottom: 20px; color: #555; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 16px; }
    td { padding: 6px 10px; border: 1px solid #999; vertical-align: top; }
    .label { font-weight: bold; width: 38%; background: #f5f5f5; }
    .assinatura { display: flex; justify-content: space-between; margin-top: 40px; }
    .assinatura div { width: 45%; text-align: center; }
    .linha { border-top: 1px solid #000; margin-bottom: 4px; }
    .obs { background: #fffbe6; border: 1px solid #ccc; padding: 8px; margin-bottom: 16px; font-size: 11px; }
    @media print { body { margin: 15mm; } }
  </style></head><body>
  <h2>ACN SINAL VERDE — ${tituloDoc}</h2>
  <div class="sub">Formulário de controle de ponto — ${new Date(aut.data+'T00:00:00').toLocaleDateString('pt-BR', {weekday:'long',year:'numeric',month:'long',day:'numeric'})}</div>
  <table>
    <tr><td class="label">${labelColaborador}</td><td>${func?.nome || '—'}</td></tr>
    <tr><td class="label">Cargo / Depto.</td><td>${[func?.cargo, departamentosTexto(func)].filter(Boolean).join(' — ') || '—'}</td></tr>
    <tr><td class="label">Tipo</td><td><strong>${tipoLabel}</strong></td></tr>
    <tr><td class="label">Data</td><td>${new Date(aut.data+'T00:00:00').toLocaleDateString('pt-BR')}</td></tr>
    <tr><td class="label">${isSaida ? 'Horário de Saída' : 'Horário de Entrada'}</td><td>${aut.hora_saida || '—'}</td></tr>
    <tr><td class="label">${isSaida ? 'Horário de Retorno' : 'Horário de Saída Normal'}</td><td>${aut.hora_retorno || '—'}</td></tr>
    <tr><td class="label">Motivo</td><td>${aut.motivo || '—'}</td></tr>
    <tr><td class="label">${isTerceiro ? 'Ciente por' : 'Aprovado por'}</td><td>${aut.aprovado_por || '—'}</td></tr>
  </table>
  <div class="obs">${obsDoc}</div>
  <div class="assinatura">
    <div><div class="linha"></div>Assinatura do ${isTerceiro ? 'Prestador' : 'Funcionário'}<br/><small>${func?.nome || ''}</small></div>
    <div><div class="linha"></div>${isTerceiro ? 'Ciente — Gerente / Responsável' : 'Assinatura do Gerente'}<br/><small>${aut.aprovado_por || 'Gerente Responsável'}</small></div>
  </div>
  <script>window.onload = function(){ window.print(); }<\/script>
  </body></html>`;
  const w = window.open('', '_blank');
  if (w) { w.document.write(html); w.document.close(); }
}

// ─────────────────────────────────────────────────────────────────────────────
// MODAL — CADASTRAR FUNCIONÁRIO
// ─────────────────────────────────────────────────────────────────────────────
// ─── Uniforme, endereço e contato de emergência ─────────────────────────────
const TAMANHOS_CAMISETA = ['PP', 'P', 'M', 'G', 'GG', 'XG', 'XGG'];
const TAMANHOS_CALCA = ['34', '36', '38', '40', '42', '44', '46', '48', '50', '52', '54', '56'];
const TAMANHOS_SAPATO = Array.from({ length: 14 }, (_, i) => String(33 + i));   // 33 a 46
const PARENTESCOS = ['Cônjuge', 'Companheiro(a)', 'Pai', 'Mãe', 'Filho(a)', 'Irmão(ã)', 'Avô/Avó', 'Tio(a)', 'Amigo(a)', 'Outro'];
const UFS_BR = ['AC','AL','AP','AM','BA','CE','DF','ES','GO','MA','MT','MS','MG','PA','PB','PR','PE','PI','RJ','RN','RS','RO','RR','SC','SP','SE','TO'];
// 14/10/2026 (PLANO_RH_DEPARTAMENTOS_ENVIOS.md, fatia 3): o que a planilha "Quadro de Colaboradores" traz e a ficha não tinha — sexo (o relatório de uniformes separa MASCULINO e FEMININO),
// empresa (DETECH / ACN), nome completo (o "nome" continua sendo o do sistema: as OPs e os campos de responsável guardam esse texto, então ele não é renomeado), atividades, e os valores abaixo.
const CAMPOS_VALOR_FUNC = ['adicional_cargo_confianca', 'insalubridade_percentual', 'insalubridade_valor', 'ajuda_custo', 'alimentacao'];
const EMPRESAS_RH = ['DETECH', 'ACN', 'DETECH e ACN'];
const CAMPOS_EXTRAS_FUNC = ['sexo', 'empresa', 'nome_completo', 'atividades_exercidas', 'atividades_paralelas', 'empresa_prestador', 'tamanho_camiseta', 'tamanho_calca', 'tamanho_sapato', 'cep', 'endereco_logradouro', 'endereco_numero', 'endereco_complemento', 'endereco_bairro', 'endereco_cidade', 'endereco_uf', 'emergencia_nome', 'emergencia_parentesco', 'emergencia_telefone'];

// R17 (13/10/2026): a consulta de CEP própria do RH (só o ViaCEP) saiu; o cadastro usa o CampoCep de todo o sistema (ViaCEP e BrasilAPI, Cep.ts)

function ModalFuncionario({ func, onClose, onSaved, currentUser, departamentos = [], erroDepartamentos = '', cargos = [], erroCargos = '' }: { func?: Funcionario | null; onClose: () => void; onSaved: () => void; currentUser: UsuarioLogado; departamentos?: DepartamentoRH[]; erroDepartamentos?: string; cargos?: CargoRH[]; erroCargos?: string }) {
  const { campoDestaque, marcarComoLido } = useFieldHighlight('rh_funcionarios', func?.id, currentUser);
  const fecharModal = () => { marcarComoLido(); onClose(); };
  const vazio = {
    nome:'', email:'', cpf:'', cnpj:'', cargo:'', cargo_ids: [] as string[], dep_ids: [] as string[], data_admissao:'', data_nascimento:'',
    tipo_colaborador:'Funcionário',
    salario:'', valor_servicos:'', cargo_confianca: false, nao_bate_ponto: false, jornada_entrada: '', jornada_saida: '',
    recebe_comissao: false, percentual_comissao:'', incide_em:'Faturamento', pct_tipo: {} as Record<string, string>,
    ...Object.fromEntries(CAMPOS_EXTRAS_FUNC.map(k => [k, ''])),
    ...Object.fromEntries(CAMPOS_VALOR_FUNC.map(k => [k, ''])),
  };
  const funcPorChave = (func || {}) as unknown as Record<string, unknown>;   // as colunas do formulário são lidas por nome (CAMPOS_VALOR_FUNC e CAMPOS_EXTRAS_FUNC)
  // any-ok: formulário de chave aberta, mexido campo a campo por chave em tempo de execução
  const [form, setForm] = useState<Record<string, any>>(func ? {
    nome: func.nome||'', email: func.email||'', cpf: func.cpf||'', cnpj: func.cnpj||'',
    cargo: func.cargo||'', cargo_ids: (func.cargo_ids || []) as string[], dep_ids: (func.departamento_ids || []) as string[],
    data_admissao: func.data_admissao||'',
    data_nascimento: func.data_nascimento ? String(func.data_nascimento).slice(0, 10) : '',
    tipo_colaborador: func.tipo_colaborador||'Funcionário',
    salario: func.salario!=null ? String(func.salario) : '',
    valor_servicos: func.valor_servicos!=null ? String(func.valor_servicos) : '',
    cargo_confianca: !!func.cargo_confianca, nao_bate_ponto: !!func.nao_bate_ponto,
    jornada_entrada: horaCurta(func.jornada_entrada), jornada_saida: horaCurta(func.jornada_saida),
    ...Object.fromEntries(CAMPOS_VALOR_FUNC.map(k => [k, funcPorChave[k] != null ? String(funcPorChave[k]) : ''])),
    recebe_comissao: func.recebe_comissao||false,
    percentual_comissao: func.percentual_comissao!=null ? String(func.percentual_comissao) : '',
    incide_em: func.incide_em||'Faturamento',
    pct_tipo: Object.fromEntries(Object.entries(func.percentuais_por_tipo || {}).map(([k, v]) => [k, String(v)])) as Record<string, string>,
    ...Object.fromEntries(CAMPOS_EXTRAS_FUNC.map(k => [k, funcPorChave[k] || ''])),
  } : vazio);
  const [salvando, setSalvando] = useState(false);
  const set = (k: string, v: unknown) => setForm(f=>({...f,[k]:v}));

  const lbl = (txt: React.ReactNode) => (
    <label className="acn-label">{txt}</label>
  );
  const inp = (k: string, placeholder='', type='text') => (
    type === 'tel'
      ? <CampoTelefone valor={form[k]} onChange={v=>set(k,v)} placeholder={placeholder} />   // 04/11/2026: telefone com máscara (51) 98644-0747
      : <input className="acn-input" type={type} value={form[k]} onChange={e=>set(k,e.target.value)} placeholder={placeholder} />
  );
  // Etapa 12c2 (01/10/2026): a fileira de botões coloridos virou o `Chips` do design system (mesmas opções, mesmo valor gravado).
  const toggle = (options: [string, string][], key: string) => (
    <Chips ativo={String(form[key])} onChange={v => set(key, v)} itens={options.map(([val, label]) => ({ id: val, rotulo: label }))} />
  );

  const salvar = async () => {
    if (!form.nome.trim()) { alert('Informe o nome!'); return; }
    // 29/10/2026: a data de nascimento é opcional, mas quando vem não pode ser futura nem absurda (o campo de data aceita qualquer ano digitado)
    if (form.data_nascimento && (form.data_nascimento > hojeISO() || form.data_nascimento < '1900-01-01')) { alert('A data de nascimento não é válida: ela não pode ser no futuro nem antes de 1900.'); return; }
    // R17 (13/10/2026): o CEP, quando informado e mexido, precisa ser válido (a conferência da embalagem); o que já estava gravado e não mudou não trava o salvamento
    const recusaCep = await conferirCepAntesDeSalvar(form.cep, 'CEP', func?.cep);
    if (recusaCep) { alert(recusaCep); return; }
    const recusaTel = erroDeTelefone(form.emergencia_telefone, 'telefone do contato de emergência');   // 04/11/2026: telefone preenchido precisa ser completo
    if (recusaTel) { alert(recusaTel); return; }
    // 30/11/2026: horário de trabalho próprio (entrada e saída juntas, saída depois da entrada); vazio = vale o padrão do sistema
    const recusaHorario = form.tipo_colaborador === 'Funcionário' ? erroDoHorario(form.jornada_entrada, form.jornada_saida) : '';
    if (recusaHorario) { alert(recusaHorario); return; }
    setSalvando(true);
    const payload = {
      nome: form.nome.trim(), email: form.email.trim(), cpf: form.cpf.trim(), cnpj: form.cnpj.trim()||null,
      // 16/11/2026: o texto do cargo é refeito a partir da lista de cargos escolhidos (salvarCargosDaPessoa, logo abaixo); se a lista de cargos não chegou, o texto que já existe é mantido
      // quem ainda não tem cargo escolhido na lista e continua sem escolher também mantém o texto antigo (mexer no telefone de alguém não pode apagar o cargo dele)
      cargo: erroCargos || !cargos.length || (!form.cargo_ids.length && !(func?.cargo_ids || []).length) ? (func?.cargo || '') : textoDosCargos(cargos.filter((c) => form.cargo_ids.includes(c.id)).map((c) => c.nome)),   // 14/10/2026: o texto antigo "departamento" não é mais gravado (fica no banco como histórico); os departamentos vão para rh_funcionario_departamentos
      data_admissao: form.data_admissao || null,
      data_nascimento: form.data_nascimento || null,
      tipo_colaborador: form.tipo_colaborador,
      salario: form.salario ? Number(form.salario) : null,
      valor_servicos: form.valor_servicos ? Number(form.valor_servicos) : null,
      cargo_confianca: !!form.cargo_confianca,
      // a marca só vale para CLT; ao virar terceiro ela é desligada (terceiro nunca bate ponto na Secullum, a regra já o deixa de fora)
      nao_bate_ponto: form.tipo_colaborador === 'Funcionário' && !!form.nao_bate_ponto,
      // o horário próprio também só vale para CLT (as duas horas ou nenhuma)
      ...(form.tipo_colaborador === 'Funcionário' ? horarioParaGravar(form.jornada_entrada, form.jornada_saida) : { jornada_entrada: null, jornada_saida: null }),
      ...Object.fromEntries(CAMPOS_VALOR_FUNC.map(k => [k, String(form[k]).trim() !== '' && Number.isFinite(Number(form[k])) ? Number(form[k]) : null])),
      adicional_cargo_confianca: form.cargo_confianca && String(form.adicional_cargo_confianca).trim() !== '' && Number.isFinite(Number(form.adicional_cargo_confianca)) ? Number(form.adicional_cargo_confianca) : null,   // sem cargo de confiança não há adicional
      recebe_comissao: form.recebe_comissao,
      percentual_comissao: form.recebe_comissao && form.percentual_comissao ? Number(form.percentual_comissao) : null,
      incide_em: form.recebe_comissao ? form.incide_em : null,
      // 08/10/2026: só guarda os tipos que foram preenchidos; vazio = usa o percentual geral
      percentuais_por_tipo: (() => { const e = Object.entries(form.pct_tipo || {}).filter(([, v]) => String(v).trim() !== '' && Number.isFinite(Number(v))).map(([k, v]) => [k, Number(v)]); return form.recebe_comissao && e.length ? Object.fromEntries(e) : null; })(),
      ...Object.fromEntries(CAMPOS_EXTRAS_FUNC.map(k => [k, String(form[k] || '').trim() || null])),
      cep: soDigitosCep(form.cep) === soDigitosCep(func?.cep) ? (String(form.cep || '').trim() || null) : cepParaGravar(form.cep),
    };
    let funcId = func?.id as string;   // sempre preenchido adiante: é o da ficha aberta ou o do colaborador novo
    if (func) {
      const { error } = await supabase.from('rh_funcionarios').update(payload).eq('id', func.id);
      // 14/10/2026: gravação recusada não fecha a ficha como se tivesse salvo
      if (error) { setSalvando(false); alert('Não foi possível salvar o colaborador: ' + error.message); return; }
      logChange({ module: 'rh', entityType: 'rh_funcionarios', entityId: func.id, changeType: 'UPDATE',
        oldRow: func, newRow: { ...func, ...payload }, user: currentUser });
    } else {
      const { data: novo, error } = await supabase.from('rh_funcionarios')
        .insert([{ ...payload, status_presenca:'Ativo', ativo:true }]).select('id').single();
      if (error || !novo?.id) { setSalvando(false); alert('Não foi possível cadastrar o colaborador: ' + (error?.message || 'sem resposta')); return; }
      funcId = novo.id;
      logChange({ module: 'rh', entityType: 'rh_funcionarios', entityId: novo.id, changeType: 'CREATE',
        newRow: payload, user: currentUser });
    }
    // os departamentos (uma pessoa pode estar em mais de um); só mexe neles quando a lista chegou (leitura que falhou não apaga vínculo)
    if (!erroDepartamentos && departamentos.length) {
      const erroDep = await salvarVinculosDaPessoa(funcId, form.dep_ids);
      if (erroDep) { alert('O colaborador foi salvo, mas os departamentos não: ' + erroDep + '.\n\nAbra o cadastro dele de novo e marque os departamentos.'); }
    }
    // os cargos (um ou mais), pela mesma regra: só quando a lista chegou
    if (!erroCargos && cargos.length && (form.cargo_ids.length || (func?.cargo_ids || []).length)) {
      const erroCar = await salvarCargosDaPessoa(funcId, form.cargo_ids, cargos);
      if (erroCar) { alert('O colaborador foi salvo, mas os cargos não: ' + erroCar + '.\n\nAbra o cadastro dele de novo e escolha os cargos.'); }
    }
    resetColaboradoresCache();
    setSalvando(false); onSaved(); fecharModal();
  };

  const isFuncionario = form.tipo_colaborador === 'Funcionário';
  // total da planilha = salário base + adicional de cargo de confiança + insalubridade em R$ (a ajuda de custo e a alimentação não entram); só aparece com o salário base preenchido
  const numOuZero = (v: unknown) => (String(v).trim() !== '' && Number.isFinite(Number(v)) ? Number(v) : 0);
  const totalMensal = String(form.salario).trim() === '' || !Number.isFinite(Number(form.salario)) ? null
    : Math.round((numOuZero(form.salario) + (form.cargo_confianca ? numOuZero(form.adicional_cargo_confianca) : 0) + numOuZero(form.insalubridade_valor)) * 100) / 100;

  return (
    <div className="modal-overlay" onClick={e=>{ if(e.target===e.currentTarget) fecharModal(); }}>
      <div className="modal-box acn-modal-cadastro">
        <div className="acn-modal-cab">
          <span className="modal-title">{func ? 'Editar Colaborador' : 'Novo Colaborador'}</span>
          <Botao pequeno variante="discreto" icone={mdiClose} aria-label="Fechar" onClick={fecharModal} />
        </div>

        <div className="acn-modal-corpo acn-form-cheio">

          {/* TIPO DE VÍNCULO */}
          <div className="acn-quadro" style={campoDestaque('tipo_colaborador')}>
            {lbl('Tipo de Vínculo')}
            {toggle([['Funcionário','Funcionário'],['Terceiro','Terceiro']], 'tipo_colaborador')}
          </div>

          {/* DADOS PESSOAIS */}
          <div className="acn-quadro">
            <div className="acn-quadro-titulo">Dados do Colaborador</div>
            {/* 14/10/2026: "Nome completo" passou a ser o campo novo (como consta no contrato); este é o nome com que a pessoa aparece nas OPs e nas listas — não se renomeia quem já tem OP */}
            {[['nome','Nome no sistema *'],['nome_completo','Nome completo (como consta no contrato)'],['email','E-mail']].map(([k,l])=>(
              <div key={k} style={campoDestaque(k)}>{lbl(l)}{inp(k)}</div>
            ))}
            {/* 29/10/2026 (pedido do usuário): a data de nascimento ficou ao lado do e-mail; opcional, e fora da visão que todo usuário logado lê (é dado pessoal, só o RH enxerga) */}
            <div style={campoDestaque('data_nascimento')}>
              {lbl('Data de nascimento')}
              <input type="date" className="acn-input" value={form.data_nascimento} min="1900-01-01" max={hojeISO()} onChange={e=>set('data_nascimento',e.target.value)} />
            </div>
            <div style={campoDestaque('cargo')}>
              {lbl('Cargos (escolha um ou mais)')}
              {erroCargos
                ? <Faixa tom="erro">Não foi possível carregar os cargos ({erroCargos}). O cargo que a pessoa já tem não será mexido.</Faixa>
                : <SelectMultiplo rotulo="Cargos" placeholder={cargos.length ? 'Escolha os cargos…' : 'Cadastre os cargos no botão "Cargos" do RH'} valores={form.cargo_ids} onChange={ids => set('cargo_ids', ids)}
                    opcoes={cargos.map((c) => ({ valor: c.id, rotulo: c.nome }))} />}
              {/* o texto que a pessoa tinha antes da lista de cargos: aparece até ela ser salva com cargos escolhidos */}
              {!erroCargos && !form.cargo_ids.length && func?.cargo && <div className="acn-fraco">Cargo anterior (texto livre): {func.cargo}. Escolha o cargo na lista para substituí-lo.</div>}
            </div>
            <div style={campoDestaque('sexo')}>
              {lbl('Sexo')}
              {/* separa MASCULINO e FEMININO no relatório de uniformes; vazio = não informado */}
              <Chips ativo={form.sexo || 'nao'} onChange={v => set('sexo', v === 'nao' ? '' : v)}
                itens={[{ id: 'nao', rotulo: 'Não informado' }, { id: 'Masculino', rotulo: 'Masculino' }, { id: 'Feminino', rotulo: 'Feminino' }]} />
            </div>
            <div style={campoDestaque('empresa')}>
              {lbl('Empresa (DETECH / ACN)')}
              <select className="acn-input" value={form.empresa} onChange={e=>set('empresa', e.target.value)} aria-label="Empresa">
                <option value="">—</option>
                {EMPRESAS_RH.map(o => <option key={o} value={o}>{o}</option>)}
                {form.empresa && !EMPRESAS_RH.includes(form.empresa) && <option value={form.empresa}>{form.empresa}</option>}
              </select>
            </div>
            {/* 25/11/2026 (Ponto, P3): quem não bate ponto (sócio, diretoria, quem trabalha fora da escala) sai da faixa "sem par na Secullum", dos avisos de ponto e do relatório */}
            {isFuncionario && (
              <div style={campoDestaque('nao_bate_ponto')}>
                {lbl('Não bate ponto na Secullum?')}
                <Chips ativo={form.nao_bate_ponto ? 'sim' : 'nao'} onChange={v => set('nao_bate_ponto', v === 'sim')}
                  itens={[{ id: 'nao', rotulo: 'Bate ponto' }, { id: 'sim', rotulo: 'Não bate ponto' }]} />
                <div className="acn-ajuda">Marque para quem não precisa estar no ponto: a pessoa deixa de ser lida na Secullum e de aparecer como pendência ou gerar aviso de falta ou batida incompleta. O que já estava guardado do ponto dela fica como está.</div>
              </div>
            )}
            {/* 30/11/2026 (pedido do RH): horário de entrada e saída diferente do padrão (a estagiária da tarde, por exemplo); vazio = 08:00 às 17:48 */}
            {isFuncionario && !form.nao_bate_ponto && (
              <div style={campoDestaque('jornada_entrada')}>
                {lbl('Horário de trabalho')}
                <div className="acn-grade-2">
                  <div>
                    <label className="acn-label" htmlFor="rh-jornada-entrada">Entrada</label>
                    <input id="rh-jornada-entrada" type="time" className="acn-input" value={form.jornada_entrada} onChange={e => set('jornada_entrada', e.target.value)} />
                  </div>
                  <div>
                    <label className="acn-label" htmlFor="rh-jornada-saida">Saída</label>
                    <input id="rh-jornada-saida" type="time" className="acn-input" value={form.jornada_saida} onChange={e => set('jornada_saida', e.target.value)} />
                  </div>
                </div>
                <div className="acn-ajuda">
                  {form.jornada_entrada || form.jornada_saida
                    ? <>Horário próprio desta pessoa. <Botao pequeno variante="discreto" onClick={() => { set('jornada_entrada', ''); set('jornada_saida', ''); }}>Voltar ao padrão</Botao></>
                    : <>Vale o horário padrão ({HORARIO_PADRAO.entrada} às {HORARIO_PADRAO.saida}). Preencha só para quem entra e sai em outro horário.</>}
                  {' '}O Relógio Ponto usa este horário para dizer "Ainda não é a hora" a quem ainda não chegou na hora dele, em vez de "Ainda não bateu". A conta de atraso, falta e hora extra dos dias fechados continua sendo a da Secullum: a jornada dela precisa estar certa lá também.
                </div>
              </div>
            )}
            <div>
              {lbl('Departamentos (escolha um ou mais)')}
              {erroDepartamentos
                ? <Faixa tom="erro">Não foi possível carregar os departamentos ({erroDepartamentos}). Os que a pessoa já tem não serão mexidos.</Faixa>
                : <SelectMultiplo rotulo="Departamentos" placeholder="Escolha os departamentos…" valores={form.dep_ids} onChange={ids => set('dep_ids', ids)}
                    opcoes={departamentos.map((d) => ({ valor: d.id, rotulo: d.nome }))} />}
            </div>
            {!isFuncionario && (
              <div style={campoDestaque('empresa_prestador')}>{lbl('Empresa do prestador')}{inp('empresa_prestador', 'Razão social ou nome da empresa')}</div>
            )}
            <div className={isFuncionario ? undefined : 'acn-grade-2'}>
              <div style={campoDestaque('cpf')}>{lbl('CPF')}{inp('cpf','000.000.000-00')}</div>
              {!isFuncionario && (
                <div style={campoDestaque('cnpj')}>{lbl('CNPJ da Empresa')}{inp('cnpj','00.000.000/0001-00')}</div>
              )}
            </div>
            <div style={campoDestaque('data_admissao')}>
              {lbl(isFuncionario ? 'Data de Admissão' : 'Data de Início')}
              <input type="date" className="acn-input" value={form.data_admissao} onChange={e=>set('data_admissao',e.target.value)} />
            </div>
          </div>

          {/* UNIFORME */}
          <div className="acn-quadro">
            <div className="acn-quadro-titulo">Tamanhos do uniforme</div>
            <div className="acn-grade-3">
              {([['tamanho_camiseta','Camiseta',TAMANHOS_CAMISETA],['tamanho_calca','Calça',TAMANHOS_CALCA],['tamanho_sapato','Sapato',TAMANHOS_SAPATO]] as [string, string, string[]][]).map(([k, l, ops]) => (
                <div key={k} style={campoDestaque(k)}>
                  {lbl(l)}
                  <select className="acn-input" value={form[k]} onChange={e=>set(k, e.target.value)} aria-label={`Tamanho ${l}`}>
                    <option value="">—</option>
                    {ops.map((o: string) => <option key={o} value={o}>{o}</option>)}
                    {form[k] && !ops.includes(form[k]) && <option value={form[k]}>{form[k]}</option>}
                  </select>
                </div>
              ))}
            </div>
          </div>

          {/* ENDEREÇO */}
          <div className="acn-quadro">
            <div className="acn-quadro-titulo">Endereço</div>
            <div className="acn-grade-cep">
              <div style={campoDestaque('cep')}>
                {lbl('CEP')}
                {/* R17 (13/10/2026): o mesmo campo de CEP de todo o sistema (Cep.ts); preenche rua, bairro, cidade e UF como antes */}
                <CampoCep valor={form.cep} onChange={v => set('cep', v)}
                  onResultado={(r) => { if (r.status === 'ok') setForm(f => ({ ...f, endereco_logradouro: r.logradouro || f.endereco_logradouro, endereco_bairro: r.bairro || f.endereco_bairro, endereco_cidade: r.cidade, endereco_uf: r.uf })); }} />
              </div>
              <div style={campoDestaque('endereco_logradouro')}>{lbl('Rua / Logradouro')}{inp('endereco_logradouro')}</div>
            </div>
            <div className="acn-grade-num">
              <div style={campoDestaque('endereco_numero')}>{lbl('Número')}{inp('endereco_numero')}</div>
              <div style={campoDestaque('endereco_complemento')}>{lbl('Complemento')}{inp('endereco_complemento','Apto, bloco...')}</div>
              <div style={campoDestaque('endereco_bairro')}>{lbl('Bairro')}{inp('endereco_bairro')}</div>
            </div>
            <div className="acn-grade-uf">
              <div style={campoDestaque('endereco_cidade')}>{lbl('Cidade')}{inp('endereco_cidade')}</div>
              <div style={campoDestaque('endereco_uf')}>
                {lbl('UF')}
                <select className="acn-input" value={form.endereco_uf} onChange={e=>set('endereco_uf', e.target.value)} aria-label="UF">
                  <option value="">—</option>
                  {UFS_BR.map(u => <option key={u} value={u}>{u}</option>)}
                </select>
              </div>
            </div>
          </div>

          {/* CONTATO DE EMERGÊNCIA */}
          <div className="acn-quadro tom-erro">
            <div className="acn-quadro-titulo">Contato de emergência</div>
            <div style={campoDestaque('emergencia_nome')}>{lbl('Nome')}{inp('emergencia_nome')}</div>
            <div className="acn-grade-2">
              <div style={campoDestaque('emergencia_parentesco')}>
                {lbl('Parentesco')}
                <select className="acn-input" value={form.emergencia_parentesco} onChange={e=>set('emergencia_parentesco', e.target.value)} aria-label="Parentesco">
                  <option value="">—</option>
                  {PARENTESCOS.map(o => <option key={o} value={o}>{o}</option>)}
                </select>
              </div>
              <div style={campoDestaque('emergencia_telefone')}>{lbl('Telefone')}{inp('emergencia_telefone','(00) 00000-0000','tel')}</div>
            </div>
          </div>

          {/* REMUNERAÇÃO */}
          <div className="acn-quadro tom-ok">
            <div className="acn-quadro-titulo">Remuneração</div>
            {isFuncionario ? (
              <div style={campoDestaque('salario')}>
                {/* 14/10/2026: o salário é o BASE; o adicional e a insalubridade têm campo próprio e o total é calculado (antes, em 6 cadastros, o total estava digitado aqui) */}
                {lbl('Salário base (R$)')}
                <CampoMoeda className="acn-input" value={form.salario} onChange={reais =>set('salario',reais)}
                  placeholder="Ex: 3500,00" />
              </div>
            ) : (
              <div style={campoDestaque('valor_servicos')}>
                {lbl('Valor dos Serviços (R$)')}
                <CampoMoeda className="acn-input" value={form.valor_servicos} onChange={reais =>set('valor_servicos',reais)}
                  placeholder="Ex: 5000,00" />
                <div className="acn-ajuda">Valor do contrato ou por serviço prestado</div>
              </div>
            )}
            <div style={campoDestaque('cargo_confianca')}>
              {lbl('Cargo de confiança?')}
              <Chips ativo={form.cargo_confianca ? 'sim' : 'nao'} onChange={v => set('cargo_confianca', v === 'sim')}
                itens={[{ id: 'nao', rotulo: 'Não' }, { id: 'sim', rotulo: 'Sim' }]} />
            </div>
            {form.cargo_confianca && (
              <div style={campoDestaque('adicional_cargo_confianca')}>
                {lbl('Adicional de cargo de confiança (R$)')}
                <CampoMoeda className="acn-input" value={form.adicional_cargo_confianca} onChange={reais =>set('adicional_cargo_confianca',reais)}
                  placeholder="Ex: 1045,97" />
                <div className="acn-ajuda">O "Adicional 40%" da planilha do quadro de colaboradores.</div>
              </div>
            )}
            {isFuncionario && (
              <>
                <div className="acn-grade-2">
                  <div style={campoDestaque('insalubridade_percentual')}>
                    {lbl('Insalubridade (% do salário mínimo)')}
                    <input type="number" min="0" max="100" step="0.1" className="acn-input" value={form.insalubridade_percentual} onChange={e=>set('insalubridade_percentual',e.target.value)}
                      placeholder="Ex: 40" />
                  </div>
                  <div style={campoDestaque('insalubridade_valor')}>
                    {lbl('Insalubridade (R$)')}
                    <CampoMoeda className="acn-input" value={form.insalubridade_valor} onChange={reais =>set('insalubridade_valor',reais)}
                      placeholder="Ex: 648,40" />
                  </div>
                </div>
                <div className="acn-grade-2">
                  <div style={campoDestaque('ajuda_custo')}>
                    {lbl('Ajuda de custo (R$)')}
                    <CampoMoeda className="acn-input" value={form.ajuda_custo} onChange={reais =>set('ajuda_custo',reais)}
                      placeholder="Ex: 359,00" />
                  </div>
                  <div style={campoDestaque('alimentacao')}>
                    {lbl('Alimentação (R$)')}
                    <CampoMoeda className="acn-input" value={form.alimentacao} onChange={reais =>set('alimentacao',reais)}
                      placeholder="Ex: 436,00" />
                  </div>
                </div>
                {totalMensal != null && (
                  <div className="acn-ajuda" data-teste="total-calculado">
                    Total (calculado): <strong>{totalMensal.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</strong> = salário base + adicional de cargo de confiança + insalubridade (a ajuda de custo e a alimentação ficam de fora, como na planilha).
                  </div>
                )}
              </>
            )}
          </div>

          {/* COMISSÃO */}
          <div className="acn-quadro tom-atencao">
            <div className="acn-quadro-titulo">Comissão</div>
            {/* Etapa 7.14 (01/10/2026): aqui havia um segundo par de botões "Sim / Não" que gravava em recebe_comissao_str, um campo que
                ninguém lê — clicar "Sim" parecia ligar a comissão e não ligava (a pessoa era salva sem comissão). Ficou só o par que funciona. */}
            {lbl('Recebe Comissão?')}
            <div style={campoDestaque('recebe_comissao')}>
              <Chips ativo={form.recebe_comissao ? 'sim' : 'nao'} onChange={v => set('recebe_comissao', v === 'sim')}
                itens={[{ id: 'sim', rotulo: 'Recebe Comissão' }, { id: 'nao', rotulo: 'Sem Comissão' }]} />
            </div>
            {form.recebe_comissao && (
              <>
                <div style={campoDestaque('percentual_comissao')}>
                  {lbl('Percentual de Comissão (%)')}
                  <input type="number" min="0" max="100" step="0.1" className="acn-input" value={form.percentual_comissao}
                    onChange={e=>set('percentual_comissao',e.target.value)} placeholder="Ex: 5.0" />
                </div>
                <div style={campoDestaque('percentuais_por_tipo')}>
                  {lbl('Percentual por tipo de venda (opcional)')}
                  <div className="acn-rh-pct-tipos">
                    {TIPOS_NEGOCIO_CRM.map(t => (
                      <label key={t} className="acn-rh-pct-tipo">
                        {t}
                        <input type="number" min="0" max="100" step="0.1" className="acn-input acn-rh-pct-campo" aria-label={'Percentual de comissão em venda do tipo ' + t}
                          value={form.pct_tipo?.[t] ?? ''} placeholder={form.percentual_comissao || 'geral'}
                          onChange={e => setForm((f) => ({ ...f, pct_tipo: { ...(f.pct_tipo || {}), [t]: e.target.value } }))} />
                      </label>
                    ))}
                  </div>
                  <div className="acn-ajuda">Em branco = vale o percentual geral acima. O tipo é o do card do CRM a que a OP está ligada; OP sem card ou sem tipo usa o geral.</div>
                </div>
                <div style={campoDestaque('incide_em')}>
                  {lbl('Comissão Incide Sobre')}
                  {toggle([['Faturamento','Faturamento'],['Mão de Obra','MO Adaptação'],['Serralheria','MO Serralheria']], 'incide_em')}
                </div>
                <Faixa tom="info" icone={mdiInformationOutline}>
                  Estes dados serão usados para cálculo automático de comissões nos relatórios futuros.
                </Faixa>
              </>
            )}
          </div>

          {/* ATIVIDADES (o quadro de colaboradores traz as atividades exercidas e as paralelas de cada pessoa) */}
          <div className="acn-quadro">
            <div className="acn-quadro-titulo">Atividades</div>
            <div style={campoDestaque('atividades_exercidas')}>
              {lbl('Atividades exercidas')}
              <textarea className="acn-input" rows={5} value={form.atividades_exercidas} onChange={e=>set('atividades_exercidas', e.target.value)} placeholder="O que a pessoa faz na empresa" />
            </div>
            <div style={campoDestaque('atividades_paralelas')}>
              {lbl('Atividades paralelas')}
              <textarea className="acn-input" rows={2} value={form.atividades_paralelas} onChange={e=>set('atividades_paralelas', e.target.value)} placeholder="Outros trabalhos fora da empresa (se houver)" />
            </div>
          </div>

        </div>

        <div className="acn-modal-rodape">
          <Botao onClick={fecharModal}>Cancelar</Botao>
          <Botao variante="primario" icone={mdiCheck} onClick={salvar} disabled={salvando}>
            {salvando ? '...' : 'Salvar Colaborador'}
          </Botao>
        </div>
      </div>
    </div>
  );

}

// ─────────────────────────────────────────────────────────────────────────────
// MODAL — LANÇAR HORAS
// ─────────────────────────────────────────────────────────────────────────────
function ModalLancamento({ funcionarios, onClose, onSaved, lancEdit }: { funcionarios: Funcionario[]; onClose: () => void; onSaved: () => void; lancEdit?: Lancamento | null }) {
  const hoje = hojeISO();
  const [form, setForm] = useState(lancEdit ? {
    funcionario_id: lancEdit.funcionario_id,
    data: lancEdit.data,
    tipo: lancEdit.tipo,
    horas: String(Math.floor(lancEdit.minutos/60)),
    minutos_rest: String(lancEdit.minutos%60),
    obs: lancEdit.obs||'',
  } : { funcionario_id:'', data:hoje, tipo:'Hora Extra', horas:'0', minutos_rest:'0', obs:'' });
  const [salvando, setSalvando] = useState(false);
  const set = (k:string,v:string) => setForm(f=>({...f,[k]:v}));

  const totalMin = (parseInt(form.horas)||0)*60 + (parseInt(form.minutos_rest)||0);

  const salvar = async () => {
    if (!form.funcionario_id) { alert('Selecione o funcionário!'); return; }
    if (totalMin === 0 && !['Falta','Atestado','Férias','Folga','Viagem'].includes(form.tipo)) {
      alert('Informe horas/minutos!'); return;
    }
    const d = new Date(form.data + 'T00:00:00');
    const payload = {
      funcionario_id: form.funcionario_id,
      data: form.data,
      mes: d.getMonth()+1,
      ano: d.getFullYear(),
      tipo: form.tipo,
      minutos: form.tipo === 'Falta' ? JORNADA_MIN : (totalMin || JORNADA_MIN),
      obs: form.obs,
      criado_por: 'sistema',
    };
    setSalvando(true);
    let erro = null;
    if (lancEdit) {
      const { error } = await supabase.from('rh_lancamentos').update(payload).eq('id', lancEdit.id);
      erro = error;
    } else {
      const { error } = await supabase.from('rh_lancamentos').insert([payload]);
      erro = error;
    }
    setSalvando(false);
    if (erro) { alert('Erro ao salvar lançamento: ' + erro.message); return; }
    onSaved(); onClose();
  };

  const tipoSelecionado = TIPO_MAP[form.tipo];
  const semDuracao = ['Falta','Atestado','Férias','Folga','Viagem'].includes(form.tipo);

  return (
    <div className="modal-overlay" onClick={e=>{ if(e.target===e.currentTarget) onClose(); }}>
      <div className="modal-box acn-modal-cadastro menor">
        <div className="acn-modal-cab">
          <span className="modal-title">{lancEdit ? 'Editar' : 'Novo'} Lançamento</span>
          <Botao pequeno variante="discreto" icone={mdiClose} aria-label="Fechar" onClick={onClose} />
        </div>
        <div className="acn-modal-corpo acn-form-cheio">
          <div>
            <label className="acn-label">Funcionário *</label>
            <select className="acn-input" value={form.funcionario_id} onChange={e=>set('funcionario_id',e.target.value)}>
              <option value="">Selecione...</option>
              {funcionarios.map((f)=><option key={f.id} value={f.id}>{f.nome}</option>)}
            </select>
          </div>
          <div>
            <label className="acn-label">Data *</label>
            <input type="date" className="acn-input" value={form.data} onChange={e=>set('data',e.target.value)} />
          </div>
          <div>
            <label className="acn-label">Tipo *</label>
            <Chips ativo={form.tipo} onChange={v=>set('tipo',v)} itens={TIPOS_LANCAMENTO.map(t => ({ id: t.v, rotulo: t.v }))} />
            {tipoSelecionado && (
              <div className="acn-ajuda" data-acn-familia={FAMILIA_LANCAMENTO[form.tipo] || 'neutro'}>
                {tipoSelecionado.grupo === 'Crédito' ? '↑ Crédito no banco de horas' :
                 tipoSelecionado.grupo === 'Débito'  ? '↓ Débito no banco de horas' :
                 '— Sem efeito no banco de horas'}
              </div>
            )}
          </div>
          {!semDuracao && (
            <div>
              <label className="acn-label">Duração</label>
              <div className="acn-duracao">
                <input type="number" min="0" max="23" className="acn-input acn-input-curto" value={form.horas} onChange={e=>set('horas',e.target.value)} />
                <span className="acn-fraco">h</span>
                <input type="number" min="0" max="59" className="acn-input acn-input-curto" value={form.minutos_rest} onChange={e=>set('minutos_rest',e.target.value)} />
                <span className="acn-fraco">min</span>
                {totalMin > 0 && <span className="acn-duracao-total">{fmtMin(sinalDoTipo(form.tipo)*totalMin)}</span>}
              </div>
            </div>
          )}
          {semDuracao && (
            <Faixa tom={form.tipo === 'Falta' ? 'atencao' : form.tipo === 'Atestado' ? 'ok' : 'info'}>
              {form.tipo === 'Falta' ? 'Será descontado 1 dia (8h47min) do banco de horas.' :
               form.tipo === 'Atestado' ? 'Falta abonada — sem desconto no banco de horas.' :
               'Lançado como ausência programada — sem efeito no banco.'}
            </Faixa>
          )}
          <div>
            <label className="acn-label">Observação</label>
            <textarea className="acn-input" value={form.obs} onChange={e=>set('obs',e.target.value)} rows={2} />
          </div>
        </div>
        <div className="acn-modal-rodape">
          <Botao onClick={onClose}>Cancelar</Botao>
          <Botao variante="primario" icone={mdiCheck} onClick={salvar} disabled={salvando}>
            {salvando ? '...' : 'Salvar'}
          </Botao>
        </div>
      </div>
    </div>
  );

}

// ─────────────────────────────────────────────────────────────────────────────
// MODAL — AUTORIZAÇÃO DE SAÍDA/ENTRADA
// ─────────────────────────────────────────────────────────────────────────────
function ModalAutorizacao({ funcionarios, onClose, onSaved }: { funcionarios: Funcionario[]; onClose: () => void; onSaved: () => void }) {
  const hoje = hojeISO();
  const [form, setForm] = useState({ funcionario_id:'', tipo:'Saída Antecipada', data:hoje, hora_saida:'', hora_retorno:'', motivo:'', aprovado_por:'' });
  const [salvando, setSalvando] = useState(false);
  const set = (k:string,v:string) => setForm(f=>({...f,[k]:v}));

  // Determina se o colaborador selecionado é Terceiro
  const funcSelecionado = funcionarios.find((f) => f.id === form.funcionario_id);
  const isTerceiro = funcSelecionado?.tipo_colaborador === 'Terceiro';

  // Opções de tipo e labels conforme vínculo
  const tipoSaida   = isTerceiro ? 'Comunicação de Saída Antecipada'   : 'Saída Antecipada';
  const tipoEntrada = isTerceiro ? 'Comunicação de Entrada Antecipada' : 'Entrada Antecipada';
  const tiposDisponiveis = [tipoSaida, tipoEntrada];

  // Ao trocar colaborador, ajusta o tipo automaticamente
  const onChangeFuncionario = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const novoId = e.target.value;
    const novoFunc = funcionarios.find((f) => f.id === novoId);
    const novoTerceiro = novoFunc?.tipo_colaborador === 'Terceiro';
    const novoTipo = form.tipo.includes('Entrada')
      ? (novoTerceiro ? 'Comunicação de Entrada Antecipada' : 'Entrada Antecipada')
      : (novoTerceiro ? 'Comunicação de Saída Antecipada'  : 'Saída Antecipada');
    setForm(f => ({ ...f, funcionario_id: novoId, tipo: novoTipo }));
  };

  const isSaida = form.tipo.includes('Saída');
  const tituloModal = isTerceiro
    ? 'Comunicação de Saída / Entrada'
    : 'Autorização de Saída / Entrada';
  const labelAprovado = isTerceiro ? 'Ciente por (Gerente)' : 'Aprovado por (Gerente)';

  const salvarEImprimir = async () => {
    if (!form.funcionario_id) { alert('Selecione o colaborador!'); return; }
    if (!form.hora_saida) { alert('Informe o horário!'); return; }
    if (!form.motivo.trim()) { alert('Informe o motivo!'); return; }
    setSalvando(true);
    const { data: aut, error } = await supabase.from('rh_autorizacoes').insert([{ ...form }]).select().single();
    setSalvando(false);
    // 23/12/2026: falha calada imprimia o papel para assinar sem registro nenhum; agora quem decide imprimir assim é a pessoa
    if (error && !await confirmar('Não foi possível registrar a autorização no sistema (' + error.message + '). Imprimir mesmo assim, SEM registro?')) return;
    imprimirAutorizacao(aut || form, funcSelecionado);
    onSaved(); onClose();
  };

  return (
    <div className="modal-overlay" onClick={e=>{ if(e.target===e.currentTarget) onClose(); }}>
      <div className="modal-box acn-modal-cadastro menor">
        <div className="acn-modal-cab">
          <span className="modal-title">{tituloModal}</span>
          <Botao pequeno variante="discreto" icone={mdiClose} aria-label="Fechar" onClick={onClose} />
        </div>
        <div className="acn-modal-corpo acn-form-cheio">
          {/* Badge indicador quando Terceiro */}
          {isTerceiro && (
            <Faixa tom="atencao">
              Terceiro — documento gerado como Comunicação (sem necessidade de assinatura de autorização)
            </Faixa>
          )}
          <div>
            <label className="acn-label">Colaborador *</label>
            <select className="acn-input" value={form.funcionario_id} onChange={onChangeFuncionario}>
              <option value="">Selecione...</option>
              {funcionarios.map((f)=><option key={f.id} value={f.id}>{f.nome} {f.tipo_colaborador==='Terceiro'?'(Terceiro)':''}</option>)}
            </select>
          </div>
          <div>
            <label className="acn-label">Tipo</label>
            <Chips ativo={form.tipo} onChange={v=>set('tipo',v)} itens={tiposDisponiveis.map(t => ({ id: t, rotulo: t }))} />
          </div>
          <div>
            <label className="acn-label">Data</label>
            <input type="date" className="acn-input" value={form.data} onChange={e=>set('data',e.target.value)} />
          </div>
          <div className="acn-grade-2">
            <div>
              <label className="acn-label">
                {isSaida ? 'Horário de Saída *' : 'Horário de Entrada *'}
              </label>
              <input type="time" className="acn-input" value={form.hora_saida} onChange={e=>set('hora_saida',e.target.value)} />
            </div>
            <div>
              <label className="acn-label">
                {isSaida ? 'Horário de Retorno' : 'Horário de Saída Normal'}
              </label>
              <input type="time" className="acn-input" value={form.hora_retorno} onChange={e=>set('hora_retorno',e.target.value)} />
            </div>
          </div>
          <div>
            <label className="acn-label">Motivo *</label>
            <textarea className="acn-input" value={form.motivo} onChange={e=>set('motivo',e.target.value)} rows={2} />
          </div>
          <div>
            <label className="acn-label">{labelAprovado}</label>
            <input className="acn-input" value={form.aprovado_por} onChange={e=>set('aprovado_por',e.target.value)}
              placeholder="Nome do gerente responsável" />
          </div>
        </div>
        <div className="acn-modal-rodape">
          <Botao onClick={onClose}>Cancelar</Botao>
          <Botao variante="primario" icone={mdiPrinterOutline} onClick={salvarEImprimir} disabled={salvando}>
            {salvando ? '...' : 'Salvar e Imprimir'}
          </Botao>
        </div>
      </div>
    </div>
  );

}

// ─────────────────────────────────────────────────────────────────────────────
// SEÇÃO — PAINEL DE STATUS
// ─────────────────────────────────────────────────────────────────────────────
function PainelStatus({ funcionarios, onRefresh, onEdit, onDelete, onDesligar, currentUser }: { funcionarios: Funcionario[]; onRefresh: () => void; onEdit: (f: Funcionario) => void; onDelete: (f: Funcionario) => void | Promise<void>; onDesligar?: (f: Funcionario) => void; currentUser: UsuarioLogado }) {
  const [collapsed, setCollapsed] = useState(false);
  const ativos = funcionarios.filter((f) => f.ativo);
  const { naoLidoSet } = useUnreadMap('rh_funcionarios', ativos.map((f) => f.id), currentUser);

  const alterarStatus = async (f: Funcionario, status: string) => {
    // Desligado pede data e motivo e tira a pessoa das listas de trabalho: tem janela própria (ModalDesligar)
    if (status === 'Desligado') { onDesligar?.(f); return; }
    const { data: gravadas, error } = await supabase.from('rh_funcionarios').update({ status_presenca: status }).eq('id', f.id).select('id');
    if (error || !gravadas?.length) { alert('Não foi possível mudar a situação de ' + f.nome + ': ' + (error?.message || 'nada foi gravado') + '.'); return; }
    logChange({ module: 'rh', entityType: 'rh_funcionarios', entityId: f.id, changeType: 'UPDATE',
      oldRow: f, newRow: { ...f, status_presenca: status }, user: currentUser });
    onRefresh();
  };

  return (
    <div className={'sec-card' + (collapsed ? ' sec-collapsed' : '')}>
      <div className="sec-hdr no-collapse" onClick={() => setCollapsed(c => !c)}>
        <span className="acn-cab-titulo"><Icone path={mdiAccountGroupOutline} size={16} /> Status dos Colaboradores ({ativos.length})</span>
        <Botao pequeno variante="discreto" icone={collapsed ? mdiChevronRight : mdiChevronDown} aria-label={collapsed ? 'Abrir' : 'Recolher'}
          onClick={e => { e.stopPropagation(); setCollapsed(c => !c); }} />
      </div>
      {!collapsed && <div className="sec-body acn-rolagem acn-sem-recuo">
        {ativos.length === 0 ? (
          <div className="acn-empty">Nenhum colaborador cadastrado.</div>
        ) : (
          <table className="acn-tabela">
            <thead>
              <tr>
                <th>Nome</th>
                <th>Tipo</th>
                <th>Cargo / Depto.</th>
                <th>Status</th>
                <th>Ações</th>
              </tr>
            </thead>
            <tbody>
              {ativos.map((f) => (
                <tr key={f.id} className={naoLidoSet.has(String(f.id)) ? 'acn-linha-nova' : undefined}>
                  <td className="acn-forte">{f.nome}</td>
                  <td>
                    <Selo familia={f.tipo_colaborador==='Terceiro' ? 'atencao' : 'info'} ponto={false}>
                      {f.tipo_colaborador || 'Funcionário'}
                    </Selo>
                  </td>
                  <td>
                    {[f.cargo, departamentosTexto(f)].filter(Boolean).join(' · ') || '—'}
                  </td>
                  <td>
                    <select className="acn-sel-status" data-acn-familia={FAMILIA_PRESENCA[f.status_presenca] || 'neutro'}
                      aria-label={`Status de ${f.nome}`}
                      value={f.status_presenca}
                      onChange={e => alterarStatus(f, e.target.value)}>
                      {['Ativo','Em Viagem','Folga','Férias','Afastado','Desligado'].map(s => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </td>
                  <td>
                    <div className="acn-acoes-linha">
                      <Botao pequeno icone={mdiPencilOutline} title="Editar" aria-label={`Editar ${f.nome}`} onClick={() => onEdit(f)} />
                      <Botao pequeno variante="perigo-sec" icone={mdiTrashCanOutline} title="Excluir" aria-label={`Excluir ${f.nome}`} onClick={() => onDelete(f)} />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>}
    </div>
  );

}

// ─────────────────────────────────────────────────────────────────────────────
// SEÇÃO — DESLIGADOS (30/09/2026, pedido do usuário)
//
// Até aqui o RH não tinha como dizer que uma pessoa foi demitida ou pediu demissão: a única saída era a
// lixeira, que só esconde o cadastro (ativo = false), sem data e sem motivo. "Desligado" é um status de
// verdade: guarda a data e o motivo (demissão pela empresa ou pedido de demissão).
//
// A pessoa desligada fica com ativo = false — assim sai sozinha de tudo que lista gente para trabalhar
// (seletor de responsável, Lançar Horas, Autorização) — mas NÃO some: continua neste bloco, com o nome
// preservado nas comissões, nos lançamentos de horas e nas autorizações que já existem (lançamentos e
// autorizações apagam em cascata se o cadastro for excluído, por isso nada aqui exclui). Pode ser
// reativada. O login do sistema (Admin › Usuários) é outra coisa e não é mexido aqui.
// ─────────────────────────────────────────────────────────────────────────────
const MOTIVOS_DESLIGAMENTO = [
  { v: 'Demissão',           rotulo: 'Demissão (pela empresa)' },
  { v: 'Pedido de demissão', rotulo: 'Pedido de demissão (da pessoa)' },
];
const diaBR = (d: unknown) => d ? String(d).slice(0, 10).split('-').reverse().join('/') : '—';

function ModalDesligar({ func, corrigindo, onClose, onSalvo, currentUser }: { func: Funcionario; corrigindo?: boolean; onClose: () => void; onSalvo: () => void; currentUser: UsuarioLogado }) {
  const [data, setData] = useState(func.data_desligamento ? String(func.data_desligamento).slice(0, 10) : hojeISO());
  const [motivo, setMotivo] = useState(func.motivo_desligamento || '');
  const [salvando, setSalvando] = useState(false);

  const salvar = async () => {
    if (!data) { alert('Informe a data do desligamento.'); return; }
    if (!motivo) { alert('Escolha o motivo: demissão ou pedido de demissão.'); return; }
    const admissao = func.data_admissao ? String(func.data_admissao).slice(0, 10) : '';
    if (admissao && data < admissao) { alert(`A data do desligamento não pode ser anterior à da admissão (${diaBR(admissao)}).`); return; }
    setSalvando(true);
    const novo = { status_presenca: 'Desligado', ativo: false, data_desligamento: data, motivo_desligamento: motivo };
    const { error } = await supabase.from('rh_funcionarios').update(novo).eq('id', func.id);
    setSalvando(false);
    if (error) { alert('Não foi possível salvar: ' + error.message); return; }
    logChange({ module: 'rh', entityType: 'rh_funcionarios', entityId: func.id, changeType: 'UPDATE',
      oldRow: func, newRow: { ...func, ...novo }, user: currentUser });
    onSalvo();
  };

  return (
    <div className="modal-overlay" onClick={() => !salvando && onClose()}>
      <div className="modal-box acn-modal-estreita" onClick={e => e.stopPropagation()}>
        <div className="modal-title">{corrigindo ? 'Corrigir desligamento' : 'Desligar colaborador'} — {func.nome}</div>
        {!corrigindo && (
          <div className="acn-modal-sub">
            A pessoa sai das listas de trabalho (seletor de responsável, Lançar Horas, Autorização) e passa para
            "Desligados". O histórico, as horas e as comissões já calculadas continuam com o nome dela.
            O login do sistema não é alterado — se ela tinha acesso, desative em Admin › Usuários.
          </div>
        )}
        <div className="form-group">
          <label className="acn-label">Data do desligamento *</label>
          <input type="date" className="acn-input" value={data} onChange={e => setData(e.target.value)} />
        </div>
        <div className="form-group">
          <label className="acn-label">Motivo *</label>
          <select className="acn-input" value={motivo} onChange={e => setMotivo(e.target.value)}>
            <option value="">— escolha —</option>
            {MOTIVOS_DESLIGAMENTO.map(m => <option key={m.v} value={m.v}>{m.rotulo}</option>)}
          </select>
        </div>
        <div className="acn-modal-acoes">
          <Botao variante="primario" disabled={salvando} onClick={salvar}>
            {salvando ? 'Salvando...' : corrigindo ? 'Salvar' : 'Confirmar desligamento'}
          </Botao>
          <Botao variante="secundario" disabled={salvando} onClick={onClose}>Cancelar</Botao>
        </div>
      </div>
    </div>
  );

}

function PainelDesligados({ desligados, onCorrigir, onReativar }: { desligados: Funcionario[]; onCorrigir: (f: Funcionario) => void; onReativar: (f: Funcionario) => void | Promise<void> }) {
  const [collapsed, setCollapsed] = useState(false);
  return (
    <div className={'sec-card' + (collapsed ? ' sec-collapsed' : '')} data-rh-desligados>
      <div className="sec-hdr no-collapse" onClick={() => setCollapsed(c => !c)}>
        <span className="acn-cab-titulo"><Icone path={mdiAccountOffOutline} size={16} /> Desligados <Selo familia="neutro" ponto={false}>{desligados.length}</Selo></span>
        <Botao pequeno variante="discreto" icone={collapsed ? mdiChevronRight : mdiChevronDown} aria-label={collapsed ? 'Abrir' : 'Recolher'}
          onClick={e => { e.stopPropagation(); setCollapsed(c => !c); }} />
      </div>
      {!collapsed && <div className="sec-body acn-rolagem acn-sem-recuo">
        {desligados.length === 0 ? (
          <div className="acn-empty">Nenhum colaborador desligado. Para desligar alguém, escolha "Desligado" no status dele, acima.</div>
        ) : (
          <table className="acn-tabela">
            <thead>
              <tr>
                <th>Nome</th><th>Tipo</th><th>Cargo / Depto.</th><th>Desligado em</th><th>Motivo</th><th>Ações</th>
              </tr>
            </thead>
            <tbody>
              {desligados.map((f) => (
                <tr key={f.id}>
                  <td className="acn-forte">{f.nome}</td>
                  <td>{f.tipo_colaborador || 'Funcionário'}</td>
                  <td>{[f.cargo, departamentosTexto(f)].filter(Boolean).join(' · ') || '—'}</td>
                  <td className="acn-num">{diaBR(f.data_desligamento)}</td>
                  <td>{f.motivo_desligamento || '—'}</td>
                  <td>
                    <div className="acn-acoes-linha">
                      <Botao pequeno variante="secundario" onClick={() => onCorrigir(f)}>Corrigir</Botao>
                      <Botao pequeno variante="secundario" onClick={() => onReativar(f)}>Reativar</Botao>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>}
    </div>
  );

}

// ─────────────────────────────────────────────────────────────────────────────
// SEÇÃO — BANCO DE HORAS
// ─────────────────────────────────────────────────────────────────────────────
function BancoHoras({ funcionarios, lancamentos, currentUser, onRefresh }: { funcionarios: Funcionario[]; lancamentos: Lancamento[]; currentUser: UsuarioLogado; onRefresh: () => void }) {
  const hoje = new Date();
  const [mes, setMes] = useState(hoje.getMonth()+1);
  const [ano, setAno] = useState(hoje.getFullYear());
  const [fechando, setFechando] = useState<string|null>(null);
  const [collapsed, setCollapsed] = useState(false);

  // Calcula saldo para cada funcionário no mês/ano selecionado
  const lancsMes = lancamentos.filter((l) => Number(l.mes) === mes && Number(l.ano) === ano);

  const calcSaldo = (funcId: string) => {
    const lancs = lancsMes.filter((l) => l.funcionario_id === funcId);
    return lancs.reduce((acc, l) => acc + sinalDoTipo(l.tipo) * l.minutos, 0);
  };

  const fecharMes = async (funcId: string, saldo: number) => {
    if (!await confirmar(`Fechar banco de horas de ${mesNome(mes)}/${ano} para este funcionário? Saldo atual: ${fmtMin(saldo)}`)) return;
    setFechando(funcId);
    const { error } = await supabase.from('rh_fechamentos').upsert([{
      funcionario_id: funcId, ano, mes, saldo_minutos: saldo,
      fechado_por: currentUser?.nome, fechado_em: new Date().toISOString(),
    }], { onConflict: 'funcionario_id,ano,mes' });
    setFechando(null);
    if (error) { alert('Não foi possível fechar o mês: ' + error.message); return; }
    onRefresh();
  };

  return (
    <div className={'sec-card' + (collapsed ? ' sec-collapsed' : '')}>
      <div className="sec-hdr no-collapse" onClick={()=>setCollapsed(c=>!c)}>
        <span className="acn-cab-titulo"><Icone path={mdiTimerOutline} size={16} /> Banco de Horas</span>
        <div className="acn-cab-filtros" onClick={e=>e.stopPropagation()}>
          <select className="acn-input acn-select-mini" aria-label="Mês" value={mes} onChange={e=>setMes(Number(e.target.value))}>
            {Array.from({length:12},(_,i)=><option key={i+1} value={i+1}>{mesNome(i+1)}</option>)}
          </select>
          <select className="acn-input acn-select-mini" aria-label="Ano" value={ano} onChange={e=>setAno(Number(e.target.value))}>
            {[2024,2025,2026,2027].map(y=><option key={y} value={y}>{y}</option>)}
          </select>
          <Botao pequeno variante="discreto" icone={collapsed ? mdiChevronRight : mdiChevronDown} aria-label={collapsed ? 'Abrir' : 'Recolher'}
            onClick={e=>{e.stopPropagation();setCollapsed(c=>!c);}} />
        </div>
      </div>
      {!collapsed && <div className="sec-body acn-rolagem">
        <table className="acn-tabela">
          <thead><tr>
            <th>Funcionário</th><th>Cargo</th>
            <th className="acn-dir">Hora Extra</th>
            <th className="acn-dir">Atrasos/Débitos</th>
            <th className="acn-dir">Saldo</th>
            <th>Fechar Mês</th>
          </tr></thead>
          <tbody>
            {funcionarios.filter((f)=>f.ativo).map((f)=>{
              const lancs = lancsMes.filter((l)=>l.funcionario_id===f.id);
              const credito = lancs.filter((l)=>sinalDoTipo(l.tipo)>0).reduce((a,l)=>a+l.minutos,0);
              const debito  = lancs.filter((l)=>sinalDoTipo(l.tipo)<0).reduce((a,l)=>a+l.minutos,0);
              const saldo   = credito - debito;
              return (
                <tr key={f.id}>
                  <td className="acn-forte">{f.nome}</td>
                  <td className="acn-fraco">{f.cargo||'—'}</td>
                  <td className="acn-dir acn-txt-ok acn-num">{fmtMin(credito)}</td>
                  <td className="acn-dir acn-txt-erro acn-num">{fmtMin(-debito)}</td>
                  <td className={'acn-dir acn-num ' + (saldo>=0 ? 'acn-txt-ok' : 'acn-txt-erro')}>
                    {fmtMin(saldo)}
                  </td>
                  <td>
                    <Botao pequeno onClick={()=>fecharMes(f.id, saldo)} disabled={fechando===f.id}>
                      {fechando===f.id ? '...' : 'Fechar'}
                    </Botao>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>}
    </div>
  );

}

// ─────────────────────────────────────────────────────────────────────────────
// SEÇÃO — KPI / RELATÓRIO COM GRÁFICO
// ─────────────────────────────────────────────────────────────────────────────
function KpiRH({ funcionarios, lancamentos }: { funcionarios: Funcionario[]; lancamentos: Lancamento[] }) {
  const hoje = new Date();
  const [filtroFunc, setFiltroFunc] = useState('');
  const [filtroTipo, setFiltroTipo] = useState('');
  const [filtroMes, setFiltroMes] = useState(hoje.getMonth()+1);
  const [filtroAno, setFiltroAno] = useState(hoje.getFullYear());
  // no topo da tela: começa só com os totais; gráfico e lista abrem no clique
  const [collapsed, setCollapsed] = useState(true);

  const filtered = lancamentos.filter((l) =>
    (!filtroFunc || l.funcionario_id === filtroFunc) &&
    (!filtroTipo || l.tipo === filtroTipo) &&
    (Number(l.mes) === filtroMes && Number(l.ano) === filtroAno)
  );

  // Absenteísmo = faltas + declarações (como % dos dias úteis estimados ~22 dias)
  const DIAS_UTEIS_MES = 22;
  const MINUTOS_MES = DIAS_UTEIS_MES * JORNADA_MIN;

  // Agrupado por funcionário para gráfico
  const porFunc = funcionarios.filter((f)=>f.ativo).map((f)=>{
    const ls = lancamentos.filter((l)=>l.funcionario_id===f.id && Number(l.mes)===filtroMes && Number(l.ano)===filtroAno);
    return {
      nome: f.nome, // nome completo conforme cadastro
      faltas: ls.filter((l)=>l.tipo==='Falta').reduce((a,l)=>a+l.minutos,0),
      atestados: ls.filter((l)=>l.tipo==='Atestado').reduce((a,l)=>a+l.minutos,0),
      atrasos: ls.filter((l)=>l.tipo==='Atraso').reduce((a,l)=>a+l.minutos,0),
      extras: ls.filter((l)=>l.tipo==='Hora Extra').reduce((a,l)=>a+l.minutos,0),
    };
  });

  const maxMin = Math.max(...porFunc.map((p)=>Math.max(p.faltas+p.atestados+p.atrasos, p.extras)), 1);

  // Etapa 12c1 (01/10/2026): as cores do gráfico vêm das classes acn-barra-seg (famílias do design system), não de hex na tela.

  return (
    <div className={'sec-card' + (collapsed ? ' sec-collapsed' : '')}>
      <div className="sec-hdr no-collapse" onClick={()=>setCollapsed(c=>!c)}>
        <span className="acn-cab-titulo"><Icone path={mdiChartBoxOutline} size={16} /> KPI — Absenteísmo & Horas</span>
        <div className="acn-cab-filtros" onClick={e=>e.stopPropagation()}>
          <select className="acn-input acn-select-mini" aria-label="Funcionário" value={filtroFunc} onChange={e=>setFiltroFunc(e.target.value)}>
            <option value="">Todos os funcionários</option>
            {funcionarios.filter((f)=>f.ativo).map((f)=><option key={f.id} value={f.id}>{f.nome}</option>)}
          </select>
          <select className="acn-input acn-select-mini" aria-label="Tipo de lançamento" value={filtroTipo} onChange={e=>setFiltroTipo(e.target.value)}>
            <option value="">Todos os tipos</option>
            {TIPOS_LANCAMENTO.map(t=><option key={t.v} value={t.v}>{t.v}</option>)}
          </select>
          <select className="acn-input acn-select-mini" aria-label="Mês" value={filtroMes} onChange={e=>setFiltroMes(Number(e.target.value))}>
            {Array.from({length:12},(_,i)=><option key={i+1} value={i+1}>{mesNome(i+1)}</option>)}
          </select>
          <select className="acn-input acn-select-mini" aria-label="Ano" value={filtroAno} onChange={e=>setFiltroAno(Number(e.target.value))}>
            {[2024,2025,2026,2027].map(y=><option key={y} value={y}>{y}</option>)}
          </select>
          <Botao pequeno variante="discreto" icone={collapsed ? mdiChevronRight : mdiChevronDown} aria-label={collapsed ? 'Abrir' : 'Recolher'}
            onClick={e=>{e.stopPropagation();setCollapsed(c=>!c);}} />
        </div>
      </div>

      {/* Totais do mês — sempre visíveis */}
      {(() => {
        const soma = (k: 'faltas' | 'atestados' | 'atrasos' | 'extras') => (filtroFunc ? porFunc.filter((p) => funcionarios.find((f) => f.id === filtroFunc)?.nome === p.nome) : porFunc).reduce((a, p) => a + p[k], 0);
        const ausencia = soma('faltas') + soma('atestados');
        const base = MINUTOS_MES * (filtroFunc ? 1 : Math.max(1, porFunc.length));
        const cards = [
          ['Faltas', fmtMin(soma('faltas')), 'erro'],
          ['Atestados', fmtMin(soma('atestados')), 'neutro'],
          ['Atrasos', fmtMin(soma('atrasos')), 'atencao'],
          ['Horas extras', fmtMin(soma('extras')), 'ok'],
          ['Absenteísmo', `${((ausencia / base) * 100).toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%`, 'marca'],
        ];
        return (
          <div className="acn-kpi-faixa">
            <Indicadores compacto itens={cards.map(([l, v, tom]) => ({ l, v: v || '0', tom }))} />
            <Botao pequeno icone={collapsed ? mdiChevronDown : mdiChevronUp} onClick={()=>setCollapsed(c=>!c)}>
              {collapsed ? 'Ver gráfico e lançamentos' : 'Recolher detalhes'}
            </Botao>
          </div>
        );
      })()}

      {/* Gráfico de barras simples (as larguras vêm do dado; as cores, das famílias do design system) */}
      {!collapsed && porFunc.length > 0 && (
        <div className="acn-grafico">
          <div className="acn-grafico-titulo">
            Gráfico — {mesNome(filtroMes)}/{filtroAno}
          </div>
          <div className="acn-grafico-leg">
            {['faltas', 'atestados', 'atrasos', 'extras'].map(k => (
              <span key={k}>
                <i className={'acn-barra-seg ' + k}></i>
                {k.charAt(0).toUpperCase()+k.slice(1)}
              </span>
            ))}
          </div>
          <div className="acn-grafico-linhas">
            {porFunc.map((p)=>(
              <div key={p.nome} className="acn-grafico-linha">
                <div className="acn-grafico-nome">{p.nome}</div>
                <div className="acn-grafico-barras">
                  {/* Débitos */}
                  <div className="acn-barra-trilho">
                    {(['faltas', 'atestados', 'atrasos'] as const).map(k => (
                      p[k]>0 ? <div key={k} className={'acn-barra-seg ' + k} style={{ width:`${(p[k]/maxMin)*100}%` }} title={`${k}: ${fmtMin(p[k])}`}></div> : null
                    ))}
                  </div>
                  {/* Extras */}
                  <div className="acn-barra-trilho">
                    {p.extras > 0 && <div className="acn-barra-seg extras" style={{ width:`${(p.extras/maxMin)*100}%` }} title={`Hora Extra: ${fmtMin(p.extras)}`}></div>}
                  </div>
                </div>
                <div className="acn-grafico-resumo">
                  {p.faltas+p.atestados+p.atrasos > 0 && <div className="acn-txt-erro">↓ {fmtMin(p.faltas+p.atestados+p.atrasos)}</div>}
                  {p.extras > 0 && <div className="acn-txt-ok">↑ {fmtMin(p.extras)}</div>}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tabela de lançamentos filtrados */}
      {!collapsed && <div className="sec-body acn-rolagem">
        {filtered.length === 0 ? (
          <div className="acn-empty">Nenhum lançamento encontrado.</div>
        ) : (
          <table className="acn-tabela">
            <thead><tr>
              <th>Data</th><th>Funcionário</th><th>Tipo</th><th className="acn-dir">Duração</th><th>Observação</th>
            </tr></thead>
            <tbody>
              {filtered.map((l)=>{
                const func = funcionarios.find((f)=>f.id===l.funcionario_id);
                const sinal = sinalDoTipo(l.tipo);
                return (
                  <tr key={l.id}>
                    <td className="acn-num">{fmtDate(l.data)}</td>
                    <td>{func?.nome||'—'}</td>
                    <td><Selo familia={FAMILIA_LANCAMENTO[l.tipo] || 'neutro'} ponto={false}>{l.tipo}</Selo></td>
                    <td className={'acn-dir acn-num ' + (sinal>0 ? 'acn-txt-ok' : sinal<0 ? 'acn-txt-erro' : 'acn-fraco')}>
                      {sinal!==0 ? fmtMin(sinal*l.minutos) : '—'}
                    </td>
                    <td className="acn-fraco">{l.obs||'—'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>}
    </div>
  );

}

// ─────────────────────────────────────────────────────────────────────────────
// SEÇÃO — AUTORIZAÇÕES REGISTRADAS
// ─────────────────────────────────────────────────────────────────────────────
function ListaAutorizacoes({ funcionarios, autorizacoes, onImprimir }: { funcionarios: Funcionario[]; autorizacoes: Autorizacao[]; onImprimir: (a: Autorizacao, f: Funcionario | undefined) => void }) {
  const [collapsed, setCollapsed] = useState(false);
  return (
    <div className={'sec-card' + (collapsed ? ' sec-collapsed' : '')}>
      <div className="sec-hdr no-collapse" onClick={()=>setCollapsed(c=>!c)}>
        <span className="acn-cab-titulo"><Icone path={mdiPrinterOutline} size={16} /> Autorizações de Saída / Entrada ({autorizacoes.length})</span>
        <Botao pequeno variante="discreto" icone={collapsed ? mdiChevronRight : mdiChevronDown} aria-label={collapsed ? 'Abrir' : 'Recolher'}
          onClick={e=>{e.stopPropagation();setCollapsed(c=>!c);}} />
      </div>
      {!collapsed && <div className="sec-body acn-rolagem">
        {autorizacoes.length === 0 ? (
          <div className="acn-empty">Nenhuma autorização registrada.</div>
        ) : (
          <table className="acn-tabela acn-densa">
            <thead><tr>
              <th>Data</th><th>Funcionário</th><th>Tipo</th><th>Saída</th><th>Retorno</th><th>Motivo</th><th>Aprovado por</th><th></th>
            </tr></thead>
            <tbody>
              {autorizacoes.slice(0,50).map((a)=>{
                const func = funcionarios.find((f)=>f.id===a.funcionario_id);
                return (
                  <tr key={a.id}>
                    <td className="acn-num">{fmtDate(a.data)}</td>
                    <td>{func?.nome||'—'}</td>
                    <td><Selo familia={(a.tipo||'').includes('Saída') ? 'atencao' : 'info'} ponto={false}>{a.tipo}</Selo></td>
                    <td>{a.hora_saida||'—'}</td>
                    <td>{a.hora_retorno||'—'}</td>
                    <td className="acn-texto-longo acn-texto-medio acn-fraco">{a.motivo||'—'}</td>
                    <td>{a.aprovado_por||'—'}</td>
                    <td>
                      <Botao pequeno icone={mdiPrinterOutline} title="Imprimir" aria-label={`Imprimir autorização de ${func?.nome || 'colaborador'}`} onClick={()=>onImprimir(a, func)} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>}
    </div>
  );

}

// ─────────────────────────────────────────────────────────────────────────────
// UTILITÁRIO DE IMPRESSÃO DE RELATÓRIO DE HORAS
// ─────────────────────────────────────────────────────────────────────────────
function gerarHtmlRelatorio(titulo: string, periodoLabel: string, linhas: LinhaDeHoras[], totais: TotaisDeHoras) {
  const badge = (txt: string, cor: string) =>
    `<span style="background:${cor};color:white;border-radius:3px;padding:1px 7px;font-size:10px;font-weight:700;">${txt}</span>`;

  titulo = escHtml(titulo); periodoLabel = escHtml(periodoLabel);
  const rows = linhas.map(l => `
    <tr>
      <td>${escHtml(l.nome)}</td>
      <td style="text-align:center;color:#16a34a;font-weight:700">${fmtMin(l.credito)}</td>
      <td style="text-align:center;color:#dc2626;font-weight:700">${fmtMin(-l.debito)}</td>
      <td style="text-align:center;font-weight:800;color:${l.saldo>=0?'#16a34a':'#dc2626'}">${fmtMin(l.saldo)}</td>
      <td style="text-align:center">${l.faltas > 0 ? badge(String(l.faltas),'#dc2626') : '—'}</td>
      <td style="text-align:center">${l.atestados > 0 ? badge(String(l.atestados),'#6b7280') : '—'}</td>
      <td style="text-align:center">${l.declaracoes > 0 ? badge(String(l.declaracoes),'#d97706') : '—'}</td>
      <td style="text-align:center">${l.saidasAnt > 0 ? badge(String(l.saidasAnt),'#ef4444') : '—'}</td>
      <td style="text-align:center">${l.entradasAnt > 0 ? badge(String(l.entradasAnt),'#22c55e') : '—'}</td>
    </tr>`).join('');

  return `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="UTF-8">
  <title>${titulo}</title>
  <style>
    body{font-family:Arial,sans-serif;font-size:11px;margin:25px;color:#111;}
    h2{font-size:14px;text-align:center;margin:0 0 2px;}
    .sub{text-align:center;font-size:10px;color:#555;margin-bottom:18px;}
    table{width:100%;border-collapse:collapse;margin-bottom:16px;}
    th{background:#1e293b;color:#cbd5e1;padding:6px 8px;text-align:left;font-size:10px;}
    td{padding:5px 8px;border-bottom:1px solid #e5e7eb;font-size:10px;vertical-align:middle;}
    tr:nth-child(even) td{background:#f9fafb;}
    .totais td{background:#f1f5f9!important;font-weight:700;border-top:2px solid #334155;}
    .destaques{background:#fffbeb;border:1px solid #fde68a;border-radius:6px;padding:12px;margin-top:12px;font-size:10px;}
    .destaques h3{margin:0 0 8px;font-size:11px;color:#92400e;}
    .chip{display:inline-block;margin:2px 4px;padding:2px 8px;border-radius:10px;font-weight:700;font-size:10px;}
    @media print{body{margin:12mm;}}
  </style></head><body>
  <h2>ACN SINAL VERDE — ${titulo.toUpperCase()}</h2>
  <div class="sub">Período: ${periodoLabel} · Emitido em ${new Date().toLocaleString('pt-BR')}</div>
  <table>
    <thead><tr>
      <th>Funcionário</th><th style="text-align:center">Créditos</th><th style="text-align:center">Débitos</th>
      <th style="text-align:center">Saldo</th>
      <th style="text-align:center">Faltas</th><th style="text-align:center">Atestados</th>
      <th style="text-align:center">Declarações</th><th style="text-align:center">Saídas Ant.</th><th style="text-align:center">Entradas Ant.</th>
    </tr></thead>
    <tbody>
      ${rows}
      <tr class="totais">
        <td>TOTAL GERAL</td>
        <td style="text-align:center;color:#16a34a">${fmtMin(totais.credito)}</td>
        <td style="text-align:center;color:#dc2626">${fmtMin(-totais.debito)}</td>
        <td style="text-align:center;color:${totais.saldo>=0?'#16a34a':'#dc2626'}">${fmtMin(totais.saldo)}</td>
        <td style="text-align:center">${totais.faltas||0}</td>
        <td style="text-align:center">${totais.atestados||0}</td>
        <td style="text-align:center">${totais.declaracoes||0}</td>
        <td style="text-align:center">${totais.saidasAnt||0}</td>
        <td style="text-align:center">${totais.entradasAnt||0}</td>
      </tr>
    </tbody>
  </table>
  ${(totais.faltas||totais.atestados||totais.declaracoes||totais.saidasAnt||totais.entradasAnt) ? `
  <div class="destaques">
    <h3>Destaques do Período</h3>
    ${totais.faltas ? `<span class="chip" style="background:#fde8e8;color:#dc2626">${totais.faltas} falta(s)</span>` : ''}
    ${totais.atestados ? `<span class="chip" style="background:#f1f5f9;color:#6b7280">${totais.atestados} atestado(s)</span>` : ''}
    ${totais.declaracoes ? `<span class="chip" style="background:#fffbeb;color:#d97706">${totais.declaracoes} declaração(ões)</span>` : ''}
    ${totais.saidasAnt ? `<span class="chip" style="background:#fef2f2;color:#ef4444">${totais.saidasAnt} saída(s) antecipada(s)</span>` : ''}
    ${totais.entradasAnt ? `<span class="chip" style="background:#f0fdf4;color:#16a34a">↪ ${totais.entradasAnt} entrada(s) antecipada(s)</span>` : ''}
  </div>` : ''}
  <script>window.onload=function(){window.print();}<\/script>
  </body></html>`;
}

function calcLinhas(funcs: Funcionario[], lancs: Lancamento[]): LinhaDeHoras[] {
  return funcs.filter(f=>f.ativo).map(f => {
    const ls = lancs.filter(l => l.funcionario_id === f.id);
    const credito  = ls.filter(l=>sinalDoTipo(l.tipo)>0).reduce((a,l)=>a+l.minutos,0);
    const debito   = ls.filter(l=>sinalDoTipo(l.tipo)<0).reduce((a,l)=>a+l.minutos,0);
    return {
      nome:         f.nome,
      credito,
      debito,
      saldo:        credito - debito,
      faltas:       ls.filter(l=>l.tipo==='Falta').length,
      atestados:    ls.filter(l=>l.tipo==='Atestado').length,
      declaracoes:  ls.filter(l=>l.tipo==='Declaração').length,
      saidasAnt:    ls.filter(l=>l.tipo==='Saída Antecipada').length,
      entradasAnt:  ls.filter(l=>l.tipo==='Entrada Antecipada').length,
    };
  });
}

function somarTotais(linhas: LinhaDeHoras[]): TotaisDeHoras {
  return linhas.reduce((acc, l) => ({
    credito:     (acc.credito||0)    + l.credito,
    debito:      (acc.debito||0)     + l.debito,
    saldo:       (acc.saldo||0)      + l.saldo,
    faltas:      (acc.faltas||0)     + l.faltas,
    atestados:   (acc.atestados||0)  + l.atestados,
    declaracoes: (acc.declaracoes||0)+ l.declaracoes,
    saidasAnt:   (acc.saidasAnt||0)  + l.saidasAnt,
    entradasAnt: (acc.entradasAnt||0)+ l.entradasAnt,
  }), {} as TotaisDeHoras);   // com a lista vazia os totais ficam vazios (como sempre foi): quem imprime confere a lista antes
}

// TabelaPreview fica em escopo de MODULO: dentro do componente, cada render
// criava uma funcao nova e o React remontava a tabela inteira em vez de
// atualiza-la. So depende de props e de helpers de modulo (somarTotais,
// fmtMin), entao subir e a correcao certa.
const TabelaPreview = ({ linhas }: { linhas: LinhaDeHoras[] }) => {
  if (linhas.length === 0) return <div className="acn-empty">Selecione os filtros acima.</div>;
  const totais = somarTotais(linhas);
  // Etapa 12c3 (01/10/2026): só aparência. Contas, colunas e textos são os de antes. Cada contagem vira o selo da família do tipo de
  // lançamento (a mesma de FAMILIA_LANCAMENTO: Faltas erro, Atestados neutro, Declarações e Saídas Ant. atenção, Entradas Ant. ok) e os
  // valores em hora usam a cor de crédito/débito das outras tabelas do RH.
  const contagem = (n: number, tipo: string) => n > 0 ? <Selo familia={FAMILIA_LANCAMENTO[tipo]} ponto={false}>{n}</Selo> : '—';
  return (
    <div className="acn-rolagem">
      <table className="acn-tabela acn-densa">
        <thead><tr>
          <th>Funcionário</th>
          <th className="acn-centro">Créditos</th>
          <th className="acn-centro">Débitos</th>
          <th className="acn-centro">Saldo</th>
          <th className="acn-centro">Faltas</th>
          <th className="acn-centro">Atestados</th>
          <th className="acn-centro">Declarações</th>
          <th className="acn-centro">Saídas Ant.</th>
          <th className="acn-centro">Entradas Ant.</th>
        </tr></thead>
        <tbody>
          {linhas.map((l,i) => (
            <tr key={i}>
              <td className="acn-forte">{l.nome}</td>
              <td className="acn-centro acn-num acn-txt-ok">{fmtMin(l.credito)}</td>
              <td className="acn-centro acn-num acn-txt-erro">{l.debito>0?fmtMin(-l.debito):'—'}</td>
              <td className={'acn-centro acn-num ' + (l.saldo>=0 ? 'acn-txt-ok' : 'acn-txt-erro')}>{fmtMin(l.saldo)}</td>
              <td className="acn-centro">{contagem(l.faltas, 'Falta')}</td>
              <td className="acn-centro">{contagem(l.atestados, 'Atestado')}</td>
              <td className="acn-centro">{contagem(l.declaracoes, 'Declaração')}</td>
              <td className="acn-centro">{contagem(l.saidasAnt, 'Saída Antecipada')}</td>
              <td className="acn-centro">{contagem(l.entradasAnt, 'Entrada Antecipada')}</td>
            </tr>
          ))}
          {linhas.length > 1 && (
            <tr className="acn-linha-total">
              <td>TOTAL</td>
              <td className="acn-centro acn-num acn-txt-ok">{fmtMin(totais.credito)}</td>
              <td className="acn-centro acn-num acn-txt-erro">{totais.debito>0?fmtMin(-totais.debito):'—'}</td>
              <td className={'acn-centro acn-num ' + (totais.saldo>=0 ? 'acn-txt-ok' : 'acn-txt-erro')}>{fmtMin(totais.saldo)}</td>
              <td className="acn-centro">{totais.faltas||'—'}</td>
              <td className="acn-centro">{totais.atestados||'—'}</td>
              <td className="acn-centro">{totais.declaracoes||'—'}</td>
              <td className="acn-centro">{totais.saidasAnt||'—'}</td>
              <td className="acn-centro">{totais.entradasAnt||'—'}</td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
};

function imprimirRelatorio(titulo: string, periodoLabel: string, linhas: LinhaDeHoras[]) {
  const totais = somarTotais(linhas);
  const html = gerarHtmlRelatorio(titulo, periodoLabel, linhas, totais);
  const w = window.open('', '_blank');
  if (w) { w.document.write(html); w.document.close(); }
}

// ─────────────────────────────────────────────────────────────────────────────
// SEÇÃO — RELATÓRIO DE UNIFORMES (nomes e tamanhos, para compra/entrega)
// ─────────────────────────────────────────────────────────────────────────────
const escHtml = (v: unknown) => String(v ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' } as Record<string, string>)[c]);
function contarTamanhos(funcs: Funcionario[], campo: 'tamanho_camiseta' | 'tamanho_calca' | 'tamanho_sapato', ordem: string[]) {
  const cont: Record<string, number> = {};
  funcs.forEach(f => { const t = f[campo]; if (t) cont[t] = (cont[t] || 0) + 1; });
  return Object.entries(cont).sort((a, b) => {
    const ia = ordem.indexOf(a[0]), ib = ordem.indexOf(b[0]);
    return (ia < 0 ? 999 : ia) - (ib < 0 ? 999 : ib) || a[0].localeCompare(b[0]);
  });
}
// 14/10/2026 (PLANO_RH_DEPARTAMENTOS_ENVIOS.md, fatia 4): o resumo por tamanho sai separado por sexo — MASCULINO e FEMININO (pedido do usuário: "MASCULINO 5 G, 5 GG… FEMININO 2 P, 2 M…"),
// porque a compra da grade é por sexo. Quem ainda não tem o sexo informado fica num grupo à parte, com aviso; o resumo de antes (todos juntos) continua no fim, como "Total geral".
const GRUPOS_SEXO: [string, string][] = [['Masculino', 'MASCULINO'], ['Feminino', 'FEMININO'], ['', 'SEXO NÃO INFORMADO']];
const totaisDeUniformes = (pessoas: Funcionario[]) => [
  ['Camiseta', contarTamanhos(pessoas, 'tamanho_camiseta', TAMANHOS_CAMISETA)],
  ['Calça', contarTamanhos(pessoas, 'tamanho_calca', TAMANHOS_CALCA)],
  ['Sapato', contarTamanhos(pessoas, 'tamanho_sapato', TAMANHOS_SAPATO)],
] as [string, [string, number][]][];
function RelatorioUniformes({ funcionarios }: { funcionarios: Funcionario[] }) {
  const [collapsed, setCollapsed] = useState(true);
  const [tipo, setTipo] = useState('todos');
  const lista = funcionarios.filter((f) => tipo === 'todos' || (f.tipo_colaborador || 'Funcionário') === tipo);
  const semTamanho = lista.filter((f) => !f.tamanho_camiseta && !f.tamanho_calca && !f.tamanho_sapato).length;
  const totais = totaisDeUniformes(lista);
  const grupos = GRUPOS_SEXO.map(([chave, rotulo]) => ({ chave, rotulo, pessoas: lista.filter((f) => (f.sexo || '') === chave) })).filter(g => g.pessoas.length > 0)
    .map(g => ({ ...g, totais: totaisDeUniformes(g.pessoas) }));
  const semSexo = lista.filter((f) => !f.sexo).length;

  const imprimir = () => {
    const linhaHtml = (f: Funcionario) => `<tr><td>${escHtml(f.nome)}</td><td>${escHtml(f.cargo || '')}</td><td class="c">${escHtml(f.tamanho_camiseta || '—')}</td>` +
      `<td class="c">${escHtml(f.tamanho_calca || '—')}</td><td class="c">${escHtml(f.tamanho_sapato || '—')}</td><td class="ass"></td></tr>`;
    const rows = grupos.map(g => `<tr class="grp"><td colspan="6">${g.rotulo} (${g.pessoas.length})</td></tr>` + g.pessoas.map(linhaHtml).join('')).join('');
    const blocos = (tt: [string, [string, number][]][]) => tt.map(([peca, t]) =>
      `<div class="bloco"><strong>${peca}</strong> ${t.length ? t.map(([tam, n]) => `${escHtml(tam)}: <b>${n}</b>`).join(' · ') : '—'}</div>`).join('');
    const resumo = grupos.map(g => `<div class="gr"><div class="gt">${g.rotulo} — ${g.pessoas.length} pessoa(s)</div>${blocos(g.totais)}</div>`).join('') +
      (grupos.length > 1 ? `<div class="gr"><div class="gt">TOTAL GERAL — ${lista.length} pessoa(s)</div>${blocos(totais)}</div>` : '');
    const html = `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="UTF-8"><title>Relatorio de Uniformes</title>` +
      `<style>body{font-family:Arial,sans-serif;font-size:11px;margin:25px;}h2{text-align:center;font-size:14px;margin-bottom:2px}` +
      `.sub{text-align:center;font-size:10px;color:#555;margin-bottom:14px;}.bloco{margin:3px 0;font-size:11px}.resumo{border:1px solid #cbd5e1;padding:8px 10px;margin-bottom:14px}` +
      `.gr{margin-bottom:8px}.gt{font-weight:bold;font-size:10px;letter-spacing:.4px;color:#334155;margin-bottom:2px}` +
      `table{width:100%;border-collapse:collapse;}th{background:#1e293b;color:#fff;padding:6px 8px;text-align:left;font-size:10px;}` +
      `td{padding:5px 8px;border-bottom:1px solid #e2e8f0;font-size:11px;}.c{text-align:center}th.c{text-align:center}.ass{width:160px}` +
      `tr.grp td{background:#e2e8f0;font-weight:bold;font-size:10px;letter-spacing:.4px}` +
      `@media print{body{margin:12mm;}}</style></head><body>` +
      `<h2>ACN SINAL VERDE — TAMANHOS DE UNIFORME</h2>` +
      `<div class="sub">${lista.length} colaborador(es)${tipo !== 'todos' ? ' · ' + escHtml(tipo) : ''}${semSexo > 0 ? ' · ' + semSexo + ' sem sexo informado' : ''} · Emitido em ${new Date().toLocaleString('pt-BR')}</div>` +
      `<div class="resumo">${resumo}</div>` +
      `<table><thead><tr><th>Nome</th><th>Cargo</th><th class="c">Camiseta</th><th class="c">Calça</th><th class="c">Sapato</th><th>Assinatura (recebido)</th></tr></thead>` +
      `<tbody>${rows}</tbody></table>` +
      `<scr` + `ipt>window.onload=function(){window.print()}<\/scr` + `ipt></body></html>`;
    const w = window.open('', '_blank');
    if (w) { w.document.write(html); w.document.close(); }
  };

  // Etapa 12c3 (01/10/2026): o quadro vira cartão como os outros do RH (a classe de recolhido segue o estado, como na Etapa 7.16). Só aparência:
  // o filtro, o resumo por tamanho, a lista e o HTML da impressão são os de antes.
  return (
    <div className={'sec-card' + (collapsed ? ' sec-collapsed' : '')}>
      <div className="sec-hdr no-collapse" onClick={()=>setCollapsed(c=>!c)}>
        <span className="acn-cab-titulo"><Icone path={mdiTshirtCrewOutline} size={16} /> Relatório de Uniformes</span>
        <div className="acn-cab-filtros" onClick={e=>e.stopPropagation()}>
          <select className="acn-input acn-select-mini" value={tipo} onChange={e=>setTipo(e.target.value)} aria-label="Tipo de colaborador">
            <option value="todos">Todos</option><option value="Funcionário">Funcionários</option><option value="Terceiro">Terceiros</option>
          </select>
          <Botao pequeno icone={mdiPrinterOutline} onClick={imprimir}>Imprimir</Botao>
          <Botao pequeno variante="discreto" icone={collapsed ? mdiChevronRight : mdiChevronDown} aria-label={collapsed ? 'Abrir' : 'Recolher'}
            onClick={e=>{e.stopPropagation();setCollapsed(c=>!c);}} />
        </div>
      </div>
      {!collapsed && (
        <div className="sec-body">
          {/* resumo no topo: quantos de cada tamanho, separado por sexo (e o total geral no fim) */}
          {grupos.map(g => (
            <div key={g.chave || 'sem-sexo'} className="acn-uni-grupo">
              <div className="acn-uni-grupo-titulo">{g.rotulo} · {g.pessoas.length} {g.pessoas.length === 1 ? 'pessoa' : 'pessoas'}</div>
              <div className="acn-pecas">
                {g.totais.map(([peca, t]) => (
                  <div key={peca} className="acn-peca">
                    <strong>{peca}</strong>{' '}
                    {t.length ? t.map(([tam, n]) => <span key={tam}>{tam}: <b>{n}</b></span>) : <span className="acn-fraco">—</span>}
                  </div>
                ))}
              </div>
            </div>
          ))}
          {grupos.length > 1 && (
            <div className="acn-uni-grupo">
              <div className="acn-uni-grupo-titulo">TOTAL GERAL · {lista.length} {lista.length === 1 ? 'pessoa' : 'pessoas'}</div>
              <div className="acn-pecas">
                {totais.map(([peca, t]) => (
                  <div key={peca} className="acn-peca">
                    <strong>{peca}</strong>{' '}
                    {t.length ? t.map(([tam, n]) => <span key={tam}>{tam}: <b>{n}</b></span>) : <span className="acn-fraco">—</span>}
                  </div>
                ))}
              </div>
            </div>
          )}
          {(semTamanho > 0 || semSexo > 0) && (
            <div className="acn-pecas">
              {semTamanho > 0 && <span className="acn-ajuda atencao">{semTamanho} sem tamanho cadastrado</span>}
              {semSexo > 0 && <span className="acn-ajuda atencao">{semSexo} sem sexo informado (preencha na ficha do colaborador)</span>}
            </div>
          )}
          <div className="acn-rolagem">
            <table className="acn-tabela">
              <thead><tr><th>Nome</th><th>Cargo</th><th>Camiseta</th><th>Calça</th><th>Sapato</th></tr></thead>
              <tbody>
                {grupos.map(g => (
                  <React.Fragment key={g.chave || 'sem-sexo'}>
                    <tr className="acn-linha-total"><td colSpan={5}>{g.rotulo} ({g.pessoas.length})</td></tr>
                    {g.pessoas.map((f) => (
                      <tr key={f.id}>
                        <td className="acn-forte">{f.nome}</td><td>{f.cargo || '—'}</td>
                        <td>{f.tamanho_camiseta || '—'}</td><td>{f.tamanho_calca || '—'}</td><td>{f.tamanho_sapato || '—'}</td>
                      </tr>
                    ))}
                  </React.Fragment>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// SEÇÃO — RELATÓRIOS DE HORAS
// ─────────────────────────────────────────────────────────────────────────────
function RelatoriosRH({ funcionarios, lancamentos }: { funcionarios: Funcionario[]; lancamentos: Lancamento[] }) {
  const hoje = new Date();
  const [aba, setAba]           = useState<'individual'|'parcial'|'consolidado'>('individual');
  const [mes, setMes]           = useState(hoje.getMonth()+1);
  const [ano, setAno]           = useState(hoje.getFullYear());
  const [funcId, setFuncId]     = useState('');
  const [dtInicio, setDtInicio] = useState('');
  const [dtFim, setDtFim]       = useState('');
  const [collapsed, setCollapsed] = useState(false);

  const meses = Array.from({length:12},(_,i)=>i+1);
  const anos  = [2024,2025,2026,2027];

  // ── Filtros por aba ──────────────────────────────────────────────────────
  const lancsMenoAno = lancamentos.filter((l) => Number(l.mes)===mes && Number(l.ano)===ano);

  const lancsPeriodo = (inicio: string, fim: string) => {
    if (!inicio || !fim) return lancamentos;
    return lancamentos.filter((l) => l.data >= inicio && l.data <= fim);
  };

  // ── Preview em tela ──────────────────────────────────────────────────────
  const linhasIndividual = (() => {
    if (!funcId) return [];
    const f = funcionarios.find((f)=>f.id===funcId);
    if (!f) return [];
    const ls = lancsMenoAno.filter((l)=>l.funcionario_id===funcId || l.funcionario_id==funcId);
    return calcLinhas([f], ls);
  })();

  const linhasParcial = (() => {
    const ls = funcId
      ? lancsPeriodo(dtInicio,dtFim).filter((l)=>l.funcionario_id===funcId)
      : lancsPeriodo(dtInicio,dtFim);
    const funcs = funcId ? funcionarios.filter((f)=>f.id===funcId) : funcionarios;
    return calcLinhas(funcs, ls);
  })();

  const linhasConsolidado = calcLinhas(funcionarios, lancsMenoAno);

  // Etapa 12c3 (01/10/2026): só aparência. As abas viram o seletor em pílulas do sistema, os filtros usam os campos padrão e o "Imprimir" é o
  // botão principal da linha. As validações (funcionário / período) e o que cada impressão gera são os de antes.
  const selectMesAno = () => (
    <div className="acn-cab-filtros">
      <select className="acn-input acn-select-mini" aria-label="Mês" value={mes} onChange={e=>setMes(Number(e.target.value))}>
        {meses.map(m=><option key={m} value={m}>{mesNome(m)}</option>)}
      </select>
      <select className="acn-input acn-select-mini" aria-label="Ano" value={ano} onChange={e=>setAno(Number(e.target.value))}>
        {anos.map(y=><option key={y} value={y}>{y}</option>)}
      </select>
    </div>
  );

  const selectFuncionario = (label='Funcionário') => (
    <select className="acn-input acn-select-mini" aria-label="Funcionário" value={funcId} onChange={e=>setFuncId(e.target.value)}>
      <option value="">{label}</option>
      {funcionarios.filter((f)=>f.ativo).map((f)=><option key={f.id} value={f.id}>{f.nome}</option>)}
    </select>
  );


  return (
    <div className={'sec-card' + (collapsed ? ' sec-collapsed' : '')}>
      <div className="sec-hdr no-collapse" onClick={()=>setCollapsed(c=>!c)}>
        <span className="acn-cab-titulo"><Icone path={mdiFileDocumentOutline} size={16} /> Relatórios de Horas</span>
        <Botao pequeno variante="discreto" icone={collapsed ? mdiChevronRight : mdiChevronDown} aria-label={collapsed ? 'Abrir' : 'Recolher'}
          onClick={e=>{e.stopPropagation();setCollapsed(c=>!c);}} />
      </div>
      {!collapsed && <div className="sec-body">
        {/* Abas */}
        <div className="acn-rel-abas">
          <Chips ativo={aba} onChange={id=>setAba(id as typeof aba)} rotulo="Tipo de relatório" itens={[
            { id:'individual',  rotulo:'Individual',          icone:mdiAccountOutline },
            { id:'parcial',     rotulo:'Parcial por Período', icone:mdiCalendarRange },
            { id:'consolidado', rotulo:'Consolidado',         icone:mdiChartBoxOutline },
          ]} />
        </div>

        {/* ── INDIVIDUAL ── */}
        {aba === 'individual' && (
          <div>
            <div className="acn-rel-filtros">
              {selectFuncionario('Selecione o funcionário...')}
              {selectMesAno()}
              <Botao variante="primario" pequeno icone={mdiPrinterOutline}
                onClick={() => {
                  if (!funcId) { alert('Selecione um funcionário!'); return; }
                  const f = funcionarios.find((f)=>f.id===funcId);
                  imprimirRelatorio(
                    `Fechamento Individual — ${f?.nome}`,
                    `${mesNome(mes)}/${ano}`,
                    linhasIndividual
                  );
                }}>
                Imprimir
              </Botao>
            </div>
            <TabelaPreview linhas={linhasIndividual} />
          </div>
        )}

        {/* ── PARCIAL POR PERÍODO ── */}
        {aba === 'parcial' && (
          <div>
            <div className="acn-rel-filtros">
              {selectFuncionario('Todos os funcionários')}
              <div className="acn-cab-filtros">
                <span className="acn-fraco">De</span>
                <input type="date" className="acn-input acn-select-mini" aria-label="Data inicial" value={dtInicio} onChange={e=>setDtInicio(e.target.value)} />
                <span className="acn-fraco">até</span>
                <input type="date" className="acn-input acn-select-mini" aria-label="Data final" value={dtFim} onChange={e=>setDtFim(e.target.value)} />
              </div>
              <Botao variante="primario" pequeno icone={mdiPrinterOutline}
                onClick={() => {
                  if (!dtInicio || !dtFim) { alert('Selecione o período!'); return; }
                  const f = funcId ? funcionarios.find((f)=>f.id===funcId) : null;
                  imprimirRelatorio(
                    `Fechamento Parcial${f?` — ${f.nome}`:''}`,
                    `${fmtDate(dtInicio)} a ${fmtDate(dtFim)}`,
                    linhasParcial
                  );
                }}>
                Imprimir
              </Botao>
            </div>
            <TabelaPreview linhas={linhasParcial} />
          </div>
        )}

        {/* ── CONSOLIDADO ── */}
        {aba === 'consolidado' && (
          <div>
            <div className="acn-rel-filtros">
              {selectMesAno()}
              <Botao variante="primario" pequeno icone={mdiPrinterOutline}
                onClick={() => imprimirRelatorio(
                  'Fechamento Consolidado — Todos os Funcionários',
                  `${mesNome(mes)}/${ano}`,
                  linhasConsolidado
                )}>
                Imprimir
              </Botao>
            </div>
            <TabelaPreview linhas={linhasConsolidado} />
          </div>
        )}
      </div>}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// SEÇÃO — RELATÓRIO DE TÉCNICOS
// ─────────────────────────────────────────────────────────────────────────────
function RelatorioTecnicos({ funcionarios }: { funcionarios: Funcionario[] }) {
  const [dados, setDados] = useState<Tecnico[]>([]);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState('');
  const [filtroNome, setFiltroNome] = useState('');
  const [expandido, setExpandido] = useState<string | null>(null);
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      // OS de manutenção por técnico — colunas tecnico_responsavel e data_inicio_manutencao
      // são novas (ALTER TABLE) — usar fallback se não existirem ainda
      let osData: LinhaOs[] = [];
      try {
        const { data: osD, error: osErr } = await supabase
          .from('sac_ordens_servico')
          .select('id,numero_os,cliente_nome,status,tecnico_responsavel,data_inicio_manutencao,data_conclusao_manutencao,tipo_avaliacao,veiculo_modelo')
          .not('tecnico_responsavel','is',null)
          .order('data_inicio_manutencao', { ascending: false });
        if (!osErr) osData = osD || [];
        else {
          // fallback sem colunas novas
          const { data: osD2 } = await supabase
            .from('sac_ordens_servico')
            .select('id,numero_os,cliente_nome,status')
            .order('id', { ascending: false })
            .limit(100);
          osData = osD2 || [];
        }
      } catch { osData = []; }

      // R13 (resposta do usuário em 01/10/2026): TODAS as OPs, sem o corte de 200 (o relatório mostrava, por exemplo, 119 das 234 da Tatiana). O servidor devolve no máximo 1.000 linhas
      // por consulta, então a leitura é em páginas (.range) até acabar; a ordem leva o id como desempate — sem ele a mesma linha pode cair em duas páginas ou em nenhuma.
      // R14: as OPs sem responsável (nulo, vazio ou só espaços) não ficam mais de fora: entram numa linha "Sem responsável" que pede para informar o responsável (o cadastro não é mexido).
      let opData: LinhaOp[] = [];
      setErro('');
      try {
        const PAGINA = 1000;
        for (let de = 0; ; de += PAGINA) {
          const { data: opD, error: opErr } = await supabase
            .from('oples')
            .select('id,opl,cliente_nome,status_geral,responsavel_comercial,data_entrada')
            .order('data_entrada', { ascending: false })
            .order('id', { ascending: false })
            .range(de, de + PAGINA - 1);
          if (opErr) throw opErr;
          opData = opData.concat(opD || []);
          if (!opD || opD.length < PAGINA) break;
        }
      } catch (e) {
        const msg = (e as { message?: string } | null)?.message;
        // sem as OPs o relatório sairia incompleto sem ninguém saber: a leitura que falhou é avisada, e as OPs não aparecem pela metade
        opData = [];
        setErro('Não foi possível ler as OPs' + (msg ? ' (' + msg + ')' : '') + '. Só as OS aparecem no relatório até a leitura funcionar.');
      }

      const mapa: Record<string, Pick<Tecnico, 'nome' | 'os' | 'op'>> = {};
      const addEntry = (nome: string | null | undefined, entry: EntradaTecnico) => {
        if (!nome) return;
        const key = nome.trim().toLowerCase();
        if (!mapa[key]) mapa[key] = { nome: nome.trim(), os: [], op: [] };
        if (entry.tipo === 'os') mapa[key].os.push(entry);
        else mapa[key].op.push(entry);
      };

      osData.forEach(os => addEntry(os.tecnico_responsavel, {
        tipo:'os', id:os.id, numero:os.numero_os, cliente:os.cliente_nome,
        status:os.status, inicio:os.data_inicio_manutencao, fim:os.data_conclusao_manutencao,
        avaliacao:os.tipo_avaliacao, veiculo:os.veiculo_modelo,
      }));
      const opsSemResponsavel: EntradaTecnico[] = [];
      opData.forEach(op => {
        const entrada = { tipo:'op' as const, id:op.id, numero:op.opl, cliente:op.cliente_nome, status:op.status_geral, inicio:op.data_entrada };
        if (!String(op.responsavel_comercial ?? '').trim()) opsSemResponsavel.push(entrada);
        else addEntry(op.responsavel_comercial, entrada);
      });

      const result: Tecnico[] = Object.values(mapa).map((tec) => {
        const func = funcionarios.find((f) => f.nome.trim().toLowerCase() === tec.nome.toLowerCase());
        return { ...tec, func, totalOS: tec.os.length, totalOP: tec.op.length };
      });
      result.sort((a,b) => (b.totalOS+b.totalOP) - (a.totalOS+a.totalOP));
      // a linha "Sem responsável" vem primeiro: é a que pede ação
      if (opsSemResponsavel.length) result.unshift({ nome: 'Sem responsável', semResp: true, os: [], op: opsSemResponsavel, func: null, totalOS: 0, totalOP: opsSemResponsavel.length });
      setDados(result);
      setLoading(false);
    };
    load();
  }, [funcionarios]);

  // Etapa 7.15 (01/10/2026): oples.data_entrada é do tipo DATE ("2026-09-30"). new Date("2026-09-30") é meia-noite de Londres, que no Brasil
  // ainda é o dia anterior: as 200 OPs do relatório (e o HTML da impressão) mostravam um dia a menos. Texto só com a data: o dia sai direto
  // do texto. Data com hora (as OS têm) continua pelo fuso de quem usa. Mesmo erro já corrigido na Logística (Etapa 7.10).
  const fmtDt = (d: string | null | undefined) => !d ? '—' : /^\d{4}-\d{2}-\d{2}$/.test(String(d)) ? String(d).split('-').reverse().join('/') : new Date(d).toLocaleDateString('pt-BR');
  // Etapa 12c3 (01/10/2026): a cor do status da OS vem da família do selo. O jeito de reconhecer o status (pela primeira palavra) é o de antes.
  const FAMILIA_STATUS_OS: Record<string, Familia> = { 'Em Execucao':'info', 'Manutencao Concluida':'ok', 'Aguardando Inicio':'atencao' };
  const familiaStatusOS = (s: string | null | undefined) => { for (const k of Object.keys(FAMILIA_STATUS_OS)) if (s && s.includes(k.split(' ')[0])) return FAMILIA_STATUS_OS[k]; return 'neutro'; };

  const filtrado = dados.filter(t => combinaBusca(t.nome, filtroNome));

  const imprimir = () => {
    const rows = escDados(filtrado).map(tec =>
      `<tr style="background:#f0f9ff"><td colspan="5" style="padding:8px 10px;font-weight:700;font-size:12px;border-top:2px solid #bfdbfe">` +
      `${tec.semResp ? 'SEM RESPONSÁVEL — informar o responsável nestas OPs' : tec.nome + ' ' + (tec.func ? '— ' + (tec.func.cargo||'') : '(nao cadastrado)')}` +
      ` <span style="font-size:10px;color:#64748b">${tec.totalOS} OS · ${tec.totalOP} OP</span></td></tr>` +
      tec.os.map((o) =>
        `<tr><td style="padding:4px 10px 4px 24px">${o.numero}</td><td>OS</td>` +
        `<td>${o.cliente}</td><td>${o.status}</td><td>${fmtDt(o.inicio)}${o.fim ? ' > ' + fmtDt(o.fim) : ''}</td></tr>`
      ).join('') +
      tec.op.map((o) =>
        `<tr><td style="padding:4px 10px 4px 24px">${o.numero||'—'}</td><td>OP</td>` +
        `<td>${o.cliente||'—'}</td><td>${o.status||'—'}</td><td>${fmtDt(o.inicio)}</td></tr>`
      ).join('')
    ).join('');
    const html = `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="UTF-8"><title>Relatorio Tecnicos</title>` +
      `<style>body{font-family:Arial,sans-serif;font-size:11px;margin:25px;}h2{text-align:center;font-size:14px;}` +
      `.sub{text-align:center;font-size:10px;color:#555;margin-bottom:18px;}` +
      `table{width:100%;border-collapse:collapse;}th{background:#1e293b;color:#fff;padding:6px 8px;text-align:left;font-size:10px;}` +
      `td{padding:3px 8px;border-bottom:1px solid #f1f5f9;font-size:10px;}@media print{body{margin:12mm;}}</style></head><body>` +
      `<h2>ACN SINAL VERDE — RELATORIO DE TECNICOS</h2>` +
      `<div class="sub">Emitido em ${new Date().toLocaleString('pt-BR')}</div>` +
      `<table><thead><tr><th>Nr</th><th>Tipo</th><th>Cliente</th><th>Status</th><th>Periodo</th></tr></thead>` +
      `<tbody>${rows}</tbody></table>` +
      `<scr` + `ipt>window.onload=function(){window.print()}<\/scr` + `ipt></body></html>`;
    const w = window.open('','_blank')!; w.document.write(html); w.document.close();
  };

  // Etapa 12c3 (01/10/2026): o quadro vira cartão como os outros do RH (a classe de recolhido segue o estado, como na Etapa 7.16). Só aparência:
  // a busca, o que cada técnico mostra, as tabelas de OS e de OP e o HTML da impressão são os de antes. Cada cor feita à mão virou o selo da família.
  return (
    <div className={'sec-card' + (collapsed ? ' sec-collapsed' : '')}>
      <div className="sec-hdr no-collapse" onClick={()=>setCollapsed(c=>!c)}>
        <span className="acn-cab-titulo"><Icone path={mdiAccountWrenchOutline} size={16} /> Relatório de Técnicos</span>
        <div className="acn-cab-filtros" onClick={e=>e.stopPropagation()}>
          <input className="acn-input acn-input-filtro" value={filtroNome} onChange={e=>setFiltroNome(e.target.value)}
            placeholder="Filtrar por nome..." aria-label="Filtrar técnicos por nome" />
          <Botao pequeno icone={mdiPrinterOutline} onClick={imprimir}>Imprimir</Botao>
          <Botao pequeno variante="discreto" icone={collapsed ? mdiChevronRight : mdiChevronDown} aria-label={collapsed ? 'Abrir' : 'Recolher'}
            onClick={e=>{e.stopPropagation();setCollapsed(c=>!c);}} />
        </div>
      </div>
      {!collapsed && <div className="sec-body">
        {erro && <Faixa tom="erro">{erro}</Faixa>}
        {loading ? (
          <div className="acn-empty">Carregando...</div>
        ) : filtrado.length === 0 ? (
          <div className="acn-empty">Nenhum técnico designado encontrado.</div>
        ) : filtrado.map(tec => (
          <div key={tec.nome} className="acn-tec">
            <div className={'acn-tec-cab' + (tec.func ? '' : ' sem-cadastro') + (tec.semResp ? ' sem-responsavel' : '') + (expandido===tec.nome ? ' aberto' : '')}
              role="button" aria-expanded={expandido===tec.nome}
              onClick={()=>setExpandido(expandido===tec.nome?null:tec.nome)}>
              <div className="acn-tec-avatar">{tec.semResp ? '!' : tec.nome[0].toUpperCase()}</div>
              <div className="acn-tec-info">
                <div className="acn-forte">{tec.nome}</div>
                {tec.func && (
                  <div className="acn-tec-sub">
                    {tec.func.cargo||'—'} · {departamentosTexto(tec.func) || '—'}
                    <Selo familia={tec.func.tipo_colaborador==='Terceiro' ? 'atencao' : 'info'} ponto={false}>{tec.func.tipo_colaborador||'Funcionário'}</Selo>
                  </div>
                )}
                {!tec.func && <div className="acn-ajuda atencao">{tec.semResp ? 'Informar o responsável nestas OPs' : 'Nao cadastrado no RH'}</div>}
              </div>
              <div className="acn-tec-contagem">
                {tec.totalOS > 0 && <Selo familia="info" ponto={false}>{tec.totalOS} OS</Selo>}
                {tec.totalOP > 0 && <Selo familia={tec.semResp ? 'atencao' : 'ok'} ponto={false}>{tec.totalOP} OP</Selo>}
                <Icone path={expandido===tec.nome ? mdiChevronUp : mdiChevronDown} size={16} />
              </div>
            </div>
            {expandido === tec.nome && (
              <div className="acn-tec-corpo">
                {tec.semResp && (
                  <Faixa tom="atencao">Estas OPs estão sem responsável comercial. Abra cada OP e informe quem é o responsável; o cadastro de pessoas não foi alterado.</Faixa>
                )}
                {tec.os.length > 0 && (
                  <>
                    <div className="acn-quadro-titulo">Ordens de Serviço</div>
                    <div className="acn-rolagem">
                      <table className="acn-tabela acn-compacta">
                        <thead><tr>
                          <th>OS</th>
                          <th>Cliente / Veículo</th>
                          <th>Tipo</th>
                          <th>Status</th>
                          <th>Início</th>
                          <th>Conclusão</th>
                        </tr></thead>
                        <tbody>
                          {tec.os.map((o, i)=>(
                            <tr key={i}>
                              <td className="acn-forte">{o.numero}</td>
                              <td>{o.cliente}{o.veiculo ? ' — '+o.veiculo : ''}</td>
                              <td><Selo familia={o.avaliacao==='Remota' ? 'info' : 'marca'} ponto={false}>{o.avaliacao||'—'}</Selo></td>
                              <td>{o.status ? <Selo familia={familiaStatusOS(o.status)} ponto={false}>{o.status}</Selo> : ''}</td>
                              <td className="acn-num">{fmtDt(o.inicio)}</td>
                              <td className="acn-num">{fmtDt(o.fim)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </>
                )}
                {tec.op.length > 0 && (
                  <>
                    <div className="acn-quadro-titulo">Ordens de Produção</div>
                    <div className="acn-rolagem">
                      <table className="acn-tabela acn-compacta">
                        <thead><tr>
                          <th>OP</th>
                          <th>Cliente</th>
                          <th>Status</th>
                          <th>Data</th>
                        </tr></thead>
                        <tbody>
                          {tec.op.map((o, i)=>(
                            <tr key={i}>
                              <td className="acn-forte">{o.numero||'—'}</td>
                              <td>{o.cliente||'—'}</td>
                              <td>{o.status||'—'}</td>
                              <td className="acn-num">{fmtDt(o.inicio)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        ))}
      </div>}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// SEÇÃO — COMISSÕES DE TÉCNICOS
// ─────────────────────────────────────────────────────────────────────────────
function ComissoesRH({ funcionarios, currentUser }: { funcionarios: Funcionario[]; currentUser: UsuarioLogado }) {
  const hoje = new Date();
  const [mes, setMes]     = useState(hoje.getMonth() + 1);
  const [ano, setAno]     = useState(hoje.getFullYear());
  // Período — Mês/Ano (padrão) ou um intervalo de datas livre
  const [modoPeriodo, setModoPeriodo] = useState<'mes'|'intervalo'>('mes');
  const [dataDe, setDataDe] = useState('');
  const [dataAte, setDataAte] = useState('');
  // Faturada (padrão, comportamento de sempre — data_emissao_nf/data_faturamento
  // dentro do período) ou A Faturar (já concluído na produção dentro do
  // período, mas o Fiscal ainda não emitiu a NF — visão do que vem pela frente).
  const [modoFatura, setModoFatura] = useState<'faturada'|'a_faturar'>('faturada');
  // Origem — Adaptação = OPs (fabricação/transformação veicular) + OS de
  // manutenção veicular; exclui só as demais OS de SAC (rádio/equipamento
  // avulso, não é "carro").
  const [filtroOrigem, setFiltroOrigem] = useState<'todos'|'adaptacao'>('todos');
  const [dados, setDados] = useState<ResultadoComissao['dados']>([]);
  const [grupos, setGrupos] = useState<ResultadoComissao['grupos']>([]); // pipeline por técnico/dupla/equipe
  // Documento detalhado (05/10/2026): OP/OS do período SEM técnico apontado (antes sumiam da tela, e parecia que a nota não vinha) e o que foi calculado (para o PDF dizer
  // exatamente o período, a situação e a origem DO CÁLCULO, mesmo que a pessoa mexa nos filtros depois)
  const [semTecnico, setSemTecnico] = useState<ResultadoComissao['semTecnico']>([]);
  const [rotuloCalculo, setRotuloCalculo] = useState<({ periodo: string } & ReturnType<typeof rotuloComissaoTecnicos>) | null>(null);
  const [emitindo, setEmitindo] = useState(false);
  const [fechamentos, setFechamentos] = useState<FechamentoComissao[]>([]);
  const [loading, setLoading] = useState(false);
  const [aprovando, setAprovando] = useState<string|null>(null);
  const [abaComissao, setAbaComissao] = useState<'calculo'|'relatorio'>('calculo');
  const [collapsed, setCollapsed] = useState(false);

  const meses = [1,2,3,4,5,6,7,8,9,10,11,12];
  const anos = [hoje.getFullYear()-1, hoje.getFullYear(), hoje.getFullYear()+1];
  const fmtMoeda = (v: number | null | undefined) => v != null ? `R$ ${Number(v).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2})}` : '—';
  // Aqui a data pode vir tanto como 'date' puro (ex: sac_ordens_servico.data_faturamento,
  // "2026-08-15") quanto timestamptz completo (data_emissao_nf, data_conclusao_producao/
  // _manutencao, "2026-08-15T14:32:10+00:00") -- concatenar 'T00:00:00' cegamente nesse
  // segundo caso gerava uma string inválida ("Invalid Date"). Só completa quando falta o T.
  const fmtDt = (d: string | null | undefined) => d ? new Date(String(d).includes('T') ? d : d + 'T00:00:00').toLocaleDateString('pt-BR') : '—';
  const podeAutorizar = currentUser?.perfil === 'Admin' || currentUser?.pode_autorizar_rh === true;

  const calcular = async () => {
    setLoading(true);
    // Período: Mês/Ano (calendário) ou intervalo de datas livre
    let inicio: string, fim: string;
    if (modoPeriodo === 'intervalo') {
      if (!dataDe || !dataAte) { alert('Informe as duas datas do período.'); setLoading(false); return; }
      inicio = dataDe; fim = dataAte;
    } else {
      const mesStr = String(mes).padStart(2,'0');
      inicio = `${ano}-${mesStr}-01`;
      fim    = diaISO(new Date(ano, mes, 0));
    }

    const r = await calcularComissaoTecnicos({ funcionarios, inicio, fim, modoFatura, filtroOrigem, fechamento: modoPeriodo === 'mes' ? { mes, ano } : null });
    setFechamentos(r.fechamentos);
    setSemTecnico(r.semTecnico);
    setRotuloCalculo({
      periodo: modoPeriodo === 'mes' ? `${mesNome(mes)}/${ano}` : `${dataDocBR(dataDe)} a ${dataDocBR(dataAte)}`,
      ...rotuloComissaoTecnicos({ modoFatura, filtroOrigem }),
    });
    setDados(r.dados);
    setGrupos(r.grupos);
    setLoading(false);
  };

  const aprovar = async (tec: ResultadoComissao['dados'][number]) => {
    if (!podeAutorizar) { alert('Sem permissão para aprovar comissões.'); return; }
    setAprovando(tec.tecnicoId);
    const payload = {
      mes, ano,
      tecnico_id: tec.tecnicoId,
      tecnico_nome: tec.tecnicoNome,
      incide_em: tec.incideEm,
      percentual: tec.percentual,
      total_base: tec.totalBase,
      total_comissao: tec.totalComissao,
      qtd_ops: tec.ops.length,
      qtd_oss: tec.oss.length,
      detalhes: [...tec.ops, ...tec.oss],
      status: 'aprovado',
      aprovado_por: currentUser?.nome,
      aprovado_em: new Date().toISOString(),
    };
    const { error } = await supabase.from('rh_comissoes_fechamento').upsert([payload], { onConflict: 'mes,ano,tecnico_id' });
    if (error) { alert('Erro: ' + error.message); setAprovando(null); return; }
    const { data: newFech } = await supabase.from('rh_comissoes_fechamento').select('*').eq('mes', mes).eq('ano', ano);
    setFechamentos(newFech || []);
    setAprovando(null);
  };

  const jaAprovado = (tecId: string) => fechamentos.find((f) => f.tecnico_id === tecId && f.status === 'aprovado');

  // Documento detalhado em PDF (pedido do usuário em 05/10/2026), do que está calculado na tela
  const emitirDocumentoPdf = async () => {
    setEmitindo(true);
    try {
      const aprovados: Record<string, FechamentoComissao> = {};
      fechamentos.filter((f) => f.status === 'aprovado').forEach((f) => { aprovados[f.tecnico_id!] = f; });
      const modelo = montarModeloTecnicos({ ...rotuloCalculo, tecnicos: dados, grupos, semTecnico, aprovados, emitidoPor: currentUser?.nome });
      await emitirDocumento(modelo);
    } catch (e) { if (!tratarFalhaDeArquivoNovo(e)) alert('Não foi possível gerar o documento: ' + ((e as Error | undefined)?.message || e)); }
    setEmitindo(false);
  };

  // Etapa 12c4 (01/10/2026): o quadro vira cartão como os outros do RH (a classe de recolhido segue o estado, regra da Etapa 7.16) e as peças pintadas
  // à mão viram as do sistema. Só aparência: o cálculo, o período, os filtros, o "Aprovar" e a gravação são os de antes. O número, o selo de apoio / serralheria /
  // lote e o valor de cada linha continuam saindo do mesmo dado; as cores vêm das famílias (OP verde, OS azul, apoio âmbar, serralheria na cor da marca).
  return (
    <div className={'sec-card' + (collapsed ? ' sec-collapsed' : '')}>
      <div className="sec-hdr no-collapse" onClick={()=>setCollapsed(c=>!c)}>
        <span className="acn-cab-titulo"><Icone path={mdiCashMultiple} size={16} /> Comissões de Técnicos</span>
        <div className="acn-cab-filtros" onClick={e=>e.stopPropagation()}>
          <Chips ativo={abaComissao} onChange={id=>setAbaComissao(id as typeof abaComissao)} rotulo="Parte das comissões" itens={[
            { id:'calculo',   rotulo:'Cálculo' },
            { id:'relatorio', rotulo:'Histórico' },
          ]} />
          <Botao pequeno variante="discreto" icone={collapsed ? mdiChevronRight : mdiChevronDown} aria-label={collapsed ? 'Abrir' : 'Recolher'}
            onClick={e=>{e.stopPropagation();setCollapsed(c=>!c);}} />
        </div>
      </div>

      {!collapsed && abaComissao === 'calculo' && (
        <div className="sec-body">
          <div className="acn-com-barra">
            <Chips ativo={modoFatura} onChange={id=>setModoFatura(id as typeof modoFatura)} rotulo="Situação da nota fiscal" itens={[
              { id:'faturada',  rotulo:'Faturada',  icone:mdiCheckCircleOutline, titulo:'OPs/OSs com NF emitida dentro do período' },
              { id:'a_faturar', rotulo:'A Faturar', icone:mdiClockOutline,       titulo:'Produção concluída dentro do período, NF ainda não emitida' },
            ]} />
            <Chips ativo={modoPeriodo} onChange={id=>setModoPeriodo(id as typeof modoPeriodo)} rotulo="Tipo de período" itens={[
              { id:'mes',       rotulo:'Mês/Ano' },
              { id:'intervalo', rotulo:'Período (De/Até)' },
            ]} />
            {modoPeriodo === 'mes' ? (
              <>
                <select className="acn-input acn-select-mini" aria-label="Mês" value={mes} onChange={e=>setMes(Number(e.target.value))}>
                  {meses.map(m=><option key={m} value={m}>{mesNome(m)}</option>)}
                </select>
                <select className="acn-input acn-select-mini" aria-label="Ano" value={ano} onChange={e=>setAno(Number(e.target.value))}>
                  {anos.map(y=><option key={y} value={y}>{y}</option>)}
                </select>
              </>
            ) : (
              <>
                <input type="date" className="acn-input acn-select-mini" aria-label="Data inicial" value={dataDe} onChange={e=>setDataDe(e.target.value)} />
                <span className="acn-fraco">até</span>
                <input type="date" className="acn-input acn-select-mini" aria-label="Data final" value={dataAte} onChange={e=>setDataAte(e.target.value)} />
              </>
            )}
            <select className="acn-input acn-select-mini" aria-label="Origem" value={filtroOrigem} onChange={e=>setFiltroOrigem(e.target.value as typeof filtroOrigem)}>
              <option value="todos">Todas as origens</option>
              <option value="adaptacao">Só Adaptação (veículos)</option>
            </select>
            <Botao variante="primario" pequeno icone={mdiMagnify} onClick={calcular} disabled={loading}>
              {loading ? 'Calculando...' : 'Calcular'}
            </Botao>
            <Botao pequeno icone={mdiFilePdfBox} onClick={emitirDocumentoPdf} disabled={emitindo || loading || !rotuloCalculo || (dados.length === 0 && semTecnico.length === 0)}
              title="PDF com cada OP/OS, as datas, a base e a comissão de cada técnico do período calculado">
              {emitindo ? 'Gerando…' : 'Emitir documento (PDF)'}
            </Botao>
          </div>
          <div className="acn-ajuda acn-com-resumo">
            Período: {modoPeriodo==='mes' ? `${mesNome(mes)}/${ano}` : `${dataDe||'—'} até ${dataAte||'—'}`} ·{' '}
            {modoFatura==='faturada'
              ? 'OPs/OSs com NF emitida no período'
              : 'OPs/OSs concluídas no período, NF ainda não emitida'}
            {filtroOrigem==='adaptacao' && <> · só OPs (transformação veicular) + OS de manutenção veicular</>}
            {modoPeriodo==='intervalo' && <> · aprovação de fechamento fica disponível só no modo Mês/Ano</>}
            {modoFatura==='a_faturar' && <> · valores estimados — aprovação de fechamento fica disponível só em Faturada</>}
          </div>

          {grupos.length > 0 && (
            <div className="acn-com-pipeline">
              <div className="acn-quadro-titulo"><Icone path={mdiChartBoxOutline} size={14} /> Pipeline — OP/OS por Técnico, Dupla e Equipe</div>
              <div className="acn-pipeline">
                {grupos.map((g) => (
                  <div key={g.chave} className="acn-pipe-card">
                    <Selo familia={g.tipo==='equipe' ? 'marca' : g.tipo==='dupla' ? 'info' : 'neutro'} ponto={false}>
                      <Icone path={g.tipo==='equipe' ? mdiAccountGroupOutline : g.tipo==='dupla' ? mdiAccountMultipleOutline : mdiAccountOutline} size={13} />
                      {g.tipo==='equipe' ? 'Equipe' : g.tipo==='dupla' ? 'Dupla' : 'Individual'}
                    </Selo>
                    <div className="acn-pipe-nome">{g.label}</div>
                    <div className="acn-pipe-qtd">{g.qtdTotal} <span>OP/OS</span></div>
                    <div className="acn-pipe-apoio">
                      {g.qtdComApoio>0 && <span className="acn-txt-atencao">{g.qtdComApoio} c/ apoio</span>}
                      {g.qtdComApoio>0 && g.qtdSemApoio>0 && ' · '}
                      {g.qtdSemApoio>0 && <span>{g.qtdSemApoio} sem apoio</span>}
                    </div>
                    <div className="acn-txt-ok">{fmtMoeda(g.totalComissao)}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {semTecnico.length > 0 && (
            <Faixa tom="atencao">
              <strong>{semTecnico.length} OP/OS com faturamento no período SEM técnico apontado (não geram comissão de produção):</strong>{' '}
              {semTecnico.slice(0, 12).map((i) => i.numero).join(', ')}{semTecnico.length > 12 ? ` e mais ${semTecnico.length - 12}` : ''}.
              {' '}Aponte quem trabalhou em "Equipe" da OP/OS (Produção) e calcule de novo.
            </Faixa>
          )}

          {dados.length === 0 && !loading && (
            <div className="acn-empty">Clique em Calcular para carregar as comissões do período.</div>
          )}
          {dados.map(tec => {
            const aprov = jaAprovado(tec.tecnicoId);
            const allItems = [...tec.ops, ...tec.oss];
            return (
              <div key={tec.tecnicoId} className={'acn-com-tec' + (aprov ? ' aprovado' : '')}>
                {/* Cabeçalho técnico */}
                <div className="acn-com-cab">
                  <div className="acn-com-id">
                    <div className="acn-forte">{tec.tecnicoNome}</div>
                    <div className="acn-ajuda">
                      Incide em: <strong>{tec.incideEm}</strong> ·
                      Percentual: <strong className="acn-txt-info">{tec.percentual}%</strong> ·
                      {tec.ops.length > 0 && <> {tec.ops.length} OP</>}
                      {tec.oss.length > 0 && <> · {tec.oss.length} OS</>}
                    </div>
                  </div>
                  <div className="acn-com-valores">
                    <div>Base: <strong>{fmtMoeda(tec.totalBase)}</strong></div>
                    <div className={'acn-com-total' + (aprov ? ' ok' : '')}>
                      Comissão: {fmtMoeda(tec.totalComissao)}
                    </div>
                    {aprov && <div className="acn-aprovado"><Icone path={mdiCheckCircleOutline} size={13} /> Aprovado por {aprov.aprovado_por}</div>}
                  </div>
                  {podeAutorizar && !aprov && modoPeriodo === 'mes' && modoFatura === 'faturada' && (
                    <Botao variante="primario" pequeno icone={mdiCheck} onClick={()=>aprovar(tec)} disabled={aprovando===tec.tecnicoId}>
                      {aprovando===tec.tecnicoId ? '...' : 'Aprovar'}
                    </Botao>
                  )}
                </div>
                {/* Lista de itens */}
                <div className="acn-rolagem">
                  <table className="acn-tabela acn-compacta">
                    <thead><tr>
                      <th>Tipo</th>
                      <th>Nº</th>
                      <th>Cliente</th>
                      <th className="acn-dir">Valor Total</th>
                      <th className="acn-dir">Mão de Obra</th>
                      <th className="acn-dir">Base Cálculo</th>
                      <th className="acn-dir">Comissão</th>
                      <th className="acn-centro">{modoFatura==='faturada' ? 'Fat.' : 'Concl.'}</th>
                    </tr></thead>
                    <tbody>
                      {allItems.map((item, i: number) => {
                        const mdo = item.papel==='serralheria' ? item.valor_mao_de_obra_serralheria : item.valor_mao_de_obra;
                        return (
                          <tr key={i}>
                            <td>
                              <Selo familia={item.tipo==='OP' ? 'ok' : 'info'} ponto={false}>{item.tipo}</Selo>
                              {item.papel==='apoio' && <Selo familia="atencao" ponto={false}>APOIO</Selo>}
                              {item.papel==='serralheria' && <Selo familia="marca" ponto={false}>SERRALHERIA</Selo>}
                            </td>
                            <td className="acn-forte">
                              {item.numero||'—'}
                              {item.qtdVeiculosLote! > 1 && (
                                <Selo familia="neutro" ponto={false} title={`Lote de ${item.qtdVeiculosLote} veículos — valor unitário (total do lote ÷ ${item.qtdVeiculosLote})`}>
                                  lote/{item.qtdVeiculosLote}
                                </Selo>
                              )}
                            </td>
                            <td className="acn-texto-longo">{item.cliente||'—'}</td>
                            <td className="acn-dir acn-num">{item.valor_total != null ? fmtMoeda(item.valor_total) : '—'}</td>
                            <td className="acn-dir acn-num">{mdo != null ? fmtMoeda(mdo) : '—'}</td>
                            <td className="acn-dir acn-num acn-forte">{fmtMoeda(item.base)}</td>
                            <td className="acn-dir acn-num acn-txt-info">
                              {fmtMoeda(item.papel==='apoio' ? item.base * 0.001 : item.base * tec.percentual / 100)}
                            </td>
                            <td className="acn-centro acn-num">{fmtDt(item.data_faturamento)}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {!collapsed && abaComissao === 'relatorio' && <div className="sec-body"><HistoricoComissoes funcionarios={funcionarios} /></div>}
    </div>
  );
}

function HistoricoComissoes({ funcionarios }: { funcionarios?: unknown }) {
  const [collapsed, setCollapsed] = useState(false);
  const hoje = new Date();
  const [mes, setMes] = useState(hoje.getMonth()+1);
  const [ano, setAno] = useState(hoje.getFullYear());
  const [dados, setDados] = useState<FechamentoComissao[]>([]);
  const [loading, setLoading] = useState(false);
  // Etapa 7.26 (R20, 01/10/2026): a mensagem "Nenhum fechamento encontrado para o período." aparecia ao abrir, antes de a pessoa buscar. Agora só depois do Buscar; antes, a tela pede o período.
  // Trocar o mês ou o ano volta a "ainda não busquei" (a mensagem de uma busca vazia era do período ANTERIOR); a tabela de uma busca com resultado continua na tela, como sempre.
  const [buscou, setBuscou] = useState(false);
  const meses = [1,2,3,4,5,6,7,8,9,10,11,12];
  const anos = [hoje.getFullYear()-1, hoje.getFullYear(), hoje.getFullYear()+1];
  const fmtMoeda = (v: number | null | undefined) => v != null ? `R$ ${Number(v).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2})}` : '—';
  const fmtDt = (d: string | null | undefined) => d ? new Date(d).toLocaleDateString('pt-BR') : '—';

  const buscar = async () => {
    setLoading(true);
    const { data } = await supabase.from('rh_comissoes_fechamento').select('*').eq('mes', mes).eq('ano', ano).order('tecnico_nome');
    setDados(data || []);
    setBuscou(true);
    setLoading(false);
  };

  // Etapa 12c4 (01/10/2026): só aparência (o espaçamento de dentro vem do quadro que o contém). A busca e as colunas são as de antes.
  return (
    <div>
      <div className="acn-com-barra">
        <select className="acn-input acn-select-mini" aria-label="Mês" value={mes} onChange={e=>{ setMes(Number(e.target.value)); setBuscou(false); }}>
          {meses.map(m=><option key={m} value={m}>{mesNome(m)}</option>)}
        </select>
        <select className="acn-input acn-select-mini" aria-label="Ano" value={ano} onChange={e=>{ setAno(Number(e.target.value)); setBuscou(false); }}>
          {anos.map(y=><option key={y} value={y}>{y}</option>)}
        </select>
        <Botao pequeno icone={mdiMagnify} onClick={buscar} disabled={loading}>
          {loading ? 'Buscando...' : 'Buscar'}
        </Botao>
      </div>
      {dados.length === 0 && !loading && (buscou
        ? <div className="acn-empty">Nenhum fechamento encontrado para o período.</div>
        : <div className="acn-empty">Escolha o mês e o ano e clique em Buscar.</div>)}
      {dados.length > 0 && (
        <div className="acn-rolagem">
          <table className="acn-tabela">
            <thead><tr>
              <th>Técnico</th>
              <th className="acn-centro">Incide em</th>
              <th className="acn-centro">%</th>
              <th className="acn-dir">OPs</th>
              <th className="acn-dir">OSs</th>
              <th className="acn-dir">Base</th>
              <th className="acn-dir">Comissão</th>
              <th className="acn-centro">Status</th>
              <th>Aprovado por</th>
              <th>Data</th>
            </tr></thead>
            <tbody>
              {dados.map((d) => (
                <tr key={d.id}>
                  <td className="acn-forte">{d.tecnico_nome}</td>
                  <td className="acn-centro">{d.incide_em}</td>
                  <td className="acn-centro acn-num">{d.percentual}%</td>
                  <td className="acn-dir acn-num">{d.qtd_ops}</td>
                  <td className="acn-dir acn-num">{d.qtd_oss}</td>
                  <td className="acn-dir acn-num">{fmtMoeda(d.total_base)}</td>
                  <td className="acn-dir acn-num acn-txt-ok">{fmtMoeda(d.total_comissao)}</td>
                  <td className="acn-centro">
                    <Selo familia={d.status==='aprovado' ? 'ok' : 'atencao'} ponto={false}>{d.status==='aprovado' ? 'Aprovado' : 'Pendente'}</Selo>
                  </td>
                  <td>{d.aprovado_por||'—'}</td>
                  <td className="acn-num">{fmtDt(d.aprovado_em)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// ACESSO RESTRITO — só "💰 Comissões de Técnicos", sem o resto do RH.
// Usado quando o usuário tem permissoes_rh.includes('comissoes_tecnicos') mas
// não a aba "rh" inteira liberada (ver isVisible/SIDEBAR_GROUPS em
// DashboardTab.tsx e a seção "RH — Acesso Restrito" em AdminTab.tsx).
// ─────────────────────────────────────────────────────────────────────────────
export function ComissoesTecnicosStandalone({ currentUser }: { currentUser: UsuarioLogado }) {
  const [funcionarios, setFuncionarios] = useState<Funcionario[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.from('rh_funcionarios').select('*').or('ativo.eq.true,status_presenca.eq.Desligado').order('nome')
      .then(({ data }) => { setFuncionarios(data || []); setLoading(false); });
  }, []);

  if (loading) return <div className="acn-empty">Carregando...</div>;
  return <ComissoesRH funcionarios={funcionarios} currentUser={currentUser} />;
}

// ─────────────────────────────────────────────────────────────────────────────
// VISÃO GERAL (20/11/2026, pedido do usuário): a primeira aba do RH. Responde, de relance, "quem está onde hoje", "o ponto de hoje está em dia?",
// "quem faz aniversário" e "que cadastro está incompleto". Só mostra o que o RH já tem: nada aqui é dado novo, e cada cartão leva à aba que trata o assunto.
// ─────────────────────────────────────────────────────────────────────────────
/** O que falta na ficha de quem está ativo (o ponto precisa do CPF; o RH precisa do resto). Só campos que o RH já preenche na ficha. */
function faltasDoCadastro(f: Funcionario): string[] {
  const falta: string[] = [];
  if (!cpfValido(f.cpf)) falta.push('CPF');
  if (!f.data_nascimento) falta.push('Nascimento');
  if (!f.data_admissao) falta.push('Admissão');
  if (!String(f.email || '').trim()) falta.push('E-mail');
  if (!departamentosTexto(f)) falta.push('Departamento');
  if (!String(f.cargo || '').trim()) falta.push('Cargo');
  return falta;
}

function PontoDeHojeNaVisaoGeral({ funcionarios, onIrPara }: { funcionarios: Funcionario[]; onIrPara: (aba: string) => void }) {
  const hoje = hojeISO();
  const devem = funcionarios.filter(deveBaterPonto);
  const [e, setE] = useState<{ carregando: boolean; erro: string; linhas: Awaited<ReturnType<typeof lerDiaDeTodos>>['dados'] }>({ carregando: true, erro: '', linhas: [] });
  useEffect(() => {
    let vivo = true;
    lerDiaDeTodos(hoje).then(r => { if (vivo) setE({ carregando: false, erro: r.erro || '', linhas: r.dados }); });
    return () => { vivo = false; };
  }, [hoje]);
  const agoraMin = useMinutoAgora();   // 30/11/2026: cada pessoa vale pelo SEU horário (quem entra à tarde não é "ainda não bateu" de manhã)
  const sit = (p: Funcionario) => { const l = e.linhas.find((x) => x.rh_id === p.id); return l ? situacaoDoDia(l.valores, hoje, hoje, { horario: horarioDaPessoa(p), agoraMin }).id : 'sem_dados'; };
  const conta = (ids: string[]) => devem.filter((p) => ids.includes(sit(p))).length;
  return (
    <div className="sec-card acn-rh-cartao">
      <div className="acn-rh-cartao-cab">
        <strong>Ponto de hoje</strong>
        <Botao pequeno variante="discreto" onClick={() => onIrPara('ponto')}>Abrir o Relógio Ponto</Botao>
      </div>
      {!devem.length ? <p className="acn-rh-vazio">Nenhum CLT da Detech ativo no cadastro.</p>
        : e.carregando ? <p className="acn-rh-vazio">Carregando…</p>
        : e.erro ? <Faixa tom="erro">Não foi possível ler o ponto de hoje: {e.erro}</Faixa>
        : (
          <Indicadores compacto itens={[
            { l: 'Trabalhando', v: conta(['trabalhando']), tom: 'info' },
            { l: 'Já saíram', v: conta(['saiu', 'completo']), tom: 'ok' },
            { l: 'Ainda não bateram', v: conta(['ainda_nao_bateu']), tom: conta(['ainda_nao_bateu']) ? 'atencao' : undefined },
            { l: 'Ainda não é a hora', v: conta(['antes_do_horario']) },
            { l: 'Outros', v: devem.length - conta(['trabalhando', 'saiu', 'completo', 'ainda_nao_bateu', 'antes_do_horario']) },
          ]} />
        )}
    </div>
  );
}

function VisaoGeralRH({ resumo, funcionarios, incompletos, onAbrirFicha, onIrPara }: { resumo: { ativos: number; viagem: number; folga: number; ferias: number; afastados: number }; funcionarios: Funcionario[]; incompletos: { f: Funcionario; falta: string[] }[]; onAbrirFicha: (f: Funcionario) => void; onIrPara: (aba: string) => void }) {
  const hoje = hojeISO();
  const mes = hoje.slice(5, 7);
  const aniversariantes = funcionarios.filter((f) => String(f.data_nascimento || '').slice(5, 7) === mes)
    .map((f) => ({ f, dia: Number(String(f.data_nascimento).slice(8, 10)) })).sort((a, b) => a.dia - b.dia || String(a.f.nome).localeCompare(String(b.f.nome), 'pt-BR'));
  const diaHoje = Number(hoje.slice(8, 10));
  return (
    <>
      <Indicadores itens={[
        { l: 'Ativos',     v: resumo.ativos,    tom: 'ok' },
        { l: 'Viagem',     v: resumo.viagem,    tom: 'info' },
        { l: 'Folga',      v: resumo.folga,     tom: 'info' },
        { l: 'Férias',     v: resumo.ferias,    tom: 'marca' },
        { l: 'Afastados',  v: resumo.afastados, tom: 'erro' },
        { l: 'Cadastros incompletos', v: incompletos.length, tom: incompletos.length ? 'atencao' : 'ok' },
      ]} />
      <div className="acn-rh-grade2">
        <PontoDeHojeNaVisaoGeral funcionarios={funcionarios} onIrPara={onIrPara} />
        <div className="sec-card acn-rh-cartao">
          <div className="acn-rh-cartao-cab">
            <strong>Aniversariantes do mês</strong>
            <Botao pequeno variante="discreto" onClick={() => onIrPara('relatorios')}>Relatórios</Botao>
          </div>
          {!aniversariantes.length ? <p className="acn-rh-vazio">Ninguém com a data de nascimento neste mês no cadastro.</p> : (
            <ul className="acn-rh-lista">
              {aniversariantes.map(({ f, dia }) => (
                <li key={f.id} className={dia < diaHoje ? 'passou' : ''}>
                  <span>{f.nome}</span>
                  <span>{dia === diaHoje ? <Selo familia="marca">hoje</Selo> : `dia ${dia}`}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
      <div className="sec-card acn-rh-cartao">
        <div className="acn-rh-cartao-cab"><strong>Cadastros a completar</strong><span className="acn-rh-vazio">CPF, nascimento, admissão, e-mail, departamento e cargo</span></div>
        {!incompletos.length ? <Faixa tom="ok">Todas as fichas ativas estão completas.</Faixa> : (
          <div className="acn-rolagem">
            <table className="acn-tabela acn-compacta">
              <thead><tr><th>Pessoa</th><th>O que falta</th><th></th></tr></thead>
              <tbody>
                {incompletos.map(({ f, falta }) => (
                  <tr key={f.id}>
                    <td>{f.nome}</td>
                    <td className="acn-rh-selos">{falta.map((x) => <Selo key={x} familia={x === 'CPF' ? 'erro' : 'atencao'} ponto={false}>{x}</Selo>)}</td>
                    <td><Botao pequeno onClick={() => onAbrirFicha(f)}>Abrir ficha</Botao></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// COMPONENTE PRINCIPAL
// ─────────────────────────────────────────────────────────────────────────────
export default function RHTab({ currentUser }: { currentUser: UsuarioLogado }) {
  const [funcionarios, setFuncionarios]   = useState<Funcionario[]>([]);
  const [desligados, setDesligados]       = useState<Funcionario[]>([]);
  const [modalDesligar, setModalDesligar] = useState<{ func: Funcionario; corrigindo: boolean } | null>(null);
  const [lancamentos, setLancamentos]     = useState<Lancamento[]>([]);
  const [autorizacoes, setAutorizacoes]   = useState<Autorizacao[]>([]);
  const [loading, setLoading]             = useState(true);
  const [departamentos, setDepartamentos] = useState<DepartamentoRH[]>([]);
  const [erroDeptos, setErroDeptos]       = useState('');
  const [modalDeptos, setModalDeptos]     = useState(false);
  const [cargos, setCargos]               = useState<CargoRH[]>([]);
  const [erroCargos, setErroCargos]       = useState('');
  const [modalCargos, setModalCargos]     = useState(false);

  const [modalFunc, setModalFunc]         = useState<'new' | Funcionario | null>(null);
  const [modalLanc, setModalLanc]         = useState(false);
  const [modalAut, setModalAut]           = useState(false);
  // 20/11/2026: o RH é um sistema de abas. Quem chega pelo botão da tela Ponto (window.__acnDeepLink.rhAba) cai direto na aba pedida.
  // 25/11/2026: o aviso de ponto do Calendário leva direto à parte "A tratar" do Relógio Ponto (`pontoVisao`); lido ANTES do rhAba, que limpa o pedido
  const [visaoDoPonto] = useState(() => String(window.__acnDeepLink?.pontoVisao || ''));
  // 26/11/2026 (Fase 4 do plano de endereços): a aba tem endereço (#/rh/ponto…); Visão geral é a padrão. O recado rhAba é só a aba de partida: se o endereço já traz uma aba, é ele que vale
  // (o recado é lido e apagado do mesmo jeito).
  const [aba, setAba] = useAbaNoEndereco({ tela: 'rh', inicial: () => {
    const pedida = window.__acnDeepLink?.rhAba;
    if (pedida) { window.__acnDeepLink = null; return ['geral','colaboradores','ponto','comissoes','relatorios','autorizacoes'].includes(pedida) ? pedida : 'geral'; }
    return 'geral';
  } });

  const isAdmin = true; // acesso já controlado pelo dashboard (abas_permitidas)
  const podeAutorizar = currentUser?.perfil === 'Admin' || currentUser?.pode_autorizar_rh === true;

  const fetch = useCallback(async (silent=false) => {
    if (!silent) setLoading(true);
    const [fRes, lRes, aRes, dRes, depRes, carRes] = await Promise.all([
      supabase.from('rh_funcionarios').select('*').eq('ativo', true).order('nome'),
      supabase.from('rh_lancamentos').select('*').order('data', { ascending: false }),
      supabase.from('rh_autorizacoes').select('*').order('data', { ascending: false }),
      supabase.from('rh_funcionarios').select('*').eq('status_presenca', 'Desligado')
        .order('data_desligamento', { ascending: false, nullsFirst: false }).order('nome'),
      lerDepartamentos(),
      lerCargos(),
    ]);
    // 14/10/2026: cada pessoa recebe os departamentos dela; se a leitura dos departamentos falhar, a lista de pessoas continua e a ficha avisa
    // 16/11/2026: o mesmo com os cargos
    setDepartamentos(depRes.departamentos); setErroDeptos(depRes.erro || '');
    setCargos(carRes.cargos); setErroCargos(carRes.erro || '');
    const comVinculos = (lista: LinhaFuncionario[]) => anexarCargos(anexarDepartamentos(lista, depRes.departamentos, depRes.vinculos), carRes.cargos, carRes.vinculos);
    setFuncionarios(comVinculos(fRes.data || []));
    setDesligados(comVinculos(dRes.data || []));
    setLancamentos(lRes.data || []);
    setAutorizacoes(aRes.data || []);
    if (!silent) setLoading(false);
  }, []);

  useEffect(() => { fetch(); const t = intervaloVisivel(()=>fetch(true), 60000); return () => clearInterval(t); }, [fetch]);

  // Horas, autorizações e comissões antigas apontam para gente que já saiu: para mostrar o nome (e o percentual)
  // delas, essas telas recebem os desligados junto. As listas de trabalho usam só `funcionarios` (ativo).
  const comDesligados = [...funcionarios, ...desligados];
  const reativar = async (f: Funcionario) => {
    if (!await confirmar(`Reativar "${f.nome}"?\n\nEla volta para as listas de trabalho com o status Ativo.`)) return;
    const novo = { status_presenca: 'Ativo', ativo: true, data_desligamento: null as string | null, motivo_desligamento: null as string | null };
    const { error } = await supabase.from('rh_funcionarios').update(novo).eq('id', f.id);
    if (error) { alert('Não foi possível reativar: ' + error.message); return; }
    logChange({ module: 'rh', entityType: 'rh_funcionarios', entityId: f.id, changeType: 'UPDATE',
      oldRow: f, newRow: { ...f, ...novo }, user: currentUser });
    fetch();
  };

  const resumo = {
    ativos:    funcionarios.filter(f=>f.status_presenca==='Ativo').length,
    viagem:    funcionarios.filter(f=>f.status_presenca==='Em Viagem').length,
    folga:     funcionarios.filter(f=>f.status_presenca==='Folga').length,
    ferias:    funcionarios.filter(f=>f.status_presenca==='Férias').length,
    afastados: funcionarios.filter(f=>f.status_presenca==='Afastado').length,
  };
  const incompletos = funcionarios.map(f => ({ f, falta: faltasDoCadastro(f) })).filter(x => x.falta.length > 0);
  const abrirFicha = (f: Funcionario) => setModalFunc(f);

  // 20/11/2026 (pedido do usuário): o RH vira um sistema de ABAS, como o Comercial, em vez de uma coluna única com 12 quadros.
  const itensAbas = [
    { id: 'geral', rotulo: 'Visão geral', contagem: incompletos.length || null, titulo: 'Quem está onde hoje, o ponto de hoje, aniversariantes e cadastros a completar' },
    { id: 'colaboradores', rotulo: 'Colaboradores', contagem: funcionarios.length, titulo: 'Fichas, situação de presença, departamentos, cargos e desligados' },
    { id: 'ponto', rotulo: 'Relógio Ponto', titulo: 'O ponto da Secullum, o que tratar, horas extras, horas lançadas e vínculos' },
    { id: 'comissoes', rotulo: 'Comissões', titulo: 'Comissão dos técnicos e o histórico dos fechamentos' },
    { id: 'relatorios', rotulo: 'Relatórios', titulo: 'Relatórios de horas, uniformes e os que você monta' },
    { id: 'autorizacoes', rotulo: 'Autorizações', titulo: 'Autorizações de saída e outras, para imprimir' },
  ];

  return (
    <div>
      <Abas itens={itensAbas} ativa={aba} onChange={setAba} />
      <div className="acn-rh-aba">
      {loading ? (
        <div className="acn-empty">Carregando...</div>
      ) : aba === 'geral' ? (
        <VisaoGeralRH resumo={resumo} funcionarios={funcionarios} incompletos={incompletos} onAbrirFicha={abrirFicha} onIrPara={setAba} />
      ) : aba === 'colaboradores' ? (
        <>
          <div className="acn-rh-acoes acn-rh-acoes-aba">
            <Botao variante="primario" icone={mdiPlus} onClick={()=>setModalFunc('new')}>Colaborador</Botao>
            <Botao icone={mdiAccountGroupOutline} onClick={()=>setModalDeptos(true)}>Departamentos</Botao>
            <Botao icone={mdiAccountWrenchOutline} onClick={()=>setModalCargos(true)}>Cargos</Botao>
          </div>
          <PainelStatus
            funcionarios={funcionarios}
            onRefresh={fetch}
            onEdit={(f)=>setModalFunc(f)}
            onDesligar={(f)=>setModalDesligar({ func: f, corrigindo: false })}
            currentUser={currentUser}
            onDelete={async (f)=>{
              if (!await confirmar(`Excluir o funcionário "${f.nome}"?\n\nEsta ação irá desativá-lo do sistema.`)) return;
              const { data: gravadas, error } = await supabase.from('rh_funcionarios').update({ ativo: false }).eq('id', f.id).select('id');
              if (error || !gravadas?.length) { alert('Não foi possível desativar ' + f.nome + ': ' + (error?.message || 'nada foi gravado') + '.'); return; }
              logChange({ module: 'rh', entityType: 'rh_funcionarios', entityId: f.id, changeType: 'DELETE', oldRow: f, user: currentUser });
              fetch();
            }}
          />
          <PainelDesligados desligados={desligados}
            onCorrigir={(f)=>setModalDesligar({ func: f, corrigindo: true })}
            onReativar={reativar} />
        </>
      ) : aba === 'ponto' ? (
        <RelogioPonto
          visaoInicial={visaoDoPonto}
          funcionarios={funcionarios}
          desligados={desligados}
          currentUser={currentUser}
          onAbrirFicha={abrirFicha}
          onMudou={()=>fetch(true)}
          onLancarHoras={()=>setModalLanc(true)}
          horasLancadas={(
            <>
              <KpiRH funcionarios={comDesligados} lancamentos={lancamentos} />
              <BancoHoras funcionarios={comDesligados} lancamentos={lancamentos} currentUser={currentUser} onRefresh={fetch} />
            </>
          )}
        />
      ) : aba === 'comissoes' ? (
        <>
          <ComissoesRH funcionarios={comDesligados} currentUser={currentUser} />
          <RelatorioTecnicos funcionarios={funcionarios} />
        </>
      ) : aba === 'relatorios' ? (
        <>
          <RelatoriosRH funcionarios={funcionarios} lancamentos={lancamentos} />
          <RelatorioUniformes funcionarios={funcionarios} />
          {/* 05/11/2026 (pedido do usuário): relatórios que a pessoa monta — aniversários, admissões, funções — com filtros, colunas, grupos, impressão e planilha */}
          <RelatorioPersonalizadoRH funcionarios={funcionarios} desligados={desligados} departamentos={departamentos} />
        </>
      ) : (
        <>
          {podeAutorizar && (
            <div className="acn-rh-acoes acn-rh-acoes-aba">
              <Botao variante="primario" icone={mdiPrinterOutline} onClick={()=>setModalAut(true)}>Nova autorização</Botao>
            </div>
          )}
          <ListaAutorizacoes
            funcionarios={comDesligados}
            autorizacoes={autorizacoes}
            onImprimir={(a, f) => imprimirAutorizacao(a, f)}
          />
        </>
      )}
      </div>

      {/* Modais */}
      {modalFunc && (
        <ModalFuncionario
          func={modalFunc === 'new' ? null : modalFunc}
          onClose={()=>setModalFunc(null)}
          onSaved={fetch}
          currentUser={currentUser}
          departamentos={departamentos}
          erroDepartamentos={erroDeptos}
          cargos={cargos}
          erroCargos={erroCargos}
        />
      )}
      {modalCargos && (
        <ModalCargos cargos={cargos} erroCargos={erroCargos} funcionarios={comDesligados} currentUser={currentUser}
          onClose={()=>setModalCargos(false)} onMudou={()=>fetch(true)} />
      )}
      {modalDeptos && (
        <ModalDepartamentos departamentos={departamentos} funcionarios={comDesligados} currentUser={currentUser}
          onClose={()=>setModalDeptos(false)} onMudou={()=>fetch(true)} />
      )}
      {modalLanc && (
        <ModalLancamento
          funcionarios={funcionarios}
          lancEdit={null}
          onClose={()=>setModalLanc(false)}
          onSaved={fetch}
        />
      )}
      {modalAut && (
        <ModalAutorizacao
          funcionarios={funcionarios}
          onClose={()=>setModalAut(false)}
          onSaved={fetch}
        />
      )}
      {modalDesligar && (
        <ModalDesligar
          func={modalDesligar.func}
          corrigindo={modalDesligar.corrigindo}
          onClose={()=>setModalDesligar(null)}
          onSalvo={()=>{ setModalDesligar(null); fetch(); }}
          currentUser={currentUser}
        />
      )}
    </div>
  );
}
