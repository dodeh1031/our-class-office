// 스티커판. 약속한 일을 할 때마다 선생님이 스티커를 주고 학생이 붙인다. 다 모으면 학생이 고른 활동을 한다. Claude를 부르지 않는다
// 판은 { n: 칸 수, pic: 스티커 그림의 낱말, rule: 스티커를 받는 약속, how: [다 모으면 고를 활동], min: 활동 시간(분) }. 반 전체 것은 수업 화면 설정의 stk에, 학생 것은 학생 카드의 stk에 둔다. 제 판이 없는 학생은 반 전체와 같은 판을 쓰되 스티커는 따로 모은다
// 모은 것은 prefs의 stkNow 문서에 { at: { 학생 카드 id 또는 'all': { got: 붙인 수, wait: 받고 아직 붙이지 않은 수, go: 고른 활동 } } }로 두어 다음 수업에서 이어 모은다
// 준 스티커를 떼거나 빼앗는 단추는 만들지 않는다. 학생끼리 모은 수를 견주어 보이지도 않는다
const SKN = ['2', '3', '4', '5', '6', '8', '10'], SKMAX = 4, SKRULE = '할 일을 하나 마치면', SKRULES = [SKRULE, '손을 들고 말하면', '차례를 기다리면', '도와 달라고 말하면', '자리에 앉아 들으면'];
const SKW = ['그림 그리기', '블록', '공놀이', '놀이터', '음악 듣기', '영상 보기', '책 읽기', '간식', '산책', '컴퓨터', '쉬기'], SKMINS = ['', '1', '2', '3', '5', '10', '15', '20'];
const SKART = {
  별: SQ('<path d="M100 18l25 52 57 8-41 40 10 57-51-27-51 27 10-57-41-40 57-8z" fill="#ffd43b"/><path d="M80 102v8M120 102v8" stroke-width="10"/><path d="M84 126q16 13 32 0" fill="none"/>'),
  하트: SQ('<path d="M100 176C30 128 18 92 26 64c10-34 56-38 74-4 18-34 64-30 74 4 8 28-4 64-74 112z" fill="#e2452f"/><path d="M50 74q4-16 20-18" fill="none" stroke="#fff" stroke-width="9"/>'),
  꽃: SQ('<g fill="#f58fb0"><circle cx="100" cy="48" r="30"/><circle cx="149" cy="84" r="30"/><circle cx="130" cy="142" r="30"/><circle cx="70" cy="142" r="30"/><circle cx="51" cy="84" r="30"/></g><circle cx="100" cy="100" r="28" fill="#ffd43b"/>'),
  웃는얼굴: SQ('<circle cx="100" cy="100" r="80" fill="#ffd43b"/><path d="M74 78v12M126 78v12" stroke-width="12"/><path d="M58 112q42 52 84 0z" fill="#fff"/>')
};
const SKPICS = ['별', '하트', '꽃', '웃는 얼굴', '공룡', '고양이', '로봇', '토끼', '버스', '사과'];
const skPic = w => photoOf(w) || SKART[symWord(w)] || gsPic(w) || SKART.별;

// 저장된 것 가운데 아는 것만 쓴다
function cleanSk(r) {
  if (!isObj(r)) return null; const how = [...new Map(strs(Array.isArray(r.how) ? r.how : []).map(w => ttCut(w, 20)).filter(symWord).map(w => [symWord(w), w])).values()].slice(0, SKMAX);
  return { n: SKN.includes(String(r.n)) ? +r.n : 3, pic: typeof r.pic === 'string' && ttCut(r.pic, 40) || '별', rule: typeof r.rule === 'string' && ttCut(r.rule, 30) || SKRULE, how: how.length ? how : SKW.slice(0, 3), min: SKMINS.includes(r.min) ? r.min : '5' };
}
const skOwn = kid => cleanSk(box.students.get(kid)?.stk), skOf = kid => skOwn(kid) || cleanSk(cls().stk) || cleanSk({});
const skTyped = x => x.rule !== SKRULE || x.how.some(w => !SKW.includes(w)); // 선생님이 직접 적은 말이 있는지

