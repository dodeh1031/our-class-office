// 학생 이름 등록. 이름은 이 컴퓨터(localStorage)에만 두고 저장소, Claude, 백업 파일에는 넣지 않는다
// 글을 저장하거나 보내기 전에 이름을 찾아 별칭으로 바꾼다. 보통 낱말과 겹치는 이름은 마음대로 바꾸지 않고 묻는다
// reg: { 학생 카드 id: { n: 이름, c: [부르는 이름], m: 고른 방법(없으면 저절로) } }
const readReg = () => Object.fromEntries(Object.entries(local.get('names', {}) || {}).filter(([, x]) => typeof x?.n === 'string' && x.n && Array.isArray(x.c)).map(([i, x]) => [i, { n: x.n, c: x.c.filter(c => typeof c === 'string' && c), ...(['all', 'ask', 'skip'].includes(x.m) && { m: x.m }) }]));
let reg = readReg(), toldAway = false, tidied = false;
const hasNames = () => Object.keys(reg).length > 0;
function setReg(x) { reg = x; local.set('names', x); paintCards(); paintSwap(); paintClass(); return JSON.stringify(readReg()) === JSON.stringify(x); }
addEventListener('storage', e => { if (e.key === 'names') { reg = readReg(); paintCards(); paintSwap(); paintClass(); } });

/* ---------- 이름 찾기 ---------- */
// 이름으로도 쓰고 보통 낱말로도 쓰는 말
const COMMON = new Set('지원 지우 나은 하나 하늘 사랑 가을 여름 겨울 봄 보람 소리 이슬 아름 다운 시원 고은 고운 진주 보라 슬기 은혜 지혜 유리 미소 단비 바다 태양 정원 수정 지수 민주 연주 장미 현재 미래 자유 동화 조은 서로 이든 이안 이나 이도 이지 이서 이루 이룸 하루 로운 우주 나라 아라 하다 가람 마루 누리 나리 새벽 노을 구름 도움 성실 진실 정의 평화 기쁨 희망 소망 믿음 샛별 새롬 아인 유아 시아 서아 도하 주아 지아 인성 지성 지능 현실 진심 세상 대한 민국 한국 신비 은하 푸름 소유 주인 재미 대상 영상 정상 정도 지도 지리 수영 무용 미술 기수 선수 상수 정수 유지 의지 이유 사이 다정 온유 여유 세움 채움 나무 보배 보석 예술 선율 아이 우리 이랑 모두 고요 가온 새봄 한글 준수 성장 공주 왕자 인형 기차 상담 주제 감정 행동 자리 가지 수지 하리 기린 사슴 토끼 연필 선생 친구 학생 교사 아빠 엄마 동생 누나 언니 오빠 반장 예의 원주 전주 진도 강산 수업 활동 그림 이해 표현 관찰 참여 시도 주의 유의 동기 연구 보미 사라 나래'.split(' '));
const PRON = new Set(['우리', '이나', '이랑', '모두', '아이', '학생', '친구', '선생', '교사', '엄마', '아빠', '하다']); // 사람을 부르는 꼴이어도 이름이 아닐 수 있는 말
const KO = /^[가-힣\s]+$/, HG = c => c >= '가' && c <= '힣', LT = c => /[A-Za-z\d\u00C0-\u024F\u1E00-\u1EFF]/.test(c || ''), nf = s => String(s ?? '').normalize('NFC'), keyOf = w => w.replace(/\s+/g, '').toLowerCase();
const surLen = n => /^(남궁|황보|제갈|선우|독고|사공|서문|동방)/.test(n) && n.length > 3 ? 2 : 1;
const givenOf = n => { n = nf(n).trim(); if (KO.test(n)) { const w = n.replace(/\s/g, ''); return w.length > 1 && w.length < 5 ? w.slice(surLen(w)) : ''; } return /\s/.test(n) ? n.split(/\s+/)[0] : ''; };
const modeOf = w => w.length < 2 || COMMON.has(w) ? 'ask' : 'all';
const tailOf = w => { const c = w.at(-1) || '', n = c.charCodeAt(0) - 0xAC00; return n >= 0 && n < 11172 ? n % 28 : /[LR178]/i.test(c) ? 8 : /[MN036]/i.test(c) ? 1 : 0; };

