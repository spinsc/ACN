// Preenche a coluna "destino novo" do inventário, procurando no arquivo novo o texto de cada função. O que não acha, ou acha errado, vai no arquivo de exceções: { "Arquivo.tsx:linha antiga": "texto no novo" } (ou "Outro.tsx|§|texto").
//   node ferramentas/visual_novo/inventario_destinos.cjs VISUAL_NOVO/inventarios/<nº>-<tela>.md <excecoes.json> [ArquivoNovo.tsx …]
// Confira o resultado linha por linha: é um rascunho, como o inventario.cjs.
const fs=require('fs'),{execFileSync}=require('child_process');const f=process.argv[2];let md=fs.readFileSync(f,'utf8').replace(/\r\n/g,'\n');
const manual=JSON.parse(fs.readFileSync(process.argv[3],'utf8'));   // { "Arquivo.tsx:linha antiga": "texto no novo" | "Outro.tsx|texto" }
const novo={},velho={};const n=a=>novo[a]??=fs.readFileSync('src/'+a,'utf8').split(/\r?\n/);const v=a=>velho[a]??=execFileSync('git',['show','origin/main:src/'+a],{encoding:'utf8',maxBuffer:1e8}).split(/\r?\n/);
const limpa=t=>t.replace(/[\u{1F000}-\u{1FFFF}\u2600-\u27BF\u23E9-\u23FA\uFE0F▶]/gu,'');
let falta=[];const outros=process.argv.slice(4);   // a tela foi dividida: os arquivos novos em que procurar também
md=md.split('\n').map(l=>{const m=l.match(/ (\w+\.tsx):(\d+) \|(.*)\|  \|$/);if(!m)return l;const a=m[1],i=+m[2],man=manual[a+':'+i];let alvo=null;
 const faixa=Object.keys(manual).find(k=>{const q=k.match(/^(.+):(\d+)-(\d+)$/);return q&&q[1]===a&&i>=+q[2]&&i<=+q[3];});   // "Tela.tsx:183-845": "ParteNova.tsx" = esse pedaço mudou para esse arquivo
 const procura=(arq,t)=>{for(const o of faixa?[manual[faixa],arq,...outros]:[arq,...outros]){const y=noArquivo(o,t);if(y)return y;}return null;};const noArquivo=(arq,t)=>{const L=n(arq);const hits=L.map((x,k)=>x.includes(t)?k+1:0).filter(Boolean);if(!hits.length)return null;hits.sort((x,y)=>Math.abs(x-i*L.length/v(a).length)-Math.abs(y-i*L.length/v(a).length));return arq+':'+hits[0]};
 if(man){const[arq,t]=man.includes('|§|')?man.split('|§|'):[a,man];alvo=procura(arq,t);if(!alvo)throw new Error(a+':'+i+' não achei '+man);}
 else{const linha=v(a).slice(i-1,i+3).join('\n');
  const ped=[...limpa(l.split('|')[2]).matchAll(/[\p{L}][\p{L}\p{N} ,.:'’()/-]{5,}/gu)].map(x=>x[0].trim());const cod=[...limpa(linha).matchAll(/(["'`>])([^"'`<>{}$]{6,60})(?=["'`<{$])/g)].map(x=>x[2].trim()).filter(x=>!/^acn-|=>|\(\)/.test(x));const hand=[...linha.split('\n')[0].matchAll(/on(?:Click|Change)=\{([^}]{8,})\}/g)].map(x=>x[1]);
  if(/\| coluna \|/.test(l)){const t=l.split('|')[2].trim();alvo=procura(a,'>'+t+'<');}
  for(const c of [...hand,...cod,...ped]){if(alvo)break;if(c.length<6)continue;alvo=procura(a,c);}}
 if(!alvo){falta.push(a+':'+i+' '+l.split('|')[2].slice(0,70));return l;}
 return l.replace(/\|  \|$/,'| '+alvo+' |');}).join('\n');
fs.writeFileSync(f,md);console.log(falta.join('\n'));console.log('sem destino:',falta.length);
