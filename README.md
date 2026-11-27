# diff-speed entry

Dependency-free, offline implementation of the makefun-diff/1 line patch.

`solve.js` interns lines as integers and runs Myers' greedy search over a flat
triangular trace, then backtracks to build the edit script. `main.ts` is the
harness driver: it reads `/input/cases.json` and writes `/output/answers.json`
(or the directories named by `MAKEFUN_INPUT_DIR` and `MAKEFUN_OUTPUT_DIR`).

Run locally:

    MAKEFUN_INPUT_DIR=practice/input MAKEFUN_OUTPUT_DIR=/tmp/out node main.ts

Node 22.18+ runs the TypeScript directly; no install, keys or network needed.
