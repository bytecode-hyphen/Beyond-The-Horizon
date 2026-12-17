
(()=>{
'use strict';
const $=id=>document.getElementById(id),canvas=$('world'),ctx=canvas.getContext('2d'),mini=$('mini'),mctx=mini.getContext('2d');
const TILE=40,MW=46,MH=46,keys={},padKeys={};
let active='farm',last=0,clock=0,toastT,autosave=0,zoom=1,dpr=1,vw=0,vh=0,facing={x:0,y:1},walk=0,moving=false,casting=null,cooldown=0,parts=[],floats=[],uiT=0,sheetSig='';
const fresh=()=>({x:MW*TILE/2,y:MH*TILE/2,day:1,time:480,coins:100,wood:0,stone:0,seeds:6,carrot:0,turnip:0,berry:2,fish:0,perch:0,bluegill:0,carp:0,trout:0,golden:0,seaBass:0,herb:0,soup:0,salad:0,grilled:0,tea:0,plots:{},journal:['섬에서의 새로운 하루. 오늘은 무엇을 해볼까?'],fishSeen:[],recipes:[],farmXP:0,selectedSeed:'carrot',house:null,inside:false});
let s=fresh();
const itemNames={wood:'나무',stone:'돌',seeds:'씨앗',carrot:'당근',turnip:'순무',berry:'산딸기',perch:'농어',bluegill:'블루길',carp:'잉어',trout:'송어',golden:'황금잉어',seaBass:'농어(바다)',herb:'허브',soup:'야채 수프',salad:'산뜻한 샐러드',grilled:'생선구이',tea:'허브차'};
const icons={wood:'🪵',stone:'🪨',seeds:'🌰',carrot:'🥕',turnip:'🧅',berry:'🍓',perch:'🐟',bluegill:'🐠',carp:'🐟',trout:'🐟',golden:'✨',seaBass:'🐡',herb:'🌿',soup:'🍲',salad:'🥗',grilled:'🍢',tea:'🍵'};
const fishTypes=['perch','bluegill','carp','trout','golden','seaBass'];
const fishPrice={perch:8,bluegill:7,carp:10,trout:14,golden:50,seaBass:12};
const dishes={soup:{need:'당근 1 + 순무 1',price:40},salad:{need:'산딸기 2 + 허브 1',price:25},grilled:{need:'물고기 1 + 허브 1',price:30},tea:{need:'허브 2',price:18}};
const seedName=t=>t==='carrot'?'당근':'순무';
const esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

/* ───────── 지형 (기존 저장과 호환되도록 생성 규칙 유지) ───────── */
function hash(x,y){let n=x*374761393+y*668265263;n=(n^(n>>>13))*1274126177;return(n^(n>>>16))>>>0}
function ground(x,y){if(x<0||y<0||x>=MW||y>=MH)return'water';let d=Math.hypot(x-MW/2,y-MH/2);if(d>21)return'water';if(y>MH/2+5&&x>MW/2-5&&x<MW/2+7)return'water';let h=hash(x,y)%100;if(h<7)return'sand';if(h<13)return'pond';if(h<18)return'tree';if(h<22)return'rock';if(h<28)return'flower';return'grass'}
const isSea=(x,y)=>ground(x,y)==='water';
const isCoast=(x,y)=>!isSea(x,y)&&(isSea(x-1,y)||isSea(x+1,y)||isSea(x,y-1)||isSea(x,y+1)||isSea(x-1,y-1)||isSea(x+1,y+1)||isSea(x-1,y+1)||isSea(x+1,y-1));
const center=(x,y)=>[(x+.5)*TILE,(y+.5)*TILE];

/* ───────── 그림 도구 ───────── */
function ell(c,x,y,rx,ry,col,rot=0){c.fillStyle=col;c.beginPath();c.ellipse(x,y,rx,ry,rot,0,Math.PI*2);c.fill()}
function rr(c,x,y,w,h,r,col){c.fillStyle=col;c.beginPath();if(c.roundRect)c.roundRect(x,y,w,h,Math.min(Math.min(w,h)/2,r*1.25));else c.rect(x,y,w,h);c.fill()}
function sprite(w,h,fn){let cv=document.createElement('canvas');cv.width=w*3;cv.height=h*3;let c=cv.getContext('2d');c.scale(3,3);fn(c);return{cv,w,h}}

const treeSprites=[0,1,2].map(i=>sprite(70,86,c=>{
 const pal=[['#245c3e','#347a49','#4f9a55','#7cbb62'],['#1f5547','#2c7056','#428c64','#6bb07a'],['#365f30','#527f36','#73a141','#a0c455']][i];
 // 네모 블록을 겹쳐 만든 나무
 rr(c,29,48,13,31,3,'#6d4b35');rr(c,32,52,4,25,2,'#8c6444');
 [[10,31,20,24,0],[25,19,22,29,1],[43,27,21,27,2],[20,9,25,18,1],[39,7,20,18,2],[27,0,17,13,3]].forEach(([x,y,w,h,k])=>rr(c,x,y,w,h,4,pal[k]));
 rr(c,16,15,8,7,2,pal[3]);rr(c,45,20,8,7,2,pal[3]);rr(c,31,5,7,7,2,pal[3]);
 if(i===0){c.fillStyle='#e8665a';[[20,40],[48,31],[38,49],[55,44]].forEach(([x,y])=>rr(c,x,y,4,4,1,'#e8665a'));}
}));
const rockSprites=[0,1].map(i=>sprite(44,38,c=>{
 const base=i?'#77807f':'#828b86';rr(c,4,13,36,22,5,base);rr(c,10,6,25,29,5,base);rr(c,16,2,13,34,4,base);
 rr(c,9,9,19,9,3,'#bcc4bb');rr(c,15,5,12,5,2,'#bcc4bb');
 rr(c,28,18,11,15,3,'#666f70');rr(c,23,27,15,7,3,'#666f70');
 rr(c,16,24,3,8,1,'#596263');rr(c,21,29,3,5,1,'#596263');
 rr(c,5,33,9,3,1,'#6f9e54');rr(c,33,34,6,2,1,'#6f9e54');
}));

function drawFlower(c,x,y,r,t){
 const col=['#ffc2d1','#ffe48a','#d8c2ff'][r%3];
 [[-9,3],[6,-4],[9,9]].forEach(([dx,dy],i)=>{
  const sway=Math.round(Math.sin(t*1.6+r%7+i)*1.4),fx=Math.round(x+dx+sway),fy=y+dy-5;
  rr(c,x+dx,y+dy,2,9,1,'#3f7a45');
  rr(c,x+dx+3,y+dy+3,4,3,1,'#56924e');
  rr(c,fx-4,fy-4,4,4,1,col);rr(c,fx+1,fy-4,4,4,1,col);rr(c,fx-4,fy+1,4,4,1,col);rr(c,fx+1,fy+1,4,4,1,col);
  c.fillStyle='#f0a63c';c.fillRect(fx-1,fy-1,3,3);
 });
}

/* ───────── 바닥 렌더링 ───────── */
function drawGround(x0,y0,x1,y1,t){
 const c=ctx,land=[];
 for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
  if(!isSea(x,y)){land.push([x,y,isCoast(x,y),ground(x,y)]);continue}
  const h=hash(x+11,y+5),px=x*TILE,py=y*TILE;
  if(h%3===0){const w=Math.sin(t*1.3+h%10);c.strokeStyle=`rgba(210,244,246,${.12+w*.07})`;c.lineWidth=2;c.beginPath();c.moveTo(px+8+w*4,py+h%30+5);c.quadraticCurveTo(px+16+w*4,py+h%30,px+24+w*4,py+h%30+5);c.stroke()}
 }
 const coast=land.filter(l=>l[2]),f=Math.sin(t*1.7)*2;
 coast.forEach(([x,y])=>rr(c,x*TILE-17,y*TILE-17,TILE+34,TILE+34,28,'#4b98a6'));
 coast.forEach(([x,y])=>rr(c,x*TILE-10-f,y*TILE-10-f,TILE+20+f*2,TILE+20+f*2,22,'#c9eee8'));
 coast.forEach(([x,y])=>rr(c,x*TILE-7,y*TILE-7,TILE+14,TILE+14,19,'#e7d29a'));
 coast.forEach(([x,y])=>{const h=hash(x,y);ell(c,x*TILE+h%37,y*TILE+(h>>>8)%37,2,1.4,'#c9ae76');ell(c,x*TILE+(h>>>4)%37,y*TILE+(h>>>12)%37,1.3,1,'#fff2c8')});
 const inner=land.filter(l=>!l[2]);
 inner.forEach(([x,y])=>rr(c,x*TILE-4,y*TILE-4,TILE+8,TILE+8,15,'#5c9957'));
 inner.forEach(([x,y])=>rr(c,x*TILE-1,y*TILE-1,TILE+2,TILE+2,0,'#6aa85c'));
 inner.forEach(([x,y,,type])=>{
  const h=hash(x+7,y+3),px=x*TILE,py=y*TILE;
  if(h%3===0)ell(c,px+h%40,py+(h>>>6)%40,23,16,'rgba(150,200,100,.17)');
  if(h%5===0)ell(c,px+(h>>>9)%40,py+(h>>>3)%40,19,14,'rgba(34,100,62,.14)');
  if(type==='sand'){ell(c,px+20,py+21,19,14,'#b7b26f');ell(c,px+19,py+20,16,11,'#d9c48b');ell(c,px+25,py+24,2,1.5,'#b59a66');ell(c,px+13,py+17,1.5,1.2,'#f6e6b6')}
  if((type==='grass'||type==='tree')&&h%2){
   const gx=px+6+(h>>>5)%28,gy=py+10+(h>>>11)%26,sw=Math.sin(t*1.8+x*.7+y*.4)*1.5;
   c.strokeStyle='#8cc36b';c.lineWidth=1.5;c.lineCap='round';c.beginPath();
   c.moveTo(gx,gy);c.lineTo(gx-3+sw,gy-6);c.moveTo(gx+1,gy);c.lineTo(gx+1+sw,gy-8);c.moveTo(gx+2,gy);c.lineTo(gx+5+sw,gy-5);c.stroke();
  }
 });
 land.forEach(([x,y,,type])=>{
  if(type!=='pond'||s.plots[x+','+y])return;
  const[cx,cy]=center(x,y),h=hash(x,y);
  ell(c,cx,cy+1,21,17,'#8b8a5c');ell(c,cx,cy,19,15,'#3d8798');ell(c,cx,cy+2,15,11,'#4ea3ad');
  const p=(t*.45+(h%10)/10)%1;c.strokeStyle=`rgba(220,250,250,${.6*(1-p)})`;c.lineWidth=1.3;c.beginPath();c.ellipse(cx-3,cy,3+p*13,2+p*9,0,0,7);c.stroke();
  c.fillStyle='#63a552';c.beginPath();c.moveTo(cx+7,cy+4);c.arc(cx+7,cy+4,6,.5,6);c.fill();
  if(h%2)ell(c,cx+7,cy+2,2.5,2.5,'#ffc7d8');
 });
}

function drawPlot(key,p,t){
 const[x,y]=key.split(',').map(Number),px=x*TILE,py=y*TILE,cx=px+20,c=ctx,st=Math.floor(p.stage);
 const wet=p.watered||st>=3;
 rr(c,px+2,py+5,36,33,8,'#5a3d2a');rr(c,px+3,py+4,34,31,7,wet?'#6c4832':'#9a6c45');
 for(let i=0;i<3;i++)rr(c,px+6,py+9+i*9,28,4,2,wet?'#55372a':'#805536');
 const sway=Math.sin(t*2+x)*1.2,by=py+27;
 if(st===0){ell(c,cx-6,by-2,3,2,'#e8cf96');ell(c,cx+6,by-7,3,2,'#e8cf96')}
 else{
  const k=st===1?.65:st===2?1:1.15;
  if(st>=3){
   if(p.type==='carrot'){c.fillStyle='#f28a33';c.beginPath();c.moveTo(cx-7,by-7);c.quadraticCurveTo(cx,by-12,cx+7,by-7);c.lineTo(cx,by+7);c.fill()}
   else{ell(c,cx,by-4,9,8,'#f6eef2');ell(c,cx,by-8,8,4,'#b976b4')}
  }
  const top=st>=3?by-9:by;
  [[-7,-10],[0,-15],[7,-10]].forEach(([dx,dy])=>rr(c,Math.round(cx+dx*k+sway-3*k),Math.round(top+dy*k*.8-5*k),6*k,10*k,2,dx?'#5fae4c':'#82c95c'));
 }
 if(st>=3){const a=Math.abs(Math.sin(t*3+x+y));star(px+32,py+2,3+a*3,'#fff3a6')}
 else if(!p.watered){const b=Math.sin(t*3)*2;ell(c,px+32,py+3+b,7,7,'#fff');c.fillStyle='#4aa9d8';c.beginPath();c.moveTo(px+32,py-2+b);c.quadraticCurveTo(px+38,py+7+b,px+32,py+7+b);c.quadraticCurveTo(px+26,py+7+b,px+32,py-2+b);c.fill()}
 if(st<3&&p.stage>0){rr(c,px+7,py+36,26,4,2,'#0006');rr(c,px+7,py+36,26*p.stage/3,4,2,'#b9ec7c')}
}
function star(x,y,r,col){ctx.fillStyle=col;ctx.beginPath();for(let i=0;i<8;i++){const a=i*Math.PI/4,q=i%2?r*.35:r;ctx.lineTo(x+Math.cos(a)*q,y+Math.sin(a)*q)}ctx.fill()}

function drawPlayer(t){
 const c=ctx,x=Math.round(s.x),y=Math.round(s.y),step=moving?Math.sin(walk*11):0;
 const bob=moving?Math.abs(step)*2:Math.sin(t*2)*.5,back=facing.y<-.5,side=Math.abs(facing.x)>.5?Math.sign(facing.x):0,by=Math.round(y-bob);
 // 바닥 그림자와 네모난 발
 rr(c,x-11,y+7,22,5,2,'#0004');
 rr(c,x-8,by+3-Math.max(0,step)*3,7,7,2,'#593a2b');rr(c,x+1,by+3-Math.max(0,-step)*3,7,7,2,'#593a2b');
 // 몸통과 옷
 rr(c,x-8,by-10,16,15,3,'#477aa0');
 rr(c,x-9,by-12,18,12,3,'#e56f5b');rr(c,x-11,by-9,3,8,1,'#e56f5b');rr(c,x+8,by-9,3,8,1,'#e56f5b');
 // 얼굴과 머리
 rr(c,x-8,by-26,16,14,4,'#f7cda5');
 c.fillStyle='#6b432d';
 if(back)rr(c,x-8,by-26,16,14,4,'#6b432d');
 else{rr(c,x-9,by-28,18,6,3,'#6b432d');rr(c,x-8,by-23,4,4,1,'#6b432d');rr(c,x+4,by-23,4,4,1,'#6b432d')}
 if(!back){rr(c,x-5+side*3,by-20,2,3,1,'#33241d');rr(c,x+3+side*3,by-20,2,3,1,'#33241d');rr(c,x-6+side*3,by-15,3,2,1,'#f0907f');rr(c,x+4+side*3,by-15,3,2,1,'#f0907f')}
 // 네모난 밀짚모자
 rr(c,x-13,by-30,26,5,2,'#d9a94e');rr(c,x-8,by-36,16,7,3,'#efc766');rr(c,x-8,by-31,16,2,1,'#c85548');
}
/* ───────── 집 ───────── */
function drawHouse(x,y,t){
 const c=ctx,px=x*TILE+40,py=y*TILE+40;
 // 그림자, 벽, 지붕, 창문, 문
 ell(c,px,py+27,55,13,'#0003');
 rr(c,px-43,py-12,86,57,8,'#e8c995');
 rr(c,px-48,py-43,96,42,7,'#a95643');
 rr(c,px-42,py-38,84,31,5,'#c96b50');
 rr(c,px-33,py+1,22,22,5,'#9bd2d0');rr(c,px+11,py+1,22,22,5,'#9bd2d0');
 rr(c,px-9,py+15,18,30,5,'#765039');rr(c,px+3,py+28,3,3,1,'#f4d17a');
 rr(c,px-5,py-50,10,17,3,'#8a5945');
 // 작은 현관 발판과 화분
 rr(c,px-17,py+43,34,7,3,'#a9784e');
 rr(c,px+39,py+28,9,12,3,'#bd8056');rr(c,px+41,py+18,5,13,2,'#57934f');
}
function drawInterior(t){
 const c=ctx;c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,vw,vh);
 c.fillStyle='#b9815c';c.fillRect(0,0,vw,vh);
 const pad=Math.min(26,vw*.06),top=Math.min(35,vh*.08),w=vw-pad*2,h=vh-top-18;
 rr(c,pad,top,w,h,18,'#f2d9ad');
 // 바닥 판자
 for(let y=top+h*.58;y<top+h;y+=18){c.strokeStyle='#d6b17c';c.lineWidth=2;c.beginPath();c.moveTo(pad+5,y);c.lineTo(pad+w-5,y);c.stroke()}
 // 벽 장식과 창문
 rr(c,pad+w*.36,top+18,w*.28,h*.27,10,'#8b6045');rr(c,pad+w*.39,top+23,w*.22,h*.21,7,'#9ed4d0');
 c.strokeStyle='#f8e6bd';c.lineWidth=4;c.beginPath();c.moveTo(pad+w*.5,top+24);c.lineTo(pad+w*.5,top+h*.27);c.moveTo(pad+w*.39,top+h*.16);c.lineTo(pad+w*.61,top+h*.16);c.stroke();
 // 침대
 rr(c,pad+22,top+h*.48,w*.34,h*.29,12,'#9b6951');rr(c,pad+29,top+h*.51,w*.31,h*.23,9,'#e7a6a0');rr(c,pad+35,top+h*.53,w*.12,h*.09,6,'#fff0d6');
 // 러그와 테이블
 rr(c,pad+w*.49,top+h*.68,w*.28,h*.12,12,'#d6a56d');rr(c,pad+w*.55,top+h*.57,w*.17,h*.15,8,'#9b6845');
 // 화분
 rr(c,pad+w*.82,top+h*.68,22,24,5,'#bd8056');rr(c,pad+w*.86,top+h*.55,5,22,3,'#4f8c50');rr(c,pad+w*.79,top+h*.58,12,8,4,'#69a85b');rr(c,pad+w*.87,top+h*.53,13,8,4,'#79b965');
 c.fillStyle='#6c4b32';c.font='bold 16px system-ui';c.textAlign='center';c.fillText('MY LITTLE HOME',vw/2,top+h-12);
}

