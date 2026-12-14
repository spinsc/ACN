// Janela "Contas bancárias" do Financeiro (04/12/2026, regra "Uma operação, dois CNPJ"): o cadastro das contas da ACN e da DETECH. Abre pela Conciliação bancária.
// Cada conta é de UM CNPJ: o extrato importado numa conta já é daquela empresa, sem ninguém digitar. Nada se apaga: a conta se desativa.
import React, { useCallback, useEffect, useState } from 'react';
import { mdiClose, mdiPlus, mdiPencilOutline, mdiCancel, mdiRestore } from '@mdi/js';
import { Botao, Faixa, Selo } from './Interface';
import { confirmar, mostrarAviso } from './Feedback';
import { CODIGOS_DE_EMPRESA, codigoDaEmpresa } from './Empresas';
import { EscolhaDeEmpresa } from './EscolhaDeEmpresa';
import { TIPOS_DE_CONTA, erroDaConta, formDaConta, formVazioDaConta, ordenarContas, rotuloDoTipoDeConta } from './ContasBancarias';
import type { ContaBancaria, FormDaConta } from './ContasBancarias';
import { lerContasBancarias, mudarAtivoDaConta, salvarContaBancaria } from './ContasBancariasDados';
import type { UsuarioLogado } from './UsuarioLogado';

