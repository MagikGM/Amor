// No necesita credenciales: comprueba la fórmula del juego y los límites.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../docs/arcade-games.js',import.meta.url),'utf8');
const formula=source.match(/export const driveReward=(.*);/)[1];
const reward=new Function('return '+formula)();
for(let t=0;t<=86400;t++){
 const n=reward(t*265,t*3,t);
 assert(Number.isInteger(n)&&n>=0&&n<=Math.floor(t/4));
 assert.equal(reward(1e12,1e12,t),Math.floor(t/4));
 assert.equal(reward(0,0,t),0);
}
assert.equal(reward(500,0,60),1);
assert.equal(reward(0,3,60),1);
const rules=readFileSync(new URL('../firestore.rules',import.meta.url),'utf8');
assert(rules.includes('request.time.toMillis()-session.at.toMillis() >= run.score*4000'));
assert(rules.includes("run.game != 'drive' || drivePace(uid,run)"));
console.log('Colinas: límite temporal y recompensa de progreso correctos.');
