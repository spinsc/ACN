// Regras das fotos e vídeos dos compromissos do Calendário (07/12/2026): `node ferramentas/teste_enderecos/teste_agenda_anexos_regras.mjs`
import { conferirEscolha, especieDoAnexo, lerAnexos, temMiniatura, tamanhoBR, LIMITE_POR_ARQUIVO, MAXIMO_DE_ANEXOS } from '../../src/AgendaAnexosRegras.ts';
import { caminhoEhPrivado, caminhoDoValor } from '../../src/ArquivoPrivadoRegras.ts';

let ok = 0, falhas = 0;
const eq = (obtido, esperado, nome) => {
  if (JSON.stringify(obtido) === JSON.stringify(esperado)) ok++;
  else { falhas++; console.log('FALHA', nome, '→', JSON.stringify(obtido), 'esperado', JSON.stringify(esperado)); }
};
const arq = (name, type, size = 1000) => ({ name, type, size });

eq(especieDoAnexo({ nome: 'a.jpg', tipo: 'image/jpeg' }), 'foto', 'jpg é foto');
eq(especieDoAnexo({ nome: 'a.mp4', tipo: 'video/mp4' }), 'video', 'mp4 é vídeo');
eq(especieDoAnexo({ nome: 'IMG_1.HEIC', tipo: '' }), 'foto', 'HEIC sem tipo vale pela extensão');
eq(especieDoAnexo({ nome: 'v.mkv', tipo: 'application/octet-stream' }), 'video', 'mkv genérico vale pela extensão');
eq(especieDoAnexo({ nome: 'a.pdf', tipo: 'application/pdf' }), null, 'pdf não entra');
eq(especieDoAnexo({ nome: 'a.jpg', tipo: 'application/pdf' }), null, 'o tipo informado manda sobre a extensão');
eq(especieDoAnexo({ nome: 'a.svg', tipo: 'image/svg+xml' }), null, 'svg não entra');

eq(conferirEscolha(0, [arq('a.jpg', 'image/jpeg'), arq('b.mp4', 'video/mp4')]).aceitos.length, 2, 'foto e vídeo entram');
eq(conferirEscolha(0, [arq('a.mp4', 'video/mp4', LIMITE_POR_ARQUIVO)]).aceitos.length, 1, 'exatamente 50 MB entra');
const grande = conferirEscolha(0, [arq('a.mp4', 'video/mp4', LIMITE_POR_ARQUIVO + 1)]);
eq([grande.aceitos.length, /limite é 50 MB/.test(grande.recusas[0])], [0, true], 'acima de 50 MB é recusado com o motivo');
eq(conferirEscolha(0, [arq('a.pdf', 'application/pdf')]).recusas, ['"a.pdf" não é foto nem vídeo.'], 'pdf recusado');
eq(conferirEscolha(0, [arq('a.jpg', 'image/jpeg', 0)]).recusas, ['"a.jpg" está vazio.'], 'vazio recusado');
const cheio = conferirEscolha(MAXIMO_DE_ANEXOS - 1, [arq('1.jpg', 'image/jpeg'), arq('2.jpg', 'image/jpeg')]);
eq([cheio.aceitos.map(f => f.name), cheio.recusas.length], [['1.jpg'], 1], 'passa do máximo: entra só o que cabe');

const bom = { arquivo: 'privado:agenda/1_a/f.jpg', nome: 'f.jpg', tipo: 'image/jpeg', tamanho: 10 };
eq(lerAnexos(null), [], 'sem anexos');
eq(lerAnexos({}), [], 'não é lista');
eq(lerAnexos([bom, null, 'x', { arquivo: 'javascript:alert(1)' }, { arquivo: 'https://fora.com/a.jpg' }, { arquivo: 'privado:chat/s/a.jpg' }, { arquivo: 'privado:agenda/../chat/a.jpg' }]), [bom], 'só entra o que é da pasta da agenda');
eq(temMiniatura(bom), true, 'jpg tem miniatura');
eq(temMiniatura({ ...bom, arquivo: 'privado:agenda/1_a/f.heic', nome: 'f.heic', tipo: 'image/heic' }), false, 'HEIC aparece pelo nome');
eq(temMiniatura({ ...bom, arquivo: 'privado:agenda/1_a/v.mp4', nome: 'v.mp4', tipo: 'video/mp4' }), false, 'vídeo aparece pelo nome');
eq(tamanhoBR(1536 * 1024), '1,5 MB', 'tamanho em MB');

eq(caminhoEhPrivado('agenda/1_a/f.jpg'), true, 'a pasta agenda é privada');
eq(caminhoDoValor('privado:agenda/1_a/f.jpg'), { caminho: 'agenda/1_a/f.jpg', antigo: false }, 'o valor gravado vira caminho');

console.log(`${ok} conferências certas, ${falhas} falha(s)`);
process.exit(falhas ? 1 : 0);
