import {matchingShapeRecipes,ALL_CLEAR_RECIPE,isFullBoardClear} from './recipes.mjs?v=action74';
// Engine boundary: no DOM, audio, animation, storage, or wall-clock dependencies.
export const DEFAULT_RULES=Object.freeze({columns:6,rows:7,colors:6,itemChance:.04,lineLength:5,prepSeconds:15,battleSeconds:60,enemyHP:22000,linePerTile:70,matchPerTile:9,maxCascade:5,feverThreshold:5,feverSeconds:8,feverMultiplier:2,comboWindow:4,seed:2718});
export function seededRandom(seed){let a=Number(seed)>>>0;return()=>{a+=0x6D2B79F5;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296;};}
export function newBoard(rules,rng){const b=Array(rules.rows*rules.columns);for(let i=0;i<b.length;i++){const r=Math.floor(i/rules.columns),c=i%rules.columns;let options=[];for(let k=0;k<rules.colors;k++){if(c>=2&&b[i-1]===k&&b[i-2]===k)continue;if(r>=2&&b[i-rules.columns]===k&&b[i-rules.columns*2]===k)continue;options.push(k);}b[i]=options[Math.floor(rng()*options.length)];}for(let i=0;i<b.length;i++)if(rng()<rules.itemChance){const color=b[i];b[i]=rules.colors+Math.floor(rng()*3);if(matchRuns(b,rules).length)b[i]=color;}return b;}
export function adjacent(a,b,columns){return Math.abs(Math.floor(a/columns)-Math.floor(b/columns))+Math.abs(a%columns-b%columns)===1;}
export function swap(board,a,b){const n=board.slice();[n[a],n[b]]=[n[b],n[a]];return n;}
export function shift(board,index,axis,direction,rules){const n=board.slice(),d=direction>0?1:-1;const row=Math.floor(index/rules.columns),col=index%rules.columns;if(axis==='row'){for(let c=0;c<rules.columns;c++)n[row*rules.columns+(c+d+rules.columns)%rules.columns]=board[row*rules.columns+c];}else{for(let r=0;r<rules.rows;r++)n[((r+d+rules.rows)%rules.rows)*rules.columns+col]=board[r*rules.columns+col];}return n;}
export function matchRuns(board,rules){const runs=[],isItem=v=>v>=rules.colors&&v<rules.colors+3;for(const axis of ['row','column']){const count=axis==='row'?rules.rows:rules.columns,length=axis==='row'?rules.columns:rules.rows;for(let lane=0;lane<count;lane++)for(let color=0;color<rules.colors;color++){let cells=[];const flush=()=>{if(cells.length>=3&&cells.filter(i=>board[i]===color).length>=2)runs.push({color,cells:cells.slice(),axis});cells=[];};for(let step=0;step<length;step++){const i=axis==='row'?lane*rules.columns+step:step*rules.columns+lane;if(board[i]===color||isItem(board[i]))cells.push(i);else flush();}flush();}}return runs;}
export function detect(board,rules){return detectRuns(board,rules,matchRuns(board,rules));}
// A final gather/forge earns its own hits, never an unrelated line in a refill.
export function detectSkillMatch(board,rules,changed){
 const targets=new Set(changed);
 const runs=matchRuns(board,rules).filter(run=>run.cells.some(i=>targets.has(i)));
 return detectRuns(board,rules,runs);
}
function detectRuns(board,rules,runs,spentItems){
const lines=runs.filter(x=>x.cells.length>=rules.lineLength),small=runs.filter(x=>x.cells.length<rules.lineLength);
const lineCells=[...new Set(lines.flatMap(x=>x.cells))],claimed=new Set(lineCells);
const connected=new Set(runs.flatMap(x=>x.cells)),queue=[...connected];
for(let k=0;k<queue.length;k++){const i=queue[k],row=Math.floor(i/rules.columns),col=i%rules.columns;const neighbors=[];if(col>0)neighbors.push(i-1);if(col<rules.columns-1)neighbors.push(i+1);if(row>0)neighbors.push(i-rules.columns);if(row<rules.rows-1)neighbors.push(i+rules.columns);for(const next of neighbors){if(!connected.has(next)&&board[i]<rules.colors&&board[next]===board[i]){connected.add(next);queue.push(next);}}}
for(const group of recipeGroups(board,rules,[...connected].filter(i=>board[i]<rules.colors))){if(!group.lineShape)continue;const shapeCells=new Set(group.cells);for(const i of group.cells)if(!claimed.has(i)){claimed.add(i);lineCells.push(i);}for(let k=lines.length-1;k>=0;k--)if(lines[k].cells.some(i=>shapeCells.has(i)))lines.splice(k,1);lines.push({color:board[group.cells[0]],cells:group.cells,axis:'connected',shape:true});}const matchCells=[...connected].filter(i=>!claimed.has(i));return expandItems(board,rules,{lines,small,lineCells,matchCells,allCells:[...lineCells,...matchCells]},spentItems);}
// One ledger per fall. Track stone identities, not coordinates or swipe direction.
// A shorter remainder of a credited run is not a new combination.
export function openMatchWindow(board,ids,rules,found){
 const credited=matchRuns(board,rules).map(run=>new Set(run.cells.map(i=>ids[i])));
 const spent=new Set(found.items.map(item=>ids[item.index]));
 const claimed=new Set(found.allCells.map(i=>ids[i]));
 const broken=new Set();
 function capture(board,ids,preview=false){
  const visible=board.map((color,i)=>broken.has(ids[i])?null:color);
  const fresh=matchRuns(visible,rules).filter(run=>
   !credited.some(paid=>run.cells.every(i=>paid.has(ids[i]))));
  if(!fresh.length)return null;
  const triggers=new Set(fresh.flatMap(run=>run.cells));
  // A second line can use a marked stone. Its old neighbours and item blasts
  // don't earn points again just for touching it.
  const live=visible.map((color,i)=>claimed.has(ids[i])&&!triggers.has(i)?null:color);
  const result=detectRuns(live,rules,fresh,ids.flatMap((id,i)=>spent.has(id)?[i]:[]));
  if(preview)return result;
  for(const run of fresh)credited.push(new Set(run.cells.map(i=>ids[i])));
  for(const item of result.items)spent.add(ids[item.index]);
  const added=result.allCells.filter(i=>!claimed.has(ids[i]));
  for(const i of added)claimed.add(ids[i]);
  return {found:result,added};
 }
 return {capture,claimed,broken,preview:(board,ids)=>capture(board,ids,true)};
}

