// Teste no navegador: o Cadastro de itens é só do Admin (03/12/2026, pedido do usuário). Conta ZZTESTE, leitura do banco REAL e TODA gravação bloqueada.
// Rodar com o servidor de desenvolvimento DESTA pasta de pé:  BASE=http://localhost:5173/ACN/ NODE_PATH=<node_modules com puppeteer-core> node teste_cadastro_itens_so_admin.cjs
const { abrir, espera, esperarSistema, USUARIO_ADMIN, BASE } = require('./lib_enderecos.cjs');
let falhas = 0, total = 0;
const confere = (nome, cond, detalhe) => { total++; if (cond) console.log('ok     ' + nome); else { falhas++; console.log('FALHA  ' + nome + (detalhe ? '   >> ' + detalhe : '')); } };

async function ver(usuario) {
  const { browser, page, gravacoes } = await abrir({ largura: 1600, altura: 950, usuario });
  try {
    await page.goto(BASE + '#/cadastro-itens', { waitUntil: 'domcontentloaded' });
    await esperarSistema(page);
    await page.waitForSelector('.acn-cit-acoes', { timeout: 40000 });
    // a lista tem milhares de itens lidos em blocos de 1.000: espera as linhas aparecerem
    await page.waitForFunction(() => document.querySelectorAll('tbody tr').length > 0, { timeout: 90000 });
    await espera(500);
    const r = await page.evaluate(() => {
      const botoes = [...document.querySelectorAll('.acn-cit-acoes button')].map(b => b.innerText.replace(/\s+/g, ' ').trim());
      return {
        botoes,
        faixa: [...document.querySelectorAll('.acn-cit-faixa .acn-faixa')].map(f => f.innerText.replace(/\s+/g, ' ').trim()),
        editar: document.querySelectorAll('.acn-cit-ed').length,
        excluir: document.querySelectorAll('.acn-cit-ex').length,
        alternar: document.querySelectorAll('.acn-cit-tog').length,
        linhas: document.querySelectorAll('tbody tr').length,
      };
    });
    // o próprio sistema chama `ver_como_encerrar` ao abrir (não é gravação de dado): fica de fora da conta
    return { r, gravacoes: gravacoes.filter(g => !/rpc\/ver_como_encerrar/.test(g.url)) };
  } finally { await browser.close(); }
}

(async () => {
  const admin = await ver(USUARIO_ADMIN);
  console.log(JSON.stringify(admin.r));
  confere('Admin: vê o botão Novo Item', admin.r.botoes.some(t => /Novo Item/.test(t)));
  confere('Admin: vê Importar', admin.r.botoes.some(t => /Importar/.test(t)));
  confere('Admin: vê editar e excluir nas linhas', admin.r.editar > 0 && admin.r.excluir > 0 && admin.r.alternar > 0);
  confere('Admin: sem a faixa de "só o Admin"', !admin.r.faixa.some(t => /só o Admin/.test(t)));

  const outro = await ver({ ...USUARIO_ADMIN, perfil: 'Comercial' });
  console.log(JSON.stringify(outro.r));
  confere('Comercial: NÃO vê Novo Item', !outro.r.botoes.some(t => /Novo Item/.test(t)));
  confere('Comercial: NÃO vê Importar', !outro.r.botoes.some(t => /Importar/.test(t)));
  confere('Comercial: ainda vê Exportar (consulta)', outro.r.botoes.some(t => /Exportar/.test(t)));
  confere('Comercial: sem editar, excluir nem ativar/desativar', outro.r.editar === 0 && outro.r.excluir === 0 && outro.r.alternar === 0);
  confere('Comercial: vê a faixa explicando', outro.r.faixa.some(t => /só o Admin cadastra/.test(t)), JSON.stringify(outro.r.faixa));
  confere('Comercial: a lista continua aparecendo', outro.r.linhas > 0);
  confere('nenhuma gravação tentada', admin.gravacoes.length === 0 && outro.gravacoes.length === 0, JSON.stringify([...admin.gravacoes, ...outro.gravacoes].map(g => g.url)));

  console.log(`\n${total - falhas}/${total} conferências ok`);
  process.exit(falhas ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
