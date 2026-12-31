import test from 'node:test'
import assert from 'node:assert/strict'
import { localDB } from './database.mjs'
import worker from './dist/server/index.js'

test('serve the game and enforce room membership, turns and diagonal limits', async () => {
  const env = { DB: localDB() }
  const page = await worker.fetch(new Request('https://example.org/'), env)
  assert.match(await page.text(), /<title>Knightmare<\/title>/)
  const players = Array.from({ length: 3 }, () => crypto.randomUUID())
  let room = {}
  async function act(seat, action, square, expected = 200, options) {
    const body = { token: players[seat], action, square, options, code: room.code, rev: room.rev }
    const response = await worker.fetch(new Request('https://example.org/room', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body)
    }), env)
    assert.equal(response.status, expected)
    if (expected === 200) room = await response.json()
  }
  await act(0, 'create')
  assert.equal(room.code.length, 6)
  assert.equal(room.keys, undefined)
  await act(1, 'join')
  await act(2, 'join', undefined, 403)
  await act(1, 'move', 14, 400)
  assert.equal(room.stepRule, false)
  await act(0, 'move', 49, 400, { power: true })
  await act(0, 'move', 41)
  await act(0, 'leave')
  await act(0, 'create', undefined, 200, { power: true, series: true })
  await act(1, 'join')
  assert.equal(room.stepRule, true)
  await act(0, 'move', 49)
  await act(1, 'move', 14)
  await act(0, 'move', 42, 400)
  await act(0, 'move', 34)
  await act(1, 'sync')
  assert.deepEqual(room.moves, [49, 14, 34])
  await act(1, 'move', 21, 400)
  await act(1, 'move', 29)
  await act(0, 'move', 19)
  await act(1, 'move', 19)
  assert.deepEqual(room.wins, [0, 1])
  await act(0, 'again')
  await act(1, 'again')
  assert.equal(room.number, 2)
  await act(1, 'move', 14)
  await act(0, 'move', 49)
  await act(0, 'leave')
  assert.equal(room.closed, true)
})

import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
const source = readFileSync('src/game.js', 'utf8')
const rules = source.slice(source.indexOf('function initial'), source.indexOf('let state=initial'))
const { opening, move, legal, threatened, reviveSquare, roomBoard, choose } =
  runInNewContext(rules + '\n;({ opening, move, legal, threatened, reviveSquare, roomBoard, choose })')

test('a trapped player always loses, even with old room settings', () => {
  for (const options of [{}, {sudden:false}, {sudden:true}]) {
    const s = opening(0, [56,7], false, options, [13,22])
    assert.equal(move(s,41).end, 'trapped')
  }
})

test('Decay expires only trail locks and Revive works once without moving', () => {
  let s = opening(0,[56,7],false,{decay:true},[63])
  for (const square of [41,13,26,19]) s = move(s,square)
  assert.throws(()=>reviveSquare(s,63))
  const reopened = reviveSquare(s,56)
  assert(!reopened.blocked.has(56))
  assert(s.blocked.has(56))
  assert.equal(reopened.turn,0)
  assert.throws(()=>reviveSquare(reopened,7))
  s=move(s,9)
  assert(s.blocked.has(56))
  s=move(s,2)
  assert(!s.blocked.has(56))
  assert(s.blocked.has(63))
  assert.equal(s.ply,6)
})

test('threat warnings detect a reply capture and the hint chooses safety', () => {
  const s=opening(0,[56,24])
  assert(threatened(s,41))
  assert(!threatened(s,50))
  assert.equal(choose(s,'medium'),50)
})

test('both seats share the same eight mines and keep their opening jumps',async()=>{
  const env={DB:localDB()}
  async function request(data) {
    const response=await worker.fetch(new Request('https://example.org/room',{
      method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(data)
    }),env)
    assert.equal(response.status,200)
    return response.json()
  }
  const host=await request({action:'create',token:crypto.randomUUID(),options:{minefield:true,sudden:false,decay:true}})
  const guest=await request({action:'join',code:host.code,token:crypto.randomUUID()})
  assert.deepEqual(host.mines,guest.mines)
  assert.equal(new Set(host.mines).size,8)
  const s=roomBoard(guest)
  assert.equal(legal(s).length,2)
  assert.equal(legal({...s,turn:1}).length,2)
  assert(s.decay)
  assert(!('sudden' in guest.options))
})
