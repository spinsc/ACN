// Leitura e gravação da configuração dos avisos das atas e dos contratos (L5, 01/12/2026, PLANO_LICITACOES_CONTRATOS.md). As regras estão em `ContratosAvisos.ts`.
// A LEITURA e a GRAVAÇÃO só passam pelas funções do banco `licitacao_alertas_config_ler` e `licitacao_alertas_config_gravar` (a tabela tem UMA linha e nenhuma política de escrita: nunca `insert` ou `update`
// direto). A leitura é de quem tem a aba Licitações e diz se a pessoa pode ajustar (Admin e Gerente de Licitações; o banco confere de novo ao gravar). A gravação é tudo ou nada, só leva as chaves que mudaram
// e confere o carimbo `atualizado_em` que a tela leu (outra pessoa que ajustou antes devolve LC002, "reler"). Leitura recusada devolve `erro`: a tela diz que não leu, nunca mostra "nenhum aviso configurado".
import { useCallback, useEffect, useRef, useState } from 'react';
import { bancoLicitacoes as supabase } from './banco';
import { explicarErroDoBanco } from './ErroDoBanco';
import type { Json } from './banco/tipos.licitacoes';
import { normalizarConfigDosAvisos, type ConfigDosAvisos } from './ContratosAvisos';

const semResposta = 'O banco não respondeu o que era esperado.';

// um tipo só (e não duas formas): o TypeScript não separa as duas formas pelo `ok` neste projeto (o mesmo motivo de `ResultadoDaGravacao` em ContratosAtasDados.ts)
export type LeituraDosAvisos = { ok: boolean; config?: ConfigDosAvisos; podeAjustar?: boolean; erro?: string; codigo?: string };
export type ResultadoDosAvisos = { ok: boolean; config?: ConfigDosAvisos; podeAjustar?: boolean; semMudanca?: boolean; erro?: string; codigo?: string; reler?: boolean };

/** Lê a configuração de agora e se esta pessoa pode ajustá-la. Quem não tem a aba Licitações recebe a recusa do banco (LC000), com a frase em português. */
export async function lerConfigDosAvisos(): Promise<LeituraDosAvisos> {
  const { data, error } = await supabase.rpc('licitacao_alertas_config_ler');
  if (error) return { ok: false, erro: explicarErroDoBanco(error) };
  const r = (data ?? null) as Record<string, unknown> | null;
  if (!r || r.ok !== true) return { ok: false, erro: String(r?.erro || semResposta), codigo: r?.codigo as string | undefined };
  const config = normalizarConfigDosAvisos(r.config);
  if (!config) return { ok: false, erro: semResposta };
  return { ok: true, config, podeAjustar: r.pode_ajustar === true };
}

/**
 * Grava só o que mudou (`payloadDosAvisos`). `atualizadoEm` é o carimbo que a tela leu: se outra pessoa ajustou depois, o banco recusa com LC002 e `reler` diz para ler de novo.
 * Gravação sem mudança nenhuma volta como `semMudanca` (o banco nem toca o carimbo). Devolve a configuração nova, para a tela se atualizar sem ler outra vez.
 */
export async function gravarConfigDosAvisos(dados: Record<string, unknown>, atualizadoEm: string | null): Promise<ResultadoDosAvisos> {
  // `atualizadoEm` nulo = sem carimbo para conferir: a função aceita (os tipos gerados só dizem `string`), por isso a anotação
  const { data, error } = await supabase.rpc('licitacao_alertas_config_gravar', { p_dados: dados as Json, p_atualizado_em: atualizadoEm as string });
  if (error) return { ok: false, erro: explicarErroDoBanco(error) };
  const r = (data ?? null) as Record<string, unknown> | null;
  if (!r || r.ok !== true) return { ok: false, erro: String(r?.erro || semResposta), codigo: r?.codigo as string | undefined, reler: !!r?.reler };
  const config = normalizarConfigDosAvisos(r.config);
  if (!config) return { ok: false, erro: semResposta };
  return { ok: true, config, podeAjustar: r.pode_ajustar === true, semMudanca: !!r.sem_mudanca };
}

/** A configuração para o cartão e para a janela: lê uma vez (quando `ativo`) e de novo quando se pede. Respostas velhas (de uma leitura que perdeu a corrida) são descartadas. */
export function useConfigDosAvisos(ativo: boolean) {
  const [config, setConfig] = useState<ConfigDosAvisos | null>(null);
  const [podeAjustar, setPodeAjustar] = useState(false);
  const [erro, setErro] = useState('');
  const [carregando, setCarregando] = useState(ativo);
  const sequencia = useRef(0);

  const recarregar = useCallback(async () => {
    const minha = ++sequencia.current;
    setCarregando(true);
    const r = await lerConfigDosAvisos();
    if (minha !== sequencia.current) return;
    if (r.ok && r.config) { setConfig(r.config); setPodeAjustar(!!r.podeAjustar); setErro(''); } else setErro(r.erro || semResposta);
    setCarregando(false);
  }, []);
  useEffect(() => { if (ativo) recarregar(); }, [ativo, recarregar]);
  // sair da tela invalida a leitura em andamento (ninguém mais vai ler o resultado)
  useEffect(() => () => { sequencia.current += 1; }, []);

  /** Depois de gravar: a configuração nova que o banco devolveu entra direto, sem ler outra vez. */
  const substituir = useCallback((c: ConfigDosAvisos) => { sequencia.current += 1; setConfig(c); setErro(''); setCarregando(false); }, []);

  return { config, podeAjustar, carregando, erro, recarregar, substituir };
}