/* ---------- 모은 스티커 ---------- */
const skNum = x => Math.min(99, Math.max(0, Math.floor(+x) || 0)), skTidy = p => ({ got: skNum(p?.got), wait: skNum(p?.wait), go: typeof p?.go === 'string' ? ttCut(p.go, 20) : '' });
const cleanSkNow = d => { const l = Object.entries(isObj(d?.at) ? d.at : {}).filter(([k, p]) => goodId(k) && isObj(p)).map(([k, p]) => [k, skTidy(p)]).filter(([, p]) => p.got || p.wait || p.go); return l.length ? { at: Object.fromEntries(l) } : null; };
const skAll = () => cleanSkNow(box.prefs.get('stkNow'))?.at || {}, skAt = k => skTidy(S.live?.from ? S.live.skTry?.[k] : skAll()[k]);
// 해 보기에서 붙인 것은 저장하지 않는다
function skPut(k, p) { if (S.live?.from) { (S.live.skTry ||= {})[k] = p; return true; } return put('prefs', cleanSkNow({ at: { ...Object.fromEntries(Object.entries(skAll()).filter(([i]) => i === 'all' || box.students.has(i))), [k]: p } }) || { at: {} }, 'stkNow'); }
const skState = (x, p) => { const got = Math.min(p.got, x.n); return { got, left: x.n - got, wait: Math.min(p.wait, x.n - got), full: got >= x.n }; };
const skGoal = (x, p) => x.how.find(w => symWord(w) === symWord(p.go)) || (x.how.length === 1 ? x.how[0] : ''); // 다 모으면 할 활동. 고를 것이 하나뿐이면 그것이다
const skLog = k => (S.live.skLog ||= {})[k] ||= { n: 0, c: [] };

