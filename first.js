// '먼저, 나중에' 판과 남은 시간. 판은 { a: 먼저 할 일, b: 나중에 할 일, am, bm: 시간(분) }
// 반 전체 판은 수업 화면 설정에, 학생의 판은 학생 카드의 plan에 둔다. 내 판이 없는 학생은 반 전체 판을 함께 쓴다
const MINS = ['', '1', '2', '3', '5', '10', '15', '20', '30'];
const planOf = kid => box.students.get(kid)?.plan || cls().plan || null, planToday = who => who.length ? who.some(planOf) : !!cls().plan;
const planKids = () => [...box.students].filter(([, s]) => s.plan).length;

/* ---------- 수업 화면 ---------- */
const planNow = () => planOf(S.live?.kid), planKey = () => box.students.get(S.live?.kid)?.plan ? S.live.kid : 'all';
const planAt = () => { const all = S.live.plan ||= {}, k = planKey(); return all[k] ||= { step: 0 }; }; // 학생마다 어디까지 했는지, 남은 시간
const planSay = (p = planNow(), st = p && planAt()) => !p ? '아직 판이 없어요.' : st.step > 1 ? '모두 했어요!' : st.step ? `이제 ${josa(p.b, '이에요', '예요')}.` : `먼저 ${p.a}. 나중에 ${p.b}.`;
// 남은 만큼만 색을 채운 원. 시계 방향으로 줄어든다
function pieSvg(part, color = '#e2452f') {
  const p = Math.max(0, Math.min(1, part)), a = 2 * Math.PI * (1 - p), x = 100 + 84 * Math.sin(a), y = 100 - 84 * Math.cos(a);
  return `<svg class="pie" viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="92" fill="#fff" stroke="#1d1b16" stroke-width="8"/>${p > 0.999 ? '<circle cx="100" cy="100" r="84" fill="' + color + '"/>' : p > 0 ? `<path d="M100 100L${x.toFixed(2)} ${y.toFixed(2)}A84 84 0 ${p > 0.5 ? 1 : 0} 1 100 16z" fill="${color}"/>` : ''}<circle cx="100" cy="100" r="7" fill="#1d1b16"/></svg>`;
}
const leftOf = x => x.over ? 0 : x.hold ?? Math.max(0, x.end - Date.now()), leftSay = x => x.over ? '시간이 다 되었어요' : leftOf(x) > 6e4 ? `${Math.ceil(leftOf(x) / 6e4)}분 남았어요` : '곧 끝나요';
const timeHtml = x => `${pieSvg(leftOf(x) / x.len)}<b>${leftSay(x)}</b>`;
function firstView() {
  const p = planNow(), L = S.live, more = L.ids.length > 1 ? `<button type="button" class="${p ? 'main' : 'line'}" data-s="home">다른 것 하기</button>` : ''; if (!p) return `<p class="big">아직 판이 없어요</p><div class="acts">${more}</div>`;
  const st = planAt(), min = +(st.step ? p.bm : p.am) || 0, end = st.step > 1;
  const card = (w, k) => { const done = k < st.step, now = k === st.step; return `<button type="button" class="tile fcard${done ? ' did' : ''}${now ? ' now' : ''}" data-p="${k}"${now ? ' aria-current="step"' : ''}><span class="ptag">${k ? '나중에' : '먼저'}</span>${img(symOf(w))}<b>${esc(seen(w))}</b>${done ? '<i class="pdone">✓ 했어요</i>' : ''}</button>`; };
  return `${end ? '<p class="big">모두 했어요!</p>' : ''}<div class="plans">${card(p.a, 0)}<div class="mid">${st.end && !end ? `<div class="timer${st.over ? ' over' : ''}" id="tmBig" role="img" aria-label="${leftSay(st)}">${timeHtml(st)}</div>` : ''}<svg class="arw" viewBox="0 0 120 80" aria-hidden="true"><path d="M8 28h60V8l44 32-44 32V52H8z" fill="currentColor"/></svg></div>${card(p.b, 1)}</div>
    <div class="acts">${end ? `<button type="button" class="line" data-s="again">처음부터 다시</button>${more}` : `${st.step ? '<button type="button" class="line" data-s="prev">이전</button>' : ''}${st.end ? `<button type="button" class="line" data-s="time-more">1분 더</button><button type="button" class="line" data-s="time-off">시간 끄기</button>` : min ? `<button type="button" class="line" data-s="time-on">${min}분 시작</button>` : ''}<button type="button" class="main" data-s="next">다 했어요</button>`}</div>`;
}
// 다른 활동을 하는 동안에는 위쪽 막대에 작게 보인다
const timeTag = () => { const x = S.live.plan?.[planKey()]; return x?.end && shown() !== 'first' && !S.live.turn && !calmNow() ? `<span class="timer small3${x.over ? ' over' : ''}" id="tmTop" role="img" aria-label="${leftSay(x)}">${timeHtml(x)}</span>` : ''; };
function planPaint(key) { paintShow(false); if (!scanning()) ($('show').querySelector(`.body [data-s="${key}"]`) || $('show').querySelector('.body .main'))?.focus({ preventScroll: true }); }
function planClick({ s, p: k }) {
  const p = planNow(); if (!p) return; const st = planAt(), rest = { end: 0, len: 0, soon: false, over: false, say: false };
  if (k != null) return void tell(+k ? (st.step ? `이제 ${josa(p.b, '이에요', '예요')}.` : `나중에 ${p.b}. 먼저 ${p.a}.`) : st.step ? `${p.a}, 다 했어요.` : `먼저 ${p.a}.`);
  if (s === 'time-on') { const len = (+(st.step ? p.bm : p.am) || 1) * 6e4; Object.assign(st, rest, { end: Date.now() + len, len }); planPaint('next'); return void tell(`${len / 6e4}분 동안 해요.`); }
  if (s === 'time-more') { const end = Math.max(Date.now(), st.end) + 6e4; Object.assign(st, { end, len: Math.max(st.len, end - Date.now()), soon: true, over: false, say: false }); planPaint(s); return void tell('1분 더 해요.'); }
  if (s === 'time-off') { hush(); Object.assign(st, rest); return planPaint('time-on'); }
  hush(); if (s === 'next') Object.assign(st, rest, { step: st.step + 1 }); else if (s === 'prev') Object.assign(st, rest, { step: 0 }); else if (s === 'again') Object.assign(st, rest, { step: 0 }); else return;
  planPaint(''); tell(s === 'next' && st.step === 1 ? `다 했어요! ${planSay()}` : planSay());
}