// 이름 뒤에 붙는 말. 별칭의 받침에 맞추어 바꿔 붙인다 (서준은 → 학생 A는)
const PAIR = '은/는 은요/는요 이/가 을/를 과/와 과는/와는 과도/와도 아/야 이랑/랑 이랑은/랑은 이랑도/랑도 이나/나 이며/며 이면/면 이고/고 이라고/라고 이라서/라서 이라는/라는 이라/라 으로/로 이에요/예요 이었어요/였어요'.split(' ').map(x => x.split('/'));
const long = a => [...new Set(a)].sort((x, y) => y.length - x.length);
const PV = long([''].concat('에게서는 에게서 에게는 에게도 에게만 에게 한테서 한테는 한테도 한테만 한테 께서는 께서 께 까지 부터 처럼 보다 마다 조차 마저 밖에 만큼 하고는 하고 랑은 랑도 랑 만은 만이 만 는요 는 가 를 의 도 와는 와도 와 야 네는 네가 네 나 며 면 고 라고 라서 라는 라 로 예요 에요 였어요 었어요 입니다 인데'.split(' ')));
const PALL = long([...PV, ...'은 은요 을 과 과는 과도 아 으로'.split(' ')]), PT = long([...PALL, '이']);
const FOLK = /^(가|는|를|의|도|만|와|네|에게|한테|처럼|보다|부터|까지|하고|께|마다|조차)/;
function glue(p, to) {
  p = p === '에요' ? '예요' : p === '었어요' ? '였어요' : p; const x = PAIR.find(y => y.includes(p)), t = tailOf(to); if (!x) return p; return x[1] === '로' && t === 8 ? '로' : t ? x[0] : x[1];
}
function tokens(over) {
  const by = new Map(); for (const [id, x] of Object.entries(over || reg)) {
    const to = x.a || box.students.get(id)?.alias || '학생', n0 = nf(x.n).trim(), n = KO.test(n0) && keyOf(n0).length < 5 ? keyOf(n0) : n0, g = givenOf(n);
    for (const [w0, full] of [[n, true], ...x.c.map(c => [nf(c).trim(), false])]) {
      const w = w0.replace(/\s+/g, ''), key = keyOf(w0); if (!w) continue; const ko = KO.test(w0), hard = full && ko && w.length > 2 && !COMMON.has(g), was = by.get(key);
      if (was) { if (was.id !== id) { was.to = '학생'; was.many = true; } continue; }
      const sx = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), cut = surLen(w);
      by.set(key, { id, key, w, to, full, hard, ko, mode: hard || (full && w.length > 2) ? 'all' : x.m || modeOf(w), rx: hard && w.length < 5 ? `${w.slice(0, cut)}\\s?${w.slice(cut)}` : w0.split(/\s+/).map(sx).join('\\s*') });
    }
  }
  return [...by.values()].sort((a, b) => b.w.length - a.w.length);
}
// 바꿀 곳을 모두 찾는다. sure는 이름이 분명한 곳, 아니면 선생님께 물어볼 곳
function scan(text, over) {
  const list = tokens(over), out = []; if (!list.length || !text) return out;
  const rx = new RegExp(list.map(t => t.rx).join('|'), 'gi'), ry = new RegExp(rx.source, 'iy'), by = new Map(list.map(t => [t.key, t])); let last = -1, m;
  const end = q => q >= text.length || !HG(text[q]) || (ry.lastIndex = q, ry.test(text)), look = (a, q) => a.find(x => text.startsWith(x, q) && end(q + x.length));
  while ((m = rx.exec(text))) {
    const i = m.index, j = i + m[0].length, t = by.get(keyOf(m[0])), b = tailOf(t.w), left = t.ko ? i === last || !HG(text[i - 1] || ' ') : !LT(text[i - 1]); rx.lastIndex = i + 1;
    if (!t.ko && (!left || LT(text[j]))) continue;
    let p, cut = 0, nick = false; const hon = t.mode === 'all' && /^\s?(학생|어린이|군|양|씨|님)/.exec(text.slice(j, j + 5));
    if (hon && (p = look(PT, j + hon[0].length)) != null) cut = hon[0].length + p.length;
    if (p == null && b && t.ko && text[j] === '이' && (p = look(PV, j + 1)) != null) { cut = 1 + p.length; nick = true; if (!p && t.full) p = '가'; }
    if (p == null && (p = look(PALL, j)) != null) cut = p.length;
    const person = p != null && !PRON.has(t.w) && ((nick && FOLK.test(p)) || (b && p === '아') || /^(에게|한테|께)/.test(p));
    let go = t.hard ? 'y' : !left ? (nick && person ? '?' : '') : t.mode === 'all' ? (p != null ? 'y' : '?') : p == null ? '' : person ? 'y' : '?'; if (t.mode === 'skip' && go === '?') go = ''; if (!go) continue;
    if (p == null) cut = b && text[j] === '이' ? 1 : 0; const e = j + cut;
    out.push({ i, e, from: text.slice(i, e), to: t.to + (p == null ? (HG(text[e] || ' ') ? ' ' : '') : glue(p, t.to)), sure: go === 'y', id: t.id, w: t.w, ask: t.mode === 'ask' }); last = e; rx.lastIndex = e;
  }
  return out;
}
const swap = (text, ed) => { let s = '', at = 0; for (const x of ed) { s += text.slice(at, x.i) + x.to; at = x.e; } return s + text.slice(at); };
const hide = (t, over) => { if (!over && !hasNames()) return { text: String(t ?? ''), n: 0 }; const s = nf(t), ed = scan(s, over).filter(x => x.sure); return { text: ed.length ? swap(s, ed) : String(t ?? ''), n: ed.length }; };
const veil = t => typeof t === 'string' ? hide(t).text : t;

