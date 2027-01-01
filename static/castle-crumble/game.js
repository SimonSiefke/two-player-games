// Castle Crumble: both catapults fire whenever they like. Hit the rival king three times.
const GROUND=604,BW=46,BH=42,COLS=6,GRAV=620;
let sides=[],rocks=[],gifts=[],giftT=5,wind=0,windTo=0,windT=0,roundT=0,wait=0,why='',hillTop=430,clouds=[];
const AMMO={fire:['Fire barrel','#f2702b'],triple:['Three rocks','#7a8ba0'],mega:['Giant rock','#8a5fd0']};
const colX=(i,c)=>i?W-34-(c+.5)*BW:34+(c+.5)*BW,hillY=x=>GROUND-(GROUND-hillTop)*Math.exp(-(((x-W/2)/105)**2));
function castle(i){ // column 0 is at the edge of the screen; the king lives in column 1 or 2
  const k=plan.k,b=[];plan.h.forEach((h,c)=>{for(let r=0;r<h;r++){const king=c===k&&r===h-2;b.push({c,y:GROUND-r*BH,vy:0,kind:king?'king':r>=h-1||plan.w[(c*3+r)%7]?'wood':'stone',hp:king?3:r>=h-1||plan.w[(c*3+r)%7]?1:2,drop:0,shake:0})}});return b;
}
let plan;
function round(){
  const k=pick([1,2]);plan={k,h:[3,4,4,3,4,2].map((h,c)=>c===k?6:h+(Math.random()<.35?1:0)),w:Array.from({length:7},()=>Math.random()<.4)};hillTop=rand(390,500);
  sides=[0,1].map(i=>({i,x:i?W-385:385,a:.85,pow:0,hold:false,cool:0,stun:0,ammo:null,blocks:castle(i),arm:0,plan:null,wait:rand(.2,1),hurt:0,last:0}));rocks=[];gifts=[];giftT=5;roundT=0;wait=0;why='';windT=0;wind=windTo=0;
}
const king=s=>s.blocks.find(b=>b.kind==='king');
function press(i,k){const s=sides[i];if(k==='a'&&s.cool<=0&&s.stun<=0&&!s.hold){s.hold=true;s.pow=0;s.up=1}}
function fire(s){
  s.hold=false;s.cool=.75;s.arm=1;const d=s.i?-1:1,v=330+s.pow*560,k=s.ammo;s.ammo=null;s.last=s.pow;const n=k==='triple'?3:1;
  for(let q=0;q<n;q++){const a=s.a+(q-(n-1)/2)*.075;rocks.push({x:s.x+d*8,y:GROUND-64,vx:Math.cos(a)*v*d,vy:-Math.sin(a)*v,i:s.i,k,r:k==='mega'?21:11,a:0,t:0,hits:k==='mega'?3:1})}hiss(600,.25,.3,0,'bandpass',1800);tone(140,240,.14,'triangle',.16)}
function damage(s,b,n,by){
  if(b.gone||wait&&b.kind==='king')return;if(b.kind==='king'&&s.hurt>0)return;b.hp-=b.kind==='king'?1:n;b.shake=.25;const x=colX(s.i,b.c),y=b.y-BH/2;
  if(b.kind==='king'){s.hurt=.7;jolt(.6);puff(x,y,['#ffd34d','#fff'],18,220);tone(500,160,.35,'square',.12);pop(x,y-50,b.hp>0?pick(['Ouch!','My crown!','Guards!']):'I give up!','#fff',26);if(b.hp<=0&&!wait){wait=.9;why=by==='fall'?'The castle gave way!':'';s.lost=true}}
  else if(b.hp<=0){b.gone=true;puff(x,y,b.kind==='wood'?['#b9783c','#8f5a2a','#e0a860']:['#aab4c2','#7f8a9a','#d5dce5'],14,210,8,{g:500});hiss(b.kind==='wood'?900:420,.22,.3)}
}
function burst(r,x,y){const R=r.k==='fire'?88:r.k==='mega'?60:46;for(const s of sides){for(const b of s.blocks){const d=Math.hypot(colX(s.i,b.c)-x,b.y-BH/2-y);if(d<R&&s.i!==r.i)damage(s,b,d<R*.55||r.k==='fire'?2:1)}if(Math.hypot(s.x-x,GROUND-24-y)<R*.9&&s.i!==r.i&&s.stun<=0){s.stun=1.6;s.hold=false;puff(s.x,GROUND-50,'#ffd34d',12,160);pop(s.x,GROUND-90,'Dizzy!')}}
  jolt(r.k?.55:.25);puff(x,y,r.k==='fire'?['#ff8a2b','#ffd34d','#fff']:['#d5dce5','#aab4c2'],r.k==='fire'?34:12,r.k==='fire'?340:170,r.k==='fire'?10:6);tone(130,45,.28,'sawtooth',.17)}
