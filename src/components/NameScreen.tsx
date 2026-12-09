"use client";

import Image from "next/image";
import { Flower2 } from "lucide-react";
import { useState } from "react";

interface NameScreenProps {
  initialName?: string;
  onSubmit: (name: string) => void;
}

export function NameScreen({ initialName = "", onSubmit }: NameScreenProps) {
  const [name, setName] = useState(initialName);
  const [touched, setTouched] = useState(false);

  const trimmed = name.trim();
  const isValid = trimmed.length > 0;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setTouched(true);
    if (!isValid) return;
    onSubmit(trimmed);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--kawaii-overlay)] px-4 py-8">
      <form
        onSubmit={handleSubmit}
        className="animate-pop-in w-full max-w-sm rounded-3xl bg-[var(--kawaii-surface)]/95 p-6 sm:p-8 shadow-xl border-4 border-[var(--kawaii-pink)] text-center"
      >
        <Image
          src="/bunny.png"
          alt=""
          width={434}
          height={670}
          className="mx-auto mb-3 h-28 w-auto animate-float"
          priority
        />
        <h1 className="font-heading text-2xl font-bold text-[var(--kawaii-ink)] mb-1">
          Bem-vindo(a) ao Sudoku Online!
        </h1>
        <p className="text-[var(--kawaii-ink-soft)] mb-5">
          Como você gostaria de ser chamado(a)?
        </p>
        <input
          autoFocus
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Seu nome"
          maxLength={24}
          className="w-full rounded-2xl border-2 border-[var(--kawaii-pink)] bg-[var(--kawaii-surface)] px-4 py-3 text-center text-lg font-semibold text-[var(--kawaii-ink)] outline-none focus:border-[var(--kawaii-pink-deep)] mb-2"
        />
        {touched && !isValid && (
          <p className="text-sm text-rose-500 mb-2">Digite um nome para continuar :)</p>
        )}
        <button
          type="submit"
          className="mt-3 flex w-full items-center justify-center gap-2 rounded-2xl bg-[var(--kawaii-pink-deep)] text-white font-heading font-bold text-lg py-3 shadow-md hover:brightness-105 active:scale-[0.98] transition"
        >
          Continuar <Flower2 className="size-5" />
        </button>
      </form>
    </div>
  );
}
