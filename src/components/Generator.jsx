import { useState, useMemo, useCallback } from 'react'

function shuffle(arr) {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

export default function Generator({ articles }) {
  const [input,   setInput]   = useState('')
  const [loading, setLoading] = useState(false)
  const [result,  setResult]  = useState(null)
  const [error,   setError]   = useState(null)

  const examples = useMemo(() => {
    const withBoth = articles.filter(a => a.headline && a.abstract && a.abstract.length > 55)
    return shuffle(withBoth).slice(0, 38)
  }, [articles])

  const systemPrompt = useMemo(() => {
    if (examples.length === 0) return ''
    const exStr = examples
      .map(e => `HEADLINE: ${e.headline}\nABSTRACT: ${e.abstract}`)
      .join('\n\n')
    return `You write headlines and short abstracts in the style of The New York Times Vows and Mini Vows wedding columns — witty, warm, specific, and elegantly written.

Here are real examples from the column:

${exStr}

When given a description of a couple, write exactly one headline and one single-sentence abstract in the same style. The headline should be clever and specific — a play on words, a telling detail, never generic. The abstract should read like the opening of a Vows column: romantic but grounded, rich with specific detail, elegant prose. Keep the abstract to one sentence of no more than 75 words.

Respond in exactly this format with no other text:
HEADLINE: [your headline here]
ABSTRACT: [your abstract here]`
  }, [examples])

  const handleSubmit = useCallback(async () => {
    if (!input.trim() || loading) return
    setLoading(true)
    setError(null)
    setResult(null)

    try {
      const res = await fetch('/api/generate', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ system: systemPrompt, content: input.trim() }),
      })

      if (!res.ok) throw new Error('Request failed')
      const data = await res.json()
      const text = data.text || ''

      const headlineMatch = text.match(/HEADLINE:\s*(.+)/i)
      const abstractMatch = text.match(/ABSTRACT:\s*([\s\S]+)/i)
      if (!headlineMatch || !abstractMatch) throw new Error('Could not parse response')

      setResult({
        headline: headlineMatch[1].trim(),
        abstract: abstractMatch[1].trim(),
      })
    } catch {
      setError('Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }, [input, loading, systemPrompt])

  const handleKey = (e) => {
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) handleSubmit()
  }

  const disabled = loading || !input.trim()

  return (
    <section
      id="generator"
      style={{
        minHeight:      '100vh',
        display:        'flex',
        flexDirection:  'column',
        alignItems:     'center',
        justifyContent: 'center',
        padding:        '80px 24px',
        background:     '#FAF8F5',
        borderTop:      '0.5px solid rgba(0,0,0,0.07)',
      }}
    >
      <div style={{ width: '100%', maxWidth: 540 }}>

        <p style={{
          fontFamily:   "'Source Serif 4', Georgia, serif",
          fontStyle:    'italic',
          fontWeight:   300,
          fontSize:     18,
          color:        '#800020',
          marginBottom: 36,
          lineHeight:   1.4,
        }}>
          Every love story deserves a headline.
        </p>

        <textarea
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={handleKey}
          placeholder="Describe any couple — their jobs, how they met, a quirky detail..."
          rows={4}
          style={{
            width:        '100%',
            fontFamily:   "'Source Serif 4', Georgia, serif",
            fontWeight:   300,
            fontSize:     15,
            color:        '#1a1a1a',
            background:   '#ffffff',
            border:       '0.5px solid rgba(0,0,0,0.15)',
            borderRadius: 12,
            padding:      '16px 18px',
            resize:       'none',
            lineHeight:   1.65,
            transition:   'border-color 0.15s, box-shadow 0.15s',
          }}
        />

        <p style={{
          fontFamily:   "'DM Sans', system-ui, sans-serif",
          fontSize:     12,
          color:        '#aaa',
          marginTop:    8,
          marginBottom: 22,
        }}>
          Try: "a jazz musician and a librarian who met on the 1 train"
        </p>

        <button
          onClick={handleSubmit}
          disabled={disabled}
          style={{
            fontFamily:    "'Source Serif 4', Georgia, serif",
            fontWeight:    400,
            fontStyle:     'italic',
            fontSize:      15,
            letterSpacing: '0.01em',
            color:         disabled ? '#aaa' : '#FAF8F5',
            background:    disabled ? 'rgba(0,0,0,0.05)' : '#6B0015',
            border:        'none',
            borderRadius:  8,
            padding:       '11px 26px',
            cursor:        disabled ? 'not-allowed' : 'pointer',
            transition:    'background 0.15s, color 0.15s',
          }}
        >
          {loading ? 'Writing\u2026' : 'Write my headline'}
        </button>

        {error && (
          <p style={{
            fontFamily: "'DM Sans', system-ui, sans-serif",
            fontSize:   13,
            color:      '#b44',
            marginTop:  16,
          }}>
            {error}
          </p>
        )}

        {result && <ResultCard result={result} />}
      </div>
    </section>
  )
}

function ResultCard({ result }) {
  return (
    <div style={{
      marginTop:    32,
      background:   '#ffffff',
      border:       '0.5px solid rgba(0,0,0,0.11)',
      borderRadius: 12,
      padding:      '28px 28px 22px',
    }}>
      <p style={{
        fontFamily:    "'DM Sans', system-ui, sans-serif",
        fontSize:      10,
        fontWeight:    500,
        letterSpacing: '0.1em',
        color:         '#bbb',
        textTransform: 'uppercase',
        marginBottom:  14,
      }}>
        Your headline
      </p>

      <p style={{
        fontFamily:   "'Playfair Display', Georgia, serif",
        fontSize:     22,
        fontWeight:   600,
        lineHeight:   1.3,
        color:        '#111',
        marginBottom: 18,
      }}>
        {result.headline}
      </p>

      <div style={{ height: '0.5px', background: 'rgba(0,0,0,0.09)', marginBottom: 18 }} />

      <p style={{
        fontFamily:   "'Source Serif 4', Georgia, serif",
        fontWeight:   300,
        fontSize:     14,
        lineHeight:   1.75,
        color:        '#555',
        marginBottom: 20,
      }}>
        {result.abstract}
      </p>

      <p style={{
        fontFamily:    "'DM Sans', system-ui, sans-serif",
        fontSize:      11,
        color:         '#ccc',
        letterSpacing: '0.02em',
      }}>
        In the style of{' '}
        <a
          href="https://www.nytimes.com/column/vows"
          target="_blank"
          rel="noopener noreferrer"
          style={{ color: '#bbb', textDecoration: 'underline' }}
        >
          NYT Vows
        </a>
        {' '}· Based on 1,800+ real headlines
      </p>
    </div>
  )
}
