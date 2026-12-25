import {getAuth} from 'https://www.gstatic.com/firebasejs/12.11.0/firebase-auth.js';
import {getFirestore,doc,collection,onSnapshot,runTransaction,setDoc,deleteDoc,serverTimestamp,query,orderBy,limit,updateDoc,deleteField,getDocsFromServer,getDocFromServer,startAfter} from 'https://www.gstatic.com/firebasejs/12.11.0/firebase-firestore.js';
import {progressBar,remaining} from './reward-ui.js?v=3.5.0';
import {miniCycle,nextMiniLevel,claimWorldMini,prizeFor,claimEndless,startDriveRun} from './world.js?v=3.5.0';
import {coinArt,catArt} from './world-art.js?v=3.5.0';
const BANK={probable:["¿Quién es más probable que se quede dormido durante una película?","¿Quién es más probable que se coma las papitas del otro?","¿Quién es más probable que organice una cita sorpresa?","¿Quién es más probable que se ría en un momento inoportuno?","¿Quién es más probable que guarde todos los boletitos de sus citas?","¿Quién es más probable que se pierda aunque lleve el GPS?","¿Quién es más probable que empiece a bailar sin música?","¿Quién es más probable que mande un mensaje de buenos días primero?","¿Quién es más probable que adopte otro gatito?","¿Quién es más probable que se emocione por un postre?","¿Quién es más probable que haga mil fotos en una salida?","¿Quién es más probable que quiera quedarse cinco minutos más abrazados?","¿Quién es más probable que invente un nuevo apodo?","¿Quién es más probable que cante a todo pulmón en el coche?","¿Quién es más probable que compre un regalito sin motivo?","¿Quién es más probable que quiera repetir su cita favorita?","¿Quién es más probable que se quede viendo memes hasta tarde?","¿Quién es más probable que haga una receta nueva?","¿Quién es más probable que recuerde un detalle pequeñito de una cita?","¿Quién es más probable que proponga un viaje espontáneo?","¿Quién es más probable que haga una playlist para el otro?","¿Quién es más probable que quiera una noche de películas?","¿Quién es más probable que improvise un picnic?","¿Quién es más probable que haga un dibujo para el otro?","¿Quién es más probable que se ponga sentimental con una canción?","¿Quién es más probable que quiera compartir el último bocado?","¿Quién es más probable que prepare el desayuno para los dos?","¿Quién es más probable que recuerde una broma de hace meses?","¿Quién es más probable que decore todo para Navidad?","¿Quién es más probable que se invente un juego para pasar el rato?"],prefieres:[["Una tarde de picnic","Una noche de películas"],["Viajar a la playa","Viajar a un bosque"],["Cocinar juntos","Salir a probar un restaurante"],["Un abrazo larguísimo","Muchos besitos"],["Una carta escrita a mano","Una playlist dedicada"],["Ver el amanecer juntos","Ver las estrellas juntos"],["Una cita sorpresa","Planear la cita juntos"],["Helado","Pastel de chocolate"],["Una tarde de videojuegos","Una tarde de juegos de mesa"],["Pijamada con películas","Salir a caminar de noche"],["Un viaje espontáneo","Un viaje bien planeado"],["Adoptar un gatito","Adoptar un perrito"],["Fotos espontáneas","Fotos con poses divertidas"],["Hacer una manualidad","Pintar un cuadro juntos"],["Un concierto","Una feria"],["Desayuno en cama","Cena a la luz de las velas"],["Un día sin celular juntos","Un maratón de series juntos"],["Un regalo hecho a mano","Una experiencia sorpresa"],["Cafecito en lluvia","Heladito en el sol"],["Una casita en el bosque","Un departamento con vista a la ciudad"],["Pizza","Tacos"],["Un paseo en bici","Un paseo a pie"],["Una comedia romántica","Una película de aventuras"],["Aprender a bailar juntos","Aprender a cocinar juntos"],["Un álbum impreso","Un video de recuerdos"],["Una cita elegante","Una cita en pijama"],["Una tarde en una librería","Una tarde en una cafetería"],["Un ramo de flores","Una cajita de dulces"],["Una noche de karaoke","Una tarde de dibujo"],["Repetir nuestra primera cita","Inventar una tradición nueva"]]};
// Se agregan preguntas después de las originales.
BANK.probable.push(...["¿Quién es más probable que se queme la lengua con el café?","¿Quién es más probable que olvide dónde dejó sus llaves?","¿Quién es más probable que se ría al tratar de mantener una cara seria?","¿Quién es más probable que haga una lista para empacar?","¿Quién es más probable que quiera probar un sabor de helado extraño?","¿Quién es más probable que se aprenda el nombre de un animal desconocido?","¿Quién es más probable que se emocione con un atardecer?","¿Quién es más probable que se tarde más eligiendo una película?","¿Quién es más probable que lea las instrucciones antes de jugar?","¿Quién es más probable que guarde una caja bonita para reutilizarla?","¿Quién es más probable que lleve un suéter aunque haga calor?","¿Quién es más probable que invente una canción con el nombre del otro?","¿Quién es más probable que se ponga a ordenar durante una llamada?","¿Quién es más probable que se anime a cantar en un escenario?","¿Quién es más probable que quiera plantar un árbol?","¿Quién es más probable que haga un picnic en la sala?","¿Quién es más probable que tome una siesta de cinco minutos y duerma una hora?","¿Quién es más probable que sepa encontrar las mejores ofertas?","¿Quién es más probable que quiera aprender un idioma nuevo?","¿Quién es más probable que comience a dibujar en una servilleta?","¿Quién es más probable que se acuerde de una frase de una película?","¿Quién es más probable que prefiera el asiento de la ventana?","¿Quién es más probable que quiera explorar una tienda de antigüedades?","¿Quién es más probable que se atreva a bailar en la lluvia?","¿Quién es más probable que mande un audio larguísimo?","¿Quién es más probable que sepa improvisar una cena con lo que haya?","¿Quién es más probable que ponga nombres a las plantas?","¿Quién es más probable que quiera decorar la casa por cada estación?","¿Quién es más probable que se vuelva amigo de un perro en la calle?","¿Quién es más probable que termine un rompecabezas sin ayuda?","¿Quién es más probable que se quede mirando las estrellas?","¿Quién es más probable que tenga una colección de objetos pequeños?","¿Quién es más probable que quiera construir una casa de cartón?","¿Quién es más probable que lleve snacks a todas partes?","¿Quién es más probable que se pierda en una librería?","¿Quién es más probable que invente una contraseña ridícula para un juego?","¿Quién es más probable que haga una broma con una voz de caricatura?","¿Quién es más probable que aprenda un truco de magia?","¿Quién es más probable que se meta a una piscina aunque esté fría?","¿Quién es más probable que prepare una bebida con demasiados ingredientes?","¿Quién es más probable que se emocione al ver una tienda de juguetes?","¿Quién es más probable que olvide el título de una canción que le encanta?","¿Quién es más probable que quiera viajar sin itinerario?","¿Quién es más probable que proponga un reto de cocina?","¿Quién es más probable que lleve una cámara a un paseo?","¿Quién es más probable que haga un regalo con materiales reciclados?","¿Quién es más probable que sepa armar una tienda de campaña?","¿Quién es más probable que quiera probar una comida muy picante?","¿Quién es más probable que se duerma escuchando lluvia?","¿Quién es más probable que termine de leer un libro en un día?","¿Quién es más probable que se haga fan de una nueva serie primero?","¿Quién es más probable que se anime a patinar?","¿Quién es más probable que quiera un cuarto secreto en su casa?","¿Quién es más probable que haga un dibujo gracioso del otro?","¿Quién es más probable que sepa resolver un acertijo complicado?","¿Quién es más probable que se acuerde de llevar paraguas?","¿Quién es más probable que quiera visitar un acuario?","¿Quién es más probable que prepare una sorpresa de papel?","¿Quién es más probable que invente un juego con los objetos de la mesa?","¿Quién es más probable que proponga celebrar un logro pequeño?","¿Quién es más probable que quiera aprender a tocar un instrumento?","¿Quién es más probable que se ponga a cantar mientras cocina?","¿Quién es más probable que se lleve una manta al sofá?","¿Quién es más probable que organice una búsqueda del tesoro?","¿Quién es más probable que se anime a hacer un cosplay?","¿Quién es más probable que prefiera desayunar algo dulce?","¿Quién es más probable que sepa imitar a un personaje?","¿Quién es más probable que quiera construir una maqueta?","¿Quién es más probable que se emocione con una carta escrita a mano?","¿Quién es más probable que quiera visitar un observatorio?","¿Quién es más probable que sepa escoger una canción para cada ocasión?","¿Quién es más probable que compre una planta por su maceta?","¿Quién es más probable que quiera hacer una noche de cuentos?","¿Quién es más probable que se atreva a probar una atracción nueva?","¿Quién es más probable que haga un collage de fotos?","¿Quién es más probable que le dé personalidad a los objetos de la casa?","¿Quién es más probable que quiera tener una biblioteca gigante?","¿Quién es más probable que invente un nuevo postre?","¿Quién es más probable que quiera preparar una fiesta temática?","¿Quién es más probable que termine bailando con una escoba?"]);
BANK.prefieres.push(...[["Un jardín con mariposas","Una terraza con estrellas"],["Una cafetería temática","Una librería escondida"],["Hacer cerámica","Pintar una maceta"],["Un desayuno sorpresa","Una merienda sorpresa"],["Una caminata por un pueblo","Una visita a un museo"],["Aprender fotografía","Aprender a tocar guitarra"],["Un pastel decorado por nosotros","Galletas de formas extrañas"],["Una casa junto al lago","Una casa entre montañas"],["Un día de nieve","Un día de primavera"],["Hacer un collage","Editar un video juntos"],["Una noche de linternas","Una noche de velas"],["Viajar en tren","Viajar en autobús"],["Una piscina de pelotas","Un castillo inflable"],["Una feria de comida","Una feria de libros"],["Un picnic bajo un árbol","Un picnic en la sala"],["Un cuarto lleno de plantas","Un cuarto lleno de cuadros"],["Preparar ramen","Preparar sushi"],["Una fiesta de disfraces","Una fiesta de pijamas"],["Un concierto al aire libre","Un musical"],["Una carta en una botella","Una carta en una caja de recuerdos"],["Un paseo en barco","Una vuelta en rueda de la fortuna"],["Una noche de acertijos","Una noche de juegos cooperativos"],["Una cobija enorme","Dos cobijas suaves"],["Ver luciérnagas","Ver estrellas fugaces"],["Aprender origami","Aprender bordado"],["Una tarde de spa casero","Una tarde de repostería"],["Helado de mango","Helado de chocolate"],["Una casa con chimenea","Una casa con jardín"],["Un acuario","Un planetario"],["Un rompecabezas gigante","Un set de bloques"],["Comprar una planta","Comprar un cuadro"],["Un paseo al amanecer","Un paseo al atardecer"],["Una película sin saber nada","Una película favorita de siempre"],["Cantar a dúo","Bailar a dúo"],["Un muñeco hecho a mano","Un dibujo enmarcado"],["Un día con ropa combinada","Un día con disfraces sorpresa"],["Una aventura en un bosque","Una aventura en una cueva de cristal"],["Una cama de nubes","Una hamaca de estrellas"],["Un patito mascota","Un conejito mascota"],["Hacer una pizza con formas","Hacer pan de colores"],["Un chocolate caliente","Un té de frutas"],["Un tren en miniatura","Una casa de muñecas"],["Una terraza con telescopio","Un patio con trampolín"],["Un paseo en globo","Un paseo en teleférico"],["Un día de voluntariado","Un día plantando árboles"],["Una sesión de fotos divertida","Una sesión de fotos elegante"],["Un libro de aventuras","Un libro de misterios"],["Una tarde sin hablar","Una tarde de historias"],["Un reloj que pare el tiempo","Un mapa que muestre tesoros"],["Una puerta a una playa","Una puerta a un bosque"],["Una manta con nuestros dibujos","Una taza con nuestros nombres"],["Una cena en casa con luces","Una cena en una terraza"],["Una biblioteca mágica","Un invernadero mágico"],["Un carrusel","Un laberinto de espejos"],["Una sorpresa pequeña cada día","Una sorpresa grande cada mes"],["Un paseo en patines","Un paseo en bici tándem"],["Hacer una playlist de baile","Hacer una playlist tranquila"],["Un café con arte de gatito","Un postre con arte de gatito"],["Una noche de cometas","Una tarde de burbujas"],["Aprender a hacer velas","Aprender a hacer jabones"],["Un mural en la pared","Un techo pintado"],["Una casa del árbol","Una cabaña de piedra"],["Un concurso de mímica","Un concurso de dibujo"],["Un día de fotografías analógicas","Un día de videos cortitos"],["Un desayuno de pan dulce","Un desayuno de fruta"],["Una noche de chocolate","Una noche de palomitas"],["Una búsqueda del tesoro en casa","Una búsqueda del tesoro en el parque"],["Un regalo escondido","Una nota escondida"],["Una habitación de colores pastel","Una habitación de tonos naturales"],["Una tarde en un taller de arte","Una tarde en una pista de patinaje"],["Una mascota con sombrero","Una mascota con bufanda"],["Un parque de flores","Un parque de fuentes"],["Un viaje a un lugar silencioso","Un viaje a un lugar lleno de música"],["Cocinar con un ingrediente sorpresa","Cocinar siguiendo una receta antigua"],["Un cuento escrito juntos","Una canción escrita juntos"],["Un calendario de aventuras","Un mapa de recuerdos"],["Una casa de cristal","Una casa de madera"],["Un puente de luces","Un camino de flores"],["Un festival de papalotes","Un festival de faroles"],["Una isla flotante","Un castillo en las nubes"]]);
import {arcadeInfo,arcadeIds,arcadeIcon,startArcade,endlessIds,endlessPrize} from './arcade-games.js?v=3.5.0';
const miniIds=['memory','harvest','sequence','puzzle','math','colors',...arcadeIds];
const INFO={nota:['✏️','Dibujitos','Un pequeño estudio para pintar y mandarnos cariño.'],probable:['👀','¿Quién es más probable que…?','Elijamos a uno de los dos y descubramos si coincidimos.'],prefieres:['💞','¿Qué prefieres?','Dos opciones, nuestras respuestas y una sorpresa.'],memory:['🌟','Memoria de frutas','Cada nivel añade parejas y aumenta el premio.'],harvest:['🥑','Cosecha rápida','Encuentra las frutas entre más casillas.'],sequence:['','Secuencia de frutas','Recordemos una secuencia cada vez más larga.'],puzzle:['','Rompecabezas','Deslicemos las piezas hasta ordenarlas.'],math:['','Fruticuentas','Operaciones aleatorias y dificultad creciente.'],colors:['','Ojo de gato','Encuentra el color diferente.']};
for(const [id,[title,desc]] of Object.entries(arcadeInfo))INFO[id]=['',title,desc];
const gameDrawings={
 sequence:'<g stroke="#654b4b" stroke-width="2" stroke-linejoin="round"><rect x="4" y="4" width="14" height="14" rx="4" fill="#b0c78b"/><rect x="22" y="4" width="14" height="14" rx="4" fill="#edb8bc"/><rect x="4" y="22" width="14" height="14" rx="4" fill="#f4ce7e"/><rect x="22" y="22" width="14" height="14" rx="4" fill="#b9add9"/><path d="M9 11h4m14 0h4M9 29h4m14 0h4" stroke="#fff7df" stroke-width="3"/></g>',
 puzzle:'<g stroke="#654b4b" stroke-width="2" stroke-linejoin="round"><path d="M5 5H20V12Q28 8 28 15Q28 22 20 18V35H5V24Q13 27 13 20Q13 13 5 16Z" fill="#b5cba0"/><path d="M20 5H35V35H20V18Q28 22 28 15Q28 8 20 12Z" fill="#f1c4a8"/><path d="M27 28h3" stroke="#fff5de"/></g>',
 math:'<g stroke="#654b4b" stroke-width="2" stroke-linejoin="round"><rect x="7" y="3" width="26" height="34" rx="6" fill="#e7bac5"/><rect x="12" y="8" width="16" height="9" rx="2" fill="#fff4dc"/><path d="M14 24h5m-2.5-2.5v5M23 24h5M14 31h5m4-2 5 4m0-4-5 4" fill="none" stroke-linecap="round"/></g>',
 colors:'<g stroke="#654b4b" stroke-width="1.7"><rect x="4" y="4" width="14" height="14" rx="4" fill="#a8cba6"/><rect x="22" y="4" width="14" height="14" rx="4" fill="#a8cba6"/><rect x="4" y="22" width="14" height="14" rx="4" fill="#a8cba6"/><rect x="22" y="22" width="14" height="14" rx="4" fill="#83b58d"/><path d="m26 29 3 3 5-6" stroke="#fff5df" fill="none" stroke-width="2.5"/></g>'
};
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
function when(data){const ms=data?.updated?.toMillis?.();return ms?new Date(ms).toLocaleString('es-MX',{timeZone:'America/Mexico_City',day:'numeric',month:'short',year:'numeric',hour:'numeric',minute:'2-digit'}):'';}
const seenMemory=new Map();
function seen(name){try{return Number(localStorage.getItem('pollitos.note.seen.'+name)||seenMemory.get(name)||0);}catch{return seenMemory.get(name)||0;}}
function markSeen(name,data){const ms=data?.updated?.toMillis?.()||0;if(ms<=seen(name))return;seenMemory.set(name,ms);try{localStorage.setItem('pollitos.note.seen.'+name,String(ms));}catch{}}
export function openNoteHome(root,name){
 let active=true,items=[],legacy=null;const db=getFirestore(),uid=getAuth().currentUser?.uid,who=partner(name);
 const valid=()=>active&&getAuth().currentUser?.uid===uid;
 function draw(){
  if(!valid())return;
  const rows=[...items,...(legacy&&!legacy.galleryId&&!items.some(d=>d.id==='legacy-'+who)?[{...legacy,author:who,id:'legacy-'+who}]:[])].sort((a,b)=>(b.updated?.toMillis?.()||0)-(a.updated?.toMillis?.()||0)).slice(0,6);
  root.replaceChildren();root.hidden=!rows.length;if(!rows.length)return;
  const unseen=rows.filter(d=>d.author===who&&(d.updated?.toMillis?.()||0)>seen(name));
  const head=$el('div',null,'recentDrawHeading');head.append($el('h2',unseen.length?'¡Dibujitos nuevos de tu '+nick(who)+'! ♡':'Nuestros dibujitos recientes ♡'));
  const gallery=$el('button','Ver galería ↗','secondary');gallery.type='button';gallery.dataset.go='pareja';gallery.dataset.game='galeria';head.append(gallery);
  const strip=$el('div',null,'recentDrawStrip');
  for(const d of rows){const pic=photo(d);if(!pic)continue;pic.alt='Dibujo de '+d.author;pic.loading='lazy';
   const tile=btn(null,'recentDrawCard',()=>{if(!valid())return;const dialog=$el('dialog',null,'noteViewer');dialog.append(btn('Cerrar ×','secondary',()=>dialog.close()),photo(d),$el('p',d.author+' · '+when(d),'quiet'));dialog.addEventListener('close',()=>dialog.remove(),{once:true});document.body.append(dialog);dialog.showModal();});
   tile.append(pic,$el('strong',d.author===name?'Tú':d.author),$el('small',when(d)));if(unseen.includes(d))tile.append($el('span','Nuevo','recentDrawNew'));strip.append(tile);}
  root.append(head,strip);
  if(unseen.length)root.append(btn('Marcar como vistos','secondary',()=>{for(const d of unseen)markSeen(name,d);draw();}));
 }
 const stops=[onSnapshot(query(collection(db,'galeriaDibujos'),orderBy('updated','desc'),limit(6)),{includeMetadataChanges:true},s=>{if(valid()&&fresh(s)){items=s.docs.map(d=>({...d.data(),id:d.id}));draw();}},()=>{}),
 onSnapshot(doc(db,'dibujitos',who),{includeMetadataChanges:true},s=>{if(valid()&&fresh(s)){legacy=s.data()||null;draw();}},()=>{})];
 return ()=>{active=false;stops.forEach(stop=>stop());};
}
export function openGames(root,name,entry=null,section='juegos',navigate=()=>{}){
 const couple=section==='pareja',allowed=couple?['nota','probable','prefieres']:miniIds,backLabel=couple?'← Solo nosotros':'← Todos los juegos';
 const db=getFirestore(),uid=getAuth().currentUser?.uid;let active=true,cleanup=null;
 const valid=()=>active&&getAuth().currentUser?.uid===uid;
 function close(){cleanup?.();cleanup=null;}
 function motion(){if(!matchMedia('(prefers-reduced-motion: reduce)').matches)root.animate([{opacity:.35,transform:'translateY(4px)'},{opacity:1,transform:'none'}],{duration:190,easing:'ease-out'});}
 function gameIcon(id) {
   const icon = $el('span', INFO[id][0], 'gameIcon');
   if(arcadeIds.includes(id))icon.innerHTML=arcadeIcon(id);else if(gameDrawings[id])icon.innerHTML='<svg viewBox="0 0 40 40" aria-hidden="true">'+gameDrawings[id]+'</svg>';
   icon.setAttribute('aria-hidden', 'true');
   return icon;
 }
 function gameHeading(id) {
   const title = $el('h2', null, 'gameHeading');
   title.append($el('span', INFO[id][1]), gameIcon(id));
   return title;
 }
 let mode=['levels','endless'].includes(history.state?.mode)?history.state.mode:'all';
 function menu(){
  close();root.replaceChildren();
  const grid=$el('div',null,'gameList illustratedGameList'+(couple?' coupleActivities':''));
  if(!couple){
   const filters=$el('div',null,'noteTabs gameFilters');
   for(const [id,label] of [['all','Todos'],['levels','Por niveles'],['endless','Infinitos']]){
    const option=btn(label,'noteTab',()=>{mode=id;history.replaceState({...history.state,mode},'');menu();});
    option.setAttribute('aria-pressed',String(mode===id));filters.append(option);
   }
   root.append(filters);
  }
  for(const id of allowed){
   if(!couple&&mode!=='all'&&endlessIds.includes(id)!==(mode==='endless'))continue;
   const [,title,description]=INFO[id];
   const b=btn(null,'gameTile',()=>{navigate(id);open(id);window.scrollTo(0,0);});
   const words=$el('span');words.append($el('b',title));
   if(couple)words.append($el('small',description));
   b.setAttribute('aria-label',title+' · '+description);
   b.append(gameIcon(id),words);grid.append(b);
  }
  root.append(grid);motion();
 }
 function returnToList(){
  if(history.state?.fromList){history.back();return;}
  if(history.state?.game)history.replaceState({section},'');
  menu();
 }
 function note(tab='editor',id=null){if(!valid())return;close();root.replaceChildren(btn(backLabel,'back',returnToList),gameHeading('nota'));
  const tabs=$el('div',null,'noteTabs'),body=$el('div');
  for(const [key,label] of [['editor','✎ Dibujar'],['drafts','▤ Bocetos'],['gallery','♡ Galería']]){const b=btn(label,'noteTab',()=>note(key));b.setAttribute('aria-pressed',String(tab===key));if(tab===key)b.disabled=true;tabs.append(b);}
  root.append(tabs,body);
  cleanup=tab==='editor'?drawing(body,db,name,valid,id,()=>note('drafts')):tab==='drafts'?draftList(body,uid,valid,x=>note('editor',x)):gallery(body,db,name,valid);motion();}
 function open(id){if(!allowed.includes(id))return menu();if(id==='nota')return note();if(!valid())return;close();root.replaceChildren(btn(backLabel,'back',returnToList),gameHeading(id));const body=$el('div');root.append(body);cleanup=endlessIds.includes(id)?endlessGame(body,id,valid):miniIds.includes(id)?progressGame(body,id,valid):roundGame(body,db,name,id,valid);motion();}
 if(couple&&entry==='galeria')note('gallery');else if(allowed.includes(entry))open(entry);else menu();return ()=>{active=false;close();};
}

