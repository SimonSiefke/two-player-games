// Crayon Clash: two crayons draw as they run. Touch a line or the edge of the paper and you snap.
const L=34,T=76,R0=W-34,B=H-26,CELL=3,GW=Math.ceil(W/CELL),GH=Math.ceil(H/CELL);
let own=new Uint8Array(GW*GH),when=new Float32Array(GW*GH),pens=[],items=[],roundT=0,itemT=3,wait=0,ink,ig,why='';
const ITEM={eraser:['Eraser!','#f59ab0'],sharp:['Sharp turns!','#6cc06a'],turbo:['Turbo for your rival!','#f2a93b'],swap:['Swapped steering!','#9b6fd0']};
function newInk(){ink=document.createElement('canvas');const k=Math.max(1,cv?cv.width/W:1);ink.width=W*k;ink.height=H*k;ig=ink.getContext('2d');ig.scale(k,k);ig.lineCap='round'}
function round(){
  own.fill(0);newInk();items=[];roundT=0;itemT=2.5;wait=0;why='';
  pens=[0,1].map(i=>({i,x:i?rand(900,1120):rand(160,380),y:rand(200,560),a:i?Math.PI+rand(-.6,.6):rand(-.6,.6),gap:rand(1.2,2.4),hole:0,hop:0,cool:0,sharp:0,turbo:0,swap:0,dead:false,len:0,roll:0,far:0}));
}
const idx=(x,y)=>(y/CELL|0)*GW+(x/CELL|0),outside=(x,y)=>x<L||x>R0||y<T||y>B;
function blocked(p,x,y){if(outside(x,y))return true;const k=idx(x,y),o=own[k];return o&&!(o===p.i+1&&roundT-when[k]<.32)}
function mark(p,x0,y0){
  const r=4.5;for(let y=p.y-r;y<=p.y+r;y+=CELL*.9)for(let x=p.x-r;x<=p.x+r;x+=CELL*.9)if((x-p.x)**2+(y-p.y)**2<=r*r){const k=idx(x,y);if(own[k]!==p.i+1||roundT-when[k]>.32){own[k]=p.i+1;when[k]=roundT}}
  const c=G.crew[p.i];ig.globalAlpha=1;ig.strokeStyle=c.color;ig.lineWidth=10;ig.beginPath();ig.moveTo(x0,y0);ig.lineTo(p.x,p.y);ig.stroke();
  // waxy grain
  for(let k=0;k<3;k++){const q=rand(-4.6,4.6),nx=-Math.sin(p.a)*q,ny=Math.cos(p.a)*q;ig.globalAlpha=.5;ig.strokeStyle=k?c.deep:'#fffdf4';ig.lineWidth=rand(.6,1.7);ig.beginPath();ig.moveTo(x0+nx,y0+ny);ig.lineTo(p.x+nx,p.y+ny);ig.stroke()}ig.globalAlpha=1;
}
function press(i,k){const p=pens[i];if((k==='a'||k==='u')&&!p.dead&&p.cool<=0){p.hop=.62;p.cool=4;tone(300,760,.22,'sine',.14);puff(p.x,p.y,'#c9bfa8',6,70,4)}}
function snap(p){if(p.dead)return;p.dead=true;jolt(.7);puff(p.x,p.y,[G.crew[p.i].color,G.crew[p.i].deep,'#fff'],34,260,7,{life:1});tone(260,60,.35,'square',.16);hiss(2200,.18,.4);if(!wait)wait=.5}
function take(p,k){
  const o=pens[1-p.i];pop(p.x,p.y-34,ITEM[k][0],'#fff',24);chime(74,[0,4,7],.06,.13);
  if(k==='eraser'){own.fill(0);ig.clearRect(0,0,W,H);hiss(1600,.5,.3);puff(W/2,H/2,['#f59ab0','#fff'],60,700,6)}
  if(k==='sharp')p.sharp=6;if(k==='turbo')o.turbo=3.5;if(k==='swap')o.swap=4;
}
function step(dt){
  if(wait>0&&(wait-=dt)<=0){const a=pens.filter(p=>!p.dead);endRound(a.length===1?a[0].i:null,a.length?'':'Both snapped!')}
  if(state==='end')return;roundT+=dt;
  for(const p of pens){
    for(const k of['cool','sharp','turbo','swap'])p[k]-=dt;const was=p.hop;p.hop-=dt;if(was>0&&p.hop<=0)tone(200,120,.08,'triangle',.12);if(p.dead)continue;
    const ax=axis(p.i)[0]*(p.swap>0?-1:1),sp=(150+Math.min(75,roundT*1.9))*(p.turbo>0?1.6:1);p.a+=ax*dt*(p.sharp>0?4.6:2.75)*(p.turbo>0?1.25:1);p.turn=mix(p.turn||0,ax,.1);const x0=p.x,y0=p.y;p.x+=Math.cos(p.a)*sp*dt;p.y+=Math.sin(p.a)*sp*dt;p.roll+=sp*dt;p.len+=sp*dt;
    if(p.hole>0)p.hole-=dt;else if((p.gap-=dt)<0){p.gap=rand(1.5,2.8);p.hole=.2}
    if(p.hop<=0){for(const q of[-.7,0,.7])if(blocked(p,p.x+Math.cos(p.a+q)*7,p.y+Math.sin(p.a+q)*7)){snap(p);break}if(!p.dead&&p.hole<=0)mark(p,x0,y0)}
    else if(outside(p.x,p.y))snap(p);
    for(const t of items)if(!t.gone&&p.hop<=.3&&Math.hypot(t.x-p.x,t.y-p.y)<27){t.gone=true;take(p,t.k)}
  }
  const [a,b]=pens;if(!a.dead&&!b.dead&&a.hop<=0&&b.hop<=0&&Math.hypot(a.x-b.x,a.y-b.y)<13){snap(a);snap(b)}
  items=items.filter(t=>!t.gone);if((itemT-=dt)<0){itemT=rand(3.5,5.5);if(items.length<3){const x=rand(L+60,R0-60),y=rand(T+50,B-50);if(pens.every(p=>Math.hypot(p.x-x,p.y-y)>130))items.push({x,y,k:pick(['eraser','sharp','turbo','swap','sharp','turbo']),t:0})}}
  for(const t of items)t.t+=dt;
}
function bot(i){
  const p=pens[i],see=a=>{let d=10;for(;d<230;d+=6)if(blocked(p,p.x+Math.cos(p.a+a)*d,p.y+Math.sin(p.a+a)*d))break;return d};
  if((p.far-=1/120)>0)return p.keys;p.far=.05;const f=see(0),l=Math.max(see(-.5),see(-1.1)*.95),r=Math.max(see(.5),see(1.1)*.95);let t=0;const it=items[0];
  if(f<120||f<Math.max(l,r)*.6)t=l>r?-1:1;else if(it&&see(turnTo(Math.atan2(it.y-p.y,it.x-p.x)-p.a))>150)t=Math.sign(turnTo(Math.atan2(it.y-p.y,it.x-p.x)-p.a));else if(Math.random()<.25)t=pick([-1,0,1]);if(p.swap>0&&Math.random()<.75)t=-t;
  return p.keys={l:t<0,r:t>0,a:f<26&&Math.max(l,r)<75&&!outside(p.x+Math.cos(p.a)*130,p.y+Math.sin(p.a)*130)};
}
function paint(){
  g.fillStyle='#e9b872';g.fillRect(0,0,W,H);const r=seeded(12);for(let i=0;i<60;i++){g.globalAlpha=.16;line('#a8743a',r(1,3),0,r(0,H),W,r(0,H)-20)}g.globalAlpha=1;
  g.save();g.shadowColor='#0006';g.shadowBlur=18;g.shadowOffsetY=6;box(L-12,T-12,R0-L+24,B-T+24,4,'#fffdf4');g.restore();for(let y=T+18;y<B;y+=30)line('#cfe3f2',1.6,L-12,y,R0+12,y);line('#f2b8b8',2,L+52,T-12,L+52,B+12);
  for(let y=T+40;y<B;y+=120)ell(L+6,y,8,8,'#e9b872');g.globalAlpha=.4;
  // faint pencil doodles
  const k='#9aa0a8';ring(1120,170,34,k,2.5);for(let i=0;i<8;i++)line(k,2.5,1120+Math.cos(i*.785)*44,170+Math.sin(i*.785)*44,1120+Math.cos(i*.785)*60,170+Math.sin(i*.785)*60);line(k,2.5,180,600,180,520,240,470,300,520,300,600,180,600);line(k,2.5,226,600,226,556,254,556,254,600);star(700,160,22,'#d8dbe0');line(k,2.5,960,600,960,540);for(const s of[-1,1])line(k,2.5,960,560,960+s*24,545);ring(960,522,18,k,2.5);line(k,2.5,960,600,944,630);line(k,2.5,960,600,976,630);g.globalAlpha=1;
  line('#3b2a5a',3,L-2,T-2,R0+2,T-2,R0+2,B+2,L-2,B+2,L-2,T-2);
}
function drawPen(p){
  const c=G.crew[p.i],up=p.hop>0?Math.sin((1-p.hop/.62)*Math.PI):0;if(p.dead){at(p.x,p.y,p.a+.5,()=>{box(-34,-8,24,16,3,c.color)});at(p.x-10,p.y+20,p.a-.9,()=>{box(-14,-8,22,16,3,c.color);poly(c.color,8,-7,22,0,8,7)});return}
  g.globalAlpha=.2;at(p.x+4+up*16,p.y+6+up*22,p.a,()=>box(-50,-9,52,18,5,'#000'));g.globalAlpha=1;
  at(p.x,p.y-up*12,p.a+(p.turn||0)*.12,()=>{poly(c.color,-15,-8.5,0,-2.5,2,0,0,2.5,-15,8.5);box(-54,-10,40,20,4,c.color);box(-50,-10,30,20,0,c.deep);box(-48,-10,3,20,0,'#fff8');box(-25,-10,3,20,0,'#fff8');for(const s of[-1,1]){ell(-35,s*4.6,4,4.3,'#fff');ell(-33.6,s*4.6,2.1,2.5,'#222')}},1+up*.35);
  if(p.cool>0)ring(p.x,p.y,25,'#0002',3),ring(p.x,p.y,25,c.color,3,-Math.PI/2,-Math.PI/2+TAU*(1-p.cool/4));const s=p.swap>0?'?':p.turbo>0?'!':'';if(s)text(s,p.x,p.y-38,30,c.color,'#fff');
}
function draw(dt){
  g.drawImage(ink,0,0,W,H);for(const t of items){const c=ITEM[t.k][1],s=Math.min(1,t.t*5)*(1+Math.sin(time*5+t.x)*.05);at(t.x,t.y,Math.sin(time*2+t.y)*.12,()=>{ell(2,4,24,24,'#0002');ell(0,0,23,23,'#fff');ell(0,0,20,20,c);if(t.k==='eraser'){box(-12,-7,24,14,3,'#fff');box(-12,-7,9,14,3,'#4a7fc0')}if(t.k==='sharp'){ring(1,0,9,'#fff',4,-2.4,1.6);poly('#fff',-12,-9,0,-12,-4,0)}if(t.k==='turbo')poly('#fff',3,-13,-9,3,-1,3,-4,13,9,-4,1,-4);if(t.k==='swap'){line('#fff',4,-10,-5,9,-5);poly('#fff',7,-12,15,-5,7,2);line('#fff',4,10,6,-9,6);poly('#fff',-7,-1,-15,6,-7,13)}},s)}
  pens.forEach(drawPen);drawFx(dt);
}
play({name:'Crayon Clash',goal:5,round,step,draw,paint,bot,press,count:2.4,
  intro:'You draw a line wherever you go. Touch any line, or the edge, and you snap. First to <b>5 rounds</b> wins.',
  controls:k=>[`Steer: ${k.lr}`,`Hop over a line: ${k.a}`],
  tips:['<b>You never stop,</b> and you slowly get faster.','<b>Hop</b> over any line. The ring around you shows when you can hop again.','<b>Lines have small gaps</b> if you are brave enough.','<b>Stickers</b> erase the page, sharpen your turns, or mess with your rival.'],
  crew:[{name:'Cherry',color:'#e2384d',deep:'#a81f33'},{name:'Ocean',color:'#2477c9',deep:'#154f8c'}],
  theme:{bg:'#c98f4a',card:'#fffdf4',text:'#3b2a5a',title:'#6a3fb0',edge:'#3b2a5a',radius:10,font:'"Comic Sans MS","Chalkboard SE","Comic Neue",ui-rounded,"Trebuchet MS",sans-serif'},
  song:{step:.14,tune:[76,0,76,79,0,76,72,0,74,0,74,77,0,74,71,0,72,0,76,0,79,0,84,0,83,81,79,77,76,0,0,0],bass:[48,48,43,43,45,45,43,43],chord:[4,7],hat:true},tempo:()=>roundT>25?.85:1});
