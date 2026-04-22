import type { CellValue, BoardSize, Difficulty } from "./types";

export function createEmptyBoard(size: BoardSize): CellValue[] {
  return Array(size * size).fill(null);
}

export function getWinLength(size: BoardSize): number {
  return size === 3 ? 3 : 5;
}

// Directions: right, down, down-right, down-left
const DIRECTIONS: [number, number][] = [
  [0, 1],
  [1, 0],
  [1, 1],
  [1, -1],
];

export function checkWinner(
  board: CellValue[],
  size: BoardSize,
): { winner: CellValue; winLine: number[] } | null {
  const winLen = getWinLength(size);

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const cell = board[r * size + c];
      if (!cell) continue;

      for (const [dr, dc] of DIRECTIONS) {
        const endR = r + dr * (winLen - 1);
        const endC = c + dc * (winLen - 1);
        if (endR < 0 || endR >= size || endC < 0 || endC >= size) continue;

        const line: number[] = [];
        let match = true;
        for (let k = 0; k < winLen; k++) {
          const idx = (r + dr * k) * size + (c + dc * k);
          if (board[idx] !== cell) {
            match = false;
            break;
          }
          line.push(idx);
        }
        if (match) return { winner: cell, winLine: line };
      }
    }
  }
  return null;
}

export function isBoardFull(board: CellValue[]): boolean {
  return board.every((cell) => cell !== null);
}

// --- AI (heuristic-based for large boards) ---

function getEmptyCells(board: CellValue[]): number[] {
  return board.reduce<number[]>((acc, cell, i) => {
    if (cell === null) acc.push(i);
    return acc;
  }, []);
}

/** Get candidate moves: empty cells adjacent (within radius) to any occupied cell */
function getCandidateMoves(
  board: CellValue[],
  size: BoardSize,
  radius = 2,
): number[] {
  const candidates = new Set<number>();
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (board[r * size + c] === null) continue;
      for (let dr = -radius; dr <= radius; dr++) {
        for (let dc = -radius; dc <= radius; dc++) {
          const nr = r + dr;
          const nc = c + dc;
          if (nr >= 0 && nr < size && nc >= 0 && nc < size) {
            const idx = nr * size + nc;
            if (board[idx] === null) candidates.add(idx);
          }
        }
      }
    }
  }
  return Array.from(candidates);
}

/** Score a line segment for a given player */
function scoreLine(
  board: CellValue[],
  size: BoardSize,
  r: number,
  c: number,
  dr: number,
  dc: number,
  player: CellValue,
  winLen: number,
): number {
  let count = 0;
  let empty = 0;

  for (let k = 0; k < winLen; k++) {
    const nr = r + dr * k;
    const nc = c + dc * k;
    if (nr < 0 || nr >= size || nc < 0 || nc >= size) return 0;
    const cell = board[nr * size + nc];
    if (cell === player) count++;
    else if (cell === null) empty++;
    else return 0; // blocked by opponent
  }

  if (count === 0) return 0;

  // Check open ends
  let openEnds = 0;
  const beforeR = r - dr;
  const beforeC = c - dc;
  if (beforeR >= 0 && beforeR < size && beforeC >= 0 && beforeC < size) {
    const cell = board[beforeR * size + beforeC];
    if (cell === null) openEnds++;
  }
  const afterR = r + dr * winLen;
  const afterC = c + dc * winLen;
  if (afterR >= 0 && afterR < size && afterC >= 0 && afterC < size) {
    const cell = board[afterR * size + afterC];
    if (cell === null) openEnds++;
  }

  // Scoring — aggressive values to ensure blocking and winning are prioritised
  if (count === winLen) return 10000000;
  if (count === winLen - 1 && empty === 1) {
    // 4 in a row with 1 empty slot inside the window
    if (openEnds >= 1) return 1000000; // can win next turn or must be blocked
    return 500000;
  }
  if (count === winLen - 2 && empty === 2) {
    if (openEnds === 2) return 100000; // open 3 → extremely dangerous
    if (openEnds === 1) return 10000;
    return 1000;
  }
  if (count === winLen - 3 && empty === 3) {
    if (openEnds === 2) return 5000;
    if (openEnds === 1) return 500;
    return 50;
  }
  return count * 10;
}

/**
 * Evaluate the value of a single move for `player` at position `idx`.
 * Looks at all windows (of length winLen) passing through that cell in all 4 directions.
 * Returns a score: positive = good for `player`.
 */
