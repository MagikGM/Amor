import {getAuth} from 'https://www.gstatic.com/firebasejs/12.11.0/firebase-auth.js';
import {getFirestore,doc,collection,onSnapshot,runTransaction,setDoc,deleteDoc,serverTimestamp} from 'https://www.gstatic.com/firebasejs/12.11.0/firebase-firestore.js';
const BANK={probable:["¿Quién es más probable que se quede dormido durante una película?","¿Quién es más probable que se coma las papitas del otro?","¿Quién es más probable que organice una cita sorpresa?","¿Quién es más probable que se ría en un momento inoportuno?","¿Quién es más probable que guarde todos los boletitos de sus citas?","¿Quién es más probable que se pierda aunque lleve el GPS?","¿Quién es más probable que empiece a bailar sin música?","¿Quién es más probable que mande un mensaje de buenos días primero?","¿Quién es más probable que adopte otro gatito?","¿Quién es más probable que se emocione por un postre?","¿Quién es más probable que haga mil fotos en una salida?","¿Quién es más probable que quiera quedarse cinco minutos más abrazados?","¿Quién es más probable que invente un nuevo apodo?","¿Quién es más probable que cante a todo pulmón en el coche?","¿Quién es más probable que compre un regalito sin motivo?","¿Quién es más probable que quiera repetir su cita favorita?","¿Quién es más probable que se quede viendo memes hasta tarde?","¿Quién es más probable que haga una receta nueva?","¿Quién es más probable que recuerde un detalle pequeñito de una cita?","¿Quién es más probable que proponga un viaje espontáneo?","¿Quién es más probable que haga una playlist para el otro?","¿Quién es más probable que quiera una noche de películas?","¿Quién es más probable que improvise un picnic?","¿Quién es más probable que haga un dibujo para el otro?","¿Quién es más probable que se ponga sentimental con una canción?","¿Quién es más probable que quiera compartir el último bocado?","¿Quién es más probable que prepare el desayuno para los dos?","¿Quién es más probable que recuerde una broma de hace meses?","¿Quién es más probable que decore todo para Navidad?","¿Quién es más probable que se invente un juego para pasar el rato?"],prefieres:[["Una tarde de picnic","Una noche de películas"],["Viajar a la playa","Viajar a un bosque"],["Cocinar juntos","Salir a probar un restaurante"],["Un abrazo larguísimo","Muchos besitos"],["Una carta escrita a mano","Una playlist dedicada"],["Ver el amanecer juntos","Ver las estrellas juntos"],["Una cita sorpresa","Planear la cita juntos"],["Helado","Pastel de chocolate"],["Una tarde de videojuegos","Una tarde de juegos de mesa"],["Pijamada con películas","Salir a caminar de noche"],["Un viaje espontáneo","Un viaje bien planeado"],["Adoptar un gatito","Adoptar un perrito"],["Fotos espontáneas","Fotos con poses divertidas"],["Hacer una manualidad","Pintar un cuadro juntos"],["Un concierto","Una feria"],["Desayuno en cama","Cena a la luz de las velas"],["Un día sin celular juntos","Un maratón de series juntos"],["Un regalo hecho a mano","Una experiencia sorpresa"],["Cafecito en lluvia","Heladito en el sol"],["Una casita en el bosque","Un departamento con vista a la ciudad"],["Pizza","Tacos"],["Un paseo en bici","Un paseo a pie"],["Una comedia romántica","Una película de aventuras"],["Aprender a bailar juntos","Aprender a cocinar juntos"],["Un álbum impreso","Un video de recuerdos"],["Una cita elegante","Una cita en pijama"],["Una tarde en una librería","Una tarde en una cafetería"],["Un ramo de flores","Una cajita de dulces"],["Una noche de karaoke","Una tarde de dibujo"],["Repetir nuestra primera cita","Inventar una tradición nueva"]]};
const INFO={nota:['✎','Dibujitos','Un pequeño estudio para pintar y enviarse cariño.'],probable:['👀','¿Quién es más probable que…?','Elijan a uno de los dos y descubran si coinciden.'],prefieres:['💞','¿Qué prefieres?','Dos opciones, dos respuestas y una sorpresa.']};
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
    root.hidden=false;
    root.append($el('h2',pic?'Un dibujito de tu '+nick(partner(name))+' ♡':'Dibujitos para los dos ♡'));
    if(pic)root.append(pic,$el('p',when(snap.data()),'quiet'));
    else root.append($el('p','Un papelito en blanco, un poquito de amor.','quiet'));
    const b=$el('button','Crear un dibujito ↗','secondary');b.type='button';b.dataset.go='juegos';b.dataset.game='nota';root.append(b);
  },()=>{if(active)root.hidden=true;});
  return ()=>{active=false;stop();};
}
export function openGames(root,name,entry=null){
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
  if(entry==='nota')open('nota');else menu();return ()=>{active=false;close();};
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
// Borradores solo en memoria de esta página, separados por cuenta.
const drafts=new Map();
const SIDE=640,HISTORY_LIMIT=14;
const PALETTE=['#171923','#473c46','#795548','#b74768','#ef526d','#f28ba8','#ffc6d9','#f78c45','#ffcb62','#f9eb8c','#7cae62','#2f996d','#a6dbc5','#36b7c5','#527db3','#a4c9f4','#8164ba','#c9b6ee','#a0a4b2','#ffffff'];
const BRUSHES={
 pen:['✒','Pluma'],marker:['▰','Marcador'],pencil:['✎','Lápiz'],grain:['░','Granulado'],
 watercolor:['◉','Acuarela'],spray:['⁙','Aerosol'],eraser:['◇','Goma'],pick:['⊙','Cuentagotas']
};
function drawing(host,db,name,parentValid){
  let active=true,busy=false,ready=false,dirty=false,color='#473c46',paper='#ffffff',
      brush='pen',width=12,opacity=100,stroke=null,history=[],redoStack=[],recent=[];
  const valid=()=>active&&parentValid(),own=doc(db,'dibujitos',name),incoming=doc(db,'dibujitos',partner(name)),uid=getAuth().currentUser?.uid;
  const panel=$el('article',null,'gamePanel noteStudio'),received=$el('article',null,'gamePanel'),sent=$el('article',null,'gamePanel');
  const status=$el('p','','quiet noteStatus');status.setAttribute('role','status');
  const canvas=$el('canvas',null,'noteCanvas');canvas.width=canvas.height=SIDE;canvas.setAttribute('aria-label','Lienzo cuadrado para dibujar con el dedo');
  const ctx=canvas.getContext('2d',{alpha:false});
  function layer(){const c=document.createElement('canvas');c.width=c.height=SIDE;return c;}
  const ink=layer(),inkCtx=ink.getContext('2d',{willReadFrequently:true}),wet=layer(),wetCtx=wet.getContext('2d');
  const preview=layer(),previewCtx=preview.getContext('2d');
  function clearLayer(c){c.clearRect(0,0,SIDE,SIDE);}
  function paint(){
    ctx.fillStyle=paper;ctx.fillRect(0,0,SIDE,SIDE);
    if(stroke?.brush==='eraser'){
      clearLayer(previewCtx);previewCtx.drawImage(ink,0,0);
      previewCtx.save();previewCtx.globalCompositeOperation='destination-out';previewCtx.globalAlpha=stroke.alpha;previewCtx.drawImage(wet,0,0);previewCtx.restore();
      ctx.drawImage(preview,0,0);
    }else{
      ctx.drawImage(ink,0,0);
      if(stroke){ctx.save();ctx.globalAlpha=stroke.alpha;ctx.drawImage(wet,0,0);ctx.restore();}
    }
  }
  function snapshot(){return {pixels:inkCtx.getImageData(0,0,SIDE,SIDE),paper,dirty};}
  function restore(s){inkCtx.putImageData(s.pixels,0,0);paper=s.paper;dirty=s.dirty;paperPicker.value=paper;paint();update();}
  function pushHistory(stack,s){stack.push(s);if(stack.length>HISTORY_LIMIT)stack.shift();}
  function checkpoint(){pushHistory(history,snapshot());redoStack=[];}
  function remember(){if(uid){if(dirty)drafts.set(uid,{...snapshot(),color,brush,width,opacity,recent:recent.slice()});else drafts.delete(uid);}}
  const saved=uid&&drafts.get(uid);
  if(saved){inkCtx.putImageData(saved.pixels,0,0);paper=saved.paper;dirty=saved.dirty;color=saved.color;brush=saved.brush;width=saved.width;opacity=saved.opacity;recent=saved.recent||[];}
  paint();
  const brushbar=$el('div',null,'noteBrushes'),brushButtons={};
  const toolLabel=$el('p','','noteToolLabel');
  const brushHint={pen:'Trazos lisos y precisos.',marker:'Punta ancha y plana.',pencil:'Grafito suave con textura fina.',grain:'Pincel rugoso, como pastel seco.',watercolor:'Bordes suaves y color translúcido.',spray:'Pequeñas partículas de pintura.',eraser:'Borra la tinta y recupera el color del papel.',pick:'Toca cualquier color del dibujo para tomarlo.'};
  for(const [id,[symbol,label]] of Object.entries(BRUSHES)){
    const b=btn(null,'noteBrush',()=>{if(busy||stroke)return;brush=id;update();});
    b.append($el('span',symbol),$el('strong',label));brushbar.append(b);brushButtons[id]=b;
  }
  const swatches=$el('div',null,'notePalette'),recentRow=$el('div',null,'notePalette noteRecent');
  const custom=$el('div',null,'noteColorControls'),picker=$el('input'),hex=$el('input');
  picker.type='color';picker.value=color;picker.setAttribute('aria-label','Selector de color libre');
  hex.type='text';hex.maxLength=7;hex.value=color.toUpperCase();hex.spellcheck=false;hex.autocomplete='off';hex.setAttribute('aria-label','Color hexadecimal');
  const colorPreview=$el('span',null,'noteColorPreview');
  const paperPicker=$el('input');paperPicker.type='color';paperPicker.value=paper;paperPicker.setAttribute('aria-label','Color de fondo del papel');
  const rgb=$el('div',null,'noteRgb'),rgbInputs=[];
  for(const label of ['R','G','B']){
    const input=$el('input');input.type='number';input.min='0';input.max='255';input.step='1';input.inputMode='numeric';input.setAttribute('aria-label','Canal '+label);
    const l=$el('label',label);l.append(input);rgb.append(l);rgbInputs.push(input);
    input.addEventListener('change',()=>{
      if(rgbInputs.some(i=>i.value.trim()===''||!Number.isFinite(Number(i.value)))){syncColor();return;}
      chooseColor('#'+rgbInputs.map(i=>Math.round(Math.max(0,Math.min(255,Number(i.value)))).toString(16).padStart(2,'0')).join(''));
    });
  }
  function syncColor(){
    picker.value=color;hex.value=color.toUpperCase();hex.removeAttribute('aria-invalid');
    colorPreview.style.backgroundColor=color;
    rgbInputs.forEach((i,k)=>i.value=parseInt(color.slice(1+k*2,3+k*2),16));
    for(const b of [...swatches.children,...recentRow.children])b.setAttribute('aria-pressed',String(b.dataset.color===color));
  }
  function addRecent(c){
    recent=[c,...recent.filter(x=>x!==c)].slice(0,8);recentRow.replaceChildren();
    for(const x of recent)recentRow.append(swatch(x));
  }
  function chooseColor(c,record=true){
    if(busy||stroke||!/^#[0-9a-f]{6}$/i.test(c))return;
    color=c.toLowerCase();if(brush==='eraser'||brush==='pick')brush='pen';
    if(record)addRecent(color);syncColor();update();
  }
  function swatch(c){
    const b=btn(null,'noteSwatch',()=>chooseColor(c));b.dataset.color=c;b.style.setProperty('--swatch',c);
    b.setAttribute('aria-label','Color '+c);b.setAttribute('aria-pressed',String(c===color));return b;
  }
  for(const c of PALETTE)swatches.append(swatch(c));for(const c of recent)recentRow.append(swatch(c));
  picker.addEventListener('input',()=>chooseColor(picker.value,false));picker.addEventListener('change',()=>chooseColor(picker.value));
  function hexCommit(){
    let v=hex.value.trim();if(!v.startsWith('#'))v='#'+v;
    if(/^#[0-9a-f]{3}$/i.test(v))v='#'+v.slice(1).split('').map(x=>x+x).join('');
    if(/^#[0-9a-f]{6}$/i.test(v))chooseColor(v);else{hex.setAttribute('aria-invalid','true');status.textContent='Escribe un color HEX válido, por ejemplo #F28BA8.';}
  }
  hex.addEventListener('change',hexCommit);hex.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();hexCommit();}});
  const pickerLabel=$el('label','Color libre');pickerLabel.append(picker);
  const hexLabel=$el('label','HEX');hexLabel.append(hex);
  custom.append(colorPreview,pickerLabel,hexLabel,rgb);
  const paperLabel=$el('label','Papel');paperLabel.append(paperPicker);
  paperPicker.addEventListener('change',()=>{
    if(busy||stroke||paper===paperPicker.value)return;
    checkpoint();paper=paperPicker.value;dirty=true;paint();update();
  });
  const sliders=$el('div',null,'noteSliders');
  const size=$el('input'),alpha=$el('input'),sizeValue=$el('output'),alphaValue=$el('output');
  size.type='range';size.min='2';size.max='100';size.value=String(width);size.setAttribute('aria-label','Grosor del pincel');
  alpha.type='range';alpha.min='5';alpha.max='100';alpha.value=String(opacity);alpha.setAttribute('aria-label','Opacidad del pincel');
  const sizeLabel=$el('label'),alphaLabel=$el('label');
  const sizeTitle=$el('span','Grosor '),alphaTitle=$el('span','Opacidad ');sizeTitle.append(sizeValue);alphaTitle.append(alphaValue);
  sizeLabel.append(sizeTitle,size);alphaLabel.append(alphaTitle,alpha);sliders.append(sizeLabel,alphaLabel);
  size.oninput=()=>{width=Number(size.value);update();};alpha.oninput=()=>{opacity=Number(alpha.value);update();};
  const tools=$el('div',null,'noteTools noteHistory');
  const undo=btn('↶ Deshacer','secondary',()=>{if(!history.length||busy||stroke)return;pushHistory(redoStack,snapshot());restore(history.pop());});
  const redo=btn('↷ Rehacer','secondary',()=>{if(!redoStack.length||busy||stroke)return;pushHistory(history,snapshot());restore(redoStack.pop());});
  const clear=btn('Limpiar','secondary',()=>{if(!dirty||busy||stroke||!confirm('¿Limpiar el lienzo? Puedes deshacerlo.'))return;checkpoint();clearLayer(inkCtx);paper='#ffffff';paperPicker.value=paper;dirty=false;paint();update();});
  tools.append(undo,redo,clear,paperLabel);
  function encoded(){
    // Conservar el formato JPEG permitido por las reglas y ajustar la calidad al tamaño máximo.
    for(const q of [.94,.88,.80,.70,.58,.45,.32]){
      const data=canvas.toDataURL('image/jpeg',q);if(data.length<=350000&&data.startsWith('data:image/jpeg;base64,'))return data;
    }
    const small=document.createElement('canvas');small.width=small.height=480;small.getContext('2d').drawImage(canvas,0,0,480,480);
    const data=small.toDataURL('image/jpeg',.65);if(data.length<=350000)return data;throw Error('No se pudo comprimir el dibujo.');
  }
  const actions=$el('div',null,'noteActions');
  const save=btn('↓ Guardar imagen','secondary',()=>{
    if(busy||stroke||!dirty)return;
    const a=$el('a');a.href=canvas.toDataURL('image/png');a.download='pollitos-dibujito.png';document.body.append(a);a.click();a.remove();
  });
  const send=btn('Enviar dibujito ♡','primary',async()=>{
    if(!valid()||busy||!dirty||!ready||stroke)return;
    busy=true;update();
    try{
      await setDoc(own,{image:encoded(),updated:serverTimestamp()});
      if(valid()){clearLayer(inkCtx);paper='#ffffff';paperPicker.value=paper;dirty=false;history=[];redoStack=[];paint();remember();status.textContent='¡Tu dibujito llegó al rinconcito de tu '+nick(partner(name))+'!';}
    }catch(e){if(valid())status.textContent=e.code?errorText(e):e.message;}finally{busy=false;update();}
  });
  actions.append(send,save);
  function update(){
    if(!valid())return;const blocked=busy||!!stroke;
    for(const [id,b] of Object.entries(brushButtons)){b.disabled=blocked;b.setAttribute('aria-pressed',String(id===brush));}
    toolLabel.textContent=brushHint[brush];
    sizeValue.textContent=width+' px';alphaValue.textContent=opacity+'%';
    send.disabled=blocked||!ready||!dirty;save.disabled=blocked||!dirty;undo.disabled=blocked||!history.length;redo.disabled=blocked||!redoStack.length;clear.disabled=blocked||!dirty;
    for(const b of [...swatches.children,...recentRow.children])b.disabled=blocked;
    for(const i of [picker,hex,...rgbInputs,paperPicker,size,alpha])i.disabled=blocked;
    canvas.style.cursor=brush==='pick'?'copy':'crosshair';
  }
  function point(e){const r=canvas.getBoundingClientRect(),left=r.left+canvas.clientLeft,top=r.top+canvas.clientTop;
    return {x:Math.max(0,Math.min(SIDE,(e.clientX-left)*SIDE/canvas.clientWidth)),y:Math.max(0,Math.min(SIDE,(e.clientY-top)*SIDE/canvas.clientHeight)),pressure:e.pointerType==='pen'&&e.pressure>0?e.pressure:0.5};
  }
  function circle(x,y,r,fill){wetCtx.fillStyle=fill;wetCtx.beginPath();wetCtx.arc(x,y,Math.max(.35,r),0,Math.PI*2);wetCtx.fill();}
  function random(s){s.seed=(Math.imul(s.seed,1664525)+1013904223)>>>0;return s.seed/4294967296;}
  function stamp(p,s){
    const w=s.width*(.65+p.pressure*.7),r=w/2,c=s.color;
    wetCtx.save();
    if(s.brush==='marker'){
      wetCtx.translate(p.x,p.y);wetCtx.rotate(-Math.PI/5);wetCtx.fillStyle=c;wetCtx.fillRect(-w*.57,-w*.24,w*1.14,w*.48);
    }else if(s.brush==='watercolor'){
      const g=wetCtx.createRadialGradient(p.x,p.y,0,p.x,p.y,r*1.15);
      g.addColorStop(0,c+'a0');g.addColorStop(.58,c+'55');g.addColorStop(1,c+'00');circle(p.x,p.y,r*1.15,g);
    }else if(['pencil','grain','spray'].includes(s.brush)){
      const grain=s.brush==='grain',spray=s.brush==='spray';
      const dots=spray?Math.ceil(w*1.8):grain?Math.ceil(w*2.4):Math.ceil(w*1.5);
      for(let i=0;i<dots;i++){
        const theta=random(s)*Math.PI*2,dist=Math.sqrt(random(s))*r*(spray?1.3:1);
        wetCtx.globalAlpha=spray?.12+random(s)*.35:grain?.18+random(s)*.65:.12+random(s)*.45;
        circle(p.x+Math.cos(theta)*dist,p.y+Math.sin(theta)*dist,(grain?.5+random(s)*Math.max(.8,w*.055):.35+random(s)*Math.max(.6,w*.025)),c);
      }
    }else circle(p.x,p.y,r,s.brush==='eraser'?'#000000':c);
    wetCtx.restore();
  }
  function segment(p,s){
    const a=s.p,dx=p.x-a.x,dy=p.y-a.y,dist=Math.hypot(dx,dy);
    const step=Math.max(.8,s.width*(['pen','eraser','marker'].includes(s.brush)?.12:.19));
    const n=Math.max(1,Math.ceil(dist/step));
    for(let i=1;i<=n;i++){const t=i/n;stamp({x:a.x+dx*t,y:a.y+dy*t,pressure:a.pressure+(p.pressure-a.pressure)*t},s);}
    s.p=p;
  }
  canvas.addEventListener('pointerdown',e=>{
    if(!valid()||busy||stroke||e.button!==0)return;e.preventDefault();const p=point(e);
    if(brush==='pick'){
      const v=ctx.getImageData(Math.min(SIDE-1,Math.floor(p.x)),Math.min(SIDE-1,Math.floor(p.y)),1,1).data;
      chooseColor('#'+Array.from(v.slice(0,3),x=>x.toString(16).padStart(2,'0')).join(''));return;
    }
    checkpoint();clearLayer(wetCtx);
    stroke={id:e.pointerId,p,color,width,brush,alpha:opacity/100*(brush==='marker'?.76:brush==='watercolor'?.52:1),seed:(Math.random()*4294967296)>>>0};
    canvas.setPointerCapture(e.pointerId);stamp(p,stroke);paint();update();
  });
  canvas.addEventListener('pointermove',e=>{
    if(!stroke||stroke.id!==e.pointerId||busy)return;e.preventDefault();
    const samples=e.getCoalescedEvents?.()||[];for(const sample of samples.length?samples:[e])segment(point(sample),stroke);paint();
  });
  function end(e){
    if(stroke?.id!==e.pointerId)return;
    if(e.type==='pointerup')segment(point(e),stroke);
    inkCtx.save();inkCtx.globalAlpha=stroke.alpha;inkCtx.globalCompositeOperation=stroke.brush==='eraser'?'destination-out':'source-over';inkCtx.drawImage(wet,0,0);inkCtx.restore();
    clearLayer(wetCtx);stroke=null;dirty=true;paint();update();
  }
  for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,end);
  const colors=$el('details',null,'noteColorPanel');colors.open=true;
  colors.append($el('summary','Colores y tonos'),swatches,custom,$el('small','Colores recientes'),recentRow);
  const advanced=$el('details',null,'noteAdvanced');advanced.open=true;
  advanced.append($el('summary','Grosor, opacidad y papel'),sliders,tools);
  panel.append($el('h3','Un papelito para tu '+nick(partner(name))),$el('p','Tu pequeño estudio de dibujo ♡','quiet'),brushbar,toolLabel,canvas,colors,advanced,actions,status);
  host.append(panel,received,sent);syncColor();update();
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
  return ()=>{remember();active=false;for(const stop of stops)stop();};
}
