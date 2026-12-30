// 돌아보기. 활동을 마친 학생이 표정과 그림을 눌러 스스로 말한다. 맞고 틀린 답은 없고, 말하지 않고 넘어갈 수 있다. Claude를 부르지 않는다
// 고른 답은 선생님이 본 모습(how)과 섞지 않고 수업 기록의 학생 줄에 own: { feel, did, best, next }로 따로 둔다
const FACE = (color, brow, mouth) => SQ(`<circle cx="100" cy="100" r="80" fill="${color}"/>${brow}${mouth}`), DOTS = '<circle cx="72" cy="84" r="8" fill="#1d1b16"/><circle cx="128" cy="84" r="8" fill="#1d1b16"/>';
const KID = (x, y, shirt, s = 1, mouth = 'M88 112q12 12 24 0') => `<g transform="translate(${x} ${y}) scale(${s}) translate(-100 -100)"><path d="M52 190q0-52 48-52t48 52z" fill="${shirt}"/><circle cx="100" cy="100" r="38" fill="#f3c9a0"/><path d="M61 100q-3-42 39-42t39 42q-14-20-39-20t-39 20z" fill="#3b2a20"/><circle cx="86" cy="100" r="3.5" fill="#1d1b16"/><circle cx="114" cy="100" r="3.5" fill="#1d1b16"/><path d="${mouth}" fill="none" stroke-width="5"/></g>`;
const LOOK = {
  feel: { ask: '오늘 활동 어땠어요?', opts: {
    good: ['좋았어요', FACE('#ffd43b', '<path d="M56 86q14-20 28 0M116 86q14-20 28 0" fill="none" stroke-width="8"/>', '<path d="M56 112h88q-6 44-44 44t-44-44z" fill="#fff"/>')],
    soso: ['그냥 그랬어요', FACE('#dfe6ee', DOTS, '<path d="M68 130h64" stroke-width="9"/>')],
    bad: ['싫었어요', FACE('#9cc4f2', `${DOTS}<path d="M50 68l28-14M150 68l-28-14" stroke-width="8"/>`, '<path d="M66 142q34-36 68 0" fill="none" stroke-width="9"/>')]
  } },
  did: { ask: '어떻게 했어요?', opts: {
    self: ['혼자 했어요', SQ(`<path d="M100 4l8 16 18 2-13 13 3 18-16-9-16 9 3-18-13-13 18-2z" fill="#ffd43b" stroke-width="5"/>${KID(100, 112, '#4a78ea', 0.94)}`)],
    help: ['도와줘서 했어요', SQ(`${KID(60, 78, '#ef7d22', 1.12)}${KID(142, 104, '#4a78ea')}<path d="M82 140q18 18 38 10" fill="none" stroke="#1d1b16" stroke-width="20"/><path d="M82 140q18 18 38 10" fill="none" stroke="#ef7d22" stroke-width="10"/>`)],
    hard: ['어려웠어요', SQ(`<path d="M62 38q-10-26 16-26 24 0 18 18-6 14-20 6-10-10 8-20 24-10 40 4 14 14-4 22" fill="none" stroke="#7a4fc9" stroke-width="7"/>${KID(100, 100, '#4a78ea', 1, 'M90 114q10-10 20 0')}<path d="M146 70q-12 18 0 24 12-6 0-24z" fill="#2f9be0" stroke-width="4"/>`)]
  } },
  best: { ask: '무엇이 가장 좋았어요?' },
  next: { ask: '다음에 또 할까요?', opts: {
    again: ['또 할래요', SQ('<path d="M154 66a64 64 0 1 0 10 50" fill="none" stroke="#1d1b16" stroke-width="28"/><path d="M154 66a64 64 0 1 0 10 50" fill="none" stroke="#1f8a4c" stroke-width="16"/><path d="M172 24v56h-56z" fill="#1f8a4c"/>')],
    other: ['다른 거 할래요', SQ('<circle cx="52" cy="100" r="34" fill="#e2452f" opacity=".45"/><path d="M96 100h20" stroke-width="10"/><path d="M110 82l20 18-20 18" fill="none" stroke-width="10"/><path d="M164 24l28 48h-56z" fill="#ffd43b"/><rect x="140" y="128" width="48" height="48" rx="6" fill="#2f9be0"/>')]
  } }
};
const lookAsks = () => (l => l.length ? l : ['feel'])(Object.keys(LOOK).filter(q => cls().ask.includes(q)));
const didToday = () => (x => x?.d === ymd(Date.now()) && Array.isArray(x.w) ? x.w : [])(cls().did); // 화면 밖에서 한 활동은 적은 날에만 쓴다

