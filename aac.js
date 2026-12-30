// 의사소통판 낱말 기록. 학생이 판에서 누른 낱말과, 두 낱말 이상 모아 '말하기'를 누른 것을 센다. Claude를 부르지 않는다
// 수업하는 동안은 S.live.said에 { 학생 카드 id 또는 'all': { w, s } }로 두고, 수업 기록의 학생 줄에 say: { w: [{ w: 낱말, n: 번 }], s: [{ p: [이은 낱말], n: 번 }] }로 남긴다
// 선생님이 시범으로 누른 것(S.live.model)은 세지 않는다
const MAXWD = 60, MAXSENT = 12, wdOn = () => box.prefs.get('logs')?.words !== false;
const wdKey = x => Array.isArray(x) ? x.map(wdKey).join(' ') : norm(x).replace(/[?!.,~\s]/g, '') || norm(x);
function wdAdd(l, f, x, n) { const y = l.find(z => wdKey(z[f]) === wdKey(x)); if (y) y.n = Math.min(999, y.n + n); else l.push({ [f]: x, n }); }
// 저장된 것 가운데 아는 것만 쓴다. 많이 누른 것부터
function wdClean(o) {
  const num = n => Number.isInteger(n) && n > 0 ? Math.min(n, 999) : 0, l = x => Array.isArray(x) ? x.filter(isObj) : [], cut1 = x => typeof x === 'string' ? x.trim().slice(0, 20) : '', w = [], s = [];
  for (const x of l(o?.w)) if (cut1(x.w) && num(x.n)) wdAdd(w, 'w', cut1(x.w), num(x.n));
  for (const x of l(o?.s)) { const p = (Array.isArray(x.p) ? x.p : []).map(cut1).filter(Boolean).slice(0, 8); if (p.length > 1 && num(x.n)) wdAdd(s, 'p', p, num(x.n)); }
  const top = x => x.sort((a, b) => b.n - a.n); return w.length ? { w: top(w).slice(0, MAXWD), s: top(s).slice(0, MAXSENT) } : null;
}
const wdSum = l => wdClean({ w: l.flatMap(o => o?.w || []), s: l.flatMap(o => o?.s || []) });

/* ---------- 학생 화면 ---------- */
const wdNow = () => (S.live.said ||= {})[lookKey()] ||= { w: [], s: [] }, wdMine = () => wdOn() && !S.live.model;
function wdHit(w) { S.live.sent = false; if (wdMine()) wdAdd(wdNow().w, 'w', w, 1); }
// 말하기를 누르기 전에 '하나 지우기'로 지운 낱말은 잘못 누른 것으로 보고 뺀다
function wdUndo(w) { if (!w || S.live.sent || !wdMine()) return; const l = wdNow().w, x = l.find(y => wdKey(y.w) === wdKey(w)); if (x && !--x.n) l.splice(l.indexOf(x), 1); }
// 같은 말을 다시 듣는 것은 세지 않는다
function wdSent(p) { if (!S.live.sent && p.length > 1 && wdMine()) wdAdd(wdNow().s, 'p', p, 1); if (p.length) S.live.sent = true; }
const wdOut = L => Object.entries(L?.said || {}).filter(([k]) => k === 'all' || box.students.has(k)).map(([k, o]) => ({ k, ...wdClean(o) })).filter(x => x.w);
// 선생님이 먼저 눌러 보여 주기. 켜 둔 동안에는 스위치를 쓰는 학생의 판도 손으로 누른다. 차례나 활동이 바뀌면 저절로 꺼진다
const modelBtn = () => wdOn() ? `<button type="button" class="line modelb" data-s="model" aria-pressed="${!!S.live.model}">${S.live.model ? '보여 주기 마치기' : '선생님이 보여 주기'}</button>` : '';
function modelSet(on) { const L = S.live; if (!!L.model === on) return; L.model = on; L.strip = []; L.sent = false; }
function modelFlip() { modelSet(!S.live.model); hush(); paintShow(); if (!scanning()) $('show').querySelector('[data-s=model]')?.focus({ preventScroll: true }); }

