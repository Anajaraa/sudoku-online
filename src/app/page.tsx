import { PuzzleBrowser } from "@/components/PuzzleBrowser";

export default function Home() {
  return (
    <div>
      <div className="mx-auto max-w-2xl px-4 pt-10 text-center">
        <h1 className="font-heading text-3xl sm:text-4xl font-extrabold text-[var(--kawaii-ink)]">
          Sudoku Online
        </h1>
        <p className="mt-2 text-[var(--kawaii-ink-soft)]">
          365 sudokus fofinhos, um pra cada dia do ano. Escolha um nível e comece a jogar! 🌸
        </p>
      </div>
      <PuzzleBrowser />
    </div>
  );
}
