// ─────────────────────────────────────────────────────────────────────────────
// TelecomCampoTela — a aba "Campo" do Telecom (03/12/2026, pedido do usuário)
//
// O Telecom atende e instala fora da fábrica e organiza isso na aba Viagens (mais de um atendimento na mesma saída, provisionamento, aprovação). Esta aba mostra as viagens em curso que
// levam OP ou OS do Telecom (e as visitas avulsas, viagens marcadas como atendimento do Telecom sem OP nem OS) e o que ainda está sem viagem (as OPs de instalação externa e as OS marcadas "o atendimento é do Telecom"), com o botão que abre a viagem (janela por cima, pelo
// endereço) e o **Criar viagem**: marca o que vai junto e a tela Viagens abre a "Nova viagem" já com as ligações; nada é gravado aqui, quem salva é a pessoa na tela Viagens.
// A regra está em `TelecomCampo.ts`. Lê uma vez ao abrir (e no "Atualizar"): viagem não muda de minuto em minuto.
// 25/12/2026 (etapa 6 do visual novo): abre em Lista (as viagens em curso e o que está sem viagem, com o registro ao lado); a Tabela é a de sempre (`?ver=tabela`).
// ─────────────────────────────────────────────────────────────────────────────
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { bancoViagens, bancoSac } from './banco';
import { Botao, BotaoLink, Faixa, Selo, diaBR, rotuloStatus } from './Interface';
import { AcoesVn, BarraVn, DadosVn, FaixaVn, LinhaVn, ParteVn, TituloVn, VisaoVn } from './VisualNovo';
import { ItemVn, ListaDetalhe } from './VisualNovoLista';
import { useFiltroNoEndereco } from './FiltroNoEndereco';
import { colunaDaViagem } from './ViagemFluxo';
import { abrirViagemPeloEndereco } from './ViagemNoEndereco';
import { abrirOpPeloEndereco } from './OpNoEndereco';
import { novaViagemDoCampo, novaVisitaAvulsaDoCampo, opsDeCampoSemViagem, osDeCampoSemViagem, viagensDoTelecom, type OpDoCampo, type OsDoCampo, type ViagemDoCampo } from './TelecomCampo';
import './telecom.css';

type ViagemDaTela = ReturnType<typeof viagensDoTelecom>[number];
/** uma linha da lista: a viagem em curso, ou a OP e a OS que ainda não têm viagem */
type ItemDoCampo = { id: string; viagem: ViagemDaTela } | { id: string; op: OpDoCampo } | { id: string; os: OsDoCampo };

const etapaDaOpCampo = (o: OpDoCampo) => (o.status_geral ? rotuloStatus(String(o.status_geral)) : '—');