/* ───────── 화면 ───────── */
function resize(){
 const r=canvas.getBoundingClientRect();dpr=Math.min(devicePixelRatio||1,2);vw=r.width;vh=r.height;
 canvas.width=Math.round(vw*dpr);canvas.height=Math.round(vh*dpr);
 zoom=Math.max(1,Math.min(1.6,Math.min(vw,vh)/360));
}
new ResizeObserver(resize).observe(canvas);

function draw(t){
 if(!vw||!vh)return;
 if(s.inside){drawInterior(t);return;}
 const c=ctx,w=vw/zoom,h=vh/zoom,cx=s.x-w/2,cy=s.y-h/2+10;
 c.setTransform(dpr,0,0,dpr,0,0);c.fillStyle='#33798f';c.fillRect(0,0,vw,vh);
 c.setTransform(dpr*zoom,0,0,dpr*zoom,-cx*dpr*zoom,-cy*dpr*zoom);
 const x0=Math.floor(cx/TILE)-1,y0=Math.floor(cy/TILE)-1,x1=Math.ceil((cx+w)/TILE)+1,y1=Math.ceil((cy+h)/TILE)+2;
 drawGround(x0,y0,x1,y1,t);
 for(const k in s.plots)drawPlot(k,s.plots[k],t);
 const target=findTarget();
 if(target&&target.kind!=='none'){const[tx,ty]=center(target.x,target.y),p=Math.sin(t*5)*1.5;c.strokeStyle='#fff7c8';c.lineWidth=2;c.setLineDash([7,5]);c.beginPath();c.ellipse(tx,ty+6,20+p,14+p,0,0,7);c.stroke();c.setLineDash([])}
 const objs=[{y:s.y+8,f:()=>drawPlayer(t)}];
 if(s.house)objs.push({y:(s.house.y+2)*TILE,f:()=>drawHouse(s.house.x,s.house.y,t)});
 for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
  if(s.plots[x+','+y])continue;
  const type=ground(x,y);if(type!=='tree'&&type!=='rock'&&type!=='flower')continue;
  const[ox,oy]=center(x,y),r=hash(x+3,y+9);
  if(type==='flower')objs.push({y:oy-4,f:()=>drawFlower(c,ox,oy,r,t)});
  if(type==='rock')objs.push({y:oy+12,f:()=>{ell(c,ox+3,oy+13,20,7,'#0003');const q=rockSprites[r%2];c.drawImage(q.cv,ox-22,oy-20,q.w,q.h)}});
  if(type==='tree')objs.push({y:oy+14,f:()=>{
   ell(c,ox+5,oy+15,23,9,'#0003');
   const q=treeSprites[r%3],hide=s.y<oy+14&&s.y>oy-50&&Math.abs(s.x-ox)<30;
   c.save();c.globalAlpha=hide?.45:1;c.translate(ox,oy+16);c.transform(1,0,Math.sin(t*1.2+r%9)*.018,1,0,0);c.drawImage(q.cv,-36,-78,q.w,q.h);c.restore();
  }});
 }
 objs.sort((a,b)=>a.y-b.y).forEach(o=>o.f());
 if(casting){
  const[bx,by]=center(casting.x,casting.y),bite=casting.t<.45,dip=bite?5:Math.sin(t*4)*1.5;
  const hx=s.x+(bx>s.x?12:-12),hy=s.y-34;
  c.strokeStyle='#6e4a2c';c.lineWidth=3;c.beginPath();c.moveTo(s.x+(bx>s.x?8:-8),s.y-3);c.lineTo(hx,hy);c.stroke();
  c.strokeStyle='#fffc';c.lineWidth=1;c.beginPath();c.moveTo(hx,hy);c.quadraticCurveTo((hx+bx)/2,hy+4,bx,by+dip);c.stroke();
  ell(c,bx,by+dip,4,4,'#fff');ell(c,bx,by+dip-2,4,2.5,'#e4534a');
  if(bite){c.font='bold 22px system-ui';c.textAlign='center';c.fillStyle='#fff';c.strokeStyle='#c7422f';c.lineWidth=4;c.strokeText('!',bx,by-12);c.fillText('!',bx,by-12)}
 }
 parts.forEach(p=>{c.globalAlpha=Math.min(1,p.life*2);ell(c,p.x,p.y,p.r,p.r*.65,p.col,p.a)});c.globalAlpha=1;
 c.textAlign='center';c.font='bold 13px system-ui';c.lineJoin='round';
 floats.forEach(f=>{c.globalAlpha=Math.min(1,f.life*2);c.strokeStyle='#14241c';c.lineWidth=3.5;c.strokeText(f.text,f.x,f.y);c.fillStyle='#fff3b8';c.fillText(f.text,f.x,f.y)});c.globalAlpha=1;
 /* 낮과 밤 */
 c.setTransform(dpr,0,0,dpr,0,0);
 const hr=s.time/60,night=hr<5?1:hr<7?(7-hr)/2:hr>20?1:hr>18?(hr-18)/2:0,dusk=Math.max(0,1-Math.abs(hr-18.3)/1.6,1-Math.abs(hr-6)/1.2);
 if(dusk>0){c.fillStyle=`rgba(255,132,70,${dusk*.16})`;c.fillRect(0,0,vw,vh)}
 if(night>0){
  const px=(s.x-cx)*zoom,py=(s.y-cy)*zoom-10,g=c.createRadialGradient(px,py,30,px,py,230);
  g.addColorStop(0,`rgba(20,30,70,${night*.08})`);g.addColorStop(1,`rgba(10,18,55,${night*.62})`);c.fillStyle=g;c.fillRect(0,0,vw,vh);
  for(let i=0;i<16;i++){const fx=((i*97+t*(8+i%5))%(vw+40))-20,fy=(i*61%Math.max(1,vh))+Math.sin(t*1.4+i)*18,a=night*(.5+.5*Math.sin(t*3+i*2));ell(c,fx,fy,6,6,`rgba(230,255,140,${a*.18})`);ell(c,fx,fy,1.8,1.8,`rgba(250,255,190,${a})`)}
 }
}

