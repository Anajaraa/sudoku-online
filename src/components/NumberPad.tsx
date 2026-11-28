"use client";

interface NumberPadProps {
  onInput: (value: string) => void;
  disabled: boolean;
}

export function NumberPad({ onInput, disabled }: NumberPadProps) {
  return (
    <div className="mx-auto mt-5 grid max-w-[min(92vw,520px)] grid-cols-5 gap-2">
      {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((n) => (
        <button
          key={n}
          disabled={disabled}
          onClick={() => onInput(n)}
          className="aspect-square rounded-xl bg-white border-2 border-[var(--kawaii-pink)] font-heading text-lg font-bold text-[var(--kawaii-ink)] shadow-sm hover:bg-[var(--kawaii-pink)]/30 active:scale-95 transition disabled:opacity-40"
        >
          {n}
        </button>
      ))}
      <button
        disabled={disabled}
        onClick={() => onInput("0")}
        className="aspect-square rounded-xl bg-white border-2 border-[var(--kawaii-ink-soft)]/40 font-heading text-lg font-bold text-[var(--kawaii-ink-soft)] shadow-sm hover:bg-rose-50 active:scale-95 transition disabled:opacity-40"
        title="Apagar"
      >
        ✕
      </button>
    </div>
  );
}
