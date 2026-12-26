import { bancoCadastros as supabase } from './banco';
import { confirmarRemocao } from './Feedback';
import React, { useState, useEffect, useRef } from 'react';
import { ClienteAutocomplete, fmtTelefones, fmtEmails } from './ClienteUtils';
import RichTextInput from './RichTextInput';
import { buscarPorPalavras } from './SearchUtils';
import { confirmar } from './Feedback';
import { Faixa, Botao, Chips } from './Interface';
import { AcoesVn, BarraVn, BuscaVn, DadosVn, LinhaVn, ParteVn, SeloVn, TelaVn, TituloVn } from './VisualNovo';
import { ItemVn, ListaDetalhe } from './VisualNovoLista';
import { JanelaVn } from './VisualNovoJanela';
import { useListaOuTabela } from './VisualNovoUso';
import { podeDescartarJanela } from './JanelaFecharFora';
import { mdiAccountOutline, mdiClose, mdiDeleteOutline, mdiDomain, mdiEyeOutline, mdiOpenInNew, mdiPencilOutline, mdiPlus, mdiRefresh } from '@mdi/js';
import './visual-novo-pcp.css';
import './visual-novo-cadastros.css';
import { temPoderDeGerente, podeDeletarRegistro } from './utils/permissoes';
import { CampoCep } from './CampoCep';
import { CampoTelefone } from './CampoTelefone';
import { erroDeTelefone, telefoneParaGravar } from './Telefone';
import { conferirCepAntesDeSalvar, cepParaGravar } from './Cep';
import FiscalClienteCampos from './FiscalClienteCampos';
import { podeEditarCadastroFiscal } from './utils/permissoes';
import type { UsuarioLogado } from './UsuarioLogado';
import type { Livre } from './LivreTipos';
import type { Cliente } from './DominioTipos';

type Tel = { numero: string; tipo: string };
type Eml = { email: string; tipo: string };

// Visual novo (etapa 17 do PLANO_VISUAL_NOVO.md, 26/12/2026): Lista com a ficha ao lado ou Tabela. Só aparência e organização: os campos, os filtros, as consultas,
// as gravações e a regra de quem pode o quê são os de antes.

// A tela lê no máximo este tanto de clientes por vez (a busca e o filtro afinam). Antes o corte era silencioso.
const LIMITE_LISTA = 200;

const CLIENTE_VAZIO = {
  nome: '', tipo: 'PF', documento: '', nome_contato: '', cargo_contato: '',
  empresa: '', empresa_id: null as string | null, _empresa_nome: '',
  telefones: [{ numero: '', tipo: 'Principal' }],
  emails: [{ email: '', tipo: 'Principal' }],
  endereco: '', numero: '', complemento: '', bairro: '', cidade: '', estado: '', cep: '', observacoes: '',
};

const ESTADOS_BR = ['AC','AL','AP','AM','BA','CE','DF','ES','GO','MA','MT','MS','MG','PA','PB','PR','PE','PI','RJ','RN','RS','RO','RR','SC','SP','SE','TO'];

// ─── TelefoneList ─────────────────────────────────────────────────────────────
function TelefoneList({ list, setList }: { list: Tel[]; setList: React.Dispatch<React.SetStateAction<Tel[]>> }) {
  return (
    <div>
      {list.map((t, i) => (
        <div key={i} className="acn-cli-linha">
          <CampoTelefone className="acn-input acn-cli-in2" placeholder="Telefone / WhatsApp" semAviso
            valor={t.numero}
            onChange={v => setList((l) => l.map((x, j) => j===i ? {...x, numero:v} : x))} />
          <select className="acn-input acn-cli-in1" aria-label="Tipo do telefone" value={t.tipo}
            onChange={e => setList((l) => l.map((x, j) => j===i ? {...x, tipo:e.target.value} : x))}>
            {['Principal','Celular','WhatsApp','Fixo','Comercial','Outro'].map(o => <option key={o}>{o}</option>)}
          </select>
          {list.length > 1 && (
            <Botao pequeno variante="discreto" icone={mdiClose} title="Remover telefone" aria-label="Remover telefone"
              onClick={async () => { if (!await confirmarRemocao('este telefone', !t.numero)) return; setList((l) => l.filter((_, j) => j!==i)); }} />
          )}
        </div>
      ))}
      <Botao pequeno icone={mdiPlus} onClick={() => setList((l) => [...l, { numero:'', tipo:'Celular' }])}>Telefone</Botao>
    </div>
  );
}

