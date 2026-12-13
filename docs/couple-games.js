import {getAuth} from 'https://www.gstatic.com/firebasejs/12.11.0/firebase-auth.js';
import {getFirestore,doc,collection,onSnapshot,runTransaction,setDoc,deleteDoc,serverTimestamp} from 'https://www.gstatic.com/firebasejs/12.11.0/firebase-firestore.js';
const BANK={probable:["¿Quién es más probable que se quede dormido durante una película?","¿Quién es más probable que se coma las papitas del otro?","¿Quién es más probable que organice una cita sorpresa?","¿Quién es más probable que se ría en un momento inoportuno?","¿Quién es más probable que guarde todos los boletitos de sus citas?","¿Quién es más probable que se pierda aunque lleve el GPS?","¿Quién es más probable que empiece a bailar sin música?","¿Quién es más probable que mande un mensaje de buenos días primero?","¿Quién es más probable que adopte otro gatito?","¿Quién es más probable que se emocione por un postre?","¿Quién es más probable que haga mil fotos en una salida?","¿Quién es más probable que quiera quedarse cinco minutos más abrazados?","¿Quién es más probable que invente un nuevo apodo?","¿Quién es más probable que cante a todo pulmón en el coche?","¿Quién es más probable que compre un regalito sin motivo?","¿Quién es más probable que quiera repetir su cita favorita?","¿Quién es más probable que se quede viendo memes hasta tarde?","¿Quién es más probable que haga una receta nueva?","¿Quién es más probable que recuerde un detalle pequeñito de una cita?","¿Quién es más probable que proponga un viaje espontáneo?","¿Quién es más probable que haga una playlist para el otro?","¿Quién es más probable que quiera una noche de películas?","¿Quién es más probable que improvise un picnic?","¿Quién es más probable que haga un dibujo para el otro?","¿Quién es más probable que se ponga sentimental con una canción?","¿Quién es más probable que quiera compartir el último bocado?","¿Quién es más probable que prepare el desayuno para los dos?","¿Quién es más probable que recuerde una broma de hace meses?","¿Quién es más probable que decore todo para Navidad?","¿Quién es más probable que se invente un juego para pasar el rato?"],prefieres:[["Una tarde de picnic","Una noche de películas"],["Viajar a la playa","Viajar a un bosque"],["Cocinar juntos","Salir a probar un restaurante"],["Un abrazo larguísimo","Muchos besitos"],["Una carta escrita a mano","Una playlist dedicada"],["Ver el amanecer juntos","Ver las estrellas juntos"],["Una cita sorpresa","Planear la cita juntos"],["Helado","Pastel de chocolate"],["Una tarde de videojuegos","Una tarde de juegos de mesa"],["Pijamada con películas","Salir a caminar de noche"],["Un viaje espontáneo","Un viaje bien planeado"],["Adoptar un gatito","Adoptar un perrito"],["Fotos espontáneas","Fotos con poses divertidas"],["Hacer una manualidad","Pintar un cuadro juntos"],["Un concierto","Una feria"],["Desayuno en cama","Cena a la luz de las velas"],["Un día sin celular juntos","Un maratón de series juntos"],["Un regalo hecho a mano","Una experiencia sorpresa"],["Cafecito en lluvia","Heladito en el sol"],["Una casita en el bosque","Un departamento con vista a la ciudad"],["Pizza","Tacos"],["Un paseo en bici","Un paseo a pie"],["Una comedia romántica","Una película de aventuras"],["Aprender a bailar juntos","Aprender a cocinar juntos"],["Un álbum impreso","Un video de recuerdos"],["Una cita elegante","Una cita en pijama"],["Una tarde en una librería","Una tarde en una cafetería"],["Un ramo de flores","Una cajita de dulces"],["Una noche de karaoke","Una tarde de dibujo"],["Repetir nuestra primera cita","Inventar una tradición nueva"]]};
const INFO={probable:['👀','¿Quién es más probable que…?','Elijan a uno de los dos y descubran si coinciden.'],prefieres:['💞','¿Qué prefieres?','Dos opciones, dos respuestas y una sorpresa.'],nota:['✎','Dibujitos','Envíense pequeñas notas dibujadas a mano.']};
const $el=(tag,text,cls)=>{const x=document.createElement(tag);if(text!=null)x.textContent=text;if(cls)x.className=cls;return x;};
function btn(text,cls,fn){const b=$el('button',text,cls);b.type='button';b.addEventListener('click',fn);return b;}
const fresh=s=>!s.metadata.fromCache&&!s.metadata.hasPendingWrites;
const partner=n=>n==='Marcos'?'Fany':'Marcos';
const nick=n=>n==='Marcos'?'pollito':'pollita';
const errorText=e=>e?.code==='permission-denied'?'Falta publicar las reglas nuevas de Firebase, o la ronda ya cambió.':'No se pudo sincronizar. Revisa tu conexión.';
function photo(data){
  if(typeof data?.image!=='string'||!/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(data.image)||data.image.length>350000)return null;
  const img=$el('img',null,'notePicture');img.alt='Dibujito de tu pareja';img.src=data.image;return img;
}
function when(data){const ms=data?.updated?.toMillis?.();return ms?new Date(ms).toLocaleString('es-MX',{timeZone:'America/Mexico_City',day:'numeric',month:'short',hour:'numeric',minute:'2-digit'}):'';}
export function openNoteHome(root,name){
  let active=true;const uid=getAuth().currentUser?.uid;
  const stop=onSnapshot(doc(getFirestore(),'dibujitos',partner(name)),{includeMetadataChanges:true},snap=>{
    if(!active||getAuth().currentUser?.uid!==uid||!fresh(snap))return;
    root.replaceChildren();const pic=photo(snap.data());
    if(!pic){root.hidden=true;return;}
    root.hidden=false;
    root.append($el('h2','Un dibujito de tu '+nick(partner(name))+' ♡'),pic,$el('p',when(snap.data()),'quiet'));
    const b=$el('button','Enviar un dibujito ↗','secondary');b.type='button';b.dataset.go='juegos';root.append(b);
  },()=>{if(active)root.hidden=true;});
  return ()=>{active=false;stop();};
}
export function openGames(root,name){
  const db=getFirestore(),uid=getAuth().currentUser?.uid;
  let active=true,cleanup=null;
  const valid=()=>active&&getAuth().currentUser?.uid===uid;
  function close(){cleanup?.();cleanup=null;}
  function menu(){
    close();root.replaceChildren($el('p','Un ratito para reír, conocerse y mandarse cariño.','quiet'));
    const grid=$el('div',null,'gameList');
    for(const [id,[icon,title,description]] of Object.entries(INFO)){
      const b=btn(null,'gameTile',()=>open(id));
      const words=$el('span');words.append($el('b',title),$el('small',description));b.append($el('span',icon,'gameIcon'),words);grid.append(b);
    }
    root.append(grid);
  }
  function open(id){
    if(!valid())return;close();root.replaceChildren(btn('← Todos los juegos','back',menu),$el('h2',INFO[id][1]));
    const body=$el('div');root.append(body);
    cleanup=id==='nota'?drawing(body,db,name,valid):roundGame(body,db,name,id,valid);
  }
  menu();return ()=>{active=false;close();};
}
function roundGame(host,db,name,type,parentValid){
  let active=true,stopRound=()=>{},stopMine=()=>{},stopOther=()=>{},round=null,mine=null,other=null,loaded=false,otherLoaded=false,busy=false,error='',revision=0;
  const valid=()=>active&&parentValid(),control=doc(db,'juegos',type),who=partner(name);
  const answer=(r,n)=>doc(db,'juegos',type,'rondas',r,'respuestas',n);
  const panel=$el('article',null,'gamePanel');host.append(panel);
  function question(){const bank=BANK[type],entry=bank[(round.numero-1)%bank.length];return type==='probable'?[entry,['Marcos','Fany']]:['¿Qué prefieres?',entry];}
  function draw(){
    if(!valid())return;panel.replaceChildren();
    if(error)panel.append($el('p',error,'quiet'));
    if(!round){
      panel.append($el('p',loaded?'Empiecen cuando quieran. No hace falta estar conectados al mismo tiempo.':'Abriendo el juego…'));
      if(loaded){const b=btn('Empezar ♡','primary',advance);b.disabled=busy;panel.append(b);}
      return;
    }
    const [prompt,choices]=question();
    panel.append($el('div','Ronda '+round.numero,'gameRound'),$el('h3',prompt,'gamePrompt'));
    if(!loaded){panel.append($el('p','Cargando respuestas…','quiet'));return;}
    if(!mine){
      const grid=$el('div',null,'gameChoices');
      choices.forEach((label,index)=>{const b=btn(label,'gameChoice',()=>vote(index));b.disabled=busy;grid.append(b);});
      panel.append(grid,$el('p','La respuesta de tu '+nick(who)+' aparecerá después de guardar la tuya.','quiet'));return;
    }
    if(!otherLoaded||!other){
      panel.append($el('p','Tu elección: '+choices[mine.choice],'gameFeedback'),$el('p','Tu respuesta está guardada. Cuando tu '+nick(who)+' conteste, podrán ver el resultado.','quiet'));return;
    }
    panel.append($el('p',mine.choice===other.choice?'¡Coincidieron! ♡':'¡Cada quien tiene su versión! ♡','gameFeedback'));
    const results=$el('div',null,'gameResult');
    results.append($el('p','Tú: '+choices[mine.choice]),$el('p',who+': '+choices[other.choice]));
    const next=btn('Siguiente preguntita →','primary',advance);next.disabled=busy;panel.append(results,next);
  }
  async function advance(){
    if(!valid()||busy)return;busy=true;error='';const expected=round?.ronda||null;draw();
    try{
      await runTransaction(db,async tx=>{
        const current=await tx.get(control);const value=current.data();
        if((value?.ronda||null)!==expected)return;
        if(expected&&(!mine||!other))throw Error('Faltan respuestas.');
        const id=doc(collection(db,'juegos',type,'rondas')).id;
        tx.set(control,{numero:(value?.numero||0)+1,ronda:id,abierta:serverTimestamp()});
      });
    }catch(e){error=errorText(e);}finally{busy=false;draw();}
  }
  async function vote(choice){
    if(!valid()||busy||!round||mine||!loaded)return;const r=round.ronda;busy=true;error='';draw();
    try{await setDoc(answer(r,name),{choice,updated:serverTimestamp()});}
    catch(e){error=errorText(e);}finally{busy=false;draw();}
  }
  function subscribe(value){
    const seq=++revision;stopMine();stopOther();stopMine=stopOther=()=>{};
    round=value;mine=other=null;loaded=!value;otherLoaded=false;error='';draw();
    if(!value)return;
    let watching=false;
    stopMine=onSnapshot(answer(value.ronda,name),{includeMetadataChanges:true},snap=>{
      if(!valid()||seq!==revision||!fresh(snap))return;
      loaded=true;mine=snap.data()||null;draw();
      if(mine&&!watching){
        watching=true;stopOther=onSnapshot(answer(value.ronda,who),{includeMetadataChanges:true},s=>{
          if(!valid()||seq!==revision||!fresh(s))return;otherLoaded=true;other=s.data()||null;draw();
        },e=>{if(valid()&&seq===revision){error=errorText(e);draw();}});
      }
    },e=>{if(valid()&&seq===revision){error=errorText(e);draw();}});
  }
  draw();
  stopRound=onSnapshot(control,{includeMetadataChanges:true},snap=>{
    if(!valid()||!fresh(snap))return;
    const data=snap.data()||null;if((round?.ronda||null)===(data?.ronda||null)&&loaded)return;subscribe(data);
  },e=>{if(valid()){error=errorText(e);draw();}});
  return ()=>{active=false;++revision;stopRound();stopMine();stopOther();};
}
function drawing(host,db,name,parentValid){
  let active=true,busy=false,ready=false,dirty=false,color='#473c46',width=5,stroke=null,history=[];
  const valid=()=>active&&parentValid(),own=doc(db,'dibujitos',name),incoming=doc(db,'dibujitos',partner(name));
  const panel=$el('article',null,'gamePanel'),received=$el('article',null,'gamePanel'),sent=$el('article',null,'gamePanel');
  const status=$el('p','','quiet');status.setAttribute('role','status');
  const canvas=$el('canvas',null,'noteCanvas');canvas.width=480;canvas.height=360;canvas.setAttribute('aria-label','Lienzo para dibujar con el dedo');
  const ctx=canvas.getContext('2d',{alpha:false});
  function blank(){ctx.fillStyle='#ffffff';ctx.fillRect(0,0,480,360);}
  blank();
  const swatches=$el('div',null,'noteTools'),palette=['#473c46','#b74768','#f28ba8','#8164ba','#527db3','#65a78b','#e3b34c','#ffffff'];
  for(const c of palette){const b=btn(null,'noteSwatch',()=>{color=c;for(const s of swatches.querySelectorAll('button'))s.setAttribute('aria-pressed',String(s===b));});b.style.setProperty('--swatch',c);b.setAttribute('aria-label',c==='#ffffff'?'Goma de borrar':'Color '+c);b.setAttribute('aria-pressed',String(c===color));swatches.append(b);}
  const tools=$el('div',null,'noteTools'),size=$el('input');size.type='range';size.min='2';size.max='24';size.value='5';size.setAttribute('aria-label','Grosor del pincel');size.oninput=()=>width=Number(size.value);
  const sizeLabel=$el('label','Grosor');sizeLabel.append(size);
  function checkpoint(){history.push({pixels:ctx.getImageData(0,0,480,360),dirty});if(history.length>16)history.shift();}
  const undo=btn('↶ Deshacer','secondary',()=>{if(!history.length||busy||stroke)return;const prev=history.pop();ctx.putImageData(prev.pixels,0,0);dirty=prev.dirty;update();});
  const clear=btn('Limpiar','secondary',()=>{if(!dirty||busy||stroke)return;checkpoint();blank();dirty=false;update();});
  const send=btn('Enviar dibujito ♡','primary',async()=>{
    if(!valid()||busy||!dirty||!ready||stroke)return;
    busy=true;update();
    try{
      const image=canvas.toDataURL('image/jpeg',.86);
      if(image.length>350000)throw Error('Dibujo demasiado grande.');
      await setDoc(own,{image,updated:serverTimestamp()});
      if(valid()){blank();history=[];dirty=false;status.textContent='¡Tu dibujito llegó al rinconcito de tu '+nick(partner(name))+'!';}
    }catch(e){if(valid())status.textContent=errorText(e);}finally{busy=false;update();}
  });
  function update(){if(!valid())return;send.disabled=busy||!ready||!dirty||!!stroke;undo.disabled=busy||!history.length||!!stroke;clear.disabled=busy||!dirty||!!stroke;}
  function point(e){const r=canvas.getBoundingClientRect();return {x:Math.max(0,Math.min(480,(e.clientX-r.left)*480/r.width)),y:Math.max(0,Math.min(360,(e.clientY-r.top)*360/r.height))};}
  canvas.addEventListener('pointerdown',e=>{
    if(!valid()||busy||stroke||e.button!==0)return;e.preventDefault();checkpoint();const p=point(e);stroke={id:e.pointerId,p,color,width};canvas.setPointerCapture(e.pointerId);
    ctx.fillStyle=color;ctx.beginPath();ctx.arc(p.x,p.y,width/2,0,Math.PI*2);ctx.fill();dirty=true;update();
  });
  canvas.addEventListener('pointermove',e=>{
    if(!stroke||stroke.id!==e.pointerId||busy)return;e.preventDefault();
    const p=point(e);ctx.strokeStyle=stroke.color;ctx.lineWidth=stroke.width;ctx.lineCap=ctx.lineJoin='round';ctx.beginPath();ctx.moveTo(stroke.p.x,stroke.p.y);ctx.lineTo(p.x,p.y);ctx.stroke();stroke.p=p;
  });
  function end(e){if(stroke?.id===e.pointerId){stroke=null;update();}}
  for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,end);
  tools.append(sizeLabel,undo,clear);
  panel.append($el('h3','Un papelito para tu '+nick(partner(name))),$el('p','Dibuja con el dedo o el ratón. El blanco funciona como goma.','quiet'),swatches,tools,canvas,send,status);
  host.append(received,panel,sent);update();
  const stops=[];
  function listen(ref,holder,isOwn){
    holder.append($el('h3',isOwn?'Mi último dibujito enviado':'De tu '+nick(partner(name))),$el('p','Cargando…','quiet'));
    stops.push(onSnapshot(ref,{includeMetadataChanges:true},snap=>{
      if(!valid()||!fresh(snap))return;if(isOwn){ready=true;update();}
      holder.replaceChildren($el('h3',isOwn?'Mi último dibujito enviado':'De tu '+nick(partner(name))));
      const data=snap.data(),pic=photo(data);
      if(!pic){holder.append($el('p',isOwn?'Todavía no envías un dibujito.':'Todavía no hay un dibujito para ti.','quiet'));return;}
      holder.append(pic,$el('p',when(data),'quiet'));
      if(isOwn)holder.append(btn('Retirar mi dibujito','secondary',async()=>{if(!valid()||busy||!confirm('¿Retirar tu último dibujito de ambos teléfonos?'))return;try{await deleteDoc(own);}catch(e){status.textContent=errorText(e);}}));
    },e=>{if(valid())status.textContent=errorText(e);}));
  }
  listen(incoming,received,false);listen(own,sent,true);
  return ()=>{active=false;for(const stop of stops)stop();};
}
