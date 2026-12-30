// 하루 일과표. 요일마다 정해 둔 시간표에 오늘만 바뀐 것을 얹어 그림으로 보여 준다. Claude를 부르지 않는다
// 시간표 { rows: [{ i, t: 때, w: [월, 화, 수, 목, 금] }], today: { d: 날짜, sw: { 줄 i: 바꾼 일, ''이면 안 함 }, add: [{ i, t, w, at: 앞줄 i }] } }
// 반 전체 시간표는 prefs의 day 문서에, 학생의 시간표는 학생 카드의 day에 둔다. 제 시간표가 없는 학생은 반 전체 것을 함께 쓴다
// 어디까지 했는지는 prefs의 dayNow 문서에 { d: 날짜, at: { 학생 카드 id 또는 'all': 마지막으로 마친 줄 } }로 두어 수업을 다시 열어도 이어진다
const DAYS = ['월', '화', '수', '목', '금'], MAXROW = 14;

/* ---------- 시간표에 자주 나오는 그림 ---------- */
const LIMB = (d, c, w) => `<path d="${d}" fill="none" stroke-width="${w + 10}"/><path d="${d}" fill="none" stroke="${c}" stroke-width="${w}"/>`;
const HOUSE = '<path d="M84 96v78h92V96" fill="#fff3bf"/><path d="M70 104l60-58 60 58z" fill="#e2452f"/><rect x="114" y="126" width="32" height="48" fill="#99592b"/>', SCHOOL = '<path d="M66 82h122v92H66z" fill="#f7dcae"/><path d="M58 82l69-40 69 40z" fill="#4a78ea"/><path d="M127 42V14h30l-8 9 8 9h-30" fill="#e2452f"/><path d="M82 100h20v20H82zM152 100h20v20h-20z" fill="#cdeefb"/><rect x="112" y="124" width="30" height="50" fill="#99592b"/>';
Object.assign(BASE, {
  국어: SQ('<path d="M30 18h108l32 32v132H30z" fill="#fff"/><path d="M138 18v32h32z" fill="#ffd43b"/><path d="M56 80h44q-2 42-42 64M128 68v84M128 106h22" fill="none" stroke="#e2452f" stroke-width="14"/>'),
  수학: SQ('<rect x="18" y="18" width="80" height="80" rx="12" fill="#e2452f"/><rect x="102" y="18" width="80" height="80" rx="12" fill="#2f9be0"/><rect x="18" y="102" width="80" height="80" rx="12" fill="#1f8a4c"/><rect x="102" y="102" width="80" height="80" rx="12" fill="#ffd43b"/><path d="M58 38v40M38 58h40M122 58h40M44 128l28 28M72 128l-28 28" stroke="#fff" stroke-width="12"/><path d="M122 132h40M122 154h40" stroke-width="12"/>'),
  사회: SQ('<path d="M14 54l57-22 58 22 57-22v116l-57 22-58-22-57 22z" fill="#dff3d8"/><path d="M71 32v116M129 54v116" stroke-width="4"/><path d="M30 128q30-34 60-14t72-18" fill="none" stroke="#2f9be0" stroke-width="10"/><path d="M122 108q-30-34-30-54a30 30 0 0 1 60 0q0 20-30 54z" fill="#e2452f"/><circle cx="122" cy="54" r="11" fill="#fff"/>'),
  과학: SQ('<path d="M80 24v50l-50 82q-8 24 16 24h108q24 0 16-24l-50-82V24z" fill="#fff"/><path d="M58 114h84l26 42q6 20-14 20H46q-20 0-14-20z" fill="#7cc8ef" stroke="none"/><path d="M80 24v50l-50 82q-8 24 16 24h108q24 0 16-24l-50-82V24M70 24h60" fill="none"/><circle cx="82" cy="148" r="9" fill="#fff"/><circle cx="116" cy="136" r="7" fill="#fff"/><circle cx="104" cy="92" r="6" fill="#7cc8ef"/>'),
  영어: SQ('<rect x="14" y="36" width="172" height="128" rx="14" fill="#fff"/><path d="M36 132l26-68 26 68M46 108h32" fill="none" stroke="#e2452f" stroke-width="13"/><path d="M114 64v68M114 64h22q16 0 16 16t-16 16h-22 26q18 0 18 18t-18 18h-26" fill="none" stroke="#2151c4" stroke-width="13"/>'),
  미술: SQ('<path d="M92 34c-46 0-78 30-78 70s34 68 78 68c22 0 28-12 22-26-6-16 4-26 20-24 24 2 40-8 40-30 0-34-36-58-82-58z" fill="#e9c79c"/><circle cx="56" cy="84" r="13" fill="#e2452f"/><circle cx="92" cy="64" r="13" fill="#ffd43b"/><circle cx="130" cy="78" r="13" fill="#1f8a4c"/><circle cx="50" cy="124" r="13" fill="#2f9be0"/><path d="M186 20l-54 92" stroke-width="16"/><path d="M186 20l-54 92" stroke="#ef7d22" stroke-width="7"/>'),
  체육: SQ(`${LIMB('M96 116l32 22-12 38M94 116l-26 28-38-4', '#2f3e66', 14)}${LIMB('M112 72l28 20 24-18M106 74l-30 6-12 26', '#f3c9a0', 11)}${LIMB('M110 72l-14 42', '#e2452f', 26)}<circle cx="128" cy="36" r="24" fill="#f3c9a0"/><path d="M105 34q0-24 26-22 22 2 21 22-20-12-47 0z" fill="#3b2a20"/>`),
  통합: SQ('<rect x="14" y="14" width="172" height="172" rx="16" fill="#fff"/><path d="M100 14v172M14 100h172" stroke-width="4"/><g fill="#f4a7b9" stroke-width="4"><circle cx="57" cy="38" r="12"/><circle cx="75" cy="52" r="12"/><circle cx="68" cy="73" r="12"/><circle cx="46" cy="73" r="12"/><circle cx="39" cy="52" r="12"/></g><circle cx="57" cy="57" r="9" fill="#ffd43b" stroke-width="4"/><circle cx="143" cy="57" r="16" fill="#e2452f"/><path d="M143 27v6M143 81v6M113 57h6M167 57h6M122 36l4 4M160 74l4 4M164 36l-4 4M126 74l-4 4" stroke="#e2452f"/><path d="M36 164q-6-46 42-46 4 44-34 40z" fill="#ef7d22" stroke-width="5"/><path d="M36 166l26-30" stroke-width="4"/><path d="M143 114v58M118 128l50 30M168 128l-50 30" stroke="#2f9be0" stroke-width="7"/>'),
  창체: SQ('<path d="M100 22a56 56 0 0 1 32 102q-8 8-8 22H76q0-14-8-22a56 56 0 0 1 32-102z" fill="#ffd43b"/><path d="M80 156h40M84 172h32" stroke-width="10"/><path d="M84 92l16 14 16-14M100 106v38" fill="none"/><path d="M26 76H10M190 76h-16M42 26L30 14M158 26l12-12" stroke="#ef7d22" stroke-width="9"/>'),
  아침활동: SQ('<rect x="10" y="10" width="180" height="180" rx="16" fill="#cdeefb"/><path d="M50 132a50 50 0 0 1 100 0z" fill="#ffd43b"/><path d="M100 64V40M52 84L36 68M148 84l16-16M32 120H20M168 120h12" stroke="#ef7d22" stroke-width="10"/><path d="M10 132h180v42a16 16 0 0 1-16 16H26a16 16 0 0 1-16-16z" fill="#8fd08a"/>'),
  등교: SQ(`${SCHOOL}<path d="M6 128h26v-20l30 30-30 30v-20H6z" fill="#1f8a4c"/>`),
  하교: SQ(`${HOUSE}<path d="M6 128h32v-20l30 30-30 30v-20H6z" fill="#ffd43b"/>`),
  도움반: SQ('<path d="M44 14h112v172H44z" fill="#c27b42"/><path d="M62 32h76v66H62z" fill="#fff"/><path d="M100 88C64 64 72 42 86 42c8 0 14 6 14 12 0-6 6-12 14-12 14 0 22 22-14 46z" fill="#e2452f"/><circle cx="138" cy="122" r="8" fill="#ffd43b"/><path d="M24 186h152" stroke-width="8"/>'),
  교실: SQ('<rect x="18" y="20" width="164" height="84" rx="6" fill="#2f6b4f"/><path d="M40 48h64M40 72h42" stroke="#fff" stroke-width="7"/><g><path d="M26 130h64v14H26zM110 130h64v14h-64z" fill="#dc9c63"/><path d="M36 144v36M80 144v36M120 144v36M164 144v36" stroke-width="8"/></g>'),
  방과후: SQ('<path d="M72 46q0-30 28-30t28 30" fill="none" stroke-width="10"/><path d="M42 84q0-42 58-42t58 42v88a12 12 0 0 1-12 12H54a12 12 0 0 1-12-12z" fill="#2f9be0"/><rect x="62" y="112" width="76" height="50" rx="10" fill="#ffd43b"/><path d="M62 130h76M100 130v12" /><path d="M76 74h48" stroke="#fff" stroke-width="9"/>'),
  돌봄교실: SQ('<circle cx="52" cy="52" r="24" fill="#c27b42"/><circle cx="148" cy="52" r="24" fill="#c27b42"/><circle cx="100" cy="100" r="74" fill="#c27b42"/><ellipse cx="100" cy="126" rx="34" ry="27" fill="#f7dcae"/><circle cx="74" cy="88" r="6" fill="#1d1b16"/><circle cx="126" cy="88" r="6" fill="#1d1b16"/><path d="M90 114h20l-10 11z" fill="#1d1b16"/><path d="M100 126q-8 14-18 6M100 126q8 14 18 6" fill="none"/>'),
  현장학습: SQ('<path d="M14 54q0-14 14-14h138q14 0 18 14l6 46v50H14z" fill="#ffd43b"/><path d="M28 58h34v36H28zM72 58h34v36H72zM116 58h44q8 0 10 8l5 28h-59z" fill="#cdeefb"/><path d="M14 116h176" stroke="#ef7d22" stroke-width="8"/><circle cx="54" cy="152" r="20" fill="#5b6472"/><circle cx="146" cy="152" r="20" fill="#5b6472"/><circle cx="54" cy="152" r="6" fill="#fff"/><circle cx="146" cy="152" r="6" fill="#fff"/>'),
  언어치료: SQ('<path d="M14 100q34-46 58-26 24-20 58 26-26 44-58 44t-58-44z" fill="#e2452f"/><path d="M30 100q42 18 84 0-14 24-42 24t-42-24z" fill="#fff"/><path d="M142 78q12 22 0 44M160 62q24 38 0 76M178 46q36 54 0 108" fill="none" stroke="#2151c4" stroke-width="9"/>'),
  안전교육: SQ('<path d="M70 72q0-20 34-20t34 20v96a14 14 0 0 1-14 14H84a14 14 0 0 1-14-14z" fill="#e2452f"/><path d="M92 52V34h24v18" fill="#5b6472"/><path d="M84 30h44" stroke-width="12"/><path d="M84 32q-46 0-46 44v36" fill="none" stroke-width="9"/><path d="M28 112h20l6 28H22z" fill="#5b6472"/><rect x="86" y="96" width="36" height="44" rx="4" fill="#fff"/><path d="M154 60l26-14M158 84h30M154 108l26 14" stroke="#2f9be0" stroke-width="8"/>'),
  도서관: SQ('<path d="M16 16h168v168H16z" fill="#c27b42"/><path d="M28 28h144v62H28zM28 104h144v68H28z" fill="#7b4a22"/><path d="M36 42h18v48H36zM76 38h16v52H76zM118 42h18v48h-18z" fill="#e2452f"/><path d="M56 36h18v54H56zM138 36h20v54h-20z" fill="#2f9be0"/><path d="M94 44h20v46H94z" fill="#ffd43b"/><path d="M36 118h20v54H36zM98 116h18v56H98z" fill="#1f8a4c"/><path d="M58 122h18v50H58zM142 120h20v52h-20z" fill="#ffd43b"/><path d="M78 114h18v58H78zM118 124h22v48h-22z" fill="#fff"/>'),
  청소: SQ('<path d="M150 14L96 104" stroke-width="18"/><path d="M150 14L96 104" stroke="#dc9c63" stroke-width="8"/><path d="M70 92l52 32-8 18-60-36z" fill="#2f9be0"/><path d="M54 106l60 36-22 44Q44 182 20 150z" fill="#ffd43b"/><path d="M46 156l22-38M70 172l20-42" stroke-width="4"/><circle cx="150" cy="168" r="8" fill="#b9b6ac"/><circle cx="174" cy="152" r="6" fill="#b9b6ac"/>'),
  컴퓨터: SQ('<rect x="20" y="24" width="160" height="108" rx="12" fill="#5b6472"/><rect x="34" y="38" width="132" height="80" rx="4" fill="#cdeefb"/><path d="M84 132h32l6 28H78z" fill="#aab4c2"/><path d="M52 168h96" stroke-width="12"/><path d="M76 60L58 78l18 18M124 60l18 18-18 18M108 56L92 100" fill="none" stroke="#2151c4" stroke-width="9"/>'),
  요리하기: SQ('<path d="M34 86h132v66q0 26-26 26H60q-26 0-26-26z" fill="#aab4c2"/><path d="M34 108H12M166 108h22" stroke-width="13"/><path d="M26 86h148q-8-28-74-28T26 86z" fill="#dfe6ee"/><circle cx="100" cy="50" r="9" fill="#e2452f"/><path d="M62 36q-10-12 0-24M138 36q-10-12 0-24" fill="none" stroke="#8d8a80" stroke-width="7"/>'),
  도덕: SQ('<path d="M100 176C10 112 26 34 66 34c20 0 34 16 34 32 0-16 14-32 34-32 40 0 56 78-34 142z" fill="#f4a7b9"/><circle cx="76" cy="86" r="6" fill="#1d1b16"/><circle cx="124" cy="86" r="6" fill="#1d1b16"/><path d="M76 108q24 24 48 0" fill="none"/>'),
  수영: SQ('<path d="M10 128q22-18 45 0t45 0 45 0 45 0v52H10z" fill="#2f9be0"/><circle cx="142" cy="78" r="25" fill="#f3c9a0"/><path d="M117 74q2-24 26-24t25 24z" fill="#e2452f"/><path d="M112 118L74 74l-38 24" fill="none" stroke-width="24"/><path d="M112 118L74 74l-38 24" fill="none" stroke="#f3c9a0" stroke-width="13"/><path d="M10 156q22-18 45 0t45 0 45 0 45 0" fill="none" stroke="#fff"/>'),
  생일잔치: SQ('<path d="M26 112h148v68H26z" fill="#fff"/><path d="M26 112q0-18 18-18h112q18 0 18 18v12q-12 18-24 0-12 18-25 0-12 18-25 0-12 18-25 0-12 18-25 0-12 14-24 0z" fill="#f4a7b9"/><path d="M62 94V62M100 94V58M138 94V62" stroke="#2f9be0" stroke-width="11"/><path d="M62 48q-9-10 0-24 9 14 0 24zM100 44q-9-10 0-24 9 14 0 24zM138 48q-9-10 0-24 9 14 0 24z" fill="#ffd43b" stroke-width="4"/>')
});
for (const [to, l] of Object.entries({ 국어: '한글 읽기 쓰기', 수학: '수학익힘 셈하기', 사회: '지도', 과학: '실험 과학실험', 영어: '알파벳', 미술: '미술실', 체육: '운동 달리기 체육관 강당', 통합: '통합교과 봄 여름 가을 겨울 바른생활 슬기로운생활 즐거운생활 바슬즐', 창체: '창의적체험활동 창체활동 자율활동 자율 동아리 동아리활동', 아침활동: '아침 아침시간 아침조회 조회', 등교: '학교 학교가기', 하교: '집 집에가기 집가기', 도움반: '특수학급 학습도움반 도움교실 학습도움실', 교실: '우리반 통합학급', 방과후: '방과후학교 방과후활동 방과후교실', 돌봄교실: '돌봄', 현장학습: '현장체험학습 체험학습 소풍 견학 버스 버스타기 버스타러가기', 언어치료: '언어 말하기', 안전교육: '소방훈련 대피훈련 재난훈련 안전', 도서관: '도서실', 청소: '청소하기 청소시간', 컴퓨터: '정보 코딩 컴퓨터실 컴퓨터하기', 요리하기: '요리 요리실습 요리활동 실과', 수영: '수영하기 생존수영 물놀이', 생일잔치: '생일 생일파티', 영상보기: '영화 영화보기', 밥먹기: '점심시간 급식시간 점심먹기 급식먹기' })) for (const w of l.split(' ')) BASE[w] ||= BASE[to];
// '도움반 국어', '체육(강당)'처럼 과목에 다른 말이 붙어도 과목 그림을 쓴다
const SUBJ = ['국어', '수학', '사회', '과학', '영어', '음악', '미술', '체육', '통합', '창체', '도덕', '실과'], ttPic = w => symOf(w) || symOf(String(w || '').replace(/\([^)]*\)/g, ' ')) || symOf(String(w || '').split(/[\s()/,·]+/).find(x => SUBJ.includes(x)) || '');

