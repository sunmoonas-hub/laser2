/*
 * 빔프로젝터 사격용 일꾼(projlab.html). capture-worker.js와 laser-engine.js를 고치지 않고 그대로 쓰되,
 * 엔진에 넣는 V(빨강 쪽 색차)에서 회색(128)보다 낮은 값만 128로 올린다.
 *
 * 왜: 게임 화면에서는 파랑·초록 표적이 움직인다. 표적이 지나간 자리는 V가 낮았다가 회색으로 돌아오는데,
 * 엔진은 이것을 '빨강이 갑자기 올랐다'고 보았다(가짜 카메라 시험: 쏘지 않은 10초에 가짜 발 10개).
 * 레이저는 V가 128보다 높으므로 아래쪽을 잘라도 신호는 남는다.
 */
let api = null;
// capture-worker.js가 엔진을 불러와 self.LaserEngine에 넣는 순간 감싼다
Object.defineProperty(self, 'LaserEngine', {
  get: () => api,
  set: e => {
    api = Object.assign({}, e, { createEngine: (...a) => {
      const eng = e.createEngine(...a), push = eng.push;
      let c = null;
      eng.push = (ts, Y, V) => {
        if (!c) c = new Uint8Array(V.length);
        for (let i = 0; i < V.length; i++) c[i] = V[i] < 128 ? 128 : V[i];
        return push(ts, Y, c);
      };
      return eng;
    } });
  }
});
importScripts('capture-worker.js' + self.location.search);
