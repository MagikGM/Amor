// Ejecutar desde Google Cloud Shell con la cuenta que administra para-fany.
import { execFileSync } from 'node:child_process';
import { randomInt } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { questions } from '../questions.mjs';

const project='para-fany';
const database='projects/'+project+'/databases/(default)/documents';
const endpoint='https://firestore.googleapis.com/v1/'+database;

export function calendar(firstDay, existing, length=365) {
  const writes=[];
  const date=new Date(firstDay+'T12:00:00Z');
  let pool=[], previous='';
  for(let i=0;i<length;i++,date.setUTCDate(date.getUTCDate()+1)){
    const day=date.toISOString().slice(0,10);
    if(existing.has(day)){previous=existing.get(day);continue;}
    if(!pool.length){
      pool=[...questions];
      for(let j=pool.length-1;j>0;j--){const k=randomInt(j+1);[pool[k],pool[j]]=[pool[j],pool[k]];}
      if(i===0 && !existing.size){
        const k=pool.indexOf(questions[0]);[pool[k],pool[0]]=[pool[0],pool[k]];
      }else if(pool[0]===previous){[pool[0],pool[1]]=[pool[1],pool[0]];}
    }
    const pregunta=pool.shift(); previous=pregunta;
    writes.push({update:{name:database+'/preguntas/'+day,fields:{
      pregunta:{stringValue:pregunta},abreEn:{timestampValue:day+'T06:00:00Z'}
    }},currentDocument:{exists:false}});
  }
  return writes;
}

async function prepare(){
  const token=execFileSync('gcloud',['auth','print-access-token'],{encoding:'utf8',stdio:['inherit','pipe','inherit']}).trim();
  async function call(url,body){
    const response=await fetch(url,{method:body?'POST':'GET',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined});
    const data=await response.json();
    if(!response.ok)throw Error(data.error?.message || 'Firestore devolvió '+response.status);
    return data;
  }
  const existing=new Map();let cursor='';
  do{
    const url=new URL(endpoint+'/preguntas');
    url.searchParams.set('pageSize','300');url.searchParams.set('mask.fieldPaths','pregunta');
    if(cursor)url.searchParams.set('pageToken',cursor);
    const page=await call(url);
    for(const doc of page.documents||[])existing.set(doc.name.split('/').pop(),doc.fields?.pregunta?.stringValue);
    cursor=page.nextPageToken;
  }while(cursor);
  const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Mexico_City'}).format(new Date());
  const writes=calendar(today,existing);
  for(let i=0;i<writes.length;i+=150)await call(endpoint+':commit',{writes:writes.slice(i,i+150)});
  console.log('Calendario listo. Se agregaron '+writes.length+' preguntas diarias. Abre Diario en Para Fany.');
}

if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  prepare().catch(error=>{console.error('No se completó el calendario: '+error.message);process.exitCode=1;});
}