/* ---------- 고른 답 ---------- */
function cleanOwn(o) {
  const out = {}; for (const q in LOOK) { const v = o?.[q]; if (typeof v !== 'string') continue; if (q === 'best' ? v.trim() : Object.hasOwn(LOOK[q].opts, v)) out[q] = q === 'best' ? v.trim().slice(0, 80) : v; }
  return Object.keys(out).length ? out : null;
}
const ownList = o => Object.entries(cleanOwn(o) || {}).map(([q, v]) => q === 'best' ? `가장 좋았던 활동은 ${v}` : LOOK[q].opts[v][0]);
const ownSay = o => ownList(o).join(', '), ownPics = o => Object.entries(cleanOwn(o) || {}).filter(([q]) => q !== 'best').map(([q, v]) => img(LOOK[q].opts[v][1])).join('');
// 학생을 고르지 않고 함께 한 답은 몇 번씩 나왔는지 세어 반 전체 메모에 적어 둔다
function lookMemo(list) {
  const n = new Map(), best = new Map(); for (const a of list) { const o = cleanOwn(a); for (const q in o || {}) { const m = q === 'best' ? best : n, k = q === 'best' ? o[q] : LOOK[q].opts[o[q]][0]; m.set(k, (m.get(k) || 0) + 1); } }
  const say = m => [...m].map(([k, c]) => `${k} ${c}번`).join(', '); return [n.size && `돌아보기: ${say(n)}`, best.size && `가장 좋았던 활동: ${say(best)}`].filter(Boolean).join('. ');
}
// 기록 창에 미리 넣어 둘 줄. 놀이 결과가 있으면 그 줄에 더한다
function lookRows(look, rows) {
  const all = (look || []).filter(a => a.k === 'all'); for (const { k, ...a } of look || []) if (k !== 'all' && box.students.has(k) && cleanOwn(a)) (rows[k] ||= {}).own = cleanOwn(a);
  const memo = lookMemo(all); if (memo) (rows.all ||= {}).memo = [rows.all.memo, memo].filter(Boolean).join('. ').slice(0, MEMO); return rows;
}
// 수업이 끝날 때까지 고른 답. 가운데서 끝나도 고른 데까지 남긴다
function lookOut(L) {
  const kids = Object.entries(L?.look || {}).filter(([k]) => k !== 'all' && box.students.has(k)).map(([k, x]) => ({ k, ...cleanOwn(x.ans) })), all = [...(L?.lookAll || []), L?.look?.all?.ans].map(a => ({ k: 'all', ...cleanOwn(a) }));
  return [...kids, ...all].filter(a => Object.keys(a).length > 1);
}

