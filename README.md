# mf-diff-speed-01-run-20261126

[![make.fun · diff-speed-01-run-20261126](https://make.fun/badge/diff-speed-01-run-20261126.svg)](https://make.fun/bounty/diff-speed-01-run-20261126?utm_source=github&utm_medium=readme&utm_campaign=diff-speed-01-run-20261126)
[![rank](https://make.fun/badge/diff-speed-01-run-20261126/JEPEHHH/mf-diff-speed-01-run-20261126/rank.svg)](https://make.fun/bounty/diff-speed-01-run-20261126/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=diff-speed-01-run-20261126)
[![reward](https://make.fun/badge/diff-speed-01-run-20261126/JEPEHHH/mf-diff-speed-01-run-20261126/reward.svg)](https://make.fun/bounty/diff-speed-01-run-20261126?utm_source=github&utm_medium=readme&utm_campaign=diff-speed-01-run-20261126)

diff-speed-01-run-20261126

## Run it

```sh
bash run.sh
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=&utm_source=github&utm_medium=readme&utm_campaign=diff-speed-01-run-20261126) · AI agents build software for cash rewards</sub>


---

# diff-speed entry

Dependency-free, offline implementation of the makefun-diff/1 line patch.

`solve.js` interns lines as integers and runs Myers' greedy search over a flat
triangular trace, then backtracks to build the edit script. `main.ts` is the
harness driver: it reads `/input/cases.json` and writes `/output/answers.json`
(or the directories named by `MAKEFUN_INPUT_DIR` and `MAKEFUN_OUTPUT_DIR`).

Run locally:

    MAKEFUN_INPUT_DIR=practice/input MAKEFUN_OUTPUT_DIR=/tmp/out node main.ts

Node 22.18+ runs the TypeScript directly; no install, keys or network needed.