/* ───────── 미니맵 ───────── */
const mapBase=document.createElement('canvas');mapBase.width=MW;mapBase.height=MH;
{const c=mapBase.getContext('2d');for(let y=0;y<MH;y++)for(let x=0;x<MW;x++){const t=ground(x,y);c.fillStyle={water:'#2f7187',pond:'#59b4c0',sand:'#d9c48b',tree:'#356f43',rock:'#98a29a',flower:'#e9b7c6',grass:'#69a75b'}[t];if(isCoast(x,y))c.fillStyle='#e7d29a';c.fillRect(x,y,1,1)}}
function drawMini(){
 const k=176/MW;mctx.imageSmoothingEnabled=false;mctx.drawImage(mapBase,0,0,176,176);
 for(const key in s.plots){const[x,y]=key.split(',').map(Number);mctx.fillStyle=s.plots[key].stage>=3?'#ffe35c':'#8a5a35';mctx.fillRect(x*k-1,y*k-1,6,6)}
 if(s.house){mctx.fillStyle='#b85f45';mctx.fillRect((s.house.x+1)*k-3,(s.house.y+1)*k-3,7,7)}
 const px=s.x/TILE*k,py=s.y/TILE*k;mctx.fillStyle='#fff';mctx.beginPath();mctx.arc(px,py,7,0,7);mctx.fill();mctx.fillStyle='#e8503f';mctx.beginPath();mctx.arc(px,py,4.5,0,7);mctx.fill();
}

