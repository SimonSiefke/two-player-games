// Shared kit for the two-player canvas games: screen, menu, keys, sound, rounds, particles and demo bots.
// A game calls play({...}) with: name, intro, tips, crew, theme, goal, song, and the functions
// round() sets up a round, step(dt) simulates, draw(dt) paints, bot(i) returns {l,r,u,d,a} for the demo.
// Optional: paint() still backdrop, press(i,k) key-down events, begin() new match, overlay(dt) above the HUD.
const W=1280,H=720,TAU=Math.PI*2;
const rand=(a,b)=>a+Math.random()*(b-a),clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),pick=a=>a[Math.random()*a.length|0],mix=(a,b,t)=>a+(b-a)*t,turnTo=a=>Math.atan2(Math.sin(a),Math.cos(a));
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const hex=(a,b,t)=>'#'+[1,3,5].map(i=>Math.round(mix(parseInt(a.substr(i,2),16),parseInt(b.substr(i,2),16),clamp(t,0,1))).toString(16).padStart(2,'0')).join('');
const seeded=s=>(a=0,b=1)=>{s=(s*16807)%2147483647;return a+s/2147483647*(b-a)};
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const KEYS=[{u:['KeyW'],d:['KeyS'],l:['KeyA'],r:['KeyD'],a:['Space','ShiftLeft']},{u:['ArrowUp'],d:['ArrowDown'],l:['ArrowLeft'],r:['ArrowRight'],a:['Enter','ShiftRight','NumpadEnter']}];
let G,g,cv,menu,backdrop,state='menu',demo=true,time=0,score=[0,0],count=0,endT=0,endText='',endWin=null,readyAt=0,shake=0,slowT=0,bits=[],pops=[],FONT='system-ui';
const held=new Set(),botKeys=[{},{}];
const $=s=>document.querySelector(s);

// ---------- input ----------
const auto=()=>demo||window.autoplay;
function input(i){if(auto())return botKeys[i];const o={};for(const k in KEYS[i])o[k]=KEYS[i][k].some(c=>held.has(c));return o}
const axis=i=>{const k=input(i);return[(k.r?1:0)-(k.l?1:0),(k.d?1:0)-(k.u?1:0)]};
function runBots(){for(const i of[0,1]){const was=botKeys[i],now=G.bot(i)||{};botKeys[i]=now;for(const k in now)if(now[k]&&!was[k])G.press?.(i,k)}}

