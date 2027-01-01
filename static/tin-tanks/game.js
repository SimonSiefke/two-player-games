// Tin Tanks: wind-up tanks in a maze of toy blocks. Shells bounce, and can hit whoever fired them.
const CS=76,NX=15,NY=8,OX=70,OY=78,TH=14,R=19;
let walls=[],tanks=[],shells=[],mines=[],crates=[],rays=[],roundT=0,crateT=4,clearT=32,open=[];
const KIND={triple:['Triple shot','#f2b632'],ray:['Bounce ray','#d655c8'],shield:['Shield','#4bb7e8'],mine:['Mine','#6a5acd']};
const center=(c,r)=>[OX+(c+.5)*CS,OY+(r+.5)*CS],cellOf=(x,y)=>[clamp((x-OX)/CS|0,0,NX-1),clamp((y-OY)/CS|0,0,NY-1)];

function maze(){ // carve every cell, then knock out extra walls so there is always a way round
  const right=Array.from({length:NY},()=>Array(NX).fill(1)),down=Array.from({length:NY},()=>Array(NX).fill(1)),seen=new Set(['0,0']),st=[[0,0]];
  while(st.length){const [c,r]=st[st.length-1],n=shuffle([[1,0],[-1,0],[0,1],[0,-1]]).find(([a,b])=>c+a>=0&&c+a<NX&&r+b>=0&&r+b<NY&&!seen.has((c+a)+','+(r+b)));if(!n){st.pop();continue}const [a,b]=n;if(a)right[r][Math.min(c,c+a)]=0;else down[Math.min(r,r+b)][c]=0;seen.add((c+a)+','+(r+b));st.push([c+a,r+b])}
  walls=[];for(let r=0;r<NY;r++)for(let c=0;c<NX;c++){if(c<NX-1&&right[r][c]&&Math.random()>.33)walls.push({x:OX+(c+1)*CS-TH/2,y:OY+r*CS-TH/2,w:TH,h:CS+TH,c,r,v:1});if(r<NY-1&&down[r][c]&&Math.random()>.33)walls.push({x:OX+c*CS-TH/2,y:OY+(r+1)*CS-TH/2,w:CS+TH,h:TH,c,r,v:0})}
  for(const w of walls)w.col=pick(['#e07a5f','#81b29a','#f2cc8f','#7fa3d1','#c98bb9']);link();
}
function link(){open=Array.from({length:NY},(_,r)=>Array.from({length:NX},(_,c)=>[[1,0],[-1,0],[0,1],[0,-1]].filter(([a,b])=>c+a>=0&&c+a<NX&&r+b>=0&&r+b<NY&&!walls.some(w=>!w.gone&&(a?w.v&&w.r===r&&w.c===Math.min(c,c+a):!w.v&&w.c===c&&w.r===Math.min(r,r+b))))))}
const solid=(x,y,r)=>x<OX+r||x>OX+NX*CS-r||y<OY+r||y>OY+NY*CS-r||walls.some(w=>!w.gone&&x>w.x-r&&x<w.x+w.w+r&&y>w.y-r&&y<w.y+w.h+r);
function bounceMove(o,dt,r){let hit=0;o.x+=o.vx*dt;if(solid(o.x,o.y,r)){o.x-=o.vx*dt;o.vx*=-1;hit=1}o.y+=o.vy*dt;if(solid(o.x,o.y,r)){o.y-=o.vy*dt;o.vy*=-1;hit=1}return hit}
function round(){
  maze();settle=0;shells=[];mines=[];crates=[];rays=[];roundT=0;crateT=3;clearT=32;
  tanks=[0,1].map(i=>{// start in an outer column, facing a long open path, so a first shot does not bounce straight back
    let best=null;for(let c=0;c<3;c++)for(let r=0;r<NY;r++)for(const [a,b] of open[r][i?NX-1-c:c]){let u=i?NX-1-c:c,v=r,n=0;while(open[v][u].some(d=>d[0]===a&&d[1]===b)){u+=a;v+=b;n++}const q=Math.min(n,3)+Math.random();if(!best||q>best.q)best={q,c:i?NX-1-c:c,r,a,b}}
    const {a,b}=best,[x,y]=center(best.c,best.r);
    return{i,x,y,a:Math.atan2(b,a),v:0,item:null,ammo:0,shield:0,cool:0,tread:0,kick:0,dead:false,wind:0}});
}
function shoot(t){
  if(t.dead||t.cool>0)return;const c=Math.cos(t.a),s=Math.sin(t.a),x=t.x+c*(R+8),y=t.y+s*(R+8);
  if(t.item==='mine'){mines.push({x:t.x-c*6,y:t.y-s*6,i:t.i,arm:.9});t.item=null;t.cool=.4;tone(300,120,.15,'square',.08);return}
  if(t.item==='ray'){fireRay(t);t.item=null;t.cool=.5;return}
  const n=t.item==='triple'?3:1;if(n===1&&shells.filter(q=>q.i===t.i).length>=4)return;
  for(let k=0;k<n;k++){const a=t.a+(k-(n-1)/2)*.22;let bx=x,by=y;if(solid(bx,by,5)){bx=t.x;by=t.y}shells.push({x:bx,y:by,vx:Math.cos(a)*285,vy:Math.sin(a)*285,i:t.i,t:5.5,safe:.32})}
  if(n===3&&--t.ammo<=0)t.item=null;t.cool=.28;t.kick=1;puff(x,y,'#fff',5,90,5);tone(320,90,.14,'square',.11);hiss(1200,.1,.2);
}
function rayPath(t,len=1500){const o={x:t.x,y:t.y,vx:Math.cos(t.a)*400,vy:Math.sin(t.a)*400},p=[[o.x,o.y]];let d=0,b=0;while(d<len){if(bounceMove(o,.01,3)){p.push([o.x,o.y]);b++}d+=4;for(const q of tanks)if(!q.dead&&Math.hypot(q.x-o.x,q.y-o.y)<R+3&&(q!==t||b)){p.push([o.x,o.y]);return{p,hit:q}}}p.push([o.x,o.y]);return{p}}
function fireRay(t){const r=rayPath(t);rays.push({p:r.p,t:.45,c:G.crew[t.i].color});tone(1600,200,.4,'sawtooth',.12);jolt(.4);if(r.hit)hurt(r.hit,t.i)}
function hurt(t,by){
  if(t.dead||settle>0&&settle<.86)return;if(t.shield>0){t.shield=0;puff(t.x,t.y,'#bfe9ff',20,220);tone(900,400,.2,'triangle',.15);return}
  t.dead=true;jolt(1);puff(t.x,t.y,[G.crew[t.i].color,'#ffd34d','#fff','#8d99a6'],46,330,9,{life:1.1});tone(120,35,.5,'sawtooth',.25);hiss(600,.6,.5);settle=settle||.9;blame=by===t.i?'Own goal!':'';
}
let settle=0,blame='';
function step(dt){
  roundT+=dt;for(const r of rays)r.t-=dt;rays=rays.filter(r=>r.t>0);
  if(settle>0&&(settle-=dt)<=0){settle=0;const alive=tanks.filter(t=>!t.dead);endRound(alive.length===1?alive[0].i:null,alive.length?blame:'Both blown up!')}
  for(const t of tanks){
    t.cool-=dt;t.shield-=dt;t.kick=Math.max(0,t.kick-dt*6);if(t.dead)continue;const [tx,ty]=axis(t.i);
    t.a+=tx*dt*3.5;const to=ty<0?150:ty>0?-105:0;t.v+=(to-t.v)*(1-Math.exp(-dt*12));t.x+=Math.cos(t.a)*t.v*dt;t.y+=Math.sin(t.a)*t.v*dt;t.tread+=(Math.abs(t.v)+Math.abs(tx)*60)*dt;t.wind+=Math.abs(t.v)*dt*.06;
    t.x=clamp(t.x,OX+R,OX+NX*CS-R);t.y=clamp(t.y,OY+R,OY+NY*CS-R);
    for(const w of walls){if(w.gone)continue;const px=clamp(t.x,w.x,w.x+w.w),py=clamp(t.y,w.y,w.y+w.h),dx=t.x-px,dy=t.y-py,d=Math.hypot(dx,dy);if(d<R&&d>0){t.x=px+dx/d*R;t.y=py+dy/d*R}}
    for(const c of crates)if(!c.gone&&Math.hypot(c.x-t.x,c.y-t.y)<R+17){c.gone=true;pop(t.x,t.y-30,KIND[c.k][0],'#fff',22);chime(76,[0,5],.07,.13);if(c.k==='shield')t.shield=10;else{t.item=c.k;t.ammo=3}}
    for(const m of mines)if(m.arm<=0&&!m.gone&&Math.hypot(m.x-t.x,m.y-t.y)<R+10){m.gone=true;puff(m.x,m.y,['#ffd34d','#ff8a3a'],24,240);hurt(t,m.i)}
  }
  const [a,b]=tanks,d=Math.hypot(b.x-a.x,b.y-a.y);if(!a.dead&&!b.dead&&d<R*2&&d>0){const q=(R*2-d)/2,x=(b.x-a.x)/d,y=(b.y-a.y)/d;a.x-=x*q;a.y-=y*q;b.x+=x*q;b.y+=y*q}
  for(const s of shells){s.t-=dt;s.safe-=dt;if(bounceMove(s,dt,5)){tone(700,500,.05,'triangle',.06);puff(s.x,s.y,'#fff',2,60,3)}if(s.t<=0){s.gone=true;puff(s.x,s.y,'#cbb',4,50,4)}for(const t of tanks)if(!t.dead&&!(t.i===s.i&&s.safe>0)&&Math.hypot(t.x-s.x,t.y-s.y)<R+4){s.gone=true;hurt(t,s.i);break}}
  for(const m of mines)m.arm-=dt;
  if((crateT-=dt)<0){crateT=6;if(crates.length<3){const [x,y]=center(1+Math.random()*(NX-2)|0,Math.random()*NY|0);if(tanks.every(t=>Math.hypot(t.x-x,t.y-y)>150)&&!crates.some(c=>c.x===x&&c.y===y))crates.push({x,y,k:pick(Object.keys(KIND)),t:0})}}
  if((clearT-=dt)<0){clearT=1.6;const w=pick(walls.filter(w=>!w.gone));if(w){w.gone=true;puff(w.x+w.w/2,w.y+w.h/2,w.col,14,150,8);tone(200,110,.1,'triangle',.1);link()}}
  for(const k of crates)k.t+=dt;shells=shells.filter(s=>!s.gone);mines=mines.filter(s=>!s.gone);crates=crates.filter(s=>!s.gone);
}
function bot(i){
  const t=tanks[i],o=tanks[1-i];if(t.dead)return{};
  const D=Math.atan2(o.y-t.y,o.x-t.x),dist=Math.hypot(o.x-t.x,o.y-t.y);let see=!o.dead;for(let k=10;k<dist&&see;k+=10)if(solid(t.x+Math.cos(D)*k,t.y+Math.sin(D)*k,5))see=false;
  let aim,go=1;if(see&&dist<520){aim=D;go=dist>190?1:0}
  else{const [sc,sr]=cellOf(t.x,t.y),goal=crates[0]&&!t.item?cellOf(crates[0].x,crates[0].y):cellOf(o.x,o.y),from=new Map([[sc+','+sr,null]]),q=[[sc,sr]];for(const [c,r] of q){if(c===goal[0]&&r===goal[1])break;for(const [a,b] of open[r][c]){const k=(c+a)+','+(r+b);if(!from.has(k)){from.set(k,[c,r]);q.push([c+a,r+b])}}}
    let n=goal;while(from.get(n+'')&&from.get(n+'')+''!==sc+','+sr)n=from.get(n+'');if(!from.has(goal+''))n=[sc,sr];const [x,y]=center(...n);aim=Math.atan2(y-t.y,x-t.x)}
  const e=turnTo(aim-t.a);return{l:e<-.07,r:e>.07,u:go&&Math.abs(e)<.5,a:(see&&Math.abs(e)<.09&&Math.random()<.07)||(t.item==='mine'&&Math.random()<.01)};
}

