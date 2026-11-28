// Generates 365 unique-solution sudoku puzzles split into easy/medium/hard.
// Run with: node scripts/generate-sudokus.mjs
import { writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_PATH = path.join(__dirname, "..", "src", "data", "sudokus.json");

const BOX = 3;

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashSeed(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function shuffle(arr, rng) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

const boxIndex = (r, c) => Math.floor(r / BOX) * BOX + Math.floor(c / BOX);

class Board {
  constructor() {
    this.grid = new Array(81).fill(0);
    this.rows = new Array(9).fill(0);
    this.cols = new Array(9).fill(0);
    this.boxes = new Array(9).fill(0);
  }

  set(r, c, v) {
    const bit = 1 << (v - 1);
    this.grid[r * 9 + c] = v;
    this.rows[r] |= bit;
    this.cols[c] |= bit;
    this.boxes[boxIndex(r, c)] |= bit;
  }

  unset(r, c) {
    const v = this.grid[r * 9 + c];
    const bit = 1 << (v - 1);
    this.grid[r * 9 + c] = 0;
    this.rows[r] &= ~bit;
    this.cols[c] &= ~bit;
    this.boxes[boxIndex(r, c)] &= ~bit;
  }

  candidates(r, c) {
    const used = this.rows[r] | this.cols[c] | this.boxes[boxIndex(r, c)];
    let mask = 0x1ff & ~used;
    const list = [];
    for (let v = 1; v <= 9; v++) {
      if (mask & (1 << (v - 1))) list.push(v);
    }
    return list;
  }
}

function fillFullGrid(rng) {
  const board = new Board();

  function backtrack(pos) {
    if (pos === 81) return true;
    const r = Math.floor(pos / 9);
    const c = pos % 9;
    const cands = shuffle(board.candidates(r, c), rng);
    for (const v of cands) {
      board.set(r, c, v);
      if (backtrack(pos + 1)) return true;
      board.unset(r, c);
    }
    return false;
  }

  backtrack(0);
  return board.grid.slice();
}

// Counts solutions up to `limit`, using MRV cell selection for speed.
function countSolutions(gridArr, limit) {
  const board = new Board();
  for (let i = 0; i < 81; i++) {
    if (gridArr[i] !== 0) board.set(Math.floor(i / 9), i % 9, gridArr[i]);
  }

  let count = 0;

  function findMRVCell() {
    let bestPos = -1;
    let bestCands = null;
    for (let i = 0; i < 81; i++) {
      if (board.grid[i] !== 0) continue;
      const r = Math.floor(i / 9);
      const c = i % 9;
      const cands = board.candidates(r, c);
      if (cands.length === 0) return { pos: i, cands };
      if (!bestCands || cands.length < bestCands.length) {
        bestPos = i;
        bestCands = cands;
        if (cands.length === 1) break;
      }
    }
    return bestPos === -1 ? null : { pos: bestPos, cands: bestCands };
  }

  function backtrack() {
    const next = findMRVCell();
    if (!next) {
      count++;
      return count >= limit;
    }
    const { pos, cands } = next;
    if (cands.length === 0) return false;
    const r = Math.floor(pos / 9);
    const c = pos % 9;
    for (const v of cands) {
      board.set(r, c, v);
      if (backtrack()) return true;
      board.unset(r, c);
    }
    return false;
  }

  backtrack();
  return count;
}

function removeCells(fullGrid, targetClues, rng) {
  const puzzle = fullGrid.slice();
  let clueCount = 81;
  let stalled = false;

  for (let pass = 0; pass < 4 && clueCount > targetClues && !stalled; pass++) {
    const order = shuffle(
      puzzle.map((_, i) => i).filter((i) => puzzle[i] !== 0),
      rng
    );
    let removedThisPass = false;
    for (const pos of order) {
      if (clueCount <= targetClues) break;
      if (puzzle[pos] === 0) continue;
      const backup = puzzle[pos];
      puzzle[pos] = 0;
      if (countSolutions(puzzle, 2) === 1) {
        clueCount--;
        removedThisPass = true;
      } else {
        puzzle[pos] = backup;
      }
    }
    if (!removedThisPass) stalled = true;
  }

  return { puzzle, clueCount };
}

function toStr(arr) {
  return arr.join("");
}

function generatePuzzle(globalId, seedBase, targetClues) {
  const rng = mulberry32(hashSeed(`${seedBase}-${globalId}`));
  const solution = fillFullGrid(rng);
  const { puzzle, clueCount } = removeCells(solution, targetClues, rng);
  return {
    id: globalId,
    puzzle: toStr(puzzle),
    solution: toStr(solution),
    clues: clueCount,
  };
}

function generateSet(count, startId, targetClues, seedBase) {
  const list = [];
  for (let i = 0; i < count; i++) {
    const globalId = startId + i;
    list.push(generatePuzzle(globalId, seedBase, targetClues));
    if (globalId % 25 === 0) {
      process.stdout.write(`  generated #${globalId}\n`);
    }
  }
  return list;
}

async function main() {
  const SEED_BASE = "sudoku-cozy-2026";

  console.log("Generating easy puzzles (1-122)...");
  const easy = generateSet(122, 1, 46, SEED_BASE + "-easy");

  console.log("Generating medium puzzles (123-244)...");
  const medium = generateSet(122, 123, 34, SEED_BASE + "-medium");

  console.log("Generating hard puzzles (245-365)...");
  const hard = generateSet(121, 245, 27, SEED_BASE + "-hard");

  const data = { easy, medium, hard };
  await writeFile(OUT_PATH, JSON.stringify(data), "utf-8");
  console.log(`Wrote ${easy.length + medium.length + hard.length} puzzles to ${OUT_PATH}`);
}

main();
