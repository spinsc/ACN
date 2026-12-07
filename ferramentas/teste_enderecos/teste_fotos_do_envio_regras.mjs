// Regras das fotos da mercadoria enviada (07/12/2026): `node ferramentas/teste_enderecos/teste_fotos_do_envio_regras.mjs`
import { conferirFotos, ehFoto, nomeDaFoto, TIPO_FOTO_ENVIO, MAXIMO_DE_FOTOS, LIMITE_DA_FOTO } from '../../src/FotosDoEnvioRegras.ts';

let ok = 0, falhas = 0;
const eq = (obtido, esperado, nome) => {
  if (JSON.stringify(obtido) === JSON.stringify(esperado)) ok++;
  else { falhas++; console.log('FALHA', nome, '→', JSON.stringify(obtido), 'esperado', JSON.stringify(esperado)); }
};
const arq = (name, type, size = 1000) => ({ name, type, size });

eq(ehFoto(arq('a.jpg', 'image/jpeg')), true, 'jpg');
eq(ehFoto(arq('IMG.HEIC', '')), true, 'HEIC sem tipo');
eq(ehFoto(arq('v.mp4', 'video/mp4')), false, 'vídeo não entra');
eq(ehFoto(arq('a.pdf', 'application/pdf')), false, 'pdf não entra');
eq(ehFoto(arq('a.svg', 'image/svg+xml')), false, 'svg não entra');
eq(conferirFotos(0, [arq('a.jpg', 'image/jpeg'), arq('v.mp4', 'video/mp4')]).recusas, ['"v.mp4" não é uma foto.'], 'o motivo da recusa');
eq(conferirFotos(0, [arq('a.jpg', 'image/jpeg', LIMITE_DA_FOTO)]).aceitas.length, 1, '20 MB entra');
eq(conferirFotos(0, [arq('a.jpg', 'image/jpeg', LIMITE_DA_FOTO + 1)]).aceitas.length, 0, 'acima de 20 MB não entra');
eq(conferirFotos(0, [arq('a.jpg', 'image/jpeg', 0)]).aceitas.length, 0, 'vazio não entra');
eq(conferirFotos(MAXIMO_DE_FOTOS - 1, [arq('1.jpg', 'image/jpeg'), arq('2.jpg', 'image/jpeg')]).aceitas.map(f => f.name), ['1.jpg'], 'entra só o que cabe');
eq(nomeDaFoto('a.jpg'), 'a.jpg', 'sem rótulo');
eq(nomeDaFoto('a.jpg', 'Remessa 2'), 'Remessa 2 — a.jpg', 'com a remessa');
eq(TIPO_FOTO_ENVIO, 'foto_envio', 'o tipo gravado (o quadro da OP e a cópia dependem dele)');

console.log(`${ok} conferências certas, ${falhas} falha(s)`);
process.exit(falhas ? 1 : 0);
