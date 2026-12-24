import {connectedShapeTrace} from './shape-trace.mjs?v=action97';

// Capture identities before the next swipe. Never infer a hit from pixels.
export function blastPlan(found,ids,owner,columns){
 const timing=new Map(),origins=[];
 for(const {index,type,cells} of found.items){
  if(type>1||!owner.has(ids[index]))continue;
  origins.push({uid:ids[index],type});
  for(const i of cells){
   const uid=ids[i];
   if(!owner.has(uid))continue;
   const distance=Math.abs(Math.floor(i/columns)-Math.floor(index/columns))+Math.abs(i%columns-index%columns);
   timing.set(uid,Math.min(distance,timing.get(uid)??Infinity));
  }
 }
 return {timing,origins};
}
export function timeBlasts(steps,{timing}){
 if(!timing.size)return steps;
 const next=[];
 for(const [beat,step] of steps.entries())for(const hit of step){
  const at=timing.get(hit.uid)??beat;
  (next[at]??=[]).push(hit);
 }
 return Array.from(next,slot=>slot||[]);
}

const palettes=[
 ['#ff7748','#fff3b0'],['#158fff','#caffff'],['#53de63','#eaffb0'],
 ['#ffad21','#fffbc3'],['#ab56ff','#faeaff'],['#25dce8','#eaffff']
];
// Each compositing mode shares one surface across simultaneous hits.
const layers=new WeakMap();
const lightLayers=new WeakMap();
function paint(board,fn,light=false){
 const pool=light?lightLayers:layers;
 let layer=pool.get(board);
 if(layer?.canvas.isConnected){layer.jobs.push(fn);return}
 const canvas=document.createElement('canvas');
 canvas.className=light?'board-fx link-light':'board-fx';
 canvas.setAttribute('aria-hidden','true');
 board.append(canvas);
 const ctx=canvas.getContext('2d');
 layer={canvas,jobs:[fn]};
 pool.set(board,layer);
 function frame(){
  if(!canvas.isConnected)return;
  const rect=board.getBoundingClientRect(),dpr=Math.min(2,window.devicePixelRatio||1);
  const w=Math.round(rect.width*dpr),h=Math.round(rect.height*dpr);
  if(w!==canvas.width||h!==canvas.height){canvas.width=w;canvas.height=h}
  ctx.setTransform(dpr,0,0,dpr,0,0);
  ctx.clearRect(0,0,rect.width,rect.height);
  g=ctx;
  const now=performance.now();
  layer.jobs=layer.jobs.filter(job=>job(now,rect));
  if(layer.jobs.length)requestAnimationFrame(frame);
  else{canvas.remove();pool.delete(board)}
 }
 requestAnimationFrame(frame);
}
function tile(board,uid){return board.querySelector('.tile[data-uid="'+uid+'"]')}
// Wait for the travel that was already underway when the match was claimed.
// A second swipe may start a new match, but cannot extend this wait indefinitely.
function travel(node){
 const a=node.travel;
 return a&&a.playState!=='finished'&&a.playState!=='idle'?a:null;
}
export function landing(board,groups){
 const ids=new Set(groups.filter(group=>!group.item&&group.ids.length>1).flatMap(group=>group.ids));
 if(!ids.size)return null;
 const flights=[];
 for(const node of board.querySelectorAll('.tile')){
  if(ids.has(node.dataset.uid)&&travel(node))flights.push(node.travel);
 }
 return flights.length?Promise.allSettled(flights.map(a=>a.finished)):null;
}
// One beat per new stone. A closing edge lights with the stone that closes it.
// Opt-in slow playback for examining the link and trailing pops.
export const LINK_SPEED=new URLSearchParams(globalThis.location?.search).get('speed')==='12' ? 0.12 : 1;
export const LINK_BEAT_MS=60/LINK_SPEED;
const LEAD=2;
export const FIRST_POP_MS=LEAD*LINK_BEAT_MS;
// One timeline per match. Interpolate only up to the next actual burst so
// slow frames cannot make the light run ahead of the stones being removed.
export function linkPhase(count,clock,now){
 const last=count-1;
 const position=clock.beat<0?Math.min(LEAD,(now-clock.start)/LINK_BEAT_MS)
   :LEAD+clock.beat+cl((now-clock.at)/LINK_BEAT_MS);
 const progress=Math.min(last,Math.max(0,position));
 const fade=clock.beat<0?0:cl((position-Math.max(last,LEAD))/Math.max(1,Math.min(LEAD,last)));
 return {progress,brightness:1-.9*fade};
}
export function linkTiming(count){
 const duration=Math.max(0,count-1)*LINK_BEAT_MS;
 return {duration,previewMs:FIRST_POP_MS,pulseMs:100/LINK_SPEED,
  lag:Array.from({length:count},(_,j)=>Math.max(0,j*LINK_BEAT_MS-40/LINK_SPEED)),
  progress:elapsed=>cl(elapsed/Math.max(1,duration))};
}
// The first burst is shared even when the lines have different lengths.
// A stone can participate in a second match while the first is still glowing.
const linksByStone=new WeakMap();
function updateTip(node,owners){
 const brightness=Math.max(0,...owners.values());
 node.classList.toggle('link-tip',brightness>0);
 if(brightness>0)node.style.setProperty('--tip-brightness',String(brightness));
 else node.style.removeProperty('--tip-brightness');
}
export function linkStones(board,group,columns,clock){
 const {edges,order}=group.trace??connectedShapeTrace(group.cells,columns);
 if(!edges.length)return;
 const nodes=new Map(group.cells.map((i,j)=>[i,tile(board,group.ids[j])]));
 const [tint,core]=palettes[group.color]||palettes[3];
 const timing=linkTiming(order.length);
 const position=new Map(order.map((cell,j)=>[cell,j]));
 const segments=edges.map(([i,j])=>{
  const a=position.get(i),b=position.get(j);
  return {i:a<b?i:j,j:a<b?j:i,beat:Math.max(a,b)-1};
 });
 const {lag,pulseMs:sizeTime}=timing;
 const owner=Symbol('connection');
 const lit=new Set();
 const endpoint=nodes.get(order.at(-1));
 let highlighting=true,head=null;
 function release(node){
  if(!lit.delete(node))return;
  const owners=linksByStone.get(node);
  owners.delete(owner);
  updateTip(node,owners);
  if(!owners.size){
   node.classList.remove('link-lit');
   linksByStone.delete(node);
  }
 }
 function endHighlight(){
  if(!highlighting)return;
  highlighting=false;
  // The last stone keeps its own light even after its last beam disappears.
  for(const node of lit)if(node!==endpoint)release(node);
 }
 function tip(next,brightness){
  if(head===next&&(!next||linksByStone.get(next)?.get(owner)===brightness))return;
  for(const node of new Set([head,next])){
   const owners=linksByStone.get(node);
   if(!owners?.has(owner))continue;
   owners.set(owner,node===next?brightness:0);
   updateTip(node,owners);
  }
  head=next;
 }
 for(const [j,i] of order.entries()){
  const node=nodes.get(i);
  if(!node||node.classList.contains('blast-source')||node.classList.contains('blast-target'))continue;
  node.style.setProperty('--link-lag',lag[j]+'ms');
  node.style.setProperty('--link-time',sizeTime+'ms');
  node.style.setProperty('--link-tint',tint);
  if(!linksByStone.has(node))linksByStone.set(node,new Map());
  linksByStone.get(node).set(owner,0);
  lit.add(node);
  node.classList.add('link-lit');
 }
 paint(board,(now,rect)=>{
  // Only surviving endpoints can draw a beam. Track the tip by stone identity.
  const {progress,brightness}=linkPhase(order.length,clock,now);
  const points=new Map(),elapsed=now-clock.start;
  const front=order[Math.round(progress)];
  const size=rect.width/columns/54;
  if(clock.beat>=0&&progress===order.length-1)endHighlight();
  let live=0;
  for(const [j,i] of order.entries()){
   const node=nodes.get(i);
   if(!node?.isConnected||node.classList.contains('clearing')){release(node);continue}
   live++;
   if(node.classList.contains('in-preview')||travel(node))continue;
   const r=node.getBoundingClientRect();
   const x=r.left+r.width/2-rect.left,y=r.top+r.height/2-rect.top;
   points.set(i,{idx:Number(node.dataset.index),x,y});
   if(!highlighting&&node!==endpoint)continue;
   const local=(elapsed-lag[j])/sizeTime;
   const strength=node===endpoint?brightness:1;
   const amp=cl(local*2.14)*(.54+.46*sin(PI*cl(local)));
   glow(x,y+5*size,20*size,tint,amp*.39*strength);
   glow(x,y,17*size,group.color===1?'#48dcff':core,(.38+.52*cl(1-Math.abs(progress-j)*2))*cl(1+(progress-j)*4)*strength);
  }
  if(live<2&&!lit.has(endpoint)){endHighlight();return false}
  const focus=points.get(front);
  tip(focus?nodes.get(front):null,brightness);
  if(focus&&head?.classList.contains('link-tip')){
   glow(focus.x,focus.y,30*size,tint,.55*brightness);
   glow(focus.x,focus.y,13*size,core,.68*brightness);
   if(progress===order.length-1)glow(focus.x,focus.y,22*size,core,brightness*brightness);
  }
  for(const {i,j,beat} of segments){
   if(progress<=beat)continue;
   const a=points.get(i),b=points.get(j);
   if(!a||!b)continue;
   const row=Math.floor(a.idx/columns),col=a.idx%columns;
   const dr=Math.floor(b.idx/columns)-row,dc=b.idx%columns-col;
   if(Math.abs(dr)+Math.abs(dc)!==1)continue;
   const len=Math.abs(dc?b.x-a.x:b.y-a.y);
   const part=cl(progress-beat);
   g.save();g.translate(a.x,a.y);g.rotate(Math.atan2(dr,dc));g.scale(size,size);
   const beam=g.createLinearGradient(0,-9,0,9);
   for(const [p,color] of [[0,tint+'00'],[.31,tint+'48'],[.425,tint+'cf'],[.465,core],[.535,core],[.575,tint+'cf'],[.69,tint+'48'],[1,tint+'00']])beam.addColorStop(p,color);
   g.fillStyle=beam;g.fillRect(0,-9,len*part/size,18);
   if(highlighting&&part<1)glow(len*part/size,0,22,core,1);
   g.restore();
  }
  return true;
 },true);
}
export function fireItems(board,plan,interval,columns,rows){
 if(!plan.origins.length)return;
 const bounds=board.getBoundingClientRect(),start=performance.now();
 const targets=plan.origins.map(({uid,type})=>{
  const el=tile(board,uid),r=el.getBoundingClientRect(),idx=Number(el.dataset.index);
  const row=Math.floor(idx/columns),col=idx%columns;
  const first=board.querySelector('.tile[data-index="0"]').getBoundingClientRect();
  const dx=board.querySelector('.tile[data-index="1"]').getBoundingClientRect().left-first.left;
  const dy=board.querySelector('.tile[data-index="'+columns+'"]').getBoundingClientRect().top-first.top;
  return {type,x:r.left+r.width/2-bounds.left,y:r.top+r.height/2-bounds.top,dx,dy,
   image:el.querySelector('img'),limits:[columns-col-1,rows-row-1,col,row]};
 });
 paint(board,now=>{
  let active=false;
  for(const hit of targets){
   const {x,y,dx,dy,type,image,limits}=hit;
   const age=(now-start)*(60/interval);
   if(age>=(type===0?352:60*(Math.max(...limits)+1.6)))continue;
   active=true;g.save();g.translate(x,y);g.scale(dx/54.25,dy/46.83);
   if(type===0)wave(0,0,age);
   else if(image.naturalWidth)fireCross(0,0,age,image,limits);
   g.restore()
  }
  return active;
 })
}

