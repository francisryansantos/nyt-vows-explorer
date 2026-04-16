import { useState, useEffect } from 'react'
import HeadlineWall from './components/HeadlineWall'
import Generator from './components/Generator'

export default function App() {
  const [articles, setArticles] = useState([])

  useEffect(() => {
    fetch('/data/headlines.json')
      .then(r => r.json())
      .then(setArticles)
      .catch(console.error)
  }, [])

  return (
    <div>
      <HeadlineWall articles={articles} />
      <Generator articles={articles} />
      <footer style={{
        textAlign:  'center',
        padding:    '28px 24px',
        fontFamily: "'DM Sans', system-ui, sans-serif",
        fontSize:   12,
        color:      '#aaa',
        borderTop:  '0.5px solid rgba(0,0,0,0.07)',
        background: '#FAF8F5',
      }}>
        Built by{' '}
        <a
          href="https://frsantos.com"
          target="_blank"
          rel="noopener noreferrer"
          style={{ color: '#800020', textDecoration: 'none' }}
        >
          Ryan Santos
        </a>
      </footer>
    </div>
  )
}
