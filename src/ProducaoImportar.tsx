// Atribuir técnicos e equipes em lote na Adaptação, colando do Excel (saiu da ProducaoTab.tsx em 25/12/2026, com o visual novo; as regras e o que grava são os mesmos).
import React, { useRef, useState } from 'react';
import { mdiAccount, mdiAccountMultipleOutline, mdiAlertOutline, mdiCheck, mdiTagOutline } from '@mdi/js';
import { bancoProducao as supabase } from './banco';
import { inserirResponsaveisSemRepetir } from './EquipeDaOp';
import { Botao, Faixa, Selo } from './Interface';
import { JanelaVn } from './VisualNovoJanela';
import Icone from './Icone';
import type { Opl } from './OpTipo';
import type { UsuarioLogado } from './UsuarioLogado';
import type { EquipeProducao, OplUpdate } from './ProducaoTipos';

type ColaboradorBasico = { id: string; nome: string };
type RespostaDoResponsavel = { modo: 'dupla'; nome: string; id: string; nome2: string; id2: string } | { modo: 'equipe'; equipe: EquipeProducao } | { modo: 'individual'; nome: string; id: string };

// ── Importação em lote de Técnico(s)/Equipe por OP desmembrada (Adaptação) ──
// Cola do Excel (Ctrl+C/Ctrl+V): cada linha identifica a OP pelo chassi e/ou
// placa (já cadastrados nela) e traz o nome do responsável — que pode ser um
// técnico (individual), "Técnico A + Técnico B" (dupla) ou o nome de uma
// equipe já cadastrada (🏷️ Equipes). Não depende da ordem das linhas: casa
// sempre pelo chassi/placa já vinculado à OP, nunca por posição.
const REGEX_PLACA_PROD = /^[A-Z]{3}-?[0-9][A-Z0-9][0-9]{2}$/i;

function resolverResponsavel(texto: string | null | undefined, equipesList: EquipeProducao[], colaboradoresList: ColaboradorBasico[]): RespostaDoResponsavel | null {
  const t = (texto || '').trim();
  if (!t) return null;
  const norm = (s: string | null | undefined) => (s as string).trim().toUpperCase();
  // Dupla: "Fulano + Beltrano" ou "Fulano / Beltrano"
  if (/[+/]/.test(t)) {
    const partes = t.split(/[+/]/).map((p) => p.trim()).filter(Boolean);
    if (partes.length >= 2) {
      const c1 = colaboradoresList.find((c) => norm(c.nome) === norm(partes[0]));
      const c2 = colaboradoresList.find((c) => norm(c.nome) === norm(partes[1]));
      if (c1 && c2) return { modo: 'dupla', nome: c1.nome, id: c1.id, nome2: c2.nome, id2: c2.id };
    }
  }
  // Nome exato de equipe cadastrada sempre ganha (ex: "Head Line Tiago").
  const eqPorNome = equipesList.find((e) => norm(e.nome) === norm(t));
  if (eqPorNome) return { modo: 'equipe', equipe: eqPorNome };
  // Nome de um técnico individual ganha do head_line_nome de uma equipe —
  // "JUNIOR" sozinho deve virar técnico individual, não a equipe dele.
  const c = colaboradoresList.find((x) => norm(x.nome) === norm(t));
  if (c) return { modo: 'individual', nome: c.nome, id: c.id };
  // Só cai pra equipe pelo head_line_nome se não bateu como técnico —
  // cobre o caso de o head line não estar cadastrado em rh_funcionarios.
  const eqPorHead = equipesList.find((e) => norm(e.head_line_nome) === norm(t));
  if (eqPorHead) return { modo: 'equipe', equipe: eqPorHead };
  return null;
}

function calcularPlanoImportacaoTecnicos(linhasRaw: string[], irmaos: Opl[], equipesList: EquipeProducao[], colaboradoresList: ColaboradorBasico[]) {
  const linhas = linhasRaw.map((l) => l.trim()).filter(Boolean);
  const plano = [];
  const naoReconhecidas = [];
  for (const linha of linhas) {
    const partes = linha.split(/\t|;/).map((p) => p.trim()).filter(Boolean);
    if (partes.length < 2) { naoReconhecidas.push({ linha, motivo: 'linha incompleta (faltou chassi/placa ou responsável)' }); continue; }
    const respTexto = partes[partes.length - 1];
    const chaves = partes.slice(0, -1);
    const alvo = irmaos.find((o) =>
      chaves.some((k) => (o.chassi && o.chassi.trim().toUpperCase() === k.trim().toUpperCase()) ||
                        (o.placa  && o.placa.trim().toUpperCase()  === k.trim().toUpperCase())));
    if (!alvo) { naoReconhecidas.push({ linha, motivo: `nenhuma OP do lote tem chassi/placa "${chaves.join(' / ')}"` }); continue; }
    const resp = resolverResponsavel(respTexto, equipesList, colaboradoresList);
    if (!resp) { naoReconhecidas.push({ linha, motivo: `"${respTexto}" não é um técnico nem equipe cadastrada` }); continue; }
    plano.push({ alvo, resp, respTexto });
  }
  return { plano, naoReconhecidas };
}