const PI=Math.PI,TAU=PI*2,{sin,cos,max,min}=Math,cl=x=>max(0,min(1,x)),ease=x=>1-(1-cl(x))**2;
let g;
function gradient(x,y,r,stops){const f=g.createRadialGradient(x,y,0,x,y,r);for(let i=0;i<stops.length;i+=2)f.addColorStop(stops[i],stops[i+1]);return f}
function glow(x,y,r,c,a=1){if(a<=0)return;g.save();g.globalAlpha*=cl(a);g.globalCompositeOperation='lighter';g.fillStyle=gradient(x,y,r,[0,c,.46,c+'85',1,c+'00']);g.fillRect(x-r,y-r,r*2,r*2);g.restore()}
function brush(x,y,angle,length,w,bend,colors,alpha=1){
 if(length<1||alpha<=0)return;g.save();g.translate(x,y);g.rotate(angle);g.globalAlpha*=cl(alpha);
 const grad=g.createLinearGradient(0,0,length,0);colors.forEach((c,i)=>grad.addColorStop(i/(colors.length-1),c));g.fillStyle=grad;
 g.beginPath();g.moveTo(0,0);g.bezierCurveTo(length*.28,bend-w*.2,length*.67,bend-w,length,0);
 g.bezierCurveTo(length*.72,bend+w*.32,length*.42,bend+w*.45,0,0);g.fill();g.restore()
}

