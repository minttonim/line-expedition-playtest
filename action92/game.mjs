import {canFinishSettlement,readyAtTimeUp,canStartFinisher} from './settlement.mjs?v=action95';
import {showExtraPuzzleVFX,showForge} from './extra-vfx.mjs?v=action92';
import * as standardRoster from './roster.mjs?v=action89';
import {connectedShapeTrace,burstSteps} from './shape-trace.mjs?v=action97';
import {SHAPE_RECIPES,ALL_CLEAR_RECIPE} from './recipes.mjs?v=action89';
import {createComboState,comboFraction,comboCount,beginComboProcessing,addComboHit,endComboProcessing} from './combo.mjs?v=action91';
import * as standardSkills from './skills.mjs?v=action89';
const lab=!!document.querySelector('#refillSkills');
const [roster,skills,labFx]=lab?await Promise.all([
 import('./skill-lab/roster.mjs?v=action98'),import('./skill-lab/skills.mjs?v=action98'),import('./skill-lab/cast-vfx.mjs?v=action98')
]):[standardRoster,standardSkills,null];
const {HEROES,EXTRA_PREP_SKILLS,EXTRA_SKILLS,chargePartyForCells,planExtraSkill,randomExtraTarget,planExtraPrep}=roster;
const {PREP_SKILLS:BASE_PREP,SKILLS:BASE_SKILLS,SKILL_CHARGE,chargeOverTime,skillAvailability,applyPuzzlePlan,planTargetSkill:basePlanTarget,randomSkillTarget:baseRandomTarget}=skills;
const sample=new URLSearchParams(location.search).get('sample');
const finalDemo=sample==='last';
const historyKey=sample==='lines'?'line-burst-demo-'+(lab?'lab':'base'):finalDemo?'line-last-skill-demo-'+(lab?'lab':'base'):lab?'skill-lab-history-v1':'line-lab-history-v1';

function stoneSrc(color){return 'assets/stone-'+color+(color>=6?'-v2':color===4?'-unified-v4':'-unified-v1')+'.png';}
import {DEFAULT_RULES,seededRandom,newBoard,adjacent,swap,shift,detect,detectPrepared,openMatchWindow,detectSkillMatch,detectSkillClear,collapse,scoreDetection,rating} from './rules.mjs?v=action98';
import {captureStones,animateStones,connectLines,burst,projectile,phaseAnnouncement,actionAnnouncement,countdown,motionTime} from './effects.mjs?v=action94';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const names=['불','물','풀','빛','어둠','서리','폭탄','십자 폭발','시간 보너스'],modeNames={adjacent:'인접 교환',free:'자유 교환',shift:'행·열 밀기'},modeDescriptions={adjacent:'가까운 두 블록의 위치를 바꿔 작은 해법을 찾습니다.',free:'멀리 떨어진 두 블록도 바꿔 긴 라인을 설계합니다.',shift:'전투에서는 가로줄이나 세로줄을 한 칸씩 밀어요. 끝의 돌은 반대편으로 돌아와요.'},hints={adjacent:'이웃한 두 돌을 탭하거나 드래그',free:'자유 교환 · 마지막 이동 1초 후 발동',shift:'행·열 밀기 · 상하좌우로 한 줄씩 이동'};
let freeResolveTimer=null;let lastCountdown=null;let generation=0,state,selected=null,paint=null,leaderRemaining=0,pointer=null,toastTimeout,sound=false,audioContext;
let history=[];try{history=JSON.parse(localStorage.getItem(historyKey)||'[]');if(!Array.isArray(history))history=[];}catch{history=[];}
let party=[0,1,2],PREP_SKILLS=BASE_PREP.slice(),SKILLS=BASE_SKILLS.slice();
const allPrep=[...BASE_PREP,...EXTRA_PREP_SKILLS],allSkills=[...BASE_SKILLS,...EXTRA_SKILLS];
const planTargetSkill=(slot,...args)=>party[slot]<3?basePlanTarget(party[slot],...args):planExtraSkill(party[slot],...args);
const randomSkillTarget=(slot,...args)=>party[slot]<3?baseRandomTarget(party[slot],...args):randomExtraTarget(party[slot],...args);
const clock=()=>performance.now();
function updateLeaderOptions(){const selected=$('#leaderChoice').value;$('#leaderChoice').innerHTML=[0,1,2].map(slot=>{const h=HEROES[Number($('#partySlot'+slot).value)];return '<option value="'+slot+'">'+h.name+' · '+allPrep[h.color].name+'</option>';}).join('');$('#leaderChoice').value=selected||'1';}
function renderParty(){for(let slot=0;slot<3;slot++){const h=HEROES[party[slot]],card=$('#card'+slot),sprite=$('#hero'+slot);card.style.setProperty('--hero-tint',h.tint);card.dataset.hero=h.id;card.querySelector('img').src='assets/portrait-'+party[slot]+(party[slot]<3?'':'-v74')+'.png';card.querySelector('span').innerHTML=h.name+' <small>'+h.attribute+'</small>';sprite.src='assets/'+h.id+(party[slot]<3?'': '-v74')+'.png';sprite.alt=h.attribute+'의 '+h.name;}}

function saveHistory(){try{localStorage.setItem(historyKey,JSON.stringify(history.slice(0,60)));}catch{toast('브라우저 저장 공간을 사용할 수 없어요. 기록을 내보내 주세요.');}}
function toast(message){$('#toast').textContent=message;$('#toast').classList.add('visible');clearTimeout(toastTimeout);toastTimeout=setTimeout(()=>$('#toast').classList.remove('visible'),2400);}
function tone(kind='match'){if(!sound)return;try{audioContext??=new(window.AudioContext||window.webkitAudioContext)();audioContext.resume();const now=audioContext.currentTime;const notes=kind==='line'?[392,494,587]:kind==='win'?[392,494,587,784]:[294,349];notes.forEach((hz,i)=>{let o=audioContext.createOscillator(),g=audioContext.createGain();o.type='sine';o.frequency.value=hz;o.connect(g);g.connect(audioContext.destination);let start=now+i*.05;g.gain.setValueAtTime(0,start);g.gain.linearRampToValueAtTime(.035,start+.01);g.gain.exponentialRampToValueAtTime(.001,start+.18);o.start(start);o.stop(start+.2);});}catch{sound=false;}}
function getConfig(){let raw=Number($('#seedInput').value);let seed=Number.isFinite(raw)?Math.min(99999999,Math.max(1,Math.floor(raw))):2718;$('#seedInput').value=seed;return{...DEFAULT_RULES,battleSeconds:finalDemo?5:DEFAULT_RULES.battleSeconds,seed,comboGauge:$('#comboToggle').checked,mode:$('input[name=mode]:checked').value,prepEnabled:$('#prepToggle').checked,prepSeconds:Number($('#prepDuration').value),leaderHero:Number($('#leaderChoice').value)};}
function remaining(){if(state.settling)return 0;return state.paused?state.pauseRemaining:Math.min(state.phase==='prep'?state.rules.prepSeconds:state.rules.battleSeconds,Math.max(0,(state.deadline-clock())/1000));}
function battleElapsed(){if(state.settling)return state.rules.battleSeconds+Math.max(0,((state.settlementPauseAt||clock())-state.settlementStartedAt)/1000);return state.phase==='prep'?0:Math.min(state.rules.battleSeconds,Math.max(0,state.rules.battleSeconds-remaining()));}
function startNew(random=false){if(new Set([0,1,2].map(slot=>$('#partySlot'+slot).value)).size!==3){toast('서로 다른 동료 3명을 골라 주세요.');return;}if(state&&!state.finished&&state.phase==='battle'&&battleElapsed()>3)record(false,'abandoned');generation++;pointer=null;$('#game').classList.remove('settling');$('.action-announcement')?.remove();$$('.puzzle-vfx-layer,.puzzle-pop,.skill-cutin,.damage-float').forEach(el=>el.remove());clearTimeout(freeResolveTimer);$('#chainDamage')?.remove();$$('.attack-number').forEach(el=>el.remove());if(random)$('#seedInput').value=1+Math.floor(Math.random()*999999);const chosen=[0,1,2].map(slot=>Number($('#partySlot'+slot).value));if(new Set(chosen).size!==3){toast('서로 다른 동료 3명을 골라 주세요.');return;}party=chosen;PREP_SKILLS=party.map(h=>allPrep[h]);SKILLS=party.map(h=>allSkills[h]);renderParty();const rules=getConfig(),rng=seededRandom(rules.seed);rules.party=party.slice();rules.skillLab=lab;
 if(lab)labFx.renderDeck(party,SKILLS);
 state={rules,rng,board:newBoard(rules,rng),hp:rules.enemyHP,phase:rules.prepEnabled?'prep':'battle',deadline:clock()+(rules.prepEnabled?rules.prepSeconds:rules.battleSeconds)*1000,paused:false,pauseRemaining:0,locked:false,finished:false,paintStock:3,leaderUsed:false,totalDamage:0,lineDamage:0,lineCount:0,matchCount:0,moves:0,prepMoves:0,prepUsed:0,maxChain:0,maxCombo:0,chain:0,emptyMoves:0,pauses:0,charges:Array(3).fill(lab||finalDemo?100:SKILL_CHARGE.initial),events:[],recordId:null};state.prepAim=false;state.skillTarget=null;state.skillTick=clock();state.casting=[false,false,false];state.skillQueue=[];state.finishers=[];state.autoHero=null;state.timeoutScore=null;state.autoUses=0;
 if(lab){
  state.blessings=0;
  state.twins=new Map();
  // Follow physical stones through swaps, gathering and gravity. Do not
  // serialize transient pair lookups into the saved game settings.
  const run=state;
  Object.defineProperty(rules,'pairedBomb',{value:index=>{
   const mate=run.twins.get(run.ids[index]);
   return mate===undefined?null:run.ids.indexOf(mate);
  }});
 }
 state.pendingInput=false;state.directMatch=null;state.fullBoardHit=null;state.finalClear=false;state.skillDamage=0;state.skillUses=[0,0,0];state.combo=0;state.rawAttackDamage=0;state.comboState=createComboState(rules.comboWindow*1000);state.feverUntil=0;state.score=0;state.resolving=false;state.resolvePending=false;state.pendingVisual=new Map();hideSwap();state.fallUntil=0;state.visualUntil=0;state.pendingAttacks=0;state.settling=false;state.settlementStartedAt=0;state.settlementPauseAt=0;$('#board').replaceChildren();$('#board').classList.remove('shift-preview');$('#board').dataset.audit='[]';state.ids=state.board.map((_,i)=>String(i));state.nextId=42;lastCountdown=null;$('#game').querySelector('.phase-countdown')?.remove();selected=null;paint=null;leaderRemaining=0;$('#screenOverlay').hidden=true;$('#pauseBtn').textContent='Ⅱ';renderInputMode();$('#battleBanner').textContent=rules.prepEnabled?'첫 공격을 준비하세요':'';$('#statusText').textContent=finalDemo?'마지막 5초 체험 · 남은 READY 스킬은 0초에 자동 발동해요.':rules.prepEnabled?'원하는 두 돌을 자유롭게 교환해 첫 라인을 준비하세요.':'라인은 강하게, 3매치는 짧게 공격해요.';state.warmup=true;render();announceEntry(state.phase);$('.apply-note').textContent='현재 조건이 적용되어 있어요.';setTimeout(()=>{if(!state.finished&&!state.paused)$('#battleBanner').textContent='';},1900);}
