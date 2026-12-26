// Constantes, regras e peças pequenas que a tela de Licitações e a janela da licitação dividem.
// L0b (30/11/2026, PLANO_LICITACOES_CONTRATOS.md): saíram do LicitacoesTab.tsx, sem mudar nada do que fazem, para a janela poder morar em arquivo próprio
// (a tela e a aba nova de Contratos e Atas importam daqui, nunca uma da outra).
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { bancoLicitacoes as supabase } from './banco';
import { registrarFalhaDeEnvio } from './ErroDeArquivo';
import { contentTypeUpload } from './FormatosArquivo';
import { enviarArquivoPrivado } from './ArquivoPrivado'; // 26/11/2026 (plano do bucket privado, B4)
import { Botao, Selo, diaISO, type Familia } from './Interface';
import Icone from './Icone';
import { mdiTrashCanOutline, mdiUndoVariant } from '@mdi/js';
import type { Livre } from './LivreTipos';

// ─────────────────────────────────────────────────────────────────────────────
// CONSTANTES
// ─────────────────────────────────────────────────────────────────────────────
export const STATUS_LIST = ['Aberta','Em Andamento','Vencida','Finalizada','Perdida','Descartada','Suspenso'];

// (as cores de cada status agora vêm da família de cor do guia — ver FAMILIA_STATUS_LICIT; a tabela de hexadecimais saiu na 12e33)
// Marcadores. Os 3 primeiros sao situacoes juridicas (ja existiam); os de
// baixo sao situacoes operacionais que as pessoas vinham escrevendo NO NOME
// do processo ("CADASTRADO - PE 55/2026...", "PEGAR ATA - ...") por falta
// de campo. Escrever no nome quebra busca e relatorio, entao viraram
// marcador de verdade.
export const MARCADORES = ['Em Recurso','Em Defesa','Impugnado','Cadastrado','Pendente','Pegar ATA','Esclarecimento','Arrematado','Perdida'];

// Marcadores da disputa em andamento: não mudam o status da licitação. "Perdida" aqui
// é estar perdendo no lance com a disputa ainda aberta (o status Perdida é o resultado).
export const FAMILIA_MARCADOR: Record<string, Familia> = { Esclarecimento: 'info', Arrematado: 'ok', Perdida: 'atencao' };

// Termômetro da proposta — mesmas faixas e cores do Comercial/CRM
export const TEMPERATURAS = [
  { v: 'frio',   label: 'Frio',   emoji: '🧊' },
  { v: 'morno',  label: 'Morno',  emoji: '🌤️' },
  { v: 'quente', label: 'Quente', emoji: '🔥' },
] as const;

export const infoTemp = (t: string) => TEMPERATURAS.find(x => x.v === t);

export const AJUDA_MARCADOR: Record<string, string> = {
  Esclarecimento: 'Em fase de esclarecimento',
  Arrematado: 'Arrematamos o lance; a disputa segue (habilitação/homologação)',
  Perdida: 'Perdendo no lance, disputa ainda em andamento (não é o status Perdida)',
};

// prefixos legados detectados nos nomes, usados pra sugerir a limpeza
const PREFIXOS_LEGADOS: Record<string,string> = {
  'CADASTRADO': 'Cadastrado', 'PENDENTE': 'Pendente', 'PEGAR ATA': 'Pegar ATA',
};

const PRIORIDADES = ['Alta','Média','Baixa'];

export const FATURAMENTO_OPTIONS = ['ACN','Detech','ACN e Detech'];

export const TIPO_CONTATO_OPCOES = ['Pregoeiro','Secretário','Supervisor','Diretor','Comprador','Outro'];

