// 컴퓨터 상대: 몬테카를로 트리 탐색(MCTS + RAVE). 화면 코드와 분리된 순수 계산부.
// 입력 좌표는 0..n*n-1, 통과는 -1. 색은 1=흑, 2=백.
function Engine() {
  let W, N, D4, D8;
  const MAX = 21 * 21;

  // ---- 3x3 모양 표 (젖힘·끊음 등) ----
  const PAT = [null, new Uint8Array(65536), new Uint8Array(65536)];
  {
    const src = ["XOX...???", "XO....?.?", "XO?X..x.?", ".O.X.....", "XO?O.o?o?", "XO?O.X???", "?X?O.Oooo", "OX?o.O???",
      "X.?O.?   ", "OX?X.O   ", "?X?x.O   ", "?OXX.O   "];
    const rot = s => [6, 3, 0, 7, 4, 1, 8, 5, 2].map(i => s[i]).join("");
    const flip = s => [2, 1, 0, 5, 4, 3, 8, 7, 6].map(i => s[i]).join("");
    const swap = s => [...s].map(c => ({ X: "O", O: "X", x: "o", o: "x" })[c] || c).join("");
    const all = new Set();
    for (let s of src) for (const t of [s, swap(s)]) { let r = t; for (let i = 0; i < 4; i++) { all.add(r); all.add(flip(r)); r = rot(r); } }
    const set = { X: [1], O: [2], ".": [0], x: [0, 2], o: [0, 1], "?": [0, 1, 2, 3], " ": [3] };
    for (const s of all) {
      const cells = [0, 1, 2, 3, 5, 6, 7, 8].map(i => set[s[i]]);
      (function go(i, code) {
        if (i === 8) { PAT[1][code] = PAT[2][code] = 1; return; }
        for (const v of cells[i]) go(i + 1, code | v << (2 * i));
      })(0, 0);
    }
  }

  class Board {
    constructor() {
      this.c = new Uint8Array(MAX); this.head = new Int16Array(MAX); this.next = new Int16Array(MAX); this.size = new Int16Array(MAX);
      this.lc = new Int32Array(MAX); this.ls = new Int32Array(MAX); this.lq = new Int32Array(MAX); // 활로 개수·합·제곱합
      this.emp = new Int16Array(MAX); this.pos = new Int16Array(MAX); this.ne = 0; this.ko = 0;
    }
    copy(o) {
      for (const k of ["c", "head", "next", "size", "lc", "ls", "lq", "emp", "pos"]) this[k].set(o[k]);
      this.ne = o.ne; this.ko = o.ko;
    }
    clear() {
      this.c.fill(3); this.ne = 0; this.ko = 0;
      for (let y = 1; y <= N; y++) for (let x = 1; x <= N; x++) { const p = y * W + x; this.c[p] = 0; this.pos[p] = this.ne; this.emp[this.ne++] = p; }
    }
    atari(h) { return this.lc[h] * this.lq[h] === this.ls[h] * this.ls[h]; }
    legal(p, col) {
      if (this.c[p] !== 0 || p === this.ko) return false;
      for (let i = 0; i < 4; i++) {
        const q = p + D4[i], k = this.c[q];
        if (k === 0) return true;
        if (k !== 3 && (k === col) !== this.atari(this.head[q])) return true;
      }
      return false;
    }
    eye(p, col) {
      for (let i = 0; i < 4; i++) { const k = this.c[p + D4[i]]; if (k !== col && k !== 3) return false; }
      let bad = 0, edge = 0;
      for (let i = 4; i < 8; i++) { const k = this.c[p + D8[i]]; if (k === 3) edge = 1; else if (k === 3 - col) bad++; }
      return bad + edge < 2;
    }
    play(p, col) {
      const { c, head, next, size, lc, ls, lq, emp, pos } = this, opp = 3 - col;
      this.ko = 0;
      const last = emp[--this.ne], at = pos[p]; emp[at] = last; pos[last] = at;
      c[p] = col; head[p] = p; next[p] = p; size[p] = 1; lc[p] = ls[p] = lq[p] = 0;
      for (let i = 0; i < 4; i++) {
        const q = p + D4[i], k = c[q];
        if (k === 0) { lc[p]++; ls[p] += q; lq[p] += q * q; }
        else if (k !== 3) { const h = head[q]; lc[h]--; ls[h] -= p; lq[h] -= p * p; }
      }
      let cap = 0, capAt = 0;
      for (let i = 0; i < 4; i++) {
        const q = p + D4[i], k = c[q];
        if (k === col) {
          let a = head[p], b = head[q];
          if (a !== b) {
            if (size[a] < size[b]) { const t = a; a = b; b = t; }
            let s = b; do { head[s] = a; s = next[s]; } while (s !== b);
            const t = next[a]; next[a] = next[b]; next[b] = t;
            size[a] += size[b]; lc[a] += lc[b]; ls[a] += ls[b]; lq[a] += lq[b];
          }
        } else if (k === opp && lc[head[q]] === 0) { cap += size[head[q]]; capAt = q; this.remove(head[q]); }
      }
      const h = head[p];
      if (cap === 1 && size[h] === 1 && this.atari(h)) this.ko = capAt;
      return cap;
    }
    remove(h) {
      const { c, head, next, lc, ls, lq, emp, pos } = this;
      let s = h; do { c[s] = 0; pos[s] = this.ne; emp[this.ne++] = s; s = next[s]; } while (s !== h);
      s = h;
      do {
        for (let i = 0; i < 4; i++) { const q = s + D4[i], k = c[q]; if (k === 1 || k === 2) { const g = head[q]; lc[g]++; ls[g] += s; lq[g] += s * s; } }
        s = next[s];
      } while (s !== h);
    }
    // 두고 난 뒤의 활로 수(3에서 멈춤)
    libsAfter(p, col) {
      const { c, head, next } = this, seen = new Set(), done = new Set(); let cap = 0;
      for (let i = 0; i < 4; i++) {
        const q = p + D4[i], k = c[q];
        if (k === 0) seen.add(q);
        else if (k === col && !done.has(head[q])) {
          done.add(head[q]); let s = q;
          do { for (let j = 0; j < 4; j++) { const r = s + D4[j]; if (c[r] === 0 && r !== p) seen.add(r); } s = next[s]; } while (s !== q && seen.size < 3);
        } else if (k === 3 - col && this.atari(head[q])) { seen.add(q); cap += this.size[head[q]]; }
        if (seen.size > 2) return 3;
      }
      return cap > 1 ? Math.max(2, seen.size) : seen.size;
    }
    pat(p) {
      let code = 0; for (let i = 0; i < 8; i++) code |= this.c[p + DP[i]] << (2 * i);
      return PAT[1][code];
    }
  }
  let DP;
  function init(n) {
    N = n; W = n + 2; D4 = [-W, -1, 1, W]; D8 = [...D4, -W - 1, -W + 1, W - 1, W + 1];
    DP = [-W - 1, -W, -W + 1, -1, 1, W - 1, W, W + 1];
  }
  const inn = i => i < 0 ? 0 : ((i / N | 0) + 1) * W + i % N + 1;
  const out = p => p === 0 ? -1 : ((p / W | 0) - 1) * N + p % W - 1;
  function load(o) {
    init(o.n); const b = new Board(); b.clear();
    for (let i = 0; i < N * N; i++) if (o.b[i]) b.play(inn(i), o.b[i]);
    b.ko = o.ko >= 0 ? inn(o.ko) : 0;
    return b;
  }

  const rnd = k => Math.random() * k | 0;
  const cand = new Int16Array(64);
  function pick(b, col, last) {
    const { c, head, ls, lc } = b;
    if (last) {
      // 방금 놓인 돌을 따낼 수 있으면 따내고, 단수에 몰린 내 돌은 살린다
      if (c[last] === 3 - col && b.atari(head[last])) { const p = ls[head[last]] / lc[head[last]]; if (b.legal(p, col)) return p; }
      for (let i = 0; i < 4; i++) {
        const q = last + D4[i];
        if (c[q] === col && b.atari(head[q])) {
          const h = head[q]; let s = h;
          do { for (let j = 0; j < 4; j++) { const r = s + D4[j]; if (c[r] === 3 - col && b.atari(head[r])) { const p = ls[head[r]] / lc[head[r]]; if (b.legal(p, col)) return p; } } s = b.next[s]; } while (s !== h);
          const p = ls[h] / lc[h]; if (b.legal(p, col) && b.libsAfter(p, col) > 1) return p;
        }
      }
      let k = 0;
      for (let i = 0; i < 8; i++) { const p = last + D8[i]; if (c[p] === 0 && b.pat(p) && b.legal(p, col)) cand[k++] = p; }
      while (k) { const i = rnd(k), p = cand[i]; if (b.libsAfter(p, col) > 1) return p; cand[i] = cand[--k]; }
    }
    const m = b.ne; if (!m) return 0;
    let fallback = 0, tries = 0;
    for (let i = rnd(m), t = 0; t < m; t++, i = i + 1 === m ? 0 : i + 1) {
      const p = b.emp[i];
      if (b.eye(p, col) || !b.legal(p, col)) continue;
      // 이은 돌까지 단수가 되는 자충수는 되도록 피한다
      if (tries < 4) {
        let free = 0; for (let j = 0; j < 4; j++) if (c[p + D4[j]] === 0) free++;
        if (free < 2 && b.libsAfter(p, col) < 2) { tries++; fallback = fallback || p; continue; }
      }
      return p;
    }
    return fallback;
  }
  // 흑 영역 - 백 영역, own에 점별 소유를 누적
  function score(b, own) {
    let s = 0;
    for (let y = 1; y <= N; y++) for (let x = 1; x <= N; x++) {
      const p = y * W + x; let k = b.c[p];
      if (k === 0) { let m = 0; for (let i = 0; i < 4; i++) { const q = b.c[p + D4[i]]; if (q !== 3) m |= q || 4; } k = m === 1 ? 1 : m === 2 ? 2 : 0; }
      if (k === 1) { s++; own[p]++; } else if (k === 2) { s--; own[p]--; }
    }
    return s;
  }
  function playout(b, col, last, passes, amaf) {
    for (let t = 0, lim = N * N * 3; t < lim && passes < 2; t++) {
      const p = pick(b, col, last);
      if (p) { b.play(p, col); if (amaf && !amaf[p]) amaf[p] = col; passes = 0; } else passes++;
      last = p; col = 3 - col;
    }
  }

  const node = (m, pv, pw) => ({ m, v: 0, w: 0, pv, pw, rv: 0, rw: 0, kids: null });
  function expand(b, col, last, forbid) {
    const kids = [], big = N > 9;
    for (let i = 0; i < b.ne; i++) {
      const p = b.emp[i];
      if (b.eye(p, col) || !b.legal(p, col) || (forbid && forbid.has(p))) continue;
      let pv = 10, pw = 5, cap = 0, save = 0;
      for (let j = 0; j < 4; j++) {
        const q = p + D4[j], k = b.c[q]; if (k !== 1 && k !== 2) continue;
        const h = b.head[q]; if (b.atari(h)) { if (k === col) save = Math.max(save, b.size[h]); else cap = Math.max(cap, b.size[h]); }
      }
      const libs = b.libsAfter(p, col);
      if (cap) { const a = cap > 1 ? 30 : 15; pv += a; pw += a; }
      if (save && libs > 1) { const a = save > 1 ? 25 : 10; pv += a; pw += a; }
      if (libs < 2) pv += cap ? 3 : 20;
      if (b.pat(p)) { pv += 10; pw += 10; }
      const x = p % W, y = p / W | 0;
      if (last) { const dx = Math.abs(x - last % W), dy = Math.abs(y - (last / W | 0)), d = dx + dy + Math.max(dx, dy), a = d < 4 ? 14 : d < 6 ? 8 : 0; pv += a; pw += a; }
      const ex = Math.min(x, N + 1 - x), ey = Math.min(y, N + 1 - y), line = Math.min(ex, ey);
      let alone = true;
      for (let dy = -3; alone && dy <= 3; dy++) for (let dx = Math.abs(dy) - 3; dx <= 3 - Math.abs(dy); dx++) {
        const X = x + dx, Y = y + dy; if (X > 0 && Y > 0 && X <= N && Y <= N && b.c[Y * W + X]) { alone = false; break; }
      }
      if (alone) {
        if (line < 3) pv += 12; else if (line === 3 || big && line === 4) { pv += 10; pw += 10; }
        if (big && line >= 3 && ex < 5 && ey < 5) { pv += 25; pw += 25; }
      }
      kids.push(node(p, pv, pw));
    }
    for (let i = kids.length - 1; i > 0; i--) { const j = rnd(i + 1), t = kids[i]; kids[i] = kids[j]; kids[j] = t; }
    kids.push(node(0, 10, kids.length ? 2 : 5));
    return kids;
  }
  function best(kids) {
    let r = null, top = -1;
    for (const k of kids) {
      const v = k.v + k.pv; let q = (k.w + k.pw) / v;
      if (k.rv) { const be = k.rv / (k.rv + v + k.rv * v / 3000); q = be * k.rw / k.rv + (1 - be) * q; }
      if (q > top) { top = q; r = k; }
    }
    return r;
  }

  // 큰 판 초반에는 빈 귀를 먼저 차지한다
  function corner(o) {
    if (o.n < 13 || o.passed) return -1;
    const n = o.n, r = n > 13 ? 7 : 5, free = [];
    for (const fx of [0, 1]) for (const fy of [0, 1]) {
      const at = (x, y) => (fy ? n - 1 - y : y) * n + (fx ? n - 1 - x : x);
      let empty = true;
      for (let y = 0; y < r; y++) for (let x = 0; x < r; x++) if (o.b[at(x, y)]) empty = false;
      if (empty) free.push([at(3, 3), at(3, 3), at(2, 3), at(3, 2)][rnd(4)]);
    }
    return free.length ? free[rnd(free.length)] : -1;
  }
  function think(o) {
    const open = corner(o);
    if (open >= 0) return { move: open, wr: .5, visits: 0, sims: 0, settled: false, lead: 0 };
    const root = load(o), b = new Board(), own = new Int32Array(MAX), amaf = new Uint8Array(MAX);
    const lastIn = o.last >= 0 ? inn(o.last) : 0, tree = node(0, 0, 0);
    tree.kids = expand(root, o.turn, lastIn, new Set(o.forbid.map(inn)));
    const end = Date.now() + o.ms; let sims = 0;
    while (sims < o.sims && (sims % 16 || Date.now() < end)) {
      b.copy(root); amaf.fill(0);
      let n = tree, col = o.turn, last = lastIn, passes = o.passed ? 1 : 0; const path = [tree];
      while (n.kids && passes < 2) {
        n = best(n.kids); path.push(n); last = n.m;
        if (last) { b.play(last, col); if (!amaf[last]) amaf[last] = col; passes = 0; } else passes++;
        col = 3 - col;
        if (!n.kids && n.v >= 6 && passes < 2) n.kids = expand(b, col, last);
      }
      playout(b, col, last, passes, amaf);
      const win = score(b, own) > o.komi ? 1 : 2; sims++;
      let c = o.turn;                       // path[i]의 자식을 고르는 쪽
      for (let i = 0; i < path.length; i++, c = 3 - c) {
        const q = path[i]; q.v++; if (win !== c) q.w++;   // 이 수를 둔 쪽(3-c)의 승리
        if (q.kids) for (const k of q.kids) if (k.m && amaf[k.m] === c) { k.rv++; if (win === c) k.rw++; }
      }
    }
    let m = tree.kids[0]; for (const k of tree.kids) if (k.v > m.v) m = k;
    let settled = true, lead = -o.komi;
    for (let i = 0; i < N * N; i++) { const v = own[inn(i)] / sims; if (Math.abs(v) < .88) settled = false; lead += v; }
    return { move: out(m.m), wr: m.v ? m.w / m.v : .5, visits: m.v, sims, settled, lead };
  }
  function estimate(o) {
    const root = load(o), b = new Board(), own = new Int32Array(MAX), k = o.sims;
    for (let i = 0; i < k; i++) { b.copy(root); playout(b, i & 1 ? 3 - o.turn : o.turn, 0, 0, null); score(b, own); }
    return { own: Array.from({ length: N * N }, (_, i) => own[inn(i)] / k) };
  }
  return { think, estimate, load, Board, out, inn };
}
