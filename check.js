// AI 말 확인하기 놀이. 로봇이나 AI가 그림을 두고 한 말이 맞는지 학생이 그림을 보고 확인하고, 틀렸으면 바르게 알려 준다
// 연습 로봇('app'): 앱에 넣어 둔 말이다. 틀린 말을 일부러 섞는다. Claude를 부르지 않는다. 학생에게도 AI가 아니라 연습 로봇이라고 말한다
// 진짜 AI('ai'): 그림을 보지 못한 Claude가 색을 짐작한다. 그래서 정말로 틀릴 때가 있다. 그림의 이름과 고를 색만 보내고, 부르는 단추는 선생님이 누른다
// 설정은 수업 화면 설정의 ckset에 둔다: { how, n: 한 번에 확인할 말 수, ask: [무엇을], kinds: [종류], fix: 고쳐 주기, own: [{ t: 말, ok: 맞는 말인지, f: 고친 말, w: 그림 낱말 }] }
const CKN = [3, 5, 8], CKOWN = 10, CKLEN = 50, CKG = { name: '이름', look: '색과 생김새', know: '하는 일과 쓰임' }, CKT = 'AI 말 확인하기';
const CKQG = { name: 'name', color: 'look', shape: 'look', part: 'look', kind: 'know', move: 'know', taste: 'know', feel: 'know', go: 'know', sound: 'know', use: 'know' };
// 그림마다 '물음 맞는값 틀린값…'. 틀린 값은 앱의 그림이나 누구나 아는 것과 뚜렷이 다른 것만 적는다
// 그림에 함께 있는 색, 서로 헷갈리는 색(파랑과 초록, 주황과 빨강), 학생에 따라 맞다고도 할 수 있는 말은 넣지 않는다. 여러 색인 김밥과 가위는 색을 묻지 않는다
const CKF = {
  코끼리: 'color gray pink green yellow|part trunk wing fin|move walk fly hop', 토끼: 'color white green blue purple|part ears trunk wing fin|move hop fly|kind animal ride thing', 고양이: 'color orange green blue purple|part whisk trunk wing fin|move walk fly|kind animal ride thing',
  강아지: 'color brown green blue purple|move walk fly|kind animal ride thing', 새: 'color sky red green black|part wing trunk ears|move fly walk|kind animal ride thing', 물고기: 'color yellow blue purple green|part fin ears trunk|move swim fly walk|kind animal ride thing',
  사과: 'color red blue purple black|shape round square tri|taste sweet hot salty|kind food ride animal', 바나나: 'color yellow blue purple red|shape long round square|taste sweet hot salty|kind food ride animal', 수박: 'color green purple pink yellow|shape round square tri|taste sweet hot|kind food ride animal',
  아이스크림: 'color pink green blue black|feel cold warm|taste sweet hot salty|kind food ride animal', 당근: 'color orange blue purple black|shape long round square|kind food ride animal', 김밥: 'shape round tri|kind food ride animal',
  버스: 'color blue red yellow pink|go road sky sea|sound horn puff|kind ride food animal', 자동차: 'color yellow red purple green|go road sky sea|sound horn puff|kind ride food animal', 비행기: 'color white red green black|go sky sea rail|kind ride food animal',
  배: 'color red green purple black|go sea sky road rail|sound toot ring puff|kind ride food animal', 자전거: 'color pink green blue|go road sky sea|sound ring puff toot|kind ride food animal', 기차: 'color green red purple pink|go rail sky sea|sound puff ring|kind ride food animal',
  우산: 'color purple yellow green red|use rain eat cut wash|kind thing food animal', 가방: 'color green red yellow purple|shape square round tri|use carry eat cut wash|kind thing food animal', 칫솔: 'color blue red yellow orange|shape long round|kind thing food animal',
  시계: 'color white green purple yellow|shape round square tri|use time eat cut rain|kind thing food animal', 연필: 'color yellow blue green purple|shape long round|use study eat wash rain|kind thing food animal', 가위: 'use cut eat wash rain|kind thing food animal'
};
// 보지 않으면 색을 알기 어려운 것. 진짜 AI에게는 이런 그림을 더 많이 묻는다
const CKFREE = ['고양이', '강아지', '새', '물고기', '아이스크림', '버스', '자동차', '배', '자전거', '기차', '우산', '가방', '칫솔', '시계'];
const CKBOT = BASE.로봇.replaceAll('#aab4c2', '#ffd43b').replaceAll('#4a78ea', '#f28a22'), CKART = SQ(`<g transform="scale(.8)">${inner(BASE.로봇)}</g><circle cx="146" cy="146" r="44" fill="#1f8a4c"/><path d="M124 146l17 18 28-34" fill="none" stroke="#fff" stroke-width="13"/>`);
function cleanCk(x) {
  const own = (Array.isArray(x?.own) ? x.own : []).filter(isObj).map(o => ({ t: oxTidy(o.t, CKLEN), ok: o.ok === true, f: o.ok === true ? '' : oxTidy(o.f, CKLEN), w: oxTidy(o.w, 20) })).filter(o => o.t).slice(0, CKOWN);
  const ask = Object.keys(CKG).filter(k => !Array.isArray(x?.ask) || x.ask.includes(k)), kinds = GSKINDS.filter(k => Array.isArray(x?.kinds) && x.kinds.includes(k));
  return { how: x?.how === 'ai' ? 'ai' : 'app', n: CKN.includes(+x?.n) ? +x.n : 5, ask: ask.length || own.length ? ask : Object.keys(CKG), kinds: kinds.length ? kinds : [...GSKINDS], fix: x?.fix !== false, own };
}
const ckSet = () => cleanCk(cls().ckset), ckPic = w => SQ(DR[w]); // 색과 모양을 묻는 그림은 늘 앱의 그림이다. 우리 반 사진으로 바꾸면 말이 맞지 않게 된다
const ckFacts = w => [...CKF[w].split('|').map(s => { const [q, r, ...no] = s.split(' '); return { w, q, r, no }; }), { w, q: 'name', r: w, no: Object.keys(CKF).filter(x => x !== w && ![x, w].every(y => y === '버스' || y === '자동차')) }];
const ckWords = c => Object.keys(CKF).filter(w => c.kinds.includes(GSW[w].k));
const ckMost = c => c.how === 'ai' ? ckWords(c).filter(w => CKF[w].startsWith('color')).length : c.own.length + ckWords(c).flatMap(ckFacts).filter(x => c.ask.includes(CKQG[x.q])).length;

