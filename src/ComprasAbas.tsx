// Compras no visual novo (etapa 10, 25/12/2026): a escolha Lista ou Tabela das abas Fornecedores e Estoque comparado (guardada no endereço e neste navegador) e a moldura da aba Estoque comparado.
import React, { useRef, useState } from 'react';
import { TelaVn, VisaoVn } from './VisualNovo';
import { useFiltroNoEndereco } from './FiltroNoEndereco';
import { telaSobDemanda, TelaSobDemanda } from './CarregarTela';
import { ehVisaoDaAba, lembrarVisaoDaAba, VISOES_DAS_ABAS, visaoLembradaDaAba } from './ComprasLista';

const EstoqueComparadoTela = telaSobDemanda(() => import('./EstoqueComparadoTela'), m => m.EstoqueComparadoTela);   // a mesma do Almoxarifado

export function useVisaoDaAba(aba: 'fornecedores' | 'estoque'): [string, React.ReactNode] {
  const [ver, setVer] = useFiltroNoEndereco({ tela: 'compras', aba, chave: 'ver', padrao: useRef(visaoLembradaDaAba(aba)).current, validar: ehVisaoDaAba });
  const mudar = (v: string) => { lembrarVisaoDaAba(aba, v); setVer(v); };
  return [ver, <VisaoVn key="visao" ativo={ver} onChange={mudar} itens={VISOES_DAS_ABAS.map(v => ({ id: v.id, rotulo: v.rotulo }))} />];
}

export function AbaEstoqueComparado({ abas }: { abas: React.ReactNode }) {
  const [ver, troca] = useVisaoDaAba('estoque');
  const [escolhido, setEscolhido] = useState<string | null>(null);
  return (
    <TelaVn rola={ver === 'tabela'} className="acn-cpr" abas={abas}>
      <TelaSobDemanda><EstoqueComparadoTela tela="compras" troca={troca} lista={ver === 'lista' ? { escolhido, onEscolher: setEscolhido } : null} /></TelaSobDemanda>
    </TelaVn>
  );
}
