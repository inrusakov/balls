import worker from './online/server.js'
export default {
  plugins: [
    {
      name: 'local-lobby',
      async configureServer(server) {
        const { DB } = await import('./online/local.js')
        server.middlewares.use('/api/room', async (req, res) => {
          const body = []
          for await (const part of req) body.push(part)
          const response = await worker.fetch(
            new Request('http://localhost/api/room', {
              method: req.method,
              headers: req.headers,
              body: req.method === 'POST' ? Buffer.concat(body) : undefined,
            }),
            { DB },
          )
          res.writeHead(response.status, Object.fromEntries(response.headers))
          res.end(await response.text())
        })
      },
    },
  ],
}
