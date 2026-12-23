export function showWave(board,path){
 const layer=document.createElement('div');
 layer.className='puzzle-vfx-layer water-path';
 const br=board.getBoundingClientRect(),parent=board.parentElement;
 const pr=parent.getBoundingClientRect();
 Object.assign(layer.style,{left:br.left-pr.left+'px',top:br.top-pr.top+'px',width:br.width+'px',height:br.height+'px'});
 const coords=path.map(i=>{
  const r=board.querySelector('[data-index="'+i+'"]').getBoundingClientRect();
  return [r.left-br.left+r.width/2,r.top-br.top+r.height/2];
 });
 const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');
 const trail=document.createElementNS(ns,'path');
 // Round each turn while keeping the crest near the center of every target.
 let d='M'+coords[0].join(' ');
 for(let k=1;k<coords.length-1;k++){
  const [x,y]=coords[k];
  const towards=([tx,ty])=>[x+(tx-x)*.18,y+(ty-y)*.18].join(' ');
  d+=' L'+towards(coords[k-1])+' Q'+x+' '+y+' '+towards(coords[k+1]);
 }
 trail.setAttribute('d',d+' L'+coords.at(-1).join(' '));
 trail.setAttribute('pathLength','1');
 svg.append(trail);
 const crest=document.createElement('img');
 crest.src='assets/fx-wave-crest-v1.png';crest.alt='';
 layer.append(svg,crest);parent.append(layer);
 const travel=(path.length-1)*80;
 const run=180+travel+230;
 trail.animate([{strokeDashoffset:1},{strokeDashoffset:1,offset:130/run},
  {strokeDashoffset:0,offset:(180+travel)/run},{strokeDashoffset:0,opacity:0}],{duration:run,fill:'both'});
 const frames=coords.map(([x,y],k)=>({left:x+'px',top:y+'px',opacity:1,offset:(180+80*k)/run}));
 crest.animate([{...frames[0],opacity:0,offset:0},...frames,
  {...frames.at(-1),opacity:0,offset:1}],{duration:run,fill:'both'});
 setTimeout(()=>layer.remove(),run+20);
}

function flash(host,klass,frames,ms,delay=0){
 const fx=document.createElement('div');
 fx.className='puzzle-vfx-layer '+klass;
 host.append(fx);
 const a=fx.animate(frames,{duration:ms,delay,easing:'ease-out',fill:'both'});
 a.onfinish=()=>fx.remove();
 return fx;
}

export function showRadiance(board,{index,rays}){
 const rect=board.getBoundingClientRect();
 const center=i=>{
  const r=board.querySelector('[data-index="'+i+'"]').getBoundingClientRect();
  return [r.left-rect.left+r.width/2,r.top-rect.top+r.height/2];
 };
 const [x,y]=center(index);
 const parent=board.parentElement,pr=parent.getBoundingClientRect();
 const layer=flash(parent,'radiant-x',[
  {opacity:0},{opacity:1,offset:.14},{opacity:1,offset:.64},{opacity:0}
 ],720);
 Object.assign(layer.style,{left:rect.left-pr.left+'px',top:rect.top-pr.top+'px',width:rect.width+'px',height:rect.height+'px'});
 layer.style.setProperty('--cx',x+'px');
 layer.style.setProperty('--cy',y+'px');
 // Aim at actual tile centers even when the board stretches on a tall phone.
 for(const ray of rays){
  if(!ray.length)continue;
  const [ex,ey]=center(ray.at(-1));
  const beam=document.createElement('i');
  beam.style.width=(Math.hypot(ex-x,ey)+rect.width*.05)+'px';
  beam.style.rotate=Math.atan2(ey-y,ex-x)+'rad';
  layer.append(beam);
  const reach=(80+65*ray.length)/550;
  beam.animate([{transform:'scale(0,.25)'},{transform:'scale(1,1.2)',offset:reach},
   {transform:'scale(1,1)',offset:.64},
   {transform:'scale(1,.1)'}],{duration:550,delay:100,fill:'both'});
 }
 const core=document.createElement('b');
 layer.append(core);
 core.animate([{transform:'scale(.12)'},{transform:'scale(1.1)',offset:.44},
  {transform:'scale(.8)',opacity:0}],{duration:560,fill:'both'});
 core.animate(['0% 0%','100% 0%','0% 100%','100% 100%','100% 100%'].map(backgroundPosition=>
  ({backgroundPosition,easing:'steps(1,end)'})),{duration:560,fill:'both'});
}

export function showEclipse(board,cells,source){
 for(const [k,i] of cells.entries()){
  const tile=board.querySelector('[data-index="'+i+'"]');
  const delay=k*160/cells.length;
  const orb=flash(tile,'moon-source',[
   {opacity:1,transform:'scale(1)'},{opacity:1,offset:.32},{opacity:0,transform:'scale(.05) rotate(-36deg)'}],310,delay);
  orb.style.backgroundImage='url('+source+')';
  flash(tile,'moon-ring',[
   {opacity:0,transform:'scale(.6) rotate(-70deg)'},{opacity:1,transform:'scale(1.1)',offset:.32},
   {opacity:0,transform:'scale(.68) rotate(135deg)'}],620,delay);
 }
}

export function showBond(board,cells,trigger=false){
 const targets=cells.map(i=>board.querySelector('[data-index="'+i+'"]'));
 const origin=board.getBoundingClientRect();
 const [a,b]=targets.map(tile=>{
  const r=tile.getBoundingClientRect();
  return [r.left-origin.left+r.width/2,r.top-origin.top+r.height/2];
 });
 const dx=b[0]-a[0],dy=b[1]-a[1];
 const fx=flash(board,'frost-link',[
  {opacity:.1,scale:'0 1'},{opacity:1,scale:'1 1',offset:.32},{opacity:.85,offset:.66},{opacity:0,scale:'1 .2'}
 ],trigger?380:630);
 Object.assign(fx.style,{left:a[0]+'px',top:a[1]+'px',width:Math.hypot(dx,dy)+'px',rotate:Math.atan2(dy,dx)+'rad'});
 if(trigger)for(const tile of targets)flash(tile,'ice-shock',[
  {transform:'scale(.42)',opacity:1},{opacity:.9,offset:.35},{transform:'scale(2.9)',opacity:0}
 ],410);
}

export function renderDeck(party,skills){
 const labels=['불 전체 제거','물결 제거','풀 족보 조립','X자 제거','한 색 → 어둠','폭탄 두 곳 연결'];
 const area=document.querySelector('.deck-notes');
 area.replaceChildren();
 for(const [slot,id] of party.entries()){
  const p=document.createElement('p'),b=document.createElement('b');
  b.textContent=skills[slot].name;p.append(b,skills[slot].description);area.append(p);
  const card=document.querySelector('#card'+slot);
  let tag=card.querySelector('.skill-label');
  if(!tag){tag=document.createElement('div');tag.className='skill-label';card.append(tag);}
  tag.textContent=labels[id];
 }
 const current=party.join();
 for(const [id,deck] of [['tryTrio','3,4,5'],['tryRanger','3,2,5'],['tryOriginal','0,1,2']]){
  document.getElementById(id).setAttribute('aria-pressed',String(current===deck));
 }
}
