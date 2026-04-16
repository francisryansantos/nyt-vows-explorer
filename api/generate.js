module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' })
  }

  const { system, content } = req.body || {}
  if (!content) return res.status(400).json({ error: 'Missing content' })

  const apiKey = process.env.GROQ_API_KEY
  if (!apiKey) return res.status(500).json({ error: 'GROQ_API_KEY not set' })

  try {
    const resp = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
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
    })

    if (!resp.ok) {
      const err = await resp.text()
      console.error('[generate]', resp.status, err)
      return res.status(502).json({ error: 'Upstream error' })
    }

    const data = await resp.json()
    const text = data?.choices?.[0]?.message?.content || ''
    res.json({ text })
  } catch (err) {
    console.error('[generate]', err?.message)
    res.status(500).json({ error: 'Generation failed' })
  }
}