export function ModalContasBancarias({ currentUser, onClose, aoMudar }: { currentUser: UsuarioLogado; onClose: () => void; aoMudar?: () => void }) {
  const [contas, setContas] = useState<ContaBancaria[]>([]);
  const [lido, setLido] = useState(false);
  const [erroLeitura, setErroLeitura] = useState<string | null>(null);
  const [editando, setEditando] = useState<{ id: string | null; form: FormDaConta } | null>(null);
  const [erro, setErro] = useState('');
  const [ocupado, setOcupado] = useState(false);

  const ler = useCallback(async () => {
    const r = await lerContasBancarias();
    if (r.erro) { setErroLeitura(r.erro); return; }   // leitura recusada: mantém o que já tinha e diz (nunca "nenhuma conta")
    setErroLeitura(null); setContas(r.contas); setLido(true);
  }, []);
  useEffect(() => { void ler(); }, [ler]);

  const set = (k: keyof FormDaConta, v: string) => setEditando(e => (e ? { ...e, form: { ...e.form, [k]: v } } : e));

  const salvar = async () => {
    if (!editando || ocupado) return;
    const falta = erroDaConta(editando.form, contas, editando.id, CODIGOS_DE_EMPRESA);
    if (falta) { setErro(falta); return; }
    setErro(''); setOcupado(true);
    const r = await salvarContaBancaria(editando.form, editando.id, contas, currentUser);
    setOcupado(false);
    if (r.erro || !r.conta) { setErro(r.erro || 'Não foi possível salvar a conta.'); return; }
    const salva = r.conta;
    setContas(l => (editando.id ? l.map(c => (c.id === salva.id ? salva : c)) : [...l, salva]));
    setEditando(null);
    mostrarAviso(editando.id ? 'Conta salva.' : 'Conta cadastrada.', 'ok');
    aoMudar?.();
  };

  const mudarAtivo = async (c: ContaBancaria) => {
    if (ocupado) return;
    if (c.ativo && !await confirmar(`Desativar a conta "${c.apelido}"? Ela deixa de aparecer para importar extrato; o que já foi importado continua como está.`)) return;
    setOcupado(true);
    const r = await mudarAtivoDaConta(c, !c.ativo, currentUser);
    setOcupado(false);
    if (r.erro || !r.conta) { mostrarAviso(r.erro || 'Não foi possível alterar a conta.', 'erro'); return; }
    const salva = r.conta;
    setContas(l => l.map(x => (x.id === salva.id ? salva : x)));
    aoMudar?.();
  };

  const f = editando?.form;
  return (
    <div className="modal-overlay">
      <div className="modal-box acn-modal-cadastro acn-cb-jan" role="dialog" aria-label="Contas bancárias">
        <div className="acn-modal-cab">
          <span className="modal-title">Contas bancárias</span>
          <Botao pequeno variante="discreto" icone={mdiClose} aria-label="Fechar" onClick={onClose} disabled={ocupado} />
        </div>
        <div className="acn-modal-corpo acn-form-cheio">
          <p className="acn-ajuda">Cada conta é de uma empresa (ACN ou DETECH). O extrato importado numa conta já fica daquela empresa, sem ninguém digitar.</p>
          {erroLeitura && <Faixa tom="erro" acao={<Botao pequeno onClick={() => void ler()}>Tentar de novo</Botao>}>Não foi possível ler as contas: {erroLeitura}</Faixa>}
          {!lido && !erroLeitura && <p className="acn-ajuda">Lendo as contas…</p>}

          {lido && !editando && (
            <>
              {contas.length === 0 && <Faixa tom="atencao">Nenhuma conta cadastrada. Cadastre a primeira para poder importar um extrato.</Faixa>}
              {contas.length > 0 && (
                <ul className="acn-cb-lista">
                  {ordenarContas(contas).map(c => (
                    <li key={c.id} className={'acn-cb-item' + (c.ativo ? '' : ' inativa')} data-conta={c.id}>
                      <div className="acn-cb-item-txt">
                        <strong>{c.apelido}</strong> <Selo familia="neutro" ponto={false}>{c.empresa}</Selo>{!c.ativo && <> <Selo familia="neutro" ponto={false}>Desativada</Selo></>}
                        <div className="acn-fraco">{[c.banco_codigo ? `${c.banco_codigo} ` + c.banco_nome : c.banco_nome, c.agencia ? `ag. ${c.agencia}` : '', c.conta ? `conta ${c.conta}` : '', rotuloDoTipoDeConta(c.tipo), c.chave_pix ? `Pix ${c.chave_pix}` : ''].filter(Boolean).join(' · ')}</div>
                        {c.observacao && <div className="acn-fraco">{c.observacao}</div>}
                      </div>
                      <div className="acn-cb-item-acoes">
                        <Botao pequeno icone={mdiPencilOutline} disabled={ocupado} onClick={() => { setErro(''); setEditando({ id: c.id, form: formDaConta(c) }); }}>Editar</Botao>
                        <Botao pequeno variante="discreto" icone={c.ativo ? mdiCancel : mdiRestore} disabled={ocupado} onClick={() => void mudarAtivo(c)}>{c.ativo ? 'Desativar' : 'Reativar'}</Botao>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
              <Botao variante="primario" icone={mdiPlus} onClick={() => { setErro(''); setEditando({ id: null, form: formVazioDaConta() }); }}>Cadastrar conta</Botao>
            </>
          )}

          {editando && f && (
            <div className="acn-quadro acn-cb-form" data-conta-form>
              <strong>{editando.id ? 'Editar conta' : 'Nova conta'}</strong>
              <EscolhaDeEmpresa rotulo="Empresa dona da conta *" valor={codigoDaEmpresa(f.empresa)} onChange={v => set('empresa', v)} desabilitado={ocupado} ajuda="O CNPJ em que a conta está aberta no banco." />
              <div className="acn-forn-grade">
                <div className="acn-forn-campo acn-forn-largo"><label className="acn-label" htmlFor="cb-apelido">Nome da conta *</label>
                  <input id="cb-apelido" className="acn-input" value={f.apelido} onChange={e => set('apelido', e.target.value)} placeholder='Ex.: "BB DETECH corrente"' /></div>
                <div className="acn-forn-campo"><label className="acn-label" htmlFor="cb-banco">Banco *</label>
                  <input id="cb-banco" className="acn-input" value={f.banco_nome} onChange={e => set('banco_nome', e.target.value)} placeholder="Ex.: Banco do Brasil" /></div>
                <div className="acn-forn-campo"><label className="acn-label" htmlFor="cb-codigo">Código do banco</label>
                  <input id="cb-codigo" className="acn-input" inputMode="numeric" value={f.banco_codigo} onChange={e => set('banco_codigo', e.target.value.replace(/\D/g, '').slice(0, 3))} placeholder="001" /></div>
                <div className="acn-forn-campo"><label className="acn-label" htmlFor="cb-agencia">Agência</label>
                  <input id="cb-agencia" className="acn-input" value={f.agencia} onChange={e => set('agencia', e.target.value)} /></div>
                <div className="acn-forn-campo"><label className="acn-label" htmlFor="cb-conta">Número da conta</label>
                  <input id="cb-conta" className="acn-input" value={f.conta} onChange={e => set('conta', e.target.value)} placeholder="Com o dígito" /></div>
                <div className="acn-forn-campo"><label className="acn-label" htmlFor="cb-tipo">Tipo</label>
                  <select id="cb-tipo" className="acn-input" value={f.tipo} onChange={e => set('tipo', e.target.value)}>{TIPOS_DE_CONTA.map(t => <option key={t.id} value={t.id}>{t.rotulo}</option>)}</select></div>
                <div className="acn-forn-campo"><label className="acn-label" htmlFor="cb-pix">Chave Pix</label>
                  <input id="cb-pix" className="acn-input" value={f.chave_pix} onChange={e => set('chave_pix', e.target.value)} /></div>
                <div className="acn-forn-campo acn-forn-largo"><label className="acn-label" htmlFor="cb-obs">Observação</label>
                  <input id="cb-obs" className="acn-input" value={f.observacao} onChange={e => set('observacao', e.target.value)} /></div>
              </div>
              {erro && <Faixa tom="erro">{erro}</Faixa>}
              <div className="acn-acoes-linha">
                <Botao data-acn-salvar variante="primario" disabled={ocupado} onClick={() => void salvar()}>{ocupado ? 'Salvando…' : editando.id ? 'Salvar conta' : 'Cadastrar conta'}</Botao>
                <Botao disabled={ocupado} onClick={() => { setEditando(null); setErro(''); }}>Cancelar</Botao>
              </div>
            </div>
          )}
        </div>
        <div className="acn-modal-rodape">
          <Botao variante="secundario" onClick={onClose} disabled={ocupado}>Fechar</Botao>
        </div>
      </div>
    </div>
  );
}
