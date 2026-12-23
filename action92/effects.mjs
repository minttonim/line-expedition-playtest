import {connectedShapeTrace} from './shape-trace.mjs?v=action74';
const hues=['#e69576','#a4d3e8','#a4bd82','#e1c77e','#b09cdb','#e0e6df','#ecc487','#edc88e','#f4e1a0'];
// Gameplay cues stay visible regardless of browser/OS motion preferences.
const reduced=()=>false;
export const motionTime=(action=null)=>reduced()?60:(action?400:650);
export function captureStones(board){return new Map([...board.querySelectorAll('.tile')].map(el=>[el.dataset.uid,el.getBoundingClientRect()]));}
export function animateStones(board,oldPositions,action=null){const bounds=board.getBoundingClientRect();const cells=[...board.querySelectorAll('.tile')];const first=cells[0]?.getBoundingClientRect(),second=cells[1]?.getBoundingClientRect(),row2=cells[6]?.getBoundingClientRect();const px=second&&first?second.left-first.left:bounds.width/6,py=row2&&first?row2.top-first.top:bounds.height/7;
for(const el of cells){if(action&&el.classList.contains('clearing'))continue;const now=el.getBoundingClientRect(),old=oldPositions.get(el.dataset.uid);let dx=old?old.left-now.left:0,dy=old?old.top-now.top:bounds.top-now.top-py*.7;const index=Number(el.dataset.index);if(action?.kind==='shift'){dx=action.axis==='row'?-Math.sign(action.direction)*px:0;dy=action.axis==='column'?-Math.sign(action.direction)*py:0;const affected=action.axis==='row'?Math.floor(index/6)===Math.floor(action.index/6):index%6===action.index%6;if(!affected){dx=0;dy=0;}}if(Math.abs(dx)+Math.abs(dy)<1)continue;el.style.zIndex='4';el.querySelector('img').animate(action?[{transform:`translate(${dx}px,${dy}px) scale(1)`,opacity:1},{transform:`translate(${dx*.5}px,${dy*.5}px) scale(1.12)`,opacity:1,offset:.5},{transform:'translate(0,0) scale(1)',opacity:1}]:[{transform:`translate(${dx}px,${dy}px)`,opacity:1},{transform:'translate(0,0) rotate(0deg)',opacity:1,offset:.76,easing:'linear'},{transform:'translate(0,-3px) rotate(0deg)',opacity:1,offset:.83,easing:'ease-in'},{transform:'translate(0,0) rotate(0deg)',opacity:1,offset:.90,easing:'linear'},{transform:'translate(0,-1px) rotate(0deg)',opacity:1,offset:.95},{transform:'translate(0,0) rotate(0deg)',opacity:1}],{duration:motionTime(action),easing:'cubic-bezier(.35,.05,.3,1)',fill:'none'}).onfinish=()=>el.style.zIndex='';}
if(action?.kind==='shift'&&!reduced()){let from=action.axis==='row'?Math.floor(action.index/6)*6+(action.direction>0?5:0):(action.direction>0?36:0)+action.index%6;const oldRect=[...oldPositions.values()][from];const dest=action.axis==='row'?Math.floor(action.index/6)*6+(action.direction>0?0:5):(action.direction>0?0:36)+action.index%6;const token=cells[dest]?.querySelector('img');if(oldRect&&token&&!cells[dest].classList.contains('clearing')){const ghost=token.cloneNode();ghost.className='wrap-ghost';Object.assign(ghost.style,{left:`${oldRect.left-bounds.left}px`,top:`${oldRect.top-bounds.top}px`,width:`${oldRect.width}px`,height:`${oldRect.height}px`});board.append(ghost);ghost.animate([{transform:'translate(0,0)',opacity:.9},{transform:`translate(${action.axis==='row'?Math.sign(action.direction)*px:0}px,${action.axis==='column'?Math.sign(action.direction)*py:0}px)`,opacity:0}],{duration:motionTime(action),easing:'ease-out'}).onfinish=()=>ghost.remove();}}
}
// Each edge follows the two stones that own it, including closed loops.
const linksByTile=new WeakMap();
export function connectLines(board,lines){
 const bounds=board.getBoundingClientRect(),ns='http://www.w3.org/2000/svg';
 const svg=document.createElementNS(ns,'svg');
 svg.classList.add('line-connections');
 svg.setAttribute('viewBox','0 0 '+bounds.width+' '+bounds.height);
 svg.setAttribute('aria-hidden','true');
 const tiles=new Map([...board.querySelectorAll('.tile')].map(el=>[Number(el.dataset.index),el]));
 // While the row is still sliding, follow the artwork instead of the
 // tile's destination. No per-frame layout work once movement stops.
 const segments=[];
 function align(){
  if(!svg.isConnected)return;
  const centers=new Map();
  let moving=false;
  function center(tile){
   if(!centers.has(tile)){
    const image=tile.querySelector('img');
    const travelling=image.getAnimations().some(a=>!a.animationName&&a.playState==='running');
    moving||=travelling;
    const r=(travelling?image:tile).getBoundingClientRect();
    centers.set(tile,[r.left-bounds.left+r.width/2,r.top-bounds.top+r.height/2].join(' '));
   }
   return centers.get(tile);
  }
  for(const {path,from,to} of segments){
   if(path.classList.contains('spent'))continue;
   const d='M '+center(from)+' L '+center(to);
   if(path.getAttribute('d')!==d)path.setAttribute('d',d);
  }
  if(moving)requestAnimationFrame(align);
 }
 for(const line of lines){
  if(line.recipe)svg.classList.add('recipe-connections');
  const {edges}=line.axis==='connected'?connectedShapeTrace(line.cells):
   {edges:line.cells.slice(1).map((i,k)=>[line.cells[k],i])};
  const traceMs=line.recipe?440:108;
  const sweep=Math.min(traceMs,Math.max(44,traceMs*1.5/Math.max(1,edges.length)));
  const stagger=(traceMs-sweep)/Math.max(edges.length-1,1);
  edges.forEach(([a,b],k)=>{
   const from=tiles.get(a),to=tiles.get(b);
   if(!from||!to||from.classList.contains('clearing')||to.classList.contains('clearing'))return;
   const path=document.createElementNS(ns,'path');
   segments.push({path,from,to});
   path.setAttribute('pathLength','1');
   path.style.setProperty('--connection-color',hues[line.color]||'#ffeab0');
   path.classList.add('connecting-path');
   path.style.animationDuration=sweep+'ms';
   path.style.animationDelay=(stagger*k)+'ms';
   svg.append(path);
   for(const el of [from,to]){
    if(!linksByTile.has(el))linksByTile.set(el,new Set());
    linksByTile.get(el).add(path);
   }
  });
 }
 board.append(svg);
 align();
 return svg;
}
function releaseEdges(cell){
 const links=linksByTile.get(cell);
 if(!links)return;
 for(const path of links){
  if(!path.isConnected||path.classList.contains('spent'))continue;
  path.classList.add('spent');
  path.animate([{opacity:1},{opacity:0}],{duration:88,fill:'forwards'});
 }
 linksByTile.delete(cell);
}

