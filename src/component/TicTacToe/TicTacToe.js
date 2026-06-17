import React, { useState, useEffect, useCallback } from 'react';
import './TicTacToe.css';

const WINNING_COMBINATIONS = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8], // rows
  [0, 3, 6], [1, 4, 7], [2, 5, 8], // columns
  [0, 4, 8], [2, 4, 6]             // diagonals
];

const checkWin = (squares) => {
  for (let i = 0; i < WINNING_COMBINATIONS.length; i++) {
    const [a, b, c] = WINNING_COMBINATIONS[i];
    if (squares[a] && squares[a] === squares[b] && squares[a] === squares[c]) {
      return { winner: squares[a], line: WINNING_COMBINATIONS[i] };
    }
  }
  if (squares.every(square => square !== null)) {
    return { winner: 'Tie', line: null };
  }
  return null;
};

// Minimax algorithm to find the optimal move for Player O
const minimax = (squares, depth, isMaximizing) => {
  const result = checkWin(squares);
  if (result) {
    if (result.winner === 'O') return 10 - depth;
    if (result.winner === 'X') return depth - 10;
    if (result.winner === 'Tie') return 0;
  }

  if (isMaximizing) {
    let bestScore = -Infinity;
    for (let i = 0; i < 9; i++) {
      if (squares[i] === null) {
        squares[i] = 'O';
        let score = minimax(squares, depth + 1, false);
        squares[i] = null;
        bestScore = Math.max(score, bestScore);
      }
    }
    return bestScore;
  } else {
    let bestScore = Infinity;
    for (let i = 0; i < 9; i++) {
      if (squares[i] === null) {
        squares[i] = 'X';
        let score = minimax(squares, depth + 1, true);
        squares[i] = null;
        bestScore = Math.min(score, bestScore);
      }
    }
    return bestScore;
  }
};

const getBestMove = (squares, difficulty) => {
  const emptyIndices = squares.map((s, idx) => s === null ? idx : null).filter(val => val !== null);
  
  if (emptyIndices.length === 0) return -1;

  // Easy mode: Completely random moves
  if (difficulty === 'easy') {
    return emptyIndices[Math.floor(Math.random() * emptyIndices.length)];
  }

  // Medium mode: 40% random, 60% minimax
  if (difficulty === 'medium') {
    if (Math.random() < 0.4) {
      return emptyIndices[Math.floor(Math.random() * emptyIndices.length)];
    }
  }

  // Hard mode (and remaining 60% of medium): Minimax logic
  let bestScore = -Infinity;
  let move = -1;
  for (let i = 0; i < 9; i++) {
    if (squares[i] === null) {
      squares[i] = 'O';
      let score = minimax(squares, 0, false);
      squares[i] = null;
      if (score > bestScore) {
        bestScore = score;
        move = i;
      }
    }
  }
  return move;
};