export function ModalImportarTecnicosEquipe({ base, irmaos, equipes, colaboradoresList, currentUser, gravar, onClose, onImportado }: { gravar: (opl: Opl, upd: OplUpdate) => Promise<{ error: { message: string } | null }>; base: string; irmaos: Opl[]; equipes: EquipeProducao[]; colaboradoresList: ColaboradorBasico[]; currentUser: UsuarioLogado; onClose: () => void; onImportado: () => void }) {
  const [texto, setTexto] = useState('');
  const [salvando, setSalvando] = useState(false);
  const [resultado, setResultado] = useState<{ ok: number; falhas: number; naoTentadas: number; motivo: string; pendencias: string[] } | null>(null);
  // Etapa 7.56 (06/10/2026): um clique duplo em "Confirmar e aplicar" rodava o lote duas vezes (dois históricos por OP).
  const aplicando = useRef(false);

  const { plano, naoReconhecidas } = calcularPlanoImportacaoTecnicos(texto.split('\n'), irmaos, equipes, colaboradoresList);

  const confirmar = async () => {
    if (aplicando.current) return;
    aplicando.current = true;
    setSalvando(true);
    let ok = 0, falhas = 0, naoTentadas = 0, motivo = '';
    const pendencias: string[] = [];
    const agora = new Date().toISOString();
    for (const { alvo, resp } of plano) {
      let upd: OplUpdate = { modo_execucao: resp.modo };
      if (resp.modo === 'individual') {
        upd = { ...upd, responsavel_producao: resp.nome, tecnico_producao_id: resp.id,
                 tecnico_producao_2_nome: null, tecnico_producao_2_id: null, equipe_id: null, equipe_nome: null };
      } else if (resp.modo === 'dupla') {
        upd = { ...upd, responsavel_producao: resp.nome, tecnico_producao_id: resp.id,
                 tecnico_producao_2_nome: resp.nome2, tecnico_producao_2_id: resp.id2, equipe_id: null, equipe_nome: null };
      } else if (resp.modo === 'equipe') {
        upd = { ...upd, responsavel_producao: resp.equipe.head_line_nome, tecnico_producao_id: resp.equipe.head_line_id || null,
                 equipe_id: resp.equipe.id, equipe_nome: resp.equipe.nome, tecnico_producao_2_nome: null, tecnico_producao_2_id: null };
      }
      // Só inicia a produção (status + data) se ainda não tinha começado —
      // reatribuir uma OP já em produção não mexe no status nem reinicia o KPI.
      if (alvo.status_geral === 'Aguardando Inicio Producao') {
        upd.status_geral = 'Em Producao';
        upd.data_inicio_producao = agora;
      }
      // `upd` é montado campo a campo (só as colunas que mudaram)
      const { error } = await gravar(alvo, upd);   // OP mista: vai para a parte do setor (03/12/2026)
      // 7.56: o lote passava para as OPs seguintes depois de uma falha; agora para na primeira que não grava e diz até onde foi.
      if (error) { falhas++; motivo = `${alvo.opl}: ${error.message}`; naoTentadas = plano.length - ok - falhas; break; }
      ok++;
      const seed = [
        upd.tecnico_producao_id ? { tecnico_id: upd.tecnico_producao_id, tecnico_nome: upd.responsavel_producao } : null,
        upd.tecnico_producao_2_id ? { tecnico_id: upd.tecnico_producao_2_id, tecnico_nome: upd.tecnico_producao_2_nome } : null,
      ].filter(Boolean);
      if (seed.length > 0) {
        const { error: erroSeed } = await inserirResponsaveisSemRepetir(seed.map(r => ({
          tipo: 'op', referencia_id: alvo.id, papel: 'responsavel',
          tecnico_id: r!.tecnico_id, tecnico_nome: r!.tecnico_nome,
          adicionado_por: currentUser?.email, adicionado_por_nome: currentUser?.nome,
        })));
        if (erroSeed) pendencias.push(`${alvo.opl}: lista de responsáveis não gravada (${erroSeed.message})`);
      }
      const { error: erroLog } = await supabase.from('logs_movimentacao_opl').insert([{
        opl_id: alvo.id, numero_opl: alvo.opl, setor: 'Producao',
        evento: `Responsável definido via importação em lote — ${upd.responsavel_producao}${upd.equipe_nome ? ` (Equipe ${upd.equipe_nome})` : ''}${upd.tecnico_producao_2_nome ? ` + ${upd.tecnico_producao_2_nome}` : ''}.`,
        status_anterior: alvo.status_geral, status_novo: upd.status_geral || alvo.status_geral,
        usuario_nome: currentUser?.nome, data_hora: agora,
      }]);
      if (erroLog) pendencias.push(`${alvo.opl}: histórico não gravado (${erroLog.message})`);
    }
    aplicando.current = false;
    setSalvando(false);
    setResultado({ ok, falhas, naoTentadas, motivo, pendencias });
    onImportado();
  };

  return (
    <JanelaVn nome="Importar técnicos e equipes" tamanho="media" onFechar={onClose} titulo="Importar técnicos/equipes"
      sub={base === 'Seleção' ? `${irmaos.length} OP(s) selecionada(s)` : `Lote ${base} · ${irmaos.length} unidade(s)`}
      rodape={<>
        {texto.trim() && !resultado && (
          <Botao variante="primario" icone={mdiCheck} disabled={salvando || plano.length === 0} onClick={confirmar}>
            {salvando ? 'Aplicando...' : `Confirmar e aplicar (${plano.length})`}
          </Botao>
        )}
        <Botao onClick={onClose}>{resultado ? 'Fechar' : 'Cancelar'}</Botao>
      </>}>
        <div className="acn-pcp-campos">
          <div className="acn-ajuda">
            {irmaos.length} unidade(s) {base === 'Seleção' ? 'selecionada(s)' : 'neste lote'}. Cole do Excel (Ctrl+C na planilha, Ctrl+V aqui) — cada linha:
            <strong> Chassi (ou Placa) [tab] Responsável</strong>, ou <strong>Chassi [tab] Placa [tab] Responsável</strong>.
            Responsável pode ser um técnico, "Técnico A + Técnico B" (dupla) ou o nome de uma equipe cadastrada.
            O casamento é sempre pelo chassi/placa já vinculado à OP, nunca pela ordem das linhas.
          </div>

          <textarea className="acn-input acn-mono acn-prod-colar" rows={5}
            placeholder={'Ex:\n9BW1234567890\tJUNIOR\nABC1D23\tHead Line Tiago\n9BW...\tFELIPE + JONATAN'}
            value={texto} onChange={e => setTexto(e.target.value)} />

          {texto.trim() && !resultado && (
            <div className="acn-prod-previa-bloco">
              <div className="acn-forte">
                Prévia — {plano.length} serão aplicadas, {naoReconhecidas.length} sem correspondência.
              </div>
              {plano.length > 0 && (
                <div className="acn-rolagem acn-prod-previa">
                  <table className="acn-tabela acn-densa">
                    <thead>
                      <tr>
                        <th>OP destino</th>
                        <th>Responsável</th>
                        <th>Modo</th>
                      </tr>
                    </thead>
                    <tbody>
                      {plano.map(({ alvo, resp, respTexto }, i) => (
                        <tr key={i}>
                          <td className="acn-forte">{alvo.opl}</td>
                          <td>{respTexto}</td>
                          <td>
                            <Selo familia={resp.modo === 'equipe' ? 'marca' : 'info'} ponto={false}>
                              <Icone path={resp.modo === 'equipe' ? mdiTagOutline : resp.modo === 'dupla' ? mdiAccountMultipleOutline : mdiAccount} size={12} /> {resp.modo === 'equipe' ? 'Equipe' : resp.modo === 'dupla' ? 'Dupla' : 'Individual'}
                            </Selo>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              {naoReconhecidas.length > 0 && (
                <div className="acn-quadro tom-erro">
                  {naoReconhecidas.map((n, i) => <div key={i} className="acn-txt-erro acn-prod-ic"><Icone path={mdiAlertOutline} size={12} /> "{n.linha}" — {n.motivo}</div>)}
                </div>
              )}
            </div>
          )}

          {resultado && (
            <Faixa tom="ok">
              {resultado.ok} unidade(s) atualizada(s){resultado.falhas ? `, ${resultado.falhas} falha(s)` : ''}.
            </Faixa>
          )}
          {resultado && resultado.falhas > 0 && (
            <Faixa tom="erro">
              O lote parou na primeira OP que não gravou ({resultado.motivo}). {resultado.naoTentadas} OP(s) não foram tentadas e continuam como estavam.
            </Faixa>
          )}
          {resultado && resultado.pendencias?.length > 0 && (
            <Faixa tom="atencao">
              Atualizadas, mas com pendência: {resultado.pendencias.join(' · ')}. Use "Equipe" no menu da OP para conferir.
            </Faixa>
          )}
        </div>
    </JanelaVn>
  );
}