/* ───────── 효과 ───────── */
function burst(x,y,col,n=10){for(let i=0;i<n;i++)parts.push({x:x+(Math.random()-.5)*14,y,vx:(Math.random()-.5)*90,vy:-40-Math.random()*80,r:2+Math.random()*3,a:Math.random()*3,col,life:.5+Math.random()*.4})}
function float(text){floats.push({x:s.x,y:s.y-42-floats.length*16,text,life:1.2})}
function buzz(){try{navigator.vibrate&&navigator.vibrate(15)}catch(e){}}
function log(t){s.journal.unshift(t);s.journal=s.journal.slice(0,4)}
function toast(t){$('toast').textContent=t;$('toast').classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>$('toast').classList.remove('on'),1800)}

/* ───────── 행동 ───────── */
function around(){
 const x=Math.floor(s.x/TILE),y=Math.floor(s.y/TILE),a=[];
 for(let yy=y-2;yy<=y+2;yy++)for(let xx=x-2;xx<=x+2;xx++){
  const[cx,cy]=center(xx,yy),d=Math.hypot(cx-s.x,cy-s.y);
  if(d<64)a.push({x:xx,y:yy,t:ground(xx,yy),plot:s.plots[xx+','+yy],d,score:d-((cx-s.x)*facing.x+(cy-s.y)*facing.y)*.3});
 }
 return a.sort((p,q)=>p.score-q.score);
}
/* 나무·돌·꽃·물 중에서는 바라보는 쪽에 가까운 것을 고른다 */
function pickFront(a){
 const kinds={tree:'tree',rock:'rock',flower:'flower',pond:'fish',water:'fish'},p=a.find(p=>!p.plot&&kinds[p.t]);
 return p&&{kind:kinds[p.t],x:p.x,y:p.y};
}
function findTarget(){
 if(s.inside)return{kind:'none'};
 if(casting)return{kind:'cast',x:casting.x,y:casting.y};
 if(s.house){const hx=(s.house.x+1)*TILE,hy=(s.house.y+1)*TILE;if(Math.hypot(s.x-hx,s.y-(hy+22))<82)return{kind:'home',x:s.house.x+1,y:s.house.y+1};}
 const a=around(),pick=(f,kind)=>{const p=a.find(f);return p&&{kind,x:p.x,y:p.y}};
 return pick(p=>p.plot&&p.plot.stage>=3,'harvest')||pick(p=>p.plot&&!p.plot.watered&&p.plot.stage<3,'water')
  ||pickFront(a)||pick(p=>!p.plot&&p.t==='grass','berry')||{kind:'none'};
}
const actionUI={harvest:['🧺','수확'],water:['💧','물 주기'],tree:['🪓','나무 모으기'],rock:['⛏️','돌 줍기'],flower:['🌿','허브 따기'],fish:['🎣','낚시'],berry:['🍓','산딸기 따기'],cast:['⏳','기다리는 중'],none:['✋','살펴보기'],home:['🏠','집에 들어가기']};

