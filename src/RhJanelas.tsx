// As janelas do RH: a ficha do colaborador, lançar horas, autorização de saída ou entrada e desligamento. Saíram do RHTab.tsx em 26/12/2026 (etapa 22 do visual novo):
// só a moldura mudou; os campos, as conferências e o que cada uma grava são os de antes.
import React, { useState } from 'react';
import { mdiCheck, mdiInformationOutline, mdiPrinterOutline } from '@mdi/js';
import { bancoRh as supabase } from './banco';
import { logChange, useFieldHighlight } from './AuditSystem';
import { confirmar } from './Feedback';
import { CampoTelefone } from './CampoTelefone';
import { erroDeTelefone } from './Telefone';
import { hojeISO, Botao, Chips, SelectMultiplo, Faixa } from './Interface';
import { salvarVinculosDaPessoa, type DepartamentoRH } from './RhDepartamentos';
import { salvarCargosDaPessoa, textoDosCargos, type CargoRH } from './RhCargos';
import type { Funcionario, Lancamento } from './RhTipos';
import { erroDoHorario, horarioParaGravar, horaCurta, HORARIO_PADRAO } from './PontoHorario';
import { resetColaboradoresCache } from './ColaboradorSelect';
import { TIPOS_NEGOCIO_CRM } from './MarkupTermometro';
import { CampoCep } from './CampoCep';
import { conferirCepAntesDeSalvar, cepParaGravar, soDigitosCep } from './Cep';
import { CampoMoeda } from './CampoMoeda';
import { JanelaVn } from './VisualNovoJanela';
import { imprimirAutorizacao } from './RhImpressos';
import { FAMILIA_LANCAMENTO, JORNADA_MIN, TIPOS_LANCAMENTO, TIPO_MAP, fmtMin, sinalDoTipo } from './RhComum';
import type { UsuarioLogado } from './UsuarioLogado';
import './visual-novo-rh.css';

// ─── Uniforme, endereço e contato de emergência ─────────────────────────────
export const TAMANHOS_CAMISETA = ['PP', 'P', 'M', 'G', 'GG', 'XG', 'XGG'];
export const TAMANHOS_CALCA = ['34', '36', '38', '40', '42', '44', '46', '48', '50', '52', '54', '56'];
export const TAMANHOS_SAPATO = Array.from({ length: 14 }, (_, i) => String(33 + i));   // 33 a 46
const PARENTESCOS = ['Cônjuge', 'Companheiro(a)', 'Pai', 'Mãe', 'Filho(a)', 'Irmão(ã)', 'Avô/Avó', 'Tio(a)', 'Amigo(a)', 'Outro'];
const UFS_BR = ['AC','AL','AP','AM','BA','CE','DF','ES','GO','MA','MT','MS','MG','PA','PB','PR','PE','PI','RJ','RN','RS','RO','RR','SC','SP','SE','TO'];
// 14/10/2026 (PLANO_RH_DEPARTAMENTOS_ENVIOS.md, fatia 3): o que a planilha "Quadro de Colaboradores" traz e a ficha não tinha — sexo (o relatório de uniformes separa MASCULINO e FEMININO),
// empresa (DETECH / ACN), nome completo (o "nome" continua sendo o do sistema: as OPs e os campos de responsável guardam esse texto, então ele não é renomeado), atividades, e os valores abaixo.
const CAMPOS_VALOR_FUNC = ['adicional_cargo_confianca', 'insalubridade_percentual', 'insalubridade_valor', 'ajuda_custo', 'alimentacao'];
const EMPRESAS_RH = ['DETECH', 'ACN', 'DETECH e ACN'];
const CAMPOS_EXTRAS_FUNC = ['sexo', 'empresa', 'nome_completo', 'atividades_exercidas', 'atividades_paralelas', 'empresa_prestador', 'tamanho_camiseta', 'tamanho_calca', 'tamanho_sapato', 'cep', 'endereco_logradouro', 'endereco_numero', 'endereco_complemento', 'endereco_bairro', 'endereco_cidade', 'endereco_uf', 'emergencia_nome', 'emergencia_parentesco', 'emergencia_telefone'];

// R17 (13/10/2026): a consulta de CEP própria do RH (só o ViaCEP) saiu; o cadastro usa o CampoCep de todo o sistema (ViaCEP e BrasilAPI, Cep.ts)