// ---------- drawing ----------
function ell(x,y,rx,ry,c,rot=0){g.fillStyle=c;g.beginPath();g.ellipse(x,y,Math.max(0,rx),Math.max(0,ry??rx),rot,0,TAU);g.fill()}
function box(x,y,w,h,r,c){g.fillStyle=c;g.beginPath();g.roundRect(x,y,w,h,r);g.fill()}
function poly(c,...p){g.fillStyle=c;g.beginPath();for(let i=0;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);g.closePath();g.fill()}
function line(c,w,...p){g.strokeStyle=c;g.lineWidth=w;g.lineCap=g.lineJoin='round';g.beginPath();for(let i=0;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);g.stroke()}
function ring(x,y,r,c,w=3,a=0,b=TAU){g.strokeStyle=c;g.lineWidth=w;g.lineCap='round';g.beginPath();g.arc(x,y,Math.max(0,r),a,b);g.stroke()}
function star(x,y,r,c,a=0,n=5,k=.48){g.fillStyle=c;g.beginPath();for(let i=0;i<n*2;i++){const t=a+i*Math.PI/n-Math.PI/2,q=i%2?r*k:r;g.lineTo(x+Math.cos(t)*q,y+Math.sin(t)*q)}g.closePath();g.fill()}
function heart(x,y,s,c){g.fillStyle=c;g.beginPath();g.moveTo(x,y+s*.9);g.bezierCurveTo(x-s*1.5,y-s*.1,x-s*.8,y-s*1.1,x,y-s*.35);g.bezierCurveTo(x+s*.8,y-s*1.1,x+s*1.5,y-s*.1,x,y+s*.9);g.fill()}
function text(s,x,y,size,c='#fff',edge=G.theme.edge,al='center'){g.font=`${G.theme.weight||900} ${size}px ${FONT}`;g.textAlign=al;g.textBaseline='middle';g.lineJoin='round';if(edge){g.lineWidth=size*.2;g.strokeStyle=edge;g.strokeText(s,x,y)}g.fillStyle=c;g.fillText(s,x,y)}
function at(x,y,rot,f,sx=1,sy=sx){g.save();g.translate(x,y);g.rotate(rot);g.scale(sx,sy);f();g.restore()}
function glow(x,y,r,c,a=1){const q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,c);q.addColorStop(1,c.slice(0,7)+'00');g.globalAlpha*=a;g.fillStyle=q;g.fillRect(x-r,y-r,r*2,r*2);g.globalAlpha/=a||1}
function sky(c0,c1,y=H){const q=g.createLinearGradient(0,0,0,y);q.addColorStop(0,c0);q.addColorStop(1,c1);g.fillStyle=q;g.fillRect(0,0,W,y)}
function puff(x,y,c,n,v=140,r=5,o={}){for(let i=0;i<n;i++){const a=rand(0,TAU),q=rand(.15,1)*v;bits.push({x,y,vx:Math.cos(a)*q,vy:Math.sin(a)*q-(o.up||0),life:rand(.4,1)*(o.life||.8),c:Array.isArray(c)?pick(c):c,r:rand(.4,1)*r,g:o.g||0})}if(bits.length>700)bits.splice(0,bits.length-700)}
function pop(x,y,s,c='#fff',size=28){pops.push({x,y,s,c,size,t:0})}
function drawFx(dt){for(const b of bits){b.life-=dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.vy+=b.g*dt;if(b.life>0){g.globalAlpha=Math.min(1,b.life*2.5);ell(b.x,b.y,b.r,b.r,b.c)}}g.globalAlpha=1;bits=bits.filter(b=>b.life>0);for(const p of pops){p.t+=dt;g.globalAlpha=clamp((1.2-p.t)*3,0,1);text(p.s,p.x,p.y-p.t*38,p.size*Math.min(1,.5+p.t*6),p.c)}g.globalAlpha=1;pops=pops.filter(p=>p.t<1.2)}
const jolt=n=>shake=Math.max(shake,n);
function repaint(){if(!G.paint)return;backdrop=document.createElement('canvas');backdrop.width=cv.width;backdrop.height=cv.height;const s=g;g=backdrop.getContext('2d');g.scale(cv.width/W,cv.height/H);G.paint();g=s}
function resize(){const s=Math.min(innerWidth/W,innerHeight/H),d=Math.min(devicePixelRatio||1,2);cv.style.width=W*s+'px';cv.style.height=H*s+'px';cv.width=Math.max(1,Math.round(W*s*d));cv.height=Math.max(1,Math.round(H*s*d));g.setTransform(cv.width/W,0,0,cv.height/H,0,0);repaint()}

// ---------- sound ----------
let ac,out,noise,mute=false,beat=0,nextBeat=0;
const silent=()=>!ac||mute||demo;
function initSound(){if(ac){ac.resume();return}const A=window.AudioContext||window.webkitAudioContext;if(!A)return;ac=new A();out=ac.createDynamicsCompressor();out.connect(ac.destination);noise=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}
function tone(f0,f1,dur,type='triangle',vol=.15,at=0){if(silent())return;const t=ac.currentTime+at,o=ac.createOscillator(),v=ac.createGain();o.type=type;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f1,t+dur);v.gain.setValueAtTime(.0001,t);v.gain.linearRampToValueAtTime(vol,t+.007);v.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(v).connect(out);o.start(t);o.stop(t+dur+.02)}
function hiss(freq,dur,vol=.2,at=0,type='bandpass',to=freq){if(silent())return;const t=ac.currentTime+at,s=ac.createBufferSource(),f=ac.createBiquadFilter(),v=ac.createGain();s.buffer=noise;f.type=type;f.frequency.setValueAtTime(freq,t);f.frequency.exponentialRampToValueAtTime(to,t+dur);v.gain.setValueAtTime(vol,t);v.gain.exponentialRampToValueAtTime(.0001,t+dur);s.connect(f).connect(v).connect(out);s.start(t,rand(0,.3));s.stop(t+dur+.02)}
const hz=m=>440*2**((m-69)/12);
const chime=(root,steps,gap=.08,vol=.16)=>steps.forEach((k,i)=>tone(hz(root+k),hz(root+k),.24,'triangle',vol,i*gap));
// song: {step, tune:[midi or 0], bass:[one note per 4 steps], chord:[intervals], lead, hat}
function music(){const s=G.song;if(!ac||!s)return;const now=ac.currentTime;if(nextBeat<now)nextBeat=now+.05;while(nextBeat<now+.12){if(state==='play'&&!demo){const n=s.tune.length,i=beat%n,t=nextBeat-now,b=s.bass[(i>>2)%s.bass.length];if(i%4===0)tone(hz(b),hz(b),.26,'triangle',.13,t);if(i%4===2){tone(hz(b+7),hz(b+7),.18,'triangle',.08,t);for(const c of s.chord||[])tone(hz(b+12+c),hz(b+12+c),.07,'square',.011,t)}if(s.hat&&i%2)hiss(7500,.03,.045,t,'highpass');if(s.tune[i]&&(beat/n|0)%4!==3)tone(hz(s.tune[i]),hz(s.tune[i]),.2,s.lead||'triangle',s.vol||.05,t);beat++}nextBeat+=s.step*(G.tempo?.()||1)}}

