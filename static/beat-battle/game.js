// Beat Battle: both players get the same notes. The melody only plays when somebody hits it.
const LANES=['l','d','u','r'],LC=['#ff5d8f','#35c9e8','#ffd23f','#5ee08a'],LW=80,HIT=606,LEAD=1.35,CXS=[250,W-250];
const SONGS=[{name:'Sunny Side Up',bpm:104,root:60,prog:[0,5,-3,-5],busy:.5,wave:'triangle'},{name:'Midnight Bus',bpm:118,root:57,prog:[0,-4,3,-2],busy:.62,wave:'square'},{name:'Turbo Toaster',bpm:132,root:62,prog:[0,-3,5,-5],busy:.72,wave:'sawtooth'}];
const TRICKS={wobble:'Wobbly lanes!',fog:'Fog!',tiny:'Tiny notes!'};
let T=0,notes=[],song,stepLen=.25,total=0,dj=[],played=0,songNo=0,ended=false,lights=[];
function begin(){songNo=0}
function round(){
  song=SONGS[songNo++%SONGS.length];stepLen=60/song.bpm/2;T=-2;played=0;ended=false;total=demo?400:24*8;notes=[];const scale=[0,2,4,7,9,12,14,16];let deg=3,lane=1,last=-9;
  // phrases of two bars, repeated with small changes so they can be learned
  let phrase=[];for(let bar=0;bar<total/8-1;bar++){const lvl=song.busy*(bar<4?.55:bar<14?.85:1.1);if(bar%4<2||!phrase[bar%2]){phrase[bar%2]=[];for(let s=0;s<8;s++)if(Math.random()<lvl*(s%2?.55:s%4?.9:1.25))phrase[bar%2].push(s)}
    for(const s of phrase[bar%2]){const n=bar*8+s;if(n-last<2&&song.bpm>125&&Math.random()<.35)continue;const go=pick([-2,-1,-1,0,1,1,2]);deg=clamp(deg+go,0,7);lane=clamp(lane+Math.sign(go)*(Math.random()<.3?2:1),0,3);if(go===0&&Math.random()<.5)lane=Math.random()*4|0;
      const midi=song.root+12+scale[deg]+song.prog[bar%4]*(deg%2?0:0);notes.push(note(n,lane,midi));if(bar>=10&&s===0&&Math.random()<.5)notes.push(note(n,(lane+2)%4,midi+(4)));last=n}}
  dj=[0,1].map(i=>({i,pts:0,combo:0,best:0,power:0,trick:'',trickT:0,judge:'',jt:0,jc:'#fff',press:[0,0,0,0],pose:-1,poseT:0,hits:0,perfect:0}));
}
function note(n,lane,midi){const r=()=>Math.random()<.085?1e9:n*stepLen+(Math.random()+Math.random()+Math.random()-1.5)*.075;return{t:n*stepLen,lane,midi,got:[0,0],bt:[r(),r()],fx:[0,0]}}
function press(i,k){
  const d=dj[i];if(k==='a'){if(d.power>=1){d.power=0;const o=dj[1-i];o.trick=pick(Object.keys(TRICKS));o.trickT=6;chime(72,[0,3,6,9,12],.05);pop(CXS[1-i],250,TRICKS[o.trick],'#fff',38);jolt(.3)}return}
  const lane=LANES.indexOf(k);if(lane<0||ended)return;d.press[lane]=1;d.pose=lane;d.poseT=.3;let n=null,best=.15;for(const q of notes)if(q.lane===lane&&!q.got[i]&&Math.abs(q.t-T)<best){best=Math.abs(q.t-T);n=q}
  const x=CXS[i]+(lane-1.5)*LW;if(!n){if(T>0){d.combo=0;d.pts=Math.max(0,d.pts-20);d.judge='Too eager';d.jc='#9a90c8';d.jt=.5}tone(150,110,.06,'square',.05);return}
  const q=best<.05?0:best<.095?1:2;n.got[i]=1;n.fx[i]=.3;d.combo++;d.best=Math.max(d.best,d.combo);d.hits++;if(!q)d.perfect++;d.pts+=[100,65,35][q]*mult(d);d.power=Math.min(1,d.power+[.034,.022,.012][q]);if(d.power>=1&&!d.full){d.full=true;chime(84,[0,7],.05,.1)}if(d.power<1)d.full=false;d.judge=['Perfect!','Good','Okay'][q];d.jc=['#ffe66b','#7ff0b0','#a8c8ff'][q];d.jt=.5;
  const f=hz(n.midi);tone(f,f,.26,song.wave,song.wave==='triangle'?.15:.055);tone(f*2,f*2,.12,'sine',.05);puff(x,HIT,[LC[lane],'#fff'],q?6:13,q?140:230,5)
}
const mult=d=>1+Math.min(3,d.combo/12|0);
function band(n,at){ // drums, bass and chords for step n
  const bar=n/8|0,s=n%8,r=song.root-24+song.prog[bar%4],full=bar>=2&&!(bar%8===7);if(s%4===0||s===3&&bar%2)tone(140,42,.16,'sine',.32,at);if(full&&s%4===2)hiss(1900,.13,.17,at);hiss(8000,s%2?.03:.05,s%2?.05:.03,at,'highpass');
  if(s%2===0||s===7)tone(hz(r+(s===6?7:0)),hz(r+(s===6?7:0)),.2,'triangle',.17,at);if(full&&(s===2||s===5||s===6))for(const c of[24,28,31])tone(hz(r+c),hz(r+c),.1,'square',.013,at);
}
function step(dt){
  if(state==='end')return;T+=dt;while(played<total&&played*stepLen<T+.12){band(played,Math.max(0,played*stepLen-T));if(played%2===0)lights.push({t:1,n:played});played++}
  for(const d of dj){d.trickT-=dt;d.jt-=dt;d.poseT-=dt;for(let k=0;k<4;k++)d.press[k]=Math.max(0,d.press[k]-dt*6)}
  for(const n of notes)for(const i of[0,1]){if(n.fx[i]>0)n.fx[i]-=dt;if(!n.got[i]&&T-n.t>.15){n.got[i]=-1;const d=dj[i];if(d.combo>7)tone(220,120,.16,'sawtooth',.05);d.combo=0;d.judge='Miss';d.jc='#ff6a7a';d.jt=.45}}
  for(const l of lights)l.t-=dt*2.2;lights=lights.filter(l=>l.t>0);
  if(!ended&&T>total*stepLen+.6){ended=true;const [a,b]=dj;endRound(a.pts===b.pts?null:a.pts>b.pts?0:1,`${Math.max(a.pts,b.pts)} to ${Math.min(a.pts,b.pts)} points`)}
}
function bot(i){const k={};for(const n of notes)if(!n.got[i]&&T>=n.bt[i]&&Math.abs(T-n.t)<.14)k[LANES[n.lane]]=1;if(dj[i].power>=1&&Math.random()<.01)k.a=1;return k}
// ---------- drawing ----------
function paint(){
  sky('#1a1040','#4a1d6a');const r=seeded(3);for(let i=0;i<9;i++){const x=70+i*142;box(x,0,10,46,0,'#120a2e')}box(0,0,W,12,0,'#120a2e');
  poly('#2b1450',0,H,0,560,W,560,W,H);for(let i=-9;i<=9;i++)line('#6a2f96',2,W/2+i*60,560,W/2+i*170,H);for(const y of[560,580,612,660])line('#6a2f96',2,0,y,W,y);
  for(const s of[-1,1]){const x=W/2+s*146;box(x-28,410,56,150,8,'#120a2e');for(const y of[445,515]){ell(x,y,23,23,'#2b1b55');ell(x,y,15,15,'#47307e');ell(x,y,6,6,'#8a6fd0')}}box(W/2-92,486,184,76,10,'#120a2e');box(W/2-84,494,168,10,4,'#47307e');
}
function arrow(x,y,lane,s,c,edge){at(x,y,[Math.PI,Math.PI/2,-Math.PI/2,0][lane],()=>{const p=[26,0,2,-25,2,-11,-24,-11,-24,11,2,11,2,25];if(edge)line(edge,9,...p,26,0,2,-25);poly(c,...p)},s)}
function lane(i){
  const d=dj[i],x0=CXS[i]-LW*2,tr=d.trickT>0?d.trick:'';box(x0-10,70,LW*4+20,H-60,16,'#0d0726d8');
  for(let k=0;k<4;k++){const x=x0+k*LW;if(d.press[k]>0){const q=g.createLinearGradient(0,HIT,0,200);q.addColorStop(0,LC[k]+'88');q.addColorStop(1,LC[k]+'00');g.globalAlpha=d.press[k];g.fillStyle=q;g.fillRect(x+3,200,LW-6,HIT-200);g.globalAlpha=1}line('#ffffff14',2,x,80,x,H)}
  for(let b=Math.ceil(T/stepLen/4);b*4*stepLen<T+LEAD;b++){const y=HIT-(b*4*stepLen-T)/LEAD*(HIT-80);line('#ffffff18',2,x0,y,x0+LW*4,y)}
  const beat=1-((T/stepLen/2)%1+1)%1;for(let k=0;k<4;k++){const x=x0+(k+.5)*LW;arrow(x,HIT,k,1+d.press[k]*.12+beat*.05,'#1c1040',d.press[k]>0?LC[k]:'#b9a8e8')}
  if(d.jt>0)text(d.judge,CXS[i],430-(.5-d.jt)*40,d.judge==='Perfect!'?42:34,d.jc);if(d.combo>3){text(String(d.combo),CXS[i],328,64+Math.max(0,d.jt)*16,'#fff');text('in a row'+(mult(d)>1?`, x${mult(d)}`:''),CXS[i],374,20,'#ffe66b')}
  for(const n of notes){if(n.fx[i]>0){const x=x0+(n.lane+.5)*LW;g.globalAlpha=n.fx[i]/.3;ring(x,HIT,30+(.3-n.fx[i])*130,LC[n.lane],6);g.globalAlpha=1}if(n.got[i]>0||n.t-T>LEAD||n.t-T<-.4)continue;const q=(n.t-T)/LEAD,y=HIT-q*(HIT-80);let x=x0+(n.lane+.5)*LW;if(tr==='wobble')x+=Math.sin(T*5+q*7)*26*clamp(q*3,0,1);if(n.got[i]<0)g.globalAlpha=.3;if(tr==='fog')g.globalAlpha*=q>.62?1:q<.2?1:.06;arrow(x,y,n.lane,tr==='tiny'?.5:1,LC[n.lane],'#fff');g.globalAlpha=1}
  box(CXS[i]-150,666,300,22,11,'#120a2e');if(d.power>.03)box(CXS[i]-146,670,Math.max(14,292*d.power),14,7,d.power>=1?(Math.sin(time*14)>0?'#ff5d8f':'#c22f86'):G.crew[i].color);text(d.power>=1?`Trick ready: ${i?'Enter':'Space'}`:'Trick',CXS[i],678,16,'#fff','#120a2e');if(tr)text(TRICKS[tr],CXS[i],92,22,'#ffe66b');
}
function dancer(i){
  const d=dj[i],c=G.crew[i],x=W/2+(i?66:-66),b=Math.abs(Math.sin(T/stepLen*Math.PI/2)),y=560-b*9,p=d.poseT>0?d.pose:-1,lean=p===0?-.22:p===3?.22:Math.sin(T/stepLen*Math.PI/2)*.07,duck=p===1?14:0,up=p===2?16:0;ell(x,562,34,8,'#0006');
  at(x,y-up,lean,()=>{for(const s of[-1,1]){line(c.deep,11,s*9,-38+duck,s*16,-4+b*9+up*.6);ell(s*18,-2+b*9+up*.6,10,6,'#fff')}const ar=p===2?-1.2:p===1?.6:Math.sin(T/stepLen*Math.PI/2)*.6;
    for(const s of[-1,1]){const e=p===0&&s<0||p===3&&s>0?-.5:ar;line(c.deep,9,s*20,-72+duck,s*42,-72+duck+e*30);ell(s*44,-72+duck+e*32,7,7,'#fff')}
    if(i){ell(0,-62+duck,23,29,c.color);ell(0,-56+duck,14,19,'#fff3e0');line(c.deep,7,-16,-44+duck,-34,-36+duck,-38,-56+duck+b*8);for(const s of[-1,1])poly(c.color,s*8,-116+duck,s*26,-112+duck,s*24,-138+duck);ell(0,-103+duck,28,24,c.color);for(const s of[-1,1]){if(d.jt>0&&d.judge==='Perfect!')ring(s*11,-103+duck,5,'#2b1440',3,Math.PI,TAU);else{ell(s*11,-106+duck,5,6.5,'#fff');ell(s*11,-105+duck,2.8,4.5,'#2b1440')}line('#2b1440',1.6,s*15,-96+duck,s*30,-98+duck)}ell(0,-97+duck,3.4,2.6,'#ff7a9a');line('#2b1440',2,-5,-92+duck,0,-94+duck,5,-92+duck)}
    else{box(-23,-90+duck,46,54,9,c.color);box(-14,-80+duck,28,18,4,'#120a2e');for(let k=0;k<4;k++){const h=3+Math.abs(Math.sin(time*9+k*1.7))*11;box(-11+k*6,-64+duck-h,4,h,1,LC[k])}box(-27,-130+duck,54,38,11,c.color);box(-21,-124+duck,42,25,7,'#120a2e');line('#fff',3,0,-130+duck,0,-142+duck);ell(0,-144+duck,5,5,b>.5?'#ffd23f':'#ff5d8f');for(const s of[-1,1]){if(d.jt>0&&d.judge==='Miss'){line('#ff6a7a',3,s*10-4,-116+duck,s*10+4,-108+duck);line('#ff6a7a',3,s*10+4,-116+duck,s*10-4,-108+duck)}else box(s*10-4,-118+duck,8,11,3,'#6ff0ff')}}
    ring(0,(i?-106:-112)+duck,i?31:33,'#fff',5,Math.PI,TAU);for(const s of[-1,1])box(s*(i?30:31)-6,-114+duck,12,20,5,'#fff')},.95);
}
function draw(dt){
  for(const l of lights){const k=l.n/2%4,x=120+(l.n/2*3%8)*148;g.globalAlpha=l.t*.24;poly(LC[k],x,10,x-110,560,x+110,560);g.globalAlpha=1}
  g.fillStyle='#0d0726';for(let i=0;i<9;i++){const x=W/2-170+i*42,h=Math.abs(Math.sin(T/stepLen*Math.PI/2+i*.9))*12;ell(x,690-h,19,19,'#0d0726');box(x-20,702-h,40,60,16,'#0d0726');if(i%2)line('#0d0726',9,x+12,706-h,x+18,664-h*1.6)}
  dancer(0);dancer(1);lane(0);lane(1);drawFx(dt);
}
function overlay(){
  const [a,b]=dj,x=W/2,sh=clamp((a.pts-b.pts)/2600,-1,1);text(song.name,x,96,30,'#fff');text(`Song ${score[0]+score[1]+1}`,x,64,19,'#ffe66b');box(x-150,126,300,10,5,'#120a2e');const q=clamp(T/(total*stepLen),0,1);if(q>.03)box(x-150,126,300*q,10,5,'#ffe66b');
  text(String(a.pts),x-14,182,38,'#fff',a.pts>=b.pts?G.crew[0].deep:'#120a2e','right');text(String(b.pts),x+14,182,38,'#fff',b.pts>=a.pts?G.crew[1].deep:'#120a2e','left');box(x-150,214,300,24,12,G.crew[1].color);box(x-150,214,Math.max(24,150+sh*126),24,12,G.crew[0].color);star(x-150+150+sh*126,226,20,'#fff');star(x+sh*126,226,14,'#ffd23f');
}
play({name:'Beat Battle',goal:2,begin,round,step,draw,paint,bot,press,overlay,count:2.4,go:'Dance!',
  intro:'Hit the notes as they reach the bottom arrows. Most points wins the song. <b>Win 2 songs</b> to win the battle.',
  controls:k=>[`Hit notes: ${k.move}`,`Throw a trick: ${k.a}`],
  tips:['<b>You both get the same notes,</b> and you play the melody yourselves.','<b>Keep a streak going.</b> Every 12 hits in a row raise your points, up to four times as many.','<b>Fill your trick bar,</b> then make the other lane wobble, shrink or fog up.','<b>Do not mash.</b> Pressing with no note there ends your streak.'],
  crew:[{name:'Bleep',color:'#2f8fe0',deep:'#1a4f96',dark:'#1a5fae'},{name:'Mittens',color:'#f0803a',deep:'#9c3f12',dark:'#b04a14'}],
  theme:{bg:'#1a1040',card:'#fff8ff',text:'#2b1450',title:'#c22f86',edge:'#1a1040'}});
