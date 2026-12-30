// 지식그물: 노트, 직원, 학생, 태그를 점과 선으로 그린다. 같은 목록이 왼쪽에 글로도 있다
const INK = { pencil: '#e2452f', stairs: '#14a3a3', scissors: '#8d63dc', bubble: '#4a78ea', book: '#ef7d22', lens: '#d9437f', letter: '#a8925c', eraser: '#2f9be0', palette: '#c98549', bell: '#d9791a', clock: '#1b8f8f', ball: '#c23c74', cup: '#7a4fc9' };
const Net = (() => {
  const cv = $('cv'), g = cv.getContext('2d'), calm = matchMedia('(prefers-reduced-motion:reduce)');
  let nodes = [], edges = [], by = new Map(), v = { x: 0, y: 0, k: 1 }, heat = 0, hot = null, raf = 0, W = 0, H = 0, fresh = true, C = {}, match = null;
  const imgs = {};
  function img(art) {
    if (!ART[art]) art = 'pencil';
    if (!imgs[art]) { const i = imgs[art] = new Image(); i.onload = () => { i.ok = true; wake(0); }; i.src = 'data:image/svg+xml,' + encodeURIComponent(pic(art, 'xmlns="http://www.w3.org/2000/svg" width="96" height="96"')); }
    return imgs[art];
  }
  // 캔버스는 CSS 변수를 모르므로 실제 색을 읽어 온다
  function colors() { const p = document.createElement('i'); document.body.append(p); for (const n of ['bg', 'ink', 'soft', 'line', 'field']) { p.style.color = `var(--${n})`; C[n] = getComputedStyle(p).color; } p.remove(); }
  function build() {
    const was = by; by = new Map(); edges = [];
    const add = (id, type, label, extra) => { if (!by.has(id)) { const o = was.get(id); by.set(id, { id, type, label, deg: 0, near: new Set(), x: o?.x, y: o?.y, vx: 0, vy: 0, ...extra }); } return by.get(id); };
    const seen = new Set(), join = (a, b, kind) => { const key = a.id < b.id ? a.id + ' ' + b.id : b.id + ' ' + a.id; if (a === b || seen.has(key)) return; seen.add(key); edges.push({ a, b, kind }); a.deg++; b.deg++; a.near.add(b); b.near.add(a); };
    const list = rows('saved').slice(0, 400), names = new Map(list.map(n => [norm(cleanTitle(n.title)), n.id]));
    for (const n of list) add('n/' + n.id, 'note', n.title, { ref: n.id, kind: n.kind, color: INK[staffOf(n.staff).art] || INK.pencil });
    for (const n of list) {
      const me = by.get('n/' + n.id);
      for (const t of linksIn(n.text)) { const to = names.get(norm(cleanTitle(t))); if (to) join(me, by.get('n/' + to), 'link'); }
      if (S.show.staff) { const s = staffOf(n.staff); join(me, add('s/' + s.id, 'staff', s.name, { ref: s.id, art: s.art }), 'staff'); }
      if (S.show.kid) for (const i of n.kids || []) if (box.students.has(i)) join(me, add('k/' + i, 'kid', box.students.get(i).alias, { ref: i }), 'kid');
      if (S.show.tag) for (const t of n.tags || []) join(me, add('t/' + t, 'tag', '#' + t, { ref: t }), 'tag');
    }
    nodes = [...by.values()];
    nodes.forEach((n, i) => { n.r = n.type === 'staff' ? 22 : n.type === 'note' ? (n.kind === 'hub' ? 17 : 8 + Math.min(7, n.deg)) : 6; if (n.x == null) { const p = [...n.near].find(m => m.x != null), a = i * 2.4, d = p ? 60 : 26 * Math.sqrt(i + 1); n.x = (p?.x || 0) + d * Math.cos(a); n.y = (p?.y || 0) + d * Math.sin(a); fresh ||= !p; } });
    hot = hot && by.get(hot.id) || null;
    if (calm.matches || fresh) { heat = 1; for (let i = 0; i < 260; i++) step(); }
    wake(calm.matches ? 0 : 0.5);
  }
  function step() {
    for (let i = 0; i < nodes.length; i++) {
      const a = nodes[i];
      for (let j = i + 1; j < nodes.length; j++) {
        const b = nodes[j]; let dx = a.x - b.x, dy = a.y - b.y; const d2 = Math.max(80, dx * dx + dy * dy); if (d2 > 160000) continue;
        const f = (a.type === 'staff' && b.type === 'staff' ? 9000 : a.type === 'note' && b.type === 'note' ? 11000 : 3600) * heat / d2, d = Math.sqrt(d2); dx = dx / d * f || 0.1; dy = dy / d * f || 0.1; a.vx += dx; a.vy += dy; b.vx -= dx; b.vy -= dy;
      }
      a.vx -= a.x * 0.012 * heat; a.vy -= a.y * 0.016 * heat;
    }
    for (const { a, b, kind } of edges) { const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, f = (d - (kind === 'link' ? 135 : 115)) / d * (kind === 'link' ? 0.09 : 0.045) * heat; a.vx += dx * f; a.vy += dy * f; b.vx -= dx * f; b.vy -= dy * f; }
    for (const n of nodes) { if (n.held) { n.vx = n.vy = 0; continue; } n.x += n.vx = Math.max(-30, Math.min(30, n.vx * 0.62)); n.y += n.vy = Math.max(-30, Math.min(30, n.vy * 0.62)); }
    heat *= 0.985;
  }
  function wake(h) { heat = Math.max(heat, h); if (!raf) raf = requestAnimationFrame(frame); }
  function frame() { raf = 0; if (!W) return; if (heat > 0.02) step(); draw(); if (heat > 0.02) raf = requestAnimationFrame(frame); }
  function draw() {
    const d = devicePixelRatio || 1, X = n => n.x * v.k + v.x, Y = n => n.y * v.k + v.y, z = Math.max(0.55, Math.min(1.5, v.k));
    g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, W, H);
    const lit = n => hot ? n === hot || hot.near.has(n) : !match || match.has(n.id);
    for (const e of edges) { const on = lit(e.a) && lit(e.b) && (!hot || e.a === hot || e.b === hot); g.globalAlpha = on ? 1 : 0.18; g.strokeStyle = hot && on ? C.ink : e.kind === 'link' ? C.soft : C.line; g.lineWidth = e.kind === 'link' ? 2 : 1.5; g.beginPath(); g.moveTo(X(e.a), Y(e.a)); g.lineTo(X(e.b), Y(e.b)); g.stroke(); }
    g.textAlign = 'center'; g.lineJoin = 'round';
    for (const n of nodes) {
      const x = X(n), y = Y(n), on = lit(n), r = n.r * z; g.globalAlpha = on ? 1 : 0.18;
      if (n.type === 'staff') { const i = img(n.art); g.fillStyle = C.bg; g.beginPath(); g.arc(x, y, r + 4, 0, 7); g.fill(); g.strokeStyle = C.line; g.lineWidth = 1.5; g.stroke(); if (i.ok) g.drawImage(i, x - r * 0.86, y - r * 0.86, r * 1.72, r * 1.72); }
      else if (n.type === 'note') { g.fillStyle = n.color; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); if (n.kind === 'hub') { g.strokeStyle = n.color; g.lineWidth = 3; g.beginPath(); g.arc(x, y, r + 5, 0, 7); g.stroke(); } if (n.kind === 'mem') { g.fillStyle = C.bg; g.beginPath(); g.arc(x, y, r * 0.45, 0, 7); g.fill(); g.beginPath(); g.arc(x, y, r, 0, 7); } if (n === hot || n.ref === S.note) { g.strokeStyle = C.ink; g.lineWidth = 3; g.stroke(); } }
      else if (n.type === 'kid') { g.fillStyle = C.ink; g.fillRect(x - r, y - r, r * 2, r * 2); }
      else { g.fillStyle = C.soft; g.beginPath(); g.arc(x, y, r * 0.8, 0, 7); g.fill(); }
    }
    // 이름은 점을 다 그린 뒤에 써서 가려지지 않게 한다
    // 겹치면 덜 중요한 이름을 숨긴다. 점에 올리거나 넓히면 나온다
    const near = n => hot && lit(n), rank = n => n === hot ? 0 : n.ref === S.note && n.type === 'note' ? 1 : near(n) ? 2 : n.kind === 'hub' ? 3 : n.type === 'note' ? 4 : n.type === 'tag' ? 6 : 5, put1 = [];
    for (const n of [...nodes].sort((a, b) => rank(a) - rank(b))) {
      const x = X(n), y = Y(n), on = lit(n), r = n.r * z; g.globalAlpha = on ? 1 : 0.18;
      if (v.k < 0.5 && n.type === 'note' && !(hot && on)) continue;
      const t = n === hot || n.label.length < 17 ? n.label : n.label.slice(0, 15) + '…';
      g.font = `${n.kind === 'hub' ? 800 : n.type === 'note' ? 600 : n.type === 'tag' ? 400 : 800} 13px "Gothic A1","Malgun Gothic",sans-serif`; g.strokeStyle = C.bg; g.lineWidth = 4; g.fillStyle = n.type === 'tag' ? C.soft : C.ink;
      const ty = y + r + (n.type === 'staff' ? 19 : 15); const w = g.measureText(t).width / 2 + 3; if (rank(n) > 1 && put1.some(b => Math.abs(b.y - ty) < 15 && Math.abs(b.x - x) < b.w + w)) continue; put1.push({ x, y: ty, w });
      g.strokeText(t, x, ty); g.fillText(t, x, ty);
    }
    g.globalAlpha = 1;
  }
  function fit() {
    if (!nodes.length || !W) return;
    const xs = nodes.map(n => n.x), ys = nodes.map(n => n.y), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    v.k = Math.max(0.25, Math.min(1.5, (W - 130) / (x1 - x0 || 1), (H - 150) / (y1 - y0 || 1))); v.x = W / 2 - (x0 + x1) / 2 * v.k; v.y = H / 2 - (y0 + y1) / 2 * v.k; wake(0);
  }
  function zoom(f, x = W / 2, y = H / 2) { const k = Math.max(0.2, Math.min(4, v.k * f)); v.x = x - (x - v.x) * k / v.k; v.y = y - (y - v.y) * k / v.k; v.k = k; wake(0); }
  function size() {
    const b = cv.getBoundingClientRect(); if (!b.width) { W = 0; return; }
    const first = !W || fresh; W = b.width; H = b.height; cv.width = W * devicePixelRatio; cv.height = H * devicePixelRatio; if (first) { fit(); if (nodes.length) fresh = false; } wake(0);
  }
  const at = (x, y) => { let best = null, bd = 1e9; for (const n of nodes) { const d = Math.hypot(n.x * v.k + v.x - x, n.y * v.k + v.y - y) - n.r * Math.max(0.55, Math.min(1.5, v.k)); if (d < 12 && d < bd) { bd = d; best = n; } } return best; };
  const pts = new Map(); let grab = null, moved = 0, gap = 0;
  const pos = e => { const b = cv.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
  cv.onpointerdown = e => { const p = pos(e); pts.set(e.pointerId, p); cv.setPointerCapture(e.pointerId); if (pts.size === 1) { grab = at(...p); moved = 0; if (grab) grab.held = true; } else { if (grab) grab.held = false; grab = null; moved = 99; gap = 0; } };
  cv.onpointermove = e => {
    const p = pos(e), o = pts.get(e.pointerId);
    if (!o) { const h = at(...p); if (h !== hot) { hot = h; cv.style.cursor = h ? 'pointer' : ''; wake(0); } return; }
    pts.set(e.pointerId, p); const dx = p[0] - o[0], dy = p[1] - o[1]; moved += Math.abs(dx) + Math.abs(dy);
    if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (gap) zoom(d / gap, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); gap = d; }
    else if (grab) { if (moved > 6) { grab.x += dx / v.k; grab.y += dy / v.k; wake(calm.matches ? 0 : 0.25); } }
    else { v.x += dx; v.y += dy; wake(0); }
  };
  cv.onpointerup = cv.onpointercancel = e => { pts.delete(e.pointerId); const n = grab; if (n) n.held = false; if (!pts.size) grab = null; if (n && moved <= 6 && e.type === 'pointerup') pick(n); };
  cv.onpointerleave = () => { if (hot) { hot = null; wake(0); } };
  cv.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(-e.deltaY * 0.0015), ...pos(e)); }, { passive: false });
  function pick(n) {
    if (n.type === 'note') openNote(n.ref);
    if (n.type === 'staff') openTalk('s/' + n.ref);
    if (n.type === 'kid') go('students');
    if (n.type === 'tag') { $('find').value = '#' + n.ref; paintNet(); }
  }
  new ResizeObserver(size).observe(cv);
  const recolor = () => { colors(); wake(0); };
  matchMedia('(prefers-color-scheme:dark)').addEventListener('change', recolor);
  new MutationObserver(recolor).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  document.fonts?.ready.then(() => wake(0));
  colors();
  return { build, fit, zoom, filter(ids) { match = ids && new Set(ids.map(i => 'n/' + i)); wake(0); }, get nodes() { return nodes.map(n => ({ type: n.type, label: n.label, x: n.x * v.k + v.x, y: n.y * v.k + v.y, deg: n.deg })); } };
})();
