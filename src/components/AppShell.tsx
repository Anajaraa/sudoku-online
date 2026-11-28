"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import {
  getPlayerName,
  hasSeenIntro,
  markSeenIntro,
  setPlayerName,
} from "@/lib/storage";
import { NameScreen } from "./NameScreen";
import { HowToPlayScreen } from "./HowToPlayScreen";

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
      <header className="sticky top-0 z-40 border-b-2 border-[var(--kawaii-pink)] bg-white/80 backdrop-blur-sm">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-3">
          <Link href="/" className="flex items-center gap-2">
            <Image
              src="/bunny-face.png"
              alt=""
              width={40}
              height={36}
              className="h-9 w-10 object-contain"
              priority
            />
            <span className="font-heading text-xl font-bold text-[var(--kawaii-ink)]">
              Sudoku Online
            </span>
          </Link>
          {stage === "app" && (
            <div className="flex items-center gap-3 text-sm">
              <span className="hidden sm:inline text-[var(--kawaii-ink-soft)]">
                Oi, <strong className="text-[var(--kawaii-ink)]">{name}</strong>! 🌸
              </span>
              <button
                onClick={() => setStage("intro")}
                className="rounded-full bg-[var(--kawaii-pink)] px-3 py-1.5 font-semibold text-[var(--kawaii-ink)] hover:brightness-95 transition"
              >
                📖 Como jogar
              </button>
            </div>
          )}
        </div>
      </header>

      <main className="flex-1">{stage === "app" ? children : null}</main>

      {stage === "name" && (
        <NameScreen initialName={name} onSubmit={handleNameSubmit} />
      )}
      {stage === "intro" && (
        <HowToPlayScreen playerName={name} onFinish={handleIntroFinish} />
      )}
    </>
  );
}