/* ---------- 수업 기록으로 ---------- */
const wdWords = (c, max) => c.w.slice(0, max).map(x => `${x.w} ${x.n}번`).join(', ') + (c.w.length > max ? ` 밖에 ${c.w.length - max}가지` : ''), wdSents = (c, max) => c.s.slice(0, max).map(x => `‘${x.p.join(' ')}’ ${x.n}번`).join(', ');
const wdLine = o => { const c = wdClean(o); return c ? `의사소통판 낱말: ${wdWords(c, 10)}${c.s.length ? `. 이어서 말한 것: ${wdSents(c, 5)}` : ''}` : ''; };
const wdMerge = l => [...new Set(l.map(x => x.k))].map(k => ({ k, ...wdSum(l.filter(x => x.k === k)) })).filter(x => x.w);
function wdRows(list, rows) { for (const { k, ...o } of list || []) if ((k === 'all' || box.students.has(k)) && wdClean(o)) (rows[k] ||= {}).say = wdClean(o); return rows; }
const wdVeil = (o, f = veil) => wdClean({ w: o.w.map(x => ({ ...x, w: f(x.w) })), s: o.s.map(x => ({ ...x, p: x.p.map(f) })) });

/* ---------- 모아 보기 ---------- */
// 세어서 보여 주기만 하고 뜻은 선생님이 정한다
const wdOf = kid => logsOf(kid).map(x => ({ ...x, say: wdClean(x.say) })).filter(x => x.say);
// 앞선 기록에 없던 낱말. 첫 기록의 낱말은 모두 처음이므로 뺀다
function wdNews(list) {
  const had = new Set(), out = []; [...list].reverse().forEach((x, i) => { for (const { w } of x.say.w) { if (i && !had.has(wdKey(w))) out.unshift({ w, at: x.at, id: x.id }); had.add(wdKey(w)); } }); return out;
}
// 이 학생이 쓴 판마다, 지금 판에 보이지만 한 번도 누르지 않은 낱말
function wdLeft(list) {
  const had = new Set(list.flatMap(x => x.say.w.map(y => wdKey(y.w)))), ids = [...new Set(list.flatMap(x => box.logs.get(x.id)?.notes || []))];
  return ids.map(id => {
    const n = box.saved.get(id), b = n && useKind({ ...n, id }) === 'board' && board(n.text); if (!b) return null;
    const all = [...new Map(b.cells.filter(c => c && !n.mask?.includes(symWord(c.w))).map(c => [wdKey(c.w), c.w])).values()], left = all.filter(w => !had.has(wdKey(w)));
    return left.length < all.length ? { id, title: n.title, left } : null;
  }).filter(Boolean);
}
const wdCell = (w, t = '') => `<div class="wcell">${symOf(w) ? img(symOf(w)) : ''}<b>${esc(w)}</b>${t ? `<span class="small">${t}</span>` : ''}</div>`;
function wdView(kid) {
  const l = wdOf(kid), c = wdSum(l.map(x => x.say)), hits = l.reduce((a, x) => a + x.say.w.reduce((b, y) => b + y.n, 0), 0), news = wdNews(l), left = wdLeft(l), fresh = new Set(news.map(x => x.id + ' ' + wdKey(x.w))), TOP = 24;
  return `<p>수업 기록 ${l.length}개에서 낱말 ${c.w.length}가지를 모두 ${hits}번 눌렀습니다.</p><p class="small">눌러 보며 익히는 낱말도 함께 셉니다. 많이 눌렀다고 꼭 그 말을 하려던 것은 아닐 수 있습니다. 말소리나 몸짓으로 한 말은 들어 있지 않습니다.</p>
    <section class="lgroup"><h3>자주 누른 낱말</h3><div class="wgrid">${c.w.slice(0, TOP).map(x => wdCell(x.w, `${x.n}번`)).join('')}</div>${c.w.length > TOP ? `<p class="small">그 밖에 ${esc(c.w.slice(TOP).map(x => `${x.w} ${x.n}번`).join(', '))}</p>` : ''}</section>
    ${c.s.length ? `<section class="lgroup"><h3>이어서 말한 것</h3><p class="small">낱말을 두 개 이상 모아 ‘말하기’를 누른 것입니다.</p>${c.s.map(x => `<div class="gline"><span class="own">${x.p.map(w => symOf(w) ? img(symOf(w)) : '').join('')}${esc(x.p.join(' '))}</span><span>${x.n}번</span></div>`).join('')}</section>` : ''}
    ${news.length ? `<section class="lgroup"><h3>새로 누르기 시작한 낱말</h3><div class="wgrid">${news.slice(0, 12).map(x => wdCell(x.w, day(x.at))).join('')}</div></section>` : ''}
    ${left.some(b => b.left.length) ? `<section class="lgroup"><h3>판에 있지만 아직 누르지 않은 낱말</h3><p class="small">선생님이 먼저 눌러 보여 주거나, 자주 쓸 낱말로 바꾸어 볼 수 있습니다.</p>${left.filter(b => b.left.length).map(b => `<div class="lent wleft"><div><b>${esc(b.title)}</b><p>${esc(b.left.join(', '))}</p></div><button type="button" class="line" data-bd="${esc(b.id)}" aria-label="${esc(b.title)} 판 고치기">판 고치기</button></div>`).join('')}</section>` : ''}
    <section class="lgroup"><h3>날짜별로 보기</h3>${l.slice(0, 60).map(x => `<div class="lent"><span class="small">${day(x.at)}</span><div><b>${esc(x.topic)}</b><p>${x.say.w.map(y => `${esc(y.w)} ${y.n}번${fresh.has(x.id + ' ' + wdKey(y.w)) ? ' <span class="tagd">새 낱말</span>' : ''}`).join(', ')}</p>${x.say.s.length ? `<p class="small">이어서 말한 것: ${esc(wdSents(x.say, MAXSENT))}</p>` : ''}</div><button type="button" class="line" data-e="${esc(x.id)}">고치기</button></div>`).join('')}${l.length > 60 ? '<p class="small">최근 60개만 보입니다. 인쇄와 복사에는 모두 들어갑니다.</p>' : ''}</section>`;
}
const wdLeftSay = kid => wdLeft(wdOf(kid)).filter(b => b.left.length).map(b => `${b.title}: ${b.left.join(', ')}`);
function wdTable(kid) {
  const l = wdOf(kid), c = wdSum(l.map(x => x.say)), cell = x => String(x || ' ').replace(/[|\n]/g, '/');
  return [`- 누른 낱말: ${wdWords(c, MAXWD)}`, c.s.length && `- 이어서 말한 것: ${wdSents(c, MAXSENT)}`, ...wdLeftSay(kid).map(t => `- 아직 누르지 않은 낱말 (${t.replace(': ', ') ')}`)].filter(Boolean).join('\n') + '\n\n| 날짜 | 활동 | 누른 낱말 | 이어서 말한 것 |\n|---|---|---|---|\n' + [...l].reverse().map(x => `| ${[ymd(x.at), x.topic, wdWords(x.say, MAXWD), wdSents(x.say, MAXSENT)].map(cell).join(' | ')} |`).join('\n');
}
const wdAsk = (kid, k) => k === 'next' ? `이 학생이 의사소통판에서 누른 낱말 기록을 보고, 다음에 쓸 판을 만들어 주세요. 자주 쓰는 낱말은 그대로 두고 새 낱말은 두세 개만 더해 주세요.${(t => t.length ? ` 아직 누르지 않은 낱말은 뺄지, 시범을 더 보일지 까닭과 함께 알려 주세요.\n아직 누르지 않은 낱말\n${t.map(x => '- ' + x).join('\n')}` : '')(wdLeftSay(kid))}` : '이 학생이 의사소통판에서 누른 낱말을 정리해 주세요. 자주 쓰는 말, 새로 쓰기 시작한 말, 이어서 말한 것을 날짜와 함께 적고, 의사소통 목표로 삼아 볼 만한 것을 두 가지 제안해 주세요.';
