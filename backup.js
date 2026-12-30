// 전체 백업과 불러오기. 파일 하나(.json)에 모든 목록을 담는다. 비밀번호를 정하면 AES-GCM으로 잠근다
// 불러올 때는 파일을 믿지 않고 모양을 하나씩 확인하며, 지금 앱에만 있는 내용은 지우지 않는다
const APP = 'our-class-office', MARK = 1, DAY = 864e5;
const PACKS = [['kids', '학생 카드와 수업 기록, 한 주 소식, 학기말 평가', ['students', 'logs', 'news', 'terms']], ['notes', '지식그물 노트와 그림', ['saved', 'pics']], ['talk', '대화와 단톡방', ['chats', 'rooms']], ['crew', '직원과 수첩', ['staff', 'notes']], ['set', '수업 화면 설정과 저장한 수업, 영상의 단계', ['prefs', 'sets', 'clips']]];
const KEEPPREF = ['class', 'logs', 'day', 'stkNow']; // 컴퓨터 폴더 주소와 기록할 수업은 넣지 않는다
const nap = ms => new Promise(r => setTimeout(r, ms));

/* ---------- 파일 만들기 ---------- */
function packAll() {
  const data = {}; for (const k in box) data[k] = Object.fromEntries([...box[k]].filter(([id]) => k !== 'prefs' || KEEPPREF.includes(id))); return data;
}
const sizeOf = data => Object.values(data).reduce((n, l) => n + Object.keys(l).length, 0);
const to64 = u8 => new Promise((r, no) => { const f = new FileReader(); f.onerror = no; f.onload = () => r(f.result.slice(f.result.indexOf(',') + 1)); f.readAsDataURL(new Blob([u8])); });
const from64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const canLock = () => !!window.crypto?.subtle;
async function lockKey(pw, salt, n) {
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw.normalize('NFC')), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: n }, k, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
async function makeFile(pw, data = packAll(), title = '우리 반 교무실 백업', kind) {
  const head = { app: APP, title, v: MARK, at: Date.now(), ...(kind && { kind }) }; if (!pw) return JSON.stringify({ ...head, data });
  const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12)), n = 600000;
  const body = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await lockKey(pw, salt, n), new TextEncoder().encode(JSON.stringify(data)));
  return JSON.stringify({ ...head, lock: { salt: await to64(salt), iv: await to64(iv), n }, body: await to64(new Uint8Array(body)) });
}
const SAVEWHY = { declined: '저장하지 않았습니다.', rate_limited: '저장 창이 이미 열려 있거나 방금 여러 번 열렸습니다. 잠시 뒤 다시 눌러 주세요.', host_unavailable: '이 앱에서는 파일을 저장할 수 없습니다. 컴퓨터에서 열어 백업해 주세요.' };
function backupDlg() {
  if (!ready()) return; const data = packAll(), n = k => Object.keys(data[k]).length; if (!sizeOf(data)) return toast('아직 백업할 내용이 없습니다.');
  fileDlg({ h: '백업 파일 만들기', name: '우리반교무실-백업', make: makeFile, risk: '잠그지 않은 파일은 누구나 열어 학생 기록을 볼 수 있습니다. 공용 컴퓨터나 메신저에는 두지 마세요.', done: () => { put('prefs', { at: Date.now(), n: sizeOf(data) }, 'backup'); toast('백업 파일을 저장했습니다. 안전한 곳에 옮겨 두세요.'); },
    intro: `학생 카드 ${n('students')}장, 수업 기록 ${n('logs')}개, 한 주 소식 ${n('news')}주, 학기말 평가 ${n('terms')}학기, 노트 ${n('saved')}개, 대화 ${n('chats') + n('rooms')}개, 저장한 수업 ${n('sets')}개, 영상 단계 ${n('clips')}개와 그림, 직원, 수첩을 파일 하나에 담습니다.${hasNames() ? ' 등록한 학생 이름은 이 컴퓨터에만 있고 파일에는 넣지 않습니다.' : ''}${shots.size ? ' 우리 반 사진도 넣지 않으니, 수업 화면의 우리 반 사진에서 따로 파일로 만들어 주세요.' : ''}${n('clips') ? ' 영상은 단계와 자막만 넣습니다. 영상 파일은 따로 보관했다가 다시 넣어 주세요.' : ''}` });
}
// 비밀번호를 정해 파일 하나로 내려받는 창. 전체 백업과 우리 반 사진이 함께 쓴다
function fileDlg({ h, intro, risk, name, make, done }) {
  let lock = canLock(), busy = false; const f = openDlg(`<h2>${h}</h2><p>${intro}</p>
    ${lock ? '<div class="row"><button type="button" class="chip" data-l="1">비밀번호로 잠그기 (추천)</button><button type="button" class="chip" data-l="0">잠그지 않기</button></div>' : ''}
    <div class="stack" id="kLock"><label class="f" for="kA">비밀번호 (8자 이상)<input id="kA" type="password" autocomplete="new-password" maxlength="100"></label><label class="f" for="kB">한 번 더<input id="kB" type="password" autocomplete="new-password" maxlength="100"></label><div class="row"><button type="button" class="line" id="kSee">비밀번호 보이기</button></div><p class="sub">비밀번호를 잊으면 이 파일은 아무도 열 수 없습니다. 파일과 다른 곳에 적어 두세요.</p></div>
    <p class="warn" id="kOpen">${risk}</p>
    <p class="sub" id="kMsg" role="status"></p><div class="row"><button class="main" id="kGo">파일로 내려받기</button>${CLOSE}</div>`);
  const show = () => { $('kLock').hidden = !lock; $('kOpen').hidden = lock; for (const b of f.querySelectorAll('[data-l]')) b.setAttribute('aria-pressed', (b.dataset.l === '1') === lock); }, say = t => { if ($('kMsg')) $('kMsg').textContent = t; };
  f.onclick = e => { const l = e.target.dataset.l; if (l) { lock = l === '1'; say(''); show(); } if (e.target.id === 'kSee') { const on = $('kA').type === 'password'; $('kA').type = $('kB').type = on ? 'text' : 'password'; e.target.textContent = on ? '비밀번호 가리기' : '비밀번호 보이기'; } };
  f.onsubmit = async e => {
    e.preventDefault(); if (busy) return; const pw = lock ? $('kA').value : '';
    if (lock && pw.length < 8) { say('비밀번호를 8자 이상 적어 주세요.'); return $('kA').focus(); } if (lock && pw !== $('kB').value) { say('두 비밀번호가 다릅니다. 다시 적어 주세요.'); return $('kB').focus(); }
    busy = true; $('kGo').disabled = true; say('파일을 만드는 중입니다.');
    try {
      await downloads.save({ filename: `${name}-${ymd(Date.now())}${pw ? '-잠금' : ''}.json`, data: new Blob([await make(pw)], { type: 'application/json' }) });
      if (f.isConnected) closeDlg(); done();
    } catch (x) { say(SAVEWHY[x?.code] || '파일을 만들지 못했습니다. 다시 눌러 주세요.'); }
    busy = false; if ($('kGo')) $('kGo').disabled = false;
  };
  show(); if (lock) $('kA').focus();
}

