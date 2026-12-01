// Tipos da tela do PCP (PLANO_TIPAGEM.md, leva 31, 01/12/2026). Só anotação: nada aqui muda o que o código faz.
import type { Opl } from './OpTipo';
/** objeto montado pela tela (sugestão de fabricação, linha de peça, pedido de ação): cada parte lê por nome as chaves que precisa, por isso chave aberta de propósito */
export interface Livre { [campo: string]: any } // any-ok: objeto montado em tempo de execução, lido por nome
/** um lote de OPs (/01, /02…) tratado como uma coisa só: o número base e as unidades */
export interface GrupoDeLote { base: string; irmaos: Opl[]; [campo: string]: any } // any-ok: o grupo leva também o que cada cartão acrescenta
