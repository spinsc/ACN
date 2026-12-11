// P4 das contas a pagar (11/12/2026, decisão do Matheus: "liberar gera o título"): quando o Financeiro libera a verba da viagem, nasce sozinho um título nas Contas a pagar
// (empresa = quem paga a verba, vencimento = dia da saída, credor = a equipe). Esta peça, dentro da parte do Financeiro da janela da viagem, mostra o título e onde ele está;
// quem paga a verba é programado, aprovado e baixado só nas Contas a pagar. Mudar a verba depois da liberação cancela o título (o banco refaz ao liberar de novo).
// Leitura recusada diz que não leu: nunca "sem título". As viagens liberadas antes desta fatia ficam sem título, de propósito (decisão do Matheus).
import { useEffect, useState } from 'react';
import { bancoViagens as supabase } from './banco';
import { Botao, Selo } from './Interface';
import { explicarErroDoBanco } from './ErroDoBanco';
import { abrirTituloNasContas } from './ContasAPagarEndereco';
import type { Livre } from './LivreTipos';

type TituloDaVerba = { numero: string; situacao: string; vencimento: string | null; programado_para: string | null; aprovado: boolean; pago_em: string | null; cancelado_motivo: string | null; valor: number | null };

/** O dia em que a P4 entrou: a verba liberada antes disso não tem título (decisão do Matheus); depois, a falta do título é defeito e a peça avisa em vermelho. */
export const INICIO_DO_TITULO_DA_VERBA = '2026-12-12';
const dataBR = (d: string | null | undefined) => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(d ?? '')); return m ? `${m[3]}/${m[2]}/${m[1]}` : '—'; };
const reais = (n: number | null) => (n == null ? '' : ` · ${n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}`);

/** Onde o título está, em palavras de processo. */
export function textoDoTituloDaVerba(t: TituloDaVerba): { texto: string; familia: 'ok' | 'info' | 'atencao' | 'neutro' } {
  if (t.situacao === 'pago') return { texto: `Pago em ${dataBR(t.pago_em)}`, familia: 'ok' };
  if (t.situacao === 'cancelado') return { texto: `Cancelado${t.cancelado_motivo ? `: ${t.cancelado_motivo}` : ''}`, familia: 'neutro' };
  if (t.programado_para && t.aprovado) return { texto: `Aprovado para pagar em ${dataBR(t.programado_para)}`, familia: 'ok' };
  if (t.programado_para) return { texto: `Programado para ${dataBR(t.programado_para)}, falta aprovar`, familia: 'atencao' };
  return { texto: `A pagar, vence ${dataBR(t.vencimento)}`, familia: 'info' };
}

export function TituloDaVerba({ v, podeAbrir }: { v: Livre; podeAbrir: boolean }) {
  const [titulos, setTitulos] = useState<TituloDaVerba[] | null>(null);
  const [erro, setErro] = useState('');
  const id: string | null = v?.id || null;
  const liberadaEm: string | null = v?.verba_liberada_em || null;
  useEffect(() => {
    if (!id || !liberadaEm) { setTitulos(null); return; }
    let vivo = true;
    setErro('');
    void supabase.rpc('viagem_titulos_da_verba', { p_viagem: id }).then(({ data, error }) => {
      if (!vivo) return;
      if (error) { setErro(explicarErroDoBanco(error)); setTitulos(null); return; }
      if (!Array.isArray(data)) { setErro('O banco não respondeu o que era esperado.'); setTitulos(null); return; }
      setTitulos(data as TituloDaVerba[]);
    });
    return () => { vivo = false; };
  }, [id, liberadaEm, v?.verba_total, v?.verba_liberada_valor]);

  if (!id || !liberadaEm) return null;
  if (erro) return <div className="acn-ajuda acn-txt-erro" data-titulo-da-verba="erro">Não foi possível ler o título desta verba nas Contas a pagar ({erro}).</div>;
  if (!titulos) return <div className="acn-ajuda" data-titulo-da-verba="lendo">Lendo o título da verba…</div>;
  const atual = titulos.find(t => t.situacao !== 'cancelado') || null;
  if (!atual) {
    if (titulos.length) return <div className="acn-ajuda" data-titulo-da-verba="cancelado">O título da verba ({titulos[0].numero}) foi cancelado: {titulos[0].cancelado_motivo || 'a verba mudou'}. Liberar de novo cria outro.</div>;
    if (String(liberadaEm).slice(0, 10) < INICIO_DO_TITULO_DA_VERBA) return <div className="acn-ajuda" data-titulo-da-verba="antes">Verba liberada antes de as verbas de viagem passarem pelas Contas a pagar: esta não tem título.</div>;
    return <div className="acn-ajuda acn-txt-erro" data-titulo-da-verba="falta">A verba foi liberada, mas o título não apareceu nas Contas a pagar. Use "Conferir com as notas" nas Contas a pagar ou avise quem cuida do sistema.</div>;
  }
  const s = textoDoTituloDaVerba(atual);
  return (
    <div className="acn-vg-verba-estado" data-titulo-da-verba="1">
      <Selo familia={s.familia} ponto={false}>Título {atual.numero}{reais(atual.valor)}: {s.texto}</Selo>
      {podeAbrir && <Botao pequeno variante="discreto" onClick={() => abrirTituloNasContas(atual.numero)}>Abrir nas Contas a pagar</Botao>}
      <span className="acn-ajuda">Programar, aprovar e pagar a verba é nas Contas a pagar.</span>
    </div>
  );
}
