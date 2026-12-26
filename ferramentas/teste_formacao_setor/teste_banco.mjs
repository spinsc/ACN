// Formação de preços por pessoa e setor (Etapa 17, onda 6e, 25/12/2026): roda os SQL de supabase/sql/etapa17_onda6e*.sql num Postgres dentro do Node (PGlite), com um esquema
// mínimo e pessoas inventadas, e confere quem vê e quem grava o quê. NÃO toca no banco do sistema.
//   PGLITE=<pasta do pacote @electric-sql/pglite> node ferramentas/teste_formacao_setor/teste_banco.mjs [plantar [filtro ou parte/total]]
// "plantar 1/2" e "plantar 2/2" dividem o serviço em dois; "plantar" repete o teste com cada defeito plantado de propósito: todos têm de ser pegos.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
if (!process.env.PGLITE) { console.log('Diga onde está o PGlite: PGLITE=<pasta>'); process.exit(2); }
const { PGlite } = await import(pathToFileURL(path.join(process.env.PGLITE, 'dist/index.js')).href);
const ler = (n) => fs.readFileSync(path.join(raiz, 'supabase/sql', n), 'utf8').replace(/\r\n/g, '\n');
const SQL = { pecas: ler('etapa17_onda6e1_formacao_pecas.sql'), pecasReverter: ler('etapa17_onda6e1_formacao_pecas_reverter.sql'), trava: ler('etapa17_onda6e2_formacao_trava.sql'), travaReverter: ler('etapa17_onda6e2_formacao_trava_reverter.sql') };

