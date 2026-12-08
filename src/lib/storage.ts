import type { PuzzleProgress, ProgressMap } from "./types";

const NAME_KEY = "sudoku-online:player-name";
const PROGRESS_KEY = "sudoku-online:progress";
const SEEN_INTRO_KEY = "sudoku-online:seen-intro";
const DRAWING_KEY_PREFIX = "sudoku-online:drawing:";
const THEME_KEY = "sudoku-online:theme";
const SHOW_TIMER_KEY = "sudoku-online:show-timer";

export type Theme = "light" | "dark";

function isBrowser() {
  return typeof window !== "undefined";
}

export function getStoredTheme(): Theme | null {
  if (!isBrowser()) return null;
  const value = window.localStorage.getItem(THEME_KEY);
  return value === "light" || value === "dark" ? value : null;
}

export function setStoredTheme(theme: Theme) {
  if (!isBrowser()) return;
  window.localStorage.setItem(THEME_KEY, theme);
}

export function getShowTimer(): boolean {
  if (!isBrowser()) return true;
  return window.localStorage.getItem(SHOW_TIMER_KEY) !== "0";
}

export function setShowTimer(show: boolean) {
  if (!isBrowser()) return;
  window.localStorage.setItem(SHOW_TIMER_KEY, show ? "1" : "0");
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
  try {
    window.localStorage.setItem(PROGRESS_KEY, JSON.stringify(map));
  } catch (err) {
    console.warn("Não foi possível salvar o progresso do sudoku:", err);
  }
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

export function getDrawing(puzzleId: number): string | null {
  if (!isBrowser()) return null;
  return window.localStorage.getItem(DRAWING_KEY_PREFIX + puzzleId);
}

export function saveDrawing(puzzleId: number, dataUrl: string) {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(DRAWING_KEY_PREFIX + puzzleId, dataUrl);
  } catch (err) {
    console.warn("Não foi possível salvar o rabisco do sudoku:", err);
  }
}

export function clearDrawing(puzzleId: number) {
  if (!isBrowser()) return;
  window.localStorage.removeItem(DRAWING_KEY_PREFIX + puzzleId);
}

export function formatTime(ms: number): string {
  const totalSeconds = Math.floor(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes.toString().padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`;
}
