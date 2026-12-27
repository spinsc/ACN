// RH › Colaboradores (saiu do RHTab.tsx em 26/12/2026, etapa 22 do visual novo): Lista, com a ficha da pessoa ao lado, ou Tabela, como era.
// A ficha ao lado é só para ler; quem muda é a janela "Editar Colaborador", a mesma de sempre. A remuneração vem recolhida, para não ficar à vista de quem passa.
import React, { useEffect, useState } from 'react';
import { mdiAccountGroupOutline, mdiAccountOffOutline, mdiAccountWrenchOutline, mdiPencilOutline, mdiPlus, mdiTrashCanOutline } from '@mdi/js';
import { bancoRh as supabase } from './banco';
import { logChange, useUnreadMap } from './AuditSystem';
import { combinaBusca } from './SearchUtils';
import { Botao, Selo } from './Interface';
import { departamentosTexto } from './RhDepartamentos';
import type { Funcionario } from './RhTipos';
import { cpfValido } from './PontoRh';
import { horarioDaPessoa, textoDoHorario } from './PontoHorario';
import { AcoesVn, BarraVn, BuscaVn, CartaoVn, FaixaVn, LinhaVn, TituloVn } from './VisualNovo';
import { ItemVn, ListaDetalhe } from './VisualNovoLista';
import { BlocoVn } from './VisualNovoBloco';
import { useListaOuTabela } from './VisualNovoUso';
import { AbaFis } from './FiscalPecasVn';
import { Indicadores, InicioRh } from './RhPecasVn';
import { diaDoCadastro } from './RhJanelas';
import { FAMILIA_PRESENCA, SITUACOES_DE_PRESENCA, reais } from './RhComum';
import type { UsuarioLogado } from './UsuarioLogado';

/** O que falta na ficha de quem está ativo (o ponto precisa do CPF; o RH precisa do resto). Só campos que o RH já preenche na ficha. */
export function faltasDoCadastro(f: Funcionario): string[] {
  const falta: string[] = [];
  if (!cpfValido(f.cpf)) falta.push('CPF');
  if (!f.data_nascimento) falta.push('Nascimento');
  if (!f.data_admissao) falta.push('Admissão');
  if (!String(f.email || '').trim()) falta.push('E-mail');
  if (!departamentosTexto(f)) falta.push('Departamento');
  if (!String(f.cargo || '').trim()) falta.push('Cargo');
  return falta;
}

const funcao = (f: Funcionario) => [f.cargo, departamentosTexto(f)].filter(Boolean).join(' · ');
const GRUPOS = [{ id: 'ativos', rotulo: 'Trabalhando' }, { id: 'fora', rotulo: 'Em viagem, de folga ou afastados' }, { id: 'desligados', rotulo: 'Desligados', fechado: true }];

type Acoes = {
  /** relendo depois de gravar, ou a última leitura falhou: o que está à vista pode ser o de antes, então não se muda por cima */
  parada: boolean;
  onEditar: (f: Funcionario) => void; onExcluir: (f: Funcionario) => void | Promise<void>; onDesligar: (f: Funcionario) => void;
  onCorrigir: (f: Funcionario) => void; onReativar: (f: Funcionario) => void | Promise<void>; aoGravar: () => Promise<void>;
  currentUser: UsuarioLogado;
};