/* ---------- 오늘의 일과 ---------- */
const wday = () => (new Date().getDay() + 6) % 7, ttWd = () => S.live?.from ? S.dayTry ?? wday() : wday(); // 월요일이 0. 해 보기에서는 고른 요일로 본다
const ttDoc = k => (k === 'all' ? box.prefs.get('day') : box.students.get(k)?.day) || null, ttHas = k => !!ttDoc(k)?.rows?.length, ttKey = kid => ttHas(kid) ? kid : 'all';
const ttKids = () => rows('students').reverse().filter(s => ttHas(s.id)), ttToday = who => (who.length ? who : ['all']).some(k => ttList(ttKey(k), ttWd()).length);
const ttNew = x => x?.d === ymd(Date.now()) ? x : null;
// was: 원래 하려던 일, fresh: 오늘만 더한 일. w가 비어 있으면 오늘은 하지 않는다
function ttList(k, wd = wday()) {
  const x = ttDoc(k), t = wd === wday() ? ttNew(x?.today) : null, out = [], used = new Set(), more = at => { for (const a of t?.add || []) if (a.at === at) { used.add(a); out.push({ i: a.i, t: a.t, w: a.w, fresh: true }); } };
  more(''); for (const r of x?.rows || []) { const w = r.w[wd] || '', to = w && t?.sw && Object.hasOwn(t.sw, r.i) ? t.sw[r.i] : w; if (w) out.push({ i: r.i, t: r.t, w: to, ...(to !== w && { was: w }) }); more(r.i); }
  for (const a of t?.add || []) if (!used.has(a)) out.push({ i: a.i, t: a.t, w: a.w, fresh: true }); return out;
}
const ttReal = k => ttNew(box.prefs.get('dayNow'))?.at?.[k] || '', ttAt = k => !S.live?.from ? ttReal(k) : S.live.dayAt?.[k] ?? (S.dayTry == null ? ttReal(k) : ''); // 해 보기에서 누른 것은 저장하지 않는다
function ttSetAt(k, i) { if (S.live?.from) { (S.live.dayAt ||= {})[k] = i; return; } put('prefs', { d: ymd(Date.now()), at: { ...ttNew(box.prefs.get('dayNow'))?.at, [k]: i } }, 'dayNow'); }
const ttNow = (list, at) => { const p = list.findIndex(x => x.i === at); return list.findIndex((x, j) => j > p && x.w); }; // 다 마쳤으면 -1
const ttMoved = x => !!x.fresh || x.was != null;