/* ---------- 시간 재기 ---------- */
// 끝나는 시각으로 세므로 창이 잠깐 멈추거나 앱이 새 판으로 바뀌어도 어긋나지 않는다
let timeT = 0;
function timeRun() {
  clearTimeout(timeT); if (!calmOn() && !skTiming() && !Object.values(S.live?.plan || {}).some(x => x.end && (!x.over || x.say))) return;
  timeT = setTimeout(() => { timeTick(); calmTick(); skTick(); timeRun(); }, 500);
}
function timeTick() {
  const L = S.live, key = planKey(), here = shown() === 'first' && !L.turn; if (mode === 'load') return;
  for (const [k, x] of Object.entries(L.plan || {})) {
    if (!x.end) continue; const left = leftOf(x);
    if (!x.over && !left) { x.over = x.say = true; if (k === key) here ? planPaint(document.activeElement?.dataset?.s || 'next') : paintTag(); }
    if (!x.over && !x.soon && left <= 6e4 && x.len > 12e4) { x.soon = true; if (here && k === key) tell('1분 남았어요.'); }
    if (x.say && !L.auto && !L.tale?.busy && !L.guess?.busy && !L.check?.busy && !plBusy(L) && !clBusy(L)) { x.say = false; tell(`${k !== 'all' && L.who?.length > 1 && box.students.has(k) ? box.students.get(k).alias + ', ' : ''}시간이 다 되었어요.`); } // 이어 보기나 영상, 그리는 중이면 끝난 뒤에 말한다
  }
  const x = L.plan?.[key]; if (x?.end) for (const el of [$('tmBig'), $('tmTop')]) timeDraw(el, x);
}
function timeDraw(el, x) { if (!el) return; const t = leftSay(x); el.querySelector('.pie').outerHTML = pieSvg(leftOf(x) / x.len); if (el.lastChild.textContent !== t) { el.lastChild.textContent = t; el.setAttribute('aria-label', t); } }
function paintTag() { const old = $('tmTop'), t = timeTag(); if (old && t) old.outerHTML = t; }

