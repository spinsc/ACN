// No alto da janela "Editar a OP" de uma OP devolvida ao Comercial: por que voltou e o que ainda falta (PLANO_COMERCIAL 6.1, 25/12/2026).
// O que falta é calculado sobre o que está no formulário agora (ainda sem salvar), pela mesma conta que o reenvio faz no banco (camposQueFaltam).
import { useEffect, useState } from 'react';
import { camposQueFaltam, listaEmTexto } from './OpObrigatorios';
import { lerDevolucoes } from './ReenvioDaDevolvida';
import { destinoDaDevolucao, motivoDaDevolucao } from './ReenvioRegras';
import type { DevolucaoDaOp } from './ReenvioRegras';
import { EVENTO_RESPOSTAS_SALVAS } from './PerguntasDaOpComercial';
import { FaixaVn } from './VisualNovo';
import type { Opl } from './OpTipo';

/** A OP com o que a pessoa já digitou na janela, no formato que a conferência lê. */
function comOFormulario(opl: Opl, form: Record<string, unknown> | null | undefined): Opl {
  const f = form || {};
  const texto = (k: string) => (f[k] === undefined ? opl[k] : (String(f[k] ?? '').trim() || null));
  const soma = String(f.somar_frete ?? opl.somar_frete ?? '');
  return {
    ...opl,
    fluxo_entrega: texto('fluxo_entrega'), tipo_projeto: texto('tipo_projeto'), origem_venda: texto('origem_venda'),
    veiculo_id: texto('veiculo_id'), frete_responsavel: texto('frete_responsavel'),
    somar_frete: soma === '' ? null : soma === 'true',
    destino_cep: texto('destino_cep'), destino_cidade: texto('destino_cidade'), destino_uf: texto('destino_uf'),
    destino_logradouro: texto('destino_logradouro'), destino_numero: texto('destino_numero'), destino_bairro: texto('destino_bairro'),
    destino_complemento: texto('destino_complemento'), destino_destinatario: texto('destino_destinatario'), destino_telefone: texto('destino_telefone'),
  };
}

export function DevolucaoNaEdicao({ opl, form }: { opl: Opl; form: Record<string, unknown> | null | undefined }) {
  const [dev, setDev] = useState<DevolucaoDaOp | null | undefined>(undefined);   // undefined = ainda lendo; null = ninguém registrou
  const [erroDev, setErroDev] = useState('');
  const [faltam, setFaltam] = useState<string[] | null>(null);
  const [erroFaltam, setErroFaltam] = useState('');
  const [volta, setVolta] = useState(0);

  useEffect(() => {
    let vale = true;
    void lerDevolucoes([opl.id]).then((r) => { if (vale) { setErroDev(r.erro); setDev(r.porOp ? r.porOp[opl.id] ?? null : undefined); } });
    return () => { vale = false; };
  }, [opl.id]);

  useEffect(() => {
    const releia = () => setVolta((v) => v + 1);
    window.addEventListener(EVENTO_RESPOSTAS_SALVAS, releia);
    return () => window.removeEventListener(EVENTO_RESPOSTAS_SALVAS, releia);
  }, []);

  const atual = comOFormulario(opl, form);
  // a conferência lê o cadastro e a estrutura no banco: só repete quando muda o que ela olha, e um instante depois de a pessoa parar de digitar
  const chave = JSON.stringify([atual.fluxo_entrega, atual.tipo_projeto, atual.origem_venda, atual.veiculo_id, atual.frete_responsavel, atual.somar_frete,
    atual.destino_cep, atual.destino_cidade, atual.destino_uf, atual.destino_logradouro, atual.destino_numero, atual.destino_bairro, atual.destino_complemento, atual.destino_destinatario, atual.destino_telefone, volta]);
  useEffect(() => {
    let vale = true;
    const t = setTimeout(() => {
      void camposQueFaltam(atual)
        .then((l) => { if (vale) { setFaltam(l); setErroFaltam(''); } })
        .catch((e: unknown) => { if (vale) setErroFaltam(e instanceof Error ? e.message : 'falha na leitura'); });
    }, 500);
    return () => { vale = false; clearTimeout(t); };
  }, [chave]);

  const destino = destinoDaDevolucao(atual, dev || null);
  const quando = dev?.data_hora ? new Date(dev.data_hora).toLocaleDateString('pt-BR') : '';
  const titulo = erroDev || dev === undefined ? 'Devolvida ao Comercial'
    : dev ? `Devolvida pelo ${dev.setor || 'setor não registrado'}${dev.usuario_nome ? ` · ${dev.usuario_nome}` : ''}${quando ? ` · ${quando}` : ''}`
      : 'Devolvida ao Comercial (quem devolveu não está registrado)';
  return (
    <div data-teste="devolucao-na-edicao">
      <FaixaVn tom="ruim" titulo={titulo}>
        <div>Motivo: {motivoDaDevolucao(opl)}</div>
        {erroDev ? null : destino.setor === 'Fiscal'
          ? <div>Ao reenviar, abre a conferência dos dados de faturamento.</div>
          : erroFaltam ? <div>Não foi possível conferir o que falta ({erroFaltam}).</div>
            : faltam === null ? <div>Conferindo o que falta…</div>
              : faltam.length ? <div data-teste="o-que-falta"><b>Falta:</b> {listaEmTexto(faltam)}.</div>
                : <div data-teste="o-que-falta">Nada mais falta: dá para reenviar para {destino.para}.</div>}
        {erroDev && <div>Não foi possível ler quem devolveu ({erroDev}). Para reenviar, abra a lista de novo.</div>}
      </FaixaVn>
    </div>
  );
}
