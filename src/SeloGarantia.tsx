// O selo GARANTIA ao lado do número da OP (pedido do Matheus em 11/12/2026: "sempre deixando claro para os setores que é uma garantia").
// Mora no LinkOpl (AcnTabShared.tsx), então aparece sozinho em toda fila que mostra a OP pelo número (Almoxarifado, PCP, Fiscal, Produção, Qualidade, CRM…).
// Vermelho porque é algo que a pessoa precisa ver (regra dos alertas, 27/10/2026): a OP não é venda, vai sem cobrança e a nota é de remessa em garantia.
// Arquivo à parte e só com a conta de FluxoEntrega.ts, de propósito: o LinkOpl está no pacote de abertura e não pode puxar a ficha de garantia para lá.
import { Selo } from './Interface';
import Icone from './Icone';
import { mdiShieldCheckOutline } from '@mdi/js';
import { ehOpDeGarantia } from './FluxoEntrega';

export function SeloGarantia({ op }: { op: unknown }) {
  if (!ehOpDeGarantia(op)) return null;
  return (
    <span className="acn-garantia-selo" data-teste="selo-garantia">
      <Selo familia="erro" ponto={false} title="OP de garantia: material enviado ao cliente sem cobrança. Não é venda: vai direto do frete ao Fiscal, que emite a nota de remessa em garantia.">
        <Icone path={mdiShieldCheckOutline} size={13} /> GARANTIA
      </Selo>
    </span>
  );
}
