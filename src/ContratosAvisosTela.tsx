// "Quando o sistema avisa" (L5, 01/12/2026, PLANO_LICITACOES_CONTRATOS.md): o cartão no fim da aba Contratos e Atas (o resumo dos quatro avisos, com os dias de agora) e a janela que ajusta esses dias.
// Os dias moram no banco (uma linha só, `licitacao_alertas_config`) e a rotina das 8h os lê a cada rodada: ajustar não exige mexer em código nem publicar nada. Só o Admin e o Gerente de Licitações
// ajustam (a tela só mostra o botão a quem pode; o banco confere de novo). Todo mundo que tem a aba lê o resumo. Gravar: só pela função do banco; a janela só se fecha quando o banco confirmou, e
// só leva o que mudou. Leitura recusada diz que não leu, nunca "avisos desligados".
import React, { useEffect, useRef, useState } from 'react';
import { mdiBellCogOutline, mdiBellOutline, mdiClose, mdiContentSaveOutline, mdiRestore } from '@mdi/js';
import { Botao, Faixa, Selo } from './Interface';
import Icone from './Icone';
import { CampoRotulado } from './CampoRotulado';
import { useJanelaDialogo } from './JanelaDialogo';
import { confirmar, mostrarAviso } from './Feedback';
import { gravarConfigDosAvisos, type useConfigDosAvisos } from './ContratosAvisosDados';
import {
  PADRAO_DOS_AVISOS, QUEM_RECEBE_OS_AVISOS, erroDoFormDosAvisos, formDosAvisos, formDosAvisosMudou, formEstaNosPadroes, modoDeReleituraDosAvisos, payloadDosAvisos, resumoDosAvisos,
  type ConfigDosAvisos, type FormDosAvisos,
} from './ContratosAvisos';
import './contratos.css';

/** Um aviso da janela: a caixa que liga e desliga e, embaixo, os campos dele (esmaecidos enquanto o aviso está desligado, mas ainda editáveis: os dias ficam prontos para quando ele for religado). */
function GrupoDoAviso({ titulo, ligado, aoLigar, textoDaCaixa, children }: { titulo: string; ligado: boolean; aoLigar: (v: boolean) => void; textoDaCaixa: string; children: React.ReactNode }) {
  return (
    <fieldset className="acn-ct-grupo">
      <legend>{titulo}</legend>
      <label className="acn-ct-marca"><input type="checkbox" checked={ligado} onChange={e => aoLigar(e.target.checked)} /> {textoDaCaixa}</label>
      <div className={ligado ? undefined : 'acn-ct-campo-off'}>{children}</div>
    </fieldset>
  );
}

type PropsDaJanela = {
  /** A configuração que a tela leu: o formulário parte dela e o carimbo `atualizado_em` vai junto da gravação. */
  config: ConfigDosAvisos;
  /** O banco confirmou: quem chama guarda a configuração nova e fecha a janela. */
  aoConcluir: (nova: ConfigDosAvisos) => void;
  /** Outra pessoa ajustou antes: lê de novo, sem fechar a janela nem perder o digitado (o carimbo novo chega em `config`). */
  aoAtualizar: () => void;
  aoFechar: () => void;
};

