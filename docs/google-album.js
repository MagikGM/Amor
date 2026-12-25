import { getAuth } from 'https://www.gstatic.com/firebasejs/12.11.0/firebase-auth.js';
import { getFirestore, getDocsFromServer, collection, query, where } from 'https://www.gstatic.com/firebasejs/12.11.0/firebase-firestore.js';
import { driveConnection } from './drive-connection.js?v=3.5.0';

const make=(tag,text,cls)=>{
  const el=document.createElement(tag);
  if(text!=null)el.textContent=text;
  if(cls)el.className=cls;
  return el;
};
function button(text,action,cls='secondary'){
  const el=make('button',text,cls);el.type='button';el.onclick=action;return el;
}
function webp(canvas,quality){
  return new Promise((resolve,reject)=>canvas.toBlob(blob=>{
    if(!blob || blob.type!=='image/webp')return reject(Error('Este navegador no pudo crear una foto WebP. Prueba desde un navegador actualizado.'));
    resolve(blob);
  },'image/webp',quality));
}
function base64(blob){
  return new Promise((resolve,reject)=>{
    const reader=new FileReader();reader.onload=()=>resolve(reader.result.split(',')[1]);
    reader.onerror=()=>reject(Error('No se pudo preparar la imagen.'));reader.readAsDataURL(blob);
  });
}
export async function preparePhoto(file){
  if(!file || file.size>25_000_000)throw Error('Elige una foto de hasta 25 MB.');
  const url=URL.createObjectURL(file);
  try{
    const img=new Image();img.src=url;
    try{await img.decode();}catch{throw Error('No se pudo abrir esa foto. Prueba con JPG, PNG o WebP.');}
    async function version(edge,quality,bytes){
      const canvas=document.createElement('canvas');
      let scale=Math.min(1,edge/Math.max(img.width,img.height));
      for(let attempt=0;attempt<4;attempt++){
        canvas.width=Math.max(1,Math.round(img.width*scale));canvas.height=Math.max(1,Math.round(img.height*scale));
        const ctx=canvas.getContext('2d');ctx.drawImage(img,0,0,canvas.width,canvas.height);
        const blob=await webp(canvas,quality);if(blob.size<=bytes)return base64(blob);
        scale*=.75;
      }
      throw Error('Esa imagen es demasiado grande después de reducirla.');
    }
    const [image,thumb]=await Promise.all([version(1600,.84,2_000_000),version(320,.74,100_000)]);
    return {image,thumb};
  }finally{URL.revokeObjectURL(url);}
}