const MESES_NOMES = ['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];

const fmtDataCurta = (d: Date) => d.toLocaleDateString('pt-BR', { day:'2-digit', month:'2-digit' });

// L0b (30/11/2026, parecer de front-end do PLANO_LICITACOES_CONTRATOS.md): o banco responde "ok, 0 linhas" a um UPDATE negado ou de um registro que sumiu,
// e a tela mostrava "salvo". A gravação passa a pedir a linha de volta (`.select('id')`) e só vale se ela veio. Devolve o texto do erro, ou '' quando gravou.
export const erroDaGravacao = (r: { error: Livre | null; data?: unknown }): string =>
  r.error ? (r.error.message || 'erro do banco')
    : (!r.data || (Array.isArray(r.data) && r.data.length === 0)) ? 'o banco não gravou nada (sem permissão, ou o registro não existe mais)' : '';

// ─────────────────────────────────────────────────────────────────────────────
// UNDO (Ctrl+Z) DE EXCLUSÕES — reaproveita a tabela `lixeira` já usada pelo
// painel Admin → "♻️ Lixeira (24h)" e por excluirLicitacao. Cada exclusão
// dentro de Licitações grava o registro completo na lixeira ANTES de
// deletar (mesmo padrão de excluirLicitacao), e dispara este evento — um
// toast global escuta e oferece "Ctrl+Z" por alguns segundos pra restaurar.
// ─────────────────────────────────────────────────────────────────────────────
// Etapa 7.61 (07/10/2026): antes cada exclusão apagava o registro e DEPOIS tentava guardar a cópia, ignorando os dois erros —
// se a cópia falhasse, o registro sumia sem volta; se a exclusão falhasse, o aviso de "excluído" aparecia mesmo assim.
// Agora: lê o registro INTEIRO (a lista da licitação não traz as Áreas Livres, e a cópia saía sem elas), guarda a cópia, só então apaga,
// e se apagar falhar a cópia é descartada. Devolve true só quando excluiu de verdade.
export async function excluirComUndo(tabela: string, id: string, deletadoPor: string, rotulo: string | ((reg: Livre) => string)): Promise<boolean> {
  const { data: reg, error: erroLeitura } = await (supabase as Livre).from(tabela).select('*').eq('id', id).maybeSingle();
  if (erroLeitura || !reg) { alert('Não foi possível ler o registro antes de excluir (' + (erroLeitura?.message || 'não encontrado') + '). Nada foi excluído.'); return false; }
  const { data: lix, error: erroLixeira } = await supabase.from('lixeira').insert([{
    tabela, registro_id: reg.id, dados: reg, deletado_por: deletadoPor,
  }]).select('id').single();
  if (erroLixeira || !lix?.id) { alert('Não foi possível guardar a cópia de segurança (' + (erroLixeira?.message || 'sem resposta') + '). Nada foi excluído.'); return false; }
  const { data: apagados, error: erroExclusao } = await (supabase as Livre).from(tabela).delete().eq('id', id).select('id');
  if (erroExclusao || !apagados?.length) {
    await supabase.from('lixeira').delete().eq('id', lix.id);   // o registro continua aí: a cópia não vale
    alert('Não foi possível excluir (' + (erroExclusao?.message || 'o banco não apagou nada') + ').');
    return false;
  }
  window.dispatchEvent(new CustomEvent('acn:undo-disponivel', { detail: { lixeiraId: lix.id, label: typeof rotulo === 'function' ? rotulo(reg) : rotulo } }));
  return true;
}

export function UndoToast({ onRestaurado }: { onRestaurado?: () => void }) {
  const [pendente, setPendente] = useState<{ lixeiraId: string; label: string } | null>(null);
  const timerRef = useRef<number>(null);

  useEffect(() => {
    const onDisponivel = (e: Livre) => {
      setPendente(e.detail);
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => setPendente(null), 10000);
    };
    window.addEventListener('acn:undo-disponivel', onDisponivel);
    return () => { window.removeEventListener('acn:undo-disponivel', onDisponivel); if (timerRef.current) clearTimeout(timerRef.current); };
  }, []);

  const desfazer = useCallback(async () => {
    if (!pendente) return;
    const { data: item } = await supabase.from('lixeira').select('*').eq('id', pendente.lixeiraId).maybeSingle();
    if (!item || item.restaurado) { setPendente(null); return; }
    const { error } = await (supabase as Livre).from(item.tabela).insert([item.dados]);
    if (error) { alert('Não foi possível desfazer: ' + error.message); return; }
    await supabase.from('lixeira').update({ restaurado: true, restaurado_em: new Date().toISOString() }).eq('id', item.id);
    setPendente(null);
    if (timerRef.current) clearTimeout(timerRef.current);
    onRestaurado?.();
    // Avisa quem mais mantém uma lista dessa tabela em memória (ex: contatos
    // e docs dentro do modal aberto) a recarregar — o registro voltou ao
    // banco, mas o estado local de cada lista só sabe disso ouvindo aqui.
    window.dispatchEvent(new CustomEvent('acn:undo-restaurado', { detail: { tabela: item.tabela } }));
  }, [pendente, onRestaurado]);

  useEffect(() => {
    if (!pendente) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); desfazer(); }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [pendente, desfazer]);

  if (!pendente) return null;
  return (
    <div className="acn-lic-undo" role="status">
      <span className="acn-lic-undo-txt"><Icone path={mdiTrashCanOutline} size={16} />{pendente.label} excluído(a).</span>
      <Botao pequeno icone={mdiUndoVariant} onClick={desfazer}>Desfazer (Ctrl+Z)</Botao>
    </div>
  );
}