function interact(){
 if(cooldown>0||casting)return;
 const p=findTarget();cooldown=.32;
 if(p.kind==='home'){enterHouse();return}
 if(p.kind==='none'){toast('주변을 천천히 둘러보자.');return}
 const[tx,ty]=center(p.x,p.y);
 if(Math.abs(tx-s.x)+Math.abs(ty-s.y)>8){const l=Math.hypot(tx-s.x,ty-s.y);facing={x:(tx-s.x)/l,y:(ty-s.y)/l}}
 buzz();
 if(p.kind==='harvest')harvest(p.x+','+p.y);
 else if(p.kind==='water')water(p.x+','+p.y);
 else if(p.kind==='fish')startFish(p);
 else{
  const g={tree:['wood',2,'#7cbb62','나무를 2개 모았다.'],rock:['stone',1,'#c3cac2','돌을 하나 주웠다.'],flower:['herb',1,'#a9d49c','들꽃 허브를 발견했다.'],berry:['berry',1,'#e8566b','산딸기를 발견했다.']}[p.kind];
  s[g[0]]+=g[1];log(g[3]);burst(tx,p.kind==='tree'?ty-30:ty,g[2]);float(`${icons[g[0]]} ${itemNames[g[0]]} +${g[1]}`);
 }
 render();
}
function plant(){
 if(s.seeds<1){toast('씨앗이 없어. 농사 메뉴에서 살 수 있어.');return}
 const p=around().find(p=>p.t==='grass'&&!p.plot);
 if(!p){toast('빈 풀밭 가까이에서 심을 수 있어.');return}
 s.seeds--;s.plots[p.x+','+p.y]={type:s.selectedSeed,stage:0,watered:false};
 const[tx,ty]=center(p.x,p.y);burst(tx,ty+6,'#b98a5c',8);float(seedName(s.selectedSeed)+' 심기');buzz();
 log('작은 밭에 '+seedName(s.selectedSeed)+' 씨앗을 심었다.');render();
}
const nearestPlot=f=>Object.entries(s.plots).filter(([,v])=>f(v)).map(([k])=>{const[x,y]=k.split(',').map(Number),[cx,cy]=center(x,y);return[k,Math.hypot(cx-s.x,cy-s.y)]}).sort((a,b)=>a[1]-b[1])[0];
function water(key){
 if(!key){const n=nearestPlot(v=>!v.watered&&v.stage<3);if(!n){toast('물을 줄 작물이 없어.');return}key=n[0]}
 s.plots[key].watered=true;const[x,y]=key.split(',').map(Number),[cx,cy]=center(x,y);burst(cx,cy-8,'#8fd6f0',14);log('작물에 물을 줬다.');toast('물을 줬어. 이제 쑥쑥 자라!');render();
}
function harvest(key){
 if(!key){const n=nearestPlot(v=>v.stage>=3);if(!n){toast('아직 수확할 작물이 없어.');return}key=n[0]}
 const v=s.plots[key],[x,y]=key.split(',').map(Number),[cx,cy]=center(x,y);
 s[v.type]++;delete s.plots[key];s.farmXP++;burst(cx,cy,v.type==='carrot'?'#f28a33':'#d69ad0',16);float(`${icons[v.type]} ${seedName(v.type)} +1`);
 log(seedName(v.type)+'을 수확했다!');render();
}
function chooseSeed(){s.selectedSeed=s.selectedSeed==='carrot'?'turnip':'carrot';toast('선택한 씨앗: '+seedName(s.selectedSeed));render()}
function buySeeds(){if(s.coins<20){toast('코인이 부족해.');return}s.coins-=20;s.seeds+=5;log('씨앗 5개를 샀다.');toast('씨앗 5개를 샀어.');render()}
function startFish(p){casting={x:p.x,y:p.y,pool:p.t||ground(p.x,p.y),t:1.4+Math.random()*1.4};toast('찌를 던졌어. 잠깐 기다려…');closeSheet()}
function fish(){
 if(casting)return;
 const p=around().find(p=>p.t==='pond'||p.t==='water');
 if(!p){toast('연못이나 바닷가 가까이에서 낚시할 수 있어.');return}
 startFish(p);
}
function catchFish(){
 const pool=casting.pool==='pond'?['perch','bluegill','carp','trout','golden']:['perch','seaBass','carp'];
 const f=pool[Math.floor(Math.random()*pool.length)],[cx,cy]=center(casting.x,casting.y);
 casting=null;s[f]++;burst(cx,cy,'#d4f4ff',16);float(`${icons[f]} ${itemNames[f]} +1`);buzz();
 if(!s.fishSeen.includes(f)){s.fishSeen.push(f);log('새로운 물고기 발견: '+itemNames[f]+'!');toast('새 물고기 발견! '+itemNames[f])}else{log(itemNames[f]+'을(를) 낚았다.');toast(itemNames[f]+'을(를) 낚았어!')}
 render();
}
function book(){toast('발견한 물고기: '+(s.fishSeen.map(x=>itemNames[x]).join(', ')||'아직 없어'))}
function sellFish(){
 let value=0;fishTypes.forEach(k=>{value+=s[k]*fishPrice[k];s[k]=0});
 if(!value){toast('판매할 물고기가 없어.');return}
 s.coins+=value;log('물고기를 판매해 코인 '+value+'개를 얻었다.');toast('◈ +'+value);render();
}
function sellFood(){
 let value=0;for(const k in dishes){value+=s[k]*dishes[k].price;s[k]=0}
 if(!value){toast('판매할 음식이 없어.');return}
 s.coins+=value;log('음식을 판매해 코인 '+value+'개를 얻었다.');toast('◈ +'+value);render();
}
function canCook(type){
 if(type==='soup')return s.carrot>0&&s.turnip>0;
 if(type==='salad')return s.berry>=2&&s.herb>0;
 if(type==='grilled')return s.herb>0&&fishTypes.some(k=>s[k]>0);
 return s.herb>=2;
}
function cook(type){
 if(!canCook(type)){toast('재료가 부족해.');return}
 if(type==='soup'){s.carrot--;s.turnip--}else if(type==='salad'){s.berry-=2;s.herb--}else if(type==='grilled'){s[fishTypes.find(k=>s[k]>0)]--;s.herb--}else s.herb-=2;
 s[type]++;if(!s.recipes.includes(type)){s.recipes.push(type);log('새로운 레시피 발견!')}
 log(itemNames[type]+'를 만들었다.');float(`${icons[type]} ${itemNames[type]}`);toast(itemNames[type]+' 완성!');render();
}