/* ---------- 수업 화면에 넣기 ---------- */
function firstCard(c) {
  const p = c.plan, n = planKids(), one = p || [...box.students.values()].find(s => s.plan)?.plan, on = c.first && !!one, ok = planToday(todays());
  return `<article class="card"><span class="tab">판</span><h3>먼저, 나중에 판</h3>${one && [one.a, one.b].some(symOf) ? `<div class="ths">${[one.a, one.b].map(w => img(symOf(w))).join('')}</div>` : `<div class="ths">${['그림 그리기', '간식'].map(w => img(symOf(w))).join('')}</div>`}<p class="sub">지금 할 일과 그다음에 올 일을 그림으로 보여 줍니다. 남은 시간은 줄어드는 원으로 보입니다.</p>${one ? `<p class="small">${[p && `반 전체: 먼저 ${esc(p.a)}, 나중에 ${esc(p.b)}`, n && `학생별 판 ${n}개`].filter(Boolean).join('. ')}</p>` : ''}${on && !ok ? `<p class="warn">${todays().length ? '함께 쓰는 학생에게 판이 없습니다.' : '반 전체 판이 없습니다. 함께 쓰는 학생을 고르거나 반 전체 판을 만들어 주세요.'}</p>` : ''}<div class="row">${one ? `<button type="button" class="chip" data-first aria-pressed="${on}">${on ? '오늘 수업에 넣음' : '오늘 수업에 넣기'}</button>` : ''}<button type="button" class="line" data-plan>${one ? '판 고치기' : '판 만들기'}</button></div></article>`;
}

