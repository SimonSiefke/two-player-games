// Gold Diggers: dig for treasure, then carry it home before it gets knocked out of your paws.
const CS=40,NX=32,NY=14,OY=150,LOOT={gold:[1,'#ffc933'],ruby:[3,'#ee3f5f'],gem:[6,'#5fe0f0']},TIME=75;
let grid=[],loot=[],moles=[],rocks=[],left=TIME,ended=false,rush=false,total=[0,0];
const px=x=>(x+.5)*CS,py=y=>OY+(y+.5)*CS,inside=(x,y)=>x>=0&&y>=0&&x<NX&&y<NY,home=i=>i?NX-2:1,DIRS=[[1,0],[-1,0],[0,1],[0,-1]];
const rockAt=(x,y)=>rocks.find(r=>!r.gone&&r.x===x&&Math.abs(r.y-y)<.9),open=(x,y)=>inside(x,y)&&!grid[y][x].k&&!rockAt(x,y);
function begin(){total=[0,0]}
function round(){
  // everything is mirrored, so both sides are worth the same
  grid=Array.from({length:NY},()=>Array.from({length:NX},()=>({k:0,hp:0})));loot=[];rocks=[];left=TIME;ended=rush=false;
  for(let y=1;y<NY;y++)for(let x=0;x<NX/2;x++){const d=y/NY,q=Math.random(),k=y===1?1:q<d*.3?3:q<.15+d*.55?2:1,m=NX-1-x;for(const c of[x,m])grid[y][c]={k,hp:[0,.1,.26,.85][k],v:Math.random()};if(y>1&&Math.random()<.1+d*.12){const t=Math.random(),n=t<d*.16?'gem':t<d*.55?'ruby':'gold';for(const c of[x,m])loot.push({x:c,y,k:n,t:9,free:0})}else if(y>2&&y<NY-1&&k!==3&&Math.random()<.065){for(const c of[x,m]){rocks.push({x:c,y,vy:0,wait:0,a:0});grid[y][c].k=0}}}
  moles=[0,1].map(i=>({i,x:home(i),y:0,dx:i?-1:1,dy:0,bag:[],bank:0,stun:0,dash:0,cool:0,dig:0,walk:0,safe:0,think:0,keys:{}}));
}
const load=m=>m.bag.reduce((s,k)=>s+LOOT[k][0],0);
function press(i,k){const m=moles[i];if(k==='a'&&m.cool<=0&&m.stun<=0){m.dash=.3;m.cool=2.6;tone(260,620,.15,'triangle',.13);hiss(1400,.15,.15)}}
function knock(m,why){
  if(m.stun>0||m.safe>0)return;m.stun=1.3;m.safe=2.8;jolt(.5);tone(420,110,.3,'square',.12);puff(px(m.x),py(m.y),['#fff','#ffd34d'],14,190);pop(px(m.x),py(m.y)-30,m.bag.length?'Dropped it all!':why);
  const spots=[];for(let r=0;r<4;r++)for(let y=-r;y<=r;y++)for(let x=-r;x<=r;x++)if(Math.max(Math.abs(x),Math.abs(y))===r&&open(Math.round(m.x)+x,Math.round(m.y)+y))spots.push([Math.round(m.x)+x,Math.round(m.y)+y]);m.bag.forEach((k,n)=>{const [x,y]=spots[Math.min(spots.length-1,1+n)]||[Math.round(m.x),Math.round(m.y)];loot.push({x,y,k,t:-.45,free:1,ox:(n%3-1)*9,oy:(n/3|0)%3*7-6})});m.bag=[];
}
function walk(m,dx,dy,d,dt){
  if(!dx&&!dy){m.dig=0;return}if(dx&&dy){if(m.dx)dx=0;else dy=0;if(!open(Math.round(m.x)+dx,Math.round(m.y)+dy)){const q=dx;dx=dy?axis(m.i)[0]:0;dy=q?axis(m.i)[1]:0;}}if(!dx&&!dy)return;
  m.dx=dx;m.dy=dy;const a=dx?'x':'y',o=dx?'y':'x',s=dx||dy,cx=Math.round(m.x),cy=Math.round(m.y),nx=cx+dx,ny=cy+dy,mid=dx?cx:cy,omid=dx?cy:cx;m.walk+=d*3;
  const e=omid-m[o],q=Math.min(Math.abs(e),d);m[o]+=Math.sign(e)*q;const room=Math.abs(e)<.4;
  if(open(nx,ny)){if(room)m[a]+=s*d;m.dig=0}
  else{const lim=(mid-m[a])*s+.16;if(lim>0&&room)m[a]+=s*Math.min(lim,d);if(inside(nx,ny)&&grid[ny][nx].k){const c=grid[ny][nx];m.dig+=dt;c.hp-=dt*(m.dash>0?5:1);if(Math.random()<dt*26)puff(px(nx)-dx*16,py(ny)-dy*16,['#8a5a3a','#6b4226'],1,110,5,{g:300});if(Math.random()<dt*9)hiss(c.k===3?1500:500,.05,.07);if(c.hp<=0){c.k=0;puff(px(nx),py(ny),['#8a5a3a','#a8744a'],5,110,6,{g:300})}}
    else{const r=rockAt(nx,ny);if(r&&dx&&open(nx+dx,ny)&&!r.wait){r.push=(r.push||0)+dt;if(r.push>.3){r.x+=dx;r.push=0;tone(120,80,.12,'triangle',.12)}}}}
}
function step(dt){
  if(ended)return;left-=dt;if(left<20&&!rush){rush=true;if(!demo){pop(W/2,220,'Gold rush! Everything counts double!','#ffe27a',38);chime(67,[0,4,7,12],.09)}}
  for(const m of moles){
    m.stun-=dt;m.cool-=dt;m.safe-=dt;m.dash-=dt;if(m.stun>0)continue;let [x,y]=axis(m.i);if(m.dash>0&&!x&&!y){x=m.dx;y=m.dy}const v=(5.6-Math.min(2.4,load(m)*.13))*(m.dash>0?2.3:1);walk(m,x,y,v*dt,dt);m.x=clamp(m.x,0,NX-1);m.y=clamp(m.y,0,NY-1);
    for(const t of loot)if(!t.gone&&t.t>0&&Math.hypot(t.x-m.x,t.y-m.y)<.62){t.gone=true;m.bag.push(t.k);const n=LOOT[t.k][0];tone(700+n*60,1000+n*90,.1,'triangle',.13);puff(px(t.x),py(t.y),[LOOT[t.k][1],'#fff'],7,120,4)}
    if(m.y<.4&&Math.abs(m.x-home(m.i))<.9&&m.bag.length){const n=load(m)*(rush?2:1);m.bank+=n;m.bag=[];pop(px(home(m.i)),py(0)-52,'+'+n,'#ffe27a',34);chime(72,[0,4,7,12].slice(0,2+Math.min(2,n/5|0)),.06)}
    const o=moles[1-m.i];if(m.dash>0&&o.stun<=0&&o.safe<=0&&Math.hypot(o.x-m.x,o.y-m.y)<1)knock(o,'Bonk!');
  }
  for(const t of loot)t.t+=dt;loot=loot.filter(t=>!t.gone);
  for(const r of rocks){const y=Math.floor(r.y+.001),under=y+1<NY&&!grid[y+1][r.x].k&&!rocks.some(q=>q!==r&&!q.gone&&q.x===r.x&&q.y>r.y&&q.y-r.y<1.02);
    if(r.vy||r.y%1>.001||under){if(!r.vy){const held=moles.some(m=>Math.abs(m.x-r.x)<.6&&m.y>r.y&&m.y-r.y<1.3);r.wait+=dt*(held?.75:1);if(r.wait<.65)continue;tone(90,60,.2,'triangle',.14)}r.vy=Math.min(13,r.vy+32*dt);r.y+=r.vy*dt;for(const m of moles)if(Math.abs(m.x-r.x)<.7&&m.y-r.y>0&&m.y-r.y<.85)knock(m,'Ouch!');
      const f=Math.floor(r.y+.001),stop=f+1>=NY||grid[f+1][r.x].k||rocks.some(q=>q!==r&&!q.gone&&q.x===r.x&&q.y>r.y&&q.y-r.y<1);if(stop&&r.y>=f){r.y=f;r.vy=0;r.wait=0;jolt(.15);puff(px(r.x),py(r.y)+16,'#a8744a',7,110,5);hiss(260,.2,.3)}}else r.wait=0}
  if(left<=0){left=0;ended=true;const [a,b]=moles;total[0]+=a.bank;total[1]+=b.bank;endRound(a.bank===b.bank?null:a.bank>b.bank?0:1,`${a.bank} gold against ${b.bank}`)}
}
function routes(m){ // cheapest way to every cell, counting digging time
  const D=Array.from({length:NY},()=>Array(NX).fill(1e9)),F={},x=Math.round(m.x),y=Math.round(m.y),q=[[x,y]],rock=new Set(rocks.map(r=>r.x+','+Math.round(r.y)));D[y][x]=0;
  for(const [u,v] of q){const d=D[v][u];for(const [a,c] of DIRS){const s=u+a,t=v+c;if(!inside(s,t)||rock.has(s+','+t))continue;const n=d+.22+(grid[t][s].k?grid[t][s].hp+.05:0)+(rock.has(s+','+(t-1))?.5:0);if(n<D[t][s]-1e-9){D[t][s]=n;F[s+','+t]=[u,v];q.push([s,t])}}}return{D,F}}
