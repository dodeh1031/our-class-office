// 학생 지원 한 장. 하루 맡는 선생님이나 함께 가르치는 선생님께 건넬 종이를 학생마다 한 장으로 만든다. Claude를 부르지 않는다
// 선생님이 적는 칸은 학생 카드 문서에 sup: { must, sign, calm, no, more, up }으로 두고, 나머지는 학생 카드, 목표, 수업 기록, 시간표에서 가져온다. sup은 Claude에게 보내지 않는다
// 무엇을 넣을지는 받는 사람마다 이 기기에 적어 둔다: { to: 'day' | 'team', on: { day: [칸], team: [칸] } }
const SUF = {
  must: ['꼭 지켜 주세요', 300, '예: 계단에서는 손을 잡고 함께 가 주세요.', ['화장실에 함께 가기', '계단에서 손 잡기', '교실 밖으로 나가는지 살피기', '먹을 것은 먼저 확인하기']],
  sign: ['힘들 때 보이는 모습', 300, '예: 귀를 막거나 자리를 떠나요.', ['귀를 막아요', '자리를 떠나요', '몸을 흔들어요', '목소리가 커져요', '말이 없어져요']],
  calm: ['그럴 때 이렇게 해 주세요', 300, '예: 말을 줄이고 조용한 자리로 함께 가 주세요.', ['말을 줄이고 기다리기', '조용한 자리로 함께 가기', '그림을 보여 주며 묻기', '할 일을 하나만 남기기']],
  no: ['이것은 피해 주세요', 300, '예: 뒤에서 갑자기 부르지 말아 주세요.', ['갑자기 손대기', '큰 소리로 부르기', '여러 말을 한꺼번에 하기', '일과를 알리지 않고 바꾸기']],
  more: ['더 알려 드릴 것', 500, '예: 모래시계를 보여 주면 차례를 잘 기다려요.', []]
};
const SUTO = { day: '하루 맡는 선생님', team: '함께 가르치는 선생님' }, SUBOX = { day: ['건강, 약, 먹는 것', '연락할 곳', '오늘 집에 가는 방법'], team: ['건강, 약, 먹는 것', '연락할 곳', '함께 정할 것'] };
const SUSEC = { face: '얼굴 사진', like: '좋아하고 잘하는 것', talk: '이해하고 표현하는 방식', help: '도움이 되는 것', hard: '힘들 때', day: '하루 일과', goals: '지금 목표', logs: '수업 기록', words: '의사소통판 낱말', screen: '수업 화면 설정', hand: '손으로 적는 칸' };
const SUDEF = { day: ['like', 'talk', 'help', 'hard', 'day', 'hand'], team: ['like', 'talk', 'help', 'hard', 'goals', 'logs', 'words', 'screen'] };
const suLines = t => String(t || '').split('\n').map(x => x.trim()).filter(Boolean);
// 저장된 것 가운데 아는 것만 쓴다. 적은 것이 없으면 null
function cleanSup(d) {
  if (!d || typeof d !== 'object') return null; const o = {}; for (const [k, [, max]] of Object.entries(SUF)) { const t = typeof d[k] === 'string' ? suLines(d[k]).join('\n').slice(0, max) : ''; if (t) o[k] = t; }
  return Object.keys(o).length ? { ...o, ...(Number.isFinite(d.up) && { up: d.up }) } : null;
}
const supOf = kid => cleanSup(box.students.get(kid)?.sup);
function setSup(kid, x) { const c = box.students.get(kid); if (!c) return false; const { sup: _, ...rest } = c, s = cleanSup(x); return put('students', { ...rest, ...(s && { sup: { ...s, up: Date.now() } }) }, kid); }
const suSet = () => { const s = local.get('sup', {}) || {}, to = Object.hasOwn(SUTO, s.to || '') ? s.to : 'day'; return { to, on: Object.fromEntries(Object.keys(SUTO).map(t => [t, Array.isArray(s.on?.[t]) ? s.on[t].filter(k => Object.hasOwn(SUSEC, k)) : SUDEF[t]])) }; };
const suHas = k => { const s = suSet(); return s.on[s.to].includes(k); }, suWd = () => S.suWd ?? (wday() < 5 ? wday() : 0);
const suName = kid => S.byName && reg[kid]?.n || kidName(kid); // 종이의 큰 제목에는 등록한 이름을 그대로 쓴다

