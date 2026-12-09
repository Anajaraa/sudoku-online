import { Flower2 } from "lucide-react";
import { PuzzleBrowser } from "@/components/PuzzleBrowser";

export default function Home() {
  return (
    <div>
      <div className="mx-auto max-w-2xl px-4 pt-10 text-center">
        <h1 className="font-heading text-3xl sm:text-4xl font-extrabold text-[var(--kawaii-ink)]">
          Sudoku Online
        </h1>
        <p className="mt-2 flex flex-wrap items-center justify-center gap-1.5 text-[var(--kawaii-ink-soft)]">
          <span>
            365 sudokus fofinhos, um pra cada dia do ano. Escolha um nível e comece a jogar!
          </span>
          <Flower2 className="size-4 shrink-0" />
        </p>
      </div>
      <PuzzleBrowser />
    </div>
  );
}