function ModalDosAvisos({ config, aoConcluir, aoAtualizar, aoFechar }: PropsDaJanela) {
  const inicial = useRef<FormDosAvisos>(formDosAvisos(config));
  const [form, setForm] = useState<FormDosAvisos>(inicial.current);
  const [erro, setErro] = useState('');
  const [releitura, setReleitura] = useState<'' | 'atualizar'>('');
  const [salvando, setSalvando] = useState(false);
  const emAcao = useRef(false);   // o clique duplo não grava duas vezes
  const caixaRef = useRef<HTMLDivElement>(null);
  const set = <K extends keyof FormDosAvisos>(k: K, v: FormDosAvisos[K]) => setForm(f => ({ ...f, [k]: v }));

  // Depois de "Ler os dados de novo" (outra pessoa ajustou antes): o que a pessoa NÃO mexeu passa a mostrar o valor de agora e o que ela mexeu fica como está; o ponto de partida passa a ser a leitura nova.
  // Sem isto, ao gravar, o campo que ela não tocou voltaria ao valor velho e desfaria, calado, o ajuste da outra pessoa (a gravação só leva o que difere da leitura de agora).
  const carimbo = useRef(config.atualizado_em);
  useEffect(() => {
    if (config.atualizado_em === carimbo.current) return;
    carimbo.current = config.atualizado_em;
    const novo = formDosAvisos(config);
    const antes = inicial.current;
    setForm(f => {
      const r: Record<string, string | boolean> = { ...f };
      (Object.keys(novo) as (keyof FormDosAvisos)[]).forEach(k => { if (f[k] === antes[k]) r[k] = novo[k]; });
      return r as FormDosAvisos;
    });
    inicial.current = novo;
  }, [config]);

  const mudou = formDosAvisosMudou(form, inicial.current);
  const pedirFechar = async () => {
    if (mudou && !await confirmar('O que foi mexido ainda não foi gravado e se perde.\nFechar mesmo assim?')) return;
    aoFechar();
  };
  useJanelaDialogo(caixaRef, { aoPedirFechar: pedirFechar });

  const salvar = async () => {
    const falta = erroDoFormDosAvisos(form);
    if (falta) { setErro(falta); setReleitura(''); return; }
    if (emAcao.current) return;
    const payload = payloadDosAvisos(form, config);
    if (!Object.keys(payload).length) { mostrarAviso('Nada mudou nos avisos.', 'ok'); aoFechar(); return; }
    emAcao.current = true; setSalvando(true); setErro(''); setReleitura('');
    try {
      const r = await gravarConfigDosAvisos(payload, config.atualizado_em);
      if (!r.ok || !r.config) { setErro(r.erro || 'O banco não confirmou a gravação.'); setReleitura(modoDeReleituraDosAvisos(r.codigo, r.reler)); return; }
      mostrarAviso(r.semMudanca ? 'Nada mudou nos avisos.' : 'Avisos ajustados. Valem a partir da próxima rodada (de segunda a sexta, às 8h).', 'ok');
      aoConcluir(r.config);
    } finally { emAcao.current = false; setSalvando(false); }
  };

  const nosPadroes = formEstaNosPadroes(form);

  return (
    <div className="modal-overlay acn-vn acn-lic-overlay acn-ct-ov">
      <div ref={caixaRef} className="modal-box acn-modal-cadastro acn-lic-jan acn-ct-form acn-ct-avisos-janela" role="dialog" aria-modal="true" aria-label="Ajustar os avisos das atas e dos contratos" tabIndex={-1}>
        <div className="acn-modal-cab">
          <span className="modal-title"><Icone path={mdiBellCogOutline} size={18} />Ajustar os avisos das atas e dos contratos</span>
          <Botao variante="discreto" pequeno icone={mdiClose} title="Fechar" aria-label="Fechar" onClick={pedirFechar} />
        </div>

        <div className="acn-modal-corpo acn-form-cheio">
          <p className="acn-ajuda acn-ct-origem">
            Escolha quantos dias antes de cada data o sistema avisa. Mudar os dias vale a partir da próxima rodada dos avisos (de segunda a sexta, às 8h): o aviso que deixar de valer pelos novos dias some sozinho
            e um dia novo gera um aviso novo. {QUEM_RECEBE_OS_AVISOS}
          </p>

          {erro && (
            <Faixa tom="erro" acao={releitura === 'atualizar' ? <Botao pequeno onClick={() => { setErro(''); setReleitura(''); aoAtualizar(); }}>Ler os dados de novo</Botao> : undefined}>{erro}</Faixa>
          )}

          <GrupoDoAviso titulo="Fim da vigência" ligado={form.vigencia_ativo} aoLigar={v => set('vigencia_ativo', v)} textoDaCaixa="Avisar quando a vigência de uma ata ou de um contrato estiver chegando ao fim">
            <CampoRotulado rotulo="Quantos dias antes do fim" dica={<span className="acn-ajuda">De 1 a 4 números, entre 1 e 365, separados por vírgula ou "e". Cada número é uma etapa do aviso e tem o seu "Já cuidei".</span>}>{id => (
              <input id={id} className="acn-input acn-ct-dias" value={form.vigencia_dias} maxLength={40} autoComplete="off" placeholder="60, 30 e 7" onChange={e => set('vigencia_dias', e.target.value)} />
            )}</CampoRotulado>
          </GrupoDoAviso>

          <GrupoDoAviso titulo="Entrega dos empenhos" ligado={form.entrega_ativo} aoLigar={v => set('entrega_ativo', v)} textoDaCaixa="Avisar quando a data limite de entrega de um empenho que ainda deve item estiver chegando">
            <CampoRotulado rotulo="Quantos dias antes da data limite" dica={<span className="acn-ajuda">De 1 a 4 números, entre 1 e 180, separados por vírgula ou "e".</span>}>{id => (
              <input id={id} className="acn-input acn-ct-dias" value={form.entrega_dias} maxLength={40} autoComplete="off" placeholder="15 e 5" onChange={e => set('entrega_dias', e.target.value)} />
            )}</CampoRotulado>
          </GrupoDoAviso>

          <GrupoDoAviso titulo="Ata ou contrato sem nenhum empenho" ligado={form.sem_empenho_ativo} aoLigar={v => set('sem_empenho_ativo', v)} textoDaCaixa="Avisar quando a ata ou o contrato em vigor está perto do fim e ainda não tem nenhum empenho">
            <CampoRotulado rotulo="A partir de quantos dias antes do fim" dica={<span className="acn-ajuda">Um número entre 1 e 365. É um aviso só por ata ou contrato, até o primeiro empenho ser registrado.</span>}>{id => (
              <input id={id} className="acn-input acn-ct-qtd" inputMode="numeric" value={form.sem_empenho_dias} maxLength={3} autoComplete="off" onChange={e => set('sem_empenho_dias', e.target.value)} />
            )}</CampoRotulado>
          </GrupoDoAviso>

          <GrupoDoAviso titulo="Pagamento atrasado" ligado={form.pagamento_ativo} aoLigar={v => set('pagamento_ativo', v)} textoDaCaixa="Avisar quando uma nota fiscal fica sem pagamento depois do dia previsto">
            <CampoRotulado rotulo="Tolerância depois do dia previsto (dias)" dica={<span className="acn-ajuda">De 0 a 60. Com 0 o aviso chega no dia seguinte ao previsto. É um aviso só por ata ou contrato, com a lista das notas atrasadas (sem valores).</span>}>{id => (
              <input id={id} className="acn-input acn-ct-qtd" inputMode="numeric" value={form.pagamento_tolerancia_dias} maxLength={2} autoComplete="off" onChange={e => set('pagamento_tolerancia_dias', e.target.value)} />
            )}</CampoRotulado>
          </GrupoDoAviso>

          <fieldset className="acn-ct-grupo">
            <legend>Depois da data</legend>
            <CampoRotulado rotulo="Quantos dias o aviso continua depois da data" dica={<span className="acn-ajuda">Vale para a vigência, a entrega e a ata sem empenho. Com 0 o aviso para na própria data. De 0 a 60.</span>}>{id => (
              <input id={id} className="acn-input acn-ct-qtd" inputMode="numeric" value={form.dias_apos} maxLength={2} autoComplete="off" onChange={e => set('dias_apos', e.target.value)} />
            )}</CampoRotulado>
          </fieldset>
        </div>

        <div className="acn-modal-rodape acn-ct-rodape-empenho">
          <Botao variante="primario" icone={mdiContentSaveOutline} onClick={salvar} disabled={salvando}>{salvando ? 'Salvando...' : 'Salvar os avisos'}</Botao>
          <Botao onClick={pedirFechar}>Cancelar</Botao>
          {!nosPadroes && <Botao data-acn-altera variante="discreto" icone={mdiRestore} onClick={() => { setForm(formDosAvisos(PADRAO_DOS_AVISOS)); setErro(''); setReleitura(''); }} disabled={salvando} title="Põe no formulário os dias de partida (60, 30 e 7 · 15 e 5 · 15 · 60 · 0); só vale depois de salvar">Voltar aos padrões</Botao>}
          <span className="acn-ct-rodape-espaco" />
        </div>
      </div>
    </div>
  );
}

