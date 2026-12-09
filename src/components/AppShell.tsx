"use client";

import Image from "next/image";
import Link from "next/link";
import { BookOpen, Flower2 } from "lucide-react";
import { useEffect, useState } from "react";
import {
  getPlayerName,
  hasSeenIntro,
  markSeenIntro,
  setPlayerName,
} from "@/lib/storage";
import { NameScreen } from "./NameScreen";
import { HowToPlayScreen } from "./HowToPlayScreen";
import { ThemeToggle } from "./ThemeToggle";

type Stage = "loading" | "name" | "intro" | "app";

export function AppShell({ children }: { children: React.ReactNode }) {
  const [stage, setStage] = useState<Stage>("loading");
  const [name, setName] = useState("");

  // Hydrates client-only state (localStorage) once after mount; intentionally
  // not a reactive sync, so react-hooks/set-state-in-effect doesn't apply here.
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    const storedName = getPlayerName();
    if (!storedName) {
      setStage("name");
      return;
    }
    setName(storedName);
    setStage(hasSeenIntro() ? "app" : "intro");
  }, []);
  /* eslint-enable react-hooks/set-state-in-effect */

  function handleNameSubmit(newName: string) {
    setPlayerName(newName);
    setName(newName);
    setStage(hasSeenIntro() ? "app" : "intro");
  }

  function handleIntroFinish() {
    markSeenIntro();
    setStage("app");
  }

  if (stage === "loading") {
    return <div className="min-h-screen" />;
  }

  return (
    <>
      <header className="sticky top-0 z-40 border-b-2 border-[var(--kawaii-pink)] bg-[var(--kawaii-surface)]/80 backdrop-blur-sm">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-3">
          <Link href="/" className="flex items-center gap-2.5">
            <Image
              src="/bunny.png"
              alt=""
              width={434}
              height={670}
              className="h-12 w-auto object-contain"
              priority
            />
            <div className="leading-tight">
              <div className="font-heading text-xl font-extrabold text-[var(--kawaii-ink)]">
                Sudoku Online
              </div>
              <div className="text-xs text-[var(--kawaii-ink-soft)]">Complete o tabuleiro</div>
            </div>
          </Link>
          <div className="flex items-center gap-3 text-sm">
            {stage === "app" && (
              <>
                <span className="hidden sm:inline-flex items-center gap-1 text-[var(--kawaii-ink-soft)]">
                  <span>
                    Oi, <strong className="text-[var(--kawaii-ink)]">{name}</strong>!
                  </span>
                  <Flower2 className="size-4" />
                </span>
                <button
                  onClick={() => setStage("intro")}
                  className="flex items-center gap-1.5 rounded-full bg-[var(--kawaii-pink)] px-3 py-1.5 font-semibold text-[var(--kawaii-ink)] hover:brightness-95 transition"
                >
                  <BookOpen className="size-4" /> Como jogar
                </button>
              </>
            )}
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="flex-1">{stage === "app" ? children : null}</main>

      <footer className="border-t-2 border-[var(--kawaii-pink)] py-5 text-center text-sm text-[var(--kawaii-ink-soft)]">
        Projetado por{" "}
        <a
          href="https://github.com/Anajaraa"
          target="_blank"
          rel="noopener noreferrer"
          className="font-semibold text-[var(--kawaii-ink)] hover:text-[var(--kawaii-pink-deep)] transition"
        >
          Anajara Lucas
        </a>{" "}
        · desenvolvido em parceria com Claude
      </footer>

      {stage === "name" && (
        <NameScreen initialName={name} onSubmit={handleNameSubmit} />
      )}
      {stage === "intro" && (
        <HowToPlayScreen playerName={name} onFinish={handleIntroFinish} />
      )}
    </>
  );
}