/** A situação de presença, que se troca ali mesmo. "Desligado" abre a janela que pede a data e o motivo. */
function SituacaoDaPessoa({ f, a }: { f: Funcionario; a: Acoes }) {
  const [gravando, setGravando] = useState(false);
  const alterarStatus = async (status: string) => {
    // Desligado pede data e motivo e tira a pessoa das listas de trabalho: tem janela própria (ModalDesligar)
    if (status === 'Desligado') { a.onDesligar(f); return; }
    setGravando(true);
    const { data: gravadas, error } = await supabase.from('rh_funcionarios').update({ status_presenca: status }).eq('id', f.id).select('id');
    if (error || !gravadas?.length) { setGravando(false); alert('Não foi possível mudar a situação de ' + f.nome + ': ' + (error?.message || 'nada foi gravado') + '.'); return; }
    logChange({ module: 'rh', entityType: 'rh_funcionarios', entityId: f.id, changeType: 'UPDATE',
      oldRow: f, newRow: { ...f, status_presenca: status }, user: a.currentUser });
    await a.aoGravar();
    setGravando(false);
  };
  return (
    <span data-acn-nao-suja="">
      <select className="acn-sel-status" data-acn-familia={FAMILIA_PRESENCA[f.status_presenca] || 'neutro'} aria-label={`Status de ${f.nome}`}
        value={f.status_presenca} disabled={gravando || a.parada} onChange={e => void alterarStatus(e.target.value)}>
        {SITUACOES_DE_PRESENCA.map(s => <option key={s} value={s}>{s}</option>)}
      </select>
    </span>
  );
}

const Linha = ({ nome, children }: { nome: string; children: React.ReactNode }) => <LinhaVn nome={nome}>{children || <span className="acn-fraco">—</span>}</LinhaVn>;
const TipoDaPessoa = ({ f }: { f: Funcionario }) => <Selo familia={f.tipo_colaborador === 'Terceiro' ? 'atencao' : 'info'} ponto={false}>{f.tipo_colaborador || 'Funcionário'}</Selo>;