// ─── EmailList ────────────────────────────────────────────────────────────────
function EmailList({ list, setList }: { list: Eml[]; setList: React.Dispatch<React.SetStateAction<Eml[]>> }) {
  return (
    <div>
      {list.map((e, i) => (
        <div key={i} className="acn-cli-linha">
          <input type="email" className="acn-input acn-cli-in2" placeholder="email@exemplo.com"
            value={e.email}
            onChange={ev => setList((l) => l.map((x, j) => j===i ? {...x, email:ev.target.value} : x))} />
          <select className="acn-input acn-cli-in1" aria-label="Tipo do e-mail" value={e.tipo}
            onChange={ev => setList((l) => l.map((x, j) => j===i ? {...x, tipo:ev.target.value} : x))}>
            {['Principal','Comercial','NFe','Contato','Outro'].map(o => <option key={o}>{o}</option>)}
          </select>
          {list.length > 1 && (
            <Botao pequeno variante="discreto" icone={mdiClose} title="Remover e-mail" aria-label="Remover e-mail"
              onClick={async () => { if (!await confirmarRemocao('este e-mail', !e.email)) return; setList((l) => l.filter((_, j) => j!==i)); }} />
          )}
        </div>
      ))}
      <Botao pequeno icone={mdiPlus} onClick={() => setList((l) => [...l, { email:'', tipo:'Contato' }])}>E-mail</Botao>
    </div>
  );
}

