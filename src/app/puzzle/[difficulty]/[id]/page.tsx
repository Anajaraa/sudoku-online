import { notFound } from "next/navigation";
import { PuzzlePlayer } from "@/components/PuzzlePlayer";
import { getPuzzle } from "@/lib/sudoku-data";
import type { Difficulty } from "@/lib/types";

const VALID_DIFFICULTIES: Difficulty[] = ["easy", "medium", "hard"];

export default async function PuzzlePage({
  params,
}: {
  params: Promise<{ difficulty: string; id: string }>;
}) {
  const { difficulty, id } = await params;

  if (!VALID_DIFFICULTIES.includes(difficulty as Difficulty)) {
    notFound();
  }

  const puzzle = getPuzzle(difficulty as Difficulty, Number(id));
  if (!puzzle) {
    notFound();
  }

  return <PuzzlePlayer difficulty={difficulty as Difficulty} puzzle={puzzle} />;
}
