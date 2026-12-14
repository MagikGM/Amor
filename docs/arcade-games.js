import {catArt,coinArt} from './world-art.js?v=3.0.0';
export const arcadeInfo={
 connect:['Conecta','Une las parejas del mismo color sin cruzar caminos.'],sky:['Salto a las nubes','Desliza para saltar de nube en nube.'],drop:['Lluvia de frutas','Atrapa comida, esquiva la basura.'],flappy:['Gato volador','Toca para aletear entre los obstáculos.'],drive:['Colinas','Acelera o frena para llegar a la meta.'],volley:['Vóley de playa','Desliza y salta para devolver la pelota.'],tumble:['Rodando','Baja por las aberturas de las plataformas.'],fall:['Caída libre','Esquiva las nubes y recoge estrellas.'],tap:['Color Tap','Cambia todas las fichas al color objetivo.']
};
export const arcadeIds=Object.keys(arcadeInfo);
const colors=['#e6a0ad','#93b97d','#8fc5dd','#eac66e','#b6a4dc','#e8b38a'];
const ink='#654b4b',W=360,H=420,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),rand=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.floor(Math.random()*a.length)];
const rect=(x,y,w,h,c,r=8,stroke='none')=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+c+'" stroke="'+stroke+'" stroke-width="1.6"/>';
const circle=(x,y,r,c,s='none')=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'" stroke="'+s+'" stroke-width="1.6"/>';
const line=(x,y,x2,y2,c,w=3)=>'<path d="M'+x+' '+y+'L'+x2+' '+y2+'" stroke="'+c+'" stroke-width="'+w+'" stroke-linecap="round" fill="none"/>';
const cloud=(x,y,s=1)=>'<g transform="translate('+x+' '+y+') scale('+s+')" fill="#fffaf0" stroke="#b6cdd2" stroke-width="1.5"><path d="M-35 8Q-45-8-23-13Q-17-35 3-21Q25-31 31-10Q48-7 36 8Z"/></g>';
const star=(x,y,s=1)=>'<g transform="translate('+x+' '+y+') scale('+s+')"><path d="M0-15 4-5 15-4 7 4 10 15 0 9-10 15-7 4-15-4-4-5Z" fill="#f4d578" stroke="#ad8c53" stroke-width="1.5"/></g>';
const cat=(x,y,s=44,angle=0)=>'<g transform="translate('+x+' '+y+') rotate('+angle+')">'+catArt({shape:'avocado',color:'#93b779'}).replace('<svg ','<svg x="'+(-s/2)+'" y="'+(-s/2)+'" width="'+s+'" height="'+s+'" ')+'</g>';
const ball=(x,y)=>circle(x,y,12,'#fff5dc',ink)+'<path d="M'+(x-11)+' '+y+'Q'+x+' '+(y-9)+' '+(x+10)+' '+(y+4)+'M'+x+' '+(y-11)+'Q'+(x+7)+' '+y+' '+(x-3)+' '+(y+11)+'" fill="none" stroke="#d7a486" stroke-width="2"/>';
const fruit=(x,y,bad=false,i=0)=>bad?'<g transform="translate('+x+' '+y+')">'+rect(-10,-12,20,24,'#aaa7a1',4,ink)+line(-12,-14,12,-14,ink)+line(-5,-17,5,-17,ink)+'</g>':'<g transform="translate('+x+' '+y+')">'+circle(0,2,12,colors[i%colors.length],ink)+'<path d="M0-10q-2-9 9-10q3 8-9 10Z" fill="#91b67a" stroke="'+ink+'" stroke-width="1.3"/>'+circle(-4,-1,3,'#fff8e7')+'</g>';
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
export function startArcade({id,level:n,board,progress,win,lose,status}){
 board.replaceChildren();board.classList.add('arcadeBoard');
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 360 420');svg.setAttribute('preserveAspectRatio','none');svg.setAttribute('role','application');svg.setAttribute('aria-label',arcadeInfo[id][1]);svg.setAttribute('tabindex','0');board.append(svg);
 const controls=document.createElement('div');controls.className='arcadeControls';board.append(controls);
 let alive=true,raf=0,last=0,elapsed=0,score=0,goal=1,down=false,px=180,py=210,keys=new Set(),listeners=[];
 function listen(el,event,fn,opts){el.addEventListener(event,fn,opts);listeners.push(()=>el.removeEventListener(event,fn,opts));}
 function stop(){if(!alive)return;alive=false;cancelAnimationFrame(raf);listeners.forEach(fn=>fn());}
 function end(ok){if(!alive)return;stop();ok?win():lose();}
 const update=(a,b=goal,label='Meta')=>{progress(a,b,label);if(a>=b)end(true);};
 const pos=e=>{const box=svg.getBoundingClientRect();return [clamp((e.clientX-box.left)*W/box.width,0,W),clamp((e.clientY-box.top)*H/box.height,0,H)];};
 function pointer(e){[px,py]=pos(e);}
 listen(svg,'pointerdown',e=>{e.preventDefault();svg.focus?.({preventScroll:true});pointer(e);down=true;svg.setPointerCapture?.(e.pointerId);press(px,py);});
 listen(svg,'pointermove',e=>{pointer(e);if(down)move(px,py);});
 listen(svg,'pointerup',()=>{down=false;release();});listen(svg,'pointercancel',()=>{down=false;release();});
 function control(label,key){const b=document.createElement('button');b.type='button';b.textContent=label;b.setAttribute('aria-label',key==='left'?'Izquierda':key==='right'?'Derecha':key==='up'?'Saltar':key==='gas'?'Acelerar':'Frenar');const on=e=>{e.preventDefault();keys.add(key);if(key==='up')press(px,py);b.setPointerCapture?.(e.pointerId);};listen(b,'pointerdown',on);for(const e of ['pointerup','pointercancel','lostpointercapture'])listen(b,e,()=>keys.delete(key));controls.append(b);}
 const map={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',' ':'up',ArrowDown:'brake',d:'gas',a:'brake'};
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
  goal=Math.min(35,7+n);let x=180,y=350,vy=-335,cam=0,highest=350;const platforms=[{x:180,y:376},...Array.from({length:goal+5},(_,i)=>({x:rand(65,295),y:300-i*65}))];platforms[1].x=180;for(let i=2;i<platforms.length;i++)platforms[i].x=clamp(platforms[i].x,platforms[i-1].x-105,platforms[i-1].x+105);
  control('◀','left');control('▶','right');
  step=dt=>{const old=y;x=steer(x,dt,250);vy+=490*dt;y+=vy*dt;if(vy>0){for(const p of platforms){if(old+16<=p.y&&y+16>=p.y&&Math.abs(x-p.x)<58){y=p.y-16;vy=-335;break;}}}highest=Math.min(highest,y);cam=Math.min(cam,y-150);update(Math.min(goal,Math.floor((350-highest)/65)),goal,'Altura');if(y-cam>H+45)end(false);};
  render=()=>{let h=backdrop();for(const p of platforms)if(p.y-cam>-40&&p.y-cam<H+30)h+=cloud(p.x,p.y-cam+8,1.15);svg.innerHTML=h+cat(x,y-cam,48);};
 }else if(id==='drop'||id==='fall'){
  goal=Math.min(35,8+n);let x=180,lives=3,spawn=0,objects=[];control('◀','left');control('▶','right');
  step=dt=>{x=steer(x,dt,280);spawn-=dt;if(spawn<=0){spawn=Math.max(.36,.82-n*.012);objects.push({x:rand(26,334),y:id==='drop'?-25:445,bad:Math.random()<.32,i:Math.floor(rand(0,6))});}const y=id==='drop'?365:110;for(const o of objects){o.y+=(id==='drop'?1:-1)*(145+Math.min(n*4,130))*dt;if(!o.hit&&Math.abs(o.y-y)<23&&Math.abs(o.x-x)<31){o.hit=true;if(o.bad){if(--lives===0)return end(false);}else update(++score,goal,'Aciertos');}}objects=objects.filter(o=>!o.hit&&o.y>-55&&o.y<480);status.textContent='♥ '.repeat(lives).trim();};
  render=()=>{let h=backdrop(id);if(id==='drop')h+=rect(0,392,W,28,'#b9cfa3',0);for(const o of objects)h+=id==='drop'?fruit(o.x,o.y,o.bad,o.i):o.bad?cloud(o.x,o.y,.7):star(o.x,o.y,.75);svg.innerHTML=h+cat(x,id==='drop'?365:110,55);};
 }else if(id==='flappy'){
  goal=Math.min(25,5+n);let y=205,vy=0,started=false,spawn=0,pipes=[];press=()=>{started=true;vy=-235;};control('▲','up');status.textContent='Toca para volar';
  step=dt=>{if(!started)return;vy+=620*dt;y+=vy*dt;spawn-=dt;const gap=Math.max(98,158-n*2);if(spawn<=0){spawn=1.8;pipes.push({x:W+25,mid:rand(100,320),gap,passed:false});}for(const p of pipes){p.x-=(126+Math.min(n*3,100))*dt;if(p.x+27<90-17&&!p.passed){p.passed=true;update(++score,goal,'Obstáculos');}if(Math.abs(p.x-90)<38&&(y-15<p.mid-p.gap/2||y+15>p.mid+p.gap/2))return end(false);}pipes=pipes.filter(p=>p.x>-70);if(y<15||y>H-15)end(false);status.textContent='';};
  render=()=>{let h=backdrop();for(const p of pipes){h+=rect(p.x-24,-8,48,p.mid-p.gap/2+8,'#9fbd89',6,ink)+rect(p.x-24,p.mid+p.gap/2,48,H-p.mid-p.gap/2+8,'#9fbd89',6,ink);}svg.innerHTML=h+cat(90,y,46,clamp(vy/20,-16,30));};
 }else if(id==='drive'){
  goal=Math.min(500,100+n*15);let distance=0,v=0,fuel=100,tilt=0;control('◀','brake');control('▶','gas');
  const terrain=x=>290+28*Math.sin(x/64)+14*Math.sin(x/29);
  step=dt=>{v=clamp(v+((keys.has('gas')||down)?88:keys.has('brake')?-150:-38)*dt,0,190);if(keys.has('brake'))v=Math.max(0,v-140*dt);distance+=v*dt;const slope=Math.abs(terrain(distance+14)-terrain(distance-14))/28;tilt=clamp(tilt+(v>145&&slope>.55?55:-40)*dt,0,100);fuel-=dt*(v>0?1.6:.4);update(Math.floor(distance/5),goal,'Distancia');if(fuel<=0||tilt>=100)end(false);status.textContent='⚡ '+Math.ceil(fuel)+'%'+(tilt>15?' · ⚠ '+Math.ceil(tilt)+'%':'');};
  render=()=>{let h=backdrop(),offset=distance-95;let points='M0 '+terrain(offset);for(let i=0;i<=W;i+=6)points+='L'+i+' '+terrain(offset+i);h+='<path d="'+points+'L360 420H0Z" fill="#adca91" stroke="#839f70" stroke-width="2"/>';const y=terrain(distance)-23,angle=Math.atan2(terrain(distance+14)-terrain(distance-14),28)*180/Math.PI+tilt*.5;h+='<g transform="translate(95 '+y+') rotate('+angle+')">'+cat(0,-12,41)+rect(-29,-8,58,23,'#e5a0b0',7,ink)+circle(-18,16,11,ink)+circle(18,16,11,ink)+circle(-18,16,4,'#e8dfce')+circle(18,16,4,'#e8dfce')+'</g>';svg.innerHTML=h;};
 }else if(id==='volley'){
  goal=Math.min(10,3+Math.floor(n/3));let x=95,opp=270,y=348,vy=0,bx=100,by=190,vx=105,bvy=-70,enemy=0,serve=.3;control('◀','left');control('▲','up');control('▶','right');
  press=()=>{if(y>=347)vy=-330;};
  function reset(side){bx=side?270:90;by=190;vx=side?-110:110;bvy=-100;serve=.45;}
  step=dt=>{x=clamp(steer(x,dt,230),20,157);vy+=660*dt;y=Math.min(348,y+vy*dt);if(y===348)vy=0;opp=clamp(opp+clamp(bx-opp,-(85+n*4)*dt,(85+n*4)*dt),203,337);if(serve>0){serve-=dt;return;}const oldX=bx;bx+=vx*dt;bvy+=330*dt;by+=bvy*dt;if(bx<12||bx>348){vx*=-1;bx=clamp(bx,12,348);}if((oldX<180&&bx>=180||oldX>180&&bx<=180)&&by>258){vx*=-1;bx=oldX;}if(bvy>0&&Math.abs(bx-x)<30&&Math.abs(by-(y-16))<24){bvy=-315;vx=155;by=y-38;}if(bvy>0&&Math.abs(bx-opp)<27&&by>288&&by<347){bvy=-290;vx=-150;by=282;}if(by>=383){if(bx>180){update(++score,goal,'Puntos');reset(false);}else{enemy++;if(enemy>=goal+1)return end(false);reset(true);}}status.textContent=score+' : '+enemy;};
  render=()=>{let h=backdrop('volley')+rect(0,378,W,42,'#efd8a3',0)+line(180,258,180,384,ink,4);for(let y=262;y<350;y+=12)h+=line(171,y,189,y,'#fff5de',2);svg.innerHTML=h+cat(x,y,53)+cat(opp,348,53)+ball(bx,by);};
 }else if(id==='tumble'){
  goal=Math.min(32,7+n);let x=180,y=50,vy=0,cam=0,highest=0;const platforms=Array.from({length:goal+7},(_,i)=>({y:105+i*70,gap:rand(65,295)}));control('◀','left');control('▶','right');
  step=dt=>{x=steer(x,dt,245);const old=y;vy=Math.min(300,vy+440*dt);y+=vy*dt;for(const p of platforms){if(old+16<=p.y&&y+16>=p.y&&Math.abs(x-p.gap)>32){y=p.y-16;vy=0;break;}}cam+=Math.min(82,32+n*1.5)*dt;cam=Math.max(cam,y-260);highest=Math.max(highest,y);update(Math.max(0,Math.floor((highest-50)/70)),goal,'Descenso');if(y-cam<-22)end(false);};
  render=()=>{let h=backdrop();for(const p of platforms)if(p.y-cam>-10&&p.y-cam<H+10){h+=rect(0,p.y-cam,p.gap-37,12,'#a9c78e',4,ink)+rect(p.gap+37,p.y-cam,W-p.gap-37,12,'#a9c78e',4,ink);}svg.innerHTML=h+cat(x,y-cam,47,Math.sin(elapsed*4)*13);};
 }
 progress(score,goal,'Meta');function frame(t){if(!alive)return;const dt=last?Math.min(.035,(t-last)/1000):0;last=t;elapsed+=dt;step(dt);if(!alive)return;render();raf=requestAnimationFrame(frame);}render();raf=requestAnimationFrame(frame);return stop;
}
