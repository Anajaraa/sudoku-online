"use client";

import { forwardRef } from "react";
import { BOX_COLORS, boxIndexForCell } from "@/lib/palette";

interface SudokuBoardProps {
  puzzle: string;
  board: string;
  selected: number | null;
  onSelect: (index: number) => void;
  locked: boolean;
  className?: string;
}

export const SudokuBoard = forwardRef<HTMLDivElement, SudokuBoardProps>(function SudokuBoard(
  { puzzle, board, selected, onSelect, locked, className = "" },
  ref
) {
  const selRow = selected !== null ? Math.floor(selected / 9) : null;
  const selCol = selected !== null ? selected % 9 : null;

  return (
    <div
      ref={ref}
      className={`h-full w-full rounded-2xl overflow-hidden border-[3px] border-[var(--board-ink)] shadow-lg bg-[var(--board-ink)] ${className}`}
    >
      <div className="grid grid-cols-9 grid-rows-9 gap-[2px] h-full w-full">
        {Array.from({ length: 81 }, (_, i) => {
          const row = Math.floor(i / 9);
          const col = i % 9;
          const given = puzzle[i] !== "0";
          const value = board[i];
          const boxIdx = boxIndexForCell(i);
          const colors = BOX_COLORS[boxIdx];
          const isSelected = selected === i;
          const isPeer =
            !isSelected && selected !== null && (row === selRow || col === selCol);
          const isSameValue =
            !isSelected &&
            value !== "0" &&
            selected !== null &&
            board[selected] === value &&
            board[selected] !== "0";

          const borderRight =
            col === 2 || col === 5 ? "3px solid var(--board-ink)" : "1px solid rgba(74,46,57,0.15)";
          const borderBottom =
            row === 2 || row === 5 ? "3px solid var(--board-ink)" : "1px solid rgba(74,46,57,0.15)";

          return (
            <button
              key={i}
              type="button"
              onClick={() => !locked && onSelect(i)}
              disabled={locked}
              style={{
                backgroundColor: isSelected
                  ? colors.ring
                  : isSameValue
                  ? "#fff3c4"
                  : isPeer
                  ? "white"
                  : colors.bg,
                borderRight,
                borderBottom,
                color: given ? "var(--board-ink)" : value !== "0" ? colors.font : undefined,
              }}
              className={`flex items-center justify-center text-base sm:text-xl font-bold transition-colors ${
                given ? "font-heading" : ""
              } ${isSelected ? "ring-2 ring-inset ring-[var(--board-ink)]" : ""}`}
            >
              {value !== "0" ? value : ""}
            </button>
          );
        })}
      </div>
    </div>
  );
});
