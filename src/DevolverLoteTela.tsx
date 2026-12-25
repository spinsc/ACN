// PCP 2.6 (17/12/2026): "Devolver ao Comercial" em lote, com uma categoria e um motivo só. Antes eram N janelas com o motivo digitado em cada uma.
// Cada OP é devolvida pela mesma `devolverOp` da janela avulsa (etapa conferida, histórico, registro da categoria); o Comercial recebe UMA menção pelo lote.
import { useRef, useState } from 'react';
import { Botao } from './Interface';
import { JanelaVn } from './VisualNovoJanela';
import { CartaoVn, FaixaVn } from './VisualNovo';
import './visual-novo-op.css';
import './visual-novo-config.css';
import { barradaPorPausa } from './PausaDaOp';
import { CATEGORIAS_DO_COMERCIAL, erroDaDevolucao } from './Devolucao';
import { devolverOp } from './DevolverOp';
import { avisarDevolucaoDoLote } from './DevolucaoAviso';
import { mostrarAviso } from './Feedback';
import type { UsuarioLogado } from './UsuarioLogado';
import type { Opl } from './OpTipo';

export function ModalDevolverLote({ base, ops, currentUser, onClose, onFeito }: { base: string; ops: Opl[]; currentUser: UsuarioLogado; onClose: () => void; onFeito: () => void }) {
  const [marcadas, setMarcadas] = useState<Set<string>>(() => new Set(ops.map((o) => String(o.id))));
  const [restantes, setRestantes] = useState<Opl[]>(ops);
  const [categoria, setCategoria] = useState('');
  const [motivo, setMotivo] = useState('');
  const [salvando, setSalvando] = useState(false);
  const emAcao = useRef(false);   // clique duplo devolvia duas vezes
  const escolhidas = restantes.filter((o) => marcadas.has(String(o.id)));

  const confirmar = async () => {
    if (emAcao.current) return;
    if (!escolhidas.length) { mostrarAviso('Marque ao menos uma unidade para devolver.', 'atencao'); return; }
    const erroDaTela = erroDaDevolucao({ setorOrigem: 'PCP', destino: 'comercial', categoria, motivo });
    if (erroDaTela) { mostrarAviso(erroDaTela, 'atencao'); return; }
    emAcao.current = true;
    setSalvando(true);
    try {
      if (await barradaPorPausa(escolhidas)) return;
      const feitas: Opl[] = [];
      const avisos: string[] = [];
      let parou = '';
      // para na primeira que não grava (como os outros lotes do PCP) e diz até onde foi; a janela fica com o que faltou
      for (const opl of escolhidas) {
        const r = await devolverOp({ opl, destino: 'comercial', motivo: motivo.trim(), categoria, setorOrigem: 'PCP', currentUser, semAviso: true });
        if (r.erro) { parou = `Não foi possível devolver a OP ${opl.opl}: ${r.erro}`; break; }
        feitas.push(opl);
        r.avisos.forEach((a) => avisos.push(`${opl.opl}: ${a}`));
      }
      if (feitas.length) avisos.push(...await avisarDevolucaoDoLote({ ops: feitas, categoria, motivo: motivo.trim(), usuario: currentUser }));
      if (parou) mostrarAviso(`${parou}${feitas.length ? ` Antes dela, ${feitas.length} foram devolvidas.` : ' Nenhuma foi devolvida.'}`, 'erro');
      if (avisos.length) mostrarAviso(avisos.slice(0, 8).join('\n') + (avisos.length > 8 ? `\n… e mais ${avisos.length - 8}.` : ''), 'erro');
      if (!parou) { mostrarAviso(`${feitas.length} OP(s) devolvida(s) ao Comercial.`, 'ok'); onFeito(); return; }
      setRestantes((r) => r.filter((o) => !feitas.includes(o)));
    } finally {
      emAcao.current = false;
      setSalvando(false);
    }
  };

  const sair = () => { if (restantes.length < ops.length) onFeito(); else onClose(); };
  return (
    <JanelaVn nome={`Devolver lote ${base} ao Comercial`} titulo="Devolver ao Comercial" sub={`Lote ${base}`} tamanho="media" className="acn-jop-form acn-dvo-jan" onFechar={salvando ? undefined : sair}
      rodape={<>
        <Botao variante="perigo" className="acn-dvo-confirma" disabled={salvando || !escolhidas.length} onClick={confirmar}>
          {salvando ? 'Devolvendo...' : `Devolver ${escolhidas.length} OP(s)`}
        </Botao>
        <Botao disabled={salvando} onClick={sair}>Cancelar</Botao>
      </>}>
      {restantes.length < ops.length && <FaixaVn tom="ruim">{ops.length - restantes.length} unidade(s) já foram devolvidas; o que está na lista é o que falta.</FaixaVn>}
      <p className="acn-ajuda">
        Falta o que o PCP precisa para configurar (itens vendidos, veículo, respostas do carro...). Uma categoria e um motivo só valem para as marcadas, e o vendedor recebe um aviso pelo lote.
      </p>
      <CartaoVn titulo="Unidades" extra={<span className="acn-cfg-conta">{escolhidas.length} de {restantes.length} marcadas</span>}>
        <div className="acn-eng-selecao" data-teste="unidades-a-devolver">
          {restantes.map((o) => (
            <label key={String(o.id)} className="acn-eng-selecao-linha">
              <input type="checkbox" checked={marcadas.has(String(o.id))} onChange={(e) => setMarcadas((s) => { const n = new Set(s); if (e.target.checked) n.add(String(o.id)); else n.delete(String(o.id)); return n; })} />
              <span className="acn-kb-cresce">{String(o.opl)}</span>
            </label>
          ))}
        </div>
        <div className="acn-acoes-linha quebra">
          <Botao pequeno disabled={escolhidas.length === restantes.length} onClick={() => setMarcadas(new Set(restantes.map((o) => String(o.id))))}>Marcar todas</Botao>
          <Botao pequeno variante="discreto" disabled={!escolhidas.length} onClick={() => setMarcadas(new Set())}>Desmarcar todas</Botao>
        </div>
      </CartaoVn>
      <div>
        <label className="acn-label" htmlFor="dvl-categoria">Categoria *</label>
        <select id="dvl-categoria" className="acn-input" value={categoria} onChange={(e) => setCategoria(e.target.value)}>
          <option value="">Escolha…</option>
          {CATEGORIAS_DO_COMERCIAL.map((c) => <option key={c.id} value={c.id}>{c.rotulo}</option>)}
        </select>
      </div>
      <div>
        <label className="acn-label" htmlFor="dvl-motivo">Motivo / problema identificado *</label>
        <textarea id="dvl-motivo" className="acn-input acn-dvo-motivo" rows={3} value={motivo} onChange={(e) => setMotivo(e.target.value)} placeholder="Ex.: falta o veículo das unidades" />
      </div>
    </JanelaVn>
  );
}