function auditResolution(entry){const board=$('#board');let log=[];try{log=JSON.parse(board.dataset.audit||'[]');}catch{}log.push(entry);board.dataset.audit=JSON.stringify(log.slice(-20));}
function render(){renderBoard();renderHUD();renderTools();}
function renderBoard(falling=false,previous=null,action=null){const board=$('#board'),valid=new Set(state.ids),existing=new Map([...board.querySelectorAll('.tile')].map(el=>[el.dataset.uid,el]));for(const [uid,el]of existing)if(!valid.has(uid))el.remove();board.classList.toggle('locked',state.locked||state.finished||state.paused);state.board.forEach((color,i)=>{let button=existing.get(state.ids[i]);if(!button){button=document.createElement('button');const img=document.createElement('img');img.alt='';img.draggable=false;button.append(img);}button.classList.add('tile');button.classList.toggle('selected',selected===i);button.classList.toggle('falling',falling);button.classList.remove('leader-target','item-stone');button.dataset.index=i;button.dataset.color=color;if(leaderRemaining&&color!==(HEROES[party[state.rules.leaderHero]].color)&&color<state.rules.colors)button.classList.add('leader-target');button.dataset.uid=state.ids[i];
 if(lab)button.classList.toggle('twin-bomb',state.twins.has(state.ids[i]));
 for(const cls of state.pendingVisual.get(state.ids[i])||[])button.classList.add(cls);button.style.setProperty('--row',Math.floor(i/state.rules.columns));button.setAttribute('aria-label',`${Math.floor(i/state.rules.columns)+1}행 ${i%state.rules.columns+1}열 ${names[color]} 돌`);button.setAttribute('aria-pressed',String(selected===i));button.disabled=state.finished||state.paused||state.settling;const img=button.querySelector('img'),src=stoneSrc(color);if(img.getAttribute('src')!==src)img.src=src;if(color>=6)button.classList.add('item-stone');const at=board.querySelectorAll('.tile')[i];if(at!==button)board.insertBefore(button,at||null);});if(state.showSwap)previewSwap();if(previous){animateStones(board,previous,action);if(!action&&state.phase==='battle'){const at=clock(),duration=motionTime();state.fallUntil=at+duration;board.dataset.fallDuration=duration;auditResolution({stage:'drop',at,until:state.fallUntil,duration});}}$('#inputHint').textContent=state.settling?finalHint():state.skillTarget!==null?`${SKILLS[state.skillTarget].name} · ${SKILLS[state.skillTarget].axis==='row'?'행':'열'}을 선택하세요`:state.prepAim?'리더 스킬 · 정렬할 행을 선택하세요':leaderRemaining?`리더 스킬 · ${HEROES[party[state.rules.leaderHero]].attribute}로 바꿀 돌 ${leaderRemaining}개 선택`:paint!==null?`${names[paint]}로 바꿀 돌을 선택하세요`:(state.phase==='prep'?'자유 배치 · 아무 두 돌을 탭하거나 드래그':sample==='lines'&&state.rules.seed===1026&&state.rules.mode==='shift'&&!state.moves?'왼쪽에서 네 번째 열을 위로 한 칸 밀어 보세요.':hints[state.rules.mode]);}
function renderHUD(){if(lab)$('#refillSkills').disabled=state.phase==='prep'||state.paused||state.finished||state.settling;tickSkills();renderSkillHUD();renderPuzzleMeter();let time=remaining();$('#timer').textContent=state.finished?'0.0':time.toFixed(1);$('#phaseLabel').textContent=state.settling?'마무리':state.phase==='prep'?'준비':'전투';$('#phasePill').className='phase-pill'+(state.phase==='battle'?' battle':'')+(time<=10&&state.phase==='battle'?' urgent':'');$('#phaseBadge').textContent=state.settling?(state.autoHero!==null?'LAST SKILL':'FINISH'):state.phase==='prep'?'PREP':'BATTLE';$('#enemyFill').style.width=`${state.hp/state.rules.enemyHP*100}%`;$('#enemyValue').textContent=`${Math.max(0,state.hp).toLocaleString()} / ${state.rules.enemyHP.toLocaleString()}`;$('#lineCount').textContent=state.lineCount;$('#comboCount').textContent=state.combo;$('#totalDamage').textContent=state.totalDamage.toLocaleString();$('#lineShare').innerHTML=`${state.totalDamage?Math.round(state.lineDamage/state.totalDamage*100):0}<small>%</small>`;$('#moveCount').textContent=state.moves;for(let i=0;i<3;i++)$('#charge'+i).style.width=`${Math.min(100,state.charges[i])}%`;}
function renderTools(){const prep=state.phase==='prep';$('#prepTools').classList.toggle('hidden',!prep);$('#paintStock').textContent=state.paintStock;$$('[data-paint]').forEach(b=>{b.classList.toggle('chosen',Number(b.dataset.paint)===paint&&!leaderRemaining);b.disabled=!prep||state.paintStock<=0||state.paused;});$('#leaderBtn').disabled=!prep||(state.leaderUsed&&!leaderRemaining)||state.paused;$('#leaderBtn').innerHTML=state.prepAim?'정렬할 행 선택':leaderRemaining?`${HEROES[party[state.rules.leaderHero]].attribute} 변환 ${leaderRemaining}칸 선택`:state.leaderUsed?'리더 사용 완료':PREP_SKILLS[state.rules.leaderHero].name;for(let h=0;h<3;h++)$('#card'+h).classList.toggle('active',h===state.rules.leaderHero&&(!!leaderRemaining||state.prepAim));$('#startBattleBtn').disabled=!prep||state.paused;$('#cancelToolBtn').hidden=paint===null&&!state.prepAim&&state.skillTarget===null;}
function applyPaint(index){if(state.phase!=='prep'||paint===null||state.locked)return;if(remaining()<=0){startBattle();return;}if(leaderRemaining){if(state.board[index]===paint){toast('이미 같은 속성 돌이에요. 다른 돌을 골라 주세요.');return;}if(state.board[index]>=state.rules.colors){toast('아이템 대신 색깔 돌을 골라 주세요.');return;}state.leaderUsed=true;state.events.push({type:'leaderConvert',index,from:state.board[index]});const targetColor=paint;state.board[index]=targetColor;showPuzzleVFX(state.rules.leaderHero,'prep',[index],index);leaderRemaining--;if(!leaderRemaining){paint=null;$('#statusText').textContent='리더 변환을 마쳤어요. 남은 준비를 이어가세요.';}}else if(state.paintStock>0){state.board[index]=paint;state.paintStock--;paint=null;$('#statusText').textContent='색칠 완료. 준비 중에는 돌이 터지지 않아요.';}selected=null;render();const cell=$(`#board [data-index="${index}"]`);cell?.animate([{transform:'scale(.83)',filter:'brightness(1.4)'},{transform:'scale(1)',filter:'brightness(1)'}],{duration:230,easing:'ease-out'});}
function skillCutin(hero=1,leader=false,active=false){state.visualUntil=Math.max(state.visualUntil,clock()+1250);const data=HEROES[party[hero]],el=document.createElement('div'),game=$('#game'),cards=$('.party-bar');el.className='skill-cutin skill-'+data.id;el.style.setProperty('--cutin-height',Math.ceil(cards.getBoundingClientRect().bottom-game.getBoundingClientRect().top)+'px');const name=leader?PREP_SKILLS[hero].name:active?SKILLS[hero].name:data.name+'의 공격';el.setAttribute('role','img');el.setAttribute('aria-label',data.name+' · '+name);const src='assets/'+data.id+'-skill-threequarter-'+(data.id==='guardian'?'v8':'v3')+'.png';el.innerHTML=`<img src="${src}" alt="${data.attribute}의 ${data.name} · ${name}" draggable="false">`;if(active){
 const caption=document.createElement('strong');
 caption.textContent=(state.autoHero===hero?'자동 · ':'')+name;
 el.style.setProperty('--cast-color',data.tint);
 el.append(caption);
}
game.append(el);const token=generation;delay(1250,token).then(()=>el.remove());}
function puzzlePopup(text,kind='combo',recipe=''){const duration=kind==='fever-entry'?900:kind==='combo'||kind==='item'?650:1100;state.visualUntil=Math.max(state.visualUntil,clock()+duration);const board=$('#board'),game=$('#game'),body=kind==='fever-entry'||kind==='item'?$('.battle-scene'):kind==='combo'?game:board.parentElement;const el=document.createElement('div');el.className='puzzle-pop '+kind;el.textContent=text;const br=board.getBoundingClientRect(),pr=body.getBoundingClientRect();el.style.top=kind==='fever-entry'?'28%':kind==='item'?'12%':kind==='combo'?(br.top-pr.top-game.clientWidth*.095)+'px':(br.top-pr.top+br.height*(kind==='skill'?.16:.1))+'px';body.querySelectorAll('.puzzle-pop.'+kind).forEach(other=>other.remove());body.append(el);setTimeout(()=>el.remove(),duration);}
function scoreFlight(damage,multiplier=1){const game=$('#game'),board=$('#board'),enemy=$('#enemy'),el=document.createElement('div'),gr=game.getBoundingClientRect(),br=board.getBoundingClientRect();el.className='attack-number score-flight';el.textContent=damage.toLocaleString();el.dataset.damage=damage;el.dataset.target='enemy';el.dataset.stage='launch';el.dataset.multiplier=multiplier;el.style.left='73%';el.style.top=(br.top-gr.top-game.clientWidth*.045)+'px';game.append(el);const from=el.getBoundingClientRect(),target=enemy.getBoundingClientRect(),dx=target.left+target.width*.5-(from.left+from.width*.5),dy=target.top+target.height*.35-(from.top+from.height*.5);el.animate([{transform:'translate(-50%,-50%) scale(.8)',opacity:0},{transform:'translate(-50%,-50%) scale(1)',opacity:1,offset:.12},{transform:'translate(-50%,calc(-50% - 3px)) scale(1)',opacity:1,offset:.19,easing:'cubic-bezier(.55,0,1,.5)'},{transform:`translate(calc(-50% + ${dx}px),calc(-50% + ${dy}px)) scale(.72)`,opacity:1}],{duration:420,easing:'linear',fill:'forwards'});return el;}
function enemyScore(damage,feedback={}){
 for(const old of $$('.enemy-score'))old.remove();
 const scene=$('.battle-scene'),enemy=$('#enemy'),el=document.createElement('div');el.className='damage-float enemy-score';el.dataset.damage=damage;el.dataset.multiplier=feedback.multiplier||1;if(feedback.recipe){const label=document.createElement('small');label.className='impact-recipe';label.textContent=feedback.recipe;el.append(label);}if(feedback.multiplier>1){const formula=document.createElement('small');formula.className='impact-multiplier';formula.textContent='FEVER ×'+feedback.multiplier;el.append(formula);}const value=document.createElement('strong');value.textContent=damage.toLocaleString();el.append(value);$('#damageLayer').append(el);const sr=scene.getBoundingClientRect(),er=enemy.getBoundingClientRect(),r=el.getBoundingClientRect(),half=Math.min(sr.width*.46,r.width/2),x=Math.max(half+4,Math.min(sr.width-half-4,er.left-sr.left+er.width*.5)),y=Math.max(r.height/2+6,Math.min(sr.height-r.height/2-6,er.top-sr.top+er.height*.3));el.style.left=x+'px';el.style.top=y+'px';el.dataset.stage='impact';el.animate([{transform:'translate(-50%,-50%) scale(.55)',opacity:0},{transform:'translate(-50%,-50%) scale(1.14)',opacity:1,offset:.16},{transform:'translate(-50%,-50%) scale(1)',opacity:1,offset:.35},{transform:'translate(-50%,calc(-50% - 13px)) scale(1)',opacity:0}],{duration:720,easing:'ease-out',fill:'forwards'});setTimeout(()=>el.remove(),720);state.visualUntil=Math.max(state.visualUntil,clock()+720);return el;}