function Ficha({ f, desligado, nova, a }: { f: Funcionario; desligado: boolean; nova: boolean; a: Acoes }) {
  const clt = f.tipo_colaborador !== 'Terceiro';
  const faltas = desligado ? [] : faltasDoCadastro(f);
  const rua = [f.endereco_logradouro, f.endereco_numero, f.endereco_complemento].filter(Boolean).join(', ');
  const cidade = [f.endereco_bairro, [f.endereco_cidade, f.endereco_uf].filter(Boolean).join('/'), f.cep].filter(Boolean).join(' · ');
  const porTipo = Object.entries((f.percentuais_por_tipo || {}) as Record<string, number>);
  return (
    <div className="acn-rh-ficha" data-pessoa={f.id}>
      <TituloVn selos={<><TipoDaPessoa f={f} />{desligado && <Selo familia="neutro" ponto={false}>Desligado</Selo>}{nova && <Selo familia="info" ponto={false}>Novidade</Selo>}</>} sub={funcao(f) || 'Sem cargo nem departamento'}>{f.nome}</TituloVn>
      {faltas.length > 0 && <FaixaVn tom="atencao" titulo="Cadastro incompleto">Falta: {faltas.join(', ')}.</FaixaVn>}
      {desligado && <FaixaVn tom="info" titulo={`Desligado em ${diaDoCadastro(f.data_desligamento)}`}>{f.motivo_desligamento || 'Sem motivo informado.'}</FaixaVn>}
      {desligado ? (
        <AcoesVn>
          <Botao variante="primario" disabled={a.parada} onClick={() => a.onReativar(f)}>Reativar</Botao>
          <Botao disabled={a.parada} onClick={() => a.onCorrigir(f)}>Corrigir</Botao>
        </AcoesVn>
      ) : (
        <AcoesVn fim={<Botao variante="perigo-sec" icone={mdiTrashCanOutline} disabled={a.parada} aria-label={`Excluir ${f.nome}`} onClick={() => a.onExcluir(f)}>Excluir</Botao>}>
          <Botao variante="primario" icone={mdiPencilOutline} disabled={a.parada} aria-label={`Editar ${f.nome}`} onClick={() => a.onEditar(f)}>Editar</Botao>
          <label className="acn-rh-situacao"><span>Situação</span><SituacaoDaPessoa f={f} a={a} /></label>
        </AcoesVn>
      )}
      <div className="acn-rh-cartoes">
        <CartaoVn titulo="Dados">
          <Linha nome="Nome completo">{f.nome_completo}</Linha>
          <Linha nome="E-mail">{f.email}</Linha>
          <Linha nome="Nascimento">{f.data_nascimento && diaDoCadastro(f.data_nascimento)}</Linha>
          <Linha nome="CPF">{f.cpf}</Linha>
          {!clt && <Linha nome="CNPJ">{f.cnpj}</Linha>}
          <Linha nome="Sexo">{f.sexo}</Linha>
        </CartaoVn>
        <CartaoVn titulo="Trabalho">
          <Linha nome="Empresa">{f.empresa}</Linha>
          {!clt && <Linha nome="Empresa do prestador">{f.empresa_prestador}</Linha>}
          <Linha nome={clt ? 'Admissão' : 'Início'}>{f.data_admissao && diaDoCadastro(f.data_admissao)}</Linha>
          {clt && <Linha nome="Ponto">{f.nao_bate_ponto ? 'Não bate ponto' : 'Bate ponto'}</Linha>}
          {clt && !f.nao_bate_ponto && <Linha nome="Horário">{textoDoHorario(horarioDaPessoa(f))}</Linha>}
          <Linha nome="Uniforme">{[['camiseta', f.tamanho_camiseta], ['calça', f.tamanho_calca], ['sapato', f.tamanho_sapato]].filter(x => x[1]).map(x => x.join(' ')).join(' · ')}</Linha>
        </CartaoVn>
        <CartaoVn titulo="Contato de emergência">
          <Linha nome="Nome">{f.emergencia_nome}</Linha>
          <Linha nome="Parentesco">{f.emergencia_parentesco}</Linha>
          <Linha nome="Telefone">{f.emergencia_telefone}</Linha>
        </CartaoVn>
        <CartaoVn titulo="Endereço">
          <Linha nome="Rua">{rua}</Linha>
          <Linha nome="Bairro, cidade e CEP">{cidade}</Linha>
        </CartaoVn>
      </div>
      {(f.atividades_exercidas || f.atividades_paralelas) && (
        <CartaoVn titulo="Atividades" className="acn-rh-atividades">
          {f.atividades_exercidas && <p>{f.atividades_exercidas}</p>}
          {f.atividades_paralelas && <p><strong>Paralelas:</strong> {f.atividades_paralelas}</p>}
        </CartaoVn>
      )}
      <details className="acn-rh-remuneracao">
        <summary>Remuneração e comissão</summary>
        <CartaoVn>
          {clt ? <Linha nome="Salário base">{f.salario != null && reais(f.salario)}</Linha> : <Linha nome="Valor dos serviços">{f.valor_servicos != null && reais(f.valor_servicos)}</Linha>}
          {f.cargo_confianca && <Linha nome="Adicional de cargo de confiança">{f.adicional_cargo_confianca != null && reais(f.adicional_cargo_confianca)}</Linha>}
          {clt && <Linha nome="Insalubridade">{[f.insalubridade_percentual != null && `${f.insalubridade_percentual}%`, f.insalubridade_valor != null && reais(f.insalubridade_valor)].filter(Boolean).join(' · ')}</Linha>}
          {clt && <Linha nome="Ajuda de custo">{f.ajuda_custo != null && reais(f.ajuda_custo)}</Linha>}
          {clt && <Linha nome="Alimentação">{f.alimentacao != null && reais(f.alimentacao)}</Linha>}
          <Linha nome="Comissão">{f.recebe_comissao ? `${f.percentual_comissao ?? '—'}% sobre ${f.incide_em || '—'}` : 'Sem comissão'}</Linha>
          {f.recebe_comissao && porTipo.length > 0 && <Linha nome="Por tipo de venda">{porTipo.map(([t, p]) => `${t} ${p}%`).join(' · ')}</Linha>}
        </CartaoVn>
      </details>
    </div>
  );
}