// Six adjoining facets cut from the actual painted stone. Each piece turns
// about its own center and drops under gravity, never rotating around the tile.
const facets=[
 ['0 0,46% 0,42% 31%,54% 48%,31% 45%,0 32%',29,24],
 ['46% 0,100% 0,100% 23%,71% 29%,54% 48%,42% 31%',62,21],
 ['100% 23%,100% 67%,75% 62%,54% 48%,71% 29%',80,45],
 ['100% 67%,100% 100%,57% 100%,51% 72%,54% 48%,75% 62%',70,73],
 ['57% 100%,0 100%,0 79%,28% 67%,54% 48%,51% 72%',38,78],
 ['0 79%,0 32%,31% 45%,54% 48%,28% 67%',21,55]
];
// Vary the fracture across neighbors but leave the painted symbol upright.
const cuts=[facets];
for(let turn=1;turn<4;turn++){
 cuts.push(cuts[turn-1].map(([clip,cx,cy])=>[
  clip.split(',').map(point=>{
   const [x,y]=point.split(' ').map(v=>parseFloat(v));
   return (100-y)+'% '+x+'%';
  }).join(','),100-cy,cx
 ]));
}
export function burst(board,indices,colors,isLine=false){
 if(reduced())return;
 const bounds=board.getBoundingClientRect();
 const hits=indices.map(index=>{
  const cell=board.querySelector('[data-index="'+index+'"]');
  if(!cell)return null;
  const image=cell.querySelector?.('img');
  const r=image?.getBoundingClientRect()||cell.getBoundingClientRect();
  return {index,cell,image,r};
 }).filter(Boolean);
 for(const {index,cell,image,r} of hits){
  releaseEdges(cell);
  // Use the on-screen center even if a swipe is still moving the stone.
  const size=Math.min(r.width,r.height);
  const x=r.left-bounds.left+(r.width-size)/2,y=r.top-bounds.top+(r.height-size)/2;
  const color=colors[index],power=isLine?1.18:1;
  const src=image?.currentSrc||image?.src||'assets/stone-'+color+(color>=6?'-v2':color===4?'-unified-v4':'-unified-v1')+'.png';
  for(const [j,[clip,cx,cy]] of cuts[(index+color)%4].entries()){
   const bit=document.createElement('img');
   bit.src=src;
   bit.alt='';bit.className='gem-shard';bit.dataset.color=color;
   Object.assign(bit.style,{left:x+'px',top:y+'px',width:size+'px',height:size+'px',
    transformOrigin:cx+'% '+cy+'%',clipPath:'polygon('+clip+')'});
   const variation=((index*13+j*7)%11)/10;
   const dx=(cx-50)*.01*size*power*(.60+variation*.24);
   const dy=((cy-50)*.007-.26-variation*.1)*size*power;
   const spin=(cx<50?-1:1)*(16+variation*27);
   const frame=(t,scale,opacity)=>({
    transform:'translate('+dx*t+'px,'+(dy*t+size*.58*t*t)+'px) rotate('+spin*t+'deg) scale('+scale+')',opacity
   });
   board.append(bit);
   bit.animate([frame(0,1,1),{...frame(.46,.93,1),offset:.32},
    {...frame(.77,.62,.67),offset:.63},frame(1,.22,0)],
    {duration:(isLine?345:300)+variation*34,fill:'both'}).onfinish=()=>bit.remove();
  }
 }
}
export function projectile(scene,hero,enemy,color,isLine){const bounds=scene.getBoundingClientRect(),a=hero.getBoundingClientRect(),b=enemy.getBoundingClientRect();const x=a.left-bounds.left+a.width*.8,y=a.top-bounds.top+a.height*.43,ex=b.left-bounds.left+b.width*.35,ey=b.top-bounds.top+b.height*.4;const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.classList.add('attack-trail');svg.setAttribute('viewBox',`0 0 ${bounds.width} ${bounds.height}`);const path=document.createElementNS(svg.namespaceURI,'path');path.setAttribute('d',`M ${x} ${y} Q ${(x+ex)/2} ${Math.min(y,ey)-10} ${ex} ${ey}`);path.setAttribute('fill','none');path.setAttribute('stroke',hues[color]);path.setAttribute('stroke-width',isLine?'7':'4');path.setAttribute('pathLength','100');path.setAttribute('stroke-linecap','round');path.style.strokeDasharray='25 100';path.animate([{strokeDashoffset:25,opacity:0},{strokeDashoffset:0,opacity:.8,offset:.3},{strokeDashoffset:-100,opacity:0}],{duration:280,easing:'ease-in'});svg.append(path);scene.append(svg);setTimeout(()=>svg.remove(),320);const spark=document.createElement('i');spark.className='impact-mark';spark.style.color=hues[color];spark.style.left=`${ex}px`;spark.style.top=`${ey}px`;spark.textContent='✦';scene.append(spark);spark.animate([{transform:'translate(-50%,-50%) scale(0)',opacity:0},{transform:`translate(-50%,-50%) scale(${isLine?2.3:1.5})`,opacity:1,offset:.7},{transform:'translate(-50%,-50%) scale(1.7)',opacity:0}],{duration:360,delay:130,easing:'ease-out'}).onfinish=()=>spark.remove();}
export function phaseAnnouncement(game,title,subtitle){game.querySelector('.phase-announcement')?.remove();const el=document.createElement('div');el.className='phase-announcement';const small=document.createElement('small'),strong=document.createElement('strong'),p=document.createElement('p');small.textContent=title==='준비 페이즈'?'PREPARATION':'BATTLE START';strong.textContent=title;p.textContent=subtitle;el.append(small,strong,p);game.append(el);setTimeout(()=>el.remove(),1200);}
export function countdown(game,number,prep){let el=game.querySelector('.phase-countdown');if(number<=0){el?.remove();return;}if(!el){el=document.createElement('div');el.className='phase-countdown';game.append(el);}el.classList.toggle('prep',prep);el.textContent=number;el.animate([{transform:'translate(-130%,-50%) scale(1.45)',opacity:0},{transform:'translate(-50%,-50%) scale(1)',opacity:1,offset:.25},{transform:'translate(130%,-50%) scale(.9)',opacity:0}],{duration:900,easing:'ease-out'});}

export function actionAnnouncement(scene,label){scene.querySelector('.action-announcement')?.remove();const el=document.createElement('div');el.className='action-announcement '+label.replace('!','').toLowerCase();el.textContent=label;scene.append(el);setTimeout(()=>el.remove(),1500);return el;}
