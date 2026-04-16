/**
 * Word-level trigram Markov chain for headline generation.
 * Falls back to bigrams when no trigram match exists.
 */
export class MarkovChain {
  constructor(headlines) {
    this.bigrams  = new Map()  // "word"       → [nextWord, ...]
    this.trigrams = new Map()  // "w1\0w2"     → [nextWord, ...]
    this.starts   = []         // words that open real headlines
    this._build(headlines)
  }

  _build(headlines) {
    for (const h of headlines) {
      const words = h.trim().split(/\s+/).filter(Boolean)
      if (words.length < 2) continue

      this.starts.push(words[0])

      for (let i = 0; i < words.length - 1; i++) {
        const k = words[i].toLowerCase()
        if (!this.bigrams.has(k)) this.bigrams.set(k, [])
        this.bigrams.get(k).push(words[i + 1])
      }

      for (let i = 0; i < words.length - 2; i++) {
        const k = `${words[i].toLowerCase()}\0${words[i + 1].toLowerCase()}`
        if (!this.trigrams.has(k)) this.trigrams.set(k, [])
        this.trigrams.get(k).push(words[i + 2])
      }
    }
  }

  _pick(arr) {
    return arr[Math.floor(Math.random() * arr.length)]
  }

  generate({ minLen = 4, maxLen = 11, seed = null } = {}) {
    // Pick a start word, optionally biased toward the seed keyword
    let start
    if (seed) {
      const sl = seed.toLowerCase()
      const matches = this.starts.filter(w => w.toLowerCase().includes(sl))
      start = matches.length > 0 ? this._pick(matches) : this._pick(this.starts)
    } else {
      start = this._pick(this.starts)
    }

    const words = [start]

    for (let i = 0; i < maxLen - 1; i++) {
      const last       = words[words.length - 1]
      const secondLast = words.length >= 2 ? words[words.length - 2] : null
      let next = null

      // Try trigram first
      if (secondLast) {
        const opts = this.trigrams.get(`${secondLast.toLowerCase()}\0${last.toLowerCase()}`)
        if (opts?.length) next = this._pick(opts)
      }
      // Fall back to bigram
      if (!next) {
        const opts = this.bigrams.get(last.toLowerCase())
        if (opts?.length) next = this._pick(opts)
      }
      if (!next) break

      words.push(next)
      // Natural stop: punctuation at end of a word, after min length
      if (words.length >= minLen && /[.!?''\u2019]$/.test(last)) break
    }

    return words.join(' ')
  }

  generateMany(count = 5, seed = null) {
    const seen    = new Set()
    const results = []
    let   tries   = 0

    while (results.length < count && tries < count * 20) {
      const h   = this.generate({ seed })
      const key = h.toLowerCase()
      if (!seen.has(key) && h.split(' ').length >= 3) {
        seen.add(key)
        results.push(h)
      }
      tries++
    }
    return results
  }
}