function step(dt){
  roundT+=dt;if(wait>0&&(wait-=dt)<=0){wait=0;const a=sides.filter(s=>!s.lost);endRound(a.length===1?a[0].i:null,why)}
  if((windT-=dt)<0){windT=9;windTo=roundT<6?0:rand(-75,75)}wind+=(windTo-wind)*dt*.8;
  for(const s of sides){s.cool-=dt;s.stun-=dt;s.hurt-=dt;s.arm=Math.max(0,s.arm-dt*2.4);if(s.stun<=0){const [x,y]=axis(s.i);s.a=clamp(s.a-y*dt*.75,.25,1.38);s.x+=x*dt*(s.hold?50:120);s.x=s.i?clamp(s.x,W-470,W-350):clamp(s.x,350,470);if(s.hold){s.pow+=s.up*dt*.85;if(s.pow>1){s.pow=1;s.up=-1}if(s.pow<0){s.pow=0;s.up=1}if(!input(s.i).a)fire(s)}}
    for(const b of s.blocks){b.shake-=dt;if(b.gone)continue;let floor=GROUND;for(const o of s.blocks)if(o!==b&&!o.gone&&o.c===b.c&&o.y>b.y)floor=Math.min(floor,o.y-BH);if(b.y<floor-.5){b.vy+=900*dt;b.y+=b.vy*dt;b.drop+=b.vy*dt;if(b.y>=floor){b.y=floor;if(b.kind==='king'&&b.drop>BH*.8)damage(s,b,1,'fall');else if(b.drop>BH*1.6)damage(s,b,1);puff(colX(s.i,b.c),b.y,'#d9c7a0',4,80,5);tone(100,60,.1,'triangle',.13);b.vy=b.drop=0}}}s.blocks=s.blocks.filter(b=>!b.gone)}
  for(const r of rocks){r.t+=dt;r.vy+=GRAV*dt;r.vx+=wind*dt;r.x+=r.vx*dt;r.y+=r.vy*dt;r.a+=r.vx*dt*.02;if(r.k==='fire'&&Math.random()<dt*50)puff(r.x,r.y,['#ff8a2b','#ffd34d'],1,40,6);
    for(const q of gifts)if(!q.gone&&Math.hypot(q.x-r.x,q.y-r.y)<r.r+30){q.gone=true;sides[r.i].ammo=q.k;puff(q.x,q.y,['#e8527a','#fff'],16,200);pop(q.x,q.y-20,AMMO[q.k][0]);chime(74,[0,4,7],.06)}
    for(const s of sides){if(s.i===r.i||r.gone)continue;const b=s.blocks.find(b=>!r.seen?.has(b)&&Math.abs(colX(s.i,b.c)-r.x)<BW/2+r.r*.7&&r.y>b.y-BH-r.r*.7&&r.y<b.y+r.r*.5);if(b){burst(r,r.x,r.y);if(--r.hits<=0)r.gone=true;else{(r.seen??=new Set()).add(b);r.vx*=.72;r.vy*=.6}}else if(Math.hypot(s.x-r.x,GROUND-26-r.y)<30+r.r){burst(r,r.x,r.y);r.gone=true}}
    if(!r.gone&&(r.y>hillY(r.x)-4)){burst(r,r.x,r.y);r.gone=true}if(r.x<-80||r.x>W+80)r.gone=true}
  rocks=rocks.filter(r=>!r.gone);
  if((giftT-=dt)<0){giftT=rand(6,9);if(gifts.length<2)gifts.push({x:W/2+rand(-110,110),y:GROUND-60,k:pick(Object.keys(AMMO)),t:0,v:rand(34,50)})}for(const q of gifts){q.t+=dt;q.y-=q.v*dt;q.x+=(Math.sin(q.t*1.3)*22+wind*.25)*dt;if(q.y<70)q.gone=true}gifts=gifts.filter(q=>!q.gone);
}
function bot(i){
  const s=sides[i],o=sides[1-i];if(s.stun>0)return{};if(!s.plan){if(s.cool>0||(s.wait-=1/120)>0)return{};const q=gifts.find(q=>q.y<420&&q.y>130),k=king(o),t=q&&!s.ammo&&Math.random()<.5?{x:q.x,y:q.y-25}:Math.random()<.6&&k?{x:colX(1-i,k.c),y:k.y-BH*.7}:(b=>({x:colX(1-i,b.c),y:b.y-20}))(pick(o.blocks));
    // find a shot that reaches the target, then miss it by a human amount
    const a=rand(.72,1.15),d=i?-1:1,dx=Math.abs(t.x-s.x),dy=GROUND-64-t.y,c=Math.cos(a),den=2*c*c*(dx*Math.tan(a)-dy);const v=den>0?Math.sqrt(GRAV*dx*dx/den):700;s.plan={a,p:clamp((v*(1-wind*d*.00035)-330)/560+rand(-.045,.045),.03,.98)}}
  const p=s.plan,e=p.a-s.a;if(!s.hold)return Math.abs(e)>.02?{u:e>0,d:e<0}:s.cool<=0?{a:true}:{};if(s.up>0&&s.pow>=p.p){s.plan=null;s.wait=rand(.3,1.1);return{}}return{a:true};
}
// ---------- drawing ----------
function paint(){
  sky('#f9c58a','#fdeccb',GROUND);glow(W/2,250,360,'#fff4c8aa');ell(W/2,250,62,62,'#fff6d5');const r=seeded(77);
  for(const [y,c,k] of[[430,'#e7b08a',90],[490,'#cf9a86',70],[540,'#a98a86',50]]){g.fillStyle=c;g.beginPath();g.moveTo(0,H);for(let x=0;x<=W;x+=20)g.lineTo(x,y+Math.sin(x*.006+k)*k*.6+Math.sin(x*.017+k*2)*k*.25);g.lineTo(W,H);g.fill()}
  for(let i=0;i<26;i++){const x=r(0,W),y=r(560,600),s=r(12,24);poly('#7d8a5f',x-s*.5,y,x,y-s*1.9,x+s*.5,y)}
}
function ground(){
  g.fillStyle='#6f9a4a';g.beginPath();g.moveTo(0,H);for(let x=0;x<=W;x+=16)g.lineTo(x,hillY(x));g.lineTo(W,H);g.fill();line('#8fbd5f',7,...Array.from({length:81},(_,k)=>[k*16,hillY(k*16)+3]).flat());const r=seeded(5);for(let i=0;i<70;i++){const x=r(0,W),y=Math.max(hillY(x)+14,r(GROUND,H));line('#5c8440',2.5,x-5,y-6,x,y,x+5,y-7)}
  for(const s of[0,1]){const x=s?W-34-COLS*BW:34;box(x-12,GROUND,COLS*BW+24,20,5,'#9a8a78');for(let k=0;k<8;k++)box(x-8+k*37,GROUND+3,33,7,3,'#b5a592')}
}
function drawBlock(s,b){
  const c=G.crew[s.i],q=b.shake>0?Math.sin(time*80)*3:0,x=colX(s.i,b.c)-BW/2+q,y=b.y-BH;if(b.kind==='king'){
    box(x,y,BW,BH,2,'#4a3a4a');box(x,b.y-6,BW,6,1,'#8f5a2a');const m=x+BW/2,h=Math.sin(time*3)*1.5;if(!(s.hurt>0&&Math.sin(time*40)>0)){poly(c.color,m-15,b.y-6,m-9,y+20,m+9,y+20,m+15,b.y-6);box(m-15,b.y-11,30,5,2,'#fff');ell(m,y+18+h,10,10,'#ffd9b8');ell(m,y+23+h,8,6,'#fff');poly('#ffd34d',m-10,y+11+h,m-11,y+1+h,m-5,y+6+h,m,y-1+h,m+5,y+6+h,m+11,y+1+h,m+10,y+11+h);for(const e of[-1,1])ell(m+e*4,y+16+h,1.7,2.2,'#3a2418')}for(let k=0;k<3;k++)heart(m-15+k*15,y-7-BH*(s.blocks.some(o=>o!==b&&o.c===b.c&&o.y<b.y)?1:0)-8,6,k<b.hp?'#e8384f':'#0003');return}
  const stone=b.kind==='stone',a=stone?'#aab4c2':'#c98a4a',d=stone?'#7f8a9a':'#8f5a2a';box(x,y,BW,BH,3,d);box(x+1,y+1,BW-3,BH-5,3,a);if(stone){line(d,2,x+2,y+BH/2,x+BW-3,y+BH/2);line(d,2,x+BW*.35,y+2,x+BW*.35,y+BH/2);line(d,2,x+BW*.68,y+BH/2,x+BW*.68,y+BH-4);box(x+4,y+4,9,3,1,'#fff6');if(b.hp<2)line('#4a5260',2.5,x+10,y+3,x+20,y+16,x+14,y+24,x+28,y+38)}else{for(const k of[13,26])line(d,2,x+2,y+k,x+BW-3,y+k);line('#a8703a',5,x+6,y+BH-8,x+BW-8,y+6)}
}
function drawSide(s){
  const c=G.crew[s.i];for(const b of s.blocks)drawBlock(s,b);
  const tops={};for(const b of s.blocks)if(!tops[b.c]||b.y<tops[b.c].y)tops[b.c]=b;for(const k in tops){const b=tops[k],x=colX(s.i,+k),y=b.y-BH;if(b.kind==='king')continue;if(+k%2===0){for(const q of[-1,0,1])box(x+q*16-6,y-9,12,11,2,b.kind==='stone'?'#aab4c2':'#c98a4a')}if(+k===plan.k||+k===4){line('#5a3a2a',4,x,y,x,y-46);const w=Math.sin(time*4+x)*4;poly(c.color,x,y-46,x+30,y-38+w,x,y-26)}}
  const d=s.i?-1:1,y=GROUND;if(s.stun>0)for(let i=0;i<3;i++)star(s.x+Math.cos(time*6+i*2.1)*26,y-84+Math.sin(time*6+i*2.1)*7,7,'#ffd34d');
  g.save();g.translate(s.x,y);g.scale(d,1);ell(0,2,48,7,'#0002');const ang=s.hold?-2.5-s.pow*.35:-2.35+(1-Math.pow(1-s.arm,3))*1.5*(s.arm>0?1:0);line('#6b4226',9,-36,-15,34,-15);line('#6b4226',8,-4,-15,8,-52);line('#6b4226',8,22,-15,8,-52);
  at(4,-26,0,()=>{const ex=Math.cos(ang)*52,ey=Math.sin(ang)*52;line('#a8703a',8,0,0,ex,ey);ell(ex,ey-3,13,9,'#5a3a2a');if(s.cool<.35){const k=s.ammo;ell(ex,ey-10,k==='mega'?16:10,k==='mega'?16:10,k?AMMO[k][1]:'#7f8a9a');ell(ex-3,ey-14,3,3,'#fff8')}});for(const x of[-28,27]){ell(x,-10,13,13,'#5a3a2a');ell(x,-10,9,9,c.color);ell(x,-10,3,3,'#fff')}g.restore();
  // aiming line and power bar
  const px=s.x+d*8,py=GROUND-64,L=70+(s.hold?s.pow*90:0),ca=Math.cos(s.a)*d,sa=-Math.sin(s.a);if(s.stun<=0&&!demo){g.setLineDash([3,11]);line('#fff',5,px+ca*26,py+sa*26,px+ca*L,py+sa*L);g.setLineDash([]);at(px+ca*(L+10),py+sa*(L+10),Math.atan2(sa,ca),()=>poly(s.hold?hex('#ffe27a','#ff4a2a',s.pow):'#fff',-9,-10,11,0,-9,10));
    box(s.x-52,GROUND+28,104,18,9,'#3a2a2acc');if(s.hold)box(s.x-49,GROUND+31,Math.max(8,98*s.pow),12,6,hex('#7fdc7a','#ff5a3a',s.pow));if(s.last)box(s.x-50+98*s.last,GROUND+26,4,22,2,'#fff')}
}
function draw(dt){
  if(!clouds.length)for(let i=0;i<5;i++)clouds.push({x:rand(0,W),y:rand(90,230),s:rand(.6,1.2)});for(const c of clouds){c.x+=(8+wind*.5)*dt;if(c.x>W+120)c.x=-110;if(c.x<-120)c.x=W+110;g.globalAlpha=.65;for(const [a,b,r] of[[0,0,30],[-32,8,22],[32,8,24],[10,-14,22]])ell(c.x+a*c.s,c.y+b*c.s,r*c.s*1.2,r*c.s*.8,'#fff');g.globalAlpha=1}
  ground();sides.forEach(drawSide);
  for(const q of gifts){const x=q.x,y=q.y;line('#6b4226',2,x-9,y+16,x-6,y+34);line('#6b4226',2,x+9,y+16,x+6,y+34);ell(x,y-4,23,26,'#e8527a');ell(x-8,y-12,6,8,'#fff7');box(x-13,y+30,26,20,4,AMMO[q.k][1]);text(q.k==='triple'?'3':q.k==='fire'?'!':'+',x,y+41,17,'#fff',null)}
  for(const r of rocks){const c=r.k?AMMO[r.k][1]:'#7f8a9a';at(r.x,r.y,r.a,()=>{ell(0,0,r.r+2,r.r+2,'#3a2a2a');ell(0,0,r.r,r.r,c);ell(-r.r*.35,-r.r*.35,r.r*.3,r.r*.25,'#fff8');if(r.k==='fire')box(-r.r,-3,r.r*2,5,1,'#5a2a12')})}drawFx(dt);
}
function overlay(){const a=Math.abs(wind);if(a>8){box(W/2-80,14,160,40,20,'#3a2a2a99');text('Wind',W/2-34,35,20,'#fff',null);const d=Math.sign(wind),n=1+(a/26|0);for(let k=0;k<n;k++){const x=W/2+28+(k-(n-1)/2)*20*1;poly('#ffe27a',x-d*8,25,x+d*8,35,x-d*8,45)}}}
play({name:'Castle Crumble',goal:3,round,step,draw,paint,bot,press,overlay,count:2.4,go:'Fire!',
  intro:'Hit the rival king 3 times to take the castle. First to <b>3 castles</b> wins.',
  controls:k=>[`Aim: ${k.ud}`,`Roll the catapult: ${k.lr}`,`Hold, then let go: ${k.a}`],
  tips:['<b>No turns!</b> Fire as fast as you can load.','<b>Break what holds the king up.</b> He loses a heart when he falls too.','<b>The white mark</b> on your power bar shows your last shot.','<b>Shoot balloons</b> for fire barrels, triple shots and giant rocks.','<b>A hit on a catapult</b> makes its crew dizzy, so keep moving.'],
  crew:[{name:'Rose',color:'#c9364f',deep:'#8a1f33'},{name:'Royal',color:'#3a63c4',deep:'#213f85'}],
  theme:{bg:'#cf9a86',card:'#fff6e4',text:'#3a2a2a',title:'#c9364f',edge:'#3a2a2a',radius:12,font:'"Trebuchet MS",ui-rounded,system-ui,sans-serif'},
  song:{step:.16,tune:[67,0,67,72,0,72,74,76,77,0,76,74,72,0,0,0,74,0,74,71,0,67,69,71,72,0,74,76,72,0,0,0],bass:[48,48,53,48,43,43,45,48],chord:[0,4,7]}});