function endlessGame(host,id,parentValid){
 const db=getFirestore(),uid=getAuth().currentUser?.uid,valid=()=>active&&parentValid();
 let active=true,wallet=null,ready=false,playing=false,starting=false,paying=false,pending=null,arcadeStop=null,run=null,points=0,earned=0,fxTimer=0,tipTimer=0,lastSavedSeq=0;
 const panel=$el('article',null,'gamePanel miniPanel illustratedMini cleanMini endlessMini'),top=$el('div',null,'endlessTop'),score=$el('strong','0','endlessScore'),cash=$el('strong','0','endlessCash'),flash=$el('span','','endlessFlash'),status=$el('p','','gameFeedback'),board=$el('div',null,'miniGrid progressiveGrid arcadeBoard'),row=$el('div',null,'miniControls');
 const scoreBox=$el('div',null,'endlessStat'),moneyBox=$el('div',null,'endlessStat');scoreBox.append($el('span','★'),score);const coin=$el('span',null,'endlessCoin');coin.innerHTML=coinArt();moneyBox.append(coin,cash,flash);top.append(scoreBox,moneyBox);
 const preview=$el('div',null,'miniIntro'),pic=$el('div',null,'miniPreview'),icon=$el('div',null,'miniPreviewIcon');pic.innerHTML=catArt({shape:'avocado',color:'#8eae70'});icon.innerHTML=arcadeIcon(id);preview.append(pic,icon);board.hidden=true;
 const iconSvg=kind=>'<svg viewBox="0 0 40 40" aria-hidden="true"><g stroke="#654b4b" stroke-width="3" fill="none" stroke-linejoin="round" stroke-linecap="round">'+(kind==='play'?'<path d="M15 8L32 20 15 32Z" fill="#fff8e7"/>':kind==='stop'?'<rect x="10" y="10" width="20" height="20" rx="4" fill="#fff8e7"/>':'<path d="M5 19 20 6l15 13M10 17v17h20V17M17 34V24h6v10"/>')+'</g></svg>';
 const play=btn(null,'miniControl miniPlay',()=>playing?arcadeStop?.finish?.():start()),home=$el('button',null,'miniControl miniHome'),retry=btn('Reintentar cobro','primary',()=>save());
 home.type='button';home.dataset.go='mundo';home.innerHTML=iconSvg('home');home.setAttribute('aria-label','Nuestro mundito');home.title='Nuestro mundito';retry.hidden=true;row.append(home,play,retry);panel.append(top,preview,status,board,row);host.append(panel);
 function mode(kind,label){play.innerHTML=iconSvg(kind);play.title=label;play.setAttribute('aria-label',label);}
 mode('play','Jugar');play.disabled=true;
 function display(n,animate=true){const amount=endlessPrize(id,n),delta=amount-earned;points=n;earned=amount;score.textContent=String(n);cash.textContent=String(amount);if(delta>0&&animate){flash.textContent='+'+delta;flash.classList.remove('coinTick');void flash.offsetWidth;flash.classList.add('coinTick');clearTimeout(fxTimer);fxTimer=setTimeout(()=>{flash.textContent='';flash.classList.remove('coinTick');},650);}}
 async function start(){if(!valid()||!ready||playing||starting||paying||pending||!wallet)return;arcadeStop?.();clearTimeout(tipTimer);run={seq:Math.max(lastSavedSeq,wallet.arcadeRuns?.[uid]?.seq||0)+1,id:globalThis.crypto?.randomUUID?.()||Array.from({length:32},()=>Math.floor(Math.random()*16).toString(16)).join('')};if(id==='drive'){starting=true;play.disabled=true;home.disabled=true;status.textContent='Preparando partida…';try{await startDriveRun(run);}catch(e){if(valid()){status.textContent=e.code==='permission-denied'?'Publica las reglas 3.3.9 para jugar Colinas.':e.message||'No se pudo iniciar.';play.disabled=!ready;home.disabled=false;}return;}finally{starting=false;}if(!valid())return;play.disabled=false;}playing=true;earned=0;display(0,false);preview.hidden=true;board.hidden=false;retry.hidden=true;status.textContent='';mode('stop','Terminar y cobrar');home.disabled=true;
  arcadeStop=startArcade({id,level:1,board,progress:()=>{},win:()=>{},lose:()=>{},status,onScore:(n)=>display(n),onEnd:end});const tip=$el('small',arcadeInfo[id][1],'arcadeTip');board.append(tip);tipTimer=setTimeout(()=>tip.remove(),2400);
 }
 function end(n){if(!valid()||!playing)return;playing=false;arcadeStop=null;display(n,false);mode('play','Otra partida');play.disabled=true;if(!n){status.textContent='Inténtalo de nuevo';play.disabled=!ready;home.disabled=false;return;}pending={n,run};save();}
 async function save(){if(!valid()||!pending||paying)return;paying=true;retry.hidden=true;play.disabled=true;status.textContent='Guardando…';try{const amount=await claimEndless(id,pending.n,pending.run);if(!valid())return;lastSavedSeq=pending.run.seq;pending=null;status.textContent='✓ +'+amount;moneyBox.classList.add('endlessPaid');clearTimeout(fxTimer);fxTimer=setTimeout(()=>moneyBox.classList.remove('endlessPaid'),650);}catch(e){if(valid()){status.textContent=e.message||'No se pudo cobrar';retry.hidden=false;}}finally{paying=false;if(valid()){play.disabled=!ready||!!pending;home.disabled=!!pending;}}}
 const stop=onSnapshot(doc(db,'mundo','cartera'),{includeMetadataChanges:true},snap=>{if(!valid()||!fresh(snap))return;wallet=snap.data()||null;ready=!!wallet;if(!playing&&!starting&&!pending&&!paying){play.disabled=!ready;if(!ready)status.textContent='Abre nuestro mundo';}},()=>{if(valid()){ready=false;if(!playing)play.disabled=true;}});
 return()=>{active=false;arcadeStop?.();stop();clearTimeout(fxTimer);clearTimeout(tipTimer);};
}

