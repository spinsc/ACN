import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
// Letras do sistema (IBM Plex) — arquivos vêm junto do app, sem depender de site externo
import '@fontsource/ibm-plex-sans/latin-400.css'
import '@fontsource/ibm-plex-sans/latin-500.css'
import '@fontsource/ibm-plex-sans/latin-600.css'
import '@fontsource/ibm-plex-sans/latin-700.css'
import '@fontsource/ibm-plex-sans/latin-ext-400.css'
import '@fontsource/ibm-plex-sans/latin-ext-600.css'
import '@fontsource/ibm-plex-mono/latin-400.css'
import '@fontsource/ibm-plex-mono/latin-500.css'
import './index.css'
import './design.css'
import './visual-novo.css'
import './visual-novo-campos.css'
import './responsivo.css'
import './soltar.css'
import App from './App.tsx'
import { iniciarTabelasResponsivas } from './TabelaCartoes'
import { FeedbackRaiz, mostrarAviso } from './Feedback'
import { iniciarEsqueletoDeCarregamento } from './EsqueletoDeCarregamento'
import { iniciarContrasteEscuro } from './ContrasteEscuro'
import { iniciarCamposNumericos } from './CamposNumericos'
import { iniciarProtecaoDeFundo } from './ProtecaoDeFundo'
import { iniciarAvisoDeVersaoNova } from './VersaoNova'
import { iniciarSoltarArquivos } from './SoltarArquivos'
import { iniciarJanelaFecharFora } from './JanelaFecharFora'
import { iniciarVoltaDoCursor } from './VoltaDoCursor'
import type { Livre } from './LivreTipos';

// Guard contra dupla execução no Safari 10 / iOS 10:
// O browser executa tanto o bundle moderno (type=module) quanto o legado (nomodule)
// por causa de um bug conhecido. O primeiro a rodar seta a flag e monta o app.
// O segundo encontra a flag setada e não monta de novo.
if (!(window as Livre).__ACN_LOADED__) {
  (window as Livre).__ACN_LOADED__ = true;
  iniciarTabelasResponsivas(); // só age em celular (toque); no computador não faz nada
  iniciarEsqueletoDeCarregamento(); // "Carregando…" solto vira o esqueleto do conteúdo (o resto do antigo TonsVisuais foi aposentado na 13a)
  iniciarContrasteEscuro(); // modo escuro: mede fundo e letra reais e corrige o que ficar ilegível
  iniciarCamposNumericos(); // rolar a rodinha não altera mais campos numéricos
  iniciarProtecaoDeFundo(); // arrastar o mouse (ex.: selecionar texto) para fora da janela não a fecha mais
  iniciarSoltarArquivos(); // arrastar arquivo para qualquer campo de anexo (o mesmo que escolher pelo seletor)
  iniciarJanelaFecharFora(); // clicar fora fecha toda janela; com algo por salvar, pergunta antes (depois da proteção do fundo)
  iniciarVoltaDoCursor(); // depois de uma pergunta do sistema, o cursor volta ao campo em que se digitava
  iniciarAvisoDeVersaoNova(); // aba aberta de antes de uma publicação: explica o erro de arquivo que sumiu e oferece atualizar
  // Todo alert() do sistema vira aviso no canto da tela (mesma mensagem, sem travar a tela)
  window.alert = (mensagem) => mostrarAviso(mensagem);
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
      <FeedbackRaiz />
    </StrictMode>,
  );
}
