// A tela "Emissão de teste" (Fiscal › Cadastros fiscais), fatia F3 da integração com o emissor de notas (23/12/2026). É o CANAL que prova a conexão, o token, a consulta e o aviso do emissor:
// o Admin cola o corpo de uma nota (JSON) e o sistema o envia ao ambiente de TESTE do emissor, acompanha até a Fazenda responder e mostra o resultado e os motivos.
// Nada aqui vale como nota fiscal, nada aqui é montado a partir de uma OP (isso depende das regras fiscais que a contabilidade ainda vai confirmar) e a PRODUÇÃO não existe nesta tela:
// o banco só aceita o ambiente de teste. Pedir, ligar e desligar é só do Admin; quem tem a aba Fiscal vê a lista.
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { mdiClose, mdiPlus, mdiRefresh } from '@mdi/js';
import { Botao, Faixa, Selo, type Tom } from './Interface';
import Icone from './Icone';
import { confirmar, pedirTexto } from './Feedback';
import { intervaloVisivel } from './IntervaloVisivel';
import { podeConfigurarOEmissor } from './utils/permissoes';
import { quandoFoi } from './EmissorRegras';
import { lerEmissoes, ligarEmissaoDeTeste, pedirEmissao, atualizarAgora, lerCorpoEResposta, encerrarEmissao, type EmissoesLidas, type CorpoEResposta } from './EmissaoDeTesteDados';
import { seloDaEmissao, resumoDasEmissoes, emOrdemDeTela, lerCorpoDaNota, empresasLigadas, estaEmAndamento, FRASE_PEDIDO_GUARDADO, type EmissaoDeTeste, type TomDaEmissao } from './EmissaoDeTesteRegras';
import type { UsuarioLogado } from './UsuarioLogado';
import './fiscal.css';

type Resultado = { tom: Tom; texto: string };
const FAMILIA: Record<TomDaEmissao, 'ok' | 'atencao' | 'erro' | 'info' | 'neutro'> = { ok: 'ok', atencao: 'atencao', erro: 'erro', info: 'info', neutro: 'neutro' };

const quando = (iso: string | null): string => {
  if (!iso) return '—';
  const t = Date.parse(iso);
  return Number.isFinite(t) ? new Date(t).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '—';
};

function Janela({ titulo, onClose, children, rodape }: { titulo: string; onClose: () => void; children?: React.ReactNode; rodape?: React.ReactNode }) {
  return (
    <div className="modal-overlay">
      <div className="modal-box acn-modal-cadastro acn-fcad-box" role="dialog" aria-label={titulo}>
        <div className="acn-modal-cab"><span className="modal-title">{titulo}</span><Botao pequeno variante="discreto" icone={mdiClose} aria-label="Fechar" onClick={onClose} /></div>
        <div className="acn-modal-corpo acn-form-cheio">{children}</div>
        {rodape && <div className="acn-modal-rodape">{rodape}</div>}
      </div>
    </div>
  );
}

const CORPO_DE_EXEMPLO_AJUDA = 'Cole aqui o corpo da nota, em JSON, no formato que o emissor pede. Use dados inventados: é um teste.';