// ─── FormCliente ──────────────────────────────────────────────────────────────
/** A janela de cadastrar e de editar. Quem só olha usa a ficha (FichaDoCliente). */
function FormCliente({ initial, onSave, onCancel, onVerVinculado, currentUser }: { initial?: Livre; onSave: () => void; onCancel: () => void; onVerVinculado: (id: string) => void; currentUser: UsuarioLogado }) {
  const corpo = useRef<HTMLDivElement>(null);
  const [f, setF]               = useState<Livre>({ ...CLIENTE_VAZIO, ...initial });
  const [telefones, setTelefones] = useState<Tel[]>(initial?.telefones?.length ? initial.telefones : [{ numero:'', tipo:'Principal' }]);
  const [emails,    setEmails]    = useState<Eml[]>(initial?.emails?.length    ? initial.emails    : [{ email:'', tipo:'Principal' }]);
  const [salvando,  setSalvando]  = useState(false);

  const set = (k: string, v: unknown) => setF((x) => ({ ...x, [k]: v }));

  const salvar = async () => {
    if (!f.nome.trim()) { alert('Nome obrigatório!'); return; }
    // R17 (13/10/2026): o CEP, quando informado e mexido, precisa ser válido (a conferência da embalagem); continua opcional
    const recusaCep = await conferirCepAntesDeSalvar(f.cep, 'CEP', initial?.cep);
    if (recusaCep) { alert(recusaCep); return; }
    // 04/11/2026 (pedido do usuário): todo telefone preenchido precisa ser completo (DDD + número) e vai gravado no padrão (51) 98644-0747
    const recusaTel = telefones.map((t) => erroDeTelefone(t.numero)).find(Boolean);
    if (recusaTel) { alert(recusaTel); return; }
    setSalvando(true);
    const payload: Livre = { // aberto: `criado_em` só entra mais abaixo, na criação
      nome:          f.nome.trim().toUpperCase(),
      tipo:          f.tipo,
      documento:     f.documento || null,
      nome_contato:  f.nome_contato || null,
      cargo_contato: f.cargo_contato || null,
      empresa:       f.empresa || null,
      empresa_id:    f.tipo === 'PF' ? (f.empresa_id || null) : null,
      telefones:     telefones.filter((t) => t.numero.trim()).map((t) => ({ ...t, numero: telefoneParaGravar(t.numero) })),
      emails:        emails.filter((e) => e.email.trim()),
      endereco:      f.endereco || null,
      numero:        f.numero   || null,
      complemento:   f.complemento || null,
      bairro:        f.bairro   || null,
      cidade:        f.cidade   || null,
      estado:        f.estado   || null,
      cep:           cepParaGravar(f.cep),
      observacoes:   f.observacoes || null,
      atualizado_em: new Date().toISOString(),
    };
    // Etapa 7.40 (04/10/2026): o resultado da gravação não era conferido. Com ela recusada, a janela fechava, o que foi digitado se
    // perdia e a lista recarregava como se o cliente tivesse sido salvo. Agora avisa o erro e a janela continua aberta com os dados.
    let error;
    if (initial?.id) {
      ({ error } = await supabase.from('clientes').update(payload as any).eq('id', initial.id)); // any-ok: payload montado em tempo de execução
    } else {
      payload.criado_em = new Date().toISOString();
      ({ error } = await supabase.from('clientes').insert([payload as any])); // any-ok: payload montado em tempo de execução
    }
    setSalvando(false);
    if (error) { alert('Não foi possível salvar o cliente: ' + error.message); return; }
    onSave();
  };

  const campo = (k: string, rotulo: string, dica = '', largo = false) => (
    <div className={largo ? 'acn-cad-largo' : undefined}>
      <label className="acn-label" htmlFor={'cli-' + k}>{rotulo}</label>
      <input id={'cli-' + k} type="text" className="acn-input" value={f[k]||''} placeholder={dica} onChange={e => set(k, e.target.value)} />
    </div>
  );
  const pj = f.tipo === 'PJ';

  return (
    <JanelaVn tamanho="media" className="acn-cli-jan-vn" titulo={initial?.id ? 'Editar cliente' : 'Novo cliente'} sub={initial?.id ? initial.nome : undefined} onFechar={onCancel}
      rodape={<>
        <Botao variante="primario" onClick={salvar} disabled={salvando}>{salvando ? 'Salvando...' : initial?.id ? 'Salvar Alterações' : 'Cadastrar Cliente'}</Botao>
        <Botao onClick={onCancel}>Cancelar</Botao>
      </>}>
      <div ref={corpo} className="acn-cad-form">
        <div className="acn-cad-largo">
          <span className="acn-label">Tipo de Pessoa</span>
          <div className="acn-cli-tipo">
            {['PF','PJ'].map(t => (
              <Botao key={t} variante={f.tipo===t ? 'primario' : 'secundario'} aria-pressed={f.tipo===t} icone={t === 'PF' ? mdiAccountOutline : mdiDomain} onClick={() => set('tipo', t)}>
                {t === 'PF' ? 'Pessoa Física' : 'Pessoa Jurídica'}
              </Botao>
            ))}
          </div>
        </div>

        {campo('nome', pj ? 'Razão Social / Nome Fantasia *' : 'Nome Completo *', pj ? 'Razão Social...' : 'Nome completo...', true)}
        {pj && campo('nome_contato', 'Nome do Contato Principal', 'Responsável...')}
        {pj && campo('cargo_contato', 'Cargo', 'Cargo...')}
        {campo('documento', pj ? 'CNPJ' : 'CPF', pj ? '00.000.000/0000-00' : '000.000.000-00')}
        {pj ? campo('empresa', 'Nome Fantasia / Marca (opcional)', 'Nome fantasia...') : campo('empresa', 'Empresa / Órgão (texto livre, opcional)', 'Nome da empresa ou órgão...')}

        {!pj && (
          <div className="acn-cad-largo acn-pcp-caixa">
            <span className="acn-label">Empresa vinculada no cadastro</span>
            <ClienteAutocomplete
              value={f._empresa_nome || ''}
              onChange={v => set('_empresa_nome', v)}
              onSelect={c => { set('empresa_id', c.id); set('_empresa_nome', c.nome); set('empresa', c.nome); }}
              placeholder="Buscar empresa cadastrada (PJ)..."
              tipoFilter="PJ"
              permitirCriar={true}
            />
            {f.empresa_id && (
              <div className="acn-cli-vinc">
                <SeloVn tom="bom">Vinculado ao cadastro da empresa</SeloVn>
                <Botao pequeno variante="perigo-sec" onClick={() => { set('empresa_id', null); set('_empresa_nome', ''); }}>Remover vínculo</Botao>
              </div>
            )}
            <div className="acn-ajuda">Opcional. Conecta este contato PF à empresa PJ correspondente no cadastro.</div>
          </div>
        )}

        <div className="acn-cad-largo"><span className="acn-label">Telefones</span><TelefoneList list={telefones} setList={setTelefones} /></div>
        <div className="acn-cad-largo"><span className="acn-label">E-mails</span><EmailList list={emails} setList={setEmails} /></div>
      </div>

      <ParteVn titulo="Endereço">
        <div className="acn-cad-form">
          {/* R17 (13/10/2026): o mesmo campo de CEP de todo o sistema; o CEP digitado preenche cidade e UF (e rua e bairro, só se estiverem vazios) */}
          <div><label className="acn-label">CEP</label><CampoCep valor={f.cep || ''} onChange={v => set('cep', v)}
            onResultado={(r) => { if (r.status === 'ok') { set('cidade', r.cidade); set('estado', r.uf); if (!f.endereco && r.logradouro) set('endereco', r.logradouro); if (!f.bairro && r.bairro) set('bairro', r.bairro); } }} /></div>
          {campo('numero', 'Número', '123')}
          {campo('endereco', 'Logradouro', 'Rua, Av...', true)}
          {campo('complemento', 'Complemento', 'Apto, Sala...')}
          {campo('bairro', 'Bairro', 'Bairro...')}
          {campo('cidade', 'Cidade', 'Cidade...')}
          <div>
            <label className="acn-label" htmlFor="cli-estado">Estado</label>
            <select id="cli-estado" className="acn-input" value={f.estado||''} onChange={e => set('estado', e.target.value)}>
              <option value="">UF</option>
              {ESTADOS_BR.map(u => <option key={u}>{u}</option>)}
            </select>
          </div>
        </div>
      </ParteVn>

      {/* Dados fiscais (26/11/2026, preparação do módulo fiscal): peça própria, grava em fiscal_clientes com o botão dela; só aparece no cadastro já salvo */}
      <FiscalClienteCampos clienteId={initial?.id || null} currentUser={currentUser} podeEditar={podeEditarCadastroFiscal(currentUser)} />

      <ParteVn titulo="Observações">
        <RichTextInput value={f.observacoes||''} onChange={(html: string) => set('observacoes', html)}
          placeholder="Informações adicionais... (selecione um trecho pra formatar)" minHeight={44} />
      </ParteVn>

      {pj && initial?.id && <ContatosVinculados empresaId={initial.id} onVer={async id => { if (await podeDescartarJanela(corpo.current)) onVerVinculado(id); }} />}
    </JanelaVn>
  );
}

