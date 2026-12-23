import {matchRuns} from './rules.mjs?v=action92';
export const SEAL_MS=8000;
export function activeSeal(seal,now){return seal&&now<seal.until?seal.color:null;}
export const HEROES=Object.freeze([
 {id:'knight',name:'기사',attribute:'불',color:0,tint:'#d78168',popup:'FIRE BURST!'},
 {id:'mage',name:'마법사',attribute:'물',color:1,tint:'#83bed6',popup:'WATER WAVE!'},
 {id:'ranger',name:'정찰병',attribute:'풀',color:2,tint:'#a5bc7c',popup:'FOREST GATHER!'},
 {id:'cleric',name:'사제',attribute:'빛',color:3,tint:'#dfbd71',popup:'SUN CROSS!'},
 {id:'shaman',name:'주술사',attribute:'어둠',color:4,tint:'#ad91bd',popup:'MOON ECLIPSE!'},
 {id:'guardian',name:'수호자',attribute:'서리',color:5,tint:'#a0d8dc',popup:'FROST FORGE!'}
]);
export const EXTRA_PREP_SKILLS=Object.freeze([
 {name:'새벽의 세 빛',description:'무작위 가로 연속 3칸을 빛으로 변환',color:3},
 {name:'달의 낙인',description:'무작위 일반 돌 3개를 어둠으로 변환',color:4},
 {name:'빙결 정렬',description:'무작위 세로 한 줄을 같은 색끼리 정렬'}
]);
export const EXTRA_SKILLS=Object.freeze([
 {name:'태양의 십자',role:'넓은 십자',color:'#ffe29b',axis:'cross',description:'무작위 중심에서 가로·세로 십자 제거'},
 {name:'월식',role:'속성 봉인',color:'#c5a6db',axis:'seal',description:'8초 동안 무작위 속성 하나가 새로 떨어지지 않아요. 판 위의 돌과 아이템 확률은 그대로예요.'},
 {name:'서리 연성',role:'아이템 제작',color:'#b5f1ed',axis:'items',description:'바로 매치되는 자리에 우선 폭탄을 만들고 다른 무작위 자리에 십자 아이템을 만들어요.'}
]);
export function chargePartyForCells(board,cells,excludedHero=null,party=[0,1,2]){
 const gain=party.map(()=>0);
 for(const i of new Set(cells))for(let slot=0;slot<party.length;slot++)if(party[slot]!==excludedHero&&HEROES[party[slot]].color===board[i])gain[slot]+=8;
 return gain;
}
// Test only matches that actually include the bomb, not unrelated matches or blast radius.
function bombMatches(board,index,columns){
 const rules={colors:6,columns,rows:board.length/columns};
 return matchRuns(board,rules).filter(run=>run.cells.includes(index));
}
function forgePlan(board,ids,index,reserved,columns,rng){
 const masked=board.map((v,i)=>reserved.has(ids[i])?null:v);
 const normal=masked.flatMap((v,i)=>Number.isInteger(v)&&v>=0&&v<6?[i]:[]);
 if(!normal.includes(index)||normal.length<2)return null;
 masked[index]=6;
 const runs=bombMatches(masked,index,columns);
 const others=normal.filter(i=>i!==index);
 const safe=others.filter(i=>!runs.length||runs.some(run=>
  run.cells.filter(j=>j!==i&&masked[j]===run.color).length>=2));
 const choices=safe.length?safe:others;
 const cross=choices[Math.floor(rng()*choices.length)];
 return{hero:5,phase:'battle',kind:'createItems',axis:'items',cells:[index,cross],itemTypes:[6,7],index};
}
export function planExtraSkill(hero,phase,board,ids,index,reserved=new Set(),columns=6,rng=Math.random){
 if(phase==='battle'&&hero===4){
  return Number.isInteger(index)&&index>=0&&index<6?{hero,phase,kind:'seal',color:index,duration:SEAL_MS,cells:[]}:null;
 }
 if(phase==='battle'&&hero===5)return forgePlan(board,ids,index,reserved,columns,rng);
 const row=Math.floor(index/columns),col=index%columns;
 const range=board.flatMap((v,i)=>v!==null&&!reserved.has(ids[i])&&
  (i%columns===col||(hero===3&&Math.floor(i/columns)===row))?[i]:[]);
 if(phase==='prep'){
  if(hero!==5)return null;
  const cells=range.filter(i=>board[i]<6),sources=cells.slice().sort((a,b)=>(board[a]===5?-1:board[a])-(board[b]===5?-1:board[b])||a-b);
  if(cells.length<2||cells.every((i,k)=>i===sources[k]))return null;
  return{hero,phase,kind:'reorder',axis:'column',cells,sources,index};
 }
 const distance=i=>Math.abs(i%columns-col)+Math.abs(Math.floor(i/columns)-row);
 return range.length?{hero,phase,kind:'clear',axis:'cross',cells:range.sort((a,b)=>distance(a)-distance(b)),index}:null;
}
export function randomExtraTarget(hero,phase,board,ids,reserved=new Set(),rng=Math.random,columns=6){
 if(phase==='battle'&&hero===4)return Math.floor(rng()*6);
 if(phase==='battle'&&hero===5){
  const masked=board.map((v,i)=>reserved.has(ids[i])?null:v);
  const normal=masked.flatMap((v,i)=>Number.isInteger(v)&&v>=0&&v<6?[i]:[]);
  if(normal.length<2)return null;
  const preferred=normal.filter(i=>{
   const test=masked.slice();test[i]=6;
   return bombMatches(test,i,columns).length>0;
  });
  const choices=preferred.length?preferred:normal;
  return choices[Math.floor(rng()*choices.length)];
 }
 const axis=phase==='prep'?'column':EXTRA_SKILLS[hero-3].axis;
 const indices=axis==='row'?Array.from({length:Math.ceil(board.length/columns)},(_,i)=>i*columns):axis==='column'?Array.from({length:columns},(_,i)=>i):board.map((_,i)=>i);
 const valid=indices.filter(i=>planExtraSkill(hero,phase,board,ids,i,reserved,columns));
 return valid.length?valid[Math.floor(rng()*valid.length)]:null;
}
export function planExtraPrep(hero,board,ids,rng=Math.random,columns=6){
 if(hero===5){const i=randomExtraTarget(hero,'prep',board,ids,new Set(),rng,columns);return i===null?null:planExtraSkill(hero,'prep',board,ids,i,new Set(),columns);}
 const color=hero;
 if(hero===3){
  const runs=[];for(let i=0;i<board.length;i++)if(i%columns<=columns-3){const cells=[i,i+1,i+2];if(cells.every(j=>board[j]!==null&&board[j]<6)&&cells.some(j=>board[j]!==color))runs.push(cells);}
  if(!runs.length)return null;const cells=runs[Math.floor(rng()*runs.length)];return{hero,phase:'prep',kind:'convert',axis:'row',cells,color,index:cells[0]};
 }
 const candidates=board.map((_,i)=>i).filter(i=>board[i]!==null&&board[i]<6&&board[i]!==color),cells=[];
 while(candidates.length&&cells.length<3)cells.push(candidates.splice(Math.floor(rng()*candidates.length),1)[0]);
 return cells.length?{hero,phase:'prep',kind:'convert',axis:'color',cells,color,index:cells[0]}:null;
}
