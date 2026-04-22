export type CellValue = "X" | "O" | null;

export type BoardSize = 3 | 50;

export type GameMode = "pvp" | "pvc";

export type Difficulty = "easy" | "medium" | "hard";

export interface GameState {
  board: CellValue[];
  currentPlayer: CellValue;
  winner: CellValue | "draw" | null;
  winLine: number[] | null;
  boardSize: BoardSize;
  gameMode: GameMode;
  difficulty: Difficulty;
  scoreX: number;
  scoreO: number;
  scoreDraw: number;
}