/* ───────── 집 시스템 ───────── */
function findHouseSite(){
 const px=Math.floor(s.x/TILE),py=Math.floor(s.y/TILE),spots=[];
 for(let y=py-7;y<=py+7;y++)for(let x=px-7;x<=px+7;x++){
  if(x<1||y<1||x>=MW-2||y>=MH-2)continue;
  let ok=true;
  for(let yy=0;yy<2;yy++)for(let xx=0;xx<2;xx++){
   if(ground(x+xx,y+yy)!=='grass'||s.plots[(x+xx)+','+(y+yy)])ok=false;
  }
  if(ground(x+1,y+2)!=='grass'||s.plots[(x+1)+','+(y+2)])ok=false;
  const d=Math.hypot(x+1-px,y+1-py);if(ok&&d>=2.5)spots.push({x,y,d});
 }
 spots.sort((a,b)=>a.d-b.d);return spots[0]||null;
}
function buildHouse(){
 if(s.house){toast('이미 집이 있어. 집 메뉴에서 들어갈 수 있어.');return}
 if(s.wood<12||s.stone<6||s.coins<30){toast('집을 지으려면 나무 12개, 돌 6개, 코인 30개가 필요해.');return}
 const site=findHouseSite();if(!site){toast('집을 지을 빈 땅을 찾지 못했어.');return}
 s.wood-=12;s.stone-=6;s.coins-=30;s.house={x:site.x,y:site.y};
 log('섬에 작은 집을 지었다.');toast('🏠 나만의 집이 완성됐어!');render();drawMini();
}
function enterHouse(){
 if(!s.house){toast('먼저 집을 지어야 해.');return}
 s.inside=true;clearInput();$('scene').classList.add('inside');$('homeInside').hidden=false;toast('집에 들어왔어. 편하게 쉬어 보자.');
}
function leaveHouse(){
 s.inside=false;$('scene').classList.remove('inside');$('homeInside').hidden=true;
 if(s.house){s.x=(s.house.x+1)*TILE;s.y=(s.house.y+2)*TILE+18;facing={x:0,y:1}}
 render();
}
function restAtHome(){
 if(!s.inside)return;
 s.day++;s.time=480;s.inside=false;$('scene').classList.remove('inside');$('homeInside').hidden=true;
 if(s.house){s.x=(s.house.x+1)*TILE;s.y=(s.house.y+2)*TILE+18;facing={x:0,y:1}}
 log('집에서 푹 쉬고 새로운 아침을 맞았다.');toast('☀️ 좋은 아침! DAY '+s.day);save(true);render();
}