/* ---------- 할 말 고르기 ---------- */
const ckVal = (x, v) => x.q === 'name' ? [v, ckPic(v)] : GSQ[x.q].opts[v];
// 말로 만든다. 색과 생김새는 이 그림의 것이라 '이 버스는'이라고 한다
function ckLine(x, v = x.v) {
  if (x.own) return x.t; const t = ckVal(x, v)[0], it = josa(x.w, '은', '는');
  return x.q === 'name' ? `이것은 ${josa(t, '이에요', '예요')}.` : x.q === 'color' ? `이 ${it} ${t}이에요.` : x.q === 'shape' || x.q === 'part' ? `이 ${it} ${t}.` : x.q === 'kind' ? `${it} ${t}이에요.` : x.q === 'use' ? `${it} ${t} 써요.` : x.q === 'sound' ? `${x.w}에서 ‘${t}’ 소리가 나요.` : `${it} ${t}.`;
}
// 맞는 말과 틀린 말을 비슷하게 섞고, 같은 답이 세 번 이어지지 않게 한다
function ckMix(n, pre = []) {
  const no = n < 2 ? Math.round(Math.random()) : Math.min(n - 1, Math.max(1, Math.round(n / 2 + (Math.random() - 0.5) * 1.6))), base = Array.from({ length: n }, (_, i) => i >= no); let best = shuffle(base);
  for (let i = 0; i < 40 && [...pre, ...best].some((v, j, a) => j > 1 && v === a[j - 1] && v === a[j - 2]); i++) best = shuffle(base); return best;
}
function ckList(c = ckSet()) {
  const own = c.own.map(o => ({ ...o, own: true })), left = Math.max(0, c.n - own.length), asks = shuffle(c.ask), words = shuffle(ckWords(c)), used = new Set(), out = [];
  for (let i = 0; asks.length && out.length < left && i < words.length * 12; i++) {
    const w = words[i % words.length], f = shuffle(ckFacts(w).filter(x => asks.includes(CKQG[x.q]) && !used.has(w + x.q))), x = f.find(y => CKQG[y.q] === asks[out.length % asks.length]) || f[0]; if (x) { used.add(w + x.q); out.push(x); }
  }
  // 이름을 틀리게 말할 때는 같은 종류의 이름을 더 자주 말한다
  const ok = ckMix(out.length, own.map(o => o.ok)); return [...own, ...out.map((x, i) => { const near = x.no.filter(v => x.q === 'name' && GSW[v].k === GSW[x.w].k), pool = near.length && Math.random() < 0.6 ? near : x.no; return { ...x, ok: ok[i], v: ok[i] ? x.r : shuffle(pool)[0] }; })];
}
// 진짜 AI에게 물을 그림. 고를 색은 섞어서 보내 맞는 색이 앞에 오지 않게 한다
function ckBlind(c = ckSet()) {
  const all = shuffle(ckWords(c).filter(w => CKF[w].startsWith('color'))), free = all.filter(w => CKFREE.includes(w)), sure = all.filter(w => !CKFREE.includes(w)), n = Math.min(c.n, all.length), k = Math.min(free.length, Math.max(Math.ceil(n * 0.75), n - sure.length));
  return shuffle([...free.slice(0, k), ...sure.slice(0, n - k)]).map(w => { const x = ckFacts(w)[0]; return { ...x, l: shuffle([x.r, ...x.no]) }; });
}