function JanelaDoPedido({ empresas, onClose, aoPedir }: { empresas: string[]; onClose: () => void; aoPedir: (r: Resultado) => void }) {
  const [empresa, setEmpresa] = useState(empresas.length === 1 ? empresas[0] : '');
  const [descricao, setDescricao] = useState('');
  const [texto, setTexto] = useState('');
  const [erro, setErro] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const enviar = async () => {
    if (ocupado) return;
    setErro('');
    if (!empresa) { setErro('Escolha a empresa que emite.'); return; }
    const lido = lerCorpoDaNota(texto);
    if (!lido.ok) { setErro(lido.erro); return; }
    if (!(await confirmar(`Enviar esta nota de TESTE pela ${empresa} ao emissor? Ela vai ao ambiente de teste e não vale como nota fiscal.`))) return;
    setOcupado(true);
    const p = await pedirEmissao(empresa, descricao, lido.corpo);
    if (!p.ok) { setOcupado(false); setErro(`Não foi possível pedir a emissão: ${p.erro}`); return; }
    // o pedido está guardado: agora tenta mandar ao emissor na hora (se a função ainda não estiver no ar, o pedido espera a rotina)
    const r = await atualizarAgora();
    setOcupado(false);
    aoPedir({ tom: r.tom, texto: r.tom === 'erro' || r.tom === 'atencao' ? `${FRASE_PEDIDO_GUARDADO} ${r.texto}` : r.texto });
  };
  return (
    <Janela titulo="Nova emissão de teste" onClose={onClose} rodape={<><Botao onClick={onClose} disabled={ocupado}>Cancelar</Botao><Botao variante="primario" onClick={enviar} disabled={ocupado}>{ocupado ? 'Enviando…' : 'Enviar ao emissor (teste)'}</Botao></>}>
      <Faixa tom="info">Ambiente de TESTE do emissor: nada aqui vale como nota fiscal. O sistema não acrescenta, tira nem troca nenhum campo do que você colar (o JSON é lido e guardado: a ordem das chaves e os zeros à direita dos números podem ser normalizados).</Faixa>
      {erro && <Faixa tom="erro">{erro}</Faixa>}
      <div className="form-row">
        <div className="form-group">
          <label htmlFor="emis-empresa">Empresa que emite</label>
          <select id="emis-empresa" value={empresa} onChange={e => setEmpresa(e.target.value)}>
            <option value="">Escolha…</option>
            {empresas.map(e => <option key={e} value={e}>{e}</option>)}
          </select>
        </div>
        <div className="form-group">
          <label htmlFor="emis-descricao">Para você achar depois (opcional)</label>
          <input id="emis-descricao" type="text" maxLength={120} value={descricao} onChange={e => setDescricao(e.target.value)} placeholder="Ex.: teste da conexão, venda simples" />
        </div>
      </div>
      <div className="form-group">
        <label htmlFor="emis-corpo">Corpo da nota (JSON)</label>
        <textarea id="emis-corpo" rows={14} spellCheck={false} value={texto} onChange={e => setTexto(e.target.value)} placeholder={CORPO_DE_EXEMPLO_AJUDA} className="acn-emis-codigo" />
      </div>
    </Janela>
  );
}

function JanelaDoDetalhe({ emissao, admin, onClose, aoEncerrar }: { emissao: EmissaoDeTeste; admin: boolean; onClose: () => void; aoEncerrar: (r: Resultado) => void }) {
  const [encerrando, setEncerrando] = useState(false);
  const encerrar = async () => {
    if (encerrando) return;
    const motivo = await pedirTexto('Por que esta emissão de teste será encerrada? (5 letras ou mais). Ela vira "erro" e libera a vaga; se a nota já tinha chegado ao emissor, ela continua lá.', '');
    if (motivo === null) return;
    setEncerrando(true);
    const r = await encerrarEmissao(emissao.id, motivo);
    setEncerrando(false);
    if (!r.ok) { aoEncerrar({ tom: 'erro', texto: `Não foi possível encerrar a emissão: ${r.erro}` }); return; }
    aoEncerrar({ tom: 'ok', texto: 'Emissão encerrada.' });
  };
  const [valores, setValores] = useState<{ dados: CorpoEResposta | null; semPermissao: boolean; erro: string | null } | null>(null);
  useEffect(() => { let vivo = true; lerCorpoEResposta(emissao.id).then(r => { if (vivo) setValores(r); }); return () => { vivo = false; }; }, [emissao.id]);
  const s = seloDaEmissao(emissao.situacao);
  const linhas: [string, string][] = [
    ['Empresa', emissao.empresa], ['Referência', emissao.ref], ['Pedida em', quando(emissao.pedida_em)], ['Enviada ao emissor em', quando(emissao.enviada_em)], ['Concluída em', quando(emissao.concluida_em)],
    ['Número / série', [emissao.numero, emissao.serie].filter(Boolean).join(' / ') || '—'], ['Chave de acesso', emissao.chave || '—'], ['Protocolo', emissao.protocolo || '—'], ['Código da Fazenda', emissao.codigo_status || '—'],
    ['XML no emissor', emissao.xml_caminho || '—'], ['DANFE no emissor', emissao.danfe_caminho || '—'], ['Tentativas de envio / consulta', `${emissao.tentativas_envio} / ${emissao.tentativas_consulta}`],
  ];
  return (
    <Janela titulo={`Emissão de teste — ${emissao.descricao || emissao.ref}`} onClose={onClose} rodape={<>{admin && estaEmAndamento(emissao.situacao) && <Botao variante="perigo" disabled={encerrando} onClick={encerrar}>{encerrando ? 'Encerrando…' : 'Encerrar esta emissão'}</Botao>}<Botao onClick={onClose}>Fechar</Botao></>}>
      <p><Selo familia={FAMILIA[s.tom]}>{s.rotulo}</Selo></p>
      {emissao.mensagem && <Faixa tom={s.tom === 'erro' ? 'erro' : 'info'}>{emissao.mensagem}</Faixa>}
      <table className="acn-tabela acn-densa"><tbody>{linhas.map(([k, v]) => <tr key={k}><th scope="row">{k}</th><td className="acn-emis-quebra">{v}</td></tr>)}</tbody></table>
      <h4>Corpo enviado e resposta do emissor</h4>
      {!valores && <p className="acn-fraco">Lendo…</p>}
      {valores?.erro && <Faixa tom="erro">Não foi possível ler o corpo e a resposta: {valores.erro}</Faixa>}
      {valores?.semPermissao && <p className="acn-fraco">O corpo e a resposta trazem valores e dados do cliente: só aparecem para quem tem “Ver valores”.</p>}
      {valores?.dados && (
        <>
          <p className="acn-fraco">Corpo enviado</p>
          <pre className="acn-emis-pre" data-teste="corpo-enviado">{JSON.stringify(valores.dados.payload, null, 2)}</pre>
          <p className="acn-fraco">Última resposta do emissor</p>
          <pre className="acn-emis-pre">{valores.dados.resposta ? JSON.stringify(valores.dados.resposta, null, 2) : 'Ainda sem resposta.'}</pre>
        </>
      )}
    </Janela>
  );
}

