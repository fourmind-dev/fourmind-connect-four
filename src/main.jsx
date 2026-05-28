import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Bot, Brain, History, Moon, RotateCcw, Sparkles, Sun, Trophy, Users } from 'lucide-react';
import './styles.css';

const ROWS = 6;
const COLS = 7;
const EMPTY = 0;
const PLAYER_1 = 1;
const PLAYER_2 = 2;
const STORAGE_KEY = 'fourmind_match_history_v1';

function createBoard() {
  return Array.from({ length: ROWS }, () => Array(COLS).fill(EMPTY));
}

function cloneBoard(board) {
  return board.map(row => [...row]);
}

function getAvailableRow(board, col) {
  for (let row = ROWS - 1; row >= 0; row--) {
    if (board[row][col] === EMPTY) return row;
  }
  return -1;
}

function validMoves(board) {
  const moves = [];
  for (let col = 0; col < COLS; col++) {
    if (getAvailableRow(board, col) !== -1) moves.push(col);
  }
  return moves;
}

function dropPiece(board, col, player) {
  const row = getAvailableRow(board, col);
  if (row === -1) return null;
  const next = cloneBoard(board);
  next[row][col] = player;
  return { board: next, row, col };
}

function checkWinner(board) {
  const directions = [
    { dr: 0, dc: 1, name: 'горизонтали' },
    { dr: 1, dc: 0, name: 'вертикали' },
    { dr: 1, dc: 1, name: 'диагонали' },
    { dr: 1, dc: -1, name: 'диагонали' },
  ];

  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      const player = board[row][col];
      if (player === EMPTY) continue;

      for (const dir of directions) {
        const cells = [];
        for (let i = 0; i < 4; i++) {
          const r = row + dir.dr * i;
          const c = col + dir.dc * i;
          if (r < 0 || r >= ROWS || c < 0 || c >= COLS || board[r][c] !== player) break;
          cells.push([r, c]);
        }
        if (cells.length === 4) {
          return { player, cells, direction: dir.name };
        }
      }
    }
  }

  if (validMoves(board).length === 0) {
    return { player: 0, cells: [], direction: 'ничья' };
  }

  return null;
}

function countWindowScore(window, aiPlayer, humanPlayer) {
  const ai = window.filter(x => x === aiPlayer).length;
  const human = window.filter(x => x === humanPlayer).length;
  const empty = window.filter(x => x === EMPTY).length;

  if (ai === 4) return 100000;
  if (ai === 3 && empty === 1) return 120;
  if (ai === 2 && empty === 2) return 20;
  if (human === 3 && empty === 1) return -160;
  if (human === 2 && empty === 2) return -25;
  return 0;
}

function evaluateBoard(board, aiPlayer = PLAYER_2, humanPlayer = PLAYER_1) {
  const winner = checkWinner(board);
  if (winner?.player === aiPlayer) return 1000000;
  if (winner?.player === humanPlayer) return -1000000;
  if (winner?.player === 0) return 0;

  let score = 0;

  // Center column is strategically valuable in Connect Four.
  const center = Math.floor(COLS / 2);
  let centerCount = 0;
  for (let r = 0; r < ROWS; r++) {
    if (board[r][center] === aiPlayer) centerCount++;
  }
  score += centerCount * 12;

  // Horizontal windows.
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c <= COLS - 4; c++) {
      score += countWindowScore([board[r][c], board[r][c + 1], board[r][c + 2], board[r][c + 3]], aiPlayer, humanPlayer);
    }
  }

  // Vertical windows.
  for (let c = 0; c < COLS; c++) {
    for (let r = 0; r <= ROWS - 4; r++) {
      score += countWindowScore([board[r][c], board[r + 1][c], board[r + 2][c], board[r + 3][c]], aiPlayer, humanPlayer);
    }
  }

  // Diagonal down-right.
  for (let r = 0; r <= ROWS - 4; r++) {
    for (let c = 0; c <= COLS - 4; c++) {
      score += countWindowScore([board[r][c], board[r + 1][c + 1], board[r + 2][c + 2], board[r + 3][c + 3]], aiPlayer, humanPlayer);
    }
  }

  // Diagonal up-right.
  for (let r = 3; r < ROWS; r++) {
    for (let c = 0; c <= COLS - 4; c++) {
      score += countWindowScore([board[r][c], board[r - 1][c + 1], board[r - 2][c + 2], board[r - 3][c + 3]], aiPlayer, humanPlayer);
    }
  }

  return score;
}

