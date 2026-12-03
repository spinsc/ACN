// ─────────────────────────────────────────────────────────────────────────────
// TelecomCampoTela — a aba "Campo" do Telecom (03/12/2026, pedido do usuário)
//
// O Telecom atende e instala fora da fábrica e organiza isso na aba Viagens (mais de um atendimento na mesma saída, provisionamento, aprovação). Esta aba mostra as viagens em curso que
// levam OP ou OS do Telecom (e as visitas avulsas, viagens marcadas como atendimento do Telecom sem OP nem OS) e o que ainda está sem viagem (as OPs de instalação externa e as OS marcadas "o atendimento é do Telecom"), com o botão que abre a viagem (janela por cima, pelo
// endereço) e o **Criar viagem**: marca o que vai junto e a tela Viagens abre a "Nova viagem" já com as ligações; nada é gravado aqui, quem salva é a pessoa na tela Viagens.
// A regra está em `TelecomCampo.ts`. Lê uma vez ao abrir (e no "Atualizar"): viagem não muda de minuto em minuto.
// ─────────────────────────────────────────────────────────────────────────────
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { bancoViagens, bancoSac } from './banco';
import { Botao, BotaoLink, Faixa, Selo, diaBR } from './Interface';
import { colunaDaViagem } from './ViagemFluxo';
import { abrirViagemPeloEndereco } from './ViagemNoEndereco';
import { abrirOpPeloEndereco } from './OpNoEndereco';
import { novaViagemDoCampo, novaVisitaAvulsaDoCampo, opsDeCampoSemViagem, osDeCampoSemViagem, viagensDoTelecom, type OpDoCampo, type OsDoCampo, type ViagemDoCampo } from './TelecomCampo';
import './telecom.css';