/* ---------- 말 ---------- */
const ttName = (x, mid = ', ') => !x.t || norm(x.w || x.was).startsWith(norm(x.t)) ? x.w || x.was : x.t + mid + (x.w || x.was);
const ro = w => { const c = w.charCodeAt(w.length - 1) - 0xAC00, j = c >= 0 && c < 11172 ? c % 28 : 0; return w + (j && j !== 8 ? '으로' : '로'); };
const ttMove = x => x.fresh ? `${josa(ttName(x, ' '), '이', '가')} 새로 생겼어요.` : !x.w ? `${josa(ttName(x, ' '), '은', '는')} 오늘 하지 않아요.` : `${josa(ttName({ t: x.t, w: x.was }, ' '), '이', '가')} ${ro(x.w)} 바뀌었어요.`;
const ttIs = x => `${josa(ttName(x), '이에요', '예요')}.`;
// 바뀐 일정은 수업마다 처음 한 번 먼저 알려 준다
function ttSay() {
  const L = S.live, k = ttKey(L.kid), list = ttList(k, ttWd()), now = ttNow(list, ttAt(k)); if (!list.length) return '오늘은 일과표가 없어요.'; if (now < 0) return '오늘 할 일을 모두 했어요!';
  const p = list.findIndex(x => x.i === ttAt(k)), next = list.filter((x, j) => j > p && ttMoved(x)), sig = k + JSON.stringify(next), told = L.dayTold === sig; L.dayTold = sig;
  return `${!told && next.length ? `오늘은 바뀐 것이 있어요. ${next.slice(0, 3).map(ttMove).join(' ')} ` : ''}지금은 ${ttIs(list[now])}`;
}

