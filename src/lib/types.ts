export type Difficulty = "easy" | "medium" | "hard";

export interface PuzzleRecord {
  id: number;
  puzzle: string;
  solution: string;
  clues: number;
}

export interface SudokuData {
  easy: PuzzleRecord[];
  medium: PuzzleRecord[];
  hard: PuzzleRecord[];
}

export type PuzzleStatus = "not-started" | "in-progress" | "completed";

export interface PuzzleProgress {
  status: PuzzleStatus;
  board: string;
  startedAt: number | null;
  elapsedMs: number;
  bestTimeMs: number | null;
  completedAt: number | null;
}

export type ProgressMap = Record<number, PuzzleProgress>;
