// Pruebas del cliente con almacenamiento simulado. No escribe en Firebase.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const unwrap=s=>s.replace(/^\s*import\s+(?:(?:[\s\S]*?)\s+from\s+)?['"][^'"\n]+['"]\s*;?/gm,'').replace(/^export /gm,'');
let records={},writes=[],failCommit=false;
const doc=(_db,...p)=>p.join('/');
const stamp=()=>({serverTimestamp:true});
const runTransaction=async(_db,cb)=>{
 const staged=[];
 const value=await cb({get:async ref=>({data:()=>records[ref],exists:()=>!!records[ref]}),update:(ref,patch)=>staged.push([ref,patch]),set:(ref,data)=>staged.push([ref,data])});
 if(failCommit)throw Error('simulated commit denial');
 for(const [ref,patch] of staged)records[ref]={...records[ref],...patch};
 writes=staged;return value;
};
const care=new Function('doc','runTransaction','serverTimestamp',unwrap(read('docs/world-care.js'))+'\nreturn {initialCare,supplies,careAction,stockCount,careClock};')(doc,runTransaction,stamp);
const life=new Function('doc','runTransaction','serverTimestamp','stockCount','careClock','art','catArt','coinArt',unwrap(read('docs/world-life.js'))+'\nreturn {lifeAction,initialLife,crops};')(doc,runTransaction,stamp,care.stockCount,care.careClock,()=>'',()=>'',()=>'');
const wr='mundo/cartera',cr='mundo/cuidados',lr='mundo/vida';
const reset=()=>{records={[wr]:{balance:10000,owned:[],careCount:0,lastCare:null,careKind:'',games:0},[cr]:care.initialCare()};writes=[];failCommit=false;};
for(const [id,,price,,kind] of care.supplies){
 reset();delete records[cr].stock[id];const prior={...records[cr].stock};
 await care.careAction(null,'buy',id);
 assert.equal(records[wr].balance,10000-price,id);
 assert.equal(records[cr].stock[id],1,id);
 assert.deepEqual({...records[cr].stock,[id]:undefined},{...prior,[id]:undefined});
 assert.equal(writes.length,2);assert.equal(records[wr].careCount,0);
 await care.careAction(null,'eat',id);
 assert.equal(records[cr].stock[id],0);assert.equal(records[wr].balance,10000-price);assert.equal(records[wr].careCount,1);
 reset();records[cr].stock[id]=99;await assert.rejects(()=>care.careAction(null,'buy',id));assert.equal(records[wr].balance,10000);
 reset();records[wr].balance=price-1;await assert.rejects(()=>care.careAction(null,'buy',id));assert.equal(records[wr].balance,price-1);
}
reset();const before=JSON.stringify(records);failCommit=true;await assert.rejects(()=>care.careAction(null,'buy','bite'));assert.equal(JSON.stringify(records),before);
reset();records[lr]=life.initialLife(records[wr]);records[lr].fruit={strawberry:3,apple:3,starfruit:3};
for(const [id,c] of Object.entries(life.crops)){delete records[cr].stock[c[4]];await life.lifeAction(null,'Marcos','cook',id);assert.equal(records[cr].stock[c[4]],1);}
delete records[cr].stock.royal;await life.lifeAction(null,'Marcos','mix');assert.equal(records[cr].stock.royal,1);
const rules=read('firestore.rules');
const map=JSON.parse(rules.match(/function supply\(id\) \{ return (\{.*?\})\.get\(id,/)[1].replaceAll("'",'"'));
for(const [id,,price,percent,kind] of care.supplies)assert.deepEqual(map[id],[price,percent,kind]);
assert(rules.includes("touches('owned') && changed(['balance','owned','lastItem']) && buy()"));
assert(rules.includes('o.stock.get(id,0)+amount'));
console.log('Compras, consumo, despensa antigua, saldo insuficiente, límite de stock, recetas y rechazo simulado: OK.');
