// 저장소. 보는 사람만 읽을 수 있는 개인 공간(data/users/<id>/lists/...)에 목록별로 넣는다.
// students 학생 카드, notes 업무 수첩, saved 지식그물 노트, staff 새 직원과 바꾼 역할, chats 1:1 대화, rooms 단톡방, prefs 설정, pics 낱말 그림, logs 수업 기록, news 한 주 소식, terms 학기말 평가, sets 저장한 수업, clips 영상의 단계와 자막
const $ = i => document.getElementById(i);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const use = n => window.claude?.use ? window.claude.use(n).catch(() => null) : Promise.resolve(null);
const nid = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const day = t => new Date(t).toLocaleDateString('ko-KR', { month: 'long', day: 'numeric' });
const local = { get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };

const box = { students: new Map(), notes: new Map(), saved: new Map(), staff: new Map(), chats: new Map(), rooms: new Map(), prefs: new Map(), pics: new Map(), logs: new Map(), news: new Map(), terms: new Map(), sets: new Map(), clips: new Map() };
const pend = new Map(), heard = new Set();
let mode = 'load', col = null, paint = () => {}, toastT = 0, tail = ''; // tail: 다음 알림 뒤에 붙일 말

function toast(msg, label, fn) {
  $('toastT').textContent = [msg, tail].filter(Boolean).join(' '); tail = ''; $('toastB').hidden = !label; $('toastB').textContent = label || '';
  $('toastB').onclick = () => { $('toast').hidden = true; fn?.(); };
  ($('dlg').open ? $('dlg') : document.body).append($('toast')); // 열린 창 위에서도 보이고 눌리게
  $('toast').hidden = false; clearTimeout(toastT);
  toastT = setTimeout(() => { $('toast').hidden = true; }, label ? 9000 : 4500);
}
let said = '';
function notice(t) { said = t || ''; paintNote(); }
function paintNote() {
  const n = late.size, el = $('note'); el.hidden = !said && !n; el.textContent = said; if (!n) return;
  const b = document.createElement('button'); b.type = 'button'; b.className = 'line'; b.textContent = '지금 저장하기';
  b.onclick = async () => { lateGap = LATE; await sendLate(); if (late.size) toast('아직 저장소와 이어지지 않습니다. 잠시 뒤 저절로 다시 해 봅니다.'); };
  el.append(`${said ? ' ' : ''}${lateWhy === 'quota_exceeded' ? '저장 공간이 가득 찼습니다. 쓰지 않는 자료를 지워 주세요. ' : ''}저장소에 넣지 못한 것이 ${n}개 있습니다. ${[...late.values()].every(Boolean) ? '이 기기에 적어 두었고, 연결되면 저절로 저장합니다.' : '저장될 때까지 이 창을 닫지 마세요.'} `, b);
}