function comboEffect(n){puzzlePopup(state.combo+' COMBO');renderPuzzleMeter();}
function renderPuzzleMeter(){const now=battleElapsed(),active=state.phase==='battle'&&now<state.feverUntil;state.combo=comboCount(state.comboState,clock());renderTimers();$('#liveCombo').textContent=state.combo;$('#liveChain').textContent=state.resolving?state.chain:0;$('#puzzleScore').textContent=state.score.toLocaleString()+'점';$('#game').classList.toggle('fever-active',active);$('#board').dataset.feverLabel=active?'FEVER ×'+state.rules.feverMultiplier+' · '+Math.max(0,state.feverUntil-now).toFixed(1)+'s':'';let feverFrame=$('.fever-spectacle');if(!feverFrame){feverFrame=document.createElement('div');feverFrame.className='fever-spectacle';feverFrame.setAttribute('aria-hidden','true');$('#game').append(feverFrame);}feverFrame.hidden=!active;$('#feverStatus').textContent=active?'FEVER ×'+state.rules.feverMultiplier+' · '+Math.max(0,state.feverUntil-now).toFixed(1)+'초':'';}
function addCombo(chain){const now=battleElapsed();state.combo=addComboHit(state.comboState,clock());state.maxCombo=Math.max(state.maxCombo,state.combo);if(state.combo>=state.rules.feverThreshold&&now>=state.feverUntil){state.feverUntil=now+state.rules.feverSeconds;state.events.push({type:'fever',combo:state.combo,t:now,multiplier:state.rules.feverMultiplier});puzzlePopup('FEVER TIME!','fever-entry');$('#game').animate([{filter:'brightness(1)'},{filter:'brightness(1.3)',offset:.25},{filter:'brightness(1)'}],{duration:650,easing:'ease-out'});}comboEffect(chain);return now<state.feverUntil?state.rules.feverMultiplier:1;}
function selectLeader(){return selectPrepSkill(state.rules.leaderHero);}
function selectPrepSkill(hero){if(state.phase!=='prep'||state.paused||state.finished||state.warmup)return;if(hero!==state.rules.leaderHero){toast('준비 스킬은 선택한 리더만 쓸 수 있어요.');return;}if(state.leaderUsed){toast('이번 준비 페이즈에서 이미 사용했어요.');return;}selected=null;paint=null;leaderRemaining=0;if(party[hero]>=3){const plan=planExtraPrep(party[hero],state.board,state.ids,state.rng,state.rules.columns);if(!plan){state.leaderUsed=true;renderTools();toast('적용할 대상이 없어요. 준비를 이어가세요.');return;}const previous=captureStones($('#board')),before=state.board.slice(),next=applyPuzzlePlan(state.board,state.ids,plan);state.board=next.board;state.ids=next.ids;state.leaderUsed=true;skillCutin(hero,true);renderBoard(false,previous,plan.kind==='reorder'?{kind:'skillSort'}:null);showPuzzleVFX(hero,'prep',plan.cells,plan.index);state.events.push({type:'prepSkill',hero,character:party[hero],plan,before,after:state.board.slice()});auditResolution({stage:'prepSkill',hero,character:party[hero],plan,before,after:state.board.slice()});}else if(party[hero]===2){const index=randomSkillTarget(hero,'prep',state.board,state.ids,new Set(),state.rng,state.rules.columns);if(index===null){toast('모든 행이 이미 정렬돼 있어요.');return;}skillCutin(hero,true);usePrepRow(index);}else{const color=PREP_SKILLS[hero].color,candidates=state.board.map((_,i)=>i).filter(i=>state.board[i]<state.rules.colors&&state.board[i]!==color);if(!candidates.length){toast('변환할 돌이 없어요.');return;}skillCutin(hero,true);leaderRemaining=Math.min(2,candidates.length);paint=color;while(leaderRemaining){const pick=Math.floor(state.rng()*candidates.length),index=candidates.splice(pick,1)[0];applyPaint(index);}}$('#statusText').textContent=PREP_SKILLS[hero].name+' · 무작위 대상 적용 완료';render();}

function usePrepRow(index){const hero=state.rules.leaderHero,plan=planTargetSkill(hero,'prep',state.board,state.ids,index);if(!plan){toast('이미 정렬된 행이에요. 다른 행을 골라 주세요.');return;}const previous=captureStones($('#board')),before=state.board.slice(),next=applyPuzzlePlan(state.board,state.ids,plan);state.board=next.board;state.ids=next.ids;state.leaderUsed=true;state.prepAim=false;leaderRemaining=0;state.events.push({type:'prepSkill',hero,plan,before,after:state.board.slice()});showPuzzleVFX(hero,'prep',plan.cells,index);renderBoard(false,previous,{kind:'skillSort'});renderTools();}
const swapWindow=1000;
function previewSwap(){
 const result=state.wave?state.wave.preview(state.board,state.ids):detect(detectionBoard(),state.rules);
 if(!result){$$('.swelling').forEach(tile=>tile.classList.remove('swelling'));return;}
 // Highlight the match itself, not incidental splash damage from an item.
 const targets=new Set([...result.lineCells,...result.matchCells]);
 for(const tile of $$('#board .tile'))tile.classList.toggle('swelling',targets.has(Number(tile.dataset.index)));
}
function hideSwap(){
 state.showSwap=false;
 $('#swapProgress').hidden=true;
 $('#board').style.removeProperty('--swell');
 for(const tile of $$('#board .swelling'))tile.classList.remove('swelling');
}
window.addEventListener('resize',()=>{if(state?.showSwap)$('#swapProgress').style.top=$('#board').offsetTop+'px';});
function renderTimers(){
 const now=state.paused?state.pauseAt:clock();
 const combo=$('#comboGauge');
 const active=state.phase==='battle'&&!state.finished&&!state.settling;
 const left=comboFraction(state.comboState,now);
 combo.hidden=!(active&&state.rules.comboGauge&&left>0);
 if(!combo.hidden){
  combo.style.setProperty('--left',left);
  combo.classList.toggle('urgent',left<=.25);
 }
 if(!state.showSwap)return;
 const fraction=Math.max(0,Math.min(1,(state.freeReadyAt-now)/swapWindow));
 const rail=$('#swapProgress');
 rail.style.setProperty('--left',fraction);
 if(!active||fraction<=0){hideSwap();return;}
 const progress=1-fraction;
 $('#board').style.setProperty('--swell',1+.16*progress*progress);
}
function scheduleFreeResolve(token,fromSwap=false){
 if(state.settling){resolve(token);return;}
 // A skill cannot postpone the player's last exchange.
 if(!fromSwap&&state.showSwap)return;
 clearTimeout(freeResolveTimer);
 state.freeReadyAt=clock()+swapWindow;
 if(fromSwap){
  state.showSwap=true;
  const rail=$('#swapProgress');
  rail.hidden=false;
  rail.style.top=$('#board').offsetTop+'px';
  rail.classList.add('restarted');
  renderTimers();
  previewSwap();
  requestAnimationFrame(()=>rail.classList.remove('restarted'));
 }
 const check=()=>{
  if(token!==generation||state.finished||state.phase!=='battle'||state.settling)return;
  const left=state.freeReadyAt-clock();
  if(state.paused||left>0){freeResolveTimer=setTimeout(check,state.paused?50:Math.ceil(left));return;}
  hideSwap();
  state.freeReadyAt=0;
  if(state.wave)captureMove(token);
  else if(!state.resolving)resolve(token);
 };
 freeResolveTimer=setTimeout(check,swapWindow);
}

function tickSkills(){const now=Math.min(clock(),state.deadline),dt=Math.max(0,Math.min(.2,(now-state.skillTick)/1000));state.skillTick=now;if(state.phase!=='battle'||state.warmup||state.paused||state.finished||state.settling)return;for(let h=0;h<3;h++)state.charges[h]=chargeOverTime(state.charges[h],dt);}

function renderSkillHUD(){for(let h=0;h<3;h++){const card=$('#card'+h);let label=card.querySelector('.skill-state');if(!label){label=document.createElement('strong');label.className='skill-state';card.append(label);}let badge=card.querySelector('em');if(!badge){badge=document.createElement('em');badge.textContent='LEADER';card.append(badge);}badge.hidden=h!==state.rules.leaderHero;const status=skillAvailability(state.charges[h]),prep=state.phase==='prep';card.disabled=state.finished||state.paused||state.settling;const ready=!prep&&!state.settling&&!state.finished&&!state.warmup&&status.ready&&!state.casting[h],wasReady=card.classList.contains('skill-ready');card.classList.toggle('skill-ready',ready);if(ready&&!wasReady){card.animate([{transform:'translateY(0) scale(1)'},{transform:'translateY(-7px) scale(1.16)',offset:.35},{transform:'translateY(1px) scale(.98)',offset:.7},{transform:'translateY(0) scale(1)'}],{duration:540,easing:'ease-out'});const flash=document.createElement('div');flash.className='ready-sweep';flash.setAttribute('aria-hidden','true');card.append(flash);setTimeout(()=>flash.remove(),800);}card.classList.toggle('skill-casting',state.casting[h]);const saved=state.finishers.includes(h),automatic=state.autoHero===h;card.classList.toggle('skill-saved',saved||automatic);label.textContent=saved?'자동 대기':automatic?'자동 발동':prep?(h===state.rules.leaderHero?(state.leaderUsed?'준비 사용 완료':PREP_SKILLS[h].name):'준비 리더 아님'):state.casting[h]?(state.skillQueue.some(entry=>entry.hero===h)?'발동 대기':'발동 중'):state.settling?'종료 대기':state.skillTarget===h?(SKILLS[h].axis==='row'?'행 선택':'열 선택'):state.warmup?'시작 대기':status.ready?'READY!':Math.floor(status.gauge)+'%';card.dataset.gauge=state.charges[h].toFixed(2);delete card.dataset.cooldown;card.dataset.skillUses=state.skillUses[h];card.title=prep?PREP_SKILLS[h].name+' · '+PREP_SKILLS[h].description:SKILLS[h].name+' · '+SKILLS[h].description+' · 게이지 100%에 사용';card.setAttribute('aria-label',HEROES[party[h]].name+' · '+(prep?PREP_SKILLS[h].name:SKILLS[h].name)+' · '+label.textContent);
 if(lab){
  const blessed=party[h]===3&&state.blessings>0&&!state.finished;
  card.classList.toggle('blessed',blessed);
  if(blessed)card.dataset.blessing='족보 ×2'+(state.blessings>1?' · '+state.blessings+'회':'');
  else delete card.dataset.blessing;
  if(blessed)card.setAttribute('aria-label',card.getAttribute('aria-label')+' · '+card.dataset.blessing);
 }
}$('#enemy').classList.remove('exposed');}

function useSkill(hero){if(state.finished||state.paused||state.settling)return;if(state.phase==='battle'&&remaining()<=0){beginSettlement();return;}if(state.phase!=='battle'){selectPrepSkill(hero);return;}if(state.warmup||state.casting[hero])return;if(state.skillTarget===hero){cancelSkillTarget();return;}const status=skillAvailability(state.charges[hero]);if(!status.ready){toast('게이지 '+Math.floor(status.gauge)+'% · 같은 속성 돌을 지우면 빨리 충전돼요.');return;}const index=randomSkillTarget(hero,'battle',state.board,state.ids,new Set(state.pendingVisual.keys()),state.rng,state.rules.columns);if(index===null){toast(party[hero]===0?'지울 빨간 불 블록이 없어요.':party[hero]===2?'풀 블록 3개와 족보를 놓을 공간이 필요해요.':party[hero]===5?'아이템으로 바꿀 일반 돌 2개가 필요해요.':'지금은 적용할 돌이 없어요.');return;}selected=null;queueSkill(hero,index);}