/* ---------- 기록에서 세기 ---------- */
// 최근 넉 달의 기록 스무 개까지. 활동마다 가장 나중 모습만 쓴다
function suLogs(kid) {
  const l = logsOf(kid).filter(x => named(HOW, x.how) && x.at > Date.now() - 120 * 864e5).slice(0, 20), seen1 = new Set(), by = { self: [], help: [], hard: [] };
  for (const x of l) { const k = norm(x.topic); if (seen1.has(k)) continue; seen1.add(k); if (by[x.how].length < 4) by[x.how].push(x.topic); }
  const n = {}; for (const x of l) if (x.how === 'help') for (const h of new Set(x.help || [])) if (named(HELP, h)) n[h] = (n[h] || 0) + 1;
  return { l, by, helps: Object.entries(n).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([h, c]) => `${HELP[h]} ${c}번`) };
}
const suCalm = kid => { const c = calmOwn(kid) || cleanCalm(cls().rest); return c && !c.off && c.how.length ? c : null; };

/* ---------- 종이에 들어가는 것 ---------- */
// 종이와 복사하는 글이 함께 쓴다: [칸, 제목, 종이 모양, 글]. 내용이 없는 칸은 넣지 않는다
function suParts(kid, sup) {
  const c = box.students.get(kid) || {}, s = cleanSup(sup) || {}, out = [], g = suLogs(kid), wd = suWd(), T = t => esc(onPaper(t)), ul = t => `<ul>${suLines(t).map(x => `<li>${T(x)}</li>`).join('')}</ul>`, tags = l => `<div class="utag">${l.map(w => `<span>${img(symOf(w))}${T(w)}</span>`).join('')}</div>`;
  const add = (k, h, html, text) => { if (html) out.push([k, h, html, text]); }, two = l => { const has = l.filter(x => x[1]); return has.length ? `<div class="u2" style="--n:${has.length}">${has.map(([h, t]) => `<section><h3>${h}</h3><p>${T(t)}</p></section>`).join('')}</div>` : ''; }, flat1 = l => l.filter(x => x[1]).map(([h, t]) => `[${h}]\n${onPaper(t)}`).join('\n\n');
  add('must', SUF.must[0], s.must && ul(s.must), s.must);
  for (const [k, l] of [['like', [['좋아하는 것', c.like], ['잘하는 것', c.good]]], ['talk', [['이해하는 방식', c.get], ['표현하는 방식', c.say]]]]) add(k, '', two(l), flat1(l));
  add('help', '도움이 되는 것', [c.help && `<p>${T(c.help)}</p>`, g.helps.length && `<p class="unote">수업 기록에서 도움이 된 방법: ${esc(g.helps.join(', '))}</p>`].filter(Boolean).join(''), [c.help, g.helps.length && `수업 기록에서 도움이 된 방법: ${g.helps.join(', ')}`].filter(Boolean).join('\n'));
  const hard = ['sign', 'calm', 'no'].filter(k => s[k]), r = suCalm(kid);
  add('hard', '', (hard.length ? `<div class="u3" style="--n:${hard.length}">${hard.map(k => `<section><h3>${SUF[k][0]}</h3>${ul(s[k])}</section>`).join('')}</div>` : '') + (r ? `<section class="urest"><h3>쉴 때 고르는 것 (${r.min}분쯤)</h3>${tags(r.how)}</section>` : ''),
    [...hard.map(k => `[${SUF[k][0]}]\n${onPaper(s[k])}`), r && `[쉴 때 고르는 것 (${r.min}분쯤)]\n${onPaper(r.how.join(', '))}`].filter(Boolean).join('\n\n'));
  const tt = ttList(ttKey(kid), wd).filter(x => x.w); add('day', `${DAYS[wd]}요일 일과`, tt.length && `<div class="uday">${tt.map(x => `<div>${img(ttPic(x.w))}<p>${x.t && ttName(x) !== x.w ? `<span>${T(x.t)}</span>` : ''}<b>${T(x.w)}</b></p></div>`).join('')}</div>`, tt.map(x => onPaper(ttName(x, ': '))).join('\n'));
  const goals = goalsNow(kid).map(x => [x.t, howMany(logsFor(kid, x.id))]); add('goals', '지금 목표', goals.length && `<ul>${goals.map(([t, n]) => `<li>${T(t)}${n ? ` <span class="unote">${n}</span>` : ''}</li>`).join('')}</ul>`, goals.map(([t, n]) => `- ${onPaper(t)}${n ? ` (${n})` : ''}`).join('\n'));
  const did = Object.entries(g.by).filter(x => x[1].length); add('logs', `최근 수업 기록 ${g.l.length}개에서`, did.length && `<div class="ulog">${did.map(([h, l]) => `<p>${mark(h)}<b>${HOW[h]}</b><span>${l.map(T).join(', ')}</span></p>`).join('')}</div><p class="unote">${day(g.l.at(-1).at)}부터 ${day(g.l[0].at)}까지, 활동마다 가장 나중 모습입니다.</p>`, did.map(([h, l]) => `${HOW[h]}: ${l.map(onPaper).join(', ')}`).join('\n'));
  const w = wdSum(wdOf(kid).map(x => x.say))?.w.slice(0, 8).map(x => x.w) || []; add('words', '의사소통판에서 자주 누른 낱말', w.length && tags(w), w.map(onPaper).join(', '));
  const v = viewLine(kid); add('screen', '수업 화면은 이렇게 맞춰 두었습니다', v && `<p>${esc(v)}</p>`, v);
  add('more', SUF.more[0], s.more && ul(s.more), s.more && onPaper(s.more)); return out;
}
const suShown = (kid, sup) => suParts(kid, sup).filter(([k]) => k === 'must' || k === 'more' || suHas(k));
function suPaper(kid, sup = supOf(kid)) {
  const l = suShown(kid, sup), to = suSet().to, face = suHas('face') && facePhoto(kid);
  return `<article class="su"><header class="utop"><div><h2>${esc(suName(kid))} 지원 한 장</h2><p>${SUTO[to]}께 드립니다. ${new Date().toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric' })}에 만들었습니다.</p></div>${face ? img(face, '학생 얼굴 사진') : ''}</header>
    ${l.map(([k, h, x]) => h ? `<section class="u-${k}"><h3>${h}</h3>${x}</section>` : x).join('')}${l.length ? '' : '<p>아직 적은 내용이 없습니다.</p>'}
    ${suHas('hand') ? `<section class="uhand"><h3>손으로 적는 칸</h3>${SUBOX[to].map(t => `<p><b>${t}</b><i></i></p>`).join('')}</section>` : ''}<p class="ufoot">학생의 개인정보가 들어 있는 종이입니다. 다 쓴 뒤에는 돌려주시거나 파쇄해 주세요.</p></article>`;
}
const suText = (kid, sup) => [`${suName(kid)} 지원 한 장 (${ymd(Date.now())})`, ...suShown(kid, sup).map(([, h, , t]) => h ? `[${h}]\n${onPaper(t)}` : t)].join('\n\n');
const SUCSS = `.su{color:#1d1b16;background:#fff;font:12.5pt/1.55 "Gothic A1","Malgun Gothic","Apple SD Gothic Neo",sans-serif;word-break:keep-all;overflow-wrap:anywhere;display:flex;flex-direction:column;gap:4.6mm;min-height:264mm}.su *{box-sizing:border-box;min-width:0}.su+.su{break-before:page}.su :is(h2,h3){font-family:inherit;font-weight:800;margin:0;line-height:1.25;break-after:avoid}.su h2{font-size:23pt}.su h3{font-size:12.8pt;margin-bottom:.8mm}.su p{margin:0}.su ul{margin:0;padding:0 0 0 5mm}.su section{break-inside:avoid}.su .unote{color:#444;font-size:.86em}.su .utop{display:flex;align-items:center;gap:5mm;border-bottom:2.2pt solid #1d1b16;padding-bottom:3mm}.su .utop>div{flex:1}.su .utop p{color:#444;font-size:11pt}.su .utop img{width:26mm;height:26mm;object-fit:cover;border:1pt solid #1d1b16;border-radius:3mm}.su .u-must{border:2.2pt solid #1d1b16;border-radius:3mm;padding:3mm 4mm;font-weight:700}.su .u-must ul:has(li:nth-child(3)){columns:2;column-gap:8mm}.su li{break-inside:avoid}.su .u2{display:grid;grid-template-columns:repeat(var(--n),minmax(0,1fr));gap:4mm 8mm}.su .u3{display:grid;grid-template-columns:repeat(var(--n),minmax(0,1fr));gap:3mm}.su .u3 section{border:1.2pt solid #1d1b16;border-radius:3mm;padding:2.4mm 3mm}.su .u3 ul{padding-left:4mm}.su .utag{display:flex;flex-wrap:wrap;gap:2mm}.su .utag span{display:flex;align-items:center;gap:1.5mm;min-height:9mm;border:1pt solid #777;border-radius:2.5mm;padding:.6mm 3mm .6mm 1.6mm;font-weight:600}.su .utag img{width:8mm;height:8mm;object-fit:contain}.su .uday{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:2mm}.su .uday>div{display:flex;align-items:center;gap:2mm;border:1pt solid #777;border-radius:2.5mm;padding:1mm 2mm;min-height:12mm;line-height:1.25}.su .uday img{width:9mm;height:9mm;object-fit:contain;flex:none}.su .uday span{display:block;font-size:.82em;color:#444}.su .ulog{display:grid;gap:1mm}.su .ulog p{display:grid;grid-template-columns:5mm 31mm minmax(0,1fr);gap:1.5mm;align-items:start}.su .ulog .mk{width:4.4mm;height:4.4mm;margin-top:.9mm}.su .uhand{border:1.2pt dashed #555;border-radius:3mm;padding:3mm 4mm;flex:1 0 34mm;max-height:62mm;display:flex;flex-direction:column}.su .uhand p{display:flex;gap:3mm;align-items:flex-end;flex:1}.su .uhand b{font-size:.88em}.su .uhand i{flex:1;border-bottom:.8pt solid #777}.su .ufoot{margin-top:auto;font-size:9.5pt;color:#444}.su.s1{font-size:11.2pt;line-height:1.48;gap:3.4mm}.s1 h2{font-size:19pt}.s1 h3{font-size:11.6pt;margin-bottom:.6mm}.s1 .utop{padding-bottom:2mm}.s1 .utop img{width:21mm;height:21mm}.s1 .u-must{padding:2mm 3.4mm}.s1 .u3 section{padding:1.8mm 2.6mm}.s1 .uday>div{min-height:10mm;padding:.6mm 1.6mm}.s1 .uday img{width:7.6mm;height:7.6mm}.s1 .utag span{min-height:7.6mm;padding-block:.3mm}.s1 .utag img{width:6.6mm;height:6.6mm}.s1 .uhand{padding:2mm 3.4mm;flex-basis:27mm}.su.s2{font-size:10pt;line-height:1.4;gap:2.5mm}.s2 h2{font-size:16pt}.s2 h3{font-size:10.4pt;margin-bottom:.3mm}.s2 .utop{padding-bottom:1.4mm}.s2 .utop p{font-size:9.5pt}.s2 .utop img{width:18mm;height:18mm}.s2 .u-must{padding:1.5mm 3mm}.s2 .u2{gap:2mm 6mm}.s2 .u3{gap:2mm}.s2 .u3 section{padding:1.3mm 2.2mm}.s2 .uday{grid-template-columns:repeat(5,minmax(0,1fr));gap:1.4mm}.s2 .uday>div{min-height:8mm;padding:.4mm 1.4mm;gap:1.4mm}.s2 .uday img{width:6.4mm;height:6.4mm}.s2 .utag{gap:1.4mm}.s2 .utag span{min-height:6.4mm;padding:.2mm 2.2mm .2mm 1.2mm}.s2 .utag img{width:5.6mm;height:5.6mm}.s2 .uhand{padding:1.5mm 3mm;flex-basis:23mm}.s2 .ufoot{font-size:8.5pt}`;
document.head.insertAdjacentHTML('beforeend', `<style>${SUCSS}</style>`);
// 종이 한 장(A4)에 담기지 않으면 글씨와 그림을 두 번까지 줄인다. 그래도 넘치면 false. 인쇄할 때 글꼴이 달라질 수 있어 1cm쯤 남긴다
function suFit(x) { const h = x.style.minHeight; x.style.minHeight = 0; let ok = false; for (const c of ['', 's1', 's2']) { x.classList.remove('s1', 's2'); if (c) x.classList.add(c); if ((ok = x.offsetHeight <= 1085)) break; } x.style.minHeight = h; return ok; }
function suLay(kids) { // 화면 밖에서 크기를 맞춘다
  const b = document.createElement('div'); b.className = 'hlbox hlout'; b.innerHTML = kids.map(k => suPaper(k)).join(''); document.body.append(b); const long = kids.filter((k, i) => !suFit(b.children[i])), html = b.innerHTML; b.remove(); return { html, long };
}
const suPrint = kids => printPage(`지원 한 장 ${ymd(Date.now())}${kids.length === 1 ? ' ' + kidName(kids[0]) : ''}`, suLay(kids).html, '', SUCSS + '@page{size:A4;margin:12mm}');