/* ---------- 저장하지 못한 것 ---------- */
// 저장소에 쓰기 전에 이 컴퓨터(localStorage)에 먼저 적고, 들어간 것을 확인하면 지운다. 연결이 끊기거나 창을 바로 닫아도 잃지 않는다
const LATE = 10000, late = new Map(), base = {}; // late: 아직 못 넣은 것(여기에 적어 두었으면 'here', 지난번에 적은 것이면 'disk', 못 적었으면 ''), base: 저장소가 마지막으로 보낸 목록
let owner = '', lateT = 0, lateGap = LATE, lateWhy = '', sending = false;
const cut = key => { const i = key.indexOf('/'); return [key.slice(0, i), key.slice(i + 1)]; }, spot = key => `late/${owner}/${key}`;
const canon = x => JSON.stringify(x ?? null, (_, v) => v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => a < b ? -1 : 1)) : v);
const sign = x => { const t = canon(x); let h = 5381; for (let i = 0; i < t.length; i++) h = (h * 33 ^ t.charCodeAt(i)) >>> 0; return t.length + '.' + h; };
const onDisk = key => { try { return JSON.parse(localStorage.getItem(spot(key))); } catch { return null; } }, offDisk = key => { try { localStorage.removeItem(spot(key)); } catch {} };
function hold(key) { const [k, id] = cut(key); try { localStorage.setItem(spot(key), JSON.stringify({ d: box[k].get(id) ?? null, b: onDisk(key)?.b ?? sign(base[k]?.get(id)) })); return 'here'; } catch { offDisk(key); return ''; } }
function setLate(key, where, why = '') { const fresh = !late.has(key); late.set(key, where); lateWhy = why; paintNote(); if (!lateT) lateT = setTimeout(sendLate, lateGap); return fresh; }
function freeLate(key) { offDisk(key); if (late.delete(key)) { if (!late.size) lateWhy = ''; paintNote(); } }
// 지난번에 저장하지 못하고 닫은 것. 그사이 다른 기기에서 고쳤으면 나중에 고친 쪽을 남긴다
function takeLate(k, next) {
  let keys = [], lost = 0; try { keys = Object.keys(localStorage).filter(x => x.startsWith(spot(k + '/'))).map(x => x.slice(spot('').length)); } catch {}
  for (const key of keys) {
    const id = cut(key)[1], x = onDisk(key), cur = next.get(id); if (!x || canon(cur) === canon(x.d)) { offDisk(key); continue; }
    if (sign(cur) !== x.b && !((x.d?.up || 0) > (cur?.up || 0))) { offDisk(key); lost++; continue; }
    if (x.d) next.set(id, x.d); else next.delete(id); late.set(key, 'disk');
  }
  if (lost) toast('다른 기기에서 나중에 고친 것이 있어 그것을 남겼습니다.');
}
async function sendLate() {
  clearTimeout(lateT); lateT = 0; if (mode !== 'db' || sending || !late.size) return; sending = true; const all = late.size;
  for (const key of [...late.keys()]) {
    if (pend.has(key)) continue; const [k, id] = cut(key);
    if (late.get(key) === 'disk' && !onDisk(key)) { const b = base[k]?.get(id); if (b) box[k].set(id, b); else box[k].delete(id); late.delete(key); paint(k); continue; } // 다른 창에서 이미 저장했다
    if (await flush(k, id, 0) !== true) break;
  }
  sending = false; paintNote();
  if (late.size) { lateGap = Math.min(60000, lateGap * 2); clearTimeout(lateT); lateT = setTimeout(sendLate, lateGap); } else { lateGap = LATE; clearTimeout(lateT); lateT = 0; if (!inLive()) toast(`저장하지 못했던 ${all}개를 모두 저장했습니다.`); }
}
const inLive = () => document.body.classList.contains('inclass'); // 학생이 보는 동안에는 알림을 띄우지 않는다
addEventListener('online', () => { lateGap = LATE; sendLate(); });
document.addEventListener('visibilitychange', () => { if (!document.hidden) sendLate(); });

async function openStore() {
  const slow = setTimeout(() => notice('저장소를 여는 데 시간이 걸리고 있습니다. 조금만 기다려 주세요.'), 10000);
  const [db, user] = await Promise.all([use('db'), use('user')]);
  const uid = await user?.id?.().catch(() => null);
  if (!db || !uid) {
    clearTimeout(slow); mode = 'mem';
    notice('지금은 저장 기능을 쓸 수 없습니다. 대화와 자료는 이 창을 닫으면 사라집니다.');
    for (const k in box) paint(k);
    return;
  }
  owner = uid; col = k => db.collection(`data/users/${uid}/lists/${k}`);
  for (const k in box) col(k).onSnapshot(snap => {
    const next = new Map(snap.docs.map(d => [d.id, d.data()]));
    const live = !snap.metadata.fromCache; if (live) base[k] = new Map(next);
    for (const key of new Set([...pend.keys(), ...late.keys()])) { const [pk, id] = cut(key); if (pk === k) { if (box[k].has(id)) next.set(id, box[k].get(id)); else next.delete(id); } }
    if (live && !heard.has(k)) takeLate(k, next); box[k] = next;
    if (live && !heard.has(k)) { heard.add(k); if (heard.size === Object.keys(box).length) { mode = 'db'; clearTimeout(slow); notice(''); for (const j in box) if (j !== k) paint(j); sendLate(); takeLive(); } }
    paint(k);
  }, () => { clearTimeout(slow); notice('저장소와 연결이 끊어졌습니다. 앱을 새로 열어 주세요.'); });
}
const ready = () => mode !== 'load' || (toast('저장소를 여는 중입니다. 잠시 뒤 다시 해 주세요.'), false);