export default function EmissaoDeTesteTela({ currentUser }: { currentUser: UsuarioLogado }) {
  const admin = podeConfigurarOEmissor(currentUser);
  const [lida, setLida] = useState<EmissoesLidas | null>(null);
  const [ocupado, setOcupado] = useState('');
  const [resultado, setResultado] = useState<Resultado | null>(null);
  const [pedindo, setPedindo] = useState(false);
  const [abertaId, setAbertaId] = useState<string | null>(null);
  const emTela = useRef(true);

  const carregar = useCallback(async () => {
    const r = await lerEmissoes();
    if (emTela.current) setLida(r);
  }, []);
  useEffect(() => {
    emTela.current = true;
    carregar();
    // uma leitura por minuto, só com a aba à vista (regra do projeto para dado do banco)
    const t = intervaloVisivel(carregar, 60_000);
    return () => { emTela.current = false; clearInterval(t); };
  }, [carregar]);

  const empresas = lida?.empresas ?? [];
  const emissoes = emOrdemDeTela(lida?.emissoes ?? []);
  const ligadas = empresasLigadas(empresas);
  const resumo = resumoDasEmissoes(emissoes);
  const aberta = abertaId ? (lida?.emissoes ?? []).find(e => e.id === abertaId) ?? null : null;   // acompanha a releitura de 60 s

  const ligar = async (e: (typeof empresas)[number]) => {
    if (ocupado) return;
    const pergunta = e.emissao_teste ? `Desligar a emissão de teste da ${e.empresa}? O que já foi pedido não se perde.` : `Ligar a emissão de teste da ${e.empresa}? O Admin passa a poder enviar notas de TESTE ao ambiente de teste do emissor.`;
    if (!(await confirmar(pergunta))) return;
    setOcupado(`cfg-${e.empresa}`); setResultado(null);
    const r = await ligarEmissaoDeTeste(e, !e.emissao_teste);
    setOcupado('');
    if (!r.ok) setResultado({ tom: 'erro', texto: `Não foi possível mudar a configuração: ${r.erro}${r.reler ? ' A tela foi atualizada: confira e tente de novo.' : ''}` });
    await carregar();
  };

  const atualizar = async () => {
    if (ocupado) return;
    setOcupado('rodar'); setResultado(null);
    const r = await atualizarAgora();
    setOcupado('');
    setResultado({ tom: r.tom, texto: r.texto });
    await carregar();
  };

  const frase = !lida ? 'Lendo as emissões…'
    : lida.erro ? 'Não foi possível ler as emissões.'
    : !empresas.length ? 'Nenhuma empresa está cadastrada na configuração do emissor.'
    : !ligadas.length ? 'A emissão de teste está desligada nas duas empresas. O Admin liga quando a conta de teste do emissor estiver pronta.'
    : `${resumo.emAndamento} esperando o emissor · ${resumo.autorizadas} autorizada(s) em teste · ${resumo.comProblema} com problema.`;

  return (
    <section className="acn-fcad-emissor" aria-label="Emissão de teste" data-teste="emissao-de-teste">
      <div className="acn-fcad-guardar">
        <div>
          <strong>Emissão de teste</strong>
          <p className="acn-fcad-dica" role="status">{frase}</p>
        </div>
        <div className="acn-fcad-acoes">
          {admin && ligadas.length > 0 && <Botao icone={mdiRefresh} disabled={!!ocupado} onClick={atualizar}>{ocupado === 'rodar' ? 'Atualizando…' : 'Atualizar agora'}</Botao>}
          {admin && ligadas.length > 0 && <Botao variante="primario" icone={mdiPlus} disabled={!!ocupado} onClick={() => setPedindo(true)}>Nova emissão de teste</Botao>}
        </div>
      </div>
      <Faixa tom="info">Aqui só se emite em TESTE (ambiente de homologação do emissor). Nenhuma nota gerada aqui vale como nota fiscal e a emissão em produção não está liberada. O corpo da nota é colado à mão: ainda não é montado a partir de uma OP. Emissão que ficar esperando sem andar pode ser encerrada pelo Admin (em Detalhes), para liberar a vaga.</Faixa>
      {lida?.erro && <Faixa tom="erro" acao={<Botao onClick={carregar}>Tentar de novo</Botao>}>Não foi possível ler as emissões: {lida.erro}</Faixa>}
      {resultado && <Faixa tom={resultado.tom}>{resultado.texto}</Faixa>}
      {resumo.comProblema > 0 && <Faixa tom="erro">{resumo.comProblema} emissão(ões) de teste com problema (rejeitada, denegada ou com erro). Abra “Detalhes” para ler o motivo que o emissor deu.</Faixa>}
      {empresas.length > 0 && (
        <div className="acn-rolagem">
          <table className="acn-tabela acn-densa">
            <thead><tr><th>Empresa</th><th>Emissão de teste</th>{admin && <th>Configurar</th>}</tr></thead>
            <tbody>
              {empresas.map(e => (
                <tr key={e.empresa}>
                  <td><strong>{e.empresa}</strong></td>
                  <td><Selo familia={e.emissao_teste ? 'ok' : 'neutro'}>{e.emissao_teste ? 'Ligada' : 'Desligada'}</Selo></td>
                  {admin && <td><Botao pequeno disabled={!!ocupado} onClick={() => ligar(e)}>{ocupado === `cfg-${e.empresa}` ? 'Salvando…' : e.emissao_teste ? 'Desligar' : 'Ligar'}</Botao></td>}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <div className="acn-rolagem">
        <table className="acn-tabela acn-densa">
          <thead><tr><th>Pedida</th><th>Empresa</th><th>Descrição</th><th>Situação</th><th>Nota</th><th>Detalhes</th></tr></thead>
          <tbody>
            {emissoes.map(e => {
              const s = seloDaEmissao(e.situacao);
              return (
                <tr key={e.id} data-teste="linha-da-emissao">
                  <td>{quando(e.pedida_em)}<div className="acn-fraco">{quandoFoi(e.pedida_em, Date.now())}</div></td>
                  <td>{e.empresa}</td>
                  <td>{e.descricao || <span className="acn-fraco">—</span>}</td>
                  <td>
                    <Selo familia={FAMILIA[s.tom]}>{s.rotulo}</Selo>
                    {e.mensagem && <div className={s.tom === 'erro' ? 'acn-emis-erro' : 'acn-fraco'}>{e.mensagem.length > 160 ? `${e.mensagem.slice(0, 160)}…` : e.mensagem}</div>}
                    {estaEmAndamento(e.situacao) && <div className="acn-fraco">O emissor ainda não respondeu.</div>}
                  </td>
                  <td>{[e.numero, e.serie].filter(Boolean).join(' / ') || '—'}</td>
                  <td><Botao pequeno onClick={() => setAbertaId(e.id)}>Detalhes</Botao></td>
                </tr>
              );
            })}
            {lida && !lida.erro && !emissoes.length && <tr><td colSpan={6} className="acn-centro acn-fraco">Nenhuma emissão de teste ainda.</td></tr>}
          </tbody>
        </table>
      </div>
      {pedindo && (
        <JanelaDoPedido empresas={ligadas.map(l => l.empresa)} onClose={() => setPedindo(false)}
          aoPedir={(r) => { setPedindo(false); setResultado(r); carregar(); }} />
      )}
      {aberta && <JanelaDoDetalhe emissao={aberta} admin={admin} onClose={() => setAbertaId(null)} aoEncerrar={(r) => { setAbertaId(null); setResultado(r); carregar(); }} />}
    </section>
  );
}
