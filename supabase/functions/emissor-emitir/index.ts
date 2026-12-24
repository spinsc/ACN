// Supabase Edge Function — emissor-emitir
// (23/12/2026) Emissão de nota em TESTE pelo emissor de notas. Fatia F3 do plano da integração (MODULO_FISCAL/PLANO_INTEGRACAO_EMISSOR.md, só no computador do Matheus: o repositório é público).
//
// Esta função só LIGA as pontas: toda a regra (enviar com referência, perguntar antes de reenviar, ler o status, o que fazer quando algo falha) mora em `nucleo.ts`, que o teste
// (src/__tests__/regras/emissor_emitir.test.ts) roda contra um emissor de mentira. Aqui entram só o que o teste não alcança: os segredos, a rede de verdade e o banco.
// SÓ O AMBIENTE DE TESTE: o banco recusa qualquer pedido de outro ambiente (CHECK da tabela) e o núcleo nunca envia nada que não seja de teste. A produção é uma fatia à parte, com decisão do Matheus.
//
// Segredos (Supabase → Edge Functions → Secrets; NUNCA no chat, no navegador, em tabela ou no repositório), os mesmos da recepção mais um:
//   EMISSOR_TOKEN_<EMPRESA>_HOMOLOGACAO   ex.: EMISSOR_TOKEN_ACN_HOMOLOGACAO, EMISSOR_TOKEN_DETECH_HOMOLOGACAO
//   EMISSOR_URL_HOMOLOGACAO               o endereço da API do emissor no ambiente de teste (o nome do fornecedor não fica no repositório)
//   EMISSOR_WEBHOOK_SEGREDO               o valor do cabeçalho que o emissor manda no aviso (webhook) de nota que mudou
//
// Três portas (a função precisa ser implantada SEM a conferência automática do crachá, porque o aviso do emissor chega sem crachá; por isso cada porta confere por conta própria):
//   • quem tem permissão de emitir (Admin: `public.fiscal_emissao_pode_emitir()` com o crachá de quem chamou) — o botão da tela;
//   • a rotina agendada do banco, com o segredo `emissor_rotina_segredo` no cabeçalho `x-emissor-rotina` (a mesma da recepção);
//   • o aviso do emissor, com o segredo `EMISSOR_WEBHOOK_SEGREDO` no cabeçalho `x-emissor-webhook`. O corpo do aviso NUNCA é a fonte da verdade: dele só se lê a referência (`ref`),
//     e a situação vem sempre de uma consulta ao emissor. Aviso com referência desconhecida responde 200 (o emissor não deve reenviar); segredo errado responde 401.
//
// Ação (corpo JSON): { acao: "rodar" } → uma rodada (consulta o que está processando e envia o que foi pedido) e devolve o resumo.

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { rodarEmissoes, tratarAviso, resumoDaRodada, SemTempo } from "./nucleo.ts";
import type { Credenciais, Http, Repositorio } from "./nucleo.ts";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY")!;
const SUPABASE_SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

const TEMPO_DA_FUNCAO_MS = 120_000;
const TEMPO_DE_CADA_PEDIDO_MS = 25_000;

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-emissor-rotina, x-emissor-webhook",
};
const json = (corpo: unknown, status = 200) => new Response(JSON.stringify(corpo), { status, headers: { ...CORS, "Content-Type": "application/json" } });

const banco = () => createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);
type Banco = ReturnType<typeof banco>;

/** Comparação sem pressa: o tempo de resposta não conta onde o segredo errou. */
function iguais(a: string, b: string): boolean {
  if (!a || !b || a.length !== b.length) return false;
  let dif = 0;
  for (let i = 0; i < a.length; i++) dif |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return dif === 0;
}