function cancelSkillTarget(){state.skillTarget=null;$('#board').querySelectorAll('.skill-aim').forEach(el=>el.classList.remove('skill-aim'));renderBoard();renderTools();}
function previewSkillTarget(index){if(state.skillTarget===null&&!state.prepAim)return;const axis=state.prepAim?'row':SKILLS[state.skillTarget].axis;for(const el of $('#board').querySelectorAll('.tile')){const i=Number(el.dataset.index);el.classList.toggle('skill-aim',axis==='row'?Math.floor(i/6)===Math.floor(index/6):i%6===index%6);}}
function chargeDestroyedCells(cells,sourceHero=null){if(state.settling||remaining()<=0)return;const gain=chargePartyForCells(state.board,cells,sourceHero===null?null:party[sourceHero],party);gain.forEach((amount,h)=>state.charges[h]=Math.min(100,state.charges[h]+amount));}
function detectionBoard(){return state.board.map((c,i)=>state.pendingVisual.has(state.ids[i])?null:c);}
// Keep skill art, announcement and board effect together. Swaps on free cells stay live.
async function queueSkill(hero,index,automatic=false){
 const token=generation;
 state.casting[hero]=true;
 state.skillQueue.push({hero,index,automatic});
 renderHUD();
 if(state.runningQueue)return;
 state.runningQueue=true;
 try{
  while(state.skillQueue.length){
   while(state.paused||(state.settling&&state.resolving)||state.pendingVisual.size||$('.skill-cutin')||state.pendingAttacks||state.fallUntil-clock()>320){
    if(!await delay(20,token))return;
   }
   const next=state.skillQueue.shift();
   if(next.automatic){
    state.autoHero=next.hero;
    $('#inputHint').textContent=finalHint();
   }
   try{await castTargetSkill(next.index,next.hero);}
   finally{
    if(token===generation){
     state.casting[next.hero]=false;
     state.autoHero=null;
     if(state.settling)$('#inputHint').textContent=finalHint();
    }
   }
   if(token!==generation||state.finished)return;
   renderHUD();
  }
 }finally{if(token===generation)state.runningQueue=false;}
}
async function castTargetSkill(index,hero=state.skillTarget){
 if(hero===null)return;
const token=generation;state.skillTarget=null;state.charges[hero]=0;beginComboProcessing(state.comboState,clock());state.casting[hero]=true;state.skillUses[hero]++;
 // Do not start a second automatic clear between a queued cut-in and its effect.
 state.skillWindup=true;
 skillCutin(hero,false,true);renderTools();renderHUD();try{
 if(!await delay(330,token))return;
 state.skillWindup=false;
 const reserved=new Set(state.pendingVisual.keys());
 if(lab&&[4,5].includes(party[hero]))index=randomSkillTarget(hero,'battle',state.board,state.ids,reserved,state.rng,state.rules.columns);
 // A previous cast may have moved the target while this card was queued.
 const makePlan=target=>target===null?null:planTargetSkill(hero,'battle',state.board,state.ids,target,reserved,state.rules.columns,state.rng);
 let plan=makePlan(index);
 if(!plan&&state.settling){
  index=randomSkillTarget(hero,'battle',state.board,state.ids,reserved,state.rng,state.rules.columns);
  plan=makePlan(index);
 }
 if(!plan){state.charges[hero]=100;state.skillUses[hero]--;toast('대상이 사라져 게이지를 돌려드렸어요.');return;}
if(state.autoHero===hero){
 state.autoUses++;
 const event={type:'autoSkill',hero,skill:SKILLS[hero].name,t:battleElapsed()};
 state.events.push(event);
 auditResolution({stage:'autoSkill',...event});
}
const before=state.board.slice(),previous=captureStones($('#board'));
if(plan.kind==='bless'){
 state.blessings++;
 state.visualUntil=Math.max(state.visualUntil,clock()+850);
 labFx.showBlessing($('#board'),$('#card'+hero));
 state.events.push({type:'puzzleSkill',hero,plan,t:battleElapsed()});
 auditResolution({stage:'puzzleSkill',hero,plan,before,after:state.board.slice()});
 $('#statusText').textContent='빛의 축복 · 다음 족보 공격 ×2';
 renderHUD();
 return;
}
if(plan.paired){
 const [a,b]=plan.cells.map(i=>state.ids[i]);
 state.twins.set(a,b);state.twins.set(b,a);
}
if(['convert','reorder','createItems'].includes(plan.kind)){const applied=applyPuzzlePlan(state.board,state.ids,plan),action={kind:plan.kind==='reorder'?'gather':'infuse'},duration=plan.kind==='reorder'?motionTime(action):650;state.board=applied.board;state.ids=applied.ids;state.directMatch=plan.shapeCells||plan.cells;state.fallUntil=Math.max(state.fallUntil,clock()+duration);renderBoard(false,previous,action);if(plan.kind==='createItems'){
  showForge($('#board'),plan.cells);
  if(plan.paired)labFx.showBond($('#board'),plan.cells);
  state.visualUntil=Math.max(state.visualUntil,clock()+910);
 }else if(plan.axis==='eclipse'){
  labFx.showEclipse($('#board'),plan.cells,stoneSrc(plan.from));
  state.visualUntil=Math.max(state.visualUntil,clock()+850);
 }else showPuzzleVFX(hero,'main',plan.shapeCells||plan.cells,plan.index??index);
 $('#statusText').textContent=SKILLS[hero].name+(plan.patternName?' · '+plan.patternName+' 조립!':plan.paired?' · 두 폭탄 연결!':plan.axis==='eclipse'?' · '+names[plan.from]+' '+plan.cells.length+'개 → 어둠':plan.kind==='createItems'?' · 폭탄 + 십자 제작!':' 발동!');for(const i of plan.shapeCells||plan.cells){const cell=$('#board [data-index="'+i+'"]'),cls=plan.kind==='reorder'?'skill-gathered':'skill-forged';cell?.classList.add(cls);if(plan.kind==='createItems')cell?.querySelector('img').animate([{transform:'scale(.3)',filter:'brightness(1.8)'},{transform:'scale(1.22)',filter:'brightness(1.3)',offset:.6},{transform:'scale(1)',filter:'brightness(1)'}],{duration,easing:'ease-out'});setTimeout(()=>cell?.classList.remove(cls),1300);}state.events.push({type:'puzzleSkill',hero,plan,before,after:state.board.slice()});auditResolution({stage:'puzzleSkill',hero,plan,before,after:state.board.slice(),idsBefore:[...previous.keys()],idsAfter:state.ids.slice()});renderHUD();if(!await delay(duration,token))return;}else{const found=detectSkillClear(detectionBoard(),state.rules,plan.cells),cells=found.allCells.filter(i=>!state.pendingVisual.has(state.ids[i])),ids=cells.map(i=>state.ids[i]),colors=cells.map(i=>state.board[i]);openWave(found,1);state.wave.skillIds=new Set(ids);for(const item of found.items||[])if(item.type===2&&!state.settling&&remaining()>0)state.deadline+=2000;mark(cells,'reserved');mark(cells,'skill-pending');mark(found.itemCells||[],'item-impact');if(plan.axis==='wave')labFx.showWave($('#board'),plan.path);else showPuzzleVFX(hero,'main',cells,index);if(found.allClear)connectLines($('#board'),[{cells,axis:'connected',color:3,recipe:ALL_CLEAR_RECIPE}]);
 const columns=state.rules.columns;
 const ordered=cells.slice().sort((a,b)=>a-b);
 const paths=[];
 if(found.allClear){
  paths.push({ids:ordered.map(i=>state.ids[i]),line:true,allClear:true});
 }else{
  const direct=new Set(plan.cells);
  const primary=ordered.filter(i=>direct.has(i));
  if(plan.axis==='cross'){
   const row=Math.floor(plan.index/columns);
   paths.push({ids:primary.filter(i=>Math.floor(i/columns)===row).map(i=>state.ids[i]),line:true});
   paths.push({ids:primary.filter(i=>i%columns===plan.index%columns).map(i=>state.ids[i]),line:true});
  }else paths.push({ids:primary.map(i=>state.ids[i]),line:true});
  paths.push({ids:ordered.filter(i=>!direct.has(i)).map(i=>state.ids[i]),line:true,item:true});
 }
 const steps=burstSteps(paths,columns);
 if(!await delay(180,token))return;
 if(!await popSteps(steps,plan.axis==='wave'?80:55,token,false))return;
 if(!await delay(150,token))return;const allRemoved=await dropWave(token,hero);
 if(!allRemoved)return;
 const removed=allRemoved.slice(0,ids.length);
 const feverMultiplier=removed.length?addCombo(1):(battleElapsed()<state.feverUntil?state.rules.feverMultiplier:1);renderPuzzleMeter();const clearScore=found.allClear?scoreDetection(found,state.rules,1,feverMultiplier):null;
 const award=lab&&clearScore?roster.blessScore(clearScore,state.blessings>0):clearScore;
 if(award?.blessed){
  state.blessings--;
  state.events.push({type:'blessing',bonus:clearScore.total,recipe:clearScore.recipe});
 }
 const damage=award?.total??Math.round(removed.length*state.rules.matchPerTile*feverMultiplier);state.score+=damage;state.events.push({type:'puzzleSkill',hero,plan,before,cells:removed,removedIds:ids,after:state.board.slice(),damage});auditResolution({stage:'puzzleSkill',hero,plan,before,cells:removed,removedIds:ids,after:state.board.slice(),damage});launchAttack(damage,[hero],found.allClear,token,found.allClear?damage:0,true,{recipe:award?.recipe||'',multiplier:feverMultiplier,baseScore:Math.round(damage/feverMultiplier)});}if(!state.finished){if(state.rules.mode==='free')scheduleFreeResolve(token);else resolve(token);}}finally{if(token===generation){state.casting[hero]=false;endComboProcessing(state.comboState,clock());renderHUD();renderTools();}}}
function showPuzzleVFX(hero,phase,cells,index){state.visualUntil=Math.max(state.visualUntil,clock()+1500);const identity=party[hero];if(identity>=3||identity===2&&phase==='main'){showExtraPuzzleVFX(identity,phase,cells,index);return;}if(identity===0&&phase==='main'){for(const i of cells)if(state.board[i]===0){showPuzzleVFX(hero,'prep',[i],i);const tile=$('#board [data-index="'+i+'"]');tile?.animate([{filter:'brightness(1)'},{filter:'brightness(2)',offset:.45},{filter:'brightness(1)'}],{duration:650});}return;}const board=$('#board'),body=board.parentElement,br=board.getBoundingClientRect(),pr=body.getBoundingClientRect(),layer=document.createElement('div');layer.className='puzzle-vfx-layer';Object.assign(layer.style,{left:br.left-pr.left+'px',top:br.top-pr.top+'px',width:br.width+'px',height:br.height+'px'});const art=document.createElement('img');art.src='assets/fx-'+phase+'-'+identity+'-v2.png';art.className='puzzle-vfx-art '+phase+'-vfx-'+identity;const row=Math.floor(index/6),col=index%6;if(phase==='prep'&&identity!==2){const rect=board.querySelector('[data-index="'+index+'"]').getBoundingClientRect();Object.assign(art.style,{left:rect.left-br.left-rect.width*.3+'px',top:rect.top-br.top-rect.height*.3+'px',width:rect.width*1.6+'px',height:rect.height*1.6+'px'});}else if(identity===0||phase==='prep'){Object.assign(art.style,{left:'-20%',top:(row/7*100-5)+'%',width:'140%',height:'27%'});}else{Object.assign(art.style,{left:(col/6*100-7)+'%',top:'0',width:'32%',height:'100%'});}layer.append(art);body.append(layer);setTimeout(()=>layer.remove(),1500);}
function renderInputMode(){
 const prep=state.phase==='prep';
 $('#modeTitle').textContent=prep?'준비 · 자유 교환':modeNames[state.rules.mode];
 $('#modeDescription').textContent=prep?'아무 두 돌을 탭하거나 드래그해서 자리를 바꾸세요. 전투에서는 '+modeNames[state.rules.mode]+'로 바뀌어요.':modeDescriptions[state.rules.mode];
}
function inputMode(){return state.phase==='prep'?'free':state.rules.mode;}
function tap(index){if(state.finished||state.paused||state.locked)return;if(state.skillTarget!==null){castTargetSkill(index);return;}if(state.prepAim){usePrepRow(index);return;}if(paint!==null){applyPaint(index);return;}if(inputMode()==='shift'){selected=selected===index?null:index;$('#statusText').textContent='선택한 돌에서 밀어 보세요. 키보드는 방향키를 사용해요.';renderBoard();return;}if(selected===null){selected=index;renderBoard();return;}if(selected===index){selected=null;renderBoard();return;}const a=selected;selected=null;if(inputMode()==='adjacent'&&!adjacent(a,index,state.rules.columns)){selected=index;renderBoard();toast('인접 교환에서는 바로 이웃한 두 돌을 골라 주세요.');return;}commitMove({kind:'swap',a,b:index});}
async function commitMove(action){if(state.locked||state.paused||state.finished)return;if(remaining()<=0){state.phase==='prep'?startBattle():beginSettlement();return;}state.visualUntil=Math.max(state.visualUntil,clock()+motionTime(action));const startingPhase=state.phase,token=generation,previous=captureStones($('#board')),before=state.board.slice();state.board=action.kind==='shift'?shift(state.board,action.index,action.axis,action.direction,state.rules):swap(state.board,action.a,action.b);state.ids=action.kind==='shift'?shift(state.ids,action.index,action.axis,action.direction,state.rules):swap(state.ids,action.a,action.b);selected=null;state.events.push({type:'move',phase:state.phase,t:+remaining().toFixed(2),action,boardBefore:before});if(state.phase==='prep')state.prepMoves++;else{state.moves++;state.pendingInput=true;}renderBoard(false,previous,action);
 if(state.wave) {
  refreshConnections();
  if(state.rules.mode!=='free')captureMove(token);
 }
 renderHUD();if(startingPhase==='prep'){state.locked=false;$('#board').classList.remove('locked');return;}if(state.rules.mode==='free'){scheduleFreeResolve(token,true);return;}if(state.wave)return;if(state.resolving){state.resolvePending=true;return;}if(!await delay(90,token))return;if(state.phase!==startingPhase||state.warmup)return;await resolve(token);}
