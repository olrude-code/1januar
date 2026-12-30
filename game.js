(()=>{
const canvas=document.getElementById('game'),ctx=canvas.getContext('2d');
const overlay=document.getElementById('overlay'),headline=document.getElementById('headline'),message=document.getElementById('message');
const startBtn=document.getElementById('start'),muteBtn=document.getElementById('mute'),status=document.getElementById('status');
const W=960,H=540,ground=435;
let running=false,won=false,dead=false,muted=true,audio=null,beatTimer=null;
let t=0,last=0,world=0,score=0,speed=5.1,spawn=0,obstacles=[],particles=[];
const player={x:150,y:ground-76,w:42,h:76,vy:0,onGround:true,frame:0};
const types=[
 {name:'Бутылка',w:28,h:48,c:'#65a98b',kind:'bottle'},
 {name:'Пакет чипсов',w:42,h:35,c:'#e4a344',kind:'chips'},
 {name:'Стопка стаканов',w:35,h:44,c:'#d7dce0',kind:'cups'},
 {name:'Подарочная коробка',w:48,h:42,c:'#c95758',kind:'gift'},
 {name:'Тапок',w:48,h:23,c:'#8e75a6',kind:'slipper'},
 {name:'Мешок мусора',w:47,h:49,c:'#586b75',kind:'bag'},
 {name:'Пицца',w:43,h:22,c:'#d9a64f',kind:'pizza'},
 {name:'Гирлянда',w:54,h:29,c:'#e4c15e',kind:'lights'}
];
function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),w,h)}
function pixelText(txt,x,y,size,color,align='left'){ctx.font=`bold ${size}px monospace`;ctx.textAlign=align;ctx.fillStyle=color;ctx.fillText(txt,x,y)}
function drawBackground(){
 const g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,'#1c2b43');g.addColorStop(.62,'#43536b');g.addColorStop(1,'#d39b72');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
 // pale winter dawn
 rect(690,72,170,170,'#f3c98d');rect(708,90,134,134,'#f6d9a7');
 // distant apartment blocks
 for(let i=0;i<8;i++){let x=i*145-(world*.18%145),h=125+(i*37%85);rect(x,ground-h,112,h,'#26344a');for(let yy=ground-h+15;yy<ground-12;yy+=24)for(let xx=x+13;xx<x+100;xx+=25)rect(xx,yy,9,12,((xx+yy+i)%3)?'#e0b779':'#64768b')}
 // snow
 for(let i=0;i<65;i++){let x=(i*173-world*.38)%W;if(x<0)x+=W;let y=(i*71+t*.18)%ground;rect(x,y,2,2,'#dce7e9')}
 // apartment / street silhouettes
 rect(0,330,W,105,'#263345');rect(0,356,W,79,'#344357');
 for(let i=0;i<7;i++){let x=i*160-(world*.55%160);rect(x,312,80,123,'#1d293b');rect(x+13,328,18,28,'#d5a96c');rect(x+47,328,18,28,'#d5a96c')}
 // ground layers
 rect(0,ground,W,H-ground,'#2b3544');rect(0,ground,W,8,'#e2d7c2');rect(0,ground+8,W,5,'#8e8d8a');
 for(let x=-(world%64);x<W;x+=64){rect(x,ground+22,36,3,'#465263');rect(x+20,ground+55,28,2,'#3b4656')}
 // distant tree on right
 let tx=820-(world*.22%1120);rect(tx,258,8,145,'#6b4938');for(let k=0;k<5;k++){let yy=215+k*35;rect(tx-38+k*4,yy,84-k*8,35,'#315d50');rect(tx-27+k*4,yy+8,62-k*8,18,'#39715c')}
}
function drawPlayer(){
 const x=player.x,y=player.y,run=Math.floor(player.frame)%4,leg=player.onGround?[0,5,0,-5][run]:-2;
 // shadow
 ctx.fillStyle='#11182766';ctx.beginPath();ctx.ellipse(x+22,ground+5,28,7,0,0,Math.PI*2);ctx.fill();
 // legs and shoes
 rect(x+10,y+51,12,19,'#31455b');rect(x+25,y+50+leg,11,20,'#31455b');rect(x+6,y+67,20,8,'#e7e1d4');rect(x+24,y+67+leg,21,8,'#e7e1d4');
 // jacket
 rect(x+8,y+27,30,31,'#b84f4e');rect(x+5,y+31,8,24,'#d16b5c');rect(x+32,y+31,9,21,'#d16b5c');
 // scarf
 rect(x+9,y+26,31,7,'#e7b65f');rect(x+32,y+31,7,15,'#e7b65f');
 // head, hair, face
 rect(x+10,y+4,27,25,'#dba77d');rect(x+7,y+2,31,10,'#4b302d');rect(x+7,y+8,8,12,'#4b302d');rect(x+31,y+10,7,8,'#4b302d');
 rect(x+28,y+15,3,3,'#26303b');rect(x+34,y+22,5,2,'#9b554b');
 // beanie
 rect(x+8,y-2,31,9,'#496d80');rect(x+17,y-8,15,7,'#496d80');rect(x+21,y-10,6,4,'#e8c16d');
 // backpack
 rect(x+1,y+31,9,24,'#78614d');
}
function drawObstacle(o){
 let x=o.x,y=ground-o.h;
 if(o.kind==='bottle'){rect(x+8,y+12,14,o.h-12,'#3f987b');rect(x+11,y+3,8,12,'#3f987b');rect(x+12,y,6,5,'#e8bd68');rect(x+10,y+25,10,5,'#b9d6c5')}
 if(o.kind==='chips'){rect(x+3,y+3,o.w-6,o.h-5,'#d58a32');rect(x+8,y+8,o.w-16,5,'#f2d47c');rect(x+12,y+18,18,5,'#b74b3d');}
 if(o.kind==='cups'){for(let i=0;i<3;i++){rect(x+i*10,y+8,12,30,'#d5d9d7');rect(x+i*10,y+8,12,4,'#9fc4c6')}}
 if(o.kind==='gift'){rect(x,y+8,o.w,o.h-8,'#b94c55');rect(x+18,y+8,10,o.h-8,'#e9c16e');rect(x,y+21,o.w,7,'#e9c16e');rect(x+13,y,22,10,'#e9c16e')}
 if(o.kind==='slipper'){rect(x+2,y+9,o.w-4,14,'#89709c');rect(x+13,y+4,22,8,'#a88cba');}
 if(o.kind==='bag'){rect(x+3,y+10,o.w-6,o.h-10,'#536a71');rect(x+13,y+3,20,9,'#71858a');rect(x+17,y+20,6,5,'#d0b77b')}
 if(o.kind==='pizza'){rect(x+5,y+10,o.w-10,12,'#c98a43');rect(x+9,y+4,o.w-18,8,'#e4b85e');for(let i=0;i<4;i++)rect(x+12+i*7,y+10,4,4,'#b94f45')}
 if(o.kind==='lights'){rect(x,y+5,o.w,3,'#324d53');for(let i=0;i<5;i++){rect(x+5+i*10,y+9,5,9,['#e85c54','#f1c65c','#69b5a0'][i%3]);}}
}
function spawnObstacle(){let type=types[Math.floor(Math.random()*types.length)];obstacles.push({x:W+30,w:type.w,h:type.h,kind:type.kind,passed:false});}
function drawHUD(){
 rect(22,20,220,48,'#111a2acc');pixelText('ДО ЁЛКИ',38,40,13,'#f7d99b');rect(38,49,185,7,'#47556a');rect(38,49,185*Math.min(1,world/5200),7,'#e9b65f');
 pixelText('01 / 01',W-28,39,12,'#f5e6ca','right');
}
function collide(o){let px=player.x+7,py=player.y+9,pw=player.w-13,ph=player.h-10;return px<o.x+o.w-5&&px+pw>o.x+5&&py<ground-o.h+o.h&&py+ph>ground-o.h+4}
function update(dt){
 t+=dt;world+=speed;score=world;player.frame+=dt*.018;
 if(player.onGround&&Math.random()<.025){} 
 spawn-=dt;if(spawn<=0){spawn=780+Math.random()*450;spawnObstacle()}
 for(const o of obstacles)o.x-=speed;
 obstacles=obstacles.filter(o=>o.x>-80);
 for(const o of obstacles){if(collide(o)){end(false);return}}
 if(world>5200){end(true);return}
}
function draw(){
 drawBackground();
 // street props
 for(let i=0;i<5;i++){let x=(i*260-world*.9)%W;if(x<0)x+=W;rect(x,ground-14,24,7,'#a7a5a0');rect(x+5,ground-19,13,5,'#d6d1c5')}
 for(const o of obstacles)drawObstacle(o);
 drawPlayer();drawHUD();
}
function jump(){if(!running||!player.onGround)return;player.vy=-14.4;player.onGround=false;playJump()}
function frame(now){if(!running)return;let dt=Math.min(32,now-last||16);last=now;
 player.vy+=.72;player.y+=player.vy;if(player.y>=ground-player.h){player.y=ground-player.h;player.vy=0;player.onGround=true}
 update(dt);draw();if(running)requestAnimationFrame(frame)}