// 거꾸로, 학생이 보는 수업 화면에 그릴 때만 별칭을 부르는 이름으로 보여 준다. 저장하거나 보내는 글에는 쓰지 않는다
// '토끼' 같은 별칭은 이야기 속 낱말과 구별할 수 없으므로 '학생 A' 꼴인 별칭만 바꾼다
const PLAIN = /^학생\s?[A-Za-z\d]+$/;
function unveil(text) {
  const s = nf(text), all = Object.entries(reg).map(([id, x]) => ({ a: nf(box.students.get(id)?.alias), x })).filter(o => PLAIN.test(o.a)); if (!all.length || !s.includes('학생')) return String(text ?? '');
  const calls = Object.values(reg).map(x => keyOf(x.c[0] || '')), by = new Map(all.map(({ a, x }) => { const c = x.c[0] && calls.filter(k => k === keyOf(x.c[0])).length === 1 ? x.c[0] : ''; return [a.replace(/\s/g, ''), { w: c || x.n, soft: !!c && KO.test(c) && tailOf(c) > 0 }]; }));
  return rename(s, /학생\s?[A-Za-z\d]+/g, a => by.get(a.replace(/\s/g, '')));
}
// 글 속의 별칭을 다른 말로 바꾸고 조사를 그 말의 받침에 맞춘다. to는 찾은 말을 받아 { w: 바꿀 말, soft: '서준이'처럼 '이'를 붙이는 이름인지 }를 돌려준다
function rename(s, rx, to) {
  let out = '', at = 0, m;
  while ((m = rx.exec(s))) {
    const t = to(m[0]), j = m.index + m[0].length; if (!t) continue; const p = PALL.find(x => s.startsWith(x, j) && !HG(s[j + x.length] || ' '));
    const i = t.soft && p && !/^(야|아|입니다|인데)$/.test(p) ? '이' : ''; out += s.slice(at, m.index) + t.w + i + (p ? glue(p, t.w + i) : ''); at = j + (p || '').length; // 서준 + 이 + 가
  }
  return out + s.slice(at);
}
const onPaper = t => S.byName ? unveil(t) : String(t ?? ''); // 인쇄할 때 이름을 넣을지는 그때그때 고른다
const nameChip = (list, key) => list.some(t => unveil(t) !== String(t ?? '')) ? `<button type="button" class="chip" ${key}="byname" aria-pressed="${!!S.byName}">학생 이름 넣어 인쇄</button>` : '';

// 마지막 문: Claude에게 나가는 모든 글(대화, 노트, 카드, 기록, 펼쳐 읽은 노트, 목소리)을 한 번 더 거른다
function masked(s) {
  const f = (input, o) => s(typeof input === 'string' ? veil(input) : input.map(m => ({ ...m, content: veil(m.content) })), o?.tools ? { ...o, tools: o.tools.map(t => ({ ...t, execute: async a => veil(await t.execute(a)) })) } : o);
  if (s.limits) f.limits = () => s.limits(); return f;
}
const maskedVoice = v => ({ speak: (t, o) => v.speak(veil(t), o), stop: () => v.stop() });

