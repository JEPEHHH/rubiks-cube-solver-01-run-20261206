// rubiks-cube-solver-01-run-20261206 entry: two-phase (Kociemba) with
// node-budgeted iterative deepening. Deterministic: counts nodes, never the clock.
//
// Strategy:
//   1. solve(maxLength=22, first=true) with NO node cap -> baseline safety net.
//      The house baseline scores 585,405 with this exact call; never budget it,
//      or hard instances (e.g. i008) return null and lose the whole instance.
//   2. solve(maxLength=20, first=false, nodes=4e6) -> try to beat it with a
//      <=20 move solution; fall back to the baseline if the budget is exhausted.
//   3. solve(maxLength=18, first=false, nodes=4e6) -> same for <=18.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Cube, moveName } from './cube.mjs';
import { initTables, solve } from './twophase.mjs';

const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

initTables();

for (const id of readdirSync(I).sort()) {
  const cube = Cube.fromFacelets(readFileSync(join(I, id, 'cube.txt'), 'utf8').trim());
  if (cube === null) {
    mkdirSync(join(O, id), { recursive: true });
    writeFileSync(join(O, id, 'solution.txt'), '\n');
    continue;
  }

  // 1. Safety net: the baseline call, uncapped. A null here would mean the
  //    cube is unsolvable-by-this-port, not that it is empty; keep the baseline.
  const r1 = solve(cube, { maxLength: 22, first: true });
  let bestMoves = r1.moves;

  // 2. Try <=20 moves with a bounded exhaustive search.
  if (bestMoves !== null && bestMoves.length > 20) {
    const r2 = solve(cube, { maxLength: 20, first: false, nodes: 12000000 });
    if (r2.moves !== null && r2.moves.length <= 20 && r2.moves.length < bestMoves.length) {
      bestMoves = r2.moves;
    }
  }

  // 3. Try <=18 moves with whatever budget remains (the 20 search may not have run).
  if (bestMoves !== null && bestMoves.length > 18) {
    const r3 = solve(cube, { maxLength: 18, first: false, nodes: 12000000 });
    if (r3.moves !== null && r3.moves.length <= 18 && r3.moves.length < bestMoves.length) {
      bestMoves = r3.moves;
    }
  }

  mkdirSync(join(O, id), { recursive: true });
  writeFileSync(join(O, id, 'solution.txt'), (bestMoves ?? []).map(moveName).join(' ') + '\n');
}
