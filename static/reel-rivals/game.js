// Reel Rivals: lower the hook, hook a fish, and reel without snapping the line.
const SURF=216,BED=676,TIME=75,FISH={
  sprat:{kg:1,size:15,v:78,y:[270,390],pull:.2,c:'#9fd0e8',d:'#5d94b5'},perch:{kg:3,size:23,v:66,y:[340,500],pull:.42,c:'#f2a13f',d:'#b5651a'},
  tuna:{kg:7,size:36,v:82,y:[460,620],pull:.68,c:'#6f7fc4',d:'#3f4a88'},gold:{kg:12,size:25,v:118,y:[540,640],pull:.72,c:'#ffd23f',d:'#c98a12'},
  boot:{kg:0,size:20,v:16,y:[440,630],pull:.08},jelly:{kg:0,size:24,v:20,y:[330,590],pull:0}},TIER={sprat:1,perch:2,tuna:3,gold:3};
let boats=[],fish=[],shark=null,left=TIME,ended=false,sharkT=24,goldT=14,total=[0,0],weeds=[],sea=[];
function begin(){total=[0,0]}
function round(){left=TIME;ended=false;fish=[];shark=null;sharkT=rand(20,30);goldT=rand(8,16);boats=[0,1].map(i=>({i,x:i?W-300:300,vx:0,f:i?-1:1,depth:60,hx:i?W-360:360,hv:0,on:null,ten:0,lost:0,kg:0,shock:0,cheer:0,reel:0,pullT:1,pulling:false,best:0,count:0}));for(let k=0;k<13;k++)add(null,true)}
function add(k,any){k=k||pick(['sprat','sprat','sprat','sprat','perch','perch','perch','tuna','tuna','boot','jelly']);const q=FISH[k],s=Math.random()<.5?1:-1;fish.push({k,x:any?rand(60,W-60):s>0?-50:W+50,y:rand(...q.y),s,t:rand(0,9),v:q.v*rand(.8,1.2),by:-1,safe:0,y0:0,scare:0});const f=fish[fish.length-1];f.y0=f.y}
const tip=b=>[b.x+b.f*66,SURF-74],hookY=b=>SURF+b.depth;
function snap(b,msg){const f=b.on;if(f){f.by=-1;f.scare=1.6;f.safe=1}b.on=null;b.lost=1.6;b.ten=0;pop(b.hx,hookY(b)-20,msg,'#ffd0d0',26);tone(900,200,.14,'sawtooth',.12);hiss(3000,.1,.25);b.depth=40}
function step(dt){
  if(ended)return;left-=dt;
  for(const b of boats){
    const [x,y]=b.shock>0?[0,0]:axis(b.i),a=b.shock<=0&&input(b.i).a;b.shock-=dt;b.lost-=dt;b.cheer-=dt;b.vx+=((x*(b.on?105:215))-b.vx)*(1-Math.exp(-dt*4));b.x+=b.vx*dt;if(x)b.f=x;b.x=clamp(b.x,90,W-90);b.reel+=(a?9:0)*dt;
    const [tx]=tip(b);b.hv+=((tx-b.hx)*22-b.hv*5)*dt;b.hx+=b.hv*dt;
    if(b.on){const f=b.on,q=FISH[f.k];if((b.pullT-=dt)<0){b.pulling=!b.pulling;b.pullT=b.pulling?rand(.6,1.2):rand(.7,1.5)}const pull=q.pull*(b.pulling?1.55:.45);
      b.ten=clamp(b.ten+(a?pull*.95+.06:-.85)*dt,0,1.01);b.depth+=(a?-(165-pull*62):pull*62)*dt;f.x=b.hx+Math.sin(time*(b.pulling?22:8))*(b.pulling?7:2);f.y=hookY(b)+q.size*.8;
      if(a&&Math.random()<dt*9)tone(380+b.ten*420,360+b.ten*420,.03,'square',.03);if(b.ten>=1)snap(b,'Snap!');
      else if(b.depth<14){b.on=null;f.gone=true;const kg=q.kg;b.kg+=kg;b.count++;b.best=Math.max(b.best,kg);b.cheer=1;b.ten=0;b.depth=44;puff(b.hx,SURF,['#fff','#bfeaf5'],kg>5?26:13,kg>5?260:170,6,{up:120,g:500});pop(b.hx,SURF-110,kg?`+${kg} kg`:'An old boot!',kg>5?'#ffe27a':'#fff',kg>5?44:32);if(kg)chime(70,[0,4,7,12].slice(0,kg>5?4:2),.07);else tone(200,120,.25,'square',.08)}}
    else if(b.lost<=0){b.ten=0;b.depth=clamp(b.depth+(a?-330:y*205)*dt,24,BED-SURF-14);
      for(const f of fish){if(f.gone||f.safe>0||b.on||Math.hypot(f.x-b.hx,f.y-hookY(b))>FISH[f.k].size*.75+9)continue;
        if(f.k==='jelly'){b.shock=1.4;f.safe=2;puff(b.hx,hookY(b),['#f7a8f0','#fff'],16,170);tone(1200,200,.4,'sawtooth',.09);pop(b.x,SURF-120,'Zap!','#f7c8f4',34);break}
        const o=boats[1-b.i];if(f.by===1-b.i){o.on=null;o.ten=0;pop(b.hx,hookY(b)-34,'Stolen!','#ffe27a',32);tone(400,900,.2,'triangle',.14)}f.by=b.i;f.safe=.9;b.on=f;b.ten=0;b.pulling=false;b.pullT=.8;tone(500,800,.1,'triangle',.13);break}}
  }
  const [p,q]=boats[0].x<boats[1].x?boats:[boats[1],boats[0]],gap=q.x-p.x;if(gap<170){const d=(170-gap)/2;p.x-=d;q.x+=d;const v=p.vx;p.vx=Math.min(p.vx,q.vx);q.vx=Math.max(v,q.vx)}
  for(const f of fish){f.t+=dt;f.safe-=dt;f.scare-=dt;if(f.by>=0)continue;if(f.k==='jelly'){f.y=f.y0+Math.sin(f.t*.9)*46;f.x+=f.s*f.v*dt}else{f.x+=f.s*f.v*(f.scare>0?2.7:1)*dt;f.y+=(f.y0-f.y)*dt*1.2+Math.sin(f.t*2)*8*dt}
    // bigger fish go for the smaller one on your hook
    for(const b of boats){const o=b.on;if(o&&TIER[f.k]===TIER[o.k]+1&&f.safe<=0){const dx=o.x-f.x,dy=o.y-f.y,d=Math.hypot(dx,dy);if(d<150&&dx*f.s>-20){f.y+=dy*dt*1.8;f.x+=Math.sign(dx)*40*dt}if(d<FISH[f.k].size+6){o.gone=true;f.by=b.i;f.safe=.9;b.on=f;b.pulling=true;b.pullT=.7;b.ten=Math.min(b.ten,.35);puff(f.x,f.y,'#fff',10,130,5);pop(f.x,f.y-36,'Bigger bite!','#ffe27a',28);chime(76,[0,5],.06);break}}}
    if(f.x<-70||f.x>W+70)f.gone=true}
  fish=fish.filter(f=>!f.gone);if(fish.length<14&&Math.random()<dt*2)add();if((goldT-=dt)<0){goldT=rand(15,24);add('gold')}
  if((sharkT-=dt)<0&&!shark){sharkT=99;const s=Math.random()<.5?1:-1;shark={x:s>0?-420:W+420,y:rand(350,540),s,bite:0};if(!demo){pop(W/2,300,'Shark!','#fff',60);tone(82,80,.3,'sawtooth',.12);tone(87,85,.3,'sawtooth',.12,.35);tone(82,80,.3,'sawtooth',.12,.7)}}
  if(shark){const k=shark;k.x+=k.s*205*dt;k.bite-=dt;const prey=boats.filter(b=>b.on&&(b.on.x-k.x)*k.s>0).sort((a,b)=>Math.abs(a.on.x-k.x)-Math.abs(b.on.x-k.x))[0];if(prey)k.y+=clamp(prey.on.y-k.y,-75,75)*dt*1.3;for(const b of boats)if(b.on&&Math.hypot(b.on.x-k.x-k.s*52,b.on.y-k.y)<48){b.on.gone=true;b.on=null;k.bite=.5;b.lost=1.4;b.ten=0;b.depth=40;puff(k.x+k.s*60,k.y,['#fff','#bfeaf5'],22,200);pop(k.x+k.s*60,k.y-50,'Chomp!','#fff',36);jolt(.5);tone(200,60,.3,'sawtooth',.16)}fish=fish.filter(f=>!f.gone);if(k.x<-460||k.x>W+460){shark=null;sharkT=rand(20,30)}}
  if(left<=0){left=0;ended=true;const [a,b]=boats;total[0]+=a.kg;total[1]+=b.kg;endRound(a.kg===b.kg?null:a.kg>b.kg?0:1,`${a.kg} kg against ${b.kg} kg`)}
}
function bot(i){
  const b=boats[i],o=boats[1-i];if(b.shock>0||b.lost>0)return{};if(b.on){b.calm=b.calm?b.ten>.3:b.ten>(b.pulling?.62:.84)+Math.sin(time*.7+i)*.1;return{a:!b.calm}}
  const y=hookY(b);let t=null,best=-1;for(const f of fish){if(!FISH[f.k].kg||f.by===i||f.x<100||f.x>W-100)continue;const d=Math.abs(f.x+f.s*50-b.hx)/215+Math.abs(f.y-y)/205,side=(f.x-o.hx)*(b.x-o.x)>0||f.by>=0?1:.35,v=(FISH[f.k].kg+1)*side*(b.goal===f?1.6:1)/(1.2+d);if(v>best){best=v;t=f}}b.goal=t;if(!t)return{};
  const wait=Math.abs(t.y-y)/205,tx=t.x+(t.by<0?t.s*t.v*Math.min(1.6,Math.max(wait,Math.abs(t.x-b.hx)/260)):0)-b.f*66,dx=tx-b.x,dy=t.y-y,jel=fish.some(f=>f.k==='jelly'&&Math.hypot(f.x-b.hx,f.y-y)<62);return{l:dx<-16,r:dx>16,u:dy<-8||jel,d:dy>8&&!jel};
}
// ---------- drawing ----------
function paint(){
  sky('#ffd9a0','#fff3d6',SURF);glow(930,120,200,'#ffffffcc');ell(930,120,42,42,'#fffbe8');const r=seeded(64);for(const [y,c,k] of[[168,'#b9c9a8',26],[190,'#8fae8c',16]]){g.fillStyle=c;g.beginPath();g.moveTo(0,SURF);for(let x=0;x<=W;x+=16)g.lineTo(x,y-Math.abs(Math.sin(x*.0075+k))*k*1.8);g.lineTo(W,SURF);g.fill()}for(let i=0;i<46;i++){const x=r(0,W),s=r(12,26);poly(r()<.5?'#5f8a6c':'#6f9a78',x-s*.4,SURF,x,SURF-s*1.7,x+s*.4,SURF)}
  const q=g.createLinearGradient(0,SURF,0,H);q.addColorStop(0,'#4cc0cc');q.addColorStop(.45,'#1f86a8');q.addColorStop(1,'#123f6b');g.fillStyle=q;g.fillRect(0,SURF,W,H);for(let i=0;i<7;i++){g.globalAlpha=.07;const x=60+i*190;poly('#fff',x,SURF,x+50,SURF,x-60,H,x-190,H)}g.globalAlpha=1;
  g.fillStyle='#0f3358';g.beginPath();g.moveTo(0,H);for(let x=0;x<=W;x+=20)g.lineTo(x,630+Math.sin(x*.011)*22);g.lineTo(W,H);g.fill();g.fillStyle='#c9ac78';g.beginPath();g.moveTo(0,H);for(let x=0;x<=W;x+=20)g.lineTo(x,BED+8+Math.sin(x*.018)*7);g.lineTo(W,H);g.fill();for(let i=0;i<70;i++)ell(r(0,W),r(BED+18,H),r(2,6),r(1,3),r()<.5?'#a88a58':'#e3cb9a');
  // a sunken boat
  at(860,BED-4,-.16,()=>{poly('#4a3a3a',-92,-34,98,-40,66,16,-66,16);poly('#5f4a45',-92,-34,98,-40,94,-28,-88,-22);line('#4a3a3a',8,8,-36,16,-112);line('#4a3a3a',5,-16,-86,42,-92);ell(-24,-4,9,9,'#123f6b');ell(24,-6,9,9,'#123f6b')});for(const [x,s] of[[110,26],[420,34],[1160,30],[610,20]]){ell(x,BED+12,s*1.3,s*.8,'#54688a');ell(x+s,BED+14,s*.8,s*.6,'#455879')}
}
function drawFish(f){
  const q=FISH[f.k],s=q.size;if(f.k==='jelly'){at(f.x,f.y,Math.sin(f.t)*.1,()=>{const w=1+Math.sin(f.t*3)*.1;for(let k=-2;k<=2;k++){const p=[];for(let j=0;j<6;j++)p.push(k*7+Math.sin(f.t*4+j+k)*4,j*9);line('#f0a0e8b0',3,...p)}g.fillStyle='#e58adc';g.beginPath();g.ellipse(0,0,22*w,20/w,0,Math.PI,0);g.fill();ell(0,0,22*w,6,'#f7bdf0');for(const k of[-1,1])ell(k*7,-7,2.6,3.4,'#5a2a5a');line('#5a2a5a',2,-3,-2,0,-1,3,-2)});return}
  if(f.k==='boot'){at(f.x,f.y,f.by>=0?0:Math.sin(f.t)*.3,()=>{box(-9,-20,17,30,4,'#7a5a3a');box(-9,2,29,13,6,'#7a5a3a');box(-10,12,31,5,2,'#3a2a1f');box(-11,-22,21,6,3,'#96714a')});return}
  const held=f.by>=0,w=Math.sin(f.t*(held?24:9))*.28;at(f.x,f.y,held?-Math.PI/2+w*.5:0,()=>{g.scale(held?1:f.s,1);poly(q.d,-s*.7,0,-s*1.45,-s*.5+w*s,-s*1.25,w*s*.5,-s*1.45,s*.5+w*s);poly(q.d,-s*.2,-s*.4,s*.1,-s*.85,s*.4,-s*.35);ell(0,0,s,s*.56,q.c);g.save();g.beginPath();g.ellipse(0,0,s,s*.56,0,0,TAU);g.clip();ell(0,s*.45,s,s*.4,'#ffffff88');if(f.k==='perch')for(const k of[-.45,-.05,.35])box(s*k-2,-s,5,s*1.5,1,q.d);if(f.k==='tuna')box(-s,-s,s*2,s*.72,0,q.d);g.restore();poly(q.d,0,s*.05,-s*.35,s*.35,s*.12,s*.28);ell(s*.56,-s*.1,s*.17+1,s*.18+1,'#fff');ell(s*.6,-s*.1,s*.09+.8,s*.11+.8,'#1f2a44');line('#1f2a44',1.8,s*.8,s*.16,s*.62,s*.2)});if(f.k==='gold')star(f.x+Math.sin(f.t*3)*22,f.y-16,5+Math.sin(f.t*8)*3,'#fff',0,4,.25);
}
function drawShark(k){at(k.x,k.y+Math.sin(time*3)*5,0,()=>{g.scale(k.s,1);const w=Math.sin(time*9)*12;poly('#54688a',-78,0,-132,-42+w,-112,w*.5,-128,34+w);poly('#54688a',-12,-32,8,-78,34,-28);ell(0,0,94,38,'#6b81a5');ell(8,16,80,22,'#dfe9f2');poly('#54688a',4,18,-34,54,30,24);const o=k.bite>0?16:5;poly('#5a1f2f',88,4,44,10-o*.3,46,18+o,82,10);for(let i=0;i<5;i++)poly('#fff',48+i*8,9,56+i*8,8,52+i*8,15);ell(56,-10,5,6,'#1f2a44');line('#1f2a44',3,46,-20,62,-15);for(const q of[20,28,36])line('#54688a',2.5,q,-8,q-3,10)})}
function drawBoat(b){
  const c=G.crew[b.i],bob=Math.sin(time*1.8+b.i*2)*3,y=SURF+bob,[tx,ty]=tip(b),bend=b.on?b.ten*16+4:0,hx=b.hx,hy=hookY(b);
  if(b.lost<=0){const col=b.on?hex('#ffffff','#ff3a3a',b.ten):'#ffffffd0';g.strokeStyle=col;g.lineWidth=b.on?2.6:1.8;g.beginPath();g.moveTo(tx,ty+bob+bend);g.quadraticCurveTo((tx+hx)/2,(ty+hy)/2,hx,hy-(b.on?0:10));g.stroke();if(!b.on){ell(hx,hy-10,4.5,4.5,c.color);ring(hx-4,hy,6,'#e8eef4',2.6,0,Math.PI*1.05);ell(hx-9,hy+2,4,3,'#ff8aa0')}}
  at(b.x,y,clamp(b.vx*.0003,-.08,.08),()=>{g.scale(b.f,1);const up=b.cheer>0?-8:0;
    // the angler sits behind the rail
    box(-20,-52+up,34,46,13,c.color);line(c.deep,2,-3,-46+up,-3,-16);const shock=b.shock>0&&Math.sin(time*50)>0;ell(-2,-64+up,19,17,shock?'#fff':c.fur);for(const s of[-1,1]){ell(-2+s*(b.i?15:13),-76+up,b.i?5:7,b.i?5:7,c.fur);ell(-2+s*(b.i?15:13),-76+up,3,3,c.face)}ell(4,-58+up,11,9,c.face);ell(8,-62+up,4,3,'#2a1f2a');for(const s of[-4,8])ell(s,-68+up,2.2,2.8,'#2a1f2a');if(b.i)for(const q of[-1,1])line('#2a1f2a',1.2,6,-57+up,18,-57+q*3+up);poly(c.deep,-20,-76+up,16,-76+up,26,-71+up,-22,-71+up);g.fillStyle=c.color;g.beginPath();g.arc(-3,-75+up,15,Math.PI,0);g.fill();
    line('#8a5a33',5,8,-26,38,-52);line('#a8703a',3.4,38,-52,66,-74+bend);ell(18,-32,7,7,'#d5dce5');line('#5a6678',3,18,-32,18+Math.cos(b.reel)*9,-32+Math.sin(b.reel)*9);ell(8,-28,6,6,c.fur);
    poly(c.deep,-72,-14,76,-18,54,22,-54,22);poly(c.color,-72,-14,76,-18,71,-6,-68,-2);line('#fff',3,-64,3,66,0)});
  g.globalAlpha=.45;line('#fff',3,b.x-78,SURF+7,b.x-44,SURF+10);line('#fff',3,b.x+44,SURF+10,b.x+78,SURF+7);g.globalAlpha=1;
  if(b.on){const x=b.x-60,y=SURF-124;box(x-3,y-3,126,20,10,'#123f6bcc');if(b.ten>.04)box(x,y,Math.max(14,120*b.ten),14,7,hex('#6fe08a','#ff3a3a',b.ten));if(b.pulling)text('It pulls!',b.x,y-16,19,'#ffe27a')}
  if(b.lost>0)text('New hook...',b.x,SURF-124,17,'#fff');
}
function draw(dt){
  if(!weeds.length){for(let i=0;i<22;i++)weeds.push([rand(0,W),rand(40,110),rand(0,9)]);for(let i=0;i<26;i++)sea.push([rand(0,W),rand(SURF,BED),rand(2,5)])}
  for(const [x,h,p] of weeds){const a=[];for(let k=0;k<6;k++)a.push(x+Math.sin(time*1.2+p+k*.7)*k*3,BED+12-k*h/5);line('#2f8a6a',7,...a)}for(const s of sea){s[1]-=dt*(14+s[2]*5);if(s[1]<SURF+6){s[1]=BED;s[0]=rand(0,W)}g.globalAlpha=.35;ring(s[0]+Math.sin(time*2+s[2]*9)*4,s[1],s[2],'#dff6fb',1.6);g.globalAlpha=1}
  fish.filter(f=>f.by<0).forEach(drawFish);if(shark)drawShark(shark);boats.forEach(drawBoat);fish.filter(f=>f.by>=0).forEach(drawFish);
  g.fillStyle='#bfeef2aa';g.beginPath();g.moveTo(0,SURF+10);for(let x=0;x<=W;x+=16)g.lineTo(x,SURF+Math.sin(x*.03+time*1.7)*3);for(let x=W;x>=0;x-=16)g.lineTo(x,SURF+9+Math.sin(x*.024+time*1.2)*3);g.fill();drawFx(dt);
}
function overlay(){const s=Math.ceil(left),low=left<10;box(W/2-60,10,120,48,24,low?'#d9443f':'#123f6b');text(s+'',W/2,36,low?34:28,'#fff',null);for(const b of boats){const x=b.i?W-370:370;box(x-52,14,104,40,20,'#123f6b');text(b.kg+' kg',x,35,24,'#fff',null)}}
play({name:'Reel Rivals',goal:2,begin,round,step,draw,paint,bot,overlay,count:2.4,go:'Fish!',
  intro:'Land more kilos of fish than your rival in <b>75 seconds</b>. First to win 2 rounds.',
  controls:k=>[`Row: ${k.lr}`,`Hook up or down: ${k.ud}`,`Reel in: hold ${k.a}`],
  tips:['<b>Watch the line.</b> Let go of the reel before the bar turns red, or it snaps.','<b>Use a small fish as bait.</b> A bigger one may swallow it.','<b>Steal a catch</b> by touching it with your empty hook.','<b>Stay away</b> from jellyfish and the shark. Goldfish are worth 12 kg.'],
  summary:()=>`Fish landed: ${total[0]} kg and ${total[1]} kg`,
  crew:[{name:'Bruno',color:'#e0503a',deep:'#9a2c1e',fur:'#8a5f42',face:'#d9b28a'},{name:'Olive',color:'#4f8f3a',deep:'#2c5c20',fur:'#7a6a5f',face:'#e6d8c8'}],
  theme:{bg:'#1f86a8',card:'#fffaf0',text:'#12355a',title:'#d9593a',edge:'#12355a'},
  song:{step:.17,tune:[72,0,76,0,79,0,0,76,74,0,77,0,81,0,0,0,79,0,76,0,72,0,0,74,76,0,74,0,72,0,0,0],bass:[48,48,50,50,52,45,43,48],chord:[4,7],hat:true},tempo:()=>left<12?.78:1});
