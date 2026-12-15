// A janela de "Falta material" e de "Liberar com pendência" do Almoxarifado e do Telecom, com os ITENS da OP (Onda 2, itens 2.1 e 2.2, decisão D4 do Matheus em 11/12/2026): a pessoa marca o que falta
// (ou o que fica pendente) e a quantidade de cada item, e escreve o motivo. As regras (o que impede de confirmar, o texto, quem é avisado) moram em FaltaDeMaterial.ts; quem grava na OP e avisa o PCP e o
// Compras é a tela que abre esta janela. A lista vem da separação (`conferenciaPorItem`): o que já está separado completo não é oferecido, e o que foi separado pela metade traz só a diferença.
import React, { useMemo, useState } from 'react';
import { Botao } from './Interface';
import { mostrarAviso } from './Feedback';
import { conferenciaPorItem } from './ItensAgrupados';
import { itensParaEscolher, erroDaFalta, fmtQuantidade, type TipoDaFalta, type ItemEscolhido } from './FaltaDeMaterial';
import type { Opl } from './OpTipo';

export type DadosDaFalta = { texto: string; escolhidos: ItemEscolhido[] };

const TEXTOS: Record<TipoDaFalta, { titulo: string; aria: string; ajuda: string; rotuloMotivo: string; placeholder: string; botao: string; ocupado: string; id: string }> = {
  falta: {
    titulo: 'Apontar Falta de Material', aria: 'Apontar falta de material',
    ajuda: 'Marque o que está faltando e a quantidade que falta. O PCP e o Compras são avisados com esta lista.',
    rotuloMotivo: 'Motivo (e, se souber, quando o material chega) *', placeholder: 'ex: o fornecedor atrasou; chega na quinta', botao: 'CONFIRMAR FALTA', ocupado: 'Gravando...', id: 'alm-falta',
  },
  pendencia: {
    titulo: 'Liberar com Pendencia', aria: 'Liberar com pendência',
    ajuda: 'Marque os itens que ficam pendentes e a quantidade. O PCP e o Compras são avisados com esta lista.',
    rotuloMotivo: 'Motivo da pendência *', placeholder: 'ex: aguardando apenas o parafuso M10, o resto está completo', botao: 'LIBERAR COM PENDENCIA', ocupado: 'Gravando...', id: 'alm-pend',
  },
};

export function JanelaDeFalta({ tipo, opl, ocupado, onConfirmar, onClose }: { tipo: TipoDaFalta; opl: Opl; ocupado: boolean; onConfirmar: (dados: DadosDaFalta) => void; onClose: () => void }) {
  const t = TEXTOS[tipo];
  const itens = useMemo(() => itensParaEscolher(conferenciaPorItem(opl)), [opl.id]);
  const temBom = ((opl.bom_itens as unknown[] | null | undefined) || []).length > 0;
  const [marcados, setMarcados] = useState<Record<string, boolean>>({});
  const [quantidades, setQuantidades] = useState<Record<string, string>>({});
  const [texto, setTexto] = useState('');

  const escolhidos: ItemEscolhido[] = itens.filter(i => marcados[i.chave]).map(i => {
    const digitado = quantidades[i.chave];
    const q = digitado === undefined ? i.falta : (digitado.trim() === '' ? null : Number(digitado.replace(',', '.')));
    return { chave: i.chave, nome: i.nome, codigo: i.codigo || null, unidade: i.unidade || null, quantidade: q === null || !Number.isFinite(q) ? null : q };
  });
  const marcar = (chave: string, ligar: boolean) => setMarcados(m => ({ ...m, [chave]: ligar }));
  const todos = itens.length > 0 && itens.every(i => marcados[i.chave]);
  const confirmar = () => {
    const erro = erroDaFalta({ tipo, temLista: itens.length > 0, escolhidos, texto });
    if (erro) { mostrarAviso(erro, 'atencao'); return; }
    onConfirmar({ texto, escolhidos });
  };

  return (
    <div className="modal-overlay">
      <div className="modal-box acn-modal-cadastro acn-alm-jan acn-alm-falta" role="dialog" aria-label={t.aria}>
        <div className="acn-modal-cab">
          <span className="modal-title">{t.titulo} — OP {opl.opl}</span>
        </div>
        <div className="acn-modal-corpo acn-form-cheio">
          {itens.length > 0 ? (
            <>
              <div className="acn-ajuda">{t.ajuda}</div>
              <div className="acn-rolagem acn-alm-falta-lista" data-teste="lista-da-falta">
                <table className="acn-tabela acn-densa">
                  <thead><tr>
                    <th className="chk"><input type="checkbox" checked={todos} aria-label="Marcar todos os itens" onChange={e => setMarcados(Object.fromEntries(itens.map(i => [i.chave, e.target.checked])))} /></th>
                    <th>Item</th><th className="dir">Falta separar</th><th className="dir">Quantidade que {tipo === 'falta' ? 'falta' : 'fica pendente'}</th>
                  </tr></thead>
                  <tbody>
                    {itens.map(i => (
                      <tr key={i.chave} className={marcados[i.chave] ? 'acn-linha-marca' : undefined}>
                        <td className="chk"><input type="checkbox" checked={!!marcados[i.chave]} aria-label={`Falta ${i.nome}`} onChange={e => marcar(i.chave, e.target.checked)} /></td>
                        <td data-rot="Item">{i.nome}{i.codigo && <span className="acn-opit-peq">{i.codigo}</span>}</td>
                        <td className="dir sem-quebra" data-rot="Falta separar">{fmtQuantidade(i.falta)} {i.unidade}</td>
                        <td className="dir" data-rot="Quantidade">
                          <input type="number" min="0" step="any" className="acn-input acn-opit-sep" aria-label={`Quantidade que falta de ${i.nome}`} disabled={!marcados[i.chave]}
                            value={quantidades[i.chave] ?? String(i.falta)} onChange={e => setQuantidades(q => ({ ...q, [i.chave]: e.target.value }))} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          ) : (
            <div className="acn-ajuda" data-teste="sem-lista-da-falta">
              {temBom ? 'Todos os itens da lista de material já estão separados: descreva abaixo o que falta.' : 'Esta OP não tem lista de material: descreva abaixo o que falta.'} O PCP e o Compras são avisados.
            </div>
          )}
          <div className="form-group">
            <label className="acn-label" htmlFor={t.id}>{t.rotuloMotivo}</label>
            <textarea id={t.id} className="acn-input" rows={3} placeholder={t.placeholder} value={texto} onChange={e => setTexto(e.target.value)} />
          </div>
        </div>
        <div className="acn-modal-rodape acn-sac-rodape">
          <Botao variante={tipo === 'falta' ? 'perigo' : 'primario'} disabled={ocupado} onClick={confirmar}>{ocupado ? t.ocupado : t.botao}</Botao>
          <Botao onClick={onClose}>Cancelar</Botao>
        </div>
      </div>
    </div>
  );
}
