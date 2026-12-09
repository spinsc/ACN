// Soltar arquivo em qualquer campo de anexo (09/12/2026), no navegador, com TODA gravação bloqueada.
// BASE=http://localhost:5173/ACN/ NODE_PATH=<node_modules com puppeteer-core> node ferramentas/teste_enderecos/teste_soltar_arquivos.cjs
// Parte 1: blocos inventados dentro da página real (as regras do ouvinte, sem depender de uma tela). Parte 2: o formulário real de compromisso do Calendário.
const { abrir, espera, esperarSistema, BASE } = require('./lib_enderecos.cjs');

let ok = 0, falhas = 0;
const confere = (nome, cond, extra) => { if (cond) { ok++; console.log('  ok', nome); } else { falhas++; console.log('  FALHA', nome, extra === undefined ? '' : '→ ' + extra); } };

const hoje = (() => { const d = new Date(), p = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; })();
const simular = (url) => {
  if (/\/rpc\/calendario_eventos(\?|$)/.test(url)) return { body: [] };
  if (/\/rest\/v1\/agenda_compromissos\?/.test(url)) return { body: [] };
  return null;
};

// monta, dentro da página, os blocos de teste (cada um com um campo de anexo diferente) e devolve funções de soltar
const PREPARO = () => {
  const BLOCOS = [
    ['b-um', '<span id="b-um-alvo">um campo</span><input id="i-um" type="file" multiple hidden>'],
    ['b-dois', '<span id="b-dois-alvo">dois campos</span><input id="i-img" type="file" accept="image/*" multiple><input id="i-doc" type="file" accept=".pdf" multiple>'],
    ['b-vazio', '<span id="b-vazio-alvo">sem campo</span>'],
    ['b-ocupado', '<span id="b-ocupado-alvo">ocupado</span><input id="i-ocupado" type="file" disabled>'],
    ['b-proprio', '<span id="b-proprio-alvo">já trata</span><input id="i-proprio" type="file">'],
    ['b-unico', '<span id="b-unico-alvo">um arquivo só</span><input id="i-unico" type="file" accept=".pdf">'],
    ['b-pular', '<span id="b-pular-alvo">pular</span><input id="i-pular" type="file" data-soltar="pular">'],
    ['b-geral', '<span id="b-geral-alvo">geral e imagens</span><input id="i-g-img" type="file" accept="image/*"><input id="i-g-qq" type="file">'],
  ];
  const raiz = document.createElement('div');
  raiz.id = 'zz-soltar';
  document.body.appendChild(raiz);
  raiz.style.cssText = 'position:fixed;top:0;left:0;width:0;height:0';
  let topo = 50;
  for (const [id, html] of BLOCOS) {
    const b = document.createElement('div');
    b.id = id; b.className = 'zz-bloco'; b.style.cssText = 'position:fixed;left:60px;width:600px;background:#fff;border:1px solid #ccc;padding:14px;z-index:99999;top:' + topo + 'px';
    topo += 62; b.innerHTML = html; document.body.appendChild(b);
  }
  // a janela (fundo escuro) sem campo; o campo mais perto dela está FORA dela e não pode ser emprestado
  // a janela (fundo escuro) sem campo, DENTRO de uma tela que tem um campo de anexo: o campo de trás não pode ser emprestado à janela
  const pai = document.createElement('div');
  pai.id = 'b-pai'; pai.className = 'zz-bloco'; pai.style.cssText = 'position:fixed;left:700px;top:50px;width:300px;height:200px;background:#eee;border:1px solid #ccc;padding:14px;z-index:99999';
  pai.innerHTML = '<input id="i-fora-da-janela" type="file"><div id="b-janela" class="modal-overlay" style="background:#fff;padding:14px;margin-top:40px"><span id="b-janela-alvo">janela sem campo</span></div>';
  document.body.appendChild(pai);
  window.__mudou = {};
  for (const i of document.querySelectorAll('.zz-bloco input')) i.addEventListener('change', () => { window.__mudou[i.id] = (window.__mudou[i.id] || 0) + 1; });
  // este bloco já trata o soltar por conta própria (como os anexos da OP): o ouvinte geral não pode mexer
  document.getElementById('b-proprio').addEventListener('dragover', e => e.preventDefault());
  document.getElementById('b-proprio').addEventListener('drop', e => { e.preventDefault(); window.__proprio = (window.__proprio || 0) + 1; });
  window.__arq = (nome, tipo, tam = 10) => new File([new Uint8Array(tam)], nome, { type: tipo });
  window.__evento = (tipo, alvo, arquivos) => {
    const dt = new DataTransfer(); (arquivos || []).forEach(a => dt.items.add(a)); dt.effectAllowed = 'all'; let efeito = 'nada'; Object.defineProperty(dt, 'dropEffect', { get: () => efeito, set: v => { efeito = v; } }); // o navegador ignora dropEffect em arrastar de mentira: aqui só guardamos o que a tela pediu
    const ev = new DragEvent(tipo, { dataTransfer: dt, bubbles: true, cancelable: true });
    document.getElementById(alvo).dispatchEvent(ev);
    return { cancelado: ev.defaultPrevented, efeito: ev.dataTransfer.dropEffect };
  };
};