function bot(i){
  const m=moles[i],o=moles[1-i];if(m.stun>0)return{};const d=Math.hypot(o.x-m.x,o.y-m.y);if((m.think-=1/120)>0)return{...m.keys,a:false};m.think=.16;const {D,F}=routes(m),h=home(i);let t=null,best=0;
  if(load(m)>=11+i%2||m.bag.length&&D[0][h]*1.4+2>left)t=[h,0];else{for(const l of loot){const v=LOOT[l.k][0]/(D[l.y][l.x]+.8+(l.y*.12));if(v>best&&D[l.y][l.x]<left){best=v;t=[l.x,l.y]}}if(load(o)>6&&d<7)t=[Math.round(o.x),Math.round(o.y)];if(!t)t=[h,0]}
  let n=t;while(F[n+'']&&(F[n+''][0]!==Math.round(m.x)||F[n+''][1]!==Math.round(m.y)))n=F[n+''];const dx=n[0]-m.x,dy=n[1]-m.y;m.keys=Math.abs(dx)>Math.abs(dy)?{l:dx<-.05,r:dx>.05}:{u:dy<-.05,d:dy>.05};return{...m.keys,a:d<2.6&&(Math.abs(o.x-m.x)<.5||Math.abs(o.y-m.y)<.5)&&load(o)>1&&Math.random()<.5};
}
// ---------- drawing ----------
function paint(){
  sky('#7cc4ea','#dff3e6',OY+20);const r=seeded(21);for(const [x,y,s] of[[300,60,1],[560,92,.7],[820,58,.9],[1010,100,.6]])for(const [a,b,c] of[[0,0,26],[-28,6,18],[28,6,20],[8,-12,20]])ell(x+a*s,y+b*s,c*s*1.3,c*s*.8,'#ffffffd0');
  g.fillStyle='#8cc07a';g.beginPath();g.moveTo(0,OY+40);for(let x=0;x<=W;x+=20)g.lineTo(x,OY-22+Math.sin(x*.012)*18+Math.sin(x*.03)*6);g.lineTo(W,OY+40);g.fill();for(let i=0;i<16;i++){const x=r(200,W-200),y=OY+6,s=r(16,30);ell(x,y,4,s*.6,'#7a5234');ell(x,y-s,s*.7,s*.85,'#5f9e56')}
  const q=g.createLinearGradient(0,OY+40,0,H);q.addColorStop(0,'#a8744a');q.addColorStop(.5,'#7d5040');q.addColorStop(1,'#4a3348');g.fillStyle=q;g.fillRect(0,OY+40,W,H);for(let i=0;i<330;i++){const x=r(0,W),y=r(OY+56,H);g.globalAlpha=.25;ell(x,y,r(2,6),r(2,4),r()<.5?'#2f1f22':'#d9a878')}g.globalAlpha=1;
}
function ground(){
  for(let y=1;y<NY;y++)for(let x=0;x<NX;x++){const c=grid[y][x],X=x*CS,Y=OY+y*CS;if(!c.k)continue;if(c.k===2){g.globalAlpha=.34;box(X,Y,CS,CS,0,'#3b2430');g.globalAlpha=.3;line('#d9a878',2,X+8,Y+12,X+20,Y+12);line('#d9a878',2,X+20,Y+28,X+32,Y+28);g.globalAlpha=1}if(c.k===3){box(X+1,Y+1,CS-2,CS-2,9,'#565a70');box(X+2,Y+1,CS-5,CS-8,8,'#7c8198');line('#565a70',2,X+10,Y+10,X+19,Y+18,X+16,Y+27);if(c.hp<.5)line('#33364a',3,X+28,Y+5,X+20,Y+16,X+30,Y+24,X+22,Y+34)}}
  const dark='#2a1c26';for(let y=1;y<NY;y++)for(let x=0;x<NX;x++){if(grid[y][x].k)continue;const X=px(x),Y=py(y);ell(X,Y,22,22,dark);if(x<NX-1&&!grid[y][x+1].k)box(X,Y-20,CS,40,0,dark);if(y<NY-1&&!grid[y+1][x].k)box(X-20,Y,40,CS,0,dark);if(y===1)box(X-20,Y-22,40,22,0,dark)}
  for(let x=0;x<W;x+=CS){const c=grid[1][x/CS];if(c.k){box(x-1,OY+CS-5,CS+2,11,3,'#5fa84a');for(let k=4;k<CS;k+=9)line('#7cc45f',3,x+k,OY+CS-3,x+k+(k%2?3:-3),OY+CS-11)}}
  for(const i of[0,1]){const c=G.crew[i],x=px(home(i)),y=OY+CS-4;box(x-42,y-34,84,26,5,c.deep);box(x-46,y-39,92,9,4,c.color);const n=Math.min(9,moles[i].bank/5|0);for(let k=0;k<n;k++)ell(x-34+k*8.5,y-42-(k%2)*6,8,7,'#ffc933');for(const s of[-26,26]){ell(x+s,y-6,10,10,'#3a2a2a');ell(x+s,y-6,5,5,'#c9b8a8')}text(String(moles[i].bank),x,y-20,20,'#fff',null)}
}
function gem(k,x,y,s=1){const c=LOOT[k][1];at(x,y,0,()=>{if(k==='gold'){ell(0,2,12,10,'#c98a12');ell(-1,0,11,9,c);ell(-4,-3,4,3,'#fff6c8')}else if(k==='ruby'){poly('#a81f3f',-12,-3,-6,-11,6,-11,12,-3,0,12);poly(c,-12,-3,-4,-3,0,12);poly('#ff8aa0',-4,-3,4,-3,0,12);poly('#ffb3c2',-6,-11,6,-11,4,-3,-4,-3)}else{poly('#2fa3c0',-13,-4,-7,-12,7,-12,13,-4,0,14);poly('#b8f6ff',-7,-12,7,-12,4,-4,-4,-4);poly(c,-4,-4,4,-4,0,14);if(Math.sin(time*4+x)>.7)star(8,-10,7,'#fff',0,4,.25)}},s)}
function drawMole(m){
  const c=G.crew[m.i],x=px(m.x),y=py(m.y)-(Math.abs(Math.sin(m.walk))*2);if(m.safe>0&&m.stun<=0&&Math.sin(time*36)>.5)return;const f=m.dx<0?-1:1,r=m.dy?m.dy*f*.9:0;
  if(m.bag.length){const n=Math.min(1.7,.75+load(m)*.06);at(x-f*14*(m.dy?.3:1),y-4-(m.dy?m.dy*14:6),0,()=>{ell(0,0,13,14,'#8f6a3f');ell(0,-1,11,12,'#c99b5f');line('#8f6a3f',3,-6,-10,6,-10);ell(0,2,5,5,'#ffc933')},n)}
  if(m.dash>0){g.globalAlpha=.35;ell(x-m.dx*22,y-m.dy*22,15,13,c.color);g.globalAlpha=1}
  at(x,y,m.stun>0?Math.sin(time*20)*.15:r,()=>{g.scale(f,1);const dg=m.dig>0?Math.sin(time*30)*5:0;ell(-7,13,6,4,'#f0a58a');ell(6,13,6,4,'#f0a58a');ell(0,1,17,15,c.fur);ell(2,5,11,9,c.belly);box(-15,1,20,9,3,c.color);ell(14,3,7,5,'#f7b8a0');ell(20,2,4,3.5,'#e2607a');for(const q of[-3,5])if(m.stun>0){line('#2a1c26',2,q+1,-7,q+6,-2);line('#2a1c26',2,q+6,-7,q+1,-2)}else{ell(q+3,-4,3,3.4,'#fff');ell(q+4,-4,1.7,2.1,'#2a1c26')}g.fillStyle=c.color;g.beginPath();g.arc(1,-7,14,Math.PI,0);g.fill();box(-14,-9,32,4,2,c.deep);ell(8,-14,5,5,'#fff6c8');ell(13+dg,10,6,5,'#f0a58a');for(const q of[-2,1,4])line('#fff',1.6,16+dg,9+q,21+dg,9+q*1.4)});
  if(m.stun>0)for(let k=0;k<3;k++)star(x+Math.cos(time*6+k*2.1)*20,y-24+Math.sin(time*6+k*2.1)*6,6,'#ffd34d');else if(m.bag.length)text(String(load(m)),x,y-30,18,'#ffe27a');if(m.cool>0&&!demo){box(x-15,y+20,30,5,2,'#0006');box(x-15,y+20,30*(1-m.cool/2.6),5,2,c.color)}
}
function draw(dt){
  ground();for(const t of loot){const q=t.free?clamp((t.t+.45)*3,.3,.85):1;gem(t.k,px(t.x)+(t.ox||0),py(t.y)+(t.oy||0),q)}
  for(const r of rocks){const s=r.wait>0&&!r.vy?Math.sin(time*60)*2.5:0,x=px(r.x)+s,y=py(r.y);ell(x,y+2,19,18,'#4d4038');ell(x-1,y,18,17,'#a3927f');ell(x-6,y-6,7,5,'#c9baa8');line('#7a6a5a',2,x+2,y+3,x+8,y+7,x+6,y+12)}
  moles.forEach(drawMole);drawFx(dt);
}
function overlay(){const s=Math.ceil(left),low=left<10;box(W/2-60,10,120,48,24,rush?'#d9762a':'#2a1c26');text(s+'',W/2,36,low?34:28,'#fff',null);if(rush)text('Double gold!',W/2,78,22,'#ffe27a')}
play({name:'Gold Diggers',goal:2,begin,round,step,draw,paint,bot,press,overlay,count:2.4,go:'Dig!',
  intro:'You have <b>75 seconds</b> to bring home more treasure than the other mole. First to win 2 rounds.',
  controls:k=>[`Dig and move: ${k.move}`,`Dash: ${k.a}`],
  tips:['<b>Only treasure in your cart counts.</b> A full bag makes you slow.','<b>Gold is worth 1, rubies 3, diamonds 6.</b> The best ones are deep down.','<b>Dash into the other mole</b> and they drop everything.','<b>Boulders fall</b> when you dig under them. You can also push them sideways.','<b>The last 20 seconds</b> count double.'],
  summary:()=>`Treasure brought home: ${total[0]} and ${total[1]}`,
  crew:[{name:'Digby',color:'#2f7fd0',deep:'#1a4a86',fur:'#6b5a6e',belly:'#a893a8'},{name:'Mabel',color:'#e0504a',deep:'#96262a',fur:'#8a5f45',belly:'#cfa27e'}],
  theme:{bg:'#7d5040',card:'#fff4de',text:'#3a2430',title:'#c0671a',edge:'#2a1c26'},
  song:{step:.14,tune:[67,69,71,0,74,0,71,0,69,71,69,67,64,0,0,0,67,69,71,0,74,0,76,0,78,76,74,71,74,0,0,0],bass:[43,50,43,50,40,47,45,50],chord:[4,7],hat:true},tempo:()=>left<20?.8:1});
