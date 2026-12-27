// ─────────────────────────────────────────────────────────────────────────────
// Admin › Feriados — dias sem contagem normal de tempo nas tarefas
// Trabalhar num feriado exige hora extra aprovada (HorasExtras.tsx). Os nacionais
// de 2026 e 2027 vêm cadastrados; a empresa inclui estaduais, municipais, pontes e,
// desde 02/12/2026, PERÍODOS (férias coletivas, feriado prolongado, troca de feriado):
// um feriado vai de uma data inicial até uma data final (FeriadosPeriodo.ts).
// ─────────────────────────────────────────────────────────────────────────────
import { useEffect, useState } from 'react';
import { bancoGeral as supabase } from './banco';
import { confirmar } from './Feedback';
import { definirFeriadosDoRelogio } from './utils/horasUteis';
import { Botao, Chips, Tag } from './Interface';
import { marcarDetalheGravado } from './JanelaFecharFora';
import { PainelDoAdmin } from './AdminPecas';   // visual novo (etapa 27, 27/12/2026)
import type { UsuarioLogado } from './UsuarioLogado';
import {
  ABRANGENCIAS, anosDosFeriados, conjuntoDeDias, diasDoFeriado, erroDoFeriado, feriadoParaGravar, feriadosDentroDoPeriodo, fimDoFeriado, textoDoPeriodo, tocaOAno,
  type FeriadoLinha, type FormFeriado,
} from './FeriadosPeriodo';

type Feriado = FeriadoLinha & { id: string; nome: string; abrangencia: string };

const usuarioLogado = () => { try { return JSON.parse(localStorage.getItem('user') || 'null'); } catch { return null; } };
const FORM_VAZIO: FormFeriado = { data: '', data_fim: '', nome: '', abrangencia: 'municipal' };