export function ModalFuncionario({ func, onClose, onSaved, currentUser, departamentos = [], erroDepartamentos = '', cargos = [], erroCargos = '' }: { func?: Funcionario | null; onClose: () => void; onSaved: () => void; currentUser: UsuarioLogado; departamentos?: DepartamentoRH[]; erroDepartamentos?: string; cargos?: CargoRH[]; erroCargos?: string }) {
  const { campoDestaque, marcarComoLido } = useFieldHighlight('rh_funcionarios', func?.id, currentUser);
  const fecharModal = () => { marcarComoLido(); onClose(); };
  const vazio = {
    nome:'', email:'', cpf:'', cnpj:'', cargo:'', cargo_ids: [] as string[], dep_ids: [] as string[], data_admissao:'', data_nascimento:'',
    tipo_colaborador:'Funcionário',
    salario:'', valor_servicos:'', cargo_confianca: false, nao_bate_ponto: false, jornada_entrada: '', jornada_saida: '',
    recebe_comissao: false, percentual_comissao:'', incide_em:'Faturamento', pct_tipo: {} as Record<string, string>,
    ...Object.fromEntries(CAMPOS_EXTRAS_FUNC.map(k => [k, ''])),
    ...Object.fromEntries(CAMPOS_VALOR_FUNC.map(k => [k, ''])),
  };
  const funcPorChave = (func || {}) as unknown as Record<string, unknown>;   // as colunas do formulário são lidas por nome (CAMPOS_VALOR_FUNC e CAMPOS_EXTRAS_FUNC)
  // any-ok: formulário de chave aberta, mexido campo a campo por chave em tempo de execução
  const [form, setForm] = useState<Record<string, any>>(func ? {
    nome: func.nome||'', email: func.email||'', cpf: func.cpf||'', cnpj: func.cnpj||'',
    cargo: func.cargo||'', cargo_ids: (func.cargo_ids || []) as string[], dep_ids: (func.departamento_ids || []) as string[],
    data_admissao: func.data_admissao||'',
    data_nascimento: func.data_nascimento ? String(func.data_nascimento).slice(0, 10) : '',
    tipo_colaborador: func.tipo_colaborador||'Funcionário',
    salario: func.salario!=null ? String(func.salario) : '',
    valor_servicos: func.valor_servicos!=null ? String(func.valor_servicos) : '',
    cargo_confianca: !!func.cargo_confianca, nao_bate_ponto: !!func.nao_bate_ponto,
    jornada_entrada: horaCurta(func.jornada_entrada), jornada_saida: horaCurta(func.jornada_saida),
    ...Object.fromEntries(CAMPOS_VALOR_FUNC.map(k => [k, funcPorChave[k] != null ? String(funcPorChave[k]) : ''])),
    recebe_comissao: func.recebe_comissao||false,
    percentual_comissao: func.percentual_comissao!=null ? String(func.percentual_comissao) : '',
    incide_em: func.incide_em||'Faturamento',
    pct_tipo: Object.fromEntries(Object.entries(func.percentuais_por_tipo || {}).map(([k, v]) => [k, String(v)])) as Record<string, string>,
    ...Object.fromEntries(CAMPOS_EXTRAS_FUNC.map(k => [k, funcPorChave[k] || ''])),
  } : vazio);
  const [salvando, setSalvando] = useState(false);
  const set = (k: string, v: unknown) => setForm(f=>({...f,[k]:v}));

  const lbl = (txt: React.ReactNode) => (
    <label className="acn-label">{txt}</label>
  );
  const inp = (k: string, placeholder='', type='text') => (
    type === 'tel'
      ? <CampoTelefone valor={form[k]} onChange={v=>set(k,v)} placeholder={placeholder} />   // 04/11/2026: telefone com máscara (51) 98644-0747
      : <input className="acn-input" type={type} value={form[k]} onChange={e=>set(k,e.target.value)} placeholder={placeholder} />
  );
  // Etapa 12c2 (01/10/2026): a fileira de botões coloridos virou o `Chips` do design system (mesmas opções, mesmo valor gravado).
  const toggle = (options: [string, string][], key: string) => (
    <Chips ativo={String(form[key])} onChange={v => set(key, v)} itens={options.map(([val, label]) => ({ id: val, rotulo: label }))} />
  );

  const salvar = async () => {
    if (!form.nome.trim()) { alert('Informe o nome!'); return; }
    // 29/10/2026: a data de nascimento é opcional, mas quando vem não pode ser futura nem absurda (o campo de data aceita qualquer ano digitado)
    if (form.data_nascimento && (form.data_nascimento > hojeISO() || form.data_nascimento < '1900-01-01')) { alert('A data de nascimento não é válida: ela não pode ser no futuro nem antes de 1900.'); return; }
    // R17 (13/10/2026): o CEP, quando informado e mexido, precisa ser válido (a conferência da embalagem); o que já estava gravado e não mudou não trava o salvamento
    const recusaCep = await conferirCepAntesDeSalvar(form.cep, 'CEP', func?.cep);
    if (recusaCep) { alert(recusaCep); return; }
    const recusaTel = erroDeTelefone(form.emergencia_telefone, 'telefone do contato de emergência');   // 04/11/2026: telefone preenchido precisa ser completo
    if (recusaTel) { alert(recusaTel); return; }
    // 30/11/2026: horário de trabalho próprio (entrada e saída juntas, saída depois da entrada); vazio = vale o padrão do sistema
    const recusaHorario = form.tipo_colaborador === 'Funcionário' ? erroDoHorario(form.jornada_entrada, form.jornada_saida) : '';
    if (recusaHorario) { alert(recusaHorario); return; }
    setSalvando(true);
    const payload = {
      nome: form.nome.trim(), email: form.email.trim(), cpf: form.cpf.trim(), cnpj: form.cnpj.trim()||null,
      // 16/11/2026: o texto do cargo é refeito a partir da lista de cargos escolhidos (salvarCargosDaPessoa, logo abaixo); se a lista de cargos não chegou, o texto que já existe é mantido
      // quem ainda não tem cargo escolhido na lista e continua sem escolher também mantém o texto antigo (mexer no telefone de alguém não pode apagar o cargo dele)
      cargo: erroCargos || !cargos.length || (!form.cargo_ids.length && !(func?.cargo_ids || []).length) ? (func?.cargo || '') : textoDosCargos(cargos.filter((c) => form.cargo_ids.includes(c.id)).map((c) => c.nome)),   // 14/10/2026: o texto antigo "departamento" não é mais gravado (fica no banco como histórico); os departamentos vão para rh_funcionario_departamentos
      data_admissao: form.data_admissao || null,
      data_nascimento: form.data_nascimento || null,
      tipo_colaborador: form.tipo_colaborador,
      salario: form.salario ? Number(form.salario) : null,
      valor_servicos: form.valor_servicos ? Number(form.valor_servicos) : null,
      cargo_confianca: !!form.cargo_confianca,
      // a marca só vale para CLT; ao virar terceiro ela é desligada (terceiro nunca bate ponto na Secullum, a regra já o deixa de fora)
      nao_bate_ponto: form.tipo_colaborador === 'Funcionário' && !!form.nao_bate_ponto,
      // o horário próprio também só vale para CLT (as duas horas ou nenhuma)
      ...(form.tipo_colaborador === 'Funcionário' ? horarioParaGravar(form.jornada_entrada, form.jornada_saida) : { jornada_entrada: null, jornada_saida: null }),
      ...Object.fromEntries(CAMPOS_VALOR_FUNC.map(k => [k, String(form[k]).trim() !== '' && Number.isFinite(Number(form[k])) ? Number(form[k]) : null])),
      adicional_cargo_confianca: form.cargo_confianca && String(form.adicional_cargo_confianca).trim() !== '' && Number.isFinite(Number(form.adicional_cargo_confianca)) ? Number(form.adicional_cargo_confianca) : null,   // sem cargo de confiança não há adicional
      recebe_comissao: form.recebe_comissao,
      percentual_comissao: form.recebe_comissao && form.percentual_comissao ? Number(form.percentual_comissao) : null,
      incide_em: form.recebe_comissao ? form.incide_em : null,
      // 08/10/2026: só guarda os tipos que foram preenchidos; vazio = usa o percentual geral
      percentuais_por_tipo: (() => { const e = Object.entries(form.pct_tipo || {}).filter(([, v]) => String(v).trim() !== '' && Number.isFinite(Number(v))).map(([k, v]) => [k, Number(v)]); return form.recebe_comissao && e.length ? Object.fromEntries(e) : null; })(),
      ...Object.fromEntries(CAMPOS_EXTRAS_FUNC.map(k => [k, String(form[k] || '').trim() || null])),
      cep: soDigitosCep(form.cep) === soDigitosCep(func?.cep) ? (String(form.cep || '').trim() || null) : cepParaGravar(form.cep),
    };
    let funcId = func?.id as string;   // sempre preenchido adiante: é o da ficha aberta ou o do colaborador novo
    if (func) {
      const { error } = await supabase.from('rh_funcionarios').update(payload).eq('id', func.id);
      // 14/10/2026: gravação recusada não fecha a ficha como se tivesse salvo
      if (error) { setSalvando(false); alert('Não foi possível salvar o colaborador: ' + error.message); return; }
      logChange({ module: 'rh', entityType: 'rh_funcionarios', entityId: func.id, changeType: 'UPDATE',
        oldRow: func, newRow: { ...func, ...payload }, user: currentUser });
    } else {
      const { data: novo, error } = await supabase.from('rh_funcionarios')
        .insert([{ ...payload, status_presenca:'Ativo', ativo:true }]).select('id').single();
      if (error || !novo?.id) { setSalvando(false); alert('Não foi possível cadastrar o colaborador: ' + (error?.message || 'sem resposta')); return; }
      funcId = novo.id;
      logChange({ module: 'rh', entityType: 'rh_funcionarios', entityId: novo.id, changeType: 'CREATE',
        newRow: payload, user: currentUser });
    }
    // os departamentos (uma pessoa pode estar em mais de um); só mexe neles quando a lista chegou (leitura que falhou não apaga vínculo)
    if (!erroDepartamentos && departamentos.length) {
      const erroDep = await salvarVinculosDaPessoa(funcId, form.dep_ids);
      if (erroDep) { alert('O colaborador foi salvo, mas os departamentos não: ' + erroDep + '.\n\nAbra o cadastro dele de novo e marque os departamentos.'); }
    }
    // os cargos (um ou mais), pela mesma regra: só quando a lista chegou
    if (!erroCargos && cargos.length && (form.cargo_ids.length || (func?.cargo_ids || []).length)) {
      const erroCar = await salvarCargosDaPessoa(funcId, form.cargo_ids, cargos);
      if (erroCar) { alert('O colaborador foi salvo, mas os cargos não: ' + erroCar + '.\n\nAbra o cadastro dele de novo e escolha os cargos.'); }
    }
    resetColaboradoresCache();
    setSalvando(false); onSaved(); fecharModal();
  };

  const isFuncionario = form.tipo_colaborador === 'Funcionário';
  // total da planilha = salário base + adicional de cargo de confiança + insalubridade em R$ (a ajuda de custo e a alimentação não entram); só aparece com o salário base preenchido
  const numOuZero = (v: unknown) => (String(v).trim() !== '' && Number.isFinite(Number(v)) ? Number(v) : 0);
  const totalMensal = String(form.salario).trim() === '' || !Number.isFinite(Number(form.salario)) ? null
    : Math.round((numOuZero(form.salario) + (form.cargo_confianca ? numOuZero(form.adicional_cargo_confianca) : 0) + numOuZero(form.insalubridade_valor)) * 100) / 100;

  return (
    <JanelaVn titulo={func ? 'Editar Colaborador' : 'Novo Colaborador'} sub={func?.nome} onFechar={fecharModal} rodape={<>
      <Botao variante="primario" icone={mdiCheck} onClick={salvar} disabled={salvando}>{salvando ? 'Salvando…' : 'Salvar Colaborador'}</Botao>
      <Botao onClick={fecharModal}>Cancelar</Botao>
    </>}>
        <div className="acn-form-cheio acn-rh-form">

          {/* TIPO DE VÍNCULO */}
          <div className="acn-quadro">
            <div style={campoDestaque('tipo_colaborador')}>
              {lbl('Tipo de Vínculo')}
              {toggle([['Funcionário','Funcionário'],['Terceiro','Terceiro']], 'tipo_colaborador')}
            </div>
          </div>

          {/* DADOS PESSOAIS */}
          <div className="acn-quadro">
            <div className="acn-quadro-titulo">Dados do Colaborador</div>
            {/* 14/10/2026: "Nome completo" passou a ser o campo novo (como consta no contrato); este é o nome com que a pessoa aparece nas OPs e nas listas — não se renomeia quem já tem OP */}
            {[['nome','Nome no sistema *'],['nome_completo','Nome completo (como consta no contrato)'],['email','E-mail']].map(([k,l])=>(
              <div key={k} style={campoDestaque(k)}>{lbl(l)}{inp(k)}</div>
            ))}
            {/* 29/10/2026 (pedido do usuário): a data de nascimento ficou ao lado do e-mail; opcional, e fora da visão que todo usuário logado lê (é dado pessoal, só o RH enxerga) */}
            <div style={campoDestaque('data_nascimento')}>
              {lbl('Data de nascimento')}
              <input type="date" className="acn-input" value={form.data_nascimento} min="1900-01-01" max={hojeISO()} onChange={e=>set('data_nascimento',e.target.value)} />
            </div>
            <div style={campoDestaque('cargo')}>
              {lbl('Cargos (escolha um ou mais)')}
              {erroCargos
                ? <Faixa tom="erro">Não foi possível carregar os cargos ({erroCargos}). O cargo que a pessoa já tem não será mexido.</Faixa>
                : <SelectMultiplo rotulo="Cargos" placeholder={cargos.length ? 'Escolha os cargos…' : 'Cadastre os cargos no botão "Cargos" do RH'} valores={form.cargo_ids} onChange={ids => set('cargo_ids', ids)}
                    opcoes={cargos.map((c) => ({ valor: c.id, rotulo: c.nome }))} />}
              {/* o texto que a pessoa tinha antes da lista de cargos: aparece até ela ser salva com cargos escolhidos */}
              {!erroCargos && !form.cargo_ids.length && func?.cargo && <div className="acn-fraco">Cargo anterior (texto livre): {func.cargo}. Escolha o cargo na lista para substituí-lo.</div>}
            </div>
            <div style={campoDestaque('sexo')}>
              {lbl('Sexo')}
              {/* separa MASCULINO e FEMININO no relatório de uniformes; vazio = não informado */}
              <Chips ativo={form.sexo || 'nao'} onChange={v => set('sexo', v === 'nao' ? '' : v)}
                itens={[{ id: 'nao', rotulo: 'Não informado' }, { id: 'Masculino', rotulo: 'Masculino' }, { id: 'Feminino', rotulo: 'Feminino' }]} />
            </div>
            <div style={campoDestaque('empresa')}>
              {lbl('Empresa (DETECH / ACN)')}
              <select className="acn-input" value={form.empresa} onChange={e=>set('empresa', e.target.value)} aria-label="Empresa">
                <option value="">—</option>
                {EMPRESAS_RH.map(o => <option key={o} value={o}>{o}</option>)}
                {form.empresa && !EMPRESAS_RH.includes(form.empresa) && <option value={form.empresa}>{form.empresa}</option>}
              </select>
            </div>
            {/* 25/11/2026 (Ponto, P3): quem não bate ponto (sócio, diretoria, quem trabalha fora da escala) sai da faixa "sem par na Secullum", dos avisos de ponto e do relatório */}
            {isFuncionario && (
              <div style={campoDestaque('nao_bate_ponto')}>
                {lbl('Não bate ponto na Secullum?')}
                <Chips ativo={form.nao_bate_ponto ? 'sim' : 'nao'} onChange={v => set('nao_bate_ponto', v === 'sim')}
                  itens={[{ id: 'nao', rotulo: 'Bate ponto' }, { id: 'sim', rotulo: 'Não bate ponto' }]} />
                <div className="acn-ajuda">Marque para quem não precisa estar no ponto: a pessoa deixa de ser lida na Secullum e de aparecer como pendência ou gerar aviso de falta ou batida incompleta. O que já estava guardado do ponto dela fica como está.</div>
              </div>
            )}
            {/* 30/11/2026 (pedido do RH): horário de entrada e saída diferente do padrão (a estagiária da tarde, por exemplo); vazio = 08:00 às 17:48 */}
            {isFuncionario && !form.nao_bate_ponto && (
              <div style={campoDestaque('jornada_entrada')}>
                {lbl('Horário de trabalho')}
                <div className="acn-grade-2">
                  <div>
                    <label className="acn-label" htmlFor="rh-jornada-entrada">Entrada</label>
                    <input id="rh-jornada-entrada" type="time" className="acn-input" value={form.jornada_entrada} onChange={e => set('jornada_entrada', e.target.value)} />
                  </div>
                  <div>
                    <label className="acn-label" htmlFor="rh-jornada-saida">Saída</label>
                    <input id="rh-jornada-saida" type="time" className="acn-input" value={form.jornada_saida} onChange={e => set('jornada_saida', e.target.value)} />
                  </div>
                </div>
                <div className="acn-ajuda">
                  {form.jornada_entrada || form.jornada_saida
                    ? <>Horário próprio desta pessoa. <Botao pequeno variante="discreto" onClick={() => { set('jornada_entrada', ''); set('jornada_saida', ''); }}>Voltar ao padrão</Botao></>
                    : <>Vale o horário padrão ({HORARIO_PADRAO.entrada} às {HORARIO_PADRAO.saida}). Preencha só para quem entra e sai em outro horário.</>}
                  {' '}O Relógio Ponto usa este horário para dizer "Ainda não é a hora" a quem ainda não chegou na hora dele, em vez de "Ainda não bateu". A conta de atraso, falta e hora extra dos dias fechados continua sendo a da Secullum: a jornada dela precisa estar certa lá também.
                </div>
              </div>
            )}
            <div>
              {lbl('Departamentos (escolha um ou mais)')}
              {erroDepartamentos
                ? <Faixa tom="erro">Não foi possível carregar os departamentos ({erroDepartamentos}). Os que a pessoa já tem não serão mexidos.</Faixa>
                : <SelectMultiplo rotulo="Departamentos" placeholder="Escolha os departamentos…" valores={form.dep_ids} onChange={ids => set('dep_ids', ids)}
                    opcoes={departamentos.map((d) => ({ valor: d.id, rotulo: d.nome }))} />}
            </div>
            {!isFuncionario && (
              <div style={campoDestaque('empresa_prestador')}>{lbl('Empresa do prestador')}{inp('empresa_prestador', 'Razão social ou nome da empresa')}</div>
            )}
            <div className={isFuncionario ? undefined : 'acn-grade-2'}>
              <div style={campoDestaque('cpf')}>{lbl('CPF')}{inp('cpf','000.000.000-00')}</div>
              {!isFuncionario && (
                <div style={campoDestaque('cnpj')}>{lbl('CNPJ da Empresa')}{inp('cnpj','00.000.000/0001-00')}</div>
              )}
            </div>
            <div style={campoDestaque('data_admissao')}>
              {lbl(isFuncionario ? 'Data de Admissão' : 'Data de Início')}
              <input type="date" className="acn-input" value={form.data_admissao} onChange={e=>set('data_admissao',e.target.value)} />
            </div>
          </div>

          {/* UNIFORME */}
          <div className="acn-quadro">
            <div className="acn-quadro-titulo">Tamanhos do uniforme</div>
            <div className="acn-grade-3">
              {([['tamanho_camiseta','Camiseta',TAMANHOS_CAMISETA],['tamanho_calca','Calça',TAMANHOS_CALCA],['tamanho_sapato','Sapato',TAMANHOS_SAPATO]] as [string, string, string[]][]).map(([k, l, ops]) => (
                <div key={k} style={campoDestaque(k)}>
                  {lbl(l)}
                  <select className="acn-input" value={form[k]} onChange={e=>set(k, e.target.value)} aria-label={`Tamanho ${l}`}>
                    <option value="">—</option>
                    {ops.map((o: string) => <option key={o} value={o}>{o}</option>)}
                    {form[k] && !ops.includes(form[k]) && <option value={form[k]}>{form[k]}</option>}
                  </select>
                </div>
              ))}
            </div>
          </div>

          {/* ENDEREÇO */}
          <div className="acn-quadro">
            <div className="acn-quadro-titulo">Endereço</div>
            <div className="acn-grade-cep">
              <div style={campoDestaque('cep')}>
                {lbl('CEP')}
                {/* R17 (13/10/2026): o mesmo campo de CEP de todo o sistema (Cep.ts); preenche rua, bairro, cidade e UF como antes */}
                <CampoCep valor={form.cep} onChange={v => set('cep', v)}
                  onResultado={(r) => { if (r.status === 'ok') setForm(f => ({ ...f, endereco_logradouro: r.logradouro || f.endereco_logradouro, endereco_bairro: r.bairro || f.endereco_bairro, endereco_cidade: r.cidade, endereco_uf: r.uf })); }} />
              </div>
              <div style={campoDestaque('endereco_logradouro')}>{lbl('Rua / Logradouro')}{inp('endereco_logradouro')}</div>
            </div>
            <div className="acn-grade-num">
              <div style={campoDestaque('endereco_numero')}>{lbl('Número')}{inp('endereco_numero')}</div>
              <div style={campoDestaque('endereco_complemento')}>{lbl('Complemento')}{inp('endereco_complemento','Apto, bloco...')}</div>
              <div style={campoDestaque('endereco_bairro')}>{lbl('Bairro')}{inp('endereco_bairro')}</div>
            </div>
            <div className="acn-grade-uf">
              <div style={campoDestaque('endereco_cidade')}>{lbl('Cidade')}{inp('endereco_cidade')}</div>
              <div style={campoDestaque('endereco_uf')}>
                {lbl('UF')}
                <select className="acn-input" value={form.endereco_uf} onChange={e=>set('endereco_uf', e.target.value)} aria-label="UF">
                  <option value="">—</option>
                  {UFS_BR.map(u => <option key={u} value={u}>{u}</option>)}
                </select>
              </div>
            </div>
          </div>

          {/* CONTATO DE EMERGÊNCIA */}
          <div className="acn-quadro">
            <div className="acn-quadro-titulo">Contato de emergência</div>
            <div style={campoDestaque('emergencia_nome')}>{lbl('Nome')}{inp('emergencia_nome')}</div>
            <div className="acn-grade-2">
              <div style={campoDestaque('emergencia_parentesco')}>
                {lbl('Parentesco')}
                <select className="acn-input" value={form.emergencia_parentesco} onChange={e=>set('emergencia_parentesco', e.target.value)} aria-label="Parentesco">
                  <option value="">—</option>
                  {PARENTESCOS.map(o => <option key={o} value={o}>{o}</option>)}
                </select>
              </div>
              <div style={campoDestaque('emergencia_telefone')}>{lbl('Telefone')}{inp('emergencia_telefone','(00) 00000-0000','tel')}</div>
            </div>
          </div>

          {/* REMUNERAÇÃO */}
          <div className="acn-quadro">
            <div className="acn-quadro-titulo">Remuneração</div>
            {isFuncionario ? (
              <div style={campoDestaque('salario')}>
                {/* 14/10/2026: o salário é o BASE; o adicional e a insalubridade têm campo próprio e o total é calculado (antes, em 6 cadastros, o total estava digitado aqui) */}
                {lbl('Salário base (R$)')}
                <CampoMoeda className="acn-input" value={form.salario} onChange={reais =>set('salario',reais)}
                  placeholder="Ex: 3500,00" />
              </div>
            ) : (
              <div style={campoDestaque('valor_servicos')}>
                {lbl('Valor dos Serviços (R$)')}
                <CampoMoeda className="acn-input" value={form.valor_servicos} onChange={reais =>set('valor_servicos',reais)}
                  placeholder="Ex: 5000,00" />
                <div className="acn-ajuda">Valor do contrato ou por serviço prestado</div>
              </div>
            )}
            <div style={campoDestaque('cargo_confianca')}>
              {lbl('Cargo de confiança?')}
              <Chips ativo={form.cargo_confianca ? 'sim' : 'nao'} onChange={v => set('cargo_confianca', v === 'sim')}
                itens={[{ id: 'nao', rotulo: 'Não' }, { id: 'sim', rotulo: 'Sim' }]} />
            </div>
            {form.cargo_confianca && (
              <div style={campoDestaque('adicional_cargo_confianca')}>
                {lbl('Adicional de cargo de confiança (R$)')}
                <CampoMoeda className="acn-input" value={form.adicional_cargo_confianca} onChange={reais =>set('adicional_cargo_confianca',reais)}
                  placeholder="Ex: 1045,97" />
                <div className="acn-ajuda">O "Adicional 40%" da planilha do quadro de colaboradores.</div>
              </div>
            )}
            {isFuncionario && (
              <>
                <div className="acn-grade-2">
                  <div style={campoDestaque('insalubridade_percentual')}>
                    {lbl('Insalubridade (% do salário mínimo)')}
                    <input type="number" min="0" max="100" step="0.1" className="acn-input" value={form.insalubridade_percentual} onChange={e=>set('insalubridade_percentual',e.target.value)}
                      placeholder="Ex: 40" />
                  </div>
                  <div style={campoDestaque('insalubridade_valor')}>
                    {lbl('Insalubridade (R$)')}
                    <CampoMoeda className="acn-input" value={form.insalubridade_valor} onChange={reais =>set('insalubridade_valor',reais)}
                      placeholder="Ex: 648,40" />
                  </div>
                </div>
                <div className="acn-grade-2">
                  <div style={campoDestaque('ajuda_custo')}>
                    {lbl('Ajuda de custo (R$)')}
                    <CampoMoeda className="acn-input" value={form.ajuda_custo} onChange={reais =>set('ajuda_custo',reais)}
                      placeholder="Ex: 359,00" />
                  </div>
                  <div style={campoDestaque('alimentacao')}>
                    {lbl('Alimentação (R$)')}
                    <CampoMoeda className="acn-input" value={form.alimentacao} onChange={reais =>set('alimentacao',reais)}
                      placeholder="Ex: 436,00" />
                  </div>
                </div>
                {totalMensal != null && (
                  <div className="acn-ajuda" data-teste="total-calculado">
                    Total (calculado): <strong>{totalMensal.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</strong> = salário base + adicional de cargo de confiança + insalubridade (a ajuda de custo e a alimentação ficam de fora, como na planilha).
                  </div>
                )}
              </>
            )}
          </div>

          {/* COMISSÃO */}
          <div className="acn-quadro">
            <div className="acn-quadro-titulo">Comissão</div>
            {/* Etapa 7.14 (01/10/2026): aqui havia um segundo par de botões "Sim / Não" que gravava em recebe_comissao_str, um campo que
                ninguém lê — clicar "Sim" parecia ligar a comissão e não ligava (a pessoa era salva sem comissão). Ficou só o par que funciona. */}
            {lbl('Recebe Comissão?')}
            <div style={campoDestaque('recebe_comissao')}>
              <Chips ativo={form.recebe_comissao ? 'sim' : 'nao'} onChange={v => set('recebe_comissao', v === 'sim')}
                itens={[{ id: 'sim', rotulo: 'Recebe Comissão' }, { id: 'nao', rotulo: 'Sem Comissão' }]} />
            </div>
            {form.recebe_comissao && (
              <>
                <div style={campoDestaque('percentual_comissao')}>
                  {lbl('Percentual de Comissão (%)')}
                  <input type="number" min="0" max="100" step="0.1" className="acn-input" value={form.percentual_comissao}
                    onChange={e=>set('percentual_comissao',e.target.value)} placeholder="Ex: 5.0" />
                </div>
                <div style={campoDestaque('percentuais_por_tipo')}>
                  {lbl('Percentual por tipo de venda (opcional)')}
                  <div className="acn-rh-pct-tipos">
                    {TIPOS_NEGOCIO_CRM.map(t => (
                      <label key={t} className="acn-rh-pct-tipo">
                        {t}
                        <input type="number" min="0" max="100" step="0.1" className="acn-input acn-rh-pct-campo" aria-label={'Percentual de comissão em venda do tipo ' + t}
                          value={form.pct_tipo?.[t] ?? ''} placeholder={form.percentual_comissao || 'geral'}
                          onChange={e => setForm((f) => ({ ...f, pct_tipo: { ...(f.pct_tipo || {}), [t]: e.target.value } }))} />
                      </label>
                    ))}
                  </div>
                  <div className="acn-ajuda">Em branco = vale o percentual geral acima. O tipo é o do card do CRM a que a OP está ligada; OP sem card ou sem tipo usa o geral.</div>
                </div>
                <div style={campoDestaque('incide_em')}>
                  {lbl('Comissão Incide Sobre')}
                  {toggle([['Faturamento','Faturamento'],['Mão de Obra','MO Adaptação'],['Serralheria','MO Serralheria']], 'incide_em')}
                </div>
                <Faixa tom="info" icone={mdiInformationOutline}>
                  Estes dados serão usados para cálculo automático de comissões nos relatórios futuros.
                </Faixa>
              </>
            )}
          </div>

          {/* ATIVIDADES (o quadro de colaboradores traz as atividades exercidas e as paralelas de cada pessoa) */}
          <div className="acn-quadro">
            <div className="acn-quadro-titulo">Atividades</div>
            <div style={campoDestaque('atividades_exercidas')}>
              {lbl('Atividades exercidas')}
              <textarea className="acn-input" rows={5} value={form.atividades_exercidas} onChange={e=>set('atividades_exercidas', e.target.value)} placeholder="O que a pessoa faz na empresa" />
            </div>
            <div style={campoDestaque('atividades_paralelas')}>
              {lbl('Atividades paralelas')}
              <textarea className="acn-input" rows={2} value={form.atividades_paralelas} onChange={e=>set('atividades_paralelas', e.target.value)} placeholder="Outros trabalhos fora da empresa (se houver)" />
            </div>
          </div>

        </div>
    </JanelaVn>
  );

}

export function ModalLancamento({ funcionarios, onClose, onSaved, lancEdit }: { funcionarios: Funcionario[]; onClose: () => void; onSaved: () => void; lancEdit?: Lancamento | null }) {
  const hoje = hojeISO();
  const [form, setForm] = useState(lancEdit ? {
    funcionario_id: lancEdit.funcionario_id,
    data: lancEdit.data,
    tipo: lancEdit.tipo,
    horas: String(Math.floor(lancEdit.minutos/60)),
    minutos_rest: String(lancEdit.minutos%60),
    obs: lancEdit.obs||'',
  } : { funcionario_id:'', data:hoje, tipo:'Hora Extra', horas:'0', minutos_rest:'0', obs:'' });
  const [salvando, setSalvando] = useState(false);
  const set = (k:string,v:string) => setForm(f=>({...f,[k]:v}));

  const totalMin = (parseInt(form.horas)||0)*60 + (parseInt(form.minutos_rest)||0);

  const salvar = async () => {
    if (!form.funcionario_id) { alert('Selecione o funcionário!'); return; }
    if (totalMin === 0 && !['Falta','Atestado','Férias','Folga','Viagem'].includes(form.tipo)) {
      alert('Informe horas/minutos!'); return;
    }
    const d = new Date(form.data + 'T00:00:00');
    const payload = {
      funcionario_id: form.funcionario_id,
      data: form.data,
      mes: d.getMonth()+1,
      ano: d.getFullYear(),
      tipo: form.tipo,
      minutos: form.tipo === 'Falta' ? JORNADA_MIN : (totalMin || JORNADA_MIN),
      obs: form.obs,
      criado_por: 'sistema',
    };
    setSalvando(true);
    let erro = null;
    if (lancEdit) {
      const { error } = await supabase.from('rh_lancamentos').update(payload).eq('id', lancEdit.id);
      erro = error;
    } else {
      const { error } = await supabase.from('rh_lancamentos').insert([payload]);
      erro = error;
    }
    setSalvando(false);
    if (erro) { alert('Erro ao salvar lançamento: ' + erro.message); return; }
    onSaved(); onClose();
  };

  const tipoSelecionado = TIPO_MAP[form.tipo];
  const semDuracao = ['Falta','Atestado','Férias','Folga','Viagem'].includes(form.tipo);

  return (
    <JanelaVn titulo={(lancEdit ? 'Editar' : 'Novo') + ' Lançamento'} tamanho="media" onFechar={onClose} rodape={<>
      <Botao variante="primario" icone={mdiCheck} onClick={salvar} disabled={salvando}>{salvando ? 'Salvando…' : 'Salvar'}</Botao>
      <Botao onClick={onClose}>Cancelar</Botao>
    </>}>
        <div className="acn-form-cheio acn-rh-campos">
          <div>
            <label className="acn-label">Funcionário *</label>
            <select className="acn-input" value={form.funcionario_id} onChange={e=>set('funcionario_id',e.target.value)}>
              <option value="">Selecione...</option>
              {funcionarios.map((f)=><option key={f.id} value={f.id}>{f.nome}</option>)}
            </select>
          </div>
          <div>
            <label className="acn-label">Data *</label>
            <input type="date" className="acn-input" value={form.data} onChange={e=>set('data',e.target.value)} />
          </div>
          <div>
            <label className="acn-label">Tipo *</label>
            <Chips ativo={form.tipo} onChange={v=>set('tipo',v)} itens={TIPOS_LANCAMENTO.map(t => ({ id: t.v, rotulo: t.v }))} />
            {tipoSelecionado && (
              <div className="acn-ajuda" data-acn-familia={FAMILIA_LANCAMENTO[form.tipo] || 'neutro'}>
                {tipoSelecionado.grupo === 'Crédito' ? '↑ Crédito no banco de horas' :
                 tipoSelecionado.grupo === 'Débito'  ? '↓ Débito no banco de horas' :
                 '— Sem efeito no banco de horas'}
              </div>
            )}
          </div>
          {!semDuracao && (
            <div>
              <label className="acn-label">Duração</label>
              <div className="acn-duracao">
                <input type="number" min="0" max="23" className="acn-input acn-input-curto" value={form.horas} onChange={e=>set('horas',e.target.value)} />
                <span className="acn-fraco">h</span>
                <input type="number" min="0" max="59" className="acn-input acn-input-curto" value={form.minutos_rest} onChange={e=>set('minutos_rest',e.target.value)} />
                <span className="acn-fraco">min</span>
                {totalMin > 0 && <span className="acn-duracao-total">{fmtMin(sinalDoTipo(form.tipo)*totalMin)}</span>}
              </div>
            </div>
          )}
          {semDuracao && (
            <Faixa tom={form.tipo === 'Falta' ? 'atencao' : form.tipo === 'Atestado' ? 'ok' : 'info'}>
              {form.tipo === 'Falta' ? 'Será descontado 1 dia (8h47min) do banco de horas.' :
               form.tipo === 'Atestado' ? 'Falta abonada — sem desconto no banco de horas.' :
               'Lançado como ausência programada — sem efeito no banco.'}
            </Faixa>
          )}
          <div>
            <label className="acn-label">Observação</label>
            <textarea className="acn-input" value={form.obs} onChange={e=>set('obs',e.target.value)} rows={2} />
          </div>
        </div>
    </JanelaVn>
  );

}

export function ModalAutorizacao({ funcionarios, onClose, onSaved }: { funcionarios: Funcionario[]; onClose: () => void; onSaved: () => void }) {
  const hoje = hojeISO();
  const [form, setForm] = useState({ funcionario_id:'', tipo:'Saída Antecipada', data:hoje, hora_saida:'', hora_retorno:'', motivo:'', aprovado_por:'' });
  const [salvando, setSalvando] = useState(false);
  const set = (k:string,v:string) => setForm(f=>({...f,[k]:v}));

  // Determina se o colaborador selecionado é Terceiro
  const funcSelecionado = funcionarios.find((f) => f.id === form.funcionario_id);
  const isTerceiro = funcSelecionado?.tipo_colaborador === 'Terceiro';

  // Opções de tipo e labels conforme vínculo
  const tipoSaida   = isTerceiro ? 'Comunicação de Saída Antecipada'   : 'Saída Antecipada';
  const tipoEntrada = isTerceiro ? 'Comunicação de Entrada Antecipada' : 'Entrada Antecipada';
  const tiposDisponiveis = [tipoSaida, tipoEntrada];

  // Ao trocar colaborador, ajusta o tipo automaticamente
  const onChangeFuncionario = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const novoId = e.target.value;
    const novoFunc = funcionarios.find((f) => f.id === novoId);
    const novoTerceiro = novoFunc?.tipo_colaborador === 'Terceiro';
    const novoTipo = form.tipo.includes('Entrada')
      ? (novoTerceiro ? 'Comunicação de Entrada Antecipada' : 'Entrada Antecipada')
      : (novoTerceiro ? 'Comunicação de Saída Antecipada'  : 'Saída Antecipada');
    setForm(f => ({ ...f, funcionario_id: novoId, tipo: novoTipo }));
  };

  const isSaida = form.tipo.includes('Saída');
  const tituloModal = isTerceiro
    ? 'Comunicação de Saída / Entrada'
    : 'Autorização de Saída / Entrada';
  const labelAprovado = isTerceiro ? 'Ciente por (Gerente)' : 'Aprovado por (Gerente)';

  const salvarEImprimir = async () => {
    if (!form.funcionario_id) { alert('Selecione o colaborador!'); return; }
    if (!form.hora_saida) { alert('Informe o horário!'); return; }
    if (!form.motivo.trim()) { alert('Informe o motivo!'); return; }
    setSalvando(true);
    const { data: aut, error } = await supabase.from('rh_autorizacoes').insert([{ ...form }]).select().single();
    setSalvando(false);
    // 23/12/2026: falha calada imprimia o papel para assinar sem registro nenhum; agora quem decide imprimir assim é a pessoa
    if (error && !await confirmar('Não foi possível registrar a autorização no sistema (' + error.message + '). Imprimir mesmo assim, SEM registro?')) return;
    imprimirAutorizacao(aut || form, funcSelecionado);
    onSaved(); onClose();
  };

  return (
    <JanelaVn titulo={tituloModal} tamanho="media" onFechar={onClose} rodape={<>
      <Botao variante="primario" icone={mdiPrinterOutline} onClick={salvarEImprimir} disabled={salvando}>{salvando ? 'Salvando…' : 'Salvar e Imprimir'}</Botao>
      <Botao onClick={onClose}>Cancelar</Botao>
    </>}>
        <div className="acn-form-cheio acn-rh-campos">
          {/* Badge indicador quando Terceiro */}
          {isTerceiro && (
            <Faixa tom="atencao">
              Terceiro — documento gerado como Comunicação (sem necessidade de assinatura de autorização)
            </Faixa>
          )}
          <div>
            <label className="acn-label">Colaborador *</label>
            <select className="acn-input" value={form.funcionario_id} onChange={onChangeFuncionario}>
              <option value="">Selecione...</option>
              {funcionarios.map((f)=><option key={f.id} value={f.id}>{f.nome} {f.tipo_colaborador==='Terceiro'?'(Terceiro)':''}</option>)}
            </select>
          </div>
          <div>
            <label className="acn-label">Tipo</label>
            <Chips ativo={form.tipo} onChange={v=>set('tipo',v)} itens={tiposDisponiveis.map(t => ({ id: t, rotulo: t }))} />
          </div>
          <div>
            <label className="acn-label">Data</label>
            <input type="date" className="acn-input" value={form.data} onChange={e=>set('data',e.target.value)} />
          </div>
          <div className="acn-grade-2">
            <div>
              <label className="acn-label">
                {isSaida ? 'Horário de Saída *' : 'Horário de Entrada *'}
              </label>
              <input type="time" className="acn-input" value={form.hora_saida} onChange={e=>set('hora_saida',e.target.value)} />
            </div>
            <div>
              <label className="acn-label">
                {isSaida ? 'Horário de Retorno' : 'Horário de Saída Normal'}
              </label>
              <input type="time" className="acn-input" value={form.hora_retorno} onChange={e=>set('hora_retorno',e.target.value)} />
            </div>
          </div>
          <div>
            <label className="acn-label">Motivo *</label>
            <textarea className="acn-input" value={form.motivo} onChange={e=>set('motivo',e.target.value)} rows={2} />
          </div>
          <div>
            <label className="acn-label">{labelAprovado}</label>
            <input className="acn-input" value={form.aprovado_por} onChange={e=>set('aprovado_por',e.target.value)}
              placeholder="Nome do gerente responsável" />
          </div>
        </div>
    </JanelaVn>
  );

}

