const reply=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}})
const fail=(error,status=400)=>reply({error},status)
function code6(){
 const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
 return Array.from(crypto.getRandomValues(new Uint8Array(6)),x=>alphabet[x%32]).join('')
}
export default {async fetch(req,env){
 const url=new URL(req.url)
 if(url.pathname!='/room')return new Response(html,{headers:{'content-type':'text/html; charset=utf-8','cache-control':'no-cache'}})
 if(req.method!=='POST'||req.headers.get('content-type')!=='application/json'||(req.headers.get('origin')&&req.headers.get('origin')!==url.origin))return fail('Invalid request')
 const input=await req.json().catch(()=>null)
 if(!input||typeof input.token!=='string'||!/^[-a-f0-9]{36}$/.test(input.token))return fail('Invalid session')
 let {action,code,token}=input
 const alias=typeof input.alias==='string'?input.alias.trim().slice(0,16)||'noname':'noname'
 const sql=(q,...args)=>env.DB.prepare(q).bind(...args)
 const now=Date.now(),expires=now+86400000
 let r,rev=0,seat=0
 if(action==='create'){
  await sql('DELETE FROM rooms WHERE expires < ?',now).run()
  const options=settingsOf(input.options)
  r={options,stepRule:options.power,pos:startSquares(options),number:1,keys:[token],names:[alias],round:crypto.randomUUID(),moves:[],wins:[0,0],start:0,again:[]}
  r.mines=mineLayout(r.pos,options)
  for(let i=0;i<4;i++){
   code=code6()
   if((await sql('INSERT OR IGNORE INTO rooms VALUES(?,?,?,?)',code,0,expires,JSON.stringify(r)).run()).meta.changes)break
   if(i===3)return fail('Try again')
  }
 }else{
  if(typeof code!=='string'||!/^[A-Z2-9]{6}$/.test(code))return fail('Enter a six-character code.')
  const row=await sql('SELECT rev,data FROM rooms WHERE code=? AND expires>?',code,now).first()
  if(!row)return fail('Room not found or expired.',404)
  rev=row.rev;r=JSON.parse(row.data);seat=r.keys.indexOf(token)
  if(action==='join'&&seat<0){
   if(r.keys.length===2)return fail('Room is full.',403)
   if(r.closed)return fail('Room closed.',403)
   if(r.options?.blitz)r.deadline=now+10000
   seat=1;r.keys.push(token);r.names??=['noname'];r.names.push(alias)
  }else if(seat<0)return fail('Room is full.',403)
  else if(!r.closed&&r.deadline&&now>=r.deadline&&!r.finished&&action!=='leave'){
   r.timeout=true;r.finished=now;r.wins[1-roomBoard(r).turn]++
   action='timeout'
  }
  else if(action==='move'||action==='again'){
   if(r.closed||r.keys.length!==2||rev!==input.rev)return fail('Room changed. Refreshing…',409)
   let s=roomBoard(r)
   if(action==='move'){
    if(seat!==s.turn||!legal(s).includes(input.square))return fail('Invalid move.')
    s=move(s,input.square);r.moves.push(input.square)
    if(s.end)r.finished=now
    else if(r.options?.blitz)r.deadline=now+10000
    if(s.end==='capture'||s.end==='trapped')r.wins[seat]++
   }else{
    if(!s.end)return fail('Round still active.')
    r.again[seat]=true
    if(r.again[0]&&r.again[1]){
     if(r.options?.series){
      if(seriesDone(r.number,r.wins)){r.wins=[0,0];r.number=1}
      else r.number++
     }
     if(r.options?.blitz)r.deadline=now+10000
     r.stepRule=r.options?.power===true;r.pos=startSquares(r.options);r.mines=mineLayout(r.pos,r.options);delete r.timeout
     r.start=1-r.start;r.moves=[];r.again=[];delete r.finished;r.round=crypto.randomUUID()}
   }
  }else if(action==='leave')r.closed=true
  else if(action==='sync'||action==='join')action='sync'
  else return fail('Unknown action')
  if(action!=='sync'){
   const changed=await sql('UPDATE rooms SET rev=rev+1,data=?,expires=? WHERE code=? AND rev=?',JSON.stringify(r),expires,code,rev).run()
   if(!changed.meta.changes)return fail('Room changed. Try again.',409)
   rev++
  }
 }
 const {keys,...visible}=r
 return reply({...visible,now,code,seat,rev,ready:keys.length===2})
}}
