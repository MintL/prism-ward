import { execFile } from 'node:child_process'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const storage = fileURLToPath(new URL('./storage.py', import.meta.url))

function archive(args, input) {
  return new Promise((accept, reject) => {
    const child = execFile('python3', [storage, ...args], (error, stdout) => {
      if (error) reject(error)
      else accept(stdout.trim())
    })
    child.stdin.on('error', reject)
    child.stdin.end(input)
  })
}

export function grillmeSession(pageFile) {
  return {
    name: 'grillme-session',
    async configureServer(server) {
      const file = resolve(server.config.root, pageFile)
      server.config.logger.info('Grillme database: ' + await archive(['init']))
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
          try {
            await archive(['save', file], Buffer.concat(chunks))
          } catch (error) {
            if (error.code !== 2) throw error
            res.writeHead(400).end()
            return
          }
          res.writeHead(204).end()
        } catch (error) { next(error) }
      })
    }
  }
}