/* ---------- 학생 화면 ---------- */
// 스티커판을 열어 두었거나, 다 모아서 고른 활동을 하는 동안이거나, 오늘 활동으로 스티커판을 골랐을 때. 하던 활동은 그대로 기다린다
const skRun = () => S.live.skRun?.[lookKey()] || null, skIs = () => !!S.live && !S.live.turn && (!!S.live.skOn || S.live.item === 'stick' || !!skRun());
const skCnt = n => n > 10 ? `${n}개` : `${['', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉', '열'][n]} 개`;
const skRule = x => /면$/.test(x.rule) ? `${x.rule} 스티커를 받아요` : `스티커를 받는 약속: ${x.rule}`, skAsk = '다 모으면 무엇을 하고 싶어요?', skIsW = w => josa(w, '이에요', '예요');
const skLine = (x, s, w) => s.full ? '다 모았어요!' : s.wait ? `스티커를 ${s.wait > 1 ? skCnt(s.wait) + ' ' : ''}받았어요!` : s.got ? `${skCnt(s.got)} 모았어요. ${skCnt(s.left)} 남았어요.` : `${skCnt(x.n)}를 모으면 ${skIsW(w)}.`;
const skPicks = x => gsPage(x.how.map((_, i) => i), box.students.has(S.live.kid) && viewRaw(S.live.kid).many ? nowView().many : SKMAX, S.live.skPage || 0);
function skSay() {
  const k = lookKey(), x = skOf(k), p = skAt(k), s = skState(x, p), w = skGoal(x, p), r = skRun();
  if (r) return r.over ? '시간이 다 되었어요.' : r.end ? `${r.w}. ${leftSay(r)}.` : `${r.w}.`; if (!w || S.live.skPick === k) return `${skAsk} ${skPicks(x).l.map(i => x.how[i]).join('. ')}.`;
  return s.full ? `다 모았어요! 이제 ${skIsW(w)}.` : s.wait ? `${skLine(x, s, w)} 붙여 볼까요?` : s.got ? skLine(x, s, w) : `${skRule(x)}. ${skLine(x, s, w)}`;
}
const skCells = (x, s, live) => `<ol class="skcs" style="--c:${x.n > 5 ? x.n / 2 : x.n}">${Array.from({ length: x.n }, (_, i) => i < s.got ? `<li class="on${live && S.live.skNew === i ? ' pop' : ''}">${img(skPic(x.pic), '붙인 스티커')}</li>` : live && i === s.got && s.wait ? '<li class="next"><button type="button" data-s="skput" aria-label="여기에 붙이기"></button></li>' : '<li><span class="skno">빈칸</span></li>').join('')}</ol>`;
function skView() {
  const L = S.live, k = lookKey(), x = skOf(k), p = skAt(k), s = skState(x, p), w = skGoal(x, p), r = skRun(), B = (a, t, c = 'line') => `<button type="button" class="${c}" data-s="${a}">${t}</button>`;
  if (r) return `<div class="skrun${r.end ? '' : ' one'}">${r.end ? `<div class="timer${r.over ? ' over' : ''}" id="skT" role="img" aria-label="${leftSay(r)}">${timeHtml(r)}</div>` : ''}<div class="tile">${img(symOf(r.w))}<b id="askP" tabindex="-1">${esc(seen(r.w))}</b></div></div><div class="acts">${r.end ? B('time-more', '1분 더') : ''}${B('skend', '다 했어요', r.end && !r.over ? 'line' : 'main')}</div>`;
  const over = L.item !== 'stick', out = over ? 'skback' : L.ids.length > 1 ? 'home' : '', back = (c = 'line') => out ? B(out, over ? L.item ? '하던 것 하기' : '활동 고르기' : '다른 것 하기', c) : '';
  if (!w || L.skPick === k) {
    const v = skPicks(x);
    return `${gsAskP(skAsk)}<div class="tiles opts" style="--n:${Math.max(2, v.l.length)}">${v.l.map(i => { const h = x.how[i], q = symOf(h); return `<button type="button" class="tile opt${q ? '' : ' nopic'}" data-r="${i}" aria-pressed="${w === h}">${img(q)}<b>${esc(seen(h))}</b></button>`; }).join('')}</div><div class="acts">${gsHear}${v.n > 1 ? B('more', `다른 것 보기 (${v.k + 1}/${v.n})`) : ''}${w ? B('skkeep', '그대로 할래요') : back()}</div>`;
  }
  const give = !s.full && s.got + s.wait < x.n ? '<button type="button" class="hold skg"><span>선생님: 길게 누르면 스티커를 줘요</span></button>' : '', goal = `<span class="ptag">${s.full ? '이제' : '다 모으면'}</span>${img(symOf(w))}<b>${esc(seen(w))}</b>`;
  return `<p class="big2 skrule">${esc(seen(skRule(x)))}</p><div class="skb${s.full ? ' full' : ''}"><div class="skl">${skCells(x, s, true)}${gsAskP(skLine(x, s, w).replace(/ 개/g, '\u00a0개'))}${s.wait ? `<button type="button" class="tile skw" data-s="skput">${img(skPic(x.pic))}<b>${s.wait > 1 ? `하나 붙이기` : '붙이기'}</b></button>` : ''}</div>${x.how.length > 1 ? `<button type="button" class="tile skgoal" data-s="skpick">${goal}<span class="small">다른 것 고르기</span></button>` : `<div class="tile skgoal">${goal}</div>`}</div>
    <div class="acts">${give}${gsHear}${s.full ? `${out ? B(out, '조금 있다 할래요') : ''}${B('skgo', '지금 할래요', 'main')}` : back(s.wait ? 'line' : 'main')}</div>`;
}
// 다른 활동을 하는 동안에는 위쪽 막대에 지금 판의 수만 작게 보인다
function skTag() {
  const L = S.live; if (!L.item || !L.ids.includes('stick') || L.turn || calmNow() || skIs()) return ''; const k = lookKey(), x = skOf(k), s = skState(x, skAt(k)), t = s.full ? '다 모았어요' : `${s.got}/${x.n}`;
  return `<button type="button" class="line skt${s.full || s.wait ? ' on' : ''}" data-s="skopen" aria-label="${t}, 스티커판 열기">${img(skPic(x.pic))}<span>${t}</span></button>`;
}
function skPaint(at = '#askP') { paintShow(false); if (!scanning()) ($('show').querySelector(`.body ${at}`) || $('show').querySelector('.body button:not(.hold)'))?.focus({ preventScroll: true }); }
function skOpen() { stopAuto(); hush(); modelSet(false); Object.assign(S.live, { skOn: true, skPick: '', skPage: 0 }); skPaint(); tell(skSay()); }
function skBack() {
  const L = S.live; hush(); Object.assign(L, { skOn: false, skPick: '', skPage: 0 }); paintShow(false); if (!S.live) return; if (shown() === 'day') ttShow();
  if (!scanning()) ($('askP') || $('show').querySelector('.body .main:not(:disabled)') || $('show').querySelector('.body button'))?.focus({ preventScroll: true }); if (L.item) tell(kindSay());
}
// 선생님이 길게 눌러 준다. 손을 떼면서 바로 붙는 일이 없게 잠깐은 누름을 세지 않는다
function skGive() {
  if (!skIs() || skRun()) return; const k = lookKey(), x = skOf(k), p = skAt(k); if (p.got + p.wait >= x.n) return; hush(); if (!skPut(k, { ...p, wait: p.wait + 1 })) return;
  skPaint('.skw'); tap = { t: performance.now(), k: '', top: null }; tell(skSay());
}
function skClick({ s, r }) {
  const L = S.live, k = lookKey(), x = skOf(k), p = skAt(k), st = skState(x, p), run = skRun(), w = skGoal(x, p); if (s === 'hear') return void tell(skSay());
  if (run) {
    if (s === 'time-more' && run.end) { const end = Math.max(Date.now(), run.end) + 6e4; Object.assign(run, { end, len: Math.max(run.len, end - Date.now()), soon: true, over: false, say: false }); skPaint('[data-s=time-more]'); return void tell('1분 더 해요.'); }
    if (s !== 'skend') return; hush(); delete L.skRun[k]; planGo(run.p); L.skOn = L.item !== 'stick'; skPaint(); return void tell(`새 스티커판이에요. ${skSay()}`);
  }
  if (r != null && x.how[r]) { hush(); if (!skPut(k, { ...p, go: x.how[r] })) return; Object.assign(L, { skPick: '', skPage: 0 }); skPaint(); return void tell(`${x.how[r]}, 좋아요. ${skSay()}`); }
  if (s === 'skpick') { hush(); Object.assign(L, { skPick: k, skPage: 0 }); skPaint(); return void tell(skSay()); } if (s === 'more') { hush(); L.skPage = (L.skPage || 0) + 1; skPaint(); return void tell(skSay()); }
  if (s === 'skkeep') { hush(); L.skPick = ''; skPaint(); return void tell(skSay()); } if (s === 'skback') return skBack();
  if (s === 'skput' && st.wait) { hush(); if (!skPut(k, { ...p, got: st.got + 1, wait: p.wait - 1 })) return; skLog(k).n++; L.skNew = st.got; skPaint(st.wait > 1 ? '.skw' : '#askP'); L.skNew = -1; return void tell(skSay()); }
  if (s === 'skgo' && st.full && w) {
    hush(); if (!skPut(k, { got: Math.max(0, p.got - x.n), wait: p.wait, go: '' })) return; const len = x.min * 6e4; skLog(k).c.push(w);
    (L.skRun ||= {})[k] = { w, len, end: len && Date.now() + len, soon: len <= 12e4, over: false, say: false, p: planPause() }; Object.assign(L, { skOn: false, skPick: '', skPage: 0 }); skPaint(); tell(len ? `${w}. ${x.min}분 동안 해요.` : `${w}. 재미있게 해요.`);
  }
}