/* ---------- 두 창이 함께 쓰는 고르기 ---------- */
const suChip = (d, on, t) => `<button type="button" class="chip" ${d} aria-pressed="${on}">${t}</button>`;
function suPick(kids, sup) {
  const s = suSet(), have = new Set(kids.flatMap(k => [...suParts(k, sup === undefined ? supOf(k) : sup).map(x => x[0]), ...(facePhoto(k) ? ['face'] : [])]).concat('hand')), none = Object.keys(SUSEC).filter(k => k !== 'face' && k !== 'day' && !have.has(k)), days = DAYS.map((_, i) => i).filter(i => kids.some(k => ttList(ttKey(k), i).some(x => x.w)));
  return `<div class="f stack" style="gap:6px"><b>누구에게 드리나요?</b><div class="row">${Object.entries(SUTO).map(([k, t]) => suChip(`data-to="${k}"`, s.to === k, t)).join('')}</div></div>
    <div class="f stack" style="gap:6px"><b>종이에 넣을 것</b><div class="row">${Object.entries(SUSEC).filter(([k]) => have.has(k) || k === 'day' && days.length).map(([k, t]) => suChip(`data-sec="${k}"`, suHas(k), t)).join('')}</div>${none.length || !days.length ? `<p class="small">아직 내용이 없어 나오지 않는 것: ${[...none.map(k => SUSEC[k]), ...(days.length ? [] : [SUSEC.day])].join(', ')}</p>` : ''}</div>
    ${suHas('day') && days.length ? `<div class="f stack" style="gap:6px"><b>어느 요일의 일과인가요?</b><div class="row">${days.map(i => suChip(`data-wd="${i}"`, suWd() === i, DAYS[i])).join('')}</div></div>` : ''}
    ${kids.some(k => reg[k]) ? `<div class="row">${suChip('data-real="1"', !!S.byName, '실제 이름 넣기')}</div>` : ''}`;
}
function suTap({ to, sec, wd, real }) {
  const s = suSet(); if (to) s.to = to; else if (sec) s.on[s.to] = s.on[s.to].includes(sec) ? s.on[s.to].filter(k => k !== sec) : [...s.on[s.to], sec]; else if (wd) S.suWd = +wd; else if (real) S.byName = !S.byName; else return false;
  if (to || sec) local.set('sup', s); return true;
}
// 다시 그려도 누르던 단추에 초점이 남게 한다
function suDraw(el, h) { if (el.suWas === h) return; const a = document.activeElement, at = el.contains(a) && Object.entries(a.dataset)[0]; el.suWas = h; el.innerHTML = h; if (at) el.querySelector(`[data-${at[0]}="${CSS.escape(at[1])}"]`)?.focus(); }