export default function TelecomCampoTela({ ops }: { ops: OpDoCampo[] }) {
  const [viagens, setViagens] = useState<ViagemDoCampo[] | null>(null);   // null = ainda não leu
  const [oss, setOss] = useState<OsDoCampo[] | null>(null);
  const [erro, setErro] = useState('');
  const [marcados, setMarcados] = useState<Set<string>>(new Set());   // "op:<id>" e "os:<id>"
  const [ver, setVer] = useFiltroNoEndereco({ tela: 'telecom', aba: 'campo', chave: 'ver', padrao: 'lista', validar: v => v === 'lista' || v === 'tabela' });
  const [escolhido, setEscolhido] = useState<string | null>(null);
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

  const itens: ItemDoCampo[] = [
    ...doTelecom.map(v => ({ id: 'viagem:' + v.viagem.id, viagem: v })),
    ...opsSemViagem.map(op => ({ id: 'op:' + op.id, op })),
    ...osSemViagem.map(os => ({ id: 'os:' + os.id, os })),
  ];
  const linkDaOp = (o: { id: string; opl?: string | null }) => <BotaoLink onClick={() => abrirOpPeloEndereco(String(o.opl || ''))} title="Abrir a OP">{o.opl}</BotaoLink>;
  const seloDaViagem = (v: ViagemDaTela) => { const col = colunaDaViagem(v.viagem); return <Selo familia={col.familia} ponto={false} title={col.ajuda}>{col.rotulo}</Selo>; };
  const seloAvulsa = <Selo familia="info" ponto={false} title="Viagem marcada como atendimento do Telecom, sem OP nem OS ligada">Visita avulsa</Selo>;
  const caixinha = (chave: string, nome: string) => <input type="checkbox" aria-label={'Levar a ' + nome + ' na viagem'} checked={marcados.has(chave)} onChange={() => alternar(chave)} />;
  const explica = <>A viagem da OP de adaptação externa nasce sozinha quando o kit fecha; estas passaram do kit e não estão em nenhuma viagem (ou a viagem foi recusada). A OS entra aqui quando alguém marca "Atendimento é do Telecom" no menu ⋯ dela. Marque o que vai junto na mesma saída e crie a viagem.</>;

  const linha = (i: ItemDoCampo) => 'viagem' in i
    ? <ItemVn codigo={i.viagem.viagem.titulo || 'Viagem sem título'} selo={seloDaViagem(i.viagem)} titulo={i.viagem.viagem.data_saida ? 'Sai em ' + diaBR(i.viagem.viagem.data_saida) : 'Sem data de saída'}
        sub={[...i.viagem.ops.map(o => o.opl), ...i.viagem.oss.map(o => o.numero_os)].join(', ') || 'visita avulsa, sem OP nem OS'} />
    : 'op' in i ? <ItemVn codigo={i.op.opl} titulo={i.op.cliente_nome || '—'} sub={'OP · ' + etapaDaOpCampo(i.op)} />
    : <ItemVn codigo={i.os.numero_os} titulo={i.os.cliente_nome || '—'} sub={'OS do SAC · ' + (i.os.status || '—')} />;
  const ladoDaLinha = (i: ItemDoCampo) => 'viagem' in i ? null : <label className="acn-tel-levar">{'op' in i ? caixinha(i.id, 'OP ' + i.op.opl) : caixinha(i.id, 'OS ' + i.os.numero_os)}</label>;
  const detalhe = (i: ItemDoCampo) => {
    if ('viagem' in i) {
      const { viagem, ops: listaOps, oss: listaOs, avulsa } = i.viagem;
      return (
        <div data-teste="campo-detalhe">
          <TituloVn selos={<>{seloDaViagem(i.viagem)}{avulsa && seloAvulsa}</>} sub={colunaDaViagem(viagem).ajuda}>{viagem.titulo || 'Viagem sem título'}</TituloVn>
          <AcoesVn><Botao variante="primario" onClick={() => abrirViagemPeloEndereco(viagem.id)}>Abrir a viagem</Botao></AcoesVn>
          <DadosVn dados={[{ rotulo: 'Saída', valor: viagem.data_saida ? diaBR(viagem.data_saida) : 'sem data', tom: viagem.data_saida ? undefined : 'atencao' }, { rotulo: 'OPs', valor: listaOps.length }, { rotulo: 'OS do SAC', valor: listaOs.length }]} />
          <ParteVn titulo="OPs e OS do Telecom nesta viagem">
            {listaOps.map(o => <LinhaVn key={o.id} nome={linkDaOp(o)}>{o.cliente_nome || '—'}</LinhaVn>)}
            {listaOs.map(o => <LinhaVn key={o.id} nome={o.numero_os}>{o.cliente_nome || '—'}</LinhaVn>)}
            {avulsa && <p className="acn-tel-ajuda">Sem OP nem OS: é uma visita avulsa.</p>}
          </ParteVn>
        </div>
      );
    }
    const op = 'op' in i ? i.op : null, os = 'os' in i ? i.os : null, marcado = marcados.has(i.id);
    return (
      <div data-teste="campo-detalhe" data-acn-nao-suja>{/* marcar o que vai na viagem não é digitação a salvar */}
        <TituloVn sub={(op ? op.cliente_nome : os?.cliente_nome) || '—'}>{op ? op.opl : os?.numero_os}</TituloVn>
        <FaixaVn tom="atencao" titulo={(op ? 'OP' : 'OS') + ' sem viagem.'}>{op ? 'A viagem da OP de adaptação externa nasce sozinha quando o kit fecha; esta passou do kit e não está em nenhuma (ou a viagem foi recusada).' : 'Está marcada como atendimento do Telecom e ainda não entrou em nenhuma viagem.'}</FaixaVn>
        <AcoesVn>
          <Botao variante={marcado ? 'secundario' : 'primario'} aria-pressed={marcado} onClick={() => alternar(i.id)}>{marcado ? 'Tirar da viagem' : 'Levar na viagem'}</Botao>
          {op && <Botao variante="secundario" onClick={() => abrirOpPeloEndereco(String(op.opl || ''))}>Abrir a OP</Botao>}
        </AcoesVn>
        <DadosVn dados={[{ rotulo: 'O quê', valor: op ? 'OP' : 'OS do SAC' }, { rotulo: 'Etapa', valor: op ? etapaDaOpCampo(op) : os?.status || '—' }]} />
      </div>
    );
  };
  const semLista = !lido ? semLeitura : itens.length ? undefined : <div className="acn-tel-vazio">Nenhuma viagem em curso do Telecom e nada sem viagem.</div>;

  return (
    <div className="acn-tel-campo" data-aberta={ver === 'lista' && escolhido ? '' : undefined}>
      <BarraVn direita={<VisaoVn ativo={ver} onChange={setVer} itens={[{ id: 'lista', rotulo: 'Lista' }, { id: 'tabela', rotulo: 'Tabela' }]} />}>
        <Botao variante="primario" disabled={!totalMarcado} onClick={criarViagem}
          title="Abre a Nova viagem na tela Viagens já com o que está marcado; nada é gravado até você salvar lá (precisa da aba Viagens)">
          {totalMarcado ? `Criar viagem com os ${totalMarcado} marcados` : 'Criar viagem'}
        </Botao>
        <Botao variante="secundario" onClick={novaVisitaAvulsa} title="Abre a Nova viagem já marcada como atendimento do Telecom, para uma visita que não tem OP nem OS; nada é gravado até você salvar (precisa da aba Viagens)">Nova visita avulsa</Botao>
        <Botao variante="secundario" onClick={abrirTelaDeViagens} title="Organizar mais de um atendimento na mesma saída, provisionar e aprovar (precisa da aba Viagens)">Abrir a tela Viagens</Botao>
        <Botao variante="discreto" onClick={ler}>Atualizar</Botao>
      </BarraVn>
      {erro && (
        <div className="acn-tel-faixas"><Faixa tom="erro" acao={<Botao pequeno onClick={ler}>Tentar de novo</Botao>}>
          Não foi possível ler as viagens e as OS do Telecom ({erro}). Isso não quer dizer que não haja viagem nem OS.
        </Faixa></div>
      )}
      {ver === 'lista' ? (
        <ListaDetalhe<ItemDoCampo> itens={itens} chave={i => i.id} escolhido={escolhido} onEscolher={setEscolhido} linha={linha} ladoDaLinha={ladoDaLinha} detalhe={detalhe} aviso={semLista} rotulo="lista do campo"
          grupos={[{ id: 'viagem', rotulo: 'Viagens em curso' }, { id: 'sem', rotulo: 'Sem viagem', tom: 'atencao' }]} grupoDe={i => 'viagem' in i ? 'viagem' : 'sem'}
          ferramentas={opsSemViagem.length + osSemViagem.length ? <p className="acn-tel-dica">Marque em Sem viagem o que vai junto na mesma saída e clique em Criar viagem.</p> : undefined}
          semEscolha={opsSemViagem.length + osSemViagem.length ? explica : 'Escolha uma viagem para ver o que ela leva.'} />
      ) : (
        <div className="acn-tel-rola">
          <section className="acn-tel-quadro">
            <header className="acn-tel-quadro-cab"><h2>Viagens em curso do Telecom {lido ? `(${doTelecom.length})` : ''}</h2></header>
            <div className="acn-rolagem">
              {!lido ? semLeitura : doTelecom.length === 0 ? (
                <div className="acn-tel-vazio">Nenhuma viagem em curso leva OP ou OS do Telecom nem está marcada como atendimento do Telecom.</div>
              ) : (
                <table className="acn-tabela">
                  <thead><tr><th>Viagem</th><th>Etapa</th><th>Saída</th><th>OPs e OS do Telecom</th><th>Ações</th></tr></thead>
                  <tbody>
                    {doTelecom.map((v) => {
                      const { viagem, ops: listaOps, oss: listaOs, avulsa } = v;
                      return (
                        <tr key={viagem.id}>
                          <td>{viagem.titulo || 'Viagem sem título'}{avulsa && <> {seloAvulsa}</>}</td>
                          <td>{seloDaViagem(v)}</td>
                          <td>{viagem.data_saida ? diaBR(viagem.data_saida) : <span className="acn-fraco">sem data</span>}</td>
                          <td>
                            {listaOps.map((o, i) => <span key={o.id}>{i > 0 && ', '}{linkDaOp(o)}</span>)}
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
          </section>
          <section className="acn-tel-quadro">
            <header className="acn-tel-quadro-cab"><h2>Sem viagem {lido ? `(${opsSemViagem.length + osSemViagem.length})` : ''}</h2></header>
            <div className="acn-rolagem">
              {!lido ? semLeitura : opsSemViagem.length + osSemViagem.length === 0 ? (
                <div className="acn-tel-vazio">Toda OP de instalação externa do Telecom (depois do kit) e toda OS marcada do Telecom já está em uma viagem.</div>
              ) : (
                <>
                  <Faixa tom="atencao">{explica}</Faixa>
                  <table className="acn-tabela">
                    <thead><tr><th>Levar</th><th>O quê</th><th>Cliente</th><th>Etapa</th></tr></thead>
                    <tbody>
                      {opsSemViagem.map(o => (
                        <tr key={'op' + o.id}>
                          <td>{caixinha('op:' + o.id, 'OP ' + o.opl)}</td>
                          <td><BotaoLink onClick={() => abrirOpPeloEndereco(String(o.opl || ''))} title="Abrir a OP">{o.opl}</BotaoLink> <span className="acn-fraco">OP</span></td>
                          <td>{o.cliente_nome || '—'}</td>
                          <td>{etapaDaOpCampo(o)}</td>
                        </tr>
                      ))}
                      {osSemViagem.map(o => (
                        <tr key={'os' + o.id}>
                          <td>{caixinha('os:' + o.id, 'OS ' + o.numero_os)}</td>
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
          </section>
        </div>
      )}
    </div>
  );
}