// Agrupamento por período — calcula, a partir de data_disputa, a chave (pra
// ordenar cronologicamente) e o rótulo (pra mostrar no cabeçalho da seção)
// do bloco de semana/mês/bimestre/trimestre/semestre a que a data pertence.
export function bucketPeriodo(dataStr: string, gran: string) {
  // data_disputa é timestamptz — supabase-js retorna ISO completo
  // ("2026-05-20T10:45:00+00:00"), não "YYYY-MM-DD" puro. .slice(0,10)
  // extrai só a data antes de montar meio-dia local (mesmo bug/fix já
  // recorrente neste projeto com outras colunas timestamptz).
  const d = new Date(dataStr.slice(0, 10) + 'T12:00:00');
  const ano = d.getFullYear();
  const mes = d.getMonth(); // 0-11
  if (gran === 'semana') {
    const dow = d.getDay() || 7; // 1=seg..7=dom
    const seg = new Date(d); seg.setDate(d.getDate() - dow + 1);
    const dom = new Date(seg); dom.setDate(seg.getDate() + 6);
    return { key: diaISO(seg), label: `Semana de ${fmtDataCurta(seg)} a ${fmtDataCurta(dom)}` };
  }
  if (gran === 'mes') {
    return { key: `${ano}-${String(mes + 1).padStart(2, '0')}`, label: `${MESES_NOMES[mes]}/${ano}` };
  }
  if (gran === 'bimestre') {
    const bi = Math.floor(mes / 2);
    return { key: `${ano}-B${bi + 1}`, label: `${MESES_NOMES[bi * 2].slice(0, 3)}-${MESES_NOMES[bi * 2 + 1].slice(0, 3)}/${ano}` };
  }
  if (gran === 'trimestre') {
    const tri = Math.floor(mes / 3);
    return { key: `${ano}-Q${tri + 1}`, label: `${tri + 1}º Trimestre/${ano}` };
  }
  if (gran === 'semestre') {
    const sem = mes < 6 ? 1 : 2;
    return { key: `${ano}-S${sem}`, label: `${sem}º Semestre/${ano}` };
  }
  return { key: '', label: '' };
}

export const SORT_OPTIONS = [
  { value:'ultimas_alteracoes',          label:'🔔 Últimas Alterações' },
  { value:'data_disputa',                label:'Data de Disputa' },
  { value:'data_limite_proposta',        label:'Limite de Proposta' },
  { value:'orgao',                       label:'Órgão' },
  { value:'status',                      label:'Status' },
  { value:'disputa_recente',             label:'Mais Recentes (disputa)' },
];

export const TABS_DIREITO = [
  { key:'formacao_precos', label:'💲 Formação de Preços' },
  { key:'processo',     label:'📂 Arquivos de Licitação' },
  { key:'docs_enviados',label:'📤 Documentos Enviados ao Órgão' },
  { key:'contratos',    label:'📋 Fase de Contrato' },
  { key:'atestado',     label:'🏅 Atestados' },
];

