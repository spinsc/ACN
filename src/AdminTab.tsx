import { mdiAccountMultipleOutline, mdiBellOutline, mdiBullhornOutline, mdiCalendarOutline, mdiCarOutline, mdiCellphoneNfc, mdiChartLine, mdiCheckCircleOutline, mdiClipboardCheckOutline, mdiClipboardTextOutline, mdiDatabaseOutline, mdiDeleteRestore, mdiDomain, mdiEmailOutline, mdiFileDocumentOutline, mdiPuzzleOutline, mdiShieldKeyOutline, mdiStorefrontOutline, mdiTagOutline, mdiTextBoxSearchOutline, mdiTrafficLight, mdiTrendingUp, mdiTruckOutline } from '@mdi/js';
import { Abas } from './Interface';
import type { UsuarioLogado } from './UsuarioLogado';
import { CentrosCustoManager } from './CentroCustoFicha';
import PainelFeriados from './FeriadosAdmin';
import { PainelFipeSync } from './Veiculos';
import { PainelFichasVeiculos } from './VeiculoCadastro';
import ConfigEstruturaTela from './ConfigEstruturaTela';
import FluxoConfigTela from './FluxoConfigTela';
// 12e83 (26/11/2026): os painéis Config. Email, Config. Cotações, Faixas de Markup e Config. NFC moram em AdminPaineisConfig.tsx, já no padrão do design system
import { PainelEmailCfg, PainelCotacoesCfg, PainelMarkupCfg, PainelNfcCfg, PainelFreteCobradoCfg } from './AdminPaineisConfig';
// 12e84 (26/11/2026): o painel Logs do Sistema (log de movimentações das OPs) mora em AdminPainelLogs.tsx, já no padrão do design system
import { PainelLogs } from './AdminPainelLogs';
// 12e85 (26/11/2026): o painel Checklist CQ (itens que a Qualidade confere em cada veículo) mora em AdminPainelChecklist.tsx, já no padrão do design system
import { PainelChecklist } from './AdminPainelChecklist';
// 12e86 (26/11/2026): o painel Metas KPI (as metas de lead time por setor e o realizado) mora em AdminPainelKPI.tsx, no padrão do design system, com a 7.x de achados no cabeçalho dele.
import { PainelKPI } from './AdminPainelKPI';
// 12e87 (26/11/2026): o painel Lixeira (24h) mora em AdminPainelLixeira.tsx, no padrão do design system, com a 7.x de achados no cabeçalho dele.
import { PainelLixeira } from './AdminPainelLixeira';
// 12e88 (26/11/2026): o painel Responsáveis por perfil (quem recebe as Menções de um perfil sem tê-lo) mora em AdminPainelNotificacoes.tsx, no padrão do design system, com a 7.x de achados no cabeçalho dele.
import { PainelNotificacoes } from './AdminPainelNotificacoes';
// 12e89 (27/11/2026): o painel Departamentos (Compras) (o gestor que aprova os pedidos de cada departamento) mora em AdminPainelDepartamentos.tsx, no padrão do design system, com a 7.x de achados no cabeçalho dele.
import { PainelDepartamentosCompras } from './AdminPainelDepartamentos';
// 12e90 (27/11/2026): o painel Dados / Limpeza (ver, deletar e limpar registros, sempre com a cópia na Lixeira) mora em AdminPainelDados.tsx, no padrão do design system, com a 7.x de achados no cabeçalho dele.
import { PainelDados } from './AdminPainelDados';
// 12e91 (27/11/2026): o painel Perfis de Acesso (o modelo de telas e permissões de cada perfil) mora em AdminPainelPerfis.tsx, no padrão do design system, com a 7.x de achados no cabeçalho dele.
import { PainelPerfis } from './AdminPainelPerfis';
// 12e92 (27/11/2026): o painel Avisos (os avisos do sistema que aparecem no 📌 de todo mundo) mora em AdminPainelAvisos.tsx, no padrão do design system, com a 7.x de achados no cabeçalho dele.
import { PainelAvisos } from './AdminPainelAvisos';
// 12e93 (27/11/2026): o painel Plataformas (as plataformas de licitação, com o desconto e a retenção da Formação de Preços) mora em AdminPainelPlataformas.tsx, no padrão do design system, com a 7.x de achados no cabeçalho dele.
import { PainelPlataformas } from './AdminPainelPlataformas';
// 12e94 (27/11/2026): os painéis das alçadas de aprovação (compras e fretes) saíram para um arquivo próprio, no padrão do design system.
import { PainelAlcadasAprovacao, PainelAlcadasAprovacaoFretes } from './AdminPainelAlcadas';
// 12e95 (30/11/2026): o painel Contratos Padrão (os modelos de contrato para terceiros, com o arquivo de cada um) mora em AdminPainelContratos.tsx, no padrão do design system, com a 7.x de achados no cabeçalho dele.
import { PainelContratosPadrao } from './AdminPainelContratos';
// 12e96 (30/11/2026): o painel Usuários (quem entra no sistema, com que perfil, telas e permissões extras; Ver como, matriz e histórico) mora em AdminPainelUsuarios.tsx, no padrão do design system, com a 7.x de achados no cabeçalho dele.
import { PainelUsuarios } from './AdminPainelUsuarios';
import { useAbaNoEndereco } from './AbaNoEndereco';


