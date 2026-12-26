// Aba "Fornecedores" do Compras e a janela de cadastro (pedido do usuário em 16/11/2026; regras em ComprasFornecedores.ts): o fornecedor de uma cotação tem de estar cadastrado aqui.
// A janela de cadastro também abre pela própria cotação ("Cadastrar fornecedor"), para o comprador não perder o que já preencheu.
import React, { useEffect, useMemo, useState } from 'react';
import type { FornecedorCompras } from './ComprasFornecedores';
import { mdiPlus, mdiPencilOutline, mdiCancel, mdiRestore } from '@mdi/js';
import { Botao, Faixa, SelectMultiplo, Chips } from './Interface';
import { confirmar } from './Feedback';
import { logChange } from './AuditSystem';
import { combinaBusca } from './SearchUtils';
import { CampoTelefone } from './CampoTelefone';
import { CampoCep } from './CampoCep';
import { conferirCepAntesDeSalvar } from './Cep';
import type { UsuarioLogado } from './UsuarioLogado';
import { JanelaVn } from './VisualNovoJanela';
import { AcoesVn, BarraVn, BuscaVn, DadosVn, LinhaVn, ParteVn, SeloVn, TelaVn, TituloVn } from './VisualNovo';
import { ItemVn, ListaDetalhe } from './VisualNovoLista';
import { useVisaoDaAba } from './ComprasAbas';
import {
  CATEGORIAS_DE_FORNECEDOR, FORM_VAZIO_FORNECEDOR, formDoFornecedor, formatarDocumento, salvarFornecedor, mudarAtivoDoFornecedor, contarCotacoesDosFornecedores,
} from './ComprasFornecedores';
import type { Livre } from './LivreTipos';