// A straight triple ignites the preparation group; then follow every bend and branch.
export function detectPrepared(board,rules){
 const groups=[],cols=rules.columns;
 const runs=matchRuns(board,rules);
 for(const color of new Set(runs.map(run=>run.color))){
  // An item may bridge two colours independently. Its effect and points are counted once below.
  const visited=new Set(),seeds=new Set(runs.filter(run=>run.color===color).flatMap(run=>run.cells));
  for(const start of seeds){
   if(visited.has(start))continue;
   const cells=[start];
   visited.add(start);
   for(let k=0;k<cells.length;k++){
    const i=cells[k];
    for(const j of [i-1,i+1,i-cols,i+cols]){
     if(!visited.has(j)&&adjacent(i,j,cols)&&(board[j]===color||seeds.has(j))){
      visited.add(j);
      cells.push(j);
     }
    }
   }
   groups.push({color,cells,axis:'connected'});
  }
 }
 const lines=groups.filter(g=>g.cells.length>=rules.lineLength),small=groups.filter(g=>g.cells.length<rules.lineLength);
 const claimed=new Set(lines.flatMap(g=>g.cells)),lineCells=[...claimed];
 const matchCells=[...new Set(small.flatMap(g=>g.cells))].filter(i=>!claimed.has(i));
 return expandItems(board,rules,{prepared:true,lines,small,lineCells,matchCells,allCells:[...lineCells,...matchCells]});
}
export function classifyRecipe(cells,columns=6){return inspectRecipe(cells,columns).best;}
function inspectRecipe(cells,columns){let lineShape=false;const set=new Set(cells),has=(r,c)=>r>=0&&c>=0&&c<columns&&set.has(r*columns+c);let best={name:'기본 연결',multiplier:1};const offer=(name,multiplier,id=null)=>{if(id||['L자','T자','십자','사각 고리'].includes(name))lineShape=true;if(multiplier>best.multiplier)best=id?{name,multiplier,id}:{name,multiplier};};for(const i of set){const r=Math.floor(i/columns),c=i%columns;let arms=[];for(const [dr,dc]of [[-1,0],[0,1],[1,0],[0,-1]]){let n=0;while(has(r+dr*(n+1),c+dc*(n+1)))n++;arms.push(n);}const long=arms.map(n=>n>=2);if(long.every(Boolean))offer('십자',2.8);if(long.filter(Boolean).length>=3)offer('T자',2.2);for(let d=0;d<4;d++)if(long[d]&&long[(d+1)%4])offer('L자',1.8);if(has(r,c+1)&&has(r+1,c)&&has(r+1,c+1))offer('사각 고리',1.6);const length=Math.max(arms[0]+arms[2]+1,arms[1]+arms[3]+1);if(length>=6)offer('장창',2);else if(length>=5)offer('직선 5',1.5);else if(length>=4)offer('직선 4',1.2);else if(length===3&&best.multiplier===1)best={name:'직선 3',multiplier:1};}if(set.size>=8)offer('대연결',2.4);else if(set.size>=7)offer('긴 연결',1.7);for(const recipe of matchingShapeRecipes(cells,columns))offer(recipe.name,recipe.multiplier,recipe.id);return {best,lineShape};}
function recipeGroups(board,rules,cells){const allowed=new Set(cells),seen=new Set(),groups=[];for(const start of allowed){if(seen.has(start))continue;const group=[start];seen.add(start);for(let k=0;k<group.length;k++){const i=group[k];for(const j of [i-1,i+1,i-rules.columns,i+rules.columns])if(allowed.has(j)&&!seen.has(j)&&board[j]===board[start]&&adjacent(i,j,rules.columns)){seen.add(j);group.push(j);}}const {best,lineShape}=inspectRecipe(group,rules.columns);groups.push({cells:group,...best,lineShape});}return groups;}
function expandItems(board,rules,found,spentItems=[]){found.groups=recipeGroups(board,rules,found.allCells.filter(i=>board[i]!==null&&board[i]<rules.colors));const cells=new Set(found.allCells),normal=new Set(found.allCells),queue=[],activated=new Set(spentItems),items=[];const isItem=i=>board[i]>=rules.colors&&board[i]<rules.colors+3;for(let j=0;j<board.length;j++)if(isItem(j)&&normal.has(j))queue.push(j);for(let k=0;k<queue.length;k++){const j=queue[k];if(activated.has(j))continue;activated.add(j);const type=board[j]-rules.colors,targets=[j],r=Math.floor(j/rules.columns),c=j%rules.columns;if(type===0&&rules.pairedBomb){
 const mate=rules.pairedBomb(j);
 if(mate!=null&&board[mate]===rules.colors&&!activated.has(mate))targets.push(mate);
}
if(type===0)for(let rr=Math.max(0,r-1);rr<=Math.min(rules.rows-1,r+1);rr++)for(let cc=Math.max(0,c-1);cc<=Math.min(rules.columns-1,c+1);cc++)targets.push(rr*rules.columns+cc);if(type===1)for(let t=0;t<board.length;t++)if(Math.floor(t/rules.columns)===r||t%rules.columns===c)targets.push(t);items.push({index:j,type,cells:[...new Set(targets)]});for(const t of targets){if(board[t]===null)continue;cells.add(t);if(isItem(t)&&!activated.has(t))queue.push(t);}}const allClear=isFullBoardClear([...cells],rules);if(allClear){found.lineCells=[...cells];found.lines=[{cells:[...cells],color:board.find(v=>v!==null&&v<rules.colors)??0,axis:'connected',allClear:true}];}const line=new Set(found.lineCells);return{...found,allClear,items,itemCells:[...cells].filter(i=>!normal.has(i)),matchCells:[...cells].filter(i=>!line.has(i)),allCells:[...cells]};}
export function detectSkillClear(board,rules,cells){return expandItems(board,rules,{lines:[],small:[],lineCells:[],matchCells:cells.slice(),allCells:cells.slice()});}
function refillColor(rules,rng,sealedColor){
 if(rng()<rules.itemChance)return rules.colors+Math.floor(rng()*3);
 const sealed=Number.isInteger(sealedColor)&&sealedColor>=0&&sealedColor<rules.colors&&rules.colors>1;
 const color=Math.floor(rng()*(rules.colors-(sealed?1:0)));
 return sealed&&color>=sealedColor?color+1:color;
}
export function collapse(board,cells,rules,rng,sealedColor=null){const n=board.slice(),removed=new Set(cells);for(let c=0;c<rules.columns;c++){let kept=[];for(let r=rules.rows-1;r>=0;r--){const i=r*rules.columns+c;if(!removed.has(i))kept.push(board[i]);}for(let r=rules.rows-1;r>=0;r--){const k=rules.rows-1-r;n[r*rules.columns+c]=k<kept.length?kept[k]:refillColor(rules,rng,sealedColor);}}return n;}
export function scoreDetection(found,rules,chain=1,scoreMultiplier=1){const multiplier=(1+Math.min(chain-1,4)*.1)*scoreMultiplier;if(found.allClear&&isFullBoardClear(found.allCells,rules)){const lineDamage=Math.round(rules.rows*rules.columns*rules.linePerTile*ALL_CLEAR_RECIPE.multiplier*multiplier);return{lineDamage,matchDamage:0,total:lineDamage,recipe:ALL_CLEAR_RECIPE.name+' ×'+ALL_CLEAR_RECIPE.multiplier,recipes:[{...ALL_CLEAR_RECIPE,count:rules.rows*rules.columns}],allClear:true};}if(!found.groups){let recipe=found.lines.length>=2?'쌍격':found.lines.some(x=>x.cells.length>=6)?'장창':'';const bonus=recipe==='쌍격'?1.4:recipe==='장창'?1.25:1;const lineDamage=Math.round((found.prepared?found.lines.reduce((sum,line)=>sum+line.cells.length*(1+.15*Math.max(0,line.cells.length-rules.lineLength)),0):found.lineCells.length)*rules.linePerTile*bonus*multiplier),matchDamage=Math.round(found.matchCells.length*rules.matchPerTile*multiplier);return{lineDamage,matchDamage,total:lineDamage+matchDamage,recipe,recipes:[]};}const line=new Set(found.lineCells),match=new Set(found.matchCells),covered=new Set();let rawLine=0,rawMatch=0;const recipes=[];for(const group of found.groups){const lengthBonus=found.prepared&&group.cells.some(i=>line.has(i))?1+.15*Math.max(0,group.cells.length-rules.lineLength):1;for(const i of group.cells){covered.add(i);if(line.has(i))rawLine+=rules.linePerTile*lengthBonus*group.multiplier;else if(match.has(i))rawMatch+=rules.matchPerTile*group.multiplier;}if(group.multiplier>1)recipes.push({name:group.name,multiplier:group.multiplier,count:group.cells.length});}for(const i of line)if(!covered.has(i))rawLine+=rules.linePerTile;for(const i of match)if(!covered.has(i))rawMatch+=rules.matchPerTile;const lineDamage=Math.round(rawLine*multiplier),matchDamage=Math.round(rawMatch*multiplier);return{lineDamage,matchDamage,total:lineDamage+matchDamage,recipe:recipes.map(x=>x.name+' ×'+x.multiplier).join(' + '),recipes};}
export function rating(elapsed,win){return !win?0:elapsed<=30?3:elapsed<=45?2:1;}
export function hasProductiveMove(board,rules,mode){for(let a=0;a<board.length;a++){if(mode==='shift'){for(const axis of ['row','column'])for(const d of[-1,1])if(detect(shift(board,a,axis,d,rules),rules).allCells.length)return true;}else{for(let b=a+1;b<board.length;b++){if(mode==='adjacent'&&!adjacent(a,b,rules.columns))continue;if(detect(swap(board,a,b),rules).allCells.length)return true;}}}return false;}
