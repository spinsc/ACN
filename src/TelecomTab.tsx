// ─────────────────────────────────────────────────────────────────────────────
// TelecomTab — a tela do setor Telecom
//
// 22/10/2026: antes era só a tela de demandas e análises técnicas dos setores (SetorDemandaTab). Passou a ter a aba de separação e envio e, depois, as Vendas (03/11/2026).
// 03/12/2026 (pedido do usuário): o Telecom separa e INSTALA todos os projetos de Rádio, então a tela foi refeita em seis abas, na ordem do trabalho:
//   • "Visão geral": onde está cada OP do Telecom, do PCP ao CQ (TelecomVisaoGeral.tsx; as etapas saem de TelecomEtapas.ts) e, logo abaixo, as análises e demandas do setor;
//   • "Vendas": o comercial enxuto do operador de vendas do setor privado, nos mesmos cards do CRM (VendasTelecomTab.tsx);
//   • "Separação e envio": a fila das OPs que o Telecom separa, serializa e embala, abrindo o frete para a Logística (AlmoxarifadoTab com setor="Telecom");
//   • "Instalação": a produção das OPs de Rádio em adaptação (ProducaoTab com setor="Telecom": iniciar com equipe e BOX, pausar, concluir e enviar ao CQ);
//   • "Campo": as viagens que levam OP do Telecom e as OPs de instalação externa sem viagem (TelecomCampoTela.tsx; a viagem se organiza na tela Viagens);
// 09/12/2026 (pedido do usuário): a aba "Análises e demandas" deixou de existir; o mesmo painel (SetorDemandaTab, sem mudar nada) passou para baixo da lista da Visão geral. O endereço antigo #/telecom/demandas abre a Visão geral.
// Quem é de quem vem de SeparacaoEnvio.ts (`estaNaFilaDe`, `instalaNoTelecom`). Uma leitura só, a cada minuto com a aba à vista, alimenta a Visão geral e os números das abas.
// 26/12/2026: aba "Locação" (LocacaoTela.tsx): contratos de aluguel de rádios, cada rádio pela série (PLANO_LOCACAO_RADIOS.md).
// 25/12/2026 (etapa 6 do visual novo): a tela inteira no visual novo. Só a aba Separação e envio (AlmoxarifadoTab, etapa 4) continua fora da moldura `acn-vn`, para não mudar antes da vez dela.
// ─────────────────────────────────────────────────────────────────────────────
import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { intervaloVisivel } from './IntervaloVisivel';
import { bancoGeral as supabase } from './banco';
import { AbasVn } from './VisualNovo';
import SetorDemandaTab from './SetorDemandaTab';
import AlmoxarifadoTab from './AlmoxarifadoTab';
import VendasTelecomTab from './VendasTelecomTab';
import ProducaoTab from './ProducaoTab';
import TelecomVisaoGeral from './TelecomVisaoGeral';
import TelecomCampoTela from './TelecomCampoTela';
import LocacaoTela from './LocacaoTela';
import { useAbaNoEndereco } from './AbaNoEndereco';
import { SETOR_TELECOM } from './SeparacaoEnvio';
import { agruparPorEtapa, STATUS_DO_TELECOM, type OpDoTelecom } from './TelecomEtapas';
import type { UsuarioLogado } from './UsuarioLogado';

// Só as colunas que a regra e a Visão geral leem: a lista roda a cada minuto e não precisa da OP inteira
const COLUNAS = 'id,opl,cliente_nome,modelo,data_prevista_entrega,status_geral,tipo_projeto,fluxo_entrega,itens_vendidos,envio_partes,partes_adaptacao,veiculo_id,data_chegada_pcp';
type OpLida = OpDoTelecom & { id: string; opl?: string | null; cliente_nome?: string | null; modelo?: string | null; data_prevista_entrega?: string | null };

