import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')

  return {
    plugins: [
      react(),
      {
        name: 'api-dev',
        configureServer(server) {
          server.middlewares.use('/api/generate', async (req, res) => {
            if (req.method !== 'POST') {
              res.statusCode = 405
              res.end('Method not allowed')
              return
            }

            let body = ''
            req.on('data', chunk => { body += chunk })
            req.on('end', async () => {
              try {
                const { system, content } = JSON.parse(body)
                const apiKey = env.GROQ_API_KEY
                const resp = await fetch(
                  'https://api.groq.com/openai/v1/chat/completions',
                  {
                    method:  'POST',
                    headers: {
                      'Content-Type': 'application/json',
                      'Authorization': `Bearer ${apiKey}`,
                    },
                    body: JSON.stringify({
                      model: 'llama-3.3-70b-versatile',
                      messages: [
                        { role: 'system', content: system },
                        { role: 'user',   content },
                      ],
                      temperature: 0.85,
                      max_tokens:  250,
                    }),
                  }
                )
                const data = await resp.json()
                const text = data?.choices?.[0]?.message?.content || ''
                res.setHeader('Content-Type', 'application/json')
                res.end(JSON.stringify({ text }))
              } catch (err) {
                console.error('[api/generate]', err?.message)
                res.statusCode = 500
                res.setHeader('Content-Type', 'application/json')
                res.end(JSON.stringify({ error: 'Generation failed' }))
              }
            })
          })
        },
      },
    ],
  }
})
