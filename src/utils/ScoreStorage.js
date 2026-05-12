const HISTORY_KEY = 'scoreHistory'
const PSEUDO_KEY = 'lastPseudo'
const HIGH_SCORE_KEY = 'highScore'
const MAX_ENTRIES = 100
const MAX_PSEUDO_LENGTH = 12

export function loadScores() {
  try {
    const raw = localStorage.getItem(HISTORY_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch (error) {
    console.warn('ScoreStorage loadScores error:', error)
    return []
  }
}

export function saveScore(entry) {
  try {
    const scores = loadScores()
    const pseudo = sanitizePseudo(entry.pseudo)
    const score = Number(entry.score) || 0
    const result = entry.result === 'victory' ? 'victory' : 'defeat'

    scores.push({
      pseudo: pseudo,
      score: score,
      result: result,
      date: Date.now()
    })

    scores.sort((a, b) => b.score - a.score)

    if (scores.length > MAX_ENTRIES) {
      scores.length = MAX_ENTRIES
    }

    localStorage.setItem(HISTORY_KEY, JSON.stringify(scores))

    const currentBest = Number(localStorage.getItem(HIGH_SCORE_KEY)) || 0
    if (score > currentBest) {
      localStorage.setItem(HIGH_SCORE_KEY, score)
    }
  } catch (error) {
    console.warn('ScoreStorage saveScore error:', error)
  }
}

export function clearScores() {
  try {
    localStorage.removeItem(HISTORY_KEY)
  } catch (error) {
    console.warn('ScoreStorage clearScores error:', error)
  }
}

export function getLastPseudo() {
  return localStorage.getItem(PSEUDO_KEY) || ''
}

export function setLastPseudo(pseudo) {
  const sanitized = sanitizePseudo(pseudo)
  if (sanitized && sanitized !== 'Anonymous') {
    localStorage.setItem(PSEUDO_KEY, sanitized)
  }
}

export function sanitizePseudo(pseudo) {
  if (!pseudo || typeof pseudo !== 'string') return 'Anonymous'
  const trimmed = pseudo.trim().slice(0, MAX_PSEUDO_LENGTH)
  if (trimmed.length === 0) return 'Anonymous'
  return trimmed
}

export function getMaxPseudoLength() {
  return MAX_PSEUDO_LENGTH
}