/* ---------- 학생 화면 ---------- */
const ttTitle = () => ttWd() === wday() ? `${day(Date.now())} ${'월화수목금토일'[wday()]}요일` : `${DAYS[ttWd()]}요일 일과`;
const ttTile = () => { const k = ttKey(S.live?.kid), l = ttList(k, ttWd()), x = l[ttNow(l, ttAt(k))] || l.at(-1); return x && ttPic(x.w || x.was) || BASE.아침활동; };
// 한 화면에 몇 칸씩 보는 학생에게는 지금 할 일부터 보인다. 다른 칸은 '다른 일과 보기'로 넘긴다
function ttPages(n, now, c) { if (!c || n <= c) return [[0, n]]; const s = Math.min(now < 0 ? n : now, n - c), out = []; for (let i = s; i < n; i += c) out.push([i, Math.min(n, i + c)]); for (let i = 0; i < s; i += c) out.push([i, Math.min(s, i + c)]); return out; }
function ttView() {
  const L = S.live, k = ttKey(L.kid), list = ttList(k, ttWd()), n = list.length, at = ttAt(k), p = list.findIndex(x => x.i === at), now = ttNow(list, at), v = nowView(), home = L.ids.length > 1 ? `<button type="button" class="${now < 0 ? 'main' : 'line'}" data-s="home">다른 것 하기</button>` : '';
  if (!n) return `<p class="big">오늘은 일과표가 없어요</p><div class="acts">${home}</div>`;
  const pg = ttPages(n, now, v.cells), no = (L.page || 0) % pg.length, [a, b] = pg[no], m = b - a, most = { big: 4, huge: 3 }[v.size] || 6, c = Math.min(most, m < 5 ? m : m < 7 ? 3 : m < 9 ? 4 : m < 11 ? 5 : m < 13 ? 6 : 5);
  const card = (x, j) => {
    const did = j <= p && x.w, off = !x.w, on = j === now, sw = !did && !off && x.was, w = seen(x.w || x.was), svg = ttPic(x.w || x.was), t = [on && '지금', x.t].filter(Boolean).join(' ');
    const tag = did ? '<i class="dtag done">✓ 했어요</i>' : off ? '<i class="dtag">오늘은 안 해요</i>' : sw ? '<i class="dtag">바뀌었어요</i>' : x.fresh ? '<i class="dtag">새로 생겼어요</i>' : '';
    return `<button type="button" class="tile dcard${did ? ' did' : ''}${on ? ' now' : ''}${off ? ' off' : ''}" data-d="${j}"${on ? ' aria-current="step"' : ''}><span class="dtop">${t ? `<span class="dt">${esc(seen(t))}</span>` : ''}${tag}</span>${svg || off ? `<span class="dpic">${img(svg)}${off ? '<svg class="dx" viewBox="0 0 100 100" aria-hidden="true"><path d="M12 12l76 76M88 12L12 88" stroke="#fff" stroke-width="20" stroke-linecap="round"/><path d="M12 12l76 76M88 12L12 88" stroke="#c22f1c" stroke-width="11" stroke-linecap="round"/></svg>' : ''}</span>` : ''}<b>${off ? `<s>${esc(w)}</s>` : esc(w)}</b>${sw ? `<span class="dwas">${img(ttPic(x.was))}<s>${esc(seen(x.was))}</s></span>` : ''}</button>`;
  };
  return `${now < 0 ? '<p class="big">오늘 할 일을 모두 했어요!</p>' : ''}<div class="dgrid" style="--c:${c};--p:${Math.min(3, c)};--r:${Math.ceil(m / c)}">${list.slice(a, b).map((x, j) => card(x, a + j)).join('')}</div>
    <div class="acts">${p >= 0 ? '<button type="button" class="line" data-s="prev">이전</button>' : ''}${pg.length > 1 ? `<button type="button" class="line" data-s="more">다른 일과 보기 (${no + 1}/${pg.length})</button>` : ''}${now < 0 ? home : '<button type="button" class="main" data-s="next">다 했어요</button>'}</div>`;
}
const ttShow = () => $('show').querySelector('.dcard.now')?.scrollIntoView({ block: 'nearest' }); // 화면이 작으면 지금 할 일이 보이게 옮긴다
function ttClick({ s, d }) {
  const L = S.live, k = ttKey(L.kid), list = ttList(k, ttWd()), at = ttAt(k), p = list.findIndex(x => x.i === at), now = ttNow(list, at), paintIt = key => { paintShow(false); ttShow(); if (!scanning()) ($('show').querySelector(`.body [data-s="${key}"]`) || $('show').querySelector('.body .main'))?.focus({ preventScroll: true }); };
  if (d != null) { const x = list[d]; if (!x) return; return void tell(+d <= p && x.w ? `${ttName(x)}. 다 했어요.` : +d === now ? `지금은 ${ttIs(x)}` : ttMoved(x) ? ttMove(x) : `${ttName(x)}. 나중에 해요.`); }
  if (s === 'more') { hush(); L.page = (L.page || 0) + 1; return paintIt('more'); }
  if (s === 'next' && now >= 0) { hush(); ttSetAt(k, list[now].i); L.page = 0; const x = list[ttNow(list, list[now].i)]; paintIt('next'); return void tell(x ? `다 했어요! 이제 ${ttIs(x)}${ttMoved(x) ? ' ' + ttMove(x) : ''}` : '다 했어요! 오늘 할 일을 모두 했어요!'); }
  if (s === 'prev' && p >= 0) { hush(); ttSetAt(k, list.slice(0, p).filter(x => x.w).at(-1)?.i || ''); L.page = 0; paintIt('prev'); return void tell(ttSay()); }
}

/* ---------- 수업 화면에 넣기 ---------- */
function ttCard(c) {
  const all = ttHas('all'), kids = ttKids(), any = all || kids.length > 0, on = c.day && any, l = all ? ttList('all') : [], ch = l.filter(ttMoved).length, off = wday() > 4, pics = l.map(x => ttPic(x.w || x.was)).filter(Boolean).slice(0, 5), own = kids.filter(s => ttList(s.id).some(ttMoved)).length;
  return `<article class="card"><span class="tab">날마다</span><h3>하루 일과표</h3><div class="ths">${(pics.length ? pics : ['아침활동', '국어', '밥먹기', '체육', '하교'].map(w => BASE[w])).map(x => img(x)).join('')}</div><p class="sub">오늘 할 일을 차례대로 그림으로 보여 줍니다. 끝난 일에는 ✓ 표시가 붙고, 바뀐 일정은 미리 알려 줍니다.</p>${any ? `<p class="small">${[off ? '오늘은 쉬는 날이라 정해 둔 일과가 없습니다.' : all && `오늘 ${DAYS[wday()]}요일 일과 ${l.length}가지${ch ? `, 바뀐 것 ${ch}가지` : ''}.`, kids.length && `학생별 시간표 ${kids.length}개${own ? `, 그 가운데 ${own}개가 오늘 바뀜` : ''}.`].filter(Boolean).join(' ')}</p>` : ''}${on && !off && !ttToday(todays()) ? `<p class="warn">${todays().length ? '함께 쓰는 학생에게 오늘 일과가 없습니다.' : '반 전체 시간표가 없습니다. 함께 쓰는 학생을 고르거나 반 전체 시간표를 만들어 주세요.'}</p>` : ''}<div class="row">${any ? `<button type="button" class="chip" data-day aria-pressed="${on}">${on ? '오늘 수업에 넣음' : '오늘 수업에 넣기'}</button><button type="button" class="line" data-ttnow>오늘 바뀐 것 넣기</button>` : ''}<button type="button" class="line" data-ttweek>${any ? '시간표 고치기' : '시간표 만들기'}</button></div></article>`;
}

