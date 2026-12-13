// 팩토리ONE © 2026 이상호 — 로그인 전 첫 화면 배경: 가상 산업단지 3D (해 질 녘, 천천히 돎)
function lg3Name() { var n = String((typeof S !== 'undefined' && S.co && S.co.name) || '').replace(/\(주\)|주식회사|\s/g, ''); return n.slice(0, 6) || '팩토리'; }
// three.js 0.160 (jsdelivr) 은 로그인 화면이 처음 열릴 때만 불러옴. 못 불러오면 그라데이션 배경만 남음.
// 실제 공장 위치·건물 모양과 다른 가상 그림입니다.
'use strict';
var LG3 = { on: false, raf: 0, ren: null, T: null, loading: false };
var LG3_URL = 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

function lg3dStop() {
  LG3.on = false; cancelAnimationFrame(LG3.raf);
  if (LG3.ren) { try { LG3.ren.dispose(); LG3.ren.forceContextLoss(); } catch (e) { } LG3.ren = null; }
  window.removeEventListener('resize', lg3dSize);
}
function lg3dStart(intro) {
  var cv = document.getElementById('lg3c'); if (!cv) return;
  if (!window.WebGLRenderingContext) return;
  if (LG3.T) { lg3dBuild(LG3.T, cv, intro); return; }
  if (LG3.loading) return; LG3.loading = true;
  import(libUrl(LG3_URL)).then(function (T) { LG3.T = T; LG3.loading = false; var c = document.getElementById('lg3c'); if (c) lg3dBuild(T, c, intro); })
    .catch(function () { LG3.loading = false; });
}
function lg3dSize() {
  if (!LG3.ren || !LG3.cam) return; var c = LG3.ren.domElement, w = c.clientWidth, h = c.clientHeight; if (!w || !h) return;
  LG3.ren.setSize(w, h, false); LG3.cam.aspect = w / h;
  LG3.cam.fov = w <= 900 ? 46 : 34; LG3.cam.updateProjectionMatrix();
}

// 글자 판 (간판)
function lg3Tex(T, txt, o) {
  o = o || {}; var w = o.w || 1024, h = o.h || 256, c = document.createElement('canvas'); c.width = w; c.height = h;
  var g = c.getContext('2d');
  if (o.bg) { g.fillStyle = o.bg; g.fillRect(0, 0, w, h); }
  if (o.bar) { g.fillStyle = o.bar; g.fillRect(0, h - h * 0.1, w, h * 0.1); }
  g.fillStyle = o.fg || '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = (o.wt || 800) + ' ' + (o.fs || Math.round(h * 0.56)) + 'px "Noto Sans KR", sans-serif';
  g.fillText(txt, w / 2, h * (o.y || 0.47));
  var t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t;
}
// 창 줄무늬 (불 켜진 창 / 꺼진 창 섞음)
function lg3Win(T, cols, rows, lit, seed) {
  var c = document.createElement('canvas'); c.width = cols * 16; c.height = rows * 32; var g = c.getContext('2d');
  var s = seed || 7, rnd = function () { s = (s * 16807) % 2147483647; return s / 2147483647; };
  g.fillStyle = '#0c1420'; g.fillRect(0, 0, c.width, c.height);
  for (var y = 0; y < rows; y++) for (var x = 0; x < cols; x++) {
    var on = rnd() < lit; g.fillStyle = on ? (rnd() < 0.7 ? '#ffd9a3' : '#fff1d6') : '#1d2a3a';
    g.fillRect(x * 16 + 2, y * 32 + 6, 12, 20);
  }
  var t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.magFilter = T.NearestFilter; return t;
}