function progressGame(host,id,parentValid){
 let active=true,level=1,ready=false,busy=false,won=false,locked=false,token=0,timers=[],interval=null,score=0,deadline=0,wallet=null,walletLoaded=false,goal=1,advancing=false,autoBlocked=false,playing=false,roundAnchor=null,awaitNext=null,arcadeStop=null;
 const valid=()=>active&&parentValid(),panel=$el('article',null,'gamePanel miniPanel'),heading=$el('h3','Cargando nuestro progreso…'),status=$el('p','','gameFeedback'),board=$el('div',null,'miniGrid progressiveGrid'),row=$el('div',null,'group');
 const goalBox=$el('div',null,'gameGoal'),harvestTarget=$el('div',null,'harvestTarget');harvestTarget.hidden=true;
 function updateGoal(n=score,total=goal,label='Meta'){const v=Math.max(0,Math.min(n,total));let caption=goalBox.firstElementChild,bar=goalBox.lastElementChild;if(!caption||caption===bar){caption=$el('small');bar=progressBar(label,v,total);goalBox.replaceChildren(caption,bar);}caption.textContent=label+' · '+v+'/'+total;bar.setAttribute('aria-label',label);bar.setAttribute('aria-valuemax',String(total));bar.setAttribute('aria-valuenow',String(v));bar.firstElementChild.style.width=100*v/Math.max(1,total)+'%';}
 function updateClaim(){
  if(!valid()||!won||advancing||busy)return;
  if(!walletLoaded||!wallet){claim.hidden=false;claim.disabled=true;claim.textContent='Sin conexión';return;}
  const cycle=miniCycle(wallet);
  if(roundAnchor!==null&&cycle.anchor!==roundAnchor){restartCycle();return;}
  const already=(cycle.levels[id]||0)>=level;
  if(already){advance(false,0);return;}
  claim.disabled=false;claim.hidden=!autoBlocked;claim.textContent=autoBlocked?'Reintentar cobro':'Cobrando…';
  if(!autoBlocked)pay();
 }
 function celebrate(amount){const fx=$el('div',null,'miniVictory');fx.setAttribute('role','status');const art=$el('div',null,'miniVictoryCat');art.innerHTML=catArt();const value=$el('strong',amount?'+'+amount:'✓');if(amount){const icon=$el('span');icon.innerHTML=coinArt();value.prepend(icon);}fx.append(art,value);for(let i=0;amount&&i<9;i++){const c=$el('span',null,'miniFlyingCoin');c.innerHTML=coinArt();c.style.setProperty('--dx',Math.round(Math.cos(i*2.4)*100)+'px');c.style.setProperty('--dy',Math.round(Math.sin(i*2.4)*85-45)+'px');c.style.animationDelay=(i*35)+'ms';fx.append(c);}panel.append(fx);return fx;}
 function renderLevel(){heading.replaceChildren();const badge=$el('strong','Nv. '+level),cash=$el('span',null,'miniPrize');cash.innerHTML=coinArt();cash.append($el('b',String(prize())));heading.append(badge,cash);updateCycle();}
 function updateCycle(){const cycle=miniCycle(wallet);cycleText.textContent=cycle.end?'↻ '+remaining(Math.max(0,cycle.end-Date.now())):'↻ 7 días';cycleText.title='Renovación del ciclo de minijuegos';}
 function restartCycle(){clear();won=false;playing=false;autoBlocked=false;awaitNext=null;claim.hidden=true;level=nextMiniLevel(wallet,id);status.textContent='Nuevo ciclo';start();}
 function advance(paid,amount){if(advancing||!valid())return;advancing=true;won=false;playing=false;claim.hidden=true;startBtn.disabled=true;const completed=level,anchor=roundAnchor,fx=celebrate(amount);status.textContent=paid?'':'Nivel ya cobrado';later(()=>{fx.remove();advancing=false;awaitNext={completed,anchor};syncNext();},1050);}
 function syncNext(){if(!awaitNext||!walletLoaded||!wallet||busy||advancing)return;const cycle=miniCycle(wallet),next=nextMiniLevel(wallet,id);if(next>awaitNext.completed||(awaitNext.anchor!==null&&cycle.anchor!==awaitNext.anchor)){awaitNext=null;level=next;start();}else status.textContent='Sincronizando…';}
 async function pay(){if(!valid()||!won||busy||advancing||claim.disabled)return;busy=true;claim.disabled=true;claim.hidden=true;try{const amount=await claimWorldMini(id,level,roundAnchor);if(!valid())return;advance(true,amount);}catch(e){if(valid()){autoBlocked=true;status.textContent=e.message||'No pudimos cobrar.';}}finally{busy=false;if(valid()){updateClaim();syncNext();}}}
 const icons=['🥑','🍓','⭐','🍇','🍒','🍋','🍉','🍎','🍐','🍍','🍑','🥝','🥥','🍊','🫐','🍌','🌸','🍄','🌼','🍀'];
 const fruitColors=['#8eae70','#e794a5','#f2ca67','#b5a0d5','#c66e86','#f4db78','#8ab58b','#dd8991','#b7cd83','#e5c068','#efb09d','#a9bd72','#bb9274','#f2b774','#969bcf','#f3d77f','#edb398','#cf899e','#e8c47b','#a9cbb0'];
 const fruitShapes=['avocado','strawberry','starfruit','grape','cherry','lemon','watermelon','apple','pear','pineapple','peach','kiwi','coconut','orange','blueberry','banana','dragon','pomegranate','golden','lime'];
 const fruitSVG=f=>{const i=icons.indexOf(f);return catArt({shape:fruitShapes[i],color:fruitColors[i]});};
 function fruitTile(b,f){b.innerHTML=fruitSVG(f);b.setAttribute('aria-label',f);b.classList.add('miniFruit');}
 function cover(b){b.innerHTML='<svg viewBox="0 0 40 40" aria-hidden="true"><g stroke="#8c7561" stroke-width="1.8"><rect x="6" y="5" width="28" height="30" rx="7" fill="#f4dfbe"/><path d="M20 14q-10-7-10 2 0 5 10 12 10-7 10-12 0-9-10-2Z" fill="#e3a9b7"/></g></svg>';b.setAttribute('aria-label','Carta oculta');b.classList.remove('miniFruit');}
 const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
 const prize=()=>prizeFor(level,id);
 function clear(){token++;timers.forEach(clearTimeout);timers=[];clearInterval(interval);interval=null;arcadeStop?.();arcadeStop=null;}
 function later(fn,ms){const t=token;timers.push(setTimeout(()=>{if(valid()&&t===token)fn();},ms));}
 function grid(n){board.replaceChildren();board.classList.remove('arcadeBoard');board.style.setProperty('--cols',n);board.dataset.game=id;}
 function boardMotion(){if(!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches)board.animate?.([{opacity:.72,transform:'translateY(3px)'},{opacity:1,transform:'none'}],{duration:180,easing:'ease-out'});}
 const symbol=(kind)=>'<svg viewBox="0 0 40 40" aria-hidden="true"><g fill="none" stroke="#654b4b" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">'+(kind==='play'?'<path d="M15 8L32 20 15 32Z" fill="#fff8e7"/>':kind==='retry'?'<path d="M9 15a13 13 0 1 1 0 13M9 15V5m0 10h10"/>':'<path d="M5 19 20 6l15 13M10 17v17h20V17M17 34V24h6v10"/>')+'</g></svg>';
 const startBtn=btn(null,'miniControl miniPlay',()=>{if(ready)start();});startBtn.disabled=true;
 function playIcon(kind,label){startBtn.innerHTML=symbol(kind);startBtn.setAttribute('aria-label',label);startBtn.title=label;}
 playIcon('play','Jugar');
 const claim=btn('Reintentar cobro','primary',()=>{autoBlocked=false;pay();});claim.hidden=true;
 const go=$el('button',null,'miniControl miniHome');go.type='button';go.dataset.go='mundo';go.innerHTML=symbol('home');go.title='Nuestro mundito';go.setAttribute('aria-label',go.title);
 const hero=$el('div',null,'miniHero');hero.innerHTML=catArt();const top=$el('div',null,'miniTop'),cycleText=$el('small','','miniCycle');top.append(hero,heading,cycleText);
 const intro=$el('div',null,'miniIntro'),preview=$el('div',null,'miniPreview');preview.innerHTML=catArt({shape:'avocado',color:'#8eae70'});const previewIcon=$el('div',null,'miniPreviewIcon');previewIcon.innerHTML=arcadeIds.includes(id)?arcadeIcon(id):gameDrawings[id]?'<svg viewBox="0 0 40 40" aria-hidden="true">'+gameDrawings[id]+'</svg>':id==='memory'?'<svg viewBox="0 0 40 40"><g stroke="#654b4b" stroke-width="1.7"><rect x="5" y="7" width="20" height="28" rx="4" fill="#e4bdc6" transform="rotate(-12 15 21)"/><rect x="16" y="5" width="20" height="28" rx="4" fill="#f6dfad"/><path d="M26 13q-7-5-7 2 0 4 7 9 7-5 7-9 0-7-7-2Z" fill="#db98a8"/></g></svg>':fruitSVG('🥑');intro.append(preview,previewIcon);
 row.className='miniControls';row.append(go,startBtn,claim);panel.classList.add('illustratedMini','cleanMini');panel.append(top,intro,status,goalBox,harvestTarget,board,row);host.append(panel);goalBox.hidden=true;
 function finish(){clear();locked=true;playing=false;won=true;for(const b of board.querySelectorAll('button'))b.disabled=true;status.textContent='✓';startBtn.disabled=true;updateGoal(goal,goal,'Completado');updateClaim();}
 function lose(){clear();locked=true;playing=false;for(const b of board.querySelectorAll('button'))b.disabled=true;status.textContent='Inténtalo de nuevo';playIcon('retry','Reintentar');startBtn.disabled=false;}
 function start(){if(!ready||busy||won||advancing||!wallet||awaitNext)return;clear();locked=false;playing=true;autoBlocked=false;score=0;level=nextMiniLevel(wallet,id);roundAnchor=miniCycle(wallet).anchor;intro.hidden=true;renderLevel();goalBox.hidden=false;claim.hidden=true;startBtn.disabled=false;playIcon('retry','Reiniciar partida');const n=level;
  if(arcadeIds.includes(id)){board.dataset.game=id;const tip=$el('small',arcadeInfo[id][1],'arcadeTip');intro.hidden=true;arcadeStop=startArcade({id,level:n,board,progress:(a,b,label)=>{goal=b;updateGoal(a,b,label);},win:finish,lose,status});board.append(tip);later(()=>tip.remove(),2600);return;}
  if(id==='memory'){
   const pairs=Math.min(15,2+Math.floor((n-1)/2)),chosen=shuffle([...icons]).slice(0,pairs),cards=shuffle([...chosen,...chosen]),matched=new Set();goal=pairs;updateGoal(0,pairs,'Parejas');let first=-1;grid(Math.min(6,Math.ceil(Math.sqrt(cards.length))));
   const buttons=cards.map((fruit,i)=>{const b=btn('?','miniCell',()=>{if(locked||matched.has(i)||first===i)return;fruitTile(b,fruit);b.classList.add('miniReveal');if(first===-1){first=i;return;}const a=first;first=-1;if(cards[a]===fruit){matched.add(a);matched.add(i);buttons[a].classList.add('miniMatched');b.classList.add('miniMatched');buttons[a].disabled=b.disabled=true;score++;updateGoal(score,pairs,'Parejas');status.textContent=score+'/'+pairs+' parejas';if(score===pairs)finish();}else{locked=true;later(()=>{cover(buttons[a]);cover(b);buttons[a].classList.remove('miniReveal');b.classList.remove('miniReveal');locked=false;},Math.max(360,720-n*6));}});cover(b);b.setAttribute('aria-label','Carta '+(i+1));return b;});board.append(...buttons);boardMotion();status.textContent='0/'+pairs+' parejas';
  }else if(id==='harvest'||id==='colors'){
   const targetFruit=icons[(n-1)%icons.length],decoys=icons.filter(f=>f!==targetFruit);if(id==='harvest'){harvestTarget.hidden=false;harvestTarget.innerHTML=fruitSVG(targetFruit);harvestTarget.setAttribute('aria-label','Busca '+targetFruit);harvestTarget.append($el('span','Busca esta fruta'));}const rounds=id==='colors'?Math.min(12,4+Math.floor(n/3)):Math.min(30,6+Math.floor(n/2));goal=rounds;updateGoal(0,rounds,'Aciertos');deadline=performance.now()+Math.max(25,Math.min(65,30+Math.floor(n/3)))*1000;
   function paint(){const size=id==='colors'?Math.min(10,2+Math.floor((n-1)/3)+Math.floor(score/4)):Math.min(9,2+Math.floor((n-1)/3)+Math.floor(score/6)),total=size*size,target=Math.floor(Math.random()*total);grid(size);const hue=Math.floor(Math.random()*360),light=40+Math.floor(Math.random()*25),diff=Math.max(3,27-Math.floor(n/2)-Math.floor(score/2));for(let i=0;i<total;i++){const b=btn(id==='colors'?'':i===target?targetFruit:decoys[(i+score+1)%decoys.length],'miniCell',()=>{if(locked||performance.now()>=deadline)return;if(i!==target){deadline-=1500;b.classList.add('extraWrong');return;}score++;updateGoal(score,rounds,'Aciertos');if(score>=rounds)finish();else paint();});if(id==='colors'){b.classList.add('colorCell');b.style.background='hsl('+hue+' 52% '+(light+(i===target?diff:0))+'%)';b.setAttribute('aria-label','Casilla '+(i+1));}else{fruitTile(b,i===target?targetFruit:decoys[(i+score+1)%decoys.length]);}board.append(b);}boardMotion();status.textContent=score+'/'+rounds+' · '+Math.max(0,Math.ceil((deadline-performance.now())/1000))+' s';}paint();interval=setInterval(()=>{if(!valid())return clear();if(performance.now()>=deadline)return lose();status.textContent=score+'/'+rounds+' · '+Math.ceil((deadline-performance.now())/1000)+' s';},160);
  }else if(id==='sequence'){
   const len=Math.min(24,3+Math.floor(n/2)),seq=Array.from({length:len},()=>Math.floor(Math.random()*4));grid(2);goal=len;updateGoal(0,len,'Secuencia');let pos=0;const buttons=icons.slice(0,4).map((f,i)=>btn(f,'miniCell',()=>{if(locked)return;if(seq[pos]!==i){status.textContent='Volvamos a mirar.';play();return;}pos++;updateGoal(pos,len,'Secuencia');status.textContent=pos+'/'+len;if(pos===len)finish();}));buttons.forEach((b,i)=>fruitTile(b,icons[i]));board.append(...buttons);boardMotion();function play(){locked=true;pos=0;updateGoal(0,len,'Secuencia');buttons.forEach(b=>b.disabled=true);status.textContent='Observa la secuencia';const delay=Math.max(360,700-n*5);seq.forEach((i,j)=>{later(()=>buttons[i].classList.add('extraFlash'),j*delay+100);later(()=>buttons[i].classList.remove('extraFlash'),j*delay+delay-70);});later(()=>{locked=false;buttons.forEach(b=>b.disabled=false);status.textContent='Tu turno · 0/'+len;},len*delay+200);}play();
  }else if(id==='puzzle'){
   const size=Math.min(5,3+Math.floor((n-1)/12)),total=size*size,arr=Array.from({length:total},(_,i)=>(i+1)%total),target=arr.join(',');let last=-1;const adjacent=i=>[i>=size?i-size:-1,i<total-size?i+size:-1,i%size?i-1:-1,i%size<size-1?i+1:-1].filter(x=>x>=0);
   for(let k=0;k<Math.min(160,12+n*3);k++){const empty=arr.indexOf(0),opts=adjacent(empty).filter(i=>i!==last),i=opts[Math.floor(Math.random()*opts.length)];[arr[i],arr[empty]]=[arr[empty],arr[i]];last=empty;}if(arr.join(',')===target)[arr[total-2],arr[total-1]]=[arr[total-1],arr[total-2]];
   goal=total-1;
   // Keep the same DOM nodes, focus and board dimensions. Only their grid positions change.
   grid(size);const pieces=new Map();
   for(let num=0;num<total;num++){const b=btn(num?String(num):'','miniCell',()=>{const i=arr.indexOf(num),z=arr.indexOf(0);if(!num||!adjacent(z).includes(i)||locked)return;[arr[i],arr[z]]=[arr[z],arr[i]];score++;paint(true);if(arr.join(',')===target)finish();});b.disabled=!num;if(!num)b.classList.add('extraBlank');else b.dataset.piece=String(num);pieces.set(num,b);board.append(b);}
   function paint(animate=false){const before=new Map([...pieces].map(([num,b])=>[num,b.getBoundingClientRect()]));arr.forEach((num,i)=>{const b=pieces.get(num);b.style.gridColumn=String(i%size+1);b.style.gridRow=String(Math.floor(i/size)+1);});if(animate&&!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches)for(const [num,b] of pieces){const prev=before.get(num),next=b.getBoundingClientRect();if(num&&(prev.x!==next.x||prev.y!==next.y))b.animate?.([{transform:'translate('+(prev.x-next.x)+'px,'+(prev.y-next.y)+'px)'},{transform:'none'}],{duration:165,easing:'cubic-bezier(.2,.8,.2,1)'});}updateGoal(arr.filter((v,i)=>v!==0&&v===i+1).length,goal,'Piezas en su lugar');status.textContent=score+' movimientos';}paint();boardMotion();
  }else{
   const rounds=Math.min(20,5+Math.floor(n/3));goal=rounds;updateGoal(0,rounds,'Operaciones');function q(){locked=false;grid(2);const max=Math.min(300,10+n*3),a=1+Math.floor(Math.random()*max),b=1+Math.floor(Math.random()*max),minus=Math.random()<.4,mul=n>=8&&Math.random()<.25,x=mul?1+a%15:minus?Math.max(a,b):a,y=mul?1+b%15:minus?Math.min(a,b):b,answer=mul?x*y:minus?x-y:x+y;status.textContent=(score+1)+'/'+rounds+' · '+x+(mul?' × ':minus?' − ':' + ')+y+' = ?';const opts=new Set([answer]);while(opts.size<4)opts.add(Math.max(0,answer+Math.floor(Math.random()*17)-8));for(const v of shuffle([...opts])){const b=btn(String(v),'miniCell',()=>{if(locked)return;if(v!==answer){b.disabled=true;b.classList.add('extraWrong');return;}locked=true;score++;updateGoal(score,rounds,'Operaciones');if(score===rounds)finish();else later(q,250);});board.append(b);}boardMotion();}q();
  }
 }
 function sync(){if(!valid()||!walletLoaded||!wallet)return;updateCycle();if(busy||advancing)return;if(awaitNext){syncNext();return;}if(won){updateClaim();return;}const cycle=miniCycle(wallet),next=nextMiniLevel(wallet,id);if(playing&&roundAnchor!==null&&cycle.anchor!==roundAnchor){restartCycle();return;}if(!playing){level=next;renderLevel();}}
 const walletStop=onSnapshot(doc(getFirestore(),'mundo','cartera'),{includeMetadataChanges:true},s=>{if(!valid()||!fresh(s))return;walletLoaded=true;wallet=s.data()||null;ready=!!wallet;if(!ready){status.textContent='Abre nuestro mundo';startBtn.disabled=true;return;}if(!playing&&!won&&!advancing&&!awaitNext){startBtn.disabled=false;status.textContent='';}sync();},()=>{if(valid()){walletLoaded=false;status.textContent='Sin conexión';updateClaim();}});
 const cycleTimer=setInterval(sync,1000);
 return()=>{active=false;clear();clearInterval(cycleTimer);walletStop();};
}