/* ---------- 학생 화면 ---------- */
const lookKey = () => box.students.has(S.live.kid) ? S.live.kid : 'all', lookSt = () => (S.live.look ||= {})[lookKey()] ||= { at: 0, ans: {}, pick: null };
// 오늘 한 활동. 이 수업에서 연 것과 화면 밖에서 한 것
function lookActs() {
  const L = S.live, m = new Map(); for (const i of new Set(L.seen || [])) { if (i === 'look' || i === 'first' || i === 'stick' || i === 'day' || !itemKind(i)) continue; const t = i === 'tale' ? box.saved.get(L.tale?.note)?.title || '이야기 만들기' : itemTitle(i); m.set(t, tilePic(i)); }
  for (const w of didToday()) if (!m.has(w)) m.set(w, symOf(w)); return [...m].slice(-6);
}
const lookQs = () => lookAsks().filter(q => q !== 'best' || lookActs().length > 1);
const lookOpts = q => q === 'best' ? lookActs().map(([t, svg]) => [t, t, svg]) : Object.entries(LOOK[q].opts).filter(([k]) => nowView().many > 2 || k !== 'soso' && k !== 'hard').map(([k, [t, svg]]) => [k, t, svg]);
const lookEnd = st => cleanOwn(st.ans) ? '말해 줘서 고마워요!' : '괜찮아요. 말하고 싶을 때 말해 주세요.', lookSay = (st = lookSt()) => (q => q ? LOOK[q].ask : lookEnd(st))(lookQs()[st.at]);
const lookDone = k => { const x = S.live.look?.[k]; return shown() === 'look' && !!x && x.at >= lookQs().length; };
function lookView() {
  const L = S.live, st = lookSt(), qs = lookQs(), q = qs[st.at], acts = lookActs();
  if (!q) {
    const own = cleanOwn(st.ans) || {}, cards = Object.entries(own).map(([k, v]) => k === 'best' ? [v, acts.find(x => x[0] === v)?.[1]] : LOOK[k].opts[v]), many = L.who.filter(i => box.students.has(i)).length > 1;
    return `<p class="big" id="askP" tabindex="-1">${lookEnd(st)}</p>${cards.length ? `<div class="tiles small2 told">${cards.map(([t, svg]) => `<div class="tile">${img(svg)}<b>${esc(seen(t))}</b></div>`).join('')}</div>` : ''}<div class="acts"><button type="button" class="line" data-s="again">다시 고르기</button>${lookKey() === 'all' ? '<button type="button" class="line" data-s="other">다음 사람</button>' : many ? '<button type="button" class="main" data-s="pass">다음 친구</button>' : ''}${L.ids.length > 1 ? `<button type="button" class="${many ? 'line' : 'main'}" data-s="home">다른 것 하기</button>` : ''}</div>`;
  }
  const l = lookOpts(q), n = l.length;
  return `${qs.length > 1 ? `<ol class="trail" aria-label="${qs.length}개 가운데 ${st.at + 1}번째">${qs.map((_, k) => `<li class="${k === st.at ? 'now' : k < st.at ? 'done' : ''}">${k < st.at ? '✓' : k + 1}</li>`).join('')}</ol>` : ''}
    ${q !== 'best' && acts.length ? `<div class="acted">${acts.map(([t, svg]) => `<span>${img(svg)}${esc(seen(t))}</span>`).join('')}</div>` : ''}<div class="ask"><p class="big" id="askP" tabindex="-1">${LOOK[q].ask}</p></div>
    <div class="tiles opts${n === 4 ? ' four' : n > 4 ? ' six' : ''}" style="--n:${n > 4 ? 3 : n}">${l.map(([v, t, svg], i) => `<button type="button" class="tile opt" data-o="${i}" aria-pressed="${st.pick === v}">${img(svg)}<b>${esc(seen(t))}</b></button>`).join('')}</div>
    <div class="acts">${st.at ? '<button type="button" class="line" data-s="prev">이전</button>' : ''}<button type="button" class="line" data-s="hear">다시 듣기</button><button type="button" class="line" data-s="skip">넘어갈래요</button><button type="button" class="main" data-s="next"${st.pick == null ? ' disabled' : ''}>이걸로 할래요</button></div>`;
}
function lookClick({ o, s }) {
  const L = S.live, st = lookSt(), qs = lookQs(), q = qs[st.at];
  if (s === 'hear') return void tell(lookSay()); hush();
  if (s === 'pass') { L.turn = true; return paintShow(); }
  if (s === 'other') { if (cleanOwn(st.ans)) (L.lookAll ||= []).push(st.ans); delete L.look.all; return paintShow(true); }
  if (o != null) { const x = q && lookOpts(q)[o]; if (!x) return; st.pick = x[0]; for (const b of $('show').querySelectorAll('[data-o]')) b.setAttribute('aria-pressed', b.dataset.o === o); $('show').querySelector('[data-s=next]').disabled = false; return void tell(x[1]); }
  if (s === 'again') st.at = 0; else if (s === 'prev') st.at = Math.max(0, st.at - 1); else if (s === 'skip' && q) { delete st.ans[q]; st.at++; } else if (s === 'next' && st.pick != null) { st.ans[q] = st.pick; st.at++; } else return;
  st.pick = st.ans[qs[st.at]] ?? null; paintShow(true);
}