export async function rodar(sql, mostrar = true) {
  const db = new PGlite();
  const falhas = []; let total = 0;
  const confere = (nome, ok, extra = '') => { total++; if (!ok) { falhas.push(nome); if (mostrar) console.log('FALHOU  ' + nome + (extra ? ' — ' + extra : '')); } };

  // ── esquema mínimo, com as regras que já existem em produção ──
  await db.exec(`
    create role authenticated; create role anon;
    create table auth_usuarios (id uuid primary key default gen_random_uuid(), auth_id uuid default gen_random_uuid(), nome text, email text, perfil text, ativo boolean default true);
    create function uid_efetivo() returns uuid language sql stable as $$ select nullif(current_setting('teste.uid', true), '')::uuid $$;
    create function usuario_atual_id() returns uuid language sql stable security definer as $$ select id from auth_usuarios where auth_id = uid_efetivo() and ativo $$;
    create function perfil_atual() returns text language sql stable security definer as $$ select perfil from auth_usuarios where auth_id = uid_efetivo() and ativo $$;
    create function esta_logado() returns boolean language sql stable security definer as $$ select usuario_atual_id() is not null $$;
    create function eh_admin() returns boolean language sql stable security definer as $$ select coalesce(perfil_atual() = 'Admin', false) $$;
    create table cotacoes_precos (id uuid primary key default gen_random_uuid(), nome text, tipo text, empresa text, itens jsonb, parametros_globais jsonb, criado_por text, criado_por_pessoa_id uuid,
      criado_em timestamptz default now(), atualizado_em timestamptz default '2026-01-01', versao int default 1, versao_raiz_id uuid, status text, vencedora boolean default false, numero_cotacao text, orgao_cliente text,
      setor text, licitacao_id uuid, crm_oportunidade_id uuid, excluida_em timestamptz);
    create function pessoa_ids() returns trigger language plpgsql security definer as $$ begin
      if tg_op = 'INSERT' or new.criado_por is distinct from old.criado_por then new.criado_por_pessoa_id := (select id from auth_usuarios where nome = new.criado_por or email = new.criado_por); end if; return new; end $$;
    create trigger pessoa_sincronizar_ids before insert or update on cotacoes_precos for each row execute function pessoa_ids();
    create function set_cotacoes_precos_updated() returns trigger language plpgsql as $$ begin new.atualizado_em := now(); return new; end $$;
    create trigger trg_cotacoes_precos_updated before update on cotacoes_precos for each row execute function set_cotacoes_precos_updated();
    create table cotacoes_precos_vinculos (id uuid primary key default gen_random_uuid(), cotacao_id uuid, tipo text, processo_id uuid, cotacao_excluida boolean default false);
    create table cotacoes_propostas (id uuid primary key default gen_random_uuid(), cotacao_id uuid, valor_total numeric);
    create table cotacoes_precos_log (id uuid primary key default gen_random_uuid(), cotacao_id uuid, descricao text);
    create table cotacoes_aprovacoes (id uuid primary key default gen_random_uuid(), cotacao_id uuid);
    create table cotacoes_precos_ordens_compra (raiz_id uuid, pedido_id uuid);
    create table cotacoes_precos_relacionadas (raiz_id uuid, raiz_relacionada_id uuid);
    -- o que a troca de nome de um usuário faz: grava o autor com o poder do dono, sem ser gerente
    create function troca_nome(p_de text, p_para text) returns void language sql security definer as $$ update cotacoes_precos set criado_por = p_para where criado_por = p_de $$;
  `);
  for (const t of ['cotacoes_precos', 'cotacoes_precos_vinculos', 'cotacoes_propostas', 'cotacoes_precos_log', 'cotacoes_aprovacoes', 'cotacoes_precos_ordens_compra', 'cotacoes_precos_relacionadas', 'auth_usuarios']) {
    await db.exec(`grant select, insert, update, delete on ${t} to authenticated;`);
    if (t !== 'auth_usuarios') await db.exec(`alter table ${t} enable row level security;
      create policy etapa17_le on ${t} for select to authenticated using ((select esta_logado())); create policy etapa17_i on ${t} for insert to authenticated with check ((select esta_logado()));
      create policy etapa17_u on ${t} for update to authenticated using ((select esta_logado())) with check ((select esta_logado())); create policy etapa17_d on ${t} for delete to authenticated using ((select eh_admin()));`);
  }
  await db.exec(`create policy cotacoes_precos_nao_excluidas on cotacoes_precos as restrictive for all to authenticated using (excluida_em is null) with check (excluida_em is null);
    drop policy etapa17_d on cotacoes_precos_vinculos; create policy etapa17_d on cotacoes_precos_vinculos for delete to authenticated using ((select esta_logado()));
    drop policy etapa17_d on cotacoes_precos_ordens_compra; create policy etapa17_d on cotacoes_precos_ordens_compra for delete to authenticated using ((select esta_logado()));
    drop policy etapa17_d on cotacoes_precos_relacionadas; create policy etapa17_d on cotacoes_precos_relacionadas for delete to authenticated using ((select esta_logado()));`);

  // ── as pessoas e as formações inventadas ──
  const gente = { admin: 'Admin', gcom: 'Gerente Comercial', glic: 'Gerente de Licitações', gprod: 'Gerente Produção', comA: 'Comercial', comB: 'Comercial', crm: 'CRM', lic: 'Licitações', engA: 'Engenharia', engB: 'Engenharia', compras: 'Compras', prod: 'Produção' };
  const P = {};
  for (const [nome, perfil] of Object.entries(gente)) P[nome] = (await db.query('insert into auth_usuarios (nome, email, perfil) values ($1, $2, $3) returning id, auth_id, email', [nome, nome + '@teste', perfil])).rows[0];
  const licitacao = '11111111-1111-1111-1111-111111111111', card = '22222222-2222-2222-2222-222222222222', card2 = '33333333-3333-3333-3333-333333333333';
  const F = {};
  const nova = async (nome, quem, extra = {}) => {
    const item = [{ produto: 'SIRENE', qt: 2, marca: 'M', custo_unit: 999, markup_pct: 80, fornecedor: 'FULANO', lote_nome: 'Lote 1', grupo_nome: 'Item 1', kit_id: 'KIT-' + nome, item_id: 'I1' }, { produto: 'BARRA', qt: 1, custo_unit: 7 }];
    F[nome] = (await db.query('insert into cotacoes_precos (nome, criado_por, setor, versao_raiz_id, itens, parametros_globais, tipo, excluida_em, crm_oportunidade_id) values ($1,$2,$3,$4,$5,$6,$7,$8,$9) returning id',
      [nome, quem, extra.setor || null, extra.raiz || null, JSON.stringify(item), JSON.stringify({ difal_pct: 1, markup_pct: 55, lote_qtd: 3, lote_por_grupo: { 'Lote 1::Item 1': 4 } }), 'Produto', extra.excluida ? new Date().toISOString() : null, extra.card || null])).rows[0].id;
    if (extra.link) await db.query('insert into cotacoes_precos_vinculos (cotacao_id, tipo, processo_id) values ($1,$2,$3)', [F[nome], extra.link, extra.link === 'crm' ? card : licitacao]);
    await db.query('insert into cotacoes_propostas (cotacao_id, valor_total) values ($1, 100)', [F[nome]]);
    await db.query('insert into cotacoes_precos_log (cotacao_id, descricao) values ($1, $2)', [F[nome], 'criada']);
    await db.query('insert into cotacoes_aprovacoes (cotacao_id) values ($1)', [F[nome]]);
  };
  await nova('doComercial', 'comA');
  await nova('v2PorAdmin', 'admin', { raiz: F.doComercial });
  await nova('v3PelaEngenharia', 'engB', { raiz: F.doComercial });
  await nova('daLicitacao', 'lic');
  await nova('daEngenharia', 'engA');
  await nova('doAdmin', 'admin');
  await nova('daProducao', 'gprod');
  await nova('adminNaLicitacao', 'admin', { link: 'licitacao' });
  await nova('comercialNaLicitacao', 'comA', { link: 'licitacao' });
  await nova('licitacaoNoCard', 'lic', { link: 'crm' });
  await nova('engenhariaNoCardAntigo', 'engA', { card: card2 });   // só a coluna antiga, sem a tabela de vínculos
  await nova('reservada', 'comA', { link: 'licitacao', setor: 'reservado' });
  await nova('liberadaLicitacoes', 'comA', { setor: 'Licitações' });
  await nova('excluida', 'comA', { excluida: true });
  await nova('aDoCardApagado', 'admin');   // a versão que estava no card foi excluída: a família não abre por ela
  await nova('v2Apagada', 'admin', { raiz: F.aDoCardApagado, link: 'crm', excluida: true });

  try { await db.exec('begin; ' + sql.pecas + ' commit;'); } catch (e) { confere('a parte 1 aplica', false, e.message); return { total, falhas }; }

  const como = async (quem, fn) => {
    await db.exec(`reset role; select set_config('teste.uid', '${quem ? P[quem].auth_id : ''}', false); set role authenticated;`);
    try { return await fn(); } finally { await db.exec('reset role;'); }
  };
  const tenta = async (quem, q, params = []) => {
    try { const r = await como(quem, () => db.query(q, params)); return { ok: true, linhas: r.rows.length, mexidas: r.affectedRows ?? 0, rows: r.rows }; }
    catch (e) { return { ok: false, erro: e.message }; }
  };
  const veNomes = async (quem) => (await como(quem, () => db.query('select nome from cotacoes_precos'))).rows.map((r) => r.nome).sort().join(',');
  const lista = (...n) => n.sort().join(',');
  const VIVAS = Object.keys(F).filter((n) => !['excluida', 'v2Apagada'].includes(n)); const todas = lista(...VIVAS);

  // ── o setor de origem ──
  const origem = async (n) => (await db.query('select setor_origem s, atualizado_em::date::text d from cotacoes_precos where id = $1', [F[n]])).rows[0];
  confere('origem: a do Comercial', (await origem('doComercial')).s === 'Comercial');
  confere('origem: a versão leva o setor da primeira', (await origem('v2PorAdmin')).s === 'Comercial' && (await origem('v3PelaEngenharia')).s === 'Comercial');
  confere('origem: a de Admin fica "Admin"', (await origem('doAdmin')).s === 'Admin');
  confere('origem: "Gerente Produção" é a Produção', (await origem('daProducao')).s === 'Produção');
  confere('origem: preencher não muda a data de alteração', (await origem('doComercial')).d === '2026-01-01');
  confere('só a parte 1: Compras ainda vê tudo', await veNomes('compras') === todas);

  try { await db.exec('begin; ' + sql.trava + ' commit;'); } catch (e) { confere('a parte 2 aplica', false, e.message); return { total, falhas }; }

  // ── quem vê ──
  for (const q of ['admin', 'gcom', 'glic', 'gprod']) confere(q + ' vê todas (menos a excluída)', await veNomes(q) === todas, await veNomes(q));
  const familiaCom = ['doComercial', 'v2PorAdmin', 'v3PelaEngenharia'];
  const doCom = [...familiaCom, 'comercialNaLicitacao', 'licitacaoNoCard', 'engenhariaNoCardAntigo'];
  const esperado = {
    comA: lista(...doCom, 'reservada', 'liberadaLicitacoes'), comB: lista(...doCom), crm: lista(...doCom),
    lic: lista('daLicitacao', 'licitacaoNoCard', 'adminNaLicitacao', 'comercialNaLicitacao', 'liberadaLicitacoes'),
    engA: lista('daEngenharia', 'engenhariaNoCardAntigo'), engB: lista('daEngenharia', 'engenhariaNoCardAntigo', ...familiaCom), compras: '', prod: 'daProducao',
  };
  for (const [q, e] of Object.entries(esperado)) { const v = await veNomes(q); confere(q + ' vê só o que a regra permite', v === e, 'viu ' + v); }
  confere('sem login não vê nada', await veNomes(null) === '');
  for (const t of ['cotacoes_propostas', 'cotacoes_precos_log', 'cotacoes_aprovacoes']) {
    const n = async (q) => (await tenta(q, `select * from ${t}`)).linhas;
    confere(t + ': Engenharia só as suas', await n('engA') === 2); confere(t + ': Compras nenhuma', await n('compras') === 0); confere(t + ': gerente todas', await n('gcom') === Object.keys(F).length);
  }
  confere('os vínculos continuam lidos por todos (é por eles que a tela sabe que existe)', (await tenta('compras', 'select * from cotacoes_precos_vinculos')).linhas === 5);

  // ── mudar de setor ──
  await db.query(`update auth_usuarios set perfil = 'Compras' where nome = 'engA'`);
  confere('quem muda de setor continua vendo as dela', await veNomes('engA') === lista('daEngenharia', 'engenhariaNoCardAntigo'), await veNomes('engA'));
  confere('o setor de origem não perde a formação', (await veNomes('engB')).includes('daEngenharia'));
  confere('e o setor novo não passa a vê-la', await veNomes('compras') === '');
  await db.query(`update auth_usuarios set perfil = 'Engenharia' where nome = 'engA'`);

  // ── quem grava ──
  let r = await tenta('engA', `update cotacoes_precos set nome = 'x' where id = $1`, [F.daLicitacao]);
  confere('Engenharia não altera a de Licitações', r.ok && r.mexidas === 0, JSON.stringify(r));
  r = await tenta('comB', `update cotacoes_precos set status = 'finalizada' where id = $1`, [F.doComercial]);
  confere('quem vê altera', r.ok && r.mexidas === 1, JSON.stringify(r));
  r = await tenta('comB', `update cotacoes_precos set setor_origem = 'Compras' where id = $1`, [F.doComercial]);
  confere('o setor de origem não muda, nem por quem vê', (await origem('doComercial')).s === 'Comercial', JSON.stringify(r));
  await db.query('alter table cotacoes_precos disable trigger setor_de_origem'); await db.query(`update cotacoes_precos set setor_origem = null where id = $1`, [F.daProducao]); await db.query('alter table cotacoes_precos enable trigger setor_de_origem');
  r = await tenta('admin', `update cotacoes_precos set setor_origem = 'Compras' where id = $1`, [F.daProducao]);
  confere('nem quando está vazio, nem pelo Admin', (await origem('daProducao')).s === null, JSON.stringify(r));
  await db.exec("select set_config('teste.uid', '', false)"); await db.query(`update cotacoes_precos set setor_origem = 'Produção' where id = $1`, [F.daProducao]);
  const linha = async (n) => (await db.query('select criado_por, criado_por_pessoa_id p, setor from cotacoes_precos where id = $1', [F[n]])).rows[0];
  r = await tenta('lic', `update cotacoes_precos set criado_por = 'lic', criado_por_pessoa_id = $2 where id = $1`, [F.adminNaLicitacao, P.lic.id]);
  let l1 = await linha('adminNaLicitacao'); confere('quem vê só pela ligação não vira autor', r.mexidas === 1 && l1.criado_por === 'admin' && l1.p === P.admin.id, JSON.stringify(l1));
  r = await tenta('lic', `update cotacoes_precos set setor = 'Licitações' where id = $1`, [F.adminNaLicitacao]);
  confere('nem marca o setor dela', r.ok && (await linha('adminNaLicitacao')).setor === null, JSON.stringify(r));
  r = await tenta('comB', `update cotacoes_precos set setor = 'reservado' where id = $1`, [F.doComercial]);
  confere('nem reserva a de um colega', r.ok && (await linha('doComercial')).setor === null, JSON.stringify(r));
  r = await tenta('gcom', `update cotacoes_precos set setor = 'Licitações' where id = $1`, [F.daProducao]);
  confere('o gerente marca o setor', r.ok && (await linha('daProducao')).setor === 'Licitações', JSON.stringify(r));
  await tenta('admin', `update cotacoes_precos set setor = null where id = $1`, [F.daProducao]); confere('e o Admin tira a marca', (await linha('daProducao')).setor === null);
  r = await tenta('comB', `insert into cotacoes_precos (nome, criado_por, setor) values ('marcada', 'comB', 'reservado') returning setor`);
  confere('a formação nova da equipe nasce sem marca (a tela antiga mandava "reservado")', r.ok && r.rows[0].setor === null, JSON.stringify(r));
  r = await tenta('comB', "select troca_nome('engA', 'engA')"); await db.query("update auth_usuarios set nome = 'engA2' where nome = 'engA'"); r = await tenta('comB', "select troca_nome('engA', 'engA2')");
  confere('a troca de nome de um usuário continua levando o nome às formações', r.ok && (await linha('daEngenharia')).criado_por === 'engA2', JSON.stringify(r));
  await db.query("update auth_usuarios set nome = 'engA' where nome = 'engA2'"); await tenta('comB', "select troca_nome('engA2', 'engA')");
  r = await tenta('compras', `delete from cotacoes_precos where id = $1`, [F.doComercial]);
  confere('Compras não apaga', r.ok && r.mexidas === 0, JSON.stringify(r));
  r = await tenta('engA', `insert into cotacoes_precos (nome, criado_por, versao_raiz_id) values ('intrusa', 'engA', $1)`, [F.daLicitacao]);
  confere('ninguém cria versão dentro da formação de outro setor', !r.ok, JSON.stringify(r));
  r = await tenta('engA', `update cotacoes_precos set versao_raiz_id = $1 where id = $2`, [F.daLicitacao, F.daEngenharia]);
  confere('nem muda a própria para dentro da de outro setor', !r.ok, JSON.stringify(r));
  r = await tenta('engA', `insert into cotacoes_precos (nome, criado_por) values ('emNomeDeOutro', 'comA')`);
  confere('nem cria formação em nome de outra pessoa', !r.ok, JSON.stringify(r));
  r = await tenta('comB', `insert into cotacoes_precos_vinculos (cotacao_id, tipo, processo_id) values ($1, 'crm', $2)`, [F.daLicitacao, card]);
  confere('ninguém se dá acesso ligando ao card uma formação que não vê', !r.ok, JSON.stringify(r));
  const vincDaLic = (await db.query(`select id from cotacoes_precos_vinculos where cotacao_id = $1`, [F.adminNaLicitacao])).rows[0].id;
  r = await tenta('comB', `update cotacoes_precos_vinculos set tipo = 'crm' where id = $1`, [vincDaLic]);
  confere('nem mudando o vínculo que já existe', r.ok && r.mexidas === 0, JSON.stringify(r));
  const vincDoCom = (await db.query(`select id from cotacoes_precos_vinculos where cotacao_id = $1`, [F.comercialNaLicitacao])).rows[0].id;
  r = await tenta('comB', `update cotacoes_precos_vinculos set cotacao_id = $2 where id = $1`, [vincDoCom, F.daLicitacao]);
  confere('nem apontando o vínculo dele para a que não vê', !r.ok, JSON.stringify(r));
  r = await tenta('engA', `delete from cotacoes_precos_vinculos where cotacao_id = $1`, [F.adminNaLicitacao]);
  confere('nem desliga do processo a que não vê', r.ok && r.mexidas === 0, JSON.stringify(r));
  r = await tenta('compras', `insert into cotacoes_propostas (cotacao_id, valor_total) values ($1, 1)`, [F.doComercial]);
  confere('Compras não cria proposta em formação que não vê', !r.ok, JSON.stringify(r));
  r = await tenta('compras', `insert into cotacoes_precos_ordens_compra (raiz_id, pedido_id) values ($1, $2)`, [F.doComercial, card]);
  confere('nem liga uma ordem de compra a ela', !r.ok, JSON.stringify(r));
  r = await tenta('comB', `insert into cotacoes_precos_ordens_compra (raiz_id, pedido_id) values ($1, $2)`, [F.doComercial, card]);
  confere('quem vê liga a ordem de compra', r.ok, JSON.stringify(r));
  confere('e o Compras lê a ligação', (await tenta('compras', 'select * from cotacoes_precos_ordens_compra')).linhas === 1);
  r = await tenta('comB', `insert into cotacoes_precos_relacionadas values ($1, $2)`, [F.doComercial, F.daEngenharia]); confere('ninguém relaciona com uma formação que não vê', !r.ok, JSON.stringify(r));
  r = await tenta('comB', `insert into cotacoes_precos_relacionadas values ($1, $2)`, [F.doComercial, F.comercialNaLicitacao]); confere('relaciona duas que vê', r.ok, JSON.stringify(r));
  r = await tenta('engA', `delete from cotacoes_precos_relacionadas`); confere('e quem não vê nenhuma não desfaz', r.ok && r.mexidas === 0, JSON.stringify(r));
  r = await tenta('lic', `delete from cotacoes_precos_relacionadas`); confere('quem vê uma delas desfaz', r.ok && r.mexidas === 1, JSON.stringify(r));
  r = await tenta('compras', `delete from cotacoes_precos_ordens_compra where raiz_id = $1`, [F.doComercial]);
  confere('mas não a desfaz', r.ok && r.mexidas === 0, JSON.stringify(r));

  r = await tenta('engB', `insert into cotacoes_precos (nome, criado_por) values ('novaEng', 'engB') returning id, setor_origem`);
  confere('criar formação nova devolve a linha criada', r.ok && r.linhas === 1 && r.rows[0].setor_origem === 'Engenharia', JSON.stringify(r));
  confere('a nova da Engenharia aparece para o colega', (await veNomes('engA')).includes('novaEng'));
  r = await tenta('comB', `insert into cotacoes_precos (nome, criado_por, versao_raiz_id) values ('v4doColega', 'comB', $1) returning setor_origem`, [F.doComercial]);
  confere('colega do setor cria nova versão', r.ok && r.linhas === 1 && r.rows[0].setor_origem === 'Comercial', JSON.stringify(r));
  r = await tenta('admin', `insert into cotacoes_precos (nome, criado_por, versao_raiz_id) values ('v5DeFora', 'admin', $1) returning setor_origem`, [F.doComercial]);
  confere('a versão feita por outro setor leva o da primeira', r.ok && r.rows[0].setor_origem === 'Comercial', JSON.stringify(r));
  r = await tenta('comB', `update cotacoes_precos set vencedora = false where id = $1 or versao_raiz_id = $1`, [F.doComercial]);
  confere('e mexe na família toda', r.ok && r.mexidas === 5, JSON.stringify(r));
  r = await tenta('comB', `insert into cotacoes_precos_vinculos (cotacao_id, tipo, processo_id) values ($1, 'crm', $2) returning id`, [F.doComercial, card]);
  confere('e liga ao card a que vê', r.ok && r.linhas === 1, JSON.stringify(r));
  r = await tenta('comB', `insert into cotacoes_precos_log (cotacao_id, descricao) values ($1, 'x') returning id`, [F.doComercial]);
  confere('e escreve no histórico dela', r.ok && r.linhas === 1, JSON.stringify(r));

  // ── o que o trabalho precisa saber, sem preço ──
  const SEM_PRECO = /custo|markup|difal|fornecedor|preco|valor|imposto/i;
  r = await tenta('compras', `select formacao_itens_da_venda(null, $1) as j`, [licitacao]);
  const j = r.rows?.[0]?.j || [];
  confere('itens da venda: vêm para quem não vê a formação', j.length === 3, JSON.stringify(j).slice(0, 200));
  confere('itens da venda: na ordem, com nome, quantidade, lote e item', j[0]?.itens?.length === 2 && j[0].itens[0].produto === 'SIRENE' && j[0].itens[0].qt === 2 && j[0].itens[0].grupo_nome === 'Item 1' && j[0].itens[1].produto === 'BARRA', JSON.stringify(j[0]));
  confere('itens da venda: as quantidades do edital', j[0]?.parametros_globais?.lote_por_grupo?.['Lote 1::Item 1'] === 4 && j[0].parametros_globais.lote_qtd === 3, JSON.stringify(j[0]?.parametros_globais));
  confere('itens da venda: nenhum preço', j.length > 0 && !SEM_PRECO.test(JSON.stringify(j)), JSON.stringify(j).slice(0, 300));
  r = await tenta('compras', `select formacao_itens_da_venda($1, null) as j`, [card2]);
  confere('itens da venda: acha também pela coluna antiga do card', r.rows[0].j.length === 1 && r.rows[0].j[0].por_vinculo === false);
  r = await tenta('compras', `select formacao_itens_da_venda(null, null) as j`);
  confere('itens da venda: sem card nem licitação não devolve nada', r.rows[0].j.length === 0);
  r = await tenta('compras', `select formacao_fichas(array[$1]::uuid[], true) as j`, [F.doComercial]);
  confere('ficha com as versões, sem itens nem preço', r.rows[0].j.length === 5 && !/itens|parametros/.test(JSON.stringify(r.rows[0].j)) && !SEM_PRECO.test(JSON.stringify(r.rows[0].j)), JSON.stringify(r.rows[0].j).slice(0, 200));
  r = await tenta('compras', `select formacao_que_usam_kit('KIT-daEngenharia') as j`);
  confere('kit em uso aparece mesmo para quem não vê a formação', r.rows[0].j.length === 1);
  r = await tenta('compras', `select formacao_buscar('doAdm') as j`);
  confere('busca devolve nome sem preço', r.rows[0].j.length === 1 && !/itens/.test(JSON.stringify(r.rows[0].j)));
  r = await tenta('compras', `select formacao_buscar('') as j`); confere('busca vazia não traz a lista toda', r.rows[0].j.length === 0);
  r = await tenta('compras', `select formacao_buscar('%%') as j`); confere('curinga na busca não traz a lista toda', r.rows[0].j.length === 0);
  for (const [nome, q] of [['ficha', `select formacao_fichas(array['${F.excluida}']::uuid[]) as j`], ['busca', `select formacao_buscar('excluida') as j`], ['kit', `select formacao_que_usam_kit('KIT-excluida') as j`]]) confere('excluída não volta pela ' + nome, (await tenta('compras', q)).rows[0].j.length === 0);
  for (const [nome, q] of [['ficha', `select formacao_fichas(array['${F.doAdmin}']::uuid[]) as j`], ['itens', `select formacao_itens_da_venda(null, '${licitacao}') as j`], ['busca', `select formacao_buscar('doAdmin') as j`], ['kit', `select formacao_que_usam_kit('KIT-doAdmin') as j`]]) confere('sem login: ' + nome + ' vazia', (await tenta(null, q)).rows[0].j.length === 0);
  const chavePublica = (await db.query(`select string_agg(proname, ',') f from pg_proc where proname like 'formacao%' and pronamespace = 'public'::regnamespace and has_function_privilege('anon', oid, 'execute')`)).rows[0].f;
  confere('a chave pública não chama nenhuma', !chavePublica, chavePublica || '');
  confere('ninguém chama a função do gatilho', (await db.query(`select has_function_privilege('authenticated', 'formacao_setor_de_origem()', 'execute') p`)).rows[0].p === false);

  // ── categoria ──
  r = await tenta('compras', `select formacao_renomear_categoria('Produto', 'Outro')`); confere('Compras não renomeia categoria', !r.ok);
  r = await tenta(null, `select formacao_renomear_categoria('Produto', 'Outro')`); confere('sem login não renomeia categoria', !r.ok);
  r = await tenta('comB', `select formacao_renomear_categoria('Produto', '  ')`); confere('nome vazio não renomeia', !r.ok);
  r = await tenta('comB', `select formacao_renomear_categoria('Produto', 'Kit') as n`); confere('equipe do Comercial renomeia e leva também as que não vê', r.ok && r.rows[0].n === VIVAS.length, JSON.stringify(r));

  // ── desfazer ──
  await db.exec('begin; ' + sql.travaReverter + ' commit;');
  confere('desfazer a trava: Compras volta a ver tudo', (await veNomes('compras')).includes('daLicitacao'));
  confere('desfazer a trava: não sobra regra dela', (await db.query(`select count(*)::int n from pg_policies where policyname like 'formacao_do_setor%'`)).rows[0].n === 0 && (await db.query(`select count(*)::int n from pg_trigger where tgname = 'setor_e_autor'`)).rows[0].n === 0);
  await db.exec('begin; ' + sql.pecasReverter + ' commit;');
  confere('desfazer as peças: não sobra função', (await db.query(`select count(*)::int n from pg_proc where proname like 'formacao%'`)).rows[0].n === 0);
  confere('desfazer as peças: o setor de origem fica guardado', (await origem('doComercial')).s === 'Comercial');
  await db.close();
  return { total, falhas };
}

