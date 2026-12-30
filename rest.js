// '쉬고 싶어요' 단추. 학생이 어느 수업 화면에서나 눌러 쉬자고 말한다. 조용한 화면과 남은 시간이 나오고, 하던 활동은 그대로 기다린다. Claude를 부르지 않는다
// 맞춘 것은 { min: 분, how: [쉬면서 고를 것], off: 단추 숨김 }. 반 전체 것은 수업 화면 설정의 rest에, 학생 것은 학생 카드의 rest에 둔다. 제 것이 없는 학생은 반 전체 것을 함께 쓴다
// 쉬는 동안은 S.live.rest에 { 학생 카드 id 또는 'all': 쉬는 가운데 }로 두고, 마치면 S.live.rests에 모아 수업 기록의 학생 줄에 rest: [{ t: 하던 활동, m: 그 활동을 시작하고 몇 분, s: 쉰 초, h: [고른 것] }]로 남긴다
const SHUT = '<path d="M64 94q12 12 24 0M112 94q12 12 24 0" fill="none" stroke-width="8"/>';
Object.assign(BASE, {
  천천히숨쉬기: SQ('<circle cx="84" cy="100" r="62" fill="#ffd43b"/><path d="M52 90q11 11 22 0M94 90q11 11 22 0" fill="none" stroke-width="7"/><circle cx="106" cy="126" r="8" fill="#fff"/><path d="M130 118h36q16 0 16-13t-14-13M134 136h44M130 154h36q14 0 14 11t-11 11" fill="none" stroke="#2f9be0" stroke-width="9"/>'),
  조용한자리: SQ('<path d="M100 26 180 170H20z" fill="#b9a0ee"/><path d="M100 74l48 96H52z" fill="#3b2a70"/><ellipse cx="100" cy="160" rx="38" ry="14" fill="#ffd43b"/><path d="M100 26V12"/><path d="M158 34a20 20 0 1 0 22 26 22 22 0 0 1-22-26z" fill="#ffd43b" stroke-width="5"/>'),
  귀마개쓰기: SQ('<circle cx="100" cy="110" r="58" fill="#f3c9a0"/><path d="M44 104q-2-58 56-58t56 58q-22-26-56-26t-56 26z" fill="#3b2a20"/><path d="M76 116q8 8 16 0M108 116q8 8 16 0" fill="none"/><path d="M88 140q12 10 24 0" fill="none"/><path d="M34 104a66 66 0 0 1 132 0" fill="none" stroke-width="22"/><path d="M34 104a66 66 0 0 1 132 0" fill="none" stroke="#2f9be0" stroke-width="10"/><rect x="18" y="92" width="32" height="50" rx="14" fill="#2f9be0"/><rect x="150" y="92" width="32" height="50" rx="14" fill="#2f9be0"/>'),
  인형안기: SQ('<circle cx="62" cy="42" r="20" fill="#a9683a"/><circle cx="138" cy="42" r="20" fill="#a9683a"/><ellipse cx="100" cy="146" rx="46" ry="42" fill="#a9683a"/><circle cx="54" cy="130" r="18" fill="#a9683a"/><circle cx="146" cy="130" r="18" fill="#a9683a"/><circle cx="100" cy="74" r="50" fill="#a9683a"/><ellipse cx="100" cy="92" rx="22" ry="17" fill="#f7dcae"/><circle cx="82" cy="66" r="5" fill="#1d1b16"/><circle cx="118" cy="66" r="5" fill="#1d1b16"/><path d="M94 86h12l-6 7z" fill="#1d1b16"/><path d="M100 168c-28-18-26-40-11-40 6 0 11 5 11 10 0-5 5-10 11-10 15 0 17 22-11 40z" fill="#e2452f"/>'),
  몸쭉펴기: SQ(`${KID(100, 108, '#1f8a4c', 1.05)}<path d="M66 160Q30 130 36 60M134 160q36-30 30-100" fill="none" stroke-width="26"/><path d="M66 160Q30 130 36 60M134 160q36-30 30-100" fill="none" stroke="#f3c9a0" stroke-width="15"/><path d="M36 36V14M24 24l12-12 12 12M164 36V14M152 24l12-12 12 12" fill="none" stroke="#2151c4" stroke-width="8"/>`),
  걷다오기: SQ('<g transform="rotate(-14 66 120)"><ellipse cx="66" cy="102" rx="24" ry="36" fill="#4a78ea"/><ellipse cx="66" cy="160" rx="18" ry="16" fill="#4a78ea"/></g><g transform="rotate(14 138 78)"><ellipse cx="138" cy="60" rx="24" ry="36" fill="#4a78ea"/><ellipse cx="138" cy="118" rx="18" ry="16" fill="#4a78ea"/></g>'),
  눈감기: SQ(`<circle cx="100" cy="100" r="74" fill="#ffd43b"/>${SHUT}<path d="M80 128q20 16 40 0" fill="none" stroke-width="8"/>`),
  물마시기: BASE.물
});
for (const [to, l] of Object.entries({ 천천히숨쉬기: '숨쉬기 심호흡 심호흡하기 숨고르기', 조용한자리: '조용한곳 쉬는자리 쉼터', 귀마개쓰기: '귀마개 헤드폰 헤드폰쓰기', 인형안기: '인형 곰인형', 몸쭉펴기: '몸펴기 기지개 스트레칭', 걷다오기: '걷기 산책 산책하기', 눈감기: '눈감고있기', 물마시기: '물먹기' })) for (const w of l.split(' ')) BASE[w] ||= BASE[to];
const CALMMIN = ['1', '2', '3', '5', '10'], CALMW = ['천천히 숨 쉬기', '물 마시기', '조용한 자리', '귀마개 쓰기', '인형 안기', '몸 쭉 펴기', '걷다 오기', '눈 감기'], MAXCALM = 4, calmPic = () => symOf('쉬고 싶어요');