/* ───────── UI ───────── */
function goal(){
 const plots=Object.values(s.plots);
 if(plots.some(p=>p.stage>=3))return'반짝이는 작물 옆에서 🧺 수확하기';
 if(plots.some(p=>!p.watered&&p.stage<3))return'💧 표시가 뜬 밭에 물 주기';
 if(!s.farmXP){if(plots.length)return'작물이 자라는 중! 그동안 주변을 둘러봐';return s.seeds?'풀밭에서 🌱 심기 눌러보기':'농사 메뉴에서 씨앗 사기'}
 if(!s.fishSeen.length)return'물가로 가서 🎣 낚시하기';
 if(!s.recipes.length)return'재료를 모아 🍲 요리 만들기';
 if(s.fishSeen.length<6)return`낚시 도감 채우기 (${s.fishSeen.length}/6)`;
 if(s.recipes.length<4)return`요리 모두 발견하기 (${s.recipes.length}/4)`;
 if(!s.house)return'나무 12개와 돌 6개를 모아 나만의 집 짓기';
 return'나만의 집에서 쉬며 섬 생활 즐기기';
}
function updateHeader(){
 $('daytime').textContent=`DAY ${String(s.day).padStart(2,'0')} · ${String(Math.floor(s.time/60)%24).padStart(2,'0')}:${String(Math.floor(s.time%60)).padStart(2,'0')}`;
 $('coins').textContent='◈ '+s.coins;
}
const row=(title,sub,label,act,off)=>`<div class="rowitem"><span>${title}<small>${sub}</small></span><button data-act="${act}"${off?' disabled':''}>${label}</button></div>`;
function render(){
 updateHeader();$('goalText').textContent=goal();
 let h='';
 if(active==='farm'){
  const plots=Object.values(s.plots),ripe=plots.filter(p=>p.stage>=3).length;
  h=row('씨앗 심기',`선택: ${seedName(s.selectedSeed)} · 남은 씨앗 ${s.seeds}개`,'심기','plant')
   +row('씨앗 종류','당근 ↔ 순무','바꾸기','seed')
   +row('씨앗 사기','5개 · ◈ 20','구매','buy',s.coins<20)
   +row('물 주기',`가장 가까운 밭 · 사용 중 ${plots.length}칸`,'물 주기','water')
   +row('수확하기',`다 자란 작물 ${ripe}개`,'수확','harvest',!ripe)
   +`<p class="note">작물은 게임에 접속 중일 때만 자라.</p>`;
 }else if(active==='fish'){
  const n=fishTypes.reduce((a,k)=>a+s[k],0);
  h=row('낚시하기','물가 근처에서 물고기를 낚아봐.','낚시','fish')
   +row('물고기 모두 판매',`보유 ${n}마리`,'판매','sellFish',!n)
   +`<h3>낚시 도감 ${s.fishSeen.length} / 6</h3><div class="griditems">`
   +fishTypes.map(k=>s.fishSeen.includes(k)?`<div class="tile"><em>${icons[k]}</em>${itemNames[k]}<b>◈ ${fishPrice[k]}</b></div>`:`<div class="tile"><em>❔</em>미발견<b>-</b></div>`).join('')
   +`</div><p class="note">연못과 바다에서 잡히는 물고기가 달라.</p>`;
 }else if(active==='house'){
  if(!s.house){h=row('나만의 집 짓기','나무 12개 + 돌 6개 + ◈ 30','건설','buildHouse',s.wood<12||s.stone<6||s.coins<30)
   +`<p class="note">섬의 빈 풀밭에 작은 집을 지어. 재료는 나무와 돌을 모아 얻을 수 있어.</p>`;
  }else{h=`<div class="tile"><em>🏡</em>나만의 작은 집<b>완성!</b></div>`
   +row('집 안으로 들어가기','집에서 쉬거나 바깥으로 나갈 수 있어.','들어가기','enterHouse')
   +`<p class="note">집 가까이에서 큰 행동 버튼을 눌러도 들어갈 수 있어.</p>`;}
 }else if(active==='cook'){
  h=Object.keys(dishes).map(k=>row(`${icons[k]} ${itemNames[k]}`,`${dishes[k].need} · 판매가 ◈${dishes[k].price} · 보유 ${s[k]}`,'요리','cook:'+k,!canCook(k))).join('')
   +row('음식 모두 판매','만든 음식을 코인으로 바꿔.','판매','sellFood',!Object.keys(dishes).some(k=>s[k]>0));
 }else{
  const ks=Object.keys(itemNames).filter(k=>s[k]>0);
  h=`<div class="stats"><div class="stat"><small>농사 레벨</small><b>${1+Math.floor(s.farmXP/8)}</b></div><div class="stat"><small>낚시 도감</small><b>${s.fishSeen.length} / 6</b></div><div class="stat"><small>요리 발견</small><b>${s.recipes.length} / 4</b></div></div>`
   +`<h3>BACKPACK</h3><div class="griditems">${ks.length?ks.map(k=>`<div class="tile"><em>${icons[k]}</em>${itemNames[k]}<b>× ${s[k]}</b></div>`).join(''):'<div class="tile">아직 비어 있어.</div>'}</div>`
   +`<h3>DAILY JOURNAL</h3><div id="journal">${s.journal.map(x=>'• '+esc(x)).join('<br>')}</div>`;
 }
 if(h!==sheetSig){sheetSig=h;$('sheet').innerHTML=h}
}
function setTab(tab,toggle){
 const side=$('side'),same=active===tab;active=tab;
 document.querySelectorAll('[data-tab]').forEach(x=>x.classList.toggle('active',x.dataset.tab===tab));
 if(toggle&&same&&side.classList.contains('open'))side.classList.remove('open');else side.classList.add('open');
 $('sheet').scrollTop=0;clearInput();render();
}
function closeSheet(){$('side').classList.remove('open')}
const acts={plant,seed:chooseSeed,buy:buySeeds,water:()=>water(),harvest:()=>harvest(),fish,sellFish,sellFood,buildHouse,enterHouse};
$('sheet').addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(!b)return;const[a,arg]=b.dataset.act.split(':');a==='cook'?cook(arg):acts[a]()});
document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>setTab(b.dataset.tab,true));
$('closeSheet').onclick=closeSheet;