/* ---------- 불러온 내용의 모양 확인 ---------- */
// s 글, a 글 목록, n 숫자, b 예/아니요. !는 꼭 있어야 하는 것
const SHAPE = {
  students: { alias: 's!', like: 's', good: 's', get: 's', say: 's', help: 's', at: 'n' }, notes: { staff: 's!', text: 's!', at: 'n' },
  saved: { staff: 's', kind: 's', title: 's!', text: 's!', sum: 's', tags: 'a', kids: 'a', mask: 'a', at: 'n!', up: 'n', h: 's', from: 's', demo: 'b' },
  staff: { name: 's', job: 's', prompt: 's', hi: 's', ask: 'a', art: 's', brain: 's', auto: 's', off: 'b', at: 'n' },
  chats: { up: 'n' }, rooms: { title: 's!', staff: 'a!', at: 'n', up: 'n' }, pics: { w: 's!', pic: 's', svg: 's!', at: 'n' },
  logs: { at: 'n!', up: 'n', topic: 's!', notes: 'a' }, news: { at: 'n!' }, terms: {}, sets: { name: 's!', at: 'n!', up: 'n' }, clips: { name: 's!', dur: 'n!', up: 'n' }, prefs: { set: 's', ids: 'a', who: 'a', voice: 's', tale: 'b', day: 'b', first: 'b', stick: 'b', look: 'b', guess: 'b', check: 'b', pal: 'b', ox: 'b', ask: 'a', names: 'b', faces: 'b', gap: 's', share: 'b', words: 'b' }
};
const isObj = x => !!x && typeof x === 'object' && !Array.isArray(x), goodId = id => /^[\w.~:@+-]{1,200}$/.test(id) && !/^(\.{1,2}|__proto__|constructor|prototype)$/.test(id);
const strs = a => a.filter(x => typeof x === 'string'), OKTYPE = { s: x => typeof x === 'string', a: Array.isArray, n: x => Number.isFinite(x) && Math.abs(x) < 8e15, b: x => typeof x === 'boolean' };
function shape(spec, d) {
  const out = {}; for (const [f, t] of Object.entries(spec)) { const ok = Object.hasOwn(d, f) && OKTYPE[t[0]](d[f]); if (ok) out[f] = t[0] === 'a' ? strs(d[f]) : d[f]; else if (t[1]) return null; } return out;
}
const MSG = { r: 's!', t: 's!', s: 's', at: 'n', ref: 'a', x: 's', low: 'b' };
function fit(k, id, d) {
  if (!goodId(id) || !isObj(d)) return null; const o = shape(SHAPE[k], d); if (!o) return null;
  if (k === 'saved') {
    if (isObj(d.pics)) o.pics = Object.fromEntries(Object.entries(d.pics).filter(([i, s]) => goodId(i) && typeof s === 'string').map(([i, s]) => [i, cleanSvg(s)]).filter(x => x[1]));
    if (isObj(d.prev) && typeof d.prev.text === 'string') o.prev = { text: d.prev.text, up: Number(d.prev.up) || o.at };
  }
  if (k === 'students' && isObj(d.view)) o.view = shape({ pick: 's', pace: 's', gap: 's', cells: 's', many: 's', size: 's', voice: 's', face: 's' }, d.view);
  if ((k === 'students' || k === 'prefs' && id === 'class') && isObj(d.plan)) { const p = cleanPlan(shape({ a: 's', b: 's', am: 's', bm: 's' }, d.plan)); if (p.a && p.b) o.plan = p; }
  if ((k === 'students' || k === 'prefs' && id === 'class') && isObj(d.rest)) o.rest = cleanCalm(d.rest); if ((k === 'students' || k === 'prefs' && id === 'class') && isObj(d.stk)) o.stk = cleanSk(d.stk); if (k === 'prefs' && id === 'stkNow') return cleanSkNow(d);
  if (k === 'students' && cleanSup(d.sup)) o.sup = cleanSup(d.sup);
  if (k === 'students' && isObj(d.day)) { const t = cleanTT(d.day); if (t.rows.length) o.day = t; }
  if (k === 'prefs' && id === 'class' && isObj(d.gset)) o.gset = cleanGs(d.gset); if (k === 'prefs' && id === 'class' && isObj(d.pset)) o.pset = cleanPset(d.pset); if (k === 'prefs' && id === 'class' && isObj(d.ckset)) o.ckset = cleanCk(d.ckset); if (k === 'prefs' && id === 'class' && cleanOx(d.oxq).length) o.oxq = cleanOx(d.oxq);
  if ((k === 'students' || k === 'prefs' && id === 'class') && Array.isArray(d.pals)) { const l = cleanPals(d.pals); if (l.length) o.pals = l; }
  if (k === 'prefs' && id === 'day') { const t = cleanTT(d); return t.rows.length ? t : null; }
  if (k === 'students' && Array.isArray(d.goals)) { const seen = new Set(), l = d.goals.filter(isObj).map(g => shape({ id: 's!', t: 's!', at: 'n!', done: 'n', a: 's' }, g)).filter(g => g && goodId(g.id) && g.t.trim() && !seen.has(g.id) && seen.add(g.id)).slice(0, 60); if (l.length) o.goals = l; }
  if (k === 'pics' && !(o.svg = cleanSvg(o.svg, 200, 200))) return null;
  if (k === 'staff') { if (o.art && !Object.hasOwn(ART, o.art)) o.art = 'pencil'; if (!STAFF.some(s => s.id === id) && !(o.name && 'job' in o)) return null; }
  if (k === 'chats' || k === 'rooms') { if (!Array.isArray(d.msgs)) return null; o.msgs = d.msgs.filter(isObj).map(m => shape(MSG, m)).filter(m => m && (m.r === 'u' || m.r === 'a' && m.s)); if (k === 'chats' && !o.msgs.length) return null; }
  if (k === 'logs') { if (!isObj(d.rows)) return null; o.rows = Object.fromEntries(Object.entries(d.rows).filter(([i, r]) => goodId(i) && isObj(r)).map(([i, r]) => [i, { how: '', help: [], memo: '', ...shape({ how: 's', help: 'a', memo: 's', goal: 'a' }, r), ...(cleanOwn(r.own) && { own: cleanOwn(r.own) }), ...(cleanRests(r.rest).length && { rest: cleanRests(r.rest) }), ...(wdClean(r.say) && { say: wdClean(r.say) }) }])); if (!Object.keys(o.rows).length) return null; }
  if (k === 'sets') { o.name = lsTidy(o.name); o.c = cleanSet(d.c); if (!o.name || !o.c) return null; }
  if (k === 'clips') { const x = cleanClip(d); return x && /^c\w{1,60}$/.test(id) ? { ...x, ...(o.up && { up: o.up }) } : null; }
  if (k === 'news') { const x = cleanNw(d); return x && id === nwKey(x.at) ? x : null; }
  if (k === 'terms') return TEID.test(id) ? cleanTe(d) : null;
  if (k === 'prefs' && !KEEPPREF.includes(id)) return null;
  return bytes(JSON.stringify(o)) > 250000 ? null : o;
}
function readApp(text, kind) {
  let j; try { j = JSON.parse(text); } catch {} const what = kind ? '사진' : '백업';
  if (!isObj(j) || j.app !== APP) throw new Error(`이 앱에서 만든 ${what} 파일이 아닙니다.`); if (kind && j.kind !== kind) throw new Error('사진 파일이 아니라 전체 백업 파일입니다. 설정의 백업 불러오기에서 열어 주세요.'); if (!kind && j.kind) throw new Error('전체 백업이 아니라 사진 파일입니다. 수업 화면의 우리 반 사진에서 불러와 주세요.'); if (!(j.v <= MARK)) throw new Error('더 새로운 앱에서 만든 파일입니다. 앱을 새로 연 뒤 다시 해 주세요.'); return j;
}
// 잠긴 파일이면 비밀번호를 물어 연다. 묻다가 그만두면 null
async function unseal(j, askPw) {
  let raw = j.data;
  if (j.lock) {
    if (!canLock()) throw new Error('이 창에서는 잠긴 파일을 열 수 없습니다. 컴퓨터의 Chrome이나 Claude 앱에서 해 주세요.');
    const pw = await askPw(); if (pw == null) return null; const n = +j.lock.n; let buf;
    try { if (!(n >= 1000 && n <= 2e6)) throw 0; buf = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: from64(j.lock.iv) }, await lockKey(pw, from64(j.lock.salt), n), from64(j.body)); } catch { throw Object.assign(new Error('비밀번호가 맞지 않거나 파일이 손상되었습니다.'), { again: true }); }
    raw = JSON.parse(new TextDecoder().decode(buf));
  }
  if (!raw || typeof raw !== 'object') throw new Error('파일의 내용이 비어 있습니다.'); return raw;
}
async function openFile(text, askPw) {
  const j = readApp(text), raw = await unseal(j, askPw); if (!raw) return null; if (!isObj(raw)) throw new Error('백업 파일의 내용이 비어 있습니다.');
  const data = {}; let bad = 0; for (const k in box) { data[k] = new Map(); if (isObj(raw[k])) for (const [id, d] of Object.entries(raw[k])) { const x = fit(k, id, d); if (x) data[k].set(id, x); else if (!(k === 'prefs')) bad++; } }
  return { at: Number(j.at) || 0, data, bad };
}

