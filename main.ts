// rubiks-cube-solver-01-run-20261206 entry: two-phase (Kociemba) with node-budgeted
// iterative deepening across maxLength 20 -> 18 -> 17 -> 16. Deterministic: counts
// nodes, never the clock. Falls back to the best short solution found when the node
// budget is spent. Uses the checker's cube.mjs byte-identical copy for parseMoves.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Cube, moveName } from './cube.mjs';
import { initTables, solve } from './twophase.mjs';

const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Per-instance node budget. Chosen so the slowest instance stays well under 60 s
// on the server (2-3x laptop). Each solve() call burns nodes independently.
const NODES_PER_INSTANCE = 300000;

// maxLength ladder: try shorter bounds first for better scores; the solver returns
// the best solution <= the given maxLength (or null if it spent the full budget
// with no solution found in that bound).
const MAXLEN_LADDER = [20, 18, 17, 16];

initTables();

for (const id of readdirSync(I).sort()) {
  const cube = Cube.fromFacelets(readFileSync(join(I, id, 'cube.txt'), 'utf8').trim());
  if (cube === null) {
    // Invalid cube file: write empty solution so the instance is scored 0, not crashed.
    mkdirSync(join(O, id), { recursive: true });
    writeFileSync(join(O, id, 'solution.txt'), '\n');
    continue;
  }

  let bestMoves = null;
  for (const maxLen of MAXLEN_LADDER) {
    const r = solve(cube, { maxLength: maxLen, nodes: NODES_PER_INSTANCE, first: false });
    if (r.moves !== null && r.moves.length <= maxLen) {
      bestMoves = r.moves;
      break; // shortest solution within this bound found; no need to try smaller maxLen
    }
    // r.moves is null: spent the full node budget in this bound with no solution.
    // Continue to the next (smaller) maxLen — a shorter solution may still exist.
  }

  mkdirSync(join(O, id), { recursive: true });
  writeFileSync(
    join(O, id, 'solution.txt'),
    (bestMoves ?? []).map(moveName).join(' ') + '\n'
  );
}
