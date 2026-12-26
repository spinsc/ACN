// A janela de cadastro e de edição da ata ou do contrato (L2, 30/11/2026, PLANO_LICITACOES_CONTRATOS.md).
// Cadastrar: nasce de uma licitação Vencida e já vem preenchida com o que ela sabe (empresa, tipo, fluxo, destino, regra do prazo); daí em diante o instrumento manda.
// Gravar: só pela função do banco (`gravarInstrumento`), que confere a licitação, a trava de quem mexeu antes e o "Ver valores". A janela só se fecha quando o banco confirmou.
// L4a (30/11/2026): com aditivo de PRAZO ativo o fim da vigência vem dos aditivos e o campo fica travado (o banco também recusa a mudança, LI023): a janela lê os aditivos ao abrir (só ao editar).
import React, { useRef, useState } from 'react';
import { mdiClose, mdiContentSaveOutline, mdiFileDocumentPlusOutline, mdiFileDocumentEditOutline } from '@mdi/js';
import { Botao, Faixa } from './Interface';
import Icone from './Icone';
import { CampoRotulado } from './CampoRotulado';
import { CampoMoeda } from './CampoMoeda';
import { useJanelaDialogo } from './JanelaDialogo';
import { useUsuariosParticipar } from './Participantes';
import { confirmar } from './Feedback';
import { FLUXOS } from './FluxoEntrega';
import { gravarInstrumento, lerInstrumentoPorCodigo } from './ContratosAtasDados';
import { useDetalheDoInstrumento } from './ContratosItensDados';
import { travaDaVigencia } from './ContratosAditivos';
import {
  ESFERAS, EMPRESAS_DO_INSTRUMENTO, SITUACOES_DO_INSTRUMENTO, TIPOS_DE_INSTRUMENTO,
  erroDoFormulario, formDaLicitacao, formDoInstrumento, formMudou, nomeDoInstrumento, payloadDoFormulario,
  type FormInstrumento, type Instrumento,
} from './ContratosAtas';
import './contratos.css';
import './visual-novo-licitacoes.css';
import type { Licitacao } from './DominioTipos';
import type { Livre } from './LivreTipos';

type Props = {
  /** A licitação de origem (quem cadastra) ou a do instrumento que se edita. */
  licitacao: Livre;
  /** Sem ele, cadastra um instrumento novo; com ele, edita. */
  instrumento?: Instrumento | null;
  /** A pessoa vê valores? Só então o valor global aparece e vai ao banco. */
  verValores: boolean;
  /** Quando o banco confirmou: a linha gravada, já relida. */
  aoSalvar: (linha: Instrumento) => void;
  aoFechar: () => void;
};

