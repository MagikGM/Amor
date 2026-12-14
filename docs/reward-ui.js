import {doc,onSnapshot} from 'https://www.gstatic.com/firebasejs/12.11.0/firebase-firestore.js';
export const rewardTime=(stamp,hours,now=Date.now())=>{
 const end=(stamp?.toMillis?.()||0)+hours*3600000;
 return stamp?Math.max(0,end-now):0;
};
export function remaining(ms){
 const s=Math.max(0,Math.ceil(ms/1000)),h=Math.floor(s/3600),m=Math.floor(s%3600/60),d=Math.floor(h/24);
 return d?d+'d '+h%24+'h '+m+'m':h?h+'h '+String(m).padStart(2,'0')+'m':m?m+'m '+String(s%60).padStart(2,'0')+'s':s+'s';
}
export function progressBar(label,n,total,cls=''){
 const bar=document.createElement('div');bar.className='rewardProgress '+cls;
 const max=Math.max(1,total),v=Math.max(0,Math.min(max,n));
 bar.setAttribute('role','progressbar');bar.setAttribute('aria-label',label);bar.setAttribute('aria-valuemin','0');bar.setAttribute('aria-valuemax',String(max));bar.setAttribute('aria-valuenow',String(v));
 const fill=document.createElement('i');fill.style.width=100*v/max+'%';bar.append(fill);return bar;
}
export function activityState(w,info,field){
 if(!w||!info||info.loading)return {state:'loading',label:'Consultando…',count:0};
 if(info.error)return {state:'error',label:'Sin conexión',count:0};
 if(!info.control)return {state:'pending',label:'Por empezar',count:0};
 if(info.control.numero<=Number(w[field]||0))return {state:'claimed',label:'Cobrado',count:2};
 const count=Number(info.mine===true)+Number(info.other===true);
 if(count===2)return {state:'ready',label:'Disponible',count};
 if(info.mine===null||(info.mine&&info.other===null))return {state:'loading',label:'Consultando…',count};
 // The game rules hide the partner's answer until our own exists.
 return {state:'pending',label:!info.mine?'Falta tu respuesta':'Falta la otra respuesta',count,privateOther:!info.mine&&info.other===null};
}
const fresh=s=>!s.metadata.fromCache&&!s.metadata.hasPendingWrites;
// Keep answers private: only watch the other player's vote after our own is saved.
export function watchActivity(db,type,name,notify){
 const diary=type==='diario',partner=name==='Marcos'?'Fany':'Marcos';
 let active=true,rev=0,stops=[],otherStop=null,info={loading:true,control:null,mine:null,other:null,error:false};
 const emit=()=>{if(active)notify({...info});},opts={includeMetadataChanges:true};
 function clear(){for(const s of stops)s();stops=[];if(otherStop)otherStop();otherStop=null;}
 const fail=()=>{info={...info,loading:false,error:true};emit();};
 const controlStop=onSnapshot(doc(db,diary?'estado':'juegos',type),opts,s=>{
  if(!active||!fresh(s))return;
  const data=s.data()||null,c=diary&&data?.ciclo!==2?null:data,id=c?.[diary?'turno':'ronda'];
  if(info.control?.[diary?'turno':'ronda']===id&&!info.loading&&!info.error)return;
  clear();const token=++rev;info={loading:false,control:c,mine:null,other:null,error:false};emit();if(!id)return;
  const answer=n=>diary?doc(db,'turnosV2',id,'entregas',n):doc(db,'juegos',type,'rondas',id,'respuestas',n);
  const valid=()=>active&&token===rev;
  function watchOther(){if(otherStop)return;otherStop=onSnapshot(answer(partner),opts,x=>{if(valid()&&fresh(x)){info.other=x.exists();emit();}},()=>{if(valid())fail();});}
  stops.push(onSnapshot(answer(name),opts,x=>{if(!valid()||!fresh(x))return;info.mine=x.exists();info.error=false;emit();if(diary||info.mine)watchOther();},()=>{if(valid())fail();}));
  if(diary)watchOther();
 },fail);
 return ()=>{active=false;rev++;clear();controlStop();};
}