function puff(x,y,rx,ry,angle,colors){
 g.save();g.translate(x,y);g.rotate(angle);g.scale(rx,ry);
 const mix=g.createRadialGradient(-.32,-.4,.03,-.12,-.14,1.16);
 for(let i=0;i<colors.length;i++)mix.addColorStop(i/(colors.length-1),colors[i]);
 g.fillStyle=mix;g.beginPath();g.moveTo(-.98,.18);g.bezierCurveTo(-1.25,-.47,-.59,-1.12,.07,-1);g.bezierCurveTo(.67,-1.03,1.17,-.5,.94,.06);
 g.bezierCurveTo(1.03,.75,.36,1.13,-.23,.93);g.bezierCurveTo(-.63,.92,-.98,.59,-.98,.18);g.fill();
 g.restore()
}
function wave(x,y,age){
 if(age<0||age>=352)return;
 const stage=cl(age/352),exp=ease(age/165),drift=ease(age/317);
 g.save();g.translate(x,y);g.scale(1,.91);
 const smoke=['#a76440','#753c2a','#4e3130','#2e262f'];
 const red=['#ffce57','#ff8022','#f0430e','#992512'];


 // The outer billows split and rise as the hot core burns out.
 const clouds=[[-52,-50,24],[-17,-60,23],[23,-52,30],[54,-40,20],[65,-14,20],[58,25,23],[43,53,28],[11,58,23],[-27,46,29],[-54,39,23],[-65,6,21],[-60,-20,20]];
 for(const [i,[a,b,r]] of clouds.entries()){
  let v=cl((age-118-22*sin(i*5))/209),sz=r*(.29+exp*.78)*(1-.54*v);
  const dist=.18+.74*exp+.27*drift,dx=a*dist,dy=b*dist-v*(12+11*sin(i));
  g.globalAlpha=(1-v*v)*cl(age/48);
  puff(dx,dy,sz,sz*.91,i+v*1.2,smoke);
  puff(dx+sz*.42,dy-sz*.57,sz*.55,sz*.55,i+v,smoke);
 }
 g.globalAlpha=1;
 const fade=1-cl((age-123)/133),hot=ease((age+8)/122);
 const s=(.24+.79*hot)*(.64+.36*fade);
 g.save();g.scale(s,s);g.globalAlpha=fade;
 puff(0,0,69,65,.2,red);
 const lobes=[[-43,-28,26],[-22,-46,28],[14,-41,37],[44,-34,21],[54,0,21],[40,30,26],[18,44,24],[-13,38,32],[-50,32,23],[-54,4,23]];
 for(let i=0;i<lobes.length;i++){
  const [a,b,r]=lobes[i],angle=Math.atan2(b,a);
  const d=.83+.24*ease(age/(90+30*sin(i*5))),v=cl((age-130-22*sin(i*3))/106);
  g.globalAlpha=1-v;
  puff(d*a,d*b-v*16,r*(1-v*.3),r*.94,i+stage,red);
 }
 function spurt(a,r,w,lean){
  g.save();g.rotate(a);
  let m=g.createLinearGradient(17,0,r,0);
  m.addColorStop(0,'#ffdb38');m.addColorStop(.6,'#ff7a09');m.addColorStop(1,'#db340b');
  g.fillStyle=m;g.beginPath();g.moveTo(14,-w);g.quadraticCurveTo(r*.72,-w*.5,r,lean);g.quadraticCurveTo(r*.67,1+lean,r*.56,w*.67);g.quadraticCurveTo(r*.59,w*.31,12,w);g.fill();g.restore()
 }
 g.globalAlpha=fade;
 for(const [a,r,w,l] of [[-2.51,104,19,3],[-1.76,82,14,-7],[-.76,106,14,8],[.12,90,15,-4],[.81,99,16,3],[1.88,82,13,-3],[2.43,108,16,1],[3.08,86,12,2]]) spurt(a,r*(.6+.42*fade),w,l);
 const core=new Path2D('M-64 4Q-41 0 -56 -25Q-42 -12 -31 -18Q-42 -34 -20 -52Q-26 -31 -10 -35Q-7 -49 21 -57Q5 -40 15 -28Q23 -17 38 -34Q36 -28 31 -18Q46 -21 59 -37Q53 -14 42 -7Q58 -6 66 12Q50 5 44 16Q58 33 42 49Q43 33 27 31Q16 36 23 54Q-3 43 -2 33Q-20 35 -23 49Q-38 43 -31 29Q-47 25 -52 35Q-55 16 -38 13Q-53 11 -64 4Z');
 g.save();g.rotate(-.18+.26*stage);g.scale(.94+.09*sin(age/27),1.06-.15*stage);g.globalAlpha=fade;
 g.fillStyle=gradient(-4,-5,64,[0,'#fff97c',.42,'#ffdb3b',.77,'#ff9610',1,'#ff6407']);g.fill(core);
 g.scale(1.16-.36*stage,1.12-.48*stage);
 g.globalAlpha=1-cl((age-107)/99);
 g.fillStyle=gradient(1,0,46,[0,'#fffde6',.5,'#fff78c',1,'#ffce27']);
 g.fill(new Path2D('M-60 -33Q-22 -12 -13 -15L-15 -35Q-5 -16 1 -18L18 -49Q11 -22 17 -13Q25 -10 43 -20L24 -3L53 7Q26 5 18 11L37 39Q12 22 5 21L1 37Q-5 20 -14 17L-46 28L-23 7L-41 1L-22 -3Z'));
 g.restore();
 g.restore();
 if(age<66)glow(0,0,59,'#ffb128',1-age/66);
 g.restore()
}
function fireCross(x,y,age,image,limits){
 if(age<0)return;
 const u=age/60;
 for(let i=0;i<4;i++){
  const end=limits[i];if(!end)continue;
  const dx=i%2?46.83:54.25;
  const a=i*PI/2,fade=1-cl((u-end-.12)/1.45),d=min(u,end+.15)*dx+30*(1-cl(u));
  if(fade<=0)continue;
  g.save();g.translate(x,y);g.rotate(a);g.globalAlpha=fade;
  const trail=max(0,d-69);g.translate(trail,0);const l=d-trail;
  const grad=g.createLinearGradient(0,-15,0,15);
  for(const [n,c] of [[0,'#ff3d0000'],[.33,'#ff4b1988'],[.48,'#fff072'],[.55,'#fff2ac'],[.85,'#ff440044'],[1,'#ff4d0000']])grad.addColorStop(n,c);
  g.beginPath();g.moveTo(0,2);g.quadraticCurveTo(l*.59,2,l-4,-16);g.lineTo(l-4,15);g.quadraticCurveTo(l*.63,4,0,2);g.fillStyle=grad;g.fill();
  brush(0,3,-.07,l,10,-4,['#ff700c00','#ff9a38','#fff9a6','#ffe168']);
  brush(l*.08,4,0,l*.87,6,6,['#ff681800','#ff951c','#ffdc5a']);
  brush(l*.32,-5,0,l*.67,5,-6,['#ffa42b00','#ff891e','#ff562700']);
  glow(l-12,0,26,'#ff8f22',.94);g.translate(l,0);g.rotate(PI/2);g.scale(fade,fade);
  g.drawImage(image,57,0,61,55,-14,-15,28,25);g.restore();
 }
 glow(x,y,44,'#ffa426',1-cl(age/252));glow(x,y,16,'#fff09a',1-cl(age/162));
 if(age<124){
 g.save();g.translate(x,y);g.scale(1.26*(1-cl(age/126)),1.26*(1-cl(age/126)));g.beginPath();g.arc(0,0,14,0,TAU);g.clip();g.drawImage(image,51,51,74,74,-15,-15,30,30);g.restore()
 }
}