const DEFEITOS = [   // nome, arquivo, de, para
  ['gerente não vê tudo', 'pecas', `u.perfil = 'Admin' or u.perfil ilike 'gerente%' from`, `u.perfil = 'Admin' from`],
  ['CRM não é Comercial', 'pecas', `when btrim(p_perfil) = 'CRM' then 'Comercial' else`, `else`],
  ['gerente com o nome inteiro', 'pecas', `'^gerente( de| do| da)? '`, `'^zz '`],
  ['versão leva o setor de quem a fez', 'pecas', `if new.versao_raiz_id is not null then\n    select r.setor_origem`, `if false then\n    select r.setor_origem`],
  ['preenchimento pela própria versão', 'pecas', `where r.id = coalesce(c.versao_raiz_id, c.id) and`, `where r.id = c.id and`],
  ['preencher muda a data', 'pecas', `alter table public.cotacoes_precos disable trigger trg_cotacoes_precos_updated;`, ``],
  ['setor de origem muda', 'pecas', `if old.setor_origem is not null or public.usuario_atual_id() is not null then new.setor_origem := old.setor_origem; end if;`, ``],
  ['usa o setor de hoje', 'pecas', `select c.id as raiz, coalesce(c.setor, c.setor_origem) as setor from public.cotacoes_precos c where`, `select c.id as raiz, coalesce(c.setor, (select public.formacao_setor_do_perfil(u.perfil) from public.auth_usuarios u where u.id = c.criado_por_pessoa_id)) as setor from public.cotacoes_precos c where`],
  ['setor marcado não vale', 'pecas', `coalesce(c.setor, c.setor_origem) as setor`, `c.setor_origem as setor`],
  ['reservada abre pela ligação', 'pecas', `and r.setor is distinct from 'reservado' and (`, `and (`],
  ['as minhas não entram', 'pecas', `select l.raiz from linhas l join eu on l.pessoa = eu.id`, `select l.raiz from linhas l join eu on false`],
  ['licitação ligada não abre', 'pecas', `(eu.setor = 'Licitações' and`, `(false and`],
  ['card ligado não abre', 'pecas', `(eu.setor = 'Comercial' and`, `(false and`],
  ['coluna antiga do card ignorada', 'pecas', `(l.crm_oportunidade_id is not null or`, `(false or`],
  ['vínculo do card ignorado', 'pecas', `v.cotacao_id = l.id and v.tipo = 'crm'))))`, `v.cotacao_id = l.id and v.tipo = 'zz'))))`],
  ['custo vaza nos itens', 'pecas', `'produto', t.i -> 'produto',`, `'produto', t.i -> 'produto', 'custo_unit', t.i -> 'custo_unit',`],
  ['parâmetros inteiros', 'pecas', `jsonb_strip_nulls(jsonb_build_object('lote_qtd', c.parametros_globais -> 'lote_qtd',`, `jsonb_strip_nulls(jsonb_build_object('markup_pct', c.parametros_globais -> 'markup_pct', 'lote_qtd', c.parametros_globais -> 'lote_qtd',`],
  ['itens sem entrar', 'pecas', `where (select public.esta_logado()) and c.excluida_em is null\n     and (c.crm_oportunidade_id`, `where c.excluida_em is null\n     and (c.crm_oportunidade_id`],
  ['ficha da excluída', 'pecas', `where (select public.esta_logado()) and c.excluida_em is null\n     and (c.id = any(p_ids)`, `where (select public.esta_logado())\n     and (c.id = any(p_ids)`],
  ['ficha sem entrar', 'pecas', `where (select public.esta_logado()) and c.excluida_em is null\n     and (c.id = any(p_ids)`, `where c.excluida_em is null\n     and (c.id = any(p_ids)`],
  ['busca vazia traz tudo', 'pecas', `and length(btrim(coalesce(p_termo, ''))) >= 2`, ``],
  ['kit só entre as que vê', 'pecas', `and c.itens @>`, `and c.id = any((select public.formacao_ids_que_vejo())::uuid[]) and c.itens @>`],
  ['categoria por qualquer um', 'pecas', `raise exception 'Somente gerentes`, `raise notice 'Somente gerentes`],
  ['categoria leva só as que vê', 'pecas', `where tipo = p_de and excluida_em is null;`, `where tipo = p_de and excluida_em is null and id = any((select public.formacao_ids_que_vejo())::uuid[]);`],
  ['chave pública chama', 'pecas', `from public, anon', f`, `from public', f); execute format('grant execute on function public.%s to anon', f`],
  ['gatilho chamável', 'pecas', `revoke all on function public.formacao_setor_de_origem() from public, anon, authenticated;`, ``],
  ['versão dentro da formação de outro setor', 'trava', `or (versao_raiz_id is null and criado_por_pessoa_id`, `or (criado_por_pessoa_id`],
  ['criar em nome de outra pessoa', 'trava', `or (versao_raiz_id is null and criado_por_pessoa_id = (select public.usuario_atual_id()))`, `or versao_raiz_id is null`],
  ['criar não devolve a linha', 'trava', ` or criado_por_pessoa_id = (select public.usuario_atual_id()) or coalesce`, ` or coalesce`],
  ['histórico aberto', 'trava', `'cotacoes_propostas', 'cotacoes_precos_log', 'cotacoes_aprovacoes'`, `'cotacoes_propostas', 'cotacoes_aprovacoes'`],
  ['proposta aberta', 'trava', `array['cotacoes_propostas', `, `array[`],
  ['aprovação aberta', 'trava', `, 'cotacoes_aprovacoes']`, `]`],
  ['regra permissiva', 'trava', `create policy formacao_do_setor on public.cotacoes_precos as restrictive for all`, `create policy formacao_do_setor on public.cotacoes_precos for all`],
  ['ligar livre', 'trava', `create policy formacao_do_setor_i on public.cotacoes_precos_vinculos as restrictive`, `create policy formacao_do_setor_i on public.cotacoes_precos_vinculos`],
  ['mudar o vínculo livre', 'trava', `create policy formacao_do_setor_u on public.cotacoes_precos_vinculos as restrictive`, `create policy formacao_do_setor_u on public.cotacoes_precos_vinculos`],
  ['desligar livre', 'trava', `create policy formacao_do_setor_d on public.cotacoes_precos_vinculos as restrictive`, `create policy formacao_do_setor_d on public.cotacoes_precos_vinculos`],
  ['ligar OC livre', 'trava', `create policy formacao_do_setor_i on public.cotacoes_precos_ordens_compra as restrictive`, `create policy formacao_do_setor_i on public.cotacoes_precos_ordens_compra`],
  ['desligar OC livre', 'trava', `create policy formacao_do_setor_d on public.cotacoes_precos_ordens_compra as restrictive`, `create policy formacao_do_setor_d on public.cotacoes_precos_ordens_compra`],
  ['vínculo escondido de quem não vê', 'trava', `create policy formacao_do_setor_i on public.cotacoes_precos_vinculos as restrictive for insert`, `create policy formacao_do_setor_x on public.cotacoes_precos_vinculos as restrictive for select to authenticated using (cotacao_id = any((select public.formacao_ids_que_vejo())::uuid[]));\ncreate policy formacao_do_setor_i on public.cotacoes_precos_vinculos as restrictive for insert`],
  ['autor trocável', 'trava', `new.criado_por := old.criado_por; new.criado_por_pessoa_id := old.criado_por_pessoa_id; `, ``],
  ['autor trocável pelo código', 'trava', ` new.criado_por_pessoa_id := old.criado_por_pessoa_id;`, ``],
  ['setor marcado por todos', 'trava', ` new.setor := old.setor;`, ``],
  ['setor marcado ao criar', 'trava', `if tg_op = 'INSERT' then new.setor := null; return new; end if;`, `if tg_op = 'INSERT' then return new; end if;`],
  ['gerente não marca', 'trava', `if current_user <> 'authenticated' or (select public.formacao_ve_tudo()) then`, `if current_user <> 'authenticated' then`],
  ['troca de nome barrada', 'trava', `if current_user <> 'authenticated' or (select`, `if (select`],
  ['origem vazia aberta', 'pecas', `if old.setor_origem is not null or public.usuario_atual_id() is not null then`, `if old.setor_origem is not null then`],
  ['versão excluída abre a família', 'pecas', `where l.viva and r.setor`, `where r.setor`],
  ['curinga na busca', 'pecas', `strpos(lower(t.x), lower(btrim(p_termo))) > 0`, `t.x ilike '%' || btrim(p_termo) || '%'`],
  ['relacionar livre', 'trava', `create policy formacao_do_setor_i on public.cotacoes_precos_relacionadas as restrictive`, `create policy formacao_do_setor_i on public.cotacoes_precos_relacionadas`],
  ['desfazer a relação livre', 'trava', `create policy formacao_do_setor_d on public.cotacoes_precos_relacionadas as restrictive`, `create policy formacao_do_setor_d on public.cotacoes_precos_relacionadas`],
  ['desfazer deixa regra', 'travaReverter', `drop policy if exists formacao_do_setor_d on public.cotacoes_precos_ordens_compra;`, ``],
  ['desfazer deixa função', 'pecasReverter', `drop function if exists public.formacao_buscar(text);`, ``],
];

