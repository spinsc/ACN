// ───────────────────────────────────────────────────────────────────────────────
// Painel "Usuários" do Admin — quem entra no sistema, com que perfil, que telas e permissões extras (12e96, 30/11/2026). Saiu do AdminTab.tsx já no padrão do design system
// (`Botao`, `Faixa`, `Selo`, `Chips`, `MenuAcoes`, `confirmar`, `mostrarAviso`, a janela do guia, classes `acn-usr-*` do design.css, sem `style` solto nem `alert()`).
//
// A regra é a de antes: tabela `auth_usuarios` (só o Admin grava, o banco confere), senha só pela função de servidor `auth_admin_definir_senha` (conferindo a senha de quem define),
// "Ver como", matriz de permissões e histórico. As abas e permissões extras vêm de `PermissoesDoUsuario`, que não mudou. Em 30/11/2026 havia 32 usuários (26 ativos, 4 deles Admin).
//
// Achados da 7.x que esta versão corrige (todos passavam em silêncio):
//  • a leitura da lista recusada virava "Nenhum usuario cadastrado" (e a matriz e o histórico recebiam lista vazia): agora faixa vermelha com "Tentar de novo" e nada se grava;
//  • a leitura dos modelos de perfil criados no Admin (`admin_perfis_sistema`) tinha um `try/catch` que nunca pegava nada (o supabase devolve o erro, não lança): recusada, os perfis
//    extras sumiam do seletor e "Aplicar permissões do perfil" aplicava o padrão do CÓDIGO no lugar do modelo do banco, sem aviso. Agora a faixa diz e o botão fica desligado;
//  • salvar a edição olhava só o erro, nunca a linha devolvida (o banco responde "ok, 0 linhas" a uma gravação negada) e gravava o `ver_valores` numa segunda gravação à parte, cujo erro
//    ninguém lia: a janela fechava dizendo que salvou mesmo com a permissão de ver valores sem gravar. Agora é UMA gravação só, conferida;
//  • senha nova de 1 a 3 letras era ignorada em silêncio e o resto era salvo (a pessoa achava que tinha trocado): agora recusa antes de gravar;
//  • a senha é definida ANTES do cadastro; se o cadastro falhava, a janela fechava ou ficava sem dizer que a senha já tinha mudado. Agora o aviso diz e a senha digitada é limpa;
//  • o clique duplo em "Criar" ou "Salvar" não tinha trava (dois usuários, ou a senha definida duas vezes): trava desde o primeiro clique, também nos outros botões da linha;
//  • trocar o perfil pelo seletor da linha gravava no primeiro clique, sem perguntar e sem olhar o resultado (um clique errado fazia alguém Admin; e a troca NÃO muda as telas da
//    pessoa). Agora pergunta (decidido com o usuário em 30/11/2026) e diz que as telas não mudam sozinhas;
//  • "Desativar" gravava no primeiro clique, sem perguntar, e dava para desativar a si mesmo ou o último Admin ativo (trancaria todo mundo fora do Admin). Agora pergunta e barra os dois
//    casos (decidido com o usuário em 30/11/2026); pela mesma razão, tirar o perfil Admin do último Admin ativo também é barrado (suposição a confirmar: o usuário decidiu só o desativar);
//  • "Excluir" não olhava o resultado: quase toda pessoa tem histórico (auditoria, responsáveis, subordinados) e o banco recusava calado. Agora o aviso diz que ela tem histórico e
//    que o caminho é desativar;
//  • "Aplicar permissões do perfil" trocava as telas da pessoa sem avisar: agora o aviso diz quantas telas passaram a valer;
//  • e-mail e nome com espaço nas pontas eram gravados como vieram, e e-mail ou nome já usado só era descoberto depois de pedir a senha do Admin: agora confere antes (o banco
//    continua sendo a palavra final: e-mail único e nome único sem acento nem maiúscula);
//  • o gestor podia formar um laço (A gestor de B, B gestor de A, ou mais longo): agora recusa o laço (suposição a confirmar);
//  • o formulário de criação voltava, depois de criar, sem metade das permissões extras (as caixas novas sumiam do estado): uma só definição do formulário vazio;
//  • duas leituras seguidas podiam terminar na ordem errada: só vale a última pedida;
//  • o novo usuário e a edição viraram a mesma janela do guia (antes: um formulário dentro do cartão e uma janela com `style` solto).
// ───────────────────────────────────────────────────────────────────────────────
import { useCallback, useEffect, useRef, useState } from 'react';
import { mdiAccountCancelOutline, mdiAccountCheckOutline, mdiEyeOutline, mdiHistory, mdiLightningBolt, mdiPencilOutline, mdiPlus, mdiTrashCanOutline } from '@mdi/js';
import { bancoAdmin as supabase } from './banco';
import { iniciarVerComo } from './VerComo';
import { confirmar, mostrarAviso } from './Feedback';
import { Botao, Chips, Faixa, MenuAcoes, Selo, Tag } from './Interface';
import { explicarErroDoBanco } from './ErroDoBanco';
import { CampoTelefone } from './CampoTelefone';
import { erroDeTelefone, whatsappParaGravar } from './Telefone';
import { combinaBusca, normalizarBusca } from './SearchUtils';
import PermissoesDoUsuario from './PermissoesDoUsuario';
import MatrizDePermissoes from './MatrizDePermissoes';
import HistoricoDePermissoes from './HistoricoDePermissoes';
import { GRUPOS_DE_ABAS, resumoDosExtras, IDS_DAS_ABAS, ligarExtrasDoModelo } from './PermissoesCatalogo';
import type { Livre } from './LivreTipos';
import type { Database } from './banco/tipos.admin';
// visual novo (etapa 27, 27/12/2026)
import { AcoesVn, BuscaVn, DadosVn, LinhaVn, ParteVn, SeloVn, TituloVn } from './VisualNovo';
import { ItemVn, ListaDetalhe } from './VisualNovoLista';
import { JanelaVn } from './VisualNovoJanela';
import { useListaOuTabela } from './VisualNovoUso';
import { FaixaNaoLido } from './AdminPecas';

