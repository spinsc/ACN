// ─────────────────────────────────────────────────────────────────────────────
// TelecomCampoTela — a aba "Campo" do Telecom (03/12/2026, pedido do usuário)
//
// O Telecom atende e instala fora da fábrica e organiza isso na aba Viagens (mais de um atendimento na mesma saída, provisionamento, aprovação). Esta aba mostra, só para leitura, as
// viagens em curso que levam OP do Telecom e as OPs de instalação externa que ainda não estão em viagem nenhuma, com o botão que abre a viagem (janela por cima, pelo endereço) ou a
// tela Viagens. A regra está em `TelecomCampo.ts`. Lê uma vez ao abrir (e no "Atualizar"): viagem não muda de minuto em minuto.
// ─────────────────────────────────────────────────────────────────────────────
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { bancoViagens as supabase } from './banco';
import { Botao, BotaoLink, Faixa, Selo, diaBR } from './Interface';
import { colunaDaViagem } from './ViagemFluxo';
import { abrirViagemPeloEndereco } from './ViagemNoEndereco';
import { abrirOpPeloEndereco } from './OpNoEndereco';
import { opsDeCampoSemViagem, viagensDoTelecom, type OpDoCampo, type ViagemDoCampo } from './TelecomCampo';
import './telecom.css';

export default function TelecomCampoTela({ ops }: { ops: (OpDoCampo & { cliente_nome?: string | null })[] }) {
  const [viagens, setViagens] = useState<ViagemDoCampo[] | null>(null);   // null = ainda não leu
  const [erro, setErro] = useState('');
  const vivo = useRef(true);

  const ler = useCallback(async () => {
    setErro('');
    const { data, error } = await supabase.from('viagens').select('id,titulo,status,data_saida,op_ids,vinculos').order('data_saida', { ascending: true, nullsFirst: false }).limit(500);
    if (!vivo.current) return;
    if (error) { setErro(error.message || 'sem resposta'); return; }
    setViagens((data || []) as unknown as ViagemDoCampo[]);
  }, []);

  useEffect(() => { vivo.current = true; ler(); return () => { vivo.current = false; }; }, [ler]);

  const doTelecom = useMemo(() => (viagens ? viagensDoTelecom(viagens, ops) : []), [viagens, ops]);
  const semViagem = useMemo(() => (viagens ? opsDeCampoSemViagem(ops, viagens) : []), [viagens, ops]);
  const abrirTelaDeViagens = () => window.dispatchEvent(new CustomEvent('acn:trocar-aba', { detail: { aba: 'viagens' } }));

  return (
    <div>
      {erro && (
        <Faixa tom="erro" acao={<Botao pequeno onClick={ler}>Tentar de novo</Botao>}>
          Não foi possível ler as viagens ({erro}). Isso não quer dizer que não haja viagem.
        </Faixa>
      )}
      <div className="sec-card">
        <div className="sec-header">
          <span>Viagens em curso com OP do Telecom {viagens ? `(${doTelecom.length})` : ''}</span>
          <span className="acn-tel-acoes-etapa">
            <Botao pequeno variante="discreto" onClick={ler}>Atualizar</Botao>
            <Botao pequeno variante="secundario" onClick={abrirTelaDeViagens} title="Organizar mais de um atendimento na mesma saída, provisionar e aprovar (precisa da aba Viagens)">Abrir a tela Viagens</Botao>
          </span>
        </div>
        <div className="sec-body acn-rolagem">
          {viagens === null ? (
            <div className="acn-tel-vazio">{erro ? 'Sem leitura das viagens.' : 'Carregando…'}</div>
          ) : doTelecom.length === 0 ? (
            <div className="acn-tel-vazio">Nenhuma viagem em curso leva OP do Telecom.</div>
          ) : (
            <table className="acn-tabela">
              <thead><tr><th>Viagem</th><th>Etapa</th><th>Saída</th><th>OPs do Telecom</th><th>Ações</th></tr></thead>
              <tbody>
                {doTelecom.map(({ viagem, ops: lista }) => {
                  const col = colunaDaViagem(viagem);
                  return (
                    <tr key={viagem.id}>
                      <td>{viagem.titulo || 'Viagem sem título'}</td>
                      <td><Selo familia={col.familia} ponto={false} title={col.ajuda}>{col.rotulo}</Selo></td>
                      <td>{viagem.data_saida ? diaBR(viagem.data_saida) : <span className="acn-fraco">sem data</span>}</td>
                      <td>{lista.map((o, i) => <span key={o.id}>{i > 0 && ', '}<BotaoLink onClick={() => abrirOpPeloEndereco(String(o.opl || ''))} title="Abrir a OP">{o.opl}</BotaoLink></span>)}</td>
                      <td><Botao pequeno variante="secundario" onClick={() => abrirViagemPeloEndereco(viagem.id)}>Abrir a viagem</Botao></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>

      <div className="sec-card">
        <div className="sec-header"><span>Instalação externa sem viagem {viagens ? `(${semViagem.length})` : ''}</span></div>
        <div className="sec-body acn-rolagem">
          {viagens === null ? (
            <div className="acn-tel-vazio">{erro ? 'Sem leitura das viagens.' : 'Carregando…'}</div>
          ) : semViagem.length === 0 ? (
            <div className="acn-tel-vazio">Toda OP de instalação externa do Telecom, depois do kit, já está em uma viagem.</div>
          ) : (
            <>
              <Faixa tom="atencao">A viagem da OP de adaptação externa nasce sozinha quando o kit fecha. Estas OPs passaram do kit e não aparecem em nenhuma viagem (ou a viagem foi recusada): abra a tela Viagens e ligue a OP à viagem certa.</Faixa>
              <table className="acn-tabela">
                <thead><tr><th>OP</th><th>Cliente</th><th>Ações</th></tr></thead>
                <tbody>
                  {semViagem.map(o => (
                    <tr key={o.id}>
                      <td><BotaoLink onClick={() => abrirOpPeloEndereco(String(o.opl || ''))} title="Abrir a OP">{o.opl}</BotaoLink></td>
                      <td>{(o as { cliente_nome?: string | null }).cliente_nome || '—'}</td>
                      <td><Botao pequeno variante="secundario" onClick={abrirTelaDeViagens}>Abrir a tela Viagens</Botao></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