// ─── A ficha, só para ler: ao lado da Lista e na janela Ver ───────────────────
const listaDe = (l: unknown): (Partial<Tel & Eml> | string)[] => (Array.isArray(l) ? l : []);
const cidadeDe = (c: Cliente) => (c.cidade ? `${c.cidade}${c.estado ? ` / ${c.estado}` : ''}` : '');
const nomeDaEmpresa = (c: Cliente) => c.empresa_vinculada?.nome || c._empresa_nome || '';

export function SeloDoTipo({ tipo }: { tipo?: string | null }) {
  return <SeloVn icone={tipo === 'PJ' ? mdiDomain : mdiAccountOutline}>{tipo === 'PJ' ? 'PJ' : 'PF'}</SeloVn>;
}

function FichaDoCliente({ c, onVerVinculado, currentUser, leitura = 0, atras = false }: { c: Cliente; onVerVinculado: (id: string) => void; currentUser: UsuarioLogado;
  /** muda quando uma janela fechou: os vinculados são relidos */ leitura?: number;
  /** há uma janela por cima: os dados fiscais saem (os campos dela têm os mesmos ids) e são relidos na volta */ atras?: boolean }) {
  const pj = c.tipo === 'PJ';
  const linhas: [string, React.ReactNode][] = [
    ...(pj ? [['Contato principal', c.nome_contato], ['Cargo', c.cargo_contato], ['Nome fantasia / marca', c.empresa]] as [string, React.ReactNode][]
      : [['Empresa / órgão', c.empresa]] as [string, React.ReactNode][]),
    ...listaDe(c.telefones).map(t => (typeof t === 'string' ? ['Telefone', t] : [`Telefone${t.tipo ? ` · ${t.tipo}` : ''}`, t.numero]) as [string, React.ReactNode]),
    ...listaDe(c.emails).map(e => (typeof e === 'string' ? ['E-mail', e] : [`E-mail${e.tipo ? ` · ${e.tipo}` : ''}`, e.email]) as [string, React.ReactNode]),
  ];
  if (!listaDe(c.telefones).length) linhas.push(['Telefone', '']);
  if (!listaDe(c.emails).length) linhas.push(['E-mail', '']);
  return (
    <>
      <DadosVn dados={[{ rotulo: pj ? 'CNPJ' : 'CPF', valor: c.documento || 'não informado' }, { rotulo: 'Cidade / UF', valor: cidadeDe(c) || '—' }]} />
      <div className="acn-pcp-duas">
        <ParteVn titulo="Contato"><div className="acn-pcp-caixa">{linhas.map(([nome, valor], i) => <LinhaVn key={i} nome={nome}>{valor || '—'}</LinhaVn>)}</div></ParteVn>
        <ParteVn titulo="Endereço"><div className="acn-pcp-caixa">
          {([['Logradouro', c.endereco], ['Número', c.numero], ['Complemento', c.complemento], ['Bairro', c.bairro], ['Cidade', c.cidade], ['Estado', c.estado], ['CEP', c.cep]] as [string, React.ReactNode][])
            .map(([nome, valor]) => <LinhaVn key={nome} nome={nome}>{valor || '—'}</LinhaVn>)}
        </div></ParteVn>
      </div>
      {!pj && (
        <ParteVn titulo="Empresa vinculada no cadastro">
          <div className="acn-pcp-caixa">
            {c.empresa_id
              ? <div className="acn-cli-vinc"><b>{nomeDaEmpresa(c) || c.empresa}</b><Botao pequeno icone={mdiDomain} onClick={() => onVerVinculado(c.empresa_id!)}>Ver empresa</Botao></div>
              : <span className="acn-ajuda">Nenhuma empresa vinculada</span>}
          </div>
        </ParteVn>
      )}
      {pj && c.id && <ContatosVinculados key={leitura} empresaId={c.id} onVer={onVerVinculado} />}
      {c.observacoes && <ParteVn titulo="Observações"><RichTextInput value={c.observacoes} disabled onChange={() => {}} minHeight={0} /></ParteVn>}
      {!atras && <FiscalClienteCampos clienteId={c.id} currentUser={currentUser} podeEditar={false} />}
    </>
  );
}