// ---------- rounds and menu ----------
function start(){initSound();demo=false;score=[0,0];endWin=null;beat=0;menu.hidden=true;$('#go').blur();held.clear();G.begin?.();nextRound()}
function nextRound(){bits=[];pops=[];botKeys[0]={};botKeys[1]={};shake=slowT=0;G.round();if(G.repaintRounds)repaint();state=demo?state:'count';count=G.count??3}
// winner is 0, 1 or null for a draw
function endRound(winner,why=''){
  if(demo){demoEnd=1.2;return}if(state!=='play')return;state='end';endWin=winner;endText=why;endT=2.1;slowT=.5;if(winner!==null)score[winner]++;
  const last=winner!==null&&score[winner]>=G.goal;if(last)endT=2.9;chime(last?60:67,last?[0,4,7,12,7,12,16]:winner===null?[0,-2]:[0,4,7,12],last?.11:.08);
}
let demoEnd=0;
function afterRound(){if(endWin!==null&&score[endWin]>=G.goal){const c=G.crew[endWin];finish(c.name+' wins!',`${G.crew[0].name} <b>${score[0]} : ${score[1]}</b> ${G.crew[1].name}`+(G.summary?'<br>'+G.summary():''),c.dark||c.color)}else nextRound()}
function finish(title,msg,color){state='over';readyAt=performance.now()+800;$('#title').textContent=title;if(color)$('#title').style.color=color;$('#msg').innerHTML=msg;$('#go').textContent='Play again (Space)';menu.hidden=false;menu.scrollTop=0;demo=true;nextRound()}
function pause(){if(state==='pause')state=pause.was;else if(['play','count','end'].includes(state)&&!demo){pause.was=state;state='pause';held.clear()}}

