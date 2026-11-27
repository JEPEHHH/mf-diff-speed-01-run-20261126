// Entry driver. The grader starts `node /bot/main.ts` (Node 22, native TS strip).
// It reads the cases from the input directory, calls run() from solve.js on
// each one, and writes one answer per case to the output directory.
// Outside the sandbox MAKEFUN_INPUT_DIR / MAKEFUN_OUTPUT_DIR point at the
// stand-in directories; MAKEFUN_OUTPUT_DIR is also honored if set on its own.

import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { setFlagsFromString } from 'node:v8';

// The house baseline disables incremental marking before loading the solver;
// do the same so this entry is timed under comparable GC conditions.
setFlagsFromString('--no-incremental-marking');

const solver = (await import(new URL('./solve.js', import.meta.url).href)) as {
  run: (input: unknown) => string;
};

type Case = { id: string; input: unknown };

const inputFolder = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const outputFolder = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

function readCases(): Case[] {
  const text = readFileSync(join(inputFolder, 'cases.json'), 'utf8');
  return JSON.parse(text) as Case[];
}

function writeAnswers(values: string[]): void {
  const payload = JSON.stringify(values);
  writeFileSync(join(outputFolder, 'answers.json'), payload);
}

const batch = readCases();
const results = new Array<string>(batch.length);
for (let i = 0; i < batch.length; i++) {
  results[i] = solver.run(batch[i].input);
}
writeAnswers(results);