/* ---------- 수업 화면에 넣기 ---------- */
function lookCard(c) {
  const w = didToday(); return `<article class="card"><span class="tab">마무리</span><h3>돌아보기</h3><div class="ths">${Object.values(LOOK.feel.opts).map(x => img(x[1])).join('')}</div><p class="sub">활동을 마친 학생이 표정을 눌러 스스로 말합니다. 고른 답은 ‘기록할 수업’\u2060에 남아 있다가, 기록을 저장할 때 학생마다 들어갑니다.</p>${w.length ? `<p class="small">오늘 화면 밖에서 한 활동: ${esc(w.join(', '))}</p>` : ''}<div class="row"><button type="button" class="chip" data-look aria-pressed="${c.look}">${c.look ? '오늘 수업에 넣음' : '오늘 수업에 넣기'}</button><button type="button" class="line" data-lookq>질문 고르기</button>${ownAny() ? '<button type="button" class="line" data-lookall>답 모아 보기</button>' : ''}</div></article>`;
}
const didWords = t => [...new Set(String(t).split(/[,、\n]/).map(x => x.trim().replace(/\s+/g, ' ').slice(0, 20)).filter(Boolean))].slice(0, 4);
function lookDlg(kept) {
  if (!ready()) return; const now = () => ({ ask: lookAsks(), w: didToday().join(', ') }), d = kept || now(), moved = () => d.ask.length !== lookAsks().length || d.ask.some(q => !lookAsks().includes(q)) || didWords(d.w).join() !== didToday().join();
  const f = openDlg(`<h2>돌아보기</h2><p class="sub">맞고 틀린 답은 없습니다. 말하고 싶지 않은 질문은 학생이 넘어갈 수 있습니다.</p>
    <div class="f stack" style="gap:8px"><b id="oQ">물어볼 것</b><div class="lookqs" role="group" aria-labelledby="oQ">${Object.entries(LOOK).map(([q, x]) => `<button type="button" class="line" data-q="${q}" aria-pressed="${d.ask.includes(q)}"><b>${x.ask}</b><span class="ths">${(x.opts ? Object.values(x.opts).map(y => y[1]) : [symOf('공놀이'), symOf('간식'), symOf('그림 그리기')]).map(s => img(s)).join('')}</span><span class="small">${x.opts ? Object.values(x.opts).map(y => y[0]).join(', ') : '오늘 한 활동이 두 가지 이상일 때만 묻습니다.'}</span></button>`).join('')}</div></div>
    <label class="f" for="oW">오늘 화면 밖에서 한 활동<input id="oW" maxlength="90" autocomplete="off" value="${esc(d.w)}" placeholder="예: 공놀이, 간식 만들기"></label><div class="acted" id="oP"></div><p class="small">쉼표로 나누어 네 가지까지 적을 수 있습니다. 오늘만 쓰고 내일은 비워집니다. ‘놀이와 돌아보기에서 고르는 그림 수’를 2개로 맞춘 학생에게는 표정과 방법을 두 가지만 보여 줍니다.</p>
    <div class="warn" id="oR" role="alert" hidden></div><p class="warn" id="oE" role="alert" hidden>하나 이상 골라 주세요.</p>
    <div class="row"><button class="main">저장</button><button type="button" class="line" data-try>저장하고 해 보기</button>${CLOSE}</div>`, 'wide');
  const save = after => { if (!d.ask.length) { $('oE').hidden = false; return f.querySelector('[data-q]').focus(); } guard($('oR'), d.w, '이대로 저장', v => { const w = didWords(v), { did: _, ...rest } = cls(); if (put('prefs', { ...rest, ask: Object.keys(LOOK).filter(q => d.ask.includes(q)), ...(w.length && { did: { d: ymd(Date.now()), w } }) }, 'class')) { closeDlg(); after(); } }); };
  const show = () => { $('oP').innerHTML = didWords(d.w).map((w, i) => `<span>${symOf(w) ? img(symOf(w)) : ''}${esc(w)}${symOf(w) ? '' : `<button type="button" class="line" data-shot="${i}" aria-label="${esc(w)} 사진 넣기">사진 넣기</button>`}</span>`).join(''); }; // 그림이 없으면 학생에게 글만 보인다
  f.oninput = e => { if (e.target.id === 'oW') { d.w = e.target.value; show(); } };
  f.onclick = e => { const b = e.target.closest('button'); if (!b) return; const { q, shot } = b.dataset; if (shot) return shotDlg({ w: didWords(d.w)[shot], dirty: moved }, () => lookDlg(d)); if (q) { d.ask = d.ask.includes(q) ? d.ask.filter(x => x !== q) : [...d.ask, q]; b.setAttribute('aria-pressed', d.ask.includes(q)); $('oE').hidden = true; } if ('try' in b.dataset) save(() => openShow(['look'], todays(), true)); };
  f.onsubmit = e => { e.preventDefault(); save(() => toast('돌아보기를 저장했습니다.')); };
  keepText(f, () => lookDlg(d), moved); show();
}