/** Janela de cadastro/edição. `aoSalvar(fornecedor)` recebe o registro gravado (a cotação o usa para já escolher o fornecedor). `nomeInicial` vem do que a pessoa digitou na cotação. */
export function ModalFornecedor({ fornecedor = null, existentes, nomeInicial = '', onClose, aoSalvar, currentUser }: { fornecedor?: Livre | null; existentes?: FornecedorCompras[]; nomeInicial?: string; onClose: () => void; aoSalvar?: (fornecedor: FornecedorCompras) => void; currentUser: UsuarioLogado }) {
  const [form, setForm] = useState(() => ({ ...formDoFornecedor(fornecedor), ...(fornecedor ? {} : { nome: nomeInicial }) }));
  const [erro, setErro] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const set = (k: string, v: unknown) => setForm(f => ({ ...f, [k]: v }));

  const salvar = async () => {
    if (ocupado) return;
    setErro('');
    setOcupado(true);
    // o CEP só barra se foi mexido agora (um CEP antigo inválido não trava a edição de outro campo)
    const recusaCep = await conferirCepAntesDeSalvar(form.cep, 'CEP', fornecedor?.cep);
    if (recusaCep) { setOcupado(false); setErro(recusaCep); return; }
    const r = await salvarFornecedor(form, existentes!, currentUser, fornecedor?.id || null);
    setOcupado(false);
    if (r.erro) { setErro(r.erro); return; }
    logChange({ module: 'compras', entityType: 'compras_fornecedores', entityId: r.fornecedor!.id, changeType: fornecedor ? 'UPDATE' : 'CREATE',
      oldRow: r.antes || undefined, newRow: r.fornecedor, user: currentUser });
    aoSalvar!(r.fornecedor!);
  };

  return (
    <JanelaVn titulo={fornecedor ? 'Editar fornecedor' : 'Cadastrar fornecedor'} nome={fornecedor ? 'Editar fornecedor' : 'Cadastrar fornecedor'} tamanho="media" onFechar={onClose}
      rodape={<><Botao variante="primario" disabled={ocupado} onClick={salvar}>{ocupado ? 'Salvando…' : (fornecedor ? 'Salvar' : 'Cadastrar')}</Botao><Botao variante="secundario" onClick={onClose}>Cancelar</Botao></>}>
          <div className="acn-forn-grade">
            <div className="acn-forn-campo acn-forn-largo"><label className="acn-label">Nome do fornecedor *</label>
              <input className="acn-input" value={form.nome} autoFocus onChange={e => set('nome', e.target.value)} placeholder="Como o comprador o conhece (aparece na cotação)" /></div>
            <div className="acn-forn-campo acn-forn-largo"><label className="acn-label">Razão social</label>
              <input className="acn-input" value={form.razao_social} onChange={e => set('razao_social', e.target.value)} /></div>
            <div className="acn-forn-campo"><label className="acn-label">CNPJ ou CPF</label>
              <input className="acn-input" inputMode="numeric" value={form.cnpj_cpf} onChange={e => set('cnpj_cpf', formatarDocumento(e.target.value))} placeholder="00.000.000/0000-00" /></div>
            <div className="acn-forn-campo"><label className="acn-label">Condição de pagamento padrão</label>
              <input className="acn-input" value={form.condicao_pagamento} onChange={e => set('condicao_pagamento', e.target.value)} placeholder="Ex.: 28 dias, à vista, 30/60" /></div>
            <div className="acn-forn-campo"><label className="acn-label">Pessoa de contato</label>
              <input className="acn-input" value={form.contato_nome} onChange={e => set('contato_nome', e.target.value)} /></div>
            <div className="acn-forn-campo"><label className="acn-label">Telefone</label>
              <CampoTelefone valor={form.telefone} onChange={v => set('telefone', v)} /></div>
            <div className="acn-forn-campo acn-forn-largo"><label className="acn-label">E-mail</label>
              <input className="acn-input" type="email" value={form.email} onChange={e => set('email', e.target.value)} placeholder="compras@empresa.com.br" /></div>
            <div className="acn-forn-campo acn-forn-largo"><label className="acn-forn-marca">
              <input type="checkbox" checked={form.recebe_pedido_automatico} onChange={e => set('recebe_pedido_automatico', e.target.checked)} /> Enviar o pedido de compra por e-mail</label>
              <div className="acn-ajuda">Ao confirmar a compra, o pedido (só os itens deste fornecedor) sai sozinho para o e-mail acima.</div></div>
            <div className="acn-forn-campo"><label className="acn-label">CEP</label>
              <CampoCep valor={form.cep} onChange={v => set('cep', v)}
                onResultado={(r) => { if (r?.status === 'ok') setForm(f => ({ ...f, cidade: r.cidade || f.cidade, uf: r.uf || f.uf, logradouro: f.logradouro || r.logradouro || '', bairro: f.bairro || r.bairro || '' })); }} /></div>
            <div className="acn-forn-campo"><label className="acn-label">Rua</label>
              <input className="acn-input" value={form.logradouro} onChange={e => set('logradouro', e.target.value)} /></div>
            <div className="acn-forn-campo"><label className="acn-label">Número</label>
              <input className="acn-input" value={form.numero} onChange={e => set('numero', e.target.value)} /></div>
            <div className="acn-forn-campo"><label className="acn-label">Complemento</label>
              <input className="acn-input" value={form.complemento} onChange={e => set('complemento', e.target.value)} /></div>
            <div className="acn-forn-campo"><label className="acn-label">Bairro</label>
              <input className="acn-input" value={form.bairro} onChange={e => set('bairro', e.target.value)} /></div>
            <div className="acn-forn-campo"><label className="acn-label">Cidade</label>
              <input className="acn-input" value={form.cidade} onChange={e => set('cidade', e.target.value)} /></div>
            <div className="acn-forn-campo"><label className="acn-label">UF</label>
              <input className="acn-input" maxLength={2} value={form.uf} onChange={e => set('uf', e.target.value.toUpperCase())} placeholder="SC" /></div>
            <div className="acn-forn-campo acn-forn-largo"><label className="acn-label">O que costuma fornecer</label>
              <SelectMultiplo rotulo="Categorias" placeholder="Escolha uma ou mais…" valores={form.categorias} onChange={v => set('categorias', v)}
                opcoes={CATEGORIAS_DE_FORNECEDOR.map(c => ({ valor: c, rotulo: c }))} /></div>
            <div className="acn-forn-campo acn-forn-largo"><label className="acn-label">Observação</label>
              <textarea className="acn-input" rows={3} value={form.observacao} onChange={e => set('observacao', e.target.value)} placeholder="Prazo de entrega costumeiro, pedido mínimo, quem atende…" /></div>
          </div>
          {erro && <Faixa tom="erro">{erro}</Faixa>}
    </JanelaVn>
  );
}