/* ---------- 활동 시간 ---------- */
const skTiming = () => Object.values(S.live?.skRun || {}).some(r => r.end && (!r.over || r.say));
function skTick() {
  const L = S.live; if (!L || mode === 'load') return; const calm = !!calmNow(), here = k => !L.turn && !calm && k === lookKey(), free = !L.auto && !L.tale?.busy && !L.guess?.busy && !L.check?.busy && !plBusy(L) && !clBusy(L);
  for (const [k, r] of Object.entries(L.skRun || {})) {
    if (!r.end) continue; const left = leftOf(r); if (!r.over && !left) { r.over = true; r.say = !(calm && k === lookKey()); if (here(k)) skPaint('[data-s=skend]'); }
    if (!r.over && !r.soon && left <= 6e4) { r.soon = true; if (here(k)) tell('1분 남았어요.'); }
    if (r.say && !calm && (here(k) || free)) { r.say = false; tell(`${!here(k) && box.students.has(k) ? box.students.get(k).alias + ', ' : ''}시간이 다 되었어요.`); } // 다른 학생이 이어 보거나 그림을 기다리는 중이면 끝난 뒤에 말한다
  }
  const r = !L.turn && skRun(); if (r?.end) timeDraw($('skT'), r);
}

/* ---------- 수업 기록으로 ---------- */
// 이번 수업에서 붙인 수와 다 모아서 한 활동만 남긴다
const skOut = L => Object.entries(L?.skLog || {}).filter(([, x]) => x.n || x.c.length).map(([k, x]) => ({ k, g: 'stk', w: '스티커판', n: x.n, c: x.c }));
const cleanSkOut = x => ({ k: x.k, g: 'stk', w: '스티커판', n: skNum(x.n), c: strs(Array.isArray(x.c) ? x.c : []).map(w => w.slice(0, 20)).slice(0, 10) });
const skJoin = l => { const m = new Map(); for (const x of l) if (x.g === 'stk') { const e = m.get(x.k); m.set(x.k, e ? { ...e, n: skNum(e.n + x.n), c: [...e.c, ...x.c] } : x); } return [...l.filter(x => x.g !== 'stk'), ...m.values()]; };
function skMemo(x, room) { const a = x.n ? `스티커 ${x.n}개 모음` : '스티커판', t = `${a}${x.c.length ? `${x.n ? ', ' : ': '}다 모아서 한 것 ${x.c.join(', ')}` : ''}`; return t.length <= room ? t : a.length <= room ? a : ''; }