/* ---------- 불러오기 ---------- */
const flat = x => JSON.stringify(x, (_, v) => isObj(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => a < b ? -1 : 1)) : v);
// 새로 더할 것, 바꿀 것, 그대로 둘 것을 미리 센다. over이면 같은 것도 백업 때의 내용으로 바꾼다
const BYKID = ['logs', 'news', 'terms']; // 문서 하나에 여러 학생의 줄이 있는 목록
function planBack(data, over) {
  const out = {}; for (const [key, , lists] of PACKS) {
    const p = out[key] = { add: [], swap: [], keep: 0, same: 0 };
    for (const k of lists) for (const [id, d] of data[k]) {
      const now = box[k].get(id); if (!now) { p.add.push([k, id, d]); continue; }
      if (flat(now) === flat(d) || flat(fit(k, id, now) || now) === flat(d)) { p.same++; continue; }
      if (over) { p.swap.push([k, id, BYKID.includes(k) ? { ...d, rows: { ...now.rows, ...d.rows } } : d]); continue; }
      const lost = BYKID.includes(k) ? Object.entries(d.rows).filter(([i]) => !Object.hasOwn(now.rows, i)) : []; // 카드를 지워 빠진 학생의 줄만 되살린다
      if (lost.length) p.swap.push([k, id, { ...now, rows: { ...now.rows, ...Object.fromEntries(lost) } }]); else p.keep++;
    }
  }
  return out;
}
// 여덟 개씩 나누어 쓴다. 쓰는 동안에는 화면을 다시 그리지 않는다. 되돌릴 수 있게 바뀌기 전 내용을 돌려준다
async function bulk(list, tell) {
  const undo = [], was = paint; let fail = ''; paint = () => {};
  try {
    for (let i = 0; i < list.length && !fail; i += 8) {
      const res = await Promise.all(list.slice(i, i + 8).map(async ([k, id, d]) => {
        const before = box[k].get(id) || null;
        if (d && !before && k === 'saved') d = { ...d, title: uniq(d.title, id) };
        if (d && !before && k === 'students' && rows('students').some(s => s.id !== id && s.alias === d.alias)) d = { ...d, alias: `${d.alias} (백업)`.slice(0, 26) };
        if (d) box[k].set(id, d); else box[k].delete(id); const r = await flush(k, id, 6, false); if (r === true) undo.push([k, id, before]); else if (before) box[k].set(id, before); else box[k].delete(id); return r;
      }));
      fail = res.find(r => r !== true) || ''; tell?.(Math.min(i + 8, list.length));
    }
  } finally { paint = was; for (const k in box) paint(k); }
  return { undo, fail };
}
function restoreDlg() {
  if (!ready()) return; if (runs.size) return toast('직원이 일하는 중입니다. 답이 끝난 뒤에 불러와 주세요.');
  let got = null, over = false, plans = {}, busy = false, undo = null; const on = new Set(PACKS.map(s => s[0]));
  const f = openDlg('<div id="kBox" class="stack"></div>'), live = () => f.isConnected, box1 = $('kBox');
  const first = (msg = '') => { box1.innerHTML = `<h2>백업 불러오기</h2><p class="sub">파일을 고르면 무엇이 들어오는지 먼저 보여 드립니다. 바로 바뀌지 않습니다.</p><label class="f" for="kFile">백업 파일 (.json)<input id="kFile" type="file" accept=".json,application/json"></label>${msg ? `<p class="warn" role="alert">${esc(msg)}</p>` : ''}<div class="row">${CLOSE}</div>`; $('kFile').onchange = e => { const x = e.target.files[0]; if (x) read(x); }; };
  const askPw = () => new Promise(r => { box1.innerHTML = `<h2>비밀번호를 적어 주세요</h2><label class="f" for="kPw">이 파일을 만들 때 정한 비밀번호<input id="kPw" type="password" autocomplete="off" maxlength="100"></label><p class="warn" id="kNo" role="alert" hidden></p><div class="row"><button class="main">열기</button><button type="button" class="line" id="kX">다른 파일 고르기</button>${CLOSE}</div>`; if (pwMsg) { $('kNo').textContent = pwMsg; $('kNo').hidden = false; } $('kPw').focus(); $('kX').onclick = () => { r(null); first(); }; f.onsubmit = e => { e.preventDefault(); const v = $('kPw')?.value; if (v) { box1.innerHTML = '<h2>백업 불러오기</h2><p class="sub" role="status">파일을 여는 중입니다.</p>'; r(v); } }; });
  let pwMsg = '';
  const read = async file => {
    if (file.size > 300e6) return first('파일이 너무 큽니다. 이 앱에서 만든 백업 파일인지 확인해 주세요.'); pwMsg = ''; const text = await file.text().catch(() => '');
    for (;;) { try { got = await openFile(text, askPw); plans = {}; if (got && live()) review(); return; } catch (e) { if (!live()) return; if (e.again) { pwMsg = e.message; continue; } return first(e.message || '파일을 열지 못했습니다.'); } }
  };
  const review = () => {
    f.onsubmit = e => { e.preventDefault(); run(); }; const plan = plans[over] ||= planBack(got.data, over), sum = PACKS.filter(s => on.has(s[0])).reduce((n, s) => n + plan[s[0]].add.length + plan[s[0]].swap.length, 0);
    box1.innerHTML = `<h2>${got.at ? day(got.at) + '에 만든 백업' : '백업'}</h2><p class="sub">불러올 것을 고르세요. 지금 앱에만 있는 내용은 지우지 않습니다.</p>
      <div class="stack" style="gap:8px">${PACKS.map(([k, name]) => { const p = plan[k], t = [p.add.length && `새로 ${p.add.length}개`, p.swap.length && `바뀜 ${p.swap.length}개`, p.keep && `지금 것 그대로 ${p.keep}개`, p.same && `이미 같음 ${p.same}개`].filter(Boolean).join(', ') || '들어 있지 않음'; return `<button type="button" class="line kset" data-k="${k}" aria-pressed="${on.has(k)}"><b>${on.has(k) ? '✓ ' : ''}${name}</b><span class="small">${t}</span></button>`; }).join('')}</div>
      <label class="f" for="kOver">앱에 이미 있는데 내용이 다르면<select id="kOver"><option value="">지금 앱의 내용을 그대로 두기 (추천)</option><option value="1"${over ? ' selected' : ''}>백업 때의 내용으로 바꾸기</option></select></label>
      ${got.bad ? `<p class="warn">알아볼 수 없는 내용 ${got.bad}개는 빼고 불러옵니다.</p>` : ''}<p class="sub" id="kMsg" role="status">${sum ? '' : '더하거나 바꿀 것이 없습니다. 고른 내용은 이미 앱에 있습니다.'}</p><div class="row"><button class="main" id="kRun"${sum ? '' : ' disabled'}>${sum ? `${sum}개 불러오기` : '불러오기'}</button>${CLOSE}</div>`;
    $('kOver').onchange = e => { over = !!e.target.value; review(); $('kOver').focus(); };
  };
  f.onclick = e => { const k = e.target.closest('[data-k]')?.dataset.k; if (k && !busy) { on.has(k) ? on.delete(k) : on.add(k); review(); f.querySelector(`[data-k=${k}]`).focus(); } if (e.target.id === 'kUndo') back(); };
  const work = async (list, word) => {
    busy = true; box1.innerHTML = `<h2>${word}</h2><p role="status" id="kMsg">${list.length}개를 옮기는 중입니다.</p><p class="sub">끝날 때까지 창을 열어 두세요.</p>`;
    const r = await bulk(list, n => { if ($('kMsg') && live()) $('kMsg').textContent = `${list.length}개 가운데 ${n}개를 옮겼습니다.`; }); busy = false; return r;
  };
  const run = async () => {
    if (busy) return; if (runs.size) return toast('직원이 일하는 중입니다. 답이 끝난 뒤에 불러와 주세요.'); const plan = planBack(got.data, over), list = PACKS.filter(s => on.has(s[0])).flatMap(s => [...plan[s[0]].add, ...plan[s[0]].swap]); if (!list.length) return;
    const r = await work(list, '불러오는 중입니다'); undo = r.undo; const t = r.fail ? `${list.length}개 가운데 ${undo.length}개까지 불러왔습니다. ${r.fail === 'quota_exceeded' ? '저장 공간이 가득 찼습니다. 쓰지 않는 자료를 지운 뒤 다시 해 주세요.' : '연결을 확인하고 다시 불러오면 나머지가 들어옵니다.'}` : `${undo.length}개를 불러왔습니다.`;
    if (!live()) return toast(t, undo.length ? '되돌리기' : '', () => bulk(undo.reverse()));
    box1.innerHTML = `<h2>${r.fail ? '끝까지 불러오지 못했습니다' : '불러왔습니다'}</h2><p role="status">${t}</p>${pref().on && desk && !r.fail ? '<p class="sub">컴퓨터 폴더에도 넣으려면 설정에서 모든 노트 다시 넣기를 눌러 주세요.</p>' : ''}<div class="row"><button type="button" class="main" data-close>확인</button>${undo.length ? '<button type="button" class="line" id="kUndo">불러오기 전으로 되돌리기</button>' : ''}</div>`;
  };
  const back = async () => { if (busy || !undo) return; const r = await work(undo.reverse(), '되돌리는 중입니다'); undo = null; const t = r.fail ? '모두 되돌리지는 못했습니다. 연결을 확인해 주세요.' : '불러오기 전으로 되돌렸습니다.'; if (live()) closeDlg(); toast(t); };
  dlg.addEventListener('cancel', e => { if (busy && live()) e.preventDefault(); }); f.onsubmit = e => e.preventDefault(); first();
}

