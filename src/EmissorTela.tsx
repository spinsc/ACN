// O painel do emissor na aba "Notas de entrada" (fatia F1, 23/12/2026): o estado de cada empresa, o que está esperando e o botão "Trazer do emissor".
// Nada aqui grava nota: "Trazer" só leva o XML das notas prontas para a MESMA tela de soltar arquivos (mesma leitura, mesmas conferências, e só a pessoa clica em "Guardar").
// Ligar, desligar e trocar o ambiente é só do Admin. Enquanto nenhuma empresa está ligada, o painel só diz isso.
// Visual novo (etapa 21, 26/12/2026): quem chama desenha o painel e os avisos onde couber (na Lista, os avisos ficam no alto, à vista com uma nota aberta ao lado).
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { mdiRefresh, mdiDownload } from '@mdi/js';
import { Botao, Faixa, Selo, hojeISO, type Tom } from './Interface';
import { confirmar, pedirTexto } from './Feedback';
import { intervaloVisivel } from './IntervaloVisivel';
import { podeConfigurarOEmissor, podeLerOEmissorAgora, podeVerOEmissor } from './utils/permissoes';
import { lerEmissor, lerXmlsDasProntas, arquivosDosXmls, configurarEmpresa, lerAgora, reabrirNotas, type EmissorLida } from './EmissorDados';
import {
  esperaDaEmpresa, prontasParaTrazer, quantasProntas, situacaoDaEmpresa, situacaoDoCertificado, avisosDoCertificado, lerValidadeDigitada, dataBR, ROTULO_DO_AMBIENTE, problemasDoEmissor, fraseDaCanceladaTrazida,
  type EmpresaDoEmissor, type EsperaDaEmpresa, textoDosTiposProntos,
} from './EmissorRegras';
import type { UsuarioLogado } from './UsuarioLogado';

type Resultado = { tom: Tom; texto: string };

/** "2 prontas, 1 aguardando o XML…": só o que não é zero. */
function textoDaEspera(e: EsperaDaEmpresa, soTeste: boolean): string {
  const partes = [
    e.prontas && `${e.prontas} pronta${e.prontas === 1 ? '' : 's'}${soTeste ? ' (teste: não entram nas notas)' : ''}`,
    e.aguardandoXml && `${e.aguardandoXml} esperando o XML`,
    e.semCiencia && `${e.semCiencia} sem ciência`,
    e.recusadas && `${e.recusadas} com ciência recusada`,
    e.desistidas && `${e.desistidas} com tentativas esgotadas`,
    e.semXmlPorSituacao && `${e.semXmlPorSituacao} cancelada${e.semXmlPorSituacao === 1 ? '' : 's'} ou denegada${e.semXmlPorSituacao === 1 ? '' : 's'}`,
    e.deOutroDestinatario && `${e.deOutroDestinatario} de outro destinatário`,
    e.ilegiveis && `${e.ilegiveis} ilegíve${e.ilegiveis === 1 ? 'l' : 'is'}`,
  ].filter(Boolean);
  return partes.length ? partes.join(' · ') : 'Nada na espera';
}

const FAMILIA: Record<string, 'ok' | 'atencao' | 'erro' | 'info' | 'neutro'> = { ok: 'ok', atencao: 'atencao', erro: 'erro', info: 'info', neutro: 'neutro' };

