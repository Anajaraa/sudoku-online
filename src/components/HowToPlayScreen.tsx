"use client";

import Image from "next/image";
import { Clock, Grid3x3, Palette, Rainbow, Ruler, Sparkles } from "lucide-react";

interface HowToPlayScreenProps {
  playerName: string;
  onFinish: () => void;
}

export function HowToPlayScreen({ playerName, onFinish }: HowToPlayScreenProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--kawaii-overlay)] px-4 py-8">
      <div className="animate-pop-in w-full max-w-lg rounded-3xl bg-[var(--kawaii-surface)]/95 p-6 sm:p-8 shadow-xl border-4 border-[var(--kawaii-pink)]">
        <Image
          src="/bunny.png"
          alt=""
          width={434}
          height={670}
          className="mx-auto mb-2 h-28 w-auto animate-float"
          priority
        />
        <h1 className="font-heading text-center text-2xl sm:text-3xl font-bold text-[var(--kawaii-ink)] mb-1">
          Oi, {playerName}! Vamos jogar?
        </h1>
        <p className="text-center text-[var(--kawaii-ink-soft)] mb-6">
          Aqui vai um resuminho rapidinho de como funciona o Sudoku Online:
        </p>

        <ul className="space-y-3 text-sm sm:text-base mb-6">
          <li className="flex gap-3 items-start">
            <Grid3x3 className="size-5 shrink-0 text-[var(--kawaii-pink-deep)]" />
            <span>
              Preencha a grade 9x9 com números de <strong>1 a 9</strong>.
            </span>
          </li>
          <li className="flex gap-3 items-start">
            <Ruler className="size-5 shrink-0 text-[var(--kawaii-pink-deep)]" />
            <span>
              Cada <strong>linha</strong>, cada <strong>coluna</strong> e cada{" "}
              <strong>quadrado 3x3</strong> deve ter todos os números de 1 a 9, sem repetir.
            </span>
          </li>
          <li className="flex gap-3 items-start">
            <Palette className="size-5 shrink-0 text-[var(--kawaii-pink-deep)]" />
            <span>
              Cada quadrado 3x3 tem uma <strong>cor fofinha</strong> diferente — os números que
              você digitar aparecem pintados com a cor do quadrado onde estão.
            </span>
          </li>
          <li className="flex gap-3 items-start">
            <Clock className="size-5 shrink-0 text-[var(--kawaii-pink-deep)]" />
            <span>
              O <strong>cronômetro</strong> começa quando você abre um sudoku e para quando você
              termina — seu tempo fica registradinho.
            </span>
          </li>
          <li className="flex gap-3 items-start">
            <Rainbow className="size-5 shrink-0 text-[var(--kawaii-pink-deep)]" />
            <span>
              Escolha entre <strong>365 sudokus</strong>: Fácil, Médio ou Difícil, um pra cada dia
              do ano!
            </span>
          </li>
        </ul>

        <button
          onClick={onFinish}
          className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[var(--kawaii-pink-deep)] text-white font-heading font-bold text-lg py-3 shadow-md hover:brightness-105 active:scale-[0.98] transition"
        >
          Vamos jogar! <Sparkles className="size-5" />
        </button>
      </div>
    </div>
  );
}
