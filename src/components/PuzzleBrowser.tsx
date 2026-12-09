"use client";

import Link from "next/link";
import { CheckCircle2, Hourglass } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { DIFFICULTIES, DIFFICULTY_LABELS, getPuzzleList } from "@/lib/sudoku-data";
import { getAllProgress, formatTime } from "@/lib/storage";
import type { Difficulty, ProgressMap } from "@/lib/types";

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
    <div className="mx-auto max-w-2xl px-4 py-8">
      <div className="mb-6 rounded-3xl bg-[var(--kawaii-surface)]/80 border-2 border-[var(--kawaii-pink)] px-5 py-4 text-center">
        <p className="flex items-center justify-center gap-1.5 font-heading text-lg font-bold text-[var(--kawaii-ink)]">
          <span>{totalCompleted} / 365 sudokus completos</span>
          <CheckCircle2 className="size-5 text-[#3fae63]" />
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
            onClick={() => setDifficulty(d)}
            className={`rounded-full px-5 py-2 font-heading font-bold transition ${
              difficulty === d
                ? "bg-[var(--kawaii-pink-deep)] text-white shadow-md"
                : "bg-[var(--kawaii-surface)] text-[var(--kawaii-ink-soft)] hover:bg-[var(--kawaii-pink)]/50"
            }`}
          >
            {DIFFICULTY_LABELS[d]}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-5 sm:grid-cols-8 md:grid-cols-10 gap-2">
        {list.map((p) => {
          const prog = progress[p.id];
          const status = prog?.status ?? "not-started";
          let cellClass =
            "bg-[var(--kawaii-surface)] border-[var(--kawaii-ink-soft)]/30 text-[var(--kawaii-ink-soft)]";
          let badge: ReactNode = null;
          if (status === "in-progress") {
            // Fixed yellow bg (doesn't darken in dark mode), so the text must
            // stay the fixed dark board-ink, not the theme-reactive ink color.
            cellClass = "bg-[#fff3c4] border-[#f0c766] text-[var(--board-ink)]";
            badge = <Hourglass className="size-3 text-[#c99a12]" />;
          } else if (status === "completed") {
            cellClass = "bg-[var(--kawaii-mint)] border-[#7bd79a] text-[var(--kawaii-ink)]";
            badge = <CheckCircle2 className="size-3 text-[#3fae63]" />;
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
                <span className="absolute -top-1.5 -right-1.5 flex size-4 items-center justify-center rounded-full bg-[var(--kawaii-surface)] shadow-sm">
                  {badge}
                </span>
              )}
            </Link>
          );
        })}
      </div>
    </div>
  );
}