// 저장된 것 가운데 아는 것만 쓴다
function cleanCalm(r) {
  if (!r || typeof r !== 'object') return null; const how = (Array.isArray(r.how) ? r.how : []).filter(w => typeof w === 'string').map(w => ttCut(w, 20)).filter(Boolean);
  return { min: CALMMIN.includes(r.min) ? r.min : '3', how: [...new Map(how.map(w => [symWord(w), w])).values()].slice(0, MAXCALM), ...(r.off === true && { off: true }) };
}
const calmOwn = kid => cleanCalm(box.students.get(kid)?.rest), calmOf = kid => calmOwn(kid) || cleanCalm(cls().rest) || { min: '3', how: CALMW.slice(0, 3) };

/* ---------- 학생 화면 ---------- */
const calmNow = () => S.live && !S.live.turn ? S.live.rest?.[lookKey()] || null : null, calmMany = () => S.live.who.filter(i => box.students.has(i)).length > 1;
const calmKids = () => S.live.who.filter(i => box.students.has(i) && !calmOf(i).off); // 단추를 쓰는 학생
function calmBtn() {
  const t = S.live.turn; if (t === 'rest') return '<button type="button" class="line" data-s="norest">돌아가기</button>';
  return (t ? calmKids().length : !calmNow() && !calmOf(lookKey()).off) ? `<button type="button" class="line restb" data-s="rest">${img(calmPic())}<span>쉬고 싶어요</span></button>` : '';
}
const calmTag = i => (r => r ? ` <i class="ctag" data-calm="${esc(i)}">${r.over ? '다 쉬었어요' : '쉬는 중'}</i>` : '')(S.live.rest?.[i]);
const calmLeft = r => Math.max(0, r.end - Date.now()), calmSaid = r => r.over ? '다 쉬었어요' : calmLeft(r) > 6e4 ? `${Math.ceil(calmLeft(r) / 6e4)}분 남았어요` : '곧 끝나요';
const calmPie = r => `${pieSvg(calmLeft(r) / r.len, '#4a78ea')}<b>${calmSaid(r)}</b>`, breathes = w => /숨|호흡/.test(w || ''), calmSay = r => r.over ? '다 쉬었어요? 다시 할까요?' : '지금은 쉬는 시간이에요.';
function calmView() {
  const L = S.live, r = calmNow(), how = calmOf(lookKey()).how, other = calmMany() ? '<button type="button" class="line" data-s="turn">다른 친구 먼저 하기</button>' : '';
  if (r.over) return `<p class="big" id="calmP" tabindex="-1">다 쉬었어요?</p>${L.item ? `<div class="tile calmn"><span class="small">이어서 할 것</span>${img(calmWhat()[1])}<b>${esc(seen(calmWhat()[0]))}</b></div>` : ''}<div class="acts">${other}<button type="button" class="line" data-s="calmmore">조금 더 쉴래요</button><button type="button" class="main" data-s="calmgo">다시 할래요</button></div>`;
  return `<div class="calm${how.length ? '' : ' one'}${breathes(r.now) ? ' breathe' : ''}" id="calmV"><div class="calml"><div class="ring"><div class="timer" id="calmT" role="img" aria-label="${calmSaid(r)}">${calmPie(r)}</div></div><p class="inout"><span>천천히 들이쉬고, 천천히 내쉬어요</span><b aria-hidden="true">들이쉬어요</b><b aria-hidden="true">내쉬어요</b></p></div>
    ${how.length ? `<div class="calmr"><p class="big2" id="calmP" tabindex="-1">어떻게 쉴까요?</p><div class="calmhow">${how.map((w, i) => `<button type="button" class="tile" data-h="${i}" aria-pressed="${r.now === w}">${img(symOf(w))}<b>${esc(seen(w))}</b></button>`).join('')}</div></div>` : ''}</div><div class="acts">${other}<button type="button" class="line" data-s="calmgo">다 쉬었어요</button></div>`;
}
function calmPaint() { paintShow(false); if (!scanning()) ($('calmP') || $('show').querySelector('.body [data-s=calmgo]'))?.focus({ preventScroll: true }); }
// 쉬는 동안에는 이 학생의 활동 시간도 멈춘다. 여럿이 함께 보는 반 전체 판의 시간은 그대로 간다
function planPause() { const k = planKey(), x = S.live.plan?.[k]; if (!x?.end || x.over || x.hold != null || k === 'all' && calmMany()) return ''; x.hold = leftOf(x); return k; }
function planGo(k) { const x = S.live.plan?.[k]; if (x?.hold == null) return; x.end = Date.now() + x.hold; delete x.hold; }
// 하던 것의 이름과 그림. 일과표와 먼저 나중에 판에서는 화면 이름이 아니라 그때 할 일을 쓴다
function calmWhat() {
  const L = S.live, i = L.item; if (!i) return ['활동 고르기', ''];
  if (i === 'first') { const p = planNow(), w = p && [p.a, p.b][planAt().step]; if (w) return [w, symOf(w)]; }
  if (i === 'day') { const k = ttKey(L.kid), l = ttList(k, ttWd()), x = l[ttNow(l, ttAt(k))]; if (x) return [ttName(x), ttPic(x.w)]; }
  return [itemTitle(i), tilePic(i)];
}
function calmStart() {
  const L = S.live, k = lookKey(), { off, min } = calmOf(k), now = Date.now(), len = min * 6e4; if (off || calmNow()) return; stopAuto(); hush(); modelSet(false);
  const p = planPause(); (L.rest ||= {})[k] = { at: now, end: now + len, len, had: 0, t: calmWhat()[0], m: L.item && L.t1 ? Math.floor((now - L.t1) / 6e4) : -1, // t1: 이 활동을 연 때. 일과표는 앞의 일을 마친 때
     h: [], now: '', p };
  calmPaint(); tell(`쉬고 싶어요. 좋아요, ${min}분 동안 쉬어요.`);
}
// 누르자마자 돌아온 것은 잘못 누른 것으로 보고 남기지 않는다
const CALMSKIP = 10, calmEntry = (k, r) => { const s = r.had + Math.round((Math.min(Date.now(), r.end) - r.at) / 1000); return s < CALMSKIP ? null : { k, t: r.t, m: r.m, s, h: r.h }; };
const calmOut = L => [...(L?.rests || []), ...Object.entries(L?.rest || {}).map(([k, r]) => calmEntry(k, r)).filter(Boolean)].filter(x => x.k === 'all' || box.students.has(x.k));
// 돌아왔을 때 하던 활동에 맞는 말
function kindSay() { const L = S.live, k = shown(), n = k && noteAt(L.item); return k === 'game' ? L.game?.right ? '' : askText(L.game) : k === 'first' ? planSay() : k === 'stick' ? skSay() : k === 'look' ? lookSay() : k === 'guess' ? gsSay() : k === 'check' ? ckSay() : k === 'pal' ? plSay() : k === 'ox' ? oxSay() : k === 'act' ? acSay() : k === 'clip' ? clSay() : k === 'day' ? ttSay() : k === 'steps' || k === 'story' || k === 'film' ? pages(n.text, n.title).list[L.i]?.say || '' : ''; }
function calmBack() {
  const L = S.live, k = lookKey(), r = calmNow(), x = calmEntry(k, r); hush(); if (x) (L.rests ||= []).push(x); delete L.rest[k]; planGo(r.p); paintShow(false); if (!S.live) return; if (shown() === 'day') ttShow();
  if (!scanning()) ($('askP') || $('show').querySelector('.body .main:not(:disabled)') || $('show').querySelector('.body button'))?.focus({ preventScroll: true }); tell(['다시 해 봐요.', kindSay()].filter(Boolean).join(' '));
}
function calmAsk(s) { const L = S.live; if (!L.turn) return calmStart(); L.turn = s === 'rest' ? 'rest' : true; hush(); paintShow(true); if (s === 'rest') tell('누가 쉬고 싶어요?'); }
function calmClick({ s, h }) {
  const L = S.live, r = calmNow(), w = calmOf(lookKey()).how[h];
  if (w) { r.now = w; if (!r.h.includes(w)) r.h.push(w); for (const b of $('show').querySelectorAll('[data-h]')) b.setAttribute('aria-pressed', b.dataset.h === h); $('calmV').classList.toggle('breathe', breathes(w)); return void tell(breathes(w) ? `${w}. 천천히 들이쉬고, 천천히 내쉬어요.` : w); }
  if (s === 'calmgo') return calmBack(); if (s !== 'calmmore') return; const now = Date.now(); hush();
  Object.assign(r, { had: r.had + Math.round((Math.min(now, r.end) - r.at) / 1000), at: now, end: now + r.len, over: false, say: false, soon: false, now: '' }); calmPaint(); tell(`${r.len / 6e4}분 더 쉬어요.`);
}
const calmOn = () => Object.values(S.live?.rest || {}).some(r => !r.over || r.say);
function calmTick() {
  const L = S.live; if (!L || mode === 'load') return; const here = k => !L.turn && k === lookKey();
  for (const [k, r] of Object.entries(L.rest || {})) {
    const left = calmLeft(r); if (!r.over && !left) { r.over = r.say = true; if (here(k)) calmPaint(); else { const t = $('show').querySelector(`[data-calm="${CSS.escape(k)}"]`); if (t) t.textContent = '다 쉬었어요'; } }
    if (!r.over && !r.soon && left <= 6e4 && r.len > 12e4) { r.soon = true; if (here(k)) tell('1분 더 쉬어요.'); }
    if (r.say && (here(k) || !L.auto && !L.tale?.busy && !L.guess?.busy && !L.check?.busy && !plBusy(L))) { r.say = false; tell(here(k) ? calmSay(r) : `${box.students.get(k) ? box.students.get(k).alias + ', ' : ''}다 쉬었어요.`); } // 다른 학생이 이어 보거나 그림을 기다리는 중이면 끝난 뒤에 말한다
  }
  const r = calmNow(), el = $('calmT'); if (el && r) { const t = calmSaid(r); el.querySelector('.pie').outerHTML = pieSvg(calmLeft(r) / r.len, '#4a78ea'); if (el.lastChild.textContent !== t) { el.lastChild.textContent = t; el.setAttribute('aria-label', t); } }
}

