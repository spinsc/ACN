// Relatórios (etapa 24 do visual novo, 27/12/2026): a lista dos relatórios, por assunto, e o escolhido ao lado. Cada um mora no arquivo do assunto dele.
import React, { useEffect, useRef, useState } from 'react';
import { mdiChevronDown, mdiChevronUp } from '@mdi/js';
import { useAbaNoEndereco } from './AbaNoEndereco';   // 26/11/2026 (Fase 5, parte 2): a visão tem endereço (#/<tela>/<visão>)
import Icone from './Icone';
import { TelaVn } from './VisualNovo';
import { RelDossieOp } from './OpDossie';
import { RelOpsOssEmServico, RelOplsAtrasadas, RelOplsFinalizadas, RelOplsGeral, RelOplsParadas, RelOplsPorSetor, RelProducao } from './RelatoriosDeOps';
import { RelAreaDemandas, RelCentroCusto, RelDemandasAvulsas, RelMarkupVendedor, RelRecebimentosEnvios } from './RelatoriosDeSetores';
import { CabecaDoRelatorio } from './RelatoriosPecas';
import { RelComissoes } from './RelatoriosComissoes';
import CustoMaoDeObraTela from './CustoMaoDeObraTela';
import DevolucoesPorVeiculoTela from './DevolucoesPorVeiculoTela';
import BomCertaDePrimeiraTela from './BomCertaDePrimeiraTela';   // PCP 3.5 (23/12/2026)
import CargaDoPcpTela from './CargaDoPcpTela';   // PCP 6.4 (23/12/2026)
import { temAbaDe } from './ViagemFluxo';
import { podeVerValores, ehAdminOuGerente } from './utils/permissoes';
import type { UsuarioLogado } from './UsuarioLogado';
import './visual-novo-relatorios.css';

export default function RelatoriosTab({ currentUser }: { currentUser: UsuarioLogado }) {
  // o relatório aberto tem endereço (#/relatorios/atrasadas); o Custo da mão de obra só abre para quem tem a aba RH e vê valores (a mesma regra da lista abaixo)
  const [aba, setAba] = useAbaNoEndereco({ tela: 'relatorios', permitida: a => a === 'markup' ? ehAdminOuGerente(currentUser) : a !== 'custohora' || (temAbaDe(currentUser, 'rh') && podeVerValores(currentUser)) });
  // por assunto; a lista e as condições de quem vê são as de antes
  const GRUPOS: { titulo: string; itens: { id: string; label: string }[] }[] = [
    { titulo: 'OPs', itens: [
      {id:'servico',    label:'Em Serviço'},
      {id:'opls',       label:'OPs Geral'},
      {id:'finalizadas',label:'Finalizadas'},
      {id:'porsetor',   label:'Por Setor'},
      {id:'atrasadas',  label:'Atrasadas'},
      {id:'paradas',    label:'Paradas'},
      {id:'dossie',     label:'Dossiê da OP'},
    ] },
    { titulo: 'Fábrica', itens: [
      {id:'producao',   label:'Produção'},
      {id:'cargapcp',   label:'Carga do PCP'},   // PCP 6.4 (23/12/2026): quantas OPs chegam ao PCP e saem dele por semana, por tipo (só contagem)
      {id:'bomcerta',   label:'BOM certa'},   // PCP 3.5 (23/12/2026): de cada 100 OPs liberadas, quantas não voltam ao PCP; por mês, veículo e item
      {id:'devolucoes', label:'Devoluções'},   // Onda 2 do Almoxarifado (15/12/2026): onde a OP volta ao PCP, por veículo e categoria
    ] },
    { titulo: 'Setores e entregas', itens: [
      {id:'area',       label:'Por Área'},
      {id:'avulsas',    label:'Dem. Avulsas'},
      {id:'recebenv',   label:'Receb./Envios'},
    ] },
    { titulo: 'Valores', itens: [
      {id:'centrocusto',label:'Centro Custo'},
      {id:'comissoes',  label:'Comissões'},
      ...(ehAdminOuGerente(currentUser) ? [{id:'markup', label:'Markup Vendedor'}] : []),   // onda 6e (25/12/2026): só quem vê todas as formações tem a conta inteira
      // Custo da mão de obra (pedido do diretor em 13/11/2026): lê salário e valor dos serviços do RH, então só aparece para quem tem a aba RH e pode ver valores.
      ...(temAbaDe(currentUser, 'rh') && podeVerValores(currentUser) ? [{id:'custohora', label:'Custo da mão de obra'}] : []),
    ] },
  ];
  const ABAS = GRUPOS.flatMap(g => g.itens);
  // tela estreita: a lista fica atrás de um botão com o nome do relatório aberto
  const [escolhendo, setEscolhendo] = useState(false);
  const lista = useRef<HTMLDivElement>(null);
  const painel = useRef<HTMLDivElement>(null);
  useEffect(() => { setEscolhendo(false); painel.current?.scrollTo?.({ top: 0 }); lista.current?.querySelector('button.on')?.scrollIntoView?.({ block: 'nearest' }); }, [aba]);

  return (
    <TelaVn className="acn-relv">
      <div className="acn-relv-corpo" data-escolhendo={escolhendo ? '' : undefined}>
      <nav className="acn-relv-lado">
        <button type="button" className="acn-relv-trocar" aria-expanded={escolhendo} onClick={() => setEscolhendo(e => !e)}>
          <span><small>Relatório</small> {ABAS.find(a => a.id === aba)?.label}</span><Icone path={escolhendo ? mdiChevronUp : mdiChevronDown} size={20} />
        </button>
        <div className="acn-chips acn-relv-lista" role="group" aria-label="Relatório" ref={lista}>
          {GRUPOS.map(g => (
            <React.Fragment key={g.titulo}>
              <h3>{g.titulo}</h3>
              {g.itens.map(a => <button key={a.id} type="button" className={aba === a.id ? 'on' : ''} aria-pressed={aba === a.id} onClick={() => { setEscolhendo(false); setAba(a.id); }}>{a.label}</button>)}
            </React.Fragment>
          ))}
        </div>
      </nav>
      <div className="acn-relv-painel acn-vn-painel" data-teste="relatorio" ref={painel}>
      {aba==='servico'     && <RelOpsOssEmServico />}
      {aba==='opls'        && <RelOplsGeral />}
      {aba==='finalizadas' && <RelOplsFinalizadas />}
      {aba==='porsetor'    && <RelOplsPorSetor />}
      {aba==='atrasadas'   && <RelOplsAtrasadas />}
      {aba==='paradas'     && <RelOplsParadas />}
      {aba==='recebenv'    && <RelRecebimentosEnvios />}
      {aba==='avulsas'     && <RelDemandasAvulsas />}
      {aba==='area'        && <RelAreaDemandas />}
      {aba==='producao'    && <RelProducao />}
      {aba==='centrocusto' && <RelCentroCusto />}
      {aba==='comissoes'   && <RelComissoes currentUser={currentUser} />}
      {aba==='markup'      && ehAdminOuGerente(currentUser) && <RelMarkupVendedor />}
      {aba==='dossie'      && <><CabecaDoRelatorio titulo="Dossiê da OP" /><RelDossieOp /></>}
      {aba==='devolucoes'  && <DevolucoesPorVeiculoTela />}
      {aba==='bomcerta'    && <BomCertaDePrimeiraTela />}
      {aba==='cargapcp'    && <CargaDoPcpTela />}
      {aba==='custohora'   && ABAS.some(a => a.id === 'custohora') && <CustoMaoDeObraTela />}
      </div>
      </div>
    </TelaVn>
  );
}