const TicTacToe = () => {
  const [board, setBoard] = useState(Array(9).fill(null));
  const [isXNext, setIsXNext] = useState(true);
  const [gameMode, setGameMode] = useState('ai'); // 'ai' or 'pvp'
  const [difficulty, setDifficulty] = useState('hard'); // 'easy', 'medium', 'hard'
  const [isAiThinking, setIsAiThinking] = useState(false);
  const [winnerInfo, setWinnerInfo] = useState(null); // { winner: 'X'|'O'|'Tie', line: [a,b,c] }
  
  // Scoreboard state with localStorage persistence
  const [scores, setScores] = useState(() => {
    const saved = localStorage.getItem('tictactoe_scores');
    return saved ? JSON.parse(saved) : { x: 0, o: 0, ties: 0 };
  });

  useEffect(() => {
    localStorage.setItem('tictactoe_scores', JSON.stringify(scores));
  }, [scores]);

  // Handle cell click
  const handleCellClick = useCallback((index) => {
    if (board[index] || winnerInfo || isAiThinking) return;

    // In PvAI mode, verify it's the human's turn (X)
    if (gameMode === 'ai' && !isXNext) return;

    const newBoard = [...board];
    newBoard[index] = isXNext ? 'X' : 'O';
    setBoard(newBoard);

    const winResult = checkWin(newBoard);
    if (winResult) {
      setWinnerInfo(winResult);
      updateScores(winResult.winner);
    } else {
      setIsXNext(!isXNext);
    }
  }, [board, isXNext, gameMode, winnerInfo, isAiThinking]);

  // Trigger AI move if it is O's turn in PvAI mode
  useEffect(() => {
    if (gameMode === 'ai' && !isXNext && !winnerInfo) {
      setIsAiThinking(true);
      const timer = setTimeout(() => {
        const aiMove = getBestMove(board, difficulty);
        if (aiMove !== -1) {
          const newBoard = [...board];
          newBoard[aiMove] = 'O';
          setBoard(newBoard);
          
          const winResult = checkWin(newBoard);
          if (winResult) {
            setWinnerInfo(winResult);
            updateScores(winResult.winner);
          } else {
            setIsXNext(true);
          }
        }
        setIsAiThinking(false);
      }, 600); // Sleek "thinking" delay

      return () => clearTimeout(timer);
    }
  }, [board, isXNext, gameMode, difficulty, winnerInfo]);

  // Update scoreboard
  const updateScores = (winner) => {
    setScores(prev => {
      if (winner === 'X') return { ...prev, x: prev.x + 1 };
      if (winner === 'O') return { ...prev, o: prev.o + 1 };
      return { ...prev, ties: prev.ties + 1 };
    });
  };

  // Reset current match
  const resetGame = () => {
    setBoard(Array(9).fill(null));
    setIsXNext(true);
    setWinnerInfo(null);
    setIsAiThinking(false);
  };

  // Reset all scores
  const resetScores = () => {
    const cleared = { x: 0, o: 0, ties: 0 };
    setScores(cleared);
    localStorage.setItem('tictactoe_scores', JSON.stringify(cleared));
  };

  // Get status message
  const getStatusMessage = () => {
    if (winnerInfo) {
      if (winnerInfo.winner === 'Tie') return "It's a Tie!";
      if (gameMode === 'ai') {
        return winnerInfo.winner === 'X' ? '🎉 You Won!' : '🤖 AI Won!';
      }
      return `Winner: Player ${winnerInfo.winner}!`;
    }
    if (isAiThinking) return '🤖 AI is analyzing board...';
    return `${isXNext ? 'Player X' : 'Player O'}'s Turn`;
  };

  // Render SVG icons for cells
  const renderIcon = (value) => {
    if (value === 'X') {
      return (
        <svg className="icon icon-x" viewBox="0 0 100 100">
          <line x1="25" y1="25" x2="75" y2="75" strokeLinecap="round" />
          <line x1="75" y1="25" x2="25" y2="75" strokeLinecap="round" />
        </svg>
      );
    }
    if (value === 'O') {
      return (
        <svg className="icon icon-o" viewBox="0 0 100 100">
          <circle cx="50" cy="50" r="25" fill="none" strokeLinecap="round" />
        </svg>
      );
    }
    return null;
  };

  return (
    <div className="game-container">
      <header className="game-header">
        <h1 className="game-title">
          TIC TAC TOE <span>PREMIUM</span>
        </h1>
        
        {/* Game Mode Controls */}
        <div className="controls-row">
          <div className="tab-group">
            <button 
              className={`tab-btn ${gameMode === 'ai' ? 'active' : ''}`}
              onClick={() => { setGameMode('ai'); resetGame(); }}
            >
              vs Computer
            </button>
            <button 
              className={`tab-btn ${gameMode === 'pvp' ? 'active' : ''}`}
              onClick={() => { setGameMode('pvp'); resetGame(); }}
            >
              Local 2-Player
            </button>
          </div>

          {gameMode === 'ai' && (
            <div className="difficulty-group">
              <button 
                className={`diff-btn easy ${difficulty === 'easy' ? 'active' : ''}`}
                onClick={() => setDifficulty('easy')}
              >
                Easy
              </button>
              <button 
                className={`diff-btn medium ${difficulty === 'medium' ? 'active' : ''}`}
                onClick={() => setDifficulty('medium')}
              >
                Medium
              </button>
              <button 
                className={`diff-btn hard ${difficulty === 'hard' ? 'active' : ''}`}
                onClick={() => setDifficulty('hard')}
              >
                Unbeatable
              </button>
            </div>
          )}
        </div>
      </header>

      {/* Scoreboard */}
      <section className="scoreboard">
        <div className="score-card player-x">
          <span className="player-label">{gameMode === 'ai' ? 'You (X)' : 'Player X'}</span>
          <span className="score-num">{scores.x}</span>
        </div>
        <div className="score-card ties">
          <span className="player-label">Ties</span>
          <span className="score-num">{scores.ties}</span>
        </div>
        <div className="score-card player-o">
          <span className="player-label">{gameMode === 'ai' ? 'AI (O)' : 'Player O'}</span>
          <span className="score-num">{scores.o}</span>
        </div>
      </section>

      {/* Status Banner */}
      <div className={`status-banner ${winnerInfo ? 'has-winner' : ''}`}>
        {getStatusMessage()}
      </div>

      {/* Board */}
      <main className="board-wrapper">
        <div className="board-grid">
          {board.map((cellValue, idx) => {
            const isWinningCell = winnerInfo?.line?.includes(idx);
            return (
              <button
                key={idx}
                className={`board-cell ${cellValue ? 'occupied' : ''} ${isWinningCell ? `winner-cell-${cellValue.toLowerCase()}` : ''}`}
                onClick={() => handleCellClick(idx)}
                aria-label={`board cell ${idx + 1}`}
              >
                {renderIcon(cellValue)}
              </button>
            );
          })}
        </div>
      </main>

      {/* Action Buttons */}
      <footer className="action-buttons">
        <button className="btn btn-primary" onClick={resetGame}>
          New Match
        </button>
        <button className="btn btn-secondary" onClick={resetScores}>
          Clear Scores
        </button>
      </footer>
    </div>
  );
};

export default TicTacToe;