/* ---------- 보내거나 저장하기 전에 ---------- */
// f는 글 하나이거나 { 이름표: 글 }. 바꾼 글을 ok에 넘긴다. opt.soft는 이름만 살피고 다른 개인정보는 묻지 않는 곳
const away = () => !toldAway && !hasNames() && !!box.prefs.get('names')?.on;
function guard(el, f, verb, ok, opt = {}) {
  const one = typeof f === 'string', src = Object.entries(one ? { t: f } : f).map(([k, v]) => { const s = nf(v); return [k, s, scan(s, opt.over)]; }), doubt = src.flatMap(([, s, ed]) => ed.filter(x => !x.sure).map(x => ({ x, s }))), host = el.closest('form') || el.parentElement, off = new AbortController(), r = opt.soft ? [] : risks(src.map(x => x[1]).join('\n')), far = away(), on = new Set();
  el.asking?.abort(); el.asking = off;
  const done = () => {
    off.abort(); el.hidden = true; let n = 0, to = ''; const out = Object.fromEntries(src.map(([k, s, ed]) => { const go = ed.filter(x => x.sure || on.has(x)); n += go.length; to ||= go[0]?.to; return [k, swap(s, go)]; }));
    if (n) { tail = `이름 ${n}곳을 별칭으로 바꾸었습니다.`; setTimeout(() => { if (tail) toast(''); }, 600); } ok(one ? out.t : out);
  };
  if (!r.length && !doubt.length && !far) return done();
  const SHOW = 12, act = verb.replace(/^이대로 /, ''), words = [...new Map(doubt.filter(d => d.x.ask).map(d => [d.x.id, d.x.w]))];
  el.innerHTML = (r.length ? `<p><b>${esc(r.join(', '))}</b>(으)로 보이는 내용이 있습니다. ‘학생 A’처럼 바꾸거나 지우는 편이 안전합니다.</p>` : '') + (far ? '<p>다른 기기에서 학생 이름을 등록했지만 <b>이 기기에는 등록된 이름이 없습니다.</b> 이름이 적혀 있어도 바꾸지 못하니 살펴봐 주세요.</p>' : '') +
    (doubt.length ? `<p>학생 이름인 것만 눌러 주세요. 누른 것은 별칭으로 바꿉니다.</p><div class="row">${doubt.slice(0, SHOW).map(({ x, s }, i) => `<button type="button" class="chip ask" data-d="${i}" aria-pressed="false">${x.i > 8 ? '…' : ''}${esc(s.slice(Math.max(0, x.i - 8), x.i).replace(/\s+/g, ' '))}<b>${esc(x.from)}</b>${esc(s.slice(x.e, x.e + 8).replace(/\s+/g, ' '))}${x.e + 8 < s.length ? '…' : ''}</button>`).join('')}${doubt.length > SHOW ? `<button type="button" class="chip" data-d="rest" aria-pressed="false">나머지 ${doubt.length - SHOW}곳도 이름</button>` : ''}</div>` : '') +
    `<div class="row"><button type="button" class="line" data-x="0">고칠게요</button><button type="button" class="line" data-x="1"></button>${far ? '<button type="button" class="line" data-x="reg">이름 등록하기</button>' : ''}${words.map(([id, w]) => `<button type="button" class="line" data-q="${esc(id)}">‘${esc(w)}’ 앞으로 묻지 않기</button>`).join('')}</div>`;
  const label = () => { el.querySelector('[data-x="1"]').textContent = !doubt.length ? verb : on.size ? `고른 것 바꾸고 ${act}` : `이름이 아니에요, ${act}`; }; label(); el.hidden = false;
  el.onclick = e => {
    const { x, d, q } = e.target.closest('button')?.dataset || {}, b = e.target.closest('button');
    if (d != null) { const some = d === 'rest' ? doubt.slice(SHOW) : [doubt[d]], yes = !on.has(some[0].x); for (const z of some) yes ? on.add(z.x) : on.delete(z.x); b.setAttribute('aria-pressed', yes); return label(); }
    if (q != null) { setReg({ ...reg, [q]: { ...reg[q], m: 'skip' } }); return guard(el, f, verb, ok, opt); }
    if (x == null) return; if (x === 'reg') { el.hidden = true; return namesDlg(); } if (x === '1') { toldAway ||= far; done(); } else el.hidden = true;
  };
  el.querySelector('button').focus();
  // 묻는 동안 글이나 선택을 고치면 물음을 거둔다. 다시 누르면 고친 글로 처음부터 살핀다
  const again = e => { if (!el.contains(e.target)) { off.abort(); el.hidden = true; } };
  host.addEventListener('input', again, { signal: off.signal }); setTimeout(() => host.addEventListener('click', again, { signal: off.signal })); // 지금 누른 저장 단추는 세지 않는다
}
// 쓰는 동안 무엇이 바뀔지 보여 준다
function paintSwap() {
  const el = $('swap'), ed = hasNames() ? scan(nf($('msg').value)).filter(x => x.sure) : [], u = [...new Map(ed.map(x => [x.from, x.to]))]; el.hidden = !u.length;
  el.textContent = u.length ? `보낼 때 바꿉니다: ${u.slice(0, 3).map(([a, b]) => `${a} → ${b}`).join(', ')}${u.length > 3 ? ` 등 ${u.length}가지` : ''}` : '';
}

