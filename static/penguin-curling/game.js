// Penguin Curling: take turns sliding penguins. Closest to the middle scores.
const HX=985,HY=392,RINGS=[42,88,134,180],SX=130,PR=24,PER=4,TOP=100,BOT=684;
let birds=[],turn=0,thrown=0,phase='aim',pow=0,powUp=1,cur=null,first=0,moveT=0,tally=null,tallyT=0,marks=[],lane=0,pts=[0,0],roundNo=0,blocks=[],botT=0,botPlan=null,sweep=[0,0];
const SPECIAL=['normal','normal','heavy','spin'];
function begin(){pts=[0,0];roundNo=0;first=Math.random()<.5?0:1}
function round(){birds=[];thrown=0;turn=first;tally=null;marks=[];roundNo++;blocks=roundNo%3===0?[{x:620,y:250,r:30},{x:620,y:534,r:30}]:roundNo%3===2?[{x:690,y:392,r:30}]:[];deal()}
function deal(){const k=SPECIAL[thrown>>1];cur={i:turn,x:SX,y:HY,vx:0,vy:0,a:0,w:0,k,r:k==='heavy'?31:PR,m:k==='heavy'?2.1:1,aim:0,slide:0};phase='aim';pow=0;botPlan=null;botT=.5}
function press(i,k){
  if(i!==turn||!cur)return;if(k==='a'){if(phase==='aim'){phase='power';pow=0;powUp=1;tone(300,360,.08,'triangle',.08)}else if(phase==='power')launch()}
  if(phase==='slide'&&cur.k==='spin'&&(k==='l'||k==='r'||k==='u'||k==='d'));
}
function launch(){const v=300+pow*560;cur.vx=Math.cos(cur.aim)*v;cur.vy=Math.sin(cur.aim)*v;cur.w=cur.k==='spin'?6:rand(-1,1);phase='slide';moveT=0;birds.push(cur);hiss(1800,.5,.16);tone(240,520,.2,'sine',.14);puff(cur.x-20,cur.y,'#fff',12,140,6)}
const near=b=>Math.hypot(b.x-HX,b.y-HY);
function step(dt){
  if(state!=='play'&&!demo)return;
  if(phase==='aim'||phase==='power'){const [x,y]=axis(turn);if(phase==='aim'){cur.y=clamp(cur.y+y*150*dt,TOP+90,BOT-90);cur.aim=clamp(cur.aim+x*.55*dt,-.42,.42)}else{pow+=powUp*dt*.85;if(pow>1){pow=1;powUp=-1}if(pow<0){pow=0;powUp=1}}}
  if(phase==='slide'){
    moveT+=dt;const [x,y]=axis(turn),s=Math.hypot(cur.vx,cur.vy);
    // the thrower can sweep for distance; the spinner also curves
    if(s>20&&!cur.gone&&near(cur)<2000){if(cur.k==='spin'&&y){const n=y*105*dt;cur.vy+=n;cur.w+=y*dt*5}cur.swept=x>0;if(x>0&&Math.random()<dt*40)puff(cur.x+34,cur.y+rand(-16,16),'#fff',1,60,4)}
    let moving=false;for(let q=0;q<2;q++){const h=dt/2;for(const b of birds){if(b.gone)continue;b.x+=b.vx*h;b.y+=b.vy*h;b.a+=b.w*h;b.w*=Math.exp(-h*.9);const v=Math.hypot(b.vx,b.vy),f=(b===cur&&b.swept?74:108)*h;if(v>f){b.vx-=b.vx/v*f;b.vy-=b.vy/v*f;moving=true}else b.vx=b.vy=0;
      if(b.y<TOP+b.r){b.y=TOP+b.r;b.vy=Math.abs(b.vy)*.75;tone(150,90,.08,'triangle',.1)}if(b.y>BOT-b.r){b.y=BOT-b.r;b.vy=-Math.abs(b.vy)*.75;tone(150,90,.08,'triangle',.1)}
      for(const k of blocks){const dx=b.x-k.x,dy=b.y-k.y,d=Math.hypot(dx,dy),m=k.r+b.r;if(d<m){const nx=dx/d,ny=dy/d,vn=b.vx*nx+b.vy*ny;b.x=k.x+nx*m;b.y=k.y+ny*m;if(vn<0){b.vx-=1.8*vn*nx;b.vy-=1.8*vn*ny;tone(700,500,.1,'triangle',.12)}}}
      if(b.x>W-34||b.x<60){b.gone=true;puff(Math.min(b.x,W-30),b.y,['#8fd0ea','#fff'],26,220,7);hiss(900,.35,.4);pop(Math.min(b.x-30,W-90),b.y-30,'Splash!')}}
      for(let i=0;i<birds.length;i++)for(let j=i+1;j<birds.length;j++){const a=birds[i],b=birds[j];if(a.gone||b.gone)continue;const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)||1,m=a.r+b.r;if(d<m){const nx=dx/d,ny=dy/d,o=(m-d)/2;a.x-=nx*o;a.y-=ny*o;b.x+=nx*o;b.y+=ny*o;const v=(a.vx-b.vx)*nx+(a.vy-b.vy)*ny;if(v>0){const p=1.92*v/(1/a.m+1/b.m);a.vx-=p/a.m*nx;a.vy-=p/a.m*ny;b.vx+=p/b.m*nx;b.vy+=p/b.m*ny;a.w-=v*.01;b.w+=v*.014;b.ow=a.ow=.5;tone(520-Math.min(300,v*.5),200,.12,'triangle',Math.min(.24,.05+v*.0005));if(v>60)puff(a.x+nx*a.r,a.y+ny*a.r,'#fff',7,130,4);if(v>330)jolt(.4)}}}}
    for(const b of birds)b.ow=Math.max(0,(b.ow||0)-dt);
    if(!moving&&moveT>.3){thrown++;if(thrown>=PER*2)count0();else{turn=1-turn;deal()}}
  }
  if(phase==='tally'&&(tallyT-=dt)<=0){phase='done';const t=tally;if(t.n){pts[t.i]+=t.n;first=t.i}endRound(t.n?t.i:null,t.n?`${t.n} ${t.n===1?'penguin':'penguins'} closest`:'Nobody reached the rings')}
}
function count0(){cur=null;const on=birds.filter(b=>!b.gone&&near(b)<RINGS[3]+b.r).sort((a,b)=>near(a)-near(b));let n=0;if(on.length){const i=on[0].i;while(n<on.length&&on[n].i===i)n++;tally={i,n,list:on.slice(0,n),rest:on[n]}}else tally={n:0,list:[]};phase='tally';tallyT=1.8;chime(67,Array.from({length:Math.max(1,n)},(_,k)=>k*4),.22,.14)}
function bot(i){
  if(i!==turn||!cur||phase==='slide'||phase==='tally'||phase==='done')return{};botT-=1/120;
  if(!botPlan){const foe=birds.filter(b=>!b.gone&&b.i!==i&&near(b)<150).sort((a,b)=>near(a)-near(b))[0],mine=birds.filter(b=>!b.gone&&b.i===i).sort((a,b)=>near(a)-near(b))[0];const hitIt=foe&&(!mine||near(foe)<near(mine))&&Math.random()<.75,t=hitIt?foe:{x:HX+rand(-36,36),y:HY+rand(-45,45)};const y=clamp(t.y+rand(-120,120),TOP+95,BOT-95),d=Math.hypot(t.x-SX,t.y-y),v=hitIt?rand(650,800):Math.sqrt(2*108*d);botPlan={y,aim:Math.atan2(t.y-y,t.x-SX)+rand(-.018,.018),p:clamp((v-300)/560+rand(-.03,.03),.02,1)}}
  const p=botPlan;if(phase==='aim'){const dy=p.y-cur.y,da=p.aim-cur.aim;if(Math.abs(dy)>3||Math.abs(da)>.006)return{u:dy<-3,d:dy>3,l:da<-.006,r:da>.006};if(botT<0){botT=.2;return{a:true}}return{}}
  return{a:powUp>0&&Math.abs(pow-p.p)<.012};
}
// ---------- drawing ----------
function paint(){
  sky('#8fd3ee','#dff4fb');const r=seeded(8);g.fillStyle='#3f9cc4';g.fillRect(0,58,W,H);for(let i=0;i<60;i++){g.globalAlpha=.35;const x=r(0,W),y=r(60,H);line('#bfe8f6',3,x,y,x+r(20,50),y)}g.globalAlpha=1;
  const p=[];for(let x=18;x<=W-34;x+=32)p.push(x,TOP-20+r(-6,6));for(let y=TOP;y<=BOT;y+=32)p.push(W-26+r(-7,7),y);for(let x=W-34;x>=18;x-=32)p.push(x,BOT+18+r(-5,5));for(let y=BOT;y>=TOP;y-=32)p.push(14+r(-5,5),y);g.save();g.translate(0,10);poly('#7cc3dd',...p);g.restore();poly('#f4fbff',...p);
  box(40,TOP,W-90,BOT-TOP,10,'#e3f4fb');for(let i=0;i<34;i++){const x=r(60,W-80),y=r(TOP+10,BOT-10),s=r(20,90);g.globalAlpha=.6;line('#fff',r(1.5,4),x,y,x+s,y-s*.35)}g.globalAlpha=1;
  for(const [k,c] of[[3,'#5aa9e0'],[2,'#f4fbff'],[1,'#ef6a5a'],[0,'#f4fbff']])ell(HX,HY,RINGS[k],RINGS[k],c);star(HX,HY,18,'#ffc845');g.globalAlpha=.25;line('#2f6f95',2,HX,TOP,HX,BOT);line('#2f6f95',2,60,HY,W-60,HY);g.globalAlpha=1;
  line('#ef6a5a',5,215,TOP+4,215,BOT-4);box(46,TOP+70,122,BOT-TOP-140,14,'#cfe9f5');
  for(const [x,y,s] of[[330,64,1],[760,70,.8],[1160,66,.9]]){ell(x,y+12,60*s,10,'#2f86ad55');poly('#eafaff',x-52*s,y+12,x-30*s,y-22*s,x-6*s,y-12*s,x+14*s,y-34*s,x+50*s,y+12);poly('#b9e2f2',x+14*s,y-34*s,x+50*s,y+12,x+8*s,y+12)}
}
function penguin(b,x=b.x,y=b.y,s=1){
  const c=G.crew[b.i],z=b.r/24*s,v=Math.hypot(b.vx,b.vy);ell(x+3,y+7,23*z,20*z,'#2f6f9533');
  at(x,y,b.a,()=>{for(const q of[-1,1]){ell(q*9,19,7,5,'#f5a12e');ell(q*(20+(v>30?Math.sin(time*26)*3:0)),2,6,13,'#27304f',q*-(.3+(v>30?.7:0)))}ell(0,0,21,23,'#27304f');ell(0,6,15,16,'#fff');ell(-6,-7,8,8,'#fff');ell(6,-7,8,8,'#fff');
    for(const q of[-1,1]){if(b.ow>0){line('#27304f',2.5,q*6-3,-10,q*6+3,-5);line('#27304f',2.5,q*6+3,-10,q*6-3,-5)}else{ell(q*6,-7,3,3.6,'#27304f');ell(q*6+1,-8.3,1,1,'#fff')}}poly('#f5a12e',-5,-2,5,-2,0,6);
    g.strokeStyle=c.color;g.lineWidth=7;g.beginPath();g.arc(0,-3,18,.25,Math.PI-.25);g.stroke();box(6,10,8,16,3,c.color);
    if(b.k==='heavy'){box(-17,-26,34,11,5,c.deep);box(-11,-36,22,13,5,c.color);ell(0,-37,4,4,'#fff')}else if(b.k==='spin'){poly(c.color,-13,-18,13,-18,0,-42);ell(0,-42,5,5,'#fff');box(-15,-21,30,7,3,'#fff')}else{g.fillStyle=c.color;g.beginPath();g.arc(0,-13,15,Math.PI,0);g.fill();ell(0,-29,5,5,'#fff')}},z);
}
function draw(dt){
  for(let k=0;k<3;k++){const q=(time*.3+k/3)%1;g.globalAlpha=(1-q)*.5;line('#fff',3,W-20+q*10,TOP+k*190+40,W-12+q*10,TOP+k*190+110)}g.globalAlpha=1;
  for(const k of blocks){ell(k.x+3,k.y+8,k.r+3,k.r-2,'#2f6f9533');ell(k.x,k.y+4,k.r,k.r,'#7cc3dd');ell(k.x,k.y,k.r,k.r-2,'#bfe8f6');ell(k.x-8,k.y-9,10,6,'#fff',-.5)}
  // who is winning the end right now
  if(phase!=='tally'&&phase!=='done'){const b=birds.filter(b=>!b.gone&&near(b)<RINGS[3]+b.r).sort((a,b)=>near(a)-near(b))[0];if(b){g.setLineDash([6,8]);ring(HX,HY,near(b),G.crew[b.i].color,3);g.setLineDash([])}}
  const all=[...birds.filter(b=>!b.gone)];if(cur&&!all.includes(cur))all.push(cur);
  if(cur&&(phase==='aim'||phase==='power')){const c=G.crew[turn],a=cur.aim;g.globalAlpha=.75;g.setLineDash([14,14]);g.lineDashOffset=-time*40;line(c.color,5,cur.x+Math.cos(a)*36,cur.y+Math.sin(a)*36,cur.x+Math.cos(a)*420,cur.y+Math.sin(a)*420);g.setLineDash([]);g.globalAlpha=1;at(cur.x+Math.cos(a)*440,cur.y+Math.sin(a)*440,a,()=>poly(c.color,-12,-13,12,0,-12,13));
    if(phase==='power'){const x=cur.x-62;box(x-15,cur.y-82,30,164,12,'#27304f');for(let k=0;k<20;k++)if(k/20<pow)box(x-10,cur.y+70-k*7.4,20,5.6,2,hex('#7fdc7a','#ff5a3a',k/20))}ring(cur.x,cur.y,cur.r+10+Math.sin(time*6)*3,c.color,4)}
  all.sort((a,b)=>a.y-b.y).forEach(b=>penguin(b));
  if(phase==='slide'&&cur&&cur.swept&&!cur.gone&&Math.hypot(cur.vx,cur.vy)>20){const a=Math.atan2(cur.vy,cur.vx),q=Math.sin(time*40)*14;at(cur.x+Math.cos(a)*50,cur.y+Math.sin(a)*50+q,0,()=>{line('#a8743a',5,-6,-44,0,0);box(-12,-2,24,12,3,'#ffc845')})}
  if(tally&&tally.list.length)tally.list.forEach((b,k)=>{const q=clamp((1.8-tallyT)*3-k*.5,0,1);if(q){ring(b.x,b.y,b.r+9,G.crew[b.i].color,6);text('+1',b.x,b.y-46,30*q,'#fff',G.crew[b.i].deep)}});drawFx(dt);
  // penguins still to come
  for(const i of[0,1]){const used=birds.filter(b=>b.i===i).length+(cur&&cur.i===i&&!birds.includes(cur)?1:0);for(let k=used;k<PER;k++)penguin({i,k:SPECIAL[k],r:PR,a:0,vx:0,vy:0,ow:0},i?W-345-(PER-1-k)*44:345+k*44,36,.66)}
}
function overlay(){
  if(state!=='play')return;const c=G.crew[turn],x=W/2;if(cur){const t=phase==='aim'?`${c.name}: aim, then press ${turn?'Enter':'Space'}`:phase==='power'?`Press ${turn?'Enter':'Space'} to push!`:cur.k==='spin'?`Hold ${turn?'↑ or ↓':'W or S'} to curl, ${turn?'→':'D'} to sweep`:`Hold ${turn?'→':'D'} to sweep for distance`;box(x-250,TOP+14,500,38,19,c.color);text(t,x,TOP+34,20,'#fff',null)}
  text(({heavy:'Heavy penguin: hits hard',spin:'Spinner: you can curl it'})[cur?.k]||'',x,TOP+70,18,'#27304f','#fff');
}
play({name:'Penguin Curling',goal:3,begin,round,step,draw,paint,bot,press,overlay,count:1.6,go:'Slide!',
  intro:'Take turns sliding 4 penguins each. Whoever ends up <b>closest to the star</b> wins the round. First to 3 rounds wins.',
  controls:k=>[`Move: ${k.ud}`,`Aim: ${k.lr}`,`Set power, then push: ${k.a}`],
  tips:[`<b>Sweep the ice</b> while your penguin slides to make it go further.`,'<b>Knock rivals away,</b> or right into the water.','<b>Your third penguin is heavy</b> and shoves everyone aside.','<b>Your last penguin spins.</b> Hold up or down to curl it round others.'],
  summary:()=>`Penguins closest to the star: ${pts[0]} and ${pts[1]}`,
  crew:[{name:'Plum',color:'#8a4fc4',deep:'#5b2f8a'},{name:'Mango',color:'#ee7f1f',deep:'#a8520c'}],
  theme:{bg:'#3f9cc4',card:'#f8fdff',text:'#27304f',title:'#2f86ad',edge:'#27304f'},
  song:{step:.17,tune:[79,0,0,76,0,0,72,0,74,0,76,0,77,0,0,0,76,0,0,72,0,0,69,0,71,0,72,0,74,0,0,0],bass:[48,55,50,55,45,52,43,50],chord:[4,7],vol:.045}});
