// Time-up closes input; settlement waits for every producer of a later cascade or hit.
export function canFinishSettlement(state,now){
 return !state.finishers?.length&&!state.resolving&&!state.resolvePending&&!state.casting.some(Boolean)
  &&state.pendingVisual.size===0&&state.pendingAttacks===0
  &&now>=state.fallUntil&&now>=state.visualUntil;
}

// Freeze eligibility exactly once at time-up. Manual casts and reservations
// already own their charge and finish through the regular skill queue.
export function readyAtTimeUp(charges,casting){
 return charges.flatMap((value,slot)=>value>=100&&!casting[slot]?[slot]:[]);
}

// Never interrupt a pending player match or a falling board. Impact labels may
// still be fading while the next skill begins.
export function canStartFinisher(state,now){
 return state.settling&&!state.paused&&!state.finished&&state.finishers.length>0
  &&!state.runningQueue&&!state.casting.some(Boolean)&&!state.resolving&&!state.resolvePending
  &&!state.pendingVisual.size&&!state.pendingAttacks&&now>=state.fallUntil;
}
