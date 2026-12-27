import { bancoVistoria as supabase } from './banco';
import { CABECA_DO_PDF, COR_DO_PDF } from './VisualNovoImpresso';
import { explicarErroDeEnvio } from './ErroDeArquivo';
import { enviarArquivoPrivado, urlDoArquivo } from './ArquivoPrivado';   // 26/11/2026 (Etapa 17, onda 5b): as assinaturas moram no bucket PRIVADO
import { confirmarRemocao } from './Feedback';
import React, { useState, useEffect, useRef } from 'react';
import { DemandaFooter } from './AcnTabShared';
import { logChange, useUnreadMap } from './AuditSystem';
import { hojeISO, diaISO, Faixa, Botao, BotaoTirarFoto, Chips } from './Interface';
import { confirmar } from './Feedback';
import { mdiImagePlusOutline, mdiPlus } from '@mdi/js';
import { useRegistroNoEndereco, lerPorCodigo } from './RegistroNoEndereco';   // 26/11/2026 (Fase 6 do plano de endereços): a ficha da vistoria aberta tem endereço próprio
import { ligarSaida } from './TerceirosVistoria';
import type { UsuarioLogado } from './UsuarioLogado';
// visual novo (etapa 13, 25/12/2026)
import { BarraVn, BuscaVn, TelaVn, VisaoVn } from './VisualNovo';
import { ListaDetalhe } from './VisualNovoLista';
import { JanelaVn } from './VisualNovoJanela';
import { podeDescartarJanela } from './JanelaFecharFora';
import { useFiltroNoEndereco } from './FiltroNoEndereco';
import { DetalheDaVistoria, JanelaDaVistoria, LinhaDaVistoria, TabelasDeVistorias, fmtDia, fmtDt } from './VistoriasVn';
import { FILTROS_DA_VISTORIA, ehFiltroDaVistoria, grupoNaLista, gruposDaLista, lembrarVisao, ordenarDaLista, passaNaBusca, passaNoFiltro, visaoLembrada, type Vistoria } from './VistoriasRegras';
import './visual-novo-pcp.css';
import './visual-novo-vistorias.css';

const TIPOS_SERVICO = [
  'Mecanica','Eletrica','Funilaria/Pintura','Lavagem','Plotagem','Servico Externo (Terceiro)','Pecas para Pintura','Outros'
];

// Corrigido em 05/10/2026 (Etapa 7.41): o padrão da hora de saída era calculado UMA vez, quando o arquivo
// carregava (ficava velho com o sistema aberto), e saía pelo toISOString, que é a hora de Londres: o campo
// mostrava 3h à frente. Agora é "agora" no relógio de quem está na tela, a cada novo envio.
const agoraLocal = () => {
  const d = new Date(); const dois = (n: unknown) => String(n).padStart(2, '0');
  return `${diaISO(d)}T${dois(d.getHours())}:${dois(d.getMinutes())}`;
};
// O responsável já nasce com o nome de quem está logado: antes o campo "voltava" para o nome ao ser apagado.
const formVazio = (usuario: UsuarioLogado) => ({
  tipo_servico: 'Mecanica', veiculo_placa: '', veiculo_modelo: '', km_saida: '',
  numero_documento: '', tipo_documento: 'OPL', solicitante: '',
  destino: '', responsavel_envio: usuario?.nome || '', data_saida: agoraLocal(),
  previsao_retorno: '', observacoes: '',
});

const AVISO_ASSINATURA = 'Há uma assinatura desenhada que ainda não foi salva (botão "Salvar" logo abaixo do quadro). Registrar mesmo assim, sem ela?';