export default function PainelFeriados({ currentUser }: { currentUser?: UsuarioLogado }) {
  const usuario = currentUser || usuarioLogado();
  const [feriados, setFeriados] = useState<Feriado[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [ano, setAno] = useState(String(new Date().getFullYear()));
  const [form, setForm] = useState<FormFeriado>(FORM_VAZIO);
  const [editando, setEditando] = useState<string | null>(null);   // id do feriado que está sendo corrigido
  const [salvando, setSalvando] = useState(false);

  const carregar = async () => {
    setCarregando(true);
    const { data, error } = await supabase.from('feriados').select('*').order('data');
    if (error) alert('Não foi possível carregar os feriados: ' + error.message);
    // 15/12/2026 (PCP 6.1): o relógio de horas úteis desta sessão passa a conhecer o que acabou de ser cadastrado, sem esperar a leitura de 30 minutos (leitura recusada não mexe nele)
    else definirFeriadosDoRelogio(conjuntoDeDias(data || []));
    setFeriados(data || []);
    setCarregando(false);
  };
  useEffect(() => { carregar(); }, []);

  const anoAtual = new Date().getFullYear();
  const anos = anosDosFeriados(feriados, [String(anoAtual), String(anoAtual + 1)]);
  const doAno = feriados.filter(f => tocaOAno(f, ano));

  const dentro = form.data && form.data_fim ? feriadosDentroDoPeriodo(form, feriados.filter(f => f.id !== editando)) : [];

  const limpar = () => { marcarDetalheGravado(); setEditando(null); setForm(f => ({ ...FORM_VAZIO, abrangencia: f.abrangencia })); };

  const salvar = async () => {
    const erro = erroDoFeriado(form, feriados.filter(f => f.id !== editando));
    if (erro) { alert(erro); return; }
    const dados = feriadoParaGravar(form);
    setSalvando(true);
    const { error } = editando
      ? await supabase.from('feriados').update(dados).eq('id', editando)
      : await supabase.from('feriados').insert({ ...dados, criado_por_nome: usuario?.nome || null });
    setSalvando(false);
    if (error) { alert(`Não foi possível ${editando ? 'salvar o feriado' : 'adicionar o feriado'}: ` + error.message); return; }
    alert(editando ? `Feriado atualizado: ${dados.nome}.` : `Feriado adicionado: ${dados.nome}.`);
    setAno(form.data.slice(0, 4));
    limpar();
    carregar();
  };

  const editar = (f: Feriado) => {
    setEditando(f.id);
    setForm({ data: String(f.data).slice(0, 10), data_fim: f.data_fim ? String(f.data_fim).slice(0, 10) : '', nome: f.nome, abrangencia: f.abrangencia });
  };

  const remover = async (f: Feriado) => {
    if (!await confirmar(`Remover "${f.nome}" (${textoDoPeriodo(f)})? ${diasDoFeriado(f) > 1 ? 'Nesses dias' : 'Nesse dia'} o tempo das tarefas volta a contar normalmente.`)) return;
    const { error } = await supabase.from('feriados').delete().eq('id', f.id);
    if (error) { alert('Não foi possível remover o feriado: ' + error.message); return; }
    if (editando === f.id) limpar();
    alert('Feriado removido.');
    carregar();
  };

  // 12e57 (09/10/2026): só aparência — o tamanho da ajuda, o alinhamento do formulário, a largura do campo Nome e a rolagem da tabela saíram do style inline (acn-fer-*)
  return (
    <PainelDoAdmin className="acn-fer" guarda titulo="Feriados"
      sub={<>
        Nesses dias o tempo das tarefas não conta como horário normal: trabalhar exige hora extra aprovada pelo gestor.
        Os feriados nacionais de 2026 e 2027 já vêm cadastrados; inclua os estaduais, municipais, as pontes e os períodos em que a empresa folga
        (férias coletivas, feriado prolongado). Para um período, preencha a data final; para um dia só, deixe-a em branco.
        Para trocar um feriado de dia, corrija a data dele (ou remova e cadastre o novo).
      </>}>
      <div className="acn-filtros acn-fer-form acn-pcp-caixa">
        <div><label className="acn-label">{form.data_fim ? 'De' : 'Data'}</label>
          <input type="date" className="acn-input" value={form.data} onChange={e => setForm(f => ({ ...f, data: e.target.value }))} /></div>
        <div><label className="acn-label">Até (período)</label>
          <input type="date" className="acn-input" value={form.data_fim} min={form.data || undefined} onChange={e => setForm(f => ({ ...f, data_fim: e.target.value }))} /></div>
        <div className="acn-fer-nome"><label className="acn-label">Nome</label>
          <input className="acn-input" value={form.nome} placeholder="Ex.: Férias coletivas de fim de ano"
            onChange={e => setForm(f => ({ ...f, nome: e.target.value }))} /></div>
        <div><label className="acn-label">Tipo</label>
          <select className="acn-input" value={form.abrangencia} onChange={e => setForm(f => ({ ...f, abrangencia: e.target.value }))}>
            {Object.entries(ABRANGENCIAS).map(([v, r]) => <option key={v} value={v}>{r}</option>)}
          </select></div>
        <Botao variante="primario" data-acn-salvar="" disabled={salvando} onClick={salvar}>
          {salvando ? 'Salvando…' : editando ? 'Salvar alteração' : form.data_fim ? 'Adicionar período' : 'Adicionar feriado'}
        </Botao>
        {editando && <Botao variante="secundario" disabled={salvando} onClick={limpar}>Cancelar</Botao>}
      </div>
      {dentro.length > 0 && (
        <div className="acn-ajuda acn-fer-ajuda">
          Este período passa por: {dentro.map(o => `${o.nome} (${textoDoPeriodo(o)})`).join("; ")}. Eles continuam cadastrados.
        </div>
      )}
      <div className="acn-fer-anos" data-acn-nao-suja="">
        <Chips rotulo="Ano" ativo={ano} onChange={setAno}
          itens={anos.map(a => ({ id: a, rotulo: a, contagem: feriados.filter(f => tocaOAno(f, a)).length }))} />
      </div>
      <div className="acn-rolagem acn-fer-tabela" data-acn-imediato="">
        {carregando ? <div className="acn-empty">Carregando…</div> : doAno.length === 0 ? (
          <div className="acn-empty">Nenhum feriado cadastrado em {ano}.</div>
        ) : (
          <table className="acn-tabela">
            <thead><tr><th>Data</th><th>Feriado</th><th>Tipo</th><th>Ações</th></tr></thead>
            <tbody>
              {doAno.map(f => {
                const periodo = fimDoFeriado(f) !== String(f.data).slice(0, 10);
                const dia = new Date(String(f.data).slice(0, 10) + 'T12:00:00');
                return (
                  <tr key={f.id}>
                    <td className="acn-num acn-fer-data">{periodo ? textoDoPeriodo(f) : dia.toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit', year: 'numeric' })}</td>
                    <td className="acn-forte">{f.nome}</td>
                    <td><Tag>{ABRANGENCIAS[f.abrangencia] || f.abrangencia}</Tag></td>
                    <td>
                      <Botao variante="secundario" pequeno onClick={() => editar(f)}>Editar</Botao>{' '}
                      <Botao variante="perigo-sec" pequeno onClick={() => remover(f)}>Remover</Botao>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </PainelDoAdmin>
  );
}