/* ---------- 놀이의 흐름 ---------- */
// st: start AI에게 묻기 전, ask 맞는지 고르기, fix 바르게 고르기, ok 알려 줌, end 끝
let ckCtl = null;
const ckNew = (how = ckSet().how) => ({ how, fix: ckSet().fix, st: how === 'ai' ? 'start' : 'ask', l: how === 'ai' ? ckBlind() : ckList(), at: 0, no: '', cue: false, out: [], deal: null, busy: false, err: '' });
const ckNow = () => S.live.check ||= ckNew(), ckIt = (g = ckNow()) => g.l[g.at], ckDrop = () => { ckCtl?.abort(); ckCtl = null; }, ckHalt = () => { if (S.live?.check) S.live.check.busy = false; ckDrop(); };
const ckWho = g => g.how === 'ai' ? 'AI' : '로봇', ckFixAsk = x => `그럼 ${x.q === 'name' ? '이것은 무엇이에요?' : GSQ[x.q].ask}`;
// 고쳐 줄 때 고를 것. 맞는 것 하나와 다른 것 몇 개다. 앞에서 틀리게 말한 것은 다른 것이 모자랄 때만 넣는다
function ckDeal(g, x) {
  const { many } = nowView(); if (g.deal?.x === g.at && g.deal.many === many) return g.deal.l; const far = v => x.q === 'name' && GSW[v].k !== GSW[x.w].k, rest = shuffle(x.no.filter(v => v !== x.v)).sort((a, b) => far(a) - far(b));
  g.out = []; g.deal = { x: g.at, many, l: shuffle([x.r, ...(rest.length ? rest : [x.v]).slice(0, many - 1)]) }; return g.deal.l;
}
const ckTrue = x => x.own ? x.ok ? x.t : x.f || '제 말이 틀렸어요.' : ckLine(x, x.r); // 바르게 고친 말
const ckMark = (g, x) => x.ok ? `${x.self ? '맞아요! ' : ''}${ckWho(g)}${g.how === 'ai' ? '가' : '이'} 맞게 말했어요.` : `${x.self ? '잘 찾았어요! ' : ''}${ckWho(g)}${g.how === 'ai' ? '가' : '이'} 틀리게 말했어요.`;
const ckFound = g => { const n = g.l.filter(x => !x.ok).length, a = `${ckWho(g)}${g.how === 'ai' ? '가' : '이'}`; return n ? `${a} 틀리게 말한 것 ${n}개를 찾았어요!` : `이번에는 ${a} 모두 맞게 말했어요.`; }, CKEND = 'AI도 틀릴 때가 있어요. 그래서 꼭 확인해요.';
function ckSay(g = ckNow()) {
  if (g.busy) return 'AI가 생각하고 있어요.'; if (g.st === 'start') return 'AI는 우리 그림을 못 봐요. 짐작해서 말해요. 우리가 보고 확인해요.'; const x = ckIt(g); if (!x) return `${ckFound(g)} ${CKEND}`;
  if (g.st === 'fix') return `${g.out.length ? '다시 골라 볼까요? ' : g.cue ? '여기를 보세요. ' : ''}${ckFixAsk(x)}`;
  if (g.st === 'ok') return `${ckMark(g, x)} ${x.ok ? '' : '알려 줘서 고마워요. '}${ckTrue(x)}`;
  return `${g.no ? '그림을 다시 볼까요? ' : g.cue ? '여기를 보세요. ' : g.at ? '' : `${ckWho(g)}의 말이 맞는지 확인해요. `}${ckLine(x)}`;
}

