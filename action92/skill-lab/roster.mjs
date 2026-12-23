import {matchRuns} from './rules.mjs?v=action92';
export const HEROES=Object.freeze([
 {id:'knight',name:'기사',attribute:'불',color:0,tint:'#d78168',popup:'FIRE BURST!'},
 {id:'mage',name:'마법사',attribute:'물',color:1,tint:'#83bed6',popup:'WATER WAVE!'},
 {id:'ranger',name:'정찰병',attribute:'풀',color:2,tint:'#a5bc7c',popup:'FOREST GATHER!'},
 {id:'cleric',name:'사제',attribute:'빛',color:3,tint:'#dfbd71',popup:'RADIANT X!'},
 {id:'shaman',name:'주술사',attribute:'어둠',color:4,tint:'#ad91bd',popup:'MOON ECLIPSE!'},
 {id:'guardian',name:'수호자',attribute:'서리',color:5,tint:'#a0d8dc',popup:'TWIN BOMBS!'}
]);
export const EXTRA_PREP_SKILLS=Object.freeze([
 {name:'새벽의 세 빛',description:'무작위 가로 연속 3칸을 빛으로 변환',color:3},
 {name:'달의 낙인',description:'무작위 일반 돌 3개를 어둠으로 변환',color:4},
 {name:'빙결 정렬',description:'무작위 세로 한 줄을 같은 색끼리 정렬'}
]);
export const EXTRA_SKILLS=Object.freeze([
 {name:'빛의 교차',role:'X자 제거',color:'#ffe29b',axis:'diagonal',description:'판 중앙에서 네 방향으로 빛이 뻗어 X자로 최대 11칸을 터뜨려요. 경로에 있는 아이템도 발동해요.'},
 {name:'개기월식',role:'속성 변환',color:'#c5a6db',axis:'eclipse',description:'일반 돌 한 색을 모두 어둠으로 바꿔요. 바로 연결되는 색을 우선해요.'},
 {name:'쌍둥이 빙폭탄',role:'연동 폭탄 제작',color:'#b5f1ed',axis:'items',description:'떨어진 두 자리에 빙폭탄을 만들어요. 하나가 매치나 폭발에 닿으면 두 곳 모두 3×3으로 터져요.'}
]);
export function chargePartyForCells(board,cells,excludedHero=null,party=[0,1,2]){
 const gain=party.map(()=>0);
 for(const i of new Set(cells))for(let slot=0;slot<party.length;slot++)if(party[slot]!==excludedHero&&HEROES[party[slot]].color===board[i])gain[slot]+=8;
 return gain;
}
const normal=v=>Number.isInteger(v)&&v>=0&&v<6;
const mask=(board,ids,reserved)=>board.map((v,i)=>reserved.has(ids[i])?null:v);
const pick=(choices,rng)=>choices.length?choices[Math.floor(rng()*choices.length)]:null;
function formsMatch(board,cells,value,columns){
 const test=board.slice();
 for(const i of cells)test[i]=value;
 return matchRuns(test,{colors:6,columns,rows:board.length/columns})
  .some(run=>run.cells.some(i=>cells.includes(i)));
}
function forgePlan(b,index,columns,rng){
 if(!normal(b[index]))return null;
 const others=b.flatMap((v,i)=>i!==index&&normal(v)?[i]:[]);
 if(!others.length)return null;
 const ready=formsMatch(b,[index],6,columns);
 const safe=ready?others.filter(i=>formsMatch(b,[index,i],6,columns)):others;
 const choices=safe.length?safe:others;
 const far=choices.filter(i=>Math.max(Math.abs(i%columns-index%columns),
  Math.abs(Math.floor(i/columns)-Math.floor(index/columns)))>=3);
 const partner=pick(far.length?far:choices,rng);
 return{hero:5,phase:'battle',kind:'createItems',axis:'items',cells:[index,partner],itemTypes:[6,6],paired:true,index};
}
export function planExtraSkill(hero,phase,board,ids,index,reserved=new Set(),columns=6,rng=Math.random){
 const b=mask(board,ids,reserved);
 if(phase==='battle'){
  if(hero===3){
   if(!Number.isInteger(index)||b[index]==null)return null;
   const rays=[[-1,-1],[-1,1],[1,-1],[1,1]].map(([dy,dx])=>{
    const ray=[];
    let x=index%columns+dx,y=Math.floor(index/columns)+dy;
    for(;x>=0&&x<columns&&y>=0&&y*columns<b.length;x+=dx,y+=dy){
     const i=y*columns+x;
     if(b[i]!=null)ray.push(i);
    }
    return ray;
   });
   return {hero,phase,kind:'clear',axis:'diagonal',cells:[index,...rays.flat()],rays,index};
  }
  if(hero===4){
   if(!normal(index)||index===4)return null;
   const cells=b.flatMap((v,i)=>v===index?[i]:[]);
   return cells.length?{hero,phase,kind:'convert',axis:'eclipse',from:index,color:4,cells,index:cells[0]}:null;
  }
  if(hero===5)return forgePlan(b,index,columns,rng);
  return null;
 }
 if(hero!==5)return null;
 const cells=b.flatMap((v,i)=>normal(v)&&i%columns===index%columns?[i]:[]);
 const sources=cells.slice().sort((i,j)=>(b[i]===5?-1:b[i])-(b[j]===5?-1:b[j])||i-j);
 if(cells.length<2||cells.every((i,k)=>i===sources[k]))return null;
 return{hero,phase,kind:'reorder',axis:'column',cells,sources,index};
}
export function randomExtraTarget(hero,phase,board,ids,reserved=new Set(),rng=Math.random,columns=6){
 if(phase==='prep'){
  return pick(Array.from({length:columns},(_,i)=>i).filter(i=>planExtraSkill(hero,phase,board,ids,i,reserved,columns)),rng);
 }
 if(hero===3){
  // Prefer a central X. If those cells are busy, use the nearest available center.
  const cx=(columns-1)/2,cy=(board.length/columns-1)/2;
  let nearest=Infinity,choices=[];
  for(let i=0;i<board.length;i++){
   if(board[i]==null||reserved.has(ids[i]))continue;
   const distance=(i%columns-cx)**2+(Math.floor(i/columns)-cy)**2;
   if(distance<nearest){nearest=distance;choices=[];}
   if(distance===nearest)choices.push(i);
  }
  return pick(choices,rng);
 }
 const b=mask(board,ids,reserved);
 if(hero===4){
  const colors=[...new Set(b.filter(v=>normal(v)&&v!==4))];
  const ready=colors.filter(c=>formsMatch(b,b.flatMap((v,i)=>v===c?[i]:[]),4,columns));
  return pick(ready.length?ready:colors,rng);
 }
 const available=b.flatMap((v,i)=>normal(v)?[i]:[]);
 if(available.length<2)return null;
 const ready=available.filter(i=>formsMatch(b,[i],6,columns));
 return pick(ready.length?ready:available,rng);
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