/* ---------- 수업 기록으로 ---------- */
const cleanRests = l => (Array.isArray(l) ? l : []).filter(r => r && typeof r === 'object' && typeof r.t === 'string' && r.s > 0).slice(0, 12).map(r => ({ t: r.t.slice(0, 80), m: Number.isInteger(r.m) && r.m >= 0 && r.m < 600 ? r.m : -1, s: Math.min(7200, Math.round(+r.s)), h: strs(Array.isArray(r.h) ? r.h : []).map(w => w.slice(0, 20)).slice(0, MAXCALM) }));
const lasted = s => s < 60 ? `${s}초` : `${Math.round(s / 60)}분`, sinceT = m => m < 0 ? '' : m ? `시작하고 ${m}분 뒤` : '시작하자마자';
const restLine = l => (r => r.length ? `쉬고 싶어요 ${r.length}번 (${r.map((x, i) => `${r[i - 1]?.t === x.t ? '' : x.t + ': '}${[[sinceT(x.m), `${lasted(x.s)} 쉼`].filter(Boolean).join(' '), ...x.h].join(', ')}`).join(' / ')})` : '')(cleanRests(l));
function restRows(list, rows) { for (const { k, ...x } of list || []) if (k === 'all' || box.students.has(k)) (rows[k] ||= {}).rest = [...(rows[k].rest || []), x]; return rows; }
const restsOf = kid => logsOf(kid).map(x => ({ ...x, rest: cleanRests(x.rest) })).filter(x => x.rest.length);
const tally = l => { const m = new Map(); for (const x of l) m.set(x, (m.get(x) || 0) + 1); return [...m].sort((a, b) => b[1] - a[1]); };
const WHENS = [[5, '시작하고 5분 안'], [10, '5분에서 10분 사이'], [20, '10분에서 20분 사이'], [600, '20분 넘어서']];
// 세어서 보여 주기만 하고 까닭은 선생님이 정한다
function restView(kid) {
  const l = restsOf(kid), all = l.flatMap(x => x.rest), timed = all.filter(r => r.m >= 0), line = ([t, c]) => `<div class="gline"><span>${esc(t)}</span><span>${c}번</span></div>`, how = tally(all.flatMap(r => r.h));
  return `<p>수업 기록 ${logsOf(kid).length}개 가운데 ${l.length}개에서 쉬고 싶다고 말했습니다. 모두 ${all.length}번입니다.</p>
    <section class="lgroup"><h3>하던 활동</h3>${tally(all.map(r => r.t)).slice(0, 20).map(line).join('')}<p class="small">자주 한 활동일수록 쉰 횟수도 많을 수 있습니다.</p></section>
    ${timed.length ? `<section class="lgroup"><h3>활동을 시작하고 얼마 뒤</h3>${WHENS.map(([m, t], i) => [t, timed.filter(r => r.m < m && r.m >= (WHENS[i - 1]?.[0] || 0)).length]).filter(x => x[1]).map(line).join('')}</section>` : ''}
    ${how.length ? `<section class="lgroup"><h3>쉬면서 고른 것</h3>${how.map(([w, c]) => `<div class="gline"><span class="own">${symOf(w) ? img(symOf(w)) : ''}${esc(w)}</span><span>${c}번</span></div>`).join('')}</section>` : ''}
    <section class="lgroup"><h3>날짜별로 보기</h3>${l.slice(0, 60).map(x => `<div class="lent"><span class="small">${day(x.at)}</span><div>${x.rest.map(r => `<p>${esc(r.t)} <span class="small">${esc([sinceT(r.m), `${lasted(r.s)} 쉼`, r.h.join(', ')].filter(Boolean).join(', '))}</span></p>`).join('')}</div><button type="button" class="line" data-e="${esc(x.id)}">고치기</button></div>`).join('')}${l.length > 60 ? '<p class="small">최근 60개만 보입니다. 인쇄와 복사에는 모두 들어갑니다.</p>' : ''}</section>`;
}
const restTable = kid => '| 날짜 | 수업 | 하던 활동 | 언제 | 쉰 시간 | 고른 것 |\n|---|---|---|---|---|---|\n' + [...restsOf(kid)].reverse().flatMap(x => x.rest.map(r => '| ' + [ymd(x.at), x.topic, r.t, sinceT(r.m), lasted(r.s), r.h.join(', ')].map(c => String(c || ' ').replace(/[|\n]/g, '/')).join(' | ') + ' |')).join('\n');

