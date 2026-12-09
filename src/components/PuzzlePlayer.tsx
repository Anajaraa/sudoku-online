"use client";

import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Clock,
  Eraser,
  EyeOff,
  PartyPopper,
  Pencil,
  PenLine,
  RotateCcw,
  Trash2,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { SudokuBoard } from "./SudokuBoard";
import { NumberPad } from "./NumberPad";
import { DrawingCanvas, type DrawMode } from "./DrawingCanvas";
import {
  getProgress,
  saveProgress,
  clearDrawing,
  formatTime,
  getShowTimer,
  setShowTimer,
} from "@/lib/storage";
import { DIFFICULTY_LABELS, getPuzzleList } from "@/lib/sudoku-data";
import type { Difficulty, PuzzleRecord } from "@/lib/types";

interface PuzzlePlayerProps {
  difficulty: Difficulty;
  puzzle: PuzzleRecord;
}

export function PuzzlePlayer({ difficulty, puzzle }: PuzzlePlayerProps) {
  const [board, setBoard] = useState(puzzle.puzzle);
  const [selected, setSelected] = useState<number | null>(null);
  const [status, setStatus] = useState<"in-progress" | "completed">("in-progress");
  const [displayElapsed, setDisplayElapsed] = useState(0);
  const [bestTimeMs, setBestTimeMs] = useState<number | null>(null);
  const [drawMode, setDrawMode] = useState<DrawMode>("input");
  const [drawingResetToken, setDrawingResetToken] = useState(0);
  const [showTimer, setShowTimerState] = useState(true);
  const boardElRef = useRef<HTMLDivElement>(null);

  const baseElapsedRef = useRef(0);
  const startTimestampRef = useRef(0);
  const boardRef = useRef(board);
  useEffect(() => {
    boardRef.current = board;
  }, [board]);

  // Hydrates the show/hide-timer preference once after mount; it's a global
  // setting (not per-puzzle), so it doesn't belong in the reset effect below.
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    setShowTimerState(getShowTimer());
  }, []);
  /* eslint-enable react-hooks/set-state-in-effect */

  function handleToggleTimer() {
    const next = !showTimer;
    setShowTimerState(next);
    setShowTimer(next);
  }

  // Hydrates client-only state (localStorage) once after mount; intentionally
  // not a reactive sync, so react-hooks/set-state-in-effect doesn't apply here.
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    // Explicitly reset every piece of state below: React reuses this
    // component instance across "Próximo sudoku" navigations (same
    // component type, new `puzzle` prop), it does not remount.
    const prog = getProgress(puzzle.id);
    setSelected(null);
    setDrawMode("input");

    if (prog?.status === "completed") {
      setBoard(prog.board || puzzle.puzzle);
      setBestTimeMs(prog.bestTimeMs ?? null);
      setStatus("completed");
      setDisplayElapsed(prog.elapsedMs);
      baseElapsedRef.current = prog.elapsedMs;
      return;
    }

    const base = prog?.elapsedMs ?? 0;
    setBoard(prog?.board || puzzle.puzzle);
    setBestTimeMs(prog?.bestTimeMs ?? null);
    setStatus("in-progress");
    setDisplayElapsed(base);
    baseElapsedRef.current = base;
    startTimestampRef.current = Date.now();
    saveProgress(puzzle.id, {
      status: "in-progress",
      board: prog?.board || puzzle.puzzle,
      startedAt: Date.now(),
      elapsedMs: base,
      bestTimeMs: prog?.bestTimeMs ?? null,
      completedAt: null,
    });
  }, [puzzle.id, puzzle.puzzle]);
  /* eslint-enable react-hooks/set-state-in-effect */

  useEffect(() => {
    if (status !== "in-progress") return;

    function persistNow() {
      const elapsed = baseElapsedRef.current + (Date.now() - startTimestampRef.current);
      setDisplayElapsed(elapsed);
      saveProgress(puzzle.id, {
        status: "in-progress",
        board: boardRef.current,
        startedAt: startTimestampRef.current,
        elapsedMs: elapsed,
        bestTimeMs,
        completedAt: null,
      });
    }

    const interval = setInterval(persistNow, 1000);
    // Also flush immediately when the tab is backgrounded/closed, so the
    // player never loses more than the current instant's progress.
    document.addEventListener("visibilitychange", persistNow);
    window.addEventListener("pagehide", persistNow);
    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", persistNow);
      window.removeEventListener("pagehide", persistNow);
    };
  }, [status, puzzle.id, bestTimeMs]);

  const finishPuzzle = useCallback(
    (finalBoard: string) => {
      const finalElapsed =
        baseElapsedRef.current + (Date.now() - startTimestampRef.current);
      const newBest =
        bestTimeMs === null ? finalElapsed : Math.min(bestTimeMs, finalElapsed);
      setStatus("completed");
      setDisplayElapsed(finalElapsed);
      setBestTimeMs(newBest);
      saveProgress(puzzle.id, {
        status: "completed",
        board: finalBoard,
        startedAt: startTimestampRef.current,
        elapsedMs: finalElapsed,
        bestTimeMs: newBest,
        completedAt: Date.now(),
      });
    },
    [bestTimeMs, puzzle.id]
  );

  const handleInput = useCallback(
    (value: string) => {
      if (selected === null || status === "completed") return;
      if (puzzle.puzzle[selected] !== "0") return;
      // Compute `next` and persist it as plain steps, not inside the
      // setBoard updater: a thrown error from a side effect (e.g. a
      // localStorage write) inside an updater aborts the state update
      // itself, silently discarding the digit the player just typed.
      const next = board.slice(0, selected) + value + board.slice(selected + 1);
      setBoard(next);
      if (!next.includes("0") && next === puzzle.solution) {
        finishPuzzle(next);
      } else {
        saveProgress(puzzle.id, {
          status: "in-progress",
          board: next,
          startedAt: startTimestampRef.current,
          elapsedMs: baseElapsedRef.current + (Date.now() - startTimestampRef.current),
          bestTimeMs,
          completedAt: null,
        });
      }
    },
    [board, selected, status, puzzle, finishPuzzle, bestTimeMs]
  );

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (status === "completed" || drawMode !== "input") return;
      if (e.key >= "1" && e.key <= "9") handleInput(e.key);
      if (e.key === "0" || e.key === "Backspace" || e.key === "Delete") handleInput("0");
      if (selected !== null) {
        const row = Math.floor(selected / 9);
        const col = selected % 9;
        if (e.key === "ArrowUp" && row > 0) setSelected(selected - 9);
        if (e.key === "ArrowDown" && row < 8) setSelected(selected + 9);
        if (e.key === "ArrowLeft" && col > 0) setSelected(selected - 1);
        if (e.key === "ArrowRight" && col < 8) setSelected(selected + 1);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selected, status, drawMode, handleInput]);

  function handleRestart() {
    baseElapsedRef.current = 0;
    startTimestampRef.current = Date.now();
    setBoard(puzzle.puzzle);
    setStatus("in-progress");
    setDisplayElapsed(0);
    setSelected(null);
    setDrawMode("input");
    clearDrawing(puzzle.id);
    setDrawingResetToken((t) => t + 1);
    saveProgress(puzzle.id, {
      status: "in-progress",
      board: puzzle.puzzle,
      startedAt: Date.now(),
      elapsedMs: 0,
      bestTimeMs,
      completedAt: null,
    });
  }

  function handleClearDrawing() {
    clearDrawing(puzzle.id);
    setDrawingResetToken((t) => t + 1);
  }

  const siblingList = getPuzzleList(difficulty);
  const nextPuzzle = siblingList.find((p) => p.id === puzzle.id + 1);
  const localId = puzzle.id - siblingList[0].id + 1;

  return (
    <div className="mx-auto max-w-2xl px-4 py-6">
      <div className="mx-auto mb-3 flex max-w-[min(92vw,520px)] flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Image
            src="/bunny.png"
            alt=""
            width={434}
            height={670}
            className="h-10 w-auto object-contain"
          />
          <div>
            <h2 className="font-heading text-lg sm:text-xl font-extrabold leading-tight text-[var(--kawaii-ink)]">
              {DIFFICULTY_LABELS[difficulty]} #{localId}
            </h2>
            <p className="text-xs text-[var(--kawaii-ink-soft)]">Complete o tabuleiro</p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleToggleTimer}
          title={showTimer ? "Esconder tempo" : "Mostrar tempo"}
          className="flex items-center gap-1.5 rounded-full bg-[var(--kawaii-surface)] px-3 py-1.5 text-sm font-bold text-[var(--kawaii-ink)] shadow-sm hover:brightness-95 transition"
        >
          {showTimer ? (
            <>
              <Clock className="size-4" />
              <span>{formatTime(displayElapsed)}</span>
            </>
          ) : (
            <>
              <EyeOff className="size-4" />
              <span>Tempo oculto</span>
            </>
          )}
        </button>
      </div>

      <div className="mx-auto mb-4 flex max-w-[min(92vw,520px)] items-center justify-between gap-2">
        <Link
          href="/"
          className="flex items-center gap-1 rounded-full bg-[var(--kawaii-surface)] px-3 py-1.5 text-sm font-semibold text-[var(--kawaii-ink-soft)] shadow-sm hover:bg-[var(--kawaii-pink)]/50 transition"
        >
          <ArrowLeft className="size-4" /> Voltar
        </Link>
        <button
          onClick={handleRestart}
          className="flex items-center gap-1.5 rounded-full bg-[var(--kawaii-peach)] px-3 py-1.5 text-sm font-semibold text-[var(--kawaii-ink)] shadow-sm hover:brightness-95 transition"
        >
          <RotateCcw className="size-4" /> Novo jogo
        </button>
      </div>

      {/* Wraps the board card AND the margin beside it, so the drawing
          layer below can cover the whole content width (you can doodle
          past the edges of the board, not just inside its white frame),
          while staying clear of every clickable control around it. */}
      <div className="relative">
        <div className="relative mx-auto w-full max-w-[min(92vw,520px)] aspect-square rounded-[28px] bg-[var(--kawaii-surface)] p-5 sm:p-7 shadow-sm">
          <SudokuBoard
            ref={boardElRef}
            puzzle={puzzle.puzzle}
            board={board}
            selected={selected}
            onSelect={setSelected}
            locked={status === "completed"}
          />
        </div>
        <DrawingCanvas
          puzzleId={puzzle.id}
          resetToken={drawingResetToken}
          mode={drawMode}
          boardRef={boardElRef}
          selectedCell={selected}
          onRecognizedDigit={(digit) => handleInput(String(digit))}
          className="absolute inset-0"
        />
      </div>

      <div className="mx-auto mt-3 flex max-w-[min(92vw,520px)] flex-wrap items-center justify-center gap-2">
        <button
          onClick={() => setDrawMode((m) => (m === "write" ? "input" : "write"))}
          disabled={selected === null}
          title={selected === null ? "Selecione uma célula primeiro" : undefined}
          className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold transition disabled:opacity-40 ${
            drawMode === "write"
              ? "bg-[var(--kawaii-pink-deep)] text-white shadow-md"
              : "bg-[var(--kawaii-surface)] text-[var(--kawaii-ink-soft)] hover:bg-[var(--kawaii-pink)]/50"
          }`}
        >
          <PenLine className="size-4" /> Escrever
        </button>
        <button
          onClick={() => setDrawMode((m) => (m === "pencil" ? "input" : "pencil"))}
          className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold transition ${
            drawMode === "pencil"
              ? "bg-[var(--kawaii-pink-deep)] text-white shadow-md"
              : "bg-[var(--kawaii-surface)] text-[var(--kawaii-ink-soft)] hover:bg-[var(--kawaii-pink)]/50"
          }`}
        >
          <Pencil className="size-4" /> Lápis
        </button>
        <button
          onClick={() => setDrawMode((m) => (m === "eraser" ? "input" : "eraser"))}
          className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold transition ${
            drawMode === "eraser"
              ? "bg-[var(--kawaii-pink-deep)] text-white shadow-md"
              : "bg-[var(--kawaii-surface)] text-[var(--kawaii-ink-soft)] hover:bg-[var(--kawaii-pink)]/50"
          }`}
        >
          <Eraser className="size-4" /> Borracha
        </button>
        <button
          onClick={handleClearDrawing}
          className="flex items-center gap-1.5 rounded-full bg-[var(--kawaii-surface)] px-3 py-1.5 text-sm font-semibold text-[var(--kawaii-ink-soft)] hover:bg-[var(--kawaii-pink)]/50 transition"
        >
          <Trash2 className="size-4" /> Limpar
        </button>
      </div>

      <NumberPad
        onInput={handleInput}
        disabled={status === "completed" || selected === null || drawMode !== "input"}
      />

      {status === "completed" && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--kawaii-overlay)] px-4">
          <div className="animate-pop-in w-full max-w-sm rounded-3xl bg-[var(--kawaii-surface)] p-6 sm:p-8 text-center shadow-xl border-4 border-[var(--kawaii-mint)]">
            <Image
              src="/bunny.png"
              alt=""
              width={434}
              height={670}
              className="mx-auto mb-2 h-24 w-auto animate-float"
            />
            <h3 className="font-heading text-2xl font-bold text-[var(--kawaii-ink)] mb-1 flex items-center justify-center gap-2">
              Yay! Completo! <PartyPopper className="size-6" />
            </h3>
            <p className="text-[var(--kawaii-ink-soft)] mb-1">
              Seu tempo: <strong>{formatTime(displayElapsed)}</strong>
            </p>
            {bestTimeMs !== null && (
              <p className="text-sm text-[var(--kawaii-ink-soft)] mb-4">
                Melhor tempo: {formatTime(bestTimeMs)}
              </p>
            )}
            <div className="flex flex-col gap-2 mt-4">
              {nextPuzzle && (
                <Link
                  href={`/puzzle/${difficulty}/${nextPuzzle.id}`}
                  className="flex items-center justify-center gap-2 rounded-2xl bg-[var(--kawaii-pink-deep)] text-white font-heading font-bold py-3 shadow-md hover:brightness-105 transition"
                >
                  Próximo sudoku <ArrowRight className="size-5" />
                </Link>
              )}
              <Link
                href="/"
                className="rounded-2xl bg-[var(--kawaii-lavender)] text-[var(--kawaii-ink)] font-heading font-bold py-3 hover:brightness-95 transition"
              >
                Voltar para a lista
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