// Sub-quadros dentro de "Arquivos de Licitação" — cada um é uma categoria
// própria de licitacao_documentos, com upload/lista/Área Livre independentes
// (mesmo padrão do bloco genérico "DEMAIS ABAS", só que fixo por quadro em
// vez de seguir a aba selecionada). Migração de dados reais já feita: os
// documentos antigos de "impugnacoes" (só a licitação PE 90011.2026 restava
// viva) foram reclassificados por nome de arquivo, e os de "custos" viraram
// edital_anexos.
export const SUBQUADROS_ARQUIVOS: { categoria: string; label: string }[][] = [
  // Cotações de Fornecedores foram para o rodapé da aba Formação de Preços; o lugar virou Erratas
  [{ categoria:'edital_anexos', label:'📄 Edital / Anexos' }, { categoria:'erratas', label:'📝 Erratas' }],
  [{ categoria:'impugnacao', label:'⚠️ Impugnações' }, { categoria:'impugnacao_decisao', label:'⚖️ Decisão' }],
  [{ categoria:'esclarecimento', label:'❓ Esclarecimento' }, { categoria:'esclarecimento_resposta', label:'💬 Respostas' }],
  [{ categoria:'recurso', label:'📮 Recursos' }, { categoria:'recurso_defesa', label:'🛡️ Defesa' }, { categoria:'recurso_decisao', label:'⚖️ Decisão' }],
];

// Abas cujas alterações (novo documento/anexo) ficam destacadas na barra de
// abas até o usuário clicar nela.
export const TABS_DESTACAVEIS = ['processo','docs_enviados','contratos','atestado'];

export const LICIT_VAZIO = {
  numero:'', nome_projeto:'', objeto_principal:'', orgao:'',
  classificacao:'Direta', prioridade:'Média',
  faturamento_empresa:'ACN', operador:'', valor_estimado:'',
  data_limite_esclarecimentos:'', data_limite_proposta:'',
  data_disputa:'',
  data_limite_analise_tecnica:'',
  analista_nome:'', analista_email:'',
  coordenador_nome:'', coordenador_email:'',
  // Novos campos (substituem Objeto Principal/Prioridade no formulário —
  // as colunas antigas continuam existindo no banco por compatibilidade
  // com registros já cadastrados, só pararam de aparecer aqui).
  tipo_objeto:'', julgamento:[] as string[], forma_disputa:'',
};

export const JULGAMENTO_OPCOES = ['Item','Lote','Global','Grupo'];

export const FORMA_DISPUTA_OPCOES = ['Aberto e Fechado','Aberto','Randômico'];

// ─────────────────────────────────────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────────────────────────────────────
// Ano fora de faixa quase sempre e digito a mais (ja houve prazo gravado no
// ano 62026, que virava "Invalid Date" na tela). Barra na hora de salvar.
export const ANO_MIN = 2020, ANO_MAX = 2035;

export function dataForaDeFaixa(v: unknown): boolean {
  if (!v) return false;
  const ano = Number(String(v).slice(0, 4));
  return !Number.isFinite(ano) || ano < ANO_MIN || ano > ANO_MAX;
}

export const fmtDT = (v: string) => {
  if (!v) return '—';
  const d = new Date(v);
  return d.toLocaleString('pt-BR',{ day:'2-digit',month:'2-digit',year:'2-digit',hour:'2-digit',minute:'2-digit' });
};

// data_disputa/limites são timestamptz (UTC) no banco, mas os campos
// <input type="datetime-local"> não carregam fuso — o valor exibido/editado
// é sempre hora de Brasília. Sem essas conversões, ao ABRIR pra editar um
// registro já salvo o campo mostrava a hora UTC crua (3h adiantada em
// relação ao que foi realmente lançado, ex: lançou 06:00 e o campo mostrava
// 09:00). Brasil não tem mais horário de verão desde 2019, então -03:00 é
// fixo o ano todo.
export const utcParaInputBR = (v: string) => {
  if (!v) return '';
  const d = new Date(v);
  if (isNaN(d.getTime())) return '';
  return new Date(d.getTime() - 3 * 60 * 60 * 1000).toISOString().slice(0, 16);
};

export const inputBRParaUtc = (v: string) => v ? `${v}:00-03:00` : null;

const fmtDate = (v: string) => {
  if (!v) return '—';
  return new Date(v).toLocaleDateString('pt-BR');
};

export const diasRestantes = (v: string) => {
  if (!v) return null;
  return Math.ceil((new Date(v).getTime() - Date.now()) / 86400000);
};

// Destaque do card só no DIA EXATO do pregão, sem antecipação — compara por
// dia civil local (não por diferença de 24h cheias, que erra perto da
// virada do dia; mesmo cuidado com timestamptz já visto neste projeto).
export const isDiaDisputa = (v: string) => {
  if (!v) return false;
  const d = new Date(v), hoje = new Date();
  return d.getFullYear() === hoje.getFullYear() && d.getMonth() === hoje.getMonth() && d.getDate() === hoje.getDate();
};

