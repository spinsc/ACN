import type { Livre } from './LivreTipos';
// Tipo da pessoa que entrou no sistema (o `currentUser` que a casca passa a toda tela e que fica em `localStorage.user`).
// PLANO_TIPAGEM.md, etapa 5 (30/11/2026): `currentUser?: any` aparecia em ~240 lugares; com um tipo só, o editor e o `tsc`
// passam a conferir `currentUser.nome`, `.email`, `.id`, `.perfil` e as marcas de permissão.
//
// Os campos abaixo são os que o código lê hoje (conferido pela contagem de usos em 30/11/2026). `id`, `nome`, `email` e
// `perfil` são obrigatórios porque quem entrou sempre os tem (a sessão relê o nome do banco ao abrir); o resto é opcional. A assinatura de índice no fim existe porque as marcas de
// permissão (`pode_*`, `permissoes_*`) são dezenas e nascem no cadastro (`auth_usuarios`) sem avisar o front: campo que
// ainda não está aqui continua valendo (como `any`) em vez de travar o build; **campo novo que várias telas leem entra
// na lista**, para ficar conferido.
export type UsuarioLogado = {
  /** `auth_usuarios.id` (a pessoa é o ID, não o nome: ver "Pessoa é o ID do usuário" no CLAUDE.md) */
  id: string;
  nome: string;
  email: string;
  /** perfil de acesso: 'Admin', 'Gerente …', 'Almoxarifado'… */
  perfil: string;
  /** a caixa "Ver valores": quem não tem não recebe dinheiro (ver PLANO_VER_VALORES_NO_BANCO.md) */
  ver_valores?: boolean;
  /** "Ver saldos e extratos" dos bancos (só Admin ou quem tem a marca) */
  ver_saldos?: boolean;
  /** abas que a pessoa abre; lista vazia ou nula = todas (a regra mora em `utils/permissoes.ts`) */
  abas_permitidas?: string[] | null;
  primeiro_acesso?: boolean;
  recebe_alerta_analise?: boolean;
  ultimo_login_anterior?: string | null;
  pode_autorizar_rh?: boolean;
  pode_deletar_anexos?: boolean;
  permissoes_rh?: unknown;
  permissoes_crm?: Livre;
  [outroCampo: string]: any; // any-ok: chave aberta de propósito, a sessão traz colunas que variam
};

/** o que as funções de permissão (`utils/permissoes.ts`) aceitam: a pessoa inteira, um pedaço dela (só `perfil`, `eh_dev`…), ou ninguém */
export type UsuarioParcial = Partial<UsuarioLogado> | null | undefined;