export type PadroesDePerfil = { abas: Record<string, string[]>; rh: Record<string, boolean>; fixos: string[] };
type Usuario = Database['public']['Tables']['auth_usuarios']['Row'];
const GRUPOS_DA_LISTA = [{ id: 'ativos', rotulo: 'Ativos' }, { id: 'inativos', rotulo: 'Inativos' }];

// só conta as abas que a tela de permissões mostra (24/11/2026): ids guardados fora do catálogo, como comissoes_tecnicos, não entram na conta
const contarAbas = (abas: string[]) => IDS_DAS_ABAS.filter(id => abas.includes(id)).length;

// as telas de uma pessoa cuja lista guardada está vazia valem "todas" (regra do banco e do menu); ao abrir a edição ela aparece com todas marcadas
const TODAS_AS_ABAS = [
  'dashboard', 'comercial', 'engenharia', 'ajustes', 'pcp', 'serralheria', 'chicotes', 'laboratorio', 'compras', 'almoxarifado', 'producao', 'logistica', 'vistorias',
  'fiscal', 'marketing', 'sac', 'nfc', 'telecom', 'crm', 'licitacoes', 'cotacoes', 'rh', 'comissoes_tecnicos', 'relatorios', 'formacao_precos', 'viagens',
  'cadastro_itens', 'cadastro_produtos', 'clientes', 'calendario', 'financeiro', 'admin',
];

const formVazio = (): Record<string, unknown> => ({
  nome: '', email: '', senha: '', perfil: 'Comercial', whatsapp: '', gestor_id: null, abas_permitidas: ['dashboard'],
  pode_autorizar_rh: false, permissoes_crm: [], permissoes_rh: [], permissoes_terceiros: [], recebe_alerta_analise: false, pode_aprovar_compra: false, ve_todas_tarefas_financeiro: false,
  pode_deletar_anexos: false, pode_postar_inicio: false, pode_gerir_terceiros: false, pode_excluir_op: false, pode_alterar_numero_op: false, pode_excluir_formacao: false,
  pode_copiar_op: false, pode_excluir_registros: false, pode_corrigir_data_nota: false, ver_valores: true, ver_saldos: false,
});

const formDoUsuario = (u: Usuario): Record<string, unknown> => ({
  nome: u.nome || '', email: u.email || '', senha: '', whatsapp: u.whatsapp || '', perfil: u.perfil || '', gestor_id: u.gestor_id || null,
  abas_permitidas: Array.isArray(u.abas_permitidas) && u.abas_permitidas.length > 0 ? u.abas_permitidas : TODAS_AS_ABAS,
  pode_autorizar_rh: u.pode_autorizar_rh || false,
  permissoes_crm: Array.isArray(u.permissoes_crm) ? u.permissoes_crm : [], permissoes_rh: Array.isArray(u.permissoes_rh) ? u.permissoes_rh : [],
  permissoes_terceiros: Array.isArray(u.permissoes_terceiros) ? u.permissoes_terceiros : [],
  recebe_alerta_analise: u.recebe_alerta_analise || false, pode_aprovar_compra: u.pode_aprovar_compra || false, ve_todas_tarefas_financeiro: u.ve_todas_tarefas_financeiro || false,
  pode_deletar_anexos: u.pode_deletar_anexos || false,
  pode_postar_inicio: u.pode_postar_inicio === true, pode_gerir_terceiros: u.pode_gerir_terceiros === true, pode_excluir_op: u.pode_excluir_op === true,
  pode_alterar_numero_op: u.pode_alterar_numero_op === true, pode_excluir_formacao: u.pode_excluir_formacao === true, pode_copiar_op: u.pode_copiar_op === true,
  pode_excluir_registros: u.pode_excluir_registros === true, pode_corrigir_data_nota: u.pode_corrigir_data_nota === true, ver_valores: u.ver_valores !== false,
  ver_saldos: u.ver_saldos === true,
});

// o que se grava da pessoa (menos nome, e-mail, whatsapp e gestor, que cada gravação trata do seu jeito)
const CAMPOS_DE_PERMISSAO = [
  'perfil', 'abas_permitidas', 'pode_autorizar_rh', 'pode_aprovar_compra', 've_todas_tarefas_financeiro', 'pode_deletar_anexos', 'pode_postar_inicio', 'pode_gerir_terceiros',
  'pode_excluir_op', 'pode_alterar_numero_op', 'pode_excluir_formacao', 'pode_copiar_op', 'pode_excluir_registros', 'pode_corrigir_data_nota', 'permissoes_crm', 'permissoes_rh', 'permissoes_terceiros',
  'recebe_alerta_analise', 'ver_valores', 'ver_saldos',
];
const permissoesDoForm = (f: Record<string, Livre>): Record<string, Livre> => Object.fromEntries(CAMPOS_DE_PERMISSAO.map(c => [c, f[c]]));

const eu = (): Partial<Usuario> => { try { return JSON.parse(localStorage.getItem('user') || '{}') || {}; } catch { return {}; } };

// o gestor escolhido para `pessoaId` fecharia um laço? (o gestor dele, ou o gestor do gestor, e assim por diante, chega de volta nela)
export function fechariaLacoDeGestor(pessoaId: string, novoGestorId: string | null, usuarios: Usuario[]): boolean {
  const porId = new Map(usuarios.map(u => [u.id, u]));
  const visto = new Set<string>();
  let atual: string | null = novoGestorId;
  while (atual && !visto.has(atual)) {
    if (atual === pessoaId) return true;
    visto.add(atual);
    atual = porId.get(atual)?.gestor_id || null;
  }
  return false;
}

