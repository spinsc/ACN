// A janela "Aplicar ao cadastro" (09/12/2026, E6 de MODULO_FISCAL/PLANO_ENTRADA_DE_NOTAS.md): mostra, campo a campo, o que o cadastro do item tem AGORA e o que a última nota de uma empresa traz,
// e a pessoa marca o que quer aplicar. Nada vem marcado. A janela lê o cadastro do banco ao abrir (nunca o que está digitado na ficha) e o banco confere tudo de novo ao gravar
// (supabase/sql/fiscal_custo_aplicar.sql): se outra pessoa mexeu no meio, recusa e a janela pede para ler de novo. Acima de 30% de diferença no custo pede o motivo e deixa aplicar.
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { mdiCheck } from '@mdi/js';
import { Botao, Faixa, Selo } from './Interface';
import { JanelaFis } from './FiscalPecasVn';
import { dataCurta } from './FiscalEntradaComum';
import { rotuloDaEmpresa } from './Empresas';
import type { CustoDaEntrada } from './FiscalCusto';
import { aplicarAoCadastro, lerCadastroParaAplicar, type CadastroLido } from './FiscalCustoAplicarDados';
import {
  avisoDasOpsComNota, erroDaAplicacao, LIMITE_QUE_PEDE_MOTIVO_PCT, MOTIVO_MINIMO_DE_LETRAS, pedeMotivo, pedidoDeAplicacao, planejarAplicacao, type CampoAplicavel, type PlanoDoCampo,
} from './FiscalCustoAplicar';
import { podeCadastrarItens, podeEditarCadastroFiscal } from './utils/permissoes';
import type { UsuarioLogado } from './UsuarioLogado';
import './fiscal.css';

const percentual = (v: number): string => `${v > 0 ? '+' : ''}${v.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`;

/** Quem vê o botão "Aplicar ao cadastro": quem pode aplicar ao menos um dos campos (o Admin, todos; Admin, gerentes e Fiscal, o CEST e a origem). */
export function podeAplicarAoCadastro(usuario: UsuarioLogado | null | undefined): boolean {
  return !!usuario && (podeCadastrarItens(usuario) || podeEditarCadastroFiscal(usuario));
}

function SituacaoDoCampo({ p }: { p: PlanoDoCampo }) {
  if (p.estado === 'igual') return <Selo familia="ok" ponto={false}>Já está igual</Selo>;
  if (p.estado === 'sem_dado') return <Selo familia="neutro" ponto={false} title={p.motivo}>A nota não traz</Selo>;
  if (p.estado === 'bloqueado') return <Selo familia="atencao" ponto={false} title={p.motivo}>Não se aplica por aqui</Selo>;
  if (p.estado === 'sem_permissao') return <Selo familia="neutro" ponto={false} title={p.motivo}>Sem permissão</Selo>;
  if (p.campo === 'custo' && p.diferencaPct != null) {
    return <Selo familia={p.trava ? 'erro' : 'atencao'} ponto={false} title="Custo total da nota (com IPI e ST) contra o do cadastro">{p.trava ? `Mais de ${LIMITE_QUE_PEDE_MOTIVO_PCT}%: ` : ''}{percentual(p.diferencaPct)}</Selo>;
  }
  return <Selo familia="atencao" ponto={false}>Difere</Selo>;
}