function findImmediateMove(board, player) {
  for (const col of validMoves(board)) {
    const result = dropPiece(board, col, player);
    const winner = checkWinner(result.board);
    if (winner?.player === player) return col;
  }
  return null;
}

function minimax(board, depth, alpha, beta, maximizing, aiPlayer = PLAYER_2, humanPlayer = PLAYER_1) {
  const winner = checkWinner(board);
  const moves = validMoves(board);

  if (depth === 0 || winner || moves.length === 0) {
    return { col: moves[0] ?? 0, score: evaluateBoard(board, aiPlayer, humanPlayer) };
  }

  const orderedMoves = [...moves].sort((a, b) => Math.abs(3 - a) - Math.abs(3 - b));

  if (maximizing) {
    let best = { col: orderedMoves[0], score: -Infinity };
    for (const col of orderedMoves) {
      const result = dropPiece(board, col, aiPlayer);
      const value = minimax(result.board, depth - 1, alpha, beta, false, aiPlayer, humanPlayer).score;
      if (value > best.score) best = { col, score: value };
      alpha = Math.max(alpha, value);
      if (alpha >= beta) break;
    }
    return best;
  }

  let best = { col: orderedMoves[0], score: Infinity };
  for (const col of orderedMoves) {
    const result = dropPiece(board, col, humanPlayer);
    const value = minimax(result.board, depth - 1, alpha, beta, true, aiPlayer, humanPlayer).score;
    if (value < best.score) best = { col, score: value };
    beta = Math.min(beta, value);
    if (alpha >= beta) break;
  }
  return best;
}

function chooseAiMove(board, difficulty) {
  const moves = validMoves(board);
  if (moves.length === 0) return null;

  if (difficulty === 'easy') {
    return moves[Math.floor(Math.random() * moves.length)];
  }

  const winningMove = findImmediateMove(board, PLAYER_2);
  if (winningMove !== null) return winningMove;

  const blockingMove = findImmediateMove(board, PLAYER_1);
  if (blockingMove !== null) return blockingMove;

  if (difficulty === 'medium') {
    const centerPreference = [3, 2, 4, 1, 5, 0, 6].filter(col => moves.includes(col));
    return centerPreference[0] ?? moves[0];
  }

  return minimax(board, 4, -Infinity, Infinity, true).col;
}

function getHint(board, currentPlayer, mode, difficulty) {
  if (mode === 'ai' && currentPlayer === PLAYER_2) return null;

  const win = findImmediateMove(board, currentPlayer);
  if (win !== null) {
    return { col: win, text: `Лучший ход: колонка ${win + 1}. Этот ход сразу выигрывает партию.` };
  }

  const opponent = currentPlayer === PLAYER_1 ? PLAYER_2 : PLAYER_1;
  const block = findImmediateMove(board, opponent);
  if (block !== null) {
    return { col: block, text: `Лучший ход: колонка ${block + 1}. Нужно заблокировать победу соперника.` };
  }

  const best = difficulty === 'hard'
    ? minimax(board, 3, -Infinity, Infinity, currentPlayer === PLAYER_2, currentPlayer, opponent).col
    : chooseAiMove(board, 'medium');

  return { col: best, text: `Подсказка: колонка ${best + 1}. Она ближе к центру и помогает строить сильные комбинации.` };
}

function loadHistory() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) ?? [];
  } catch {
    return [];
  }
}

function saveHistory(items) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
}

