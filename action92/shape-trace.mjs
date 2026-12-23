// Visit stones in connected order and retain every edge, including closed loops.
export function connectedShapeTrace(cells,columns=6){const allowed=new Set(cells),seen=new Set(),edgeSeen=new Set(),order=[],edges=[];const neighbors=i=>[i-columns,i+1,i+columns,i-1].filter(j=>allowed.has(j)&&Math.abs(Math.floor(i/columns)-Math.floor(j/columns))+Math.abs(i%columns-j%columns)===1);const visit=i=>{seen.add(i);order.push(i);for(const j of neighbors(i)){const key=Math.min(i,j)+':'+Math.max(i,j);if(!edgeSeen.has(key)){edgeSeen.add(key);edges.push([i,j]);}if(!seen.has(j))visit(j);}};for(const start of [...allowed].sort((a,b)=>a-b))if(!seen.has(start))visit(start);return{order,edges};}

// Zip independent paths by beat. Full-board sweeps and large splash
// effects run in parallel strips so they cannot serialize the whole board.
export function burstSteps(paths,columns=6){
 const steps=[],seen=new Set();
 const longest=Math.max(0,...paths.filter(p=>!p.item).map(p=>p.ids.length));
 const splashWidth=Math.min(columns,longest||columns);
 for(const path of paths){
  const line=path.line??(!path.item&&path.ids.length>=5);
  let k=0;
  for(const uid of path.ids){
   if(seen.has(uid))continue;
   seen.add(uid);
   const beat=path.allClear?k%columns:path.item?k%splashWidth:k;
   (steps[beat]??=[]).push({uid,line});
   k++;
  }
 }
 return steps;
}