// ---------- drawing ----------
function paint(){
  g.fillStyle='#7a5a44';g.fillRect(0,0,W,H);const r=seeded(9);for(let y=0;y<H;y+=36){g.fillStyle=y/36%2?'#835f48':'#77563f';g.fillRect(0,y,W,35);for(let i=0;i<4;i++){g.globalAlpha=.2;g.fillStyle='#4f3628';g.fillRect(r(0,W),y,2,35);g.globalAlpha=1}}
  box(OX-26,OY-22,NX*CS+52,NY*CS+44,26,'#d9574a');box(OX-18,OY-14,NX*CS+36,NY*CS+28,20,'#f7e7c6');
  for(let y=0;y<NY;y++)for(let x=0;x<NX;x++){const [cx,cy]=center(x,y);if((x+y)%2)box(cx-CS/2,cy-CS/2,CS,CS,0,'#f0dcb4');if((x*3+y*5)%11===0)star(cx,cy,15,'#e9c98b');if((x*5+y*3)%13===2)ring(cx,cy,13,'#e9c98b',5)}
  for(let i=0;i<46;i++){const x=OX+4+i*25.2;line('#f7e7c6',4,x,OY-20,x,OY-34);line('#f7e7c6',4,x,OY+NY*CS+20,x,Math.min(H-3,OY+NY*CS+32))}
}
function drawTank(t){
  const c=G.crew[t.i],d=c.deep;if(t.dead)return;ell(t.x+3,t.y+6,25,20,'#0003');
  at(t.x,t.y,t.a,()=>{for(const q of[-1,1]){box(-21,q*16-6,42,12,5,'#3b3a45');for(let i=0;i<6;i++){const x=-19+((i*7.4+t.tread*.9)%42+42)%42;g.fillStyle='#6d6b7a';g.fillRect(Math.min(x,18),q*16-6,2.5,12)}}
    box(-18,-13,35,26,7,c.color);box(-18,-13,35,8,5,'#ffffff44');for(const x of[-14,12])for(const y of[-9,9])ell(x,y,1.7,1.7,d);
    // the wind-up key turns as it drives
    g.save();g.translate(-21,0);line('#c9a227',4,0,0,-7,0);g.scale(1,Math.cos(t.wind*3));ell(-11,-6,5,6,'#f2cf4a');ell(-11,6,5,6,'#f2cf4a');g.restore();
    const k=t.kick*6;box(6-k,-4.5,27,9,3,d);box(29-k,-6,7,12,2,d);if(t.item==='triple')for(const q of[-1,1])box(8-k,q*9-2.5,20,5,2,d);ell(0,0,11.5,11.5,d);ell(-1,-1,9.5,9.5,c.color);star(0,0,6,'#fff')});
  if(t.item==='ray'){g.globalAlpha=.4;g.setLineDash([3,10]);line('#d655c8',2.5,...rayPath(t,620).p.flat());g.setLineDash([]);g.globalAlpha=1}
  if(t.shield>0){g.globalAlpha=t.shield<2?.4+.4*Math.sin(time*18):.75;ring(t.x,t.y,29,'#4bb7e8',4);g.globalAlpha=1}
}
function draw(dt){
  for(const m of mines){const on=m.arm<=0;ell(m.x,m.y,12,12,'#3b3a45');ell(m.x,m.y,8,8,G.crew[m.i].color);ell(m.x,m.y,3.5,3.5,on&&Math.sin(time*9)>0?'#fff':'#3b3a45')}
  for(const w of walls)if(!w.gone)box(w.x+4,w.y+6,w.w,w.h,4,'#0002');
  for(const w of walls){if(w.gone)continue;box(w.x,w.y,w.w,w.h,4,hex(w.col,'#3b2a20',.35));box(w.x,w.y-2,w.w,w.h-2,4,w.col);box(w.x+2,w.y,w.v?4:w.w-4,w.v?w.h-6:3,2,'#ffffff55')}
  for(const c of crates){const s=Math.min(1,c.t*5),[n,col]=KIND[c.k];at(c.x,c.y+Math.sin(time*3+c.x)*2,Math.sin(time*2+c.y)*.08,()=>{box(-16,-16,32,32,7,'#fff');box(-13,-13,26,26,5,col);if(c.k==='triple')for(const q of[-6,0,6])ell(q,q?2:-4,3.5,3.5,'#fff');if(c.k==='ray')line('#fff',3,-7,7,-1,-5,3,3,8,-7);if(c.k==='shield')ring(0,0,7,'#fff',3.5);if(c.k==='mine'){ell(0,0,7,7,'#fff');ell(0,0,3,3,col)}},s)}
  tanks.forEach(drawTank);
  for(const s of shells){ell(s.x+2,s.y+4,5,4,'#0003');ell(s.x,s.y,6,6,s.t<1?hex(G.crew[s.i].color,'#999999',1-s.t):G.crew[s.i].deep);ell(s.x-1.5,s.y-1.5,2.2,2.2,'#fff')}
  for(const r of rays){g.globalAlpha=r.t/.45;line(r.c,11*r.t/.45+2,...r.p.flat());line('#fff',4,...r.p.flat());g.globalAlpha=1}
  drawFx(dt);if(!demo&&roundT>30&&roundT<32.5)text('Tidy-up time! The walls are going.',W/2,H/2,38,'#fff');
}
play({name:'Tin Tanks',goal:5,round,step,draw,paint,bot,press:(i,k)=>{if(k==='a')shoot(tanks[i])},count:2.4,
  intro:'One hit and you are scrap. First to <b>5 rounds</b> wins.',
  controls:k=>[`Drive: ${k.ud}`,`Turn: ${k.lr}`,`Fire: ${k.a}`],
  tips:['<b>Shells bounce</b> off walls, and they can hit you too.','<b>You have 4 shells</b> in the air at most, so do not waste them.','<b>Crates</b> hold a triple shot, a bouncing ray, a shield or a mine.','<b>Tidy-up time:</b> after 30 seconds the walls start to disappear.'],
  crew:[{name:'Bolt',color:'#2f9e9a',deep:'#1b6664'},{name:'Rivet',color:'#e8742c',deep:'#9c4412'}],
  theme:{bg:'#5c4232',card:'#fff6e2',text:'#3b2a20',title:'#d9574a',edge:'#3b2a20'},
  song:{step:.15,tune:[72,0,76,0,79,76,72,0,74,0,77,0,81,77,74,0,76,0,79,0,84,79,76,0,79,77,74,71,72,0,0,0],bass:[48,48,50,50,45,45,43,48],chord:[0,4,7],hat:true}});
