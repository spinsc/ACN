import React, { useEffect, useState } from 'react';
import { mdiEyeOffOutline, mdiEyeOutline } from '@mdi/js';
import { bancoGeral as supabase } from './banco';
import { Botao } from './Interface';
import { FaixaVn } from './VisualNovo';
import { guardarSessao, limparSessao, EXIGIR_CRACHA } from './SessaoBanco';
import FaixaDeConexao from './FaixaDeConexao';
import './visual-novo-entrada.css';

/** O que a função de servidor `entrar` devolve. O usuário vai para o navegador como veio. */
type RespostaDaEntrada = { ok?: boolean; erro?: string; sessao?: Parameters<typeof guardarSessao>[0] | null; usuario?: unknown };

export default function LoginTab() {
  const [email, setEmail]       = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading]   = useState(false);
  const [error, setError]       = useState('');
  const [mostrarSenha, setMostrarSenha] = useState(false);
  // aviso deixado pelo App quando a pessoa foi mandada de volta para cá (trava do crachá, 17b); mostrado uma vez
  const [aviso] = useState(() => { try { const a = sessionStorage.getItem('acn_aviso_login'); if (a) sessionStorage.removeItem('acn_aviso_login'); return a || ''; } catch { return ''; } });

  // Visual novo (etapa 28, 27/12/2026): a entrada abre no claro ou no escuro que a pessoa escolheu neste computador; quem grava a escolha é o DashboardTab
  useEffect(() => { try { document.body.classList.toggle('dark', localStorage.getItem('acn-dark') === '1'); } catch { /* sem a escolha guardada, fica como está */ } }, []);

  // Etapa 16b (10/10/2026): a senha não é mais conferida aqui. O servidor confere (função `auth_login`, que compara o resumo da senha e
  // devolve o usuário SEM nenhum segredo) e faz o que o código antigo fazia aqui: zerar a senha temporária e marcar o primeiro acesso quando
  // ela foi usada, e guardar o último acesso (devolvendo o anterior). O usuário guardado no navegador tem os mesmos campos de antes.
  // O e-mail agora é comparado por igualdade, sem diferenciar maiúscula (antes era `ilike`, em que % e _ valiam como curinga).
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setMostrarSenha(false);   // enviada como texto comum, o navegador poderia guardá-la na lista de preenchimento

    try {
      // Etapa 17a (12/10/2026): quem confere é a função de servidor `entrar`, que além do usuário devolve o "crachá" do banco (sessão), guardado em SessaoBanco.ts.
      // Etapa 17b, onda 2 (22/10/2026): a conferência direta de antes (`auth_login` pela chave pública) deixou de existir — o banco não aceita mais a chave pública (só a função de servidor
      // `entrar` chama `auth_login`) e entrar sem crachá já não valia desde que a trava foi ligada. Se `entrar` não responder (rede, servidor), a pessoa vê o aviso de segurança, não um erro técnico de permissão.
      let data: RespostaDaEntrada | null = null;
      try {
        const r = await supabase.functions.invoke('entrar', { body: { email: email.trim(), senha: password } });
        if (r.error || !r.data) throw r.error || new Error('sem resposta');
        data = r.data;
      } catch {
        setError('Não foi possível concluir a entrada com segurança. Tente de novo em instantes.');
        setLoading(false); return;
      }

      if (!data?.ok) {
        // um recado só para e-mail desconhecido e senha errada: a tela não diz quem tem conta (auditoria de 23/12/2026)
        setError(data?.erro === 'inativo' ? 'Usuário inativo' : 'E-mail ou senha incorretos');
        setLoading(false); return;
      }

      // 17b: com a trava ligada, entrar SEM crachá não vale (o banco não aceitaria mais a chamada sem ele)
      if (EXIGIR_CRACHA && !(data.sessao && data.sessao.access_token)) {
        setError('Não foi possível concluir a entrada com segurança. Tente de novo em instantes.');
        setLoading(false); return;
      }
      if (data.sessao && data.sessao.access_token) guardarSessao(data.sessao); else limparSessao();   // sem crachá novo, nunca fica o de outra pessoa
      localStorage.setItem('user', JSON.stringify(data.usuario));

      // 25/11/2026 (plano de endereços e rotas): recarrega a página NO MESMO endereço. Antes ia para a raiz (`/ACN/` escrito fixo) e apagava o `#` do link que a pessoa abriu
      // antes de entrar (link → entrar → destino). Sem `#` o resultado é o de antes.
      window.location.reload();
    // any-ok: erro capturado no catch, sem forma fixa (lido por .message)
    } catch (err: any) {
      setError('Erro: ' + String(err.message).replace(/^\w*Error:\s*/, ''));   // o cliente do banco antepõe "TypeError: " ao erro de rede
    } finally {
      setLoading(false);
    }
  };

  // 26/11/2026 (decisão do usuário: o WhatsApp não é usado no sistema): saiu o "Esqueci minha senha" (a senha temporária era enviada por WhatsApp);
  // quem esquece a senha pede ao administrador, que a redefine em Admin → Usuários.

  // Visual novo (etapa 28, 27/12/2026): a marca de um lado e o formulário do outro; no celular, um embaixo do outro.
  // As classes `acn-login`, `acn-login-btn` e `acn-login-aviso` ficam: é por elas que os testes de endereço acham a entrada.
  return (
    <div className="acn-vn acn-login acn-entrada">
      <div className="acn-entrada-marca">
        <img src={import.meta.env.BASE_URL + 'logo.svg'} alt="ACN Sinal Verde" />
        <p>Sistema Operacional Unificado</p>
      </div>
      <main className="acn-entrada-lado">
        <div className="acn-entrada-caixa">
          <h1>Entrar</h1>

          {/* 26/11/2026 (B4 do plano de migração): sem internet ou servidor fora, a pessoa sabe antes de tentar entrar */}
          <FaixaDeConexao onde="login" />

          {aviso && !error && <div className="acn-login-aviso"><FaixaVn tom="atencao" titulo={aviso} /></div>}
          {error && <FaixaVn tom="ruim" titulo={error} />}

          <form onSubmit={handleLogin}>
            {/* rótulos ligados aos campos; name + autoComplete para o navegador e o gerenciador de senhas reconhecerem a entrada */}
            <label htmlFor="login-email">E-mail</label>
            <input id="login-email" type="email" name="email" autoComplete="username" value={email} onChange={e=>setEmail(e.target.value)}
              disabled={loading} className="acn-input" />
            <label htmlFor="login-senha">Senha</label>
            <div className="acn-entrada-senha">
              <input id="login-senha" type={mostrarSenha ? 'text' : 'password'} name="password" autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)}
                disabled={loading} placeholder="••••••" className="acn-input" />
              <Botao variante="discreto" icone={mostrarSenha ? mdiEyeOffOutline : mdiEyeOutline} aria-label={mostrarSenha ? 'Esconder a senha' : 'Mostrar a senha'}
                title={mostrarSenha ? 'Esconder a senha' : 'Mostrar a senha'} aria-pressed={mostrarSenha} disabled={loading} onClick={() => setMostrarSenha(v => !v)} />
            </div>
            <Botao type="submit" variante={loading ? 'secundario' : 'primario'} className="acn-login-btn" disabled={loading}>
              {loading ? 'Entrando…' : 'Entrar'}
            </Botao>
          </form>

          <p className="acn-entrada-ajuda">Esqueceu a senha? Peça ao administrador do sistema para redefini-la.</p>
          <div className="acn-entrada-rodape">
            <p>Ambiente de Produção | v24.0</p>
            <p>© 2025 ACN Sistemas</p>
          </div>
        </div>
      </main>
    </div>
  );
}