export function ModalAplicarAoCadastro({ itemId, entrada, currentUser, onClose, onAplicado, onReler }: {
  itemId: string; entrada: CustoDaEntrada; currentUser: UsuarioLogado; onClose: () => void;
  onAplicado: (resumo: string, depois: Record<string, unknown>) => void; onReler: () => void;
}) {
  const [lido, setLido] = useState<CadastroLido | null>(null);
  const [marcados, setMarcados] = useState<CampoAplicavel[]>([]);
  const [motivo, setMotivo] = useState('');
  const [gravando, setGravando] = useState(false);
  const [erro, setErro] = useState('');
  const [reler, setReler] = useState(false);

  const ler = useCallback(async () => {
    setLido(null);
    setLido(await lerCadastroParaAplicar(itemId));
  }, [itemId]);
  useEffect(() => { ler(); }, [ler]);

  const quem = useMemo(() => ({ admin: podeCadastrarItens(currentUser), fiscal: podeEditarCadastroFiscal(currentUser) }), [currentUser]);
  const planos = useMemo(() => (lido?.cad ? planejarAplicacao(lido.cad, entrada, quem) : []), [lido, entrada, quem]);
  const exigeMotivo = pedeMotivo(planos, marcados);
  const impedimento = lido?.cad ? erroDaAplicacao(planos, marcados, motivo) : 'Aguarde a leitura do cadastro.';
  const aviso = avisoDasOpsComNota(lido?.opsComNota ?? null, marcados);
  const alternar = (c: CampoAplicavel) => { setErro(''); setMarcados(m => (m.includes(c) ? m.filter(x => x !== c) : [...m, c])); };

  const aplicar = async () => {
    if (gravando || !lido?.cad || impedimento) return;
    setGravando(true); setErro(''); setReler(false);
    const r = await aplicarAoCadastro(pedidoDeAplicacao(itemId, entrada, lido.cad, marcados, motivo), currentUser, { numero: entrada.numero, empresa: entrada.empresa });
    setGravando(false);
    if (!r.ok) { setErro(r.erro); setReler(r.reler); return; }
    const nomes = planos.filter(p => marcados.includes(p.campo)).map(p => p.rotulo.toLowerCase());
    onAplicado(`Aplicado ao cadastro (nota ${entrada.numero ?? '—'}${entrada.empresa ? ` da ${rotuloDaEmpresa(entrada.empresa)}` : ''}): ${nomes.join(', ')}.`, r.depois);
    onClose();
  };

  return (
    <JanelaFis titulo="Aplicar ao cadastro o que a nota traz" onClose={onClose}
      rodape={<>
        <Botao variante="primario" icone={mdiCheck} disabled={gravando || !!impedimento} onClick={aplicar} data-testid="aplicar-confirmar">{gravando ? 'Aplicando…' : 'Aplicar ao cadastro'}</Botao>
        <Botao onClick={onClose} disabled={gravando}>Cancelar</Botao>
      </>}>
      <div data-testid="aplicar-janela">
        <dl className="acn-fcad-dados">
          <div><dt>Item</dt><dd><strong>{lido?.cad ? `${lido.cad.codigo} — ${lido.cad.nome}` : '…'}</strong></dd></div>
          <div><dt>Última nota</dt><dd>{entrada.numero ?? '—'} · {dataCurta(entrada.emissao_dia)} · {entrada.empresa ? rotuloDaEmpresa(entrada.empresa) : 'sem empresa'}</dd></div>
          <div><dt>Fornecedor</dt><dd>{entrada.fornecedor || '—'}</dd></div>
        </dl>

        {!lido && <p className="acn-fcad-dica" data-testid="aplicar-lendo">Lendo o cadastro do item…</p>}
        {lido?.erro && <Faixa tom="erro" acao={<Botao pequeno onClick={ler}>Tentar de novo</Botao>}>{lido.erro} Nada foi alterado.</Faixa>}
        {lido?.cad && !lido.cad.ativo && <Faixa tom="erro">Este item está desativado: nada se aplica a ele.</Faixa>}

        {lido?.cad?.ativo && (
          <>
            <p className="acn-fcad-dica">O cadastro tem um custo só, e cada empresa tem a sua última nota: você escolhe de qual aplicar. Nada vem marcado; marque o que quer levar ao cadastro.</p>
            <div className="acn-rolagem">
              <table className="acn-tabela acn-densa acn-fapl-tabela" data-testid="aplicar-tabela">
                <thead><tr><th aria-label="Aplicar"></th><th>Campo</th><th>No cadastro hoje</th><th>Na nota</th><th>Situação</th></tr></thead>
                <tbody>
                  {planos.map(p => (
                    <tr key={p.campo} data-testid={`aplicar-${p.campo}`}>
                      <td><input type="checkbox" checked={marcados.includes(p.campo)} disabled={p.estado !== 'aplicavel' || gravando} onChange={() => alternar(p.campo)} aria-label={`Aplicar ${p.rotulo}`} /></td>
                      <td><strong>{p.rotulo}</strong></td>
                      <td>{p.antes}</td>
                      <td>{p.depois}</td>
                      <td><SituacaoDoCampo p={p} />{p.motivo && <span className="acn-fcus-2a">{p.motivo}</span>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {exigeMotivo && (
              <div className="acn-fapl-motivo" data-testid="aplicar-motivo">
                <label className="acn-label" htmlFor="apl-motivo">Motivo da mudança de custo (obrigatório: passa de {LIMITE_QUE_PEDE_MOTIVO_PCT}% de diferença)</label>
                <textarea id="apl-motivo" className="acn-input" rows={2} value={motivo} onChange={e => setMotivo(e.target.value)} disabled={gravando}
                  placeholder={`Pelo menos ${MOTIVO_MINIMO_DE_LETRAS} letras: por que o custo mudou tanto?`} />
              </div>
            )}
            {aviso && <Faixa tom="atencao">{aviso}</Faixa>}
            {marcados.length > 0 && impedimento && <p className="acn-fcad-dica" data-testid="aplicar-impedimento">{impedimento}</p>}
          </>
        )}

        {erro && (
          <Faixa tom="erro" acao={reler ? <Botao pequeno onClick={() => { onReler(); onClose(); }}>Fechar e ler de novo</Botao> : undefined}>
            <span data-testid="aplicar-erro">{erro}</span> Nada foi alterado.
          </Faixa>
        )}
      </div>
    </JanelaFis>
  );
}