/* ---------- 수업 화면에 넣기 ---------- */
const skKidN = () => [...box.students.keys()].filter(skOwn).length;
function skCard(c) {
  const x = skOf('all'), n = skKidN();
  return `<article class="card"><span class="tab">판</span><h3>스티커판</h3><div class="ths">${[skPic(x.pic), ...x.how.map(symOf).filter(Boolean)].slice(0, 5).map(s => img(s)).join('')}</div><p class="sub">약속한 일을 할 때마다 스티커를 붙이고, 다 모으면 학생이 고른 활동을 합니다. 스티커는 선생님이 길게 눌러 줍니다.</p><p class="small">${x.n}칸, ${esc(x.rule)}.${n ? ` 따로 맞춘 학생 ${n}명.` : ''}</p><div class="row"><button type="button" class="chip" data-stick aria-pressed="${c.stick}">${c.stick ? '오늘 수업에 넣음' : '오늘 수업에 넣기'}</button><button type="button" class="line" data-stickset>스티커판 맞추기</button></div></article>`;
}

/* ---------- 종이로 인쇄하기 ---------- */
const SKCSS = '.skp{border:2pt solid #333;border-radius:6mm;padding:6mm;break-inside:avoid;margin-bottom:7mm}.skp p{font-size:20pt;font-weight:700;line-height:1.35;margin:0 0 5mm;text-align:center;text-wrap:balance}.skp .skpt{font-size:15pt;margin:6mm 0 3mm}.skpc{display:grid;grid-template-columns:repeat(var(--c),minmax(0,30mm));gap:4mm;justify-content:center}.skpc i{border:2pt dashed #777;border-radius:50%;aspect-ratio:1;display:block}.skpg{display:grid;grid-template-columns:repeat(var(--h),minmax(0,38mm));gap:4mm;justify-content:center}.skpg span{display:grid;justify-items:center;align-content:center;gap:2mm;border:1pt solid #333;border-radius:4mm;padding:3mm 2mm;font-size:14pt;font-weight:700;line-height:1.3;text-align:center;text-wrap:balance}.skpg img{width:26mm;height:26mm;object-fit:contain}.skh{margin:0 0 3mm}.skps{display:grid;grid-template-columns:repeat(var(--c),28mm);gap:3mm;break-inside:avoid}.skps img{width:28mm;height:28mm;object-fit:contain;border:1pt dashed #777;border-radius:50%;padding:3mm;box-sizing:border-box}';
function skPrint(x, name) {
  const t = w => esc(onPaper(w)), c = x.n > 5 ? x.n / 2 : x.n;
  return printPage(`${name ? name + ' ' : ''}스티커판`, `<div class="skp"><p>${t(skRule(x))}</p><div class="skpc" style="--c:${c}">${'<i></i>'.repeat(x.n)}</div><p class="skpt">다 모으면</p><div class="skpg" style="--h:${x.how.length}">${x.how.map(w => `<span>${img(symOf(w))}${t(w)}</span>`).join('')}</div></div><h3 class="skh">오려서 쓰는 스티커</h3><div class="skps" style="--c:${c}">${img(skPic(x.pic)).repeat(x.n)}</div>`, onPaper(`${name ? name + ' ' : ''}스티커판`), SKCSS);
}

