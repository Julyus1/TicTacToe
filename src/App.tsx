import { useEffect, useState } from 'react'
import { RotateCcw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import './App.css'

type Player = 'X' | 'O'
type Theme = 'light' | 'dark'
type Scores = { X: number; O: number; draws: number }

const emptyScores: Scores = { X: 0, O: 0, draws: 0 }
const emptyMoveOrder: Record<Player, number[]> = { X: [], O: [] }
const winningLines = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6],
]

function readStorage<T>(key: string, fallback: T): T {
  try {
    const stored = localStorage.getItem(key)
    return stored ? { ...fallback, ...JSON.parse(stored) } : fallback
  } catch {
    return fallback
  }
}

function App() {
  const [theme, setTheme] = useState<Theme>(() => readStorage<{ theme: Theme }>('tic-tac-toe-theme', { theme: 'light' }).theme)
  const [scores, setScores] = useState<Scores>(() => readStorage('tic-tac-toe-scores', emptyScores))
  const [board, setBoard] = useState<(Player | null)[]>(Array(9).fill(null))
  const [moveOrder, setMoveOrder] = useState<Record<Player, number[]>>(emptyMoveOrder)
  const [turn, setTurn] = useState<Player>('X')
  const [round, setRound] = useState(1)
  const [winner, setWinner] = useState<Player | 'draw' | null>(null)
  const [winningCells, setWinningCells] = useState<number[]>([])

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    document.documentElement.classList.toggle('dark', theme === 'dark')
    localStorage.setItem('tic-tac-toe-theme', JSON.stringify({ theme }))
  }, [theme])

  useEffect(() => {
    localStorage.setItem('tic-tac-toe-scores', JSON.stringify(scores))
  }, [scores])

  useEffect(() => {
    if (!winner) return

    const timeout = window.setTimeout(() => {
      setBoard(Array(9).fill(null))
      setMoveOrder(emptyMoveOrder)
      setTurn('X')
      setWinner(null)
      setWinningCells([])
      setRound((current) => current + 1)
    }, 2000)

    return () => window.clearTimeout(timeout)
  }, [winner])

  function play(index: number) {
    if (board[index] || winner) return

    const nextBoard = [...board]
    const nextMoveOrder = { X: [...moveOrder.X], O: [...moveOrder.O] }

    if (nextMoveOrder[turn].length === 3) {
      const oldestIndex = nextMoveOrder[turn].shift()!
      nextBoard[oldestIndex] = null
    }

    nextBoard[index] = turn
    nextMoveOrder[turn].push(index)
    setBoard(nextBoard)
    setMoveOrder(nextMoveOrder)

    const line = winningLines.find((candidate) => candidate.every((cell) => nextBoard[cell] === turn))
    if (line) {
      setWinner(turn)
      setWinningCells(line)
      setScores((current) => ({ ...current, [turn]: current[turn] + 1 }))
    } else if (nextBoard.every(Boolean)) {
      setWinner('draw')
      setScores((current) => ({ ...current, draws: current.draws + 1 }))
    } else {
      setTurn(turn === 'X' ? 'O' : 'X')
    }
  }

  function restartGame() {
    setBoard(Array(9).fill(null))
    setMoveOrder(emptyMoveOrder)
    setTurn('X')
    setWinner(null)
    setWinningCells([])
    setScores(emptyScores)
    setRound(1)
  }

  const headline = winner === 'draw' ? 'It’s a draw.' : winner ? `${winner} takes it.` : `Your move.`
  const subtitle = winner === 'draw'
    ? 'A good match. Ready for another?'
    : winner
      ? `Player ${winner === 'X' ? '1' : '2'} wins this round.`
      : `Player ${turn === 'X' ? '1' : '2'}, take the next square.`
  const expiringIndex = !winner && moveOrder[turn].length === 3 ? moveOrder[turn][0] : -1

  return (
    <main className="page-shell">
      <section className="game-panel" aria-label="Tic tac toe game">
        <header className="topbar">
          <a className="brand" href="#game" aria-label="Tic tac toe home">
            <span>tic tac toe</span>
            <small>A GAME FOR TWO</small>
          </a>
          <div className="theme-switch" role="group" aria-label="Color theme">
            {(['light', 'dark'] as const).map((option) => (
              <button
                key={option}
                type="button"
                className={`theme-option ${theme === option ? 'selected' : ''}`}
                aria-pressed={theme === option}
                onClick={() => setTheme(option)}
              >
                {option === 'light' ? 'Light' : 'Dark'}
              </button>
            ))}
          </div>
        </header>

        <section className="play-area" id="game">
          <div className="game-intro">
            <p className="eyebrow">ROUND {String(round).padStart(2, '0')} <span>/</span> LOCAL MULTIPLAYER</p>
            <h1 aria-live="polite">{headline}</h1>
            <p className="turn-copy">{subtitle}</p>
          </div>

          <div className="score-row" aria-label="Scoreboard">
            <div className={`score-tile player-score ${turn === 'X' && !winner ? 'active' : ''}`}>
              <span className="score-label">PLAYER 1 / X</span>
              <strong>{String(scores.X).padStart(2, '0')}</strong>
              {turn === 'X' && !winner && <span className="turn-tag">YOUR TURN</span>}
            </div>
            <div className="draw-score">
              <span className="score-label">DRAWS</span>
              <strong>{String(scores.draws).padStart(2, '0')}</strong>
            </div>
            <div className={`score-tile player-score ${turn === 'O' && !winner ? 'active' : ''}`}>
              <span className="score-label">PLAYER 2 / O</span>
              <strong>{String(scores.O).padStart(2, '0')}</strong>
              {turn === 'O' && !winner && <span className="turn-tag">YOUR TURN</span>}
            </div>
          </div>

          <div className="board" role="grid" aria-label="Tic tac toe board">
            {board.map((cell, index) => (
              <button
                className={`square ${expiringIndex === index ? 'fading-mark' : ''} ${winningCells.includes(index) ? 'winning-square' : ''}`}
                key={index}
                type="button"
                role="gridcell"
                aria-label={`Row ${Math.floor(index / 3) + 1}, column ${(index % 3) + 1}${cell ? `, ${cell}${expiringIndex === index ? `, will disappear on the next ${turn} move` : ''}` : ', empty'}`}
                aria-disabled={Boolean(cell || winner)}
                onClick={() => play(index)}
              >
                {cell}
              </button>
            ))}
          </div>

          <Button className="restart-button" type="button" onClick={restartGame}>
            <RotateCcw size={15} strokeWidth={1.8} aria-hidden="true" />
            Restart game
          </Button>
        </section>

        <footer className="footer-bar">
          <span>OFFLINE. FACE TO FACE.</span>
          <span>Less scrolling. More playing.</span>
        </footer>
      </section>
    </main>
  )
}

export default App