/* ---------- 학생 화면 ---------- */
const ckTrail = g => g.l.length > 1 ? `<ol class="trail" aria-label="${g.l.length}개 가운데 ${g.at + 1}번째">${g.l.map((_, i) => `<li class="${i === g.at ? 'now' : i < g.at ? 'done' : ''}">${i < g.at ? '✓' : i + 1}</li>`).join('')}</ol>` : '';
const ckMain = x => x.own ? x.w && gsPic(x.w) || '' : ckPic(x.w);
// 왼쪽은 우리가 보는 그림, 오른쪽은 로봇의 말풍선이다. 글을 읽지 않아도 견줄 수 있게 말풍선에도 말한 것의 그림을 넣는다
function ckBox(g, x, done) {
  const p = ckMain(x), v = x.own ? '' : ckVal(x, done ? x.r : x.v)[1], t = done ? ckTrue(x) : ckLine(x);
  return `<div class="cksay${p ? '' : ' solo'}">${p ? `<div class="ckpic">${img(p, '확인할 그림')}</div>` : ''}<div class="ckr"><div class="ckbot">${img(g.how === 'ai' ? BASE.로봇 : CKBOT)}<b>${g.how === 'ai' ? 'AI의 말' : '연습 로봇의 말'}</b></div><div class="ckbub${done ? ' cktrue' : ''}">${v ? img(v) : ''}<p class="big"${done ? '' : ' id="askP" tabindex="-1"'}>${done && !x.ok ? '<span class="ckthx">알려 줘서 고마워요.</span> ' : ''}${esc(seen(t))}</p></div></div></div>`;
}
function ckView() {
  const L = S.live, g = ckNow(), x = ckIt(g), B = (s, t, c = 'line') => `<button type="button" class="${c}" data-s="${s}">${t}</button>`, help = g.cue || g.no ? '' : B('help', '도와주세요');
  if (g.busy) return `<div class="page gwait" id="ckBusy">${img(BASE.로봇)}<p class="big" role="status">AI가 생각하고 있어요</p><p class="hint">그림은 보여 주지 않고 이름만 알려 주었어요.</p></div><div class="acts">${B('stop', '그만 묻기')}</div>`;
  if (g.st === 'start') return `<div class="page gwait">${img(BASE.로봇)}${gsAskP('AI는 우리 그림을 못 봐요.')}<p class="hint">그림의 색을 짐작해서 말해요. 우리가 보고 확인해요.</p></div>${g.err ? `<p class="warn" role="alert">${esc(g.err)}</p>` : ''}<div class="acts">${gsHear}${g.err ? B('plain', '연습 로봇과 하기') : ''}${B('draw', '선생님이 눌러 주세요: AI에게 물어보기', 'main')}</div>`;
  if (!x) return `${gsAskP(ckFound(g))}<ul class="oxsum cksum">${g.l.map(y => `<li>${ckMain(y) ? img(ckMain(y)) : ''}<span>${esc(seen(y.own ? y.f || y.t : ckTrue(y)))}${y.ok ? '' : ` <b class="ckfix">${y.own && !y.f ? '틀린 말이에요' : g.fix && !y.own ? '우리가 고쳤어요' : '우리가 찾았어요'}</b>`}</span></li>`).join('')}</ul><p class="big2 oxre">${CKEND}</p><div class="acts">${gsHear}${B('again', '한 번 더 하기', L.ids.length > 1 ? 'line' : 'main')}${g.how === 'app' ? B('real', '진짜 AI의 말 확인하기') : ''}${L.ids.length > 1 ? B('home', '다른 것 하기', 'main') : ''}</div>`;
  if (g.st === 'ok') return `${ckTrail(g)}${gsAskP(ckMark(g, x))}${ckBox(g, x, true)}${x.why ? `<p class="hint">AI가 ${esc(ckVal(x, x.v)[0])}이라고 짐작한 까닭: ${esc(x.why)}</p>` : ''}<div class="acts">${gsHear}${B('go', '다음', 'main')}</div>`;
  if (g.st === 'fix') return `${ckTrail(g)}<div class="ask">${img(ckMain(x), '확인할 그림')}${gsAskP(ckFixAsk(x))}</div><div class="tiles opts${ckDeal(g, x).length > 3 ? ' four' : ''}" style="--n:${ckDeal(g, x).length}">${ckDeal(g, x).map(v => { const [t, s] = ckVal(x, v), out = g.out.includes(v), here = g.cue && v === x.r; return `<button type="button" class="tile opt${out ? ' out' : ''}${here ? ' here' : ''}" data-o="${esc(v)}"${out ? ' disabled' : ''}>${here ? '<i class="tag2">여기예요</i>' : ''}${img(s)}<b>${esc(t)}</b></button>`; }).join('')}</div><div class="acts">${gsHear}${g.cue ? '' : B('help', '도와주세요')}</div>`;
  const yn = ['yes', 'no'].map(k => { const out = g.no === k, here = (g.no || g.cue) && (k === 'yes') === x.ok; return `<button type="button" class="tile opt row2${out ? ' out' : ''}${here ? ' here' : ''}" data-o="${k}"${out ? ' disabled' : ''}>${img(YESNO[k][1])}<b>${YESNO[k][0]}</b></button>`; }).join('');
  return `${ckTrail(g)}${ckBox(g, x)}<p class="big2 oxre">${g.no ? '그림을 다시 볼까요?' : g.cue ? '그림을 같이 볼까요?' : ckMain(x) ? '그림을 보고 확인해요. 맞는 말이에요?' : '맞는 말이에요?'}</p><div class="tiles opts ckyn" style="--n:2">${yn}</div><div class="acts">${gsHear}${help}</div>`;
}