export function useEmissor({ currentUser, podeLancar, aoTrazer, versao, ativo, avisosNoPainel }: {
  currentUser: UsuarioLogado;
  /** Quem pode lançar notas de entrada (precisa de "Ver valores", porque o XML traz valores). */
  podeLancar: boolean;
  /** Entrega os arquivos montados e as chaves à tela de soltar XML. */
  aoTrazer: (arquivos: File[], chaves: string[]) => void;
  /** Sobe quando a tela guardou notas: o painel lê de novo. */
  versao: number;
  /** a visão de agora mostra o painel (Notas, Fretes e Serviços); fora dela não se lê nada */
  ativo: boolean;
  /** Tabela: os avisos e a tabela das empresas dentro do painel, como sempre foi; na Lista quem chama os põe onde couber */
  avisosNoPainel: boolean;
}): { ve: boolean; avisos: React.ReactNode; quantosAvisos: number; prontas: number; painel: React.ReactNode; empresas: React.ReactNode } {
  const ve = podeVerOEmissor(currentUser);
  const configura = podeConfigurarOEmissor(currentUser);
  const rodaAgora = podeLerOEmissorAgora(currentUser);
  const [lida, setLida] = useState<EmissorLida | null>(null);
  const [ocupado, setOcupado] = useState('');
  const [resultado, setResultado] = useState<Resultado | null>(null);
  const [progresso, setProgresso] = useState('');
  const emTela = useRef(true);

  const carregar = useCallback(async () => {
    const r = await lerEmissor();
    if (emTela.current) setLida(r);
  }, []);
  useEffect(() => {
    emTela.current = true;
    if (!ve || !ativo) return;
    carregar();
    // uma leitura por minuto, só com a aba à vista (regra do projeto para dado do banco que se atualiza sozinho)
    const t = intervaloVisivel(carregar, 60000);
    return () => { emTela.current = false; clearInterval(t); };
  }, [ve, ativo, carregar, versao]);

  if (!ve) return { ve, avisos: null, quantosAvisos: 0, prontas: 0, painel: null, empresas: null };
  const agora = Date.now();
  const empresas = lida?.empresas || [];
  const docs = lida?.docs || [];
  const prontas = quantasProntas(docs);
  const algumaLigada = empresas.some(e => e.receber);
  const problemas = problemasDoEmissor(docs);
  const empresasComProblema = [...new Set(problemas.map(p => p.empresa))];

  const trazer = async () => {
    if (ocupado || !lida) return;
    setOcupado('trazer'); setResultado(null); setProgresso('');
    const r = await lerXmlsDasProntas(prontasParaTrazer(lida.docs), (f, t) => setProgresso(`Buscando o XML ${f} de ${t}…`));
    setProgresso(''); setOcupado('');
    if (r.erro) { setResultado({ tom: 'erro', texto: `Falha ao trazer as notas do emissor: ${r.erro}` }); return; }
    aoTrazer(arquivosDosXmls(r.arquivos), r.arquivos.map(a => a.chave));
    setResultado({ tom: 'info', texto: `${r.arquivos.length} nota(s) do emissor foram para a lista abaixo. Confira e clique em "Guardar": só então elas entram nas notas de entrada.` });
  };

  const ler = async (empresa?: string) => {
    if (ocupado) return;
    setOcupado('ler'); setResultado(null);
    const r = await lerAgora(empresa);
    setOcupado('');
    setResultado({ tom: r.tom, texto: r.texto });
    carregar();
  };

  const mudar = async (e: EmpresaDoEmissor, mudancas: { receber?: boolean; receber_cte?: boolean; receber_nfse?: boolean; ciencia_automatica?: boolean; ambiente?: string; certificado_valido_ate?: string | null }, pergunta: string | null) => {
    if (ocupado || (pergunta !== null && !(await confirmar(pergunta)))) return;
    setOcupado(`cfg-${e.empresa}`); setResultado(null);
    const r = await configurarEmpresa(e, mudancas);
    setOcupado('');
    if (!r.ok) setResultado({ tom: 'erro', texto: `Não foi possível mudar a configuração: ${r.erro}${r.reler ? ' A tela foi atualizada: confira e tente de novo.' : ''}` });
    await carregar();
  };

  // F2: a validade do certificado. A janela de digitar já é a confirmação (não há pergunta de "tem certeza"); o banco confere de novo (FE005).
  const informarValidade = async (e: EmpresaDoEmissor) => {
    if (ocupado) return;
    const hoje = hojeISO();
    const resposta = await pedirTexto(`Até quando vale o certificado digital da ${e.empresa}? Escreva a data (dia/mês/ano, como na propriedade do arquivo do certificado). Deixe em branco para limpar.`, e.certificado_valido_ate ? dataBR(e.certificado_valido_ate) : '');
    if (resposta === null) return;
    const lido = lerValidadeDigitada(resposta, hoje);
    if (!lido.ok) { setResultado({ tom: 'erro', texto: `Não foi possível guardar a validade: ${lido.erro}` }); return; }
    await mudar(e, { certificado_valido_ate: lido.iso }, null);
  };

  // Notas que pararam: o motivo fica à vista e o Admin pede para tentar de novo (antes ficavam iguais às normais, sem aviso e sem como reabrir).
  const reabrir = async (empresa: string) => {
    if (ocupado) return;
    if (!(await confirmar(`Tentar de novo as notas paradas de ${empresa}? A próxima leitura repete a ciência e a busca do XML delas.`))) return;
    setOcupado(`reabrir-${empresa}`); setResultado(null);
    const r = await reabrirNotas(empresa);
    setOcupado('');
    setResultado(r.ok ? { tom: 'info', texto: `${r.reabertas} nota(s) de ${empresa} voltaram para a fila. A próxima leitura tenta de novo.` } : { tom: 'erro', texto: `Não foi possível reabrir as notas: ${r.erro}` });
    await carregar();
  };

  const frase = !lida ? 'Lendo a configuração…'
    : lida.erro ? 'Não foi possível ler a configuração do emissor.'
    : !empresas.length ? 'Nenhuma empresa está cadastrada na configuração do emissor.'
    : !algumaLigada ? 'Nenhuma empresa está ligada para receber. O Admin liga quando a conta do emissor estiver pronta.'
    : prontas ? `${prontas} nota${prontas === 1 ? '' : 's'} pronta${prontas === 1 ? '' : 's'} para trazer, com o XML já recebido${textoDosTiposProntos(docs) ? `, ${textoDosTiposProntos(docs)}` : ''}.`
    : 'Nenhuma nota pronta para trazer agora.';

  const doCertificado = avisosDoCertificado(empresas, hojeISO());
  const quantosAvisos = (lida?.erro ? 1 : 0) + doCertificado.length + (lida?.canceladasTrazidas.length ?? 0) + (lida?.erroDasCanceladas ? 1 : 0) + (empresasComProblema.length ? 1 : 0);
  const avisos = (<>
    {lida?.erro && <Faixa tom="erro" acao={<Botao onClick={carregar}>Tentar de novo</Botao>}>Não foi possível ler o emissor: {lida.erro}</Faixa>}
    {doCertificado.map(f => <Faixa key={f} tom="erro">{f}</Faixa>)}
    {lida?.canceladasTrazidas.map(c => <Faixa key={c.chave} tom="erro">{fraseDaCanceladaTrazida(c)}</Faixa>)}
    {lida?.erroDasCanceladas && <Faixa tom="erro">Não foi possível conferir se alguma nota que você já guardou foi cancelada pelo fornecedor: {lida.erroDasCanceladas}</Faixa>}
    {empresasComProblema.length > 0 && (
      <Faixa tom="erro" acao={configura ? <>{empresasComProblema.map(e => <Botao key={e} pequeno disabled={!!ocupado} onClick={() => reabrir(e)}>{ocupado === `reabrir-${e}` ? 'Reabrindo…' : `Tentar de novo (${e})`}</Botao>)}</> : undefined}>
        <strong>{problemas.length} nota(s) pararam e não andam sozinhas:</strong>
        {problemas.slice(0, 5).map(p => <div key={p.id} data-teste="problema-do-emissor">{p.frase}</div>)}
        {problemas.length > 5 && <div>…e mais {problemas.length - 5}.</div>}
      </Faixa>
    )}
  </>);

  const tabela = empresas.length > 0 && (
    <div className="acn-rolagem" data-teste="empresas-do-emissor">
      <table className="acn-tabela acn-densa">
        <thead><tr><th>Empresa</th><th>Ambiente</th><th>Recebimento</th><th>Certificado</th><th>Na espera</th>{configura && <th>Configurar</th>}</tr></thead>
        <tbody>
          {empresas.map(e => {
            const s = situacaoDaEmpresa(e, agora);
            const cert = situacaoDoCertificado(e.certificado_valido_ate, hojeISO());
            const espera = esperaDaEmpresa(docs, e.empresa, e.ambiente);
            const outro = e.ambiente === 'producao' ? 'homologacao' : 'producao';
            const outraEspera = esperaDaEmpresa(docs, e.empresa, outro);
            const temOutra = Object.values(outraEspera).some(n => n > 0);
            const ocupada = ocupado === `cfg-${e.empresa}`;
            return (
              <tr key={e.empresa}>
                <td><strong>{e.empresa}</strong></td>
                <td><Selo familia={e.ambiente === 'producao' ? 'marca' : 'neutro'} ponto={false}>{ROTULO_DO_AMBIENTE[e.ambiente]}</Selo></td>
                <td><Selo familia={FAMILIA[s.tom]}>{s.rotulo}</Selo><div className="acn-fraco">{s.detalhe}</div>{e.ciencia_automatica && <div className="acn-fraco">Ciência automática ligada</div>}{e.receber_cte !== undefined && <div className="acn-fraco">Lê notas{e.receber_cte ? ', frete' : ''}{e.receber_nfse ? ', serviço' : ''}</div>}</td>
                <td data-teste={`certificado-${e.empresa}`}><Selo familia={FAMILIA[cert.tom]}>{cert.rotulo}</Selo><div className="acn-fraco">{cert.detalhe}</div></td>
                <td>{textoDaEspera(espera, e.ambiente === 'homologacao')}{temOutra && <div className="acn-fraco">Do ambiente {ROTULO_DO_AMBIENTE[outro].toLowerCase()}: {textoDaEspera(outraEspera, outro === 'homologacao')}</div>}</td>
                {configura && (
                  <td>
                    <div className="acn-fcad-acoes">
                      <Botao pequeno disabled={!!ocupado} onClick={() => mudar(e, { receber: !e.receber }, e.receber
                        ? `Desligar o recebimento das notas de ${e.empresa}? Nada que já foi lido se perde.`
                        : e.ambiente === 'producao'
                          ? `Ligar o recebimento de ${e.empresa} em PRODUÇÃO? A primeira leitura traz tudo o que o emissor tiver desde a data de início do recebimento, e cada nota recebida conta no pacote do emissor.`
                          : `Ligar o recebimento de ${e.empresa} em TESTE? As notas de teste ficam só na espera e nunca entram nas notas de entrada.`)}>
                        {ocupada ? 'Salvando…' : e.receber ? 'Desligar' : 'Ligar'}
                      </Botao>
                      <Botao pequeno disabled={!!ocupado} onClick={() => mudar(e, { ciencia_automatica: !e.ciencia_automatica }, e.ciencia_automatica
                        ? `Desligar a ciência automática de ${e.empresa}? As notas novas ficam só com o resumo, sem o XML, até alguém dar a ciência.`
                        : `Ligar a ciência automática de ${e.empresa}? O sistema passa a registrar a ciência da operação, em nome da empresa, em toda nota autorizada contra ela.`)}>
                        {e.ciencia_automatica ? 'Ciência: automática' : 'Ciência: manual'}
                      </Botao>
                      {e.receber_cte !== undefined && (
                        <Botao pequeno disabled={!!ocupado} onClick={() => mudar(e, { receber_cte: !e.receber_cte }, e.receber_cte
                          ? `Parar de ler os conhecimentos de frete (CT-e) de ${e.empresa}? O que já foi lido fica.`
                          : `Passar a ler os conhecimentos de frete (CT-e) de ${e.empresa}? Cada um conta no pacote do emissor.`)}>
                          {e.receber_cte ? 'Frete: lendo' : 'Frete: não lê'}
                        </Botao>
                      )}
                      {e.receber_nfse !== undefined && (
                        <Botao pequeno disabled={!!ocupado} onClick={() => mudar(e, { receber_nfse: !e.receber_nfse }, e.receber_nfse
                          ? `Parar de ler as notas de serviço (NFS-e) de ${e.empresa}? O que já foi lido fica.`
                          : `Passar a ler as notas de serviço (NFS-e) de ${e.empresa}? Cada uma conta no pacote do emissor.`)}>
                          {e.receber_nfse ? 'Serviço: lendo' : 'Serviço: não lê'}
                        </Botao>
                      )}
                      <Botao pequeno disabled={!!ocupado} onClick={() => informarValidade(e)}>{e.certificado_valido_ate ? 'Mudar validade' : 'Informar validade'}</Botao>
                      <Botao pequeno disabled={!!ocupado} onClick={() => mudar(e, { ambiente: outro }, `Mudar ${e.empresa} para ${ROTULO_DO_AMBIENTE[outro].toUpperCase()}? A versão lida volta a zero e o recebimento é DESLIGADO: você liga de novo, de propósito, no ambiente novo.`)}>
                        Mudar para {ROTULO_DO_AMBIENTE[outro].toLowerCase()}
                      </Botao>
                    </div>
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );

  // na Lista a resposta do clique vai para o alto com os avisos: o "Tentar de novo" mora lá, e o painel pode não estar à vista
  const doClique = resultado && <Faixa tom={resultado.tom}>{resultado.texto}</Faixa>;
  const painel = (
    <section className="acn-fcad-emissor" aria-label="Notas do emissor" data-teste="painel-emissor">
      <div className="acn-fcad-guardar">
        <div>
          <strong>Notas do emissor</strong>
          <p className="acn-fcad-dica" role="status">{progresso || frase}</p>
        </div>
        <div className="acn-fcad-acoes">
          {rodaAgora && algumaLigada && <Botao icone={mdiRefresh} disabled={!!ocupado} onClick={() => ler()}>{ocupado === 'ler' ? 'Lendo…' : 'Ler agora'}</Botao>}
          {podeLancar && <Botao variante="primario" icone={mdiDownload} disabled={!!ocupado || !prontas} onClick={trazer}>{ocupado === 'trazer' ? 'Trazendo…' : `Trazer do emissor (${prontas})`}</Botao>}
        </div>
      </div>
      {avisosNoPainel && doClique}
      {avisosNoPainel && avisos}
      {avisosNoPainel && tabela}
    </section>
  );
  return { ve, avisos: <>{doClique}{quantosAvisos > 0 && avisos}</>, quantosAvisos, prontas, painel, empresas: tabela };
}