function roundGame(host,db,name,type,parentValid){
  let active=true,stopRound=()=>{},stopMine=()=>{},stopOther=()=>{},round=null,mine=null,other=null,loaded=false,otherLoaded=false,busy=false,error='',revision=0,walletLoaded=false,wallet=null;
  const valid=()=>active&&parentValid(),control=doc(db,'juegos',type),who=partner(name);
  const answer=(r,n)=>doc(db,'juegos',type,'rondas',r,'respuestas',n);
  const panel=$el('article',null,'gamePanel'),history=$el('section',null,'panel coupleHistory'),historyList=$el('div',null,'historyList'),historyStatus=$el('p','','quiet'),currentMemory=$el('div',null,'historyList');
  let historyOpen=false,historyCursor=null,historyBusy=false,historyVersion=0;
  const historyMore=btn('Ver más rondas','secondary',()=>loadHistory(false)),currentTab=btn('Pregunta actual','secondary',()=>switchHistory(false)),historyTab=btn('Historial','secondary',()=>switchHistory(true));
  const tabs=$el('div',null,'noteTabs');tabs.append(currentTab,historyTab);history.append($el('h3','Nuestras respuestas'),currentMemory,historyStatus,historyList,historyMore);host.append(tabs,panel,history);history.hidden=true;currentTab.setAttribute('aria-pressed','true');historyTab.setAttribute('aria-pressed','false');
  function switchHistory(open){historyOpen=open;panel.hidden=open;history.hidden=!open;currentTab.setAttribute('aria-pressed',String(!open));historyTab.setAttribute('aria-pressed',String(open));if(open){drawCurrentMemory();loadHistory(true);}}
  function drawCurrentMemory(){if(!historyOpen)return;currentMemory.replaceChildren();if(!round||!mine||!otherLoaded||!other)return;const [prompt,choices]=question(),detail=$el('details',null,'historyItem');detail.open=true;detail.append($el('summary','Ronda '+round.numero+' · Recién contestada'),$el('h3',prompt));if(type==='prefieres')detail.append($el('p',choices.join(' / '),'quiet'));detail.append($el('p',name+': '+choices[mine.choice],'entry'),$el('p',who+': '+choices[other.choice],'entry'));currentMemory.append(detail);}
  async function loadHistory(reset){
   if(!valid()||!historyOpen||(!reset&&historyBusy))return;const rev=reset?++historyVersion:historyVersion;historyBusy=true;historyMore.disabled=true;
   if(reset){historyCursor=null;historyList.replaceChildren();historyStatus.textContent='Cargando recuerdos…';}
   try{const args=[orderBy('numero','desc')];if(historyCursor)args.push(startAfter(historyCursor));const result=await getDocsFromServer(query(collection(db,'juegos',type,'rondas'),...args,limit(11)));
    if(!valid()||rev!==historyVersion)return;const page=result.docs.slice(0,10);
    for(const snap of page){const saved=snap.data(),[prompt,choices]=question(saved);const detail=$el('details',null,'historyItem');const summary=$el('summary','Ronda '+saved.numero+' · '+when({updated:saved.abierta}));detail.append(summary,$el('h3',prompt));if(type==='prefieres')detail.append($el('p',choices.join(' / '),'quiet'));const resultBox=$el('div',null,'historyAnswers');detail.append(resultBox);let done=false,reading=false;
     detail.addEventListener('toggle',async()=>{if(!detail.open||done||reading||!valid())return;reading=true;resultBox.textContent='Cargando respuestas…';try{const [m,o]=await Promise.all([getDocFromServer(answer(snap.id,name)),getDocFromServer(answer(snap.id,who))]);if(!valid()||rev!==historyVersion)return;resultBox.replaceChildren();if(!m.exists()||!o.exists()){resultBox.append($el('p','Esta ronda no tiene las dos respuestas disponibles.','quiet'));return;}resultBox.append($el('p',name+': '+choices[m.data().choice],'entry'),$el('p',who+': '+choices[o.data().choice],'entry'),$el('small',m.data().choice===o.data().choice?'¡Coincidieron! ♡':'Dos elecciones diferentes'));done=true;}catch(e){if(valid()&&rev===historyVersion)resultBox.textContent='No se pudieron cargar las respuestas. Cierra y vuelve a abrir el recuerdo.';}finally{reading=false;}});
     historyList.append(detail);}
    if(page.length)historyCursor=page.at(-1);historyMore.hidden=result.docs.length<=10;historyStatus.textContent=historyList.children.length?'Rondas terminadas, de la más reciente a la más antigua.':'Las rondas anteriores se mostrarán aquí cuando avancemos a la siguiente.';
   }catch(e){if(valid()&&rev===historyVersion){historyStatus.textContent=errorText(e);historyMore.hidden=false;}}finally{if(valid()&&rev===historyVersion){historyBusy=false;historyMore.disabled=false;}}
  }
  function question(value=round){const bank=BANK[type],size=value.bank===2?bank.length:30,entry=bank[(value.numero-1)%size];return type==='probable'?[entry,['Marcos','Fany']]:['¿Qué prefieres?',entry];}
  function draw(){
    if(!valid())return;panel.replaceChildren();drawCurrentMemory();
    if(error)panel.append($el('p',error,'quiet'));
    if(!round){
      panel.append($el('p',loaded?'Empiecen cuando quieran. No hace falta estar conectados al mismo tiempo.':'Abriendo el juego…'));
      if(loaded){const b=btn('Empezar ♡','primary',advance);b.disabled=busy;panel.append(b);}
      return;
    }
    const [prompt,choices]=question();
    panel.append($el('div','Ronda '+round.numero,'gameRound'),$el('h3',prompt,'gamePrompt'));
    if(!loaded){panel.append($el('p','Cargando respuestas…','quiet'));return;}
    const count=Number(!!mine)+Number(!!other),meter=$el('div',null,'gameGoal');meter.append($el('small',!mine?'Tu respuesta · 0/1':'Respuestas · '+count+'/2'),progressBar(!mine?'Tu respuesta':'Respuestas',!mine?0:count,!mine?1:2));panel.append(meter);
    if(!mine){
      const grid=$el('div',null,'gameChoices');
      choices.forEach((label,index)=>{const b=btn(label,'gameChoice',()=>vote(index));b.disabled=busy;grid.append(b);});
      panel.append(grid,$el('p','La respuesta de tu '+nick(who)+' aparecerá después de guardar la tuya.','quiet'));return;
    }
    if(!otherLoaded||!other){
      panel.append($el('p','Tu elección: '+choices[mine.choice],'gameFeedback'),$el('p','Tu respuesta está guardada. Cuando tu '+nick(who)+' conteste, podremos ver el resultado.','quiet'));return;
    }
    panel.append($el('p',mine.choice===other.choice?'¡Coincidieron! ♡':'¡Cada quien tiene su versión! ♡','gameFeedback'));
    const results=$el('div',null,'gameResult');
    results.append($el('p','Tú: '+choices[mine.choice]),$el('p',who+': '+choices[other.choice]));
    const next=btn('Siguiente preguntita →','primary',advance);next.disabled=busy;const paid=walletLoaded&&wallet&&(wallet[type==='probable'?'lastProbable':'lastPrefieres']||0)>=round.numero;const reward=btn(paid?'✓ Cobrado':!walletLoaded?'Consultando…':!wallet?'Primero abre nuestro mundo':'Cobrar $12','secondary',async()=>{
      if(!valid()||busy||paid||!walletLoaded||!wallet)return;busy=true;reward.disabled=true;next.disabled=true;
      try{const {claimWorldActivity}=await import('./world.js?v='+encodeURIComponent(document.querySelector('meta[name="pollitos-version"]')?.content||'dev'));await claimWorldActivity(type,round.ronda);if(valid())reward.textContent='¡$12 compartidos!';}
      catch(e){if(valid())error=e.code==='permission-denied'?'No se pudo cobrar. Revisa las reglas de Firebase.':e.message||'No se pudo cobrar';}
      finally{busy=false;if(valid())draw();}
    });reward.disabled=busy||paid||!walletLoaded||!wallet;
    panel.append(results,reward,next);
  }
  async function advance(){
    if(!valid()||busy)return;busy=true;error='';const expected=round?.ronda||null;draw();
    try{
      if(expected&&mine&&other){try{const {claimWorldActivity}=await import('./world.js?v='+encodeURIComponent(document.querySelector('meta[name="pollitos-version"]')?.content||'dev'));await claimWorldActivity(type,expected);}catch{}}
      if(!valid())return;
      await runTransaction(db,async tx=>{
        const current=await tx.get(control);const value=current.data();
        if((value?.ronda||null)!==expected)return;
        if(expected&&(!mine||!other))throw Error('Faltan respuestas.');
        if(value){const archiveRef=doc(db,'juegos',type,'rondas',value.ronda);const archived=await tx.get(archiveRef);if(!archived.exists())tx.set(archiveRef,{numero:value.numero,abierta:value.abierta,bank:value.bank===2?2:1});}
        const id=doc(collection(db,'juegos',type,'rondas')).id;
        tx.set(control,{numero:(value?.numero||0)+1,ronda:id,abierta:serverTimestamp(),bank:2});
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
    round=value;mine=other=null;loaded=!value;otherLoaded=false;error='';draw();if(historyOpen)loadHistory(true);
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
  const walletStop=onSnapshot(doc(db,'mundo','cartera'),{includeMetadataChanges:true},s=>{if(valid()&&fresh(s)){walletLoaded=true;wallet=s.data()||null;draw();}},()=>{if(valid()){walletLoaded=false;draw();}});
  return ()=>{active=false;++revision;++historyVersion;stopRound();stopMine();stopOther();walletStop();};
}
// Bocetos persistentes en IndexedDB local, separados por cuenta.
let draftDB,queue=Promise.resolve();
function database(){if(!draftDB)draftDB=new Promise((resolve,reject)=>{const r=indexedDB.open('pollitos-dibujos',1);r.onupgradeneeded=()=>{const s=r.result.createObjectStore('bocetos',{keyPath:'key'});s.createIndex('uid','uid');};r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);}).catch(e=>{draftDB=null;throw e;});return draftDB;}
function draftOp(mode,fn){const task=queue.then(async()=>{const db=await database();return new Promise((resolve,reject)=>{const tx=db.transaction('bocetos',mode),r=fn(tx.objectStore('bocetos'));tx.oncomplete=()=>resolve(r.result);tx.onerror=tx.onabort=()=>reject(tx.error||r.error);});});queue=task.catch(()=>{});return task;}
const draftKey=(uid,id)=>uid+':'+id;
const draftGet=(uid,id)=>draftOp('readonly',s=>s.get(draftKey(uid,id)));
const draftPut=data=>draftOp('readwrite',s=>s.put(data));
const draftRemove=(uid,id)=>draftOp('readwrite',s=>s.delete(draftKey(uid,id)));
const draftAll=uid=>draftOp('readonly',s=>s.index('uid').getAll(uid));
function loadImage(src){return new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=reject;im.src=src;});}
function draftList(host,uid,parentValid,open){
 let active=true;const valid=()=>active&&parentValid(),list=$el('div',null,'noteArchiveGrid'),status=$el('p','Cargando bocetos…','quiet');
 host.append($el('p','Bocetos privados guardados en este dispositivo.','quiet'),btn('+ Nuevo boceto','primary',()=>open(null)),status,list);
 async function refresh(){try{const rows=(await draftAll(uid)).sort((a,b)=>b.updated-a.updated);if(!valid())return;status.textContent=rows.length?'Tus bocetos guardados':'Todavía no tienes bocetos.';list.replaceChildren();
 for(const d of rows){const card=$el('article',null,'noteArchiveCard'),im=$el('img',null,'notePicture');im.src=d.thumbnail;im.alt='Boceto';im.loading='lazy';card.append(im,$el('p',new Date(d.updated).toLocaleString('es-MX'),'quiet'),btn('Continuar','primary',()=>open(d.id)),btn('Eliminar','secondary',async()=>{if(!confirm('¿Eliminar este boceto?'))return;try{await draftRemove(uid,d.id);refresh();}catch{status.textContent='No se pudo eliminar.';}}));list.append(card);}
 }catch{if(valid())status.textContent='No se pudo abrir el almacenamiento local.';}}
 refresh();return ()=>{active=false;};
}
const REACTIONS={love:['💗','Me encanta'],cute:['😻','Qué bonito'],hug:['🫂','Abrazo'],wow:['✦','Increíble'],funny:['😸','Me hizo reír']};
function gallery(host,db,name,parentValid){
 let active=true,stop=()=>{},max=12,legacy={},items=[],loading=true;const stops=[],busy=new Set();
 const migrating=new Set();
  let notice='';
 const valid=()=>active&&parentValid(),status=$el('p','Buscando nuestros dibujos…','quiet'),grid=$el('div',null,'noteArchiveGrid'),more=btn('Ver más dibujos','secondary',()=>{max+=12;subscribe();});more.hidden=true;
 status.setAttribute('role','status');host.append($el('p','Nuestros dibujos, del más reciente al más antiguo.','quiet'),status,grid,more);
 async function react(id,value,old){if(!valid()||busy.has(id))return;busy.add(id);try{await updateDoc(doc(db,'galeriaDibujos',id),{['reactions.'+name]:old===value?deleteField():value});}catch(e){if(valid())status.textContent=errorText(e);}finally{busy.delete(id);}}
 async function removeDrawing(data){
    if(!valid()||data.author!==name||busy.has(data.id))return;
    if(!confirm('¿Eliminar este dibujito para los dos? No se podrá recuperar desde la galería.'))return;
    busy.add(data.id);notice='';draw();
    try{
      const target=doc(db,'galeriaDibujos',data.id),latest=doc(db,'dibujitos',name);
      await runTransaction(db,async tx=>{
        const saved=(await tx.get(target)).data(),current=(await tx.get(latest)).data();
        if(saved&&saved.author!==name)throw Error('No puedes eliminar dibujos de otra persona.');
        // No borrar un dibujo más nuevo ni dejar que la migración vuelva a crear uno antiguo.
        const legacyMatch=data.id==='legacy-'+name&&current&&!current.galleryId
          &&current.image===data.image&&current.updated?.isEqual(data.updated);
        if(current&&(current.galleryId===data.id||legacyMatch))tx.delete(latest);
        if(saved)tx.delete(target);
      });
      notice='Dibujito eliminado de la galería.';
    }catch(e){
      notice=e.code==='permission-denied'?'No se pudo eliminar. Publica las reglas actualizadas de Firebase.':'No se pudo eliminar el dibujo. Revisa tu conexión e inténtalo otra vez.';
    }finally{busy.delete(data.id);draw();}
  }
  function draw(){if(!valid())return;
 const rows=[...items,...Object.entries(legacy).filter(([who,d])=>d&&!d.galleryId&&!items.some(i=>i.id==='legacy-'+who)).map(([author,d])=>({...d,author,id:'legacy-'+author,legacy:true}))].sort((a,b)=>(b.updated?.toMillis?.()||0)-(a.updated?.toMillis?.()||0));
 status.textContent=notice||(loading?'Buscando nuestros dibujos…':rows.length?'Nuestros recuerdos dibujados ♡':'Todavía no hay dibujos.');grid.replaceChildren();
 for(const data of rows){const pic=photo(data);if(!pic)continue;pic.loading='lazy';const card=$el('article',null,'noteArchiveCard');
 const show=btn(null,'noteImageButton',()=>{const d=$el('dialog',null,'noteViewer');d.append(btn('Cerrar ×','secondary',()=>d.close()),photo(data),$el('p',data.author+' · '+when(data),'quiet'));d.addEventListener('close',()=>d.remove(),{once:true});document.body.append(d);d.showModal();});show.append(pic);
 card.append(show,$el('strong',data.author),$el('p',when(data),'quiet'));
 if(!data.legacy){const row=$el('div',null,'noteReactions'),current=data.reactions?.[name];for(const [id,[emoji,label]] of Object.entries(REACTIONS)){const count=Object.values(data.reactions||{}).filter(v=>v===id).length;const b=btn(emoji+(count?' '+count:''),'noteReaction',()=>react(data.id,id,current));b.setAttribute('aria-label',label+(count?' · '+count:''));b.title=label;b.setAttribute('aria-pressed',String(current===id));row.append(b);}card.append(row);}
 else card.append($el('small','Dibujo anterior · incorporándose a la galería.'));
  if(data.author===name){const remove=btn('Eliminar dibujo','secondary noteDelete',()=>removeDrawing(data));remove.disabled=busy.has(data.id);remove.setAttribute('aria-label','Eliminar mi dibujo del '+when(data));card.append(remove);}
  grid.append(card);}
 more.hidden=items.length<max;}
 function subscribe(){stop();loading=true;stop=onSnapshot(query(collection(db,'galeriaDibujos'),orderBy('updated','desc'),limit(max)),{includeMetadataChanges:true},snap=>{if(!valid()||!fresh(snap))return;items=snap.docs.map(d=>({...d.data(),id:d.id}));loading=false;draw();},e=>{if(valid())status.textContent=errorText(e);});}
 for(const who of [name,partner(name)])stops.push(onSnapshot(doc(db,'dibujitos',who),{includeMetadataChanges:true},snap=>{if(!valid()||!fresh(snap))return;legacy[who]=snap.data()||null;if(who!==name)markSeen(name,snap.data());draw();
 if(legacy[who]&&!legacy[who].galleryId&&!migrating.has(who)){
   migrating.add(who);const source=doc(db,'dibujitos',who),target=doc(db,'galeriaDibujos','legacy-'+who);
   runTransaction(db,async tx=>{const old=(await tx.get(source)).data(),saved=await tx.get(target);if(old&&!old.galleryId&&!saved.exists())tx.set(target,{author:who,image:old.image,updated:old.updated,reactions:{}});}).catch(()=>{migrating.delete(who);});
 }},()=>{}));
 subscribe();return ()=>{active=false;stop();stops.forEach(fn=>fn());};
}

const SIDE=640,HISTORY_LIMIT=14;
const PALETTE=['#171923','#473c46','#795548','#b74768','#ef526d','#f28ba8','#ffc6d9','#f78c45','#ffcb62','#f9eb8c','#7cae62','#2f996d','#a6dbc5','#36b7c5','#527db3','#a4c9f4','#8164ba','#c9b6ee','#a0a4b2','#ffffff'];
const BRUSHES={
 pen:['✒','Pluma'],marker:['▰','Marcador'],pencil:['✎','Lápiz'],grain:['░','Granulado'],
 watercolor:['◉','Acuarela'],spray:['⁙','Aerosol'],eraser:['◇','Goma'],pick:['⊙','Cuentagotas']
};
function drawing(host,db,name,parentValid,draftId=null,openDrafts=()=>{}){
  let active=true,busy=!!draftId,ready=false,dirty=false,color='#473c46',paper='#ffffff',
      brush='pen',width=12,opacity=100,stroke=null,history=[],redoStack=[],recent=[];
  const valid=()=>active&&parentValid(),own=doc(db,'dibujitos',name),incoming=doc(db,'dibujitos',partner(name)),uid=getAuth().currentUser?.uid;
  let id=draftId||crypto.randomUUID(),draftSaved=false,published=false,revision=0;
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
  function restore(s){inkCtx.putImageData(s.pixels,0,0);paper=s.paper;dirty=s.dirty;paperPicker.value=paper;paint();update();remember();}
  function pushHistory(stack,s){stack.push(s);if(stack.length>HISTORY_LIMIT)stack.shift();}
  function checkpoint(){pushHistory(history,snapshot());redoStack=[];}
  function remember(){
    if(!uid||published)return Promise.resolve(false);
    if(!dirty){if(!draftSaved)return Promise.resolve(false);draftSaved=false;return draftRemove(uid,id).then(()=>false).catch(()=>false);}
    draftSaved=true;if(valid())draftStatus.textContent='Guardando boceto…';const rev=++revision,data={key:draftKey(uid,id),uid,id,updated:Date.now(),ink:ink.toDataURL('image/png'),thumbnail:canvas.toDataURL('image/jpeg',.55),paper,color,brush,width,opacity,recent:recent.slice()};
    return draftPut(data).then(()=>{if(valid()&&rev===revision)draftStatus.textContent='Boceto guardado en este dispositivo';return true;}).catch(()=>{if(valid())draftStatus.textContent='No se pudo guardar el boceto. Guarda una imagen antes de salir.';return false;});
  }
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
    picker.value=color;miniColor.value=color;hex.value=color.toUpperCase();hex.removeAttribute('aria-invalid');
    colorPreview.style.backgroundColor=color;
    rgbInputs.forEach((i,k)=>i.value=parseInt(color.slice(1+k*2,3+k*2),16));
    for(const b of [...swatches.children,...recentRow.children,...miniPalette.children])b.setAttribute('aria-pressed',String(b.dataset.color===color));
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
    checkpoint();paper=paperPicker.value;dirty=true;paint();update();remember();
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
  const clear=btn('Limpiar','secondary',()=>{if(!dirty||busy||stroke||!confirm('¿Limpiar el lienzo? Puedes deshacerlo.'))return;checkpoint();clearLayer(inkCtx);paper='#ffffff';paperPicker.value=paper;dirty=false;paint();update();remember();});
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
      const image=encoded(),newRef=doc(collection(db,'galeriaDibujos')),legacyRef=doc(db,'galeriaDibujos','legacy-'+name);
      await runTransaction(db,async tx=>{
        const prior=await tx.get(own),old=prior.data();
        if(old&&!old.galleryId){const archived=await tx.get(legacyRef);if(!archived.exists())tx.set(legacyRef,{author:name,image:old.image,updated:old.updated,reactions:{}});}
        tx.set(newRef,{author:name,image,updated:serverTimestamp(),reactions:{}});
        tx.set(own,{image,updated:serverTimestamp(),galleryId:newRef.id});
      });
      published=true;await draftRemove(uid,id).catch(()=>{});
      if(valid()){clearLayer(inkCtx);paper='#ffffff';paperPicker.value=paper;dirty=false;history=[];redoStack=[];paint();draftSaved=false;published=false;id=crypto.randomUUID();draftStatus.textContent='Publicado en la galería';status.textContent='¡Tu dibujito llegó al rinconcito de tu '+nick(partner(name))+'!';}
    }catch(e){if(valid())status.textContent=e.code?errorText(e):e.message;}finally{busy=false;update();}
  });
  const draftStatus=$el('p','El boceto se guarda automáticamente.','noteDraftStatus');
  const saveDraft=btn('Guardar boceto','secondary',async()=>{if(!dirty||busy||stroke)return;if(await remember()&&valid())openDrafts();});
  actions.append(send,saveDraft,save);
  function update(){
    if(!valid())return;const blocked=busy||!!stroke;
    for(const [id,b] of Object.entries(brushButtons)){b.disabled=blocked;b.setAttribute('aria-pressed',String(id===brush));}
    toolLabel.textContent=brushHint[brush];
    sizeValue.textContent=width+' px';alphaValue.textContent=opacity+'%';
    send.disabled=blocked||!ready||!dirty;save.disabled=saveDraft.disabled=blocked||!dirty;undo.disabled=blocked||!history.length;redo.disabled=blocked||!redoStack.length;clear.disabled=blocked||!dirty;
    for(const b of [...swatches.children,...recentRow.children,...miniPalette.children])b.disabled=blocked;
    for(const i of [picker,miniColor,hex,...rgbInputs,paperPicker,size,alpha])i.disabled=blocked;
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
    clearLayer(wetCtx);stroke=null;dirty=true;paint();update();remember();
  }
  for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,end);
  const dock=$el('div',null,'noteDock'),quick=$el('div',null,'noteQuick'),colors=$el('details',null,'noteColorPanel');
  colors.append($el('summary','Paleta completa · HEX / RGB'),swatches,custom,$el('small','Colores recientes'),recentRow);
  const miniColor=$el('input');miniColor.type='color';miniColor.value=color;miniColor.setAttribute('aria-label','Color rápido');
  miniColor.oninput=()=>chooseColor(miniColor.value,false);miniColor.onchange=()=>chooseColor(miniColor.value);
  const miniLabel=$el('label','Tinta');miniLabel.append(miniColor);const miniPalette=$el('div',null,'noteMiniPalette');
  for(const c of ['#473c46','#ef526d','#f28ba8','#ffcb62','#2f996d','#527db3','#8164ba'])miniPalette.append(swatch(c));
  const paletteRow=$el('div',null,'noteQuickColors');paletteRow.append(miniLabel,paperLabel,miniPalette);
  quick.append(paletteRow,sliders,tools);dock.append(brushbar,toolLabel,quick);
  const stage=$el('div',null,'noteStage');stage.append(dock,canvas);panel.append(stage,colors,actions,draftStatus,status);
  host.append(panel);syncColor();update();
  if(draftId)draftGet(uid,id).then(async data=>{
    if(!data)throw Error('No se encontró el boceto.');
    const image=await loadImage(data.ink);if(!valid())return;
    clearLayer(inkCtx);inkCtx.drawImage(image,0,0,SIDE,SIDE);paper=data.paper;dirty=true;draftSaved=true;color=data.color;brush=data.brush;width=data.width;opacity=data.opacity;recent=data.recent||[];
    paperPicker.value=paper;size.value=String(width);alpha.value=String(opacity);addRecent(color);paint();syncColor();draftStatus.textContent='Boceto recuperado';
  }).catch(()=>{if(valid())status.textContent='No se pudo recuperar este boceto.';}).finally(()=>{busy=false;update();});
  const stop=onSnapshot(own,{includeMetadataChanges:true},snap=>{if(valid()&&fresh(snap)){ready=true;update();}},e=>{if(valid())status.textContent=errorText(e);});
  return ()=>{if(!stroke&&!published&&!busy)remember();active=false;stop();};
}