/* ---------- 이미 저장한 글에서 바꾸기 ---------- */
function veilDoc(k, d, hs) {
  const s = veil, all = a => a?.map(s), o = { ...d };
  if (k === 'students') { for (const [f] of CARD) o[f] = s(d[f]); if (d.goals) o.goals = d.goals.map(g => ({ ...g, t: s(g.t), ...(g.a && { a: s(g.a) }) })); if (isObj(d.sup)) o.sup = { ...d.sup, ...Object.fromEntries(Object.keys(SUF).filter(f => d.sup[f]).map(f => [f, s(d.sup[f])])) }; }
  if ((k === 'students' || k === 'prefs') && d.plan) o.plan = { ...d.plan, a: s(d.plan.a), b: s(d.plan.b) }; if ((k === 'students' || k === 'prefs') && Array.isArray(d.rest?.how)) o.rest = { ...d.rest, how: all(d.rest.how) }; if ((k === 'students' || k === 'prefs') && isObj(d.stk)) o.stk = { ...d.stk, ...(typeof d.stk.rule === 'string' && { rule: s(d.stk.rule) }), ...(typeof d.stk.pic === 'string' && { pic: s(d.stk.pic) }), ...(Array.isArray(d.stk.how) && { how: all(d.stk.how) }) }; if (k === 'prefs' && isObj(d.at)) o.at = Object.fromEntries(Object.entries(d.at).map(([i, x]) => [i, typeof x?.go === 'string' ? { ...x, go: s(x.go) } : x])); if (k === 'students' && d.day) o.day = veilTT(d.day, s); if (k === 'prefs' && Array.isArray(d.rows)) Object.assign(o, veilTT(d, s)); if (k === 'prefs' && Array.isArray(d.gset?.words)) o.gset = { ...d.gset, words: all(d.gset.words) }; if (k === 'prefs' && Array.isArray(d.pset?.names)) o.pset = { ...d.pset, names: all(d.pset.names) }; if (k === 'prefs' && Array.isArray(d.ckset?.own)) o.ckset = { ...d.ckset, own: d.ckset.own.map(x => ({ ...x, t: s(x.t || ''), f: s(x.f || ''), w: s(x.w || '') })) }; if (k === 'prefs' && Array.isArray(d.oxq)) o.oxq = d.oxq.map(x => ({ ...x, t: s(x.t) })); if ((k === 'students' || k === 'prefs') && Array.isArray(d.pals)) o.pals = d.pals.map(p => ({ ...p, n: s(p.n), hi: s(p.hi), like: s(p.like), cheer: s(p.cheer), show: all(p.show) })); if (k === 'prefs' && d.did?.w) o.did = { ...d.did, w: all(d.did.w) };
  if (k === 'notes') o.text = s(d.text);
  if (k === 'staff') for (const f of ['name', 'job', 'prompt', 'hi']) if (f in d) o[f] = s(d[f]); if (k === 'staff' && d.ask) o.ask = all(d.ask);
  if (k === 'chats' || k === 'rooms') { if (d.title) o.title = s(d.title); o.msgs = d.msgs.map(m => ({ ...m, t: s(m.t), ...(m.ref && { ref: all(m.ref) }) })); }
  if (k === 'logs') { o.topic = s(d.topic); o.rows = Object.fromEntries(Object.entries(d.rows).map(([i, r]) => [i, { ...r, memo: s(r.memo), ...(r.own?.best && { own: { ...r.own, best: s(r.own.best) } }), ...(Array.isArray(r.rest) && { rest: r.rest.map(x => ({ ...x, t: s(x.t), h: all(x.h) })) }), ...(wdClean(r.say) && { say: wdVeil(wdClean(r.say), s) }) }])); }
  if (k === 'news') return nwVeil(d); if (k === 'terms') return teVeil(d); if (k === 'clips') { o.name = s(d.name); if (Array.isArray(d.steps)) o.steps = d.steps.map(x => ({ ...x, t: s(x.t || '') })); } if (k === 'sets') { o.name = s(d.name); if (isObj(d.c)) { o.c = veilDoc('prefs', d.c, hs); if (d.c.tt) o.c.tt = all(d.c.tt); } }
  if (k === 'pics') { o.w = s(d.w); o.pic = s(d.pic); }
  if (k === 'saved') {
    const has = t => hide(t).n > 0; if (has(d.title)) o.title = cleanTitle(s(d.title)); o.text = s(d.text); if (d.sum) o.sum = s(d.sum); if (d.tags?.some(has)) o.tags = cleanTags(all(d.tags)); if (d.prev) o.prev = { ...d.prev, text: s(d.prev.text) }; if (hs.has(d.h)) o.h = hs.get(d.h);
    // 그림은 장면 설명으로 찾으므로 설명이 바뀌면 그림도 새 설명에 이어 준다
    if (d.pics) { const a = pages(d.text, d.title)?.list || [], b = pages(o.text, o.title)?.list || []; o.pics = { ...d.pics }; if (a.length === b.length) a.forEach((x, i) => { const p = picKey(x), q = picKey(b[i]); if (p !== q && d.pics[p]) { delete o.pics[p]; o.pics[q] = d.pics[p]; } }); }
    if (d.mask?.some(has)) o.mask = d.mask.map(w => has(w) ? symWord(s(w)) : w);
  }
  return o;
}
function oldOnes() {
  if (!hasNames()) return []; const hs = new Map(), out = [];
  for (const k of ['chats', 'rooms']) for (const d of box[k].values()) for (const m of d.msgs || []) if (m.r === 'a' && hide(m.t).n) { const a = parse(m.t).parts, b = parse(veil(m.t)).parts; a.forEach((p, i) => { if (p.title && b[i]?.text && p.text !== b[i].text) hs.set(hash(p.text), hash(b[i].text)); }); }
  for (const k of ['students', 'logs', 'news', 'terms', 'notes', 'saved', 'chats', 'rooms', 'staff', 'pics', 'prefs', 'sets', 'clips']) for (const [id, d] of box[k]) {
    const o = veilDoc(k, d, hs); if (flat(o) === flat(JSON.parse(JSON.stringify(d)))) continue; const to = k === 'pics' ? symId(o.w) : id;
    if (to !== id) out.push([k, id, null]); if (to === id || !box[k].has(to)) out.push([k, to, o]);
  }
  return out;
}
const LISTS = { students: '학생 카드', logs: '수업 기록', news: '한 주 소식', terms: '학기말 평가', notes: '수첩', saved: '노트', chats: '대화', rooms: '단톡방', staff: '직원 역할', pics: '낱말 그림', prefs: '수업 화면 판', sets: '저장한 수업', clips: '영상 자막' };
async function veilOld(el) {
  if (!ready()) return; if (runs.size) return toast('직원이 일하는 중입니다. 답이 끝난 뒤에 바꿔 주세요.');
  const list = oldOnes(), was = new Map(list.filter(x => x[0] === 'saved').map(([, id]) => [id, box.saved.get(id)?.title])), here = t => { if (el.isConnected) el.innerHTML = t; }; if (!list.length) return;
  const files = async () => { for (const [id, t] of was) { const n = box.saved.get(id); if (n && !n.demo) await fileNote({ ...n, id }, t); } };
  here('<p role="status">바꾸는 중입니다. 창을 열어 두세요.</p>'); const { undo, fail } = await bulk(list), t = fail ? '모두 바꾸지는 못했습니다. 연결을 확인하고 다시 눌러 주세요.' : '저장한 글의 이름을 별칭으로 바꾸었습니다.'; await files();
  const back = async () => { const r = await bulk(undo.reverse()); for (const id of was.keys()) was.set(id, list.find(x => x[0] === 'saved' && x[1] === id)?.[2]?.title); await files(); toast(r.fail ? '모두 되돌리지는 못했습니다.' : '바꾸기 전으로 되돌렸습니다.'); };
  if (!el.isConnected) return toast(t, undo.length ? '되돌리기' : '', back); here(`<p role="status">${t}</p>${undo.length ? '<div class="row"><button type="button" class="line" data-n="undo">바꾸기 전으로 되돌리기</button></div>' : ''}`); el.back = back;
}

