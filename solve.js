// Diff-speed entry — a self-contained, offline makefun-diff/1 implementation.
//
// Lines are interned to integers once, then Myers' greedy search runs over a
// flat triangular trace of furthest-old positions. The search mirrors the
// reference's exact choices (no diagonal pruning, deletion wins a tie) but
// allocates no path objects and does no string work until rendering.

const KEEP = 0;
const DELETE = 1;
const INSERT = 2;

/** Cut a text after each LF; a final fragment without LF is a line of its own. */
function linesOf(text) {
  const parts = text.split('\n');
  const last = parts.length - 1;
  const lines = new Array(parts.length);
  for (let i = 0; i < last; i++) lines[i] = parts[i] + '\n';
  if (parts[last] !== '') lines[last] = parts[last];
  else lines.length = last;
  return lines;
}

/** Intern both texts' lines into one integer space. */
function encode(oldLines, newLines) {
  const table = new Map();
  const encodeOne = (lines) => {
    const out = new Int32Array(lines.length);
    for (let i = 0; i < lines.length; i++) {
      const s = lines[i];
      let id = table.get(s);
      if (id === undefined) {
        id = table.size;
        table.set(s, id);
      }
      out[i] = id;
    }
    return out;
  };
  return {
    a: encodeOne(oldLines),
    b: encodeOne(newLines),
    text: Array.from(table.keys()),
  };
}

/**
 * The middle region's edit runs. Position (d,k) of the trace lives at
 * rowOffset[d] + (k+d)/2; -2 marks an unreachable diagonal.
 */
function editScript(a, b) {
  const n = a.length;
  const m = b.length;
  const runs = [];
  const add = (kind, count) => {
    if (count === 0) return;
    const tail = runs[runs.length - 1];
    if (tail !== undefined && tail.kind === kind) tail.count += count;
    else runs.push({ kind, count });
  };

  let rows = 4096;
  let rowOffset = new Int32Array(rows + 1);
  for (let i = 1; i <= rows; i++) rowOffset[i] = rowOffset[i - 1] + i;
  let trace = new Int32Array((rows * (rows + 1)) / 2 + rows + 1);
  const enlarge = (need) => {
    const next = need * 2;
    const offsets = new Int32Array(next + 1);
    for (let i = 1; i <= next; i++) offsets[i] = offsets[i - 1] + i;
    const cells = new Int32Array(offsets[next] + next + 1);
    cells.set(trace);
    rowOffset = offsets;
    trace = cells;
    rows = next;
  };

  let x = -1;
  while (x + 1 < n && x + 1 < m && a[x + 1] === b[x + 1]) x++;
  let k = 0;
  trace[0] = x;
  let y = x;
  let d = 0;
  let finalD = 0;
  if (x + 1 < n || y + 1 < m) {
    for (d = 1; d <= n + m; d++) {
      if (d > rows) enlarge(d);
      const prev = rowOffset[d - 1];
      const cur = rowOffset[d];
      for (k = -d; k <= d; k += 2) {
        const fromDelete = k === -d ? -2 : trace[prev + ((k - 1 + d - 1) >> 1)];
        const fromInsert = k === d ? -2 : trace[prev + ((k + 1 + d - 1) >> 1)];
        const canDelete = fromDelete !== -2 && fromDelete + 1 < n;
        const canInsert = fromInsert !== -2 && fromInsert - k < m;
        let at;
        if (!canDelete && !canInsert) {
          at = -2;
        } else {
          const deletePoint = canDelete ? fromDelete + 1 : -2;
          const insertPoint = canInsert ? fromInsert : -2;
          at = deletePoint >= insertPoint ? deletePoint : insertPoint;
          let nk = at + 1 - k;
          while (at + 1 < n && nk < m && a[at + 1] === b[nk]) {
            at++;
            nk++;
          }
          if (at + 1 >= n && at + 1 - k >= m) {
            trace[cur + ((k + d) >> 1)] = at;
            finalD = d;
            x = at;
            y = at - k;
            break;
          }
        }
        trace[cur + ((k + d) >> 1)] = at;
      }
      if (finalD !== 0) break;
    }
  }

  // Recover each edit and the equality run that followed it.
  const backwards = [];
  for (let step = finalD; step >= 1; step--) {
    k = x - y;
    const here = trace[rowOffset[step] + ((k + step) >> 1)];
    const p = rowOffset[step - 1];
    const fromDelete = k === -step ? -2 : trace[p + ((k - 1 + step - 1) >> 1)];
    const fromInsert = k === step ? -2 : trace[p + ((k + 1 + step - 1) >> 1)];
    const canDelete = fromDelete !== -2 && fromDelete + 1 < n;
    const canInsert = fromInsert !== -2 && fromInsert - k < m;
    const deleted = (canDelete ? fromDelete + 1 : -2) >= (canInsert ? fromInsert : -2);
    const parent = deleted ? fromDelete : fromInsert;
    const common = here - (deleted ? parent + 1 : parent);
    backwards.push(deleted ? DELETE : INSERT);
    backwards.push(common);
    x = parent;
    y = x - (deleted ? k - 1 : k + 1);
  }
  for (let i = backwards.length - 2; i >= 0; i -= 2) {
    add(backwards[i], 1);
    add(KEEP, backwards[i + 1]);
  }
  return runs;
}