/* ---------- 수업 화면에 넣기 ---------- */
const calmKidN = () => [...box.students.keys()].filter(calmOwn).length;
function calmCard() {
  const c = calmOf('all'), n = calmKidN(), pics = c.how.map(symOf).filter(Boolean);
  return `<article class="card"><span class="tab">언제나</span><h3>쉬고 싶어요 단추</h3><div class="ths">${[calmPic(), ...pics].slice(0, 5).map(s => img(s)).join('')}</div><p class="sub">학생이 어느 수업 화면에서나 눌러 쉬고 싶다고 말합니다. 조용한 화면과 남은 시간이 나오고, 다 쉬면 하던 곳으로 돌아옵니다.</p><p class="small">${c.off ? '반 전체 화면에는 보이지 않습니다.' : `한 번에 ${c.min}분씩 쉽니다.`}${n ? ` 따로 맞춘 학생 ${n}명.` : ''}</p><div class="row"><button type="button" class="chip" data-calmon aria-pressed="${!c.off}">${c.off ? '수업 화면에 보이기' : '수업 화면에 보임'}</button><button type="button" class="line" data-calmset>쉬는 시간 맞추기</button></div></article>`;
}
const calmFlip = () => { const { off, ...c } = calmOf('all'); setCls({ rest: { ...c, ...(!off && { off: true }) } }); };

