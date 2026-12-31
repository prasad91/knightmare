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