// SEÇÃO — DESLIGADOS (30/09/2026, pedido do usuário)
//
// Até aqui o RH não tinha como dizer que uma pessoa foi demitida ou pediu demissão: a única saída era a
// lixeira, que só esconde o cadastro (ativo = false), sem data e sem motivo. "Desligado" é um status de
// verdade: guarda a data e o motivo (demissão pela empresa ou pedido de demissão).
//
// A pessoa desligada fica com ativo = false — assim sai sozinha de tudo que lista gente para trabalhar
// (seletor de responsável, Lançar Horas, Autorização) — mas NÃO some: continua neste bloco, com o nome
// preservado nas comissões, nos lançamentos de horas e nas autorizações que já existem (lançamentos e
// autorizações apagam em cascata se o cadastro for excluído, por isso nada aqui exclui). Pode ser
// reativada. O login do sistema (Admin › Usuários) é outra coisa e não é mexido aqui.
// ─────────────────────────────────────────────────────────────────────────────
const MOTIVOS_DESLIGAMENTO = [
  { v: 'Demissão',           rotulo: 'Demissão (pela empresa)' },
  { v: 'Pedido de demissão', rotulo: 'Pedido de demissão (da pessoa)' },
];
export const diaDoCadastro = (d: unknown) => d ? String(d).slice(0, 10).split('-').reverse().join('/') : '—';

