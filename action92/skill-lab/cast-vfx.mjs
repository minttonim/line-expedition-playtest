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

export function showSeal(board,stone){
 const layer=document.createElement('div'),orb=document.createElement('img');
 layer.className='puzzle-vfx-layer eclipse';
 orb.src=stone;orb.alt='';
 const ring=document.createElement('img');
 ring.src='assets/fx-eclipse-ring-v1.png';ring.alt='';ring.className='seal-ring';
 layer.append(orb,ring);board.append(layer);
 ring.animate([
  {transform:'scale(.42) rotate(-75deg)',opacity:0},
  {transform:'scale(1.06) rotate(-10deg)',opacity:1,offset:.22},
  {transform:'scale(.96) rotate(85deg)',opacity:1,offset:.6},
  {transform:'scale(.14) rotate(200deg)',opacity:0}
 ],{duration:1050,fill:'both'});
 orb.animate([
  {transform:'scale(.45)',opacity:0},
  {transform:'scale(1.1)',opacity:1,offset:.19},
  {transform:'scale(.92)',opacity:1,offset:.55},
  {transform:'scale(.08) rotate(105deg)',opacity:0,offset:.86},
  {transform:'scale(0)',opacity:0}
 ],{duration:1050,fill:'both'});
 setTimeout(()=>layer.remove(),1100);
}

export function renderSeal(card,seal,remaining,stone,attribute){
 let badge=card.querySelector('.seal-badge');
 if(remaining<=0){badge?.remove();return;}
 if(!badge){
  badge=document.createElement('div');badge.className='seal-badge';
  const img=document.createElement('img');img.alt='';
  badge.append(img,document.createElement('b'));card.append(badge);
 }
 if(badge.dataset.color!==String(seal.color)){
  badge.dataset.color=seal.color;
  badge.querySelector('img').src=stone;
 }
 const seconds=Math.ceil(remaining/1000);
 const text=attribute+' '+seconds+'초';if(badge.lastChild.textContent!==text)badge.lastChild.textContent=text;
 badge.title=attribute+' 봉인 중';
 card.setAttribute('aria-label',card.getAttribute('aria-label')+' · '+badge.title+' '+seconds+'초');
}