/* ---------- 시간표 만들기 ---------- */
const ttCut = (t, n) => String(t ?? '').trim().replace(/\s+/g, ' ').slice(0, n), ttId = () => nid('r').slice(-9), ttOkId = i => typeof i === 'string' && /^[A-Za-z0-9]{1,20}$/.test(i) && !(i in {});
function cleanTT(x) {
  const got = new Set(), one = i => { const y = ttOkId(i) && !got.has(i) ? i : ttId(); got.add(y); return y; }, o = v => v && typeof v === 'object' && !Array.isArray(v), str = v => typeof v === 'string' ? v : '';
  const out = { rows: (Array.isArray(x?.rows) ? x.rows : []).filter(o).map(r => ({ i: r.i, t: ttCut(str(r.t), 12), w: DAYS.map((_, c) => ttCut(Array.isArray(r.w) ? str(r.w[c]) : '', 20)) })).filter(r => r.w.some(Boolean)).slice(0, MAXROW).map(r => ({ ...r, i: one(r.i) })) }, t = x?.today;
  if (o(t) && /^\d{4}-\d\d-\d\d$/.test(t.d)) {
    const sw = Object.fromEntries(Object.entries(o(t.sw) ? t.sw : {}).filter(([i, w]) => typeof w === 'string' && out.rows.some(r => r.i === i)).map(([i, w]) => [i, ttCut(w, 20)])), add = (Array.isArray(t.add) ? t.add : []).filter(o).map(a => ({ i: a.i, t: ttCut(str(a.t), 12), w: ttCut(str(a.w), 20), at: str(a.at).slice(0, 20) })).filter(a => a.w).slice(0, MAXROW).map(a => ({ ...a, i: one(a.i) }));
    if (Object.keys(sw).length || add.length) out.today = { d: t.d, sw, add };
  }
  return out;
}
const veilTT = (x, s) => ({ rows: x.rows.map(r => ({ ...r, t: s(r.t), w: r.w.map(s) })), ...(x.today && { today: { ...x.today, sw: Object.fromEntries(Object.entries(x.today.sw).map(([i, w]) => [i, s(w)])), add: x.today.add.map(a => ({ ...a, t: s(a.t), w: s(a.w) })) } }) });
function ttPut(k, x) { // 줄이 하나도 없으면 시간표를 지운다
  const v = cleanTT(x); if (k === 'all') { if (v.rows.length) return put('prefs', v, 'day'); if (box.prefs.has('day')) drop('prefs', 'day'); return ready(); }
  const { day: _, ...rest } = box.students.get(k); return put('students', { ...rest, ...(v.rows.length && { day: v }) }, k);
}
// 여러 시간표의 글을 한꺼번에 살핀다. 같은 말은 한 번만 묻는다
function ttGuard(el, list, verb, ok) { const all = [...new Set(list.flatMap(x => { const l = []; veilTT(x, t => (l.push(t), t)); return l; }).filter(Boolean))]; guard(el, Object.fromEntries(all.map((t, i) => ['t' + i, t])), verb, v => { const m = new Map(all.map((t, i) => [t, v['t' + i]])); ok(list.map(x => veilTT(x, t => m.get(t) ?? t))); }); }
const ttStart = () => ['아침|아침 활동', '1교시', '2교시', '3교시', '4교시', '점심|점심', '5교시', '6교시', '하교|하교'].map((x, n) => { const [t, w = ''] = x.split('|'); return { i: 's' + n, t, w: DAYS.map(() => w) }; });
// 엑셀이나 문서에서 복사한 표를 글자만 읽는다. 합친 칸은 같은 말로 채운다
function ttTable(html, text) {
  const t = /<table/i.test(html || '') && new DOMParser().parseFromString(html, 'text/html').querySelector('table'), out = []; if (!t) return String(text || '').replace(/\r/g, '').replace(/\n+$/, '').split('\n').map(l => l.split('\t').map(x => ttCut(x, 40)));
  [...t.rows].slice(0, 40).forEach((r, y) => { let x = 0; out[y] ||= []; for (const c of [...r.cells].slice(0, 20)) { while (out[y][x] != null) x++; const w = ttCut([...c.querySelectorAll('p,div')].map(p => p.textContent).join(' ') || c.textContent, 40); for (let a = 0; a < Math.min(12, c.rowSpan || 1); a++) for (let b = 0; b < Math.min(12, c.colSpan || 1); b++) (out[y + a] ||= [])[x + b] = w; } });
  return out.map(r => Array.from(r, x => x ?? ''));
}
// 요일이 적힌 줄이 있으면 표 전체로 보고, 없으면 고른 칸부터 채운다
function ttFill(list, grid, r, c) {
  const h = grid.findIndex(l => l.filter(x => /^[월화수목금](요일)?$/.test(x)).length > 2);
  if (h >= 0) {
    const at = DAYS.map(d => grid[h].findIndex(x => x === d || x === d + '요일')), left = Math.min(...at.filter(x => x >= 0));
    return grid.slice(h + 1).map((l, n) => { const t = [...new Set(l.slice(0, left))].map(x => ttCut(x.replace(/\(?\d{1,2}\s*[:：]\s*\d{2}[\s\S]*$/, ''), 12)).filter(Boolean).join(' '); return { i: ttId(), t: /^\d$/.test(t) ? t + '교시' : t || `${n + 1}번째`, w: at.map(x => ttCut(x < 0 ? '' : l[x], 20)) }; }).filter(x => x.w.some(Boolean));
  }
  const out = list.map(x => ({ ...x, w: [...x.w] })); grid.forEach((l, y) => { const row = out[r + y] ||= { i: ttId(), t: '', w: DAYS.map(() => '') }; l.forEach((x, k) => { if (c + k < 0) row.t = ttCut(x, 12); else if (c + k < 5) row.w[c + k] = ttCut(x, 20); }); }); return out;
}
const ttWords = () => [...new Map([...SUBJ.slice(0, 10), '아침 활동', '점심', '쉬는 시간', '도움반', '교실', '하교', ...wordShots().slice(0, 12).map(([, x]) => x.w), '도덕', '실과', '도서관', '컴퓨터', '청소', '언어 치료', '방과 후', '돌봄 교실', '현장 학습', '안전 교육', '생일잔치', '수영', '요리하기', ...PLANW, ...[...box.pics.values()].sort((a, b) => b.at - a.at).map(x => x.w)].map(w => [symWord(w), w])).values()].slice(0, 60);
const ttPick = () => `<div class="ppick">${ttWords().map(w => `<button type="button" class="line" data-w="${esc(w)}">${img(ttPic(w))}<span>${esc(w)}</span></button>`).join('')}</div>`;
const ttSet = (el, h) => { if (el.ttWas !== h) { el.ttWas = h; el.innerHTML = h; } }; // 누르는 가운데 단추가 바뀌어 누름을 잃지 않게, 달라졌을 때만 다시 그린다
const ttChips = (ks, who, mark) => ks.map(([k, t]) => `<button type="button" class="chip" data-k="${esc(k)}" aria-pressed="${k === who}">${esc(t)}${mark(k) ? ` <span class="small">${mark(k)}</span>` : ''}</button>`).join('');
// 없는 그림을 그리는 일은 두 창이 함께 쓴다
function ttDraw(words, d, show) {
  const none = () => [...new Map(words().filter(w => w && !ttPic(w)).map(w => [symWord(w), { w }])).values()].slice(0, 12);
  return { none, html: () => d.ctl ? '<button type="button" class="line" data-p="stop">그만 그리기</button>' : none().length ? `<button type="button" class="line" data-p="draw">없는 그림 ${none().length}장 그리기</button>` : '', go: el => {
    if (d.ctl) return; const l = none(); guard(el, Object.fromEntries(l.map((x, i) => ['w' + i, x.w])), '이대로 그리기', async v => {
      const list = l.map((x, i) => ({ w: v['w' + i] })); d.ctl = new AbortController(); d.msg = '그림을 그리는 중입니다. 1분쯤 걸릴 수 있습니다. 창을 열어 두세요.'; show();
      try { const ok = await drawSyms(list, '', d.ctl.signal, show); d.msg = ok < list.length ? '그리지 못한 그림이 있습니다. 다시 눌러 주세요.' : '그림을 그렸습니다.'; } catch (e) { d.msg = e?.code === 'cancelled' ? '그리기를 멈췄습니다.' : WHY[e?.code] || '연결이 고르지 않습니다. 다시 눌러 주세요.'; } d.ctl = null; show();
    }); } };
}
function ttDlg(who = 'all', kept) {
  if (!ready()) return; const stored = k => cleanTT(ttDoc(k)).rows, first = k => k === 'all' && !ttHas('all') ? ttStart() : stored(k), d = kept || { who, m: {}, r: 1, c: wday() < 5 ? wday() : 0 }, flat1 = l => JSON.stringify(cleanTT({ rows: l }).rows.map(r => [r.t, r.w]));
  if (d.who !== 'all' && !box.students.has(d.who)) d.who = 'all'; Object.assign(d, { ctl: null, msg: '', back: null }); let cell = false; // cell: 칸을 골랐는지
  const kids = rows('students').reverse(), cur = () => d.m[d.who] ||= first(d.who), moved = () => Object.entries(d.m).filter(([k, l]) => (k === 'all' || box.students.has(k)) && flat1(l) !== flat1(first(k)));
  const f = openDlg(`<h2>요일별 시간표</h2><p class="sub">한 번 만들어 두면 요일에 맞추어 저절로 나옵니다. 오늘만 다른 일은 ‘오늘 바뀐 것 넣기’에 적습니다.</p>
    <div class="row" id="tWho"></div><div id="tOwn" class="box" hidden></div><div id="tAll" class="stack"><div class="row" id="tDay" role="group" aria-label="요일"></div><div id="tG"></div>
    <p class="small">엑셀이나 문서에 있는 시간표를 복사해 아무 칸에나 붙여 넣으면 한꺼번에 들어갑니다. 그 요일에 없는 시간은 비워 두세요.</p><p class="small" id="tFor"></p>${ttPick()}</div>
    <div class="warn" id="tR" role="alert" hidden></div><p class="warn" id="tE" role="alert" hidden></p><p class="sub" id="tM" role="status"></p><div class="row" id="tB"></div>`, 'wide');
  const bad = t => { $('tE').textContent = t; $('tE').hidden = !t; }, foot = () => {
    const l = cur(), t = l[d.r]; $('tFor').textContent = !t ? '' : d.c < 0 ? '그림을 넣을 칸을 골라 주세요.' : `그림을 누르면 ‘${DAYS[d.c]}요일 ${t.t || `${d.r + 1}번째 줄`}’ 칸에 들어갑니다.`; $('tM').textContent = d.msg; const own = d.who === 'all' || l.length;
    ttSet($('tB'), `<button class="main"${d.ctl ? ' disabled' : ''}>저장</button>${own ? `<button type="button" class="line" data-p="try"${d.ctl ? ' disabled' : ''}>저장하고 해 보기</button>${pen.html()}` : ''}${d.back ? '<button type="button" class="line" data-p="undo">붙여 넣기 되돌리기</button>' : ''}${d.who !== 'all' && l.length ? `<button type="button" class="line" data-p="none">${esc(box.students.get(d.who).alias)} 시간표 지우기</button>` : ''}${CLOSE}`);
    for (const x of f.querySelectorAll('.ttg td')) x.classList.toggle('sel', +x.dataset.c === d.c && +x.parentNode.dataset.r === d.r);
  };
  const pics = () => { for (const x of f.querySelectorAll('.ttg td input')) x.previousElementSibling.innerHTML = img(ttPic(x.value)); };
  const show = () => {
    if (!f.isConnected) return; const l = cur(), who1 = d.who !== 'all' && box.students.get(d.who).alias;
    $('tWho').innerHTML = kids.length ? ttChips([['all', '반 전체'], ...kids.map(s => [s.id, s.alias])], d.who, k => (k === 'all' ? ttHas(k) || moved().some(x => x[0] === k) : (d.m[k] || stored(k)).length) ? '시간표 있음' : '') : '';
    $('tOwn').hidden = !who1 || l.length > 0; $('tAll').hidden = !$('tOwn').hidden; $('tOwn').innerHTML = `<p>${esc(who1)}에게는 지금 반 전체 시간표가 나옵니다. 통합학급에 다녀오는 시간처럼 하루가 다르면 따로 만들어 주세요.</p><div class="row"><button type="button" class="line" data-p="own">따로 만들기</button></div>`;
    $('tDay').innerHTML = DAYS.map((t, c) => `<button type="button" class="chip" data-day="${c}" aria-pressed="${c === Math.max(0, d.c)}">${t}</button>`).join('');
    const hid = c => c === Math.max(0, d.c) ? '' : ' class="off"';
    $('tG').innerHTML = `<table class="ttg"><thead><tr><th scope="col">때</th>${DAYS.map((t, c) => `<th scope="col" data-c="${c}"${hid(c)}>${t}${c === wday() ? ' <span class="small">오늘</span>' : ''}</th>`).join('')}<td></td></tr></thead><tbody>${l.map((r, y) => `<tr data-r="${y}"><th scope="row"><input data-c="-1" maxlength="12" autocomplete="off" aria-label="${y + 1}번째 줄, 때" value="${esc(r.t)}"></th>${r.w.map((w, c) => `<td data-c="${c}"${hid(c)}><span class="tp">${img(ttPic(w))}</span><input data-c="${c}" maxlength="20" autocomplete="off" aria-label="${DAYS[c]}요일 ${esc(r.t || `${y + 1}번째 줄`)}" value="${esc(w)}"></td>`).join('')}<td class="tx"><button type="button" class="line" data-add="${y}" aria-label="${esc(r.t || `${y + 1}번째 줄`)} 아래에 줄 더하기"${l.length >= MAXROW ? ' disabled' : ''}><span aria-hidden="true">+</span></button><button type="button" class="line" data-del="${y}" aria-label="${esc(r.t || `${y + 1}번째 줄`)} 줄 빼기"${l.length < 2 ? ' disabled' : ''}><span aria-hidden="true">−</span></button></td></tr>`).join('')}</tbody></table>`; foot();
  };
  const pen = ttDraw(() => cur().flatMap(r => r.w).map(w => ttCut(w, 20)), d, () => { if (f.isConnected) { pics(); foot(); } }), at = (r, c) => f.querySelector(`.ttg tr[data-r="${r}"] input[data-c="${c}"]`);
  const save = after => {
    const list = moved(); ttGuard($('tR'), list.map(([, l]) => cleanTT({ rows: l })), '이대로 저장', v => {
      const had = ttHas('all') || ttKids().length > 0; for (const [n, [k]] of list.entries()) if (!ttPut(k, { ...v[n], today: ttNew(ttDoc(k)?.today) })) return;
      const any = ttHas('all') || ttKids().length > 0; if (!had && any) setCls({ day: true }); d.m = {}; after(!had && any);
    });
  };
  f.addEventListener('focusin', e => { const c = e.target.closest('.ttg') && e.target.dataset.c; if (c == null) return; d.c = +c; d.r = +e.target.closest('tr').dataset.r; cell = true; foot(); });
  f.oninput = e => { const x = e.target, c = x.dataset.c; if (c == null) return; const r = cur()[+x.closest('tr').dataset.r]; if (+c < 0) r.t = x.value; else { r.w[c] = x.value; x.previousElementSibling.innerHTML = img(ttPic(x.value)); } bad(''); if (!d.ctl) d.msg = ''; d.back = null; foot(); };
  // Enter를 누르면 아래 칸으로 간다
  f.onkeydown = e => { if (e.key !== 'Enter' || e.isComposing || e.target.dataset?.c == null || e.target.tagName !== 'INPUT') return; e.preventDefault(); (at(d.r + 1, d.c) || at(0, Math.min(4, d.c + 1)))?.focus(); };
  f.onpaste = e => {
    if (e.target.dataset?.c == null || d.ctl) return; const g = ttTable(e.clipboardData.getData('text/html'), e.clipboardData.getData('text/plain')).filter(l => l.some(Boolean)); if (g.length < 2 && (g[0]?.length || 0) < 2) return; e.preventDefault();
    const l = ttFill(cur(), g, d.r, d.c); if (!l.length) return bad('붙여 넣은 표에서 시간표를 찾지 못했습니다.'); d.back = { who: d.who, l: cur() }; d.m[d.who] = l.slice(0, MAXROW); d.r = 0; d.c = Math.max(0, d.c); d.msg = l.length > MAXROW ? `표를 넣었습니다. ${MAXROW}줄까지만 들어갔습니다.` : '표를 넣었습니다. 맞게 들어갔는지 살펴봐 주세요.'; bad(''); show(); at(0, d.c)?.focus();
  };
  f.onclick = e => {
    const b = e.target.closest('button'); if (!b) return; const { k, w, p, day: dd, add, del } = b.dataset, l = cur();
    if (k) { d.who = k; d.r = 1; d.back = null; bad(''); show(); return $('tWho').querySelector('[aria-pressed=true]').focus(); }
    if (dd) { d.c = +dd; show(); return $('tDay').querySelector('[aria-pressed=true]').focus(); }
    if (add != null) { l.splice(+add + 1, 0, { i: ttId(), t: '', w: DAYS.map(() => '') }); d.r = +add + 1; d.back = null; show(); return at(d.r, -1)?.focus(); }
    if (del != null) { l.splice(+del, 1); d.r = Math.min(d.r, l.length - 1); d.back = null; show(); return at(Math.min(+del, l.length - 1), Math.max(0, d.c))?.focus(); }
    if (w) { if (!l[d.r]) return; if (d.c < 0) d.c = 0; l[d.r].w[d.c] = w; const x = at(d.r, d.c); x.value = w; x.previousElementSibling.innerHTML = img(ttPic(w)); bad(''); d.back = null; if (d.r < l.length - 1) d.r++; return foot(); }
    if (p === 'own') { d.m[d.who] = (ttHas('all') || d.m.all ? d.m.all || stored('all') : ttStart()).map(r => ({ ...r, w: [...r.w] })); show(); return at(0, Math.max(0, d.c))?.focus(); } if (p === 'none') { d.m[d.who] = []; show(); return $('tOwn').querySelector('button').focus(); }
    if (p === 'undo') { d.m[d.back.who] = d.back.l; d.who = d.back.who; d.back = null; d.msg = ''; return show(); } if (p === 'draw') return pen.go($('tR')); if (p === 'stop') return d.ctl?.abort();
    if (p === 'try') { const k1 = d.who, c = Math.max(0, d.c); if (!cur().some(r => r.w[c].trim())) return bad(`${DAYS[c]}요일에 할 일을 적어 주세요.`); if (!moved().length && !ttHas(k1)) return bad('시간마다 할 일을 적어 주세요.'); return save(() => { closeDlg(); S.dayTry = c; openShow(['day'], k1 === 'all' ? [] : [k1], true); }); }
  };
  f.onsubmit = e => { e.preventDefault(); if (d.ctl) return; if (!moved().length) { if (ttHas('all') || ttKids().length) return closeDlg(); bad('시간마다 할 일을 적어 주세요.'); return at(d.r, Math.max(0, d.c))?.focus(); } save(put1 => { closeDlg(); toast(put1 ? '시간표를 저장하고 오늘 수업에 넣었습니다.' : '시간표를 저장했습니다.'); }); };
  dlg.addEventListener('close', () => d.ctl?.abort(), { once: true }); keepText(f, () => ttDlg(d.who, d), () => moved().length > 0); show(); if (!cell && innerWidth > 640) at(1, d.c)?.focus();
}

/* ---------- 오늘 바뀐 것 ---------- */
function ttNowDlg(who, kept) {
  if (!ready()) return; const ks = [...(ttHas('all') ? [['all', '반 전체']] : []), ...ttKids().map(s => [s.id, s.alias])]; if (!ks.length) return ttDlg();
  const first = k => { const l = ttList(k); return { l: l.map(x => ({ ...x })), now: l[ttNow(l, ttAt(k))]?.i || '' }; }, d = kept || { who: ks.some(x => x[0] === who) ? who : ks[0][0], m: {}, sel: 0 }, cur = () => d.m[d.who] ||= first(d.who), sig = x => JSON.stringify([x.l.map(y => [y.i, y.t, ttCut(y.w, 20)]), x.now]), moved = () => Object.entries(d.m).filter(([k, x]) => ttHas(k) && sig(x) !== sig(first(k)));
  if (!ks.some(x => x[0] === d.who)) d.who = ks[0][0]; Object.assign(d, { ctl: null, msg: '' });
  const f = openDlg(`<h2>오늘 바뀐 것</h2><p class="sub">${day(Date.now())} ${'월화수목금토일'[wday()]}요일에만 쓰고, 내일은 원래 시간표로 돌아갑니다. 바뀐 일은 학생 화면에 원래 할 일과 나란히 보입니다.</p><div class="row" id="nWho"></div><div id="nL"></div>
    <label class="f" for="nAt">지금 할 차례<select id="nAt"></select></label><p class="small" id="nFor"></p>${ttPick()}<div class="warn" id="nR" role="alert" hidden></div><p class="warn" id="nE" role="alert" hidden></p><p class="sub" id="nM" role="status"></p><div class="row" id="nB"></div>`, 'wide');
  const lab = (x, n) => x.t || `${n + 1}번째`, bad = t => { $('nE').textContent = t; $('nE').hidden = !t; };
  const foot = () => {
    const x = cur(), y = x.l[d.sel], on = x.l.filter(z => z.w.trim()); if (x.now && !on.some(z => z.i === x.now)) { const j = x.l.findIndex(z => z.i === x.now); x.now = x.l.find((z, n) => n > j && z.w.trim())?.i || ''; }
    ttSet($('nAt'), [...on.map(z => [z.i, ttName({ t: z.t, w: z.w.trim() })]), ['', '모두 마침']].map(([i, t]) => `<option value="${esc(i)}">${esc(t)}</option>`).join('')); $('nAt').value = x.now; $('nFor').textContent = y ? `그림을 누르면 ‘${lab(y, d.sel)}’ 칸에 들어갑니다.` : '줄을 더하면 그림을 넣을 수 있습니다.'; $('nM').textContent = d.msg;
    const others = d.who === 'all' && ks.length > 1 ? `<p class="small">시간표를 따로 쓰는 학생 ${ks.length - 1}명은 위에서 골라 따로 바꾸어 주세요.</p>` : ''; ttSet($('nB'), `${others}<button class="main"${d.ctl ? ' disabled' : ''}>저장</button><button type="button" class="line" data-p="try"${d.ctl ? ' disabled' : ''}>저장하고 해 보기</button>${pen.html()}<button type="button" class="line" data-p="cards">그림 카드 인쇄</button>${CLOSE}`);
    for (const r of f.querySelectorAll('.nrow1')) r.classList.toggle('sel', +r.dataset.r === d.sel);
  };
  const memo = x => !x.fresh && x.was != null && x.w.trim() !== x.was ? `원래: ${x.was}` : x.fresh ? '오늘만 더한 일' : '', keys = (x, n) => `${x.fresh ? `<button type="button" class="line" data-out="${n}" aria-label="${esc(lab(x, n))} 줄 빼기">빼기</button>` : memo(x) ? `<button type="button" class="line" data-was="${n}" aria-label="${esc(lab(x, n))} 원래대로">원래대로</button>` : `<button type="button" class="line" data-off="${n}" aria-label="${esc(lab(x, n))} 오늘은 안 함">안 함</button>`}<button type="button" class="line" data-add="${n}" aria-label="${esc(lab(x, n))} 아래에 줄 더하기"><span aria-hidden="true">+</span></button>`;
  const rowHtml = (x, n) => `<div class="nrow1" data-r="${n}">${x.fresh ? `<input class="nt" data-t maxlength="12" autocomplete="off" aria-label="${n + 1}번째 줄, 때" value="${esc(x.t)}" placeholder="때">` : `<b class="nt">${esc(lab(x, n))}</b>`}<span class="tp"></span><span class="nw"><input data-n maxlength="20" autocomplete="off" aria-label="${esc(lab(x, n))}에 할 일" value="${esc(x.w)}" placeholder="${x.fresh ? '새로 할 일' : '오늘은 안 함'}"><span class="small"></span></span><span class="nb"></span></div>`;
  const dress = n => { const r = f.querySelector(`.nrow1[data-r="${n}"]`), x = cur().l[n]; r.classList.toggle('gone', !x.fresh && !x.w.trim()); ttSet(r.querySelector('.tp'), img(ttPic(x.w || x.was))); ttSet(r.querySelector('.nw .small'), esc(memo(x))); ttSet(r.querySelector('.nb'), keys(x, n)); };
  const show = () => {
    if (!f.isConnected) return; const x = cur(); d.sel = Math.min(d.sel, Math.max(0, x.l.length - 1)); $('nWho').innerHTML = ks.length > 1 ? ttChips(ks, d.who, k => (d.m[k]?.l || ttList(k)).some(y => y.fresh || y.was != null && y.w !== y.was) ? '바뀐 것 있음' : '') : ''; $('nL').innerHTML = x.l.map(rowHtml).join('') || `<p class="sub">오늘은 정해 둔 일과가 없습니다.</p><button type="button" class="line" data-add="-1">할 일 더하기</button>`; x.l.forEach((_, n) => dress(n)); foot();
  };
  const box1 = n => f.querySelector(`.nrow1[data-r="${n}"] [data-n]`), redo = n => { box1(n).value = cur().l[n].w; dress(n); foot(); };
  const setW = (y, w) => { if (!y.fresh) { y.was ??= y.w; } y.w = w; }, pen = ttDraw(() => cur().l.map(x => ttCut(x.w, 20)), d, () => { if (f.isConnected) show(); });
  const save = after => {
    for (const [k, x] of moved()) { const n = x.l.findIndex(y => y.fresh && !y.w.trim()); if (n >= 0) { d.who = k; d.sel = n; show(); bad('더한 줄에 할 일을 적거나 줄을 빼 주세요.'); return box1(n).focus(); } }
    const list = moved(), docs = list.map(([k, x]) => { const sw = {}, add = []; let at = ''; for (const y of x.l) { if (y.fresh) add.push({ i: y.i, t: y.t, w: y.w, at }); else { at = y.i; if (y.was != null && y.w.trim() !== y.was) sw[y.i] = y.w; } } return cleanTT({ rows: ttDoc(k).rows, today: { d: ymd(Date.now()), sw, add } }); });
    ttGuard($('nR'), docs, '이대로 저장', v => {
      for (const [n, [k, x]] of list.entries()) { if (!ttPut(k, v[n])) return; const l = ttList(k), j = l.findIndex(y => y.i === x.now), prev = (x.now ? l.slice(0, Math.max(0, j)) : l).filter(y => y.w).at(-1)?.i || ''; if (prev !== ttAt(k)) ttSetAt(k, prev); } d.m = {}; after();
    });
  };
  f.addEventListener('focusin', e => { const r = e.target.closest('.nrow1'); if (r && e.target.tagName === 'INPUT') { d.sel = +r.dataset.r; foot(); } });
  f.oninput = e => { const x = e.target, r = x.closest('.nrow1'), c = cur(); if (x.id === 'nAt') { c.now = x.value; return; } if (!r) return; const y = c.l[+r.dataset.r]; if ('t' in x.dataset) y.t = x.value; else setW(y, x.value); bad(''); if (!d.ctl) d.msg = ''; dress(+r.dataset.r); foot(); };
  f.onkeydown = e => { if (e.key !== 'Enter' || e.isComposing || e.target.tagName !== 'INPUT') return; e.preventDefault(); (box1(+e.target.closest('.nrow1').dataset.r + 1) || f.querySelector('button.main')).focus(); };
  f.onclick = e => {
    const b = e.target.closest('button'); if (!b) return; const { k, w, p, off, was, add, out } = b.dataset, x = cur(), to = (n, s) => f.querySelector(`.nrow1[data-r="${n}"] ${s}`)?.focus();
    if (k) { d.who = k; d.sel = 0; bad(''); show(); return $('nWho').querySelector('[aria-pressed=true]').focus(); }
    if (off != null) { setW(x.l[off], ''); d.sel = +off; redo(+off); return to(off, '[data-was]'); } if (was != null) { x.l[was].w = x.l[was].was; delete x.l[was].was; d.sel = +was; redo(+was); return to(was, '[data-off]'); }
    if (add != null) { if (x.l.length >= MAXROW + 4) return bad('더 넣을 수 없습니다.'); x.l.splice(+add + 1, 0, { i: ttId(), t: '', w: '', fresh: true }); d.sel = +add + 1; show(); return box1(d.sel).focus(); } if (out != null) { x.l.splice(+out, 1); show(); return (box1(Math.max(0, +out - 1)) || f.querySelector('[data-add]')).focus(); }
    if (w && x.l[d.sel]) { setW(x.l[d.sel], w); if (x.l[d.sel].was === w) delete x.l[d.sel].was; bad(''); return redo(d.sel); }
    if (p === 'draw') return pen.go($('nR')); if (p === 'stop') return d.ctl?.abort();
    if (p === 'cards') { const l = x.l.filter(y => y.w.trim()); return void printPage('오늘 일과 그림 카드', `<div class="pb cut">${l.map(y => `<div>${img(ttPic(y.w))}<b>${esc(onPaper(ttName({ t: y.t, w: y.w.trim() }, ' ')))}</b></div>`).join('')}</div>`); }
    if (p === 'try') { const k1 = d.who; return save(() => { if (!ttList(k1).length) return bad('오늘 할 일을 하나 이상 적어 주세요.'); closeDlg(); S.dayTry = null; openShow(['day'], k1 === 'all' ? [] : [k1], true); }); }
  };
  f.onsubmit = e => { e.preventDefault(); if (d.ctl) return; if (!moved().length) return closeDlg(); save(() => { closeDlg(); toast('오늘 일과를 저장했습니다.'); }); };
  dlg.addEventListener('close', () => d.ctl?.abort(), { once: true }); keepText(f, () => ttNowDlg(d.who, d), () => moved().length > 0); show();
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && mode !== 'load') paintClass(); }); // 켜 둔 채 날이 바뀌어도 오늘 일과로