/* ---------- 설정 화면과 알림 ---------- */
const lastBack = () => box.prefs.get('backup')?.at || 0;
function paintBackup() {
  const at = lastBack(), el = $('setBackup'); if (!el) return;
  el.innerHTML = `<h3>전체 백업과 불러오기</h3><p class="sub">학생 카드, 수업 기록, 한 주 소식, 학기말 평가, 노트와 그림, 대화, 저장한 수업, 영상의 단계, 직원과 수첩을 파일 하나로 내려받습니다. 실수로 지웠거나 다른 계정으로 옮길 때 다시 불러옵니다.</p><p>${at ? `마지막 백업: ${new Date(at).toLocaleDateString('ko-KR', { dateStyle: 'long' })}` : '아직 백업한 적이 없습니다.'}</p><div class="row">${downloads ? '<button type="button" class="main" data-bk="save">백업 파일 만들기</button>' : ''}<button type="button" class="line" data-bk="load">백업 불러오기</button></div>${downloads ? '' : '<p class="small">이 창에서는 파일을 내려받을 수 없습니다. 컴퓨터의 Claude 앱이나 브라우저에서 열어 주세요.</p>'}`;
}
$('setBackup').onclick = e => { const b = e.target.dataset.bk; if (b === 'save') backupDlg(); if (b === 'load') restoreDlg(); };
// 한 달 넘게 백업하지 않았으면 일주일에 한 번만 알린다
let nudged = false;
function nudge() {
  if (nudged || mode === 'load') return; nudged = true;
  setTimeout(() => {
    const made = [...box.logs.values(), ...[...box.saved.values()].filter(n => !n.demo)].map(x => x.at).filter(Number.isFinite), now = Date.now(), last = lastBack();
    if (!downloads || S.live || dlg.open || made.length < 5 || now - (last || Math.min(...made)) < (last ? 30 : 7) * DAY || now - local.get('nudge', 0) < 7 * DAY) return;
    local.set('nudge', now); toast(last ? '마지막 백업이 한 달 넘게 지났습니다.' : '쌓인 자료를 아직 백업하지 않았습니다.', '백업하기', backupDlg);
  }, 4000);
}