export function PainelUsuarios({ padroes }: { padroes: PadroesDePerfil }) {
  const [usuarios, setUsuarios] = useState<Usuario[]>([]);
  const [erro, setErro] = useState('');
  const [lido, setLido] = useState(false);
  const [modelos, setModelos] = useState<Pick<Database['public']['Tables']['admin_perfis_sistema']['Row'], 'nome' | 'abas_permitidas' | 'pode_autorizar_rh' | 'extras'>[]>([]);   // os perfis criados no Admin (nome, telas e extras de cada um)
  const [erroModelos, setErroModelos] = useState('');
  const [visao, setVisao] = useState('lista');   // 24/11/2026: 'lista' (editar), 'matriz' (quem tem o quê, só leitura) ou 'historico'
  const [histPessoa, setHistPessoa] = useState('');   // 24/11/2026: pessoa do botão "Histórico" da linha
  const [modal, setModal] = useState<{ mode: 'novo' | 'editar'; u?: Usuario } | null>(null);
  const [form, setForm] = useState<Livre>(formVazio());
  // Etapa 16c (10/10/2026): definir a senha de OUTRA pessoa exige a senha de quem está definindo (um Admin) — conferida no servidor, que guarda só o resumo da nova.
  const [senhaAdmin, setSenhaAdmin] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const [busca, setBusca] = useState('');
  const [escolhido, setEscolhido] = useState<string | null>(null);
  const [ver, botoesDeVer] = useListaOuTabela('admin', 'usuarios');   // R4: Lista com a ficha ao lado, ou Tabela
  const trava = useRef(false);   // vale desde o primeiro clique (o estado só chega no desenho seguinte)
  const pedido = useRef(0);

  const ler = useCallback(async () => {
    const meu = ++pedido.current;
    let r: Livre;
    try { r = await supabase.from('auth_usuarios').select('*').order('nome'); } catch (e: unknown) { r = { error: e }; }
    let m: Livre;
    try { m = await supabase.from('admin_perfis_sistema').select('nome, abas_permitidas, pode_autorizar_rh, extras'); } catch (e: unknown) { m = { error: e }; }
    if (meu !== pedido.current) return;   // chegou depois de uma leitura mais nova: não vale
    if (r.error) { setErro(explicarErroDoBanco(r.error)); setUsuarios([]); } else { setErro(''); setUsuarios(r.data || []); }
    if (m.error) { setErroModelos(explicarErroDoBanco(m.error)); setModelos([]); } else { setErroModelos(''); setModelos(m.data || []); }
    setLido(true);
  }, []);
  useEffect(() => { ler(); }, [ler]);

  // perfis disponíveis = padrão + qualquer extra criado no banco
  const perfisDisponiveis: string[] = [...padroes.fixos, ...modelos.map(p => p.nome).filter(n => !padroes.fixos.includes(n))];
  const travado = !!erro || !lido || ocupado;
  const set = (patch: Record<string, unknown>) => setForm(f => ({ ...f, ...patch }));

  // roda uma gravação com a trava ligada desde o primeiro clique e relê a lista no fim (menos quando a função devolve `false`: nada foi gravado, não há o que reler)
  const comTrava = async (fn: () => Promise<boolean | void>) => {
    if (trava.current || erro || !lido) return;
    trava.current = true; setOcupado(true);
    let reler = true;
    try { reler = (await fn()) !== false; }
    catch (e: unknown) { mostrarAviso('Não foi possível concluir: ' + explicarErroDoBanco(e), 'erro'); }
    finally { if (reler) await ler(); trava.current = false; setOcupado(false); }
  };

  const fechar = () => { setModal(null); setForm(formVazio()); setSenhaAdmin(''); };
  const abrirNovo = () => { setForm(formVazio()); setSenhaAdmin(''); setModal({ mode: 'novo' }); };
  const abrirEditar = (u: Usuario) => { setForm(formDoUsuario(u)); setSenhaAdmin(''); setModal({ mode: 'editar', u }); };

  const aplicarPerfil = (nomePerfil: string) => {
    if (erroModelos) { mostrarAviso('Não foi possível ler os modelos de perfil, então não dá para aplicar um (aplicaria o padrão do código no lugar do modelo cadastrado). Tente de novo.', 'erro'); return; }
    const pDB = modelos.find(p => p.nome === nomePerfil);
    const abas: string[] = pDB ? (pDB.abas_permitidas || ['dashboard']) : (padroes.abas[nomePerfil] || ['dashboard']);
    const autoRH: boolean = pDB ? (pDB.pode_autorizar_rh || false) : (padroes.rh[nomePerfil] || false);
    // 24/11/2026: o modelo também liga as permissões extras que guarda (só liga: nunca tira as que a pessoa já tem)
    const extras = pDB?.extras || {};
    setForm(f => ({ ...f, abas_permitidas: abas, pode_autorizar_rh: autoRH || extras.pode_autorizar_rh === true, ...ligarExtrasDoModelo(f, extras) }));
    mostrarAviso(`As telas foram trocadas pelas do perfil "${nomePerfil}" (${contarAbas(abas)} telas). Confira abaixo e clique em Salvar para valer.`, 'info');
  };

  // quantos Admins ativos há AGORA (lê de novo: a lista da tela pode estar velha); `null` = a leitura foi recusada
  const adminsAtivos = async (): Promise<string[] | null> => {
    let r: Livre;
    try { r = await supabase.from('auth_usuarios').select('id').eq('perfil', 'Admin').eq('ativo', true); } catch (e: unknown) { r = { error: e }; }
    return r.error ? null : (r.data || []).map((x: Usuario) => String(x.id));
  };
  // a mudança deixaria o sistema sem nenhum Admin ativo? Devolve o motivo da recusa, ou '' se pode seguir
  const motivoDeUltimoAdmin = async (u: Usuario, oQue: string): Promise<string> => {
    if (u.perfil !== 'Admin' || !u.ativo) return '';
    const ids = await adminsAtivos();
    if (ids === null) return `Não foi possível conferir quantos Admins ativos existem, então ${oQue} não foi feito.`;
    if (ids.filter(id => id !== String(u.id)).length === 0) return `"${u.nome}" é o último Admin ativo: ${oQue} deixaria o sistema sem ninguém que possa entrar no Admin. Faça outra pessoa Admin antes.`;
    return '';
  };

  // a senha é sempre definida por esta função do servidor, que confere a senha de quem define; devolve o motivo da recusa, ou '' se deu certo
  const definirSenha = async (usuarioId: string, nova: string): Promise<string> => {
    const logado = eu();
    let r: Livre;
    try { r = await supabase.rpc('auth_admin_definir_senha', { p_admin_id: logado?.id as string, p_admin_senha: senhaAdmin, p_usuario_id: usuarioId, p_nova: nova }); } catch (e: unknown) { r = { error: e }; }
    if (r.error) return explicarErroDoBanco(r.error);
    if (!r.data?.ok) {
      return r.data?.erro === 'sem_permissao' ? 'Sua senha de Admin não confere (ou você não é Admin).' : r.data?.erro === 'senha_curta' ? 'A senha precisa ter no mínimo 4 caracteres.' : `o servidor recusou (${r.data?.erro || 'erro'}).`;
    }
    return '';
  };

  // confere nome e e-mail contra os outros usuários antes de pedir qualquer senha (o banco também recusa repetido: aqui a pessoa descobre sem gastar a senha do Admin)
  const motivoDeRepetido = (nome: string, email: string, idDele: string | null): string => {
    const outro = usuarios.find((x: Usuario) => x.id !== idDele && (normalizarBusca(x.nome) === normalizarBusca(nome) || String(x.email || '').trim().toLowerCase() === email.toLowerCase()));
    if (!outro) return '';
    return normalizarBusca(outro.nome) === normalizarBusca(nome)
      ? `Já existe um usuário com o nome "${outro.nome}" (a comparação ignora acento e maiúscula). Use outro nome.`
      : `O e-mail ${email} já é de "${outro.nome}". Use outro e-mail.`;
  };

  // se o código for ao ar antes da coluna no banco, a marca nova não é enviada: senão NENHUM usuário salvaria
  const semMarcaNova = <T extends Record<string, unknown>>(o: T): T => {
    if (usuarios.length && !('ver_saldos' in usuarios[0])) delete (o as Record<string, unknown>).ver_saldos;
    return o;
  };

  const salvar = () => comTrava(async () => {
    if (!modal) return false;
    const novo = modal.mode === 'novo';
    const nome = String(form.nome || '').trim().toUpperCase();
    const email = String(form.email || '').trim();
    const senha = String(form.senha || '');
    if (!nome || !email || (novo && !senha)) { mostrarAviso(novo ? 'Preencha nome, e-mail e senha.' : 'Nome e e-mail são obrigatórios.', 'atencao'); return false; }
    if (!email.includes('@')) { mostrarAviso('Informe um e-mail válido (com @).', 'atencao'); return false; }
    // senha nova digitada com menos de 4 letras era ignorada em silêncio: a pessoa achava que tinha trocado
    if (senha.length > 0 && senha.length < 4) { mostrarAviso('A senha precisa ter no mínimo 4 caracteres.', 'atencao'); return false; }
    // 04/11/2026: o WhatsApp preenchido precisa ser completo (DDD + número); grava só dígitos com o 55 na frente, como o envio de mensagem espera
    const recusaWhats = erroDeTelefone(form.whatsapp, 'WhatsApp');
    if (recusaWhats) { mostrarAviso(recusaWhats, 'atencao'); return false; }
    if (senha.length > 0 && !senhaAdmin) { mostrarAviso(novo ? 'Informe a sua senha (de Admin) para criar o usuário com senha.' : 'Informe a sua senha (de Admin) para definir a senha de outra pessoa.', 'atencao'); return false; }
    const repetido = motivoDeRepetido(nome, email, novo ? null : modal.u!.id);
    if (repetido) { mostrarAviso(repetido, 'erro'); return false; }

    if (novo) {
      // confere a senha do Admin ANTES de criar, para não deixar um usuário criado sem senha por causa de um erro de digitação
      let c: Livre;
      try { c = await supabase.rpc('auth_confirmar_senha', { p_usuario_id: eu()?.id as string, p_senha: senhaAdmin }); } catch (e: unknown) { c = { error: e }; }
      if (c.error) { mostrarAviso('Não foi possível conferir a sua senha de Admin: ' + explicarErroDoBanco(c.error), 'erro'); return false; }
      if (c.data !== true) { mostrarAviso('Sua senha de Admin não confere.', 'erro'); return false; }
      // a senha nunca vai para a tabela de usuários (16d: a coluna deixou de existir): o usuário nasce sem senha e ela é definida pela função do servidor, que guarda só o resumo
      const { senha: _senhaDigitada, gestor_id: _semGestor, ...dadosDoUsuario } = form;
      let r: Livre;
      try { r = await supabase.from('auth_usuarios').insert([semMarcaNova({ ...dadosDoUsuario, nome, email, whatsapp: whatsappParaGravar(form.whatsapp) || null, ativo: true })]).select('id').single(); } catch (e: unknown) { r = { error: e }; }
      if (r.error || !r.data?.id) { mostrarAviso(`Não foi possível criar o usuário: ${r.error ? explicarErroDoBanco(r.error) : 'o banco não devolveu o cadastro criado'}.`, 'erro'); return; }
      const semSenha = await definirSenha(r.data.id, senha);
      if (semSenha) mostrarAviso(`O usuário "${nome}" foi criado, mas ficou SEM senha definida (${semSenha}). Abra "Editar" nele e defina a senha.`, 'erro');
      else mostrarAviso(`Usuário "${nome}" criado.`, 'ok');
      fechar();
      return;
    }

    const u = modal.u!;
    // tirar o perfil Admin do último Admin ativo deixaria o sistema sem Admin
    if (u.perfil === 'Admin' && form.perfil !== 'Admin') {
      const m = await motivoDeUltimoAdmin(u, 'tirar o perfil Admin dele');
      if (m) { mostrarAviso(m, 'erro'); return false; }
    }
    if ((form.gestor_id || null) !== (u.gestor_id || null) && form.gestor_id && fechariaLacoDeGestor(u.id, form.gestor_id, usuarios)) {
      mostrarAviso('Esse gestor tem esta pessoa como gestor (direta ou indiretamente): um seria gestor do outro. Escolha outra pessoa.', 'erro'); return false;
    }
    // a senha vai primeiro: se a senha do Admin não conferir, nada do cadastro é gravado pela metade
    if (senha.length >= 4) {
      const m = await definirSenha(u.id, senha);
      if (m) { mostrarAviso(`Não foi possível definir a senha: ${m}`, 'erro'); return false; }   // a janela fica aberta, com o que foi digitado
    }
    const updates = semMarcaNova({ nome, email, whatsapp: whatsappParaGravar(form.whatsapp) || null, gestor_id: form.gestor_id || null, ...permissoesDoForm(form) });
    const renomeou = nome !== String(u.nome || '').trim();
    let r: Livre;
    try { r = await supabase.from('auth_usuarios').update(updates).eq('id', u.id).select('id'); } catch (e: unknown) { r = { error: e }; }
    if (r.error || (r.data || []).length === 0) {
      mostrarAviso(`${senha.length >= 4 ? 'A nova senha JÁ foi definida, mas o resto do cadastro não foi gravado: ' : 'Não foi possível salvar: '}${r.error ? explicarErroDoBanco(r.error) : 'o banco não aplicou a mudança (você não tem permissão ou o usuário já não existe)'}.`, 'erro');
      if (senha.length >= 4) { set({ senha: '' }); setSenhaAdmin(''); }   // a senha já valeu; tentar de novo não deve defini-la outra vez
      return;   // a janela fica aberta, com o que foi digitado
    }
    // plano "pessoa por ID" (U5, 24/11/2026): o banco leva o nome novo a todos os registros da pessoa pelo ID e anota quantos acompanharam; o Admin vê o número na hora
    if (renomeou) {
      let g: Livre;
      try { g = await supabase.from('usuarios_renomeios').select('registros').eq('usuario_id', u.id).order('em', { ascending: false }).limit(1).maybeSingle(); } catch (e: unknown) { g = { error: e }; }
      if (g.error || !g.data) mostrarAviso(`Nome alterado para ${nome}. Os registros da pessoa acompanham o nome novo pelo ID (não foi possível ler quantos).`, 'info');
      else mostrarAviso(`Nome alterado para ${nome}: ${Number(g.data.registros).toLocaleString('pt-BR')} registros (responsável, criado por, menções, histórico…) acompanharam o nome novo.`, 'ok');
    } else mostrarAviso(`Usuário "${nome}" atualizado.`, 'ok');
    fechar();
  });

  // "Ver como" — pra o admin testar o sistema exatamente com o perfil/permissões de outro usuário, sem precisar saber a senha dele. Salva a sessão atual (pra poder voltar, ver o
  // banner/botão em DashboardTab.tsx) e troca a sessão ativa pela do usuário-alvo, montada no mesmo formato usado no login (ver LoginTab.tsx).
  const verComoUsuario = async (u: Usuario) => {
    if (trava.current) return;
    if (!u.ativo) { mostrarAviso('Este usuário está inativo — reative antes de testar com a sessão dele.', 'atencao'); return; }
    if (!await confirmar(`Acessar o sistema como "${u.nome}" (${u.perfil})?\n\nVocê pode voltar a qualquer momento pelo botão "Voltar ao Admin" que vai aparecer no topo da tela.`)) return;
    // 12/11/2026: o banco também passa a obedecer a pessoa vista (antes só a tela trocava e o banco seguia com a permissão do Admin).
    // Se o banco não aceitar, não troca nada: ver "como" só na tela daria uma imagem falsa do que a pessoa enxerga.
    const ligou = await iniciarVerComo(u.email);
    if (!ligou.ok) { mostrarAviso(`Não foi possível ligar o "Ver como" no banco: ${ligou.erro || 'sem resposta'}. Nada foi trocado.`, 'erro'); return; }
    try {
      const atual = localStorage.getItem('user');
      if (atual) localStorage.setItem('admin_sessao_original', atual);
      localStorage.setItem('user', JSON.stringify({
        id: u.id, email: u.email, nome: u.nome, perfil: u.perfil,
        abas_permitidas: Array.isArray(u.abas_permitidas) ? u.abas_permitidas : [],
        primeiro_acesso: false,
        pode_autorizar_rh: u.pode_autorizar_rh || false,
        permissoes_crm: Array.isArray(u.permissoes_crm) ? u.permissoes_crm : [],
        permissoes_rh: Array.isArray(u.permissoes_rh) ? u.permissoes_rh : [],
        permissoes_terceiros: Array.isArray(u.permissoes_terceiros) ? u.permissoes_terceiros : [],
        recebe_alerta_analise: u.recebe_alerta_analise || false,
        pode_aprovar_compra: u.pode_aprovar_compra || false,
        eh_dev: u.eh_dev || false,
        ver_valores: u.ver_valores !== false,                      // R7 (13/10/2026): como o login monta (vazio vale "vê")
        ver_saldos: u.ver_saldos === true,
        pode_deletar_anexos: u.pode_deletar_anexos === true,
        pode_postar_inicio: u.pode_postar_inicio === true,
        pode_gerir_terceiros: u.pode_gerir_terceiros === true,
        pode_excluir_op: u.pode_excluir_op === true, pode_alterar_numero_op: u.pode_alterar_numero_op === true, pode_excluir_formacao: u.pode_excluir_formacao === true, pode_copiar_op: u.pode_copiar_op === true, pode_excluir_registros: u.pode_excluir_registros === true, pode_corrigir_data_nota: u.pode_corrigir_data_nota === true,
        ultimo_login_anterior: null,
      }));
    // any-ok: erro capturado no catch, sem forma fixa (lido por .message)
    } catch (e: any) { mostrarAviso('Não foi possível trocar a sessão neste navegador: ' + (e?.message || e), 'erro'); return; }
    window.location.href = window.location.origin + import.meta.env.BASE_URL;
  };

  const excluirUsuario = (u: Usuario) => comTrava(async () => {
    if (!await confirmar(`Excluir permanentemente "${u.nome}"? Esta ação não pode ser desfeita.`)) return false;
    let r: Livre;
    try { r = await supabase.from('auth_usuarios').delete().eq('id', u.id).select('id'); } catch (e: unknown) { r = { error: e }; }
    if (r.error?.code === '23503' || /foreign key/i.test(String(r.error?.message || ''))) {
      mostrarAviso(`"${u.nome}" tem histórico no sistema (registros de auditoria, responsabilidades ou pessoas que ela gerencia) e não pode ser excluída. Deixe-a inativa: ela deixa de entrar e o histórico se mantém.`, 'erro'); return;
    }
    if (r.error || (r.data || []).length === 0) { mostrarAviso(`Não foi possível excluir "${u.nome}": ${r.error ? explicarErroDoBanco(r.error) : 'o banco não aplicou a exclusão (você não tem permissão ou o usuário já não existe)'}.`, 'erro'); return; }
    setEscolhido(null);   // a ficha dela não fica aberta
    mostrarAviso(`Usuário "${u.nome}" excluído.`, 'ok');
  });

  const alternarAtivo = (u: Usuario) => comTrava(async () => {
    const desativando = !!u.ativo;
    if (desativando) {
      if (String(u.id) === String(eu()?.id)) { mostrarAviso('Você não pode desativar o seu próprio usuário: peça a outro Admin.', 'erro'); return false; }
      const m = await motivoDeUltimoAdmin(u, 'a desativação');
      if (m) { mostrarAviso(m, 'erro'); return false; }
      if (!await confirmar(`Desativar "${u.nome}"? Ela deixa de entrar no sistema. O cadastro e o histórico ficam, e dá para reativar depois.`)) return false;
    }
    let r: Livre;
    try { r = await supabase.from('auth_usuarios').update({ ativo: !desativando }).eq('id', u.id).select('id'); } catch (e: unknown) { r = { error: e }; }
    if (r.error || (r.data || []).length === 0) { mostrarAviso(`Não foi possível ${desativando ? 'desativar' : 'reativar'} "${u.nome}": ${r.error ? explicarErroDoBanco(r.error) : 'o banco não aplicou a mudança (você não tem permissão ou o usuário já não existe)'}.`, 'erro'); return; }
    mostrarAviso(`Usuário "${u.nome}" ${desativando ? 'desativado' : 'reativado'}.`, 'ok');
  });

  const alterarPerfil = (u: Usuario, perfil: string) => comTrava(async () => {
    if (!perfil || perfil === u.perfil) return false;
    if (perfil !== 'Admin') {
      const m = await motivoDeUltimoAdmin(u, 'tirar o perfil Admin dele');
      if (m) { mostrarAviso(m, 'erro'); return false; }
    }
    if (!await confirmar(`Trocar o perfil de "${u.nome}" de "${u.perfil || 'sem perfil'}" para "${perfil}"?${perfil === 'Admin' ? '\n\nO Admin vê e faz tudo no sistema.' : ''}\n\nAs telas e as permissões extras dela NÃO mudam sozinhas: para isso, abra "Editar" e use "Aplicar permissões do perfil".`)) return false;
    let r: Livre;
    try { r = await supabase.from('auth_usuarios').update({ perfil }).eq('id', u.id).select('id'); } catch (e: unknown) { r = { error: e }; }
    if (r.error || (r.data || []).length === 0) { mostrarAviso(`Não foi possível trocar o perfil de "${u.nome}": ${r.error ? explicarErroDoBanco(r.error) : 'o banco não aplicou a mudança (você não tem permissão ou o usuário já não existe)'}.`, 'erro'); return; }
    mostrarAviso(`Perfil de "${u.nome}" trocado para "${perfil}".`, 'ok');
  });

  const novo = modal?.mode === 'novo';
  const renomeando = !novo && !!modal?.u && String(form.nome || '').trim() !== String(modal.u.nome || '').trim();

  const visiveis = usuarios.filter(u => combinaBusca([u.nome, u.email, u.perfil, u.whatsapp], busca));
  // lista vazia vale todas (a regra do menu e do banco); antes aqui aparecia "0 abas"
  const abasDe = (u: Usuario): string[] => (Array.isArray(u.abas_permitidas) && u.abas_permitidas.length > 0 ? u.abas_permitidas : TODAS_AS_ABAS);
  const textoDasAbas = (u: Usuario) => { const n = contarAbas(abasDe(u)); return n >= IDS_DAS_ABAS.length ? 'Todas as abas' : n + ' abas'; };
  const seletorDePerfil = (u: Usuario) => (
    <select className="acn-input acn-usr-perfil" data-acn-nao-suja="" aria-label={`Perfil de ${u.nome}`} value={u.perfil || ''} disabled={travado} onChange={e => alterarPerfil(u, e.target.value)}>
      {!u.perfil && <option value="">—</option>}
      {[...perfisDisponiveis, ...(u.perfil && !perfisDisponiveis.includes(u.perfil) ? [u.perfil] : [])].map(p => <option key={p} value={p}>{p}</option>)}
    </select>
  );
  const acoesDe = (u: Usuario, naFicha = false) => (<>
    <Botao pequeno={!naFicha} variante={naFicha ? 'primario' : 'secundario'} icone={mdiPencilOutline} disabled={travado} onClick={() => abrirEditar(u)}>Editar</Botao>
    <Botao pequeno={!naFicha} icone={mdiEyeOutline} disabled={travado} title="Acessar o sistema com a sessão deste usuário, pra testar as permissões dele" onClick={() => verComoUsuario(u)}>Ver como</Botao>
    <MenuAcoes rotulo={`Mais ações de ${u.nome}`} itens={[
      { rotulo: 'Histórico de permissões', icone: mdiHistory, titulo: 'Ver quem mudou as permissões desta pessoa', onClick: () => { setHistPessoa(String(u.id)); setVisao('historico'); } },
      { rotulo: u.ativo ? 'Desativar' : 'Reativar', icone: u.ativo ? mdiAccountCancelOutline : mdiAccountCheckOutline, desativado: travado, onClick: () => alternarAtivo(u) },
      { rotulo: 'Excluir', icone: mdiTrashCanOutline, perigo: true, oculto: !!u.ativo, desativado: travado, onClick: () => excluirUsuario(u) },
    ]} />
  </>);
  const seloAtivo = (u: Usuario) => <SeloVn tom={u.ativo ? 'bom' : 'neutro'}>{u.ativo ? 'Ativo' : 'Inativo'}</SeloVn>;

  const ficha = (u: Usuario) => {
    const abas = abasDe(u), extras = resumoDosExtras(u), gestor = u.gestor_id ? usuarios.find(x => x.id === u.gestor_id) : null;
    return (<>
      <TituloVn selos={seloAtivo(u)} sub={u.email}>{u.nome}</TituloVn>
      <AcoesVn>{acoesDe(u, true)}</AcoesVn>
      <DadosVn dados={[
        { rotulo: 'Perfil', valor: seletorDePerfil(u) },
        { rotulo: 'WhatsApp', valor: u.whatsapp || 'não informado' },
        { rotulo: 'Gestor', valor: u.gestor_id ? (gestor?.nome || 'cadastro não encontrado') : 'nenhum' },
      ]} />
      <ParteVn titulo={`Telas que pode abrir · ${textoDasAbas(u)}`}>
        {u.perfil === 'Admin' && <p className="acn-ajuda">O Admin abre todas as telas, mesmo as que não estão marcadas aqui.</p>}
        <div className="acn-pcp-caixa">
          {GRUPOS_DE_ABAS.map(g => {
            const tem = g.abas.filter(a => abas.includes(a.id));
            return <LinhaVn key={g.titulo} nome={g.titulo}>{tem.length === 0 ? <span className="acn-adm-nada">nenhuma</span> : tem.map(a => a.rotulo).join(', ')}</LinhaVn>;
          })}
        </div>
      </ParteVn>
      <ParteVn titulo="Permissões extras">
        {extras.length ? <div className="acn-perm-lista">{extras.map(t => <Tag key={t}>{t}</Tag>)}</div> : <p className="acn-ajuda">Nenhuma além das telas.</p>}
      </ParteVn>
    </>);
  };
  const vazio = usuarios.length === 0 ? <div className="acn-empty">Nenhum usuário cadastrado.</div> : visiveis.length === 0 ? <div className="acn-empty">Ninguém com esta busca.</div> : null;

  return (
    <section className="acn-adm-cheio acn-usr" data-ficha={escolhido !== null && visao === 'lista' && ver === 'lista' && !erro && !erroModelos ? '' : undefined}>
      <header className="acn-adm-topo">
        <TituloVn selos={lido && !erro ? <Selo familia="neutro" ponto={false}>{usuarios.length}</Selo> : undefined}
          acoes={visao === 'lista' ? <Botao variante="primario" icone={mdiPlus} disabled={travado} onClick={abrirNovo}>Novo usuário</Botao> : undefined}>Usuários do Sistema</TituloVn>
        <div className="acn-adm-barra">
          <Chips rotulo="O que ver" ativo={visao} onChange={setVisao} itens={[{ id: 'lista', rotulo: 'Pessoas' }, { id: 'matriz', rotulo: 'Matriz: quem tem o quê' }, { id: 'historico', rotulo: 'Histórico de permissões' }]} />
          {visao === 'lista' && <><BuscaVn valor={busca} onChange={setBusca} dica="Nome, e-mail ou perfil" /><div className="acn-adm-barra-dir">{botoesDeVer}</div></>}
        </div>
        {erro && (
          <FaixaNaoLido onTentar={ler}>
            Não foi possível ler os usuários ({erro}). Isso não quer dizer que não haja nenhum cadastrado. Enquanto não forem lidos, não dá para criar, editar nem mudar ninguém, e a matriz e o histórico ficam sem dados.
          </FaixaNaoLido>
        )}
        {!erro && erroModelos && (
          <Faixa tom="atencao" acao={<Botao pequeno onClick={ler}>Tentar de novo</Botao>}>
            Não foi possível ler os perfis criados no Admin ({erroModelos}). Por enquanto só aparecem os perfis fixos e "Aplicar permissões do perfil" fica desligado, para não aplicar o modelo errado.
          </Faixa>
        )}
      </header>

      {!lido ? <div className="acn-empty">Carregando…</div> : erro ? null : (<>
        {visao === 'matriz' && <div className="acn-adm-rola"><MatrizDePermissoes usuarios={usuarios} /></div>}
        {visao === 'historico' && <div className="acn-adm-rola"><HistoricoDePermissoes usuarios={usuarios} pessoaInicial={histPessoa} aoLimparPessoa={() => setHistPessoa('')} /></div>}
        {visao === 'lista' && ver === 'lista' && (
          <ListaDetalhe<Usuario> itens={visiveis} chave={u => u.id} escolhido={escolhido} onEscolher={setEscolhido} rotulo="lista de pessoas"
            grupos={GRUPOS_DA_LISTA} grupoDe={u => (u.ativo ? 'ativos' : 'inativos')} aviso={vazio ?? undefined} detalhe={ficha}
            semEscolha="Escolha uma pessoa da lista para ver o perfil, as telas e as permissões dela."
            linha={u => <ItemVn codigo={u.nome} titulo={u.perfil || 'sem perfil'} sub={`${u.email} · ${textoDasAbas(u)}`} />} />
        )}
        {visao === 'lista' && ver === 'tabela' && (
          <div className="acn-adm-rola">{vazio ?? (
            <div className="acn-rolagem">
              <table className="acn-tabela">
                <thead><tr><th>Nome</th><th>E-mail</th><th>Perfil</th><th>WhatsApp</th><th>Abas</th><th>Status</th><th>Ações</th></tr></thead>
                <tbody>
                  {visiveis.map(u => (
                    <tr key={u.id} className={u.ativo ? '' : 'acn-usr-inativa'}>
                      <td className="acn-forte">{u.nome}</td>
                      <td className="acn-usr-email">{u.email}</td>
                      <td>{seletorDePerfil(u)}</td>
                      <td className={u.whatsapp ? 'acn-usr-whats' : 'acn-usr-whats-sem'}>{u.whatsapp || '—'}</td>
                      <td>
                        <div className="acn-perm-lista">
                          <span className="acn-perm-lista-abas">{textoDasAbas(u)}</span>
                          {resumoDosExtras(u).map(t => <Tag key={t}>{t}</Tag>)}
                        </div>
                      </td>
                      <td>{seloAtivo(u)}</td>
                      <td><div className="acn-usr-acoes">{acoesDe(u)}</div></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}</div>
        )}
      </>)}

      {modal && (
        <JanelaVn tamanho="grande" className="acn-usr-jan" titulo={novo ? 'Novo usuário' : 'Editar usuário'} sub={novo ? undefined : modal.u?.nome} nome={novo ? 'Novo usuário' : `Editar o usuário ${modal.u?.nome}`}
          onFechar={() => { if (!ocupado) fechar(); }}
          rodape={<>
            <Botao variante="primario" disabled={ocupado} onClick={salvar}>{ocupado ? 'Salvando…' : novo ? 'Criar usuário' : 'Salvar'}</Botao>
            <Botao disabled={ocupado} onClick={fechar}>Cancelar</Botao>
          </>}>
          <div className="acn-usr-campos">
            <div className="form-group acn-usr-cheio">
              <label className="acn-label" htmlFor="acn-usr-nome">{novo ? 'Nome completo *' : 'Nome *'}</label>
              <input id="acn-usr-nome" className="acn-input" value={form.nome} autoFocus onChange={e => set({ nome: e.target.value.toUpperCase() })} />
              {/* U5 do plano "pessoa por ID" (24/11/2026): renomear é seguro, o nome novo acompanha todos os registros pelo ID da pessoa */}
              {!novo && (
                <Faixa tom={renomeando ? 'atencao' : 'info'}>
                  {renomeando
                    ? <>Ao salvar, <b>{modal.u?.nome}</b> passa a ser <b>{String(form.nome || '').trim()}</b> em todos os registros (responsável, criado por, menções, histórico…): a pessoa é a mesma, pelo ID. Você verá quantos acompanharam.</>
                    : <>Pode renomear sem medo: o nome novo acompanha todos os registros da pessoa pelo ID, inclusive os antigos. Dois usuários não podem ter o mesmo nome.</>}
                </Faixa>
              )}
            </div>
            <div className="form-group acn-usr-cheio">
              <label className="acn-label" htmlFor="acn-usr-email">{novo ? 'E-mail (login) *' : 'E-mail *'}</label>
              <input id="acn-usr-email" className="acn-input" type="email" value={form.email} onChange={e => set({ email: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="acn-label" htmlFor="acn-usr-whats">WhatsApp (DDD + número)</label>
              <CampoTelefone whatsapp placeholder="(11) 98765-4321" valor={form.whatsapp} onChange={(v: string) => set({ whatsapp: v })} id="acn-usr-whats" />
            </div>
            <div className="form-group">
              <label className="acn-label" htmlFor="acn-usr-perfil">Perfil</label>
              <select id="acn-usr-perfil" className="acn-input" value={form.perfil} onChange={e => set({ perfil: e.target.value })}>
                {[...perfisDisponiveis, ...(form.perfil && !perfisDisponiveis.includes(form.perfil) ? [form.perfil] : [])].map((p: string) => <option key={p} value={p}>{p}</option>)}
              </select>
              <Botao pequeno data-acn-altera="" icone={mdiLightningBolt} disabled={!!erroModelos || ocupado} title="Preenche as abas e permissões conforme o perfil selecionado" onClick={() => aplicarPerfil(form.perfil)}>Aplicar permissões do perfil</Botao>
            </div>
            {!novo && (
              <div className="form-group acn-usr-cheio">
                <label className="acn-label" htmlFor="acn-usr-gestor">Gestor</label>
                <select id="acn-usr-gestor" className="acn-input" value={form.gestor_id || ''} onChange={e => set({ gestor_id: e.target.value || null })}>
                  <option value="">— Nenhum —</option>
                  {usuarios.filter(x => x.id !== modal.u?.id).map(x => <option key={x.id} value={x.id}>{x.nome}{x.ativo === false ? ' (inativo)' : ''}</option>)}
                </select>
              </div>
            )}
            <div className="form-group acn-usr-cheio">
              <label className="acn-label" htmlFor="acn-usr-senha">{novo ? 'Senha *' : 'Nova senha (deixe em branco para manter)'}</label>
              <input id="acn-usr-senha" className="acn-input" type="password" autoComplete="new-password" placeholder="Mínimo 4 caracteres" value={form.senha} onChange={e => set({ senha: e.target.value })} />
            </div>
            {(novo || String(form.senha || '').length > 0) && (
              <div className="form-group acn-usr-cheio">
                <label className="acn-label" htmlFor="acn-usr-senhaadmin">{novo ? 'Sua senha de Admin * (para confirmar)' : 'Sua senha de Admin (para confirmar a nova senha)'}</label>
                <input id="acn-usr-senhaadmin" className="acn-input" type="password" autoComplete="current-password" value={senhaAdmin} onChange={e => setSenhaAdmin(e.target.value)} />
              </div>
            )}
          </div>
          {/* Abas e permissões extras agrupadas como o menu (24/11/2026, pedido do usuário) */}
          <PermissoesDoUsuario valor={form} onChange={patch => set(patch)} />
        </JanelaVn>
      )}
    </section>
  );
}
