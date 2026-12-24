// Supabase Edge Function — emissor-recebidas
// (23/12/2026) Recepção das notas que os fornecedores emitiram contra a ACN e a DETECH, entregues pelo emissor de notas. Desde 24/12/2026 também os conhecimentos de frete
// (CT-e) e as notas de serviço nacionais (NFS-e). Fatia F1 do plano da integração
// (MODULO_FISCAL/PLANO_INTEGRACAO_EMISSOR.md, só no computador do Matheus: o repositório é público).
//
// Esta função só LIGA as pontas: toda a regra (ler a lista por versão, dar ciência, buscar o XML, o que fazer quando algo falha) mora em `nucleo.ts`, que o teste
// (src/__tests__/regras/emissor_recebidas.test.ts) roda contra um emissor de mentira. Aqui entram só o que o teste não alcança: os segredos, a rede de verdade e o banco.
// O que ela GRAVA é a espera (`emissor_documentos`): quem grava a nota de entrada de verdade é a tela, pela mesma porta de quem solta o XML.
//
// Segredos (Supabase → Edge Functions → Secrets; NUNCA no chat, no navegador, em tabela ou no repositório): um token por empresa e por ambiente, com o nome
//   EMISSOR_TOKEN_<EMPRESA>_<AMBIENTE>   ex.: EMISSOR_TOKEN_ACN_HOMOLOGACAO, EMISSOR_TOKEN_ACN_PRODUCAO, EMISSOR_TOKEN_DETECH_HOMOLOGACAO, EMISSOR_TOKEN_DETECH_PRODUCAO
// O endereço da API do emissor em cada ambiente também é segredo: EMISSOR_URL_HOMOLOGACAO e EMISSOR_URL_PRODUCAO (o nome do fornecedor não fica no repositório, que é público).
// O certificado digital NÃO passa por aqui: fica guardado no emissor, enviado pelo Matheus direto no painel dele.
//
// Quem pode chamar (o gate "verify_jwt" sozinho também aceita a chave pública do navegador, então a função repete a pergunta):
//   • quem tem a aba Fiscal (ou é Admin): `public.emissor_pode_rodar()` com o crachá de quem chamou — o botão "Ler agora";
//   • a rotina agendada do banco, com o segredo `emissor_rotina_segredo` no cabeçalho `x-emissor-rotina`.
//
// Ação (corpo JSON): { acao: "rodar", empresa?: "ACN" }  → lê as empresas LIGADAS (ou só a pedida) e devolve { resultados: [...] }.
// Nada fica ligado sozinho: toda empresa nasce com `receber = false` e só o Admin liga (emissor_empresa_gravar).

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { rodarEmpresa, resumoDaRodada } from "./nucleo.ts";
import type { Ambiente, Http, Repositorio } from "./nucleo.ts";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY")!;
const SUPABASE_SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

/** A função do Supabase tem tempo limitado: passou disso, a rodada para (o resto segue na seguinte, nada se perde). */
const TEMPO_DA_FUNCAO_MS = 120_000;
const TEMPO_DE_CADA_PEDIDO_MS = 25_000;

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-emissor-rotina",
};
const json = (corpo: unknown, status = 200) => new Response(JSON.stringify(corpo), { status, headers: { ...CORS, "Content-Type": "application/json" } });

const banco = () => createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);
type Banco = ReturnType<typeof banco>;

