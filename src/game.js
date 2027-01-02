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
const icons={
 home:'M3 10 12 3l9 7v10H15v-7H9v7H3Z',
 grid:'M3 3h18v18H3zM12 3v18M3 12h18',
 cup:'M6 3h12v6a6 6 0 0 1-12 0ZM6 5H2q0 7 5 7m11-7h4q0 7-5 7M12 15v6m-5 0h10',
 users:'M4 8a4 4 0 1 0 8 0 4 4 0 1 0-8 0M2 21v-2a6 5 0 0 1 12 0v2M16 4q7 4 0 8m1 3q5 0 5 6',
 book:'M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14',
 award:'M5 9a7 7 0 1 0 14 0A7 7 0 1 0 5 9M8 15l-2 7 6-3 6 3-2-7',
 gear:'M9 3h6l1 2 3 1 3 5-2 2v2l-3 5h-3l-2 2-3-2H6l-3-5 1-3-2-2 3-5 3 1ZM8 12a4 4 0 1 0 8 0 4 4 0 1 0-8 0',
 back:'M15 5l-7 7 7 7',jump:'M4 12h16m-6-6 6 6-6 6',lock:'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3m-4 4v3',
 unlock:'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0m-4 7v3',
 flag:'M5 21V4q4-2 8 0t7 0v10q-4 2-7 0t-8 0',play:'M6 3l14 9-14 9Z',
 plus:'M2 12a10 10 0 1 0 20 0 10 10 0 1 0-20 0M6 12h12m-6-6v12',
 key:'M9 10a6 6 0 1 1 5 5l-3 3H8v3H3v-5ZM17 7h.3',copy:'M9 9h12v12H9zM5 15H3V3h12v2',
 more:'M4 12h1m6 0h1m6 0h1',undo:'M9 4 3 10l6 6M3 10h12a5 5 0 0 1 0 10h-3',
 bulb:'M9 17c0-4-4-4-4-9a7 7 0 1 1 14 0c0 5-4 5-4 9ZM10 21h4',
 exit:'M10 3H3v18h7M8 12h13m-5-5 5 5-5 5',sliders:'M3 6h18M3 17h18M8 3v6m8 5v6',
 restart:'M3 4v6h6M3 10a9 9 0 1 1 1 7',sound:'M3 9h4l6-5v16l-6-5H3zM17 8q4 4 0 8m3-11q6 7 0 14',
 buzz:'M7 3h10v18H7zM3 7v10m18-10v10',alert:'M12 3 2 21h20ZM12 10v4m0 3v.2',
 decay:'M5 3h14M5 21h14M7 3v4l10 10v4M17 3v4L7 17v4',power:'M12 2 2 12l10 10 10-10Z',
 minefield:'M2 15a7 7 0 1 0 14 0 7 7 0 1 0-14 0M14 10l3-3m1-5v2m2 2h2',
 random:'M3 6h4l10 12h4m-3-3 3 3-3 3M3 18h4l3-4M14 9l3-3h4m-3-3 3 3-3 3'
}
const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24" class="ico"><path d="'+icons[k]+'"/></svg>'
function switchButton(b,on){
 b.setAttribute('role','switch')
 b.setAttribute('aria-checked',String(on))
}
$('buzz').hidden=!supportsBuzz
for(const k of ['sound','buzz']){
 switchButton($(k),prefs[k])
 $(k).onclick=()=>{
  prefs[k]=!prefs[k]
  storeValue('knightmare.'+k,prefs[k]?'on':'off')
  switchButton($(k),prefs[k])
  if(k==='sound'){enableSound();notes([440,660])}else buzz(20)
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
 if(page==='card')showStats()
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
const gameOptions=[
 ['decay','Decay','Trail locks reopen after five more moves.'],
 ['minefield','Minefield','Eight random squares stay blocked all round.'],
 ['power','Power Move','Each player can step diagonally onto an empty square once per round. No captures.'],
 ['random','Random start','New starting squares each round.']
]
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
 $('menuClock').hidden=!active
 if(!active)return
 const ms=(room?room.deadline-offset:deadline)-Date.now()
 $('clock').textContent=Math.max(0,Math.ceil(ms/1000))+'s'
 $('menuClock').textContent='Blitz · '+$('clock').textContent+' remaining'
 $('clock').classList.toggle('urgent',ms<=3000)
 if(ms>0||flight)return
 if(room)return
 state.end='timeout'
 wins[1-state.turn]++
 feedback();recordResult();render()
}
setInterval(tick,100)
let page='home',trail=[],welcome=false,destination='',editing=false,direct=false,hosting=false,tournament=false
let draft=settingsOf(),skill=difficulty,format='series'
function show(id,replace=false){
 if(id!==page&&!replace)trail.push(page)
 if(replace)trail=[]
 $(page).hidden=true
 page=id;$(page).hidden=false
 $('message').textContent=''
 $('notice').textContent=''
 if(page==='card'){selectSection('summary');showStats()}
 if(page==='prefs'){
  $('danger').hidden=trail.includes('game')&&!assistance()
  switchButton($('danger'),showDanger)
 }
 if(page==='rules'){
  practice(null);$('tips').open=false
  $('identity').hidden=!welcome
  $('how').textContent=welcome?'Welcome':'How to play'
  $('ok').textContent=welcome?'Continue':'Back'
 }
 if(page==='game'&&waiting()&&!flight&&!config().blitz)render()
 window.scrollTo(0,0)
}
function back(){
 if(busy&&!room)return
 const target=trail.pop()||'home'
 if(target==='home')return goHome()
 const rest=trail
 show(target,true);trail=rest
}
function goHome(){
 if(flight||busy&&!room)return
 if(room&&!room.closed)return askLeave()
 exitRoom()
}
function exitRoom(){
 epoch++;queued=null;clearTimeout(timer);clearTimeout(polling);busy=false
 sessionStorage.removeItem('horseRoom');room=null;solo=settingsOf();cpu=true
 state=initial(8);historyList=[];clearAssist()
 $('create').disabled=$('join').disabled=false
 show('home',true)
}
for(const b of document.querySelectorAll('[data-home]')){
 b.dataset.icon??='home'
 if(!b.textContent)b.setAttribute('aria-label','Home')
 b.onclick=goHome
}
for(const b of document.querySelectorAll('[data-back]')){
 if(!b.dataset.icon)b.dataset.icon='back'
 b.onclick=back
}
for(const b of document.querySelectorAll('[data-page]'))b.onclick=()=>{
 welcome=false;show(b.dataset.page)
}
for(const b of document.querySelectorAll('[data-icon]'))b.insertAdjacentHTML('afterbegin',icon(b.dataset.icon))
$('crest').innerHTML=knight(0)+'✦'+knight(1)
function launch(dest){
 welcome=true;destination=dest;show('rules')
}
$('singleChoice').onclick=()=>launch('single')
$('tournamentChoice').onclick=()=>launch('tour')
$('roomsChoice').onclick=()=>show('rooms')
$('host').onclick=()=>launch('host')
$('joinChoice').onclick=()=>launch('join')
$('nickname').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)$('ok').click()}
$('ok').onclick=()=>{
 if(!welcome)return back()
 alias=$('nickname').value.trim().slice(0,16)||'noname'
 storeValue('knightmare.name',alias)
 if(destination==='join'){$('code').value='';show('joinPage');return}
 setup(destination)
}
function setup(kind){
 editing=kind==='edit';direct=kind==='host';hosting=direct
 tournament=editing?solo.series||solo.blitz:kind==='tour'
 draft=editing?{...solo}:settingsOf();skill=difficulty
 format=draft.blitz?draft.series?'both':'speed':'series'
 updateSetup();show('setup')
}
function mark(ids,chosen){
 for(const id of ids)$(id).setAttribute('aria-pressed',String(id===chosen))
}
function updateSetup(){
 $('settingsTitle').textContent=direct?'Create room':editing?'Match settings':tournament?'Tournament':'Single Game'
 $('opponent').hidden=direct||editing
 $('hostModes').hidden=!direct
 $('levels').hidden=hosting
 $('formats').hidden=!tournament
 $('options').hidden=tournament
 $('startMatch').hidden=hosting
 $('create').hidden=!hosting
 mark(['bot','two'],hosting?'two':'bot')
 mark(['hostSingle','hostTournament'],tournament?'hostTournament':'hostSingle')
 mark(['easy','medium','hard'],skill)
 mark(['series','speed','both'],format)
 $('formatInfo').textContent=[format!=='speed'?'First to two wins.':'',format!=='series'?'10 seconds per turn.':''].join(' ')
 for(const [key] of gameOptions)switchButton($('option-'+key),draft[key])
 $('startMatch').innerHTML=icon('play')+(editing?'New match':'Play CPU')
}
for(const [key,label,desc] of gameOptions){
 const b=document.createElement('button')
 b.id='option-'+key
 b.innerHTML=icon(key)+'<span>'+label+'<small>'+desc+'</small></span>'
 b.onclick=()=>{draft[key]=!draft[key];updateSetup()}
 $('choices').append(b)
}
for(const id of ['easy','medium','hard','series','speed','both','bot','two','hostSingle','hostTournament']){
 $(id).onclick=()=>{
  if(['easy','medium','hard'].includes(id))skill=id
  else if(['series','speed','both'].includes(id))format=id
  else if(['bot','two'].includes(id))hosting=id==='two'
  else tournament=id==='hostTournament'
  updateSetup()
 }
}
const selectedOptions=()=>settingsOf(tournament?{series:format!=='speed',blitz:format!=='series'}:draft)
$('settings').onclick=()=>setup('edit')
$('startMatch').onclick=()=>{
 solo=selectedOptions();difficulty=skill
 clearTimeout(timer);state=initial(8);show('game',true);reset(8,true,true)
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
let reviving=false,suggestion=-1,showDanger=loadValue('knightmare.threats')!=='off'
const assistance=()=>cpu&&difficulty!=='hard'
const canAssist=()=>assistance()&&!state.end&&!flight&&!waiting()
$('revive').onclick=()=>{
 if(!canAssist()||state.revived)return
 suggestion=-1;reviving=true;show('game',true);render()
}
$('suggest').onclick=()=>{
 if(!canAssist())return
 reviving=false;suggestion=choose(state,'medium');render()
}
function clearAssist(){reviving=false;suggestion=-1}
$('danger').onclick=()=>{
 showDanger=!showDanger
 switchButton($('danger'),showDanger)
 storeValue('knightmare.threats',showDanger?'on':'off')
 if(room||!trail.includes('game')||state.end)return
 if(!waiting()&&!flight)render()
}
$('cancelRevive').onclick=()=>{clearAssist();render()}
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
$('suggest').hidden=$('revive').hidden=!assistance()||!!s.end
$('suggest').disabled=!help||reviving
$('revive').disabled=!help||s.revived||s.blocked.size===s.mines.size
$('reviveText').innerHTML=s.revived?'Revive used':'Revive<small>Reopen one lock per round</small>'
$('cancelRevive').hidden=!reviving
$('undo').hidden=!!room||config().blitz
$('leave').hidden=!room
$('result').hidden=!s.end
$('settings').hidden=!!room
$('restart').hidden=!!room
$('leaveMenu').hidden=!room
$('score').textContent=wins.join(' : ')
let dangerCount=0
document.body.style.setProperty('--turn',colors[active])
;['one','other'].forEach((id,i)=>{
 $(id).innerHTML=knight(i)+'<b dir="auto"></b><small></small>'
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
$('status').textContent=s.end?(active===(room?.seat??0)?'You win':'You lose'):waiting()?'Thinking…':cpu||mine()?'Your turn':'Their turn'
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
const coord=b=>String.fromCharCode(65+b%8)+(8-Math.floor(b/8))
$('hint').textContent=s.end||waiting()||room&&!mine()?'':reviving?'Select a highlighted lock. You still get to move.':
 suggestion>=0?'Try '+coord(suggestion)+(threatened(s,suggestion)?' · Capture risk':''):
 options.includes(s.pos[1-t])?'Capture the other knight to win.':
 options.some(b=>diagonal(s,b))?'● Knight jump · ◆ Power Move':dangerCount?'Red ! means capture risk.':''
$('variant').textContent=(room?'Room '+room.code:'CPU · '+difficulty)+' · '+describe()
$('matchInfo').textContent=[room?'Room '+room.code:'',config().series?'Round '+roundNumber()+' of 3':config().blitz?'Blitz':'Single Game'].filter(Boolean).join(' · ')
$('clock').hidden=!config().blitz||!!s.end
if(s.end){
 const me=room?.seat??0,done=config().series&&seriesDone(roundNumber(),wins)
 const won=done?wins[me]>wins[1-me]:active===me
 $('medal').innerHTML=icon(won?'cup':s.end==='timeout'?'decay':'flag')
 $('title').textContent=done?'Tournament '+(won?'won':'lost'):s.end==='draw'?'Draw':s.end==='timeout'&&active!==me?'Time’s up':won?'Round won':'Round lost'
 $('reason').textContent=s.end==='timeout'?(active===me?'Your opponent ran out of time.':'Your time ran out.'):
 s.end==='trapped'?(active===me?'Your opponent had no legal moves.':'You had no legal moves.'):
 s.end==='capture'?(active===me?'You captured the other knight.':'Your knight was captured.'):'Neither player scored.'
 $('resultOne').textContent=name(0);$('resultOther').textContent=name(1)
 $('resultScore').textContent=wins.join(' : ')
 $('seriesResult').hidden=!config().series
 $('seriesResult').textContent=done?'Final score · Best of 3':'Round '+roundNumber()+' of 3'
 $('award').hidden=!s.unlocked?.length
 $('award').textContent='★ '+(s.unlocked||[]).join(' · ')
 $('again').disabled=!!room?.again[me]
 $('again').textContent=room?(room.again[me]?'Rematch requested':room.again[1-me]?'Accept rematch':'Request rematch'):nextLabel()
 $('restart').innerHTML=icon('restart')+nextLabel()
 if(!room?.closed&&!room?.again[me]){
  if(landed)timer=setTimeout(()=>{if(state===s&&page==='game')show('end',true)},375)
  else show('end',true)
 }
}else{
 $('restart').innerHTML=icon('restart')+'Restart'
 if(waiting()&&(page==='game'||solo.blitz))timer=setTimeout(()=>{if(state===s&&!flight)play(choose(s))},550)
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
$('restart').onclick=()=>{
 show('game',true)
 if(state.end)nextCPU()
 else reset(8,true,false,starter)
}
$('again').onclick=()=>{
 if(room)return requestRoom('again')
 show('game',true);nextCPU()
}
$('result').onclick=()=>show('end',true)
$('view').onclick=()=>{clearTimeout(timer);show('game',true)}
$('menuOpen').onclick=()=>{
 if(flight)return
 if(!config().blitz)clearTimeout(timer)
 tick()
 if(page==='game')show('gameMenu')
}
function roomScreen(kind){
 const labels={
  quit:['exit','Leave room?','This ends the room for both players.','Stay','Leave room'],
  closed:['exit','Room closed','Your opponent left the room.','Create new room','Home'],
  again:['restart','Rematch requested','Waiting for '+name(1-room.seat)+' to accept.','View board','Leave room']
 }[kind]
 $('stateIcon').innerHTML=icon(labels[0])
 $('stateTitle').textContent=labels[1];$('stateReason').textContent=labels[2]
 $('roomAction').textContent=labels[3];$('roomSecondary').textContent=labels[4]
 $('roomAction').onclick=()=>{
  if(kind==='quit')back()
  else if(kind==='closed'){exitRoom();show('rooms');launch('host')}
  else show('game',true)
 }
 $('roomSecondary').onclick=kind==='quit'?leaveRoom:goHome
 show('roomState',kind!=='quit')
}
function askLeave(){
 if(page==='roomState'&&room?.again[room.seat])show('game',true)
 roomScreen('quit')
}
$('leave').onclick=goHome
async function leaveRoom(){
 const code=room.code
 exitRoom()
 try{await send('leave',code)}catch{
  if(!room)$('message').textContent='Disconnected. Could not confirm the room closed.'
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
 const response=await fetch('/room',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,token,code,alias,square,options:action==='create'?selectedOptions():undefined,rev:room?.rev}),signal:AbortSignal.timeout(10000)})
 const data=await response.json()
 if(!response.ok)throw Object.assign(new Error(data.error),{status:response.status})
 if(data.now)offset=data.now-(sent+Date.now())/2
 return data
}
async function requestRoom(action,square){
 if(busy){if(room&&action!=='sync'&&!queued)queued={action,square,rev:room.rev};return}
 const current=epoch,origin=page
 busy=true;clearTimeout(polling)
 $('create').disabled=$('join').disabled=true
 if(!room)$(page).inert=true
 $('message').textContent=''
 try{
 const next=await send(action,room?.code||$('code').value.trim().toUpperCase(),square)
 if(epoch!==current)return
 $('notice').textContent=''
 if(room&&room.rev===next.rev)return
 const old=room
 room=next;cpu=false
 sessionStorage.setItem('horseRoom',room.code)
 clearTimeout(timer)
 if(next.closed){roomScreen('closed');return}
 if(!next.ready){
  $('lobbyTitle').textContent='Waiting for a friend'
  $('codeDisplay').textContent=room.code
  $('hostName').textContent=playerName()
  $('roomFormat').textContent=describe()
  show('lobby',true);return
 }
 if(!old?.ready||old.round!==room.round)show('game',true)
 if(old?.ready&&page==='game'&&!next.timeout&&old.round===next.round&&old.moves.length+1===next.moves.length){
  await play(next.moves.at(-1))
 }else{
  wins=[...next.wins];historyList=[]
  state=roomBoard(next)
  if(old&&next.timeout&&!old.timeout)feedback()
  recordResult()
  render()
 }
 if(room?.again[room.seat])roomScreen('again')
 }catch(err){
 if(epoch!==current)return
 const msg=err.status?err.message:'Connection lost. '+(room?'Reconnecting…':'Please try again.')
 if(room){
  if(err.status===404||err.status===403){room.closed=true;roomScreen('closed')}
  $('notice').textContent=msg
 }else{
  if(action==='sync'){exitRoom()}
  $('message').textContent=msg
 }
 }finally{
 $(origin).inert=false
 if(epoch===current){
 busy=false;$('create').disabled=$('join').disabled=false;schedule()
 const pending=queued;queued=null
 if(pending&&pending.rev===room?.rev)requestRoom(pending.action,pending.square)
 }
 }
}
$('try').onclick=()=>practice($('up').hidden?null:'up')
$('create').onclick=()=>requestRoom('create')
$('joinForm').onsubmit=e=>{e.preventDefault();requestRoom('join')}
$('copy').onclick=async()=>{
 try{await navigator.clipboard.writeText(room.code);$('notice').textContent='Code copied'}
 catch{$('notice').textContent='Select the code above to copy it.'}
}
if(sessionStorage.getItem('horseRoom')){
 $('code').value=sessionStorage.getItem('horseRoom')
 show('rooms',true)
 $('message').textContent='Reconnecting…'
 requestRoom('sync')
}