const PERFIS = [
  'Admin','Gerente','Gerente Comercial','Gerente administrativo','Gerente Produção','Gerente de Licitações','Comercial',
  'Engenharia','PCP','Produção','Chicote','Serralheria',
  'Laboratório','Compras','Almoxarifado','CQ',
  'Logística','Vistorias','Fiscal','SAC','CRM',
  'Licitações','RH','Marketing','Visualizador',
];

// ---- PERMISSÕES PADRÃO POR PERFIL ----
const PERFIS_PADRAO_ABAS: Record<string, string[]> = {
  'Admin':             ['dashboard','comercial','engenharia','ajustes','pcp','serralheria','chicotes','laboratorio','compras','almoxarifado','producao','qualidade','logistica','vistorias','fiscal','marketing','sac','telecom','crm','licitacoes','rh','relatorios','admin','viagens'],
  'Gerente':           ['dashboard','comercial','engenharia','ajustes','pcp','serralheria','chicotes','laboratorio','compras','almoxarifado','producao','qualidade','logistica','vistorias','fiscal','marketing','sac','telecom','crm','licitacoes','rh','relatorios','admin','viagens'],
  'Gerente Comercial': ['dashboard','comercial','crm','licitacoes','relatorios','rh','cotacoes','formacao_precos','cadastro_itens','cadastro_produtos','viagens'],
  'Comercial':         ['dashboard','comercial','crm','licitacoes','cotacoes','formacao_precos','cadastro_itens','cadastro_produtos','logistica','sac','ajustes','viagens'],
  'Engenharia':        ['dashboard','engenharia','ajustes','compras','almoxarifado'],
  'PCP':               ['dashboard','pcp','comercial','engenharia'],
  'Produção':          ['dashboard','producao','pcp'],
  'Chicote':           ['dashboard','chicotes','compras'],
  'Serralheria':       ['dashboard','serralheria','compras'],
  'Laboratório':       ['dashboard','laboratorio'],
  'Compras':           ['dashboard','compras','almoxarifado'],
  'Almoxarifado':      ['dashboard','almoxarifado','compras'],
  'CQ':                ['dashboard','qualidade'],
  'Logística':         ['dashboard','logistica','vistorias'],
  'Vistorias':         ['dashboard','vistorias'],
  'Fiscal':            ['dashboard','fiscal','comercial'],
  'SAC':               ['dashboard','sac','comercial'],
  'CRM':               ['dashboard','crm','comercial'],
  'Licitações':        ['dashboard','licitacoes','crm','comercial','cotacoes','formacao_precos','cadastro_itens','cadastro_produtos','logistica','sac','ajustes','viagens'],
  'RH':                ['dashboard','rh'],
  'Marketing':         ['dashboard','marketing','sac'],
  'Visualizador':      ['dashboard'],
};

const PERFIS_PADRAO_RH: Record<string, boolean> = {
  'Admin': true, 'Gerente': true, 'Gerente Comercial': true, 'RH': true,
};

// ---- ADMINTAB PRINCIPAL ----
// 12e97 (30/11/2026): a fileira de abas é a `Abas` do guia (papel de aba, aba marcada para o leitor de tela), com o ícone do guia no lugar do emoji do rótulo e quebrando linha
// (são 23 abas: rolar para o lado esconderia a maioria). O id de cada aba é o do endereço (#/admin/<id>): não renomear sem apelido em Rotas.ts.
const ABAS_ADMIN = [
  { id: 'usuarios', rotulo: 'Usuários', icone: mdiAccountMultipleOutline },
  { id: 'perfis', rotulo: 'Perfis de Acesso', icone: mdiShieldKeyOutline },
  { id: 'plataformas', rotulo: 'Plataformas', icone: mdiStorefrontOutline },
  { id: 'centros_custo', rotulo: 'Centros de Custo', icone: mdiTagOutline },
  { id: 'alcadas_aprovacao', rotulo: 'Alçadas de Aprovação', icone: mdiCheckCircleOutline },
  { id: 'alcadas_aprovacao_fretes', rotulo: 'Alçadas de Fretes', icone: mdiTruckOutline },
  { id: 'departamentos_compras', rotulo: 'Departamentos (Compras)', icone: mdiDomain },
  { id: 'contratos_padrao', rotulo: 'Contratos Padrão', icone: mdiFileDocumentOutline },
  { id: 'email_cfg', rotulo: 'Config. Email', icone: mdiEmailOutline },
  { id: 'cotacoes_cfg', rotulo: 'Config. Cotações', icone: mdiClipboardTextOutline },
  { id: 'markup_cfg', rotulo: 'Faixas de Markup', icone: mdiTrendingUp },
  { id: 'nfc_cfg', rotulo: 'Config. NFC', icone: mdiCellphoneNfc },
  { id: 'notificacoes', rotulo: 'Responsáveis por perfil', icone: mdiBellOutline },
  { id: 'feriados', rotulo: 'Feriados', icone: mdiCalendarOutline },
  { id: 'veiculos', rotulo: 'Veículos', icone: mdiCarOutline },
  { id: 'estruturas', rotulo: 'Estruturas', icone: mdiPuzzleOutline },
  { id: 'fluxo_cfg', rotulo: 'Venda × Veículo', icone: mdiTrafficLight },
  { id: 'checklist', rotulo: 'Checklist CQ', icone: mdiClipboardCheckOutline },
  { id: 'kpis', rotulo: 'Metas KPI', icone: mdiChartLine },
  { id: 'avisos', rotulo: 'Avisos', icone: mdiBullhornOutline },
  { id: 'logs', rotulo: 'Logs do Sistema', icone: mdiTextBoxSearchOutline },
  { id: 'dados', rotulo: 'Dados / Limpeza', icone: mdiDatabaseOutline },
  { id: 'lixeira', rotulo: 'Lixeira (24h)', icone: mdiDeleteRestore },
];