function hud(){
  if(G.hud===false)return;
  for(const i of[0,1]){const c=G.crew[i],x=i?W-165:165;box(x-145,10,290,48,24,c.color);g.strokeStyle=G.theme.rim||'#fff';g.lineWidth=3;g.beginPath();g.roundRect(x-145,10,290,48,24);g.stroke();
    text(c.name,x+(i?62:-62),35,22,c.ink||'#fff',null);for(let k=0;k<G.goal;k++){const px=x+(i?-1:1)*(122-k*Math.min(24,120/G.goal));ell(px,34,8,8,'#0005');if(k<score[i])ell(px,34,6.5,6.5,c.ink||'#fff')}}
}
function render(dt){
  g.save();shake=Math.max(0,shake-dt*2.2);if(shake&&!calm)g.translate(rand(-8,8)*shake,rand(-8,8)*shake);if(backdrop)g.drawImage(backdrop,0,0,W,H);G.draw(dt);g.restore();
  if(demo)return;hud();G.overlay?.(dt);
  if(state==='count')text(count>.45?String(Math.ceil(count)):G.go||'Go!',W/2,H/2,count>.45?150:120,G.theme.pop||'#ffe27a');
  if(state==='end'){const c=endWin===null?null:G.crew[endWin],last=c&&score[endWin]>=G.goal;text(c?c.name+(last?' wins!':' scores!'):'Draw!',W/2,H/2-20,last?104:70,'#fff',c?.dark||c?.color||G.theme.edge);if(endText)text(endText,W/2,H/2+52,32,G.theme.pop||'#ffe27a');if(last&&Math.random()<dt*40)puff(rand(80,W-80),rand(60,360),['#ffe27a','#fff',c.color],8,170,7,{g:300,life:1.3})}
  if(state==='pause'){g.fillStyle='#000a';g.fillRect(0,0,W,H);text('Paused',W/2,H/2-20,84);text('Press P to continue',W/2,H/2+50,30)}
}
let last=performance.now(),acc=0;
function simulate(dt){time+=dt;if(auto())runBots();G.step(dt)}
function frame(now){
  requestAnimationFrame(frame);const real=Math.min(.05,(now-last)/1000);last=now;let dt=real;if(slowT>0){slowT-=real;dt*=.35}
  if(state==='count'){const w=Math.ceil(count);count-=real*1.35;time+=real;if(count<=0){state='play';G.onGo?.();tone(880,880,.3,'triangle',.16)}else if(Math.ceil(count)!==w)tone(440,440,.12,'triangle',.15)}
  if(state==='end'&&(endT-=real)<=0)afterRound();
  if(demo&&demoEnd>0&&(demoEnd-=real)<=0)nextRound();
  if(state==='play'||state==='end'||demo){acc+=dt;while(acc>=1/120){simulate(1/120);acc-=1/120}}
  music();render(state==='pause'?0:dt);
}
function play(game){
  G=game;FONT=G.theme.font||'ui-rounded,"Arial Rounded MT Bold","Trebuchet MS",system-ui,sans-serif';const t=G.theme,[a,b]=G.crew;
  const css=document.createElement('style');css.textContent=`*{box-sizing:border-box;margin:0;padding:0}
html,body{height:100%;overflow:hidden;background:${t.bg};color:${t.text};font-family:${FONT};user-select:none;-webkit-user-select:none}
canvas{display:block;position:absolute;left:50%;top:50%;transform:translate(-50%,-50%)}
#menu{position:fixed;inset:0;display:flex;padding:12px;background:${t.bg}88;overflow:auto}#menu[hidden]{display:none}
.card{margin:auto;max-width:600px;width:100%;text-align:center;background:${t.card};border-radius:${t.radius??24}px;padding:24px 28px;box-shadow:0 9px 0 ${t.shadow||t.text};${t.extra||''}}
h1{font-size:clamp(36px,8vw,64px);line-height:1.05;font-weight:${t.weight||900};color:${t.title}}p{line-height:1.45;font-size:16px;margin:9px 0}
.keys{display:flex;gap:12px;margin:14px 0}.keys div{flex:1;padding:10px;border-radius:${Math.min(14,t.radius??14)}px;font-size:14px;line-height:1.55}.keys b{display:block;font-size:20px}
ul{list-style:none;text-align:left;font-size:15px;line-height:1.4;margin:10px auto;max-width:490px}li{margin:6px 0}
#go{font:inherit;font-weight:bold;font-size:21px;border:0;border-radius:99px;padding:12px 42px;background:${t.title};color:${t.card};cursor:pointer;margin-top:8px}#go:focus-visible{outline:3px solid ${t.text};outline-offset:3px}`;document.head.append(css);
  const side=(c,i)=>`<div style="background:${c.color};color:${c.ink||'#fff'}"><b>${c.name}</b>${G.controls(i?{move:'arrow keys',lr:'← and →',ud:'↑ and ↓',u:'↑',d:'↓',l:'←',r:'→',a:'Enter'}:{move:'W A S D',lr:'A and D',ud:'W and S',u:'W',d:'S',l:'A',r:'D',a:'Space'}).join('<br>')}</div>`;
  document.body.innerHTML=`<canvas id="c"></canvas><div id="menu"><div class="card"><h1 id="title">${G.name}</h1><p id="msg">${G.intro}</p><div class="keys">${side(a,0)}${side(b,1)}</div><ul>${G.tips.map(x=>`<li>${x}</li>`).join('')}</ul><button id="go">Play (Space)</button><p><small>P pauses, M mutes.${G.usesAction===false?'':' Left and Right Shift work like Space and Enter.'} Needs a physical keyboard.</small></p></div></div>`;
  cv=$('#c');g=cv.getContext('2d');menu=$('#menu');
  const used=new Set(KEYS.flatMap(k=>Object.values(k).flat()));
  addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||e.altKey)return;if(used.has(e.code))e.preventDefault();if(e.repeat)return;if(e.code==='KeyM'){mute=!mute;return}
    if(!menu.hidden){if((e.code==='Space'||e.code==='Enter')&&performance.now()>readyAt)start();return}if(e.code==='KeyP'||e.code==='Escape'){pause();return}if(state==='pause')return;held.add(e.code);
    if(state==='play'&&!window.autoplay)KEYS.forEach((m,i)=>{for(const k in m)if(m[k].includes(e.code))G.press?.(i,k)})});
  addEventListener('keyup',e=>held.delete(e.code));addEventListener('blur',()=>{held.clear();if(state!=='pause')pause()});addEventListener('pointerdown',()=>{if(state==='pause')pause()});
  $('#go').addEventListener('click',start);addEventListener('resize',resize);G.begin?.();G.round();resize();requestAnimationFrame(frame);
}
