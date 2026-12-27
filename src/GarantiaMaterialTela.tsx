// ─────────────────────────────────────────────────────────────────────────────
// OP DE GARANTIA — a leitura e a janela "Enviar material ao cliente" da ficha de garantia (pedido do Matheus em 11/12/2026). As regras estão em GarantiaMaterial.ts.
//
// A janela não cria tela nova para os setores: a OP que ela grava anda pelo caminho que a OP de envio já tem (Almoxarifado → frete → Fiscal → entrega), com o selo
// GARANTIA em toda fila. A OP só é gravada se a lista tem código do cadastro, o número não existe e o endereço está completo; a ficha ganha a linha no histórico depois.
// ─────────────────────────────────────────────────────────────────────────────
import { useEffect, useRef, useState } from 'react';
import { bancoGarantia as supabase, bancoOp } from './banco';
import type { Database as BancoG } from './banco/tipos.garantia';
import { Botao, Faixa, hojeISO } from './Interface';
import { podeDescartarJanela } from './JanelaFecharFora';
import { FaixaVn, ParteVn } from './VisualNovo';
import { JanelaVn } from './VisualNovoJanela';
import './visual-novo-cadastros.css';
import './visual-novo-garantia.css';
import { confirmar, mostrarAviso } from './Feedback';
import { explicarErroDoBanco } from './ErroDoBanco';
import { logChange } from './AuditSystem';
import { BomEditor } from './OpItens';
import { CampoCep } from './CampoCep';
import { CampoTelefone } from './CampoTelefone';
import { EscolhaDeEmpresa } from './EscolhaDeEmpresa';
import { UFS } from './FluxoEntrega';
import { formatarDocumento } from './ClienteDocumentoOp';
import type { CodigoDeEmpresa } from './Empresas';
import {
  formularioInicial, erroDoMaterial, payloadDaOpDeGarantia, registrarOpDeGarantia, eventoDaOpDeGarantia, empresaDaOrigem, numeroSugerido, linhasPreenchidas,
  type FormDoMaterial,
} from './GarantiaMaterial';
import type { FichaG } from './GarantiaDominio';
import type { UsuarioLogado } from './UsuarioLogado';
import type { Livre } from './LivreTipos';

export type MaterialDaFicha = {
  lido: boolean;
  erro: string;
  ops: Array<{ id: string; opl: string; status_geral: string | null; data_prevista_entrega: string | null }>;
  ordens: Array<{ id: string; numero_os: string | null; status: string | null }>;
  recarregar: () => void;
};

/** As OPs de garantia e as OS desta ficha (para a seção do material e para o encerramento). Relê quando a ficha muda. Leitura recusada devolve `erro` e `lido` falso:
 *  nunca vale como "nada a caminho". */
export function useMaterialDaFicha(g: FichaG | null | undefined): MaterialDaFicha {
  const [estado, setEstado] = useState<Omit<MaterialDaFicha, 'recarregar'>>({ lido: false, erro: '', ops: [], ordens: [] });
  const [vez, setVez] = useState(0);
  useEffect(() => {
    if (!g?.id) return;
    let vivo = true;
    Promise.all([
      supabase.from('oples').select('id,opl,status_geral,data_prevista_entrega').eq('garantia_id', g.id).order('opl'),
      supabase.from('sac_ordens_servico').select('id,numero_os,status').eq('garantia_id', g.id),
    ]).then(([ops, os]) => {
      if (!vivo) return;
      const erro = ops.error?.message || os.error?.message || '';
      if (erro) { setEstado(e => ({ ...e, lido: false, erro })); return; }
      setEstado({ lido: true, erro: '', ops: (ops.data || []) as MaterialDaFicha['ops'], ordens: (os.data || []) as MaterialDaFicha['ordens'] });
    });
    return () => { vivo = false; };
  }, [g?.id, g?.atualizado_em, vez]);
  return { ...estado, recarregar: () => setVez(v => v + 1) };
}

type Origem = { id?: string; opl?: string | null; faturamento_empresa?: string | null } | null;