/* ---------- 이름 등록 창 ---------- */
const freeAlias = used => [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].map(c => '학생 ' + c).find(a => !used.includes(a)) || '학생';
const callsIn = s => [...new Set(nf(s).split(/[,\n]+/).map(x => x.trim()).filter(Boolean))].slice(0, 6);
const keepAlso = () => { if (hasNames() !== !!box.prefs.get('names')?.on && mode !== 'load') put('prefs', { on: hasNames() }, 'names'); }; // 등록했다는 사실만 저장소에 적는다. 다른 기기에서 알려 주려는 것
const NOSAVE = '이 창에서는 이름을 기억해 둘 수 없습니다. 지금은 바꿔 드리지만 창을 닫으면 다시 등록해야 합니다.';
function namesDlg(kept) {
  if (!ready()) return; const list = Array.isArray(kept) ? kept : rows('students').reverse().map(s => { const x = reg[s.id]; return { id: s.id, a: s.alias, n: x?.n || '', c: x ? x.c.join(', ') : '', own: !!x, m: x?.m || '' }; });
  const more = () => { const used = [...rows('students').map(s => s.alias), ...list.map(x => x.a)]; list.push({ id: nid('x'), a: freeAlias(used), n: '', c: '', own: false, m: '', fresh: true }); }; if (!list.length) more();
  const f = openDlg(`<h2>학생 이름 등록</h2><p class="sub">이름은 이 컴퓨터에만 둡니다. 글을 저장하거나 Claude에게 보내기 전에 이름을 찾아 별칭으로 바꿉니다. 다른 컴퓨터나 브라우저에서 쓸 때는 그곳에서도 등록해 주세요. 학생이 보는 수업 화면에는 ‘학생 A’ 대신 부르는 이름이 나오며, 여럿이면 첫 번째를 씁니다.</p>
    <div id="nmL"></div><div class="row"><button type="button" class="line" data-n="add">학생 더하기</button></div>
    <label class="f" for="nmT">시험해 보기<input id="nmT" maxlength="200" autocomplete="off" placeholder="예: 서준이가 먼저 손을 들었어요"></label><p class="sub" id="nmO" role="status"></p>
    <div id="nmOld" class="box" hidden></div><p class="warn" id="nmE" role="alert" hidden></p>
    <div class="row"><button class="main">저장</button><button type="button" class="line" data-n="clear">이름 모두 지우기</button>${CLOSE}</div>`, 'wide');
  const now = () => Object.fromEntries(list.filter(x => x.n.trim()).map(x => [x.id, { n: nf(x.n).trim().replace(/\s+/g, ' '), c: callsIn(x.c), ...(x.m && { m: x.m }), a: x.a }]));
  const hint = x => {
    const c = callsIn(x.c); if (!x.n.trim() || !c.length) return x.n.trim() ? '부르는 이름을 적으면 성 없이 쓴 이름도 바꿉니다.' : ''; const twin = list.some(y => y !== x && y.n.trim() && callsIn(y.c).some(w => c.some(v => keyOf(v) === keyOf(w))));
    const loose = c.filter(w => modeOf(w) === 'ask'), way = x.m || (loose.length ? 'ask' : 'all'), w = loose[0] || c[0], ex = tailOf(w) && KO.test(w) ? w + '이가' : w + '에게';
    return [twin && `‘${c[0]}’(이)라고 부르는 학생이 둘 이상이라, 성 없이 적으면 ‘학생’으로 바꿉니다.`, loose.length && `‘${w}’은(는) 보통 낱말로도 쓰입니다.`, way !== 'all' && `‘${ex}’처럼 사람을 가리키는 말만 저절로 바꾸고, 나머지는 ${way === 'ask' ? '물어봅니다' : '그냥 둡니다'}.`].filter(Boolean).join(' ');
  };
  const wayOf = x => x.m || (callsIn(x.c).some(w => modeOf(w) === 'ask') ? 'ask' : 'all');
  const test = () => { const t = nf($('nmT').value), over = now(), ed = scan(t, over); $('nmO').textContent = !t ? '' : !ed.length ? '바꿀 이름이 없습니다.' : `${swap(t, ed.filter(x => x.sure))}${ed.some(x => !x.sure) ? ` (물어볼 곳: ${ed.filter(x => !x.sure).map(x => x.from).join(', ')})` : ''}`; };
  const draw = () => { $('nmL').innerHTML = list.map((x, i) => `<div class="nrow" data-r="${i}" role="group" aria-label="${esc(x.a)}"><b>${esc(x.a)}</b><label class="f">이름<input data-i="n" maxlength="40" autocomplete="off" spellcheck="false" value="${esc(x.n)}"></label><label class="f">부르는 이름<input data-i="c" maxlength="80" autocomplete="off" spellcheck="false" value="${esc(x.c)}"></label><label class="f">성 없이 적으면<select data-i="m">${[['all', '언제나 바꾸기'], ['ask', '이름인지 물어보기'], ['skip', '묻지 않고 두기']].map(([k, t]) => `<option value="${k}"${wayOf(x) === k ? ' selected' : ''}>${t}</option>`).join('')}</select></label><p class="small" data-h>${esc(hint(x))}</p></div>`).join(''); };
  const old = () => { const l = oldOnes().filter(x => x[2]), n = {}; for (const [k] of l) n[k] = (n[k] || 0) + 1; $('nmOld').hidden = !l.length; if (l.length) $('nmOld').innerHTML = `<h3>이미 저장한 글에도 이름이 있습니다</h3><p>${Object.entries(n).map(([k, c]) => `${LISTS[k]} ${c}개`).join(', ')}입니다. Claude에게 보낼 때는 별칭으로 바꾸지만, 저장된 글에는 이름이 남아 있습니다.</p><div class="row"><button type="button" class="main" data-n="old">모두 별칭으로 바꾸기</button></div>`; return l.length; };
  f.oninput = e => {
    if (e.target.id === 'nmT') return test(); const r = e.target.closest('[data-r]'), k = e.target.dataset.i; if (!r) return; const x = list[r.dataset.r]; x[k] = e.target.value; $('nmE').hidden = true;
    if (k === 'n' && !x.own) { x.c = givenOf(x.n); r.querySelector('[data-i=c]').value = x.c; } if (k === 'c') x.own = !!x.c.trim(); if (k !== 'm') r.querySelector('[data-i=m]').value = wayOf(x);
    f.querySelectorAll('[data-h]').forEach((p, i) => { p.textContent = hint(list[i]); }); test();
  };
  f.onclick = e => {
    const n = e.target.dataset.n; if (n === 'add') { more(); draw(); f.querySelector('.nrow:last-child input').focus(); } if (n === 'old') veilOld($('nmOld')); if (n === 'undo') { $('nmOld').hidden = true; $('nmOld').back(); }
    if (n === 'clear') { if (!hasNames()) return toast('등록한 이름이 없습니다.'); const was = reg; closeDlg(); setReg({}); keepAlso(); toast('이 컴퓨터에서 학생 이름을 모두 지웠습니다.', '되돌리기', () => { setReg(was); keepAlso(); }); }
  };
  f.onkeydown = e => { if (e.key === 'Enter' && e.target.tagName === 'INPUT') { e.preventDefault(); if (e.isComposing || e.target.id === 'nmT') return; const all = [...f.querySelectorAll('.nrow input')]; (all[all.indexOf(e.target) + 1] || f.querySelector('button.main')).focus(); } };
  f.onsubmit = e => {
    e.preventDefault(); const next = now(), short = Object.values(next).find(x => keyOf(x.n).length < 2); if (short) { $('nmE').textContent = '이름은 두 글자 이상 적어 주세요. 성까지 적으면 더 정확하게 찾습니다.'; $('nmE').hidden = false; return; }
    const moved = saveNames(next, list), kept = setReg(Object.fromEntries(Object.entries(next).map(([i, { a, ...x }]) => [i, x]))); keepAlso(); const n = Object.keys(next).length, msg = `${n ? `학생 ${n}명의 이름을 등록했습니다.` : '등록한 이름이 없습니다.'}${moved ? ' 이름이 들어 있던 별칭은 새 별칭으로 바꾸었습니다.' : ''}`;
    if (!kept) { $('nmE').textContent = NOSAVE; $('nmE').hidden = false; for (const x of list) x.fresh = false; return void old(); }
    if (old()) { for (const x of list) { x.fresh = false; x.a = box.students.get(x.id)?.alias || x.a; } draw(); $('nmOld').insertAdjacentHTML('afterbegin', `<p role="status"><b>${msg}</b></p>`); $('nmOld').scrollIntoView({ block: 'nearest' }); } else { closeDlg(); toast(msg); }
  };
  const first = Array.isArray(kept) ? '' : JSON.stringify(list); keepText(f, () => namesDlg(list), () => JSON.stringify(list) !== first);
  draw(); old(); (f.querySelector('.nrow input[value=""]') || f.querySelector('.nrow input')).focus();
}
// 새로 더한 학생은 카드를 만들고, 별칭에 이름이 들어 있으면 다른 별칭을 준다
function saveNames(next, list) {
  let moved = 0; for (const [id, x] of Object.entries(next)) {
    const card = box.students.get(id), others = rows('students').filter(s => s.id !== id).map(s => s.alias);
    if (scan(nf(x.a), next).length) { x.a = freeAlias([...others, ...Object.entries(next).filter(([i]) => i !== id).map(([, y]) => y.a)]); moved++; }
    if (!card) put('students', { alias: x.a, at: Date.now() + Object.keys(next).indexOf(id) }, id); else if (card.alias !== x.a) put('students', { ...card, alias: x.a }, id);
  }
  return moved;
}
// 카드가 지워진 학생의 이름은 다음에 열 때 이 컴퓨터에서도 지운다
function tidyNames() {
  if (tidied || mode !== 'db') return; tidied = true; const left = Object.entries(reg).filter(([i]) => box.students.has(i)); if (left.length < Object.keys(reg).length) { setReg(Object.fromEntries(left)); keepAlso(); }
}
$('nameB').onclick = namesDlg;
