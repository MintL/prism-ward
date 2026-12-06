import { createHash, randomUUID } from 'node:crypto'
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

export function grillmeSession(pageFile) {
  return {
    name: 'grillme-session',
    configureServer(server) {
      const file = resolve(server.config.root, pageFile)
      const id = createHash('sha256').update(file).digest('hex').slice(0, 16)
      const directory = join(tmpdir(), 'grillme', id)
      const answers = join(directory, 'answers.txt')
      server.config.logger.info('Grillme shared answers: ' + answers)
      server.middlewares.use(async (req, res, next) => {
        const path = req.url?.split('?')[0]
        if (path === '/grillme') {
          res.writeHead(302, { Location: '/grillme/' }).end()
          return
        }
        if (path !== '/grillme/' && path !== '/grillme/answers') return next()
        try {
          if (path === '/grillme/' && req.method === 'GET') {
            const html = await readFile(file, 'utf8')
            res.writeHead(200, {
              'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store',
              'X-Frame-Options': 'DENY'
            }).end(html.replace('<button id="save">', '<button id="share">Share answers with Codex</button> <button id="save">'))
            return
          }
          if (path !== '/grillme/answers' || req.method !== 'POST') {
            res.writeHead(405).end()
            return
          }
          if (![ 'http://' + req.headers.host, 'https://' + req.headers.host ].includes(req.headers.origin)
              || req.headers['content-type'] !== 'application/json') {
            res.writeHead(403).end()
            return
          }
          const chunks = []
          let size = 0
          for await (const chunk of req) {
            size += chunk.length
            if (size > 1024 * 1024) {
              res.writeHead(413).end()
              return
            }
            chunks.push(chunk)
          }
          let brief
          try { brief = JSON.parse(Buffer.concat(chunks).toString()).brief } catch {}
          if (typeof brief !== 'string' || !brief.trim()) {
            res.writeHead(400).end()
            return
          }
          await mkdir(directory, { recursive: true, mode: 0o700 })
          const staging = join(directory, randomUUID())
          await writeFile(staging, brief + '\n', { mode: 0o600 })
          await rename(staging, answers)
          res.writeHead(204).end()
        } catch (error) { next(error) }
      })
    }
  }
}