async function delay(ms,token){const end=clock()+ms;while(clock()<end||state.paused){if(token!==generation||state.finished)return false;await new Promise(r=>setTimeout(r,20));}return token===generation&&!state.finished;}
function mark(cells,className){
for(const i of cells){const el=$(`#board [data-index="${i}"]`);el?.classList.add(className);if(el){if(className==='reserved')el.classList.remove('swelling');const classes=state.pendingVisual.get(el.dataset.uid)||new Set();classes.add(className);state.pendingVisual.set(el.dataset.uid,classes);}}}
async function attack(damage,colors,isLine,token,lineDamage=0,skill=false,feedback={}){
 if(!damage)return true;
 // Only stagger overlapping score flights. Input, scoring and previews keep running.
 const now=clock(),launchAt=Math.max(now,state.nextFlightAt||0);
 state.nextFlightAt=launchAt+200;
 if(launchAt>now&&!await delay(launchAt-now,token))return false;
 const source=scoreFlight(damage,feedback.multiplier||1);auditResolution({stage:'attackStart',at:clock(),damage,flightMs:420});try{if(!await delay(80,token))return false;source.dataset.stage='travel';for(const color of new Set(colors)){const assigned=skill?color:party.indexOf(color),hero=assigned>=0?assigned:state.rules.leaderHero;$('#hero'+hero).classList.remove('attacking');void $('#hero'+hero).offsetWidth;$('#hero'+hero).classList.add('attacking');projectile($('.battle-scene'),$('#hero'+hero),$('#enemy'),skill?HEROES[party[hero]].color:color,isLine);}if(!await delay(340,token))return false;source.remove();if(remaining()<=0&&!state.settling)beginSettlement();auditResolution({stage:'attackImpact',at:clock(),damage});const actual=Math.min(state.hp,damage);state.hp=Math.max(0,state.hp-damage);state.totalDamage+=actual;if(skill)state.skillDamage+=actual;state.lineDamage+=Math.round(actual*lineDamage/damage);enemyScore(damage,feedback);$('#enemy').classList.remove('hit');void $('#enemy').offsetWidth;$('#enemy').classList.add('hit');$('.battle-scene').animate([{transform:'translate(0,0)'},{transform:'translate(-7px,4px)'},{transform:'translate(6px,-3px)'},{transform:'translate(-3px,2px)'},{transform:'translate(0,0)'}],{duration:280});tone('line');renderHUD();if(state.hp<=0&&!state.settling)finish(true);return true;}finally{source.remove();}}
function launchAttack(...args){const token=generation;state.pendingAttacks++;attack(...args).catch(error=>console.error('Attack animation failed',error)).finally(()=>{if(token===generation){state.pendingAttacks--;tryFinishSettlement();}});}
function drawConnection(group,cells){
 const svg=connectLines($('#board'),[{...group,cells}]);
 state.wave.links.set(svg,{...group,cells});
}
function refreshConnections(){
 const wave=state.wave;
 for(const [svg,group] of [...wave.links]){
  const next=group.ids.map(uid=>state.ids.indexOf(uid));
  if(next.every((i,k)=>i===group.cells[k]))continue;
  svg.remove();wave.links.delete(svg);
  const live=next.filter(i=>!wave.broken.has(state.ids[i]));
  if(live.length>1)drawConnection({...group,ids:live.map(i=>state.ids[i])},live);
 }
}
function clearGroups(found){if(found.allClear)return[{color:3,cells:found.allCells,axis:'connected',item:false,allClear:true,recipe:ALL_CLEAR_RECIPE}];const normal=found.allCells.filter(i=>!(found.itemCells||[]).includes(i)),left=new Set(normal),groups=[];while(left.size){const seed=left.values().next().value,cells=[seed],color=state.board[seed];left.delete(seed);for(let k=0;k<cells.length;k++)for(const j of [...left])if(state.board[j]===color&&adjacent(cells[k],j,state.rules.columns)){left.delete(j);cells.push(j);}const recipe=found.groups?.find(g=>g.cells.some(i=>cells.includes(i))&&g.multiplier>1);groups.push({color,cells,axis:'connected',item:false,recipe:recipe?{name:recipe.name,multiplier:recipe.multiplier}:null});}const extra=found.allCells.filter(i=>(found.itemCells||[]).includes(i));if(extra.length)groups.push({cells:extra,item:true});return groups;}
async function previewClearWave(groups,token){let recipe=false;for(let group of groups){const cells=group.ids.map(uid=>state.ids.indexOf(uid)).filter(i=>i>=0);if(!group.item){drawConnection(group,cells);recipe=recipe||!!group.recipe;}for(const i of cells)mark([i],'charging');}auditResolution({stage:'clearPreview',at:clock(),groups:groups.length,previewMs:recipe?520:140});$('#board').dataset.previewGroups=groups.length;$('#board').dataset.previewMs=recipe?520:140;state.events.push({type:'clearPreview',groups:groups.length,previewMs:recipe?520:140,t:battleElapsed()});return delay(recipe?520:140,token);}
// One clock per match. Resolve by identity on every beat so live shifts
// still move unbroken stones and overlapping matches never pop one twice.
async function popSteps(steps,interval,token,withSound){
 const wave=state.wave,board=$('#board');
 for(const step of steps){
  const hit=[],normal=[];
  for(const {uid,line} of step){
   const index=state.ids.indexOf(uid);
   if(index<0||wave.broken.has(uid))continue;
   wave.broken.add(uid);
   (line?hit:normal).push(index);
  }
  if(hit.length)burst(board,hit,state.board,true);
  if(normal.length)burst(board,normal,state.board,false);
  mark([...hit,...normal],'clearing');
  if(withSound&&(hit.length||normal.length))tone('match');
  if(!await delay(interval,token))return false;
 }
 return true;
}
async function clearTogether(groups,owner,token){
 const paths=[];
 for(const group of groups){
  let ids=group.ids.filter(uid=>owner.has(uid));
  if(!ids.length)continue;
  if(group.allClear)ids.sort((a,b)=>state.ids.indexOf(a)-state.ids.indexOf(b));
  else if(group.recipe){
   const cells=ids.map(uid=>state.ids.indexOf(uid)).filter(i=>i>=0);
   ids=connectedShapeTrace(cells,state.rules.columns).order.map(i=>state.ids[i]);
  }
  paths.push({...group,ids});
 }
 if(!paths.length)return true;
 const main=paths.find(g=>g.recipe)||paths[0];
 const count=paths.filter(g=>!g.item).length;
 const label=main.recipe?main.recipe.name+' ×'+main.recipe.multiplier:names[main.color];
 $('#statusText').textContent=count>1?count+'개 동시 연결 · '+owner.size+'개 제거'
  :main.item?'아이템 범위에 닿은 블록 제거':label+' '+main.ids.length+'개 연결';
 const steps=burstSteps(paths,state.rules.columns);
 return popSteps(steps,main.recipe?70:60,token,true);
}

function showTriggeredPairs(found){
 if(!lab||!state.twins.size)return;
 for(const {index} of found.items||[]){
  const other=state.rules.pairedBomb(index);
  if(other>index&&found.items.some(item=>item.index===other))labFx.showBond($('#board'),[index,other],true);
 }
}
function openWave(found,chain){
 showTriggeredPairs(found);
 if(state.settling&&found.allClear)state.finalClear=true;
 const wave=openMatchWindow(state.board,state.ids,state.rules,found);
 state.wave={...wave,chain,links:new Map(),jobs:[]};
}
function captureMove(token){
 state.pendingInput=false;
 const wave=state.wave;
 const next=wave.capture(state.board,state.ids);
 if(!next)return;
 const {found,added}=next;
 showTriggeredPairs(found);
 auditResolution({stage:'extraMatch',at:clock(),ids:state.ids.slice(),cells:found.allCells,added,items:found.items});
 wave.jobs.push(playMatch(found,wave.chain,token,added));
}
// Commit the hit immediately. Each match has its own preview clock and only
// animates destruction for the stones it first claimed.
async function playMatch(found,chain,token,owned=found.allCells){
 const owner=new Set(owned.map(i=>state.ids[i]));
 const groups=clearGroups(found).map(g=>({...g,ids:g.cells.map(i=>state.ids[i])}));
 for(const item of found.items||[]){mark(item.cells.filter(i=>found.allCells.includes(i)),'item-impact');if(item.type===2&&!state.settling&&remaining()>0)state.deadline+=2000;puzzlePopup(item.type===2&&state.settling?'TIME ITEM':['BOMB!','CROSS!','TIME +2s'][item.type],'item');state.events.push({type:'item',item:item.type,t:battleElapsed()});}
 mark(found.allCells,'reserved');state.chain=chain;state.maxChain=Math.max(state.maxChain,chain);const feverMultiplier=addCombo(chain);
 const normal=scoreDetection(found,state.rules,chain,feverMultiplier);
 const score=lab?roster.blessScore(normal,state.blessings>0):normal;
 if(score.blessed){
  state.blessings--;
  state.events.push({type:'blessing',bonus:normal.total,recipe:normal.recipe});
  labFx.showBlessing($('#board'),$('#card'+party.indexOf(3)),found.allCells);
  renderSkillHUD();
 }
 const baseScore=scoreDetection(found,state.rules,chain);state.rawAttackDamage+=baseScore.total;state.score+=score.total;renderPuzzleMeter();state.events.push({type:'resolve',chain,t:+remaining().toFixed(2),lineCells:found.lineCells,matchCells:found.matchCells,lineDamage:score.lineDamage,matchDamage:score.matchDamage,recipe:score.recipe});
 if(found.lineCells.length){mark(found.lineCells,'line');$('#battleBanner').textContent=score.recipe?`${score.recipe} · LINE ${Math.max(...found.lines.map(x=>x.cells.length))}`:`LINE ${Math.max(...found.lines.map(x=>x.cells.length))}`;state.lineCount+=found.lines.length;}
 if(found.matchCells.length){mark(found.allCells,'match');state.matchCount+=found.small.length;}
 if(remaining()<=0&&!state.settling)beginSettlement();
 if(!await previewClearWave(groups,token))return;
 if(!await clearTogether(groups,owner,token))return;
 launchAttack(score.total,[...new Set([...found.lines,...found.small].map(group=>group.color))],found.lineCells.length>0,token,score.lineDamage,false,{recipe:score.recipe,multiplier:feverMultiplier,baseScore:baseScore.total});
 await delay(130,token);
}
// More matches can start during an earlier preview or the sequential pops.
// Drain new work before doing one gravity pass at the final stone positions.
async function dropWave(token,skillHero=null){
 const wave=state.wave;
 for(let cursor=0;cursor<wave.jobs.length;){
  const pending=wave.jobs.slice(cursor);
  cursor=wave.jobs.length;
  await Promise.all(pending);
  if(token!==generation||state.finished)return null;
 }
 if(token!==generation||state.finished)return null;
 const matchedIds=[...wave.claimed],cells=matchedIds.map(uid=>state.ids.indexOf(uid));
 const source=wave.skillIds;
 if(source){
  chargeDestroyedCells(cells.filter((_,i)=>source.has(matchedIds[i])),skillHero);
  chargeDestroyedCells(cells.filter((_,i)=>!source.has(matchedIds[i])));
 }else chargeDestroyedCells(cells);
 auditResolution({stage:'remove',chain:wave.chain,ids:state.ids.slice(),colors:state.board.slice(),removedIds:matchedIds,cells});
 const previous=captureStones($('#board'));
 for(const uid of matchedIds){
  state.pendingVisual.delete(uid);
  if(lab&&state.twins.has(uid)){
   state.twins.delete(state.twins.get(uid));state.twins.delete(uid);
  }
 }
 retainSelectionAfterDrop(cells);
 state.ids=fallIds(state.ids,cells);
 state.board=collapse(state.board,cells,state.rules,state.rng);
 state.wave=null;
 $('#board').querySelectorAll('.line-connections').forEach(el=>el.remove());
 renderBoard(false,previous);renderHUD();
 return cells;
}
async function waitForDrops(token){
 while(state.skillWindup||state.pendingVisual.size||state.fallUntil>clock()||state.paused){
  if(!await delay(Math.max(20,state.fallUntil-clock()),token))return false;
 }
 return token===generation&&!state.finished;
}
async function resolve(token){if(state.resolving){state.resolvePending=true;return;}state.resolvePending=false;beginComboProcessing(state.comboState,clock());state.resolving=true;renderHUD();let hadMatch=false;state.rawAttackDamage=0;try{
for(let chain=1;token===generation&&!state.finished;chain++){
 if(token!==generation||state.finished)return;if(remaining()<=0&&!state.settling)beginSettlement();
 if(!state.settling&&chain>1&&state.rules.mode==='free'&&clock()<(state.freeReadyAt||0))break;
 if(!await waitForDrops(token))return;
 if(!state.settling&&remaining()<=0)beginSettlement();
 if(!state.settling&&clock()<(state.freeReadyAt||0))break;
 // Only an unprocessed input, a direct skill pattern or the one final
 // all-clear check can open a wave at zero. A refill grants no extra pass.
 if(state.settling&&!state.pendingInput&&!state.directMatch&&!state.fullBoardHit)break;
 const mask=detectionBoard();
 let found=state.fullBoardHit;
 if(!found){
  found=state.initialPrepared?detectPrepared(mask,state.rules):detect(mask,state.rules);
  if(state.settling&&!state.pendingInput&&!found.allClear){
   found=detectSkillMatch(mask,state.rules,state.directMatch);
  }
 }
 state.fullBoardHit=null;
 state.pendingInput=false;
 state.directMatch=null;
 state.initialPrepared=false;
 auditResolution({stage:'plan',at:clock(),chain,board:state.board.slice(),ids:state.ids.slice(),cells:found.allCells,items:found.items||[]});
 if(!found.allCells.length)break;
 hadMatch=true;
 openWave(found,chain);
 await playMatch(found,chain,token);
 if(token!==generation||state.finished||!await dropWave(token))return;
 if(state.settling&&!state.pendingInput&&!state.directMatch)break;
 if(!await delay(motionTime(),token))return;

}

}finally{if(token===generation){state.resolving=false;endComboProcessing(state.comboState,clock());$('#chainDamage')?.remove();if(state.resolvePending&&!state.finished){state.resolvePending=false;if(!state.settling)setTimeout(()=>{if(token===generation&&!state.finished){if(state.rules.mode==='free'){if(clock()>=(state.freeReadyAt||0))resolve(token);}else resolve(token);}},0);}}}
if(token!==generation||state.finished)return;if(state.settling){tryFinishSettlement();return;}state.locked=false;$('#board').classList.remove('locked');$('#battleBanner').textContent='';if(!hadMatch){state.emptyMoves++;$('#statusText').textContent='바로 터지지 않아도 괜찮아요. 다음 라인을 준비하세요.';}else $('#statusText').textContent=state.chain>1?`${state.chain}연쇄! 다음 한 수를 이어가세요.`:'라인을 남길지, 지금 지울지 골라 보세요.';
}