export default function TelecomCampoTela({ ops }: { ops: OpDoCampo[] }) {
  const [viagens, setViagens] = useState<ViagemDoCampo[] | null>(null);   // null = ainda não leu
  const [oss, setOss] = useState<OsDoCampo[] | null>(null);
  const [erro, setErro] = useState('');
  const [marcados, setMarcados] = useState<Set<string>>(new Set());   // "op:<id>" e "os:<id>"
  const vivo = useRef(true);

  const ler = useCallback(async () => {
    setErro('');
    const [v, o] = await Promise.all([
      bancoViagens.from('viagens').select('id,titulo,status,data_saida,op_ids,vinculos,atendimento_setor').order('data_saida', { ascending: true, nullsFirst: false }).limit(500),
      bancoSac.from('sac_ordens_servico').select('id,numero_os,cliente_nome,status,viagem_id').eq('atendimento_setor', 'Telecom').not('status', 'in', '("Entregue","Cancelada")').limit(500),
    ]);
    if (!vivo.current) return;
    const falha = v.error || o.error;
    if (falha) { setErro(falha.message || 'sem resposta'); return; }
    setViagens((v.data || []) as unknown as ViagemDoCampo[]);
    setOss((o.data || []) as unknown as OsDoCampo[]);
  }, []);

  useEffect(() => { vivo.current = true; ler(); return () => { vivo.current = false; }; }, [ler]);

  const lido = viagens !== null && oss !== null;
  const doTelecom = useMemo(() => (lido ? viagensDoTelecom(viagens!, ops, oss!) : []), [lido, viagens, ops, oss]);
  const opsSemViagem = useMemo(() => (lido ? opsDeCampoSemViagem(ops, viagens!) : []), [lido, ops, viagens]);
  const osSemViagem = useMemo(() => (lido ? osDeCampoSemViagem(oss!, viagens!) : []), [lido, oss, viagens]);
  const abrirTelaDeViagens = () => window.dispatchEvent(new CustomEvent('acn:trocar-aba', { detail: { aba: 'viagens' } }));

  const alternar = (chave: string) => setMarcados(m => { const n = new Set(m); if (n.has(chave)) n.delete(chave); else n.add(chave); return n; });
  // só vale o que ainda está na lista (a releitura pode tirar uma OP que ganhou viagem)
  const opsMarcadas = opsSemViagem.filter(o => marcados.has('op:' + o.id));
  const osMarcadas = osSemViagem.filter(o => marcados.has('os:' + o.id));
  const totalMarcado = opsMarcadas.length + osMarcadas.length;
  const criarViagem = () => {
    if (!totalMarcado) return;
    // o recado é lido pela tela Viagens quando ela abre (ViagensTab); abre a Nova viagem com as ligações, sem gravar nada
    window.__acnDeepLink = { viagemNova: novaViagemDoCampo(opsMarcadas, osMarcadas) };
    abrirTelaDeViagens();
  };

  // a visita avulsa (sem OP nem OS) abre a Nova viagem só com a marca do Telecom; nada é gravado até a pessoa salvar na tela Viagens
  const novaVisitaAvulsa = () => { window.__acnDeepLink = { viagemNova: novaVisitaAvulsaDoCampo() }; abrirTelaDeViagens(); };

  const semLeitura = <div className="acn-tel-vazio">{erro ? 'Sem leitura das viagens.' : 'Carregando…'}</div>;

  return (
    <div>
      {erro && (
        <Faixa tom="erro" acao={<Botao pequeno onClick={ler}>Tentar de novo</Botao>}>
          Não foi possível ler as viagens e as OS do Telecom ({erro}). Isso não quer dizer que não haja viagem nem OS.
        </Faixa>
      )}
      <div className="sec-card">
        <div className="sec-hdr">
          <span>Viagens em curso do Telecom {lido ? `(${doTelecom.length})` : ''}</span>
          <span className="acn-tel-acoes-etapa">
            <Botao pequeno variante="discreto" onClick={ler}>Atualizar</Botao>
            <Botao pequeno variante="primario" onClick={novaVisitaAvulsa} title="Abre a Nova viagem já marcada como atendimento do Telecom, para uma visita que não tem OP nem OS; nada é gravado até você salvar (precisa da aba Viagens)">Nova visita avulsa</Botao>
            <Botao pequeno variante="secundario" onClick={abrirTelaDeViagens} title="Organizar mais de um atendimento na mesma saída, provisionar e aprovar (precisa da aba Viagens)">Abrir a tela Viagens</Botao>
          </span>
        </div>
        <div className="sec-body acn-rolagem">
          {!lido ? semLeitura : doTelecom.length === 0 ? (
            <div className="acn-tel-vazio">Nenhuma viagem em curso leva OP ou OS do Telecom nem está marcada como atendimento do Telecom.</div>
          ) : (
            <table className="acn-tabela">
              <thead><tr><th>Viagem</th><th>Etapa</th><th>Saída</th><th>OPs e OS do Telecom</th><th>Ações</th></tr></thead>
              <tbody>
                {doTelecom.map(({ viagem, ops: listaOps, oss: listaOs, avulsa }) => {
                  const col = colunaDaViagem(viagem);
                  return (
                    <tr key={viagem.id}>
                      <td>{viagem.titulo || 'Viagem sem título'}{avulsa && <> <Selo familia="info" ponto={false} title="Viagem marcada como atendimento do Telecom, sem OP nem OS ligada">Visita avulsa</Selo></>}</td>
                      <td><Selo familia={col.familia} ponto={false} title={col.ajuda}>{col.rotulo}</Selo></td>
                      <td>{viagem.data_saida ? diaBR(viagem.data_saida) : <span className="acn-fraco">sem data</span>}</td>
                      <td>
                        {listaOps.map((o, i) => <span key={o.id}>{i > 0 && ', '}<BotaoLink onClick={() => abrirOpPeloEndereco(String(o.opl || ''))} title="Abrir a OP">{o.opl}</BotaoLink></span>)}
                        {listaOps.length > 0 && listaOs.length > 0 && ', '}
                        {listaOs.map((o, i) => <span key={o.id}>{i > 0 && ', '}{o.numero_os}</span>)}
                        {avulsa && <span className="acn-fraco">sem OP nem OS</span>}
                      </td>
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
        <div className="sec-hdr">
          <span>Sem viagem {lido ? `(${opsSemViagem.length + osSemViagem.length})` : ''}</span>
          <Botao pequeno variante="primario" disabled={!totalMarcado} onClick={criarViagem}
            title="Abre a Nova viagem na tela Viagens já com o que está marcado; nada é gravado até você salvar lá (precisa da aba Viagens)">
            {totalMarcado ? `Criar viagem com os ${totalMarcado} marcados` : 'Criar viagem'}
          </Botao>
        </div>
        <div className="sec-body acn-rolagem">
          {!lido ? semLeitura : opsSemViagem.length + osSemViagem.length === 0 ? (
            <div className="acn-tel-vazio">Toda OP de instalação externa do Telecom (depois do kit) e toda OS marcada do Telecom já está em uma viagem.</div>
          ) : (
            <>
              <Faixa tom="atencao">A viagem da OP de adaptação externa nasce sozinha quando o kit fecha; estas passaram do kit e não estão em nenhuma viagem (ou a viagem foi recusada). A OS entra aqui quando alguém marca "Atendimento é do Telecom" no menu ⋯ dela. Marque o que vai junto na mesma saída e crie a viagem.</Faixa>
              <table className="acn-tabela">
                <thead><tr><th></th><th>O quê</th><th>Cliente</th><th>Etapa</th></tr></thead>
                <tbody>
                  {opsSemViagem.map(o => (
                    <tr key={'op' + o.id}>
                      <td><input type="checkbox" aria-label={'Levar a OP ' + o.opl + ' na viagem'} checked={marcados.has('op:' + o.id)} onChange={() => alternar('op:' + o.id)} /></td>
                      <td><BotaoLink onClick={() => abrirOpPeloEndereco(String(o.opl || ''))} title="Abrir a OP">{o.opl}</BotaoLink> <span className="acn-fraco">OP</span></td>
                      <td>{o.cliente_nome || '—'}</td>
                      <td>{String(o.status_geral ?? '—')}</td>
                    </tr>
                  ))}
                  {osSemViagem.map(o => (
                    <tr key={'os' + o.id}>
                      <td><input type="checkbox" aria-label={'Levar a OS ' + o.numero_os + ' na viagem'} checked={marcados.has('os:' + o.id)} onChange={() => alternar('os:' + o.id)} /></td>
                      <td>{o.numero_os} <span className="acn-fraco">OS do SAC</span></td>
                      <td>{o.cliente_nome || '—'}</td>
                      <td>{o.status || '—'}</td>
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