export function Colaboradores({ funcionarios, desligados, erro, onNovo, onDepartamentos, onCargos, ...a }: Acoes & { funcionarios: Funcionario[]; desligados: Funcionario[];
  /** a leitura das pessoas falhou e não há o que mostrar */ erro: boolean; onNovo: () => void; onDepartamentos: () => void; onCargos: () => void }) {
  const [ver, troca] = useListaOuTabela('rh', 'colaboradores');
  const [busca, setBusca] = useState('');
  const [escolhido, setEscolhido] = useState<string | null>(null);
  const { naoLidoSet } = useUnreadMap('rh_funcionarios', funcionarios.map(f => f.id), a.currentUser);
  const nova = (f: Funcionario) => naoLidoSet.has(String(f.id));
  const passa = (f: Funcionario) => !busca.trim() || combinaBusca([f.nome, f.nome_completo, funcao(f), f.empresa, f.tipo_colaborador, f.status_presenca].filter(Boolean).join(' '), busca);
  const ativos = funcionarios.filter(passa);
  const idsAtivos = new Set(funcionarios.map(f => f.id));
  const saiu = desligados.filter(passa);
  const soDesligados = saiu.filter(f => !idsAtivos.has(f.id));   // na Lista cada pessoa aparece uma vez
  const incompletos = funcionarios.filter(f => faltasDoCadastro(f).length).length;
  const naLista = ver === 'lista';
  // quem saiu do sistema (excluído) não fica com a ficha aberta
  const some = !!escolhido && !a.parada && !idsAtivos.has(escolhido) && !desligados.some(f => f.id === escolhido);
  useEffect(() => { if (some) setEscolhido(null); }, [some]);
  const acoes: Acoes = a;
  const nada = erro ? 'Não foi possível ler os colaboradores.' : busca.trim() ? 'Ninguém com essa busca.' : 'Nenhum colaborador cadastrado.';

  return (
    <AbaFis className="acn-rh" rola={!naLista} aberta={!!escolhido} barra={
      <BarraVn direita={<>
        {troca}
        <Botao icone={mdiAccountGroupOutline} onClick={onDepartamentos}>Departamentos</Botao>
        <Botao icone={mdiAccountWrenchOutline} onClick={onCargos}>Cargos</Botao>
        <Botao variante="primario" icone={mdiPlus} onClick={onNovo}>Colaborador</Botao>
      </>}>
        <BuscaVn valor={busca} onChange={setBusca} dica="Nome, cargo, departamento…" aria-label="Procurar colaborador" />
      </BarraVn>}>
      {naLista ? (
        <ListaDetalhe<Funcionario> itens={[...ativos, ...soDesligados]} chave={f => f.id} escolhido={escolhido} onEscolher={setEscolhido} rotulo="lista de colaboradores"
          grupos={GRUPOS.map(g => (busca.trim() ? { ...g, fechado: false } : g))} grupoDe={f => !idsAtivos.has(f.id) ? 'desligados' : f.status_presenca === 'Ativo' ? 'ativos' : 'fora'}
          aviso={!ativos.length && !soDesligados.length ? <div className="acn-pcp-aviso">{nada}</div> : undefined}
          linha={f => {
            const saiuJa = !idsAtivos.has(f.id), falta = saiuJa ? [] : faltasDoCadastro(f);
            return <ItemVn codigo={f.nome} selo={nova(f) ? <Selo familia="info" ponto={false}>Novidade</Selo> : !saiuJa && f.status_presenca !== 'Ativo' ? <Selo familia={FAMILIA_PRESENCA[f.status_presenca] || 'neutro'} ponto={false}>{f.status_presenca}</Selo> : undefined}
              sub={[funcao(f) || 'sem cargo', f.tipo_colaborador === 'Terceiro' && 'terceiro', saiuJa && `desligado em ${diaDoCadastro(f.data_desligamento)}`].filter(Boolean).join(' · ')}
              extra={falta.length > 0 && <span className="acn-pcp-avisos"><em data-tom="atencao">Falta: {falta.join(', ')}</em></span>} />;
          }}
          semEscolha={<InicioRh dica="Escolha uma pessoa para ver a ficha.">
            <Indicadores itens={[{ l: 'Colaboradores', v: funcionarios.length }, { l: 'Fora hoje', v: funcionarios.filter(f => f.status_presenca !== 'Ativo').length }, { l: 'Cadastros incompletos', v: incompletos, tom: incompletos ? 'atencao' : undefined }, { l: 'Desligados', v: desligados.length }]} />
          </InicioRh>}
          detalhe={visto => {
            const f = funcionarios.find(x => x.id === visto.id) || desligados.find(x => x.id === visto.id) || visto;   // sempre o dado de agora, mesmo fora da busca
            return <Ficha f={f} desligado={!idsAtivos.has(f.id)} nova={idsAtivos.has(f.id) && nova(f)} a={acoes} />;
          }} />
      ) : (<>
        <BlocoVn icone={mdiAccountGroupOutline} titulo={`Status dos Colaboradores (${ativos.length})`}>
          {ativos.length === 0 ? <div className="acn-empty">{nada}</div> : (
            <div className="acn-rolagem">
              <table className="acn-tabela">
                <thead><tr><th>Nome</th><th>Tipo</th><th>Cargo / Depto.</th><th>Status</th><th>Ações</th></tr></thead>
                <tbody>
                  {ativos.map((f) => (
                    <tr key={f.id} className={nova(f) ? 'acn-linha-nova' : undefined}>
                      <td className="acn-forte">{f.nome}</td>
                      <td><TipoDaPessoa f={f} /></td>
                      <td>{funcao(f) || '—'}</td>
                      <td><SituacaoDaPessoa f={f} a={acoes} /></td>
                      <td>
                        <div className="acn-acoes-linha">
                          <Botao pequeno icone={mdiPencilOutline} title="Editar" aria-label={`Editar ${f.nome}`} disabled={a.parada} onClick={() => a.onEditar(f)} />
                          <Botao pequeno variante="perigo-sec" icone={mdiTrashCanOutline} title="Excluir" aria-label={`Excluir ${f.nome}`} disabled={a.parada} onClick={() => void a.onExcluir(f)} />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </BlocoVn>
        <div data-rh-desligados>
          <BlocoVn icone={mdiAccountOffOutline} titulo={`Desligados (${saiu.length})`}>
            {saiu.length === 0 ? (
              <div className="acn-empty">{erro || busca.trim() ? nada : 'Nenhum colaborador desligado. Para desligar alguém, escolha "Desligado" no status dele, acima.'}</div>
            ) : (
              <div className="acn-rolagem">
                <table className="acn-tabela">
                  <thead><tr><th>Nome</th><th>Tipo</th><th>Cargo / Depto.</th><th>Desligado em</th><th>Motivo</th><th>Ações</th></tr></thead>
                  <tbody>
                    {saiu.map((f) => (
                      <tr key={f.id}>
                        <td className="acn-forte">{f.nome}</td>
                        <td>{f.tipo_colaborador || 'Funcionário'}</td>
                        <td>{funcao(f) || '—'}</td>
                        <td className="acn-num">{diaDoCadastro(f.data_desligamento)}</td>
                        <td>{f.motivo_desligamento || '—'}</td>
                        <td>
                          <div className="acn-acoes-linha">
                            <Botao pequeno disabled={a.parada} onClick={() => a.onCorrigir(f)}>Corrigir</Botao>
                            <Botao pequeno disabled={a.parada} onClick={() => void a.onReativar(f)}>Reativar</Botao>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </BlocoVn>
        </div>
      </>)}
    </AbaFis>
  );
}