/* ---------- 판 만들기 ---------- */
const PLANW = ['그림 그리기', '책 읽기', '공부하기', '정리하기', '손 씻기', '밥 먹기', '화장실', '간식', '블록', '공놀이', '놀이터', '음악 듣기', '영상 보기', '쉬기'];
const cleanPlan = p => { const o = { a: (p?.a || '').trim().replace(/\s+/g, ' '), b: (p?.b || '').trim().replace(/\s+/g, ' ') }; for (const k of ['am', 'bm']) if (p?.[k] && MINS.includes(p[k])) o[k] = p[k]; return o; };
function planDlg(who = 'all', kept) {
  if (!ready()) return; const kids = rows('students').reverse(), stored = k => cleanPlan(k === 'all' ? cls().plan : box.students.get(k)?.plan);
  const d = kept || { who, m: {} }, cur = () => d.m[d.who] ||= stored(d.who), had = k => !!(d.m[k] ? d.m[k].a || d.m[k].b : stored(k).a), moved = () => Object.entries(d.m).filter(([k, p]) => (k === 'all' || box.students.has(k)) && JSON.stringify(cleanPlan(p)) !== JSON.stringify(stored(k))); let side = 'a', ctl = null, msg = '';
  if (d.who !== 'all' && !box.students.has(d.who)) d.who = 'all';
  const recent = [...wordShots().slice(0, 12).map(([, x]) => x.w), ...PLANW, ...[...box.pics.values()].sort((a, b) => b.at - a.at).map(x => x.w)], pick = [...new Map(recent.map(w => [symWord(w), w])).values()].slice(0, 36);
  const f = openDlg(`<h2>먼저, 나중에 판</h2><p class="sub">학생마다 다른 판을 만들 수 있습니다. 판이 없는 학생은 반 전체 판을 함께 봅니다.</p>
    <div class="row" id="pWho"></div><div class="pgrid">${[['a', '먼저 할 일', '예: 그림 그리기'], ['b', '나중에 할 일', '예: 간식']].map(([k, t, ex]) => `<div class="pside"><div class="ptop"><div class="ppic" id="pP${k}"></div><button type="button" class="line" data-p="shot" data-side="${k}"></button></div><label class="f" for="p-${k}">${t}<input id="p-${k}" maxlength="20" autocomplete="off" placeholder="${ex}"></label><label class="f" for="p-${k}m">${k === 'a' ? '하는 시간' : '나중에 하는 시간'}<select id="p-${k}m">${MINS.map(m => `<option value="${m}">${m ? m + '분' : '시간 재지 않기'}</option>`).join('')}</select></label></div>`).join('')}</div>
    <p class="small" id="pFor"></p><div class="ppick">${pick.map(w => `<button type="button" class="line" data-w="${esc(w)}">${img(symOf(w))}<span>${esc(w)}</span></button>`).join('')}</div>
    <div class="warn" id="pR" role="alert" hidden></div><p class="warn" id="pE" role="alert" hidden></p><p class="sub" id="pM" role="status"></p><div class="row" id="pB"></div>`, 'wide');
  const show = (fill = true) => {
    if (!f.isConnected) return; const p = cur(), none = [p.a, p.b].filter(w => w.trim() && !symOf(w)), whose = d.who === 'all' ? '반 전체' : box.students.get(d.who)?.alias;
    if (fill) for (const k of ['a', 'b', 'am', 'bm']) $('p-' + k).value = p[k] || '';
    $('pWho').innerHTML = [['all', '반 전체'], ...kids.map(s => [s.id, s.alias])].map(([k, t]) => `<button type="button" class="chip" data-k="${esc(k)}" aria-pressed="${k === d.who}">${esc(t)}${had(k) ? ' <span class="small">판 있음</span>' : ''}</button>`).join('');
    for (const b of f.querySelectorAll('[data-side]')) { b.textContent = photoOf(p[b.dataset.side]) ? '사진 바꾸기' : '사진 넣기'; b.disabled = !!ctl; }
    for (const k of ['a', 'b']) $('pP' + k).innerHTML = symOf(p[k]) ? img(symOf(p[k])) : `<span class="small">${p[k].trim() ? '그림이 없어 글만 보입니다' : '그림'}</span>`;
    $('pFor').textContent = `그림을 누르면 ‘${side === 'a' ? '먼저' : '나중에'}’ 칸에 들어갑니다.`; $('pM').textContent = msg;
    $('pB').innerHTML = `<button class="main"${ctl ? ' disabled' : ''}>저장</button><button type="button" class="line" data-p="try"${ctl ? ' disabled' : ''}>저장하고 해 보기</button>${ctl ? '<button type="button" class="line" data-p="stop">그만 그리기</button>' : none.length ? `<button type="button" class="line" data-p="draw">없는 그림 ${none.length}장 그리기</button>` : ''}${p.a || p.b ? `<button type="button" class="line" data-p="none">${esc(whose)} 판 비우기</button>` : ''}${CLOSE}`;
  };
  const bad = t => { $('pE').textContent = t; $('pE').hidden = !t; };
  const save = after => {
    const list = moved(); for (const [k, p] of list) { const c = cleanPlan(p); if (!c.a !== !c.b) { d.who = k; show(); bad('먼저 할 일과 나중에 할 일을 모두 적어 주세요.'); return $(c.a ? 'p-b' : 'p-a').focus(); } }
    guard($('pR'), Object.fromEntries(list.flatMap(([k, p]) => [[k + '/a', p.a], [k + '/b', p.b]])), '이대로 저장', v => {
      const fresh = !cls().plan && !planKids();
      for (const [k, p] of list) {
        const c = cleanPlan({ ...p, a: v[k + '/a'], b: v[k + '/b'] }), plan = c.a ? c : null;
        if (k === 'all') { const { plan: _, ...rest } = cls(); if (!put('prefs', { ...rest, ...(plan && { plan }) }, 'class')) return; } else { const { plan: _, ...rest } = box.students.get(k); if (!put('students', { ...rest, ...(plan && { plan }) }, k)) return; }
      }
      const any = !!cls().plan || planKids() > 0; if (fresh && any) setCls({ first: true }); d.m = {}; after(fresh && any);
    });
  };
  const draw = () => {
    if (ctl) return; const p = cur(); guard($('pR'), { a: p.a, b: p.b }, '이대로 그리기', async v => {
      Object.assign(p, v); const list = [...new Map([v.a, v.b].map(w => w.trim()).filter(w => w && !symOf(w)).map(w => [symWord(w), { w }])).values()]; if (!list.length) return show(); ctl = new AbortController(); msg = '그림을 그리는 중입니다. 1분쯤 걸릴 수 있습니다. 창을 열어 두세요.'; show();
      try { const ok = await drawSyms(list, '', ctl.signal, () => show(false)); msg = ok < list.length ? '그리지 못한 그림이 있습니다. 다시 눌러 주세요.' : '그림을 그렸습니다.'; } catch (e) { msg = e?.code === 'cancelled' ? '그리기를 멈췄습니다.' : WHY[e?.code] || '연결이 고르지 않습니다. 다시 눌러 주세요.'; }
      ctl = null; show(false);
    });
  };
  f.oninput = e => { const k = e.target.id.slice(2), p = cur(); if (!['a', 'b', 'am', 'bm'].includes(k)) return; p[k] = e.target.value; bad(''); if (!ctl) msg = ''; show(false); };
  f.addEventListener('focusin', e => { const k = e.target.id?.slice(0, 3); if (k === 'p-a' || k === 'p-b') { side = k.slice(2); $('pFor').textContent = `그림을 누르면 ‘${side === 'a' ? '먼저' : '나중에'}’ 칸에 들어갑니다.`; } });
  f.onclick = e => {
    const b = e.target.closest('button'); if (!b) return; const { k, w, p: a } = b.dataset;
    if (k) { d.who = k; side = cur().a && !cur().b ? 'b' : 'a'; bad(''); show(); return $('pWho').querySelector('[aria-pressed=true]').focus(); }
    if (w) { cur()[side] = w; bad(''); if (side === 'a' && !cur().b) side = 'b'; return show(); }
    if (a === 'shot') { const k = b.dataset.side, w = cur()[k]; if (!symWord(w)) { bad(`${k === 'a' ? '먼저' : '나중에'} 할 일을 적은 뒤에 사진을 넣어 주세요.`); return $('p-' + k).focus(); } return shotDlg({ w, dirty: () => moved().length > 0 }, () => planDlg(d.who, d)); }
    if (a === 'none') { d.m[d.who] = { a: '', b: '' }; side = 'a'; bad(''); show(); return $('p-a').focus(); } if (a === 'draw') return draw(); if (a === 'stop') return ctl?.abort();
    if (a === 'try') { const k = d.who; if (!cleanPlan(cur()).a && !cleanPlan(cur()).b) return bad('먼저 할 일과 나중에 할 일을 모두 적어 주세요.'); return save(() => { closeDlg(); openShow(['first'], k === 'all' ? [] : [k], true); }); }
  };
  f.onsubmit = e => { e.preventDefault(); if (ctl) return; if (!moved().length) { if (had('all') || planKids()) return closeDlg(); return bad('먼저 할 일과 나중에 할 일을 모두 적어 주세요.'); } save(put1 => { closeDlg(); toast(put1 ? '판을 저장하고 오늘 수업에 넣었습니다.' : '판을 저장했습니다.'); }); };
  dlg.addEventListener('close', () => ctl?.abort(), { once: true });
  keepText(f, () => planDlg(d.who, d), () => moved().length > 0); show(); if (!cur().a) $('p-a').focus();
}
