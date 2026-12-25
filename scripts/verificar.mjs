// Comprobaciones estáticas sin credenciales ni operaciones contra Firebase.
import assert from 'node:assert/strict';
import {readFileSync,readdirSync,existsSync} from 'node:fs';
import {resolve,dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {questions,pickQuestion} from '../docs/preguntas.mjs';
import {diaryDay,canAdvance,nextDiaryNumbers,DIARY_CYCLE} from '../docs/diary-flow.mjs';
import {catalog,byId} from '../docs/world-catalog.js';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const read=p=>readFileSync(join(root,p),'utf8');
const html=read('docs/index.html'),rules=read('firestore.rules');
const version=html.match(/name="pollitos-version" content="([^"]+)"/)?.[1];
assert.match(version,/^\d+\.\d+\.\d+$/);
function walk(dir){return readdirSync(join(root,dir),{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(join(dir,e.name)):[join(dir,e.name)]);}
const all=[...walk('docs'),...walk('scripts'),'server.mjs','questions.mjs'];
for(const p of all.filter(p=>/\.(m?js|gs)$/.test(p))){
 const check=spawnSync(process.execPath,['--check','--input-type=module'],{input:read(p),encoding:'utf8'});
 assert.equal(check.status,0,p+': '+check.stderr);
 if(p.startsWith('docs/'))for(const m of read(p).matchAll(/from\s+['"](\.\/[^'"]+)['"]/g)){
   const [path,query]=m[1].split('?');assert(existsSync(resolve(root,dirname(p),path)),p+': '+path);
   assert.equal(query,'v='+version,p+': versión de '+path);
 }
}
for(const [,path] of html.matchAll(/(?:src|href)="([^"#]+)"/g)){
 if(/^https?:/.test(path))continue;
 assert(existsSync(join(root,'docs',path.split('?')[0])),path);
 if(path.includes('?v='))assert.equal(path.split('?v=')[1],version,path);
}
assert.equal((html.match(/data-go="inicio"/g)||[]).length,2,'Logo y botón Inicio del encabezado');
assert.equal((html.match(/<nav\b[^>]*>[\s\S]*?<\/nav>/)?.[0].match(/data-go="inicio"/g)||[]).length,1,'Inicio debe estar en el menú superior');
assert(!/<section\b[^>]*id="inside"[^>]*>[\s\S]*?data-go="inicio"/.test(html),'Sin botón Inicio dentro de los apartados');
const manifest=JSON.parse(read('docs/manifest.webmanifest'));
for(const icon of manifest.icons){
 const file=join(root,'docs',icon.src.split('?')[0]);assert(existsSync(file),icon.src);
 if(icon.type==='image/png'){const b=readFileSync(file),[width,height]=icon.sizes.split('x').map(Number);assert.equal(b.subarray(1,4).toString(),'PNG');assert.equal(b.readUInt32BE(16),width);assert.equal(b.readUInt32BE(20),height);}
}
JSON.parse(read('scripts/Avisos.appsscript.json'));
const norm=s=>s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^a-z0-9]/g,'');
assert.equal(new Set(questions.map(norm)).size,questions.length);
assert(rules.includes('d.usadas.size() <= '+questions.length));
let history=[],previous;
for(let i=0;i<questions.length;i++){const p=pickQuestion(history,()=>.5);assert(!history.includes(p.index));history=p.history;previous=p.index;}
const next=pickQuestion(history,()=>.5);assert.equal(next.history.length,1);assert.notEqual(next.index,previous);
// Diario estilo SumOne: no caduca, no acumula preguntas y no avanza con un solo sobre.
const opened=new Date('2026-12-13T06:00:00Z');
const current={ciclo:DIARY_CYCLE,numero:4,orden:1,abierta:{toDate:()=>opened}};
const sameDay=new Date('2026-12-14T05:59:59Z'),nextDay=new Date('2026-12-14T06:00:00Z'),late=new Date('2027-01-15T12:00:00Z');
assert.equal(diaryDay(sameDay),'2026-12-13');
assert.equal(diaryDay(nextDay),'2026-12-14');
for(const date of [sameDay,nextDay,late])for(const [m,f] of [[false,false],[true,false],[false,true],[null,true],[true,undefined]])assert.equal(canAdvance(current,m,f,date),false);
assert.equal(canAdvance(current,true,true,sameDay),false);
assert.equal(canAdvance(current,true,true,nextDay),true);
assert.equal(canAdvance(current,true,true,late),true);
assert.equal(canAdvance({...current,abierta:{toDate:()=>late}},true,true,late),false);
assert.deepEqual(nextDiaryNumbers(null),{numero:1,orden:1});
assert.deepEqual(nextDiaryNumbers({numero:3}),{numero:4,orden:1});
assert.deepEqual(nextDiaryNumbers(current),{numero:5,orden:2});
assert(rules.includes('dosRespuestas(resource.data.turno)'));
assert(rules.includes('match /turnosV2/{id}'));
const ids=catalog.map(x=>x[0]);assert.equal(new Set(ids).size,ids.length);assert.equal(new Set(catalog.map(x=>norm(x[1]))).size,ids.length);
const priceSection=rules.slice(rules.indexOf('function catalogPrice0'),rules.indexOf('function bonus(o)'));
const prices=Object.assign({},...[...priceSection.matchAll(/\{("[^}]+)\}\.get\(id,-1\)/g)].map(m=>JSON.parse('{'+m[1]+'}')));
for(const [id,,price,type] of catalog){assert.equal(prices[id],price,id);assert.equal(byId[id].price,price,id);if(type==='object')for(let n=2;n<=20;n++){assert.equal(byId[id+'~'+n].baseId,id);assert.equal(byId[id+'~'+n].price,price);}}
console.log('Pollitos '+version+': '+questions.length+' preguntas, '+ids.length+' productos; comprobaciones correctas.');

// Comprueba la misma ilustración en el catálogo y al vestir a la mascota.
const {catArt,itemArt}=await import('../docs/world-art.js');
for(const id of ids){
 const svg=itemArt(byId[id]);
 assert.match(svg,/^<svg /,id);
 assert.doesNotMatch(svg,/undefined|NaN|null/,id);
}
const bows=ids.map(id=>byId[id]).filter(i=>i.shape==='bow');
assert.equal(bows.length,8);
assert.equal(new Set(bows.map(i=>i.color)).size,bows.length);
const outfit=ids.map(id=>byId[id]).find(i=>i.type==='costume');
for(const bow of bows){
 for(const svg of [itemArt(bow),catArt(outfit,bow),catArt(null,bow,'sleep')]){
  const ribbon=svg.match(/<g data-bow="[^"]+"[^>]*>(.*?)<\/g>/s)?.[1];
  assert(ribbon?.includes('<path fill="'+bow.color+'"'),bow.id+' · lazadas');
  assert(ribbon?.match(/<rect [^>]*fill="([^"]+)"/)?.[1]===bow.color,bow.id+' · nudo');
 }
}
console.log('Ilustraciones del catálogo y los ocho moños correctos.');