/** A janela "Enviar material ao cliente": a lista do material (itens do cadastro), a empresa da nota, o número da OP, quem recebe e onde, e o prazo. */
export function ModalEnviarMaterial({ g, currentUser, executar, onFechar, onGerada }: {
  g: FichaG; currentUser: UsuarioLogado;
  executar: (operacao: (gg: FichaG, agora: string) => Livre) => Promise<unknown>;
  onFechar: () => void; onGerada: () => void;
}) {
  const [form, setForm] = useState<FormDoMaterial | null>(null);
  const [origem, setOrigem] = useState<Origem>(null);
  const [erroLeitura, setErroLeitura] = useState('');
  const [erro, setErro] = useState('');
  const [salvando, setSalvando] = useState(false);
  const travado = useRef(false);   // o clique duplo não grava duas OPs
  const [tentativa, setTentativa] = useState(0);
  const corpo = useRef<HTMLDivElement>(null);

  // a OP de origem (para a empresa e o número sugerido) e os números que já existem com o mesmo começo (segunda remessa da mesma ficha ganha "-2")
  useEffect(() => {
    let vivo = true;
    (async () => {
      setErroLeitura('');
      let o: Origem = null;
      if (g.origem_tipo === 'op' && g.opl_id) {
        const { data, error } = await supabase.from('oples').select('id,opl,faturamento_empresa').eq('id', g.opl_id).maybeSingle();
        if (!vivo) return;
        if (error) { setErroLeitura(`Não foi possível ler a OP de origem (${explicarErroDoBanco(error)}).`); return; }
        o = data || { opl: g.origem_ref };
      } else if (g.origem_tipo === 'op' && g.origem_ref) o = { opl: g.origem_ref };
      const sugerido = numeroSugerido(g, o?.opl);
      let existentes: string[] = [];
      if (sugerido) {
        const { data, error } = await supabase.from('oples').select('opl').like('opl', `${sugerido}%`);
        if (!vivo) return;
        if (error) { setErroLeitura(`Não foi possível conferir os números de OP que já existem (${explicarErroDoBanco(error)}).`); return; }
        existentes = (data || []).map(x => String(x.opl || ''));
      }
      if (!vivo) return;
      setOrigem(o);
      setForm(formularioInicial(g, o, existentes, hojeISO()));
    })();
    return () => { vivo = false; };
  }, [g.id, tentativa]);

  const mudar = (campo: keyof FormDoMaterial, valor: unknown) => { setErro(''); setForm(f => (f ? { ...f, [campo]: valor } as FormDoMaterial : f)); };
  const sugerida = empresaDaOrigem(origem);
  const pecasDaFicha = (Array.isArray(g.pecas) ? g.pecas : []).map((p: Livre) => `${p.quantidade}× ${p.descricao}`);

  const gerar = async () => {
    if (!form || travado.current) return;
    const hoje = hojeISO();
    const e = erroDoMaterial(form, hoje);
    if (e) { setErro(e); return; }
    travado.current = true; setSalvando(true);
    try {
      const numero = form.numero.trim();
      const { data: repetida, error: erroNumero } = await supabase.from('oples').select('id').eq('opl', numero).limit(1);
      if (erroNumero) { setErro(`Não foi possível conferir se o número ${numero} já existe (${explicarErroDoBanco(erroNumero)}). Nada foi gravado.`); return; }
      if ((repetida || []).length) { setErro(`Já existe OP com o número ${numero}. Use outro número.`); return; }
      const itens = linhasPreenchidas(form.itens).length;
      if (!await confirmar(`Gerar a OP de garantia ${numero}, com ${itens} ${itens === 1 ? 'item' : 'itens'}?\n\nEla vai direto para a fila do Almoxarifado (sem passar pelo PCP), que separa e embala; o pedido de frete vai à Logística e, quando o frete sair, a OP segue ao Fiscal para a nota de remessa em garantia. Valor zero: não gera comissão.`)) return;
      const agora = new Date().toISOString();
      const payload = payloadDaOpDeGarantia(g, form, currentUser, agora, hoje);
      const { data: op, error } = await supabase.from('oples').insert([payload as BancoG['public']['Tables']['oples']['Insert']]).select('id,opl,status_geral').single();
      if (error || !op) { setErro(`A OP não foi criada: ${error ? explicarErroDoBanco(error) : 'o banco não devolveu a OP'}. Nada foi gravado.`); return; }
      logChange({ module: 'garantia', entityType: 'oples', entityId: op.id, changeType: 'INSERT', oldRow: null, newRow: { ...payload, id: op.id }, user: currentUser });
      const avisos: string[] = [];
      const { error: erroLog } = await bancoOp.from('logs_movimentacao_opl').insert([{
        opl_id: op.id, numero_opl: op.opl, setor: 'SAC', evento: eventoDaOpDeGarantia(g),
        status_anterior: null as string | null, status_novo: op.status_geral, usuario_nome: (currentUser?.nome || null) as string, data_hora: agora,
      }]);
      if (erroLog) avisos.push(`o histórico da OP não foi gravado (${explicarErroDoBanco(erroLog)})`);
      const registrou = await executar((gg: FichaG, quando: string) => registrarOpDeGarantia(gg, currentUser, op.opl, itens, quando));
      if (!registrou) avisos.push('a linha no histórico da ficha não foi gravada (a OP aparece mesmo assim na seção "Material enviado ao cliente")');
      if (avisos.length) mostrarAviso(`A OP de garantia ${op.opl} foi criada e já está na fila do Almoxarifado, mas ${avisos.join('; e ')}.`, 'atencao');
      else mostrarAviso(`OP de garantia ${op.opl} criada: já está na fila do Almoxarifado, com o selo GARANTIA.`, 'ok');
      onGerada();
      onFechar();
    } finally {
      travado.current = false; setSalvando(false);
    }
  };

  return (
    <JanelaVn className="acn-garv-janela" titulo="Enviar material ao cliente" nome={`Enviar material ao cliente — ${g.numero}`} sub={[g.numero, g.cliente_nome].filter(Boolean).join(' · ')} teste="janela-material-garantia"
      onFechar={async () => { if (!salvando && await podeDescartarJanela(corpo.current)) onFechar(); }}
      rodape={<>
        <Botao variante="primario" onClick={gerar} disabled={!form || salvando}>{salvando ? 'Gerando…' : 'Gerar OP de garantia'}</Botao>
        <Botao onClick={onFechar} disabled={salvando}>Cancelar</Botao>
      </>}>
        <div ref={corpo} className="acn-garv-pilha">
          <FaixaVn tom="info" titulo="Esta janela gera uma OP de garantia (valor zero, sem cobrança)">
            Ela nasce na fila do <strong>Almoxarifado</strong>, sem passar pelo PCP, já com a lista abaixo:
            o Almoxarifado separa (o estoque baixa) e embala, o pedido de frete vai à <strong>Logística</strong> e, quando o frete sai, a OP vai ao <strong>Fiscal</strong> para a nota de
            remessa em garantia. Todos os setores veem o selo <strong>GARANTIA</strong>.
          </FaixaVn>
          {erroLeitura && <Faixa tom="erro" acao={<Botao pequeno onClick={() => setTentativa(t => t + 1)}>Tentar de novo</Botao>}>{erroLeitura}</Faixa>}
          {!form && !erroLeitura && <div className="acn-ajuda">Lendo a OP de origem…</div>}
          {form && <>
            <div className="acn-gar-grade">
              <div><label className="acn-label" htmlFor="gm-numero">Número da OP de garantia *</label>
                <input id="gm-numero" className="acn-input" value={form.numero} onChange={e => mudar('numero', e.target.value)} placeholder="Ex.: A1562.2610-G0002" />
                <div className="acn-ajuda">{numeroSugerido(g, origem?.opl) ? 'Sugerido: a OP de origem + G + o número da ficha.' : 'A ficha não tem OP de origem: digite o número (comece com A para ACN ou D para DETECH).'}</div></div>
              <EscolhaDeEmpresa valor={(form.empresa || null) as CodigoDeEmpresa | null} onChange={v => mudar('empresa', v)} rotulo="Empresa que emite a nota de remessa *"
                sugerida={sugerida} ajuda={sugerida ? `A OP de origem é da ${sugerida}.` : 'Sem OP de origem: escolha.'} />
            </div>

            <ParteVn titulo="Material a enviar *">
            {pecasDaFicha.length > 0 && <div className="acn-ajuda" data-teste="pecas-da-ficha">Peças cadastradas na ficha, para lembrar: {pecasDaFicha.join('; ')}. Escolha cada item do cadastro (com código) e a quantidade.</div>}
            <BomEditor linhas={form.itens} onChange={v => mudar('itens', v)} currentUser={currentUser} />
            </ParteVn>

            <ParteVn titulo="Entrega (frete por nossa conta)">
            <div className="acn-gar-grade">
              <div><label className="acn-label" htmlFor="gm-dest">Quem recebe *</label>
                <input id="gm-dest" className="acn-input" value={form.destinatario} onChange={e => mudar('destinatario', e.target.value)} /></div>
              <div><label className="acn-label" htmlFor="gm-doc">CPF ou CNPJ de quem recebe *</label>
                <input id="gm-doc" className="acn-input" inputMode="numeric" value={form.documento} onChange={e => mudar('documento', formatarDocumento(e.target.value))} placeholder="000.000.000-00" /></div>
              <div><label className="acn-label">Telefone de quem recebe *</label>
                <CampoTelefone valor={form.telefone} onChange={v => mudar('telefone', v)} aria-label="Telefone de quem recebe" /></div>
              <div><label className="acn-label">CEP *</label>
                <CampoCep valor={form.cep} onChange={v => mudar('cep', v)} onResultado={(r: Livre) => {
                  if (r?.status !== 'ok') return;
                  setForm(f => (f ? { ...f, cidade: r.cidade || f.cidade, uf: r.uf || f.uf, logradouro: f.logradouro || r.logradouro || '', bairro: f.bairro || r.bairro || '' } : f));
                }} /></div>
              <div><label className="acn-label" htmlFor="gm-cidade">Cidade *</label>
                <input id="gm-cidade" className="acn-input" value={form.cidade} onChange={e => mudar('cidade', e.target.value)} /></div>
              <div><label className="acn-label" htmlFor="gm-uf">UF *</label>
                <select id="gm-uf" className="acn-input" value={form.uf} onChange={e => mudar('uf', e.target.value)}>
                  <option value="">—</option>
                  {UFS.map(u => <option key={u} value={u}>{u}</option>)}
                </select></div>
              <div><label className="acn-label" htmlFor="gm-rua">Rua *</label>
                <input id="gm-rua" className="acn-input" value={form.logradouro} onChange={e => mudar('logradouro', e.target.value)} /></div>
              <div><label className="acn-label" htmlFor="gm-num">Número *</label>
                <input id="gm-num" className="acn-input" value={form.numero_endereco} onChange={e => mudar('numero_endereco', e.target.value)} /></div>
              <div><label className="acn-label" htmlFor="gm-bairro">Bairro *</label>
                <input id="gm-bairro" className="acn-input" value={form.bairro} onChange={e => mudar('bairro', e.target.value)} /></div>
              <div><label className="acn-label" htmlFor="gm-compl">Complemento *</label>
                <input id="gm-compl" className="acn-input" value={form.complemento} onChange={e => mudar('complemento', e.target.value)} placeholder='Se não houver, escreva "sem complemento"' /></div>
              <div><label className="acn-label" htmlFor="gm-prazo">Chegar ao cliente até *</label>
                <input id="gm-prazo" type="date" className="acn-input" min={hojeISO()} value={form.prazo} onChange={e => mudar('prazo', e.target.value)} /></div>
            </div>
            </ParteVn>
            <div><label className="acn-label" htmlFor="gm-obs">Recado ao Almoxarifado</label>
              <textarea id="gm-obs" className="acn-input" rows={2} value={form.observacao} onChange={e => mudar('observacao', e.target.value)}
                placeholder="Ex.: as peças que a Flash mandou estão na prateleira da garantia" /></div>
            {erro && <Faixa tom="erro">{erro}</Faixa>}
          </>}
        </div>
    </JanelaVn>
  );
}