/** O cartão do fim da aba: o que cada aviso faz com os dias de agora e, para quem pode, o botão que abre a janela de ajuste. */
export function CartaoDosAvisos({ leitura }: { leitura: ReturnType<typeof useConfigDosAvisos> }) {
  const { config, podeAjustar, carregando, erro, recarregar, substituir } = leitura;
  const [aberto, setAberto] = useState(false);

  return (
    <section className="sec-card acn-ct-cartao acn-ct-avisos-cartao" aria-label="Quando o sistema avisa">
      <div className="acn-ct-avisos-cab">
        <h3 className="acn-ct-subtitulo"><Icone path={mdiBellOutline} size={16} />Quando o sistema avisa</h3>
        {config && podeAjustar && <Botao pequeno icone={mdiBellCogOutline} onClick={() => setAberto(true)}>Ajustar os avisos</Botao>}
      </div>

      {erro ? (
        <Faixa tom="erro" acao={<Botao pequeno onClick={recarregar}>Tentar de novo</Botao>}>Não foi possível ler quando o sistema avisa ({erro}). Isso não quer dizer que os avisos estejam desligados.</Faixa>
      ) : !config ? (
        <div className="acn-empty">{carregando ? 'Carregando...' : '—'}</div>
      ) : (
        <>
          <ul className="acn-ct-avisos-lista">
            {resumoDosAvisos(config).map(l => (
              <li key={l.id} className={l.ativo ? undefined : 'acn-ct-aviso-off'}>
                <strong>{l.titulo}{!l.ativo && <Selo familia="neutro" ponto={false}>Desligado</Selo>}</strong>
                <span className="acn-ajuda">{l.texto}</span>
              </li>
            ))}
          </ul>
          <p className="acn-ajuda">{QUEM_RECEBE_OS_AVISOS}</p>
          <p className="acn-ajuda">
            {config.atualizado_por_nome ? `Os dias foram ajustados por ${config.atualizado_por_nome} em ${new Date(config.atualizado_em).toLocaleDateString('pt-BR')}.` : 'Valem os dias de partida: ninguém os ajustou ainda.'}
            {!podeAjustar ? ' Só o Admin e o Gerente de Licitações ajustam os dias.' : ''}
          </p>
        </>
      )}

      {aberto && config && <ModalDosAvisos config={config} aoConcluir={nova => { substituir(nova); setAberto(false); }} aoAtualizar={recarregar} aoFechar={() => setAberto(false)} />}
    </section>
  );
}