export function ModalDesligar({ func, corrigindo, onClose, onSalvo, currentUser }: { func: Funcionario; corrigindo?: boolean; onClose: () => void; onSalvo: () => void; currentUser: UsuarioLogado }) {
  const [data, setData] = useState(func.data_desligamento ? String(func.data_desligamento).slice(0, 10) : hojeISO());
  const [motivo, setMotivo] = useState(func.motivo_desligamento || '');
  const [salvando, setSalvando] = useState(false);

  const salvar = async () => {
    if (!data) { alert('Informe a data do desligamento.'); return; }
    if (!motivo) { alert('Escolha o motivo: demissão ou pedido de demissão.'); return; }
    const admissao = func.data_admissao ? String(func.data_admissao).slice(0, 10) : '';
    if (admissao && data < admissao) { alert(`A data do desligamento não pode ser anterior à da admissão (${diaDoCadastro(admissao)}).`); return; }
    setSalvando(true);
    const novo = { status_presenca: 'Desligado', ativo: false, data_desligamento: data, motivo_desligamento: motivo };
    const { error } = await supabase.from('rh_funcionarios').update(novo).eq('id', func.id);
    setSalvando(false);
    if (error) { alert('Não foi possível salvar: ' + error.message); return; }
    logChange({ module: 'rh', entityType: 'rh_funcionarios', entityId: func.id, changeType: 'UPDATE',
      oldRow: func, newRow: { ...func, ...novo }, user: currentUser });
    onSalvo();
  };

  return (
    <JanelaVn titulo={corrigindo ? 'Corrigir desligamento' : 'Desligar colaborador'} sub={func.nome} tamanho="pequena" onFechar={() => { if (!salvando) onClose(); }} rodape={<>
      <Botao variante="primario" disabled={salvando} onClick={salvar}>{salvando ? 'Salvando...' : corrigindo ? 'Salvar' : 'Confirmar desligamento'}</Botao>
      <Botao variante="secundario" disabled={salvando} onClick={onClose}>Cancelar</Botao>
    </>}>
      <div className="acn-form-cheio acn-rh-campos">
        {!corrigindo && (
          <div className="acn-ajuda">
            A pessoa sai das listas de trabalho (seletor de responsável, Lançar Horas, Autorização) e passa para
            "Desligados". O histórico, as horas e as comissões já calculadas continuam com o nome dela.
            O login do sistema não é alterado — se ela tinha acesso, desative em Admin › Usuários.
          </div>
        )}
        <div>
          <label className="acn-label">Data do desligamento *</label>
          <input type="date" className="acn-input" value={data} onChange={e => setData(e.target.value)} />
        </div>
        <div>
          <label className="acn-label">Motivo *</label>
          <select className="acn-input" value={motivo} onChange={e => setMotivo(e.target.value)}>
            <option value="">— escolha —</option>
            {MOTIVOS_DESLIGAMENTO.map(m => <option key={m.v} value={m.v}>{m.rotulo}</option>)}
          </select>
        </div>
      </div>
    </JanelaVn>
  );

}
