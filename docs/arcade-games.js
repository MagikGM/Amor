import {catArt,coinArt} from './world-art.js?v=3.4.0';
export const arcadeInfo={
 connect:['Conecta','Une las parejas del mismo color sin cruzar caminos.'],sky:['Salto a las nubes','Desliza para saltar de nube en nube.'],drop:['Lluvia de frutas','Atrapa comida, esquiva la basura.'],flappy:['Gato volador','Toca para aletear entre los obstáculos.'],drive:['Colinas','Acelera, recoge monedas y conserva el combustible. Hasta $15 por minuto de conducción.'],volley:['Vóley de playa','Desliza y salta para devolver la pelota.'],tumble:['Rodando','Baja por las aberturas de las plataformas.'],fall:['Caída libre','Esquiva las nubes y recoge estrellas.'],tap:['Color Tap','Cambia todas las fichas al color objetivo.']
};
export const arcadeIds=Object.keys(arcadeInfo);
export const endlessIds=['sky','drop','flappy','drive','tumble','fall'];
export const endlessPrize=(id,score)=>Math.max(0,Math.floor(score))*(id==='drive'?1:2);
// Distancia en unidades del escenario; 10 unidades equivalen a un metro mostrado.
export const driveReward=(distance,coins,seconds)=>Math.min(Math.floor(Math.max(0,seconds)/4),Math.floor(Math.max(0,distance)/500)+Math.floor(Math.max(0,coins)/3));
const colors=['#e6a0ad','#93b97d','#8fc5dd','#eac66e','#b6a4dc','#e8b38a'];
const ink='#654b4b',W=360,H=420,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),rand=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.floor(Math.random()*a.length)];
const rect=(x,y,w,h,c,r=8,stroke='none')=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+c+'" stroke="'+stroke+'" stroke-width="1.6"/>';
const circle=(x,y,r,c,s='none')=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'" stroke="'+s+'" stroke-width="1.6"/>';
const line=(x,y,x2,y2,c,w=3)=>'<path d="M'+x+' '+y+'L'+x2+' '+y2+'" stroke="'+c+'" stroke-width="'+w+'" stroke-linecap="round" fill="none"/>';
const cloud=(x,y,s=1)=>'<g transform="translate('+x+' '+y+') scale('+s+')" fill="#fffaf0" stroke="#b6cdd2" stroke-width="1.5"><path d="M-35 8Q-45-8-23-13Q-17-35 3-21Q25-31 31-10Q48-7 36 8Z"/></g>';
const star=(x,y,s=1)=>'<g transform="translate('+x+' '+y+') scale('+s+')"><path d="M0-15 4-5 15-4 7 4 10 15 0 9-10 15-7 4-15-4-4-5Z" fill="#f4d578" stroke="#ad8c53" stroke-width="1.5"/></g>';
const cat=(x,y,s=44,angle=0)=>'<g transform="translate('+x+' '+y+') rotate('+angle+')">'+catArt({shape:'avocado',color:'#93b779'}).replace('<svg ','<svg x="'+(-s/2)+'" y="'+(-s/2)+'" width="'+s+'" height="'+s+'" ')+'</g>';
const ball=(x,y)=>circle(x,y,12,'#fff5dc',ink)+'<path d="M'+(x-11)+' '+y+'Q'+x+' '+(y-9)+' '+(x+10)+' '+(y+4)+'M'+x+' '+(y-11)+'Q'+(x+7)+' '+y+' '+(x-3)+' '+(y+11)+'" fill="none" stroke="#d7a486" stroke-width="2"/>';
const fruit=(x,y,bad=false,i=0)=>{
 const forms=[
 '<path d="M0-9C-18-23-24 1-12 15Q0 24 12 15C24 1 18-23 0-9Z" fill="#dd8491"/><path d="M0-10q-2-10 9-13" fill="none"/>',
 '<path d="M-18-8Q0-20 18-8Q20 8 0 23Q-20 8-18-8Z" fill="#e78899"/><path d="M-13-8 0-19 13-8 0-12Z" fill="#91b77e"/><g stroke="#fff1bd" stroke-width="1.6"><path d="M-9 1v3m9-5v3m9-1v3m-13 5v3m9-3v3m-5 4v2"/></g>',
 '<path d="M-10-18Q-25-4-18 12Q0 28 18 12Q25-4 10-18Q0-26-10-18Z" fill="#71975f"/><path d="M-7-14Q-18 0-12 11Q0 20 12 11Q18 0 7-14Z" fill="#c7d88b"/><circle cy="6" r="9" fill="#b77a51"/>',
 '<path d="M-15-16Q-16 7 10 6Q18 4 19-3Q25 17 5 22Q-24 18-21-12Z" fill="#f5d578"/><path d="M-17-12Q-15 15 9 15" stroke="#d5aa54" fill="none"/>',
 '<circle r="19" fill="#f3b776"/><path d="M-3-19Q1-28 12-23Q10-15-3-19Z" fill="#8ab17a"/><g fill="#cf8d58" stroke="none"><circle cx="-8" cy="-5" r="1.5"/><circle cx="8" cy="5" r="1.5"/><circle cx="-2" cy="12" r="1.5"/></g>',
 '<g fill="#a69bd3"><circle cx="-8" cy="-8" r="9"/><circle cx="8" cy="-8" r="9"/><circle cx="-11" cy="6" r="9"/><circle cx="5" cy="6" r="9"/><circle cx="-3" cy="18" r="8"/></g><path d="M0-16Q0-25 13-25" fill="none"/>',
 '<path d="M-20-4Q-14-21 4-18Q23-15 21 4Q17 22-2 21Q-22 16-20-4Z" fill="#efb49b"/><path d="M3-15Q-7-2 2 17" fill="none" stroke="#cf8c78"/>',
 '<path d="M-22-9Q0 27 22-9Z" fill="#7eac70"/><path d="M-17-8Q0 18 17-8Z" fill="#e991a1"/><path d="M-8-3l2 4m6 1v4m6-9-2 4" fill="none"/>'
 ];
 const junk=[
 '<path d="M-14-15 14-15 10 18-10 18Z" fill="#abb6b8"/><path d="M-17-15H17M-5-19H5M-4-7v17m8-17v17" fill="none"/>',
 '<path d="M-17 13-9-20 3-17 13-5 17 13Z" fill="#a3a3a8"/><path d="M-9-20 3-4 13-5M-12 4l15 5" fill="none"/>',
 '<path d="M-10-21H10V-11L15-5V18H-15V-5L-10-11Z" fill="#b2c0d9"/><path d="M-11 1H11V10H-11Z" fill="#e5b2b9"/>',
 '<path d="M-18-12 2-18 18-4 12 18-12 14Z" fill="#bbb6a7"/><path d="M-18-12 0 2 18-4M0 2l12 16" fill="none"/>',
 '<path d="M-20-8Q-12-20-3-7L16-13Q25-7 16 0Q24 10 15 16L-4 7Q-18 22-21 8Q-29 0-20-8Z" fill="#e7ddc6"/>'
 ];
 return '<g transform="translate('+x+' '+y+') scale(.78)" stroke="'+ink+'" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+(bad?junk[i%junk.length]:forms[i%forms.length])+(bad?'':'<ellipse cx="-7" cy="-5" rx="3" ry="5" fill="#fff8e5" stroke="none" opacity=".68"/>')+'</g>';
};
const tokenArt=(x,y)=>'<g transform="translate('+x+' '+y+')">'+circle(0,0,9,'#ecca70','#a98244')+circle(0,0,6,'#f9df95','#c6a252')+line(0,-3,0,3,'#a98244',2)+'</g>';
const hazard=(x,y,kind)=>kind===0?cloud(x,y,.82):kind===1?'<g transform="translate('+x+' '+y+')">'+star(0,0,1.15).replace('#f4d578','#a4a6b2')+circle(0,0,5,'#686b78')+'</g>':'<g transform="translate('+x+' '+y+')">'+rect(-24,-9,48,18,'#bd8291',5,ink)+line(-20,-11,20,-11,ink,2)+'</g>';
const backdrop=(kind)=>rect(0,0,W,H,kind==='volley'?'#d2e8e9':'#dcecf0',0)+cloud(70,65,.8)+cloud(285,100,.65)+circle(302,43,23,'#f6dc91');
export function arcadeIcon(id){
 const a={connect:circle(8,9,4,colors[0],ink)+circle(32,29,4,colors[0],ink)+line(8,13,8,29,colors[0],4)+line(8,29,28,29,colors[0],4)+circle(30,8,4,colors[1],ink)+circle(15,20,4,colors[1],ink)+line(30,12,30,20,colors[1],4)+line(30,20,19,20,colors[1],4),sky:cloud(13,30,.31)+cloud(29,15,.27)+star(14,9,.5),drop:fruit(11,12,false,0)+fruit(29,25,false,1),flappy:cloud(20,13,.4)+rect(28,0,8,13,colors[1],2,ink)+rect(28,28,8,12,colors[1],2,ink)+star(13,24,.5),drive:rect(6,15,28,13,colors[0],4,ink)+circle(12,29,5,ink)+circle(28,29,5,ink)+rect(12,9,16,10,'#d4e9ec',3,ink),volley:circle(20,14,10,'#fff5dc',ink)+line(20,25,20,37,ink,2)+line(7,32,33,32,colors[1],3),tumble:line(5,10,26,10,colors[1],5)+line(13,25,35,25,colors[1],5)+circle(30,15,6,colors[0],ink),fall:cloud(11,9,.25)+cloud(30,25,.25)+star(11,29,.5),tap:rect(3,3,15,15,colors[0],4,ink)+rect(22,3,15,15,colors[1],4,ink)+rect(3,22,15,15,colors[1],4,ink)+rect(22,22,15,15,colors[2],4,ink)};
 return '<svg viewBox="0 0 40 40" aria-hidden="true">'+(a[id]||'')+'</svg>';
}
export function connectPuzzle(n,random=Math.random){
 // A snake is a Hamiltonian path. Split into segments, then rotate/reflect to get a guaranteed solution.
 const size=Math.min(7,4+Math.floor((n-1)/5)),cells=[];
 for(let y=0;y<size;y++)for(let i=0;i<size;i++){let x=y%2?size-1-i:i;cells.push([x,y]);}
 const transform=Math.floor(random()*8);
 const snake=cells.map(([x,y])=>{if(transform&1)x=size-1-x;if(transform&2)y=size-1-y;if(transform&4)[x,y]=[y,x];return y*size+x;});
 const pairs=Math.min(6,3+Math.floor((n-1)/3)),paths=[];let at=0;
 for(let i=0;i<pairs;i++){const remaining=snake.length-at,count=i===pairs-1?remaining:Math.max(2,Math.min(remaining-2*(pairs-i-1),Math.floor(remaining/(pairs-i))+Math.floor(random()*3)-1));paths.push(snake.slice(at,at+count));at+=count;}
 return {size,paths};
}
export function startArcade({id,level:n,board,progress,win,lose,status,onEnd=()=>{},onScore=()=>{}}){
 board.replaceChildren();board.classList.add('arcadeBoard');
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 360 420');svg.setAttribute('preserveAspectRatio','none');svg.setAttribute('role','application');svg.setAttribute('aria-label',arcadeInfo[id][1]);svg.setAttribute('tabindex','0');board.append(svg);
 const controls=document.createElement('div');controls.className='arcadeControls';board.append(controls);
 let alive=true,raf=0,last=0,elapsed=0,score=0,goal=1,down=false,px=180,py=210,keys=new Set(),listeners=[];
 function listen(el,event,fn,opts){el.addEventListener(event,fn,opts);listeners.push(()=>el.removeEventListener(event,fn,opts));}
 function stop(){if(!alive)return;alive=false;cancelAnimationFrame(raf);listeners.forEach(fn=>fn());}
 const endless=endlessIds.includes(id);
 function end(ok){if(!alive)return;stop();if(endless)onEnd(score);else ok?win():lose();}
 function earn(v,label='Puntos'){v=Math.max(score,Math.floor(v));if(v!==score){score=v;onScore(score,label);}}
 const update=(a,b=goal,label='Meta')=>{progress(a,b,label);if(a>=b)end(true);};
 const pos=e=>{const box=svg.getBoundingClientRect();return [clamp((e.clientX-box.left)*W/box.width,0,W),clamp((e.clientY-box.top)*H/box.height,0,H)];};
 function pointer(e){[px,py]=pos(e);}
 listen(svg,'pointerdown',e=>{e.preventDefault();svg.focus?.({preventScroll:true});pointer(e);down=true;svg.setPointerCapture?.(e.pointerId);press(px,py);});
 listen(svg,'pointermove',e=>{pointer(e);if(down)move(px,py);});
 listen(svg,'pointerup',()=>{down=false;release();});listen(svg,'pointercancel',()=>{down=false;release();});
 function control(label,key){const b=document.createElement('button');b.type='button';b.textContent=label;b.setAttribute('aria-label',key==='left'?'Izquierda':key==='right'?'Derecha':key==='up'?'Saltar':key==='gas'?'Acelerar':'Frenar');const on=e=>{e.preventDefault();keys.add(key);if(key==='up')press(px,py);b.setPointerCapture?.(e.pointerId);};listen(b,'pointerdown',on);for(const e of ['pointerup','pointercancel','lostpointercapture'])listen(b,e,()=>keys.delete(key));controls.append(b);}
 const map=id==='drive'?{ArrowLeft:'brake',ArrowRight:'gas',ArrowUp:'gas',' ':'gas',ArrowDown:'brake',d:'gas',a:'brake'}:{ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',' ':'up',ArrowDown:'brake',d:'gas',a:'brake'};
 listen(svg,'keydown',e=>{if(map[e.key]){e.preventDefault();keys.add(map[e.key]);if(map[e.key]==='up'&&!e.repeat)press(px,py);}});listen(svg,'keyup',e=>keys.delete(map[e.key]));listen(svg,'blur',()=>keys.clear());
 function steer(x,dt,speed=210){return clamp(keys.has('left')?x-speed*dt:keys.has('right')?x+speed*dt:down?x+clamp(px-x,-speed*dt,speed*dt):x,18,342);}
 let render=()=>{},step=()=>{},press=()=>{},move=()=>{},release=()=>{};
 status.textContent='';
 if(id==='connect'){
  const {size,paths}=connectPuzzle(n),unit=322/size,left=19,top=49,endpoints=new Map();paths.forEach((p,i)=>{endpoints.set(p[0],i);endpoints.set(p.at(-1),i);});
  const drawn=paths.map(()=>[]);let active=-1;goal=paths.length;
  const center=i=>[left+(i%size+.5)*unit,top+(Math.floor(i/size)+.5)*unit];
  const cell=(x,y)=>x>=left&&x<left+size*unit&&y>=top&&y<top+size*unit?Math.floor((y-top)/unit)*size+Math.floor((x-left)/unit):-1;
  const complete=i=>drawn[i].length>1&&endpoints.get(drawn[i][0])===i&&endpoints.get(drawn[i].at(-1))===i&&drawn[i][0]!==drawn[i].at(-1);
  function paint(){let h=rect(0,0,W,H,'#f8ecd8',0);for(let i=0;i<size*size;i++){const [x,y]=center(i);h+=rect(x-unit/2+2,y-unit/2+2,unit-4,unit-4,'#fff9eb',6,'#e2d3bc');}drawn.forEach((p,i)=>{if(p.length){h+='<polyline points="'+p.map(c=>center(c).join(',')).join(' ')+'" stroke="'+colors[i]+'" stroke-width="'+unit*.25+'" fill="none" stroke-linejoin="round" stroke-linecap="round"/>';}});for(const [i,c] of endpoints){const [x,y]=center(i);h+=circle(x,y,unit*.23,colors[c],ink)+circle(x-2,y-2,unit*.06,'#fff9ea');}svg.innerHTML=h;}
  function check(){const count=drawn.filter((_,i)=>complete(i)).length;progress(count,goal,'Conexiones');if(count===goal&&drawn.flat().length===size*size)end(true);else if(count===goal)status.textContent='Llena todas las casillas';else status.textContent='';}
  press=(x,y)=>{const i=cell(x,y);if(i<0)return;const ep=endpoints.get(i);if(ep!==undefined){active=ep;drawn[ep]=[i];paint();check();return;}if(active>=0)move(x,y);};
  move=(x,y)=>{const i=cell(x,y);if(i<0||active<0)return;const p=drawn[active],last=p.at(-1);if(i===last)return;const prev=p.indexOf(i);if(prev>=0){p.splice(prev+1);paint();check();return;}if(complete(active)||Math.abs(i%size-last%size)+Math.abs(Math.floor(i/size)-Math.floor(last/size))!==1)return;if(endpoints.has(i)&&endpoints.get(i)!==active||drawn.some((q,k)=>k!==active&&q.includes(i)))return;p.push(i);paint();check();};
  release=()=>{};paint();progress(0,goal,'Conexiones');return stop;
 }
 if(id==='tap'){
  const size=Math.min(7,3+Math.floor((n-1)/4)),palette=Math.min(6,3+Math.floor(n/6)),target=Math.floor(Math.random()*palette),cells=Array.from({length:size*size},()=>Math.floor(Math.random()*palette));if(cells.every(v=>v===target))cells[0]=(target+1)%palette;
  const unit=324/size,left=18,top=66,limit=18+size*size*1.7;goal=cells.length;
  render=()=>{let h=rect(0,0,W,H,'#f9ecd8',0)+circle(180,32,20,colors[target],ink)+star(180,32,.45);cells.forEach((c,i)=>{const x=left+i%size*unit,y=top+Math.floor(i/size)*unit;h+=rect(x+3,y+3,unit-6,unit-6,colors[c],10,ink)+circle(x+unit*.32,y+unit*.42,3,ink)+circle(x+unit*.68,y+unit*.42,3,ink);});svg.innerHTML=h;};
  press=(x,y)=>{if(x<left||y<top||x>=left+size*unit||y>=top+size*unit)return;const i=Math.floor((y-top)/unit)*size+Math.floor((x-left)/unit);cells[i]=(cells[i]+1)%palette;update(cells.filter(v=>v===target).length,goal,'Colores');};
  step=dt=>{status.textContent=Math.max(0,Math.ceil(limit-elapsed))+' s';if(elapsed>limit)end(false);};progress(cells.filter(v=>v===target).length,goal,'Colores');
 }else if(id==='sky'){
  let x=180,y=350,vx=0,vy=-550,cam=0,highest=350,nextY=310,lastX=180,index=0,platforms=[],shield=0,boostTime=0;
  const make=()=>{const depth=Math.max(0,(350-nextY)/72),safe=index%4===0||index<4;const type=safe?'normal':Math.random()<Math.min(.28,.05+depth*.0015)?'danger':pick(['normal','normal','normal','spring','shield','rocket','moving']);lastX=index===0?180:clamp(lastX+rand(-105,105),48,312);platforms.push({x:lastX,y:nextY,type,phase:rand(0,6),base:lastX});nextY-=rand(59,76);index++;};
  while(nextY>-500)make();control('◀','left');control('▶','right');
  step=dt=>{const target=keys.has('left')?-300:keys.has('right')?300:down?clamp((px-x)*8,-300,300):0;vx+=(target-vx)*Math.min(1,dt*12);x=(x+vx*dt+W)%W;shield=Math.max(0,shield-dt);boostTime=Math.max(0,boostTime-dt);const old=y;vy+=850*dt;y+=vy*dt;
   for(const p of platforms)if(p.type==='moving')p.x=clamp(p.base+Math.sin(elapsed*2+p.phase)*46,40,320);
   if(vy>0)for(const p of platforms){if(old+16<=p.y&&y+16>=p.y&&Math.abs(x-p.x)<49){if(p.type==='danger'&&!shield)return end(false);y=p.y-16;vy=p.type==='spring'?-740:p.type==='rocket'?-980:-535;if(p.type==='shield')shield=12;if(p.type==='rocket')boostTime=1;p.type=p.type==='danger'?'normal':p.type;break;}}
   highest=Math.min(highest,y);cam=Math.min(cam,y-155);while(nextY>cam-220)make();platforms=platforms.filter(p=>p.y<cam+H+100);earn((350-highest)/65,'Altura');status.textContent=shield?'Escudo '+Math.ceil(shield)+' s':boostTime?'¡Impulso!':'';
   if(y-cam>H+50)end(false);
  };
  render=()=>{let h=backdrop();for(const p of platforms)if(p.y-cam>-40&&p.y-cam<H+40){const yy=p.y-cam;h+=p.type==='danger'?rect(p.x-43,yy,86,13,'#d894a1',6,ink)+Array.from({length:6},(_,i)=>'<path d="M'+(p.x-39+i*14)+' '+yy+'l7-12 7 12Z" fill="#a86b80" stroke="'+ink+'" stroke-width="1"/>').join(''):cloud(p.x,yy+3,1.05);if(p.type==='spring')h+=line(p.x-11,yy-5,p.x+11,yy-5,'#83ab72',5)+line(p.x-8,yy-13,p.x+8,yy-13,'#83ab72',4);if(p.type==='shield')h+=circle(p.x,yy-17,10,'#9fd8e6',ink);if(p.type==='rocket')h+=star(p.x,yy-18,.65);if(p.type==='moving')h+=line(p.x-12,yy-1,p.x+12,yy-1,'#91a7c4',3);}if(shield)h+=circle(x,y-cam,29,'#b9e4ed66','#80bbc9');svg.innerHTML=h+cat(x,y-cam,48,clamp(vx/24,-14,14));};
 }else if(id==='drop'||id==='fall'){
  let x=180,vx=0,lives=3,spawn=0,objects=[],good=0,distance=0,flash=0;
  control('◀','left');control('▶','right');
  step=dt=>{const target=keys.has('left')?-340:keys.has('right')?340:down?clamp((px-x)*9,-340,340):0;vx+=(target-vx)*Math.min(1,dt*10);x=clamp(x+vx*dt,19,341);flash=Math.max(0,flash-dt);const speed=Math.min(390,145+elapsed*2.1);spawn-=dt;if(spawn<=0){spawn=Math.max(.23,.78-elapsed*.003);objects.push({x:rand(26,334),y:id==='drop'?-30:450,bad:Math.random()<Math.min(.63,.25+elapsed*.002),i:Math.floor(rand(0,8)),drift:rand(-30,30)});}const y=id==='drop'?365:110;distance+=speed*dt;
   for(const o of objects){o.y+=(id==='drop'?1:-1)*speed*dt;o.x=clamp(o.x+(id==='fall'?o.drift:0)*dt,20,340);if(!o.hit&&Math.abs(o.y-y)<24&&Math.abs(o.x-x)<29){o.hit=true;if(o.bad){if(!flash){flash=.65;if(--lives===0)return end(false);}}else{good++;earn(id==='drop'?good:Math.floor(distance/150)+good*3,id==='drop'?'Frutas':'Distancia');}}}
   if(id==='fall')earn(Math.floor(distance/150)+good*3,'Distancia');objects=objects.filter(o=>!o.hit&&o.y>-60&&o.y<480);status.textContent='♥ '.repeat(lives).trim();};
  render=()=>{let h=backdrop(id);if(id==='drop')h+=rect(0,392,W,28,'#b9cfa3',0);else h+=cloud(50,(elapsed*45)%450,.55);for(const o of objects)h+=id==='drop'?fruit(o.x,o.y,o.bad,o.i):o.bad?hazard(o.x,o.y,o.i%3):star(o.x,o.y,.75);svg.innerHTML=h+'<g opacity="'+(flash&&Math.floor(flash*12)%2?.45:1)+'">'+cat(x,id==='drop'?365:110,55,clamp(vx/30,-12,12))+'</g>';};
 }else if(id==='flappy'){
  let y=205,vy=0,started=false,spawn=0,pipes=[],mid=210;press=()=>{started=true;vy=-245;};control('▲','up');status.textContent='Toca para volar';
  step=dt=>{if(!started)return;vy+=680*dt;y+=vy*dt;spawn-=dt;const gap=Math.max(101,166-score*.65),speed=Math.min(260,126+score*1.8);if(spawn<=0){spawn=Math.max(1.12,1.95-score*.012);mid=clamp(mid+rand(-85,85),gap/2+23,H-gap/2-23);pipes.push({x:W+25,mid,gap,passed:false});}for(const p of pipes){p.x-=speed*dt;if(Math.abs(p.x-90)<38&&(y-15<p.mid-p.gap/2||y+15>p.mid+p.gap/2))return end(false);if(p.x+27<90-17&&!p.passed){p.passed=true;earn(score+1,'Obstáculos');}}pipes=pipes.filter(p=>p.x>-70);if(y<15||y>H-15)end(false);status.textContent='';};
  render=()=>{let h=backdrop();for(const p of pipes){h+=rect(p.x-24,-8,48,p.mid-p.gap/2+8,'#9fbd89',6,ink)+rect(p.x-24,p.mid+p.gap/2,48,H-p.mid-p.gap/2+8,'#9fbd89',6,ink)+rect(p.x-28,p.mid-p.gap/2-12,56,12,'#bfd3a2',3,ink)+rect(p.x-28,p.mid+p.gap/2,56,12,'#bfd3a2',3,ink);}svg.innerHTML=h+cat(90,y,46,clamp(vy/18,-20,35));};
 }else if(id==='drive'){
  let distance=0,furthest=0,v=0,fuel=100,y=0,vy=0,angle=0,av=0,grounded=true,coins=0,items=[],nextGroup=220,nextFuel=700,started=false,driveTime=0;
  control('◀','brake');control('▶','gas');
  const terrain=x=>290+(30+Math.min(45,x/1700))*Math.sin(x/77)+19*Math.sin(x/32)+8*Math.sin(x/18);
  const slope=x=>(terrain(x+12)-terrain(x-12))/24;
  y=terrain(0)-23;
  function generate(){while(nextGroup<furthest+600){const count=3+Math.floor(rand(0,3));for(let i=0;i<count;i++)items.push({x:nextGroup+i*25,kind:'coin'});nextGroup+=rand(150,260)+count*25;}while(nextFuel<furthest+600){items.push({x:nextFuel,kind:'fuel'});nextFuel+=rand(650,980);}}
  step=dt=>{const gas=keys.has('gas')||down,brake=keys.has('brake');if(gas)started=true;if(!started)return;const sl=slope(distance),power=fuel>0&&gas?145:0;v=clamp(v+(power+(grounded?sl*110:0)-(brake?215:0)-v*.43)*dt,0,265);distance+=v*dt;furthest=Math.max(furthest,distance);if(v>=15&&!document.hidden)driveTime+=dt;fuel=clamp(fuel-dt*(gas?2.7:0.65),0,100);
   const floor=terrain(distance)-23,groundAngle=Math.atan(sl);if(grounded){vy=sl*v;if(floor-y>Math.max(5,vy*dt+4)&&v>100)grounded=false;else{y=floor;angle+=(groundAngle-angle)*Math.min(1,dt*12);av=0;}}if(!grounded){vy+=480*dt;y+=vy*dt;av+=((gas?1:0)-(brake?1:0))*dt*4;angle+=av*dt;if(y>=floor){if(Math.abs(angle-groundAngle)>1.45||vy>380)return end(false);grounded=true;y=floor;vy=0;av=0;}}if(Math.abs(angle)>2.1)return end(false);
   generate();for(const it of items){if(!it.hit&&Math.abs(it.x-distance)<28&&Math.abs(terrain(it.x)-42-y)<48){it.hit=true;if(it.kind==='fuel')fuel=Math.min(100,fuel+48);else coins++;}}items=items.filter(it=>!it.hit&&it.x>distance-120);earn(driveReward(furthest,coins,driveTime),'Monedas');status.textContent='⛽ '+Math.ceil(fuel)+'% · '+Math.floor(furthest/10)+' m';if(fuel<=0&&v<8)end(false);
  };
  render=()=>{let h=backdrop(),offset=distance-95;let points='M0 '+terrain(offset);for(let i=0;i<=W;i+=5)points+='L'+i+' '+terrain(offset+i);h+='<path d="'+points+'L360 420H0Z" fill="#a8c68c" stroke="#78965e" stroke-width="3"/>';for(const it of items){const x=it.x-offset,yy=terrain(it.x)-43;if(x<-20||x>380)continue;h+=it.kind==='coin'?tokenArt(x,yy):rect(x-11,yy-14,22,28,'#d88a86',4,ink)+rect(x-5,yy-18,10,5,'#746c61',2)+line(x-5,yy,x+5,yy,'#fff3d8',3);}h+='<g transform="translate(95 '+y+') rotate('+(angle*180/Math.PI)+')">'+cat(0,-19,42)+rect(-34,-9,68,24,'#df9eae',8,ink)+rect(-18,-25,36,20,'#cce7e9',6,ink)+line(0,-24,0,-8,ink,2)+rect(-36,4,7,7,'#f8e3a2',2)+rect(29,4,7,7,'#f8e3a2',2)+circle(-22,18,12,ink)+circle(22,18,12,ink)+circle(-22,18,6,'#e9dfcc')+circle(22,18,6,'#e9dfcc')+line(-22,12,-22,24,'#a79b86',2)+line(22,12,22,24,'#a79b86',2)+'</g>';h+=rect(12,12,104,10,'#f6e9d4',5,ink)+rect(14,14,100*fuel/100,6,fuel<20?'#d88a86':'#8cb47b',3);svg.innerHTML=h;};
  generate();
 }else if(id==='volley'){
  goal=Math.min(10,3+Math.floor(n/3));let x=95,opp=270,y=348,vy=0,bx=100,by=190,vx=105,bvy=-70,enemy=0,serve=.3;control('◀','left');control('▲','up');control('▶','right');
  press=()=>{if(y>=347)vy=-330;};
  function reset(side){bx=side?270:90;by=190;vx=side?-110:110;bvy=-100;serve=.45;}
  step=dt=>{x=clamp(steer(x,dt,230),20,157);vy+=660*dt;y=Math.min(348,y+vy*dt);if(y===348)vy=0;opp=clamp(opp+clamp(bx-opp,-(85+n*4)*dt,(85+n*4)*dt),203,337);if(serve>0){serve-=dt;return;}const oldX=bx;bx+=vx*dt;bvy+=330*dt;by+=bvy*dt;if(bx<12||bx>348){vx*=-1;bx=clamp(bx,12,348);}if((oldX<180&&bx>=180||oldX>180&&bx<=180)&&by>258){vx*=-1;bx=oldX;}if(bvy>0&&Math.abs(bx-x)<30&&Math.abs(by-(y-16))<24){bvy=-315;vx=155;by=y-38;}if(bvy>0&&Math.abs(bx-opp)<27&&by>288&&by<347){bvy=-290;vx=-150;by=282;}if(by>=383){if(bx>180){update(++score,goal,'Puntos');reset(false);}else{enemy++;if(enemy>=goal+1)return end(false);reset(true);}}status.textContent=score+' : '+enemy;};
  render=()=>{let h=backdrop('volley')+rect(0,378,W,42,'#efd8a3',0)+line(180,258,180,384,ink,4);for(let y=262;y<350;y+=12)h+=line(171,y,189,y,'#fff5de',2);svg.innerHTML=h+cat(x,y,53)+cat(opp,348,53)+ball(bx,by);};
 }else if(id==='tumble'){
  let x=180,y=50,vx=0,vy=0,cam=0,highest=0,nextY=108,index=0,platforms=[];
  function gen(){while(nextY<cam+H+230){const width=Math.max(58,92-index*.28);const gap=rand(width/2+12,W-width/2-12);platforms.push({y:nextY,gap,width,base:gap,type:index<4?'normal':pick(['normal','normal','moving','spike','split'])});nextY+=rand(63,81);index++;}}
  gen();control('◀','left');control('▶','right');
  step=dt=>{const target=keys.has('left')?-310:keys.has('right')?310:down?clamp((px-x)*8,-310,310):0;vx+=(target-vx)*Math.min(1,dt*9);x=(x+vx*dt+W)%W;const old=y;vy=Math.min(465,vy+680*dt);y+=vy*dt;
   for(const p of platforms){if(p.type==='moving')p.gap=clamp(p.base+Math.sin(elapsed*1.8+p.y)*38,p.width/2+8,W-p.width/2-8);const inGap=Math.abs(x-p.gap)<p.width/2-14||(p.type==='split'&&(x<22||x>338));if(old+16<=p.y&&y+16>=p.y&&!inGap){if(p.type==='spike')return end(false);y=p.y-16;vy=0;break;}}
   cam+=Math.min(155,31+elapsed*.64)*dt;cam=Math.max(cam,y-260);highest=Math.max(highest,y);gen();platforms=platforms.filter(p=>p.y>cam-85);earn(Math.max(0,(highest-50)/70),'Descenso');if(y-cam<-24)end(false);
  };
  render=()=>{let h=backdrop();for(const p of platforms)if(p.y-cam>-12&&p.y-cam<H+15){const yy=p.y-cam,left=p.gap-p.width/2,right=p.gap+p.width/2,edge=p.type==='split'?36:0,col=p.type==='spike'?'#d38fa1':p.type==='moving'?'#a6b9d3':'#a9c78e';h+=rect(edge,yy,Math.max(0,left-edge),12,col,4,ink)+rect(right,yy,Math.max(0,W-right-edge),12,col,4,ink);if(p.type==='spike')for(let i=0;i<W;i+=15)if(i+15<left||i>right)h+='<path d="M'+i+' '+yy+'l7-10 7 10Z" fill="#ad7182" stroke="'+ink+'"/>'; }svg.innerHTML=h+cat(x,y-cam,47,clamp(vx/13,-25,25));};
 }

 if(endless)onScore(0,'Puntos');else progress(score,goal,'Meta');function frame(t){if(!alive)return;const dt=last?Math.min(.035,(t-last)/1000):0;last=t;elapsed+=dt;step(dt);if(!alive)return;render();raf=requestAnimationFrame(frame);}render();raf=requestAnimationFrame(frame);stop.finish=()=>end(false);return stop;
}