/** As pessoas físicas ligadas a esta empresa. */
function ContatosVinculados({ empresaId, onVer }: { empresaId: string; onVer: (id: string) => void }) {
  const [contatosVinculados, setContatosVinculados] = useState<Pick<Cliente, 'id' | 'nome' | 'documento' | 'cargo_contato' | 'telefones' | 'emails'>[]>([]);
  const [loadingContatos, setLoadingContatos] = useState(true);
  // Etapa 7.40 (04/10/2026): leitura que falha não pode virar "nenhum contato vinculado".
  const [erroContatos, setErroContatos] = useState('');

  useEffect(() => {
    let vivo = true;
    setLoadingContatos(true);
    supabase.from('clientes').select('id,nome,documento,cargo_contato,telefones,emails')
      .eq('empresa_id', empresaId)
      .order('nome')
      .then(({ data, error }) => {
        if (!vivo) return;
        setContatosVinculados(data || []);
        setErroContatos(error ? error.message : '');
        setLoadingContatos(false);
      });
    return () => { vivo = false; };
  }, [empresaId]);

  return (
    <ParteVn titulo="Contatos pessoas físicas vinculados">
      <div className="acn-pcp-caixa">
        {loadingContatos ? <div className="acn-ajuda">Carregando...</div>
          : erroContatos ? <Faixa tom="erro">Não foi possível ler os contatos vinculados ({erroContatos}).</Faixa>
            : contatosVinculados.length === 0 ? (
              <div className="acn-ajuda">
                Nenhum contato PF vinculado a esta empresa ainda.
                <br />Para vincular, edite um cadastro PF e selecione esta empresa no campo "Empresa vinculada".
              </div>
            ) : contatosVinculados.map(pf => (
              <div key={pf.id} className="acn-cli-pf">
                <div className="acn-cli-pf-corpo">
                  <b>{pf.nome}</b>
                  <div className="acn-ajuda">{[pf.cargo_contato, fmtTelefones(pf.telefones), fmtEmails(pf.emails), pf.documento].filter(Boolean).join(' · ')}</div>
                </div>
                <Botao pequeno icone={mdiEyeOutline} aria-label={`Ver ${pf.nome}`} onClick={() => onVer(pf.id)}>Ver</Botao>
              </div>
            ))}
      </div>
    </ParteVn>
  );
}