export function openAlbum(root,{name,plan:initialPlan,url}){
  const connection=driveConnection(url,()=>getAuth().currentUser?.getIdToken());
  let active=true, version=0, loading=false, next=null, both=false, photoRequest=0, uploadKey=null;
  const photos=new Map(), plans=new Map();
  const status=make('p','','quiet');status.setAttribute('role','status');
  const upload=make('details'),summary=make('summary','Agregar una foto'), form=make('form');
  function field(caption,control){const label=make('label',caption);label.append(control);form.append(label);}
  const file=make('input');file.type='file';file.accept='image/*';file.required=true;field('Foto',file);
  const title=make('input');title.maxLength=100;title.required=true;field('Nombre del recuerdo',title);
  const plan=make('select'),empty=make('option','Sin cita asociada');empty.value='';plan.append(empty);field('Cita relacionada',plan);
  const submit=make('button','Guardar recuerdo','primary');submit.type='submit';form.append(submit);
  const uploadStatus=make('p','','quiet');uploadStatus.setAttribute('role','status');form.append(uploadStatus);upload.append(summary,form);
  const controls=make('div',null,'group albumFilters');
  const all=button('Todas',()=>changeFilter(false)),favorites=button('Las que elegimos los dos',()=>changeFilter(true));
  const refresh=button('Actualizar',()=>read(true));
  controls.append(all,favorites,refresh);
  const grid=make('div',null,'photoGrid'),more=button('Ver más recuerdos',()=>read(false));more.hidden=true;
  const viewer=make('dialog',null,'albumViewer');
  const close=button('Cerrar ×',()=>viewer.close()),full=make('img'),caption=make('h3'),viewerStatus=make('p');
  viewer.append(close,caption,viewerStatus,full);viewer.onclose=()=>{photoRequest++;full.removeAttribute('src');full.hidden=true;};
  const search=make('input'),matches=make('small','','quiet');
  search.type='search';search.placeholder='Buscar en los recuerdos cargados';
  search.setAttribute('aria-label',search.placeholder);matches.setAttribute('role','status');
  const key=s=>s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().trim();
  const applyFilter=()=>{
    const term=key(search.value);let n=0;
    for(const card of grid.children){
      card.hidden=!key(card.querySelector('h3').textContent).includes(term);
      if(!card.hidden)n++;
    }
    matches.hidden=!term;matches.textContent=term?(n===1?'1 coincidencia':n+' coincidencias'):'';
  };
  search.oninput=applyFilter;search.hidden=matches.hidden=true;
  root.replaceChildren(upload,controls,search,matches,status,grid,more,viewer);

  function say(msg){if(active)status.textContent=msg;}
  function changeFilter(value){both=value;read(true);}
  function addOption(id,text){
    if(plans.has(id))return;
    plans.set(id,text);const opt=make('option',text);opt.value=id;plan.append(opt);
  }
  const chosenPlan=initialPlan?.id;
  if(chosenPlan){addOption(chosenPlan,initialPlan.title);plan.value=chosenPlan;title.value=initialPlan.title;}
  getDocsFromServer(query(collection(getFirestore(),'citas'),where('done','==',true))).then(s=>{
    if(active)for(const d of s.docs)addOption(d.id,d.data().title);
  }).catch(()=>{if(active)plan.title='No se pudieron cargar todas las citas.';});

  async function openPhoto(photo){
    const request=++photoRequest;
    caption.textContent=photo.title;full.hidden=true;full.alt=photo.title;full.removeAttribute('src');
    viewerStatus.textContent='Abriendo el recuerdo…';if(!viewer.open)viewer.showModal();
    try{
      const result=await connection.call('foto',{id:photo.id});
      if(!active || request!==photoRequest)return;
      full.src=result.image;full.hidden=false;viewerStatus.textContent='';
    }catch(e){if(active && request===photoRequest)viewerStatus.textContent=e.message;}
  }
  function draw(){
    grid.replaceChildren();
    for(const p of photos.values()){
      const card=make('article');
      const opener=button('',()=>openPhoto(p),'photoOpen');
      opener.setAttribute('aria-label','Abrir '+p.title);
      const img=make('img');img.alt=p.title;img.src=p.thumb;img.loading='lazy';opener.append(img);
      const names=make('p',p.paws.map(n=>n==='Fany'?'🌟 Fany':'🥑 Marcos').join(' · '));
      const on=p.paws.includes(name);
      const paw=button(on?'Quitar mi huellita':'Dejar mi huellita 🐾',async()=>{
        paw.disabled=true;
        const revision=version;
        try{
          const updated=await connection.call('huella',{id:p.id,on:!on});
          if(!active || revision!==version || photos.get(p.id)!==p)return;
          Object.assign(p,updated);
          if(both && p.paws.length!==2){photos.delete(p.id);if(next===p.id){await read(true);return;}}
          draw();say(!photos.size && both?'Aquí aparecerán nuestras fotos favoritas.':'');
        }catch(e){say(e.message);}finally{paw.disabled=false;}
      });paw.setAttribute('aria-pressed',String(on));
      card.append(opener,make('h3',p.title),names,paw);grid.append(card);
    }
    search.hidden=photos.size<2&&!search.value;applyFilter();
  }
  async function read(reset){
    if(!reset && (loading || !next))return;
    const v=++version;
    if(reset){photos.clear();grid.replaceChildren();matches.hidden=true;next=null;}
    loading=true;more.hidden=true;
    all.setAttribute('aria-pressed',String(!both));favorites.setAttribute('aria-pressed',String(both));
    say('Buscando recuerdos…');
    try{
      const page=await connection.call('lista',{both,after:next});
      if(!active || version!==v)return;
      for(const photo of page.photos)photos.set(photo.id,photo);
      next=page.next;draw();
      say(photos.size?'':both?'Aquí aparecerán las fotos que elijamos juntos.':'Guardemos nuestra primera foto.');
      return true;
    }catch(e){if(version===v)say(e.message);return false;}
    finally{if(active && version===v){loading=false;more.hidden=!next;}}
  }
  form.oninput=()=>{uploadKey=null;};
  form.onsubmit=async e=>{
    e.preventDefault();if(submit.disabled)return;
    const chosen=file.files[0],label=title.value.trim(),linked=plan.value || null;
    if(!label){title.focus();return;}
    const requestId=uploadKey || (uploadKey=crypto.randomUUID());
    submit.disabled=true;file.disabled=true;title.disabled=true;plan.disabled=true;
    try{
      uploadStatus.textContent='Preparando la foto y su miniatura…';
      const sizes=await preparePhoto(chosen);if(!active)return;
      uploadStatus.textContent='Guardando en nuestro álbum…';
      await connection.call('subir',{...sizes,title:label,plan:linked,requestId});
      if(!active)return;
      form.reset();uploadKey=null;uploadStatus.textContent='';upload.open=false;both=false;search.value='';
      const loaded=await read(true);
      if(active && loaded) say('Recuerdo guardado.');
      else if(active) say('El recuerdo se guardó, pero no se pudo actualizar el álbum. '+status.textContent+' Pulsa Actualizar.');
    }catch(err){if(active)uploadStatus.textContent=err.message;}
    finally{submit.disabled=false;file.disabled=false;title.disabled=false;plan.disabled=false;}
  };
  const observer=typeof IntersectionObserver==='function'?new IntersectionObserver(entries=>{
    if(!search.value.trim() && entries.some(entry=>entry.isIntersecting) && !more.hidden && next && !loading)read(false);
  },{rootMargin:'100px'}):null;
  observer?.observe(more);
  read(true);
  if(chosenPlan){
    connection.call('cita',{plan:chosenPlan}).then(photo=>{
      if(!active)return;
      if(photo)openPhoto(photo);else upload.open=true;
    }).catch(e=>say(e.message));
  }
  return ()=>{active=false;version++;photoRequest++;observer?.disconnect();if(viewer.open)viewer.close();connection.close();};
}