// 같은 문서는 한 번에 하나씩 쓴다. 쓰는 동안 바뀌면 마지막 내용만 이어서 쓴다.
// 잠깐의 거절은 쉬었다가 다시 쓴다(tries번). 다 쓰면 true, 못 쓰면 이유를 돌려준다. keep이면 못 쓴 것을 적어 두었다가 연결되면 다시 쓴다
async function flush(k, id, tries = 1, keep = true) {
  const key = k + '/' + id;
  if (mode !== 'db') return true;
  const where = keep ? hold(key) : ''; if (late.has(key) && keep) late.set(key, where);
  if (pend.has(key)) { pend.set(key, true); return true; }
  pend.set(key, false); let done = true; const slow = keep && setTimeout(() => setLate(key, onDisk(key) ? 'here' : ''), 8000); // 답이 없으면 못 넣은 것으로 본다
  const write = async () => { for (let n = 0; ; n++) { const d = box[k].get(id); try { return await (d ? col(k).doc(id).set(d) : col(k).doc(id).delete()); } catch (e) { if (n >= tries || !/^(unavailable|resource_exhausted)$/.test(e?.code)) throw e; await new Promise(r => setTimeout(r, Math.min(15000, 700 * 2 ** n) * (0.7 + Math.random() * 0.6))); } } };
  try {
    do { pend.set(key, false); await write(); } while (pend.get(key));
    freeLate(key);
  } catch (e) {
    done = e?.code || 'unavailable';
    if (!keep) toast(done === 'quota_exceeded' ? '저장 공간이 가득 찼습니다. 쓰지 않는 자료를 지워 주세요.' : '저장하지 못했습니다. 연결을 확인해 주세요.');
    else if (done === 'invalid_argument') { freeLate(key); toast('내용이 너무 길어 저장하지 못했습니다. 나누어서 저장해 주세요.'); }
    else { const at = onDisk(key) ? 'here' : ''; if (setLate(key, at, done) && !inLive()) toast(at ? '지금은 저장소에 넣지 못해 이 기기에 적어 두었습니다. 연결되면 저절로 저장합니다.' : '저장하지 못했습니다. 연결될 때까지 이 창을 닫지 마세요.'); }
  }
  clearTimeout(slow); pend.delete(key); if (done === true && late.size && !sending) { clearTimeout(lateT); lateT = setTimeout(sendLate, 400); } return done;
}
function put(k, data, id) {
  if (!ready()) return false;
  id ||= nid('x'); box[k].set(id, data); paint(k); flush(k, id); return id;
}
function drop(k, id, msg) {
  const was = box[k].get(id); if (!was || !ready()) return;
  box[k].delete(id); paint(k); flush(k, id);
  if (msg) toast(msg, '되돌리기', () => put(k, was, id));
}
const rows = k => [...box[k]].map(([id, d]) => ({ ...d, id })).sort((a, b) => (b.up || b.at || 0) - (a.up || a.at || 0));

/* 직원: 처음부터 있던 아홉 명 + 채용한 직원. 역할을 고치면 staff 목록에 덮어쓸 내용만 넣는다 */
const team = () => [...STAFF.map(s => ({ ...s, ...box.staff.get(s.id), id: s.id, base: true })), ...rows('staff').filter(s => !STAFF.some(b => b.id === s.id)).reverse()].filter(s => !s.off);
const staffOf = id => team().find(s => s.id === id) || { ...(STAFF.find(s => s.id === id) || {}), ...box.staff.get(id), id, name: box.staff.get(id)?.name || STAFF.find(s => s.id === id)?.name || '퇴사한 직원', gone: true };

/* 개인정보로 보이는 말 */
const RISK = [
  [/\d{6}\s?-?\s?[1-4]\d{6}/, '주민등록번호'], [/01[016789][-.\s]?\d{3,4}[-.\s]?\d{4}/, '전화번호'], [/[\w.+-]+@[\w-]+\.\w+/, '이메일 주소'],
  [/[가-힣]{2,}(초등학교|초교|중학교|특수학교)/, '학교 이름'],
  [/자폐|지적\s?장애|지체\s?장애|발달\s?장애|청각\s?장애|시각\s?장애|언어\s?장애|학습\s?장애|다운\s?증후군|뇌성마비|뇌전증|ADHD|진단명|장애\s?(정도|등급)/i, '장애명이나 진단명']];
const risks = t => RISK.filter(([r]) => r.test(t)).map(([, n]) => n);