// timestamptz do banco (ex: "2026-09-15 10:30:00+00") → formato aceito por
// <input type="datetime-local"> (ex: "2026-09-15T10:30"). Sem isso o input
// recebe um valor inválido e o browser some com a data digitada.
// Máscara de moeda BR: aceita só dígitos digitados (últimos 2 = centavos) e
// devolve { display: "1.234,56", raw: "1234.56" } — raw é o que vai pro banco.
export function maskMoedaBR(digitsInput: string): { display: string; raw: string } {
  const digits = digitsInput.replace(/\D/g, '');
  if (!digits) return { display: '', raw: '' };
  const num = parseInt(digits, 10) / 100;
  return { display: num.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }), raw: String(num) };
}

export function fmtMoedaBR(raw: string | number): string {
  if (raw === '' || raw === null || raw === undefined) return '';
  const num = Number(raw);
  if (isNaN(num)) return '';
  return num.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function sanitizeFileName(name: string): string {
  const dotIdx = name.lastIndexOf('.');
  const ext  = dotIdx >= 0 ? name.slice(dotIdx).toLowerCase() : '';
  const base = dotIdx >= 0 ? name.slice(0, dotIdx) : name;
  const safeBase = base.replace(/[^a-zA-Z0-9_\-]/g, '_').replace(/_+/g, '_').slice(0, 80);
  return safeBase + ext;
}

export async function uploadAnexo(file: File, licitacaoId: string, tipo: string): Promise<string|null> {
  const safeName = sanitizeFileName(file.name);
  const path = `licitacoes/${licitacaoId}/${tipo}/${Date.now()}_${safeName}`;
  const contentType = contentTypeUpload(file);
  // bucket privado (plano do bucket privado, B4, 26/11/2026): o banco guarda "privado:<caminho>" em `url` e `anexo_url`; o nome leva Date.now(), então não há o que sobrescrever
  const { valor, erro } = await enviarArquivoPrivado(path, file, contentType);
  if (erro || !valor) { console.error('Upload erro:', erro?.message); registrarFalhaDeEnvio(erro, file); return null; }
  return valor;
}

// ─────────────────────────────────────────────────────────────────────────────
// BADGE DE PRAZO
// ─────────────────────────────────────────────────────────────────────────────
function PrazoBadge({ label, value }: { label:string; value:string }) {
  if (!value) return null;
  const dias = diasRestantes(value);
  const vencido = dias !== null && dias < 0;
  const urgente = dias !== null && dias >= 0 && dias <= 2;
  return (
    <Selo familia={vencido ? 'erro' : urgente ? 'atencao' : 'neutro'} ponto={false}>
      {label}: {fmtDT(value)}
      {vencido && ' ⚠️'}
      {urgente && ` (${dias}d)`}
    </Selo>
  );
}

// Colunas da lista de licitações — todas menos areas_livres (ver fetchLicit).
export const COLUNAS_LISTA_LICITACOES = 'id,numero,nome_projeto,objeto_principal,orgao,classificacao,status,marcadores,prioridade,'
  + 'data_registro,data_limite_esclarecimentos,data_limite_proposta,data_disputa,data_limite_analise_tecnica,'
  + 'analista_nome,analista_email,coordenador_nome,coordenador_email,obs_encerramento,historico,criado_por,criado_por_nome,'
  + 'criado_em,atualizado_em,faturamento_empresa,operador,valor_estimado,horario_sessao,tipo_objeto,julgamento,forma_disputa,'
  + 'fluxo_entrega,destino_cidade,destino_uf,destino_cep,prazo_entrega,epp,temperatura';

// ─────────────────────────────────────────────────────────────────────────────
// CARD DE LICITAÇÃO
// ─────────────────────────────────────────────────────────────────────────────
// Família de cor de cada status, usada na janela da licitação (a tela usa tomDoStatus, LicitacoesLista.ts). Perdida é neutra: já foi decidida, não é alerta (visual novo, 26/12/2026)
export const FAMILIA_STATUS_LICIT: Record<string, Familia> = { 'Aberta':'info', 'Em Andamento':'info', 'Vencida':'ok', 'Finalizada':'ok', 'Perdida':'neutro', 'Descartada':'neutro', 'Suspenso':'atencao' };
