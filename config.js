/*
 * LASER MATCH 설정 파일
 * index.html(사대 태블릿)과 live.html(관전 크롬북)이 함께 읽어 가는 파일입니다.
 * 처음 한 번만 아래 주소를 넣어 깃허브에 올리면, 다른 파일을 고쳐도 다시 넣을 필요가 없어요.
 * (index.html, live.html과 같은 폴더에 올려 주세요)
 */
// ── Firebase 연결 주소 고정 (모든 페이지가 Firebase보다 먼저 이 파일을 읽으므로 여기서 한 번에 처리) ──
// Firebase 실시간 DB는 처음 연결하면 서버가 알려 준 내부 주소(s-gke-apse1-nssi4-0.asia-southeast1.firebasedatabase.app)를
// 기기에 저장해 두고(localStorage 'firebase:host:…') 다음부터 그 주소로 바로 연결한다. 또 웹소켓이 한 번 실패하면
// 'firebase:previous_websocket_failure'를 남기고 다음부터 롱 폴링으로 먼저 연결한다.
// 학교 망(2026-11-30 점검)에서는 원래 주소는 열리지만 이 내부 주소는 보안 연결(TLS)이 실패했다. 그래서 첫 연결 뒤로는
// 내부 주소 → 실패 → 롱 폴링(이것도 내부 주소로 가고, 요즘 크롬에선 스크립트가 막힘) → 실패를 되풀이하며 쓰기 응답이 오지 않았다.
// → 두 기록을 지우고 앞으로도 저장하지 못하게 해서, 항상 원래 주소로 웹소켓 연결을 하게 한다.
//   (연결 중에 내부 주소로 옮기려다 실패해도 SDK가 원래 주소로 되돌아가 다시 연결한다)
(function(){try{
  var ls=window.localStorage;if(!ls)return;
  var bad=function(k){k=String(k);return k==='firebase:previous_websocket_failure'||k.indexOf('firebase:host:')===0};
  for(var i=ls.length-1;i>=0;i--){var k=ls.key(i);if(k&&bad(k)){ls.removeItem(k);window.__fbWsFlagCleared=true}}
  var orig=Storage.prototype.setItem;
  Storage.prototype.setItem=function(k,v){if(this===ls&&bad(k))return;return orig.call(this,k,v)};
}catch(e){}})();
window.LASER_CONFIG = {
  // ★ 기존 감일고 레이저 사격 시스템(Apps Script) 웹앱의 /exec 주소
  APPS_SCRIPT_URL: 'https://script.google.com/macros/s/AKfycbxFR3r_0IBj335qmebcyng187aj7yuYYtDn79pZyIDkld8X5c3xWFo6rQrIp7_dHu57/exec',

  // 교내 리그전(학급 릴레이)이 쓰는 Firebase 경로. 수업용 경로(lanes/cmds/results)와 섞이지 않게 따로 둔다.
  // 시험하는 동안은 'league_test', 실제 대회 날에는 'league'로 바꾼다(control.html·board.html·index.html이 함께 읽음).
  LEAGUE_ROOT: 'league_test',

  // 실시간 통신(Firebase) 설정
  FIREBASE: {
    apiKey: "AIzaSyBe8XGq4Vz-e0HrvRrxV8uyyiE10ozBEvc",
    authDomain: "laser-9893f.firebaseapp.com",
    databaseURL: "https://laser-9893f-default-rtdb.asia-southeast1.firebasedatabase.app",
    projectId: "laser-9893f",
    storageBucket: "laser-9893f.firebasestorage.app",
    messagingSenderId: "790272136984",
    appId: "1:790272136984:web:304af6db9ff926f71bb06d"
  }
};