// o usuário que está no navegador, lido uma vez por desenho e sem derrubar a tela se o texto guardado estiver ilegível (antes: cinco `JSON.parse` soltos, um por uso)
const usuarioLogado = (): UsuarioLogado => { try { return JSON.parse(localStorage.getItem('user') || '{}') || {}; } catch { return {} as UsuarioLogado; } };   // sem usuário legível: objeto vazio, como era com o `|| '{}'

export default function AdminTab() {
  // 26/11/2026 (Fase 4 do plano de endereços, com o OK do usuário para só esta linha, sem migrar a tela): a aba tem endereço (#/admin/perfis…); Usuários é a padrão
  const [abaAtiva, setAbaAtiva] = useAbaNoEndereco({ tela: 'admin' });
  const currentUser = usuarioLogado();

  return (
    <div>
      <div className="sec-card acn-adm-casca">
        <div className="sec-body">
          <Abas className="acn-adm-abas" itens={ABAS_ADMIN} ativa={abaAtiva} onChange={setAbaAtiva} />
        </div>
      </div>

      {abaAtiva === 'usuarios'     && <PainelUsuarios padroes={{ abas: PERFIS_PADRAO_ABAS, rh: PERFIS_PADRAO_RH, fixos: PERFIS }} />}
      {abaAtiva === 'perfis'       && <PainelPerfis padroes={{ abas: PERFIS_PADRAO_ABAS, rh: PERFIS_PADRAO_RH, fixos: PERFIS }} />}
      {abaAtiva === 'plataformas'  && <PainelPlataformas />}
      {/* o usuário vai junto para o histórico de alterações e o autor das despesas lançadas aqui (Etapa 15a, 05/10/2026) */}
      {abaAtiva === 'centros_custo' && <CentrosCustoManager currentUser={currentUser} />}
      {abaAtiva === 'alcadas_aprovacao' && <PainelAlcadasAprovacao perfis={PERFIS} />}
      {abaAtiva === 'alcadas_aprovacao_fretes' && <PainelAlcadasAprovacaoFretes perfis={PERFIS} />}
      {abaAtiva === 'departamentos_compras' && <PainelDepartamentosCompras />}
      {abaAtiva === 'contratos_padrao' && <PainelContratosPadrao />}
      {abaAtiva === 'email_cfg' && <PainelEmailCfg />}
      {abaAtiva === 'cotacoes_cfg' && <PainelCotacoesCfg />}
      {abaAtiva === 'markup_cfg' && <><PainelMarkupCfg /><PainelFreteCobradoCfg /></>}
      {abaAtiva === 'nfc_cfg'      && <PainelNfcCfg />}
      {abaAtiva === 'notificacoes' && <PainelNotificacoes perfis={PERFIS} />}
      {abaAtiva === 'feriados'     && <PainelFeriados />}
      {/* o usuário que entrou (lido acima) vai junto, como nos Centros de Custo */}
      {abaAtiva === 'veiculos'     && (
        <>
          <PainelFipeSync currentUser={currentUser} />
          <PainelFichasVeiculos currentUser={currentUser} />
        </>
      )}
      {abaAtiva === 'estruturas'   && <ConfigEstruturaTela currentUser={currentUser} />}
      {abaAtiva === 'fluxo_cfg'    && <FluxoConfigTela currentUser={currentUser} />}
      {abaAtiva === 'checklist'    && <PainelChecklist />}
      {abaAtiva === 'kpis'         && <PainelKPI />}
      {abaAtiva === 'avisos'       && <PainelAvisos />}
      {abaAtiva === 'logs'         && <PainelLogs />}
      {abaAtiva === 'dados'        && <PainelDados />}
      {abaAtiva === 'lixeira'      && <PainelLixeira />}
    </div>
  );
}