// ─── ClientesTab ──────────────────────────────────────────────────────────────
export default function ClientesTab({ currentUser }: { currentUser: UsuarioLogado }) {
  const [clientes, setClientes]   = useState<Cliente[]>([]);
  const [loading, setLoading]     = useState(false);
  const [busca, setBusca]         = useState('');
  const [filtroTipo, setFiltroTipo] = useState<''|'PF'|'PJ'>('');
  const [modalForm, setModalForm] = useState<Livre | null>(null); // null | {} | cliente
  const [modoForm, setModoForm]   = useState<'novo'|'editar'|'ver'>('ver');

  // Quem cria e edita: Admin, gerentes e a equipe de Comercial/CRM e Licitações (a regra do sistema de 17/09/2026, escolha do
  // usuário em 04/10/2026, Etapa 7.40). Antes só Admin: a tela lia uma marca `pode_editar_clientes` que não existe no cadastro
  // de usuários nem é gravada em lugar nenhum. Excluir continua só com o Admin.
  const podeEditar = temPoderDeGerente(currentUser);
  const podeExcluir = podeDeletarRegistro(currentUser);
  const [erroLista, setErroLista] = useState('');

  const [ver, trocaDeVisao] = useListaOuTabela('clientes');
  const [escolhido, setEscolhido] = useState<string | null>(null);
  // o cadastro aberto ao lado, relido depois de salvar: se a busca o esconde, a ficha (e o Editar) não pode ficar com os dados de antes. `null` = não consegui reler
  const [relido, setRelido] = useState<Record<string, Cliente | null>>({});
  const [leitura, setLeitura] = useState(0);
  const fecharJanela = () => { setModalForm(null); setLeitura(n => n + 1); };
  const vez = useRef(0);   // digitar depressa: só a última leitura vale

  const load = async () => {
    const minha = ++vez.current;
    setLoading(true);
    // Carrega clientes + nome da empresa vinculada (self-join via empresa_id)
    // Alias "empresa_vinculada" para não conflitar com a coluna de texto "empresa"
    let q = supabase.from('clientes').select('*, empresa_vinculada:empresa_id(id,nome)').order('nome');
    if (busca.length >= 2) q = buscarPorPalavras(q, ['nome_norm', 'documento_norm', 'empresa_norm', 'cidade_norm'], busca);
    if (filtroTipo) q = q.eq('tipo', filtroTipo);
    const { data, error } = await q.limit(LIMITE_LISTA);
    if (minha !== vez.current) return;
    // Etapa 7.40: leitura que falha não pode virar "Nenhum cliente cadastrado ainda"; a faixa diz o que aconteceu.
    setClientes(error ? [] : (data || []));
    setErroLista(error ? error.message : '');
    // a lista trouxe o cadastro de agora: a cópia relida não vale mais
    if (!error) setRelido(r => Object.fromEntries(Object.entries(r).filter(([id]) => !(data || []).some(c => c.id === id))));
    setLoading(false);
  };

  useEffect(() => { load(); }, [busca, filtroTipo]);


  const excluir = async (c: Cliente) => {
    if (!await confirmar(`Excluir cliente "${c.nome}"? Esta ação não pode ser desfeita.`)) return;
    const { error } = await supabase.from('clientes').delete().eq('id', c.id);
    // Etapa 7.40: o resultado não era conferido. Cliente com oportunidade ou venda no CRM (119 oportunidades apontam para clientes)
    // é recusado pelo banco (chave estrangeira); a tela recarregava como se tivesse excluído e o cliente seguia na lista, sem aviso.
    if (error) {
      alert(error.code === '23503'
        ? `O cliente "${c.nome}" não pode ser excluído: está ligado a oportunidades ou vendas do CRM.`
        : 'Não foi possível excluir o cliente: ' + error.message);
      return;
    }
    setEscolhido(e => (e === c.id ? null : e));
    load();
  };

  // Abre cliente pelo id (para "Ver empresa →" e "Ver contato →" dos vínculos)
  const abrirPorId = async (id: string) => {
    const { data, error } = await supabase.from('clientes').select('*, empresa_vinculada:empresa_id(id,nome)').eq('id', id).single();
    if (error || !data) { alert('Não foi possível abrir o cadastro: ' + (error?.message || 'cadastro não encontrado')); return; }
    setModalForm({ ...data, _empresa_nome: data.empresa_vinculada?.nome || '' });
    setModoForm('ver');
  };

  const abrirModal = (c: Cliente, modo: 'novo'|'editar'|'ver') => {
    setModalForm({ ...c, _empresa_nome: c.empresa_vinculada?.nome || c._empresa_nome || '' });
    setModoForm(modo);
  };

  const salvou = async () => {
    const id: string | undefined = modalForm?.id;
    fecharJanela();
    if (!id) { load(); return; }
    await load();   // a cópia abaixo é lida depois: é a mais nova
    const { data } = await supabase.from('clientes').select('*, empresa_vinculada:empresa_id(id,nome)').eq('id', id).single();
    setRelido(r => ({ ...r, [id]: data as Cliente | null }));
  };

  const vazio = clientes.length > 0 ? null
    : loading ? <div className="acn-empty">Carregando...</div>
      : erroLista ? null : <div className="acn-empty">{busca || filtroTipo ? 'Nenhum cliente encontrado para esta busca.' : 'Nenhum cliente cadastrado ainda.'}</div>;

  const detalhe = (daLista: Cliente) => {
    const c = clientes.find(x => x.id === daLista.id) ?? (daLista.id in relido ? relido[daLista.id] : daLista);
    return (
      <div className="acn-cli-ficha" data-teste="detalhe-do-cliente">
        <TituloVn selos={<SeloDoTipo tipo={(c ?? daLista).tipo} />} sub={[(c ?? daLista).nome_contato, (c ?? daLista).cargo_contato].filter(Boolean).join(' · ') || undefined}>{(c ?? daLista).nome}</TituloVn>
        {!c ? <Faixa tom="erro">Não foi possível reler este cadastro depois de salvar. Limpe a busca ou atualize a lista para vê-lo como está agora.</Faixa> : <>
          <AcoesVn fim={<>
            <Botao variante="discreto" icone={mdiOpenInNew} onClick={() => abrirModal(c, 'ver')}>Abrir numa janela</Botao>
            {podeEditar && podeExcluir && <Botao variante="perigo-sec" icone={mdiDeleteOutline} onClick={() => excluir(c)}>Excluir</Botao>}
          </>}>
            {podeEditar && <Botao variante="primario" icone={mdiPencilOutline} onClick={() => abrirModal(c, 'editar')}>Editar</Botao>}
          </AcoesVn>
          <FichaDoCliente c={c} onVerVinculado={abrirPorId} currentUser={currentUser} leitura={leitura} atras={modalForm !== null} />
        </>}
      </div>
    );
  };

  return (
    <>
      <TelaVn className="acn-cad acn-cli-tela" rola={ver === 'tabela'} barra={<>
        <div className="acn-pcp-topo" data-aberta={ver === 'lista' && escolhido ? '' : undefined}>
          <BarraVn direita={<>
            {trocaDeVisao}
            <Botao variante="discreto" icone={mdiRefresh} title="Atualizar" aria-label="Atualizar" onClick={load} />
            {podeEditar && <Botao variante="primario" icone={mdiPlus} onClick={() => { setModalForm({}); setModoForm('novo'); }}>Novo Cliente</Botao>}
          </>}>
            <BuscaVn valor={busca} onChange={setBusca} dica="Buscar por nome, CNPJ/CPF, empresa, cidade..." />
            <Chips rotulo="Tipo" ativo={filtroTipo} onChange={setFiltroTipo as (v: string) => void} itens={[
              { id: '', rotulo: 'Todos' },
              { id: 'PF', rotulo: 'PF', icone: mdiAccountOutline },
              { id: 'PJ', rotulo: 'PJ', icone: mdiDomain },
            ]} />
            <span className="acn-ajuda">{clientes.length}{clientes.length >= LIMITE_LISTA ? '+' : ''} cliente(s)</span>
          </BarraVn>
        </div>
        <div className="acn-pcp-faixas acn-cad-faixas">
          {erroLista && <Faixa tom="erro" acao={<Botao pequeno onClick={load}>Tentar de novo</Botao>}>Não foi possível ler os clientes ({erroLista}).</Faixa>}
          {clientes.length >= LIMITE_LISTA && (
            <Faixa tom="atencao">Mostrando só os primeiros {LIMITE_LISTA} clientes. Use a busca ou o filtro para achar os outros.</Faixa>
          )}
        </div>
      </>}>
        {ver === 'lista' ? (
          <ListaDetalhe<Cliente> itens={clientes} chave={c => c.id} escolhido={escolhido} onEscolher={setEscolhido} rotulo="lista de clientes"
            aviso={vazio ?? undefined} avisoFora={loading || erroLista ? null : undefined} detalhe={detalhe}
            semEscolha="Escolha um cliente da lista para ver os contatos, o endereço e os dados fiscais."
            linha={c => <ItemVn codigo={c.nome} selo={<SeloDoTipo tipo={c.tipo} />} titulo={c.nome_contato || (c.empresa && c.empresa !== c.nome ? c.empresa : undefined)}
              sub={[c.documento, cidadeDe(c), fmtTelefones(c.telefones)].filter(Boolean).join(' · ') || 'sem documento nem contato'} />} />
        ) : vazio ?? (
          <div className="acn-rolagem">
            <table className="acn-tabela acn-densa acn-cli-tabela">
              <thead>
                <tr>
                  <th>Tipo</th>
                  <th>Nome</th>
                  <th>Empresa / CNPJ</th>
                  <th>Vínculo PF↔PJ</th>
                  <th>Telefone(s)</th>
                  <th>Email(s)</th>
                  <th>Cidade / UF</th>
                  <th>Ações</th>
                </tr>
              </thead>
              <tbody>
                {clientes.map(c => (
                  <tr key={c.id}>
                    <td><SeloDoTipo tipo={c.tipo} /></td>
                    <td><b>{c.nome}</b>{c.nome_contato && <small>{c.nome_contato}{c.cargo_contato && ` · ${c.cargo_contato}`}</small>}</td>
                    <td>{c.empresa}{c.documento && <small>{c.documento}</small>}{!c.empresa && !c.documento && '—'}</td>
                    <td>
                      {c.tipo === 'PJ' ? <Botao pequeno variante="discreto" onClick={() => abrirModal(c, 'ver')}>ver contatos</Botao>
                        : c.empresa_id ? <Botao pequeno variante="discreto" icone={mdiDomain} title="Ver empresa vinculada" onClick={() => abrirPorId(c.empresa_id!)}>{c.empresa_vinculada?.nome || '—'}</Botao>
                          : '—'}
                    </td>
                    <td>{fmtTelefones(c.telefones) || '—'}</td>
                    <td className="acn-cli-email">{fmtEmails(c.emails) || '—'}</td>
                    <td>{cidadeDe(c) || '—'}</td>
                    <td>
                      <div className="acn-acoes-linha">
                        <Botao pequeno icone={mdiEyeOutline} onClick={() => abrirModal(c, 'ver')}>Ver</Botao>
                        {podeEditar && <>
                          <Botao pequeno variante="discreto" icone={mdiPencilOutline} title="Editar" aria-label={`Editar ${c.nome}`} onClick={() => abrirModal(c, 'editar')} />
                          {podeExcluir && <Botao pequeno variante="discreto" icone={mdiDeleteOutline} title="Excluir" aria-label={`Excluir ${c.nome}`} onClick={() => excluir(c)} />}
                        </>}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </TelaVn>

      {modalForm !== null && (modoForm === 'ver' ? (
        <JanelaVn tamanho="media" className="acn-cli-jan-vn" titulo={modalForm.nome} nome="Dados do Cliente" selos={<SeloDoTipo tipo={modalForm.tipo} />} sub="Dados do cliente" onFechar={fecharJanela}
          rodape={<>
            {podeEditar && <Botao variante="primario" icone={mdiPencilOutline} onClick={() => setModoForm('editar')}>Editar este cadastro</Botao>}
            <Botao onClick={fecharJanela}>Fechar</Botao>
          </>}>
          {!podeEditar && <Faixa tom="info">Acesso somente de visualização. Contate um administrador para editar.</Faixa>}
          <FichaDoCliente key={modalForm.id} c={modalForm as Cliente} onVerVinculado={abrirPorId} currentUser={currentUser} />
        </JanelaVn>
      ) : (
        // a chave é o cadastro: sem ela, abrir o vinculado de dentro da edição deixava os campos do anterior e o Salvar os gravava no outro cadastro
        <FormCliente key={modalForm.id || 'novo'} initial={modoForm === 'novo' ? {} : modalForm} onSave={salvou} onCancel={fecharJanela} onVerVinculado={abrirPorId} currentUser={currentUser} />
      ))}
    </>
  );
}