/* ---------- 진짜 AI에게 묻기 ---------- */
const ckPrompt = l => `한국 초등학교 특수학급에서 학생들이 ‘AI의 말도 확인해야 한다’를 배우는 놀이입니다. 학생들 앞에는 그림이 있지만 당신은 그 그림을 볼 수 없습니다. 이름만 보고 그림 속의 색을 짐작해 하나씩 고릅니다. 학생들이 그림과 견주어 보고, 다르면 바르게 알려 줍니다. 틀려도 괜찮으니 모르겠다고 하지 않습니다.

그림의 이름과 고를 수 있는 색
${l.map((x, i) => `${i + 1}. ${x.w}: ${x.l.map(v => GSQ.color.opts[v][0]).join(', ')}`).join('\n')}

아래 형식으로만, 번호대로 모두 답합니다.
<말 1>고른 색</말 1><까닭 1>그 색을 짐작한 까닭</까닭 1>

지키는 점
- 색은 그 줄에 적힌 것 가운데 하나를 그대로 씁니다.
- 까닭은 초등학생이 아는 쉬운 해요체 한 문장으로 25자 안팎입니다. 그림을 본 것처럼 말하지 않습니다.
- 그 밖의 말은 쓰지 않습니다.`;
function ckRead(text, l) {
  return l.map((x, i) => { const t = gsOne(text, `말 ${i + 1}`), v = x.l.find(k => t.replace(/[\s.“”‘’"']/g, '').startsWith(GSQ.color.opts[k][0])); return v && { w: x.w, q: x.q, r: x.r, no: x.no, v, ok: v === x.r, why: gsOne(text, `까닭 ${i + 1}`).slice(0, 60) }; }).filter(Boolean);
}
async function ckAsk() {
  const L = S.live, g = L?.check; if (!g || g.busy || g.st !== 'start') return; ckDrop(); hush(); const ctl = ckCtl = new AbortController(), here = () => S.live === L && L.check === g && L.item === 'check' && !L.turn && !calmNow() && !skIs(); let l = [], bad = null;
  Object.assign(g, { busy: true, err: '' }); paintShow();
  try { const sample = await sampleP; if (!sample) throw { code: 'none' }; const { text } = await sample(ckPrompt(g.l), { ...BRAIN.swift.opt, cache: false, signal: ctl.signal }); l = ckRead(text, g.l); if (!l.length) throw { code: 'empty_completion' }; } catch (e) { bad = e; }
  if (ckCtl !== ctl) return; ckCtl = null; g.busy = false; if (L.check !== g) return;
  if (bad) { if (bad.code !== 'cancelled') g.err = bad.code === 'empty_completion' ? '답을 받지 못했습니다. 다시 눌러 주세요.' : WHY[bad.code] || '연결이 고르지 않습니다. 다시 눌러 주세요.'; } else Object.assign(g, { l, st: 'ask' });
  if (here()) bad ? paintShow() : ckGo();
}

/* ---------- 누르기 ---------- */
const ckGo = () => gsGo(ckSay()), ckClear = g => Object.assign(g, { no: '', cue: false, out: [], deal: null });
// 여럿이 할 때는 한 말씩 차례로 확인한다. 쉬는 학생은 건너뛴다
function ckPass() { const l = oxKids(), i = l.indexOf(S.live.kid), k = l.length > 1 && [...l.slice(i + 1), ...l.slice(0, i + 1)].find(x => !S.live.rest?.[x]); return k && k !== S.live.kid ? takeTurn(k) : ckGo(); }
// 풀던 가운데 다른 학생으로 바뀌면 처음부터 다시 묻는다
function ckTurn() { const g = ckNow(), x = ckIt(g); if (!x || g.st === 'ok' || g.st === 'start') return; ckClear(g); if (g.st === 'ask') delete x.miss; }
const ckAgain = how => { const L = S.live; ckDrop(); hush(); L.cks = [...(L.cks || []), L.check].slice(-6); L.check = ckNew(how); return ckPass(); };
function ckClick({ o, s }) {
  const g = ckNow(), x = ckIt(g); if (s === 'hear') return void tell(ckSay(g)); if (s === 'stop') { ckHalt(); return gsGo(''); } if (g.busy) return;
  if (g.st === 'start') { if (s === 'draw') ckAsk(); if (s === 'plain') { hush(); S.live.check = ckNew('app'); ckGo(); } return; }
  if (!x) { if (s === 'again') ckAgain(g.how); if (s === 'real') ckAgain('ai'); return; }
  if (g.st === 'ok') { if (s !== 'go') return; hush(); g.at++; ckClear(g); g.st = 'ask'; return ckIt(g) ? ckPass() : ckGo(); }
  if (s === 'help' && !g.cue) { hush(); g.cue = true; if (g.st === 'ask') x.miss = true; return ckGo(); }
  if (g.st === 'ask' && (o === 'yes' || o === 'no') && o !== g.no) {
    hush(); if ((o === 'yes') !== x.ok) { g.no = o; x.miss = true; return ckGo(); }
    Object.assign(x, { k: lookKey(), self: !x.miss }); ckClear(g); g.st = !x.ok && !x.own && g.fix ? 'fix' : 'ok'; return gsGo(g.st === 'fix' ? `${ckMark(g, x)} ${ckFixAsk(x)}` : ckSay(g));
  }
  if (g.st === 'fix' && o != null && ckDeal(g, x).includes(o) && !g.out.includes(o)) { hush(); if (o === x.r) { g.st = 'ok'; return ckGo(); } g.out.push(o); if (g.out.length > 1 || ckDeal(g, x).length - g.out.length < 2) g.cue = true; return ckGo(); }
}

/* ---------- 수업 기록으로 ---------- */
// 학생마다 몇 개를 도움 없이 확인했는지와, 혼자 찾아낸 틀린 말을 남긴다. n: 확인한 말, s: 혼자 확인한 수
function ckOut(L) {
  const m = new Map(); for (const g of [...(L?.cks || []), L?.check].filter(Boolean)) for (const x of g.l) if (x.k && (x.k === 'all' || box.students.has(x.k))) { const e = m.get(x.k) || { k: x.k, g: 'ck', w: CKT, n: 0, s: 0, c: [] }; m.set(x.k, e); e.n++; if (x.self) { e.s++; if (!x.ok) e.c.push(noStop(ckLine(x))); } }
  return [...m.values()].map(e => ({ ...e, c: e.c.slice(-20) }));
}
const cleanCkOut = x => { const n = Math.min(99, Math.max(0, Math.floor(+x.n) || 0)); return { k: x.k, g: 'ck', w: CKT, n, s: Math.min(n, Math.max(0, Math.floor(+x.s) || 0)), c: strs(Array.isArray(x.c) ? x.c : []).map(t => t.slice(0, CKLEN)).slice(0, 20) }; };
const ckJoin = l => { const m = new Map(); for (const x of l) if (x.g === 'ck') { const e = m.get(x.k); m.set(x.k, e ? { ...e, n: e.n + x.n, s: e.s + x.s, c: [...e.c, ...x.c] } : x); } return [...l.filter(x => x.g !== 'ck'), ...m.values()]; };
function ckMemo(x, room) {
  let t = `${CKT}: 말 ${x.n}개 가운데 ${x.s}개를 혼자 확인함`, n = 0; const l = [...new Set(x.c)]; if (t.length > room) return '';
  for (const c of l) { const add = `${n ? ',' : '. 혼자 찾은 틀린 말:'} “${c}”`; if (t.length + add.length + 11 > room) break; t += add; n++; } return n && n < l.length ? `${t}, 그 밖에 ${l.length - n}개` : t;
}

/* ---------- 수업 화면에 넣기 ---------- */
const ckCard = c => { const k = ckSet(); return `<article class="card"><span class="tab">AI와 함께</span><h3>${CKT} 놀이</h3><div class="ths">${[CKBOT, ckPic('버스'), GSQ.color.opts.red[1], BASE.아니].map(x => img(x)).join('')}</div><p class="sub">로봇이 그림을 보며 한 말이 맞는지 학생이 확인하고, 틀렸으면 바르게 알려 줍니다. ${k.how === 'ai' ? '그림을 보지 못한 Claude가 색을 짐작해 말하므로 정말로 틀릴 때가 있습니다. 시작할 때마다 Claude 사용량을 조금 씁니다.' : '연습 로봇의 틀린 말은 일부러 섞은 것입니다. Claude 사용량을 쓰지 않습니다.'}</p><p class="small">${k.how === 'ai' ? '진짜 AI' : '연습 로봇'}, 말 ${Math.min(k.how === 'ai' ? k.n : Math.max(k.n, k.own.length), ckMost(k))}개${k.how === 'app' && k.own.length ? `, 직접 쓴 말 ${k.own.length}개` : ''}</p><div class="row"><button type="button" class="chip" data-check aria-pressed="${c.check}">${c.check ? '오늘 수업에 넣음' : '오늘 수업에 넣기'}</button><button type="button" class="line" data-checkset>놀이 설정</button></div></article>`; };

/* ---------- 놀이 설정 ---------- */
function ckDlg(kept) {
  if (!ready()) return; const first = ckSet(), d = kept || { ...first, own: first.own.map(x => ({ ...x })), open: -1 }, was = JSON.stringify(first), now = () => cleanCk(d), moved = () => JSON.stringify(now()) !== was;
  const chips = (k, l) => l.map(([v, t]) => `<button type="button" class="chip" data-k="${k}" data-v="${v}">${t}</button>`).join('');
  const f = openDlg(`<h2>${CKT} 놀이 설정</h2>
    <div class="f stack" style="gap:6px"><b>누가 말할까요</b><div class="row" role="group" aria-label="누가 말할까요">${chips('how', [['app', '연습 로봇'], ['ai', '진짜 AI']])}</div><p class="small" id="ckH"></p></div>
    <div class="f stack" style="gap:6px"><b>한 번에 확인할 말</b><div class="row" role="group" aria-label="한 번에 확인할 말">${chips('n', CKN.map(n => [n, `${n}개`]))}</div></div>
    <div class="f stack" id="ckA" style="gap:6px"><b>무엇을 확인할까요</b><div class="row" role="group" aria-label="무엇을 확인할까요">${chips('ask', Object.entries(CKG))}</div><p class="small">‘이름’은 “이것은 고양이예요”, ‘색과 생김새’는 “이 버스는 빨간색이에요”처럼 그림에서 바로 보이는 것입니다. ‘하는 일과 쓰임’은 “우산은 먹을 때 써요”처럼 알고 있는 것을 떠올려야 합니다.</p></div>
    <div class="f stack" style="gap:6px"><b>나올 그림</b><div class="row" role="group" aria-label="나올 그림">${chips('kinds', GSKINDS.map(k => [k, GSQ.kind.opts[k][0]]))}</div><p class="small" id="ckM" role="status"></p></div>
    <div class="f stack" style="gap:6px"><b>틀린 말을 찾은 뒤</b><div class="row" role="group" aria-label="틀린 말을 찾은 뒤">${chips('fix', [[1, '학생이 바르게 골라 알려 주기'], [0, '바른 말을 바로 보여 주기']])}</div></div>
    <div class="stack" id="ckO" style="gap:10px"><div><b>직접 쓴 말</b><p class="small">요즘 배우는 내용이나 우리 반 이야기로 써 보세요. 적은 순서대로 먼저 나옵니다. ${CKOWN}개까지 쓸 수 있습니다.</p></div><div class="stack" id="ckL" style="gap:10px"></div><div class="row"><button type="button" class="line" data-x="add">말 더하기</button></div></div>
    <div class="warn" id="ckR" role="alert" hidden></div><p class="warn" id="ckE" role="alert" hidden></p><div class="row"><button class="main">저장</button><button type="button" class="line" data-x="try">저장하고 해 보기</button>${CLOSE}</div>`, 'wide');
  const bad = t => { $('ckE').textContent = t; $('ckE').hidden = !t; };
  const show = () => {
    const ai = d.how === 'ai', on = (k, v) => Array.isArray(d[k]) ? d[k].includes(v) : k === 'fix' ? +d.fix === +v : String(d[k]) === v; for (const b of f.querySelectorAll('[data-k]')) b.setAttribute('aria-pressed', on(b.dataset.k, b.dataset.v));
    $('ckH').textContent = ai ? '그림을 보지 못한 Claude가 그림의 색을 짐작해서 말합니다. 그래서 정말로 틀릴 때가 있고, 모두 맞힐 때도 있습니다. 시작할 때 선생님이 단추를 누르며, 그때마다 Claude 사용량을 조금 씁니다. 그림의 이름과 고를 수 있는 색만 보냅니다.' : '앱에 넣어 둔 말을 합니다. 틀린 말을 일부러 절반쯤 섞습니다. 학생에게도 AI가 아니라 ‘연습 로봇’이라고 나옵니다. Claude 사용량을 쓰지 않습니다.';
    $('ckA').hidden = $('ckO').hidden = ai; const c = now(), most = ckMost(c); $('ckM').textContent = !d.kinds.length ? '하나 이상 골라 주세요.' : most < c.n ? `고른 것으로는 ${most}개까지 나옵니다.` : '';
    $('ckL').innerHTML = d.own.map((x, i) => { const n = `직접 쓴 말 ${i + 1}`, p = x.w && gsPic(x.w); return `<div class="oxr" role="group" aria-label="${n}"><b>${i + 1}</b><input data-t="${i}" maxlength="${CKLEN}" autocomplete="off" aria-label="${n}" value="${esc(x.t)}" placeholder="예: 물은 얼면 뜨거워요."><select data-a="${i}" aria-label="${n}이 맞는지"><option value="1"${x.ok ? ' selected' : ''}>맞는 말</option><option value="0"${x.ok ? '' : ' selected'}>틀린 말</option></select>
      ${x.ok ? '' : `<label class="f ckf" for="ckF${i}">고친 말<input id="ckF${i}" data-f="${i}" maxlength="${CKLEN}" autocomplete="off" value="${esc(x.f)}" placeholder="예: 물은 얼면 차가워요."></label>`}
      <div class="row">${p ? img(p, x.w) : ''}<button type="button" class="line" data-x="pic" data-i="${i}" aria-expanded="${d.open === i}" aria-label="${n} ${p ? '그림 바꾸기' : '그림 넣기'}">${p ? '그림 바꾸기' : '그림 넣기'}</button><button type="button" class="line" data-x="out" data-i="${i}" aria-label="${n} 빼기">빼기</button></div>
      ${d.open === i ? `<div class="ppick" role="group" aria-label="${n}의 그림"><button type="button" class="line" data-w="" aria-pressed="${!x.w}"><span>그림 없이</span></button>${oxPicks().map(w => `<button type="button" class="line" data-w="${esc(w)}" aria-pressed="${symWord(w) === symWord(x.w)}">${img(gsPic(w))}<span>${esc(w)}</span></button>`).join('')}</div>` : ''}</div>`; }).join('');
    f.querySelector('[data-x=add]').disabled = d.own.length >= CKOWN;
  }, at = (x, i) => (f.querySelector(`[data-x="${x}"][data-i="${i}"]`) || f.querySelector('[data-x=add]:not(:disabled)'))?.focus();
  const save = after => {
    bad(''); const own = d.own.filter(x => x.t.trim()); if (!d.kinds.length && !(d.how === 'app' && own.length && !d.ask.length)) return bad('나올 그림을 하나 이상 골라 주세요.'); if (d.how === 'app' && !d.ask.length && !own.length) return bad('확인할 것을 하나 이상 고르거나 말을 직접 써 주세요.');
    guard($('ckR'), Object.fromEntries(own.flatMap((x, i) => [['t' + i, x.t], ['f' + i, x.ok ? '' : x.f]])), '이대로 저장', v => { if (setCls({ ckset: cleanCk({ ...d, own: own.map((x, i) => ({ ...x, t: v['t' + i], f: v['f' + i] })) }) })) after(); });
  };
  f.oninput = e => { const { t, a, f: g } = e.target.dataset; bad(''); if (t) d.own[t].t = e.target.value; if (g) d.own[g].f = e.target.value; if (a) { d.own[a].ok = e.target.value === '1'; show(); f.querySelector(`[data-a="${a}"]`).focus(); } };
  f.onclick = e => {
    const b = e.target.closest('button'); if (!b) return; const { k, v, x, w } = b.dataset, i = +b.dataset.i; if (b.dataset.k || x || w != null) bad('');
    if (k === 'how') d.how = v; if (k === 'n') d.n = +v; if (k === 'fix') d.fix = v === '1'; if (k === 'ask' || k === 'kinds') { const l = k === 'ask' ? Object.keys(CKG) : GSKINDS; d[k] = d[k].includes(v) ? d[k].filter(y => y !== v) : l.filter(y => y === v || d[k].includes(y)); } if (k) return show();
    if (w != null) { const n = d.open; d.own[n].w = w; d.open = -1; show(); return at('pic', n); } if (x === 'pic') { d.open = d.open === i ? -1 : i; show(); return at('pic', i); }
    if (x === 'out') { d.own.splice(i, 1); d.open = -1; show(); return at('out', Math.min(i, d.own.length - 1)); } if (x === 'add') { d.own.push({ t: '', ok: false, f: '', w: '' }); d.open = -1; show(); return f.querySelector(`[data-t="${d.own.length - 1}"]`).focus(); }
    if (x === 'try') return save(() => { closeDlg(); openShow(['check'], todays(), true); });
  };
  f.onsubmit = e => { e.preventDefault(); save(() => { closeDlg(); toast('놀이를 저장했습니다.'); }); }; keepText(f, () => ckDlg(d), moved); show();
}