const limpo = await rodar(SQL);
console.log(`${limpo.total - limpo.falhas.length} de ${limpo.total} conferências passaram`);
if (limpo.falhas.length) process.exit(1);
if (process.argv[2] === 'plantar') {
  const parte = /^(\d+)\/(\d+)$/.exec(process.argv[3] || '');
  const so = parte ? DEFEITOS.filter((_, i) => i % parte[2] === parte[1] - 1) : process.argv[3] ? DEFEITOS.filter((d) => new RegExp(process.argv[3]).test(d[0])) : DEFEITOS; let pegos = 0;
  for (const [nome, arq, de, para] of so) {
    if (SQL[arq].split(de).length !== 2) { console.log(`NÃO PLANTADO ${nome} (${SQL[arq].split(de).length - 1} ocorrências)`); continue; }
    const r = await rodar({ ...SQL, [arq]: SQL[arq].split(de).join(para) }, false).catch((e) => ({ falhas: ['quebrou: ' + e.message] }));
    if (r.falhas.length) pegos++; console.log((r.falhas.length ? 'pegou      ' : 'NÃO PEGOU  ') + nome + (r.falhas.length ? ' — ' + r.falhas[0] : ''));
  }
  console.log(`${pegos} de ${so.length} defeitos pegos`); process.exit(pegos === so.length ? 0 : 1);
}
process.exit(0);