export default function TelecomTab({ currentUser }: { currentUser: UsuarioLogado }) {
  // 26/11/2026 (Fase 4 do plano de endereços): a aba tem endereço (#/telecom/vendas). Desde 03/12/2026 a padrão é a Visão geral.
  const [aba, setAba] = useAbaNoEndereco({ tela: 'telecom' });
  const [ops, setOps] = useState<OpLida[]>([]);
  const [erro, setErro] = useState('');
  const [carregando, setCarregando] = useState(true);
  const vivo = useRef(true);

  // As OPs do Telecom são as de tipo Rádio e as que têm alguma linha vendida marcada para o Telecom: duas leituras pequenas, juntadas pelo id (leitura que falha avisa, nunca vira "nenhuma OP")
  const ler = useCallback(async () => {
    const [radio, marcadas] = await Promise.all([
      supabase.from('oples').select(COLUNAS).in('status_geral', STATUS_DO_TELECOM).eq('tipo_projeto', 'Radio'),
      supabase.from('oples').select(COLUNAS).in('status_geral', STATUS_DO_TELECOM).contains('itens_vendidos', JSON.stringify([{ setor: SETOR_TELECOM }])),   // coluna jsonb: o filtro vai como texto JSON (uma lista de objetos viraria literal de array do Postgres e o banco recusa)
    ]);
    if (!vivo.current) return;
    const falha = radio.error || marcadas.error;
    if (falha) { setErro(falha.message); setCarregando(false); return; }
    const porId = new Map<string, OpLida>();
    for (const o of [...(radio.data || []), ...(marcadas.data || [])] as unknown as OpLida[]) porId.set(String(o.id), o);
    setOps([...porId.values()]);
    setErro('');
    setCarregando(false);
  }, []);

  useEffect(() => {
    vivo.current = true;
    ler();
    const t = intervaloVisivel(ler, 60000);
    return () => { vivo.current = false; clearInterval(t); };
  }, [ler]);

  const { contagem } = useMemo(() => agruparPorEtapa(ops), [ops]);
  // os números das abas: nada de "0" quando a leitura falhou e ainda não há dado
  const sabe = !erro || ops.length > 0;
  const paraSeparar = contagem.separar + contagem.embalar;
  const paraInstalar = contagem.instalar + contagem.instalando + contagem.retrabalho;

  const antiga = aba === 'separacao';
  const rola = aba === 'visao';   // página comum; as outras abas ocupam a altura da janela e rolam por dentro
  return (
    <div className={'acn-vn-tela acn-tel' + (rola ? ' acn-vn-rola' : '') + (antiga ? '' : ' acn-vn')} data-aba={aba}>
      <div className={antiga ? 'acn-vn' : undefined}>
      <AbasVn className="acn-set-abas" ativa={aba} onChange={setAba}
        itens={[
          { id: 'visao', rotulo: 'Visão geral', titulo: 'Onde está cada OP do Telecom, do PCP à instalação concluída' },
          { id: 'vendas', rotulo: 'Vendas', titulo: 'Contatos e propostas para o setor privado (shoppings, condomínios, empresas): os mesmos cards do CRM' },
          { id: 'separacao', rotulo: 'Separação e envio', contagem: sabe ? paraSeparar : undefined, titulo: 'OPs de rádio: o Telecom separa, põe o serial, embala e abre o frete' },
          { id: 'instalacao', rotulo: 'Instalação', contagem: sabe ? paraInstalar : undefined, titulo: 'OPs de rádio em adaptação: o Telecom instala (iniciar, pausar e concluir)' },
          { id: 'campo', rotulo: 'Campo', titulo: 'Atendimentos e instalações fora da fábrica: as viagens que levam OP do Telecom (organizadas na tela Viagens)' },
          { id: 'locacao', rotulo: 'Locação', titulo: 'Rádios alugados: contratos, o número de série de cada um e quem está com ele' },
        ]} />
      </div>
      <div className="acn-vn-conteudo">
      {aba === 'visao'
        ? <>
            <TelecomVisaoGeral ops={ops} erro={erro} carregando={carregando} aoIrParaAba={setAba} aoAtualizar={ler} />
            <h3 className="acn-tel-titulo-demandas">Análises e demandas</h3>
            <SetorDemandaTab currentUser={currentUser} setor="Telecom" cor="#0891b2" />
          </>
        : aba === 'vendas'
          ? <VendasTelecomTab currentUser={currentUser} />
          : aba === 'separacao'
            ? <AlmoxarifadoTab currentUser={currentUser} setor={SETOR_TELECOM} />
            : aba === 'instalacao'
              ? <ProducaoTab currentUser={currentUser} setor={SETOR_TELECOM} />
              : aba === 'campo'
                ? <TelecomCampoTela ops={ops} />
                : aba === 'locacao'
                  ? <LocacaoTela />
                  : null}
      </div>
    </div>
  );
}
