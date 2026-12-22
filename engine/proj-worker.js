/*
 * 빔프로젝터 사격용 일꾼(projlab.html). capture-worker.js와 laser-engine.js를 고치지 않고 그대로 쓰되,
 * ① 엔진에 넣는 V(빨강 쪽 색차)에서 회색(128)보다 낮은 값만 128로 올리고, ② 2인용 게임 중에는 화면 좌우를 따로 읽는다.
 *
 * ① 왜: 게임 화면에서는 파랑·초록 표적이 움직인다. 표적이 지나간 자리는 V가 낮았다가 회색으로 돌아오는데,
 * 엔진은 이것을 '빨강이 갑자기 올랐다'고 보았다(가짜 카메라 시험: 쏘지 않은 10초에 가짜 발 10개).
 * 레이저는 V가 128보다 높으므로 아래쪽을 잘라도 신호는 남는다.
 *
 * ② 왜: 엔진은 한 사로에 한 명이라고 보고, 한 장면에서 가장 밝은 빛 하나만 고르고 한 발 뒤 120ms는 새 빛을 무시한다.
 * 둘이 거의 동시에 쏘면 한 발이 사라진다. 그래서 가운데 선으로 나눠 반쪽마다 엔진을 하나씩 돌린다(넓이가 반씩이라 계산량은 비슷).
 * 1인용은 예전처럼 엔진 하나로 화면 전체를 읽는다.
 *   opts.mid = [a,b,c]: 카메라 좌표에서 a*x+b*y+c < 0 이면 게임 화면의 왼쪽 절반
 *   {cmd:'players', n}: 1 | 2. 바뀌면 엔진을 새로 만든다(처음 4장면은 배경만 잡으므로 셋을 세는 동안 바꾼다)
 */
let api = null, players = 1;
// capture-worker.js가 엔진을 불러와 self.LaserEngine에 넣는 순간 감싼다
Object.defineProperty(self, 'LaserEngine', {
  get: () => api,
  set: e => { api = Object.assign({}, e, { createEngine: (w, h, target, opts) => projEngine(e, w, h, target, opts || {}) }); }
});
function projEngine(E, w, h, target, opts) {
  const hw = w >> 1, mid = opts.mid, old = {};
  let parts = null, made = 0, last = null;
  const add = (to, s) => { for (const k in s) to[k] = (to[k] || 0) + s[k]; return to; };
  function part(x0, x1, side) {
    const pw = x1 - x0, ph = pw >> 1, Y = new Uint8Array(pw * h), V = new Uint8Array(ph * (h >> 1)).fill(128);
    // 줄마다 이 엔진이 볼 구간[from, to). 색차 칸(2x2)이 갈라지지 않게 두 줄씩 같은 짝수 자리에서 나눈다.
    const span = new Int32Array(h);
    for (let y = 0; y < h; y++) span[y] = side < 0 ? 0 : Math.max(x0, Math.min(x1, Math.round(-(mid[1] * (y & ~1) + mid[2]) / mid[0]) & ~1));
    return { x0, side, Y, V, pw, ph, span, eng: E.createEngine(pw, h, Object.assign({}, target, { cx: target.cx - x0 }), opts) };
  }
  function build() {
    if (parts) for (const p of parts) add(old, p.eng.stats());
    made = players; last = null;
    if (players === 2 && mid) {
      const a = -mid[2] / mid[0], b = -(mid[1] * h + mid[2]) / mid[0], in0 = x => Math.max(64, Math.min(w - 64, x));
      parts = [part(0, in0(Math.ceil(Math.max(a, b)) + 2 & ~1), 0), part(in0(Math.floor(Math.min(a, b)) - 2 & ~1), w, 1)];
    } else parts = [part(0, w, -1)];
  }
  function push(ts, Y, V) {
    if (made !== players) build();
    const out = [];
    for (const p of parts) {
      for (let y = 0; y < h; y++) {
        const f = p.side === 1 ? p.span[y] : p.x0, t = p.side === 0 ? p.span[y] : p.x0 + p.pw;
        p.Y.set(Y.subarray(y * w + f, y * w + t), y * p.pw + f - p.x0);
        if (!(y & 1)) { const r = y >> 1; for (let i = f >> 1; i < t >> 1; i++) { const v = V[r * hw + i]; p.V[r * p.ph + i - (p.x0 >> 1)] = v < 128 ? 128 : v; } }
      }
      for (const s of p.eng.push(ts, p.Y, p.V)) { s.x += p.x0; s.cx += p.x0; s.side = p.side; out.push(s); }
    }
    if (parts.length === 1) return out;
    // 가운데 선에 걸친 한 발은 양쪽에서 한 번씩 나온다 → 거의 같은 때·같은 자리면 하나로. 시작점(아래쪽)을 남긴다.
    out.sort((a, b) => b.y - a.y);
    return out.filter(s => { const dup = last && last.side !== s.side && Math.abs(s.ts - last.ts) < 50 && Math.hypot(s.x - last.x, s.y - last.y) < 24; if (!dup) last = s; return !dup; });
  }
  build();
  return { push, setTarget: t => { target = t; build(); }, scoreAt: (x, y) => parts[0].eng.scoreAt(x - parts[0].x0, y), stats: () => parts.reduce((s, p) => add(s, p.eng.stats()), Object.assign({}, old)), options: opts };
}
importScripts('capture-worker.js' + self.location.search);
const inner = self.onmessage;
self.onmessage = e => { if (e.data.cmd === 'players') players = e.data.n === 2 ? 2 : 1; else inner(e); };