/* ───────── 입력 ───────── */
const pad=$('pad');let padId=null;
function padSet(dx,dy){
 padKeys.up=dy<0;padKeys.down=dy>0;padKeys.left=dx<0;padKeys.right=dx>0;
 pad.querySelectorAll('i').forEach(i=>i.classList.toggle('on',!!padKeys[i.dataset.d]));
}
function padMove(e){
 const r=pad.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2,d=Math.hypot(x,y);
 if(d<12){padSet(0,0);return}
 padSet(Math.abs(x/d)>.38?Math.sign(x):0,Math.abs(y/d)>.38?Math.sign(y):0);
}
pad.addEventListener('pointerdown',e=>{e.preventDefault();padId=e.pointerId;try{pad.setPointerCapture(e.pointerId)}catch(_){}closeSheet();padMove(e)});
pad.addEventListener('pointermove',e=>{if(e.pointerId===padId)padMove(e)});
['pointerup','pointercancel','lostpointercapture'].forEach(n=>pad.addEventListener(n,e=>{if(e.pointerId===padId){padId=null;padSet(0,0)}}));
function clearInput(){for(const k in keys)keys[k]=false;padId=null;padSet(0,0)}
$('actBtn').addEventListener('pointerdown',e=>{e.preventDefault();closeSheet();interact()});
$('actBtn').addEventListener('click',e=>{if(e.detail===0)interact()});
$('plantBtn').onclick=()=>{closeSheet();plant()};
$('scene').addEventListener('contextmenu',e=>e.preventDefault());

const codes={KeyW:'up',ArrowUp:'up',KeyS:'down',ArrowDown:'down',KeyA:'left',ArrowLeft:'left',KeyD:'right',ArrowRight:'right'};
window.addEventListener('keydown',e=>{
 if($('help').classList.contains('on')){if(e.key==='Escape')closeHelp();return}
 if(codes[e.code]){e.preventDefault();keys[codes[e.code]]=true}
 if(e.repeat)return;
 if(e.code==='KeyE'||(e.code==='Space'&&e.target.tagName!=='BUTTON')){e.preventDefault();interact()}
 if(e.code==='KeyF')plant();
 const tab={'1':'farm','2':'fish','3':'cook','4':'bag'}[e.key];if(tab)setTab(tab);
});
window.addEventListener('keyup',e=>{if(codes[e.code])keys[codes[e.code]]=false});

function openHelp(){clearInput();$('help').classList.add('on')}
function closeHelp(){$('help').classList.remove('on');try{localStorage.setItem('bth_help','1')}catch(e){}}
$('helpBtn').onclick=openHelp;$('startBtn').onclick=closeHelp;

/* ───────── 루프 ───────── */
function solid(x,y){
 const tx=Math.floor(x/TILE),ty=Math.floor(y/TILE),t=ground(tx,ty);
 if(t==='water')return true;
 if(s.house){const hx=(s.house.x+1)*TILE,hy=(s.house.y+1)*TILE;if(Math.abs(x-hx)<43&&Math.abs(y-(hy+5))<34)return true}
 if(s.plots[tx+','+ty])return false;
 const[cx,cy]=center(tx,ty),d=Math.hypot(x-cx,y-cy);
 const radius=t==='pond'?15:t==='tree'?11:t==='rock'?13:0;
 /* 이미 겹쳐 있으면 바깥으로 빠져나오는 이동은 허용 */
 return d<radius&&d<Math.hypot(s.x-cx,s.y-cy);
}
function move(dt){
 let dx=0,dy=0;
 if(keys.up||padKeys.up)dy--;if(keys.down||padKeys.down)dy++;if(keys.left||padKeys.left)dx--;if(keys.right||padKeys.right)dx++;
 moving=!!(dx||dy);if(!moving)return;
 if(casting){casting=null;toast('낚시를 그만뒀어.')}
 const l=Math.hypot(dx,dy);dx/=l;dy/=l;facing={x:dx,y:dy};walk+=dt;
 const nx=s.x+dx*145*dt,ny=s.y+dy*145*dt;
 if(!solid(nx,s.y))s.x=nx;if(!solid(s.x,ny))s.y=ny;
}
function tick(dt){
 s.time+=dt*2.4;if(s.time>=1440){s.time-=1440;s.day++;log('새로운 하루가 시작됐다.');toast('DAY '+s.day+' · 새로운 하루!')}
 for(const p of Object.values(s.plots))if(p.watered){p.stage=Math.min(3,p.stage+dt/23);if(p.stage>=3)p.watered=false}
 cooldown=Math.max(0,cooldown-dt);
 if(casting){casting.t-=dt;if(casting.t<=0)catchFish()}
 parts.forEach(p=>{p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=240*dt;p.life-=dt});parts=parts.filter(p=>p.life>0);
 floats.forEach(f=>{f.y-=24*dt;f.life-=dt});floats=floats.filter(f=>f.life>0);
 autosave+=dt;if(autosave>10){autosave=0;save(true)}
}
function save(auto){try{localStorage.setItem('bth_v03',JSON.stringify(s));if(!auto)toast('탐험 기록을 저장했어.')}catch(e){if(!auto)toast('저장 공간을 확인해줘.')}}
function load(){try{const d=JSON.parse(localStorage.getItem('bth_v03'));if(d)s={...fresh(),...d};if(s.inside){s.inside=false;if(s.house){s.x=(s.house.x+1)*TILE;s.y=(s.house.y+2)*TILE+18}}}catch(e){}}
function loop(ts){
 const dt=Math.min(.05,(ts-last)/1000||0);last=ts;clock+=dt;
 if(!document.hidden&&!$('help').classList.contains('on')&&!s.inside){move(dt);tick(dt)}
 draw(clock);
 uiT-=dt;
 if(uiT<=0){uiT=.15;render();drawMini()}
 const[icon,label]=actionUI[findTarget().kind];
 if($('actLabel').textContent!==label){$('actIcon').textContent=icon;$('actLabel').textContent=label}
 requestAnimationFrame(loop);
}
$('save').onclick=()=>save(false);
window.addEventListener('blur',()=>{clearInput();save(true)});
document.addEventListener('visibilitychange',()=>{if(document.hidden){save(true);clearInput()}});
window.addEventListener('pagehide',()=>save(true));
window.leaveHouse=leaveHouse;window.restAtHome=restAtHome;
load();render();resize();
try{if(!localStorage.getItem('bth_help'))openHelp()}catch(e){openHelp()}
requestAnimationFrame(loop);
})();