/* ---------- 여러 학생 한 번에 ---------- */
function suDlg(on) {
  if (!ready()) return; const all = rows('students').reverse().map(s => s.id); if (!all.length) return toast('먼저 학생 카드를 만들어 주세요.', '카드 만들기', () => cardDlg());
  on = new Set(on ? [...on].filter(k => all.includes(k)) : all);
  const f = openDlg(`<h2>학생 지원 한 장</h2><p class="sub">수업을 대신 맡거나 함께 가르치는 선생님께 드릴 종이입니다. 학생 카드, 목표, 수업 기록, 시간표에서 모아 학생마다 한 장으로 만듭니다.</p><div id="uP" class="stack"></div><div class="f stack" style="gap:6px"><b>학생</b><div id="uL"></div></div><p class="sub" id="uM" role="status"></p><div class="row"><button class="main" id="uGo"></button>${CLOSE}</div>`, 'wide');
  const show = () => {
    const long = new Set(suLay(all).long); suDraw($('uP'), suPick(all));
    suDraw($('uL'), all.map(k => { const s = supOf(k), n = s ? Object.keys(SUF).filter(x => s[x]).length : 0; return `<div class="urow"><button type="button" class="chip" data-k="${esc(k)}" aria-pressed="${on.has(k)}">${esc(kidName(k))}</button><span class="small">${s ? `직접 적은 칸 ${n}개${s.up ? `, ${day(s.up)}에 고침` : ''}` : '직접 적은 것이 아직 없습니다.'}${long.has(k) ? ' <b class="ulong">종이 한 장을 넘습니다.</b>' : ''}</span><button type="button" class="line" data-e="${esc(k)}" aria-label="${esc(kidName(k))} 살펴보고 적기">살펴보고 적기</button></div>`; }).join(''));
    $('uGo').textContent = on.size ? `${on.size}명 인쇄` : '인쇄'; $('uGo').disabled = !on.size;
  };
  f.onclick = e => { const b = e.target.closest('button'); if (!b) return; const { k, e: ed } = b.dataset; if (ed) return suEdit(ed); if (k) on.has(k) ? on.delete(k) : on.add(k); else if (!suTap(b.dataset)) return; show(); };
  f.onsubmit = async e => { e.preventDefault(); if (on.size) await suPrint(all.filter(k => on.has(k))); }; show();
}

