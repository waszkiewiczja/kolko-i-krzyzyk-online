import { useState, useCallback, useEffect, useRef } from "react";
import type { GameState, BoardSize, GameMode, Difficulty } from "./types";
import {
  createEmptyBoard,
  checkWinner,
  isBoardFull,
  getComputerMove,
} from "./gameLogic";
import SeoArticle from "./SeoArticle";

function initialState(
  boardSize: BoardSize,
  gameMode: GameMode,
  difficulty: Difficulty,
): GameState {
  return {
    board: createEmptyBoard(boardSize),
    currentPlayer: "X",
    winner: null,
    winLine: null,
    boardSize,
    gameMode,
    difficulty,
    scoreX: 0,
    scoreO: 0,
    scoreDraw: 0,
  };
}

export default function Board() {
  const [showMenu, setShowMenu] = useState(true);
  const [showArticle, setShowArticle] = useState(false);
  const [game, setGame] = useState<GameState>(
    initialState(50, "pvp", "medium"),
  );
  const aiThinking = useRef(false);

  const resetBoard = useCallback(() => {
    setGame((prev) => ({
      ...prev,
      board: createEmptyBoard(prev.boardSize),
      currentPlayer: "X",
      winner: null,
      winLine: null,
    }));
    aiThinking.current = false;
  }, []);

  const resetScores = useCallback(() => {
    setGame((prev) => ({
      ...prev,
      scoreX: 0,
      scoreO: 0,
      scoreDraw: 0,
    }));
  }, []);

  const startGame = useCallback(
    (boardSize: BoardSize, gameMode: GameMode, difficulty: Difficulty) => {
      setGame(initialState(boardSize, gameMode, difficulty));
      setShowMenu(false);
      aiThinking.current = false;
    },
    [],
  );

  const handleCellClick = useCallback(
    (index: number) => {
      if (game.winner || game.board[index] !== null) return;
      if (game.gameMode === "pvc" && game.currentPlayer === "O") return;
      if (aiThinking.current) return;

      setGame((prev) => {
        const newBoard = [...prev.board];
        newBoard[index] = prev.currentPlayer;

        const result = checkWinner(newBoard, prev.boardSize);
        if (result) {
          return {
            ...prev,
            board: newBoard,
            winner: result.winner,
            winLine: result.winLine,
            scoreX: result.winner === "X" ? prev.scoreX + 1 : prev.scoreX,
            scoreO: result.winner === "O" ? prev.scoreO + 1 : prev.scoreO,
          };
        }

        if (isBoardFull(newBoard)) {
          return {
            ...prev,
            board: newBoard,
            winner: "draw",
            winLine: null,
            scoreDraw: prev.scoreDraw + 1,
          };
        }

        return {
          ...prev,
          board: newBoard,
          currentPlayer: prev.currentPlayer === "X" ? "O" : "X",
        };
      });
    },
    [game.winner, game.board, game.gameMode, game.currentPlayer],
  );

  // Computer move
  useEffect(() => {
    if (
      game.gameMode !== "pvc" ||
      game.currentPlayer !== "O" ||
      game.winner !== null
    )
      return;

    aiThinking.current = true;
    const timer = setTimeout(() => {
      setGame((prev) => {
        const boardCopy = [...prev.board];
        const move = getComputerMove(
          boardCopy,
          prev.boardSize,
          prev.difficulty,
        );
        if (move === -1) return prev;

        const newBoard = [...prev.board];
        newBoard[move] = "O";

        const result = checkWinner(newBoard, prev.boardSize);
        if (result) {
          aiThinking.current = false;
          return {
            ...prev,
            board: newBoard,
            winner: result.winner,
            winLine: result.winLine,
            scoreO: prev.scoreO + 1,
          };
        }

        if (isBoardFull(newBoard)) {
          aiThinking.current = false;
          return {
            ...prev,
            board: newBoard,
            winner: "draw",
            winLine: null,
            scoreDraw: prev.scoreDraw + 1,
          };
        }

        aiThinking.current = false;
        return {
          ...prev,
          board: newBoard,
          currentPlayer: "X",
        };
      });
    }, 350);

    return () => clearTimeout(timer);
  }, [game.gameMode, game.currentPlayer, game.winner]);

  const size = game.boardSize;

  if (showMenu) {
    return <MenuScreen onStart={startGame} />;
  }

  const statusText = game.winner
    ? game.winner === "draw"
      ? "Remis!"
      : `Wygrywa ${game.winner}!`
    : game.gameMode === "pvc" && game.currentPlayer === "O"
      ? "Komputer myśli..."
      : `Ruch: ${game.currentPlayer}`;

  return (
    <div className="game-container">
      <div className="board-header">
        <h1>Kółko i Krzyżyk</h1>
        <div className="board-controls">
          <button
            className="gear-btn"
            onClick={() => setShowArticle(true)}
            title="O grze"
            aria-label="O grze"
          >
            <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor">
              <path d="M10 2a1 1 0 011 1v1.07A6.006 6.006 0 0114.93 8H16a1 1 0 110 2h-1.07A6.006 6.006 0 0111 13.93V15a1 1 0 11-2 0v-1.07A6.006 6.006 0 015.07 10H4a1 1 0 110-2h1.07A6.006 6.006 0 019 4.07V3a1 1 0 011-1zm0 4a4 4 0 100 8 4 4 0 000-8z" />
            </svg>
          </button>
        </div>
      </div>

      <div className="scoreboard">
        <div
          className={`score-item ${game.currentPlayer === "X" && !game.winner ? "active" : ""}`}
        >
          <span className="score-label">
            <span style={{ color: "var(--symbol-x)" }}>✕</span>{" "}
            {game.gameMode === "pvc" ? "Ty" : "Gracz 1"}
          </span>
          <span className="score-value">{game.scoreX}</span>
        </div>
        <div
          className={`score-item score-draw-item ${game.winner === "draw" ? "active" : ""}`}
        >
          <span className="score-label">Remis</span>
          <span className="score-value">{game.scoreDraw}</span>
        </div>
        <div
          className={`score-item ${game.currentPlayer === "O" && !game.winner ? "active" : ""}`}
        >
          <span className="score-label">
            <span style={{ color: "var(--symbol-o)" }}>○</span>{" "}
            {game.gameMode === "pvc" ? "Komputer" : "Gracz 2"}
          </span>
          <span className="score-value">{game.scoreO}</span>
        </div>
      </div>

      <div className="status-bar">
        <span className={`status-text ${game.winner ? "status-end" : ""}`}>
          {statusText}
        </span>
      </div>

      <div
        className={`grid-wrapper ${size > 5 ? "grid-scrollable" : "grid-3-wrapper"}`}
      >
        <div
          className={`grid grid-${size > 5 ? "large" : size}`}
          style={{
            gridTemplateColumns: `repeat(${size}, ${size > 5 ? "28px" : "1fr"})`,
            gridTemplateRows: `repeat(${size}, ${size > 5 ? "28px" : "1fr"})`,
          }}
        >
          {game.board.map((cell, i) => (
            <button
              key={i}
              className={`cell${size > 5 ? " cell-small" : ""}${cell ? " cell-filled" : ""}${
                game.winLine?.includes(i) ? " cell-win" : ""
              }`}
              onClick={() => handleCellClick(i)}
              disabled={cell !== null || game.winner !== null}
              aria-label={`Pole ${Math.floor(i / size) + 1},${(i % size) + 1}${
                cell ? `: ${cell}` : ""
              }`}
            >
              {cell && (
                <span
                  className={`cell-symbol symbol-${cell}${size > 5 ? " cell-symbol-small" : ""}`}
                >
                  {cell === "X" ? "✕" : ""}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      <div className="game-actions">
        <button className="btn btn-new" onClick={resetBoard}>
          Nowa Runda
        </button>
        <button
          className="btn"
          onClick={() => {
            resetScores();
            resetBoard();
          }}
        >
          Reset Wyniku
        </button>
        <button className="btn" onClick={() => setShowMenu(true)}>
          Menu
        </button>
      </div>

      {showArticle && (
        <div className="modal-overlay" onClick={() => setShowArticle(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <button
              className="modal-close"
              onClick={() => setShowArticle(false)}
            >
              ×
            </button>
            <SeoArticle />
          </div>
        </div>
      )}
    </div>
  );
}

// --- Menu Screen ---

function MenuScreen({
  onStart,
}: {
  onStart: (size: BoardSize, mode: GameMode, difficulty: Difficulty) => void;
}) {
  const [boardSize, setBoardSize] = useState<BoardSize>(50);
  const [gameMode, setGameMode] = useState<GameMode>("pvc");
  const [difficulty, setDifficulty] = useState<Difficulty>("medium");

  return (
    <div className="menu-container">
      <div className="menu-card">
        <h1 className="menu-title">Kółko i Krzyżyk</h1>
        <p className="menu-subtitle">Darmowa gra online</p>

        <div className="menu-section">
          <label className="menu-label">Rozmiar planszy</label>
          <div className="menu-options">
            <button
              className={`menu-option ${boardSize === 3 ? "selected" : ""}`}
              onClick={() => setBoardSize(3)}
            >
              3×3
            </button>
            <button
              className={`menu-option ${boardSize === 50 ? "selected" : ""}`}
              onClick={() => setBoardSize(50)}
            >
              50×50
            </button>
          </div>
          {boardSize === 50 && (
            <p className="menu-hint">Na planszy 50×50 wygrywa 5 w rzędzie</p>
          )}
        </div>

        <div className="menu-section">
          <label className="menu-label">Tryb gry</label>
          <div className="menu-options">
            <button
              className={`menu-option ${gameMode === "pvc" ? "selected" : ""}`}
              onClick={() => setGameMode("pvc")}
            >
              vs Komputer
            </button>
            <button
              className={`menu-option ${gameMode === "pvp" ? "selected" : ""}`}
              onClick={() => setGameMode("pvp")}
            >
              vs Gracz
            </button>
          </div>
        </div>

        {gameMode === "pvc" && (
          <div className="menu-section">
            <label className="menu-label">Poziom trudności</label>
            <div className="menu-options menu-options-3">
              <button
                className={`menu-option ${difficulty === "easy" ? "selected" : ""}`}
                onClick={() => setDifficulty("easy")}
              >
                Łatwy
              </button>
              <button
                className={`menu-option ${difficulty === "medium" ? "selected" : ""}`}
                onClick={() => setDifficulty("medium")}
              >
                Średni
              </button>
              <button
                className={`menu-option ${difficulty === "hard" ? "selected" : ""}`}
                onClick={() => setDifficulty("hard")}
              >
                Trudny
              </button>
            </div>
          </div>
        )}

        <button
          className="btn btn-start"
          onClick={() => onStart(boardSize, gameMode, difficulty)}
        >
          Rozpocznij grę
        </button>
      </div>
    </div>
  );
}
