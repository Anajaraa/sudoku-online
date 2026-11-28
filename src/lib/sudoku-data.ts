import raw from "@/data/sudokus.json";
import type { Difficulty, PuzzleRecord, SudokuData } from "./types";

const data = raw as SudokuData;

export const DIFFICULTIES: Difficulty[] = ["easy", "medium", "hard"];

export const DIFFICULTY_LABELS: Record<Difficulty, string> = {
  easy: "Fácil",
  medium: "Médio",
  hard: "Difícil",
};

export function getPuzzleList(difficulty: Difficulty): PuzzleRecord[] {
  return data[difficulty];
}

export function getPuzzle(difficulty: Difficulty, id: number): PuzzleRecord | undefined {
  return data[difficulty].find((p) => p.id === id);
}

export function getTotalCount(): number {
  return data.easy.length + data.medium.length + data.hard.length;
}