async function podeRodar(autorizacao: string | null): Promise<boolean> {
  if (!autorizacao) return false;
  try {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/rpc/emissor_pode_rodar`, {
      method: "POST", headers: { apikey: SUPABASE_ANON_KEY, Authorization: autorizacao, "Content-Type": "application/json" }, body: "{}",
    });
    return r.ok && (await r.json()) === true;
  } catch { return false; }
}

/** A rotina agendada prova quem é com o segredo guardado no banco (só o servidor o lê). Comparação sem pressa para não vazar por tempo. */
async function ehARotinaDoBanco(segredoRecebido: string | null): Promise<boolean> {
  if (!segredoRecebido) return false;
  const { data } = await banco().from("emissor_rotina_segredo").select("segredo").eq("id", 1).maybeSingle();
  const esperado = String(data?.segredo || "");
  if (!esperado || esperado.length !== segredoRecebido.length) return false;
  let dif = 0;
  for (let i = 0; i < esperado.length; i++) dif |= esperado.charCodeAt(i) ^ segredoRecebido.charCodeAt(i);
  return dif === 0;
}

/** O endereço da API do emissor em cada ambiente também é segredo da função: o nome do fornecedor não fica escrito no repositório (público). */
function urlDo(ambiente: Ambiente): string {
  return (Deno.env.get(ambiente === "producao" ? "EMISSOR_URL_PRODUCAO" : "EMISSOR_URL_HOMOLOGACAO") || "").trim();
}

function tokenDa(empresa: string, ambiente: Ambiente): string {
  if (!/^[A-Z0-9]+$/.test(empresa.toUpperCase())) return "";
  return (Deno.env.get(`EMISSOR_TOKEN_${empresa.toUpperCase()}_${ambiente === "producao" ? "PRODUCAO" : "HOMOLOGACAO"}`) || "").trim();
}

/** A rede de verdade: um pedido por vez, com tempo máximo, e a resposta já lida por inteiro (o núcleo lê o texto depois). */
function redeDoEmissor(limiteDaFuncao: number): Http {
  return async (p) => {
    if (Date.now() > limiteDaFuncao) throw new Error("o tempo da função acabou; o que faltar fica para a próxima rodada");
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), TEMPO_DE_CADA_PEDIDO_MS);
    try {
      const r = await fetch(p.url, { method: p.metodo, headers: p.corpo ? { ...p.cabecalhos, "Content-Type": "application/json" } : p.cabecalhos, body: p.corpo, signal: ctl.signal });
      const corpo = await r.text();
      return { status: r.status, cabecalho: (n: string) => r.headers.get(n), texto: async () => corpo };
    } catch (e) {
      throw new Error((e as Error).name === "AbortError" ? "o emissor demorou demais para responder" : "não foi possível falar com o emissor");
    } finally { clearTimeout(t); }
  };
}

/** O banco do núcleo: cada método é uma função do banco (sempre com TODOS os parâmetros, `null` explícito: o PostgREST acha a função pelos nomes enviados). */
function repositorio(sb: Banco, ambiente: Ambiente): Repositorio {
  const chamar = async (nome: string, args: Record<string, unknown>) => {
    const { data, error } = await sb.rpc(nome, args);
    if (error) throw new Error(`${nome}: ${error.message}`);
    return data;
  };
  return {
    async gravarDocumentos(docs) { await chamar("emissor_documentos_gravar", { p_ambiente: ambiente, p_docs: docs }); },
    async avancarVersao(empresa, versao) { await chamar("emissor_versao_avancar", { p_empresa: empresa, p_ambiente: ambiente, p_versao: versao }); },
    async semCiencia(empresa, limite) { return ((await chamar("emissor_sem_ciencia", { p_empresa: empresa, p_ambiente: ambiente, p_limite: limite })) as string[] | null) ?? []; },
    async registrarCiencia(empresa, chave, r) {
      await chamar("emissor_registrar_ciencia", { p_empresa: empresa, p_ambiente: ambiente, p_chave: chave, p_ok: r.ok, p_erro: r.erro, p_definitivo: r.definitivo });
    },
    async semXml(empresa, limite) { return ((await chamar("emissor_sem_xml", { p_empresa: empresa, p_ambiente: ambiente, p_limite: limite })) as string[] | null) ?? []; },
    async gravarXml(empresa, chave, xml) { await chamar("emissor_gravar_xml", { p_empresa: empresa, p_ambiente: ambiente, p_chave: chave, p_xml: xml }); },
    async registrarTentativaDeXml(empresa, chave, erro) { await chamar("emissor_registrar_tentativa_xml", { p_empresa: empresa, p_ambiente: ambiente, p_chave: chave, p_erro: erro }); },
    async avancarVersaoDoTipo(empresa, tipo, versao) { await chamar("emissor_versao_avancar_tipo", { p_empresa: empresa, p_ambiente: ambiente, p_tipo: tipo, p_versao: versao }); },
    async semXmlDoTipo(empresa, tipo, limite) { return ((await chamar("emissor_sem_xml_tipo", { p_empresa: empresa, p_ambiente: ambiente, p_tipo: tipo, p_limite: limite })) as string[] | null) ?? []; },
    async registrarLeitura(empresa, r) {
      await chamar("emissor_registrar_leitura", { p_empresa: empresa, p_ambiente: ambiente, p_ok: r.ok, p_erro: r.erro, p_versao: r.versao, p_resumo: r.resumo, p_chamadas: r.chamadas });
    },
  };
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  try {
    const corpo = await req.json().catch(() => ({}));
    const daRotina = await ehARotinaDoBanco(req.headers.get("x-emissor-rotina"));
    if (!daRotina && !(await podeRodar(req.headers.get("authorization")))) return json({ erro: "Você não tem permissão para ler as notas do emissor." }, 403);
    if (corpo?.acao !== "rodar") return json({ erro: "Ação desconhecida." }, 400);

    const sb = banco();
    let consulta = sb.from("emissor_empresas").select("empresa").eq("receber", true);
    if (typeof corpo.empresa === "string" && corpo.empresa) consulta = consulta.eq("empresa", corpo.empresa);
    const { data: ligadas, error: erroLigadas } = await consulta;
    if (erroLigadas) return json({ erro: `Não foi possível ler a configuração do emissor: ${erroLigadas.message}` }, 500);
    if (!ligadas?.length) return json({ resultados: [], aviso: "Nenhuma empresa está ligada para receber." });

    const { data: perfis, error: erroPerfis } = await sb.from("fiscal_emitentes").select("codigo, cnpj").in("codigo", ligadas.map((l: { empresa: string }) => l.empresa));
    if (erroPerfis) return json({ erro: `Não foi possível ler o perfil das empresas: ${erroPerfis.message}` }, 500);
    const cnpjDe = new Map((perfis || []).map((p: { codigo: string; cnpj: string | null }) => [p.codigo, p.cnpj || ""]));

    const limiteDaFuncao = Date.now() + TEMPO_DA_FUNCAO_MS;
    const http = redeDoEmissor(limiteDaFuncao);
    const resultados: Record<string, unknown>[] = [];
    for (const { empresa } of ligadas as { empresa: string }[]) {
      // a trava vem ANTES de ler a configuração: só quem a pegou lê a versão e roda, e ninguém roda a mesma empresa duas vezes ao mesmo tempo
      const { data: entrou, error: erroTrava } = await sb.rpc("emissor_rodada_iniciar", { p_empresa: empresa });
      if (erroTrava) { resultados.push({ empresa, ok: false, erro: `Não foi possível iniciar a rodada: ${erroTrava.message}` }); continue; }
      if (!entrou) { resultados.push({ empresa, ok: true, pulada: true, resumo: `${empresa}: já tem uma rodada em andamento (ou foi desligada).` }); continue; }
      const { data: cfg, error: erroCfg } = await sb.from("emissor_empresas").select("ambiente, ciencia_automatica, versao_lida, receber_cte, receber_nfse, versao_cte, versao_nfse").eq("empresa", empresa).maybeSingle();
      const ambiente = (cfg?.ambiente === "producao" ? "producao" : "homologacao") as Ambiente;
      const repo = repositorio(sb, ambiente);
      try {
        if (erroCfg || !cfg) throw new Error(`Não foi possível ler a configuração de ${empresa}.`);
        const r = await rodarEmpresa({
          empresa, cnpj: cnpjDe.get(empresa) || "", baseDaApi: urlDo(ambiente), token: tokenDa(empresa, ambiente),
          cienciaAutomatica: cfg.ciencia_automatica === true, versaoAtual: Number(cfg.versao_lida) || 0,
          // frete e serviço: cada um com a sua chave e o seu cursor (o Admin desliga o que não usar)
          extras: { ...(cfg.receber_cte === true ? { cte: Number(cfg.versao_cte) || 0 } : {}), ...(cfg.receber_nfse === true ? { nfse: Number(cfg.versao_nfse) || 0 } : {}) },
        }, http, repo);
        resultados.push({ ...r, resumo: resumoDaRodada(r) });
      } catch (e) {
        // o núcleo não lança; se algo escapou, a rodada é fechada como falha (isso também solta a trava de "rodando")
        const msg = (e as Error).message || "falha desconhecida";
        await repo.registrarLeitura(empresa, { ok: false, erro: msg, versao: Number(cfg?.versao_lida) || 0, resumo: `${empresa}: ${msg}`, chamadas: 0 }).catch(() => {});
        resultados.push({ empresa, ok: false, erro: msg });
      }
    }
    return json({ resultados });
  } catch (e) {
    return json({ erro: (e as Error).message || "Erro inesperado na função." }, 500);
  }
});