function evaluateMove(
  board: CellValue[],
  size: BoardSize,
  idx: number,
  player: CellValue,
): number {
  const winLen = getWinLength(size);
  const opponent: CellValue = player === "X" ? "O" : "X";
  const r = Math.floor(idx / size);
  const c = idx % size;
  let score = 0;

  // Place the piece temporarily
  board[idx] = player;

  for (const [dr, dc] of DIRECTIONS) {
    // Check all windows of length winLen that pass through (r, c)
    for (let offset = 0; offset < winLen; offset++) {
      const startR = r - dr * offset;
      const startC = c - dc * offset;
      score += scoreLine(board, size, startR, startC, dr, dc, player, winLen);
    }
  }

  // Remove the piece
  board[idx] = null;

  // Also evaluate what opponent would score if *they* played here (blocking value)
  board[idx] = opponent;
  for (const [dr, dc] of DIRECTIONS) {
    for (let offset = 0; offset < winLen; offset++) {
      const startR = r - dr * offset;
      const startC = c - dc * offset;
      score +=
        scoreLine(board, size, startR, startC, dr, dc, opponent, winLen) * 0.9;
    }
  }
  board[idx] = null;

  return score;
}

// --- Minimax for 3x3 ---

function minimax(
  board: CellValue[],
  size: BoardSize,
  depth: number,
  isMaximizing: boolean,
  alpha: number,
  beta: number,
  maxDepth: number,
): number {
  const result = checkWinner(board, size);
  if (result) {
    return result.winner === "O" ? 10 - depth : depth - 10;
  }
  if (isBoardFull(board) || depth >= maxDepth) {
    return 0;
  }

  const empty = getEmptyCells(board);

  if (isMaximizing) {
    let best = -Infinity;
    for (const i of empty) {
      board[i] = "O";
      const score = minimax(
        board,
        size,
        depth + 1,
        false,
        alpha,
        beta,
        maxDepth,
      );
      board[i] = null;
      best = Math.max(best, score);
      alpha = Math.max(alpha, score);
      if (beta <= alpha) break;
    }
    return best;
  } else {
    let best = Infinity;
    for (const i of empty) {
      board[i] = "X";
      const score = minimax(
        board,
        size,
        depth + 1,
        true,
        alpha,
        beta,
        maxDepth,
      );
      board[i] = null;
      best = Math.min(best, score);
      beta = Math.min(beta, score);
      if (beta <= alpha) break;
    }
    return best;
  }
}

export function getComputerMove(
  board: CellValue[],
  size: BoardSize,
  difficulty: Difficulty,
): number {
  const empty = getEmptyCells(board);
  if (empty.length === 0) return -1;

  // Easy: random move (near existing pieces for large boards)
  if (difficulty === "easy") {
    if (size > 5) {
      const candidates = getCandidateMoves(board, size, 2);
      if (candidates.length > 0)
        return candidates[Math.floor(Math.random() * candidates.length)];
    }
    return empty[Math.floor(Math.random() * empty.length)];
  }

  // For 3×3: use minimax
  if (size === 3) {
    if (difficulty === "medium" && Math.random() < 0.4) {
      return empty[Math.floor(Math.random() * empty.length)];
    }
    const maxDepth = 9;
    let bestScore = -Infinity;
    let bestMove = empty[0];
    for (const i of empty) {
      board[i] = "O";
      const score = minimax(
        board,
        size,
        0,
        false,
        -Infinity,
        Infinity,
        maxDepth,
      );
      board[i] = null;
      if (score > bestScore) {
        bestScore = score;
        bestMove = i;
      }
    }
    return bestMove;
  }

  // For large boards: per-move heuristic evaluation
  let candidates = getCandidateMoves(board, size, 2);
  if (candidates.length === 0) {
    // First move: play center
    return Math.floor(size / 2) * size + Math.floor(size / 2);
  }

  // Medium: 30% chance of random among candidates
  if (difficulty === "medium" && Math.random() < 0.3) {
    return candidates[Math.floor(Math.random() * candidates.length)];
  }

  let bestScore = -Infinity;
  let bestMove = candidates[0];

  for (const i of candidates) {
    const score = evaluateMove(board, size, i, "O");
    if (score > bestScore) {
      bestScore = score;
      bestMove = i;
    }
  }

  return bestMove;
}