/* ---------- 쉬는 시간 맞추기 ---------- */
function calmDlg(who = 'all', kept) {
  if (!ready()) return; const kids = rows('students').reverse(), stored = k => k === 'all' ? calmOf('all') : calmOwn(k), d = kept || { who, m: {}, w: '' }; if (d.who !== 'all' && !box.students.has(d.who)) d.who = 'all'; Object.assign(d, { ctl: null, msg: '' });
  const cur = () => { if (!(d.who in d.m)) { const x = stored(d.who); d.m[d.who] = x && { ...x, how: [...x.how] }; } return d.m[d.who]; }, own = k => !!(k in d.m ? d.m[k] : stored(k)), moved = () => Object.entries(d.m).filter(([k, x]) => (k === 'all' || box.students.has(k)) && JSON.stringify(cleanCalm(x)) !== JSON.stringify(stored(k)));
  const f = openDlg(`<h2>쉬고 싶어요 단추</h2><p class="sub">학생이 스스로 쉬자고 말하는 단추입니다. 누르면 하던 활동은 그대로 두고 쉬는 화면이 나옵니다.</p>
    <div class="row" id="qWho"></div><div id="qOwn" class="box" hidden></div><div id="qAll" class="stack"><label class="f" for="qM">한 번에 쉬는 시간<select id="qM">${CALMMIN.map(m => `<option value="${m}">${m}분</option>`).join('')}<option value="off">쉬지 않기 (단추 숨기기)</option></select></label>
    <div class="f stack" style="gap:8px"><b id="qH">쉬는 동안 고를 수 있는 것</b><p class="small" id="qN" role="status"></p><div class="ppick" id="qP" role="group" aria-labelledby="qH"></div></div>
    <div class="addw row"><label class="f" for="qW">직접 적기<input id="qW" maxlength="20" autocomplete="off" placeholder="예: 창밖 보기"></label><button type="button" class="line" data-p="add">더하기</button></div></div>
    <div class="warn" id="qR" role="alert" hidden></div><p class="warn" id="qE" role="alert" hidden></p><p class="sub" id="qMsg" role="status"></p><div class="row" id="qB"></div>`, 'wide');
  const pen = ttDraw(() => cur()?.how || [], d, () => { if (f.isConnected) show(); }), bad = t => { $('qE').textContent = t; $('qE').hidden = !t; };
  const words = () => [...new Map([...CALMW, ...(cur()?.how || []), ...wordShots().slice(0, 12).map(([, x]) => x.w)].map(w => [symWord(w), w])).values()];
  const show = () => {
    const x = cur(), name = box.students.get(d.who)?.alias || '', all = d.m.all || stored('all'), on = w => x.how.some(y => symWord(y) === symWord(w));
    ttSet($('qWho'), ttChips([['all', '반 전체'], ...kids.map(s => [s.id, s.alias])], d.who, k => k !== 'all' && own(k) ? '따로 맞춤' : '')); $('qOwn').hidden = !!x; $('qAll').hidden = !x;
    if (!x) $('qOwn').innerHTML = `<p>${esc(name)}에게는 지금 반 전체와 같은 화면이 나옵니다. ${all.off ? '반 전체 단추는 숨겨 두었습니다.' : `한 번에 ${all.min}분씩 쉽니다.`} 쉬는 시간이나 마음이 편해지는 방법이 다르면 따로 맞춰 주세요.</p><div class="row"><button type="button" class="line" data-p="own">따로 맞추기</button></div>`;
    else { $('qM').value = x.off ? 'off' : x.min; $('qN').textContent = `${x.how.length ? `${x.how.length}가지를 골랐습니다. ` : ''}${MAXCALM}가지까지 고를 수 있습니다. 고르지 않으면 남은 시간만 보입니다.`; ttSet($('qP'), words().map(w => `<button type="button" class="line" data-w="${esc(w)}" aria-pressed="${on(w)}">${img(symOf(w))}<span>${esc(w)}</span></button>`).join('')); }
    $('qMsg').textContent = d.msg; ttSet($('qB'), `<button class="main"${d.ctl ? ' disabled' : ''}>저장</button><button type="button" class="line" data-p="try"${d.ctl ? ' disabled' : ''}>저장하고 해 보기</button>${x ? pen.html() : ''}${x && d.who !== 'all' ? '<button type="button" class="line" data-p="none">반 전체와 같게</button>' : ''}${CLOSE}`);
  };
  const put1 = w => { const x = cur(), i = x.how.findIndex(y => symWord(y) === symWord(w)); if (i >= 0) x.how.splice(i, 1); else if (x.how.length >= MAXCALM) return bad(`${MAXCALM}가지까지 고를 수 있습니다. 하나를 빼고 다시 골라 주세요.`); else x.how.push(w); bad(''); d.msg = ''; return true; };
  const save = after => { const l = moved(), all = Object.fromEntries(l.flatMap(([k, x]) => (x?.how || []).map((w, i) => [`${k}/${i}`, w]))); guard($('qR'), all, '이대로 저장', v => {
    for (const [k, x] of l) {
      const c = x && cleanCalm({ ...x, how: x.how.map((_, i) => v[`${k}/${i}`]) }); if (k === 'all') { if (!put('prefs', { ...cls(), rest: c }, 'class')) return; continue; }
      const { rest: _, ...kid } = box.students.get(k); if (!put('students', { ...kid, ...(c && { rest: c }) }, k)) return;
    } d.m = {}; after(); }); };
  const add = () => { const w = ttCut($('qW').value, 20); if (!symWord(w)) return $('qW').focus(); if (cur().how.some(y => symWord(y) === symWord(w)) || put1(w)) { $('qW').value = d.w = ''; show(); } $('qW').focus(); };
  f.oninput = e => { if (e.target.id === 'qW') { d.w = e.target.value; bad(''); } };
  f.onchange = e => { if (e.target.id !== 'qM') return; const x = cur(); if (e.target.value === 'off') x.off = true; else { delete x.off; x.min = e.target.value; } bad(''); show(); };
  f.onkeydown = e => { if (e.key === 'Enter' && e.target.id === 'qW' && !e.isComposing) { e.preventDefault(); add(); } };
  f.onclick = e => {
    const b = e.target.closest('button'); if (!b) return; const { k, w, p } = b.dataset;
    if (k) { d.who = k; bad(''); show(); return $('qWho').querySelector('[aria-pressed=true]').focus(); }
    if (w) { put1(w); show(); return [...$('qP').children].find(x => x.dataset.w === w)?.focus({ preventScroll: true }); }
    if (p === 'add') return add(); if (p === 'own') { const x = d.m.all || stored('all'); d.m[d.who] = { ...x, how: [...x.how] }; show(); return $('qM').focus(); } if (p === 'none') { d.m[d.who] = null; bad(''); show(); return $('qOwn').querySelector('button').focus(); }
    if (p === 'draw') return pen.go($('qR')); if (p === 'stop') return d.ctl?.abort();
    if (p === 'try') { const k1 = d.who; if ((cur() || d.m.all || stored('all')).off) return bad('단추를 숨겨 두었습니다. 쉬는 시간을 고른 뒤에 해 보세요.'); return save(() => { closeDlg(); openShow([usable()[0]?.[0].id || 'look'], k1 === 'all' ? [] : [k1], true); calmStart(); }); }
  };
  f.onsubmit = e => { e.preventDefault(); if (d.ctl) return; if (!moved().length) return closeDlg(); save(() => { closeDlg(); toast('쉬고 싶어요 단추를 저장했습니다.'); }); };
  dlg.addEventListener('close', () => d.ctl?.abort(), { once: true }); keepText(f, () => calmDlg(d.who, d), () => moved().length > 0 || !!d.w.trim()); show(); $('qW').value = d.w;
}