/** A aba "Fornecedores": em lista, com a ficha ao lado, ou em tabela; busca, filtro por situação, cadastrar, editar, desativar e reativar. */
export function FornecedoresCompras({ abas, fornecedores, erro, onMudou, currentUser }: { abas: React.ReactNode; fornecedores: FornecedorCompras[]; erro?: string; onMudou: () => void; currentUser: UsuarioLogado }) {
  const [ver, troca] = useVisaoDaAba('fornecedores');
  const [escolhido, setEscolhido] = useState<string | null>(null);
  const [busca, setBusca] = useState('');
  const [situacao, setSituacao] = useState('ativos');
  const [modal, setModal] = useState<Livre | null>(null);       // { fornecedor } | {}
  const [aviso, setAviso] = useState('');
  const [usos, setUsos] = useState<Record<string, number> | null>(null);

  useEffect(() => { contarCotacoesDosFornecedores().then(setUsos); }, [fornecedores]);

  const lista = useMemo(() => fornecedores.filter(f => {
    if (situacao === 'ativos' && !f.ativo) return false;
    if (situacao === 'inativos' && f.ativo) return false;
    return !busca.trim() || combinaBusca([f.nome, f.razao_social, f.cnpj_cpf, f.contato_nome, f.email, f.cidade, f.uf, (f.categorias || []).join(' ')].join(' '), busca);
  }), [fornecedores, busca, situacao]);

  const mudarAtivo = async (f: FornecedorCompras, ativo: boolean) => {
    const n = usos?.[f.id] || 0;
    if (!ativo && !await confirmar(`Desativar o fornecedor "${f.nome}"?\n\nEle deixa de aparecer para escolher em cotações novas.${n ? ` As ${n} cotação${n !== 1 ? 'ões' : ''} já feita${n !== 1 ? 's' : ''} com ele não mudam.` : ''} Dá para reativar depois.`)) return;
    const e = await mudarAtivoDoFornecedor(f, ativo, currentUser);
    if (e) { setAviso(e); return; }
    setAviso('');
    logChange({ module: 'compras', entityType: 'compras_fornecedores', entityId: f.id, changeType: 'UPDATE', oldRow: { ativo: f.ativo }, newRow: { ativo }, user: currentUser });
    onMudou();
  };

  const usosDe = (f: FornecedorCompras) => (usos ? (usos[f.id] || 0) : '…');
  const vazio = fornecedores.length ? 'Nenhum fornecedor encontrado com esse filtro.' : erro ? 'Não foi possível ler: veja o aviso no alto.' : 'Nenhum fornecedor cadastrado ainda. Cadastre o primeiro no botão acima.';
  const ajuda = <>A cotação do Compras só aceita fornecedor cadastrado aqui. Se o fornecedor ainda não está na lista, cadastre-o antes de lançar a cotação (o atalho "Cadastrar fornecedor" também aparece na própria cotação).</>;
  const faixas = <>
    {erro && <Faixa tom="erro">Não foi possível ler os fornecedores ({erro}). A lista abaixo pode estar incompleta.</Faixa>}
    {aviso && <Faixa tom="erro">{aviso}</Faixa>}
  </>;
  const inativo = (f: FornecedorCompras) => !f.ativo && <SeloVn>Inativo</SeloVn>;
  const razao = (f: FornecedorCompras) => (f.razao_social && f.razao_social !== f.nome ? f.razao_social : '');
  const cidade = (f: FornecedorCompras) => [f.cidade, f.uf].filter(Boolean).join(' / ');

  const ficha = (daLista: FornecedorCompras) => {
    // quem saiu da lista pelo filtro continua lido: vale o cadastro de agora, senão Editar abriria os dados de antes da correção. Sem ele (leitura recusada), fica sem botão
    const agora = fornecedores.find(x => x.id === daLista.id), f = agora ?? daLista;
    const linhas: [string, React.ReactNode][] = [
      ['Pessoa de contato', f.contato_nome], ['Telefone', f.telefone], ['E-mail', f.email],
      ['Endereço', [[f.logradouro, f.numero].filter(Boolean).join(', '), f.complemento, f.bairro, cidade(f), f.cep].filter(Boolean).join(' · ')],
      ['Condição de pagamento', f.condicao_pagamento], ['Costuma fornecer', (f.categorias || []).join(', ')], ['Observação', f.observacao],
      ['Pedido por e-mail', f.recebe_pedido_automatico ? 'Sim, sai sozinho na confirmação da compra' : 'Não'],
    ];
    return (
      <div data-teste="detalhe-fornecedor">
        <TituloVn selos={inativo(f)} sub={razao(f) || undefined}>{f.nome}</TituloVn>
        {agora && <AcoesVn fim={f.ativo
          ? <Botao variante="discreto" icone={mdiCancel} onClick={() => mudarAtivo(f, false)}>Desativar</Botao>
          : <Botao icone={mdiRestore} onClick={() => mudarAtivo(f, true)}>Reativar</Botao>}>
          <Botao variante="primario" icone={mdiPencilOutline} onClick={() => setModal({ fornecedor: f })}>Editar</Botao>
        </AcoesVn>}
        <DadosVn dados={[
          { rotulo: 'CNPJ / CPF', valor: formatarDocumento(f.cnpj_cpf) || 'não informado' },
          { rotulo: 'Cotações', valor: usosDe(f), titulo: 'Quantas cotações já foram lançadas com ele' },
          { rotulo: 'Cidade', valor: cidade(f) || '—' },
        ]} />
        <ParteVn titulo="Cadastro">{linhas.map(([nome, valor]) => <LinhaVn key={nome} nome={nome}>{valor || '—'}</LinhaVn>)}</ParteVn>
      </div>
    );
  };

  const barra = (
    <div className="acn-pcp-topo" data-aberta={ver === 'lista' && escolhido ? '' : undefined}>
      <BarraVn direita={<>{troca}<Botao variante="primario" icone={mdiPlus} onClick={() => setModal({})}>Cadastrar fornecedor</Botao></>}>
        <BuscaVn valor={busca} onChange={setBusca} dica="Nome, CNPJ, contato, cidade, categoria…" aria-label="Buscar fornecedor" />
        <Chips rotulo="Situação" ativo={situacao} onChange={setSituacao} itens={[{ id: 'ativos', rotulo: 'Ativos' }, { id: 'inativos', rotulo: 'Inativos' }, { id: 'todos', rotulo: 'Todos' }]} />
      </BarraVn>
    </div>
  );
  return (
    <TelaVn rola={ver === 'tabela'} className="acn-cpr" abas={abas} barra={barra}>
      {(erro || aviso) && <div className={ver === 'lista' ? 'acn-pcp-faixas' : undefined}>{faixas}</div>}
      {ver === 'lista' ? (
        <ListaDetalhe<FornecedorCompras> itens={lista} chave={f => f.id} escolhido={escolhido} onEscolher={setEscolhido} rotulo="lista de fornecedores" detalhe={ficha} avisoFora={erro ? null : undefined}
          linha={f => <ItemVn codigo={f.nome} selo={inativo(f)} titulo={(f.categorias || []).join(', ') || razao(f) || undefined} sub={[formatarDocumento(f.cnpj_cpf), cidade(f), f.contato_nome].filter(Boolean).join(' · ') || 'sem CNPJ nem contato'} />}
          aviso={lista.length ? undefined : <div className="acn-empty">{vazio}</div>}
          semEscolha={<>Escolha um fornecedor para ver a ficha dele.<p className="acn-ajuda">{ajuda}</p></>} />
      ) : <>
        <p className="acn-ajuda acn-forn-ajuda">{ajuda}</p>
        <div className="acn-rolagem acn-cpr-tabela">
          <table className="acn-tabela acn-densa">
            <thead><tr><th>Fornecedor</th><th>CNPJ / CPF</th><th>Contato</th><th>Cidade</th><th>Fornece</th><th>Cotações</th><th>Ações</th></tr></thead>
            <tbody>
              {lista.map(f => (
                <tr key={f.id} className={f.ativo ? '' : 'acn-forn-inativo'}>
                  <td><strong>{f.nome}</strong> {inativo(f)}{razao(f) && <div className="acn-fraco">{razao(f)}</div>}</td>
                  <td className="acn-num">{formatarDocumento(f.cnpj_cpf) || '—'}</td>
                  <td>{f.contato_nome || '—'}{f.telefone && <div className="acn-fraco">{f.telefone}</div>}{f.email && <div className="acn-fraco">{f.email}</div>}</td>
                  <td>{cidade(f) || '—'}</td>
                  <td className="acn-forn-cats">{(f.categorias || []).join(', ') || '—'}</td>
                  <td className="acn-num">{usosDe(f)}</td>
                  <td className="acn-dir acn-forn-acoes">
                    <Botao pequeno variante="discreto" icone={mdiPencilOutline} aria-label={`Editar ${f.nome}`} title="Editar" onClick={() => setModal({ fornecedor: f })} />
                    {f.ativo
                      ? <Botao pequeno variante="discreto" icone={mdiCancel} aria-label={`Desativar ${f.nome}`} title="Desativar" onClick={() => mudarAtivo(f, false)} />
                      : <Botao pequeno variante="discreto" icone={mdiRestore} aria-label={`Reativar ${f.nome}`} title="Reativar" onClick={() => mudarAtivo(f, true)} />}
                  </td>
                </tr>
              ))}
              {lista.length === 0 && <tr><td colSpan={7} className="acn-centro acn-fraco">{vazio}</td></tr>}
            </tbody>
          </table>
        </div>
      </>}
      {modal && (
        <ModalFornecedor fornecedor={modal.fornecedor || null} existentes={fornecedores} currentUser={currentUser}
          onClose={() => setModal(null)} aoSalvar={() => { setModal(null); onMudou(); }} />
      )}
    </TelaVn>
  );
}