function lg3dBuild(T, cv, intro) {
  lg3dStop();
  var ren;
  try { ren = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: 'low-power' }); } catch (e) { return; }
  ren.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  ren.outputColorSpace = T.SRGBColorSpace; ren.toneMapping = T.ACESFilmicToneMapping; ren.toneMappingExposure = 1.4;
  ren.shadowMap.enabled = true; ren.shadowMap.type = T.PCFSoftShadowMap;
  LG3.ren = ren;
  var sc = new T.Scene(); sc.fog = new T.Fog(0x1f2a3a, 300, 820);
  var cam = new T.PerspectiveCamera(34, 1, 1, 2000); LG3.cam = cam;
  lg3dSize(); window.addEventListener('resize', lg3dSize);

  // 빛: 하늘·땅 + 낮게 깔린 노을빛 + 차가운 반대편 빛
  sc.add(new T.HemisphereLight(0x9fb4d4, 0x2a2622, 1.15));
  var sun = new T.DirectionalLight(0xffb37d, 2.5); sun.position.set(-220, 120, 160); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); var sh = sun.shadow.camera; sh.left = -170; sh.right = 170; sh.top = 170; sh.bottom = -170; sh.near = 10; sh.far = 600; sun.shadow.bias = -0.0005;
  sc.add(sun);
  var rim = new T.DirectionalLight(0x7f9de0, 0.8); rim.position.set(200, 90, -180); sc.add(rim);

  var M = function (c, o) { o = o || {}; return new T.MeshStandardMaterial({ color: c, roughness: o.r != null ? o.r : 0.85, metalness: o.m || 0, emissive: o.e || 0x000000, emissiveIntensity: o.ei || 1, map: o.map || null, emissiveMap: o.em || null, transparent: !!o.op, opacity: o.op || 1 }); };
  var box = function (w, h, d, mat, x, y, z, par) { var m = new T.Mesh(new T.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; (par || sc).add(m); return m; };

  // 땅 · 산업단지 필지 · 도로
  var ground = new T.Mesh(new T.PlaneGeometry(2400, 2400), M(0x141b24, { r: 1 })); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; sc.add(ground);
  var parcel = M(0x223041, { r: 0.95 }), parcel2 = M(0x1d2938, { r: 0.95 }), lineM = M(0x8a96a6, { r: 0.6, e: 0x2a3340 });
  var BW = 150, BD = 120, RD = 22;   // 필지 크기, 도로 폭
  var s = 11, rnd = function () { s = (s * 16807) % 2147483647; return s / 2147483647; };
  var roofCols = [0x5c6876, 0x6b7583, 0x4f5b69, 0x77808c, 0x8a8f96], wallCols = [0x9aa3ae, 0xb3b8be, 0x8893a0, 0xa7adb5];
  for (var gx = -4; gx <= 4; gx++) for (var gz = -4; gz <= 4; gz++) {
    var cx = gx * (BW + RD), cz = gz * (BD + RD);
    var p = new T.Mesh(new T.BoxGeometry(BW, 0.6, BD), (gx + gz) % 2 ? parcel : parcel2); p.position.set(cx, 0.3, cz); p.receiveShadow = true; sc.add(p);
    // 도로 가운데 점선
    for (var k = -BW / 2; k < BW / 2; k += 12) { var dl = new T.Mesh(new T.BoxGeometry(5, 0.1, 0.5), lineM); dl.position.set(cx + k + 3, 0.06, cz + BD / 2 + RD / 2); sc.add(dl); }
    for (var q = -BD / 2; q < BD / 2; q += 12) { var dl2 = new T.Mesh(new T.BoxGeometry(0.5, 0.1, 5), lineM); dl2.position.set(cx + BW / 2 + RD / 2, 0.06, cz + q + 3); sc.add(dl2); }
    if (gx === 0 && gz === 0) continue;   // 가운데는 우리 공장
    // 이웃 공장 1~2동 (낮고 차분한 색)
    var nb = 1 + (rnd() < 0.45 ? 1 : 0);
    for (var b = 0; b < nb; b++) {
      var w = 50 + rnd() * 55, d = 36 + rnd() * 40, h = 8 + rnd() * 9;
      var ox = nb === 2 ? (b ? 1 : -1) * (BW / 4 - 4) : (rnd() - 0.5) * 20;
      if (nb === 2) w = Math.min(w, BW / 2 - 14);
      var bx = cx + ox, bz = cz + (rnd() - 0.5) * 16;
      box(w, h, d, M(wallCols[Math.floor(rnd() * wallCols.length)], { r: 0.8 }), bx, h / 2 + 0.6, bz);
      if (rnd() < 0.55) {   // 박공 지붕
        var gs = new T.Shape(); gs.moveTo(-w / 2 - 1, 0); gs.lineTo(w / 2 + 1, 0); gs.lineTo(0, 5 + rnd() * 3); gs.lineTo(-w / 2 - 1, 0);
        var rg = new T.Mesh(new T.ExtrudeGeometry(gs, { depth: d + 2, bevelEnabled: false }), M(roofCols[Math.floor(rnd() * roofCols.length)], { r: 0.7, m: 0.2 }));
        rg.position.set(bx, h + 0.6, bz - d / 2 - 1); rg.castShadow = true; rg.receiveShadow = true; sc.add(rg);
      } else box(w + 0.6, 0.8, d + 0.6, M(roofCols[Math.floor(rnd() * roofCols.length)], { r: 0.75, m: 0.2 }), bx, h + 1, bz);
      if (rnd() < 0.6) { var wm = M(0x000000, { e: 0xffcf8f, ei: 0.9 }); box(w * 0.7, 1.1, 0.3, wm, bx, h * 0.62, bz + d / 2 + 0.2).castShadow = false; }
    }
  }

  // ---------- 우리 공장 (가운데 필지) ----------
  var C = new T.Group(); sc.add(C);
  var pave = box(BW - 6, 0.3, BD - 6, M(0x2c3a4c, { r: 0.9 }), 0, 0.75, 0, C); pave.castShadow = false;
  // 생산동: 밝은 회색 벽 + 세로 골판 + 톱날 지붕(북쪽 유리)
  var HW = 92, HD = 54, HH = 13, hx = 18, hz = -18;
  var wallM = M(0xdfe3e8, { r: 0.55, m: 0.1 }), ribM = M(0xc7ccd3, { r: 0.5, m: 0.2 }), navyM = M(0x1e2a38, { r: 0.5, m: 0.2 }), accM = M(0xc2410c, { r: 0.45, e: 0x5a1a04, ei: 0.35 });
  box(HW, HH, HD, wallM, hx, HH / 2 + 0.9, hz, C);
  for (var i = -HW / 2 + 3; i < HW / 2; i += 4) { box(0.5, HH - 1.5, 0.4, ribM, hx + i, HH / 2 + 0.6, hz + HD / 2 + 0.2, C).castShadow = false; }
  box(HW + 0.4, 2.2, HD + 0.4, navyM, hx, 1.1 + 0.9, hz, C);              // 아래 띠
  box(HW + 0.6, 0.9, 0.5, accM, hx, HH + 0.5, hz + HD / 2 + 0.3, C);        // 위 주황 띠
  var tooth = 6, tw = HW / tooth, glassLit = M(0x223044, { r: 0.2, m: 0.5, e: 0xffd59a, ei: 1.1 }); glassLit.side = T.DoubleSide;
  for (var j = 0; j < tooth; j++) {
    var ts = new T.Shape(); ts.moveTo(0, 0); ts.lineTo(tw, 0); ts.lineTo(tw, 6.5); ts.lineTo(0, 0);
    var tm = new T.Mesh(new T.ExtrudeGeometry(ts, { depth: HD, bevelEnabled: false }), M(0x9aa5b2, { r: 0.45, m: 0.35 }));
    tm.position.set(hx - HW / 2 + j * tw, HH + 0.9, hz - HD / 2); tm.castShadow = true; tm.receiveShadow = true; C.add(tm);
    var gl = new T.Mesh(new T.PlaneGeometry(HD - 1, 5.6), glassLit); gl.rotation.y = -Math.PI / 2; gl.position.set(hx - HW / 2 + (j + 1) * tw + 0.05, HH + 0.9 + 3.2, hz); C.add(gl);
  }
  // 하역장: 문 3개(불 켜짐) + 차양
  var doorM = M(0x0e1520, { e: 0xffe1b0, ei: 0.75 });
  for (var dd = 0; dd < 3; dd++) box(7, 6.5, 0.3, doorM, hx + 14 + dd * 11, 4.2, hz + HD / 2 + 0.35, C).castShadow = false;
  box(40, 0.6, 7, navyM, hx + 25, 8.4, hz + HD / 2 + 3.6, C);
  // 사무동: 짙은 유리 + 층마다 불빛 + 주황 세로 날개 + 옥상 간판
  var OW = 36, OD = 18, OF = 5, FH = 4.2, ox2 = -44, oz2 = 22, OH = OF * FH;
  var glassM = M(0x22364d, { r: 0.12, m: 0.8 });
  box(OW, OH, OD, glassM, ox2, OH / 2 + 0.9, oz2, C);
  var winTex = lg3Win(T, 24, OF, 0.62, 5), winM = new T.MeshStandardMaterial({ color: 0x0c1420, emissive: 0xffffff, emissiveMap: winTex, emissiveIntensity: 1.15, roughness: 0.3, metalness: 0.4, map: winTex });
  var wf = new T.Mesh(new T.PlaneGeometry(OW - 2, OH - 1.5), winM); wf.position.set(ox2, OH / 2 + 1.2, oz2 + OD / 2 + 0.06); C.add(wf);
  var winTex2 = lg3Win(T, 12, OF, 0.5, 9), winM2 = winM.clone(); winM2.emissiveMap = winTex2; winM2.map = winTex2;
  var wf2 = new T.Mesh(new T.PlaneGeometry(OD - 2, OH - 1.5), winM2); wf2.rotation.y = -Math.PI / 2; wf2.position.set(ox2 - OW / 2 - 0.06, OH / 2 + 1.2, oz2); C.add(wf2);
  for (var f = 1; f <= OF; f++) box(OW + 0.8, 0.45, OD + 0.8, M(0xd5dae0, { r: 0.4, m: 0.3 }), ox2, f * FH + 0.9, oz2, C);   // 층 띠
  box(2.2, OH + 4, 2.2, accM, ox2 + OW / 2 - 1.1, (OH + 4) / 2 + 0.9, oz2 + OD / 2 + 0.6, C);   // 주황 날개
  box(OW + 1, 1.2, OD + 1, navyM, ox2, OH + 1.5, oz2, C);                                     // 옥상 테
  var signM = new T.MeshStandardMaterial({ map: lg3Tex(T, lg3Name(), { bg: '#1E2A38', bar: '#C2410C' }), emissive: 0xffffff, emissiveMap: lg3Tex(T, lg3Name(), { bg: '#000', fg: '#fff' }), emissiveIntensity: 0.9, roughness: 0.5 });
  var sign = new T.Mesh(new T.BoxGeometry(22, 5.5, 0.6), [navyM, navyM, navyM, navyM, signM, navyM]); sign.position.set(ox2 - 4, OH + 5.4, oz2 + OD / 2 - 1.5); sign.castShadow = true; C.add(sign);
  box(0.5, 3, 0.5, navyM, ox2 - 12, OH + 2.8, oz2 + OD / 2 - 1.8, C); box(0.5, 3, 0.5, navyM, ox2 + 4, OH + 2.8, oz2 + OD / 2 - 1.8, C);
  // 연결 통로 · 출입 차양
  box(14, 4, 6, glassM, ox2 + OW / 2 + 7, 6, oz2 - 4, C);
  box(12, 0.5, 6, navyM, ox2 - 6, 4.6, oz2 + OD / 2 + 3, C);
  // 정문 표석
  var gsign = new T.Mesh(new T.BoxGeometry(14, 2.6, 1.2), [navyM, navyM, navyM, navyM, new T.MeshStandardMaterial({ map: lg3Tex(T, lg3Name(), { bg: '#2a3442', fg: '#f3f1ea', fs: 130 }), roughness: 0.6 }), navyM]);
  gsign.position.set(-52, 2.2, BD / 2 - 6); gsign.castShadow = true; C.add(gsign);
  // 주차장 줄·차
  for (var pk = 0; pk < 14; pk++) { var pl = new T.Mesh(new T.BoxGeometry(0.3, 0.05, 6), lineM); pl.position.set(-8 + pk * 3.2, 0.95, 40); C.add(pl); }
  var carCols = [0xe9ecef, 0x2b2f36, 0x8d97a3, 0x9c2b1f, 0xdfe3e7, 0x30455e, 0xb8bec6];
  for (var cr = 0; cr < 11; cr++) { if (cr === 4 || cr === 8) continue; var cc = M(carCols[cr % carCols.length], { r: 0.3, m: 0.6 }); box(2.1, 1.3, 4.4, cc, -6.4 + cr * 3.2, 1.6, 40, C); box(1.8, 0.8, 2.4, M(0x1a2230, { r: 0.1, m: 0.7 }), -6.4 + cr * 3.2, 2.6, 40.2, C); }
  // 지게차·화물차 (하역장 앞)
  box(3, 3.4, 9, M(0xf2f2ee, { r: 0.5 }), hx + 25, 2.6, hz + HD / 2 + 13, C); box(3, 2.6, 2.6, accM, hx + 25, 2.2, hz + HD / 2 + 19, C);
  // 나무 (단지 둘레)
  var trunk = M(0x3b2f27), leafs = [M(0x2f4a3a, { r: 0.9 }), M(0x38563f, { r: 0.9 }), M(0x284034, { r: 0.9 })];
  var tree = function (x, z, sz) {
    var t1 = new T.Mesh(new T.CylinderGeometry(0.25, 0.35, 2.4), trunk); t1.position.set(x, 2, z); t1.castShadow = true; C.add(t1);
    var lf = new T.Mesh(new T.IcosahedronGeometry(sz, 0), leafs[Math.floor(rnd() * 3)]); lf.position.set(x, 3.2 + sz, z); lf.castShadow = true; lf.rotation.y = rnd() * 3; C.add(lf);
  };
  for (var tt = -BW / 2 + 6; tt <= BW / 2 - 6; tt += 9) { tree(tt, BD / 2 - 3, 2 + rnd() * 1.2); tree(tt, -BD / 2 + 3, 1.8 + rnd() * 1.2); }
  for (var tz = -BD / 2 + 12; tz <= BD / 2 - 12; tz += 10) { tree(-BW / 2 + 3, tz, 1.8 + rnd()); tree(BW / 2 - 3, tz, 1.8 + rnd()); }
  // 가로등 (빛 알갱이)
  var lampM = M(0x000000, { e: 0xffd9a0, ei: 2.2 });
  for (var lx = -BW / 2; lx <= BW / 2; lx += 25) {
    box(0.3, 7, 0.3, navyM, lx, 4, BD / 2 + 4, sc); var lb = new T.Mesh(new T.SphereGeometry(0.6, 8, 8), lampM); lb.position.set(lx, 7.6, BD / 2 + 4); sc.add(lb);
  }
  var warm = new T.PointLight(0xffc98c, 900, 120, 2); warm.position.set(-30, 18, 50); sc.add(warm);

  // 위치 표시 핀 (가상 지도 느낌)
  var pinG = new T.Group(); pinG.position.set(ox2 - 4, OH + 13, oz2); sc.add(pinG);
  var pinM = M(0xc2410c, { r: 0.35, m: 0.1, e: 0x7a2508, ei: 0.6 });
  var ph = new T.Mesh(new T.SphereGeometry(3, 24, 16), pinM); ph.position.y = 4; pinG.add(ph);
  var pc = new T.Mesh(new T.ConeGeometry(2.55, 6.5, 24), pinM); pc.rotation.x = Math.PI; pc.position.y = -0.2; pinG.add(pc);
  var pd = new T.Mesh(new T.SphereGeometry(1.2, 16, 12), M(0xffffff, { e: 0xffffff, ei: 0.6 })); pd.position.set(0, 4, 0); pd.scale.set(1, 1, 1); pinG.add(pd);
  var ringM = new T.MeshBasicMaterial({ color: 0xff7a3d, transparent: true, opacity: 0.6, depthWrite: false });
  var ring = new T.Mesh(new T.RingGeometry(8, 9.2, 48), ringM); ring.rotation.x = -Math.PI / 2; ring.position.set(ox2 - 4, 1.1, oz2); sc.add(ring);
  var ring2 = ring.clone(); ring2.material = ringM.clone(); sc.add(ring2);
  // 단지 경계 (주황 점선 느낌의 얇은 선)
  var edge = new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(BW - 4, 0.1, BD - 4)), new T.LineBasicMaterial({ color: 0xff8a4c, transparent: true, opacity: 0.55 })); edge.position.y = 1.2; sc.add(edge);

  // 카메라: 단지 둘레를 천천히 돎 · 마우스 따라 살짝 움직임
  var calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var mx = 0, my = 0; var mv = function (e) { mx = (e.clientX / innerWidth - 0.5); my = (e.clientY / innerHeight - 0.5); };
  window.addEventListener('pointermove', mv, { passive: true });
  var t0 = performance.now(), target = new T.Vector3(-6, 10, 4);
  LG3.on = true;
  var loop = function (now) {
    if (!LG3.on || !document.getElementById('lg3c')) { window.removeEventListener('pointermove', mv); lg3dStop(); return; }
    LG3.raf = requestAnimationFrame(loop);
    if (document.hidden) return;
    var tt2 = (now - t0) / 1000, a = 0.75 + (calm ? 0 : tt2 * 0.045);
    if (intro) {   // 시작 인트로: 높은 하늘에서 내려오며 단지를 반 바퀴 돌아 정면으로 (약 5초)
      var k = Math.min(1, tt2 / 5.2), e = 1 - Math.pow(1 - k, 3);
      var ia = -1.2 + e * 2.05, iR = 520 - e * 330, iy = 330 - e * 250;
      cam.position.set(Math.cos(ia) * iR, iy, Math.sin(ia) * iR);
      cam.lookAt(target.x, target.y + (1 - e) * 10, target.z);
    } else {
    var narrow = innerWidth <= 900, R = narrow ? 250 : 210;
    cam.position.set(Math.cos(a) * R + mx * 30, (narrow ? 135 : 98) - my * 16, Math.sin(a) * R);
    var off = narrow ? 0 : 40;   // 컴퓨터: 단지가 왼쪽에 오게 (오른쪽은 로그인 칸)
    var up = narrow ? 95 : 0;   // 휴대폰: 단지가 화면 위쪽(로그인 칸 위)에 오게
    cam.lookAt(target.x + Math.sin(a) * off + Math.cos(a) * up, target.y, target.z - Math.cos(a) * off + Math.sin(a) * up);
    }
    pinG.position.y = OH + 13 + Math.sin(tt2 * 1.6) * 1.4; pinG.rotation.y = tt2 * 0.6;
    var k1 = (tt2 * 0.5) % 1, k2 = (tt2 * 0.5 + 0.5) % 1;
    ring.scale.setScalar(1 + k1 * 2.2); ring.material.opacity = 0.65 * (1 - k1);
    ring2.scale.setScalar(1 + k2 * 2.2); ring2.material.opacity = 0.65 * (1 - k2);
    ren.render(sc, cam);
  };
  LG3.raf = requestAnimationFrame(loop);
  setTimeout(function () { cv.classList.add('on'); }, 60);
}
