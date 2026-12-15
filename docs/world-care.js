import {doc,runTransaction,serverTimestamp} from 'https://www.gstatic.com/firebasejs/12.11.0/firebase-firestore.js';
export const H=3600000;
export const capacity={food:8*H,water:8*H,fun:12*H,clean:12*H,sleep:18*H};
export const supplies=[
 ['bite','Bocadito',1,2,'food'],['basic','Croquetitas',4,12,'food'],['fish','Pescadito',8,25,'food'],['rice','Arrocito',12,30,'food'],['soup','Sopita',18,35,'food'],['bento','Bento de gatito',30,45,'food'],['feast','Banquete',55,55,'food'],['royal','Festín de estrellas',100,75,'food'],
 ['water','Agüita',3,25,'water'],['milk','Lechita',6,40,'water'],['juice','Jugo de frutas',12,55,'water']
];
export const supplyById=Object.fromEntries(supplies.map(i=>[i[0],i]));
export const careRef=db=>doc(db,'mundo','cuidados');
const walletRef=db=>doc(db,'mundo','cartera');
export const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
// Las despensas de versiones anteriores pueden no tener todos los productos.
export function stockCount(stock,id){const n=stock?.[id]??0;if(!Number.isInteger(n)||n<0||n>99)throw Error('La cantidad de este alimento no es válida.');return n;}
export function careClock(p,now=Date.now()){if(!Number.isSafeInteger(p.clock))throw Error('No se pudo leer el reloj de nuestra mascota.');if(p.clock>now+60000)throw Error('Revisa que la fecha y hora automáticas del celular estén activadas.');return Math.max(now,p.clock);}
export const sleepRate=id=>/_cosmic(?:~\d+)?$/.test(id)?6:/_(gold|crystal)(?:~\d+)?$/.test(id)?5:/_(ocean|forest|noir)(?:~\d+)?$/.test(id)?4:3;
export const bathPercent=id=>/_cosmic(?:~\d+)?$/.test(id)?80:/_(gold|crystal)(?:~\d+)?$/.test(id)?65:/_(ocean|forest|noir)(?:~\d+)?$/.test(id)?50:40;
export function value(p,k,now=Date.now()){
 if(!p)return 100;
 const remaining=k==='sleep'&&p.sleepAt?Math.max(0,p.sleep-p.sleepAt)+Math.max(0,now-p.sleepAt)*sleepRate(p.bed):p[k]-now;
 return clamp(Math.round(100*remaining/capacity[k]),0,k==='clean'&&p.poopDue>0&&p.poopDue<=now?70:100);
}
export function boost(p,k,percent,now){return Math.min(now+capacity[k],Math.max(now,p[k])+capacity[k]*percent/100);}
export function initialCare(now=Date.now()){return {food:now+capacity.food*3/4,water:now+capacity.water*3/4,fun:now+capacity.fun*3/4,clean:now+capacity.clean*3/4,sleep:now+capacity.sleep*3/4,sleepAt:0,bed:'',stock:Object.fromEntries(supplies.map(i=>[i[0],i[0]==='basic'||i[0]==='water'?3:0])),clock:now,action:'start',item:'',at:serverTimestamp()};}
export async function ensureCare(db){return runTransaction(db,async tx=>{const r=careRef(db),s=await tx.get(r);if(!s.exists())tx.set(r,initialCare());});}
export const foodBored=(p,id)=>supplyById[id]?.[4]==='food'&&p?.foodLast===id&&(p.foodStreak||0)>=3;
export const ill=(p,now=Date.now())=>!!p&&(p.medicineUntil||0)<=now&&['food','water','clean','fun'].filter(k=>p[k]<=now).length>=2;
export const needsScoop=(p,now=Date.now())=>!!p?.poopDue&&p.poopDue<=now;
export async function careAction(db,kind,item='',zone='casa'){
 return runTransaction(db,async tx=>{
  const r=careRef(db),wr=walletRef(db),[ps,ws]=await Promise.all([tx.get(r),tx.get(wr)]);
  const p=ps.data(),w=ws.data();if(!p||!w)throw Error('Primero abramos nuestro mundito.');
  const now=careClock(p),next={clock:now,action:kind,item,at:serverTimestamp()};let delta=0,count=false;
  if(kind==='buy'||kind==='eat'){
   const f=supplyById[item];if(!f)throw Error('Alimento desconocido.');
   const n=stockCount(p.stock,item);
   if(kind==='buy'){if(n>=99)throw Error('La despensa está llena.');if(w.balance<f[2])throw Error('No tenemos suficiente dinero.');delta=-f[2];next.stock={...p.stock,[item]:n+1};}
   else{if(p.sleepAt)throw Error('Primero despertemos al gato.');if(!n)throw Error('Primero compremos este alimento.');if(foodBored(p,item))throw Error('Se cansó de esta comida. Elijamos otra.');if(value(p,f[4],now)>=100)throw Error('Nuestro gato está satisfecho.');next.stock={...p.stock,[item]:n-1};next[f[4]]=boost(p,f[4],f[3],now);count=true;
    if(f[4]==='food'){next.foodLast=item;next.foodStreak=p.foodLast===item?(p.foodStreak||0)+1:1;next.poopDue=p.poopDue||now+1800000;next.poopZone=p.poopDue?p.poopZone:zone;}
   }
  }else if(kind==='medicine'){
   if(!ill(p,now))throw Error('No necesita medicina.');if(w.balance<15)throw Error('Necesitamos $15.');delta=-15;count=true;next.medicineUntil=now+4*H;
  }else if(kind==='rename'){
   const title=String(item).trim();if(title.length>20)throw Error('Máximo 20 caracteres.');next.item=title;next.petName=title;
  }else if(kind==='scoop'){
   if(!needsScoop(p,now)||p.poopZone!==zone)throw Error('No hay nada que recoger aquí.');next.poopDue=0;next.poopZone='';next.clean=boost(p,'clean',10,now);count=true;
  }else if(kind==='bath'){
   const bath=await tx.get(doc(db,'mundoObjetos',item));if(!bath.exists()||bath.data().zone!==zone||!w.owned.includes(item)||!/^obj_bath_[a-z]+(~([2-9]|1[0-9]|20))?$/.test(item))throw Error('Necesitamos una bañera colocada en esta habitación.');if(p.sleepAt)throw Error('Primero despertemos al gatito.');if(needsScoop(p,now))throw Error('Primero recojamos sus necesidades.');if(value(p,'clean',now)>=100)throw Error('Ya está limpiecito.');delta=w.balance>=5?-5:0;next.clean=boost(p,'clean',bathPercent(item),now);count=true;
  }else if(kind==='furniture'){
   const obj=await tx.get(doc(db,'mundoObjetos',item));if(!obj.exists()||obj.data().zone!==zone||!w.owned.includes(item)||!(/^(obj_(tv|radio|record|piano|toy|swing|trampoline|slide)_[a-z]+|piano|columpio|trampolin)(~([2-9]|1[0-9]|20))?$/.test(item)))throw Error('Coloca un objeto de diversión.');
   if(p.sleepAt||now-(p.lastFurniture||0)<1800000||value(p,'fun',now)>=100)throw Error('Descansa un poco antes de volver a usarlo.');
   next.lastFurniture=now;next.fun=boost(p,'fun',15,now);count=true;
  }else if(kind==='sleep'){
   if(p.sleepAt)throw Error('Ya está dormidito.');
   const bed=await tx.get(doc(db,'mundoObjetos',item));if(!bed.exists()||!w.owned.includes(item)||!(/^(cama|obj_bed_[a-z]+)(~([2-9]|1[0-9]|20))?$/.test(item)))throw Error('Necesitamos colocar una cama.');
   next.sleepAt=now;next.bed=item;
  }else if(kind==='wake'){
   if(!p.sleepAt)throw Error('Ya está despierto.');
   next.sleep=now+Math.min(capacity.sleep,Math.max(0,p.sleep-p.sleepAt)+Math.max(0,now-p.sleepAt)*sleepRate(p.bed));
   next.sleepAt=0;next.bed='';count=now-p.sleepAt>=15*60000;
  }else throw Error('Acción desconocida.');
  if(delta||count||kind==='buy')tx.update(wr,{balance:w.balance+delta,...(count?{careCount:w.careCount+1,lastCare:serverTimestamp(),careKind:kind}:{})});
  tx.update(r,next);
  return delta;
 });
}
export function funUpdate(p,percent,now=Date.now()){const t=careClock(p,now);return {clock:t,action:'play',item:'',at:serverTimestamp(),fun:boost(p,'fun',percent,t)};}