function retainSelectionAfterDrop(cells){
 if(selected===null)return;
 if(cells.includes(selected)){selected=null;return;}
 const cols=state.rules.columns;
 selected+=cols*cells.filter(i=>i>selected&&i%cols===selected%cols).length;
}
function fallIds(ids,cells){const result=ids.slice(),remove=new Set(cells),r=state.rules;for(let c=0;c<r.columns;c++){const keep=[];for(let y=r.rows-1;y>=0;y--){const i=y*r.columns+c;if(!remove.has(i))keep.push(ids[i]);}for(let y=r.rows-1;y>=0;y--){const k=r.rows-1-y;result[y*r.columns+c]=k<keep.length?keep[k]:String(state.nextId++);}}return result;}
function announceEntry(phase){const token=generation,entryDuration=phase==='prep'?1000:1500;state.warmup=true;state.locked=true;state.deadline+=entryDuration;if(phase==='prep')phaseAnnouncement($('.battle-scene'),'준비 페이즈','판을 설계하고 첫 공격을 준비하세요');else actionAnnouncement($('.battle-scene'),'START!');setTimeout(async()=>{if(token!==generation||state.finished)return;while(state.paused&&token===generation)await new Promise(r=>setTimeout(r,50));if(token!==generation||state.finished)return;state.warmup=false;state.locked=false;state.skillTick=clock();if(phase==='prep')selectPrepSkill(state.rules.leaderHero);else if(phase==='battle')resolve(token);},entryDuration);}
function updateCountdown(){if(state.warmup||state.settling)return;const limit=state.phase==='prep'?3:5,value=Math.ceil(remaining()),key=state.phase+'-'+value;if(value>0&&value<=limit&&key!==lastCountdown){lastCountdown=key;countdown($('.battle-scene'),value,state.phase==='prep');tone('match');$('#phasePill').animate([{scale:1.08},{scale:1}],{duration:200});}else if(value>limit||value<=0)$('#game').querySelector('.phase-countdown')?.remove();}
function startBattle(){if(state.phase!=='prep'||state.finished||state.warmup)return;pointer=null;state.prepUsed=+(state.rules.prepSeconds-remaining()).toFixed(2);state.prepAim=false;state.skillTarget=null;state.phase='battle';renderInputMode();state.initialPrepared=true;state.deadline=clock()+state.rules.battleSeconds*1000;state.paused=false;paint=null;leaderRemaining=0;selected=null;$('#statusText').textContent='준비한 판에서 첫 공격이 시작됩니다.';$('#battleBanner').textContent='BATTLE START';tone('line');state.warmup=true;render();announceEntry('battle');}
function record(win,reason='complete'){if(state.recordId)return;const elapsed=+Math.min(state.rules.battleSeconds,battleElapsed()).toFixed(2);const item={id:Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,7),date:new Date().toISOString(),mode:state.rules.mode,seed:state.rules.seed,prepEnabled:state.rules.prepEnabled,prepSeconds:state.rules.prepEnabled?state.rules.prepSeconds:0,prepUsed:state.prepUsed,prepMoves:state.prepMoves,win,reason,stars:rating(elapsed,win),elapsed,skillDamage:state.skillDamage,skillUses:state.skillUses.slice(),autoUses:state.autoUses,finalClear:state.finalClear,afterTimeScore:state.timeoutScore===null?0:state.score-state.timeoutScore,score:state.score,totalDamage:state.totalDamage,lineDamage:state.lineDamage,lineShare:state.totalDamage?+(state.lineDamage/state.totalDamage).toFixed(4):0,lines:state.lineCount,matches:state.matchCount,moves:state.moves,emptyMoves:state.emptyMoves,maxChain:state.maxChain,maxCombo:state.maxCombo,pauses:state.pauses,rules:state.rules,feedback:null,events:state.events};state.recordId=item.id;history.unshift(item);history=history.slice(0,60);saveHistory();renderHistory();return item;}
function finalHint(){
 if(state.autoHero!==null)return '자동 발동 · '+SKILLS[state.autoHero].name;
 if(state.finishers.length)return '시간 종료 · 남은 스킬 '+state.finishers.length+'개 자동 발동 대기';
 return '시간 종료 · 마지막 공격 처리 중';
}
function beginSettlement(){
 if(state.phase!=='battle'||state.finished||state.settling)return;
 tickSkills();
 state.finishers=readyAtTimeUp(state.charges,state.casting);
 state.timeoutScore=state.score;
 state.events.push({type:'timeUp',ready:state.finishers.slice(),score:state.score});
 // Keep the existing combo alive through end-of-battle attacks and cut-ins.
 beginComboProcessing(state.comboState,clock());
 $('#game .phase-countdown')?.remove();
 state.settling=true;$('#game').classList.add('settling');state.settlementStartedAt=clock();state.locked=true;selected=null;pointer=null;state.skillTarget=null;
 clearTimeout(freeResolveTimer);hideSwap();state.freeReadyAt=0;
 if(state.pendingInput&&state.wave)captureMove(generation);
 auditResolution({stage:'timeUp',ready:state.finishers.slice(),at:clock(),score:state.score,damage:state.totalDamage,pendingAttacks:state.pendingAttacks});
 $('#statusText').textContent='시간 종료 · 남은 스킬만 한 번씩 사용해요.';
 // Existing cut-ins and puzzle effects continue without a time-up overlay covering them.
 renderBoard();renderHUD();
 if(!state.resolving&&(state.pendingInput||state.directMatch))resolve(generation);
}
function tryFinishSettlement(){
 if(!state.settling||state.finished||state.paused)return;
 if(canStartFinisher(state,clock())&&!$('.skill-cutin')){
  // Retry a targetless hero only after another skill has changed the board.
  for(const hero of state.finishers){
   const index=randomSkillTarget(hero,'battle',state.board,state.ids,new Set(),state.rng,state.rules.columns);
   if(index===null)continue;
   state.finishers.splice(state.finishers.indexOf(hero),1);
   queueSkill(hero,index,true);
   return;
  }
  state.events.push({type:'noFinalTarget',heroes:state.finishers.slice()});
  state.finishers=[];
  $('#inputHint').textContent=finalHint();
  renderHUD();
 }
 if(!canFinishSettlement(state,clock()))return;
 // Ordinary matches on the last refill are inert. Only a full board earns
 // the established ×6 recipe. Its own refill cannot start another bonus.
 if(!state.finalClear){
  const last=detect(detectionBoard(),state.rules);
  if(last.allClear){state.fullBoardHit=last;resolve(generation);return;}
 }
 auditResolution({stage:'settlementComplete',at:clock(),score:state.score,damage:state.totalDamage,hp:state.hp});
 finish(state.hp<=0);
}
function finish(win){if(state.finished)return;if(state.settling)endComboProcessing(state.comboState,clock());const token=generation,outcome=win==='draw'?'draw':win?'win':'lose',result=record(outcome==='win',outcome==='draw'?'draw':'complete');if(result){result.outcome=outcome;saveHistory();}state.finished=true;hideSwap();$('#comboGauge').hidden=true;$('#game').classList.remove('settling');state.locked=true;selected=null;paint=null;clearTimeout(freeResolveTimer);$('#game').querySelector('.phase-countdown')?.remove();$('#game').classList.remove('fever-active');$('#board').classList.add('locked');$('#battleBanner').textContent='';$('#screenOverlay').hidden=true;renderTools();if(outcome==='win')tone('win');actionAnnouncement($('.battle-scene'),outcome.toUpperCase()+'!');setTimeout(()=>{if(token===generation&&state.finished)showResult(result||history.find(x=>x.id===state.recordId));},1550);}
function showResult(result){$('#screenOverlay').hidden=false;const stars='★'.repeat(result.stars)+'☆'.repeat(3-result.stars);$('#overlayContent').innerHTML=`<p class="eyebrow">${modeNames[result.mode]} · 판 ${result.seed}</p><h2>${result.outcome==='draw'?'무승부':result.win?'수호자를 쓰러뜨렸어요':'이번 도전의 기록'}</h2><p>${result.prepEnabled?`준비 ${result.prepUsed.toFixed(1)}초 후 전투`:'준비 없이 바로 전투'} · 성장 보정 없이 같은 조건</p><div class="result-stars">${stars}</div><div class="result-grid"><div class="result-score"><small>총 점수</small><b>${(result.score??result.totalDamage).toLocaleString()}</b>${result.autoUses||result.afterTimeScore?'<span class="last-summary">종료 후 +'+result.afterTimeScore.toLocaleString()+' · 스킬 자동 발동 '+result.autoUses+'회'+(result.finalClear?' · 올 클리어 ×6':'')+'</span>':''}</div><div><small>${result.win?'클리어 시간':'플레이 시간'}</small><b>${result.elapsed.toFixed(1)}초</b></div><div><small>긴 라인 / 최대 콤보</small><b>${result.lines} / ${result.maxCombo??result.maxChain}</b></div><div><small>라인 피해 비율</small><b>${Math.round(result.lineShare*100)}%</b></div></div><div class="result-feedback"><label>한 판 더 하고 싶은 느낌이었나요?</label><div class="feeling-buttons"><button data-feeling="again">또 하고 싶어요</button><button data-feeling="uncertain">잘 모르겠어요</button><button data-feeling="no">아쉬워요</button></div></div><button class="primary-btn" id="sameRunBtn">같은 판 다시 해보기 ↻</button><button class="secondary-btn" id="nextRunBtn">다른 판으로 플레이</button><button class="text-btn" id="reviewSettingsBtn">실험 조건 바꾸기</button>`;$('#sameRunBtn').onclick=()=>startNew();$('#nextRunBtn').onclick=()=>startNew(true);$('#reviewSettingsBtn').onclick=()=>{toast('아래 또는 오른쪽의 실험 조건을 바꿔 다시 시작해 주세요.');$('.lab-panel').scrollIntoView({behavior:'smooth',block:'start'});};$$('[data-feeling]').forEach(b=>b.onclick=()=>{const h=history.find(x=>x.id===result.id);if(h){h.feedback=b.dataset.feeling;saveHistory();}$$('[data-feeling]').forEach(x=>x.classList.toggle('active',x===b));});}
function pause(reason='manual'){if(state.finished||state.paused)return;beginComboProcessing(state.comboState,clock());tickSkills();state.pauseRemaining=remaining();state.pauseAt=clock();state.paused=true;if(state.settling)state.settlementPauseAt=clock();state.pauses++;$('#pauseBtn').textContent='▶';$('#screenOverlay').hidden=false;$('#overlayContent').innerHTML=`<p class="eyebrow">PAUSED</p><h2>잠시 쉬어가요</h2><p>${reason==='hidden'?'화면을 벗어나 자동으로 멈췄어요.':'준비와 전투 타이머를 멈췄어요.'}<br>남은 시간 ${state.pauseRemaining.toFixed(1)}초</p><button class="primary-btn" id="resumeBtn">계속하기 ▶</button><button class="secondary-btn" id="pauseRestartBtn">현재 설정으로 다시 시작</button>`;$('#resumeBtn').onclick=resume;$('#pauseRestartBtn').onclick=()=>startNew();renderBoard();}
function resume(){if(!state.paused)return;if(state.settlementPauseAt){state.settlementStartedAt+=clock()-state.settlementPauseAt;state.settlementPauseAt=0;}const pausedFor=clock()-state.pauseAt;
 if(state.freeReadyAt)state.freeReadyAt+=pausedFor;
 state.deadline+=pausedFor;
 endComboProcessing(state.comboState,clock());state.skillTick=clock();state.paused=false;$('#screenOverlay').hidden=true;$('#pauseBtn').textContent='Ⅱ';renderBoard();}
