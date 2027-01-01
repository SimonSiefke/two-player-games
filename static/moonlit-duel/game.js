// Moonlit Duel: one clean hit wins. Blades meet only when both are held at the same height.
const FLOOR=560,REACH=134,LEVELS=[-34,0,34];
let men=[],roundT=0,edge=150,petals=[],sparks=0,flash=0,hitStop=0,planks=[];
function round(){
  roundT=0;edge=150;wait=0;why='';flash=0;hitStop=0;planks=[];
  men=[0,1].map(i=>({i,x:W/2+(i?190:-190),vx:0,f:i?-1:1,lv:1,y:0,phase:'',t:0,hurt:0,stun:0,hop:0,cool:0,walk:0,dead:false,fall:0,vy:0,scarf:Array.from({length:9},(_,k)=>({x:W/2+(i?190+k*8:-190-k*8),y:FLOOR-112})),think:0,plan:{}}));
}
function clash(a,b,x,y){sparks=1;puff(x,y,['#fff','#ffe9a8','#ffc46b'],18,300,4,{life:.5});jolt(.35);tone(1900,1500,.3,'triangle',.14);tone(2600,2200,.22,'square',.04);hiss(5000,.12,.2)}
function kill(v,by){if(v.dead)return;v.dead=true;v.vx=by.f*300;v.vy=-260;flash=1;slowT=.9;jolt(.8);puff(v.x,FLOOR-80,['#e8465a','#fff','#e8465a'],30,300,6,{g:500});hiss(3000,.35,.45,0,'bandpass',500);tone(220,50,.6,'sawtooth',.12)}
let wait=0,why='';
function press(i,k){
  const m=men[i];if(m.dead||m.stun>0)return;
  if(k==='u'&&m.lv>0){m.lv--;tone(500,620,.06,'triangle',.06)}if(k==='d'&&m.lv<2){m.lv++;tone(500,400,.06,'triangle',.06)}
  if(k==='a'&&!m.phase&&m.cool<=0){const back=axis(i)[0]===-m.f;if(back){m.hop=.2;m.cool=.5;m.vx=-m.f*640;puff(m.x,FLOOR,'#7f86b8',6,90,5);hiss(900,.18,.12)}else{m.phase='out';m.t=0;m.start=roundT;m.vx+=m.f*210;hiss(2400,.13,.22,0,'bandpass',900)}}
}
function step(dt){
  if(wait>0&&(wait-=dt)<=0){wait=0;const alive=men.filter(m=>!m.dead&&!m.fell);endRound(alive.length===1?alive[0].i:null,why)}
  roundT+=dt;sparks=Math.max(0,sparks-dt*5);flash=Math.max(0,flash-dt*2.2);
  if(roundT>18&&edge<430&&!wait){const e=edge;edge+=dt*9;if((edge/30|0)>(e/30|0)){for(const s of[-1,1])planks.push({x:W/2+s*(W/2-e),y:FLOOR,vy:0,a:0,va:rand(-3,3)});hiss(300,.3,.3)}}
  for(const p of planks){p.vy+=900*dt;p.y+=p.vy*dt;p.a+=p.va*dt}planks=planks.filter(p=>p.y<H+60);
  const [a,b]=men;
  for(const m of men){
    const o=men[1-m.i];m.stun-=dt;m.cool-=dt;m.hop-=dt;m.y+=(LEVELS[m.lv]-m.y)*(1-Math.exp(-dt*26));
    if(m.dead||m.fell){m.vy+=900*dt;if(m.fell||m.fall>1){m.fall+=m.vy*dt;m.x+=m.vx*dt}else{m.fall=Math.min(1,m.fall+dt*2.4);m.x+=m.vx*dt;m.vx*=Math.exp(-dt*3);if(m.x<edge||m.x>W-edge)m.fall=1.1}continue}
    const ax=m.stun>0||m.phase?0:axis(m.i)[0];if(m.hop<=0)m.vx+=(ax*(ax===m.f?235:205)-m.vx)*(1-Math.exp(-dt*(m.phase?5:13)));m.x+=m.vx*dt;m.walk+=m.vx*m.f*dt*.05;
    if(m.phase){m.t+=dt;if(m.phase==='out'&&m.t>.085){m.phase='hold';m.t=0;m.done=false}else if(m.phase==='hold'){if(!m.done)strike(m,o);if(m.t>.09){m.phase='back';m.t=0}}else if(m.phase==='back'&&m.t>.26){m.phase='';m.cool=.05}}
    if((m.x<edge-8||m.x>W-edge+8)&&!wait){m.fell=true;m.vy=0;m.vx*=.6;wait=.9;why='Over the edge!';tone(700,90,.9,'sine',.16)}
  }
  const gap=b.x-a.x;if(gap<56&&!a.dead&&!b.dead&&!a.fell&&!b.fell){const q=(56-gap)/2;a.x-=q;b.x+=q}
  for(const m of men){let px=m.x-m.f*9,py=FLOOR-116+(m.dead?m.fall*60:0)+m.fall*(m.fell?1:0);m.scarf[0]={x:px,y:py};for(let k=1;k<9;k++){const s=m.scarf[k],q=m.scarf[k-1];s.x+=(-m.f*46-28+Math.sin(time*5+k*.8)*22)*dt*2.2;s.y+=(18+Math.sin(time*7+k)*34)*dt*2;const dx=s.x-q.x,dy=s.y-q.y,d=Math.hypot(dx,dy)||1;if(d>10){s.x=q.x+dx/d*10;s.y=q.y+dy/d*10}}}
}
function strike(m,o){
  const d=Math.abs(o.x-m.x);if(d>REACH||o.dead||o.fell)return;m.done=true;const y=FLOOR-82+m.y,x=m.x+m.f*Math.min(d-20,96);
  const both=o.phase==='hold'||o.phase==='out';
  if(o.lv===m.lv&&o.stun<=0&&o.phase!=='back'){ // parried: whoever attacked is thrown back and open
    clash(m,o,x,y);m.vx=-m.f*400;m.stun=both?.26:.46;m.phase='';if(both){o.vx=-o.f*400;o.stun=.26;o.phase=''}else{o.vx=-o.f*90;pop(o.x,FLOOR-190,'Parry!','#ffe9a8',26)}return}
  kill(o,m);if(both&&o.phase==='hold'&&!o.done&&Math.abs(o.start-m.start)<.04)kill(m,o);if(!wait){wait=.55;why=men.every(q=>q.dead)?'You got each other!':m.start-(o.last||-9)<.6?'Riposte!':''}
}
function bot(i){
  const m=men[i],o=men[1-i],d=Math.abs(o.x-m.x);m.think-=1/120;if(m.think<0){m.think=rand(.1,.26);const r=Math.random(),p={};const near=d<REACH-6;
    if(near&&(o.lv!==m.lv||o.stun>0||o.phase==='back')&&r<.55)p.a=1;else if(near&&r<.35){p.back=1;if(r<.12)p.a=1}else if(o.lv!==m.lv&&r<.62&&d<210)p[o.lv<m.lv?'u':'d']=1;else if(r>.86)p[Math.random()<.5?'u':'d']=1;else if(d>REACH-14&&r<.8)p.fwd=1;
    if(m.x<edge+70&&m.f>0||m.x>W-edge-70&&m.f<0){p.back=0;p.fwd=1}m.plan=p}
  const p=m.plan,x=p.fwd?m.f:p.back?-m.f:0;return{l:x<0,r:x>0,u:p.u,d:p.d,a:p.a};
}
// ---------- drawing ----------
function paint(){
  g.fillStyle='#171a3e';g.fillRect(0,0,W,H);sky('#101333','#4c3f83',FLOOR+40);const r=seeded(31);for(let i=0;i<110;i++){g.globalAlpha=r(.3,.9);ell(r(0,W),r(0,360),r(.6,1.7),r(.6,1.7),'#fff')}g.globalAlpha=1;
  glow(W/2,300,430,'#ffe9b055');ell(W/2,300,218,218,'#fbe7b2');for(const [x,y,s] of[[-90,-60,40],[60,-110,26],[90,40,52],[-40,80,34],[-130,40,18],[10,-20,16]])ell(W/2+x,300+y,s,s*.92,'#f0d592');
  for(const [y,c,h] of[[470,'#3a3470',90],[510,'#2a2758',70]])for(let x=-40;x<W+60;x+=r(120,190)){const w=r(90,150);poly(c,x-w*.62,y,x,y-h*.5-r(0,40),x+w*.62,y);g.fillStyle=c;g.fillRect(x-w*.42,y,w*.84,300);for(let k=0;k<3;k++)if(r()<.45){g.fillStyle='#ffcf7a88';g.fillRect(x-w*.3+k*w*.24,y+20,9,14)}}
  const mist=g.createLinearGradient(0,FLOOR,0,H);mist.addColorStop(0,'#171a3e00');mist.addColorStop(1,'#171a3e');g.fillStyle=mist;g.fillRect(0,FLOOR,W,H-FLOOR);
  // a pine leaning in, and bamboo on the other side
  line('#0d0f26',20,-10,H,60,430,40,250,110,120);for(const [x,y,w] of[[120,118,120],[60,190,110],[30,270,130],[90,330,90]])for(let k=0;k<3;k++)ell(x+k*18-20,y+k*9,w*(1-k*.2)/1.6,15,k%2?'#15183a':'#10132f');
  for(const x of[1172,1210,1246]){for(let y=720;y>20;y-=70)box(x-7+(720-y)*.03,y-68,14,66,4,'#10132f');for(let k=0;k<6;k++){const y=r(40,420),s=r()<.5?-1:1;poly('#15183a',x+10,y,x+s*70,y+r(8,34),x+s*30,y+14)}}
}
function roof(){
  const l=edge,w=W-edge*2;box(l,FLOOR+10,w,26,4,'#1a1c40');for(let x=Math.ceil(l/30)*30;x<W-l-6;x+=30){box(x,FLOOR,28,15,7,'#2b2e62');box(x+3,FLOOR+2,22,4,2,'#4a4f93')}
  poly('#14163a',l+10,FLOOR+34,W-l-10,FLOOR+34,W-l-90,H+20,l+90,H+20);for(let y=FLOOR+52;y<H;y+=24)line('#22255a',3,l+30+(y-FLOOR)*.45,y,W-l-30-(y-FLOOR)*.45,y);
  for(const s of[-1,1]){const x=W/2+s*(W/2-l);line('#2b2e62',13,x-s*6,FLOOR+10,x+s*12,FLOOR-3,x+s*18,FLOOR-20)}for(const p of planks)at(p.x,p.y,p.a,()=>box(-14,-7,28,14,6,'#2b2e62'));
}
function limb(x0,y0,x1,y1,b,w,c){const dx=x1-x0,dy=y1-y0,d=Math.hypot(dx,dy)||1;line(c,w,x0,y0,(x0+x1)/2-dy/d*b,(y0+y1)/2+dx/d*b,x1,y1)}
function drawMan(m){
  const c=G.crew[m.i],ink='#0a0b1e',ext=m.phase==='out'?m.t/.085:m.phase==='hold'?1:m.phase==='back'?Math.max(0,1-m.t/.2):0,e=ext*ext*(3-2*ext);
  const s=m.scarf;for(let k=8;k>0;k--)line(k%2?c.color:c.deep,13-k*.7,s[k].x,s[k].y,s[k-1].x,s[k-1].y);
  const flop=m.dead?Math.min(1,m.fall):0,drop=m.fell||m.fall>1?m.fall:0;
  at(m.x,FLOOR+drop,-m.f*flop*1.45+(m.stun>0?-m.f*.12:0)+m.f*e*.16,()=>{g.scale(m.f,1);
    const st=Math.sin(m.walk*3)*16,lean=e*26,crouch=m.lv===2?9:0;
    limb(-5,-46+crouch,-24-e*20+(m.phase?0:st),0,7,13,ink);limb(5,-46+crouch,20+e*40-(m.phase?0:st),0,-9,13,ink);
    poly(ink,-15+lean*.4,-106+crouch,15+lean,-106+crouch,19+lean*.5,-40+crouch,-25,-26+crouch);poly(c.deep,-20,-56+crouch,18+lean*.5,-60+crouch,18+lean*.5,-51+crouch,-22,-46+crouch);
    const hx=4+lean,hy=-122+crouch;ell(hx,hy,15,16,ink);
    if(m.i){poly(ink,hx-13,hy-8,hx-11,hy-31,hx,hy-13);poly(ink,hx+2,hy-12,hx+13,hy-31,hx+14,hy-6);poly('#fff3e6',hx+3,hy-9,hx+15,hy-7,hx+25,hy+5,hx+10,hy+11,hx+2,hy+6);line(ink,2.5,hx+8,hy-1,hx+14,hy+1);ell(hx+24,hy+4,2.5,2.5,ink)}
    else{poly('#c9b27c',hx-34,hy-4,hx,hy-27,hx+34,hy-4);poly('#8f7a4c',hx-34,hy-4,hx+34,hy-4,hx+30,hy,hx-30,hy);line('#fff',2.5,hx+7,hy+3,hx+13,hy+3)}
    const gx=34+e*36+lean*.4,gy=-82+m.y*.8+(m.stun>0?-20:0),tilt=m.stun>0?-1:m.lv===0?.1:m.lv===2?-.1:0;limb(7+lean*.7,-98+crouch,gx,gy,8-e*8,10,ink);
    at(gx,gy,tilt,()=>{line('#5c6090',4,-9,0,4,0);line('#c9a24a',5,5,-7,5,7);poly('#f4f7ff',6,-2.6,62,-1.8,70,1,6,2.6);line('#fff',1.2,10,-1.4,60,-1);if(e>.4&&m.phase!=='back'){g.globalAlpha=.5*e;poly('#fff',-30,-5,70,0,-30,5);g.globalAlpha=1}})});
  // blade height markers, so the stance reads at a glance
  if(!m.dead&&!m.fell)for(let k=0;k<3;k++)box(m.x-m.f*40-4,FLOOR-112+k*19,8,14,4,k===m.lv?c.color:'#ffffff2e');
}
function draw(dt){
  if(petals.length<34)petals.push({x:rand(0,W+200),y:-10,s:rand(3,6),v:rand(28,60),p:rand(0,9)});roof();
  const back=men.find(m=>m.dead);if(back)drawMan(back);men.filter(m=>m!==back).forEach(drawMan);
  for(const p of petals){p.y+=p.v*dt;p.x-=(30+Math.sin(time*2+p.p)*26)*dt;at(p.x,p.y,time+p.p,()=>ell(0,0,p.s,p.s*.5,'#f6b6c8'))}petals=petals.filter(p=>p.y<H+10&&p.x>-20);
  drawFx(dt);if(flash>.55){g.globalAlpha=(flash-.55)*2;g.fillStyle='#fff';g.fillRect(-20,-20,W+40,H+40);g.globalAlpha=1}
  if(!demo&&roundT>18&&roundT<20.5)text('The roof is giving way!',W/2,170,40,'#ffe9a8');
}
play({name:'Moonlit Duel',goal:5,round,step,draw,paint,bot,press,count:2.2,go:'Duel!',
  intro:'One clean hit wins the point. First to <b>5 points</b> wins.',
  controls:k=>[`Step: ${k.lr}`,`Raise or lower blade: ${k.ud}`,`Lunge: ${k.a}`],
  tips:['<b>Three heights:</b> high, middle and low. The dots behind you show yours.','<b>Same height parries.</b> Match their blade and their lunge bounces off.','<b>After a parry</b> they are open for a moment. Strike back!','<b>Lunge while stepping back</b> to hop out of reach.','<b>Mind the edge.</b> After 18 seconds the roof starts to fall apart.'],
  crew:[{name:'Crane',color:'#6fc3e8',deep:'#2f7fae',dark:'#1f5f8a',ink:'#101333'},{name:'Fox',color:'#f08a4b',deep:'#b4501e',dark:'#a8441a',ink:'#101333'}],
  theme:{bg:'#101333',card:'#f4ead2',text:'#1a1c40',title:'#8f2f4a',edge:'#101333',radius:8,weight:'bold',font:'"Palatino Linotype",Palatino,Georgia,serif',pop:'#ffe9a8'},
  song:{step:.19,tune:[69,0,0,72,76,0,74,0,72,0,69,0,0,0,0,0,67,0,0,69,72,0,74,0,76,0,0,0,0,0,0,0,81,0,79,0,76,0,74,0,76,0,72,0,69,0,0,0,67,0,69,0,64,0,67,0,69,0,0,0,0,0,0,0],bass:[45,45,40,43],vol:.07}});