/* ---------- 답 모아 보기 ---------- */
// 저장한 수업 기록에 든 답만 쓴다. 세어서 보여 주기만 하고 뜻은 선생님이 정한다
const ownsOf = kid => logsOf(kid).filter(x => cleanOwn(x.own)).map(x => ({ ...x, own: cleanOwn(x.own) })), optOf = (q, v) => LOOK[q].opts[v];
const ownWait = () => todos().filter(x => x.look?.some(a => a.k !== 'all')).length, ownAny = () => ownWait() > 0 || [...box.logs.values()].some(d => Object.values(d.rows || {}).some(r => cleanOwn(r.own)));
const faceRow = (list, n) => { const l = list.filter(x => x.own.feel).slice(0, n).reverse(); return l.length ? `<span class="trend moods" role="img" aria-label="${l.map(x => optOf('feel', x.own.feel)[0]).join(', 그다음 ')}">${l.map(x => img(optOf('feel', x.own.feel)[1])).join('<i>→</i>')}</span>` : ''; };
const ownCount = (list, q) => Object.keys(LOOK[q].opts).map(v => [optOf(q, v)[0], list.filter(x => x.own[q] === v).length]).filter(x => x[1]).map(([t, c]) => `${t} ${c}번`).join(', ');
const ownBest = list => { const m = new Map(); for (const x of list) if (x.own.best) { const k = norm(x.own.best), y = m.get(k) || [x.own.best, 0]; y[1]++; m.set(k, y); } return [...m.values()].sort((a, b) => b[1] - a[1]).slice(0, 8); };
const ownDiff = x => !!x.own.did && !!named(HOW, x.how) && x.own.did !== x.how;
function ownHints(list) {
  const out = [], run = (q, n) => { const l = list.filter(x => x.own[q]).slice(0, n); return l.length === n && l.every(x => x.own[q] === l[0].own[q]) ? l[0].own[q] : ''; };
  if (run('feel', 3) === 'bad') out.push('최근 세 번 모두 ‘싫었어요’를 골랐습니다. 활동이나 자료, 시간 가운데 바꾸어 볼 것이 있는지 살펴보세요.');
  for (const q of ['feel', 'did', 'next']) { const v = run(q, 5); if (v && !(q === 'feel' && v === 'bad')) out.push(`‘${LOOK[q].ask}’에 최근 다섯 번 모두 ‘${optOf(q, v)[0]}’를 골랐습니다. 정말 그런지, 늘 같은 자리를 누르는지 다른 방법으로도 확인해 보세요.`); }
  return out;
}
const ownMatch = list => { const l = list.filter(x => x.own.did && named(HOW, x.how)), d = l.filter(ownDiff).length; return l.length ? `학생의 답과 선생님 표시가 함께 있는 기록 ${l.length}개 가운데 ${l.length - d}개는 같고 ${d}개는 다릅니다.` : ''; };
// 고른 활동을 학생 카드의 '좋아하는 것'에 넣는다. 넣을지는 선생님이 정하므로 한 번에 하나씩, 되돌릴 수 있게
const MAXLIKE = 200, likeHas = (like, t) => String(like || '').split(/[,、\n]/).some(x => { const a = norm(x), b = norm(t); return a === b || a.startsWith(b) && /^(\s|을|를|이|가|은|는|와|과|하|도|\()/.test(a.slice(b.length)); });
function bestHtml(kid, best) {
  const like = box.students.get(kid)?.like || ''; return `<h3>가장 좋았다고 고른 활동</h3><p class="small">${like ? `지금 카드의 ‘좋아하는 것’: ${esc(like)}` : '카드의 ‘좋아하는 것’이 비어 있습니다.'}<br>카드에 넣으면 이 학생을 골라 부탁할 때 직원이 함께 봅니다.</p>${best.map(([t, c]) => `<div class="item liked">${symOf(t) ? img(symOf(t)) : ''}<span><b>${esc(t)}</b> <span class="small">${c}번</span></span>${likeHas(like, t) ? '<span class="small has" tabindex="-1">✓ 카드에 있음</span>' : `<button type="button" class="line" data-like="${esc(t)}" aria-label="${esc(t)}, 좋아하는 것에 넣기">좋아하는 것에 넣기</button>`}</div>`).join('')}`;
}
function addLike(kid, t) {
  const c = box.students.get(kid), was = c?.like || '', like = [was.trim().replace(/[,、\s]+$/, ''), t].filter(Boolean).join(', '); if (!c || !ready() || likeHas(was, t)) return;
  if (like.length > MAXLIKE) return toast('‘좋아하는 것’ 칸이 가득 찼습니다. 학생 카드에서 줄인 뒤 다시 넣어 주세요.');
  const draw = () => { const el = $('ownB'); if (el && dlg.open && el.closest('form').dataset.kid === kid) el.innerHTML = bestHtml(kid, ownBest(ownsOf(kid))); }; if (!put('students', { ...c, like }, kid)) return;
  draw(); [...$('ownB')?.querySelectorAll('.liked') || []].find(x => x.querySelector('b').textContent === t)?.querySelector('.has')?.focus({ preventScroll: true });
  toast(`‘${t}’ 활동을 ${c.alias} 카드의 ‘좋아하는 것’에 넣었습니다.`, '되돌리기', () => { const now = box.students.get(kid); if (!now) return; if (now.like !== like) return toast('그 뒤에 카드를 고쳐서 되돌리지 않았습니다. 학생 카드에서 고쳐 주세요.'); if (put('students', { ...now, like: was }, kid)) draw(); });
}
function ownView(kid) {
  const all = ownsOf(kid), l = all.slice(0, 10).reverse(), cell = (q, x) => x.own[q] ? `${img(optOf(q, x.own[q])[1])}<span>${optOf(q, x.own[q])[0]}</span>` : '', has = q => l.some(x => x.own[q]);
  const lines = [has('feel') && ['기분', x => cell('feel', x)], has('did') && ['학생의 답: 어떻게 했어요', x => cell('did', x)], has('did') && ['선생님이 본 모습', x => named(HOW, x.how) ? `<span>${mark(x.how)}${HOW[x.how]}</span>${ownDiff(x) ? '<span class="tagd">학생과 다름</span>' : ''}` : '<span class="small">표시 없음</span>'], has('best') && ['가장 좋았던 활동', x => x.own.best ? `<span>${esc(x.own.best)}</span>` : ''], has('next') && ['다음에', x => cell('next', x)]].filter(Boolean);
  const best = ownBest(all), topics = byTopic(all.filter(x => x.own.feel)), wait = todos().filter(x => x.look?.some(a => a.k === kid)).length;
  return `${wait ? `<p class="box">아직 저장하지 않은 답이 ${wait}개 있습니다. 수업 화면의 ‘기록할 수업’에서 저장하면 여기에 나옵니다.</p>` : ''}${ownHints(all).map(t => `<p class="box">${t}</p>`).join('')}
    <section class="lgroup"><h3>날짜별로 보기</h3>${all.length > l.length ? `<p class="small">최근 ${l.length}개만 보입니다. 인쇄와 복사에는 모두 들어갑니다.</p>` : ''}<div class="scroll" id="ownS" tabindex="0" role="region" aria-label="날짜별 돌아보기 답"><table class="ownt"><thead><tr><td></td>${l.map(x => `<th scope="col">${day(x.at)}<span class="small">${esc(x.topic)}</span></th>`).join('')}</tr></thead><tbody>${lines.map(([t, f]) => `<tr><th scope="row">${t}</th>${l.map(x => `<td>${f(x) || '<span class="small">답 없음</span>'}</td>`).join('')}</tr>`).join('')}</tbody></table></div>${ownMatch(all) ? `<p class="small">${ownMatch(all)}</p>` : ''}</section>
    ${topics.length ? `<section class="lgroup"><h3>활동별 기분</h3>${topics.slice(0, 20).map(g => `<div class="gline moodl"><span>${esc(g[0].topic)}<br><span class="small">${ownCount(g, 'feel')}</span></span>${faceRow(g, 6)}</div>`).join('')}</section>` : ''}
    ${best.length ? `<section class="lgroup" id="ownB">${bestHtml(kid, best)}</section>` : ''}`;
}
function ownTable(kid) {
  const all = ownsOf(kid), sum = [['기분', ownCount(all, 'feel')], ['어떻게 했어요', ownCount(all, 'did')], ['가장 좋았던 활동', ownBest(all).map(([t, c]) => `${t} ${c}번`).join(', ')], ['다음에', ownCount(all, 'next')]].filter(x => x[1]).map(([t, x]) => `- ${t}: ${x}`).join('\n'), t = (q, x) => x.own[q] ? optOf(q, x.own[q])[0] : '';
  return `${sum}${ownMatch(all) ? `\n- ${ownMatch(all)}` : ''}\n\n| 날짜 | 활동 | 기분 | 학생의 답 | 선생님이 본 모습 | 가장 좋았던 활동 | 다음에 |\n|---|---|---|---|---|---|---|\n` + [...all].reverse().map(x => '| ' + [ymd(x.at), x.topic, t('feel', x), t('did', x), named(HOW, x.how), x.own.best, t('next', x)].map(c => String(c || ' ').replace(/[|\n]/g, '/')).join(' | ') + ' |').join('\n');
}
const ownLine = kid => { const r = faceRow(ownsOf(kid), 5); return r ? `<p class="small moodl"><span>돌아보기</span>${r}</p>` : ''; };
function ownsDlg() {
  const kids = rows('students').reverse().map(s => [s, ownsOf(s.id)]), some = kids.filter(x => x[1].length), none = kids.filter(x => !x[1].length), wait = ownWait();
  const f = openDlg(`<h2>돌아보기 답 모아 보기</h2><p class="sub">${some.length ? '학생이 고른 기분을 오래된 것부터 차례로 보여 줍니다. 저장한 수업 기록에 든 답만 나옵니다.' : '수업 기록을 저장하면 학생이 고른 답이 여기에 모입니다.'}</p>${wait ? `<div class="box row"><span>아직 저장하지 않은 답이 있는 수업이 ${wait}개 있습니다.</span><button type="button" class="line" data-todo>기록하러 가기</button></div>` : ''}
    <div>${some.map(([s, l]) => `<div class="item moodl"><span><b>${esc(s.alias)}</b> <span class="small">기록 ${l.length}개</span></span>${faceRow(l, 6) || '<span class="small">기분을 고른 답 없음</span>'}<button type="button" class="line" data-see="${esc(s.id)}" aria-label="${esc(s.alias)} 자세히 보기">자세히 보기</button></div>`).join('')}</div>${some.length && none.length ? `<p class="small">아직 답이 없는 학생: ${none.map(([s]) => esc(s.alias)).join(', ')}</p>` : ''}<div class="row">${CLOSE}</div>`, 'wide');
  f.onsubmit = e => e.preventDefault();
  f.onclick = e => { const d = e.target.closest('button')?.dataset; if (d?.see) { kidTab = 'own'; kidDlg(d.see); } if (d && 'todo' in d) { closeDlg(); go('class'); $('clsTodo').querySelector('[data-do]')?.focus(); } };
}