function end(win){running=false;won=win;overlay.classList.remove('hidden');headline.textContent=win?'ТЫ ДОБРАЛСЯ!':'ОЙ. НЕ ТОТ ДЕНЬ.';message.innerHTML=win?'Ёлка на месте. Можно выдохнуть.<br>С Новым годом. Ну, почти.':'Похоже, утро первого января оказалось сильнее.<br>Попробуем ещё раз?';startBtn.textContent=win?'ЕЩЁ РАЗ →':'ПОВТОРИТЬ →';status.textContent=win?'МИССИЯ ВЫПОЛНЕНА':'ПОПРОБУЙ ЕЩЁ РАЗ';stopBeat()}
function reset(){obstacles=[];world=0;spawn=300;player.y=ground-player.h;player.vy=0;player.onGround=true;running=true;overlay.classList.add('hidden');status.textContent=muted?'ЗВУК ВЫКЛЮЧЕН':'8-BIT БИТ ИГРАЕТ';if(!muted)startBeat();last=performance.now();requestAnimationFrame(frame)}
function audioCtx(){if(!audio){audio=new (window.AudioContext||window.webkitAudioContext)()}if(audio.state==='suspended')audio.resume();return audio}
function tone(freq,dur,type='square',vol=.05,when=0){if(muted)return;const a=audioCtx(),o=a.createOscillator(),g=a.createGain();o.type=type;o.frequency.value=freq;g.gain.setValueAtTime(vol,a.currentTime+when);g.gain.exponentialRampToValueAtTime(.001,a.currentTime+when+dur);o.connect(g).connect(a.destination);o.start(a.currentTime+when);o.stop(a.currentTime+when+dur)}
function playJump(){tone(560,.08,'square',.045);tone(820,.11,'square',.025,.06)}
function startBeat(){stopBeat();if(muted)return;audioCtx();let step=0;beatTimer=setInterval(()=>{let bass=[110,110,146.8,98][Math.floor(step/4)%4];if(step%4===0)tone(bass,.17,'triangle',.07);if(step%2===1)tone(1700,.035,'square',.016);if(step%4===2)tone(220,.07,'square',.025);let melody=[440,523,659,523,392,440,587,440][step%8];if(step%2===0)tone(melody,.09,'square',.025);step++},145)}
function stopBeat(){if(beatTimer){clearInterval(beatTimer);beatTimer=null}}
startBtn.addEventListener('click',()=>{if(!muted){audioCtx()}reset()});
muteBtn.addEventListener('click',()=>{muted=!muted;muteBtn.textContent=muted?'♫ ЗВУК: ВЫКЛ':'♫ ЗВУК: ВКЛ';if(running){if(muted){stopBeat();status.textContent='ЗВУК ВЫКЛЮЧЕН'}else{startBeat();status.textContent='8-BIT БИТ ИГРАЕТ'}}});
window.addEventListener('keydown',e=>{if(['Space','ArrowUp','KeyW'].includes(e.code)){e.preventDefault();jump()}});
canvas.addEventListener('pointerdown',jump);
draw();
})();