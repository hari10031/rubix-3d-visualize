/**
 * Smoke test for the cube engine and Kociemba solver.
 * Run with: npx tsx scripts/test-solver.ts
 */
import { applyMoves, randomScramble, solvedFacelets } from "../src/lib/cube/moves";
import { validateFacelets } from "../src/lib/cube/validation";
import { solveCube } from "../src/lib/solver/search";

const t0 = Date.now();
console.log("Generating tables…");
const first = solveCube(solvedFacelets());
console.log(`Tables ready in ${Date.now() - t0} ms; solved cube -> ${first.moves.length} moves (expect 0)`);

let totalLen = 0;
let maxLen = 0;
const RUNS = 20;
for (let i = 0; i < RUNS; i++) {
  const scramble = randomScramble(25);
  const scrambled = applyMoves(solvedFacelets(), scramble);
  const validation = validateFacelets(scrambled);
  if (!validation.valid) {
    throw new Error(`Scrambled cube failed validation: ${JSON.stringify(validation.issues)}`);
  }
  const t = Date.now();
  const { moves } = solveCube(scrambled);
  const after = applyMoves(scrambled, moves);
  const solved = after.every((f, idx) => f === solvedFacelets()[idx]);
  if (!solved) {
    console.error("Scramble:", scramble.join(" "));
    console.error("Solution:", moves.join(" "));
    throw new Error("Solution did NOT solve the cube!");
  }
  totalLen += moves.length;
  maxLen = Math.max(maxLen, moves.length);
  console.log(`#${i + 1}: solved in ${moves.length} moves (${Date.now() - t} ms)`);
}
console.log(`\nAll ${RUNS} random cubes solved. avg=${(totalLen / RUNS).toFixed(1)} max=${maxLen}`);

// Validation negative tests.
const bad = solvedFacelets();
bad[0] = "D"; // breaks color count
const r1 = validateFacelets(bad);
console.log("Color-count detection:", !r1.valid ? "OK" : "FAILED", "-", r1.issues[0]?.message);

const twisted = applyMoves(solvedFacelets(), randomScramble(20));
// Twist one corner in place (URF facelets 8, 9, 20 rotated).
const [a, b, c] = [twisted[8], twisted[9], twisted[20]];
twisted[8] = c; twisted[9] = a; twisted[20] = b;
const r2 = validateFacelets(twisted);
console.log("Corner-twist detection:", !r2.valid ? "OK" : "FAILED", "-", r2.issues[0]?.message);
