const $=id=>document.getElementById(id), colors=['#ffcc66','#ff8874']
function knight(i){
return `<svg viewBox="0 0 100 100" aria-hidden="true"><g transform="${i?'translate(100 0) scale(-1 1)':''}" fill="${colors[i]}" stroke="#162e29" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">
<path fill="#193c32" d="M47 17Q18 18 11 49L21 45L12 63L22 59L17 78H42Z"/>
<path d="M25 78Q26 62 41 52L49 40Q35 44 29 58Q23 33 42 21L37 8L53 15L63 7L64 23L86 44Q89 49 83 55L76 61L59 52Q56 66 70 78Z"/>
<path d="M25 77H72Q80 77 80 89H17Q17 77 25 77Z"/>
<path d="M59 33l3 1M78 48l1 1M33 71Q40 60 45 59" fill="none"/>
<path d="M35 39Q37 32 45 27M25 83H61" stroke="#fff4cd" stroke-width="3"/></g></svg>`
}
const lock='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 11V8a6 6 0 1 1 12 0v3" stroke="currentColor" stroke-width="3" fill="none"/><rect x="3" y="10" width="18" height="13" rx="3" fill="currentColor"/><path d="M12 15v3" stroke="#28483f" stroke-width="3" stroke-linecap="round"/></svg>'
function initial(n,turn=0,power=false){return {n,turn,pos:[(n-1)*n,n-1],ply:0,mines:new Set(),trail:[],blocked:new Set(),steps:[power,power],end:null}}
function legal(s){
if(s.end)return []
let a=s.pos[s.turn],n=s.n,x=a%n,y=Math.floor(a/n),out=[]
for(let dx of [-2,-1,1,2])for(let dy of [3-Math.abs(dx),Math.abs(dx)-3]){
let X=x+dx,Y=y+dy,b=Y*n+X
if(X>=0&&X<n&&Y>=0&&Y<n&&!s.blocked.has(b))out.push(b)
}
if(s.steps[s.turn]){
 for(const dx of [-1,1])for(const dy of [-1,1]){
  const X=x+dx,Y=y+dy,b=Y*n+X
  if(X>=0&&X<n&&Y>=0&&Y<n&&b!==s.pos[1-s.turn]&&!s.blocked.has(b))out.push(b)
 }
}
return out
}
function diagonal(s,b){
 const a=s.pos[s.turn]
 return Math.abs(a%s.n-b%s.n)===1&&Math.abs(Math.floor(a/s.n)-Math.floor(b/s.n))===1
}
function move(s,b){
if(!legal(s).includes(b))throw Error('Illegal move')
let t=s.turn,from=s.pos[t],next={...s,turn:1-t,pos:[...s.pos],blocked:new Set(s.blocked).add(from),from}
next.ply=s.ply+1
if(s.decay){
 next.trail=[...s.trail,from]
 if(next.trail.length>5)next.blocked.delete(next.trail.shift())
}
next.to=b
next.stepped=diagonal(s,b)
if(next.stepped){next.steps=[...s.steps];next.steps[t]=false}
next.pos[t]=b
if(b===s.pos[1-t])next.end='capture'
else if(!legal(next).length)next.end='trapped'
return next
}
function settingsOf(o){
 return {decay:o?.decay===true,minefield:o?.minefield===true,power:o?.power===true,blitz:o?.blitz===true,series:o?.series===true,random:o?.random===true}
}
function startSquares(o){
 if(!o?.random)return [56,7]
 const pairs=[]
 for(let a=0;a<64;a++)for(let b=0;b<64;b++){
  if(Math.max(Math.abs(a%8-b%8),Math.abs((a>>3)-(b>>3)))>=5)pairs.push([a,b])
 }
 return pairs[Math.floor(Math.random()*pairs.length)]
}
function mineLayout(pos,options){
 if(!options?.minefield)return []
 const safe=new Set(pos)
 for(const turn of [0,1]){
  const s={...initial(8,turn,options.power),pos}
  for(const b of legal(s))safe.add(b)
 }
 const pool=Array.from({length:64},(_,i)=>i).filter(i=>!safe.has(i))
 return Array.from({length:8},()=>pool.splice(Math.floor(Math.random()*pool.length),1)[0])
}
function opening(start,pos,power=false,options={},mines=mineLayout(pos,options)){
 return {...initial(8,start,power),pos:pos||[56,7],mines:new Set(mines),blocked:new Set(mines),
  decay:!!options.decay}
}
function threatened(s,b){
 const after=move(s,b)
 return !after.end&&legal(after).includes(b)
}
function reviveSquare(s,b){
 if(s.revived||s.end||s.turn!==0||!s.blocked.has(b)||s.mines.has(b))throw Error('Invalid revive')
 const next={...s,revived:true,blocked:new Set(s.blocked),trail:s.trail.map(x=>x===b?null:x)}
 next.blocked.delete(b)
 return next
}
function roomBoard(r){
 const first=opening(r.start,r.pos,r.stepRule===true,r.options,r.mines||[])
 const s=r.moves.reduce(move,first)
 if(r.timeout)s.end='timeout'
 return s
}
function seriesDone(round,w){return round>=3||Math.max(...w)>=2}
function evaluate(s,depth,alpha,beta){
if(s.end==='draw')return 0
if(s.end)return -1000-depth
let options=legal(s)
if(options.includes(s.pos[1-s.turn]))return 999+depth
if(!depth)return options.length-legal({...s,turn:1-s.turn}).length
let best=-Infinity
for(let b of options){
best=Math.max(best,-evaluate(move(s,b),depth-1,-beta,-alpha))
alpha=Math.max(alpha,best)
if(alpha>=beta)break
}
return best
}
let difficulty='medium'
function choose(s,level=difficulty){
const moves=legal(s)
if(moves.includes(s.pos[1-s.turn]))return s.pos[1-s.turn]
if(level==='easy')return moves[Math.floor(Math.random()*moves.length)]
const depth=level==='hard'?(s.steps.some(Boolean)||s.decay?4:6):2
let best=-Infinity,choice
for(let b of moves){
let score=-evaluate(move(s,b),depth,-Infinity,Infinity)+Math.random()*.1
if(score>best){best=score;choice=b}
}
return choice
}
let state=initial(8),historyList=[],cpu=true,timer,wins=[0,0]
let queued=null,room=null, busy=false, polling, epoch=0
let saved=true
function loadValue(key){try{return localStorage.getItem(key)}catch{saved=false}}
function storeValue(key,value){try{localStorage.setItem(key,value)}catch{saved=false}}
let audio
const prefs={sound:loadValue('knightmare.sound')!=='off',buzz:loadValue('knightmare.buzz')!=='off'}
const supportsBuzz=typeof navigator.vibrate==='function'
function enableSound(){
 if(!prefs.sound)return
 try{
  const Context=globalThis.AudioContext||globalThis.webkitAudioContext
  if(!Context)return
  audio??=new Context()
  if(audio.state==='suspended')audio.resume().catch(()=>{})
 }catch{}
}
document.addEventListener?.('click',enableSound,true)
function notes(tones){
 if(!prefs.sound||!audio)return
 try{
  tones.forEach((hz,i)=>{
   const t=audio.currentTime+i*.095,osc=audio.createOscillator(),gain=audio.createGain()
   osc.type='sine';osc.frequency.value=hz
   gain.gain.setValueAtTime(.001,t)
   gain.gain.exponentialRampToValueAtTime(.095,t+.008)
   gain.gain.exponentialRampToValueAtTime(.0001,t+.15)
   osc.connect(gain);gain.connect(audio.destination);osc.start(t);osc.stop(t+.16)
  })
 }catch{}
}
function buzz(pattern){
 if(supportsBuzz&&prefs.buzz)try{navigator.vibrate(pattern)}catch{}
}
function feedback(){
 const won=1-state.turn===(room?.seat??0)
 notes(state.end==='draw'?[392,392]:state.end?won?[392,494,587,784]:[349,294,220]:state.stepped?[622,830]:[state.turn?440:330])
 buzz(state.end?[30,45,45]:14)
}
$('buzz').hidden=!supportsBuzz
for(const key of ['sound','buzz']){
 const button=$(key)
 const update=()=>{
  button.setAttribute('aria-pressed',prefs[key])
  button.textContent=(key==='sound'?'Sound':'Vibration')+(prefs[key]?' on':' off')
 }
 update()
 button.onclick=()=>{
  prefs[key]=!prefs[key];storeValue('knightmare.'+key,prefs[key]?'on':'off')
  update()
  if(key==='sound'){enableSound();notes([440,660])}else buzz(20)
 }
}
let alias=loadValue('knightmare.name')||'noname'
$('nickname').value=alias==='noname'?'':alias
const playerName=()=>room?.names?.[room.seat]||alias
const name=i=>cpu?[alias,'CPU'][i]:room.seat===i?playerName():room.names?.[i]||'Opponent'
const modes=['easy','medium','hard','online']
const memory=new Map()
function scores(){
 const key='knightmare.scores.'+playerName()
 if(!saved&&memory.has(key))return memory.get(key)
 const data=loadValue(key)
 const progress={easy:[0,0,0],medium:[0,0,0],hard:[0,0,0],online:[0,0,0],seen:[],matches:[],base:[0,0]}
 if(data)try{Object.assign(progress,JSON.parse(data))}catch{}
 return progress
}
const modeLabels=['CPU · Easy','CPU · Medium','CPU · Hard','Game Room']
function advance([current,best],match){
 const next=match.outcome===0?current+1:0
 return [next,Math.max(next,best)]
}
function summary(d){
 const [current,best]=d.matches.reduce(advance,d.base)
 const played=modes.map(m=>d[m].reduce((a,b)=>a+b,0))
 const games=played.reduce((a,b)=>a+b,0)
 const won=modes.reduce((a,m)=>a+d[m][0],0)
 const badges=[
  ['First ride','Finish a match.',games,1,'♞'],
  ['First capture','Win a match.',won,1,'✦'],
  ['Across the board','Play all three CPU levels.',played.slice(0,3).filter(Boolean).length,3,'♜'],
  ['Friendly rivalry','Finish a Game Room match.',played[3],1,'⚔'],
  ['In the saddle','Finish 10 matches.',games,10,'♘'],
  ['Giant slayer','Beat the CPU on Hard.',d.hard[0],1,'♛'],
  ['Hat trick','Win three matches in a row.',best,3,'★'],
  ['Knight veteran','Win 25 matches.',won,25,'♚']
 ]
 return {current,best,games,badges,earned:badges.filter(b=>b[2]>=b[3]).map(b=>b[0])}
}
function recordResult(undo=false){
 if(!state.end)return
 const data=scores(),key='knightmare.scores.'+playerName()
 const round=room&&(room.round||room.code+':'+room.moves.join(','))
 if(round&&data.seen.includes(round))return
 if(round)data.seen=[round,...data.seen].slice(0,256)
 if(!room&&!!state.counted!==undo)return
 if(undo){
  const at=data.matches.findIndex(m=>m.id===state.resultId)
  if(at<0)return
  const [removed]=data.matches.splice(at,1)
  data[removed.mode][removed.outcome]--
  if(state.overflow){data.matches.unshift(state.overflow);data.base=state.previousBase}
  state.counted=false
 }else{
  const before=summary(data).earned
  const mode=room?'online':difficulty
  const outcome=state.end==='draw'?2:1-state.turn===(room?.seat??0)?0:1
  const id=round||crypto.randomUUID()
  data[mode][outcome]++
  data.matches.push({id,mode,outcome,at:room?.finished||Date.now(),moves:state.ply,
    variant:describe(),timedOut:state.end==='timeout',opponent:room?name(1-room.seat):'CPU'})
  if(data.matches.length>100){
   state.overflow=data.matches.shift()
   state.previousBase=data.base
   data.base=advance(data.base,state.overflow)
  }
  state.resultId=id
  state.counted=true
  state.unlocked=summary(data).earned.filter(b=>!before.includes(b))
 }
 memory.set(key,data);storeValue(key,JSON.stringify(data))
 if($('card').open)showStats()
}
function showStats(){
 const data=scores(),total=[0,0,0]
 $('owner').textContent=playerName()
 const row=(label,nums)=>'<tr><th scope="row">'+label+'</th>'+nums.map(n=>'<td>'+n+'</td>').join('')+'</tr>'
 $('rows').innerHTML=modes.map((mode,i)=>{
  data[mode].forEach((n,j)=>total[j]+=n)
  return row(modeLabels[i],data[mode])
 }).join('')
 $('totals').innerHTML=row('Total',total)
 const stats=summary(data)
 for(const id of ['current','best','games'])$(id).textContent=stats[id]
 $('progress').textContent=stats.earned.length+' of '+stats.badges.length+' achievements unlocked'
 $('badges').innerHTML=stats.badges.map(([label,desc,n,goal,symbol])=>{
  const earned=n>=goal
  return '<div class="entry"><i aria-hidden="true" class="'+(earned?'earned':'')+'">'+symbol+'</i><div>'+label+'<small>'+desc+'</small></div><b class="'+(earned?'earned':'')+'">'+(earned?'Earned':n+' / '+goal)+'</b></div>'
 }).join('')
 $('historyCount').textContent=data.matches.length?'Last '+data.matches.length+(data.matches.length===1?' match':' matches')+' · Newest first':'Finish a match to see it here.'
 $('matches').replaceChildren()
 for(const match of [...data.matches].reverse()){
  const entry=document.createElement('div')
  entry.className='entry'
  const detail=document.createElement('div'),info=document.createElement('small'),result=document.createElement('b')
  detail.textContent=match.mode==='online'?'vs '+match.opponent:modeLabels[modes.indexOf(match.mode)]
  info.textContent=new Date(match.at).toLocaleString(undefined,{month:'short',day:'numeric',year:'numeric',hour:'numeric',minute:'2-digit'})+' · '+match.moves+' moves'+(match.timedOut?' · Time':'')+(match.variant&&match.variant!=='Classic'?' · '+match.variant:'')
  result.textContent=['Win','Loss','Draw'][match.outcome]
  result.className=result.textContent.toLowerCase()
  detail.append(info);entry.append(detail,result);$('matches').append(entry)
 }
 if(!saved)$('storageNote').textContent='Scores are available for this session only.'
}
const sections=['summary','badge','history']
function selectSection(active){
 for(const section of sections){
  $(section+'Tab').setAttribute('aria-pressed',section===active)
  $(section+'Panel').hidden=section!==active
 }
}
for(const section of sections)$(section+'Tab').onclick=()=>selectSection(section)
$('scores').onclick=()=>{
 selectSection('summary');showStats();$('card').showModal()
 for(const id of ['card','matches','badges'])$(id).scrollTop=0
}
$('closeCard').onclick=()=>$('card').close()
$('nickname').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)$('rules').close()}
const gameOptions=[
 ['decay','Decay','Trail locks reopen after five more moves.'],
 ['minefield','Minefield','Eight random squares stay blocked all round.'],
 ['power','Power Move','Each player can step diagonally onto an empty square once per round. No captures.'],
 ['random','Random start','New starting squares each round.']
]
function updateFormats(prefix){
 const {series,blitz}=formatOf(prefix)
 $(prefix+'series').disabled=series&&!blitz
 $(prefix+'blitz').disabled=blitz&&!series
 $(prefix+'Info').textContent=[series?'First to two wins':'',blitz?'10 seconds per turn':''].filter(Boolean).join(' · ')
}
function loadMode(prefix,options){
 const tournament=!!(options.series||options.blitz)
 $(prefix+'Mode').hidden=!tournament
 $(prefix+'series').checked=!!options.series
 $(prefix+'blitz').checked=!!options.blitz
 updateFormats(prefix)
 if(prefix==='solo'){
  $('settingsTitle').textContent=tournament?'Tournament':'Single Game'
  $('soloOptions').hidden=tournament
 }
 if(prefix==='host')$('roomSettings').hidden=tournament
}
function formatOf(prefix){
 const active=!$(prefix+'Mode').hidden
 return {series:active&&$(prefix+'series').checked,blitz:active&&$(prefix+'blitz').checked}
}
for(const prefix of ['launch','solo','host']){
 $(prefix+'Mode').innerHTML=(prefix==='solo'?'':'<strong>Tournament</strong>')+
 '<div class="formatOptions" role="group" aria-label="Tournament options"><label><input type="checkbox" id="'+prefix+'series">Best of 3</label><label><input type="checkbox" id="'+prefix+'blitz">Blitz</label></div><small id="'+prefix+'Info"></small>'
 for(const key of ['series','blitz'])$(prefix+key).onchange=()=>updateFormats(prefix)
 if(prefix!=='launch')$(prefix+'Options').innerHTML='<fieldset><legend>Game options</legend>'+gameOptions.map(([key,label,desc])=>'<label><input type="checkbox" id="'+prefix+key+'"><span>'+label+'<small>'+desc+'</small></span></label>').join('')+'</fieldset>'
}
function readOptions(prefix){
 const fmt=formatOf(prefix)
 return settingsOf(fmt.series||fmt.blitz?fmt:Object.fromEntries(gameOptions.map(([k])=>[k,$(prefix+k).checked])))
}
let solo=settingsOf(),number=1,starter=0,deadline=0,offset=0
const config=()=>room?.options||(room?settingsOf():solo)
const roundNumber=()=>room?.number||number
function nextLabel(){
 return !config().series?'Play again':seriesDone(roundNumber(),wins)?'New series':'Next round'
}
function describe(){
 const o=config()
 const labels=[o.decay?'Decay':'',o.minefield?'Minefield':'',(room?room.stepRule:o.power)?'Power Move':'',o.blitz?'Blitz':'',o.series?'Best of 3 · R'+roundNumber():'',o.random?'Random':''].filter(Boolean)
 return labels.join(' · ')||'Classic'
}
function tick(){
 const active=config().blitz&&!state.end&&!room?.closed&&(!room||room.ready)
 $('clock').hidden=!active
 if(!active)return
 const ms=(room?room.deadline-offset:deadline)-Date.now()
 $('clock').textContent=Math.max(0,Math.ceil(ms/1000))+'s'
 $('clock').classList.toggle('urgent',ms<=3000)
 if(ms>0||flight)return
 if(room)return
 state.end='timeout'
 $('gameMenu').close()
 wins[1-state.turn]++
 feedback();recordResult();render()
}
setInterval(tick,100)
$('settings').onclick=()=>{
 if(room||flight)return
 loadMode('solo',solo)
 for(const [k] of gameOptions)$('solo'+k).checked=solo[k]
 $('setup').showModal()
}
$('cancelSetup').onclick=()=>$('setup').close()
$('startMatch').onclick=()=>{
 $('setup').close();$('end').close()
 solo=readOptions('solo');reset(8,true,true)
}
function nextCPU(){
 if(solo.series){
  if(seriesDone(number,wins)){wins=[0,0];number=1}
  else number++
 }
 reset(8,true,false,1-starter)
}
const mine=()=>room?.ready&&!room.closed&&state.turn===room.seat&&!state.end
const waiting=()=>cpu&&state.turn===1&&!state.end
function reset(n=state.n,mode=cpu,fresh=false,turn=0){
if(fresh){wins=[0,0];number=1}
clearAssist();starter=turn
cpu=mode;historyList=[];state=opening(turn,startSquares(solo),solo.power,solo);deadline=Date.now()+10000;render()
}
let reviving=false,suggestion=-1,showDanger=true
const assistance=()=>cpu&&difficulty!=='hard'
const canAssist=()=>assistance()&&!state.end&&!flight&&!waiting()
$('revive').onclick=()=>{
 if(!canAssist()||state.revived)return
 suggestion=-1;reviving=!reviving;render()
}
$('suggest').onclick=()=>{
 if(!canAssist())return
 reviving=false;suggestion=choose(state,'medium');render()
}
$('danger').onclick=()=>{
 if(!canAssist())return
 showDanger=!showDanger;render()
}
function clearAssist(){reviving=false;suggestion=-1}
let flight=null
async function play(b){
if(flight)return
if(cpu&&solo.blitz&&Date.now()>=deadline){tick();return}
const board=$('board'),src=board.children[state.pos[state.turn]],dst=board.children[b]
const piece=src.querySelector('svg')
if(piece.animate&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
 const a=src.getBoundingClientRect(),z=dst.getBoundingClientRect()
 const dx=z.left-a.left,dy=z.top-a.top
 board.classList.add('moving')
 if(cpu&&!solo.blitz&&!waiting())$('undo').disabled=false
 src.style.zIndex=2
 const frames=Array.from({length:21},(_,i)=>{
  const t=i/20,lift=4*t*(1-t)
  return {transform:'translate('+dx*t+'px,'+(dy*t-a.height*.34*lift)+'px) scale('+(1+.17*lift)+')'}
 })
 const jump=flight=piece.animate(frames,{duration:350,easing:'cubic-bezier(.38,0,.25,1)',fill:'forwards'})
 try{await jump.finished}catch{return}
 if(flight!==jump)return
 flight=null
}

clearAssist();historyList.push(state);state=move(state,b);deadline=Date.now()+10000
if(state.end==='capture'||state.end==='trapped')wins[1-state.turn]++
feedback();recordResult()
render(true)
}
function render(landed=false){
if(flight){flight.cancel();flight=null}
$('board').classList.remove('moving')
$('board').classList.toggle('landed',landed)
clearTimeout(timer)
let s=state,t=s.turn,n=s.n,options=legal(s),active=s.end?1-t:t,board=$('board')
if(!canAssist())clearAssist()
const help=canAssist()
$('assist').hidden=$('danger').hidden=!assistance()
$('revive').disabled=!help||s.revived||s.blocked.size===s.mines.size
$('reviveText').textContent=s.revived?'Revive used':reviving?'Cancel':'Revive'
$('suggest').disabled=$('danger').disabled=!help
$('danger').setAttribute('aria-pressed',showDanger)
$('danger').textContent=showDanger?'Threats on':'Threats off'
let dangerCount=0
let title=s.end==='draw'?'Draw':active===(room?.seat??0)?'You win!':'You lose!'
document.body.style.setProperty('--turn',s.end==='draw'?'#fff3d6':colors[active])
for(let [id,on] of Object.entries({two:!!room,bot:cpu}))$(id).setAttribute('aria-pressed',on)
;['one','other'].forEach((id,i)=>{
 $(id).innerHTML=knight(i)+'<div><b dir="auto"></b><small>'+wins[i]+(wins[i]===1?' win':' wins')+'</small></div>'
 const label=$(id).querySelector('b')
 label.textContent=name(i)+(room&&room.seat===i?' (you)':'')
 label.title=label.textContent
 if(room?room.stepRule:solo.power){
  const marker=document.createElement('span')
  marker.className='stepStatus'
  marker.textContent=s.steps[i]?' ◆':' ◇'
  marker.title=s.steps[i]?'Power Move available':'Power Move used'
  marker.setAttribute('aria-label',marker.title)
  $(id).querySelector('small').append(marker)
 }
})
$('status').textContent=s.end?title:waiting()?'Thinking…':cpu?'Your turn':mine()?'Your turn':'Their turn'
$('undo').disabled=config().blitz||!historyList.some(h=>!cpu||!h.turn)
board.style.setProperty('--last',colors[1-t])
board.style.setProperty('--n',n);board.replaceChildren()
for(let b=0;b<n*n;b++){
let btn=document.createElement('button'),x=b%n,y=Math.floor(b/n),p=s.end==='capture'&&b===s.pos[0]?active:s.pos.indexOf(b),can=reviving?s.blocked.has(b)&&!s.mines.has(b):options.includes(b)
let label=String.fromCharCode(65+x)+(n-y)
btn.className=(x+y)%2?'dark':''
if(s.blocked.has(b)){
if(s.mines.has(b)){
 btn.classList.add('mine');btn.textContent='✹';label+=' permanent mine'
}else{
 btn.innerHTML=lock;btn.classList.add('locked');label+=' locked'
 if(s.decay){
  const count=6-s.trail.length+s.trail.indexOf(b)
  btn.dataset.count=count;label+=' opens in '+count+' moves'
 }
 if(reviving){btn.classList.add('restore');label+=' tap to revive'}
}
if(s.from===b){btn.classList.add('from');label+=' last move origin'}
}else if(p>=0){
btn.innerHTML=knight(p);label+=' '+name(p)+' knight'
if(s.to===b){btn.classList.add('arrival');label+=' last move destination'}
if(can){btn.classList.add('capture');label+=' capture'}
}else if(can){
 const special=diagonal(s,b)
 btn.classList.add(special?'step':'legal')
 label+=special?' use Power Move':' legal move'
}
if(help&&showDanger&&can&&!reviving&&threatened(s,b)){
 btn.classList.add('danger');label+=' opponent can capture';dangerCount++
}
if(help&&suggestion===b){btn.classList.add('suggested');label+=' suggested move'}
btn.setAttribute('aria-label',label)
btn.disabled=!can||waiting()||(room!==null&&!mine())
btn.onclick=()=>{if(state===s&&!waiting()&&!flight){if(reviving&&canAssist()&&can){
 historyList.push(state);state=reviveSquare(s,b);clearAssist();notes([392,523]);render()
}else if(!room)play(b);else if(mine())requestRoom('move',b)}}
board.append(btn)
}
$('hint').textContent=s.end==='trapped'?'No legal moves left. Sudden Death ends the round.':s.end==='timeout'?'Time ran out.':s.end?(s.end==='capture'?'The opposing knight was captured.':'No legal moves. Neither player scores.'):waiting()?'The computer is choosing a move.':options.includes(s.pos[1-t])?'Tap the opposing knight to capture it and win.':'Tap a dot to move. Your old square locks.'
if(!s.end&&!waiting()&&(cpu||mine())&&!options.includes(s.pos[1-t])){
 $('hint').textContent=options.some(b=>diagonal(s,b))?'● Knight jump   ·   ◆ Power Move':s.steps[t]?'Tap a dot to jump. No Power Move available.':'Tap a dot to jump.'
}
if(reviving)$('hint').textContent='Tap a highlighted lock to reopen it. You still get to move.'
else if(help&&suggestion>=0){
 const coord=String.fromCharCode(65+suggestion%8)+(8-Math.floor(suggestion/8))
 $('hint').textContent='Hint: '+coord+(threatened(s,suggestion)?' · Capture risk':' · Look for the blue outline')
}else if(dangerCount)$('hint').textContent+=' · Red ! means capture risk.'
if(waiting())timer=setTimeout(()=>play(choose(s)),550)
roomUI()
$('settings').hidden=!!room
$('settings').textContent='⚙ '+(config().series||config().blitz?'Tournament':'Single Game')+(describe()==='Classic'?'':' · '+describe())+' ▾'
$('variant').hidden=!room
$('variant').textContent=describe()
$('matchInfo').textContent=[room?'Game Room':'CPU · '+difficulty[0].toUpperCase()+difficulty.slice(1),config().series?'Round '+roundNumber()+' of 3':'',config().blitz?'Blitz':''].filter(Boolean).join(' · ')
$('again').textContent=nextLabel()
$('restartText').textContent=s.end?nextLabel():'Restart'
$('clock').hidden=!config().blitz
if(!s.end)queueMicrotask(tick)
else $('clock').hidden=true
if(s.end&&!room?.closed){
const me=room?.seat??0
const done=seriesDone(roundNumber(),wins)
const seriesText=!done?'Round '+roundNumber()+' of 3':wins[0]===wins[1]?'Series tied':wins[me]>wins[1-me]?'Series won':'Series lost'
$('seriesResult').hidden=!config().series
$('seriesResult').textContent=seriesText+' · '+wins[me]+' – '+wins[1-me]
if(config().series&&done)$('status').textContent=seriesText
$('award').hidden=!s.unlocked?.length
$('award').textContent=s.unlocked?.length?'★ Unlocked '+s.unlocked.join(' · '):''
$('title').textContent=title;$('reason').textContent=$('hint').textContent
if(landed)$('gameMenu').close()
if(!room?.again[room?.seat])timer=setTimeout(()=>{if(!document.querySelector('dialog[open]'))$('end').showModal()},400)
}
}
$('undo').onclick=()=>{
clearAssist()
if(flight&&!waiting()){render();return}
recordResult(true)
if(state.end==='capture'||state.end==='trapped')wins[1-state.turn]--
do{state=historyList.pop()}while(waiting())
render()
}
$('restart').onclick=()=>state.end?nextCPU():reset(8,true,false,starter)
$('again').onclick=()=>{$('end').close();if(room)return requestRoom('again');nextCPU()}
$('view').onclick=()=>$('end').close()
$('sample').innerHTML=knight(0)
$('sealed').innerHTML=lock
function practice(direction){
 const moved=!!direction
 $('up').hidden=$('across').hidden=moved
 $('sealed').hidden=!moved
 const sample=$('sample')
 sample.style.transform=!moved?'none':direction==='up'?'translate(100%,-200%)':'translate(200%,-100%)'
 $('try').textContent=moved?'Try again':'Try a jump'
 if(moved&&sample.animate&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
  sample.animate([{transform:'translate(0,0)'},{transform:direction==='up'?'translate(50%,-125%) scale(1.12)':'translate(100%,-75%) scale(1.12)'},{transform:sample.style.transform}],{duration:360,easing:'ease-in-out'})
 }
}
$('up').onclick=()=>practice('up')
$('across').onclick=()=>practice('across')
$('try').onclick=()=>practice($('up').hidden?null:'up')
function showHelp(launch=false){
 if(flight)return
 if(!config().blitz)clearTimeout(timer)
 practice(null)
 if(!launch)$('launchMode').hidden=true
 $('launchBack').hidden=!launch
 $('identity').hidden=!launch
 $('ok').textContent=launch?'Play':'Back to game'
 $('rules').showModal()
 $('rules').scrollTop=0
}
$('help').onclick=()=>showHelp()
$('rules').onclose=()=>{
 if(launchPending){launchPending=false
 alias=$('nickname').value.trim().slice(0,16)||'noname'
 storeValue('knightmare.name',alias)
 solo=settingsOf(formatOf('launch'));$('home').hidden=true;$('game').hidden=false;reset(8,true,true);window.scrollTo(0,0)}
 else if($('home').hidden&&waiting()&&!flight)render()
}
$('ok').onclick=()=>$('rules').close()
function roomUI(){
 $('levels').hidden=!cpu
 for(const level of ['easy','medium','hard']){
  $(level).setAttribute('aria-pressed',level===difficulty)
  $(level).onclick=()=>{if(cpu&&!flight&&(!solo.blitz||!waiting())){clearAssist();difficulty=level;render()}}
  $(level).disabled=false
 }
 for(const id of ['undo','restart'])$(id).hidden=!!room
 $('undo').hidden=!!room||config().blitz
 for(const id of ['roomInfo','leave'])$(id).hidden=!room
 $('copy').hidden=!room||room.closed||!!state.end
 $('rematch').hidden=!room||room.closed||!state.end
 if(!room)return
 $('codeDisplay').textContent=room.code
 $('rematch').disabled=!!room.again[room.seat]
 $('rematch').textContent=room.again[room.seat]?'Requested':nextLabel()
 if(room.closed||!room.ready){
  $('status').textContent=room.closed?'Room closed':'Waiting…'
  $('hint').textContent=room.closed?'Your opponent left. Leave to start a new room.':'Send the code to a friend to start playing.'
 }else if(!state.end){
  $('status').textContent=mine()?'Your turn':'Their turn'
  if(!mine())$('hint').textContent='Waiting for your opponent to move.'
 }else if(room.again.some(Boolean)){
  $('hint').textContent=room.again[room.seat]?'Waiting for a rematch…':'Opponent wants a rematch.'
 }
}
let token=sessionStorage.getItem('horseSeat')||crypto.randomUUID()
sessionStorage.setItem('horseSeat',token)
function schedule(){
 clearTimeout(polling)
 if(room&&!room.closed)polling=setTimeout(()=>requestRoom('sync'),room.options?.blitz&&(!room.ready||!state.end||room.again[room.seat])?400:document.hidden?5000:1500)
}
async function send(action,code,square){
 const sent=Date.now()
 const response=await fetch('/room',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,token,code,alias,square,options:action==='create'?readOptions('host'):undefined,rev:room?.rev}),signal:AbortSignal.timeout(10000)})
 const data=await response.json()
 if(!response.ok)throw Object.assign(new Error(data.error),{status:response.status})
 if(data.now)offset=data.now-(sent+Date.now())/2
 return data
}
async function requestRoom(action,square){
 if(busy){if(room&&action!=='sync'&&!queued)queued={action,square,rev:room.rev};return}
 const current=epoch
 busy=true;clearTimeout(polling)
 $('create').disabled=$('join').disabled=true
 $('message').textContent=''
 try{
 const next=await send(action,room?.code||$('code').value.trim().toUpperCase(),square)
 if(epoch!==current)return
 $('notice').textContent=''
 if(room&&room.rev===next.rev)return
 const old=room
 room=next;cpu=false
 sessionStorage.setItem('horseRoom',room.code)
 $('lobby').close()
 if(old&&!next.closed&&!next.timeout&&old.round===next.round&&old.start===next.start&&old.moves.length+1===next.moves.length){
  await play(next.moves.at(-1))
 }else{
  $('end').close()
  wins=[...next.wins];historyList=[]
  state=roomBoard(next)
  if(next.timeout&&!old?.timeout)$('gameMenu').close()
  if(old&&next.timeout&&!old.timeout)feedback()
  recordResult()
  render()
 }
 }catch(err){
 if(epoch!==current)return
 const msg=err.status?err.message:'Connection lost. '+(room?'Reconnecting…':'Please try again.')
 if(room){
  if(err.status===404||err.status===403){room.closed=true;render()}
  $('notice').textContent=msg
 }else{
  sessionStorage.removeItem('horseRoom')
  $('message').textContent=msg
 }
 }finally{
 if(epoch===current){
 busy=false;$('create').disabled=$('join').disabled=false;schedule()
 const pending=queued;queued=null
 if(pending&&pending.rev===room?.rev)requestRoom(pending.action,pending.square)
 }
 }
}
$('two').onclick=()=>{
 if(room||flight)return
 if(!solo.blitz)clearTimeout(timer)
 $('message').textContent=''
 for(const [key] of gameOptions)$('host'+key).checked=solo[key]
 loadMode('host',solo)
 $('lobby').showModal()
}
$('lobby').onclose=()=>{if(cpu&&waiting()&&!flight)render()}
$('create').onclick=()=>requestRoom('create')
$('joinForm').onsubmit=e=>{e.preventDefault();requestRoom('join')}
$('cancel').onclick=()=>{if(!busy)$('lobby').close()}
$('lobby').oncancel=e=>{if(busy)e.preventDefault()}
$('copy').onclick=async()=>{
 try{await navigator.clipboard.writeText(room.code);$('notice').textContent='Code copied'}
 catch{$('notice').textContent='Select the code above to copy it.'}
}
$('rematch').onclick=()=>requestRoom('again')
$('bot').onclick=$('leave').onclick=()=>{
 if(!room||flight)return
 if(room.closed)exitRoom()
 else $('quit').showModal()
}
$('stay').onclick=()=>$('quit').close()
function exitRoom(){
 epoch++;queued=null;clearTimeout(polling);busy=false
 $('create').disabled=$('join').disabled=false
 $('quit').close();$('end').close()
 sessionStorage.removeItem('horseRoom');room=null;goHome()
}
$('confirm').onclick=async()=>{
 $('confirm').disabled=true
 try{await send('leave',room.code)}catch{}
 $('confirm').disabled=false;exitRoom()
}
function openMenu(){
 if(!flight)$('gameMenu').showModal()
}
$('menuOpen').onclick=$('matchInfo').onclick=openMenu
$('menuClose').onclick=()=>$('gameMenu').close()
$('gameMenu').addEventListener('click',event=>{
 const button=event.target.closest('button')
 if(button&&['settings','help','scores','two','bot'].includes(button.id)&&!flight)$('gameMenu').close()
},true)
let launchPending=false
$('crest').innerHTML=knight(0)+'✦'+knight(1)
function goHome(){
 if(flight)return
 if(room){$('leave').onclick();return}
 clearTimeout(timer)
 $('end').close()
 solo=settingsOf();cpu=true
 $('game').hidden=true;$('home').hidden=false
 window.scrollTo(0,0)
}
$('homeLink').onclick=$('endHome').onclick=goHome
$('launchBack').onclick=()=>{launchPending=false;$('rules').close()}
$('rules').oncancel=()=>{launchPending=false}
function startMode(series){
 launchPending=true
 loadMode('launch',{series})
 showHelp(true)
}
$('singleChoice').onclick=()=>startMode(false)
$('tournamentChoice').onclick=()=>startMode(true)
if(sessionStorage.getItem('horseRoom')){
 $('home').hidden=true;$('game').hidden=false
 render()
 $('code').value=sessionStorage.getItem('horseRoom')
 loadMode('host',solo);$('lobby').showModal();requestRoom('sync')
}
