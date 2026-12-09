"use client";

import { X } from "lucide-react";

interface NumberPadProps {
  onInput: (value: string) => void;
  disabled: boolean;
}

export function NumberPad({ onInput, disabled }: NumberPadProps) {
  return (
    <div className="mx-auto mt-5 flex max-w-[min(92vw,520px)] gap-1.5 sm:gap-2">
      {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((n) => (
        <button
          key={n}
          disabled={disabled}
          onClick={() => onInput(n)}
          className="aspect-square min-w-0 flex-1 rounded-lg sm:rounded-xl bg-[var(--kawaii-surface)] border-2 border-[var(--kawaii-pink)] font-heading text-base sm:text-lg font-bold text-[var(--kawaii-ink)] shadow-sm hover:bg-[var(--kawaii-pink)]/30 active:scale-95 transition disabled:opacity-40"
        >
          {n}
        </button>
      ))}
      <button
        disabled={disabled}
        onClick={() => onInput("0")}
        className="aspect-square min-w-0 flex-1 flex items-center justify-center rounded-lg sm:rounded-xl bg-[var(--kawaii-surface)] border-2 border-[var(--kawaii-pink)] text-[var(--kawaii-ink-soft)] shadow-sm hover:bg-[var(--kawaii-pink)]/30 active:scale-95 transition disabled:opacity-40"
        title="Apagar"
      >
        <X className="size-5" />
      </button>
    </div>
  );
}
