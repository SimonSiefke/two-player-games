// Hive Defenders: a co-op game. Bees shoot honey, and need nectar from flowers to keep shooting.
const CX=W/2,CY=392,HR=62,LEFT=24,TOP=80,RT=W-24,BOT=H-22;
const FOES={fly:{hp:1,v:88,r:15,dmg:3,pts:10},wasp:{hp:2,v:112,r:18,dmg:6,pts:20},beetle:{hp:5,v:44,r:25,dmg:12,pts:40},moth:{hp:2,v:74,r:22,dmg:5,pts:30},hornet:{hp:3,v:116,r:21,dmg:9,pts:50},bear:{hp:70,v:30,r:62,dmg:30,pts:600}};
const WAVES=[{fly:9},{fly:10,wasp:4},{fly:8,beetle:3,wasp:4},{moth:5,wasp:8,fly:6},{beetle:5,hornet:3,wasp:6},{moth:6,hornet:5,fly:14},{beetle:6,hornet:6,moth:5,wasp:6},{bear:1,fly:14,wasp:6}];
let bees=[],foes=[],drops=[],flowers=[],gifts=[],hive=100,points=0,wave=0,queue=[],spawnT=0,restT=0,hurtT=0,best=0,banner='',bannerT=0,stings=[];
try{best=+localStorage.getItem('hive-defenders-best')||0}catch{}
function begin(){hive=100;points=0;wave=0}
function round(){
  bees=[0,1].map(i=>({i,x:CX+(i?110:-110),y:CY,vx:0,vy:0,a:i?0:Math.PI,nectar:12,cool:0,down:0,spread:0,rapid:0,safe:0,help:0}));foes=[];drops=[];gifts=[];stings=[];
  const spots=[[150,190],[150,590],[W-150,190],[W-150,590],[430,150],[W-430,150],[430,640],[W-430,640]];flowers=spots.map(([x,y],k)=>({x:x+rand(-24,24),y:y+rand(-16,16),n:12,t:0,c:['#f58fb4','#fff','#b58af0','#ff9a5a'][k%4]}));
  if(demo){hive=100;wave=1}begin();next();
}
function next(){queue=[];const w=WAVES[wave];for(const k in w)for(let i=0;i<w[k];i++)queue.push(k);shuffle(queue);if(w.bear){queue=queue.filter(k=>k!=='bear');queue.splice(3,0,'bear')}spawnT=1.6;banner=w.bear?'The bear wants your honey!':'Wave '+(wave+1)+' of '+WAVES.length;bannerT=2.4;if(wave)chime(62,[0,5,9],.1,.12)}
function spawn(k){const s=Math.random()*4|0,f=FOES[k];let x=s===0?-40:s===1?W+40:rand(0,W),y=s===2?TOP-50:s===3?H+40:rand(TOP,H);if(k==='bear'){x=Math.random()<.5?-80:W+80;y=CY}foes.push({k,...f,max:f.hp,x,y,a:0,t:rand(0,9),hit:0,bite:0,stun:0,aim:rand(1,3)});if(k==='bear'){tone(110,50,1.2,'sawtooth',.2);jolt(.6)}}
function shoot(b){
  if(b.cool>0||b.down>0||b.nectar<1)return;b.cool=b.rapid>0?.1:.19;b.nectar-=b.rapid>0?.5:1;
  // a little help with aiming, towards the nearest enemy in front
  let a=b.a,m=.45;for(const f of foes){const d=Math.hypot(f.x-b.x,f.y-b.y),e=turnTo(Math.atan2(f.y-b.y,f.x-b.x)-b.a);if(d<430&&Math.abs(e)<m){m=Math.abs(e);a=b.a+e}}
  for(let k=b.spread>0?-1:0;k<=(b.spread>0?1:0);k++)drops.push({x:b.x+Math.cos(a)*20,y:b.y+Math.sin(a)*20,vx:Math.cos(a+k*.2)*560,vy:Math.sin(a+k*.2)*560,t:.8,i:b.i});tone(620,260,.08,'triangle',.07);
}
function sting(b){if(b.down>0||b.safe>0)return;b.down=5;b.help=0;puff(b.x,b.y,['#ffd34d','#fff'],22,200);tone(500,90,.5,'square',.1);pop(b.x,b.y-34,'Stunned! Help me!','#fff',22)}
function slay(f,b){
  f.dead=true;points+=f.pts;puff(f.x,f.y,['#f2a71b','#ffd34d','#fff'],f.k==='bear'?70:14,f.k==='bear'?380:190,f.k==='bear'?11:6);tone(300,700,.12,'triangle',.1);if(f.k==='bear'){jolt(1);chime(60,[0,4,7,12],.09)}
  if(Math.random()<.14||f.k==='bear')gifts.push({x:clamp(f.x,60,W-60),y:clamp(f.y,120,H-60),k:pick(['spread','rapid','jar']),t:9});
}
function step(dt){
  bannerT-=dt;hurtT-=dt;if(!demo&&state!=='play')return;
  for(const b of bees){
    for(const k of['cool','spread','rapid','safe'])b[k]-=dt;const o=bees[1-b.i];
    if(b.down>0){b.down-=dt;b.vx*=Math.exp(-dt*5);b.vy*=Math.exp(-dt*5);if(o.down<=0&&Math.hypot(o.x-b.x,o.y-b.y)<62){b.help+=dt;if(b.help>.9){b.down=0;b.safe=2;b.nectar=Math.max(b.nectar,8);pop(b.x,b.y-30,'Thanks!','#fff',24);chime(72,[0,7],.07)}}else b.help=Math.max(0,b.help-dt);if(b.down<=0)b.safe=2}
    else{const [x,y]=axis(b.i),l=Math.hypot(x,y)||1,k=1-Math.exp(-dt*9);b.vx+=(x/l*275-b.vx)*k;b.vy+=(y/l*275-b.vy)*k;if((x||y)&&!input(b.i).a||(x||y)&&!foes.length)b.a+=turnTo(Math.atan2(y,x)-b.a)*Math.min(1,dt*14);if(input(b.i).a)shoot(b)}
    b.x=clamp(b.x+b.vx*dt,LEFT+16,RT-16);b.y=clamp(b.y+b.vy*dt,TOP+16,BOT-16);const d=Math.hypot(b.x-CX,b.y-CY);if(d<HR+18){b.x=CX+(b.x-CX)/d*(HR+18);b.y=CY+(b.y-CY)/d*(HR+18)}
    b.sip=false;if(b.down<=0)for(const f of flowers)if(f.n>0&&b.nectar<20&&Math.hypot(f.x-b.x,f.y-b.y)<46){const q=Math.min(dt*13,f.n,20-b.nectar);f.n-=q;b.nectar+=q;b.sip=true;if(Math.random()<dt*16){puff(b.x,b.y-10,'#ffe27a',1,50,4);tone(880+b.nectar*22,920+b.nectar*22,.05,'sine',.05)}if(f.n<=.01){f.n=0;f.t=5}}
    for(const q of gifts)if(!q.gone&&b.down<=0&&Math.hypot(q.x-b.x,q.y-b.y)<34){q.gone=true;chime(76,[0,4,7],.05);if(q.k==='jar'){hive=Math.min(100,hive+15);pop(q.x,q.y-20,'Hive +15','#fff',24)}else{b[q.k]=8;pop(q.x,q.y-20,q.k==='spread'?'Triple honey!':'Quick honey!','#fff',24)}}
  }
  for(const f of flowers)if(f.n<=0&&(f.t-=dt)<0){f.n=12;puff(f.x,f.y,f.c,8,80)}
  for(const q of gifts)q.t-=dt;gifts=gifts.filter(q=>!q.gone&&q.t>0);
  for(const d of drops){d.t-=dt;d.x+=d.vx*dt;d.y+=d.vy*dt;for(const f of foes)if(!f.dead&&Math.hypot(f.x-d.x,f.y-d.y)<f.r+8){d.t=0;f.hp--;f.hit=.12;f.stun=Math.max(f.stun,f.k==='bear'?0:.12);puff(d.x,d.y,'#f2a71b',4,90,5);if(f.hp<=0)slay(f);break}}drops=drops.filter(d=>d.t>0);
  for(const f of foes){
    f.t+=dt;f.hit-=dt;f.stun-=dt;f.bite-=dt;const tx=CX-f.x,ty=CY-f.y,d=Math.hypot(tx,ty);let a=Math.atan2(ty,tx);
    if(f.k==='wasp'||f.k==='hornet'){const b=bees.filter(b=>b.down<=0&&b.safe<=0).sort((p,q)=>Math.hypot(p.x-f.x,p.y-f.y)-Math.hypot(q.x-f.x,q.y-f.y))[0];if(b&&Math.hypot(b.x-f.x,b.y-f.y)<(f.k==='hornet'?330:150))a=Math.atan2(b.y-f.y,b.x-f.x)}
    if(f.k==='moth'){if(d<300)a+=Math.PI/2*1.05;if((f.aim-=dt)<0){f.aim=2.6;const b=pick(bees);const q=Math.atan2(b.y-f.y,b.x-f.x);stings.push({x:f.x,y:f.y,vx:Math.cos(q)*190,vy:Math.sin(q)*190,t:3});tone(260,200,.15,'sawtooth',.05)}}
    a+=Math.sin(f.t*4)*(f.k==='fly'?.8:.25);f.a=turnTo(a);const v=f.v*(f.stun>0?.25:1);if(d>HR+f.r*.7||f.k==='moth'){f.x+=Math.cos(a)*v*dt;f.y+=Math.sin(a)*v*dt}
    for(const o of foes)if(o!==f){const dx=f.x-o.x,dy=f.y-o.y,l=Math.hypot(dx,dy)||1;if(l<f.r+o.r-4&&f.r<=o.r){f.x+=dx/l*60*dt;f.y+=dy/l*60*dt}}
    for(const b of bees)if(Math.hypot(b.x-f.x,b.y-f.y)<f.r+13)sting(b);
    if(d<=HR+f.r*.7+3&&f.bite<=0&&f.k!=='moth'){f.bite=f.k==='bear'?1.3:1;hive-=f.dmg*.27;hurtT=.3;jolt(.25);puff(f.x+tx*.2,f.y+ty*.2,'#f2a71b',6,120);tone(170,80,.15,'sawtooth',.12)}
  }
  foes=foes.filter(f=>!f.dead);for(const s of stings){s.t-=dt;s.x+=s.vx*dt;s.y+=s.vy*dt;for(const b of bees)if(Math.hypot(b.x-s.x,b.y-s.y)<22){s.t=0;sting(b)}}stings=stings.filter(s=>s.t>0);
  if(queue.length){if((spawnT-=dt)<0){spawn(queue.pop());spawnT=Math.max(.38,1.35-wave*.08)*rand(.6,1.3)}}
  else if(!foes.length&&(restT+=dt)>1.5){restT=0;wave++;hive=Math.min(100,hive+20);points+=100;if(wave>=WAVES.length){if(demo){endRound(0);wave=1}else return over(true);}next()}
  if(hive<=0){hive=0;if(demo){hive=100;foes=[]}else over(false)}
}
function over(won){if(won)points+=Math.round(hive)*10;const rec=points>best;if(rec){best=points;try{localStorage.setItem('hive-defenders-best',best)}catch{}}window.lastGame={won,wave:wave+1,hive:hive|0,points};finish(won?'The hive is safe!':'The hive fell',`You reached wave <b>${Math.min(wave+1,WAVES.length)}</b> and scored <b>${points}</b> together.<br>${rec?'That is your new best!':'Your best is '+best+'.'}`,won?'#3f8f3f':'#c0442a')}
function bot(i){
  const b=bees[i],o=bees[1-i];if(b.down>0)return{};const go=(x,y,near=12)=>{const dx=x-b.x,dy=y-b.y;return{l:dx<-near,r:dx>near,u:dy<-near,d:dy>near}};
  const dist=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y);let danger=foes.filter(f=>dist(f,b)<f.r+62)[0];if(danger){const k=go(b.x*2-danger.x,b.y*2-danger.y,8);return{...k,a:b.nectar>=1}}
  if(o.down>0)return go(o.x,o.y);const fl=flowers.filter(f=>f.n>1).sort((p,q)=>dist(p,b)-dist(q,b))[0];if((b.nectar<4||b.sip&&b.nectar<17)&&fl)return go(fl.x,fl.y);
  const f=foes.filter(f=>f.x>0&&f.x<W&&f.y>TOP).sort((p,q)=>dist(p,{x:CX,y:CY})+dist(p,b)*.4-dist(q,{x:CX,y:CY})-dist(q,b)*.4)[i&&foes.length>1?1:0]||foes[0];
  if(f){const e=Math.abs(turnTo(Math.atan2(f.y-b.y,f.x-b.x)-b.a)),d=dist(f,b);if(d<330&&e<.42)return{a:true};if(d<130+f.r)return{...go(f.x,f.y,20),a:e<.5};return go(f.x,f.y,20)}return fl&&b.nectar<18?go(fl.x,fl.y):go(CX+(i?130:-130),CY-100,30);
}
// ---------- drawing ----------
function paint(){
  const q=g.createRadialGradient(CX,CY,60,CX,CY,780);q.addColorStop(0,'#bfe07a');q.addColorStop(1,'#6fae4e');g.fillStyle=q;g.fillRect(0,0,W,H);const r=seeded(44);
  for(let i=0;i<240;i++){const x=r(0,W),y=r(60,H),s=r(4,9);line(r()<.5?'#5f9e45':'#a5d06a',2.2,x-s,y-s,x,y,x+s*.8,y-s*1.2)}for(let i=0;i<50;i++){const x=r(0,W),y=r(80,H);for(let k=0;k<5;k++)ell(x+Math.cos(k*1.26)*3.2,y+Math.sin(k*1.26)*3.2,2.3,2.3,'#fff');ell(x,y,2,2,'#ffd34d')}
  for(const [x,y,s] of[[70,690,1],[1210,110,1.1],[1190,700,.8],[60,120,.9]])for(const [a,b,c] of[[0,0,50],[-36,12,34],[38,10,36],[8,-26,34]]){ell(x+a*s,y+b*s+6,c*s,c*s*.8,'#4a8a3f');ell(x+a*s,y+b*s,c*s*.94,c*s*.74,'#5da04a')}ell(CX,CY+62,104,26,'#4f8a3a88');
}
function drawHive(){
  const s=hurtT>0?Math.sin(time*70)*4:0,sag=1-hive/100;at(CX+s,CY,0,()=>{for(const [y,w,h,c] of[[46,58,30,'#d98e1f'],[20,70,34,'#eba52c'],[-10,66,34,'#d98e1f'],[-38,50,30,'#eba52c'],[-58,28,20,'#d98e1f']]){ell(0,y+4,w,h*.72,'#a8650f');ell(0,y,w,h*.7,hex(c,'#7a5a3a',sag*.6));ell(-w*.4,y-h*.25,w*.3,h*.16,'#ffffff44')}ell(0,26,17,20,'#4a2a10');ell(0,30,13,15,'#2e1808');
    for(const q of[-1,1]){const hy=-16;ell(q*17,hy,8,hive<35?10:9,'#fff');ell(q*17,hy+2,4.5,5.5,'#3a2410')}if(hive<35){line('#3a2410',3,-28,-32,-12,-28);line('#3a2410',3,28,-32,12,-28)}})
}
function wings(s,y,c='#ffffffb0'){const f=Math.abs(Math.sin(time*40+y))*.7+.3;ell(-3,-14*f-4,8*s,15*s*f,c,-.4);ell(-3,14*f+4,8*s,15*s*f,c,.4)}
function drawBee(b){
  const c=G.crew[b.i];ell(b.x,b.y+27,15,5,'#0002');if(b.safe>0&&b.down<=0&&Math.sin(time*36)>.3)return;
  at(b.x,b.y+(b.down>0?6:Math.sin(time*7+b.i*2)*3),b.down>0?time*2:b.a,()=>{if(b.down<=0)wings(1.15,b.i);poly('#3a2410',-20,-3,-29,0,-20,3);ell(0,0,21,15,'#3a2410');ell(0,0,19,13.2,'#ffc933');g.save();g.beginPath();g.ellipse(0,0,19,13.2,0,0,TAU);g.clip();for(const x of[-13,-3])g.fillRect(x,-15,5.5,30),g.fillStyle='#3a2410',g.fillRect(x,-15,5.5,30);g.restore();ell(14,0,11.5,12,'#3a2410');ell(14,0,10,10.5,'#ffd75e');
    for(const q of[-1,1]){line('#3a2410',2.2,20,q*6,29,q*10);ell(30,q*10,2.8,2.8,c.color);if(b.down>0)line('#3a2410',2.5,15,q*5-2.5,20,q*5+2.5);else{ell(18,q*5,4,3.6,'#fff');ell(19.4,q*5,2.1,2.2,'#3a2410')}}box(3,-13,7,26,3,c.color)});
  const n=b.nectar/20;box(b.x-21,b.y-36,42,8,4,'#3a2410aa');if(n>.03)box(b.x-19,b.y-34,38*n,4,2,n<.2?'#ff6a4a':'#ffc933');if(b.nectar<1&&b.down<=0&&!demo)text('Find a flower!',b.x,b.y-50,17);
  if(b.down>0){ring(b.x,b.y,40,'#fff8',5);ring(b.x,b.y,40,c.color,5,-Math.PI/2,-Math.PI/2+TAU*b.help/.9);for(let i=0;i<3;i++)star(b.x+Math.cos(time*6+i*2.1)*24,b.y-22+Math.sin(time*6+i*2.1)*7,6,'#fff')}
}
function drawFoe(f){
  const h=f.hit>0,ink='#2b1c2e';ell(f.x,f.y+f.r+8,f.r*.8,f.r*.25,'#0002');
  if(f.k==='bear'){const left=f.x<CX?1:-1,w=Math.sin(f.t*5)*.08;at(f.x,f.y,w,()=>{g.scale(left,1);const c=h?'#fff':'#8a5a36',d=h?'#fff':'#6e4527';for(const x of[-34,26])ell(x,46+Math.sin(f.t*5+x)*6,17,21,d);ell(-10,8,62,50,c);ell(44,-22,37,33,c);ell(26,-50,12,12,d);ell(60,-52,12,12,d);ell(62,-12,19,14,'#d9b48a');ell(72,-18,7,5,ink);ell(42,-28,4.5,5.5,ink);ell(58,-30,4.5,5.5,ink);line(ink,3,34,-40,45,-36);line(ink,3,68,-41,57,-37);line(ink,3,60,-4,70,-3);ell(48,26+Math.sin(f.t*6)*8,15,13,d)});box(f.x-60,f.y-98,120,13,6,'#2b1c2e');box(f.x-57,f.y-95,114*f.hp/f.max,7,3,'#ff6a4a');return}
  at(f.x,f.y,f.a,()=>{if(f.k==='fly'){wings(.9,f.t);ell(0,0,13,10,h?'#fff':'#5d6b7a');for(const q of[-1,1])ell(9,q*6,6,5.5,h?'#fff':'#c0443a')}
    if(f.k==='wasp'||f.k==='hornet'){const k=f.k==='hornet',c=h?'#fff':k?'#e2562b':'#f2e04a';wings(k?1.2:1,f.t,'#e8eef8b0');poly(ink,-18,-4,-32,0,-18,4);ell(-6,0,18,k?12:9,c);for(const x of[-14,-5,4])box(x-2,-9,4.5,18,2,ink);ell(13,0,10,10,c);for(const q of[-1,1]){ell(16,q*5,4,3.5,'#fff');ell(17.5,q*5,2,2.2,ink);line(ink,2.5,12,q*10,20,q*5);line(ink,2,20,q*4,28,q*9)}}
    if(f.k==='beetle'){for(const q of[-1,1])for(const x of[-10,1,12])line(ink,3.5,x,q*14,x+Math.sin(f.t*9+x)*4,q*27);ell(18,0,11,12,ink);ell(0,0,24,20,h?'#fff':'#7a4fb8');line(ink,2.5,-23,0,15,0);ell(-6,-9,6,4,'#ffffff55');for(const q of[-1,1]){ell(21,q*5,3.5,3.5,'#fff');line(ink,3,26,q*4,34,q*8)}}
    if(f.k==='moth'){const w=Math.sin(f.t*9)*.3+.8;for(const q of[-1,1]){ell(3,q*17*w,14,16*w,h?'#fff':'#b9a7d8',q*.3);ell(-11,q*13*w,10,11*w,h?'#fff':'#9a86c2');ell(4,q*18*w,5,5*w,'#5b4a86')}ell(0,0,16,6,ink);for(const q of[-1,1])line(ink,2,14,q*2,25,q*9)}});
  if(f.max>2&&f.hp<f.max){box(f.x-18,f.y-f.r-15,36,6,3,'#2b1c2e99');box(f.x-17,f.y-f.r-14,34*f.hp/f.max,4,2,'#ff6a4a')}
}
function draw(dt){
  for(const f of flowers){const full=f.n/12,s=.5+full*.5;line('#3f8a3a',6,f.x,f.y+34,f.x,f.y);ell(f.x+12,f.y+24,12,5,'#4f9a42',-.5);at(f.x,f.y,Math.sin(time*1.5+f.x)*.12,()=>{for(let k=0;k<7;k++){const a=k*TAU/7;ell(Math.cos(a)*17*s,Math.sin(a)*17*s,11*s,11*s,f.n>0?f.c:'#a9a98a')}ell(0,0,11*s,11*s,f.n>0?'#ffc933':'#8a7a4a')},1.15)}
  drawHive();for(const q of gifts){g.globalAlpha=q.t<2?.5+.5*Math.sin(time*16):1;const y=q.y+Math.sin(time*4)*4;ell(q.x,y,21,21,'#fff');ell(q.x,y,18,18,q.k==='jar'?'#f2a71b':q.k==='rapid'?'#e8527a':'#4a9fd8');if(q.k==='jar'){box(q.x-8,y-7,16,16,4,'#fff');box(q.x-9,y-11,18,5,2,'#fff')}else if(q.k==='rapid')poly('#fff',q.x+2,y-12,q.x-8,y+2,q.x-1,y+2,q.x-3,y+12,q.x+8,y-3,q.x+1,y-3);else for(const a of[-.5,0,.5])ell(q.x+Math.sin(a)*13,y+4-Math.cos(a)*9,4,4,'#fff');g.globalAlpha=1}
  [...foes].sort((a,b)=>a.y-b.y).forEach(drawFoe);for(const d of drops){ell(d.x,d.y,7,7,'#c97a0c');ell(d.x,d.y,5.5,5.5,'#ffc933');ell(d.x-2,d.y-2,1.8,1.8,'#fff')}for(const s of stings){ell(s.x,s.y,8,8,'#5b4a86');ell(s.x,s.y,5,5,'#d8c8f8')}bees.forEach(drawBee);drawFx(dt);
}
function overlay(){
  text('Hive',150,36,26);box(190,24,300,24,12,'#3a2410');if(hive>1)box(194,28,Math.max(16,292*hive/100),16,8,hive<35?'#ff6a4a':'#ffc933');text(String(points),W-40,36,38,'#fff','#3a2410','right');text('Wave '+(Math.min(wave,7)+1),W/2+60,36,26);const left=queue.length+foes.length;text(left+' left',W/2+170,37,18,'#ffe9a8');
  if(bannerT>0&&state==='play'){g.globalAlpha=clamp(bannerT*2,0,1);text(banner,W/2,190,54,'#ffe27a');g.globalAlpha=1}
}
play({name:'Hive Defenders',goal:0,hud:false,begin,round,step,draw,paint,bot,overlay,count:2.4,go:'Buzz!',
  intro:'You are one team. Protect your hive for <b>8 waves</b>. The last one brings a bear.',
  controls:k=>[`Fly: ${k.move}`,`Shoot honey: hold ${k.a}`],
  tips:['<b>Honey comes from nectar.</b> Hover over a flower to fill up.','<b>Hold shoot</b> to keep facing the same way while you move.','<b>If your friend is stunned,</b> fly close to wake them up.','<b>Wasps and hornets</b> chase you. Flies and beetles go for the hive.'],
  crew:[{name:'Poppy',color:'#e8452f'},{name:'Skye',color:'#2f86d8'}],
  theme:{bg:'#5f9e45',card:'#fff8e0',text:'#3a2410',title:'#d9820f',edge:'#3a2410'},
  song:{step:.13,tune:[74,76,78,0,81,0,78,0,79,78,76,0,74,0,0,0,76,78,79,0,83,0,79,0,78,76,74,73,74,0,0,0],bass:[50,50,55,50,45,45,50,50],chord:[0,4,7],hat:true},tempo:()=>wave>=7?.85:1});
