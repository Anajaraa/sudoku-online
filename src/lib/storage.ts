import type { PuzzleProgress, ProgressMap } from "./types";

const NAME_KEY = "sudoku-kawaii:player-name";
const PROGRESS_KEY = "sudoku-kawaii:progress";
const SEEN_INTRO_KEY = "sudoku-kawaii:seen-intro";

function isBrowser() {
  return typeof window !== "undefined";
}

export function getPlayerName(): string | null {
  if (!isBrowser()) return null;
  return window.localStorage.getItem(NAME_KEY);
}

export function setPlayerName(name: string) {
  if (!isBrowser()) return;
  window.localStorage.setItem(NAME_KEY, name.trim());
}

export function hasSeenIntro(): boolean {
  if (!isBrowser()) return false;
  return window.localStorage.getItem(SEEN_INTRO_KEY) === "1";
}

export function markSeenIntro() {
  if (!isBrowser()) return;
  window.localStorage.setItem(SEEN_INTRO_KEY, "1");
}

function readProgressMap(): ProgressMap {
  if (!isBrowser()) return {};
  try {
    const raw = window.localStorage.getItem(PROGRESS_KEY);
    return raw ? (JSON.parse(raw) as ProgressMap) : {};
  } catch {
    return {};
  }
}

function writeProgressMap(map: ProgressMap) {
  if (!isBrowser()) return;
  window.localStorage.setItem(PROGRESS_KEY, JSON.stringify(map));
}

export function getProgress(puzzleId: number): PuzzleProgress | undefined {
  return readProgressMap()[puzzleId];
}

export function getAllProgress(): ProgressMap {
  return readProgressMap();
}

export function saveProgress(puzzleId: number, progress: PuzzleProgress) {
  const map = readProgressMap();
  map[puzzleId] = progress;
  writeProgressMap(map);
}

export function formatTime(ms: number): string {
  const totalSeconds = Math.floor(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes.toString().padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`;
}