const ler = (page, id) => page.evaluate((i) => [...(document.getElementById(i).files || [])].map(f => f.name), id);
const mudou = (page, id) => page.evaluate((i) => window.__mudou[i] || 0, id);
const dica = (page) => page.evaluate(() => { const d = document.querySelector('.acn-soltar-dica'); return d ? { texto: d.textContent, nao: d.classList.contains('acn-soltar-dica-nao') } : null; });
const sobre = (page) => page.evaluate(() => [...document.querySelectorAll('.acn-soltar-sobre')].map(e => e.id || e.className));
const avisos = (page) => page.evaluate(() => [...document.querySelectorAll('.acn-aviso, [class*="aviso"]')].map(e => e.innerText).join(' | '));
const soltar = (page, alvo, lista) => page.evaluate((a, l) => window.__evento('drop', a, l.map(x => window.__arq(x[0], x[1]))), alvo, lista);
const passar = (page, alvo, lista) => page.evaluate((a, l) => window.__evento('dragover', a, l.map(x => window.__arq(x[0], x[1]))), alvo, lista);

(async () => {
  const t = await abrir({ largura: 1500, altura: 900, simular });
  const { page, browser, gravacoes } = t;
  try {
    await page.goto(BASE + '#/calendario', { waitUntil: 'domcontentloaded' }); await esperarSistema(page); await espera(2000);
    await page.evaluate(PREPARO);

    console.log('1. Um campo no bloco');
    let r = await passar(page, 'b-um-alvo', [['a.png', 'image/png']]);
    confere('passar por cima aceita o soltar (copiar)', r.cancelado && r.efeito === 'copy', JSON.stringify(r));
    confere('o bloco ganha a moldura', (await sobre(page)).includes('b-um'), JSON.stringify(await sobre(page)));
    confere('aparece a dica verde "Solte o arquivo"', (await dica(page))?.texto === 'Solte o arquivo para anexar' && !(await dica(page)).nao, JSON.stringify(await dica(page)));
    await soltar(page, 'b-um-alvo', [['a.png', 'image/png'], ['b.pdf', 'application/pdf']]);
    confere('os dois arquivos entram no campo', JSON.stringify(await ler(page, 'i-um')) === '["a.png","b.pdf"]', JSON.stringify(await ler(page, 'i-um')));
    confere('o campo recebe o evento de mudança (a tela segue o caminho do seletor)', (await mudou(page, 'i-um')) === 1);
    confere('moldura e dica somem depois de soltar', (await sobre(page)).length === 0 && (await dica(page)) === null);

    console.log('2. Dois campos no mesmo bloco');
    await soltar(page, 'b-dois-alvo', [['foto.png', 'image/png'], ['doc.pdf', 'application/pdf']]);
    confere('a foto vai para o campo de imagens', JSON.stringify(await ler(page, 'i-img')) === '["foto.png"]', JSON.stringify(await ler(page, 'i-img')));
    confere('o PDF vai para o campo de PDF', JSON.stringify(await ler(page, 'i-doc')) === '["doc.pdf"]', JSON.stringify(await ler(page, 'i-doc')));
    await soltar(page, 'b-geral-alvo', [['x.zip', 'application/zip']]); await espera(300);
    confere('com outro campo no bloco, o campo que aceita tudo NÃO recebe de longe', (await ler(page, 'i-g-qq')).length === 0 && (await ler(page, 'i-g-img')).length === 0);
    await soltar(page, 'i-g-qq', [['x.zip', 'application/zip']]); await espera(300);
    confere('mas recebe quando o arquivo é solto em cima dele', JSON.stringify(await ler(page, 'i-g-qq')) === '["x.zip"]', JSON.stringify(await ler(page, 'i-g-qq')));

    console.log('3. Lugar sem campo de anexo');
    r = await passar(page, 'b-vazio-alvo', [['a.png', 'image/png']]);
    confere('o navegador é impedido de abrir o arquivo (cancelado, efeito "nenhum")', r.cancelado && r.efeito === 'none', JSON.stringify(r));
    confere('a dica vermelha diz que ali não dá', (await dica(page))?.nao === true && /não dá/.test((await dica(page)).texto), JSON.stringify(await dica(page)));
    confere('nenhum bloco ganha moldura', (await sobre(page)).length === 0);
    await soltar(page, 'b-vazio-alvo', [['a.png', 'image/png']]);
    await espera(400);
    confere('aviso em português, sem anexar nada', /não há campo de anexo/.test(await avisos(page)), await avisos(page));

    console.log('4. Campo ocupado (enviando)');
    r = await passar(page, 'b-ocupado-alvo', [['a.png', 'image/png']]);
    confere('o soltar é recusado e a dica pede para aguardar', r.efeito === 'none' && /Aguarde/.test((await dica(page))?.texto || ''), JSON.stringify([r, await dica(page)]));
    await soltar(page, 'b-ocupado-alvo', [['a.png', 'image/png']]);
    confere('nada entra no campo desligado', (await ler(page, 'i-ocupado')).length === 0);

    console.log('5. Bloco que já trata o soltar sozinho');
    await soltar(page, 'b-proprio-alvo', [['a.png', 'image/png']]);
    confere('o tratador do bloco foi chamado', (await page.evaluate(() => window.__proprio)) === 1);
    confere('o ouvinte geral não encostou no campo', (await ler(page, 'i-proprio')).length === 0 && (await mudou(page, 'i-proprio')) === 0);

    console.log('6. Tipo e quantidade');
    await soltar(page, 'b-unico-alvo', [['ok.pdf', 'application/pdf'], ['foto.png', 'image/png'], ['outro.pdf', 'application/pdf']]);
    await espera(400);
    confere('entra só o primeiro PDF', JSON.stringify(await ler(page, 'i-unico')) === '["ok.pdf"]', JSON.stringify(await ler(page, 'i-unico')));
    const a = await avisos(page);
    confere('a imagem e o segundo PDF são recusados com o motivo', /Não foi possível anexar foto\.png, outro\.pdf/.test(a) && /aceita só PDF/.test(a) && /um arquivo só/.test(a), a);

    console.log('7. Campo marcado para pular e janela');
    await soltar(page, 'b-pular-alvo', [['a.png', 'image/png']]);
    confere('campo marcado "pular" não recebe', (await ler(page, 'i-pular')).length === 0);
    r = await passar(page, 'b-janela-alvo', [['a.png', 'image/png']]);
    confere('janela sem campo não empresta o campo que está fora dela', r.efeito === 'none' && (await sobre(page)).length === 0, JSON.stringify(r));

    console.log('8. Arrastar que não é de arquivo');
    await page.evaluate(() => document.dispatchEvent(new Event('dragend')));
    r = await page.evaluate(() => {
      const dt = new DataTransfer(); dt.setData('text/plain', 'cartao-1');
      const ev = new DragEvent('dragover', { dataTransfer: dt, bubbles: true, cancelable: true });
      document.getElementById('b-um-alvo').dispatchEvent(ev);
      return { cancelado: ev.defaultPrevented };
    });
    confere('o arrastar dos cartões do quadro passa sem ser tocado', r.cancelado === false && (await dica(page)) === null, JSON.stringify(r));

    console.log('9. Formulário real: compromisso do Calendário');
    await page.evaluate(() => document.querySelectorAll('#zz-soltar, .zz-bloco').forEach(e => e.remove()));
    const clicar = (texto) => page.evaluate((tx) => { const b = [...document.querySelectorAll('button')].find(x => x.innerText.trim().includes(tx)); if (!b || b.disabled) return false; b.click(); return true; }, texto);
    await clicar('+ Novo Compromisso'); await page.waitForSelector('.acn-cal-lateral', { timeout: 10000 }); await espera(1200);
    await page.evaluate(() => { const b = [...document.querySelectorAll('.acn-cal-lateral button')].find(x => x.innerText.trim().includes('+ Novo compromisso')); if (b) b.click(); });
    await espera(800);
    confere('o formulário real tem o campo de fotos e vídeos', !!(await page.$('.acn-cal-lateral input[type=file]')));
    await page.evaluate((c) => { window.__arq = (n, t) => new File([new Uint8Array(10)], n, { type: t }); }, 0);
    r = await page.evaluate(() => {
      const alvo = document.querySelector('.acn-cal-lateral .acn-agan-campo') || document.querySelector('.acn-cal-lateral input[type=file]').parentElement;
      alvo.id = 'zz-alvo-real';
      const dt = new DataTransfer(); dt.items.add(window.__arq('Foto do carro.png', 'image/png')); dt.items.add(window.__arq('video curto.mp4', 'video/mp4')); dt.items.add(window.__arq('orcamento.pdf', 'application/pdf'));
      const ev = new DragEvent('dragover', { dataTransfer: dt, bubbles: true, cancelable: true });
      alvo.dispatchEvent(ev);
      const marcou = !!document.querySelector('.acn-soltar-sobre');
      alvo.dispatchEvent(new DragEvent('drop', { dataTransfer: dt, bubbles: true, cancelable: true }));
      return { cancelado: ev.defaultPrevented, marcou };
    });
    await espera(900);
    const tela = await page.evaluate(() => ({ escolhidos: [...document.querySelectorAll('.acn-agan-escolhidos li')].map(l => l.innerText.replace(/\s+/g, ' ')), aviso: document.querySelector('.acn-agan-aviso, .acn-agan-erro, [role=alert]')?.innerText || '' }));
    confere('o formulário real mostra a moldura ao arrastar', r.cancelado && r.marcou, JSON.stringify(r));
    confere('foto e vídeo entram na lista do compromisso (o PDF a própria tela recusa)', tela.escolhidos.length === 2, JSON.stringify(tela));
    confere('nada foi gravado em produção', gravacoes.filter(x => x.metodo !== 'GET' && !x.url.includes('/rpc/ver_como_encerrar')).length === 0, JSON.stringify(gravacoes.slice(0, 3)));
  } finally { await browser.close(); }
  console.log(`\nsoltar arquivos (navegador): ${ok} conferências ok, ${falhas} falhas`);
  process.exit(falhas ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