/** Append one patch line; a line without its own LF gets the '%' marker. */
function emit(op, text, id, line) {
  const s = text[id];
  line(s.endsWith('\n') ? op + s : op + s + '\n%\n');
}

/** Patch { old, new } exactly as makefun-diff 1.0.0 does. */
export function run(input) {
  if (input === null || typeof input !== 'object' || typeof input.old !== 'string' || typeof input.new !== 'string') {
    throw new TypeError('expected { old, new } as strings');
  }
  const { a, b, text } = encode(linesOf(input.old), linesOf(input.new));
  const n = a.length;
  const m = b.length;

  let prefix = 0;
  while (prefix < n && prefix < m && a[prefix] === b[prefix]) prefix++;
  let suffix = 0;
  while (suffix < n - prefix && suffix < m - prefix && a[n - 1 - suffix] === b[m - 1 - suffix]) suffix++;

  const runs = [];
  if (prefix !== 0) runs.push({ kind: KEEP, count: prefix });
  for (const r of editScript(a.subarray(prefix, n - suffix), b.subarray(prefix, m - suffix))) runs.push(r);
  if (suffix !== 0) runs.push({ kind: KEEP, count: suffix });

  const changes = [];
  let o = 0;
  let p = 0;
  let deleted = 0;
  let inserted = 0;
  for (const r of runs) {
    if (r.kind === KEEP) {
      o += r.count;
      p += r.count;
      continue;
    }
    let c = changes[changes.length - 1];
    if (c === undefined || c.o + c.dels !== o || c.p + c.ins !== p) {
      c = { o, p, dels: 0, ins: 0 };
      changes.push(c);
    }
    if (r.kind === DELETE) {
      c.dels += r.count;
      o += r.count;
      deleted += r.count;
    } else {
      c.ins += r.count;
      p += r.count;
      inserted += r.count;
    }
  }

  const hunks = [];
  for (const c of changes) {
    const group = hunks[hunks.length - 1];
    const prev = group === undefined ? undefined : group[group.length - 1];
    if (prev !== undefined && c.o - (prev.o + prev.dels) <= 6) group.push(c);
    else hunks.push([c]);
  }

  // At most one patch line per old/new line plus headers; pre-size to avoid
  // repeated array growth while rendering ~500 KB patches.
  const out = new Array(Math.max(8, 2 * (n + m)));
  let outLen = 0;
  const line = (s) => { out[outLen++] = s; };
  line(`makefun-diff/1 old=${n} new=${m} hunks=${hunks.length} deleted=${deleted} inserted=${inserted}\n`);
  for (const h of hunks) {
    const first = h[0];
    const last = h[h.length - 1];
    const from = Math.max(0, first.o - 3);
    const newFrom = first.p - (first.o - from);
    const tail = Math.min(3, n - (last.o + last.dels));
    const to = last.o + last.dels + tail;
    const newTo = last.p + last.ins + tail;
    line(`@ ${from + 1} ${to - from} ${newFrom + 1} ${newTo - newFrom}\n`);
    let at = from;
    for (const c of h) {
      while (at < c.o) emit('=', text, a[at++], line);
      for (let i = 0; i < c.dels; i++) emit('-', text, a[c.o + i], line);
      for (let i = 0; i < c.ins; i++) emit('+', text, b[c.p + i], line);
      at = c.o + c.dels;
    }
    while (at < to) emit('=', text, a[at++], line);
  }
  out.length = outLen;
  return out.join('');
}