/* ---------- 한 학생 것 적고 보기 ---------- */
function suEdit(kid, d) {
  const c = box.students.get(kid); if (!c || !ready()) return; d ||= { ...Object.fromEntries(Object.keys(SUF).map(k => [k, ''])), ...supOf(kid), dirty: false };
  const memos = logsOf(kid).filter(x => x.memo?.trim()).slice(0, 10).map(x => ({ at: x.at, t: x.memo.trim().replace(/\s+/g, ' ') }));
  const f = openDlg(`<h2>${esc(c.alias)} 지원 한 장</h2>
    <div class="hled"><div class="stack"><div id="uP" class="stack"></div>
      ${Object.entries(SUF).map(([k, [t, max, eg, q]]) => `<div class="stack" style="gap:6px"><label class="f" for="u-${k}">${t}<textarea id="u-${k}" data-f="${k}" rows="2" maxlength="${max}" placeholder="${eg}">${esc(d[k])}</textarea></label>${q.length ? `<div class="row" data-qs="${k}"></div>` : memos.length ? `<details><summary>수업 기록의 메모에서 가져오기</summary><div class="stack" style="gap:6px" data-qs="${k}"></div></details>` : ''}</div>`).join('')}
      <p class="small">한 줄에 하나씩 적으면 읽기 쉽습니다. 이 다섯 칸은 Claude에게 보내지 않습니다. 병 이름이나 약, 전화번호는 여기에 적지 말고, 인쇄한 종이의 ‘손으로 적는 칸’에 적어 주세요.</p></div>
    <div class="stack hlside"><b>종이에 나오는 모습</b><div class="hlbox" id="uV"></div><p class="warn" id="uOne" hidden>종이 한 장을 넘습니다. 넣을 것을 줄이거나 글을 조금 줄여 보세요.</p><p class="small">좋아하는 것부터 도움이 되는 것까지는 학생 카드에서 가져옵니다.</p></div></div>
    <div class="warn" id="uW" role="alert" hidden></div>
    <div class="row"><button class="main">저장</button><button type="button" class="line" data-a="print">저장하고 인쇄</button><button type="button" class="line" data-a="copy">저장하고 글 복사</button><button type="button" class="line" data-a="card">학생 카드 고치기</button><button type="button" class="line" data-a="list">여러 학생 한 번에</button>${CLOSE}</div>`, 'wide');
  const fit = () => { const x = $('uV')?.firstChild; if (!x) return; x.style.zoom = 1; $('uOne').hidden = suFit(x); x.style.zoom = $('uV').clientWidth / x.offsetWidth; };
  const show = () => {
    if (!f.isConnected) return; suDraw($('uP'), suPick([kid], d)); $('uV').innerHTML = suPaper(kid, d); fit();
    for (const el of f.querySelectorAll('[data-qs]')) { const k = el.dataset.qs, has = suLines(d[k]); suDraw(el, k === 'more' ? memos.map((m, i) => `<button type="button" class="line umemo" data-q="more ${i}" aria-pressed="${has.includes(m.t)}"><span class="small">${day(m.at)}${has.includes(m.t) ? ', 넣음' : ''}</span>${esc(m.t)}</button>`).join('') : SUF[k][3].map((t, i) => suChip(`data-q="${k} ${i}"`, has.includes(t), t)).join('')); }
  };
  const save = after => { if (!d.dirty) return after(); guard($('uW'), Object.fromEntries(Object.keys(SUF).map(k => [k, d[k]])), '이대로 저장', v => { if (!setSup(kid, v)) return toast('학생 카드를 찾지 못했습니다.'); Object.assign(d, v, { dirty: false }); for (const x of f.querySelectorAll('[data-f]')) x.value = d[x.dataset.f]; show(); after(); }); };
  f.oninput = e => { const k = e.target.dataset.f; if (k) { d[k] = e.target.value; d.dirty = true; show(); } };
  f.onclick = e => {
    const b = e.target.closest('button'); if (!b) return; const { a, q } = b.dataset;
    if (q) { const [k, i] = q.split(' '), t = k === 'more' ? memos[i].t : SUF[k][3][i], l = suLines(d[k]), next = (l.includes(t) ? l.filter(x => x !== t) : [...l, t]).join('\n'); if (next.length > SUF[k][1]) return toast(`‘${SUF[k][0]}’에는 ${SUF[k][1]}자까지 적을 수 있습니다.`); d[k] = $('u-' + k).value = next; d.dirty = true; return show(); }
    if (suTap(b.dataset)) return show();
    if (a === 'card' || a === 'list') { leaving(); const back = lost; lost = null; a === 'card' ? cardDlg(kid) : suDlg(); if (back) toast('저장하지 않은 내용이 있습니다.', '이어서 쓰기', back); return; }
    if (a === 'print') return save(() => suPrint([kid]));
    if (a === 'copy') return save(async () => { try { await navigator.clipboard.writeText(suText(kid, d)); toast(`${S.byName && reg[kid] ? '실제 이름을 넣어 ' : ''}복사했습니다. 학생 정보가 들어 있으니 받는 분이 맞는지 확인하고 붙여 넣어 주세요.`); } catch { toast('복사하지 못했습니다. 인쇄를 써 주세요.'); } });
  };
  f.onsubmit = e => { e.preventDefault(); save(() => { closeDlg(); toast('지원 한 장을 저장했습니다.', '인쇄', () => suPrint([kid])); }); };
  const off = new AbortController(); addEventListener('resize', fit, { signal: off.signal }); dlg.addEventListener('close', () => off.abort(), { once: true });
  keepText(f, () => suEdit(kid, d), () => d.dirty); show();
}
const suBtn = kid => `<button type="button" class="line" data-sup="${esc(kid)}">지원 한 장</button>`;
$('supB').onclick = () => suDlg();