/* ---------- 스티커판 맞추기 ---------- */
function skDlg(who = 'all', kept) {
  if (!ready()) return; const kids = rows('students').reverse(), stored = k => k === 'all' ? skOf('all') : skOwn(k), d = kept || { who, m: {}, w: '' }; if (d.who !== 'all' && !box.students.has(d.who)) d.who = 'all'; Object.assign(d, { ctl: null, msg: '', undo: null });
  const copy = x => x && { ...x, how: [...x.how] }, cur = () => { if (!(d.who in d.m)) d.m[d.who] = copy(stored(d.who)); return d.m[d.who]; }, own = k => !!(k in d.m ? d.m[k] : stored(k)), moved = () => Object.entries(d.m).filter(([k, x]) => (k === 'all' || box.students.has(k)) && (x && !x.how.length || JSON.stringify(cleanSk(x)) !== JSON.stringify(stored(k)))); // 고를 활동을 모두 뺀 것도 고친 것이다
  const f = openDlg(`<h2>스티커판</h2><p class="sub">약속한 일을 할 때마다 스티커를 하나씩 붙이고, 다 모으면 학생이 고른 활동을 합니다. 모은 스티커는 다음 수업에도 이어집니다.</p>
    <div class="row" id="zWho"></div><div id="zV"></div><div id="zOwn" class="box" hidden></div><div id="zAll" class="stack">
    <div class="ltop"><label class="f" for="zN">스티커 칸<select id="zN">${SKN.map(n => `<option value="${n}">${n}칸</option>`).join('')}</select></label><label class="f" for="zM">다 모은 뒤 활동 시간<select id="zM">${SKMINS.map(m => `<option value="${m}">${m ? m + '분' : '시간 재지 않기'}</option>`).join('')}</select></label></div>
    <p class="small">처음에는 3칸쯤으로 시작해 금방 다 모으게 해 주세요. 익숙해지면 칸을 늘립니다.</p>
    <label class="f" for="zR">무엇을 하면 받나요?<input id="zR" maxlength="30" autocomplete="off" placeholder="예: 손을 들고 말하면"></label><div class="row" id="zE" role="group" aria-label="약속 예시">${SKRULES.map(t => `<button type="button" class="chip" data-t="${t}">${t}</button>`).join('')}</div>
    <p class="small">약속은 학생이 지금도 가끔 해내는 것 하나로 정합니다. 화면에는 ‘<span id="zS"></span>’로 나옵니다.</p>
    <div class="f stack" style="gap:8px"><b id="zPh">스티커 그림</b><div class="ppick" id="zP" role="group" aria-labelledby="zPh"></div></div>
    <div class="f stack" style="gap:8px"><b id="zHh">다 모으면 고를 활동</b><p class="small" id="zH" role="status"></p><div class="ppick" id="zW" role="group" aria-labelledby="zHh"></div></div>
    <div class="addw row"><label class="f" for="zT">직접 적기<input id="zT" maxlength="20" autocomplete="off" placeholder="예: 공룡 책 보기"></label><button type="button" class="line" data-p="add">더하기</button></div></div>
    <div class="warn" id="zG" role="alert" hidden></div><p class="warn" id="zX" role="alert" hidden></p><p class="sub" id="zMsg" role="status"></p><div class="row" id="zB"></div>`, 'wide');
  const pen = ttDraw(() => cur()?.how || [], d, () => { if (f.isConnected) show(); }), bad = t => { $('zX').textContent = t; $('zX').hidden = !t; }, same = (a, b) => symWord(a) === symWord(b), uniqW = l => [...new Map(l.map(w => [symWord(w), w])).values()];
  const arts = () => uniqW([...SKPICS, cur()?.pic || '별', ...wordShots().slice(0, 12).map(([, x]) => x.w), ...[...box.pics.values()].sort((a, b) => b.at - a.at).slice(0, 12).map(x => x.w)]).filter(w => w === '별' || skPic(w) !== SKART.별), acts1 = () => uniqW([...SKW, ...(cur()?.how || []), ...wordShots().slice(0, 12).map(([, x]) => x.w)]);
  const tile = (key, w, on, p) => `<button type="button" class="line" data-${key}="${esc(w)}" aria-pressed="${on}">${img(p)}<span>${esc(w)}</span></button>`;
  const show = () => {
    const x = cur(), c = box.students.get(d.who), name = c?.alias || '', all = d.m.all || stored('all'), y = cleanSk(x || all), p = skAt(d.who), s = skState(y, p);
    ttSet($('zWho'), ttChips([['all', '반 전체'], ...kids.map(k => [k.id, k.alias])], d.who, k => k !== 'all' && own(k) ? '따로 맞춤' : '')); $('zOwn').hidden = !!x; $('zAll').hidden = !x;
    ttSet($('zV'), `<div class="skpv">${skCells(y, s)}<div class="row"><span class="small">다 모으면</span>${y.how.map(w => symOf(w) ? img(symOf(w), w) : `<b class="small">${esc(w)}</b>`).join('')}</div></div>${d.undo?.k === d.who ? '<div class="row"><span class="small">새 판으로 바꾸었습니다.</span><button type="button" class="line" data-p="undo">되돌리기</button></div>' : p.got || p.wait ? `<div class="row"><span class="small">${name ? esc(josa(name, '이', '가')) : '반 전체 판에서'} ${y.n}칸 가운데 ${s.got}개를 모았습니다.${s.wait ? ` 받고 아직 붙이지 않은 것이 ${s.wait}개 있습니다.` : ''}</span><button type="button" class="line" data-p="fresh">새 판으로 바꾸기</button></div>` : ''}`);
    if (!x) $('zOwn').innerHTML = `<p>${esc(josa(name, '은', '는'))} 지금 반 전체와 같은 판을 씁니다. 스티커는 따로 모읍니다. 칸 수나 그림, 약속이 다르면 따로 맞춰 주세요.</p>${c?.like ? `<p class="small">학생 카드에 적은 좋아하는 것: ${esc(c.like)}</p>` : ''}<div class="row"><button type="button" class="line" data-p="own">따로 맞추기</button></div>`;
    else {
      $('zN').value = String(x.n); $('zM').value = x.min; if (document.activeElement !== $('zR')) $('zR').value = x.rule; $('zS').textContent = skRule(y); for (const b of $('zE').children) b.setAttribute('aria-pressed', b.dataset.t === x.rule);
      ttSet($('zP'), arts().map(w => tile('i', w, same(w, x.pic), skPic(w))).join('')); $('zH').textContent = `${x.how.length ? `${x.how.length}가지를 골랐습니다. ` : ''}${SKMAX}가지까지 고를 수 있습니다. 학생이 이 가운데 하나를 고릅니다.${c?.like ? ` 학생 카드에 적은 좋아하는 것: ${c.like}` : ''}`;
      ttSet($('zW'), acts1().map(w => tile('w', w, x.how.some(h => same(h, w)), symOf(w))).join(''));
    }
    $('zMsg').textContent = d.msg; ttSet($('zB'), `<button class="main"${d.ctl ? ' disabled' : ''}>저장</button><button type="button" class="line" data-p="try"${d.ctl ? ' disabled' : ''}>저장하고 해 보기</button>${x ? pen.html() : ''}<button type="button" class="line" data-p="print">종이로 인쇄</button>${x && d.who !== 'all' ? '<button type="button" class="line" data-p="none">반 전체와 같게</button>' : ''}${CLOSE}`);
  };
  const put1 = w => { const x = cur(), i = x.how.findIndex(h => same(h, w)); if (i >= 0) x.how.splice(i, 1); else if (x.how.length >= SKMAX) return bad(`${SKMAX}가지까지 고를 수 있습니다. 하나를 빼고 다시 골라 주세요.`); else x.how.push(w); bad(''); d.msg = ''; return true; };
  const lack = () => { const e = moved().find(([, x]) => x && !x.how.length); if (!e) return false; d.who = e[0]; show(); bad('다 모으면 할 활동을 하나 이상 골라 주세요.'); $('zW').querySelector('button')?.focus(); return true; };
  const save = after => { if (lack()) return; const l = moved(); guard($('zG'), Object.fromEntries(l.flatMap(([k, x]) => x ? [[k + '/r', x.rule], ...x.how.map((w, i) => [`${k}/${i}`, w])] : [])), '이대로 저장', v => {
    for (const [k, x] of l) {
      const c = x && cleanSk({ ...x, rule: v[k + '/r'], how: x.how.map((_, i) => v[`${k}/${i}`]) }); if (k === 'all') { if (!put('prefs', { ...cls(), stk: c }, 'class')) return; continue; }
      const { stk: _, ...kid } = box.students.get(k); if (!put('students', { ...kid, ...(c && { stk: c }) }, k)) return;
    } d.m = {}; after(); }); };
  const add = () => { const w = ttCut($('zT').value, 20); if (!symWord(w)) return $('zT').focus(); if (cur().how.some(h => same(h, w)) || put1(w)) { $('zT').value = d.w = ''; show(); } $('zT').focus(); };
  f.oninput = e => { const { id, value } = e.target; if (id === 'zT') { d.w = value; bad(''); } if (id === 'zR') { cur().rule = value; bad(''); show(); } };
  f.onchange = e => { const { id, value } = e.target; if (id === 'zN') cur().n = +value; else if (id === 'zM') cur().min = value; else return; bad(''); show(); };
  f.onkeydown = e => { if (e.key === 'Enter' && e.target.id === 'zT' && !e.isComposing) { e.preventDefault(); add(); } };
  f.onclick = e => {
    const b = e.target.closest('button'); if (!b) return; const { k, w, p, t, i } = b.dataset, at = (el, key, v) => [...$(el).children].find(x => x.dataset[key] === v)?.focus({ preventScroll: true });
    if (k) { d.who = k; bad(''); show(); return $('zWho').querySelector('[aria-pressed=true]').focus(); }
    if (w) { put1(w); show(); return at('zW', 'w', w); } if (i) { cur().pic = i; bad(''); show(); return at('zP', 'i', i); } if (t) { cur().rule = t; bad(''); return show(); }
    if (p === 'add') return add(); if (p === 'own') { d.m[d.who] = copy(d.m.all || stored('all')); show(); return $('zN').focus(); } if (p === 'none') { d.m[d.who] = null; bad(''); show(); return $('zOwn').querySelector('button').focus(); }
    if (p === 'fresh') { const was = skAt(d.who); if (skPut(d.who, skTidy())) { d.undo = { k: d.who, p: was }; show(); $('zV').querySelector('[data-p]')?.focus(); } return; } if (p === 'undo') { if (skPut(d.who, d.undo.p)) { d.undo = null; show(); $('zV').querySelector('[data-p]')?.focus(); } return; }
    if (p === 'draw') return pen.go($('zG')); if (p === 'stop') return d.ctl?.abort(); if (p === 'print') return void skPrint(cleanSk(cur() || d.m.all || stored('all')), box.students.get(d.who)?.alias || '');
    if (p === 'try') { const k1 = d.who; return save(() => { closeDlg(); openShow(['stick'], k1 === 'all' ? [] : [k1], true); }); }
  };
  f.onsubmit = e => { e.preventDefault(); if (d.ctl) return; if (!moved().length) return closeDlg(); save(() => { closeDlg(); toast('스티커판을 저장했습니다.'); }); };
  dlg.addEventListener('close', () => d.ctl?.abort(), { once: true }); keepText(f, () => skDlg(d.who, d), () => moved().length > 0 || !!d.w.trim()); show(); $('zT').value = d.w;
}