export function FormularioInstrumento({ licitacao, instrumento, verValores, aoSalvar, aoFechar }: Props) {
  const editando = !!instrumento;
  const inicial = useRef<FormInstrumento>(editando ? formDoInstrumento(instrumento!) : formDaLicitacao(licitacao));
  const [form, setForm] = useState<FormInstrumento>(inicial.current);
  const [carimbo, setCarimbo] = useState<string | null>(instrumento?.atualizado_em ?? null);
  const [erro, setErro] = useState('');
  const [precisaReler, setPrecisaReler] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const emAcao = useRef(false);   // o clique duplo não grava duas vezes
  const { usuarios } = useUsuariosParticipar();
  const caixaRef = useRef<HTMLDivElement>(null);
  const set = <K extends keyof FormInstrumento>(k: K, v: FormInstrumento[K]) => setForm(f => ({ ...f, [k]: v }));
  // L4a: só ao editar se lê (o cadastro de uma ata nova não tem aditivo). Enquanto lê, ou se a leitura falha, o campo segue livre: o banco recusa a mudança do fim da vigência de quem tem aditivo de prazo.
  const { detalhe: leituraDaAta, erro: erroDaLeitura } = useDetalheDoInstrumento(editando ? instrumento!.id : null);
  const trava = editando && leituraDaAta ? travaDaVigencia(leituraDaAta.aditivos, instrumento!.vigencia_fim) : { travada: false, texto: '' };

  // janela de verdade para o teclado; com algo digitado o Esc pergunta antes, o X fecha como sempre (o mesmo padrão da Nova Licitação)
  useJanelaDialogo(caixaRef, { aoPedirFechar: async () => {
    if (formMudou(form, inicial.current) && !await confirmar('O que foi digitado ainda não foi gravado e se perde.\nFechar mesmo assim?')) return;
    aoFechar();
  } });

  const salvar = async () => {
    const falta = erroDoFormulario(form);
    if (falta) { setErro(falta); return; }
    if (emAcao.current) return;
    emAcao.current = true; setSalvando(true); setErro('');
    try {
      const r = await gravarInstrumento(editando ? instrumento!.id : null, payloadDoFormulario(form, verValores, editando ? undefined : licitacao.id), carimbo);
      if (!r.ok || !r.id) { setErro(r.erro || 'O banco não confirmou a gravação.'); setPrecisaReler(!!r.reler); return; }
      // o banco devolve só o código e o carimbo: a linha inteira é lida de novo, para a tela mostrar o que ficou gravado (não o que foi digitado)
      const lida = await lerInstrumentoPorCodigo(r.id, verValores);
      if (!lida.registro) {
        setErro(`Gravei, mas não consegui reler a ${nomeDoInstrumento({ tipo: form.tipo as Instrumento['tipo'], numero: form.numero })} para mostrar (${lida.erro || 'não achei'}). Feche e abra a lista de novo.`);
        return;
      }
      aoSalvar(lida.registro as Instrumento);
    } finally { emAcao.current = false; setSalvando(false); }
  };

  /** Outra pessoa mexeu: lê a versão de agora e põe no formulário (perde o que foi digitado, depois de perguntar). */
  const lerDeNovo = async () => {
    if (!await confirmar('Ler a versão de agora e descartar o que você digitou aqui?')) return;
    const lida = await lerInstrumentoPorCodigo(instrumento!.id, verValores);
    if (!lida.registro) { setErro(lida.erro ? `Não foi possível ler de novo (${lida.erro}).` : 'Esta ata ou contrato não existe mais, ou você não tem acesso a ela.'); return; }
    const novo = formDoInstrumento(lida.registro as Instrumento);
    inicial.current = novo; setForm(novo); setCarimbo((lida.registro as Instrumento).atualizado_em); setErro(''); setPrecisaReler(false);
  };

  const titulo = editando ? `Editar ${nomeDoInstrumento(instrumento!)}` : 'Cadastrar ata ou contrato';
  const ehAta = form.tipo === 'ata_srp';
  const nomesDeUsuarios = Array.from(new Set(usuarios.map((u) => String(u.nome).trim()))).sort((a, b) => a.localeCompare(b, 'pt-BR'));
  // o responsável gravado pode ser de alguém que saiu da lista de ativos: continua aparecendo, para o campo não "esquecer" quem estava
  if (form.responsavel_nome && !nomesDeUsuarios.includes(form.responsavel_nome)) nomesDeUsuarios.unshift(form.responsavel_nome);

  return (
    <div className="modal-overlay acn-vn acn-lic-overlay acn-ct-ov">
      <div ref={caixaRef} className="modal-box acn-modal-cadastro acn-lic-jan acn-ct-form" role="dialog" aria-modal="true" aria-label={titulo} tabIndex={-1}>
        <div className="acn-modal-cab">
          <span className="modal-title"><Icone path={editando ? mdiFileDocumentEditOutline : mdiFileDocumentPlusOutline} size={18} />{titulo}</span>
          <Botao variante="discreto" pequeno icone={mdiClose} title="Fechar" aria-label="Fechar" onClick={aoFechar} />
        </div>

        <div className="acn-modal-corpo acn-form-cheio">
          <p className="acn-ajuda acn-ct-origem">
            Da licitação <strong>{licitacao?.numero || '—'}</strong>{licitacao?.nome_projeto ? ` · ${licitacao.nome_projeto}` : ''}.
            {!editando && ' Já vem preenchido com o que a licitação sabe; daqui em diante é a ata ou o contrato que vale.'}
          </p>

          {erro && <Faixa tom="erro" acao={precisaReler ? <Botao pequeno onClick={lerDeNovo}>Ler de novo</Botao> : undefined}>{erro}</Faixa>}

          <div className="acn-grade-2 acn-ct-grade">
            <CampoRotulado rotulo="Tipo *">{id => (
              <select id={id} className="acn-input acn-lic-cheio" value={form.tipo} onChange={e => set('tipo', e.target.value)}>
                <option value="">— Escolha —</option>
                {TIPOS_DE_INSTRUMENTO.map(t => <option key={t.valor} value={t.valor}>{t.rotulo}</option>)}
              </select>
            )}</CampoRotulado>
            <CampoRotulado rotulo="Número *">{id => (
              <input id={id} className="acn-input acn-lic-cheio" value={form.numero} onChange={e => set('numero', e.target.value)} placeholder="Ex.: 012/2026" autoComplete="off" />
            )}</CampoRotulado>
            <CampoRotulado rotulo="Empresa que fatura *">{id => (
              <select id={id} className="acn-input acn-lic-cheio" value={form.empresa} onChange={e => set('empresa', e.target.value)}>
                <option value="">— Escolha —</option>
                {EMPRESAS_DO_INSTRUMENTO.map(x => <option key={x} value={x}>{x}</option>)}
              </select>
            )}</CampoRotulado>
            <CampoRotulado rotulo="Órgão gerenciador">{id => (
              <input id={id} className="acn-input acn-lic-cheio" value={form.orgao_gerenciador} onChange={e => set('orgao_gerenciador', e.target.value)} autoComplete="off" />
            )}</CampoRotulado>
            <CampoRotulado rotulo="Esfera">{id => (
              <select id={id} className="acn-input acn-lic-cheio" value={form.esfera} onChange={e => set('esfera', e.target.value)}>
                <option value="">—</option>
                {ESFERAS.map(x => <option key={x.valor} value={x.valor}>{x.rotulo}</option>)}
              </select>
            )}</CampoRotulado>
            <CampoRotulado rotulo="Responsável (opcional)" dica={<span className="acn-ajuda">Sem responsável, o aviso de vencimento vai só ao perfil Licitações.</span>}>{id => (
              <select id={id} className="acn-input acn-lic-cheio" value={form.responsavel_nome} onChange={e => set('responsavel_nome', e.target.value)}>
                <option value="">— Ninguém em especial —</option>
                {nomesDeUsuarios.map(n => <option key={n} value={n}>{n}</option>)}
              </select>
            )}</CampoRotulado>
          </div>

          <fieldset className="acn-ct-grupo">
            <legend>Vigência</legend>
            <div className="acn-grade-2 acn-ct-grade">
              <CampoRotulado rotulo="Data de assinatura">{id => <input id={id} type="date" className="acn-input acn-lic-cheio" value={form.data_assinatura} onChange={e => set('data_assinatura', e.target.value)} />}</CampoRotulado>
              <CampoRotulado rotulo="Início da vigência">{id => <input id={id} type="date" className="acn-input acn-lic-cheio" value={form.vigencia_inicio} onChange={e => set('vigencia_inicio', e.target.value)} />}</CampoRotulado>
              <CampoRotulado rotulo="Fim da vigência *" dica={<span className="acn-ajuda">{trava.travada ? trava.texto : erroDaLeitura ? 'É com ele que o sistema avisa o vencimento. Não deu para conferir se há aditivo de prazo: se houver, o banco recusa a mudança do fim da vigência.' : 'É com ele que o sistema avisa o vencimento.'}</span>}>{id => <input id={id} type="date" className="acn-input acn-lic-cheio" value={form.vigencia_fim} disabled={trava.travada} onChange={e => set('vigencia_fim', e.target.value)} />}</CampoRotulado>
              <CampoRotulado rotulo="Situação">{id => (
                <select id={id} className="acn-input acn-lic-cheio" value={form.situacao} onChange={e => set('situacao', e.target.value)}>
                  {SITUACOES_DO_INSTRUMENTO.map(s => <option key={s.valor} value={s.valor}>{s.rotulo}</option>)}
                </select>
              )}</CampoRotulado>
            </div>
            <label className="acn-ct-marca"><input type="checkbox" checked={form.prorrogavel} onChange={e => set('prorrogavel', e.target.checked)} /> Pode ser prorrogada (renovação)</label>
          </fieldset>

          <fieldset className="acn-ct-grupo">
            <legend>Entrega</legend>
            <div className="acn-grade-2 acn-ct-grade">
              <CampoRotulado rotulo="Prazo de entrega (dias)">{id => <input id={id} inputMode="numeric" className="acn-input acn-lic-cheio" value={form.prazo_entrega_dias} onChange={e => set('prazo_entrega_dias', e.target.value.replace(/\D/g, ''))} placeholder="Ex.: 30" />}</CampoRotulado>
              <CampoRotulado rotulo="Contagem do prazo">{id => (
                <select id={id} className="acn-input acn-lic-cheio" value={form.prazo_entrega_unidade} onChange={e => set('prazo_entrega_unidade', e.target.value)} disabled={!form.prazo_entrega_dias.trim()}>
                  <option value="corridos">Dias corridos</option>
                  <option value="uteis">Dias úteis</option>
                </select>
              )}</CampoRotulado>
            </div>
            <CampoRotulado rotulo="Regra do prazo no edital" dica={<span className="acn-ajuda">O prazo nem sempre é um número só ("até 50 un: 180 dias; +30 a cada 20 un"): escreva a regra como está no edital.</span>}>{id => (
              <textarea id={id} className="acn-input acn-lic-cheio" rows={2} value={form.prazo_entrega_regra} onChange={e => set('prazo_entrega_regra', e.target.value)} />
            )}</CampoRotulado>
            <div className="acn-grade-2 acn-ct-grade">
              <CampoRotulado rotulo="Fluxo de entrega">{id => (
                <select id={id} className="acn-input acn-lic-cheio" value={form.fluxo_entrega} onChange={e => set('fluxo_entrega', e.target.value)}>
                  <option value="">— Ainda não definido —</option>
                  {FLUXOS.map(f => <option key={f.valor} value={f.valor}>{f.label}</option>)}
                </select>
              )}</CampoRotulado>
              <CampoRotulado rotulo="Cidade do destino">{id => <input id={id} className="acn-input acn-lic-cheio" value={form.destino_cidade} onChange={e => set('destino_cidade', e.target.value)} autoComplete="off" />}</CampoRotulado>
              <CampoRotulado rotulo="UF">{id => <input id={id} className="acn-input acn-lic-cheio" maxLength={2} value={form.destino_uf} onChange={e => set('destino_uf', e.target.value.toUpperCase())} autoComplete="off" />}</CampoRotulado>
              <CampoRotulado rotulo="CEP">{id => <input id={id} className="acn-input acn-lic-cheio" value={form.destino_cep} onChange={e => set('destino_cep', e.target.value)} autoComplete="off" />}</CampoRotulado>
            </div>
          </fieldset>

          {ehAta && (
            <fieldset className="acn-ct-grupo">
              <legend>Adesão ("carona")</legend>
              <label className="acn-ct-marca"><input type="checkbox" checked={form.aceita_adesao} onChange={e => set('aceita_adesao', e.target.checked)} /> A ata aceita adesão de outros órgãos</label>
              <div className="acn-grade-2 acn-ct-grade">
                <CampoRotulado rotulo="Limite por órgão (% do registrado)">{id => <input id={id} inputMode="decimal" className="acn-input acn-lic-cheio" value={form.limite_adesao_pct} onChange={e => set('limite_adesao_pct', e.target.value.replace(',', '.'))} placeholder="Ex.: 50" />}</CampoRotulado>
                <CampoRotulado rotulo="Limite total das adesões (× o registrado)">{id => <input id={id} inputMode="decimal" className="acn-input acn-lic-cheio" value={form.limite_adesoes_total_x} onChange={e => set('limite_adesoes_total_x', e.target.value.replace(',', '.'))} placeholder="Ex.: 2" />}</CampoRotulado>
              </div>
              <p className="acn-ajuda">Os limites só avisam; nunca impedem um registro (decisão do setor).</p>
            </fieldset>
          )}

          {verValores && (
            <CampoRotulado rotulo="Valor global (R$)">{id => <CampoMoeda id={id} className="acn-input acn-lic-cheio" value={form.valor_global} onChange={reais => set('valor_global', reais)} />}</CampoRotulado>
          )}

          <CampoRotulado rotulo="Observação">{id => <textarea id={id} className="acn-input acn-lic-cheio" rows={3} value={form.observacao} onChange={e => set('observacao', e.target.value)} />}</CampoRotulado>
        </div>

        <div className="acn-modal-rodape">
          <Botao variante="primario" icone={mdiContentSaveOutline} onClick={salvar} disabled={salvando}>{salvando ? 'Salvando...' : editando ? 'Salvar alterações' : 'Cadastrar'}</Botao>
          <Botao onClick={aoFechar}>Cancelar</Botao>
        </div>
      </div>
    </div>
  );
}

