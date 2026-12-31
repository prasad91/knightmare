import { createServer } from 'node:http'
import worker from './dist/server/index.js'
import { localDB } from './database.mjs'

const env = { DB: localDB() }
const port = Number(process.env.PORT || 8787)
createServer(async (req, res) => {
  try {
    const request = new Request('http://' + req.headers.host + req.url, {
      method: req.method,
      headers: req.headers,
      ...(['GET', 'HEAD'].includes(req.method) ? {} : { body: req, duplex: 'half' })
    })
    const result = await worker.fetch(request, env)
    res.writeHead(result.status, Object.fromEntries(result.headers))
    res.end(Buffer.from(await result.arrayBuffer()))
  } catch {
    res.writeHead(500).end('Local server error')
  }
}).listen(port, '127.0.0.1', () => console.log('Knightmare at http://127.0.0.1:' + port))