function renderHistory(){$('#emptyHistory').hidden=history.length>0;$('#historyList').replaceChildren();history.slice(0,5).forEach(h=>{const el=document.createElement('div');el.className='history-row';el.innerHTML=`<b>${modeNames[h.mode]||h.mode} <small>${h.prepEnabled?'준비 O':'준비 X'}</small></b><span class="stars">${h.reason==='abandoned'?'중단':'★'.repeat(h.stars)+'☆'.repeat(3-h.stars)}</span><small>판 ${h.seed} · ${h.elapsed.toFixed(1)}초 · ${h.totalDamage.toLocaleString()} 피해</small><small>라인 ${h.lines}회${h.rules?.comboGauge===undefined?'':h.rules.comboGauge?' · 게이지 켬':' · 게이지 끔'}</small>`;$('#historyList').append(el);});$('#clearHistoryBtn').hidden=!history.length;}
let resumeAfterHelp=false;
function showDialog(html){$('#dialogContent').innerHTML=html;$('#infoDialog').showModal();}
$('#board').addEventListener('pointerdown',e=>{const tile=e.target.closest('.tile');if(!tile||state.locked||state.finished||state.paused)return;pointer={uid:tile.dataset.uid,index:Number(tile.dataset.index),x:e.clientX,y:e.clientY,id:e.pointerId};$('#board').setPointerCapture(e.pointerId);e.preventDefault();});
$('#board').addEventListener('pointermove',e=>{if(state.skillTarget!==null||state.prepAim){const el=document.elementFromPoint(e.clientX,e.clientY)?.closest('.tile');if(el)previewSkillTarget(Number(el.dataset.index));return;}if(!pointer||inputMode()!=='shift'||paint!==null)return;const dx=e.clientX-pointer.x,dy=e.clientY-pointer.y;const row=Math.floor(pointer.index/6),col=pointer.index%6;$('#board').classList.add('shift-preview');for(const tile of $$('#board .tile')){const i=Number(tile.dataset.index),isRow=Math.abs(dx)>=Math.abs(dy);tile.classList.toggle('in-preview',isRow?Math.floor(i/6)===row:i%6===col);tile.style.setProperty('--preview-x',isRow?`${Math.max(-10,Math.min(10,dx/4))}px`:'0px');tile.style.setProperty('--preview-y',!isRow?`${Math.max(-10,Math.min(10,dy/4))}px`:'0px');}});
$('#board').addEventListener('pointerup',e=>{if(!pointer||e.pointerId!==pointer.id)return;const p=pointer;pointer=null;$('#board').classList.remove('shift-preview');$$('#board .tile').forEach(x=>x.classList.remove('in-preview'));if(state.locked||state.finished||state.paused)return;if(inputMode()!=='shift'&&state.ids[p.index]!==p.uid){
 const now=state.ids.indexOf(p.uid);if(now<0)return;p.index=now;
}const dx=e.clientX-p.x,dy=e.clientY-p.y;if(state.skillTarget!==null){castTargetSkill(p.index);return;}if(state.prepAim){usePrepRow(p.index);return;}if(paint!==null){applyPaint(p.index);return;}if(Math.hypot(dx,dy)<16){tap(p.index);return;}if(inputMode()==='shift'){commitMove({kind:'shift',index:p.index,axis:Math.abs(dx)>=Math.abs(dy)?'row':'column',direction:(Math.abs(dx)>=Math.abs(dy)?dx:dy)>0?1:-1});}else{const hit=document.elementFromPoint(e.clientX,e.clientY)?.closest('.tile');if(hit){const target=Number(hit.dataset.index);if(target!==p.index&&(inputMode()==='free'||adjacent(p.index,target,6)))commitMove({kind:'swap',a:p.index,b:target});else if(target!==p.index)toast('바로 옆 돌로 드래그하거나 두 칸을 탭해 주세요.');}}});
$('#board').addEventListener('pointercancel',()=>{pointer=null;$('#board').classList.remove('shift-preview');$$('#board .tile').forEach(x=>x.classList.remove('in-preview'));});
$('#board').addEventListener('click',e=>{if(e.detail===0){const b=e.target.closest('.tile');if(b)tap(Number(b.dataset.index));}});
$('#board').addEventListener('keydown',e=>{const b=e.target.closest('.tile');if(!b||state.locked||state.paused||state.finished)return;const i=Number(b.dataset.index),directions={ArrowLeft:['row',-1,-1],ArrowRight:['row',1,1],ArrowUp:['column',-1,-6],ArrowDown:['column',1,6]};if(!directions[e.key])return;e.preventDefault();const [axis,d,delta]=directions[e.key];if(inputMode()==='shift'){commitMove({kind:'shift',index:i,axis,direction:d});}else{const next=i+delta;if(next>=0&&next<42&&adjacent(i,next,6))$(`#board [data-index="${next}"]`)?.focus();}});
$$('[data-paint]').forEach(b=>b.onclick=()=>{if(state.phase!=='prep'||state.paintStock<=0)return;leaderRemaining=0;paint=paint===Number(b.dataset.paint)?null:Number(b.dataset.paint);selected=null;renderTools();renderBoard();});$('#leaderBtn').onclick=selectLeader;for(let h=0;h<3;h++)$('#card'+h).onclick=()=>state.phase==='prep'?selectPrepSkill(h):useSkill(h);$('#cancelToolBtn').onclick=()=>{cancelSkillTarget();state.prepAim=false;paint=null;leaderRemaining=0;renderTools();renderBoard();};$('#startBattleBtn').onclick=startBattle;$('#pauseBtn').onclick=()=>state.paused?resume():pause();$('#restartBtn').onclick=()=>startNew();$('#newSeedBtn').onclick=()=>startNew(true);
$$('input[name=mode],#comboToggle,#prepToggle,#prepDuration,#seedInput,#leaderChoice,[data-party-slot]').forEach(x=>x.addEventListener('change',()=>{$('.apply-note').textContent='변경한 조건은 다시 시작하면 적용돼요.';$('#prepDuration').disabled=!$('#prepToggle').checked;}));
$$('[data-party-slot]').forEach(x=>x.addEventListener('change',updateLeaderOptions));
$('#soundBtn').onclick=()=>{sound=!sound;$('#soundBtn').textContent=sound?'소리 끄기 ♫':'소리 켜기 ♪';$('#soundBtn').setAttribute('aria-pressed',String(sound));if(sound)tone('line');};
function openRecipeBook(){if(!state.finished&&!state.paused)pause();const cards=SHAPE_RECIPES.map(recipe=>'<article class="recipe-card"><header><b>'+recipe.name+'</b><strong>×'+recipe.multiplier+'</strong></header><div class="recipe-pattern" style="grid-template-columns:repeat('+recipe.pattern[0].length+',1fr)">'+recipe.pattern.join('').split('').map(value=>'<i class="'+(value==='#'?'filled':'empty')+'"></i>').join('')+'</div></article>').join('');showDialog('<p class="eyebrow">SHAPE BONUS</p><h2>모양 족보</h2><div class="recipe-jackpot"><b>최상위 · 올 클리어 ×6</b><p>아이템 연쇄를 포함해 한 번에 판의 모든 돌을 제거하면 발동해요. 다른 족보 대신 최고 보너스를 적용해요.</p></div><p>같은 색 돌로 모양을 만들면 보너스! 회전·좌우 반전도 인정돼요. 빈칸에는 다른 색이나 아이템을 두세요.</p><div class="recipe-book">'+cards+'</div><p>직선 3개가 먼저 완성되어야 터져요. 특수 모양은 돌 하나당 70점의 라인 공격으로 계산해요. 연결마다 가장 높은 족보 하나를 적용하고, 콤보·피버 보너스를 추가로 곱해요.</p><p>기본 족보: 직선4 ×1.2 · 직선5 ×1.5 · 장창 ×2 · L자 ×1.8 · T자 ×2.2 · 십자 ×2.8 · 2×2 포함 ×1.6 · 연결7 ×1.7 · 연결8 이상 ×2.4</p>');}
const recipeBookButton=document.createElement('button');recipeBookButton.id='recipeBookBtn';recipeBookButton.className='quiet-btn';recipeBookButton.textContent='모양 족보 ▦';recipeBookButton.onclick=openRecipeBook;document.querySelector('.under-phone').append(recipeBookButton);
$('#newCompanionsBtn').onclick=()=>{[3,4,5].forEach((h,slot)=>$('#partySlot'+slot).value=h);updateLeaderOptions();$('#leaderChoice').value='0';startNew();if(lab)$('.game').scrollIntoView({block:'center'});else $('.play-area').scrollIntoView({behavior:'smooth',block:'start'});};
$('#roleMixBtn').onclick=()=>{(lab?[3,2,5]:[1,2,5]).forEach((h,slot)=>$('#partySlot'+slot).value=h);updateLeaderOptions();$('#leaderChoice').value='0';startNew();if(lab)$('.game').scrollIntoView({block:'center'});else $('.play-area').scrollIntoView({behavior:'smooth',block:'start'});};
$('#heroGuideBtn').onclick=()=>{resumeAfterHelp=!state.finished&&!state.paused;if(resumeAfterHelp)pause();showDialog('<p class="eyebrow">COMPANION SKILLS</p><h2>6속성 원정대</h2><div class="hero-guide">'+HEROES.map((h,i)=>'<article><img src="assets/'+h.id+(i<3?'':'-v74')+'.png" alt="'+h.name+'"><div><h3>'+h.attribute+' · '+h.name+'</h3><p><b>리더</b> '+allPrep[i].name+'<br>'+allPrep[i].description+'</p><p><b>전투 · '+allSkills[i].role+'</b> '+allSkills[i].name+'<br>'+allSkills[i].description+'</p></div></article>').join('')+'</div><p>리더는 준비 시작 시 1회 자동 발동. 전투 스킬은 초당 3% + 자기 속성 제거당 8%로 충전해요. 직접 지운 돌로 자기 게이지는 충전하지 않아요. 시간이 끝나면 남은 READY 스킬이 자동으로 이어져요.</p>');};
$('#helpBtn').onclick=()=>{resumeAfterHelp=!state.finished&&!state.paused;if(resumeAfterHelp)pause();showDialog('<p class="eyebrow">HOW TO PLAY</p><h2>한 수를 남겨두는 퍼즐</h2><p>같은 색 <b>5개 이상의 직선</b>은 강한 라인 공격, <b>3~4개 직선</b>은 짧은 공격이에요. 3개 이상 직선이 완성되면 상하좌우로 이어진 같은 색 돌도 함께 터져요. 대각선은 제외하며, 5개 이상 직선의 라인 보너스는 유지됩니다.</p><h3>모양 족보 보너스</h3><p>계단·번개·U자·H자·고리·왕관·삼지창·마법진·다이아몬드를 추가했어요. 게임 아래의 모양 족보 버튼에서 실제 모양과 배점을 볼 수 있어요.</p><p>직선 4 ×1.2 · 직선 5 ×1.5 · 장창(직선 6 이상) ×2<br>L자 ×1.8 · T자 ×2.2 · 십자 ×2.8<br>사각 고리(2×2 포함) ×1.6 · 긴 연결(7개) ×1.7 · 대연결(8개 이상) ×2.4</p><p>L·T·십자는 중심에서 각 방향으로 2칸 이상의 팔이 필요해요. 같은 색 연결마다 가장 높은 족보 하나만 적용하고, 콤보·피버 배수는 그 뒤에 곱해요. 사각형만으로는 터지지 않고 직선 3개 조건이 먼저 필요해요.</p><h3>준비와 전투 조작</h3><p>준비 중에는 원하는 두 돌을 자유롭게 바꿔요. 전투의 기본 조작은 <b>행·열 밀기</b>예요. 돌을 좌우로 밀면 가로줄이, 위아래로 밀면 세로줄이 한 칸씩 움직여요. 끝의 돌은 반대편으로 돌아와요.</p><p>터지기 전까지 빛나는 돌도 밀 수 있어요. 그 돌로 새 줄을 만들면 콤보가 추가돼요. 같은 돌끼리 만든 줄은 한 번만 인정해요.</p><h3>비교용 전투 조작</h3><p><b>인접 교환</b>은 이웃한 두 돌을 바꿔요.<br><b>자유 교환</b>은 원하는 두 돌을 탭하거나 드래그해요. 마지막 교환 후 1초 동안 다른 돌도 옮길 수 있어요. 다시 교환하면 노란 선이 처음부터 줄어들고, 터질 돌이 조금씩 커져요.</p><h3>콤보와 피버</h3><p>한꺼번에 터진 묶음은 1콤보, 낙하 후 다시 터지면 +1이에요. 제거와 낙하가 끝나면 다음 콤보까지 4초가 주어져요. 카드 옆 COMBO 아래에서 남은 시간을 볼 수 있어요. 5콤보부터 8초 동안 피해가 2배예요.</p><h3>캐릭터 스킬</h3><p>돌을 지우거나 시간이 지나면 게이지가 차요. READY! 카드를 누르면 스킬이 발동합니다. 0초에는 마지막 조작과 예약한 공격을 마치고 남은 READY 스킬을 왼쪽부터 한 번씩 사용해요. 대상이 없으면 건너뛰어요. 스킬로 직접 만든 조합은 터지지만, 낙하 후에는 올 클리어 ×6만 인정해요.<br> 기사: 불 전체 제거 · 마법사: '+(lab?'굽이치는 물결':'세로 물결')+' · 정찰병: 풀 모아 족보 조립 · '+(lab?'사제는 다음 족보 공격 ×2 · 주술사는 한 색을 전부 어둠으로 변환 · 수호자는 함께 터지는 빙폭탄 2개 제작.':'사제는 십자 제거 · 주술사는 3×3 제거 · 수호자는 폭탄과 십자 아이템 제작.')+' 6명 중 서로 다른 3명을 편성할 수 있어요. 대상은 자동으로 선택돼요. 숲의 집결은 풀 3개 이상이 필요하고, 수호자는 일반 돌 2개가 필요해요. 재배치와 아이템 제작 자체로는 점수가 오르지 않고, 실제 제거될 때 콤보·점수를 얻어요. 별도 쿨타임 없이 게이지 100%면 사용할 수 있어요. 초당 3%, 자기 속성 돌을 실제로 제거하면 개당 8%가 충전돼요. 스킬이 직접 지운 돌은 사용한 캐릭터 자신을 충전하지 않아요.</p><h3>준비와 전투</h3><p>준비 중에는 자유 배치가 가능하고 자동 매치는 일어나지 않아요. 아래 설정에서 준비 리더를 선택하면 준비 시작 때 그 캐릭터의 준비 스킬이 자동으로 1회 발동해요. 색칠은 3회 쓸 수 있어요. 전투 시작 후에는 준비 도구를 쓰지 않아요. 60초 안에 적 HP를 모두 깎으면 승리합니다.</p><p>같은 판 번호는 같은 초기판을 만듭니다. 같은 조건으로 비교해 보고 결과 화면에서 느낌을 남겨 주세요. 별 시간 기준과 피해 수치는 검증용 초안입니다.</p>');};
$('#artBtn').onclick=()=>showDialog('<p class="eyebrow">SELECTED ARTWORK</p><h2>우리가 고른 시안</h2><div class="art-gallery"><img src="assets/art-reference.png" alt="최종 선택한 전투 및 블록 시안"><img src="assets/map-reference.png" alt="50스테이지 지역 맵 시안"></div><p>캐릭터는 선택한 시안에서 분리한 컷아웃, 조약돌은 원본 화면에서 잘라 사용했어요.</p>');
$$('[data-view]').forEach(b=>b.onclick=()=>{if(b.dataset.view==='party'||b.dataset.view==='hero'){if(!state.finished&&!state.paused)pause();$('#partyEditor').scrollIntoView({behavior:'smooth',block:'center'});toast('동료 3명과 리더를 고르고 다시 시작해 주세요.');return;}pause();const views={map:['지역 지도','<div class="map-preview"><img src="assets/map-reference.png" alt="가로로 연결되는 50스테이지 맵"></div><p>맵은 방향을 확인하는 시안이에요. 이번 실험은 퍼즐 한 판에 집중합니다.</p>'],hero:['원정대의 영웅','<p>기사, 마법사, 정찰병의 공격력은 모든 실험에서 같게 고정했어요. 실제 게임에서는 여러 동료 중 3명을 편성합니다.</p>'],party:['3인 동료 편성','<p>불의 기사 · 물의 마법사 · 풀의 정찰병.<br>카드가 READY!가 되면 눌러 고유 스킬을 사용해요.</p>'],relic:['유물 도감','<p>실제 기획에서는 3별 유물을 모아 세트를 완성하면 기본 능력치가 올라갑니다. 비교 실험에서는 유물 보너스를 적용하지 않아요.</p>'],summon:['동료 수집','<p>동료 수집과 소환은 후속 범위예요. 지금은 기본 퍼즐의 재미를 확인합니다.</p>'],shop:['상점과 소모품','<p>반입 소모품과 현장 획득 도구는 후속 실험에서 추가합니다. 지금은 기본 조작을 같은 조건으로 비교해요.</p>']};const [title,content]=views[b.dataset.view];showDialog(`<h2>${title}</h2>${content}<p>창을 닫고 화면의 계속하기를 눌러 주세요.</p>`);});
$('#infoDialog').addEventListener('close',()=>{
 if(resumeAfterHelp&&state.paused&&!document.hidden)resume();
 resumeAfterHelp=false;
});
$('#closeDialog').onclick=()=>$('#infoDialog').close();$('#infoDialog').addEventListener('click',e=>{if(e.target===$('#infoDialog'))$('#infoDialog').close();});
$('#exportBtn').onclick=()=>{const payload={schema:'line-expedition-lab-v2',exportedAt:new Date().toISOString(),defaultRules:DEFAULT_RULES,runs:history};const blob=new Blob([JSON.stringify(payload,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='line-expedition-runs-'+new Date().toISOString().slice(0,10)+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
$('#clearHistoryBtn').onclick=()=>{history=[];saveHistory();renderHistory();toast('이 브라우저의 실험 기록을 지웠어요.');};
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause('hidden');});
setInterval(()=>{if(!state||state.finished||state.paused)return;renderHUD();updateCountdown();if(state.settling)tryFinishSettlement();else if(remaining()<=0)state.phase==='prep'?startBattle():beginSettlement();},50);
if(lab){
 const trial=sample==='ranger'?[3,2,5]:sample==='original'?[0,1,2]:[3,4,5];
 trial.forEach((id,i)=>$('#partySlot'+i).value=id);
 $('#tryTrio').onclick=()=>$('#newCompanionsBtn').click();
 $('#tryRanger').onclick=()=>$('#roleMixBtn').click();
 $('#tryOriginal').onclick=()=>{
  [0,1,2].forEach((id,i)=>$('#partySlot'+i).value=id);
  updateLeaderOptions();$('#leaderChoice').value='0';startNew();
  if(lab)$('.game').scrollIntoView({block:'center'});else $('.play-area').scrollIntoView({behavior:'smooth',block:'start'});
 };
 $('#leaderChoice').value='0';
 $('#refillSkills').onclick=()=>{
  if(state.phase==='prep'||state.finished||state.settling||state.paused||remaining()<=0)return;
  state.charges.fill(100);renderHUD();$('.game').scrollIntoView({block:'center'});
 };
 $('#replaySkills').onclick=()=>{startNew();$('.game').scrollIntoView({block:'center'});};
}
// Direct sample for comparing the same two swipes without preparation or a random seed.
if(sample==='lines'){
 $('#seedInput').value='1026';
 $('#prepToggle').checked=false;
 $('#prepDuration').disabled=true;
 $('.intro h1').textContent='네 줄 동시 터짐';
 $('.intro-copy').textContent='왼쪽에서 네 번째 열을 위로 한 칸 밀어 보세요.';
}
if(sample==='reuse'||finalDemo){
 $('#seedInput').value=finalDemo?'2718':'5';
 if(finalDemo){$('.intro h1').textContent='마지막 5초';$('.intro-copy').textContent='카드를 남겨 두면 0초부터 순서대로 자동 발동해요.';}
 $('#prepToggle').checked=false;
 $('#prepDuration').disabled=true;
}
updateLeaderOptions();startNew();renderHistory();



document.querySelector('.under-phone').insertAdjacentHTML('beforeend','<span style="font-size:10px;white-space:nowrap">'+(finalDemo?'마지막 5초 체험':lab?'스킬 시안 99':'액션 99')+'</span>');
