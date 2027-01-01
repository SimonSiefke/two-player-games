// Pie Panic: drop pies, get out of the way, and do not get splatted.
const CS=49,NX=23,NY=13,OX=76,OY=70;
let grid=[],pies=[],splats=[],items=[],chefs=[],falling=[],roundT=0,wait=0,why='',spiral=[],spiralT=0;
const KIND={pie:['+1 pie','#e8527a'],big:['Bigger splat','#f2a12b'],fast:['Faster','#3f9fd8'],kick:['Kick pies','#8a5fd0'],umbrella:['Umbrella','#3fae7a']};
const px=x=>OX+(x+.5)*CS,py=y=>OY+(y+.5)*CS,inside=(x,y)=>x>=0&&y>=0&&x<NX&&y<NY,pieAt=(x,y)=>pies.find(p=>!p.gone&&Math.round(p.x)===x&&Math.round(p.y)===y);
const free=(x,y)=>inside(x,y)&&!grid[y][x]&&!pieAt(x,y),DIRS=[[1,0],[-1,0],[0,1],[0,-1]];
function round(){
  grid=Array.from({length:NY},(_,y)=>Array.from({length:NX},(_,x)=>x%2&&y%2?1:0));
  // crates are placed the same for both sides, so nobody starts with an advantage
  for(let y=0;y<NY;y++)for(let x=0;x<=NX>>1;x++)if(!grid[y][x]&&x+y>2&&Math.random()<.52){grid[y][x]=2;if(NX-1-x+NY-1-y>0)grid[NY-1-y][NX-1-x]=2}
  for(const [x,y] of[[0,0],[1,0],[0,1],[2,0],[0,2]])grid[y][x]=grid[NY-1-y][NX-1-x]=0;
  pies=[];splats=[];items=[];falling=[];roundT=0;wait=0;why='';spiral=[];spiralT=0;
  let a=0,b=0,c=NX-1,d=NY-1;while(a<=c&&b<=d){for(let x=a;x<=c;x++)spiral.push([x,b]);for(let y=b+1;y<=d;y++)spiral.push([c,y]);if(d>b)for(let x=c-1;x>=a;x--)spiral.push([x,d]);if(c>a)for(let y=d-1;y>b;y--)spiral.push([a,y]);a++;b++;c--;d--}
  chefs=[0,1].map(i=>({i,x:i?NX-1:0,y:i?NY-1:0,dx:0,dy:1,max:1,range:2,speed:4,kick:false,umbrella:0,safe:0,out:false,walk:0,think:0,keys:{}}));
}
function drop(c){const x=Math.round(c.x),y=Math.round(c.y);if(c.out||pies.filter(p=>p.i===c.i&&!p.gone).length>=c.max||pieAt(x,y)||grid[y][x])return;pies.push({x,y,i:c.i,t:2.2,range:c.range,vx:0,vy:0,born:time});tone(260,180,.1,'triangle',.14)}
function bang(p){
  if(p.gone)return;p.gone=true;const x=Math.round(p.x),y=Math.round(p.y),hit=(x,y,k)=>{splats.push({x,y,t:.5,k,i:p.i});const q=pieAt(x,y);if(q)q.t=Math.min(q.t,.06);items=items.filter(o=>o.x!==x||o.y!==y||o.t<.1)};hit(x,y,'c');
  for(const [a,b] of DIRS)for(let k=1;k<=p.range;k++){const u=x+a*k,v=y+b*k;if(!inside(u,v)||grid[v][u]===1)break;if(grid[v][u]===2){grid[v][u]=0;splats.push({x:u,y:v,t:.5,k:'e',a,b,i:p.i});puff(px(u),py(v),['#e0a860','#b9783c','#f7e2b0'],10,170,7,{g:300});if(Math.random()<.42)items.push({x:u,y:v,k:pick(['pie','pie','big','big','fast','kick','umbrella']),t:-.5});break}hit(u,v,k===p.range?'e':'m')}
  jolt(.3);puff(px(x),py(y),['#fff','#ffe3ec','#f2b8c8'],20,260,8);tone(160,50,.3,'sawtooth',.16);hiss(700,.35,.36);
}
function splat(c,by){if(c.out||c.safe>0||wait>0&&wait<.6)return;if(c.umbrella){c.umbrella=0;c.safe=1.3;pop(px(c.x),py(c.y)-30,'Saved!');tone(900,400,.2,'triangle',.14);return}c.out=true;jolt(.8);puff(px(c.x),py(c.y),['#fff','#ffe3ec'],40,240,10,{life:1.1});tone(420,90,.5,'square',.13);if(!wait){wait=.7;why=by===c.i?'Hit by their own pie!':by<0?'Squashed by the delivery!':''}}
function walk(c,dx,dy,d){
  if(dx&&dy){const h=free(Math.round(c.x)+dx,Math.round(c.y)),v=free(Math.round(c.x),Math.round(c.y)+dy);if(h&&v){if(c.dx)dx=0;else dy=0}else if(h)dy=0;else dx=0;if(h&&v){const k=dx?'x':'y';if(Math.abs(c[k]-Math.round(c[k]))<.01&&Math.abs(c[dx?'y':'x']-Math.round(c[dx?'y':'x']))>.3){dx=dx?0:c.dx;dy=dx?0:dy}}}
  if(!dx&&!dy)return;c.dx=dx;c.dy=dy;c.walk+=d*3;const m=dx?'x':'y',o=dx?'y':'x',s=dx||dy,cx=Math.round(c.x),cy=Math.round(c.y),nx=cx+dx,ny=cy+dy,mid=dx?cx:cy,omid=dx?cy:cx;
  if(free(nx,ny)){const e=omid-c[o],q=Math.min(Math.abs(e),d);c[o]+=Math.sign(e)*q;if(Math.abs(e)<.35)c[m]+=s*(d-q*.5)}
  else{const q=pieAt(nx,ny);if(q&&c.kick&&!q.vx&&!q.vy&&free(nx+dx,ny+dy)&&!chefs.some(k=>!k.out&&Math.round(k.x)===nx+dx&&Math.round(k.y)===ny+dy)&&Math.abs(c[m]-mid)<.2){q.vx=dx*8;q.vy=dy*8;tone(300,600,.1,'triangle',.14)}
    const left=(mid-c[m])*s;if(left>0)c[m]+=s*Math.min(left,d);else{const off=c[o]-omid,t=Math.sign(off);if(Math.abs(off)>.12&&free(nx+(dx?0:t),ny+(dx?t:0)))c[o]+=t*d}}
}
function step(dt){
  if(wait>0&&(wait-=dt)<=0){wait=0;const a=chefs.filter(c=>!c.out);endRound(a.length===1?a[0].i:null,a.length?why:'Both splatted!')}roundT+=dt;
  for(const c of chefs){c.safe-=dt;if(c.out)continue;const [x,y]=axis(c.i);walk(c,x,y,c.speed*dt);for(const o of items)if(!o.gone&&o.t>0&&Math.abs(o.x-c.x)<.6&&Math.abs(o.y-c.y)<.6){o.gone=true;pop(px(o.x),py(o.y)-22,KIND[o.k][0],'#fff',22);chime(76,[0,5],.06,.12);if(o.k==='pie')c.max=Math.min(6,c.max+1);if(o.k==='big')c.range=Math.min(8,c.range+1);if(o.k==='fast')c.speed=Math.min(6.6,c.speed+.5);if(o.k==='kick')c.kick=true;if(o.k==='umbrella')c.umbrella=1}}
  for(const o of items)o.t+=dt;items=items.filter(o=>!o.gone);
  for(const p of pies){p.t-=dt;if(p.vx||p.vy){const x=Math.round(p.x),y=Math.round(p.y),sx=Math.sign(p.vx),sy=Math.sign(p.vy);p.x+=p.vx*dt;p.y+=p.vy*dt;const a=x+sx,b=y+sy,stop=!inside(a,b)||grid[b][a]||pies.some(q=>q!==p&&!q.gone&&Math.round(q.x)===a&&Math.round(q.y)===b)||chefs.some(c=>!c.out&&Math.round(c.x)===a&&Math.round(c.y)===b);if(stop&&(p.x-x)*sx+(p.y-y)*sy>=0){p.x=x;p.y=y;p.vx=p.vy=0}}if(p.t<=0)bang(p)}pies=pies.filter(p=>!p.gone);
  for(const s of splats){s.t-=dt;if(s.t>.12)for(const c of chefs)if(Math.abs(c.x-s.x)<.62&&Math.abs(c.y-s.y)<.62&&(Math.round(c.x)===s.x&&Math.round(c.y)===s.y))splat(c,s.i)}splats=splats.filter(s=>s.t>0);
  // the big delivery: boxes fill the room from the outside in
  if(roundT>45&&!wait&&(spiralT-=dt)<=0&&spiral.length){spiralT=.14;const [x,y]=spiral.shift();if(grid[y][x]!==1)falling.push({x,y,t:.75})}
  for(const f of falling)if((f.t-=dt)<=0){grid[f.y][f.x]=1;for(const p of pies)if(Math.round(p.x)===f.x&&Math.round(p.y)===f.y)p.gone=true;items=items.filter(o=>o.x!==f.x||o.y!==f.y);for(const c of chefs)if(Math.round(c.x)===f.x&&Math.round(c.y)===f.y){c.umbrella=0;c.safe=0;if(!wait)splat(c,-1)}tone(110,60,.1,'triangle',.14)}falling=falling.filter(f=>f.t>0);
}
function danger(extra){ // seconds until each cell gets hit
  const m=new Map(),set=(x,y,t)=>{const k=x+','+y;if(!(m.get(k)<=t))m.set(k,t)};for(const s of splats)set(s.x,s.y,0);for(const f of falling)set(f.x,f.y,f.t);if(roundT>42)for(const [x,y] of spiral.slice(0,7))set(x,y,1);
  const all=(extra?[...pies,extra]:pies).map(p=>({x:Math.round(p.x),y:Math.round(p.y),t:p.t,range:p.range}));
  // a pie caught in another blast goes off early
  for(let n=0;n<3;n++)for(const p of all)for(const q of all)if(p.t<q.t&&(p.x===q.x&&Math.abs(p.y-q.y)<=p.range||p.y===q.y&&Math.abs(p.x-q.x)<=p.range))q.t=p.t;
  for(const p of all){const x=Math.round(p.x),y=Math.round(p.y);set(x,y,p.t);for(const [a,b] of DIRS)for(let k=1;k<=p.range;k++){const u=x+a*k,v=y+b*k;if(!inside(u,v)||grid[v][u])break;set(u,v,p.t)}}return m;
}
function search(x,y,bad,ok,limit=60,speed=4){const q=[[x,y,null,0]],seen=new Set([x+','+y]);for(const n of q){if(ok(n[0],n[1],n[3]))return n;if(n[3]>=limit)continue;for(const [a,b] of shuffle([...DIRS])){const u=n[0]+a,v=n[1]+b,k=u+','+v;if(seen.has(k)||!free(u,v))continue;const t=bad.get(k),when=(n[3]+1)/speed;if(t!==undefined&&(t<when+.5&&t>when-.9||t<.1))continue;seen.add(k);q.push([u,v,n,n[3]+1])}}}
function bot(i){
  const c=chefs[i],o=chefs[1-i];if(c.out)return{};if((c.think-=1/120)>0)return{...c.keys,a:false};c.think=.07;const x=Math.round(c.x),y=Math.round(c.y),bad=danger(),here=bad.has(x+','+y),safe=(u,v)=>!bad.has(u+','+v);let n,a=false;
  if(here)n=search(x,y,bad,safe,12,c.speed);
  else{const crate=DIRS.some(([p,q])=>grid[y+q]?.[x+p]===2),line=(x===Math.round(o.x)&&Math.abs(y-o.y)<=c.range)||(y===Math.round(o.y)&&Math.abs(x-o.x)<=c.range);
    if((crate||line||Math.abs(x-o.x)+Math.abs(y-o.y)<3)&&pies.filter(p=>p.i===i).length<c.max&&Math.random()<.5){const b2=danger({x,y,t:2.2,range:c.range});if(search(x,y,b2,(u,v,d)=>d>0&&!b2.has(u+','+v),6,c.speed))a=true}
    if(!a)n=search(x,y,bad,(u,v)=>safe(u,v)&&items.some(t=>t.x===u&&t.y===v),9,c.speed)||search(x,y,bad,(u,v)=>safe(u,v)&&(Math.abs(u-o.x)+Math.abs(v-o.y)<2.5||u+v!==x+y&&DIRS.some(([p,q])=>grid[v+q]?.[u+p]===2)),40,c.speed)}
  while(n&&n[2]&&n[2][2])n=n[2];const tx=n?n[0]:x,ty=n?n[1]:y,dx=tx-c.x,dy=ty-c.y;c.keys=Math.abs(dx)>Math.abs(dy)?{l:dx<-.06,r:dx>.06}:{u:dy<-.06,d:dy>.06};return{...c.keys,a};
}
// ---------- drawing ----------
function paint(){
  g.fillStyle='#8fc7c0';g.fillRect(0,0,W,H);for(let y=0;y<H;y+=40)for(let x=0;x<W;x+=40){box(x+2,y+2,36,36,5,(x+y)/40%2?'#9fd3cb':'#a9dbd3')}
  box(OX-16,OY-12,NX*CS+32,NY*CS+24,16,'#7a4a34');box(OX-9,OY-6,NX*CS+18,NY*CS+12,10,'#a86b48');for(let y=0;y<NY;y++)for(let x=0;x<NX;x++)box(OX+x*CS,OY+y*CS,CS,CS,0,(x+y)%2?'#fbeedb':'#f4dfc4');
}
function tile(x,y,k){
  const X=OX+x*CS,Y=OY+y*CS;if(k===1){box(X+2,Y+3,CS-4,CS-4,9,'#8d98a8');box(X+2,Y-2,CS-4,CS-7,9,'#c9d2dd');box(X+6,Y+2,CS-12,CS-16,6,'#e3e9ef');for(const a of[-1,1])for(const b of[-1,1])ell(X+CS/2+a*9,Y+CS/2-5+b*7,4.5,4,'#8d98a8')}
  else{const r=(x*7+y*13)%3;box(X+3,Y+4,CS-6,CS-5,6,'#8f5a2a');box(X+3,Y,CS-6,CS-8,6,['#e0a860','#e8b672','#d99a52'][r]);box(X+3,Y+12,CS-6,11,0,['#d9574a','#3f9f8f','#5b7fd0'][r]);ell(X+CS/2,Y+17,9,9,'#fff6e2');ell(X+CS/2,Y+17,6,6,'#c98a4a');for(const [a,b] of[[-2,-1],[2,1],[0,3]])ell(X+CS/2+a,Y+17+b,1.2,1.2,'#5a3418')}
}
function drawChef(c){
  if(c.out){const x=px(c.x),y=py(c.y);ell(x,y+10,26,13,'#fff');ell(x-12,y+5,10,8,'#ffe3ec');for(const s of[-1,1]){ell(x+s*6,y+5,4,4.5,G.crew[c.i].deep);ell(x+s*6+1,y+4,1.5,1.5,'#fff')}return}
  if(c.safe>0&&Math.sin(time*40)>.2)return;const k=G.crew[c.i],x=px(c.x),b=Math.abs(Math.sin(c.walk))*3,y=py(c.y)-9-b;ell(px(c.x),py(c.y)+15,16,6,'#0003');
  for(const s of[-1,1])ell(x+s*7,py(c.y)+13-(s>0?b:3-b)*.8,6.5,4.5,'#4a2f26');box(x-14,y-3,28,24,10,k.color);box(x-9,y+4,18,16,5,'#fff');ell(x,y-9,14.5,13,'#ffd9b8');const ex=c.dx*4;if(c.dy>=0||c.dx){for(const s of[-1,1])ell(x+ex+s*5,y-8,2,2.7,'#3a2418');line('#3a2418',2.6,x+ex-5,y-2.5,x+ex,y-4,x+ex+5,y-2.5)}
  box(x-12,y-26,24,11,3,'#fff');for(const [a,h] of[[-9,-30],[0,-34],[9,-30]])ell(x+a,y+h,9,8,'#fff');box(x-12,y-20,24,5,2,k.color);
  if(c.umbrella){const q=y-46;line('#7a4a34',3,x+17,y+6,x+17,q+4);g.fillStyle='#3fae7a';g.beginPath();g.arc(x+17,q+6,15,Math.PI,0);g.fill();g.fillStyle='#fff';g.beginPath();g.arc(x+17,q+6,5,Math.PI,0);g.fill()}
}
function draw(dt){
  for(const s of splats){const x=px(s.x),y=py(s.y),q=Math.min(1,(.5-s.t)*14)*Math.min(1,s.t*6),c=s.i?'#fff0d8':'#ffe3ec';ell(x,y,CS*.56*q,CS*.56*q,c);ell(x,y,CS*.42*q,CS*.42*q,'#fff');for(let k=0;k<3;k++){const a=s.x*5+s.y*3+k*2.1;ell(x+Math.cos(a)*18*q,y+Math.sin(a)*18*q,8*q,8*q,'#fff')}}
  for(let y=0;y<NY;y++)for(let x=0;x<NX;x++)if(grid[y][x])tile(x,y,grid[y][x]);
  for(const o of items){const q=clamp((o.t+.5)*5,0,1),x=px(o.x),y=py(o.y)+Math.sin(time*4+o.x)*2;at(x,y,0,()=>{box(-17,-17,34,34,10,'#fff');box(-14,-14,28,28,8,KIND[o.k][1]);if(o.k==='pie'){ell(0,4,11,5,'#c98a4a');ell(0,1,10,6,'#fff');ell(0,-5,3,3,'#e2384d')}if(o.k==='big')star(0,0,13,'#fff',0,8,.55);if(o.k==='fast'){box(-9,-2,18,9,4,'#fff');box(-9,-9,8,12,3,'#fff')}if(o.k==='kick'){ell(4,3,6,6,'#fff');line('#fff',3,-11,-4,-5,-4);line('#fff',3,-12,3,-6,3)}if(o.k==='umbrella'){g.fillStyle='#fff';g.beginPath();g.arc(0,0,11,Math.PI,0);g.fill();line('#fff',2.5,0,0,0,8,4,8)}},q)}
  for(const p of pies){const x=px(p.x),y=py(p.y),q=1+Math.sin((2.2-p.t)*(p.t<.8?22:9))*.07;ell(x,y+14,19,7,'#0002');at(x,y,0,()=>{poly('#b9783c',-20,0,20,0,14,14,-14,14);ell(0,0,21,9,'#d99a52');ell(0,-3,17,9,'#fff');ell(-5,-8,9,6,'#fff');ell(5,-9,8,6,p.i?'#fff0d8':'#ffe3ec');ell(0,-15,5,5,p.t<.8&&Math.sin(time*30)>0?'#fff':G.crew[p.i].color)},q)}
  [...chefs].sort((a,b)=>a.y-b.y).forEach(drawChef);for(const f of falling){const x=f.x,q=f.t/.75;ell(px(x),py(f.y)+6,20*(1-q*.6),12*(1-q*.6),'#0004');g.save();g.translate(0,-q*260);g.globalAlpha=1-q*.5;tile(x,f.y,1);g.restore()}
  drawFx(dt);if(!demo&&roundT>44&&roundT<47)text('Big delivery! Get to the middle!',W/2,H/2,42,'#fff');
}
play({name:'Pie Panic',goal:4,round,step,draw,paint,bot,press:(i,k)=>{if(k==='a')drop(chefs[i])},count:2.2,
  intro:'Splat the other chef before they splat you. First to <b>4 rounds</b> wins.',
  controls:k=>[`Walk: ${k.move}`,`Drop a pie: ${k.a}`],
  tips:['<b>Pies go off</b> after 2 seconds and splat in four directions. Hide round a corner!','<b>Blast the biscuit boxes</b> to find more pies, bigger splats and faster shoes.','<b>Kick</b> lets you push pies away. An <b>umbrella</b> saves you once.','<b>After 45 seconds</b> a big delivery fills the kitchen from the outside.'],
  crew:[{name:'Berry',color:'#d8436f',deep:'#8f1f45'},{name:'Basil',color:'#3f8f4f',deep:'#22592e'}],
  theme:{bg:'#7ab5ad',card:'#fffaf0',text:'#4a2f26',title:'#d8436f',edge:'#4a2f26'},
  song:{step:.135,tune:[72,0,72,74,76,0,72,0,77,0,76,74,72,0,67,0,69,0,69,71,72,0,69,0,74,0,72,71,67,0,0,0],bass:[48,48,53,48,45,45,50,43],chord:[0,4,7],hat:true},tempo:()=>roundT>45?.8:1});