type EventoDeDesenho = React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>;
function SignatureCanvas({ label, onSave, savedUrl, onRascunho }: { label?: string; onSave?: (url: string) => void; savedUrl?: string | null; onRascunho: (v: boolean) => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const [has, setHas] = useState(false);

  useEffect(() => {
    if (!ref.current) return;
    const ctx = ref.current.getContext('2d');
    ctx!.strokeStyle = '#1e293b'; ctx!.lineWidth = 2; ctx!.lineCap = 'round';
  }, []);
  // Avisa a tela quando há assinatura desenhada e ainda não salva: quem desenhava e ia direto para "Registrar"
  // perdia a assinatura sem aviso (no banco real: 1 de 7 saídas e 3 de 7 retornos têm assinatura).
  useEffect(() => { onRascunho?.(has && !savedUrl); }, [has, savedUrl]);
  useEffect(() => () => onRascunho?.(false), []);

  const getXY = (e: EventoDeDesenho) => {
    const r = ref.current!.getBoundingClientRect();
    // escala: no celular o canvas encolhe para caber na tela (no computador clientWidth = width, escala 1)
    const sx = ref.current!.width / (ref.current!.clientWidth || ref.current!.width), sy = ref.current!.height / (ref.current!.clientHeight || ref.current!.height);
    if ('touches' in e) return { x: (e.touches[0].clientX - r.left) * sx, y: (e.touches[0].clientY - r.top) * sy };
    return { x: (e.clientX - r.left) * sx, y: (e.clientY - r.top) * sy };
  };
  const start = (e: EventoDeDesenho) => { e.preventDefault(); drawing.current=true; const {x,y}=getXY(e); ref.current!.getContext('2d')!.beginPath(); ref.current!.getContext('2d')!.moveTo(x,y); };
  const move = (e: EventoDeDesenho) => { e.preventDefault(); if(!drawing.current)return; const{x,y}=getXY(e); const ctx=ref.current!.getContext('2d'); ctx!.lineTo(x,y); ctx!.stroke(); setHas(true); };
  const end = () => { drawing.current=false; };
  const clear = () => { ref.current!.getContext('2d')!.clearRect(0,0,ref.current!.width,ref.current!.height); setHas(false); };
  const save = () => { if(has) onSave!(ref.current!.toDataURL('image/png')); };

  if (savedUrl) {
    return (
      <div className="acn-vis-sig-salva">
        <div className="acn-ajuda">{label}</div>
        <img src={savedUrl} alt="assinatura" className="acn-vis-sig-img" />
      </div>
    );
  }

  return (
    <div className="acn-vis-sig">
      <div className="acn-forte acn-vis-sig-rotulo">{label}</div>
      <canvas ref={ref} width={280} height={90} className="acn-vis-canvas"
        onMouseDown={start} onMouseMove={move} onMouseUp={end} onMouseLeave={end}
        onTouchStart={start} onTouchMove={move} onTouchEnd={end} />
      <div className="acn-vis-sig-acoes">
        <Botao pequeno onClick={clear}>Limpar</Botao>
        <Botao pequeno variante="primario" data-acn-parte="" /* salva só a assinatura, nunca a janela */ onClick={save} disabled={!has}>Salvar</Botao>
      </div>
    </div>
  );
}

export default function VistoriasPatio({ currentUser }: { currentUser: UsuarioLogado }) {
  const [vistorias, setVistorias] = useState<Vistoria[]>([]);
  // começa "carregando": sem isso o primeiro desenho da tela dizia "Nenhuma vistoria registrada" antes de a leitura começar
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(() => formVazio(currentUser));
  const [fotos, setFotos] = useState<File[]>([]);
  const [sigEnvio, setSigEnvio] = useState<string | null>(null);
  const [sigRecebimento, setSigRecebimento] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [modalVer, setModalVer] = useState<Vistoria | null>(null);
  const [modalRetorno, setModalRetorno] = useState<Vistoria | null>(null);
  const [retornoForm, setRetornoForm] = useState({ km_retorno:'', obs_retorno:'', responsavel_recebimento:'' });
  const [sigRet, setSigRet] = useState<string | null>(null);
  const [retornando, setRetornando] = useState(false);
  // leitura da lista que falhou: sem isso a tela ficava em branco e parecia "nenhum veículo em campo"
  const [erroLista, setErroLista] = useState('');
  // assinatura desenhada e ainda não salva, por quadro (envio, recebimento no destino, retorno)
  const [rascunho, setRascunho] = useState<Record<string, boolean>>({ envio: false, receb: false, ret: false });
  const marcaRascunho = (qual: string) => (v: boolean) => setRascunho(r => r[qual] === v ? r : { ...r, [qual]: v });
  // trava de clique duplo (o estado só vale depois do próximo desenho da tela; a trava vale na hora)
  const salvandoRef = useRef(false);
  const retornandoRef = useRef(false);
  const fileRef = useRef<HTMLInputElement>(null);
  // 23/11/2026 (Serviços de terceiros, T5): a saída que está sendo registrada a partir de um serviço de terceiros (ids e números dos serviços); ao salvar, a saída é ligada a eles.
  const [terceiroLigado, setTerceiroLigado] = useState<{ ids: string[]; numeros: string } | null>(null);
  // visual novo (etapa 13): Lista (com a vistoria ao lado) ou Tabela, lembrada neste navegador; a situação vai ao endereço
  const [visao, setVisao] = useState(visaoLembrada);
  const [fichasFechadas, setFichasFechadas] = useState(0);   // fechar a ficha conta como visto: o detalhe atrás relê o realce
  const [escolhida, setEscolhida] = useState<string | null>(null);
  const [busca, setBusca] = useState('');
  const [filtro, setFiltro] = useFiltroNoEndereco({ tela: 'vistorias', chave: 'situacao', padrao: 'todas', validar: ehFiltroDaVistoria });
  const corpoDoForm = useRef<HTMLDivElement>(null), corpoDoRetorno = useRef<HTMLDivElement>(null);

  useEffect(() => { fetchAll(); }, []);
  // 26/11/2026 (plano de endereços e rotas, Fase 6): a ficha da vistoria (janela VER) tem endereço próprio, `#/vistorias/vistoria/<código>` (F5, Voltar, Avançar e link colado abrem a mesma ficha).
  // Decidido com o usuário: só a ficha; o formulário de saída e a janela de retorno (com km e assinatura digitados) seguem pelo recado de sempre. Lê a vistoria pelo código, sem esperar a lista.
  useRegistroNoEndereco({
    tela: 'vistorias', tipo: 'vistoria', rotulo: 'a vistoria de pátio',
    aberto: modalVer?.id ? String(modalVer.id) : null,
    ler: (chave) => lerPorCodigo(supabase.from('vistorias_patio').select('*').eq('id', chave).maybeSingle()),
    mostrar: (v) => setModalVer(v),
    fechar: () => setModalVer(null),
  });
  // 23/11/2026 (Serviços de terceiros, T5): o botão "Registrar a saída" da janela do serviço chega aqui com a saída já preenchida (prestador como destino, documento da OP e previsão de retorno)
  // em window.__acnDeepLink.vistoriaNova. Só abre o formulário e preenche: quem confere placa, responsável, fotos e assinaturas continua sendo quem registra. Não precisa da lista carregada.
  useEffect(() => {
    const pend = window.__acnDeepLink;
    if (!pend?.vistoriaNova) return;
    window.__acnDeepLink = null;
    const n = pend.vistoriaNova;
    setForm({
      ...formVazio(currentUser),
      tipo_servico: TIPOS_SERVICO.includes(n.tipo_servico) ? n.tipo_servico : 'Servico Externo (Terceiro)', destino: n.destino || '',
      tipo_documento: n.tipo_documento || 'Sem Documento', numero_documento: n.numero_documento || '', veiculo_modelo: n.veiculo_modelo || '',
      solicitante: n.solicitante || '', previsao_retorno: n.previsao_retorno || '', observacoes: n.observacoes || '',
    });
    setFotos([]); setSigEnvio(null); setSigRecebimento(null);
    setTerceiroLigado({ ids: n.terceiros_ids || [], numeros: n.terceiros_numeros || '' });
    setShowForm(true);
  }, []);

  const abrirRetorno = (v: Vistoria) => { setModalRetorno(v); setRetornoForm({ km_retorno: '', obs_retorno: '', responsavel_recebimento: currentUser?.nome || '' }); setSigRet(null); };
  // 26/10/2026: a Logística (aba "Aguardando Recebimento") lista as saídas que ainda não voltaram e o botão "Registrar retorno" de lá chega aqui com o id da saída em
  // window.__acnDeepLink (a aba monta depois do clique, então o recado fica no global e é lido quando a lista já carregou, como nas outras abas).
  useEffect(() => {
    const pend = window.__acnDeepLink;
    if (!pend?.vistoriaRetorno || !vistorias.length) return;
    (window).__acnDeepLink = null;
    const v = vistorias.find(x => String(x.id) === String(pend.vistoriaRetorno));
    if (v && v.status !== 'Retornou') abrirRetorno(v);
    else if (!v) alert('Não encontrei essa saída na lista da vistoria. Atualize a tela e tente de novo.');
  }, [vistorias]);

  const fetchAll = async () => {
    setLoading(true);
    const { data, error } = await supabase.from('vistorias_patio').select('*').order('data_saida',{ascending:false});
    // se a leitura falhar, fica a lista que já estava na tela (não troca por "vazia")
    if (error) setErroLista(error.message || 'erro desconhecido');
    else { setErroLista(''); setVistorias(data || []); }
    setLoading(false);
  };

  // Foto ou assinatura que não sobe NÃO é mais descartada em silêncio (Etapa 7.41, 05/10/2026): o envio
  // para e o motivo aparece, em vez de registrar a saída "sem foto" sem ninguém saber.
  const uploadFotos = async (files: Iterable<File>, prefix: unknown) => {
    const urls = []; const falhas = [];
    for (const f of files) {
      const ext = f.name.split('.').pop();
      const path = `vistorias/${prefix}_${Date.now()}_${Math.random().toString(36).slice(2)}.${ext}`;
      // bucket privado (plano do bucket privado, B2, 26/11/2026): o banco guarda "privado:<caminho>"
      const { valor, erro: error } = await enviarArquivoPrivado(path, f, f.type || undefined);
      if (!error && valor) {
        urls.push(valor);
      } else falhas.push(`${f.name} (${explicarErroDeEnvio(error, f)})`);
    }
    if (falhas.length) throw new Error((falhas.length === 1 ? 'a foto ' : 'as fotos ') + falhas.join(', '));
    return urls;
  };

  const uploadSig = async (dataUrl: string | null | undefined, name: unknown) => {
    if (!dataUrl) return null;
    try {
      const blob = await (await fetch(dataUrl)).blob();
      const path = `assinaturas/vistoria_${name}_${Date.now()}.png`;
      const { valor, erro } = await enviarArquivoPrivado(path, blob, 'image/png');
      if (erro) throw erro;
      return valor;
    } catch(e) { console.warn(e); throw new Error('a assinatura (' + explicarErroDeEnvio(e) + ')'); }
  };

  const salvar = async () => {
    if (salvandoRef.current) return;
    if (!form.veiculo_placa || !form.responsavel_envio) { alert('Preencha placa e responsavel!'); return; }
    // Pedido do usuário em 26/10/2026: tudo que sai da vistoria tem que voltar, e a Logística espera a volta pela previsão — saída sem previsão ficaria sem data para cobrar
    if (!form.previsao_retorno) { alert('Informe a previsão de retorno: tudo que sai da vistoria tem que voltar, e a Logística acompanha a volta por essa data.'); return; }
    salvandoRef.current = true;
    try {
      if ((rascunho.envio || rascunho.receb) && !(await confirmar(AVISO_ASSINATURA))) return;
      setUploading(true);
      let fotosUrls, sigEnvioUrl, sigRecebUrl;
      try {
        fotosUrls = await uploadFotos(fotos, 'saida');
        sigEnvioUrl = await uploadSig(sigEnvio, 'envio');
        sigRecebUrl = await uploadSig(sigRecebimento, 'recebimento_inicial');
      // any-ok: erro capturado no catch, sem forma fixa (lido por .message)
      } catch (e: any) { alert('Não foi possível enviar ' + e.message + '. A saída não foi registrada: tente de novo.'); return; }

      const novoRow = {
        ...form,
        // "" numa coluna de data o banco recusa (por isso o `|| null`); desde 26/10/2026 a previsão é obrigatória (conferida acima), então o null só protege
        // contra uma chamada que pule a tela. A hora digitada é a hora de quem está na tela, então
        // vira o instante certo (antes ia sem fuso e o banco lia como hora de Londres: 3h de diferença).
        previsao_retorno: form.previsao_retorno || null,
        data_saida: form.data_saida ? new Date(form.data_saida).toISOString() : new Date().toISOString(),
        fotos_saida: fotosUrls,
        assinatura_envio_url: sigEnvioUrl,
        assinatura_recebimento_url: sigRecebUrl,
        status: 'Saiu',
        criado_por: currentUser?.email,
        criado_por_nome: currentUser?.nome,
      };
      const { data: nova, error } = await supabase.from('vistorias_patio').insert([novoRow]).select('id').single();
      if (error) { alert('Erro ao salvar: ' + error.message); return; }
      if (nova?.id) logChange({ module: 'vistorias', entityType: 'vistorias_patio', entityId: nova.id, changeType: 'CREATE', newRow: novoRow, user: currentUser });
      // 23/11/2026 (Serviços de terceiros, T5): a saída nasceu de um serviço de terceiros, então fica ligada a ele. Se a ligação falhar a saída JÁ está registrada (nada é desfeito): a pessoa é avisada e liga depois, pelo serviço.
      if (nova?.id && terceiroLigado?.ids?.length) {
        const lig = await ligarSaida(terceiroLigado.ids, nova.id);
        if (!lig.ok) alert('A saída foi registrada, mas não foi possível ligá-la ao serviço de terceiros ' + terceiroLigado.numeros + ' (' + lig.erro + '). Abra o serviço em Serviços de terceiros e use "Ligar a uma saída que já existe".');
        setTerceiroLigado(null);
      }
      setForm(formVazio(currentUser)); setFotos([]); setSigEnvio(null); setSigRecebimento(null);
      setShowForm(false); fetchAll();
    } finally { salvandoRef.current = false; setUploading(false); }
  };

  // Antes: a resposta do banco não era conferida. Retorno recusado fechava a janela como se tivesse dado certo
  // e o histórico de auditoria registrava uma alteração que não aconteceu (Etapa 7.41, 05/10/2026).
  const registrarRetorno = async () => {
    if (retornandoRef.current) return;
    retornandoRef.current = true; setRetornando(true);
    try {
      const v = modalRetorno!;
      // o rótulo já dizia "Responsavel pelo Recebimento *", mas nada exigia
      if (!retornoForm.responsavel_recebimento.trim()) { alert('Preencha o responsavel pelo recebimento!'); return; }
      if (rascunho.ret && !(await confirmar(AVISO_ASSINATURA))) return;
      let sigRetUrl = null;
      try { sigRetUrl = await uploadSig(sigRet, 'retorno'); }
      // any-ok: erro capturado no catch, sem forma fixa (lido por .message)
      catch (e: any) { alert('Não foi possível enviar ' + e.message + '. O retorno não foi registrado: tente de novo.'); return; }
      const novoRow = {
        status: 'Retornou',
        km_retorno: retornoForm.km_retorno,
        obs_retorno: retornoForm.obs_retorno,
        responsavel_recebimento: retornoForm.responsavel_recebimento,
        data_retorno: new Date().toISOString(),
        assinatura_retorno_url: sigRetUrl,
      };
      const { data: gravadas, error } = await supabase.from('vistorias_patio').update(novoRow).eq('id', v.id).neq('status', 'Retornou').select('id');
      if (error) { alert('Não foi possível registrar o retorno: ' + error.message); return; }
      if (!gravadas?.length) { alert('Não foi possível registrar o retorno: outra pessoa já o registrou. Nada foi trocado.'); setModalRetorno(null); fetchAll(); return; }
      logChange({ module: 'vistorias', entityType: 'vistorias_patio', entityId: v.id, changeType: 'UPDATE',
        oldRow: v, newRow: { ...v, ...novoRow }, user: currentUser });
      setModalRetorno(null); setSigRet(null); setRetornoForm({km_retorno:'',obs_retorno:'',responsavel_recebimento:''}); fetchAll();
    } finally { retornandoRef.current = false; setRetornando(false); }
  };

  const carregarScript = (url: string) => new Promise<void>((res, rej) => {
    if (document.querySelector(`script[src="${url}"]`)) { res(); return; }
    const s = document.createElement('script'); s.src = url;
    s.onload = () => res(); s.onerror = rej;
    document.head.appendChild(s);
  });

  const gerarPDF = async (v: Vistoria) => {
    try {
      await carregarScript('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js');
      await carregarScript('https://cdnjs.cloudflare.com/ajax/libs/jspdf-autotable/3.8.2/jspdf.plugin.autotable.min.js');
    } catch(e) { alert('Erro ao carregar biblioteca PDF. Verifique sua conexao.'); return; }

    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const fmtD = (d: string | null) => d ? new Date(d).toLocaleString('pt-BR') : '—';
    const fmtData = fmtDia;

    // Cabecalho
    doc.setFillColor(...COR_DO_PDF.faixa);
    doc.rect(0, 0, 210, 20, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(13); doc.setFont('helvetica', 'bold');
    doc.text('VISTORIA DE PATIO — ACN SINAL VERDE', 14, 13);
    doc.setFontSize(8); doc.setFont('helvetica', 'normal');
    doc.text(`Emitido em: ${new Date().toLocaleString('pt-BR')}`, 14, 27);
    doc.setTextColor(0, 0, 0);

    // Dados principais
    doc.autoTable({
      startY: 32,
      head: [['DADOS DO VEICULO / SERVICO', '', '', '']],
      body: [
        ['Tipo de Servico', v.tipo_servico||'—', 'Placa', v.veiculo_placa||'—'],
        ['Modelo/Descricao', v.veiculo_modelo||'—', 'KM Saida', v.km_saida||'—'],
        [v.tipo_documento||'Documento', v.numero_documento||'—', 'Solicitante', v.solicitante||'—'],
        ['Destino / Oficina', v.destino||'—', 'Data/Hora Saida', fmtD(v.data_saida)],
        ['Resp. Envio', v.responsavel_envio||'—', 'Prev. Retorno', fmtData(v.previsao_retorno)],
        ['Observacoes', { content: v.observacoes||'—', colSpan: 3 }, '', ''],
      ],
      headStyles: { ...CABECA_DO_PDF, fontSize: 9 },
      bodyStyles: { fontSize: 9 },
      columnStyles: { 0: { fontStyle:'bold', cellWidth:38 }, 2: { fontStyle:'bold', cellWidth:38 } },
      theme: 'grid',
    });

    // Retorno (se houver)
    if (v.status === 'Retornou') {
      doc.autoTable({
        startY: doc.lastAutoTable.finalY + 4,
        head: [['RETORNO', '', '', '']],
        body: [
          ['Data Retorno', fmtD(v.data_retorno), 'KM Retorno', v.km_retorno||'—'],
          ['Resp. Recebimento', { content: v.responsavel_recebimento||'—', colSpan: 3 }, '', ''],
          ['Obs. Retorno', { content: v.obs_retorno||'—', colSpan: 3 }, '', ''],
        ],
        headStyles: { fillColor: [220, 240, 228], textColor: COR_DO_PDF.bom, fontSize: 9, fontStyle: 'bold' },
        bodyStyles: { fontSize: 9 },
        columnStyles: { 0: { fontStyle:'bold', cellWidth:38 }, 2: { fontStyle:'bold', cellWidth:38 } },
        theme: 'grid',
      });
    }

    // Assinaturas como imagem (se existirem)
    let y = doc.lastAutoTable.finalY + 6;
    doc.setFontSize(9); doc.setFont('helvetica', 'bold');
    doc.text('ASSINATURAS', 14, y); y += 4;
    doc.setFont('helvetica', 'normal');

    const addSig = async (url: string | null, label: unknown, x: number, yPos: string) => {
      doc.setFontSize(8); doc.text(label, x, yPos);
      if (url) {
        try {
          const endereco = await urlDoArquivo(url);   // assinatura privada: o endereço assinado é pedido na hora de montar o PDF
          if (!endereco) throw new Error('assinatura indisponível');
          const resp = await fetch(endereco);
          const blob = await resp.blob();
          const dataUrl = await new Promise(r => { const fr = new FileReader(); fr.onload=e=>r(e.target!.result); fr.readAsDataURL(blob); });
          doc.addImage(dataUrl, 'PNG', x, yPos+2, 80, 22);
        } catch { doc.text('(imagem indisponivel)', x, yPos+8); }
      } else {
        doc.setDrawColor(150); doc.rect(x, yPos+2, 80, 22);
        doc.setFontSize(7); doc.text('Sem assinatura', x+2, yPos+13);
      }
    };

    await addSig(v.assinatura_envio_url, 'Responsavel pelo Envio:', 14, y);
    await addSig(v.assinatura_recebimento_url, 'Responsavel pelo Recebimento:', 105, y);
    y += 28;
    if (v.assinatura_retorno_url) {
      await addSig(v.assinatura_retorno_url, 'Assinatura de Retorno:', 14, y);
      y += 28;
    }

    // Fotos de saida
    const fotos = Array.isArray(v.fotos_saida) ? v.fotos_saida : [];
    if (fotos.length > 0) {
      // Verifica espaco restante na pagina (A4 = 297mm)
      if (y > 230) { doc.addPage(); y = 14; }
      doc.setFontSize(9); doc.setFont('helvetica', 'bold');
      doc.setFillColor(...COR_DO_PDF.faixa); doc.rect(14, y, 182, 7, 'F');
      doc.setTextColor(255,255,255); doc.text('FOTOS DE SAIDA', 16, y+5);
      doc.setTextColor(0,0,0); doc.setFont('helvetica', 'normal');
      y += 10;

      const IMG_W = 58; const IMG_H = 42; const GAP = 4;
      let col = 0;
      for (const url of fotos) {
        try {
          const enderecoFoto = await urlDoArquivo(url);   // foto privada: o endereço assinado é pedido na hora de montar o PDF
          if (!enderecoFoto) continue;
          const resp = await fetch(enderecoFoto);
          const blob = await resp.blob();
          const ext = blob.type.includes('png') ? 'PNG' : 'JPEG';
          const dataUrl = await new Promise(r => {
            const fr = new FileReader(); fr.onload = e => r(e.target!.result); fr.readAsDataURL(blob);
          });
          const x = 14 + col * (IMG_W + GAP);
          if (y + IMG_H > 280) { doc.addPage(); y = 14; col = 0; }
          doc.addImage(dataUrl, ext, x, y, IMG_W, IMG_H);
          col++;
          if (col >= 3) { col = 0; y += IMG_H + GAP; }
        } catch { /* foto indisponivel, pula */ }
      }
      if (col > 0) y += IMG_H + GAP;
    }

    doc.save(`Vistoria_${v.veiculo_placa||'patio'}_${hojeISO()}.pdf`);
  };

  const { naoLidoSet: vistoriasNaoLidas } = useUnreadMap('vistorias_patio', vistorias.map(v => v.id), currentUser);

  const hoje = hojeISO();
  const procurando = !!busca.trim() || filtro === 'retornadas';
  const visiveis = vistorias.filter(v => passaNoFiltro(v, filtro, hoje) && passaNaBusca(v, busca));
  const acoes = { relendo: loading, aoVer: setModalVer, aoRetornar: abrirRetorno, aoGerarPDF: gerarPDF };
  const abrirForm = () => { setForm(formVazio(currentUser)); setFotos([]); setSigEnvio(null); setSigRecebimento(null); setShowForm(true); };
  const fecharForm = () => { setShowForm(false); setFotos([]); setTerceiroLigado(null); };
  // o que se vê no lugar das linhas. Leitura recusada nunca vale como "nenhuma vistoria": a faixa vermelha diz o motivo e a lista de antes fica.
  const vazio = loading && vistorias.length === 0 ? <div className="acn-empty">Carregando...</div>
    : erroLista && vistorias.length === 0 ? null
      : vistorias.length === 0 ? <div className="acn-empty">Nenhuma vistoria registrada ainda.</div>
        : visiveis.length === 0 ? <div className="acn-empty">Nenhuma vistoria com esta busca e este filtro.</div> : null;

  return (
    <>
      <TelaVn className="acn-vis" rola={visao === 'tabela'} barra={<>
        <div className="acn-pcp-topo" data-aberta={visao === 'lista' && escolhida ? '' : undefined}>
          <BarraVn direita={<>
            <VisaoVn ativo={visao} onChange={v => { lembrarVisao(v); setVisao(v === 'tabela' ? 'tabela' : 'lista'); }} itens={[{ id: 'lista', rotulo: 'Lista' }, { id: 'tabela', rotulo: 'Tabela' }]} />
            <Botao variante="primario" icone={mdiPlus} onClick={abrirForm}>Novo envio</Botao>
          </>}>
            <BuscaVn valor={busca} onChange={setBusca} dica="Placa, modelo, destino, solicitante…" aria-label="Buscar vistoria" />
            <Chips rotulo="Situação" ativo={filtro} onChange={setFiltro} itens={FILTROS_DA_VISTORIA.map(f => ({ ...f, contagem: vistorias.filter(v => passaNoFiltro(v, f.id, hoje)).length }))} />
          </BarraVn>
        </div>
        {erroLista && (
          <div className="acn-pcp-faixas">
            <Faixa tom="erro" acao={<Botao pequeno onClick={fetchAll}>Tentar de novo</Botao>}>
              Não foi possível ler as vistorias ({erroLista}). Isso não quer dizer que não haja veículos em campo.
            </Faixa>
          </div>
        )}
      </>}>
        {visao === 'lista' ? (
          <ListaDetalhe<Vistoria> itens={ordenarDaLista(visiveis)} chave={v => v.id} escolhido={escolhida} onEscolher={setEscolhida} rotulo="lista de vistorias"
            grupos={gruposDaLista(procurando)} grupoDe={v => grupoNaLista(v, hoje, procurando)} aviso={vazio ?? undefined}
            semEscolha="Escolha uma vistoria da lista para ver os dados, as fotos e registrar o retorno."
            linha={v => <LinhaDaVistoria v={v} naoLida={vistoriasNaoLidas.has(v.id)} />}
            // o registro de agora, mesmo que o filtro o esconda: a saída que acabou de voltar não pode continuar oferecendo o retorno
            detalhe={v => <DetalheDaVistoria key={fichasFechadas} v={vistorias.find(x => x.id === v.id) ?? v} currentUser={currentUser} {...acoes} />} />
        ) : (
          <>
            {vazio ?? <TabelasDeVistorias vistorias={visiveis} naoLidas={vistoriasNaoLidas} {...acoes} />}
            <DemandaFooter setor="Vistorias de Patio" />
          </>
        )}
      </TelaVn>

      {modalVer && <JanelaDaVistoria v={modalVer} onFechar={() => { setModalVer(null); setFichasFechadas(n => n + 1); }} currentUser={currentUser} aoGerarPDF={gerarPDF} />}

      {showForm && (
        <JanelaVn className="acn-vis-novo" tamanho="media" naoFechaFora /* era formulário na página: fotos e assinaturas não podem se perder num clique fora */
          titulo="Novo envio" sub="Saída de veículo ou de serviço da vistoria de pátio" onFechar={async () => { if (!uploading && await podeDescartarJanela(corpoDoForm.current)) fecharForm(); }}
          rodape={<>
            <Botao variante="primario" onClick={salvar} disabled={uploading}>{uploading ? 'Salvando...' : 'Registrar saída'}</Botao>
            <Botao onClick={fecharForm}>Cancelar</Botao>
          </>}>
          <div ref={corpoDoForm} className="acn-form-cheio acn-vis-form acn-vis-campos">
            {terceiroLigado && (
              <Faixa tom="info">Esta saída será ligada ao serviço de terceiros {terceiroLigado.numeros}: o retorno que você registrar aqui aparece lá sozinho. Confira os dados, informe a placa e o responsável.</Faixa>
            )}
            <div className="form-row">
              <div className="form-group">
                <label className="acn-label" htmlFor="vis-tipo">Tipo de serviço</label>
                <select id="vis-tipo" className="acn-input" value={form.tipo_servico} onChange={e=>setForm({...form,tipo_servico:e.target.value})}>
                  {TIPOS_SERVICO.map(t=><option key={t}>{t}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="acn-label" htmlFor="vis-placa">Placa *</label>
                <input id="vis-placa" className="acn-input" placeholder="ABC-1234" value={form.veiculo_placa} onChange={e=>setForm({...form,veiculo_placa:e.target.value.toUpperCase()})} />
              </div>
              <div className="form-group">
                <label className="acn-label" htmlFor="vis-modelo">Modelo/Descrição</label>
                <input id="vis-modelo" className="acn-input" value={form.veiculo_modelo} onChange={e=>setForm({...form,veiculo_modelo:e.target.value})} />
              </div>
              <div className="form-group">
                <label className="acn-label" htmlFor="vis-km">KM na saída</label>
                <input id="vis-km" type="number" className="acn-input" value={form.km_saida} onChange={e=>setForm({...form,km_saida:e.target.value})} />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="acn-label" htmlFor="vis-tipo-doc">Tipo de documento</label>
                <select id="vis-tipo-doc" className="acn-input" value={form.tipo_documento} onChange={e=>setForm({...form,tipo_documento:e.target.value})}>
                  <option>OPL</option>
                  <option>OPD</option>
                  <option>PV</option>
                  <option>Sem Documento</option>
                </select>
              </div>
              <div className="form-group">
                <label className="acn-label" htmlFor="vis-doc">Nº OPL / OPD / PV</label>
                <input id="vis-doc" className="acn-input" placeholder="Ex: 1230" value={form.numero_documento} onChange={e=>setForm({...form,numero_documento:e.target.value.toUpperCase()})} />
              </div>
              <div className="form-group acn-vis-dobro">
                <label className="acn-label" htmlFor="vis-solicitante">Solicitante do envio</label>
                <input id="vis-solicitante" className="acn-input" placeholder="Nome do solicitante..." value={form.solicitante} onChange={e=>setForm({...form,solicitante:e.target.value})} />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group acn-vis-dobro">
                <label className="acn-label" htmlFor="vis-destino">Destino / Oficina</label>
                <input id="vis-destino" className="acn-input" value={form.destino} onChange={e=>setForm({...form,destino:e.target.value})} />
              </div>
              <div className="form-group acn-vis-dobro">
                <label className="acn-label" htmlFor="vis-resp">Responsável pelo envio *</label>
                <input id="vis-resp" className="acn-input" value={form.responsavel_envio} onChange={e=>setForm({...form,responsavel_envio:e.target.value})} />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group acn-vis-data">
                <label className="acn-label" htmlFor="vis-saida">Data/Hora da saída</label>
                <input id="vis-saida" type="datetime-local" className="acn-input" value={form.data_saida} onChange={e=>setForm({...form,data_saida:e.target.value})} />
              </div>
              <div className="form-group acn-vis-data">
                <label className="acn-label" htmlFor="vis-previsao">Previsão de retorno *</label>
                <input id="vis-previsao" type="date" className="acn-input" value={form.previsao_retorno} onChange={e=>setForm({...form,previsao_retorno:e.target.value})} />
              </div>
            </div>
            <div>
              <label className="acn-label" htmlFor="vis-obs">Observações</label>
              <input id="vis-obs" className="acn-input" value={form.observacoes} onChange={e=>setForm({...form,observacoes:e.target.value})} />
            </div>

            {/* FOTOS */}
            <div>
              <div className="acn-label">Fotos de saída (máx. 6)</div>
              <div className="acn-vis-miniaturas">
                {fotos.map((f,i) => (
                  <div key={i} className="acn-vis-miniatura">
                    <img src={URL.createObjectURL(f)} alt="foto" className="acn-vis-mini" />
                    <BotaoTirarFoto onClick={async ()=>{ if (!await confirmarRemocao('esta foto')) return; setFotos(p=>p.filter((_,j)=>j!==i)); }} />
                  </div>
                ))}
                {fotos.length < 6 && (
                  <Botao className="acn-vis-add-foto" icone={mdiImagePlusOutline} onClick={()=>fileRef.current?.click()}>Foto</Botao>
                )}
                <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={e=>setFotos(p=>[...p,...Array.from(e.target.files||[])].slice(0,6))} />
              </div>
            </div>

            {/* ASSINATURAS */}
            <div className="acn-vis-sigs">
              <SignatureCanvas label="Assinatura — Responsável pelo envio" onSave={setSigEnvio} savedUrl={sigEnvio} onRascunho={marcaRascunho('envio')} />
              <SignatureCanvas label="Assinatura — Responsável pelo recebimento (destino)" onSave={setSigRecebimento} savedUrl={sigRecebimento} onRascunho={marcaRascunho('receb')} />
            </div>
          </div>
        </JanelaVn>
      )}

      {modalRetorno && (
        <JanelaVn className="acn-vis-retorno" tamanho="pequena" titulo={`Registrar retorno — ${modalRetorno.veiculo_placa || '—'}`} sub={`Saiu: ${fmtDt(modalRetorno.data_saida)} · Destino: ${modalRetorno.destino || '—'}`}
          onFechar={async () => { if (!retornando && await podeDescartarJanela(corpoDoRetorno.current)) setModalRetorno(null); }}
          rodape={<>
            <Botao variante="primario" onClick={registrarRetorno} disabled={retornando}>{retornando ? 'Registrando...' : 'Confirmar retorno'}</Botao>
            <Botao onClick={()=>setModalRetorno(null)}>Cancelar</Botao>
          </>}>
          <div ref={corpoDoRetorno} className="acn-form-cheio acn-vis-form acn-vis-campos">
            <div className="form-row">
              <div className="form-group">
                <label className="acn-label" htmlFor="vis-km-ret">KM no retorno</label>
                <input id="vis-km-ret" type="number" className="acn-input" value={retornoForm.km_retorno}
                  onChange={e=>setRetornoForm({...retornoForm,km_retorno:e.target.value})} />
              </div>
              <div className="form-group acn-vis-dobro">
                <label className="acn-label" htmlFor="vis-resp-ret">Responsável pelo recebimento *</label>
                <input id="vis-resp-ret" className="acn-input" value={retornoForm.responsavel_recebimento}
                  onChange={e=>setRetornoForm({...retornoForm,responsavel_recebimento:e.target.value})} />
              </div>
            </div>
            <div>
              <label className="acn-label" htmlFor="vis-obs-ret">Observações do retorno</label>
              <textarea id="vis-obs-ret" className="acn-input" rows={2}
                value={retornoForm.obs_retorno} onChange={e=>setRetornoForm({...retornoForm,obs_retorno:e.target.value})} />
            </div>
            <div className="acn-vis-sigs">
              <SignatureCanvas label="Assinatura de retorno" onSave={setSigRet} savedUrl={sigRet} onRascunho={marcaRascunho('ret')} />
            </div>
          </div>
        </JanelaVn>
      )}
    </>
  );
}
