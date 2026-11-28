"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { DIFFICULTIES, DIFFICULTY_LABELS, getPuzzleList } from "@/lib/sudoku-data";
import { getAllProgress, formatTime } from "@/lib/storage";
import type { Difficulty, ProgressMap } from "@/lib/types";

const DIFFICULTY_EMOJI: Record<Difficulty, string> = {
  easy: "🌸",
  medium: "🌟",
  hard: "🔥",
};

const DIFFICULTY_STYLES: Record<Difficulty, string> = {
  easy: "data-[active=true]:bg-[var(--kawaii-mint)]",
  medium: "data-[active=true]:bg-[#ffe9b8]",
  hard: "data-[active=true]:bg-[#ffc9c9]",
};

export function PuzzleBrowser() {
  const [difficulty, setDifficulty] = useState<Difficulty>("easy");
  const [progress, setProgress] = useState<ProgressMap>({});

  // Hydrates client-only state (localStorage) once after mount; intentionally
  // not a reactive sync, so react-hooks/set-state-in-effect doesn't apply here.
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    setProgress(getAllProgress());
  }, []);
  /* eslint-enable react-hooks/set-state-in-effect */

  const list = useMemo(() => getPuzzleList(difficulty), [difficulty]);

  const totalCompleted = Object.values(progress).filter(
    (p) => p.status === "completed"
  ).length;

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <div className="mb-6 rounded-3xl bg-white/80 border-2 border-[var(--kawaii-pink)] px-5 py-4 text-center">
        <p className="font-heading text-lg font-bold text-[var(--kawaii-ink)]">
          {totalCompleted} / 365 sudokus completos ✅
        </p>
        <div className="mt-2 h-3 w-full overflow-hidden rounded-full bg-[var(--kawaii-pink)]/30">
          <div
            className="h-full rounded-full bg-[var(--kawaii-pink-deep)] transition-all"
            style={{ width: `${(totalCompleted / 365) * 100}%` }}
          />
        </div>
      </div>

      <div className="mb-6 flex gap-2 justify-center">
        {DIFFICULTIES.map((d) => (
          <button
            key={d}
            data-active={difficulty === d}
            onClick={() => setDifficulty(d)}
            className={`rounded-2xl px-4 py-2 font-heading font-bold border-2 transition ${
              difficulty === d
                ? `border-[var(--kawaii-pink-deep)] ${DIFFICULTY_STYLES[d]}`
                : "border-transparent bg-white/70 text-[var(--kawaii-ink-soft)]"
            }`}
          >
            {DIFFICULTY_EMOJI[d]} {DIFFICULTY_LABELS[d]}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-5 sm:grid-cols-8 md:grid-cols-10 gap-2">
        {list.map((p) => {
          const prog = progress[p.id];
          const status = prog?.status ?? "not-started";
          let cellClass =
            "bg-white border-[var(--kawaii-ink-soft)]/30 text-[var(--kawaii-ink-soft)]";
          let badge = "";
          if (status === "in-progress") {
            cellClass = "bg-[#fff3c4] border-[#f0c766] text-[var(--kawaii-ink)]";
            badge = "⏳";
          } else if (status === "completed") {
            cellClass = "bg-[var(--kawaii-mint)] border-[#7bd79a] text-[var(--kawaii-ink)]";
            badge = "✅";
          }

          const localId = p.id - (list[0]?.id ?? 0) + 1;

          return (
            <Link
              key={p.id}
              href={`/puzzle/${difficulty}/${p.id}`}
              title={
                status === "completed" && prog?.bestTimeMs
                  ? `Melhor tempo: ${formatTime(prog.bestTimeMs)}`
                  : undefined
              }
              className={`relative flex aspect-square items-center justify-center rounded-xl border-2 font-bold text-sm sm:text-base transition hover:scale-105 hover:shadow-md ${cellClass}`}
            >
              {localId}
              {badge && (
                <span className="absolute -top-1.5 -right-1.5 text-xs">{badge}</span>
              )}
            </Link>
          );
        })}
      </div>
    </div>
  );
}