function formatDuration(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

function buildCoachText({ winner, mode, movesCount, direction, lastMove }) {
  if (winner === 0) {
    return 'Партия закончилась ничьей. Оба игрока хорошо блокировали угрозы, но никто не смог собрать четыре фишки подряд.';
  }

  if (mode === 'ai') {
    if (winner === PLAYER_1) {
      return `Вы победили по ${direction}. Хорошая стратегия: вы создали угрозу и заставили AI не успеть заблокировать линию.`;
    }
    return `AI победил по ${direction}. Главная ошибка — не была заблокирована линия перед финальным ходом в колонке ${lastMove + 1}.`;
  }

  return `Игрок ${winner} победил по ${direction}. Победная линия появилась после ${movesCount}-го хода.`;
}

function App() {
  const [board, setBoard] = useState(createBoard);
  const [currentPlayer, setCurrentPlayer] = useState(PLAYER_1);
  const [mode, setMode] = useState('ai');
  const [difficulty, setDifficulty] = useState('hard');
  const [winner, setWinner] = useState(null);
  const [winningCells, setWinningCells] = useState([]);
  const [movesCount, setMovesCount] = useState(0);
  const [history, setHistory] = useState(loadHistory);
  const [hint, setHint] = useState(null);
  const [coach, setCoach] = useState('');
  const [theme, setTheme] = useState(localStorage.getItem('fourmind_theme') || 'dark');
  const [startedAt, setStartedAt] = useState(Date.now());
  const [lastMove, setLastMove] = useState(null);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem('fourmind_theme', theme);
  }, [theme]);

  useEffect(() => {
    if (mode === 'ai' && currentPlayer === PLAYER_2 && !winner) {
      const timer = setTimeout(() => {
        const col = chooseAiMove(board, difficulty);
        if (col !== null) makeMove(col, true);
      }, 450);
      return () => clearTimeout(timer);
    }
  }, [board, currentPlayer, mode, difficulty, winner]);

  const stats = useMemo(() => {
    const total = history.length;
    const wins = history.filter(x => x.winner === 'You' || x.winner === 'Player 1').length;
    const losses = history.filter(x => x.winner === 'AI' || x.winner === 'Player 2').length;
    const draws = history.filter(x => x.winner === 'Draw').length;
    const winRate = total ? Math.round((wins / total) * 100) : 0;
    return { total, wins, losses, draws, winRate };
  }, [history]);

  function makeMove(col, isAi = false) {
    if (winner) return;
    if (mode === 'ai' && currentPlayer === PLAYER_2 && !isAi) return;

    const result = dropPiece(board, col, currentPlayer);
    if (!result) return;

    const nextMoves = movesCount + 1;
    const gameResult = checkWinner(result.board);
    setBoard(result.board);
    setMovesCount(nextMoves);
    setHint(null);
    setLastMove(col);

    if (gameResult) {
      setWinner(gameResult.player);
      setWinningCells(gameResult.cells);

      const duration = Math.round((Date.now() - startedAt) / 1000);
      const winnerName = gameResult.player === 0
        ? 'Draw'
        : mode === 'ai'
          ? gameResult.player === PLAYER_1 ? 'You' : 'AI'
          : `Player ${gameResult.player}`;

      const newItem = {
        id: crypto.randomUUID(),
        date: new Date().toLocaleString(),
        mode: mode === 'ai' ? `vs AI (${difficulty})` : 'Player vs Player',
        winner: winnerName,
        moves: nextMoves,
        duration,
      };
      const nextHistory = [newItem, ...history].slice(0, 20);
      setHistory(nextHistory);
      saveHistory(nextHistory);
      setCoach(buildCoachText({ winner: gameResult.player, mode, movesCount: nextMoves, direction: gameResult.direction, lastMove: col }));
      return;
    }

    setCurrentPlayer(currentPlayer === PLAYER_1 ? PLAYER_2 : PLAYER_1);
  }

  function resetGame() {
    setBoard(createBoard());
    setCurrentPlayer(PLAYER_1);
    setWinner(null);
    setWinningCells([]);
    setMovesCount(0);
    setHint(null);
    setCoach('');
    setStartedAt(Date.now());
    setLastMove(null);
  }

  function clearHistory() {
    setHistory([]);
    saveHistory([]);
  }

  function requestHint() {
    if (winner) return;
    setHint(getHint(board, currentPlayer, mode, difficulty));
  }

  function isWinningCell(row, col) {
    return winningCells.some(([r, c]) => r === row && c === col);
  }

  return (
    <div className="app">
      <header className="hero">
        <div>
          <p className="eyebrow"><Sparkles size={16} /> inFactorial Incubator — 2 round project</p>
          <h1>FourMind</h1>
          <p className="subtitle">Современная Connect Four платформа с AI-соперником, подсказками, статистикой и анализом партии.</p>
        </div>
        <button className="iconButton" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} aria-label="Toggle theme">
          {theme === 'dark' ? <Sun /> : <Moon />}
        </button>
      </header>

      <main className="layout">
        <section className="card gameCard">
          <div className="topBar">
            <div>
              <h2>Game Board</h2>
              <p>{winner === null ? `Сейчас ходит: ${mode === 'ai' && currentPlayer === PLAYER_2 ? 'AI' : `Player ${currentPlayer}`}` : winner === 0 ? 'Ничья!' : `Победитель: ${mode === 'ai' ? (winner === PLAYER_1 ? 'Вы' : 'AI') : `Player ${winner}`}`}</p>
            </div>
            <div className="statusPill">Ходов: {movesCount}</div>
          </div>

          <div className="columnButtons">
            {Array.from({ length: COLS }, (_, col) => (
              <button
                key={col}
                className={`dropButton ${hint?.col === col ? 'hintColumn' : ''}`}
                onClick={() => makeMove(col)}
                disabled={winner !== null || getAvailableRow(board, col) === -1 || (mode === 'ai' && currentPlayer === PLAYER_2)}
              >
                ↓
              </button>
            ))}
          </div>

          <div className="board">
            {board.map((row, r) => row.map((cell, c) => (
              <div key={`${r}-${c}`} className={`cell ${isWinningCell(r, c) ? 'winning' : ''}`}>
                <div className={`disc ${cell === PLAYER_1 ? 'red' : cell === PLAYER_2 ? 'yellow' : ''}`} />
              </div>
            )))}
          </div>

          {hint && <div className="hintBox"><Brain size={18} /> {hint.text}</div>}
          {coach && <div className="coachBox"><Bot size={18} /> <strong>AI Coach:</strong> {coach}</div>}
        </section>

        <aside className="sidePanel">
          <section className="card controls">
            <h2>Настройки</h2>
            <label>Режим игры</label>
            <div className="segmented">
              <button className={mode === 'ai' ? 'active' : ''} onClick={() => { setMode('ai'); resetGame(); }}><Bot size={16} /> vs AI</button>
              <button className={mode === 'pvp' ? 'active' : ''} onClick={() => { setMode('pvp'); resetGame(); }}><Users size={16} /> PvP</button>
            </div>

            <label>Сложность AI</label>
            <select value={difficulty} onChange={(e) => { setDifficulty(e.target.value); resetGame(); }} disabled={mode !== 'ai'}>
              <option value="easy">Easy — случайные ходы</option>
              <option value="medium">Medium — блокирует угрозы</option>
              <option value="hard">Hard — minimax strategy</option>
            </select>

            <button className="primary" onClick={requestHint}><Brain size={18} /> Подсказать ход</button>
            <button className="secondary" onClick={resetGame}><RotateCcw size={18} /> Новая игра</button>
          </section>

          <section className="card stats">
            <h2><Trophy size={20} /> Статистика</h2>
            <div className="statsGrid">
              <div><strong>{stats.total}</strong><span>Games</span></div>
              <div><strong>{stats.wins}</strong><span>Wins</span></div>
              <div><strong>{stats.losses}</strong><span>Losses</span></div>
              <div><strong>{stats.winRate}%</strong><span>Win rate</span></div>
            </div>
          </section>

          <section className="card history">
            <div className="historyHeader">
              <h2><History size={20} /> История</h2>
              <button onClick={clearHistory}>Clear</button>
            </div>
            {history.length === 0 ? <p className="muted">Пока нет сыгранных партий.</p> : (
              <div className="historyList">
                {history.map(item => (
                  <div className="historyItem" key={item.id}>
                    <strong>{item.winner}</strong>
                    <span>{item.mode} • {item.moves} ходов • {formatDuration(item.duration)}</span>
                    <small>{item.date}</small>
                  </div>
                ))}
              </div>
            )}
          </section>
        </aside>
      </main>

      <section className="card about">
        <h2>Почему это не просто копия Connect Four?</h2>
        <p>FourMind добавляет продуктовые функции: AI-соперника, подсказку лучшего хода, историю матчей, статистику и AI Coach после партии. Приложение помогает не только играть, но и тренировать стратегическое мышление.</p>
      </section>
    </div>
  );
}

createRoot(document.getElementById('root')).render(<App />);