async function podeEmitir(autorizacao: string | null): Promise<boolean> {
  if (!autorizacao) return false;
  try {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/rpc/fiscal_emissao_pode_emitir`, {
      method: "POST", headers: { apikey: SUPABASE_ANON_KEY, Authorization: autorizacao, "Content-Type": "application/json" }, body: "{}",
    });
    return r.ok && (await r.json()) === true;
  } catch { return false; }
}

async function ehARotinaDoBanco(segredoRecebido: string | null): Promise<boolean> {
  if (!segredoRecebido) return false;
  const { data } = await banco().from("emissor_rotina_segredo").select("segredo").eq("id", 1).maybeSingle();
  return iguais(String(data?.segredo || ""), segredoRecebido);
}

function ehOAvisoDoEmissor(segredoRecebido: string | null): boolean {
  return iguais((Deno.env.get("EMISSOR_WEBHOOK_SEGREDO") || "").trim(), (segredoRecebido || "").trim());
}

/** Só o ambiente de teste tem endereço e token aqui: o de produção nem é procurado. */
const credenciais: Credenciais = (empresa, ambiente) => {
  if (ambiente !== "homologacao") return null;
  if (!/^[A-Z0-9]+$/.test(empresa.toUpperCase())) return null;
  const baseDaApi = (Deno.env.get("EMISSOR_URL_HOMOLOGACAO") || "").trim();
  const token = (Deno.env.get(`EMISSOR_TOKEN_${empresa.toUpperCase()}_HOMOLOGACAO`) || "").trim();
  return baseDaApi && token ? { baseDaApi, token } : null;
};

function redeDoEmissor(limiteDaFuncao: number): Http {
  return async (p) => {
    if (Date.now() > limiteDaFuncao) throw new SemTempo("o tempo da função acabou; o que faltar fica para a próxima rodada");
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), TEMPO_DE_CADA_PEDIDO_MS);
    try {
      const r = await fetch(p.url, { method: p.metodo, headers: p.cabecalhos, body: p.corpo, signal: ctl.signal });
      const corpo = await r.text();
      return { status: r.status, texto: async () => corpo };
    } catch (e) {
      throw new Error((e as Error).name === "AbortError" ? "o emissor demorou demais para responder" : "não foi possível falar com o emissor");
    } finally { clearTimeout(t); }
  };
}

/** O banco do núcleo: cada método é uma função do banco (sempre com TODOS os parâmetros: o PostgREST acha a função pelos nomes enviados). */
function repositorio(sb: Banco): Repositorio {
  const chamar = async (nome: string, args: Record<string, unknown>) => {
    const { data, error } = await sb.rpc(nome, args);
    if (error) throw new Error(`${nome}: ${error.message}`);
    return data;
  };
  return {
    async reservarEnvios(limite) { return ((await chamar("fiscal_emissao_reservar_envios", { p_limite: limite })) as never[] | null) ?? []; },
    async reservarConsultas(limite) { return ((await chamar("fiscal_emissao_reservar_consultas", { p_limite: limite })) as never[] | null) ?? []; },
    async porRef(ref) { return (((await chamar("fiscal_emissao_por_ref", { p_ref: ref })) as never[] | null) ?? [])[0] ?? null; },
    async registrar(id, r) { await chamar("fiscal_emissao_registrar", { p_id: id, p: r }); },
  };
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  try {
    const corpo = await req.json().catch(() => ({}));
    const sb = banco();
    const limiteDaFuncao = Date.now() + TEMPO_DA_FUNCAO_MS;
    const http = redeDoEmissor(limiteDaFuncao);

    // Porta do aviso do emissor: o corpo só diz QUAL nota mudou; a situação vem da consulta.
    if (req.headers.get("x-emissor-webhook") !== null) {
      if (!ehOAvisoDoEmissor(req.headers.get("x-emissor-webhook"))) return json({ erro: "Aviso não autorizado." }, 401);
      const ref = (corpo && typeof corpo === "object" ? (corpo as Record<string, unknown>).ref : null) ?? null;
      const r = await tratarAviso(ref, { credenciais }, http, repositorio(sb));
      // 200 mesmo quando a referência não é nossa ou a consulta falhou: o emissor não precisa repetir; a rotina consulta de novo
      return json({ recebido: true, achou: r.achou, situacao: r.situacao, erro: r.erro });
    }

    const daRotina = await ehARotinaDoBanco(req.headers.get("x-emissor-rotina"));
    if (!daRotina && !(await podeEmitir(req.headers.get("authorization")))) return json({ erro: "Você não tem permissão para a emissão de teste." }, 403);
    if (corpo?.acao !== "rodar") return json({ erro: "Ação desconhecida." }, 400);

    const r = await rodarEmissoes({ credenciais }, http, repositorio(sb));
    return json({ ...r, resumo: resumoDaRodada(r) });
  } catch (e) {
    return json({ erro: (e as Error).message || "Erro inesperado na função." }, 500);
  }
});
