// Ilustraciones originales del gatito fresa y el gatito arándano.
function drawCatArt(canvas) {
  if(canvas.dataset.drawn)return;
  canvas.dataset.drawn='1';
  const c=canvas.getContext('2d'), w=canvas.width, h=canvas.height;
  canvas.width=w*2; canvas.height=h*2; c.scale(2,2);
  const ink='#4b393a';
  c.lineCap='round'; c.lineJoin='round';
  function path(d,fill,stroke=ink,width=3) {
    const p=new Path2D(d);
    if(fill){c.fillStyle=fill;c.fill(p);}
    if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke(p);}
  }
  function ellipse(x,y,rx,ry,fill,stroke=null,lw=3) {
    c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fillStyle=fill;c.fill();
    if(stroke){c.strokeStyle=stroke;c.lineWidth=lw;c.stroke();}
  }
  function at(x,y,scale,angle,draw) {c.save();c.translate(x,y);c.rotate(angle);c.scale(scale,scale);draw();c.restore();}
  function heart(x,y,s,angle,color='#d87283') {at(x,y,s,angle,()=>path('M0 5 C-16 -10 -28 8 0 24 C28 7 16 -10 0 5Z',color,null));}
  function star(x,y,s) {at(x,y,s,0,()=>path('M0 -12 Q1 -2 10 0 Q2 2 0 12 Q-2 2 -10 0 Q-2 -1 0 -12Z','#efbf68','#a67b48',1));}
  function cat(blue=false,mood='') {
    const fur=blue?'#8c91c5':'#e88188', shade=blue?'#7179ab':'#ce616d';
    path('M35 43 C55 52 76 51 77 32 Q77 21 84 23 Q94 25 91 43 C88 62 65 70 34 58 Z',fur,ink,4);
    path('M-57 -26 Q-69 -51 -54 -63 Q-44 -68 -25 -53 Q-2 -66 25 -54 Q45 -74 54 -66 Q63 -56 58 -30 Q75 -7 67 19 Q67 42 48 56 Q41 68 22 65 Q-1 78 -24 65 Q-45 67 -55 50 Q-74 30 -68 5 Q-73 -10 -57 -26Z',fur,ink,4);
    if(!blue){
      for(const [x,y] of [[-54,-36],[-61,-13],[-55,27],[50,-37],[57,20],[-41,46],[31,51],[4,55]]) at(x,y,1,.25,()=>ellipse(0,0,2,3.5,'#ffe7b5'));
      path('M-22 -55 Q-15 -64 -8 -61 Q-16 -72 -14 -75 Q-1 -71 2 -64 L10 -84 Q17 -86 15 -73 L11 -62 Q27 -69 33 -67 Q25 -58 17 -55 L29 -49 Q10 -48 4 -55 Q-4 -47 -13 -48 L-9 -56Z','#8da66f',ink,2.7);
    }else{path('M-22 -53 L-31 -64 L-14 -61 L-15 -76 L0 -65 L10 -78 L14 -62 L32 -65 L23 -52 Q4 -43 -22 -53Z','#686f9b',ink,3);}
    path('M-48 -15 Q-52 -32 -43 -34 L-28 -26 Q-7 -33 21 -27 L38 -36 Q46 -37 45 -16 Q55 -7 49 8 Q43 26 16 31 Q-9 37 -34 26 Q-58 16 -48 -15Z','#fff9ee',ink,3.4);
    for(const x of [-13,-4,6]) path('M'+x+' -27 l1 7',null,'#c9bfc1',3);
    if(mood==='tired'){path('M-30 -4 q6 5 12 0 M15 -4 q6 5 12 0',null,ink,3);}
    else if(mood==='happy'||mood==='love'){path('M-30 0 q6 -10 12 0 M15 0 q6 -10 12 0',null,ink,3);}
    else if(mood==='sad'||mood==='stress'){ellipse(-24,-4,3.7,4.2,ink);ellipse(21,-4,3.7,4.2,ink);path('M-30 -11 l10 -4 M15 -15 l10 4',null,ink,2);}
    else{ellipse(-24,-4,3.7,4.2,ink);ellipse(21,-4,3.7,4.2,ink);}
    ellipse(-34,5,7,3.7,'#efa8b5');ellipse(31,5,7,3.7,'#efa8b5');
    if(mood==='sad'||mood==='stress'||mood==='miss')path('M-8 10 Q0 1 8 10',null,ink,3);
    else if(mood==='tired'||mood==='hungry')ellipse(0,7,4,5,ink);
    else path('M-9 2 Q-5 10 -1 4 Q3 11 8 2',null,ink,3.4);
    path('M-47 -1 l-14 -3 M-48 6 l-14 3 M46 -2 l12 -4 M47 5 l13 2',null,ink,2.6);
    ellipse(-22,62,12,6,'#fff8ed',ink,3);ellipse(24,61,12,6,'#fff8ed',ink,3);
    ellipse(-38,31,8,6,'#fff8ed',ink,2.7);ellipse(37,30,8,6,'#fff8ed',ink,2.7);
    path('M-16 42 Q0 46 15 40',null,shade,2.4);
  }
  const art=canvas.dataset.art;
  if(art==='mood-fany'||art==='mood-marcos'){
    at(98,76,.69,0,()=>cat(art==='mood-marcos',canvas.dataset.mood||''));
    if(['love','mimos','miss'].includes(canvas.dataset.mood))heart(163,31,.5,.12);
    else if(canvas.dataset.mood==='happy')star(163,35,.7);
    else if(canvas.dataset.mood==='tired'){c.font='bold 15px Georgia';c.fillStyle='#686f9b';c.fillText('Zz',153,37);}
  }else if(art==='couple'){
    ellipse(280,263,192,15,'#ddc5b6');
    at(348,177,1.28,.12,()=>cat(true));at(205,177,1.31,-.10,()=>cat());
    heart(275,53,.9,-.12);heart(414,82,.5,.19,'#ca8197');heart(111,106,.53,-.3);
    star(102,189,.7);star(448,183,.8);star(332,44,.5);
  }else if(art==='letter'){
    at(101,76,.69,-.12,()=>{cat();path('M-58 6 L50 6 L53 62 L-55 63Z','#fff3de');path('M-58 6 L-5 44 L50 6 M-55 63 L-20 33 M53 62 L17 32',null,'#ac7669',2);heart(-3,29,.55,0);});
    heart(157,30,.41,.2);star(41,57,.6);
  }else if(art==='ticket'){
    at(93,76,.8,-.15,()=>{path('M-73 -31 H75 V-12 Q59 -9 61 1 Q60 12 75 13 V33 H-73 V15 Q-56 12 -57 1 Q-57 -10 -73 -12Z','#edba83');path('M39 -27 V28',null,'#9a6b48',2);for(const y of [-16,-7,2,11,20])path('M48 '+y+' h12',null,'#956348',2);heart(-16,-13,1,0,'#b85a64');});star(39,36,.75);heart(158,48,.5,.2);
  }else{
    at(104,74,.7,.13,()=>{path('M-62 -65 H61 V68 H-62Z','#fffaf2');path('M-49 -52 H48 V38 H-49Z','#d8cce4','#938199',2);at(-1,-4,.56,0,()=>cat(true));heart(0,45,.36,0);});star(40,68,.8);heart(157,40,.48,.2);
  }
}


document.querySelectorAll('canvas[data-art]').forEach(drawCatArt);
