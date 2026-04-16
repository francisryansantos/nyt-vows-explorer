import { useState, useEffect, useRef, useCallback } from 'react'

const SPAWN_INTERVAL   = 1100   // ms between new spawns
const FADE_IN          = 2000   // ms ease-in
const HOLD             = 7000   // ms at full opacity
const FADE_OUT         = 2000   // ms ease-out
const TOTAL            = FADE_IN + HOLD + FADE_OUT
const INITIAL_BURST    = 8      // headlines spawned at load
const BURST_STAGGER    = 380    // ms between initial burst items
const Y_GAP            = 72     // px minimum between headlines
const MAROON_SHADES    = ['#800020', '#9B1A2A', '#6B0015', '#A52525', '#7B1020']

function shuffle(arr) {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

export default function HeadlineWall({ articles }) {
  const [items, setItems]     = useState([])
  const nextId                = useRef(0)
  const queue                 = useRef([])
  const qIdx                  = useRef(0)
  const slots                 = useRef([])   // { y, freeAt }
  const initialized           = useRef(false)

  useEffect(() => {
    if (articles.length === 0) return
    queue.current = shuffle(articles.map(a => ({ text: a.headline, url: a.web_url })))
  }, [articles])

  const pickY = useCallback(() => {
    const now = Date.now()
    slots.current = slots.current.filter(s => s.freeAt > now)
    const occupied = slots.current.map(s => s.y)
    const vh = window.innerHeight

    for (let attempt = 0; attempt < 30; attempt++) {
      const y = 44 + Math.random() * (vh - 100)
      if (!occupied.some(oy => Math.abs(oy - y) < Y_GAP)) {
        slots.current.push({ y, freeAt: now + TOTAL })
        return y
      }
    }
    // fallback: least-conflicted
    const y = 44 + Math.random() * (vh - 100)
    slots.current.push({ y, freeAt: now + FADE_IN + HOLD })
    return y
  }, [])

  const spawnOne = useCallback(() => {
    if (queue.current.length === 0) return
    const entry    = queue.current[qIdx.current % queue.current.length]
    qIdx.current++

    const vw       = window.innerWidth
    const fontSize = Math.round(18 + Math.random() * 18)           // 18–36px
    // opacity scales with size: small = ghostly, large = more present
    const maxOpacity = 0.18 + ((fontSize - 18) / 18) * 0.32       // 0.18–0.50
    const y        = pickY()
    // left-biased: power curve skews toward left side
    const x        = Math.pow(Math.random(), 1.7) * (vw * 0.58)
    const color    = MAROON_SHADES[Math.floor(Math.random() * MAROON_SHADES.length)]

    setItems(prev => [...prev, {
      id:         nextId.current++,
      text:       entry.text,
      url:        entry.url,
      x,
      y,
      fontSize,
      fontWeight: Math.random() < 0.5 ? 400 : 600,
      italic:     Math.random() < 0.18,
      maxOpacity,
      color,
    }])
  }, [pickY])

  const removeItem = useCallback((id) => {
    setItems(prev => prev.filter(item => item.id !== id))
  }, [])

  // initial burst
  useEffect(() => {
    if (articles.length === 0 || initialized.current) return
    initialized.current = true
    for (let i = 0; i < INITIAL_BURST; i++) {
      setTimeout(spawnOne, i * BURST_STAGGER)
    }
  }, [articles, spawnOne])

  // continuous stream
  useEffect(() => {
    if (articles.length === 0) return
    const timer = setInterval(spawnOne, SPAWN_INTERVAL)
    return () => clearInterval(timer)
  }, [articles, spawnOne])

  return (
    <section style={{
      position:   'relative',
      width:      '100%',
      height:     '100vh',
      overflow:   'hidden',
      background: '#FAF8F5',
    }}>
      {items.map(item => (
        <HeadlineItem
          key={item.id}
          item={item}
          onRemove={() => removeItem(item.id)}
        />
      ))}
      <ScrollArrow />
    </section>
  )
}

function HeadlineItem({ item, onRemove }) {
  const [opacity,    setOpacity]    = useState(0)
  const [transition, setTransition] = useState('none')

  useEffect(() => {
    // Double rAF ensures the initial opacity:0 is painted before we transition
    const r1 = requestAnimationFrame(() => {
      const r2 = requestAnimationFrame(() => {
        setTransition(`opacity ${FADE_IN}ms ease-in`)
        setOpacity(item.maxOpacity)
      })
      return () => cancelAnimationFrame(r2)
    })

    const fadeOutTimer = setTimeout(() => {
      setTransition(`opacity ${FADE_OUT}ms ease-out`)
      setOpacity(0)
    }, FADE_IN + HOLD)

    const removeTimer = setTimeout(onRemove, TOTAL)

    return () => {
      cancelAnimationFrame(r1)
      clearTimeout(fadeOutTimer)
      clearTimeout(removeTimer)
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const style = {
    position:       'absolute',
    left:           item.x,
    top:            item.y,
    fontSize:       item.fontSize,
    fontWeight:     item.fontWeight,
    fontStyle:      item.italic ? 'italic' : 'normal',
    fontFamily:     "'Source Serif 4', Georgia, serif",
    color:          item.color,
    opacity,
    transition,
    maxWidth:       390,
    lineHeight:     1.35,
    userSelect:     'none',
    textDecoration: 'none',
  }

  if (item.url) {
    return (
      <a
        href={item.url}
        target="_blank"
        rel="noopener noreferrer"
        style={{ ...style, cursor: 'pointer' }}
      >
        {item.text}
      </a>
    )
  }

  return (
    <div style={{ ...style, pointerEvents: 'none' }}>
      {item.text}
    </div>
  )
}

function ScrollArrow() {
  return (
    <a
      href="#generator"
      aria-label="Scroll to generator"
      style={{
        position:   'absolute',
        bottom:     28,
        left:       '50%',
        display:    'block',
        lineHeight: 0,
        animation:  'bounce 2.4s ease-in-out infinite',
      }}
    >
      <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
        <path
          d="M10 4v12M4 10l6 6 6-6"
          stroke="#800020"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </a>
  )
}
